# Linha 360° · Glossário

Estado: proposta · atualizado 2026-12-05

Parte 16 de 18 da [especificação funcional](../linha-360-especificacao.md) (§21).

### 21.1 Linha 360°

Ambiente visual e interativo utilizado para representar a linha produtiva, suas áreas, equipamentos, pessoas, registros e indicadores.

A Linha 360° não é apenas um desenho da planta. Ela funciona como uma camada integrada para consulta, criação, localização e análise das informações operacionais.

---

### 21.2 Mapa

Representação visual completa de uma linha produtiva.

O mapa poderá conter:

- Imagem de fundo;
- Áreas;
- Equipamentos;
- Componentes;
- Pessoas;
- Pontos fixos;
- Registros operacionais;
- Indicadores;
- Camadas;
- Mapa de calor.

---

### 21.3 Imagem de fundo

Imagem utilizada apenas como referência visual da planta ou da linha.

A imagem de fundo não deverá conter os vínculos funcionais dos equipamentos, áreas ou registros. Esses elementos deverão existir separadamente sobre o mapa.

---

### 21.4 Área produtiva

Região delimitada no mapa por um polígono e utilizada para agrupar equipamentos, pessoas, registros e indicadores.

Exemplos:

- Preparação;
- Processo;
- Inspeção;
- Embalagem;
- Utilidades;
- Armazenamento;
- Alimentação de materiais.

---

### 21.5 Polígono

Forma geométrica utilizada para representar o limite de uma área.

O polígono será criado por pontos conectados na ordem em que forem inseridos.

A área será concluída quando:

- O usuário clicar novamente no primeiro ponto; ou
- Utilizar a ação **Fechar área**.

---

### 21.6 Ponto ou vértice

Posição individual utilizada para formar o perímetro de um polígono.

O usuário autorizado poderá:

- Criar;
- Mover;
- Adicionar;
- Remover;
- Reordenar, quando tecnicamente permitido.

---

### 21.7 Camada

Conjunto de informações que pode ser ativado ou desativado no mapa.

Exemplos:

- Equipamentos;
- Pessoas;
- OEE;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Segurança;
- Qualidade;
- Mapa de calor.

---

### 21.8 Modo de visualização

Configuração da Linha 360° que organiza as camadas e os indicadores conforme o objetivo da análise.

Modos previstos:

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

Um modo de visualização não deverá ser tratado como outro mapa ou outra página independente.

---

### 21.9 Modo de consulta

Estado utilizado para visualizar e analisar o mapa sem permitir alterações estruturais.

No modo de consulta, o usuário poderá executar apenas as ações operacionais autorizadas, como:

- Criar problema;
- Criar ação;
- Executar checklist;
- Consultar equipamento;
- Aplicar filtros;
- Abrir registros.

Áreas e equipamentos não poderão ser movimentados acidentalmente nesse modo.

---

### 21.10 Modo de edição

Estado reservado aos usuários autorizados para alterar a estrutura do mapa.

Permite:

- Criar áreas;
- Editar polígonos;
- Posicionar equipamentos;
- Alterar imagem de fundo;
- Criar pontos fixos;
- Resolver sobreposições;
- Salvar rascunho;
- Preparar uma nova versão.

Alterações realizadas no modo de edição não deverão modificar diretamente a versão publicada.

---

### 21.11 Equipamento

Ativo industrial existente no cadastro oficial e representado visualmente no mapa.

A Linha 360° não deverá criar um cadastro paralelo de equipamentos.

---

### 21.12 Componente

Parte interna, módulo ou subconjunto de um equipamento.

Exemplos:

- Aplicador;
- Sensor;
- Câmera;
- Esteira;
- Cabeçote;
- Impressora;
- Paletizador;
- Módulo de inspeção.

Um componente poderá possuir registros e indicadores próprios quando houver dados disponíveis.

---

### 21.13 Equipamento principal

Equipamento que agrupa um ou mais componentes ou equipamentos subordinados.

O relacionamento deverá ser utilizado para criar hierarquia, não para duplicar os ativos.

---

### 21.14 Ponto fixo

Local cadastrado no mapa que não representa necessariamente um equipamento.

Exemplos:

