# Linha 360° · Equipamentos no mapa e registros vinculados

Estado: proposta · atualizado 2026-12-05

Parte 2 de 18 da [especificação funcional](../linha-360-especificacao.md) (§4 e 5).

## 4. Equipamentos e posicionamento no mapa

Os equipamentos utilizados na Linha 360° deverão utilizar o cadastro de equipamentos já existente na plataforma.

A Linha 360° não deverá criar um cadastro paralelo de máquinas. Ela deverá armazenar apenas as informações necessárias para representar e posicionar cada equipamento no mapa.

### 4.1 Biblioteca de equipamentos

No modo **Editar mapa**, o painel lateral deverá apresentar:

- Equipamentos já posicionados;
- Equipamentos ainda não posicionados;
- Equipamentos inativos;
- Equipamentos sem área definida;
- Equipamentos vinculados a outras linhas, quando o usuário tiver permissão para visualizá-los.

A biblioteca deverá permitir pesquisa e filtro por:

- Código;
- Nome;
- Linha;
- Área produtiva;
- Tipo;
- Status;
- Posição atual no mapa.

Cada equipamento deverá possuir uma identificação visual clara, contendo no mínimo:

- Código;
- Nome;
- Tipo;
- Status de posicionamento.

### 4.2 Posicionamento por arrastar e soltar

O usuário deverá conseguir arrastar um equipamento da biblioteca e soltá-lo em um ponto específico do mapa.

Ao soltar o equipamento, o sistema deverá gravar:

- Identificador do equipamento;
- Linha;
- Área produtiva;
- Coordenada horizontal;
- Coordenada vertical;
- Largura;
- Altura;
- Rotação;
- Ordem no processo;
- Data e hora da alteração;
- Usuário responsável.

Se o equipamento for solto dentro de uma área produtiva, o sistema deverá sugerir automaticamente o vínculo com essa área.

Exemplo:

> O equipamento foi posicionado dentro da área Embalagem. Deseja vinculá-lo a essa área?

Se o equipamento for solto fora de qualquer área, o sistema deverá permitir seu posicionamento com o status **Sem área definida**.

### 4.3 Posicionamento por formulário

Além do arrastar e soltar, o posicionamento deverá poder ser realizado por formulário.

O formulário deverá permitir selecionar:

- Equipamento;
- Linha;
- Área;
- Posição horizontal;
- Posição vertical;
- Largura;
- Altura;
- Rotação;
- Ordem no processo.

Após salvar, o mapa deverá centralizar e destacar o equipamento posicionado.

### 4.4 Representação visual

O equipamento poderá ser representado por:

- Ícone padronizado;
- Foto real;
- Miniatura personalizada;
- Bloco com nome e código;
- Símbolo técnico definido para o tipo de equipamento.

A representação deverá apresentar, de forma compacta:

- Código ou nome curto;
- Status atual;
- OEE, quando a camada de desempenho estiver ativa;
- Quantidade de alertas ativos;
- Indicador de parada, quando aplicável.

A representação não deverá exibir todas as informações simultaneamente. Os detalhes completos serão apresentados no painel lateral direito.

### 4.5 Estados visuais

O estado operacional poderá ser representado por borda, halo ou marcador:

- Verde: operando normalmente;
- Amarelo: condição de atenção;
- Laranja: perda ou impacto relevante;
- Vermelho: parado ou em situação crítica;
- Azul: manutenção planejada;
- Cinza: sem informação, sem comunicação ou fora de operação.

As cores deverão ser acompanhadas por ícones ou textos curtos. O entendimento do estado não poderá depender somente da cor.

### 4.6 Edição do equipamento no mapa

No modo de edição, usuários autorizados poderão:

- Mover o equipamento;
- Redimensionar;
- Girar;
- Alterar o ícone;
- Alterar a imagem;
- Ajustar a ordem visual;
- Bloquear a posição;
- Transferir para outra área;
- Remover a representação do mapa.

Remover um equipamento do mapa não deverá excluir seu cadastro nem seu histórico.

### 4.7 Equipamentos dentro de áreas

Quando um equipamento for movido de uma área para outra, o sistema deverá:

1. Identificar a nova área;
2. Informar o vínculo atual;
3. Sugerir a transferência;
4. Exibir os registros abertos associados;
5. Solicitar confirmação antes da alteração.

Os registros históricos deverão permanecer vinculados à área válida na data em que ocorreram.

Os registros ainda abertos deverão permitir:

- Manter o vínculo anterior;
- Transferir para a nova área;
- Ser revisados individualmente.

### 4.8 Equipamentos sobrepostos

O sistema deverá identificar quando dois ou mais equipamentos ocuparem a mesma posição ou apresentarem sobreposição relevante.

Quando isso ocorrer, deverá:

- Destacar o conflito;
- Identificar os equipamentos envolvidos;
- Permitir reposicionamento;
- Impedir a publicação enquanto houver sobreposição não confirmada.

