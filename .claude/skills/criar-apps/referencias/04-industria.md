# 04 · Indústria e chão de fábrica

Leia no passo 1 de todo app industrial. Complementa `03-design.md`.

## A cena de uso manda

Operador em pé, de luva, com ruído, luz forte ou fraca, poucos segundos de atenção, Wi-Fi ruim, às vezes tablet compartilhado. O app compete com a máquina. **Se a tarefa não cabe em 10 segundos, o operador não faz, ou faz depois e errado.**

Pergunte sempre: onde o aparelho fica, quem o toca, de luva ou não, quanto tempo de atenção, há rede?

## Princípios (adaptados de ISA-101 e HMI de alto desempenho)

1. **Situação antes do detalhe.** Primeira tela: "está bem ou não?". Detalhe sob demanda. Navegação em níveis: planta/linha → equipamento → detalhe.
2. **Cinza por padrão; cor só para o anormal.** Tela inteira colorida ensina a ignorar alerta.
3. **Mostre o desvio, não só o valor.** Número + meta + estado + tendência curta.
4. **Mostre as perdas, não só o OEE.** OEE sozinho não diz o que fazer. Perdas por causa (Pareto) dizem.
5. **Estilo único e documentado.** Mesmo componente, mesma cor, mesmo comportamento em todo o app.
6. **Envolva o operador cedo.** Teste com quem vai usar, no lugar onde vai usar, no turno real.
7. **Segurança não é do app.** Parada de emergência, intertravamento e alarme crítico ficam em CLP/SIS e botoeira física. O app informa, nunca é a única barreira.

## Reduzir cliques e erro

- **Padrão inteligente:** linha, turno, data, usuário e último tipo já preenchidos. O operador confirma, não digita.
- **Escolha em vez de texto:** segmentado, chip, lista curta. Texto livre só como "Observação (opcional)".
- **Teclado certo:** `inputmode="numeric"` ou `decimal`; `autocomplete="off"`; campo de quantidade com foco ao abrir.
- **Ler em vez de digitar:** QR/código de barras para ordem, lote, equipamento (câmera ou leitor USB que "digita").
- **Faixa e unidade validadas na hora:** "999 caixas em 1 minuto?" pede confirmação, não bloqueio.
- **Motivos de parada:** primeiro nível com até 7 opções, as mais frequentes no topo (ordene por uso real), 2 níveis no máximo; "Outros" exige observação.
- **Confirmou? Salvou.** Retorna para onde estava; sem tela "Sucesso!".
- **Desfazer em vez de "Tem certeza?"**; confirmação só para ação irreversível, em **zona de risco**.
- **Sem login a cada lançamento:** sessão por turno ou crachá/PIN curto; mas todo registro leva `registrado_por`.

## Turno, tempo e calendário

- Turno de **início** manda: madrugada pertence ao turno que começou antes da meia-noite.
- Guarde `ocorreu_em` (fato) e `registrado_em` (chegada). Apontamento tardio e offline é normal; mostre a diferença.
- Semana/mês de produção ≠ semana/mês civil se a fábrica usa calendário próprio: configure, não suponha.
- Hora local da planta, não a do aparelho (aparelho de fábrica fica com data errada). Mostre a data que o app está usando.

## Indicadores

- **Fórmula em um lugar, função pura, testada, citada na tela** ("OEE = Disponibilidade × Desempenho × Qualidade"). **Não altere fórmula, classificação de parada ou interpretação de turno sem autorização do responsável.**
- Média de taxas **não** é média simples: recalcule sobre os totais (soma de bons ÷ soma de planejado).
- **Meta por linha/produto e com vigência.** Uma meta universal esconde o problema de uma linha e acusa outra sem motivo.
- Dado ausente ≠ zero. "Sem apontamento no turno" aparece como pendência, não como OEE 0%.
- **Dois números que não fecham** (soma das paradas ≠ tempo parado) → mostre o aviso com "Ir para…" no campo, em vez de esconder.
- Filtros iguais em todas as telas: período, turno, linha, equipamento, ordem. Atalhos Hoje · Ontem · 7 · 30.
- **Gestão visual (SQDCP):** Segurança, Qualidade, Entrega, Custo, Pessoas. A cor da categoria é identidade; o resultado × meta continua no semáforo. Se o cliente define cores próprias (o Vacutainer usa: Segurança verde, Qualidade azul, Entrega laranja, Custo amarelo, Pessoas cinza), use as dele.

