# Consultoria de QA · progresso

Rodada: QA e melhorias, 20/12/2026. Relatório: [RELATORIO_CONSULTORIA](RELATORIO_CONSULTORIA.md).

## Situação

- Repositório: `portelarwh/vacutainer`.
- Branch: `claude/tender-bell-wsz7d6` (branch dedicada definida pelo ambiente da sessão; substitui o nome `consultoria/qa-e-melhorias-20261220` sugerido no roteiro).
- Base: `main` em `42743d9` (plataforma 3.2.125). Entrega: plataforma 3.2.126.
- Commits técnicos: `057885d`, `839e25f`, `b1296f9`, `a11f050`, `26e7439`, `0afd089`, `c8d1077`, `68af6a6` (+ documentação).
- Revisão independente: concluída; devolução (MOT-02) e ressalvas tratadas em `0afd089`.
- Remoto: publicado em `origin/claude/tender-bell-wsz7d6`; PR em rascunho.

## Comandos

```sh
npm ci
npm run build                 # verifica o HTML único (não reconstrói)
TEST_SHARD=1/2 node testes/tudo.js   # regressão em 2 partes (CI usa 4)
npm run test:unit
npm run test:plataforma       # inclui testes/plataforma/consultoria-qa.cjs
node testes/plataforma/consultoria-qa.cjs [prefixo-do-ID]   # só os casos desta rodada
npm run atualizar:metadados   # depois de editar um bloco
node scripts/bloco.mjs <bloco> > arq.js   # extrair; com 2º argumento, gravar de volta
```

## Fluxos

| Fluxo | Situação |
|---|---|
| Persistência, filas, backup, concorrência | auditado; PER-01, PER-04, PER-05 corrigidos; PER-02/03 risco residual |
| Produção/OEE e consumidores | auditado; OEE-01, 03, 06, 08, 09 corrigidos; OEE-05 só aviso na prévia (regra em `tsqdcp`); OEE-02/04/05/07 aguardam decisão |
| Waste, Gel, Paradas, Equipamentos, Iniciativas | auditado; MOT-01, 02, 03, 04, 05, 08, 10 corrigidos; MOT-06/07/11 aguardam decisão |
| Casca, segurança, desempenho, telas | auditado; sem P1; UI-01 (lentidão em CPU modesta) no backlog |
| Linha 360° | LIN-01 corrigido; minutos de parada só perdas (MOT-02) |
| App do celular | não reauditado (auditoria de 19/12 e correções do #339) |

## Limitações

Sem pasta SMB real, sem duas estações físicas, sem Edge corporativo. Concorrência simulada no navegador (OPFS e backend em memória).
`linha-pontos.cjs` (arrasto na planta) falhou 1 vez sob carga de CPU e passou nas 2 repetições: instabilidade de tempo do teste, não do produto.
`node scripts/cenario-demo.cjs` (sem gravar): nenhum export mudou de formato; o Linha já mostrava 3.7.3 → 3.10.2 antes desta rodada (cenário não regravado).

## Rodada 2 (pedida em 20/12/2026, concluída em 20/12/2026)

Pedido: auditar o repositório inteiro, inclusive o app Linha do celular, ícones nas páginas, transição e posição da janela ao trocar de página. A sessão parou uma vez pelo limite de uso e foi retomada sem repetir trabalho.

| Frente | Situação |
|---|---|
| App Linha do celular (lançador, Operação, Manutenção, Gestão, Checklist, receptor .gs) | auditado; CEL-01/02/03 corrigidos (`26dbb21`) |
| Navegação: ícones, transição, posição da janela, deep link, teclado | auditado; NAV-01/03/05 corrigidos (`6bd79e4`); ícones e demais no backlog |
| Linha 360°, Linha do tempo, ferramentas, Administração, Projetos | auditado; L36-01/02/03, TLV-02 (`2c622e8`), FER-01..04, ADM-01, PRJ-01 (`6bd79e4`) |
| Scripts, CI, testes, receptor, documentação | auditado; REP-03/04, licença jsQR, mapa de blocos (`ee86096`) |
| Testes de regressão da rodada (`consultoria-qa-r2.cjs`) | 13 casos + 2 da revisão; falham na base, passam agora |
| Revisão independente (outro modelo) | feita; NAV-03 devolvido e refeito; FER-04 ressalva tratada |
| Anexos e atendimentos da manutenção (pedido em 20/12/2026, durante a rodada) | auditado; ANX-01 (P1) e ANX-02/03/04 corrigidos com teste (`consultoria-qa-anexos.cjs`); ANX-05..15 no backlog |
| Regressão completa em 3.2.127 | aprovada: 69/69, 126/126, 295/295 navegador, reprodutibilidade |

Detalhes: RELATORIO_CONSULTORIA.md › Rodada 2.

## Decisões de 21/12/2026 (concluídas, 3.2.128)

| Frente | Situação |
|---|---|
| TLV-01 (Linha do tempo sem futuro) | feito com teste (`4c8b2f4`, `c0d97b8`) |
| CIL (selo "ficou de ontem", pendência da autoclave reprovada) | feito com teste (`4c8b2f4`) |
| ANX-09 (PDF da Manutenção com marca, Gerado em e aceite) e ANX-05 (fotos na OS) | feito com teste (`4c8b2f4`, `c0d97b8`) |
| REP-09/11 (receptor v6, modelos assinados pela plataforma) | feito com teste (`f3e4d5c`, `1dcebb7`) |
| Revisão independente (outro modelo) | feita; 5 ressalvas (2 de segurança no receptor) tratadas |
| Regressão completa em 3.2.128 | aprovada: 69/69, 137/137, 299/300 navegador (a falha era o teste `gestao-andamento` dependente da hora, corrigido), reprodutibilidade |

Detalhes: RELATORIO_CONSULTORIA.md › Decisões do responsável.

## Rodada 3 e Linha 2.42.0 (21/12/2026, 3.2.129)

| Frente | Situação |
|---|---|
| CI e repositório (4 fatias, portão do Linha, scripts, docs) | feito (`6c9b8d8`..`b9e2fac`, `2864267`) |
| Motores (ANX-10, TLV-03, PER-07, PER-08 parte) | feito com teste (`consultoria-qa-r3-mot`) |
| Celular (CEL-04..15, ANX-06..15) | feito com teste (`consultoria-qa-r3-cel`); CEL-05 fuso e ANX-06 Drive ficam pendentes |
| Navegação e ícones (NAV-02/04/06/07/09..14, ICO-01..05) | feito com teste (`consultoria-qa-r3-nav`); NAV-08, ICO-06/07 nos motores ficam no backlog |
| Linha 2.42.0 (8 pedidos do responsável) | feito com teste (`linha-ux-242`) |
| Revisões independentes (rodada 3 e Linha 2.42.0) | feitas; ressalvas tratadas (ouvintes da restauração, contraste do roxo) ou registradas (PER-08 por campo) |

Detalhes: RELATORIO_CONSULTORIA.md › Rodada 3.

## Próxima ação

Responsável: implantar o receptor v6 (passos no relatório), rodar as homologações mínimas (rodada 1, rodada 2, decisões e rodada 3), atualizar o Linha.html dos celulares para a 2.42.0 (primeiro o do ADM) e decidir o merge do PR #342. Itens ainda sem decisão: tabelas "Decisões pendentes" da rodada 1 e REP-10/ANX-10 da rodada 2.