- Ponto de inspeção;
- Posto de trabalho;
- Ponto de coleta;
- Saída de emergência;
- Estação de material;
- Local de ferramentas;
- Área de descarte.

---

### 21.15 Registro espacial

Vínculo entre um registro oficial e sua localização no mapa.

Exemplos de registros:

- Problema;
- Ordem de serviço;
- Ação;
- Checklist;
- Parada;
- Desvio de qualidade;
- Risco de segurança;
- Observação;
- Documento;
- Foto.

O registro espacial não deverá duplicar o registro original.

---

### 21.16 Ponto livre

Coordenada do mapa que não está necessariamente relacionada a uma área, equipamento ou ponto fixo.

Poderá ser utilizada quando uma ocorrência estiver relacionada ao espaço físico, mas não a uma máquina específica.

---

### 21.17 Arrastar e soltar

Interação utilizada para mover ou vincular elementos no mapa.

Deverá ser possível arrastar e soltar:

- Equipamentos;
- Pessoas;
- Problemas;
- Ordens de serviço;
- Ações;
- Checklists;
- Outros registros autorizados.

Toda ação de arrastar e soltar deverá possuir alternativa por formulário.

---

### 21.18 Vínculo espacial

Relacionamento entre uma entidade e sua localização.

O vínculo poderá conter:

- Linha;
- Área;
- Equipamento;
- Componente;
- Ponto fixo;
- Coordenadas;
- Vigência;
- Origem;
- Usuário responsável.

---

### 21.19 Vigência

Período durante o qual um posicionamento, vínculo, competência, área ou configuração é válido.

A vigência deverá permitir consultar corretamente a condição existente em uma data anterior.

---

### 21.20 Problema

Condição identificada que exige análise, acompanhamento ou tratamento.

Um problema poderá estar relacionado a:

- Segurança;
- Qualidade;
- Produção;
- Manutenção;
- OEE;
- Custo;
- Ergonomia;
- Meio ambiente.

---

### 21.21 Anomalia

Desvio identificado em relação à condição esperada.

A anomalia poderá ser registrada como um tipo de problema ou como uma etapa anterior à abertura formal de um problema, conforme o padrão adotado pela plataforma.

A equipe funcional deverá definir se problema e anomalia serão registros distintos.

---

### 21.22 Ordem de serviço

Registro oficial utilizado para solicitar, planejar, executar e acompanhar uma atividade de manutenção.

A Linha 360° deverá utilizar o identificador do sistema oficial de manutenção.

A abreviação apresentada ao usuário poderá ser **OS**.

---

### 21.23 Ação

Atividade definida para tratar um problema, risco, desvio, perda ou oportunidade.

Uma ação deverá possuir, no mínimo:

- Descrição;
- Responsável;
- Prazo;
- Status;
- Origem.

---

### 21.24 Checklist

Conjunto estruturado de verificações executadas conforme frequência, equipamento, área, ponto, turno ou condição.

Um checklist poderá gerar:

- Problema;
- Ação;
- Ordem de serviço;
- Desvio de qualidade.

---

### 21.25 Parada

Período em que um equipamento ou linha deixa de produzir conforme a condição programada.

A classificação da parada deverá utilizar a estrutura oficial do módulo de Produção ou OEE.

---

### 21.26 Estado operacional

Condição atual do equipamento.

Estados macro recomendados:

- Produzindo;
- Parado;
- Bloqueado;
- Ocioso.

Subestados e motivos deverão ser tratados nas classificações detalhadas do módulo de origem.

---

### 21.27 OEE

Indicador de Eficiência Global do Equipamento, formado pelos componentes:

- Disponibilidade;
- Performance;
- Qualidade.

A Linha 360° deverá exibir o OEE fornecido pela fonte oficial.

---

### 21.28 OEE individual

OEE calculado especificamente para um equipamento com base em seus próprios dados.

Não deverá ser confundido com o OEE consolidado da linha.

---

### 21.29 OEE herdado

Valor de OEE proveniente de uma célula, agrupamento ou linha e apresentado em um equipamento que não possui cálculo individual.

O sistema deverá identificar claramente a origem do valor herdado.

---

### 21.30 Disponibilidade

Componente do OEE que representa a relação entre o tempo em operação e o tempo programado para produção, conforme a regra oficial adotada.

