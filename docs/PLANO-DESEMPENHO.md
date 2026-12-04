# Plano de desempenho (abas lentas: Gel, Waste, Equipamentos)

Documento de passagem. Atualize a seção **Estado** a cada entrega. Pedido do responsável (04/12/2026): acelerar as abas lentas de Gel, Waste e Equipamentos, incluindo as subpáginas, sem mudar números.

## Relato
Clicar numa aba leva mais de 2 s para abrir e a página fica "travada" (nada responde até terminar). Bases reais: 2 KB a 1,4 MB por arquivo.

## Por que trava
- Os módulos são iframes `srcdoc` da mesma origem: tudo roda na thread principal da casca; uma aba que calcula congela a plataforma inteira.
- Gel: `render()` chama `memoClear()` e `derive()` (recalcula todos os barris) a cada troca de aba, mesmo sem mudança de dados.
- Waste (`showTab` → `renderTab`) e Equipamentos (`ir` → `render`) redesenham a aba inteira por `innerHTML`, sem paginação.
- Leitura do cadastro: `localStorage.getItem('vac.cadastros')` refazia o `JSON.stringify` do cadastro inteiro a cada chamada, milhares de vezes por tela. **Era a causa principal no Gel.**

## Medição (cenário sintético com bases do tamanho real: Gel 1,1 MB, Waste 1,2 MB, Equip 0,8 MB)
Antes da correção do cadastro: Gel Operação 2,5 a 2,9 s, Resumo do dia 2,2 a 3,0 s, Idade e validade 0,9 a 1,0 s, Lotes e LPs 0,6 s, Programação 0,6 s, demais 0,3 s. Waste: Comparativos 0,2 s, Fechamento 0,09 s. Equipamentos: Ordens de serviço 0,24 s. Primeira visita a cada módulo: bloqueio de 1 a 4 s (carga do módulo).
Depois (commit "Desempenho: leitura do cadastro..."): Gel Operação 0,45 s, Resumo do dia 0,19 s, Idade e validade 0,10 s.
Em escala 20x maior (25 MB) o Gel chegou a 37 s: o custo cresce com o volume; vale o plano abaixo.

Limite desta medição: modo demonstração (`?demo=1`), dados sintéticos. Não medi pasta real nem pasta de rede/OneDrive.

## Estado
- [x] Cache do texto do cadastro (runtime e demonstração). Gel, Waste e Equipamentos se beneficiam.
- [ ] Gel: não chamar `derive()`/`memoClear()` na troca de aba; só quando a base mudar (contador de versão incrementado onde a base é gravada). Garantir que mudanças de data/hoje, cadastro e exports da Produção também invalidem.
- [ ] Gel: tabelas longas (Lotes e LPs, Operação, Idade e validade) com paginação ou renderização por janela (ex.: 100 linhas + "mostrar mais"). Filtros, totais e exportações continuam sobre o conjunto completo.
- [ ] Equipamentos: Ordens de serviço paginada; `eqs()` chamado várias vezes por tela, calcular uma vez por render; `E.find` dentro de `map` em `viewSaude` (usar Map).
- [ ] Waste: cache dos agregados (Comparativos, Fechamento, Qualidade, Ações) por versão da base; zerar em `renderAll` e em cada gravação (já existe o padrão da 3.2.26: índice por ordem e lista de ações memoizada).
- [ ] Primeira visita: abrir a tela com "Carregando…" e calcular no quadro seguinte (`requestAnimationFrame`/`setTimeout`), para a página responder.
- [ ] Teste de desempenho com limite (ex.: aba do Gel < 600 ms no cenário grande) para não regredir.
- [ ] Atualizar Novidades (`NOVIDADES` em motor/portal) e a versão da plataforma a cada entrega; o teste `novidades` exige.

## Decisão do responsável sobre "base geral/sincronizar"
Não criar uma segunda base com botão Sincronizar: dado velho na tela viola a regra de ausência/erro nunca virar zero e cria duas fontes. Manter uma fonte e acelerar com cache invalidado a cada gravação.

## Histórico de dados (proposta, precisa de autorização: muda estrutura de base)
Quente: últimos 12 a 13 meses na base principal. Frio: arquivos por ano (ex.: `perdas-2025.json`), abertos só na consulta histórica. Agregados por mês/ordem/componente já existem em `exports`. Índices `Map` por ordem, lote e LP montados uma vez por versão. Parecido com a retenção de backup e o arquivo de auditoria de 12 meses.

## Ferramentas de medição (scripts/desempenho)
```sh
# gera uma cópia com base grande (fora do produto); NLP/NEV ajustam LPs e eventos
SAIDA=/tmp/grande.html node scripts/desempenho/gerar-base-grande.cjs 1
# cronometra cada aba de Gel, Waste e Equipamentos
HTML=/tmp/grande.html node scripts/desempenho/medir-abas.cjs gel,perdas,equip
# perfil de CPU das abas do Gel (função por função)
HTML=/tmp/grande.html node scripts/desempenho/perfil-gel.cjs op,prod,val
```
Playwright vem de `/opt/node-tools/node_modules` neste ambiente (`NODE_PATH`). Rode a regressão: `npm run build` e `npm run test:plataforma`.
