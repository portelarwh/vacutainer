# Consultoria de QA · progresso

Rodada: QA e melhorias, 20/12/2026. Relatório: [RELATORIO_CONSULTORIA](RELATORIO_CONSULTORIA.md).

## Situação

- Repositório: `portelarwh/vacutainer`.
- Branch: `claude/tender-bell-wsz7d6` (branch dedicada definida pelo ambiente da sessão; substitui o nome `consultoria/qa-e-melhorias-20261220` sugerido no roteiro).
- Base: `main` em `42743d9` (plataforma 3.2.125). Entrega: plataforma 3.2.126.
- Commits técnicos: `057885d`, `839e25f`, `b1296f9`, `a11f050`, `26e7439` (+ documentação).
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
| Produção/OEE e consumidores | auditado; OEE-01, 03, 05, 06, 08, 09 corrigidos; OEE-02/04/07 aguardam decisão |
| Waste, Gel, Paradas, Equipamentos, Iniciativas | auditado; MOT-01, 02, 03, 04, 05, 08, 10 corrigidos; MOT-06/07/11 aguardam decisão |
| Casca, segurança, desempenho, telas | auditado; sem P1; UI-01 (lentidão em CPU modesta) no backlog |
| Linha 360° | LIN-01 corrigido |
| App do celular | não reauditado (auditoria de 19/12 e correções do #339) |

## Limitações

Sem pasta SMB real, sem duas estações físicas, sem Edge corporativo. Concorrência simulada no navegador (OPFS e backend em memória).

## Próxima ação

Responsável: decidir os itens da tabela "Decisões pendentes" do relatório e rodar o roteiro mínimo de homologação.
