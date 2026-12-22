# Prompt para revisão independente no Claude Code

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

Você é a contraparte técnica da auditoria do repositório `portelarwh/vacutainer`. Faça uma revisão independente do diagnóstico do Codex e tente refutá-lo com código, dados fictícios e resultados reproduzíveis.

A auditoria fixou como base da aplicação o commit `08afedb02ca0deb76ff8d864f663097e2f8ff960` (plataforma 3.2.27). Os documentos estão na branch `auditoria/integral-2026-12-05`. Confirme a revisão do HTML. Se examinar outra revisão, distinga correção posterior de divergência no diagnóstico original.

Leia `AGENTS.md` e `CLAUDE.md`. Use [AUDIT_MASTER.md](AUDIT_MASTER.md) como índice para o diagnóstico completo, os 14 achados, o inventário, o mapa de dados, os cálculos, a matriz, o progresso e o roadmap. Leia também [DIAGNOSTICO_LEITURAS.md](DIAGNOSTICO_LEITURAS.md) e execute a sonda referenciada se o ambiente permitir. Se os arquivos `.ua` estiverem disponíveis no seu checkout, confronte o mapa com o HTML e identifique a revisão de ambos.

Avalie todos os achados e priorize estes testes:

1. Waste. Compare painel, filtros, Pareto e export para BRL e USD com e sem cotação na mesma competência. Confira onde o resultado fica indisponível e onde ainda é somado.
2. Scrap de Gel em Produção. Compare motor, tela e as abas Turnos e Scrap do XLSX gerado, primeiro só com tubos completos e depois combinando com scrap de máquina. Inclua ausência e zero informado.
3. Integridade e publicação. Reproduza a falha induzida de `gelExports()` e avalie concorrência, revisão antiga, fila, recuperação, backup e papéis de acesso. Em `Linha.html`, verifique estruturalmente a presença de cadastro sem copiar seus valores.
4. Desempenho. Meça primeira abertura, segunda ficha com foco mantido, entrada no iframe, retorno à janela e troca de aba já montada. Conte leituras completas por fonte e diferencie operações de metadados, processamento e renderização. Tente refutar a associação entre foco e releitura e revise a atribuição das leituras repetidas na primeira abertura.
5. Revise as demais conclusões de arquitetura, integração, cálculo, dependências, código morto, UX, testes, distribuição e compatibilidade. Preserve a premissa operacional de HTML offline, importação por CSV/Excel e pasta SMB. Separe leitura simultânea, escrita em domínios diferentes e escrita concorrente na mesma base.

Entregue um parecer em português com uma linha para cada identificador VAC-01 a VAC-14 e linhas adicionais para as conclusões do diagnóstico de leituras. Use **confirmado**, **parcial**, **refutado** ou **não verificado**. Para cada divergência, dê arquivo e linha, revisão, procedimento, resultado esperado e observado e impacto na prioridade. Liste os comandos e os limites da execução, incluindo o que exige SMB real em duas estações, Chrome/Edge corporativo, Outlook ou dados sanitizados. Termine com as correções que você faria no diagnóstico e as prioridades que mudaria.

Nesta etapa, preserve o código e os dados. Use fixtures e uma pasta de teste. Mantenha bases industriais, cadastro, credenciais e anexos fora das reproduções e do parecer. Se criar um arquivo, grave apenas `docs/auditoria/CONTRAPARTE_CLAUDE.md`.
