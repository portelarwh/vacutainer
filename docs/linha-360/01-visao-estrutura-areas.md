# Linha 360° · Visão geral, estrutura da tela e áreas produtivas

Estado: proposta · atualizado 2026-12-05

Parte 1 de 18 da [especificação funcional](../linha-360-especificacao.md) (§1 a 3).

## 1. Visão geral

A **Linha 360°** será a central visual e operacional para gestão integrada da linha produtiva.

A funcionalidade deverá representar espacialmente a linha, suas áreas produtivas, equipamentos e postos de trabalho, permitindo relacionar diretamente ao mapa:

- Equipamentos;
- Áreas produtivas;
- Pessoas e força de trabalho;
- Conhecimento por equipamento;
- Checklists;
- Problemas e anomalias;
- Ordens de serviço;
- Ações;
- Paradas;
- Indicadores de desempenho;
- OEE por equipamento;
- Riscos de segurança;
- Desvios de qualidade.

A Linha 360° não deverá funcionar apenas como um desenho estático da planta. Ela deverá ser uma interface interativa para consultar, cadastrar, localizar, relacionar e analisar informações operacionais.

O mapa deverá permitir que o usuário identifique rapidamente:

- Onde estão os principais problemas da linha;
- Quais equipamentos apresentam maior impacto operacional;
- Quais áreas concentram mais falhas, ações ou apontamentos;
- Quais equipamentos estão abaixo da meta de OEE;
- Onde existem ordens de serviço, ações ou checklists pendentes;
- Quais pessoas estão posicionadas em cada equipamento ou área;
- Qual é o nível de conhecimento das pessoas em cada máquina;
- Onde existem lacunas de conhecimento ou cobertura operacional;
- Quais pontos da linha exigem priorização.

## 1.1 Objetivo principal

Transformar a representação da linha em uma ferramenta ativa de gestão, permitindo que Operação, Manutenção, Qualidade, Engenharia e Supervisão utilizem a mesma visão para acompanhar o desempenho e priorizar ações.

## 1.2 Princípios da solução

A funcionalidade deverá seguir os seguintes princípios:

1. **Visão espacial:** as informações devem estar relacionadas à localização real na linha.

2. **Interatividade:** o usuário poderá selecionar, arrastar, soltar, cadastrar e consultar elementos diretamente no mapa.

3. **Integração:** equipamentos, pessoas, problemas, ordens de serviço, checklists e indicadores deverão utilizar os cadastros e registros já existentes na plataforma.

4. **Rastreabilidade:** alterações no mapa, vínculos e posicionamentos deverão manter histórico.

5. **Gestão visual:** situações críticas deverão ser identificadas rapidamente por cores, ícones, mapas de calor e indicadores.

6. **Múltiplas perspectivas:** o mesmo mapa poderá ser utilizado para analisar operação, manutenção, qualidade, segurança, pessoas, competências, OEE e perdas.

7. **Simplicidade de uso:** o mapa deverá permitir ações rápidas sem exigir que o usuário navegue por várias páginas.

8. **Dados sob demanda:** a visão inicial deverá ser limpa, exibindo informações detalhadas apenas quando o usuário selecionar um elemento ou ativar uma camada de análise.

## 2. Estrutura da tela

A aba **Linha 360°** deverá ser organizada para manter o mapa como elemento principal, sem sobrecarregar a visualização com informações desnecessárias.

A estrutura será dividida em quatro regiões:

### 2.1 Barra superior

A barra superior deverá conter:

- Seleção da linha;
- Seleção do período;
- Seleção do turno;
- Modo de visualização;
- Filtros;
- Pesquisa global;
- Botão **Adicionar**;
- Botão **Editar mapa**;
- Botão **Tela cheia**;
- Botão para abrir a legenda;
- Indicador da última atualização dos dados.

O botão **Editar mapa** deverá ficar visível somente para usuários com permissão de alteração do layout.

### 2.2 Painel lateral esquerdo

O painel lateral esquerdo deverá funcionar como uma biblioteca de componentes disponíveis para utilização no mapa.

Deverá conter:

- Equipamentos cadastrados;
- Pessoas;
- Checklists;
- Problemas;
- Ordens de serviço;
- Ações;
- Pontos de inspeção;
- Pontos de segurança;
- Pontos de qualidade;
- Áreas produtivas.

Os elementos poderão ser pesquisados, filtrados e arrastados para o mapa.

O painel deverá permitir recolhimento para ampliar o espaço disponível para o mapa.

### 2.3 Área central

A área central será o principal ambiente da Linha 360° e deverá apresentar:

- Imagem ou desenho da linha;
- Áreas produtivas demarcadas;
- Equipamentos posicionados;
- Pessoas vinculadas;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Pontos de inspeção;
- Indicadores por equipamento;
- Mapa de calor;
- Alertas operacionais.

A área central deverá permitir:

- Zoom;
- Movimentação do mapa;
- Seleção de elementos;
- Arrastar e soltar;
- Centralização automática de resultados pesquisados;
- Exibição progressiva de detalhes conforme o nível de zoom;
- Utilização em tela cheia.

### 2.4 Painel lateral direito

O painel lateral direito será contextual e deverá ser aberto quando o usuário selecionar um elemento do mapa.

Dependendo do item selecionado, deverá apresentar:

- Identificação;
- Status;
- Indicadores;
- Histórico;
- Problemas relacionados;
- Ordens de serviço;
- Ações;
- Checklists;
- Pessoas relacionadas;
- Competências;
- Documentos;
- Fotos;
- Atalhos para lançamento de novos registros.

O painel deverá permitir consultar e executar ações sem retirar o usuário da Linha 360°.

### 2.5 Resumo de gestão

A parte superior do mapa poderá apresentar cards compactos com os principais indicadores da linha:

- OEE da linha;
- Equipamentos abaixo da meta;
- Quantidade de problemas abertos;
- Problemas críticos;
- Ordens de serviço abertas;
- Ordens de serviço vencidas;
- Ações vencidas;
- Checklists atrasados;
- Minutos de parada;
- Área mais crítica;
- Equipamento com maior perda;
- Equipamentos sem cobertura adequada de conhecimento.

Os cards deverão responder aos filtros aplicados na tela.

### 2.6 Comportamento visual

A interface deverá seguir estas regras:

1. O mapa deverá ocupar a maior parte da tela.

2. Os painéis laterais deverão ser recolhíveis.

3. As informações detalhadas deverão aparecer somente sob demanda.

4. A tela não deverá exibir simultaneamente todos os problemas, pessoas, indicadores, checklists e ordens de serviço.

5. O usuário deverá escolher quais camadas deseja visualizar.

6. Itens localizados no mesmo ponto deverão ser agrupados visualmente.

7. A legenda deverá permanecer acessível em todos os modos de visualização.

8. O modo de consulta deverá ser separado do modo de edição do mapa.

9. O sistema deverá manter os filtros e o nível de zoom enquanto o usuário consulta diferentes elementos.

10. A interface deverá funcionar adequadamente em desktop e tablet.

## 3. Criação e desenho das áreas produtivas

A Linha 360° deverá permitir que usuários autorizados criem e editem áreas produtivas diretamente sobre o mapa.

### 3.1 Formas de iniciar o mapa

O sistema deverá permitir três formas de criação:

1. **Carregar uma imagem da planta**
   - Utilizar arquivo PNG ou JPG como plano de fundo;
   - A imagem deverá servir apenas como referência visual;
   - Os equipamentos, áreas e registros deverão ser elementos independentes sobre a imagem.

2. **Carregar um mapa existente**
   - Utilizar uma configuração criada anteriormente;
   - Manter equipamentos, áreas e coordenadas já cadastrados.

3. **Criar mapa em branco**
   - Permitir a construção manual da linha sem imagem de fundo.

### 3.2 Método principal de desenho

O método padrão para criação das áreas deverá ser o desenho de polígonos por pontos.

Funcionamento esperado:

1. O usuário seleciona **Editar mapa**;
2. Seleciona a opção **Criar área**;
3. Clica no primeiro ponto do mapa;
4. Continua clicando para definir o perímetro;
5. Cada clique cria um novo vértice;
6. Uma linha deverá conectar visualmente os pontos;
7. Ao clicar novamente no primeiro ponto, o polígono deverá ser fechado;
8. Também deverá existir a opção **Fechar área**;
9. Após o fechamento, o sistema deverá abrir o formulário de cadastro da área.

Durante o desenho, o sistema deverá permitir:

- Desfazer o último ponto;
- Cancelar o desenho;
- Reposicionar os pontos antes da confirmação;
- Aplicar zoom sem perder os pontos já criados;
- Exibir uma prévia da área que está sendo formada.

### 3.3 Cadastro da área

Após fechar o polígono, solicitar:

- Nome da área;
- Código da área;
- Tipo de área;
- Linha relacionada;
- Responsável;
- Cor de identificação;
- Descrição opcional;
- Status;
- Meta de OEE, quando aplicável.

Exemplos de tipos de área:

- Preparação;
- Processo;
- Inspeção;
- Embalagem;
- Utilidades;
- Alimentação de materiais;
- Área restrita;
- Segurança;
- Armazenamento temporário.

### 3.4 Identificação automática dos equipamentos

Após a criação ou alteração do polígono, o sistema deverá identificar automaticamente os equipamentos posicionados dentro dos limites da área.

O sistema deverá apresentar uma confirmação, por exemplo:

> Foram identificados 8 equipamentos dentro desta área. Confirme os equipamentos que deverão ser vinculados.

O usuário poderá:

- Confirmar todos os equipamentos;
- Desmarcar equipamentos;
- Adicionar equipamentos próximos;
- Manter equipamentos sem área definida;
- Transferir equipamentos vinculados a outra área.

O vínculo automático deverá considerar a coordenada central do equipamento.

Quando um equipamento estiver parcialmente sobre duas áreas, o sistema deverá solicitar que o usuário escolha a área principal.

### 3.5 Alteração do perímetro

Após a criação, usuários autorizados poderão:

- Selecionar a área;
- Mover um vértice;
- Adicionar um vértice entre dois pontos;
- Remover um vértice;
- Mover o polígono completo;
- Alterar nome, tipo ou cor;
- Duplicar a área;
- Bloquear a área contra edição;
- Inativar a área.

Quando o perímetro for alterado, o sistema deverá informar:

- Equipamentos que entraram na área;
- Equipamentos que saíram da área;
- Equipamentos que ficaram sobrepostos;
- Registros abertos potencialmente afetados.

As alterações somente deverão ser aplicadas após confirmação do usuário.

### 3.6 Formas auxiliares de desenho

Além do polígono por pontos, o sistema poderá disponibilizar:

- Retângulo;
- Quadrado;
- Círculo;
- Linha ou corredor;
- Desenho livre.

O polígono por pontos deverá permanecer como método padrão por permitir representar áreas industriais irregulares com maior precisão.

### 3.7 Sobreposição de áreas

Por padrão, áreas produtivas do mesmo nível não deverão se sobrepor.

Quando houver sobreposição, o sistema deverá:

1. Destacar visualmente a região conflitante;
2. Informar quais áreas estão envolvidas;
3. Impedir a publicação até que o conflito seja resolvido.

A sobreposição poderá ser permitida apenas para camadas de natureza diferente, por exemplo:

- Área produtiva;
- Zona de segurança;
- Rota de circulação;
- Área de risco;
- Área de armazenamento temporário.

Cada área deverá possuir um campo de categoria ou camada para controlar essa regra.

### 3.8 Salvamento e publicação

Durante a edição, o sistema deverá:

- Salvar alterações automaticamente como rascunho;
- Permitir desfazer e refazer;
- Informar alterações ainda não publicadas;
- Permitir descartar o rascunho;
- Permitir publicar uma nova versão do mapa.

Somente a versão publicada deverá aparecer para os usuários no modo de consulta.

Cada publicação deverá registrar:

- Número da versão;
- Data e hora;
- Usuário responsável;
- Descrição da alteração;
- Áreas criadas, alteradas ou inativadas;
- Equipamentos reposicionados ou transferidos.
