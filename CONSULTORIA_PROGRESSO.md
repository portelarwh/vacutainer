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

## Rodada 2 (pedida em 20/12/2026, em andamento)

Pedido: auditar o repositório inteiro, inclusive o app Linha do celular, ícones nas páginas, transição e posição da janela ao trocar de página.

| Frente | Situação |
|---|---|
| App Linha do celular (lançador, Operação, Manutenção, Gestão, Checklist, receptor .gs) | auditoria em andamento |
| Navegação: ícones, transição, posição da janela, deep link, teclado | auditoria em andamento |
| Linha 360° (planta, fotos, Formulários, CIL, Modelos), Linha do tempo, ferramentas, cadastros da Administração, Projetos | auditoria em andamento |
| Scripts, CI, testes órfãos, receptor, documentação | auditoria em andamento |

Achados vão para o RELATORIO_CONSULTORIA.md (seção Rodada 2) com os mesmos critérios: correção com teste; regra ambígua só documentada.

## Próxima ação

Responsável: decidir os itens da tabela "Decisões pendentes" do relatório e rodar o roteiro mínimo de homologação.
