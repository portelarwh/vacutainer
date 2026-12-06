# Linha 360° · Glossário

Estado: proposta · atualizado 2026-12-05

Parte 16 de 18 da [especificação funcional](../linha-360-especificacao.md) (§21).

> Atualização (2026-12-05): ficaram os termos de conceitos que existem na plataforma. OEE, disponibilidade, performance, qualidade, meta e perda estão em [REGRAS_DE_NEGOCIO](../REGRAS_DE_NEGOCIO.md). Os termos de funcionalidades não construídas (modos de edição, mapa de calor, competências, versões, visualização salva e outros) saíram; voltam com a funcionalidade. A numeração original foi mantida.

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

### 21.11 Equipamento

Ativo industrial existente no cadastro oficial e representado visualmente no mapa.

A Linha 360° não deverá criar um cadastro paralelo de equipamentos.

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

### 21.19 Vigência

Período durante o qual um posicionamento, vínculo, competência, área ou configuração é válido.

A vigência deverá permitir consultar corretamente a condição existente em uma data anterior.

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