---

### 21.31 Performance

Componente do OEE que representa o desempenho produtivo em relação ao ritmo ou ciclo de referência oficial.

---

### 21.32 Qualidade

Componente do OEE que representa a proporção de unidades aprovadas em relação ao total produzido, conforme a regra oficial adotada.

---

### 21.33 Meta

Valor de referência aprovado para avaliar o desempenho de uma linha, área, equipamento ou indicador.

A meta deverá possuir:

- Fonte;
- Vigência;
- Responsável;
- Nível de aplicação.

---

### 21.34 Perda

Condição que reduz o resultado esperado da linha ou do equipamento.

Exemplos:

- Parada;
- Microparada;
- Redução de velocidade;
- Scrap;
- Retrabalho;
- Setup;
- Espera;
- Bloqueio;
- Ociosidade.

---

### 21.35 Mapa de calor

Representação visual da intensidade de um indicador sobre áreas, equipamentos, componentes ou pontos.

O mapa de calor poderá utilizar:

- Quantidade;
- Impacto;
- Taxa;
- Percentual;
- Índice ponderado.

---

### 21.36 Quantidade

Número absoluto de registros ou eventos encontrados no período.

A quantidade não deverá ser interpretada automaticamente como impacto.

---

### 21.37 Impacto

Efeito acumulado provocado pelos registros.

Poderá ser expresso em:

- Minutos;
- Unidades;
- Percentual;
- Pontos de OEE;
- Custo;
- Scrap;
- Horas de indisponibilidade.

---

### 21.38 Índice ponderado de criticidade

Pontuação calculada pela combinação de diferentes fatores com pesos configurados.

Exemplos de fatores:

- Quantidade;
- Duração;
- Criticidade;
- Recorrência;
- Perda de OEE;
- Custo;
- Pendências vencidas.

O índice deverá permitir consultar os fatores que formaram o resultado.

---

### 21.39 Normalização

Conversão do valor absoluto em uma taxa comparável.

Exemplos:

- Falhas por hora de operação;
- Problemas por equipamento;
- Paradas por turno;
- Reprovações por checklist executado;
- Scrap por quantidade produzida.

---

### 21.40 Criticidade

Classificação da importância e do impacto de um evento.

Escala recomendada:

- Nível 1: baixo;
- Nível 2: moderado;
- Nível 3: alto;
- Nível 4: crítico;
- Nível 5: extremo.

---

### 21.41 Recorrência

Repetição de eventos equivalentes ou relacionados dentro de determinado período.

A regra de recorrência deverá definir:

- Janela de tempo;
- Categoria;
- Equipamento;
- Área;
- Causa;
- Critério de similaridade.

---

### 21.42 Tendência

Direção de evolução de um indicador em comparação com um período anterior ou uma referência.

A tendência poderá indicar:

- Melhora;
- Estabilidade;
- Piora;
- Dados insuficientes.

O aumento não deverá ser sempre classificado como positivo, pois isso depende do indicador.

---

### 21.43 Pessoa disponível

Pessoa considerada apta a receber uma alocação no período, conforme os dados oficiais de turno e disponibilidade.

Disponibilidade não significa automaticamente que a pessoa possui a competência necessária.

---

### 21.44 Alocação

Relação entre uma pessoa e uma linha, área, equipamento, posto ou atividade durante determinado período.

A alocação poderá ser:

- Planejada;
- Real;
- Temporária;
- Apoio;
- Treinamento;
- Substituição;
- Contingência.

---

### 21.45 Competência

Conhecimento ou habilitação profissional de uma pessoa para executar uma atividade em determinado equipamento ou componente.

A competência deverá ser registrada separadamente por tipo.

---

### 21.46 Tipo de competência

Categoria que identifica a atividade para a qual o conhecimento foi avaliado.

Exemplos:

- Operação;
- Setup;
- Limpeza;
- Inspeção;
- Ajuste;
- Manutenção autônoma;
- Manutenção técnica;
- Qualidade;
- Segurança;
- Instrutoria.

---

### 21.47 Nível de conhecimento

Classificação da autonomia e do domínio da pessoa sobre uma competência.

Escala definida:

- Nível 0: sem conhecimento;
- Nível 1: em treinamento;
- Nível 2: habilitado com acompanhamento;
- Nível 3: habilitado;
- Nível 4: especialista;
- Nível 5: instrutor.

---

### 21.48 Pessoa habilitada

Pessoa que possui:

- Competência exigida;
- Nível mínimo;
- Status válido;
- Habilitação vigente;
- Ausência de restrição impeditiva.

Uma pessoa alocada não deverá ser considerada habilitada sem atender a esses requisitos.

---

### 21.49 Especialista

Pessoa com nível 4 em determinada competência.

O especialista poderá apoiar outras pessoas, mas não será automaticamente considerado instrutor ou avaliador.

---

### 21.50 Instrutor

Pessoa com nível 5 e autorização para treinar, acompanhar ou avaliar outras pessoas, conforme as regras definidas.

---

### 21.51 Requisito mínimo

Quantidade e nível de competências necessários para operar um equipamento ou executar determinada atividade.

O requisito poderá variar por:

- Turno;
- Produto;
- Processo;
- Estado operacional;
- Atividade.

---

### 21.52 Cobertura adequada

Situação em que todos os requisitos obrigatórios de competência e quantidade de pessoas foram atendidos.

---

### 21.53 Cobertura parcial

Situação em que a operação possui parte dos requisitos atendidos, mas ainda existem alertas ou necessidades de acompanhamento.

---

### 21.54 Cobertura insuficiente

Situação em que um ou mais requisitos obrigatórios não foram atendidos.

---

### 21.55 Dependência crítica

Situação em que apenas uma pessoa atende a uma competência considerada necessária ou crítica.

Não significa necessariamente que a operação esteja parada, mas indica risco de continuidade.

---

### 21.56 Matriz de conhecimento

Visão estruturada que relaciona:

- Pessoas;
- Equipamentos;
- Tipos de competência;
- Níveis;
- Validade;
- Status.

---

### 21.57 Rascunho

Versão do mapa que contém alterações ainda não publicadas.

O rascunho poderá ser:

- Editado;
- Validado;
- Enviado para revisão;
- Rejeitado;
- Descartado;
- Publicado.

---

### 21.58 Versão publicada

Versão oficial do mapa disponível para consulta pelos usuários.

Uma versão publicada não deverá ser alterada diretamente.

---

### 21.59 Publicação

Processo que transforma um rascunho validado na versão oficial do mapa.

A publicação deverá registrar:

- Versão;
- Data e hora;
- Editor;
- Publicador;
- Justificativa;
- Alterações;
- Validações.

---

### 21.60 Restauração

Criação de um novo rascunho com base em uma versão anterior.

A restauração não deverá apagar ou substituir silenciosamente as versões posteriores.

---

### 21.61 Auditoria

Registro das operações realizadas na Linha 360°.

A auditoria deverá permitir identificar:

- Quem;
- Quando;
- O que;
- Onde;
- Valor anterior;
- Novo valor;
- Motivo;
- Resultado.

---

### 21.62 Fonte oficial

Sistema, módulo ou cadastro definido como responsável por determinada informação.

Exemplos:

- Equipamentos;
- Pessoas;
- OEE;
- Ordens de serviço;
- Produção;
- Paradas;
- Checklists;
- Competências.

Quando duas fontes apresentarem valores diferentes, deverá prevalecer a fonte oficial definida para aquele campo.

---

### 21.63 Dado atual

Informação recebida dentro do intervalo de atualização esperado para sua fonte.

---

### 21.64 Dado desatualizado

Último valor válido disponível, mas fora do intervalo esperado de atualização.

O sistema deverá apresentar o horário do último dado válido.

---

### 21.65 Dado ausente

Informação que não foi recebida ou não está disponível.

Dado ausente não deverá ser tratado como zero.

---

### 21.66 Dado não aplicável

Informação que não se aplica ao elemento analisado.

Exemplo:

Um equipamento que não participa do cálculo de OEE.

---

### 21.67 Integração indisponível

Situação em que a fonte não está acessível ou não conseguiu fornecer os dados esperados.

A indisponibilidade de uma integração deverá afetar somente os dados dependentes dela, sempre que possível.

---

### 21.68 Contingência