## Andon e TV

- 3 a 5 indicadores, legíveis a 3–5 m. Monte a tela, ande até o lugar e **leia de lá**.
- Fundo liso, alto contraste. Sem logo, gradiente, animação nem fonte fina.
- Cada estado: cor + ícone + palavra. Daltonismo vermelho-verde é comum entre homens.
- Mostre "atualizado há N s". Dado velho vira aviso, nunca verde.
- Uma tela por área/linha. Muitas estações na mesma TV viram ilegíveis.
- Altura de montagem e ângulo: visível do posto sem se mover (referência de fornecedor: 1,5–2 m).

## Pessoas e cultura

- **Não ranqueie pessoas.** Rankear operador faz o motivo de parada virar "Outros". Mostre processo, máquina, causa.
- Motivo de parada é do processo; quem registrou fica na auditoria, não na capa.
- O app deve **facilitar a verdade**: registrar parada tem que ser mais fácil que não registrar.
- Perfis (operador, líder, supervisor, engenharia, gerente) mudam o que aparece primeiro; permissão é outra coisa e vive no banco.

## Rastreabilidade e integração

- Ordem e lote são o fio principal. Antes de criar relação entre eles, confira como já são representados e se são únicos naquele contexto.
- Não crie armazenamento paralelo para o que já existe em outro módulo ou sistema (SAP, MES): leia da fonte e guarde só a referência.
- Preserve a **origem** (manual × importado) e permita **conciliar** divergência; não sobrescreva apontamento manual com importado sem regra aprovada.
- Importação (planilha/SAP): normalize códigos como texto, rejeite linha inválida **mostrando quais e por quê**, nunca descarte em silêncio, mostre prévia antes de gravar.
- Exportação: CSV com `;`, BOM UTF-8 e cabeçalho legível (abre no Excel brasileiro); PDF/A4 com orientação do formulário original.

## Formulários A4 e impressão

- Tamanho A4 com orientação do original; `@page` definido; cores que sobrevivem à impressão P&B (use rótulo + ícone, não só cor).
- Mesmo dado na tela, no PDF e no e-mail (Outlook ignora `var()` e CSS moderno: use valores literais no HTML de e-mail).
- Campo para assinatura/data quando o processo exige. Registro eletrônico regulado (BPF/21 CFR Part 11) exige especificação, validação e responsável; **não prometa conformidade** que o app não foi validado para ter.

## Checklist industrial (marque antes de entregar)

- [ ] Tarefa principal em ≤ 3 toques, sem digitar texto, de luva (testado com a luva real).
- [ ] Funciona sem rede; mostra pendentes; reenviar não duplica.
- [ ] Apontamento append-only; correção com rastro; quem/quando/origem gravados.
- [ ] "Sem dado" nunca vira zero; erro nunca vira vazio.
- [ ] Meta com vigência por linha; fórmula única e testada.
- [ ] Cor sempre com texto/ícone; 3 cores de estado no máximo.
- [ ] Sem dependência externa; sem internet para abrir.
- [ ] Exporta CSV e backup completo; restauração testada.
- [ ] Nenhum ranking de pessoas; motivos de parada processuais.
- [ ] Nada do app é a única barreira de segurança física.

## Fontes

- ISA-101 / HMI de alto desempenho: [Control Global](https://www.controlglobal.com/visualize/hmi/article/11380465/human-machine-interface-best-practices-in-high-performance-hmi-design), [guia Tatsoft](https://docs.tatsoft.com/display/FX/ISA-101+HMI+Compliance+How-to), [ISA-TR101.02](https://www.isa.org/standard/isa-tr101-02) (norma paga; li só a descrição).
- Dashboards de OEE/Andon: [FlowFuse](https://flowfuse.com/blog/2025/04/design-and-scale-oee-dashboard), [Teeptrak](https://teeptrak.com/en/real-time-oee-dashboard-what-to-display-and-what-to-avoid-5/).
- Contratos de dados (vigência, append-only, turno, ID, ausência ≠ zero): CLAUDE.md e docs do Vacutainer.
- Fontes de fornecedores são opinião de mercado. Medidas de luva e de TV: validar em campo.
