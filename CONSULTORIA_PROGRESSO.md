# Consultoria de QA · progresso

Rodada: QA e melhorias, iniciada em 20/12/2026.

## Situação

- Repositório: `portelarwh/vacutainer`.
- Branch: `claude/tender-bell-wsz7d6` (branch dedicada definida pelo ambiente da sessão; substitui o nome `consultoria/qa-e-melhorias-20261220` sugerido no roteiro).
- Base: `main` em `42743d9` (plataforma 3.2.125).
- Último commit técnico verificado: `42743d9` (base).
- Remoto: branch publicada sem commits próprios até aqui.

## Comandos

```sh
npm ci
npm run build                 # verifica o HTML único (não reconstrói)
TEST_SHARD=1/2 node testes/tudo.js   # regressão em 2 partes (CI usa 4)
npm run test:unit
npm run test:plataforma
npm run test:reprodutibilidade
npm run atualizar:metadados   # depois de editar um bloco
node scripts/bloco.mjs <bloco> > arq.js   # extrair; com 2º argumento, gravar de volta
```

## Linha de base

- Build: aprovado (52 blocos, SHA-256 `b2b6be37…6b5d`).
- Lint: 82 erros, todos em `scripts/desempenho` e `testes/` (variáveis não usadas e globais de navegador dentro de `page.evaluate`). Nenhum no produto. CI não roda lint.
- Regressão `testes/tudo.js`: em execução.

## Fluxos

| Fluxo | Situação |
|---|---|
| Persistência, filas, backup, concorrência | auditoria em andamento |
| Produção/OEE e consumidores | auditoria em andamento |
| Waste, Gel, Paradas, Equipamentos, Iniciativas | auditoria em andamento |
| Casca, segurança, desempenho, telas | auditoria em andamento |

## Próxima ação

Consolidar achados das quatro auditorias, reproduzir P0/P1 e corrigir.
