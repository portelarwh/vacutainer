# Roadmap de melhorias

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

O sequenciamento parte dos achados da revisão `08afedb` e complementa o [registro de pendências](../../PENDENCIAS.md). Cada fase corretiva merece PR próprio a partir da revisão aprovada. Nenhuma mudança funcional faz parte desta branch.

| Ordem | Entrega | Aceite e dependência |
| --- | --- | --- |
| 1 · P1 | Corrigir a paridade do scrap entre abas da planilha e tela, VAC-02 | Mesma definição de total nas representações. Se o bruto da máquina for necessário, identificar sua unidade e origem. Aprovar o contrato do Excel antes de mudar estrutura. |
| 1 · P1 | Impedir consolidação de moedas incompatíveis e alinhar painel, gráfico, relatório e export, VAC-01 | Controladoria decide estado de incompletude e visibilidade do subtotal convertido. Aceite com matriz BRL/USD, cotação por vigência e valores negativos. |
| 1 · P1 | Determinar procedência de `Linha.html` e fluxo de distribuição aprovado, VAC-05 | Versão neutra para publicação, identificação dos destinatários da versão configurada, QR em aparelho de teste e registro de proveniência. Decisão sobre o artefato histórico depende do responsável. |
| 1 · P1 | Homologar gravação, rede e restauração integral, VAC-03/04 | H1–H9 em duas estações, confirmação de ACLs, backups fora do compartilhamento e recuperação do conjunto em pasta isolada. Reproduzir interrupções antes de propor protocolo novo. |
| 2 · P2 | Separar os estados da base e do export, VAC-06 | Dado gravado permanece recuperável, falha do resumo é visível no motor e no consumidor, recomputação posterior atualiza a mesma revisão lógica. |
| 2 · P2 | Automatizar paridade semântica e identidade do artefato, VAC-07/10 | Fixtures auditáveis com esperado independente para motor, gráfico, Excel/PDF e export, hash de arquivo completo e composição versionada. |
| 2 · P2 | Atualizar cadeia Node e revisar controles de acesso, VAC-08/09 | Lockfile corrigido, auditoria de dependências e testes do ambiente de desenvolvimento. Homologar segregação de contas e permissões em SMB. |
| 3 · P3 | Resolver fricção visual e tornar a auditoria reproduzível, VAC-11/12/14 | Corrigir o utilitário móvel, dar caminho claro para projetos em uso e atualizar documentação. Tratar duplicações só depois de equivalência comprovada. |
| 4 · P4 | Otimizar sessões longas com medida, VAC-13 | Limites no equipamento real, experimentos por módulo e preservação de rascunhos e filas. Priorizar recomputação evitável antes de mudar ciclo de vida. |

## Arquitetura futura justificada por requisito

Manter o arquivo único, a modularização interna por domínio e o contrato de export. A primeira evolução justificável é tornar explícitos os contratos que hoje divergem: estado de moeda/cálculo indisponível, unidade, competência, indicador de origem e versão da representação. A segunda é melhorar a verificabilidade do backup integral através de manifesto da cópia, sem migrar as bases.

Se o ensaio SMB revelar perda ou se a política exigir escrita exclusiva entre estações e trilha protegida contra alteração externa, comparar alternativas de coordenação de escrita autorizadas pela infraestrutura. Considerar serviço autoritativo apenas com evidência de que o contrato de compartilhamento atual não atende ao requisito. Qualquer alternativa deve preservar export por domínio, operação de consulta offline, rota de retorno e dados históricos. Reavaliar benefício, suporte e recuperação antes de propor migração.
