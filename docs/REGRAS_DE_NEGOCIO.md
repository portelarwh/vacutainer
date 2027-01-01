# REGRAS DE NEGÓCIO — VACUTAINER

Estado: vigente · atualizado 2026-12-03

## 1. Objetivo
Preservar a integridade dos cálculos, indicadores e regras operacionais do sistema Vacutainer.

Este documento estabelece diretrizes de proteção e validação. As fórmulas efetivamente implementadas devem ser identificadas por auditoria do código.

## 2. Regra fundamental
Nenhuma alteração visual, de layout, dashboard, gráfico, filtro ou navegação pode modificar os resultados dos cálculos existentes sem autorização explícita.

## 3. Indicadores protegidos
- OEE
- Disponibilidade
- Performance
- Qualidade
- Eficiência produtiva
- Produção hora a hora
- Produção por turno
- Produção por ordem e lote
- Scrap
- Waste
- Paradas e duração
- Tempos de troca de lote e catálogo
- Outros indicadores identificados no código

## 4. Rastreabilidade
Toda informação operacional deve manter seus relacionamentos com ordem, lote, catálogo, equipamento, data e turno, quando aplicável.

Não presumir unicidade global de identificadores sem validação.

## 5. Origem dos dados
Distinguir:
- Apontamentos manuais.
- Dados importados do servidor.
- Dados conciliados.
- Dados calculados.
- Estimativas e projeções.

Não sobrescrever registros sem regras aprovadas.

## 6. Cálculos e fórmulas
Antes de alterar qualquer cálculo:
1. Localizar a função responsável.
2. Identificar entradas e dependências.
3. Documentar a fórmula atual.
4. Identificar todas as páginas consumidoras.
5. Demonstrar o motivo da mudança.
6. Apresentar exemplos antes e depois.
7. Solicitar autorização explícita.
8. Executar testes de regressão.

## 7. Consistência entre páginas
Indicadores equivalentes devem utilizar as mesmas definições, unidades, critérios de período e regras de agregação.

Não duplicar fórmulas em diferentes páginas quando existir implementação compartilhada adequada.

## 8. OEE
Preservar as fórmulas e critérios existentes até que sejam auditados e aprovados.

Verificar separadamente disponibilidade, performance e qualidade, suas bases de tempo e regras de agregação.

Não calcular médias simples de percentuais quando a consolidação exigir ponderação ou recálculo a partir dos componentes.

## 9. Produção hora a hora
Preservar os registros originais e seus horários.

Investigar corretamente viradas de turno, mudança de dia, registros duplicados e intervalos sem produção.

## 10. Paradas
Diferenciar duração observada, parada registrada, parada planejada e tempo de setup conforme as regras efetivamente aprovadas.

Não presumir causas a partir de intervalos de produção.

## 11. Perdas
Preservar a distinção entre scrap, waste e demais categorias existentes.

Não somar categorias que possam representar o mesmo evento sem verificar duplicidade.

## 12. Relatórios
PDF, imagem, Outlook e dashboards devem apresentar valores consistentes para os mesmos filtros e fontes de dados.

## 13. Testes obrigatórios
Toda alteração que afete dados ou indicadores deve ser validada com:
- Cenários conhecidos.
- Comparação antes e depois.
- Casos de múltiplos turnos.
- Casos de múltiplas ordens e lotes.
- Dados incompletos ou duplicados.
- Verificação de regressões.

## 14. Documentação de fórmulas
O agente deverá identificar e documentar posteriormente:
- Nome do indicador.
- Fórmula efetivamente implementada.
- Arquivo e função.
- Entradas.
- Unidades.
- Regras de arredondamento.
- Critérios de agregação.
- Páginas consumidoras.
- Casos de teste.

Não inventar fórmulas nem apresentar hipóteses como regras aprovadas.

## 15. Autorização
Mudanças estruturais ou matemáticas dependem de aprovação explícita.

Correções exclusivamente visuais devem preservar integralmente os motores de cálculo e os dados.

## Waste: fórmulas oficiais (autorizadas pelo responsável em 03/12/2026)
Fonte: documento "Objetivo - Validação Dashboard Waste" (Controladoria, aba "Waste Report" / KKBC). Valem sobre os componentes da ordem, sem a linha de entrega do produto acabado.
- Desvio Real vs Teórico = Custo real − Custo teórico (indicador principal; não depende da opção "Desvio usado na análise"). Com só um dos custos, o outro vale zero (como antes); sem nenhum custo usa o desvio do SAP; sem nada é ausência, fora da soma (WASTE-FIX, 07/12/2026).
- MUV = Desvio de estrutura + Desvio empregado. Efeito quantidade = Desvio empregado. Efeito preço = Real vs Teórico − MUV. Desvio quantidade = Qtd real − Qtd teórica (só somada por ordem quando todos os componentes têm a mesma UMB).
- Linha sem Desvio empregado (formato antigo): sem efeito preço (zero) e ordem marcada "aprox."; o efeito quantidade usa a fórmula antiga até reimportar.
- Quatro validações em todas as linhas vigentes, tolerância ± 0,01 (`validacaoDoc`): V1 MUV, V2 Real vs Teórico × desvio do SAP, V3 Efeito preço, V4 Desvio quantidade × coluna do SAP. Divergência gera alerta na Visão Geral e pendência em Qualidade dos dados; coluna ausente conta como "sem dado", não como divergência. V1 e V3 são a própria fórmula do painel (não há coluna do SAP para cruzar): não dão o selo verde, que vale só para V2 e V4 (WASTE-FIX, 07/12/2026).
- **Só BRL soma** (autorizado pelo responsável em 11/12/2026, Waste 3.2.59): linha gravada em USD ou outra moeda numa importação antiga não entra em soma, média, Pareto, meta, export nem conferência, nem convertida pela cotação; a ordem+competência com qualquer linha fora de BRL sai inteira. Fica só nos avisos (Qualidade dos dados e reimportar em BRL) até ser reimportada em BRL. O botão BRL/USD da tela só converte, para exibir, o que já é BRL. Teste `waste-soma-so-brl`.
- Paretos e a tabela de ordens ordenam por |Real vs Teórico|. A meta (Metas da área) e o semáforo comparam só com o MUV (decisão do responsável, 03/12/2026); o Real vs Teórico é mostrado como impacto financeiro total, sem meta e sem cor de semáforo. Sem meta, ou com meta em só parte dos meses do período, o MUV fica sem cor; efeitos e desvios mostram o sentido por escrito, sem cor (WASTE-FIX, 07/12/2026).
