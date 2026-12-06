# Linha 360° · Modos de visualização e camadas

Estado: proposta · atualizado 2026-12-05

Parte 6 de 18 da [especificação funcional](../linha-360-especificacao.md) (§9).

## 9. Modos de visualização e camadas

A Linha 360° deverá utilizar um único mapa com diferentes modos de visualização.

Cada modo deverá controlar as informações, os indicadores e as camadas exibidas, evitando a criação de páginas separadas para análises relacionadas à mesma linha.

### 9.1 Seletor de modo

A barra superior deverá possuir um seletor com os seguintes modos:

- Visão geral;
- Operação;
- OEE e perdas;
- Problemas;
- Manutenção;
- Checklists;
- Pessoas e competências;
- Qualidade;
- Segurança;
- Edição do mapa.

Ao trocar de modo, o sistema deverá manter, sempre que aplicável:

- Linha selecionada;
- Período;
- Turno;
- Área;
- Nível de zoom;
- Posição atual do mapa;
- Equipamento selecionado.

### 9.2 Visão geral

A Visão geral deverá apresentar um resumo equilibrado da situação da linha.

Exibir prioritariamente:

- Status dos equipamentos;
- OEE da linha;
- Equipamentos abaixo da meta;
- Problemas críticos;
- Ordens de serviço prioritárias;
- Ações vencidas;
- Checklists atrasados;
- Áreas com maior criticidade;
- Alertas de cobertura de conhecimento.

A Visão geral não deverá exibir todos os registros simultaneamente. Deverá priorizar exceções e situações que exigem atenção.

### 9.3 Operação

O modo Operação deverá apresentar:

- Estado atual dos equipamentos;
- Equipamentos produzindo;
- Equipamentos parados;
- Equipamentos bloqueados;
- Equipamentos ociosos;
- Paradas em andamento;
- Pessoas alocadas;
- Alertas operacionais;
- Ritmo ou velocidade atual, quando disponível;
- Produção realizada;
- Meta de produção;
- Desvios do turno.

Os estados operacionais deverão respeitar a classificação oficial definida pelo módulo de produção.

### 9.4 OEE e perdas

O modo OEE e perdas deverá apresentar:

- OEE por equipamento;
- Meta;
- Disponibilidade;
- Performance;
- Qualidade;
- Tendência;
- Perda de OEE;
- Principais perdas;
- Equipamentos abaixo da meta;
- Mapa de calor por impacto;
- Ranking de equipamentos com maior perda.

O usuário deverá conseguir alternar entre:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Minutos de parada;
- Perda estimada de produção;
- Scrap;
- Perda de velocidade.

### 9.5 Problemas

O modo Problemas deverá apresentar:

- Problemas abertos;
- Problemas críticos;
- Problemas recorrentes;
- Anomalias;
- Ações vinculadas;
- Responsáveis;
- Prazos;
- Mapa de calor;
- Ranking por área e equipamento.

Filtros rápidos:

- Todos;
- Críticos;
- Sem responsável;
- Sem ação;
- Vencidos;
- Recorrentes;
- Abertos há mais tempo.

### 9.6 Manutenção

O modo Manutenção deverá apresentar:

- Ordens de serviço abertas;
- Ordens vencidas;
- Manutenções planejadas;
- Equipamentos em manutenção;
- Equipamentos aguardando peça;
- Backlog;
- MTTR;
- MTBF;
- Falhas recorrentes;
- Prioridade;
- Responsável técnico.

Filtros rápidos:

- Corretiva;
- Preventiva;
- Preditiva;
- Emergencial;
- Planejada;
- Aguardando peça;
- Aguardando execução;
- Vencida.

### 9.7 Checklists

O modo Checklists deverá apresentar:

- Checklists previstos;
- Disponíveis para execução;
- Em andamento;
- Concluídos;
- Reprovados;
- Atrasados;
- Suspensos;
- Próximos do vencimento.

O usuário deverá conseguir filtrar por:

- Tipo;
- Frequência;
- Turno;
- Responsável;
- Área;
- Equipamento;
- Resultado;
- Situação.

Ao selecionar um checklist reprovado, o painel deverá apresentar:

- Itens reprovados;
- Evidências;
- Problemas criados;
- Ações criadas;
- Ordens de serviço relacionadas.