A sobreposição poderá ser aceita somente quando um equipamento representar um componente interno ou parte de outro equipamento.

### 4.9 Agrupamentos e equipamentos compostos

O sistema deverá permitir representar:

- Linha completa;
- Célula produtiva;
- Equipamento principal;
- Módulo;
- Componente;
- Posto de trabalho;
- Ponto de medição.

Um equipamento composto poderá possuir elementos internos selecionáveis.

Exemplo:

- Linha Vacutainer;
- Módulo de formação;
- Aplicador de etiqueta;
- Câmera de inspeção;
- Embaladora;
- Paletizador.

A hierarquia deverá permitir visualizar o indicador consolidado e, quando disponível, os dados individuais de cada componente.

### 4.10 Interação no modo de consulta

No modo de consulta:

- Um clique deverá selecionar o equipamento;
- O painel lateral direito deverá apresentar os detalhes;
- Um duplo clique poderá abrir a página completa do equipamento;
- O menu de contexto deverá oferecer atalhos para novos registros;
- A pesquisa deverá centralizar o equipamento no mapa;
- O equipamento selecionado deverá ficar visualmente destacado.

O menu de contexto deverá permitir:

- Abrir detalhes;
- Criar problema;
- Criar ordem de serviço;
- Criar ação;
- Associar checklist;
- Vincular pessoa;
- Consultar OEE;
- Consultar histórico;
- Visualizar documentos;
- Visualizar registros relacionados.
## 5. Registros vinculados ao mapa

A Linha 360° deverá permitir criar, posicionar e consultar registros operacionais diretamente no mapa.

Os registros deverão continuar utilizando os módulos e bases existentes na plataforma. A Linha 360° armazenará apenas o vínculo espacial e apresentará atalhos para criação, consulta e atualização.

### 5.1 Tipos de registro

O mapa deverá permitir vincular:

- Checklist;
- Problema;
- Anomalia;
- Ordem de serviço;
- Ação;
- Parada;
- Desvio de qualidade;
- Risco de segurança;
- Ponto de inspeção;
- Melhoria sugerida;
- Observação;
- Foto;
- Documento.

Cada registro poderá ser relacionado a:

- Linha;
- Área produtiva;
- Equipamento;
- Componente do equipamento;
- Posto de trabalho;
- Ponto livre do mapa.

### 5.2 Criação por arrastar e soltar

O painel lateral deverá disponibilizar registros existentes e opções para criação de novos registros.

O usuário poderá arrastar um item e soltá-lo sobre:

- Um equipamento;
- Uma área;
- Um componente;
- Um ponto livre do mapa;
- Outro registro existente.

Ao soltar o item, o sistema deverá identificar automaticamente o contexto e preencher:

- Linha;
- Área;
- Equipamento, quando aplicável;
- Componente, quando aplicável;
- Coordenada horizontal;
- Coordenada vertical;
- Data e hora;
- Usuário responsável pelo lançamento.

Antes de salvar, o sistema deverá abrir um formulário curto para preenchimento dos dados obrigatórios específicos do registro.

### 5.3 Comportamento conforme o local

#### Registro solto sobre um equipamento

O registro deverá ser vinculado automaticamente:

- Ao equipamento;
- À área produtiva do equipamento;
- À linha;
- À coordenada do equipamento.

#### Registro solto dentro de uma área

O registro deverá ser vinculado:

- À área produtiva;
- À linha;
- À coordenada selecionada.

O equipamento poderá permanecer vazio quando o evento não estiver relacionado a uma máquina específica.

#### Registro solto fora das áreas

O sistema deverá permitir o salvamento como:

- Ponto geral da linha;
- Registro sem área definida;
- Registro temporário aguardando classificação.

#### Registro solto sobre outro registro

O sistema deverá perguntar se existe uma relação entre os itens.

Exemplo:

> Deseja vincular este problema à ordem de serviço selecionada?

As relações permitidas deverão incluir:

- Problema originou ordem de serviço;
- Problema originou ação;
- Checklist identificou problema;
- Desvio originou investigação;
- Parada está relacionada ao problema;
- Ordem de serviço tratou o problema;
- Ação eliminou ou reduziu a ocorrência.

### 5.4 Criação por formulário

O arrastar e soltar não deverá ser obrigatório.

O botão **Adicionar** deverá permitir criar um registro por formulário convencional.

O formulário deverá conter os campos de localização:

- Linha;
- Área;
- Equipamento;
- Componente;
- Ponto do mapa;
- Coordenada;
- Abrangência do registro.

O usuário poderá selecionar a localização pelo mapa ou pelos campos do formulário.

Após salvar, o registro deverá aparecer automaticamente na posição correspondente.

### 5.5 Vinculação de registros existentes

O usuário deverá conseguir pesquisar um registro existente e vinculá-lo ao mapa.

