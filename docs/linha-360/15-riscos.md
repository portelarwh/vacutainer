# Linha 360° · Riscos e mitigações

Estado: proposta · atualizado 2026-12-05

Parte 15 de 18 da [especificação funcional](../linha-360-especificacao.md) (§20).

### 20.1 Classificação dos riscos

Os riscos deverão ser classificados por:

#### Probabilidade

- Baixa;
- Média;
- Alta.

#### Impacto

- Baixo;
- Médio;
- Alto;
- Crítico.

#### Situação

- Identificado;
- Em análise;
- Com plano de mitigação;
- Em tratamento;
- Monitorado;
- Resolvido;
- Aceito.

#### Prioridade

A prioridade deverá considerar a combinação entre:

- Probabilidade;
- Impacto;
- Proximidade;
- Dependência;
- Capacidade de detecção;
- Possibilidade de recuperação.

---

### 20.2 Risco de baixa qualidade do cadastro de equipamentos

#### Descrição

Equipamentos podem apresentar:

- Código ausente;
- Código duplicado;
- Nome inconsistente;
- Linha incorreta;
- Área não definida;
- Equipamento inativo mantido como ativo;
- Componentes sem hierarquia;
- Diferentes identificadores entre sistemas.

#### Impactos possíveis

- Equipamentos duplicados no mapa;
- Falha de integração;
- OEE relacionado ao equipamento incorreto;
- Ordens de serviço sem vínculo;
- Paradas sem localização;
- Histórico inconsistente;
- Dificuldade para aplicar filtros.

#### Mitigação

- Realizar diagnóstico prévio do cadastro;
- Definir identificador oficial;
- Corrigir duplicidades;
- Definir proprietário do cadastro;
- Criar relatório de inconsistências;
- Bloquear importações sem identificador;
- Manter tabela controlada de correspondência entre sistemas;
- Validar os equipamentos antes do posicionamento no mapa.

#### Responsável sugerido

- Engenharia;
- Manutenção;
- Administração da plataforma;
- Tecnologia da informação.

---

### 20.3 Risco de ausência de vínculo entre eventos e equipamentos

#### Descrição

Problemas, paradas, ordens de serviço, checklists ou ações podem existir sem `equipmentId` ou com identificação incompatível.

#### Impactos possíveis

- Mapa de calor incompleto;
- Indicadores por equipamento incorretos;
- Registros não localizados;
- Pareto parcial;
- Perda de rastreabilidade;
- Comparações inválidas.

#### Mitigação

- Tornar o equipamento obrigatório quando aplicável;
- Permitir registro em área ou ponto quando não houver equipamento;
- Criar fila de registros sem localização;
- Disponibilizar correção manual controlada;
- Criar regras de associação automática;
- Auditar alterações;
- Medir o percentual de registros localizados.

#### Indicador recomendado

    Percentual de registros com localização =
    registros com localização válida / total de registros aplicáveis × 100

Meta inicial sugerida para operação estável:

- Mínimo de 95% para paradas;
- Mínimo de 90% para ordens de serviço;
- Mínimo de 90% para problemas operacionais;
- 100% para checklists criados diretamente pela Linha 360°.

As metas definitivas deverão ser aprovadas pelos responsáveis pelos dados.

---

### 20.4 Risco de OEE por equipamento indisponível

#### Descrição

Alguns equipamentos podem não possuir:

- Ponto de medição;
- Contador de produção;
- Sinal de estado;
- Tempo programado;
- Ciclo ideal;
- Registro de qualidade;
- Regra individual de OEE.

#### Impactos possíveis

- Exibição indevida do OEE da linha como OEE individual;
- Comparações incorretas;
- Equipamentos sem indicador;
- Interpretação errada do desempenho;
- Mapa de calor incompleto.

#### Mitigação

- Classificar a disponibilidade de OEE por equipamento;
- Identificar claramente valores herdados;
- Não substituir dados ausentes por zero;
- Não apresentar OEE geral como individual;
- Criar plano de instrumentação;
- Definir quais equipamentos participam do cálculo;
- Validar as regras de cálculo com Produção e Controladoria;
- Informar a fonte e a última atualização.

#### Classificações recomendadas

- OEE individual disponível;
- OEE consolidado disponível;
- OEE herdado da célula;
- OEE herdado da linha;
- Equipamento fora do cálculo;
- Medição não configurada;
- Dados insuficientes.

