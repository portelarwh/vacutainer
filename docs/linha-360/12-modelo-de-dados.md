# Linha 360° · Modelo de dados

Estado: proposta · atualizado 2026-12-05

Parte 12 de 18 da [especificação funcional](../linha-360-especificacao.md) (§17).

## 17. Modelo de dados da Linha 360°

O modelo de dados deverá separar os cadastros oficiais da plataforma das informações específicas da representação espacial.

A Linha 360° não deverá duplicar equipamentos, pessoas, ordens de serviço, problemas, ações ou checklists. Para essas entidades, deverá armazenar apenas:

- Identificador do registro original;
- Tipo da entidade;
- Posicionamento no mapa;
- Vigência do posicionamento;
- Relacionamentos espaciais;
- Configurações de exibição;
- Histórico das alterações.

Os nomes apresentados nesta seção são referências funcionais. A equipe técnica poderá adaptá-los ao padrão de nomenclatura do sistema, preservando os relacionamentos e as regras descritas.

---

### 17.1 Entidade do mapa

Representa o mapa principal de uma linha.

Campos mínimos:

    LineMap
    - id
    - plantId
    - lineId
    - name
    - description
    - backgroundImageId
    - canvasWidth
    - canvasHeight
    - coordinateSystem
    - scale
    - status
    - publishedVersionId
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Regras:

- Cada linha poderá possuir um ou mais mapas;
- Somente uma versão poderá estar publicada por mapa;
- O mapa poderá existir sem imagem de fundo;
- A largura e a altura deverão formar a referência para as coordenadas;
- As coordenadas não deverão depender diretamente da resolução da tela do usuário.

---

### 17.2 Sistema de coordenadas

O posicionamento deverá utilizar coordenadas relativas ao mapa.

Referência recomendada:

    x: valor entre 0 e 1
    y: valor entre 0 e 1
    width: proporção da largura do mapa
    height: proporção da altura do mapa
    rotation: valor em graus

Exemplo:

    x = 0.35
    y = 0.62

Isso representa uma posição equivalente a:

- 35% da largura do mapa;
- 62% da altura do mapa.

Essa abordagem deverá permitir:

- Redimensionamento da tela;
- Uso em diferentes monitores;
- Uso em tablet;
- Alteração da resolução da imagem;
- Preservação das posições;
- Aplicação consistente de zoom.

Coordenadas em pixels poderão ser utilizadas temporariamente durante a interação, mas deverão ser convertidas para o sistema oficial antes do salvamento.

---

### 17.3 Versão do mapa

Representa um rascunho ou uma publicação.

Campos mínimos:

    MapVersion
    - id
    - mapId
    - versionNumber
    - status
    - changeDescription
    - createdAt
    - createdBy
    - submittedAt
    - submittedBy
    - reviewedAt
    - reviewedBy
    - publishedAt
    - publishedBy
    - sourceVersionId
    - validationStatus

Estados recomendados:

- Draft;
- InReview;
- Rejected;
- Approved;
- Published;
- Archived.

Regras:

- A edição deverá ocorrer sobre uma versão;
- A versão publicada não deverá ser alterada diretamente;
- Alterações deverão gerar um novo rascunho;
- Uma restauração deverá criar uma nova versão;
- O histórico anterior não deverá ser apagado.

---

### 17.4 Área produtiva

Representa uma área desenhada sobre o mapa.

Campos mínimos:

    MapArea
    - id
    - mapVersionId
    - sourceAreaId
    - name
    - code
    - areaType
    - layerType
    - color
    - fillOpacity
    - borderColor
    - borderWidth
    - responsibleUserId
    - oeeTarget
    - status
    - isLocked
    - zIndex
    - validFrom
    - validTo
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

O campo `sourceAreaId` deverá ser utilizado quando a área também existir em outro cadastro oficial.

O campo `layerType` deverá distinguir:

- Área produtiva;
- Área de segurança;
- Rota;
- Corredor;
- Área restrita;
- Armazenamento;
- Área de risco;
- Área auxiliar.

Essa classificação será utilizada para determinar quando uma sobreposição é permitida.

---

### 17.5 Pontos do polígono

Os pontos do polígono deverão ser armazenados em ordem.

Campos mínimos:

    MapAreaPoint
    - id
    - mapAreaId
    - sequence
    - x
    - y
    - createdAt
    - createdBy

Regras:

- O polígono deverá possuir no mínimo três pontos;
- A sequência deverá definir a ordem de conexão;
- O sistema deverá fechar a área entre o último e o primeiro ponto;
- Pontos duplicados deverão ser bloqueados ou tratados;
- Polígonos com autointerseção deverão ser considerados inválidos;
- Alterações deverão permanecer vinculadas à versão correspondente.

