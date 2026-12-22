# Validação dos cálculos e das saídas

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

Referências de negócio: [REGRAS_DE_NEGOCIO](../REGRAS_DE_NEGOCIO.md), [CONTRATO-MOTORES](../CONTRATO-MOTORES.md). Nenhum número operacional real foi usado. Evidência de cálculo combina leitura da fórmula, execução com entradas conhecidas e comparação de representações.

| Cadeia | Regra verificada | Prova e limite |
| --- | --- | --- |
| Produção → OEE → relatórios | `Engine.finalize` em L9489: OEE oficial = boas/capacidade prevista. D = tempo disponível/tempo líquido, Q = boas/processadas, P deriva de OEE/(D×Q) quando definido. D×P×Q é decomposição, sem validação independente do denominador. | `toeereal`, `tnumeros`, `prod-numeros`, testes de ausência e export. Capacidade, pausas, sobreposição e madrugada exigem preservar o contrato operacional. |
| Gel → peças de scrap → Q | Apenas composição “Tubo completo” conta como peça. `scrapGelPecas` converte pesagem em peças pela vigência pertinente. Motor e Turnos somam a máquina sem duplicar o bruto. | Fixture de `tgel`: 391 peças só de Gel e 491 com 100 de máquina. Aba Scrap ficou em branco e 100, respectivamente. O branco também foi confirmado após ler de volta o XLSX produzido pelo exportador. A fórmula do motor foi preservada. VAC-02. |
| Waste → KPI → Controladoria | Real vs Teórico = real − teórico. MUV = estrutura + empregado; efeito quantidade = empregado e efeito preço = Real vs Teórico − MUV. Desvio em unidades só soma UMB compatíveis. Meta refere-se a MUV. | `waste-validacao-doc` e `twaste_target`; tolerância ±0,01 e linhas de entrega excluídas no caso de validação. Duas moedas sem taxa: painel usa 200, export nulo. VAC-01. |
| Produção → Gel → balanço/consumo | Tubos bons por catálogo e janela de corte, kg de descarte, parâmetros vigentes e saldo de LP. Escalas kg/g e peças são distintas. | `tgel`, `gel-fonte-unica`, `gel-numeros`. Dado sem turno requer decisão e rastreamento próprio; sem equivalência assumida com produção por turno. |
| Paradas → Equipamentos/Linha | Split de evento por turno/dia, sobreposição, severidade e recorte por máquina. A timeline de Equipamentos usa o detalhe aditivo da Produção e abre janela contextual de Paradas. | `tparadas_confiabilidade`, `paradas-simultaneas`, `equip-linha-tempo`. Atribuir diferenças de indicador à origem/janela antes de consolidar regras. |
| Administração → metas, semáforo, relatório e SQDCP | Metas e regras por data do fato. Metas inexistentes e lançamento ausente têm representação própria. | `meta-fy27-familia`, `tsqdcp`, `tsqdcp_layout`, `consolidados-auditoria`. A planilha histórica real e o aceite da Controladoria dependem de dados sanitizados. |

## Reprodução dos dois desvios

1. **Scrap:** execute `tgel` via `node --require ./testes/http-local.cjs testes/tgel.js`. Em cópia temporária do caso SCRAP-GEL-PECAS (L153), após obter `d2` e `ps2`, chame `Exporter.tables([d2])`. Compare coluna 10 (índice base zero) de `Turnos`, usando `ps2.id`, com coluna 3 de `Scrap`, usando o nome do turno. Repita após editar a máquina para 100. A execução da auditoria usou o arquivo de teste em memória, pelo mesmo transporte local do runner.
2. **Waste:** reutilize a fixture A05 de `consolidados-auditoria.cjs`, com duas ordens distintas, custo teórico 100, real 200 e estrutura 100, em BRL e USD para `2019-02`, sem câmbio. Com o filtro de competência em BRL, confira a soma `filtered().ords.reduce((s,o)=>s+o.rvt,0)` e a renderização dos cards. Compare com `buildExports().porMes`. O teste existente comprova o export. A sonda também comparou os cards renderizados.

## Confiança por tipo de evidência

O motor de Produção e as fórmulas oficiais de Waste têm boa cobertura para os casos fictícios cobertos. A paridade até a saída final é menor: tabela, export e relatório podem escolher campos ou estados diferentes. O aceite operacional requer uma matriz com planilha de referência e reconciliação ponta a ponta: turno que cruza meia-noite, produção zero e ausente, múltiplos catálogos, alocação de paradas, reprocesso, mudanças de vigência, moeda indisponível, arredondamento e formatos históricos. Não recalcular o passado até acordar a regra quando o historizado divergir do recomputado.