---

### 20.5 Risco de mapa visualmente sobrecarregado

#### Descrição

A exibição simultânea de equipamentos, pessoas, problemas, OEE, checklists, ordens de serviço, ações e mapa de calor pode tornar a tela difícil de utilizar.

#### Impactos possíveis

- Perda de leitura;
- Dificuldade para localizar itens;
- Baixa adoção;
- Erros de seleção;
- Desempenho reduzido;
- Rejeição pelo usuário.

#### Mitigação

- Utilizar modos de visualização;
- Utilizar camadas;
- Definir camadas padrão por modo;
- Agrupar registros;
- Ajustar detalhes conforme o zoom;
- Manter painéis recolhíveis;
- Exibir exceções prioritárias;
- Disponibilizar a opção **Mostrar somente críticos**;
- Validar o protótipo com usuários de diferentes áreas.

#### Regra

A visão inicial não deverá tentar mostrar todas as informações disponíveis.

---

### 20.6 Risco de baixa precisão no desenho das áreas

#### Descrição

O usuário pode criar:

- Polígono com poucos pontos;
- Área autointersectada;
- Área fora do mapa;
- Sobreposição não intencional;
- Área que corta equipamentos;
- Área diferente da condição física real.

#### Mitigação

- Exibir prévia;
- Permitir zoom durante o desenho;
- Permitir edição dos pontos;
- Bloquear autointerseção;
- Destacar sobreposição;
- Identificar equipamentos parcialmente cobertos;
- Exigir revisão antes da publicação;
- Manter histórico de versões;
- Permitir bloqueio da área após validação.

---

### 20.7 Risco de movimentação acidental

#### Descrição

Equipamentos, áreas, pessoas ou registros podem ser movimentados involuntariamente durante a consulta.

#### Mitigação

- Separar consulta e edição;
- Bloquear arraste estrutural no modo de consulta;
- Utilizar confirmação;
- Permitir desfazer;
- Salvar em rascunho;
- Exigir publicação;
- Registrar auditoria;
- Bloquear elementos validados;
- Solicitar justificativa para alterações críticas.

---

### 20.8 Risco de interpretação incorreta do mapa de calor

> Atualização (2026-12-05): a planta atual colore ITP e Utilização pela meta, não por escala relativa (L-02 em [ESCOPO-EQUIPAMENTOS](../ESCOPO-EQUIPAMENTOS.md)). O mapa de calor desta seção segue como proposta, não construída.

#### Descrição

Uma área com maior quantidade de ocorrências pode ser considerada mais crítica mesmo quando os eventos possuem baixo impacto.

#### Mitigação

- Separar quantidade, impacto e índice ponderado;
- Exibir o método utilizado;
- Exibir legenda;
- Permitir normalização;
- Mostrar registros de origem;
- Exibir fatores da pontuação;
- Comparar valor absoluto e taxa;
- Validar pesos;
- Manter versão das regras;
- Disponibilizar explicação curta no ícone de informação.

#### Regra

Nenhum índice ponderado deverá ser apresentado sem permitir consultar os fatores que formaram o resultado.

---

### 20.9 Risco de pesos inadequados no índice de criticidade

> Atualização (2026-12-05): a planta atual colore ITP e Utilização pela meta, não por escala relativa (L-02 em [ESCOPO-EQUIPAMENTOS](../ESCOPO-EQUIPAMENTOS.md)). O mapa de calor desta seção segue como proposta, não construída.

#### Descrição

Pesos definidos sem validação podem priorizar incorretamente equipamentos, áreas ou eventos.

#### Mitigação

- Iniciar com uma versão piloto;
- Comparar o índice com avaliações de especialistas;
- Documentar os pesos;
- Manter versão;
- Limitar alterações a usuários autorizados;
- Simular resultados antes da publicação;
- Revisar após período definido;
- Registrar justificativa para mudanças;
- Não utilizar o índice como único critério de decisão.

---

### 20.10 Risco de competências desatualizadas

#### Descrição

A matriz pode apresentar pessoas como habilitadas mesmo quando:

- A validade expirou;
- A pessoa mudou de função;
- O equipamento foi alterado;
- A avaliação não foi concluída;
- A evidência não existe;
- O treinamento não representa a prática atual.

#### Impactos possíveis

- Cobertura falsa;
- Alocação inadequada;
- Risco de segurança;
- Dependência não detectada;
- Decisão incorreta de treinamento.

