# Linha 360° · Força de trabalho e conhecimento

Estado: proposta · atualizado 2026-12-05

Parte 5 de 18 da [especificação funcional](../linha-360-especificacao.md) (§8).

## 8. Força de trabalho e conhecimento por equipamento

A Linha 360° deverá permitir visualizar e gerenciar a força de trabalho vinculada às áreas, postos e equipamentos.

A funcionalidade deverá responder:

- Quem está alocado em cada área ou equipamento;
- Quem está disponível no turno;
- Quem possui conhecimento para operar cada máquina;
- Qual é o nível de conhecimento de cada pessoa;
- Onde existem lacunas de cobertura;
- Quais equipamentos dependem de uma única pessoa;
- Quais habilitações estão vencidas ou próximas do vencimento.

A alocação operacional e a matriz de conhecimentos deverão ser tratadas como informações diferentes.

- **Alocação:** indica onde a pessoa está trabalhando em determinado período.
- **Conhecimento:** indica em quais atividades e equipamentos a pessoa está habilitada.

### 8.1 Cadastro das competências

O sistema deverá permitir vincular uma pessoa a um equipamento por tipo de competência.

Tipos mínimos:

- Operação;
- Setup;
- Limpeza;
- Inspeção;
- Ajuste;
- Manutenção autônoma;
- Manutenção técnica;
- Qualidade;
- Segurança;
- Investigação de falhas;
- Treinamento de outras pessoas.

Uma pessoa poderá possuir níveis diferentes para o mesmo equipamento.

Exemplo:

- Operação: nível 4;
- Setup: nível 3;
- Limpeza: nível 4;
- Manutenção autônoma: nível 2;
- Manutenção técnica: nível 0.

### 8.2 Escala de conhecimento

Utilizar a seguinte escala:

- **Nível 0 — Sem conhecimento:** não treinado ou não autorizado;
- **Nível 1 — Em treinamento:** iniciou a capacitação;
- **Nível 2 — Habilitado com acompanhamento:** executa com suporte;
- **Nível 3 — Habilitado:** executa de forma autônoma;
- **Nível 4 — Especialista:** domina a atividade e apoia outras pessoas;
- **Nível 5 — Instrutor:** autorizado a avaliar, treinar e certificar.

A administração deverá poder alterar os nomes dos níveis sem modificar sua ordem.

### 8.3 Dados da competência

Cada vínculo deverá registrar:

- Pessoa;
- Equipamento;
- Componente, quando aplicável;
- Tipo de competência;
- Nível;
- Status;
- Data da avaliação;
- Avaliador;
- Data de validade;
- Treinamento relacionado;
- Evidência ou certificado;
- Observação;
- Restrições;
- Data da última utilização prática;
- Necessidade de reciclagem.

Estados possíveis:

- Não iniciado;
- Em treinamento;
- Aguardando avaliação;
- Habilitado;
- Vencimento próximo;
- Vencido;
- Suspenso;
- Inativo.

### 8.4 Regras de validade

O sistema deverá permitir definir validade por:

- Tipo de competência;
- Equipamento;
- Treinamento;
- Exigência de segurança;
- Exigência de qualidade;
- Regra interna.

Alertas mínimos:

- Vencimento em até 90 dias;
- Vencimento em até 60 dias;
- Vencimento em até 30 dias;
- Competência vencida;
- Evidência ausente;
- Avaliação pendente.

Uma competência vencida não deverá ser considerada cobertura válida.

### 8.5 Alocação da força de trabalho

O usuário autorizado deverá conseguir alocar uma pessoa:

- Na linha;
- Em uma área;
- Em um equipamento;
- Em um posto de trabalho;
- Em uma atividade temporária;
- Como apoio a mais de um equipamento.

A alocação poderá ser realizada por:

- Arrastar e soltar;
- Formulário;
- Escala importada;
- Integração com sistema de turnos;
- Cópia da alocação do turno anterior;
- Modelo de equipe predefinido.

Ao alocar uma pessoa, registrar:

- Linha;
- Área;
- Equipamento ou posto;
- Turno;
- Data e hora inicial;
- Data e hora final;
- Função;
- Tipo de alocação;
- Responsável pela alocação.

### 8.6 Validação antes da alocação

Ao posicionar uma pessoa em um equipamento, o sistema deverá verificar:

- Nível de competência requerido;
- Nível atual da pessoa;
- Validade da competência;
- Restrições;
- Disponibilidade;
- Conflito com outra alocação;
- Exigência de acompanhamento.

Exemplos de alertas:

> A pessoa está em treinamento e exige acompanhamento de um profissional nível 3 ou superior.

> A habilitação para setup está vencida.

> A pessoa já está alocada em outro equipamento no mesmo período.

O sistema deverá diferenciar:

- **Bloqueio:** alocação não permitida;
- **Alerta:** alocação permitida mediante justificativa;
- **Informação:** condição apresentada sem impedir a alocação.

