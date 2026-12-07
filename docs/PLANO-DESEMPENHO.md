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
- [x] Gel: `render({aba:true})` (troca de aba pela casca, `data-tab`, atalhos) não chama `derive()`/`memoClear()`: só quando a assinatura das entradas muda (base via `DV` em applyLocal/loadData/resetState, dia de hoje, objeto do cadastro, exports da Produção). Outros `render()` recalculam tudo. `cadTurnosGel` guarda o resultado por (cadastro, dia). Medido: `derive` ~10 ms (800 LPs) a ~40 ms (3200 LPs) por troca, agora 0; Resumo do dia 112 → 77 ms, Idade e validade 77 → 44 ms. O derive não era o gargalo principal neste cenário (o DOM era).
- [x] Listas longas com janela e "Mostrar mais": Gel Operação (50 cards por coluna; totais do cabeçalho sobre o conjunto inteiro) e Lotes e LPs (100 linhas); Equipamentos Ordens de serviço (100); Waste Ações (100) e ordens dos Comparativos (100, antes cortava em 400 sem avisar). No Gel, busca e ordenação agem sobre as linhas do DOM: com busca ou ordem ativa a tabela é desenhada inteira, como antes. Medido no Gel (cenário grande): Operação 384 → 160 ms (21 mil → ~5 mil nós), Lotes e LPs 109 → 65 ms; em 4x, Operação 85 mil nós.
- [x] Equipamentos: `eqs()` (lista ordenada + Map por código) refeito só quando o cadastro muda; `eqNome` deixa de ordenar o cadastro por linha de OS; `viewSaude` usa o Map e passa `hoje()`/janela uma vez. OS com todas as situações (3200 OS): render 875 → 106 ms.
- [x] Waste: `compObs` (agregados dos Comparativos) guardado por combinação de filtros, enquanto base (revisão, linhas, importações, exclusões), moeda, configuração, cadastro e exports da Produção forem os mesmos; zerado em `wcLimpa` (renderAll e cada gravação). Formatadores (`fmtR/fmtN/fmtQ/fmtP`) usam um `Intl.NumberFormat` por combinação em vez de `toLocaleString` por número (era 70 ms só em fmtR nos Comparativos). Em 4x (12 mil linhas): Comparativos 512 → 94 ms. Fechamento, Qualidade e Ações ficaram entre 100 e 150 ms em 4x e não receberam cache: o custo ali é de desenho, não de agregado.
- [x] Primeira visita: Waste mostra "Carregando…" e desenha uma vez no quadro seguinte (antes desenhava a aba duas vezes: `showTab` e `renderAll`). O deslocador de datas da demonstração (`moveScenario`) calculava `hoje()` por texto do cenário: agora uma vez (só existe na demonstração e respondia por 0,7 a 1 s da visita fria no cenário grande). Visita fria, tempo bloqueado em tarefas longas (cenário grande): Gel 2133 → 832 ms, Waste 2547 → 1086 ms, Equipamentos 2516 → 323 ms. Resta: o carregamento do próprio módulo (iframe `srcdoc` na mesma thread: parse + init), maior tarefa ~210 a 280 ms e pausa contínua de até ~0,8 s no Waste. Não alterado (item 6 do pedido: arquitetura de iframes).
- [x] Teste `testes/plataforma/desempenho-abas.cjs` (na lista do `scripts/testar-plataforma.mjs`): cenário grande gerado em memória; cada aba de Gel, Waste e Equipamentos ≤ 300 ms do clique até 2 quadros, sem pausa do thread acima de 300 ms nem longtask acima de 200 ms; visita fria com limites próprios (tarefa ≤ 450 ms, pausa ≤ 1,5 s); janela, "Mostrar mais", totais e ordenação conferidos. No código anterior o teste reprova (Gel Operação 990 ms; visita fria do Gel 687 ms em tarefa longa). Limites ajustáveis por `VAC_LIM_ABA`, `VAC_LIM_FRIA`, `VAC_LIM_FRIA_PAUSA`.
- [x] Plataforma 3.2.28 e entrada em Novidades (renumerada de 3.2.27, que ficou com o scrap de gel; o teste `novidades` confere). Entrou na main em 07/12/2026.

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

## Medição final (cenário grande, máquina quieta, teste desempenho-abas)
Gel: Operação 76 ms, Resumo do dia 93 ms, demais ≤ 60 ms. Waste: Comparativos 185 ms, demais ≤ 80 ms. Equipamentos: todas ≤ 45 ms. Antes (medir-abas, mesmo cenário): Gel Operação 403 ms, Waste Comparativos 329 ms. Limites e o que não foi medido: demonstração com dados sintéticos; não medi pasta real nem de rede/OneDrive; a primeira visita ainda tem tarefa de ~200 a 280 ms.