#### Mitigação

- Definir validade;
- Criar alertas;
- Exigir avaliador;
- Relacionar evidência;
- Revisar após mudanças relevantes no equipamento;
- Suspender competências quando necessário;
- Medir competências vencidas;
- Definir responsáveis por atualização;
- Não considerar competência vencida como cobertura válida.

---

### 20.11 Risco de exposição indevida de dados de pessoas

#### Descrição

A visualização pode apresentar dados pessoais além do necessário para a gestão operacional.

#### Mitigação

- Exibir somente dados profissionais necessários;
- Restringir evidências;
- Controlar exportações;
- Aplicar permissões por perfil;
- Auditar acessos e exportações;
- Evitar informações pessoais sensíveis;
- Definir prazo de retenção;
- Ocultar dados em links compartilhados quando o usuário não possuir permissão;
- Validar o tratamento conforme as políticas corporativas de privacidade.

---

### 20.12 Risco de baixa adoção

#### Descrição

A solução pode ser tecnicamente completa, mas pouco utilizada por:

- Excesso de complexidade;
- Falta de treinamento;
- Dados pouco confiáveis;
- Lentidão;
- Muitos campos obrigatórios;
- Duplicidade de trabalho;
- Falta de responsáveis;
- Falta de integração com a rotina de gestão.

#### Mitigação

- Iniciar pelo MVP;
- Validar protótipos;
- Utilizar os registros oficiais;
- Reduzir campos manuais;
- Criar atalhos;
- Integrar a Linha 360° às reuniões;
- Treinar usuários-chave;
- Medir uso;
- Coletar feedback;
- Corrigir causas de abandono;
- Definir patrocinador funcional;
- Evitar incluir funções sem benefício operacional comprovado.

---

### 20.13 Risco de lentidão

#### Descrição

Grande quantidade de elementos pode comprometer:

- Carregamento;
- Zoom;
- Filtros;
- Agrupamentos;
- Mapa de calor;
- Exportações.

#### Mitigação

- Carregamento progressivo;
- Consulta por período;
- Agrupamento;
- Simplificação por zoom;
- Renderização apenas de elementos visíveis;
- Índices adequados;
- Cache controlado;
- Processamento em segundo plano;
- Testes com volume real;
- Monitoramento de desempenho;
- Limite de elementos simultâneos.

---

### 20.14 Risco de falha de integração

#### Descrição

Uma ou mais fontes podem deixar de responder ou fornecer dados incompletos.

#### Mitigação

- Manter o último dado válido;
- Marcar como desatualizado;
- Exibir a última atualização;
- Isolar falhas por camada;
- Implementar tentativas controladas;
- Monitorar integrações;
- Registrar erros;
- Permitir contingência;
- Evitar duplicidade na retomada;
- Definir responsável técnico por fonte.

#### Regra

A falha de uma integração não deverá tornar toda a Linha 360° indisponível.

---

### 20.15 Risco de conflito entre fontes

#### Descrição

O mesmo equipamento, pessoa ou registro pode apresentar informações diferentes em sistemas distintos.

#### Mitigação

- Definir fonte oficial por campo;
- Definir precedência;
- Manter identificadores;
- Registrar conflitos;
- Criar fila de tratamento;
- Não sobrescrever silenciosamente;
- Exibir a origem;
- Definir responsável pela resolução;
- Auditar correções manuais.

---

### 20.16 Risco de escopo excessivo

#### Descrição

A Linha 360° envolve mapa, OEE, manutenção, qualidade, segurança, pessoas, competências, relatórios e inteligência operacional.

A tentativa de implementar tudo simultaneamente pode provocar:

- Atraso;
- Complexidade;
- Baixa qualidade;
- Reprocessamento;
- Falta de validação;
- Dificuldade para identificar valor entregue.

#### Mitigação

- Seguir as fases definidas;
- Entregar MVP;
- Validar cada fase;
- Bloquear inclusão não aprovada;
- Manter backlog;
- Definir critérios de entrada e saída;
- Não iniciar inteligência avançada sem dados confiáveis;
- Revisar prioridades periodicamente.

---

### 20.17 Dependências obrigatórias para o MVP

Antes do início do MVP, deverão estar disponíveis:

1. Cadastro oficial de linhas;

2. Cadastro oficial de equipamentos;

3. Identificador único dos equipamentos;

