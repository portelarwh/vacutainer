# Linha 360° · Pesquisa, filtros e interações

Estado: proposta · atualizado 2026-12-05

Parte 7 de 18 da [especificação funcional](../linha-360-especificacao.md) (§10).

## 10. Pesquisa, filtros e interações no mapa

A Linha 360° deverá permitir que o usuário localize rapidamente áreas, equipamentos, pessoas e registros sem precisar navegar por outros módulos.

As interações deverão preservar o contexto do mapa, mantendo sempre que possível:

- Linha selecionada;
- Período;
- Turno;
- Filtros;
- Camadas ativas;
- Nível de zoom;
- Posição do mapa;
- Elemento selecionado.

### 10.1 Pesquisa global

A barra superior deverá possuir um campo de pesquisa global.

A pesquisa deverá localizar:

- Área produtiva;
- Código do equipamento;
- Nome do equipamento;
- Componente;
- Pessoa;
- Número da ordem de serviço;
- Problema;
- Ação;
- Checklist;
- Ponto de inspeção;
- Categoria;
- Lote;
- Produto;
- Documento;
- Registro relacionado.

A pesquisa deverá aceitar correspondência:

- Exata;
- Parcial;
- Por código;
- Por nome;
- Por palavra-chave;
- Por identificação externa.

### 10.2 Resultado da pesquisa

Os resultados deverão ser agrupados por tipo.

Exemplo:

- Equipamentos;
- Pessoas;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Áreas;
- Documentos.

Cada resultado deverá apresentar as informações mínimas para identificação.

Exemplo para equipamento:

- Código;
- Nome;
- Linha;
- Área;
- Status.

Exemplo para ordem de serviço:

- Número;
- Equipamento;
- Status;
- Prioridade;
- Data de abertura.

### 10.3 Localização automática

Ao selecionar um resultado, o sistema deverá:

1. Ativar a camada necessária;
2. Ajustar o zoom;
3. Centralizar o elemento no mapa;
4. Destacar visualmente o elemento;
5. Abrir o painel lateral de detalhes;
6. Manter o resultado destacado até o usuário fechar ou selecionar outro item.

Quando o registro não possuir localização no mapa, o sistema deverá informar:

> Este registro ainda não está vinculado a uma localização na Linha 360°.

Usuários autorizados deverão poder vincular o registro diretamente a partir dessa mensagem.

### 10.4 Filtros principais

A tela deverá disponibilizar filtros para:

- Linha;
- Área produtiva;
- Equipamento;
- Componente;
- Data inicial;
- Data final;
- Hora;
- Turno;
- Produto;
- Lote;
- Tipo de registro;
- Categoria;
- Status;
- Criticidade;
- Responsável;
- Pessoa;
- Tipo de competência;
- Nível de conhecimento;
- Faixa de OEE;
- Tipo de perda;
- Origem do registro;
- Registros abertos;
- Registros vencidos;
- Registros críticos.

### 10.5 Filtros rápidos

Cada modo de visualização deverá possuir filtros rápidos adequados ao contexto.

Exemplos:

#### Visão geral

- Somente críticos;
- Vencidos;
- Sem responsável;
- Abaixo da meta;
- Sem cobertura de conhecimento.

#### Operação

- Produzindo;
- Parado;
- Bloqueado;
- Ocioso;
- Sem informação.

#### Manutenção

- OS corretiva;
- OS preventiva;
- OS vencida;
- Aguardando peça;
- Em execução.

#### Pessoas e competências

- Cobertura insuficiente;
- Dependência crítica;
- Competência vencida;
- Em treinamento;
- Sem cadastro.

Os filtros rápidos deverão funcionar em conjunto com os filtros avançados.

### 10.6 Aplicação dos filtros

Ao aplicar um filtro, o sistema deverá atualizar simultaneamente:

- Elementos do mapa;
- Mapa de calor;
- Cards;
- Rankings;
- Totais;
- Lista de registros;
- Painel de detalhes;
- Legenda;
- Comparações;
- Indicadores.

A tela deverá apresentar claramente os filtros ativos.

Cada filtro ativo deverá aparecer como um marcador removível.

Exemplo:

- Turno: 1º turno;
- Área: Embalagem;
- Status: Aberto;
- Criticidade: Alta e crítica;
- Período: Últimos 30 dias.

### 10.7 Limpeza dos filtros

O sistema deverá permitir:

- Remover um filtro individual;
- Limpar todos os filtros;
- Retornar aos filtros padrão do modo;
- Restaurar a última configuração utilizada;
- Aplicar uma visualização salva.

Antes de limpar filtros que alterem significativamente a análise, o sistema poderá solicitar confirmação.

### 10.8 Seleção simples

Ao clicar uma vez em um elemento:

- O elemento deverá ser destacado;
- O painel lateral deverá ser aberto;
- Os registros relacionados poderão ser destacados;
- Os demais elementos poderão ter sua intensidade visual reduzida.

A seleção deverá funcionar para:

- Área;
- Equipamento;
- Pessoa;
- Problema;
- Ordem de serviço;
- Ação;
- Checklist;
- Ponto de inspeção;
- Região do mapa de calor.

### 10.9 Seleção múltipla

O sistema deverá permitir selecionar mais de um elemento utilizando:

- Tecla modificadora;
- Caixa de seleção;
- Seleção por área;
- Lista de resultados;
- Ranking.

A seleção múltipla poderá ser utilizada para:

- Comparar equipamentos;
- Comparar áreas;
- Analisar vários problemas;
- Vincular checklist;
- Aplicar ação em lote;
- Exportar dados;
- Avaliar cobertura de pessoas;
- Criar agrupamento.

Ações em lote deverão apresentar confirmação antes da execução.

### 10.10 Duplo clique

