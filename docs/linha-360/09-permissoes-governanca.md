# Linha 360° · Permissões, governança e rastreabilidade

Estado: proposta · atualizado 2026-12-05

Parte 9 de 18 da [especificação funcional](../linha-360-especificacao.md) (§12).

## 12. Permissões, governança e rastreabilidade

A Linha 360° deverá possuir controle de acesso por perfil e por tipo de ação.

As permissões deverão distinguir claramente:

- Consulta de informações;
- Criação de registros;
- Atualização de registros;
- Posicionamento de pessoas;
- Edição do mapa;
- Alteração de áreas;
- Publicação de versões;
- Administração das regras.

O acesso a uma informação não deverá conceder automaticamente permissão para alterá-la.

### 12.1 Perfis de acesso

A solução deverá considerar, no mínimo, os seguintes perfis:

#### Visualizador

Poderá:

- Consultar o mapa;
- Aplicar filtros;
- Alternar modos de visualização;
- Consultar áreas e equipamentos;
- Abrir detalhes;
- Consultar indicadores permitidos;
- Utilizar pesquisa;
- Visualizar registros autorizados.

Não poderá:

- Criar registros;
- Alterar posicionamentos;
- Editar áreas;
- Publicar versões;
- Alterar competências;
- Alocar pessoas.

#### Operador

Poderá:

- Executar checklists;
- Criar problemas;
- Registrar anomalias;
- Inserir observações;
- Adicionar fotos;
- Consultar equipamentos;
- Consultar documentos operacionais;
- Atualizar registros próprios, conforme regra;
- Informar ocorrência em um ponto do mapa.

Não poderá alterar a estrutura oficial do mapa.

#### Líder ou supervisor

Poderá:

- Consultar todos os dados operacionais permitidos;
- Criar problemas, ações e checklists;
- Definir responsáveis;
- Atualizar prioridades;
- Posicionar ou realocar pessoas;
- Consultar competências;
- Autorizar exceções operacionais;
- Corrigir vínculos de localização;
- Acompanhar pendências;
- Consultar indicadores da linha.

A edição estrutural do mapa dependerá de permissão adicional.

#### Manutenção

Poderá:

- Criar solicitação de manutenção;
- Vincular ordem de serviço;
- Atualizar informações de manutenção;
- Consultar equipamentos;
- Consultar problemas relacionados;
- Visualizar documentos técnicos;
- Adicionar evidências;
- Atualizar status permitido;
- Consultar histórico de falhas;
- Consultar MTTR e MTBF.

#### Qualidade

Poderá:

- Criar desvios;
- Registrar não conformidades;
- Vincular produto e lote;
- Criar ações;
- Consultar checklists de qualidade;
- Consultar rejeições e scrap;
- Registrar investigação;
- Adicionar evidências;
- Atualizar registros de qualidade permitidos.

#### Segurança

Poderá:

- Registrar riscos;
- Registrar condições inseguras;
- Criar pontos de inspeção;
- Criar ações;
- Definir áreas restritas;
- Consultar bloqueios;
- Adicionar evidências;
- Atualizar registros de segurança permitidos.

#### Gestor de competências

Poderá:

- Consultar a matriz de conhecimento;
- Registrar avaliações;
- Alterar níveis;
- Aprovar habilitações;
- Suspender competências;
- Criar planos de treinamento;
- Atualizar validade;
- Anexar evidências;
- Definir requisitos mínimos, quando autorizado.

#### Editor do mapa

Poderá:

- Alterar imagem de fundo;
- Criar e editar áreas;
- Posicionar equipamentos;
- Ajustar dimensões e rotação;
- Criar pontos fixos;
- Resolver sobreposições;
- Salvar rascunhos;
- Preparar uma versão para publicação.

Não deverá publicar uma versão sem a permissão específica de publicação.

#### Publicador do mapa

Poderá:

- Revisar alterações;
- Comparar versões;
- Aprovar ou rejeitar rascunhos;
- Publicar nova versão;
- Restaurar versão anterior;
- Registrar justificativa da publicação.

#### Administrador

Poderá:

- Configurar permissões;
- Configurar perfis;
- Definir regras de negócio;
- Definir escalas e limites;
- Configurar integrações;
- Gerenciar camadas;
- Configurar pesos do mapa de calor;
- Configurar alertas;
- Gerenciar versões;
- Consultar logs;
- Executar correções administrativas permitidas.