4. Relação inicial entre linha e equipamentos;

5. Usuários e autenticação;

6. Perfis e permissões;

7. Local de armazenamento do mapa;

8. Local de armazenamento da imagem da planta;

9. Estrutura de versões;

10. Estrutura de auditoria;

11. Formulário ou módulo oficial de problemas;

12. Integração ou referência para ordens de serviço;

13. Cadastro ou módulo de checklists;

14. Estrutura de ações;

15. Ambiente de homologação;

16. Responsável funcional;

17. Responsável técnico;

18. Usuários-chave para validação.

---

### 20.18 Dependências para OEE e mapa de calor

Antes da Fase 3, deverão estar definidos:

- Fonte de produção;
- Fonte de paradas;
- Fonte de qualidade;
- Cálculo oficial de OEE;
- Meta por linha;
- Meta por equipamento, quando aplicável;
- Equipamentos com medição individual;
- Critérios de parada;
- Ciclo ideal ou referência;
- Categorias de perda;
- Regras de criticidade;
- Pesos;
- Normalização;
- Períodos;
- Frequência de atualização;
- Responsável pela validação dos valores.

---

### 20.19 Dependências para pessoas e competências

Antes da Fase 4, deverão estar definidos:

- Cadastro oficial de pessoas;
- Identificador funcional;
- Funções;
- Turnos;
- Disponibilidade;
- Tipos de competência;
- Escala de níveis;
- Validade;
- Avaliadores;
- Evidências;
- Requisitos mínimos por equipamento;
- Regras de bloqueio;
- Regras de exceção;
- Responsável pela matriz;
- Permissões;
- Regras de privacidade.

---

### 20.20 Decisões funcionais pendentes

> Atualização (2026-12-05): parte destas decisões já foi tomada. O registro vigente é [PENDENCIAS](../../PENDENCIAS.md) e [DECISOES-HISTORICAS](../DECISOES-HISTORICAS.md).

As decisões abaixo deverão ser validadas antes da implementação correspondente.

#### Decisão 1 — Quantidade de mapas por linha

Definir se:

- Cada linha possuirá somente um mapa;
- A linha poderá possuir mapas por setor;
- A linha poderá possuir mapas por pavimento;
- A linha poderá possuir mapas por estado futuro e atual.

#### Decisão 2 — Fonte inicial da planta

Definir se o padrão será:

- Imagem carregada;
- Mapa em branco;
- Planta técnica convertida;
- Layout criado manualmente.

#### Decisão 3 — Unidade das coordenadas

Recomendação:

- Utilizar coordenadas relativas entre 0 e 1;
- Converter pixels somente durante a interação.

A equipe técnica deverá confirmar a compatibilidade com a tecnologia escolhida.

#### Decisão 4 — Representação do equipamento

Definir o padrão inicial:

- Ícone;
- Foto;
- Bloco;
- Símbolo técnico;
- Combinação configurável.

#### Decisão 5 — OEE por equipamento

Definir:

- Quais equipamentos possuem OEE próprio;
- Quais herdam da linha;
- Quais não participam;
- Como o valor herdado será exibido;
- Quem aprova o cálculo.

#### Decisão 6 — Sistema oficial de ordens de serviço

Definir:

- Sistema de origem;
- Identificador;
- Campos disponíveis;
- Frequência de atualização;
- Possibilidade de criar solicitação pela Linha 360°;
- Campos que poderão ser editados.

#### Decisão 7 — Sistema oficial de pessoas

Definir:

- Fonte;
- Atualização;
- Campos autorizados;
- Turnos;
- Disponibilidade;
- Ausências;
- Restrições de acesso.

#### Decisão 8 — Fonte da matriz de conhecimento

Definir se será:

- Módulo existente;
- Nova estrutura na plataforma;
- Importação temporária de planilha;
- Integração com sistema de treinamento.

#### Decisão 9 — Níveis de competência

Confirmar se a escala de 0 a 5 será adotada integralmente ou adaptada ao método já utilizado pela empresa.

#### Decisão 10 — Requisitos mínimos

Definir:

- Quem cria;
- Quem aprova;
- Como variam por turno;
- Como variam por produto;
- Quando geram bloqueio;
- Quando geram apenas alerta.

#### Decisão 11 — Sobreposição de áreas

Confirmar:

- Quais categorias podem se sobrepor;
- Quais bloqueiam publicação;
- Como tratar equipamento parcialmente em duas áreas.

