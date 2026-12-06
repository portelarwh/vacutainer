# Linha 360° · Mapa de calor e criticidade

Estado: proposta · atualizado 2026-12-05

Parte 3 de 18 da [especificação funcional](../linha-360-especificacao.md) (§6).

## 6. Mapa de calor e análise de criticidade

A Linha 360° deverá possuir um mapa de calor real, capaz de representar visualmente a concentração e o impacto dos eventos na linha.

O mapa de calor não deverá considerar apenas a quantidade de falhas. O usuário deverá escolher qual indicador deseja analisar, permitindo diferenciar locais com muitas ocorrências simples de locais com poucas ocorrências de grande impacto.

### 6.1 Modos de análise

O mapa de calor deverá permitir análise por:

- Quantidade de ocorrências;
- Minutos de parada;
- Perda estimada de produção;
- Perda de OEE;
- Frequência de falhas;
- Recorrência;
- Criticidade;
- Custo estimado;
- Quantidade de ordens de serviço abertas;
- Quantidade de ordens de serviço vencidas;
- Quantidade de ações abertas;
- Quantidade de ações vencidas;
- Checklists atrasados;
- Itens de checklist reprovados;
- Não conformidades;
- Scrap;
- Perda de velocidade;
- Riscos de segurança;
- Desvios de qualidade;
- Apontamentos por turno;
- Backlog de manutenção;
- Tempo médio de reparo;
- Tempo médio entre falhas.

### 6.2 Níveis espaciais

O mapa de calor deverá ser visualizado nos seguintes níveis:

#### Por área produtiva

O polígono completo da área deverá receber uma intensidade visual de acordo com o indicador selecionado.

#### Por equipamento

Cada equipamento deverá receber uma intensidade visual individual.

#### Por ponto específico

Os registros deverão gerar regiões de calor ao redor das coordenadas em que foram lançados.

#### Por componente

Quando existir detalhamento interno do equipamento, o mapa poderá destacar componentes específicos.

O usuário deverá conseguir alternar entre os níveis sem sair da tela.

### 6.3 Métodos de cálculo

O mapa deverá possuir três métodos principais de cálculo.

#### Quantidade

Representa o número total de registros no período selecionado.

Exemplo:

- Equipamento A: 15 falhas;
- Equipamento B: 5 falhas.

#### Impacto

Representa o impacto acumulado dos registros.

O impacto poderá ser calculado por:

- Minutos de parada;
- Unidades não produzidas;
- Quantidade de scrap;
- Valor financeiro;
- Perda de OEE;
- Horas de manutenção;
- Tempo de indisponibilidade.

Exemplo:

- Equipamento A: 15 falhas e 40 minutos de parada;
- Equipamento B: 5 falhas e 300 minutos de parada.

Na visão por impacto, o Equipamento B deverá apresentar maior intensidade.

#### Índice ponderado de criticidade

O índice deverá combinar diferentes fatores em uma única pontuação.

Modelo inicial sugerido:

Índice de criticidade =
(quantidade de ocorrências × peso da quantidade)
+ (minutos de parada × peso da parada)
+ (criticidade do evento × peso da criticidade)
+ (recorrência × peso da recorrência)
+ (ações vencidas × peso das pendências)
+ (impacto no OEE × peso do OEE)

Os pesos deverão ser configuráveis pela administração.

O sistema deverá exibir quais fatores contribuíram para a pontuação, evitando apresentar um índice sem explicação.

### 6.4 Criticidade dos eventos

Para o cálculo ponderado, cada evento deverá possuir um nível de criticidade:

- Nível 1: baixo;
- Nível 2: moderado;
- Nível 3: alto;
- Nível 4: crítico;
- Nível 5: extremo.

A criticidade poderá considerar:

- Segurança;
- Qualidade;
- Impacto na produção;
- Duração;
- Recorrência;
- Custo;
- Impacto regulatório;
- Quantidade de pessoas afetadas;
- Risco de parada total da linha.

Os critérios deverão ser configuráveis conforme o tipo de registro.

### 6.5 Escala visual

A escala padrão deverá utilizar:

- Verde: intensidade baixa;
- Amarelo: intensidade moderada;
- Laranja: intensidade alta;
- Vermelho: intensidade crítica;
- Vinho ou vermelho escuro: intensidade extrema;
- Cinza: sem dados suficientes.

