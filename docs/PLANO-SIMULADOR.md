# Simulação do plano na Produção (SIM-PLANO)

Estado: proposta · atualizado 2026-12-01

Origem: o documento "SIMULADOR DE PRODUÇÃO" do responsável (Google Drive, 30/11/2026), um HTML avulso que sequencia os SKUs do mês, divide em lotes e monta o cronograma com trocas e startup. Decisões do responsável (30/11/2026):

1. **Incorporar à Produção**: uma visão "Simulação" dentro de Plano do mês. Não há base nova: a simulação roda em memória a partir do cadastro, dos turnos, do calendário e do plano.
2. **Tempos de troca e startup**: o padrão vem do cadastro da Administração (com vigência). Ao lado aparece a média medida nas paradas de troca lançadas (TRC, TRL, 3HD, com catálogo anterior e seguinte), para comparar e recalibrar.
3. **Eficiência**: o tempo de produção usa velocidade × performance (sem as paradas planejadas). As trocas e o startup são somados à parte. Assim as perdas não são contadas duas vezes, como acontecia no avulso, que usava a meta de OEE da família.

## O que o avulso tinha e como fica

| Avulso | Plataforma |
|---|---|
| SKU com família, tubo, tampa, rolha, velocidade, lote mín./máx. no localStorage | Catálogo da Administração: família, formato e PPH nominal já existem; entram **tampa**, **rolha** (texto) e **caixas por lote (mínimo)** na vigência. O máximo é o "Caixas por lote" de hoje. |
| Tempos de troca digitados na tela | Cadastro novo **Tempos de troca (plano)**, com vigência: tipo (sem troca de componente, tampa ou rolha, tampa e rolha, tubo, família, lote, startup), família de origem e de destino (opcionais) e minutos. |
| Dia de 06:00 a 23:13, segunda a sexta | Turnos vigentes de cada data, menos as pausas que descontam; dias disponíveis do plano (exceções, dias extras e a jornada 5x2 de 1.8.123). |
| Startup só na segunda-feira | Startup no primeiro dia de trabalho depois de um dia sem turno (segunda, ou terça depois de feriado). |
| Performance por família digitada | Performance realizada da família nos últimos 3 meses (editável na simulação). |
| Busca de todas as ordens (trava com 12 SKUs ou mais) | Programação dinâmica exata até 14 catálogos; acima disso, agrupamento por família e melhoria 2-opt. |
| Campo `delay` sem uso | Coberto pelo tipo "família" (ex.: EDTA → SST com o enchimento de 3 h). |
| JSON e CSV | CSV do cronograma; nada é gravado na base. |

## Fases

- **Fase 1 · cadastro (Administração)**: campos do catálogo, cadastro Tempos de troca (plano), validação, importação em tabela e cenário fictício.
- **Fase 2 · Simulação (Produção)**: motor puro (transição, sequência, lotes, cronograma), visão em Plano do mês, comparação padrão × medido, alertas e CSV.
- **Fase 2b · Simulação v2 (plataforma 3.2.0, desenho aprovado em 01/12/2026)**: faixa dos próximos 6 meses (ocupação = horas necessárias ÷ horas disponíveis; folga abaixo de 95%, justo até 100%, falta acima), cada mês continuando do catálogo em que o anterior terminou; passos Demanda, Premissas e Paradas simuladas; resultado do mês com e sem as paradas simuladas; distribuição no calendário (barra de horas por dia: produção na cor do catálogo, troca/lote/startup, parada simulada, capacidade livre; feriados e dias sem produção do cadastro) ou no Gantt.
  - Eficiência base (90 dias antes do 1º mês da faixa, até ontem): P da família; OEE do horário padrão sem as trocas lançadas (TRC, TRL, 3HD) = OEE ÷ (1 − troca ÷ tempo planejado); OEE com o 3º turno não produtivo = o anterior × planejado ÷ (planejado + horas dos turnos marcados sem produção); ou valor manual por família.
  - Tempos medidos entram sozinhos com 5 ou mais medições (liga/desliga por regra).
  - Parada simulada em horas (corta os turnos a partir da data e hora, atravessando turnos e meia-noite) ou em dias (dia inteiro fora, startup no dia seguinte). Só em memória: não vira cadastro (decisão do responsável).
- **Cenários salvos (entregue na versão 3.2.1)**: bloco aditivo `simCenarios` na base da Produção (oee-vacutainer-base.json), gravado como o resto da base (releitura, backup, fila, auditoria). Guarda só as entradas (demanda por mês, eficiência, tempos medidos, sequência, paradas simuladas), nome, quem (ID ao lado do nome) e o resumo da ocupação ao salvar. Abrir e Comparar recalculam com os dados de hoje. Excluir marca `deleted` (nada se apaga).
- **Fase 3 · ligações (entregue em 01/01/2027, entrega 23)**: avalia a ordem do PCP colada (sem otimizar), compara com a sugerida e manda a programação para o Gel (Programação e simulador), que confere e grava.

## Contratos

- A Administração é a única dona do cadastro. O tipo novo é aditivo; nenhuma vigência gravada muda.
- O cálculo de OEE, turnos e paradas não muda. O "OEE estimado" da simulação (tempo ideal ÷ tempo programado) é só da simulação e não entra nos resultados.
- Dados de teste e cenário fictícios.