Modo controlado de operação utilizado durante falhas de integração ou indisponibilidade parcial.

Registros criados em contingência deverão possuir origem identificada e ser sincronizados posteriormente.

---

### 21.69 Visualização salva

Configuração armazenada contendo:

- Modo;
- Camadas;
- Filtros;
- Zoom;
- Posição;
- Indicador;
- Mapa de calor;
- Comparação.

A visualização salva não deverá duplicar os dados operacionais.

---

### 21.70 Link dinâmico

Link que preserva o contexto da Linha 360°, mas apresenta os dados atualizados no momento em que for aberto.

---

### 21.71 Captura histórica

Registro que preserva a condição e os valores existentes no momento da geração.

Deverá identificar:

- Data;
- Hora;
- Versão do mapa;
- Filtros;
- Fontes;
- Atualização dos dados.

---

### 21.72 Agrupamento visual

Representação utilizada para reunir vários registros próximos e reduzir a poluição visual.

O agrupamento poderá apresentar:

- Quantidade total;
- Quantidade crítica;
- Tipos de registro;
- Pendências;
- Maior criticidade.

---

### 21.73 Painel contextual

Painel lateral aberto quando um elemento do mapa é selecionado.

O conteúdo deverá variar conforme o tipo de elemento:

- Área;
- Equipamento;
- Pessoa;
- Problema;
- Ordem de serviço;
- Checklist;
- Região do mapa de calor.

---

### 21.74 Card

Componente visual compacto utilizado para apresentar um indicador, meta, tendência ou situação.

O card deverá permitir navegar para os elementos que formaram o resultado quando essa relação estiver disponível.

---

### 21.75 Ranking

Lista ordenada de áreas, equipamentos ou registros conforme um indicador.

Exemplos:

- Equipamentos com maior perda;
- Áreas mais críticas;
- Ordens de serviço mais antigas;
- Equipamentos com menor cobertura.

---

### 21.76 Pendência

Registro que exige tratamento, definição, execução, atualização ou encerramento.

Exemplos:

- Problema sem responsável;
- Ação vencida;
- OS vencida;
- Checklist atrasado;
- Competência vencida;
- Registro sem localização.

---

### 21.77 Alerta

Aviso gerado para destacar uma condição que exige atenção.

O alerta poderá ser:

- Informativo;
- Moderado;
- Alto;
- Crítico;
- Impeditivo.

---

### 21.78 Bloqueio

Regra que impede a conclusão de uma operação enquanto uma condição obrigatória não for atendida.

Exemplos:

- Polígono inválido;
- Falta de permissão;
- Publicação com conflito impeditivo;
- Alocação sem requisito obrigatório;
- Registro sem campo obrigatório.

---

### 21.79 Exceção autorizada

Operação permitida fora da regra padrão mediante:

- Permissão específica;
- Justificativa;
- Identificação do responsável;
- Auditoria;
- Prazo ou condição de validade, quando aplicável.

---

### 21.80 Meta de padronização

Antes da homologação, a equipe deverá validar que:

1. Os termos da interface correspondem ao glossário;

2. Não existem nomes diferentes para a mesma funcionalidade;

3. Siglas possuem explicação;

4. Status são utilizados de forma consistente;

5. Os módulos de origem utilizam relações compreensíveis;

6. Mensagens de erro utilizam os termos oficiais;

7. Relatórios utilizam a mesma nomenclatura;

8. Os testes utilizam os mesmos nomes;

9. Os usuários-chave compreendem os termos;

10. Alterações de nomenclatura foram atualizadas em toda a especificação.
11. ## 22. Diretrizes finais para implementação

Esta seção consolida as regras que deverão orientar o uso desta especificação durante o desenvolvimento da Linha 360°.

O documento deverá ser tratado como a referência funcional da aba, mas não significa que todo o escopo deverá ser implementado simultaneamente.

A implementação deverá:

- Seguir as fases definidas;
- Priorizar o produto mínimo viável;
- Reutilizar os módulos existentes;
- Evitar duplicação de dados;
- Manter rastreabilidade;
- Preservar a experiência atual da plataforma;
- Validar cada entrega com usuários reais;
- Documentar decisões e desvios;
- Evitar alterações não relacionadas ao requisito em desenvolvimento.

---
