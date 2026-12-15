# Linha · Entrega 1 (configuração automática, backup 30 min, Indicadores) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O app do Linha publicado no `github.io` já chega com o Drive configurado (link, token de gravação e de leitura vindos de segredos do GitHub). O backup automático passa de 6 h para 30 min, e o módulo "Gestão" aparece como "Indicadores".

**Architecture:** `scripts/celular-site.mjs` lê `LINHA_DRIVE_URL`, `LINHA_DRIVE_TOKEN` e `LINHA_DRIVE_TOKEN_LEITURA` do ambiente e injeta `window.VAC_LINHA_PADRAO` no `index.html` publicado. O lançador (`celular/linha`) completa `linha.backup` com esse padrão só quando falta. O workflow `app-linha.yml` repassa os segredos. A troca de nome é só de texto.

**Tech Stack:** JavaScript ES2022 dentro do `Plataforma.html` (blocos editados com `node scripts/bloco.mjs`), Node 22, Playwright 1.63, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-12-15-linha-drive-automatico-design.md` (Entrega 1) + decisão de 15/12/2026: backup automático a cada 30 min.

## Global Constraints

- O segredo nunca entra no Git: só pelo ambiente do workflow. Sem as três variáveis, a página sai igual à de hoje.
- `Linha.html` gerado pela Administração e `celular-site.mjs --arquivo` **não** recebem o padrão.
- Configuração já salva no celular (`linha.backup` com `url` e `token`) **nunca** é trocada pelo padrão. Campos vazios (`leitura`) podem ser preenchidos.
- A pasta `Gestao`, o id `ges`, as chaves `linha.gestao.*` e as classes CSS não mudam. Só o texto visível muda de "Gestão" para "Indicadores".
- Versão: Linha 2.27.0 · plataforma 3.2.90; entrada em `NOVIDADES` (a primeira); `npm run atualizar:metadados` depois de mudar blocos.
- O teste `bk-celular` (B8) continua: nenhum arquivo traz `const BK_PADRAO=`.
- Testes sem internet (`testes/http-local.cjs`).

## Review Focus

1. **Celular ADM já configurado por QR, com token diferente do padrão:** nada muda (url e token próprios; o ADM continua ADM). Testado na Task 2.
2. **Celular que desligou o backup** (Configurar › Desligar grava `{url:'',token:''}`): o padrão não pode religar sozinho a cada abertura. Testado na Task 2 (marcador `padraoRecusado`).
3. **Página com só 1 ou 2 das 3 variáveis:** o build falha com mensagem clara, em vez de publicar uma configuração pela metade. Testado na Task 1.
4. **Backup em 30 min com o app aberto o dia todo:** no máximo 1 envio a cada 30 min, mantendo a espera de 15 min depois de uma falha. Testado na Task 3.
5. **Texto "Gestão" em aviso que leva ao módulo** (ex.: "ligue o Drive da Gestão: Trocar de módulo › Gestão › Drive"): tem de virar Indicadores, senão o técnico procura um botão que não existe. Testado na Task 4.

---

### Task 1: Padrão na página publicada (build + workflow)

**Files:**
- Modify: `scripts/celular-site.mjs`
- Modify: `.github/workflows/app-linha.yml`
- Test: `testes/plataforma/app-cel-padrao.cjs` (novo; registrar em `scripts/testar-plataforma.mjs` depois de `app-cel-site`)

**Interfaces:**
- Produces: no `index.html` publicado, antes do primeiro `<script>` do lançador, `<script>window.VAC_LINHA_PADRAO={"url":"…","token":"…","leitura":"…"}</script>` (JSON escapado com `seg`). Sem as variáveis, o texto `VAC_LINHA_PADRAO` não aparece.

- [ ] **Step 1: Write the failing test** `app-cel-padrao.cjs`: roda `celular-site.mjs` em 4 pastas temporárias com `env`:
  - (a) sem variáveis → `index.html` não contém `VAC_LINHA_PADRAO`;
  - (b) com `LINHA_DRIVE_URL=https://script.google.com/macros/s/TESTE-FICTICIO/exec`, `LINHA_DRIVE_TOKEN=tok-ficticio`, `LINHA_DRIVE_TOKEN_LEITURA=leit-ficticio` → contém `window.VAC_LINHA_PADRAO=` com os três valores;
  - (c) só `LINHA_DRIVE_URL` → o processo sai com código ≠ 0 e a mensagem contém `LINHA_DRIVE_TOKEN`;
  - (d) `--arquivo` com as três variáveis → o arquivo não contém `VAC_LINHA_PADRAO`;
  - (e) URL fora de `https://script.google.com/` → sai com erro.