### 9.8 Pessoas e competências

O modo Pessoas e competências deverá apresentar:

- Pessoas alocadas;
- Pessoas disponíveis;
- Cobertura por equipamento;
- Lacunas de conhecimento;
- Dependência crítica;
- Pessoas em treinamento;
- Competências vencidas;
- Competências próximas do vencimento;
- Requisitos não atendidos.

O usuário deverá poder alternar entre:

- Cobertura por equipamento;
- Equipamentos por pessoa;
- Competência específica;
- Turno;
- Função;
- Nível de conhecimento.

### 9.9 Qualidade

O modo Qualidade deverá apresentar:

- Desvios de qualidade;
- Não conformidades;
- Rejeições;
- Scrap;
- Retrabalho;
- Pontos de inspeção;
- Checklists de qualidade;
- Investigações abertas;
- Ações corretivas;
- Equipamentos com maior impacto em qualidade.

Filtros rápidos:

- Crítico;
- Aberto;
- Recorrente;
- Sem investigação;
- Sem ação;
- Produto;
- Lote;
- Tipo de defeito.

### 9.10 Segurança

O modo Segurança deverá apresentar:

- Riscos identificados;
- Condições inseguras;
- Incidentes;
- Quase acidentes;
- Pontos críticos;
- Áreas restritas;
- Rotas de circulação;
- Inspeções pendentes;
- Ações de segurança;
- Bloqueios ativos.

Filtros rápidos:

- Risco crítico;
- Ação vencida;
- Sem responsável;
- Área restrita;
- Bloqueio;
- Inspeção pendente.

### 9.11 Edição do mapa

O modo Edição do mapa deverá ser separado dos modos de consulta.

Somente usuários autorizados deverão acessá-lo.

Nesse modo, permitir:

- Criar e editar áreas;
- Posicionar equipamentos;
- Alterar dimensões e rotação;
- Configurar imagem de fundo;
- Criar pontos fixos;
- Ajustar camadas;
- Resolver sobreposições;
- Salvar rascunho;
- Publicar versão.

Os indicadores operacionais poderão permanecer visíveis apenas como referência, sem permitir alteração acidental dos respectivos registros.

### 9.12 Controle de camadas

Cada modo deverá possuir camadas que podem ser ativadas ou desativadas.

Camadas mínimas:

- Áreas produtivas;
- Equipamentos;
- Nomes dos equipamentos;
- Pessoas;
- OEE;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Paradas;
- Qualidade;
- Segurança;
- Pontos de inspeção;
- Mapa de calor;
- Rotas de circulação;
- Áreas restritas;
- Legenda.

O sistema deverá definir uma combinação padrão de camadas para cada modo.

### 9.13 Regras contra poluição visual

Para manter a leitura do mapa:

1. Exibir somente as camadas relevantes ao modo selecionado.

2. Agrupar registros próximos.

3. Reduzir detalhes quando o zoom estiver distante.

4. Ampliar detalhes progressivamente conforme o zoom.

5. Ocultar nomes sobrepostos.

6. Destacar somente os elementos compatíveis com os filtros.

7. Exibir detalhes completos no painel lateral.

8. Permitir uma opção temporária chamada **Mostrar somente críticos**.

9. Limitar indicadores permanentes sobre os equipamentos.

10. Manter a legenda sincronizada com as camadas ativas.

### 9.14 Salvamento de preferências

O usuário deverá conseguir salvar:

- Modo padrão;
- Camadas visíveis;
- Filtros;
- Linha;
- Turno;
- Indicador do mapa de calor;
- Nível de zoom;
- Cards do resumo;
- Rankings apresentados.

As preferências poderão ser:

- Pessoais;
- Compartilhadas com uma equipe;
- Definidas como padrão por perfil;
- Definidas como padrão da linha.

### 9.15 Atualização das informações

Cada modo deverá informar:

- Horário da última atualização;
- Dados em tempo real;
- Dados com atraso;
- Integrações indisponíveis;
- Informações sem atualização;
- Filtros aplicados.

Quando os dados de uma camada estiverem indisponíveis, o sistema deverá indicar a indisponibilidade em vez de ocultar silenciosamente a camada.
