# Linha 360° · Painel de gestão e indicadores

Estado: proposta · atualizado 2026-12-05

Parte 8 de 18 da [especificação funcional](../linha-360-especificacao.md) (§11).

## 11. Painel de gestão e indicadores

A Linha 360° deverá possuir um painel de gestão integrado ao mapa.

O painel deverá consolidar os principais indicadores operacionais e permitir que o usuário identifique rapidamente:

- Situação atual da linha;
- Principais perdas;
- Áreas críticas;
- Equipamentos que exigem atenção;
- Pendências;
- Riscos;
- Lacunas de conhecimento;
- Prioridades de atuação.

Os indicadores deverão responder aos filtros aplicados e permitir navegação direta para os elementos do mapa que formaram o resultado.

### 11.1 Estrutura do painel

O painel deverá ser composto por:

- Cards de indicadores;
- Alertas prioritários;
- Rankings;
- Tendências;
- Resumo por área;
- Resumo por equipamento;
- Lista de pendências;
- Atalhos para análise detalhada.

O usuário poderá recolher o painel para ampliar o mapa.

### 11.2 Cards principais

Cards mínimos:

- OEE da linha;
- Meta de OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Produção realizada;
- Meta de produção;
- Minutos de parada;
- Equipamentos abaixo da meta;
- Equipamentos parados;
- Problemas abertos;
- Problemas críticos;
- Ordens de serviço abertas;
- Ordens de serviço vencidas;
- Ações abertas;
- Ações vencidas;
- Checklists atrasados;
- Checklists reprovados;
- Scrap;
- Desvios de qualidade;
- Riscos de segurança;
- Cobertura de conhecimento;
- Equipamentos sem cobertura adequada.

Cada card deverá apresentar:

- Nome do indicador;
- Valor atual;
- Meta ou limite;
- Diferença;
- Tendência;
- Comparação com período anterior;
- Cor de situação;
- Data e hora da atualização.

### 11.3 Comportamento dos cards

Ao selecionar um card, o sistema deverá:

1. Ativar o modo de visualização correspondente;
2. Aplicar os filtros necessários;
3. Destacar no mapa os elementos que formam o indicador;
4. Atualizar os rankings;
5. Abrir a lista detalhada;
6. Manter disponível a opção de retornar à visão anterior.

Exemplo:

Ao selecionar **Ordens de serviço vencidas**, o mapa deverá exibir somente os equipamentos, áreas e pontos com ordens vencidas.

### 11.4 Alertas prioritários

O painel deverá destacar situações que exigem atuação imediata.

Exemplos:

- Equipamento crítico parado;
- OEE significativamente abaixo da meta;
- Problema crítico sem responsável;
- Ordem de serviço emergencial vencida;
- Ação crítica vencida;
- Checklist crítico não executado;
- Risco de segurança aberto;
- Equipamento sem operador habilitado;
- Dependência de uma única pessoa;
- Falha de atualização dos dados;
- Aumento anormal de perdas.

Cada alerta deverá apresentar:

- Tipo;
- Criticidade;
- Localização;
- Horário;
- Responsável;
- Prazo;
- Status;
- Ação recomendada;
- Link para o item de origem.

### 11.5 Priorização dos alertas

Os alertas deverão ser ordenados considerando:

- Criticidade;
- Impacto;
- Urgência;
- Tempo em aberto;
- Recorrência;
- Risco;
- Prazo;
- Dependências;
- Impacto no OEE;
- Impacto na produção.

A regra de priorização deverá ser configurável.

O sistema deverá exibir os fatores que fizeram o alerta receber determinada prioridade.

### 11.6 Rankings

Rankings mínimos:

- Áreas com maior criticidade;
- Equipamentos com maior perda de OEE;
- Equipamentos com mais minutos de parada;
- Equipamentos com mais falhas;
- Problemas mais recorrentes;
- Ordens de serviço mais antigas;
- Ações vencidas há mais tempo;
- Checklists com mais reprovações;
- Áreas com mais desvios de qualidade;
- Pontos com maior risco de segurança;
- Equipamentos com menor cobertura de conhecimento;
- Equipamentos com dependência crítica de pessoas.

Cada ranking deverá permitir:

- Ordenação;
- Filtro;
- Seleção do período;
- Seleção do indicador;
- Acesso aos registros de origem;
- Localização do item no mapa.

