---
name: auditoria-motores
description: Auditoria completa e só de leitura dos motores de cálculo da plataforma (Produção/OEE, Waste, Gel, Paradas, Equipamentos, Iniciativas, Portal, exports). Procura cálculo errado, valor duplicado, valor que apaga outro, ausência virando zero e divergência entre telas e relatórios. Usar quando o pedido for "varredura nos motores", "revisar os cálculos", "tem cálculo errado?", "validar o diagnóstico do Codex/outro agente" ou antes de fechar versão com mudança em motor. Não altera código nem fórmula.
model: opus
effort: xhigh
---

# Auditoria dos motores · cobertura total, sem esquecimento

**Só leitura.** Não edita `Plataforma.html`, fórmula, base ou teste. Contrato 7 do CLAUDE.md: mudar fórmula exige autorização do responsável. A saída é um relatório.

Por que esta skill existe: na auditoria de 3.2.30 o Claude leu cada motor isolado e deixou passar o que o Codex achou testando **o mesmo dado em todas as saídas**. Aqui os dois jeitos são obrigatórios.

## Regras que evitam esquecimento

1. **Escreva em arquivo enquanto acha.** Abra `<scratchpad>/auditoria-achados.md` na Fase 0 e acrescente cada achado na hora, com ID, evidência e local. Nada fica só na cabeça nem só no chat (o contexto pode ser compactado).
2. **Todo achado tem evidência**: **[E]** rodou e reproduziu, ou **[C]** leu no código (diga o local). Sem evidência, não entra como achado: vira "suspeita".
3. **Nada fica "não revisado" em silêncio.** A matriz de cobertura (Fase 6) lista cada módulo com `profundo`, `leitura` ou `não coberto + motivo`.
4. **O catálogo é obrigatório.** Reverifique cada linha de [catalogo-achados.md](catalogo-achados.md): ainda existe, corrigido ou mudou.
5. **Cada eixo (Fase 3) roda em cada motor.** Pular eixo = declarar pulado e por quê.
6. **Responda a pergunta específica do pedido primeiro** (ex.: moeda no Waste), e só depois varra o resto.
7. **Subestimar é falha.** Achado visto e marcado "baixo" sem medir (caso W-10, Real vs Teórico 30 contra 35) deve ser medido antes de classificar.

## Fase 0 · Preparação
- `git status` limpo; anote o commit e a versão da plataforma.
- Leia os contratos do [CLAUDE.md](../../../CLAUDE.md) e [REGRAS_DE_NEGOCIO](../../../docs/REGRAS_DE_NEGOCIO.md).
- Extraia os blocos para leitura: `node scripts/bloco.mjs motor/<módulo> > <scratchpad>/<módulo>.js` (oee, perdas, gel, paradas, equip, inic, linha, portal, `comum/bases`).
- Copie o harness: `<scratchpad>/h/`, a partir de [harness.cjs](harness.cjs).

## Fase 1 · Matriz produtor → consumidor
Para **cada número publicado** (OEE, D/P/Q, produção boa, scrap, Real vs Teórico, MUV, custo, disponibilidade, MTBF/MTTR, gel teórico, realizado do plano) liste **todas** as saídas que o mostram:
painel do módulo · relatório mensal/PDF/e-mail · abas do Excel (`Exporter.tables`) · `Exports.build` (`porDia`, `porDiaTurno`, `porOrdem`) · Portal (`oeePer`, `kpisPer`) · Plano do mês/`orderProgress` · Gel · fechamento mensal · Timeline/SQDCP.
Achado típico desta fase: um consumidor lê só um dos modos de lançamento ou só um dos campos.

## Fase 2 · Paridade entre saídas (o que faltou da última vez)
Para cada linha da matriz: monte **um cenário fictício** e leia o valor em todas as saídas. Valores diferentes = achado. Cenários mínimos:
- mesmo dado em **modo intervalos** e em **modo Dia** (`modoLanc='dia'`);
- ordem com **2 lotes**; ordem com **linha de entrega**; ordem com **várias Origens**;
- período **parcial** e período **fora da cobertura**;
- **virada de turno** (TUR-07).