- [ ] **Step 2: Run** `node testes/plataforma/app-cel-padrao.cjs`. Expected: FAIL em (b).
- [ ] **Step 3: Implement** em `celular-site.mjs`: ler as 3 variáveis; todas vazias → nada; parcial ou URL inválida → `throw new Error('LINHA_DRIVE_URL, LINHA_DRIVE_TOKEN e LINHA_DRIVE_TOKEN_LEITURA vão juntos (…)')`; completas e sem `--arquivo` → `troca(h, '<script>', '<script>window.VAC_LINHA_PADRAO='+seg({url,token,leitura})+'</script>\n<script>', 'linha')`, aplicado na primeira ocorrência (ajustar `troca` ou usar `indexOf`). O log final diz "com Drive padrão" ou "sem Drive padrão", **sem imprimir valores**.
- [ ] **Step 4: Workflow:** nos dois passos que rodam `celular-site.mjs` (tarefas `montar` e `ramo`), adicionar `env:` com `LINHA_DRIVE_URL: ${{ secrets.LINHA_DRIVE_URL }}` e os outros dois.
- [ ] **Step 5: Run** o teste. Expected: PASS (a–e).
- [ ] **Step 6: Commit** `git add scripts/celular-site.mjs .github/workflows/app-linha.yml testes/plataforma/app-cel-padrao.cjs scripts/testar-plataforma.mjs && git commit -m "Linha: Drive padrão na página publicada (segredos do GitHub)"`

### Task 2: O app adota o padrão quando falta configuração

**Files:**
- Modify: bloco `celular/linha` (função `bkPreparar`, junto de `/* LINHA_DRIVE_PRIVADO */`)
- Test: `testes/plataforma/app-cel-padrao.cjs` (parte 2, no navegador)

**Interfaces:**
- Consumes: `window.VAC_LINHA_PADRAO` (Task 1); `bkLocal()`, `bkGravar(c)`, `bkUrlOk(u)`.
- Produces: `bkPadrao(): boolean` (aplicou ou não). `linha.backup` ganha `origem:'pagina'` quando vem do padrão. `bkLimpa` (Desligar) grava também `padraoRecusado:true`.

- [ ] **Step 1: Write the failing test** (Pixel 7, página da Task 1 (b) servida em 127.0.0.1, receptor simulado como em `bk-celular`):
  - celular vazio → `linha.backup` = `{url, token:'tok-ficticio', leitura:'leit-ficticio', auto:true, arq:true, origem:'pagina'}`; a home não mostra "não configurado"; o Indicadores `GD.cfg().ok === true`;
  - celular com `linha.backup` `{url:URL2, token:'meu-token'}` → continua igual, com `leitura` preenchida só se faltava;
  - celular com `{url:'',token:'',padraoRecusado:true}` → continua desligado depois de recarregar.
- [ ] **Step 2: Run.** Expected: FAIL (backup vazio).
- [ ] **Step 3: Implement** `bkPadrao()`, chamada no início de `bkPreparar()`:
  - sem `VAC_LINHA_PADRAO` válido, sai;
  - `local` nulo ou sem `url`/`token` e sem `padraoRecusado` → `bkGravar({url,token,leitura,auto:true,arq:true,ap:'',origem:'pagina'})`;
  - `local` com url e token, mas sem `leitura` e com a mesma `url` → completa `leitura`.
  - `bkLimpa` grava `padraoRecusado:true`.
- [ ] **Step 4: Run.** Expected: PASS. Rodar também `bk-celular`, `bk-adm-celular` e `gestao-drive`: PASS.
- [ ] **Step 5: Commit.**

### Task 3: Backup automático a cada 30 min