Como alternativa, os pontos poderão ser armazenados em uma estrutura geoespacial, desde que seja mantida a ordem e a possibilidade de edição individual.

---

### 17.6 Posicionamento do equipamento

Representa a posição visual de um equipamento cadastrado no sistema oficial.

Campos mínimos:

    EquipmentPosition
    - id
    - mapVersionId
    - equipmentId
    - mapAreaId
    - parentEquipmentPositionId
    - x
    - y
    - width
    - height
    - rotation
    - zIndex
    - iconType
    - iconSource
    - labelPosition
    - processOrder
    - isLocked
    - validFrom
    - validTo
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Regras:

- `equipmentId` deverá apontar para o cadastro oficial;
- Um equipamento não deverá ser duplicado dentro da mesma versão e do mesmo nível;
- O equipamento poderá permanecer sem `mapAreaId`;
- Componentes poderão utilizar `parentEquipmentPositionId`;
- A posição deverá possuir vigência;
- A retirada do mapa deverá encerrar a vigência, não excluir o histórico;
- O sistema deverá preservar posições anteriores.

---

### 17.7 Ponto fixo do mapa

Representa um ponto que não é necessariamente um equipamento.

Exemplos:

- Ponto de inspeção;
- Posto de trabalho;
- Ponto de coleta;
- Painel;
- Área de descarte;
- Saída de emergência;
- Ponto de segurança;
- Local de ferramenta;
- Estação de material.

Campos mínimos:

    MapFixedPoint
    - id
    - mapVersionId
    - mapAreaId
    - pointType
    - name
    - code
    - description
    - x
    - y
    - iconType
    - status
    - validFrom
    - validTo
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

---

### 17.8 Vínculo espacial de registros

Representa a relação entre um registro existente e sua posição no mapa.

Campos mínimos:

    SpatialRecordLink
    - id
    - mapId
    - recordType
    - sourceRecordId
    - externalRecordId
    - lineId
    - mapAreaId
    - equipmentId
    - componentId
    - fixedPointId
    - x
    - y
    - linkageType
    - status
    - validFrom
    - validTo
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Valores de `recordType` poderão incluir:

- Problem;
- WorkOrder;
- Action;
- Checklist;
- Downtime;
- QualityDeviation;
- SafetyRisk;
- InspectionPoint;
- Observation;
- Document;
- Photo.

Valores de `linkageType`:

- Automatic;
- Manual;
- DragAndDrop;
- Form;
- Integration;
- Inherited;
- Imported.

Regras:

- `sourceRecordId` deverá referenciar o identificador oficial;
- O vínculo não deverá duplicar o registro original;
- Um mesmo registro poderá possuir vínculos diferentes quando houver justificativa;
- O mapa deverá identificar qual vínculo é principal;
- A exclusão do vínculo não deverá excluir o registro de origem;
- Movimentações deverão manter histórico.

---

### 17.9 Relacionamento entre registros

Representa conexões entre problemas, ordens, ações, checklists e outros registros.

Campos mínimos:

    RecordRelationship
    - id
    - sourceRecordType
    - sourceRecordId
    - targetRecordType
    - targetRecordId
    - relationshipType
    - description
    - status
    - createdAt
    - createdBy

Tipos de relacionamento:

- Originated;
- DetectedBy;
- TreatedBy;
- RelatedTo;
- CausedBy;
- ResolvedBy;
- Generated;
- ValidatedBy;
- ReopenedBy.

Exemplos:

- Checklist detectou problema;
- Problema originou ordem de serviço;
- Problema originou ação;
- Ordem de serviço tratou problema;
- Ação reduziu perda;
- Parada está relacionada ao problema.

---

### 17.10 Alocação de pessoas

Representa onde a pessoa está trabalhando durante determinado período.

Campos mínimos:

    WorkforceAllocation
    - id
    - personId
    - lineId
    - mapAreaId
    - equipmentId
    - fixedPointId
    - shiftId
    - roleId
    - allocationType
    - startDateTime
    - endDateTime
    - status
    - source
    - justification
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Tipos de alocação:

- Planned;
- Actual;
- Temporary;
- Support;
- Training;
- Replacement;
- Contingency.

Regras:

- A alocação deverá possuir início;
- O fim poderá permanecer aberto durante o turno;
- Conflitos de horário deverão ser identificados;
- Uma pessoa poderá apoiar mais de um equipamento quando permitido;
- A alocação não deverá alterar automaticamente a competência;
- O histórico deverá ser preservado.

