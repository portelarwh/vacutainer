# Auditoria integral do Vacutainer

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

## Escopo e método

Base operacional: `08afedb02ca0deb76ff8d864f663097e2f8ff960`, equivalente à `main` remota consultada em 05/12/2026. Branch local: `auditoria/integral-2026-12-05`. Esta fase documenta evidências e executa verificações com dados fictícios. O código operacional, as fórmulas, as bases, o histórico e os backups ficam preservados.

O código mantém módulos lógicos dentro de `Plataforma.html`, que é também o executável distribuído. A validação da montagem interna e do HTML segue o processo descrito na [arquitetura implementada](../ARQUITETURA.md). Os requisitos desejados estão na [arquitetura de evolução](../ARQUITETURA-REQUISITOS.md).

| Registro | Uso |
| --- | --- |
| [Progresso](AUDIT_PROGRESS.md) | Base, comandos, decisões e ponto de retomada |
| [Achados](AUDIT_FINDINGS.md) | Evidências, impacto, risco e teste de aceite |
| [Inventário](MODULE_INVENTORY.md) | Blocos, módulos, dependências e candidatos a revisão |
| [Fluxo de dados](DATA_FLOW_MAP.md) | Donos, fronteiras, persistência e recuperação |
| [Cálculos](CALCULATION_VALIDATION.md) | Contratos, verificações e limites |
| [Matriz de testes](TEST_MATRIX.md) | Cobertura, resultados e cenários externos |
| [Plano priorizado](IMPROVEMENT_ROADMAP.md) | Sequência de correções e critérios de decisão |
| [Diagnóstico de leituras](DIAGNOSTICO_LEITURAS.md) | Medições de navegação, foco e carga de arquivos |
| [Prompt para a contraparte](PROMPT_CONTRAPARTE_CLAUDE.md) | Roteiro de revisão independente no Claude Code |

## Critérios

P0: perda, corrupção ou decisão operacional crítica demonstrada. P1: risco alto de integridade ou condição de liberação sem evidência adequada. P2: impacto operacional circunscrito ou lacuna material de teste. P3: dívida de manutenção ou usabilidade localizada. P4: oportunidade de otimização com efeito a medir. O status de cada achado distingue execução, inspeção e hipótese.

## Diagnóstico executivo

O núcleo de Produção, a separação por domínio e a montagem do HTML único se sustentaram nos testes executados. Os principais desvios reproduzidos estavam na passagem do cálculo para a superfície de decisão: o Waste somou moedas sem taxa no painel e a exportação de Produção divergiu entre as abas Turnos e Scrap. A auditoria não demonstrou P0. Os cinco P1 incluem esses dois defeitos, a presença confirmada de cadastro no artefato móvel raiz com origem pendente e a falta de aceite de concorrência/backup integral no ambiente-alvo.

- **Arquitetura:** nove motores registrados, blocos comuns, casca e três apps móveis incorporados, com responsabilidades distintas. Projetos é navegação de escopo; a lista operacional de projetos está em Iniciativas.
- **Cálculo e relatórios:** referência e regressão do OEE passaram em casos fictícios. Paridade com as superfícies vizinhas deve ser verificada diretamente. Os dois desvios reproduzidos estão no [registro de cálculos](CALCULATION_VALIDATION.md).
- **Dados:** teste local preservou fila/versão em falhas simuladas e recuperou backups por domínio. Gravação em SMB entre estações e restauração integral permanecem pendentes. A regra de base limpa deve conviver com o arquivamento imutável e a decisão explícita sobre migração de histórico.
- **UX e desempenho:** as rotas abriram, a auditoria visual identificou ajustes e os ciclos amostrados mantiveram a contagem de listeners estável. A adequação de uso e memória a longo prazo depende de mais volume e de ensaio de campo.
- **Segurança e distribuição:** a permissão do compartilhamento é a fronteira real. Um aviso de dependência Node de desenvolvimento foi registrado separadamente das bibliotecas embarcadas.

## Abrangência e limites

O diagnóstico cobre o código, os contratos e os fluxos locais da revisão fixada. A homologação do HTML direto no Chrome/Edge corporativo, SMB, duas estações, Outlook, impressora, leitor de tela, aparelho móvel e reconciliação com históricos autorizados continua explícita na [matriz de testes](TEST_MATRIX.md). A ausência dos arquivos `.ua` impediu confrontar o grafo original com o HTML. O [plano de melhorias](IMPROVEMENT_ROADMAP.md) prioriza correções localizadas e condiciona mudanças de arquitetura a evidência de campo.