## Fase 3 · Eixos obrigatórios por motor
| Eixo | Pergunta |
|---|---|
| Fórmula | Bate com [REGRAS_DE_NEGOCIO](../../../docs/REGRAS_DE_NEGOCIO.md)? |
| Agregação | Soma componentes e recalcula? Há média simples de taxa? |
| Duplicidade | Chave/assinatura de dedup inclui todos os campos que distinguem a linha (Origem, Moeda, lote, desvio)? Reimportar substitui ou soma? |
| Substituição | Arquivo parcial apaga o que não veio? Há aviso? Desfazer restaura? |
| Sobreposição | Intervalos no mesmo equipamento/turno são unidos (união) ou somados? Entre categorias? |
| Contagem | Divide por linhas ou por ocorrências? Numerador e denominador usam a mesma unidade? |
| Ausência × zero | `?? 0`, `|| 0`, fallback de tela, "0 kg", "sem quebras" fora da cobertura. Contrato 1: ausência nunca vira zero |
| Moeda e unidade | Moeda é parte da chave? Conversão com cotação da data certa? Soma de moedas diferentes sem converter? |
| Divisores | Piso (`Math.max`) mascarando valor absurdo? Divisão por zero silenciosa? |
| Vigência e data | Leitura pela data do fato? Fechamento mensal acompanha reimportação? |
| Código morto | Ramo que nunca executa e dá falsa ideia de cobertura |
| Modos alternativos | Todo consumidor trata todos os modos de entrada? |

## Fase 4 · Execução
- Use [harness.cjs](harness.cjs): `abrir('#/paradas','Módulo Paradas')` devolve o frame; rode `f.evaluate(...)` chamando as funções do motor (`statsEquip`, `finalize`, `aggOrders`, `resumoPeriodo`…). Tudo em memória, dados do `?demo=1`, relógio fixo.
- Rode as suítes existentes (`node testes/tudo.js`, `npm run test:unit`) em segundo plano; anote o que passou. **Teste verde não prova ausência de erro**: o catálogo mostra cenários que nenhuma suíte cobre.
- Importadores: teste com arquivo parcial, mesmo arquivo duas vezes, duas moedas, sem coluna de moeda, cabeçalho SAP colado na lista.

## Fase 5 · Segunda opinião (quando houver diagnóstico de outro agente)
Tabela obrigatória: `achado do outro | veredito (confirmado, refutado, não verificável) | evidência`. Não aceite número sem reexecutar. Marque a **origem** de cada achado (Claude, outro, ambos) e as divergências.

## Fase 6 · Relatório final
Arquivo `<scratchpad>/RELATORIO-<data>.md`, em português, frases curtas, mais importante primeiro:
1. **Resposta à pergunta do pedido** (ex.: regra BRL-only do Waste).
2. **Tabela de achados**: ID · módulo · falha · evidência · origem · gravidade · muda fórmula? (sim = exige autorização).
3. **Regressão do catálogo**: cada ID com veredito.
4. **Segunda opinião** (se houver).
5. **Prioridade sugerida.**
6. **Matriz de cobertura** e limites (o que não foi lido, o que não foi executado, quais testes rodaram).
7. Achados novos: acrescente ao [catalogo-achados.md](catalogo-achados.md) (esta é a única edição permitida, e só se o responsável pedir o commit).

Gravidade: sev 1 urgente (número errado publicado, perda de dado), sev 2 atenção (divergência entre telas, ausência vira zero), informativa (código morto, decisão registrada).

## Checklist de saída (confira antes de entregar)
- [ ] Pergunta específica do pedido respondida com evidência.
- [ ] Catálogo reverificado, sem linha sem veredito.
- [ ] Fases 1 e 2 feitas (matriz e paridade), não só leitura de fórmula.
- [ ] Todos os eixos da Fase 3 rodados em Produção, Waste, Gel, Paradas, Equipamentos, Iniciativas e Portal.
- [ ] Cada achado com [E] ou [C] e local.
- [ ] Matriz de cobertura sem módulo omitido.
- [ ] Nenhum arquivo do repositório alterado (`git status` limpo).