---

### 17.11 Competência por equipamento

Representa o conhecimento validado de uma pessoa.

Campos mínimos:

    PersonEquipmentCompetency
    - id
    - personId
    - equipmentId
    - componentId
    - competencyTypeId
    - level
    - status
    - assessedAt
    - assessedBy
    - validFrom
    - validUntil
    - trainingId
    - evidenceId
    - restriction
    - lastPracticalUseAt
    - recyclingRequired
    - notes
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Regras:

- O nível deverá aceitar valores de 0 a 5;
- A competência deverá ser separada por tipo;
- Uma competência vencida não deverá ser considerada cobertura válida;
- Alterações de nível deverão gerar histórico;
- O avaliador deverá possuir permissão;
- Evidências deverão utilizar o repositório oficial;
- Suspensões não deverão apagar as avaliações anteriores.

---

### 17.12 Tipo de competência

Campos mínimos:

    CompetencyType
    - id
    - name
    - description
    - category
    - requiresValidity
    - defaultValidityDays
    - requiresEvidence
    - requiresAssessment
    - status
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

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
- Investigação de falhas;
- Instrutoria.

---

### 17.13 Requisito mínimo do equipamento

Representa a cobertura necessária para operar ou executar determinada atividade.

Campos mínimos:

    EquipmentCompetencyRequirement
    - id
    - equipmentId
    - competencyTypeId
    - minimumLevel
    - minimumPeople
    - shiftId
    - productId
    - activityType
    - operatingState
    - isMandatory
    - validFrom
    - validTo
    - status
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Regras:

- O requisito poderá variar por turno;
- O requisito poderá variar por produto ou atividade;
- Requisitos obrigatórios deverão gerar bloqueio ou alerta configurável;
- A ausência de configuração deverá ser diferente de cobertura insuficiente;
- Requisitos vencidos ou inativos não deverão participar do cálculo.

---

### 17.14 Resultado de cobertura

O resultado poderá ser calculado em tempo real ou armazenado em períodos definidos.

Campos de referência:

    CompetencyCoverageResult
    - id
    - lineId
    - mapAreaId
    - equipmentId
    - shiftId
    - referenceDateTime
    - requiredPeople
    - qualifiedPeople
    - allocatedQualifiedPeople
    - coveragePercentage
    - coverageStatus
    - criticalDependency
    - missingRequirements
    - calculatedAt
    - calculationVersion

Estados:

- Adequate;
- Partial;
- Insufficient;
- CriticalDependency;
- NotConfigured;
- DataUnavailable.

O sistema deverá manter a versão da regra utilizada no cálculo.

---

### 17.15 Configuração do mapa de calor

Campos mínimos:

    HeatmapConfiguration
    - id
    - mapId
    - name
    - indicatorType
    - calculationMethod
    - spatialLevel
    - normalizationType
    - periodType
    - colorScaleId
    - minimumValue
    - maximumValue
    - isShared
    - ownerUserId
    - status
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Métodos de cálculo:

- Count;
- Impact;
- WeightedIndex;
- Rate;
- Percentage.

Níveis espaciais:

- Area;
- Equipment;
- Component;
- Point.

---

### 17.16 Pesos do índice de criticidade

Campos mínimos:

    CriticalityWeight
    - id
    - configurationId
    - factorType
    - weight
    - minimumValue
    - maximumValue
    - status
    - validFrom
    - validTo
    - createdAt
    - createdBy

Fatores possíveis:

- Ocorrência;
- Minutos de parada;
- Criticidade;
- Recorrência;
- Perda de OEE;
- Custo;
- Ação vencida;
- Ordem de serviço vencida;
- Risco de segurança;
- Desvio de qualidade.

O sistema deverá preservar a regra utilizada em cálculos históricos.

---

### 17.17 Visualização salva

Campos mínimos:

    SavedMapView
    - id
    - mapId
    - ownerUserId
    - name
    - description
    - visualizationMode
    - activeLayers
    - filterConfiguration
    - heatmapConfigurationId
    - zoomLevel
    - centerX
    - centerY
    - comparisonConfiguration
    - visibility
    - isDefault
    - createdAt
    - createdBy
    - updatedAt
    - updatedBy

Valores de visibilidade:

- Private;
- Team;
- Line;
- PublicByPermission.

A visualização salva deverá guardar somente a configuração, não uma cópia dos dados operacionais.

---

### 17.18 Preferência do usuário

Campos mínimos:

    UserMapPreference
    - id
    - userId
    - mapId
    - defaultMode
    - defaultShiftId
    - defaultPeriod
    - activeLayers
    - panelConfiguration
    - cardConfiguration
    - rankingConfiguration
    - zoomLevel
    - centerX
    - centerY
    - updatedAt