### 12.2 Permissões específicas

Além dos perfis, o sistema deverá possuir permissões específicas para:

- Visualizar Linha 360°;
- Visualizar OEE;
- Visualizar dados de pessoas;
- Visualizar competências;
- Visualizar documentos;
- Criar problema;
- Criar ordem de serviço;
- Criar ação;
- Criar checklist;
- Executar checklist;
- Registrar desvio de qualidade;
- Registrar risco de segurança;
- Vincular registro existente;
- Corrigir localização;
- Posicionar pessoa;
- Alocar pessoa;
- Alterar competência;
- Aprovar competência;
- Editar mapa;
- Editar áreas;
- Posicionar equipamentos;
- Publicar mapa;
- Restaurar versão;
- Exportar dados;
- Compartilhar visualização;
- Administrar configurações.

As permissões deverão ser combináveis para atender funções específicas sem necessidade de criar novos perfis completos.

### 12.3 Escopo das permissões

As permissões deverão poder ser limitadas por:

- Unidade;
- Planta;
- Linha;
- Área;
- Turno;
- Tipo de equipamento;
- Tipo de registro;
- Função;
- Módulo;
- Período.

Exemplo:

Uma liderança poderá alterar a alocação de pessoas somente na linha sob sua responsabilidade.

### 12.4 Separação entre consulta e edição

O sistema deverá possuir dois estados claramente identificados:

#### Modo de consulta

- Não permite movimentar áreas ou equipamentos;
- Não permite alterar dimensões;
- Não permite editar polígonos;
- Não permite reposicionar registros acidentalmente;
- Mantém disponíveis as ações operacionais autorizadas.

#### Modo de edição

- Exige permissão específica;
- Apresenta ferramentas de desenho;
- Permite movimentação estrutural;
- Salva alterações como rascunho;
- Não altera a versão publicada até a publicação formal.

A entrada no modo de edição deverá ser visualmente evidente.

### 12.5 Fluxo de publicação do mapa

A publicação deverá seguir:

1. Editor realiza as alterações;
2. Sistema salva o conteúdo como rascunho;
3. Sistema executa validações automáticas;
4. Editor envia para revisão;
5. Publicador revisa as diferenças;
6. Publicador aprova ou rejeita;
7. Se aprovado, uma nova versão é publicada;
8. A versão anterior permanece disponível no histórico.

A administração poderá permitir publicação direta em ambientes ou linhas de menor criticidade.

### 12.6 Validações antes da publicação

Antes de publicar, verificar:

- Áreas sem nome;
- Polígonos inválidos;
- Áreas produtivas sobrepostas;
- Equipamentos sobrepostos;
- Equipamentos fora do mapa;
- Equipamentos sem área;
- Equipamentos duplicados;
- Registros sem origem;
- Pontos fixos inválidos;
- Imagem de fundo ausente;
- Vínculos inconsistentes;
- Alterações que afetem registros abertos;
- Camadas obrigatórias desativadas.

O sistema deverá separar:

- Erros que impedem publicação;
- Alertas que exigem confirmação;
- Informações que não impedem publicação.

### 12.7 Histórico de versões

Cada versão deverá registrar:

- Número da versão;
- Status;
- Data de criação;
- Data de publicação;
- Usuário editor;
- Usuário publicador;
- Motivo da alteração;
- Resumo das modificações;
- Áreas criadas;
- Áreas alteradas;
- Áreas inativadas;
- Equipamentos movimentados;
- Equipamentos adicionados;
- Equipamentos removidos do mapa;
- Imagem de fundo alterada;
- Pontos fixos alterados;
- Validações realizadas.

### 12.8 Comparação entre versões

O usuário autorizado deverá conseguir comparar duas versões.

A comparação deverá destacar:

- Posição anterior e atual dos equipamentos;
- Perímetros alterados;
- Áreas criadas ou removidas;
- Alterações na imagem de fundo;
- Pontos adicionados ou removidos;
- Mudanças de vínculos;
- Configurações modificadas.

As diferenças deverão ser apresentadas visualmente no mapa e também em uma lista.

### 12.9 Restauração de versão

O sistema deverá permitir restaurar uma versão anterior.

A restauração deverá:

1. Criar um novo rascunho com base na versão escolhida;
2. Não apagar o histórico posterior;
3. Exigir justificativa;
4. Executar novamente as validações;
5. Exigir nova publicação.

A versão anterior não deverá substituir diretamente a versão atual sem rastreabilidade.

### 12.10 Auditoria das ações

Deverão ser auditadas:

- Criação e alteração de áreas;
- Movimentação de equipamentos;
- Alteração da imagem de fundo;
- Posicionamento de pessoas;
- Alteração de competências;
- Criação de registros pelo mapa;
- Vinculação de registros;
- Correção de localização;
- Remoção de elementos do mapa;
- Alteração de permissões;
- Alteração de regras;
- Publicação;
- Restauração;
- Exportação de dados;
- Exceções autorizadas.

### 12.11 Informações do log

Cada evento de auditoria deverá registrar:

- Usuário;
- Data e hora;
- Tipo de ação;
- Módulo;
- Registro afetado;
- Valor anterior;
- Novo valor;
- Linha;
- Área;
- Equipamento;
- Origem da alteração;
- Justificativa, quando necessária;
- Identificador da sessão ou transação;
- Resultado da operação.

### 12.12 Consulta da auditoria

Usuários autorizados deverão poder filtrar o histórico por:

- Data;
- Usuário;
- Linha;
- Área;
- Equipamento;
- Tipo de ação;
- Tipo de registro;
- Versão;
- Resultado;
- Origem;
- Criticidade.

O histórico deverá permitir localizar no mapa o elemento relacionado à alteração.

### 12.13 Regras para exclusão

Registros integrados não deverão ser excluídos diretamente pela Linha 360°.

Quando o usuário remover um elemento do mapa:

- O cadastro original deverá permanecer;
- O histórico deverá permanecer;
- O vínculo espacial poderá ser encerrado;
- A data final de validade deverá ser registrada;
- O motivo poderá ser obrigatório;
- Registros dependentes deverão ser verificados.

Quando a exclusão definitiva for permitida pelo módulo de origem, deverá exigir permissão específica e confirmação.

### 12.14 Vigência dos vínculos

Os vínculos espaciais deverão possuir período de vigência.

Exemplos:

- Equipamento na área A até determinada data;
- Equipamento transferido para a área B;
- Pessoa alocada durante um turno;
- Área válida em uma versão específica;
- Checklist vinculado a um posto durante determinado período.

Dados históricos deverão utilizar o vínculo válido na data do evento.

### 12.15 Proteção dos dados de pessoas

A Linha 360° deverá apresentar somente os dados pessoais necessários para a gestão operacional.

Poderão ser exibidos:

- Nome;
- Identificação funcional autorizada;
- Função;
- Turno;
- Área;
- Alocação;
- Competências profissionais;
- Status das habilitações.

Não deverão ser apresentados dados pessoais sem relação com a operação.

O acesso às evidências e certificados deverá possuir permissão específica.

### 12.16 Falhas e tentativas não autorizadas

O sistema deverá registrar:

- Tentativas de acesso sem permissão;
- Tentativas de alteração bloqueadas;
- Falhas de publicação;
- Erros de integração;
- Alterações não concluídas;
- Conflitos de versão;
- Operações rejeitadas.

A mensagem ao usuário deverá explicar a restrição sem expor informações sensíveis.

### 12.17 Conflito de edição

Quando dois usuários editarem o mesmo mapa:

- O sistema deverá informar que existe outra edição ativa;
- As alterações não deverão ser sobrescritas silenciosamente;
- O usuário deverá visualizar quem está editando;
- Conflitos deverão ser apresentados para resolução;
- A publicação deverá utilizar controle de versão.

Para alterações estruturais, o sistema poderá permitir somente um editor ativo por versão.

### 12.18 Responsabilidades administrativas

A administração deverá definir:

- Proprietário funcional da Linha 360°;
- Responsável pelo mapa de cada linha;
- Responsável pela publicação;
- Responsável pelas regras de competência;
- Responsável pelos indicadores;
- Responsável pelas integrações;
- Frequência de revisão do mapa;
- Frequência de revisão das permissões;
- Prazo de retenção do histórico;
- Regras de contingência.

Essas responsabilidades deverão ser documentadas e revisadas periodicamente.