O duplo clique deverá executar a ação principal do elemento.

Exemplos:

- Equipamento: abrir análise completa;
- Área: aproximar e enquadrar o polígono;
- Pessoa: abrir competências;
- Problema: abrir registro completo;
- Ordem de serviço: abrir detalhes;
- Checklist: abrir execução ou histórico;
- Grupo de registros: expandir os itens.

A ação deverá ser consistente em toda a plataforma.

### 10.11 Menu de contexto

Ao clicar com o botão direito, ou utilizar o botão de opções em tablet, o sistema deverá apresentar ações relacionadas ao elemento.

#### Equipamento

- Abrir detalhes;
- Criar problema;
- Criar ordem de serviço;
- Criar ação;
- Associar checklist;
- Vincular pessoa;
- Consultar OEE;
- Consultar perdas;
- Abrir documentos;
- Visualizar histórico.

#### Área

- Abrir resumo;
- Criar registro;
- Visualizar equipamentos;
- Visualizar pessoas;
- Ativar mapa de calor;
- Consultar problemas;
- Consultar ordens de serviço;
- Consultar indicadores.

#### Ponto livre

- Criar problema;
- Criar observação;
- Criar ponto de inspeção;
- Registrar risco;
- Adicionar foto;
- Vincular registro existente.

#### Pessoa

- Consultar competências;
- Visualizar alocação;
- Realocar;
- Criar necessidade de treinamento;
- Visualizar habilitações;
- Consultar histórico.

As opções deverão respeitar as permissões do usuário.

### 10.12 Arrastar e soltar

O sistema deverá fornecer retorno visual durante o arrastar e soltar.

O usuário deverá identificar:

- Elemento sendo movimentado;
- Pontos válidos para soltar;
- Área de destino;
- Equipamento de destino;
- Ação que será executada;
- Restrições;
- Possíveis conflitos.

Estados visuais sugeridos:

- Verde: destino válido;
- Amarelo: permitido com confirmação;
- Vermelho: destino inválido;
- Cinza: local sem vínculo definido.

Nenhuma alteração deverá ser concluída sem que o usuário compreenda o vínculo criado.

### 10.13 Agrupamento de registros

Quando vários registros estiverem próximos, o sistema deverá criar agrupamentos visuais.

O agrupamento deverá apresentar:

- Quantidade total;
- Quantidade crítica;
- Tipos de registro;
- Indicador de vencimento;
- Maior criticidade;
- Registro mais antigo.

Ao selecionar o agrupamento, o usuário poderá:

- Aproximar o mapa;
- Expandir os registros;
- Abrir uma lista;
- Aplicar filtros;
- Consultar o resumo.

### 10.14 Navegação e zoom

O mapa deverá permitir:

- Zoom pela roda do mouse;
- Controles de aproximação e afastamento;
- Movimento por arraste;
- Enquadrar toda a linha;
- Centralizar a área selecionada;
- Retornar à posição inicial;
- Tela cheia;
- Mini mapa de navegação, quando necessário.

O zoom deverá controlar o nível de detalhe:

#### Zoom distante

Exibir:

- Áreas;
- Status gerais;
- Mapa de calor;
- Indicadores consolidados.

#### Zoom intermediário

Exibir:

- Equipamentos;
- Código ou nome curto;
- Status;
- Indicadores principais;
- Agrupamentos de registros.

#### Zoom próximo

Exibir:

- Componentes;
- Pessoas;
- Registros individuais;
- Pontos de inspeção;
- Detalhes adicionais.

### 10.15 Linha do tempo

A Linha 360° deverá permitir navegar no tempo para consultar a condição da linha em um período anterior.

A linha do tempo deverá permitir:

- Selecionar data;
- Selecionar hora;
- Selecionar turno;
- Avançar ou retroceder;
- Reproduzir evolução do período;
- Comparar dois momentos;
- Retornar à situação atual.

A consulta histórica deverá considerar:

- Estado dos equipamentos;
- Eventos registrados;
- Pessoas alocadas;
- Áreas vigentes;
- Posicionamento válido dos equipamentos;
- OEE;
- Paradas;
- Problemas;
- Ordens de serviço;
- Checklists;
- Mapa de calor.

O sistema deverá deixar claro quando o usuário estiver visualizando dados históricos.

### 10.16 Atalhos de teclado

No desktop, poderão ser disponibilizados:

- `Esc`: cancelar ação ou fechar painel;
- `Ctrl + Z`: desfazer alteração no modo de edição;
- `Ctrl + Shift + Z`: refazer;
- `Ctrl + F`: abrir pesquisa;
- `Delete`: remover elemento selecionado do mapa, mediante confirmação;
- `+`: aproximar;
- `-`: afastar;
- `F`: enquadrar toda a linha;
- `L`: abrir controle de camadas.

Os atalhos deverão aparecer em uma tela de ajuda.

### 10.17 Interações em tablet

No tablet, ações dependentes do botão direito deverão ser substituídas por:

- Pressionar e segurar;
- Botão de opções;
- Barra de ações contextual;
- Gestos compatíveis com toque.

O sistema deverá suportar:

- Pinça para zoom;
- Arraste com um dedo;
- Seleção por toque;
- Pressionar e segurar;
- Painéis laterais adaptados;
- Botões com área de toque adequada.

### 10.18 Prevenção de alterações acidentais

O sistema deverá:

- Separar consulta e edição;
- Bloquear arraste no modo de consulta;
- Solicitar confirmação para movimentações relevantes;
- Permitir desfazer;
- Salvar rascunhos durante edição;
- Alertar antes de sair com alterações não publicadas;
- Manter histórico;
- Exigir justificativa para exceções críticas.

O usuário não deverá conseguir mover equipamentos, áreas ou pessoas acidentalmente durante uma consulta normal.