As preferências pessoais não deverão alterar o padrão oficial da linha.

---

### 17.19 Auditoria

Campos mínimos:

    MapAuditLog
    - id
    - mapId
    - mapVersionId
    - entityType
    - entityId
    - actionType
    - previousValue
    - newValue
    - reason
    - userId
    - dateTime
    - source
    - sessionId
    - transactionId
    - result

A auditoria deverá registrar, no mínimo:

- Criação;
- Atualização;
- Movimentação;
- Redimensionamento;
- Rotação;
- Vinculação;
- Desvinculação;
- Publicação;
- Restauração;
- Aprovação;
- Rejeição;
- Alteração de permissão;
- Exportação;
- Exceção autorizada.

---

### 17.20 Status de integração

Campos mínimos:

    IntegrationStatus
    - id
    - sourceSystem
    - integrationType
    - entityType
    - status
    - lastAttemptAt
    - lastSuccessfulUpdateAt
    - recordsProcessed
    - recordsRejected
    - errorCode
    - errorMessage
    - nextAttemptAt
    - updatedAt

Estados:

- Available;
- Updating;
- Delayed;
- PartiallyAvailable;
- Unavailable;
- NotConfigured;
- Error.

---

### 17.21 Regras de integridade

O modelo deverá garantir:

1. Um equipamento não poderá ser duplicado na mesma versão e no mesmo nível visual;

2. Um ponto de polígono deverá pertencer a uma única área e versão;

3. Uma versão publicada não poderá ser alterada diretamente;

4. Um vínculo espacial deverá apontar para um registro existente ou possuir identificação externa válida;

5. Uma competência deverá possuir pessoa, equipamento, tipo e nível;

6. Uma alocação deverá possuir período válido;

7. Datas finais não poderão ser anteriores às datas iniciais;

8. Registros inativos deverão permanecer disponíveis para consultas históricas;

9. Exclusões lógicas deverão preservar auditoria;

10. Identificadores de origem deverão ser únicos conforme a fonte;

11. Dados ausentes não deverão ser gravados como zero sem validação;

12. Todo cálculo deverá registrar a versão da regra utilizada;

13. Toda publicação deverá referenciar um rascunho validado;

14. Todo posicionamento deverá pertencer a um mapa válido;

15. Mudanças de vínculo deverão encerrar a vigência anterior e criar a nova vigência.

---

### 17.22 Índices e desempenho de consulta

A equipe técnica deverá prever índices para consultas frequentes, principalmente por:

- `mapId`;
- `mapVersionId`;
- `lineId`;
- `mapAreaId`;
- `equipmentId`;
- `personId`;
- `sourceRecordId`;
- `recordType`;
- `status`;
- `shiftId`;
- `validFrom`;
- `validTo`;
- `referenceDateTime`;
- `createdAt`.

As consultas espaciais deverão ser otimizadas para:

- Identificar equipamentos dentro de um polígono;
- Identificar registros dentro de uma área;
- Localizar elementos próximos;
- Detectar sobreposição;
- Agrupar pontos;
- Calcular intensidade por região.

Quando a tecnologia utilizada permitir, deverão ser avaliados recursos nativos de geometria ou dados espaciais.

---

### 17.23 Retenção e histórico

A retenção deverá seguir as regras corporativas aplicáveis.

O modelo deverá preservar:

- Versões publicadas;
- Histórico de posicionamento;
- Histórico das áreas;
- Histórico de vínculos;
- Histórico de alocações;
- Histórico de competências;
- Auditoria;
- Configurações usadas em cálculos;
- Origem das informações.

A inativação de um elemento não deverá remover sua participação em análises históricas correspondentes ao período em que estava ativo.

---

### 17.24 Migração inicial

A implantação deverá prever a migração ou criação inicial de:

- Mapa por linha;
- Imagem de fundo;
- Áreas existentes;
- Equipamentos;
- Associação entre linha e equipamento;
- Posição inicial;
- Pontos fixos;
- Usuários responsáveis;
- Perfis e permissões;
- Metas de OEE;
- Requisitos de competência disponíveis;
- Identificadores dos sistemas de origem.

A migração deverá produzir relatório contendo:

- Registros importados;
- Registros rejeitados;
- Equipamentos sem linha;
- Equipamentos duplicados;
- Equipamentos sem identificação;
- Áreas sem responsável;
- Vínculos não encontrados;
- Dados que exigem correção manual.

Nenhum dado inconsistente deverá ser descartado silenciosamente.
