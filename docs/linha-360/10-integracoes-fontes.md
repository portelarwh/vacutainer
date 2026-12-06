# Linha 360° · Integrações e fontes de dados

Estado: proposta · atualizado 2026-12-05

Parte 10 de 18 da [especificação funcional](../linha-360-especificacao.md) (§13).

## 13. Integrações, fontes de dados e atualização

A Linha 360° deverá funcionar como uma camada integrada de visualização e interação.

A funcionalidade não deverá duplicar cadastros, indicadores ou registros já existentes na plataforma ou em sistemas externos. Sempre que possível, deverá utilizar as fontes oficiais e manter apenas os vínculos necessários para representação espacial.

### 13.1 Princípio de fonte oficial

Cada informação apresentada deverá possuir uma fonte oficial definida.

Exemplos:

- Equipamentos: cadastro oficial de equipamentos;
- Pessoas: cadastro oficial de usuários ou colaboradores;
- Turnos e escalas: módulo de força de trabalho;
- Produção: módulo de produção;
- Paradas: módulo de apontamentos ou sistema supervisório;
- OEE: motor oficial de cálculo de OEE;
- Ordens de serviço: módulo de manutenção ou sistema externo;
- Checklists: módulo de checklists;
- Problemas: módulo de problemas e anomalias;
- Ações: módulo de planos de ação;
- Qualidade: módulo de qualidade;
- Competências: matriz oficial de conhecimento;
- Documentos: repositório oficial de documentos;
- Metas: cadastro oficial de metas e parâmetros.

A Linha 360° deverá registrar a origem de cada informação apresentada.

### 13.2 Dados mantidos pela Linha 360°

A Linha 360° deverá armazenar diretamente apenas os dados específicos da representação espacial e da experiência da página.

Exemplos:

- Coordenadas dos equipamentos;
- Dimensões e rotação;
- Polígonos das áreas;
- Imagem de fundo;
- Pontos fixos;
- Vínculos espaciais;
- Configuração das camadas;
- Visualizações salvas;
- Preferências do usuário;
- Histórico das versões do mapa;
- Configurações do mapa de calor;
- Agrupamentos visuais;
- Vigência dos posicionamentos.

Dados operacionais não deverão ser copiados sem necessidade.

### 13.3 Integração com equipamentos

A integração com o cadastro de equipamentos deverá fornecer:

- Identificador único;
- Código;
- Nome;
- Tipo;
- Linha;
- Área cadastrada;
- Status;
- Papel no processo;
- Hierarquia;
- Equipamento principal;
- Componentes;
- Foto;
- Documentos técnicos;
- Status de atividade.

Quando um equipamento for inativado no cadastro oficial, a Linha 360° deverá:

1. Manter o histórico;
2. Identificar o equipamento como inativo;
3. Impedir novos registros incompatíveis;
4. Permitir sua retirada do mapa;
5. Preservar os eventos anteriores.

### 13.4 Integração com produção

A integração com Produção deverá fornecer, quando disponível:

- Estado operacional;
- Ordem de produção;
- Produto;
- Lote;
- Meta;
- Quantidade produzida;
- Quantidade aprovada;
- Quantidade rejeitada;
- Ritmo atual;
- Velocidade de referência;
- Turno;
- Início e fim da produção;
- Tempo programado;
- Tempo produtivo.

Os estados operacionais deverão seguir a classificação oficial da plataforma, por exemplo:

- Produzindo;
- Parado;
- Bloqueado;
- Ocioso.

A Linha 360° não deverá criar uma classificação paralela para esses estados.

### 13.5 Integração com paradas

A integração com o módulo de paradas deverá fornecer:

- Identificador do evento;
- Equipamento;
- Início;
- Fim;
- Duração;
- Categoria;
- Motivo;
- Estado;
- Turno;
- Produto;
- Lote;
- Responsável pelo apontamento;
- Origem;
- Impacto;
- Registro relacionado.

Paradas abertas deverão ser atualizadas enquanto estiverem em andamento.

Correções realizadas no módulo de origem deverão ser refletidas na Linha 360°.

### 13.6 Integração com OEE

A integração com o cálculo de OEE deverá fornecer:

- OEE;
- Disponibilidade;
- Performance;
- Qualidade;
- Meta;
- Período;
- Nível do cálculo;
- Equipamento;
- Célula;
- Linha;
- Fonte;
- Data e hora do processamento;
- Status do cálculo.