**Files:**
- Modify: bloco `celular/linha` (`BK_AUTO_H`)
- Test: `testes/plataforma/bk-auto.cjs` (ajustar as expectativas de 6 h)

**Interfaces:** `BK_AUTO_MIN=30` substitui `BK_AUTO_H=6`. `bkAutoDevido` compara com `BK_AUTO_MIN*60e3`. `BK_TRY_MIN=15` e o tique de 10 min ficam.

- [ ] **Step 1:** No `bk-auto`, trocar as esperas: com o relógio do Playwright, envio às 10:00; às 10:29 nada; às 10:31 envia (o tique de 10 min ou ao voltar para o app).
- [ ] **Step 2: Run** `node testes/plataforma/bk-auto.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement** a troca da constante e o texto de ajuda que diz "6 h" (procurar `6 h` no bloco e no LEIAME).
- [ ] **Step 4: Run** `bk-auto` e `bk-celular`. Expected: PASS.
- [ ] **Step 5: Commit.**

### Task 4: "Gestão" → "Indicadores" na tela

**Files:**
- Modify: blocos `celular/linha` (14 ocorrências), `celular/gestao` (7), `celular/manutencao` (3); só texto visível (títulos, botões, avisos, `NOMES.ges`)
- Modify: testes que procuram o texto antigo (`grep -l "Gestão" testes/plataforma/*.cjs`; trocar só asserções de texto de tela)
- Modify: `CELULAR/LEIAME.md` (seção Gestão: nome do módulo)

- [ ] **Step 1:** Listar cada ocorrência (`node scripts/bloco.mjs <bloco> | grep -n Gestão`) e marcar texto visível × comentário/chave. Comentários ficam.
- [ ] **Step 2:** Trocar o texto visível ("Drive da Gestão" → "Drive dos Indicadores"; "Gestão › Drive" → "Indicadores › Drive"; botão do lançador `<b>Gestão</b>` → `<b>Indicadores</b>`).
- [ ] **Step 3: Run** os testes `gestao-*`, `man-passagem`, `linha-voltar`, `app-cel-linha`. Ajustar só as asserções de texto. Expected: PASS.
- [ ] **Step 4:** Asserção nova em `app-cel-padrao`: o menu mostra "Indicadores" e nenhum texto visível do `#app`/menu contém "Gestão".
- [ ] **Step 5: Commit.**

### Task 5: Versão, Novidades, documentação e regressão

**Files:** `Plataforma.html` (`VERSAO` 2.27.0 nos 4 blocos do celular, `VERSION` 3.2.90, `NOVIDADES`), `package.json`, `package-lock.json`, `testes/plataforma/mt-apagar.cjs` (versão no texto), `CELULAR/LEIAME.md`, `PENDENCIAS.md`.

- [ ] **Step 1:** Novidades 3.2.90:
  - "nova · Linha 2.27.0: o app da página já vem com o Drive configurado; ninguém precisa ler QR nem digitar código.";
  - "melhoria · backup automático a cada 30 min com o app aberto.";
  - "melhoria · o módulo Gestão agora se chama Indicadores."
- [ ] **Step 2:** LEIAME: seção "Drive automático (Linha 2.27.0)" com os 3 segredos (nomes, onde criar), o comportamento (não troca o que já existe; Desligar fica desligado) e o aviso de trocar as chaves no Google quando o padrão sair da página.
- [ ] **Step 3:** `npm run atualizar:metadados`; rodar `novidades`, `metadados`, `arquivo-unico`, `mt-apagar`, `app-cel-site`, `bk-*`, `gestao-*`, `man-*`. Expected: PASS.
- [ ] **Step 4: Commit**, push e PR rascunho.

## Depois do merge (responsável)

1. GitHub › Settings › Secrets and variables › Actions › New repository secret: `LINHA_DRIVE_URL`, `LINHA_DRIVE_TOKEN`, `LINHA_DRIVE_TOKEN_LEITURA` (mesmos valores do Apps Script).
2. Actions › App da linha (página) › Run workflow (ou esperar o publish automático do merge).
3. Abrir o app no celular: Dados e envio deve mostrar o Drive ligado.