Exemplos:

- Arrastar uma ordem de serviço existente para um equipamento;
- Vincular um checklist já cadastrado a um posto;
- Posicionar uma ação aberta na área afetada;
- Associar um problema existente ao ponto correto da linha.

A vinculação ao mapa não deverá duplicar o registro original.

O sistema deverá armazenar:

- Tipo do registro;
- Identificador do registro de origem;
- Linha;
- Área;
- Equipamento;
- Componente;
- Coordenada;
- Data da vinculação;
- Usuário responsável pela vinculação.

### 5.6 Checklists

O usuário deverá conseguir:

- Criar um checklist específico;
- Selecionar um checklist existente;
- Arrastá-lo para um equipamento, área ou ponto;
- Definir frequência;
- Definir responsáveis;
- Definir turno;
- Definir data de início;
- Definir prazo;
- Consultar execuções anteriores.

Os checklists deverão apresentar os estados:

- Previsto;
- Disponível para execução;
- Em andamento;
- Concluído;
- Concluído com reprovação;
- Atrasado;
- Suspenso.

Quando um item do checklist for reprovado, o usuário deverá poder criar imediatamente:

- Problema;
- Ação;
- Ordem de serviço;
- Desvio de qualidade.

O registro criado deverá herdar a localização do checklist.

### 5.7 Problemas e anomalias

Ao criar um problema pelo mapa, o formulário deverá solicitar no mínimo:

- Título;
- Descrição;
- Categoria;
- Criticidade;
- Data e hora;
- Status;
- Responsável;
- Evidência opcional;
- Impacto inicial;
- Origem do registro.

O sistema deverá permitir classificar o impacto em:

- Segurança;
- Qualidade;
- Produção;
- OEE;
- Custo;
- Manutenção;
- Ergonomia;
- Meio ambiente.

O problema deverá permanecer visível no mapa enquanto estiver aberto, conforme os filtros e camadas selecionados.

### 5.8 Ordens de serviço

O usuário deverá conseguir:

- Criar uma solicitação de manutenção pelo mapa;
- Vincular uma ordem de serviço existente;
- Consultar o número da ordem;
- Consultar status;
- Consultar prioridade;
- Consultar responsável;
- Consultar prazo;
- Consultar histórico;
- Visualizar o problema que originou a ordem.

Quando houver integração com outro sistema, o registro deverá armazenar o identificador externo sem duplicar a ordem de serviço.

### 5.9 Ações

As ações poderão ser criadas a partir de:

- Problema;
- Checklist;
- Ordem de serviço;
- Desvio;
- Reunião;
- Análise de perda;
- Registro independente.

Cada ação deverá apresentar:

- Descrição;
- Responsável;
- Prazo;
- Status;
- Criticidade;
- Origem;
- Evidência de conclusão;
- Resultado esperado;
- Resultado obtido.

Ações vencidas deverão possuir destaque visual específico.

### 5.10 Representação visual dos registros

Os registros deverão ser representados por ícones distintos.

Exemplo:

- Checklist: prancheta;
- Problema: alerta;
- Ordem de serviço: ferramenta;
- Ação: alvo ou tarefa;
- Qualidade: escudo ou selo;
- Segurança: triângulo de risco;
- Parada: símbolo de pausa;
- Documento: arquivo;
- Foto: câmera.

A cor deverá representar criticidade ou status, sem substituir o ícone.

Quando houver vários registros próximos, o sistema deverá agrupá-los.

Exemplo de agrupamento:

- 12 ocorrências;
- 3 críticas;
- 4 ordens de serviço abertas;
- 2 checklists atrasados.

Ao aumentar o zoom ou selecionar o grupo, os registros deverão ser apresentados individualmente.

### 5.11 Movimentação e correção de vínculo

Usuários autorizados poderão reposicionar um registro no mapa.

Antes da alteração, o sistema deverá apresentar:

- Localização atual;
- Nova localização;
- Área atual;
- Nova área;
- Equipamento atual;
- Novo equipamento.

A mudança deverá manter histórico e não poderá alterar silenciosamente os dados originais.

### 5.12 Menu de contexto

Ao selecionar um ponto, área ou equipamento, o menu deverá permitir:

- Criar problema;
- Criar ordem de serviço;
- Criar ação;
- Associar checklist;
- Registrar desvio de qualidade;
- Registrar risco de segurança;
- Adicionar foto;
- Adicionar observação;
- Vincular registro existente;
- Consultar registros relacionados.

### 5.13 Rastreabilidade

Toda criação, vinculação, movimentação ou remoção de um registro no mapa deverá registrar:

- Usuário;
- Data e hora;
- Ação realizada;
- Localização anterior;
- Nova localização;
- Registro de origem;
- Motivo da alteração, quando aplicável.

Remover o registro do mapa não deverá excluir o registro original