O sistema deverá indicar se o valor é:

- Individual do equipamento;
- Consolidado do agrupamento;
- Herdado da célula;
- Herdado da linha;
- Calculado em tempo real;
- Consolidado após fechamento do período.

A Linha 360° não deverá recalcular o OEE utilizando lógica diferente da fonte oficial.

### 13.7 Integração com manutenção

A integração com Manutenção deverá fornecer:

- Número da ordem de serviço;
- Identificador externo;
- Equipamento;
- Tipo de manutenção;
- Prioridade;
- Status;
- Descrição;
- Solicitante;
- Responsável;
- Data de abertura;
- Prazo;
- Data de conclusão;
- Motivo da falha;
- Serviço realizado;
- Peças utilizadas;
- Tempo de reparo;
- Problema de origem.

Quando a ordem estiver em sistema externo, a Linha 360° deverá armazenar apenas:

- Identificador externo;
- Vínculo espacial;
- Dados necessários para apresentação;
- Data da última sincronização.

### 13.8 Integração com checklists

A integração com Checklists deverá fornecer:

- Identificador;
- Nome;
- Tipo;
- Frequência;
- Área;
- Equipamento;
- Responsável;
- Turno;
- Data prevista;
- Data de execução;
- Status;
- Resultado;
- Itens reprovados;
- Evidências;
- Problemas gerados;
- Ações geradas;
- Ordens de serviço geradas.

A execução deverá ocorrer no módulo oficial ou em um formulário integrado aberto pela Linha 360°.

### 13.9 Integração com problemas e ações

A integração deverá permitir:

- Criar problema pelo mapa;
- Consultar problema;
- Atualizar campos autorizados;
- Vincular equipamento;
- Vincular área;
- Vincular ordem de serviço;
- Criar ação;
- Consultar ação;
- Consultar prazo;
- Consultar responsável;
- Consultar evidências;
- Encerrar vínculo espacial sem excluir o registro.

Problemas e ações deverão manter o mesmo identificador utilizado em seus módulos de origem.

### 13.10 Integração com pessoas e turnos

A integração deverá fornecer:

- Identificador funcional;
- Nome;
- Função;
- Turno;
- Área;
- Disponibilidade;
- Ausência;
- Alocação prevista;
- Alocação atual;
- Restrições operacionais autorizadas;
- Status ativo ou inativo.

Somente os dados necessários à gestão da linha deverão ser disponibilizados.

Ausências e informações pessoais sensíveis não deverão ser detalhadas no mapa além do necessário para indicar disponibilidade operacional.

### 13.11 Integração com competências

A integração com a matriz de conhecimento deverá fornecer:

- Pessoa;
- Equipamento;
- Tipo de competência;
- Nível;
- Status;
- Validade;
- Avaliador;
- Treinamento;
- Evidência;
- Restrição;
- Necessidade de reciclagem.

Quando não existir um módulo oficial de competências, a Linha 360° poderá utilizar uma estrutura própria temporária, desde que definida como fonte oficial até a implantação do módulo definitivo.

### 13.12 Integração com qualidade

A integração com Qualidade deverá fornecer, quando aplicável:

- Desvio;
- Não conformidade;
- Defeito;
- Produto;
- Lote;
- Equipamento;
- Área;
- Quantidade rejeitada;
- Scrap;
- Retrabalho;
- Criticidade;
- Investigação;
- Responsável;
- Status;
- Ações;
- Evidências.

Informações restritas deverão respeitar as permissões do módulo de origem.

### 13.13 Integração com documentos

A Linha 360° deverá permitir relacionar documentos a:

- Linha;
- Área;
- Equipamento;
- Componente;
- Ponto de inspeção;
- Checklist;
- Problema;
- Ordem de serviço.

Exemplos:

- Procedimento operacional;
- Instrução de trabalho;
- Manual técnico;
- Desenho;
- Diagrama;
- Plano de manutenção;
- Documento de segurança;
- Formulário;
- Certificado.

A página deverá abrir sempre a versão vigente do documento e identificar quando existir uma nova versão.

### 13.14 Frequência de atualização

A frequência deverá ser definida por tipo de dado.

Referência inicial:

- Estado do equipamento: tempo real ou até 1 minuto;
- Parada em andamento: tempo real ou até 1 minuto;
- Produção: entre 1 e 5 minutos;
- OEE operacional: entre 1 e 5 minutos;
- Ordem de serviço: entre 5 e 15 minutos;
- Problemas e ações: após alteração ou até 5 minutos;
- Checklists: após execução ou até 5 minutos;
- Pessoas e alocação: após alteração ou até 5 minutos;
- Competências: após aprovação ou atualização;
- Documentos: conforme publicação;
- Dados históricos consolidados: conforme processamento oficial.

Esses intervalos deverão ser configuráveis conforme a capacidade de cada integração.

### 13.15 Atualização manual

O usuário deverá poder solicitar atualização manual dos dados.

A ação deverá:

- Atualizar somente as fontes necessárias;
- Informar o início da atualização;
- Informar o resultado;
- Manter os últimos dados válidos durante o processamento;
- Não duplicar registros;
- Identificar fontes que não responderam.

O botão de atualização não deverá executar recarga completa da página quando não for necessário.

### 13.16 Status da integração

Cada fonte deverá possuir um status:

- Disponível;
- Atualizando;
- Atrasada;
- Parcialmente disponível;
- Indisponível;
- Não configurada;
- Com erro.

O painel deverá informar:

- Fonte;
- Última comunicação;
- Última atualização válida;
- Quantidade de registros processados;
- Erro, quando aplicável;
- Próxima tentativa;
- Responsável técnico, quando definido.

### 13.17 Tratamento de dados desatualizados

Quando uma fonte estiver desatualizada:

- Manter o último dado válido;
- Marcar o dado como desatualizado;
- Exibir a data e hora do último valor;
- Não apresentar o valor como atual;
- Impedir decisões automáticas que dependam de informação atualizada;
- Registrar o incidente de integração.

Exemplo:

> OEE desatualizado. Último processamento válido: 15/11/2026 às 14:32.

### 13.18 Tratamento de dados ausentes

Dados ausentes não deverão ser convertidos automaticamente em zero.

O sistema deverá diferenciar:

- Valor igual a zero;
- Dado não disponível;
- Dado não aplicável;
- Integração não configurada;
- Falha de processamento;
- Período sem produção;
- Equipamento sem medição individual.

Essa diferenciação deverá ser mantida em cards, gráficos, mapas de calor e exportações.

### 13.19 Identificadores e prevenção de duplicidade

Cada entidade deverá possuir um identificador único e estável.

A integração deverá prevenir:

- Equipamento duplicado;
- Pessoa duplicada;
- Ordem de serviço duplicada;
- Problema duplicado;
- Evento de parada duplicado;
- Checklist duplicado;
- Vínculo espacial duplicado.

Quando existirem identificadores internos e externos, ambos deverão ser armazenados.

### 13.20 Sincronização e conflitos

Quando o mesmo registro for alterado na Linha 360° e no módulo de origem:

- O módulo oficial deverá prevalecer nos campos sob sua responsabilidade;
- A Linha 360° deverá manter os dados espaciais sob sua responsabilidade;
- Conflitos deverão ser registrados;
- O usuário deverá ser informado quando uma alteração não puder ser aplicada;
- Nenhuma atualização deverá sobrescrever silenciosamente uma informação mais recente.

### 13.21 Monitoramento das integrações

A administração deverá possuir uma visão contendo:

- Integrações configuradas;
- Status;
- Última execução;
- Duração;
- Registros processados;
- Registros rejeitados;
- Erros;
- Tentativas;
- Taxa de sucesso;
- Tempo desde a última atualização válida.

Deverão existir alertas para:

- Integração interrompida;
- Aumento de erros;
- Dados atrasados;
- Divergência de identificadores;
- Registros rejeitados;
- Tempo de processamento acima do esperado;
- Ausência de dados em equipamento ativo.

### 13.22 Contingência

Quando uma integração estiver indisponível, o sistema deverá:

1. Manter o mapa acessível;
2. Preservar a última informação válida;
3. Identificar os dados desatualizados;
4. Permitir registros manuais autorizados, quando aplicável;
5. Armazenar operações pendentes;
6. Sincronizar as operações após o retorno;
7. Evitar duplicidade durante a sincronização;
8. Registrar todas as ações realizadas em contingência.

Registros manuais de contingência deverão ser identificados pela origem e pelo usuário responsável.