A legenda deverá apresentar os intervalos numéricos usados no cálculo.

Exemplo:

- Verde: 0 a 20;
- Amarelo: 21 a 40;
- Laranja: 41 a 60;
- Vermelho: 61 a 80;
- Vinho: acima de 80.

Os intervalos poderão ser:

- Fixos;
- Configurados manualmente;
- Calculados automaticamente com base na distribuição dos dados;
- Comparados com metas ou limites definidos.

A visualização não deverá depender exclusivamente das cores. O sistema deverá utilizar valores, padrões, ícones ou textos de apoio.

### 6.6 Normalização dos dados

Para evitar interpretações incorretas, o mapa deverá permitir normalizar o indicador por:

- Horas de operação;
- Quantidade produzida;
- Número de turnos;
- Quantidade de equipamentos da área;
- Quantidade de pessoas;
- Número de checklists previstos;
- Período disponível para operação.

Exemplo:

Uma área com 20 falhas em 500 horas de operação poderá apresentar desempenho melhor que uma área com 10 falhas em 100 horas.

O usuário deverá visualizar se o mapa está exibindo:

- Valor absoluto;
- Taxa normalizada;
- Percentual;
- Índice ponderado.

### 6.7 Filtros do mapa de calor

O mapa deverá responder aos filtros de:

- Data;
- Hora;
- Turno;
- Linha;
- Área;
- Equipamento;
- Categoria;
- Tipo de registro;
- Status;
- Criticidade;
- Responsável;
- Origem;
- Tipo de perda;
- Tipo de competência;
- Faixa de OEE.

Ao alterar um filtro, deverão ser atualizados:

- Mapa;
- Legenda;
- Cards;
- Rankings;
- Totais;
- Painel de detalhes.

### 6.8 Comparação entre períodos

O usuário deverá conseguir comparar:

- Turno atual com turno anterior;
- Turno A com turno B;
- Semana atual com semana anterior;
- Mês atual com mês anterior;
- Período antes e depois de uma intervenção;
- Área com outra área;
- Equipamento com equipamento semelhante;
- Quantidade de falhas com impacto das falhas.

A comparação deverá exibir:

- Valor do período atual;
- Valor do período de comparação;
- Diferença absoluta;
- Diferença percentual;
- Tendência de aumento ou redução.

### 6.9 Ranking de criticidade

O sistema deverá apresentar rankings vinculados ao mapa:

- Áreas mais críticas;
- Equipamentos com maior impacto;
- Pontos com mais recorrência;
- Equipamentos com maior perda de OEE;
- Equipamentos com mais minutos de parada;
- Áreas com mais ações vencidas;
- Equipamentos com mais ordens de serviço abertas;
- Pontos com mais checklists reprovados.

Ao selecionar um item do ranking, o mapa deverá:

1. Centralizar o local;
2. Aplicar destaque visual;
3. Abrir o painel de detalhes;
4. Apresentar os registros que formaram o resultado.

### 6.10 Detalhamento do resultado

Ao selecionar uma região de calor, o painel lateral deverá exibir:

- Indicador analisado;
- Valor total;
- Quantidade de registros;
- Período;
- Comparação com o período anterior;
- Principais categorias;
- Principais causas;
- Registros críticos;
- Ações abertas;
- Ordens de serviço relacionadas;
- Responsáveis;
- Tendência;
- Contribuição de cada item para o resultado.

O usuário deverá conseguir acessar os registros de origem que formaram o mapa de calor.

### 6.11 Atualização dos dados

O mapa deverá informar:

- Data e hora da última atualização;
- Fonte dos dados;
- Período considerado;
- Indicadores sem atualização;
- Equipamentos sem dados;
- Possíveis falhas de integração.

Dados ausentes não deverão ser interpretados como resultado igual a zero.

### 6.12 Salvamento de visualizações

O usuário deverá conseguir salvar uma configuração contendo:

- Indicador;
- Método de cálculo;
- Nível espacial;
- Filtros;
- Período;
- Escala;
- Comparação;
- Camadas visíveis.

Exemplos de visualizações salvas:

- Perdas de OEE por equipamento;
- Falhas críticas dos últimos 30 dias;
- Ordens de serviço vencidas;
- Checklists reprovados por área;
- Riscos de segurança por ponto;
- Recorrência de paradas por turno.

As visualizações poderão ser pessoais ou compartilhadas, conforme a permissão do usuário.
