# Linha 360° · OEE por equipamento

Estado: proposta · atualizado 2026-12-05

Parte 4 de 18 da [especificação funcional](../linha-360-especificacao.md) (§7).

## 7. OEE por equipamento e desempenho operacional

A Linha 360° deverá permitir visualizar o desempenho individual dos equipamentos diretamente no mapa.

O sistema deverá diferenciar claramente:

- OEE calculado individualmente para o equipamento;
- OEE consolidado de um agrupamento ou célula;
- OEE geral da linha;
- Equipamentos sem medição própria;
- Equipamentos que não participam do cálculo de OEE.

O OEE geral da linha não deverá ser apresentado como se fosse o resultado individual de cada equipamento.

### 7.1 Indicadores por equipamento

Quando houver dados disponíveis, cada equipamento deverá apresentar:

- OEE atual;
- Meta de OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Estado operacional;
- Tendência;
- Diferença em relação à meta;
- Data e hora da última atualização.

Exemplo de apresentação compacta:

VACT01  
OEE: 72,4%  
Meta: 80,0%  
Diferença: -7,6 pontos percentuais

### 7.2 Exibição compacta no mapa

A visualização inicial deverá ser simples e conter apenas:

- Código ou nome curto do equipamento;
- Percentual de OEE;
- Cor da situação;
- Seta de tendência;
- Ícone de alerta, quando aplicável.

As informações detalhadas deverão ser apresentadas somente quando o equipamento for selecionado.

O usuário poderá ativar ou desativar a camada **OEE por equipamento**.

### 7.3 Classificação visual do OEE

A classificação deverá considerar a meta cadastrada para cada equipamento.

Regra visual sugerida:

- Verde: resultado igual ou acima da meta;
- Amarelo: até 5 pontos percentuais abaixo da meta;
- Laranja: entre 5,1 e 10 pontos percentuais abaixo da meta;
- Vermelho: mais de 10 pontos percentuais abaixo da meta;
- Cinza: sem dados disponíveis;
- Azul: equipamento não aplicável ao cálculo de OEE.

Os limites deverão ser configuráveis pela administração.

A cor deverá ser acompanhada pelo valor numérico e pelo status textual.

### 7.4 Equipamentos sem OEE próprio

Quando não existir medição individual, o sistema deverá exibir uma das seguintes situações:

- OEE individual não disponível;
- OEE herdado da linha;
- OEE herdado da célula;
- Equipamento fora do cálculo;
- Integração indisponível;
- Dados ainda não configurados.

Quando for exibido um valor herdado, a origem deverá aparecer claramente.

Exemplo:

> OEE: 76,8% — valor herdado da Linha Vacutainer.

O valor herdado não deverá ser utilizado em comparações individuais sem identificação.

### 7.5 Componentes do OEE

Ao selecionar um equipamento, o painel lateral deverá apresentar:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Meta;
- Diferença em relação à meta;
- Tendência;
- Período analisado;
- Tempo programado;
- Tempo operando;
- Tempo parado;
- Quantidade produzida;
- Quantidade aprovada;
- Quantidade rejeitada;
- Ciclo ideal ou velocidade de referência.

Os componentes deverão indicar qual fator está provocando a maior perda.

Exemplo:

> Principal impacto atual: Performance, com perda estimada de 8,4 pontos percentuais.

### 7.6 Histórico e tendência

O usuário deverá conseguir visualizar o histórico do equipamento por:

- Hora;
- Turno;
- Dia;
- Semana;
- Mês;
- Período personalizado.

O histórico deverá permitir analisar:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Meta;
- Média do período;
- Melhor resultado;
- Pior resultado;
- Tendência;
- Variação em relação ao período anterior.

### 7.7 Perdas do equipamento

O detalhamento deverá apresentar as principais perdas relacionadas ao equipamento:

- Paradas planejadas;
- Paradas não planejadas;
- Falhas;
- Setup;
- Espera;
- Falta de material;
- Bloqueio;
- Ociosidade;
- Microparadas;
- Redução de velocidade;
- Scrap;
- Retrabalho;
- Rejeições de qualidade.

As perdas deverão ser classificadas conforme a estrutura definida nos módulos de produção e paradas da plataforma.

### 7.8 Pareto de perdas

Ao selecionar um equipamento, o sistema deverá permitir abrir um Pareto contendo:

- Categoria da perda;
- Motivo;
- Duração;
- Quantidade de ocorrências;
- Percentual acumulado;
- Impacto estimado no OEE;
- Impacto estimado na produção.

O usuário deverá conseguir selecionar uma perda do Pareto e localizar no mapa os registros relacionados.

### 7.9 Relação entre OEE e registros operacionais

O painel do equipamento deverá relacionar o desempenho com:

- Problemas abertos;
- Ordens de serviço abertas;
- Ações abertas;
- Checklists reprovados;
- Paradas recentes;
- Desvios de qualidade;
- Pessoas posicionadas;
- Cobertura de conhecimento;
- Alterações realizadas no equipamento.

O objetivo é permitir que o usuário compreenda não apenas o valor do OEE, mas também os fatores que podem estar influenciando o resultado.

### 7.10 Comparação entre equipamentos

O usuário deverá conseguir selecionar dois ou mais equipamentos para comparar:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Minutos de parada;
- Quantidade de falhas;
- MTTR;
- MTBF;
- Scrap;
- Produção;
- Ações abertas;
- Ordens de serviço abertas.

A comparação deverá informar quando os equipamentos não forem equivalentes ou utilizarem critérios diferentes de cálculo.

### 7.11 Comparação com a linha e com a área

Para cada equipamento, o sistema deverá apresentar:

- Resultado individual;
- Média da área produtiva;
- Média da linha;
- Meta individual;
- Diferença para a área;
- Diferença para a linha;
- Diferença para a meta.

A comparação deverá respeitar o mesmo período, turno e filtros.

### 7.12 Atualização e fonte dos dados

O painel deverá informar:

- Fonte dos dados;
- Data e hora da última atualização;
- Período utilizado no cálculo;
- Status da integração;
- Registros incompletos;
- Possíveis inconsistências;
- Indisponibilidade de dados.

Dados ausentes não deverão ser considerados como zero.

Quando houver falha de integração, o sistema deverá manter o último valor válido identificado como desatualizado.

### 7.13 Alertas de desempenho

O sistema deverá permitir configurar alertas para:

- OEE abaixo da meta;
- Queda relevante em relação ao período anterior;
- Disponibilidade baixa;
- Performance baixa;
- Qualidade baixa;
- Aumento de paradas;
- Aumento de microparadas;
- Crescimento de scrap;
- Equipamento sem atualização;
- Divergência de cálculo;
- Perda recorrente.

Os alertas deverão aparecer no equipamento e no resumo de gestão da Linha 360°.

### 7.14 Navegação para análise detalhada

A partir do equipamento, o usuário deverá conseguir:

- Abrir o histórico completo;
- Consultar as paradas;
- Consultar o Pareto;
- Abrir problemas relacionados;
- Consultar ordens de serviço;
- Abrir ações;
- Visualizar checklists;
- Consultar documentos técnicos;
- Visualizar pessoas habilitadas;
- Criar um novo registro.

Essas ações deverão ser realizadas pelo painel lateral ou por atalhos, sem exigir que o usuário perca o contexto atual do mapa.