### 8.7 Requisitos mínimos por equipamento

Cada equipamento deverá permitir definir a cobertura mínima necessária.

Exemplo:

- Dois operadores com Operação nível 3 ou superior;
- Uma pessoa com Setup nível 3 ou superior;
- Uma pessoa com Manutenção Autônoma nível 2 ou superior;
- Um especialista nível 4 disponível na área;
- Um instrutor nível 5 disponível no turno.

Os requisitos poderão variar por:

- Turno;
- Produto;
- Processo;
- Estado operacional;
- Tipo de atividade;
- Situação de setup;
- Manutenção planejada.

### 8.8 Cobertura de conhecimento

O sistema deverá calcular a cobertura comparando:

- Competências exigidas;
- Pessoas disponíveis;
- Pessoas alocadas;
- Validade das habilitações;
- Nível mínimo;
- Quantidade mínima de pessoas.

Estados sugeridos:

- **Cobertura adequada:** todos os requisitos atendidos;
- **Cobertura parcial:** operação possível com alerta;
- **Cobertura insuficiente:** requisito obrigatório não atendido;
- **Dependência crítica:** apenas uma pessoa atende ao requisito;
- **Sem cadastro:** requisitos ou competências não configurados.

### 8.9 Modo visual de competências

A Linha 360° deverá possuir a camada **Pessoas e competências**.

Nesse modo, cada equipamento deverá apresentar:

- Verde: cobertura adequada;
- Amarelo: cobertura parcial;
- Vermelho: cobertura insuficiente;
- Roxo: dependência crítica de uma única pessoa;
- Cinza: requisitos ou competências não cadastrados.

Ao selecionar um equipamento, exibir:

- Pessoas alocadas;
- Pessoas habilitadas no turno;
- Especialistas disponíveis;
- Pessoas em treinamento;
- Competências ausentes;
- Habilitações próximas do vencimento;
- Requisitos mínimos;
- Percentual de cobertura.

### 8.10 Consulta por pessoa

Ao selecionar uma pessoa, o mapa deverá destacar:

- Equipamentos em que está habilitada;
- Tipo de competência;
- Nível;
- Validade;
- Equipamento em que está alocada;
- Equipamentos em que pode atuar como apoio;
- Competências em treinamento;
- Competências vencidas.

O usuário deverá conseguir alternar entre:

- Visualização por equipamento;
- Visualização por pessoa;
- Visualização por competência;
- Visualização por turno.

### 8.11 Matriz de conhecimento

A Linha 360° deverá disponibilizar uma matriz contendo:

- Pessoas nas linhas;
- Equipamentos ou competências nas colunas;
- Nível de conhecimento nas células;
- Status de validade;
- Filtros por área, turno, função e competência.

A matriz deverá permitir identificar:

- Equipamentos sem pessoas habilitadas;
- Pessoas com múltiplas competências;
- Dependência de especialistas;
- Necessidades de treinamento;
- Competências vencidas;
- Sucessores potenciais;
- Cobertura entre turnos.

### 8.12 Plano de desenvolvimento

A partir das lacunas identificadas, o sistema deverá permitir criar:

- Necessidade de treinamento;
- Plano de capacitação;
- Avaliação prática;
- Reciclagem;
- Acompanhamento;
- Ação de desenvolvimento.

O plano deverá poder ser relacionado a:

- Pessoa;
- Equipamento;
- Competência;
- Nível atual;
- Nível desejado;
- Responsável pelo treinamento;
- Instrutor;
- Prazo;
- Evidência de conclusão.

### 8.13 Indicadores de pessoas e competências

Indicadores mínimos:

- Cobertura geral da linha;
- Cobertura por turno;
- Equipamentos sem operador habilitado;
- Equipamentos com dependência crítica;
- Competências vencidas;
- Competências próximas do vencimento;
- Pessoas em treinamento;
- Planos de capacitação atrasados;
- Quantidade de especialistas;
- Quantidade de instrutores;
- Percentual de polivalência;
- Percentual de atendimento aos requisitos mínimos.

### 8.14 Histórico e rastreabilidade

O sistema deverá manter histórico de:

- Alterações de nível;
- Avaliações;
- Aprovações;
- Suspensões;
- Vencimentos;
- Renovações;
- Evidências anexadas;
- Alocações;
- Transferências;
- Exceções autorizadas;
- Justificativas;
- Responsáveis pelas alterações.

A atualização de uma competência não deverá apagar avaliações anteriores.

### 8.15 Permissões

As permissões deverão separar:

- Consultar competências;
- Alocar pessoas;
- Criar treinamento;
- Registrar avaliação;
- Aprovar habilitação;
- Suspender competência;
- Alterar requisitos mínimos;
- Consultar evidências;
- Exportar matriz de conhecimento.

Dados pessoais deverão ser limitados ao necessário para a gestão operacional. Informações pessoais não relacionadas à atividade não deverão aparecer na Linha 360°.