### 11.7 Resumo por área

Para cada área produtiva, apresentar:

- OEE, quando aplicável;
- Equipamentos operando;
- Equipamentos parados;
- Minutos de parada;
- Quantidade de problemas;
- Problemas críticos;
- Ordens de serviço abertas;
- Ações vencidas;
- Checklists atrasados;
- Scrap;
- Desvios de qualidade;
- Riscos de segurança;
- Pessoas alocadas;
- Cobertura de conhecimento;
- Índice de criticidade.

Ao selecionar uma área, o mapa deverá enquadrar o polígono e abrir o detalhamento.

### 11.8 Resumo por equipamento

Para cada equipamento, apresentar:

- Status;
- OEE;
- Meta;
- Disponibilidade;
- Performance;
- Qualidade;
- Produção;
- Minutos de parada;
- Problemas abertos;
- Ordens de serviço abertas;
- Ações abertas;
- Checklists pendentes;
- Pessoas alocadas;
- Cobertura de conhecimento;
- Última atualização.

### 11.9 Tendências

O painel deverá apresentar tendências para:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Produção;
- Paradas;
- Scrap;
- Problemas;
- Ordens de serviço;
- Checklists;
- Cobertura de conhecimento.

Períodos disponíveis:

- Hora;
- Turno;
- Dia;
- Semana;
- Mês;
- Período personalizado.

Toda tendência deverá apresentar:

- Valor atual;
- Valor anterior;
- Diferença absoluta;
- Diferença percentual;
- Meta;
- Direção da tendência.

A cor da tendência deverá considerar se o aumento ou a redução é favorável para aquele indicador.

### 11.10 Lista de pendências

A lista deverá consolidar:

- Problemas sem responsável;
- Problemas sem ação;
- Ordens de serviço vencidas;
- Ações vencidas;
- Checklists atrasados;
- Avaliações de competência pendentes;
- Treinamentos atrasados;
- Competências vencidas;
- Registros sem localização;
- Equipamentos sem área;
- Equipamentos sem dados;
- Inconsistências de integração.

A lista deverá permitir:

- Atribuir responsável;
- Definir prazo;
- Alterar prioridade;
- Abrir detalhes;
- Localizar no mapa;
- Filtrar;
- Exportar;
- Executar ações em lote, conforme permissão.

### 11.11 Comparação entre períodos

O painel deverá permitir comparar:

- Turno atual com turno anterior;
- Dia atual com dia anterior;
- Semana atual com semana anterior;
- Mês atual com mês anterior;
- Período antes e depois de uma ação;
- Resultado atual com a meta.

A comparação deverá utilizar o mesmo critério, fonte e período equivalente.

Quando a comparação não for válida, o sistema deverá informar o motivo.

### 11.12 Atualização e qualidade dos dados

O painel deverá informar:

- Última atualização;
- Fonte dos dados;
- Indicadores atualizados;
- Indicadores desatualizados;
- Integrações indisponíveis;
- Dados incompletos;
- Equipamentos sem dados;
- Regras de cálculo utilizadas.

Dados ausentes não deverão ser tratados como zero.

Indicadores desatualizados deverão possuir marcação visual e horário do último dado válido.

### 11.13 Personalização do painel

O usuário deverá conseguir:

- Reordenar cards;
- Ocultar cards;
- Fixar indicadores;
- Selecionar rankings;
- Definir período padrão;
- Salvar filtros;
- Salvar a configuração;
- Restaurar o padrão.

A administração poderá definir:

- Painel padrão da linha;
- Painel padrão por perfil;
- Indicadores obrigatórios;
- Cards que não podem ser removidos;
- Limites e metas oficiais.

### 11.14 Exportação e compartilhamento

O painel deverá permitir exportar:

- Imagem da visão atual;
- PDF;
- Planilha;
- Lista de registros;
- Resumo por área;
- Resumo por equipamento;
- Indicadores do período.

A exportação deverá registrar:

- Linha;
- Período;
- Turno;
- Filtros;
- Data e hora;
- Usuário;
- Fonte;
- Última atualização.

Também deverá ser possível gerar um link interno que preserve:

- Linha;
- Modo;
- Filtros;
- Elemento selecionado;
- Período;
- Camadas ativas.

O acesso ao link deverá respeitar as permissões do usuário.