#### Decisão 12 — Publicação do mapa

Definir se:

- Editor e publicador deverão ser pessoas diferentes;
- Algumas linhas poderão utilizar publicação direta;
- A revisão será obrigatória;
- Existirá aprovação formal.

#### Decisão 13 — Relatórios programados

Definir:

- Ferramenta de envio;
- Formatos;
- Destinatários;
- Retenção;
- Frequência;
- Permissões.

#### Decisão 14 — Uso em tablet

Definir:

- Modelos corporativos;
- Navegadores;
- Resolução;
- Uso com luvas;
- Necessidade de operação offline;
- Funcionalidades que poderão ser limitadas.

#### Decisão 15 — Retenção dos dados

Definir prazos para:

- Versões;
- Auditoria;
- Alocações;
- Competências;
- Exportações;
- Capturas históricas;
- Logs técnicos.

---

### 20.21 Decisões técnicas pendentes

> Atualização (2026-12-05): parte destas decisões já foi tomada. O registro vigente é [PENDENCIAS](../../PENDENCIAS.md) e [DECISOES-HISTORICAS](../DECISOES-HISTORICAS.md).

A equipe técnica deverá definir:

- Tecnologia de renderização do mapa;
- Uso de SVG, Canvas ou outra abordagem;
- Biblioteca para desenho de polígonos;
- Biblioteca para arrastar e soltar;
- Estratégia de zoom;
- Armazenamento das geometrias;
- Uso de banco com suporte espacial;
- Estratégia de cache;
- Atualização em tempo real;
- Processamento do mapa de calor;
- Controle de concorrência;
- Armazenamento dos rascunhos;
- Armazenamento das imagens;
- Geração de relatórios;
- Monitoramento;
- Logs;
- Estratégia de testes;
- Compatibilidade com a arquitetura atual.

As escolhas técnicas deverão considerar:

- Licenciamento;
- Segurança;
- Manutenção;
- Suporte;
- Desempenho;
- Compatibilidade;
- Conhecimento da equipe;
- Capacidade de evolução.

---

### 20.22 Registro das decisões

Retirado (2026-12-05): o registro de decisões é [PENDENCIAS](../../PENDENCIAS.md) e [DECISOES-HISTORICAS](../DECISOES-HISTORICAS.md).

---


### 20.23 Registro dos riscos

Cada risco deverá registrar:

    RiskRecord
    - id
    - title
    - description
    - category
    - probability
    - impact
    - priority
    - owner
    - mitigationPlan
    - contingencyPlan
    - dueDate
    - status
    - relatedPhase
    - relatedRequirement
    - createdAt
    - updatedAt
    - closedAt

Os riscos deverão ser revisados:

- Antes de cada fase;
- Antes da homologação;
- Antes da publicação;
- Após incidentes relevantes;
- Após alterações de integração;
- Após mudanças no processo.

---

### 20.24 a 20.29 · Processo de projeto (retirado)

Critérios de início, avanço e interrupção, responsáveis mínimos, matriz de responsabilidade e revisão periódica não se aplicam ao processo atual: um responsável, agentes de desenvolvimento e as regras de [AGENTS](../../AGENTS.md) e [CLAUDE](../../CLAUDE.md). O texto original está no histórico do Git.

---

### 20.30 Critério de encerramento das pendências

Uma pendência somente deverá ser encerrada quando:

1. A decisão estiver registrada;

2. O responsável estiver identificado;

3. A opção selecionada estiver documentada;

4. O impacto nos requisitos tiver sido avaliado;

5. O arquivo de especificação tiver sido atualizado;

6. Os critérios de aceite tiverem sido revisados, quando necessário;

7. A equipe técnica tiver sido informada;

8. Os riscos relacionados tiverem sido atualizados;

9. A aprovação necessária estiver registrada;

10. Não restarem ações sem responsável.
    ## 21. Glossário e padronização dos termos

Esta seção define os termos oficiais utilizados na Linha 360°.

Os mesmos nomes deverão ser utilizados de forma consistente em:

- Interface;
- Formulários;
- Banco de dados;
- Integrações;
- Relatórios;
- Critérios de aceite;
- Documentação;
- Treinamentos;
- Mensagens do sistema;
- Testes.

A equipe técnica poderá utilizar nomes internos diferentes no código, mas os termos apresentados ao usuário deverão seguir este glossário.

---
