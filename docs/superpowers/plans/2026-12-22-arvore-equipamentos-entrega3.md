# Árvore de equipamentos · Entrega 3 (fotos ligadas ao equipamento) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada foto de `IMAGENS/Linha` passa a ter um equipamento dono. A pasta define o dono e o mapa corrige. O banco filtra por equipamento, o painel Equipamentos mostra as fotos de cada um e o export entrega a lista para a Entrega 4 (galeria na ficha).

**Architecture:**
- **comum/bases:** função pura `vacMapa.donoPasta`, que lê o dono pelo nome da pasta. O celular (Entrega 5) vai reusá-la.
- **motor/linha:**
  - bloco aditivo `fotosDono` na base, com a op `{k:'fotoDono'}`;
  - resolução do dono (`donoFoto`);
  - export aditivo `fotos` e `fotosPasta`;
  - telas: janela da foto, banco, sugestão ao colocar e painel Equipamentos.
- **motor/portal:** só a entrada de Novidades.

**Tech Stack:**
- `Plataforma.html` único, editado por bloco: `node scripts/bloco.mjs <bloco> > arq` e de volta com `node scripts/bloco.mjs <bloco> arq`. **Sempre extrair o bloco de novo antes de editar**: devolver uma cópia velha apaga código.
- JavaScript ES2022.
- Testes: `node --test` (unidade) e Playwright 1.63.0 (`testes/plataforma/*.cjs`, listados em `scripts/testar-plataforma.mjs`, conferir com `--listar`).
- Testes novos de tela abrem o quadro com `require('./quadro-pronto.cjs')(page,'Módulo Linha 360°')`.

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md`, seções "Entrega 3", "Fora do escopo", "O que seria um fracasso" e "Respostas à revisão do construtor" (foto principal do cadastro).

**Desvio registrado da spec:** a spec dizia que a foto no mapa (`{k:'foto'}`) ganharia `eq` opcional. Aqui a correção fica num bloco próprio, `fotosDono`, por caminho. Assim corrige também foto que ainda não está na planta, não depende de "Tirar do mapa" (`ativo:false`) e não muda o que `fotosMapa()` desenha.

**Base:** commit local `f16c466` (Entrega 2, PR #354 em revisão). Trabalhar na branch local `e3-fotos`. **Não fazer push** até o #354 entrar na main; depois a branch é refeita sobre a main.

## Condições do chat "Administração geral" (aprovação de 22/12/2026)

1. Código por inteiro: EQ3 não pega "EQ31 ..."; sem diferenciar maiúscula; vale a pasta mais funda (Tarefa 1).
2. Equipamento desativado: a foto continua com dono e mostra "EQ31 (desativado)", nunca "Sem dono" (Tarefas 2 e 3).
3. Foto renomeada ou movida fora do app: a correção antiga fica órfã; a tela mostra e deixa remover, sem apagar sozinha (Tarefa 4).
4. Duas estações trocando o dono da mesma foto: vale a última, a tela mostra quem e quando; falha de gravação avisa (Tarefas 2 e 3).
5. Base com `fotosDono` aberta e gravada pelas versões anteriores (main 3.2.143 da6d1d2 e f16c466): provar que o bloco não some; se sumir, dizer na implantação (Tarefa 2).
6. Pasta não lida: "não sei", nunca 0 fotos. Medir a leitura com 1.000 fotos em 4 níveis, sem travar a abertura (Tarefa 2).
7. Export só por acréscimo; Equipamentos e o Linha no celular ignoram sem erro (Tarefa 2).
8. Juiz por tarefa; PR só depois do mapa (#354) na main. Número da plataforma: o próximo livre, confirmado pelo chat.

## Global Constraints

- **Regra 1:** só a Linha 360° grava `linha360-base.json`. O cadastro é lido por `vacCad()`/`eqsTodos()`. Nenhum outro motor muda.
- **Fotos nunca entram nas bases:** a base e o export guardam só o caminho (`IMAGENS/Linha/...`).
- **Pasta define, mapa corrige:**
  - o dono pela pasta é **calculado na leitura** e nunca gravado;
  - a correção do mapa fica no bloco `fotosDono` e **vence a pasta**;
  - correção com `eq:null` volta ao dono da pasta;
  - correção com `eq:''` marca "sem equipamento" de propósito.
- **Regra da pasta:**
  - o dono é a pasta **mais funda** do caminho (até 4 níveis; `vacImagens` já devolve `pasta`) cujo nome começa por um código do cadastro seguido de espaço, `_`, `-` ou fim (`EQ31 Elevador`, `EQ31_Elevador`, `EQ31-x`, `EQ31`);
  - a comparação ignora maiúsculas e devolve o código como está no cadastro;
  - vale qualquer equipamento do cadastro, ativo ou desativado;
  - sem pasta assim, a foto fica sem dono.
- **Regra 3:** toda gravação passa por `Store.commit` (fila, releitura e confirmação). A mensagem diz "gravado" só depois que o Store confirmar; antes disso diz "aguardando gravação", como na Entrega 2.
- **Regra 4:** corrigir o dono exige `fmPode('configurar')`, a mesma permissão de colocar foto. Sem ela, a tela mostra o dono só para leitura, e um clique forçado é recusado com `fmSemPerm('configurar')`, sem nada na fila.
- **Regra 8:** a correção guarda `por` e `porId` (`vacPessoa.eu()`); a tela mostra `vacPessoa.nome(porId, por)`.
- **Regra 10:** `schemaVersion` da Linha 360° continua **1**; `fotosDono` é bloco aditivo; nada de migração.
- **Export aditivo** (`exportsVersion` continua 1):
  - `fotos: [{arq, eq, origem, x?, y?}]`, com `origem` igual a `'pasta'`, `'mapa'` ou `''` (sem dono);
  - `x` e `y` só para foto colocada na planta;
  - `fotosPasta: true` só quando a pasta foi lida com sucesso nesta abertura (`Fotos.r.ok`). Com `false`, a lista traz só as fotos conhecidas pela base (colocadas ou corrigidas): **ausência não vira zero**.
- **Nada automático:** ao colocar uma foto sem dono, a tela **sugere**; só grava no clique.
- **Versões:**
  - Linha 360° **3.13.0** (`PAGE.versao`, `APP_VERSION`, `VERSOES`, manifesto);
  - a plataforma usa o número que o chat "Administração geral" indicar na Tarefa 5 (provável 3.2.147). Até lá, nada de versão nem de Novidades.
- Depois de mexer em código incorporado: `npm run atualizar:metadados`.
- Testes sem internet. Dados de demonstração só fictícios.
- Textos de tela em português, frases curtas. Aparência pela skill padrao-visual.
- **Não mexer:**
  - funções `cil*`;
  - `render()`, além de acrescentar uma chamada;
  - `vacAoTrocarUsuario`;
  - celular/*;
  - o kit comum.

## Review Focus

1. **Pasta com nome parecido com código:**
   - `EQ3 Bomba` não pode virar dono `EQ31`, nem o contrário;
   - `EQ31x`, `Antigo EQ31` e `eq31 elevador` em minúsculas: só o último é dono (`EQ31`);
   - pasta `EQ99` fora do cadastro não é dona.
2. **Foto em pasta dona e subpasta dona** (`EQ10 Tray/EQ31 Elevador/a.jpg`): vence a mais funda (`EQ31`).
3. **Pasta não lida** (sem pasta conectada ou erro de leitura):
   - o export sai com `fotosPasta:false` e as fotos da base, sem dono de pasta inventado;
   - a janela da foto não afirma "pela pasta".
4. **Duas estações corrigem fotos ao mesmo tempo:**
   - fotos diferentes: as duas correções ficam;
   - a mesma foto: fica a última gravada, com `por` e `em`.
   - Nenhuma correção some na releitura.
5. **Foto tirada do mapa ou arquivo renomeado:**
   - a correção não se perde (ela é por caminho);
   - foto que não está mais na pasta continua aparecendo como hoje ("não encontrada"), com o dono corrigido.

---

### Task 1: `vacMapa.donoPasta` (comum/bases)

**Files:**
- Modify: `Plataforma.html`, bloco `comum/bases` (objeto `vacMapa`).
- Test: `testes/plataforma/vac-mapa.test.mjs`.

**Interfaces:**
- Produces: `vacMapa.donoPasta(pasta: string, codigos: Iterable<string>) -> string`. Devolve o código como veio em `codigos`, ou `''`.
  - `pasta` é o caminho relativo a `IMAGENS/Linha`, com partes separadas por `/` (o campo `pasta` dos itens de `vacImagens.listar`), e pode ser `''`.
  - A busca vai da parte mais funda para a mais rasa. Uma parte casa um código quando `parte.toUpperCase()` começa por `codigo.toUpperCase()` e o próximo caractere é espaço, `_`, `-` ou o fim.
  - Se duas partes da mesma profundidade casarem códigos diferentes, vence o código mais longo.

- [ ] **Step 1: Write the failing tests** in `vac-mapa.test.mjs` (usando o `api()` existente):

```js
test('donoPasta: pasta mais funda que começa por código', () => {
  const {vacMapa: m} = api(), C = ['EQ3', 'EQ31', 'EQ10'];
  assert.equal(m.donoPasta('EQ31 Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31_Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31-Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31', C), 'EQ31');
  assert.equal(m.donoPasta('eq31 elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ3 Bomba', C), 'EQ3');
  assert.equal(m.donoPasta('EQ31x', C), '');
  assert.equal(m.donoPasta('Antigo EQ31', C), '');
  assert.equal(m.donoPasta('EQ99 Fora', C), '');
  assert.equal(m.donoPasta('EQ10 Tray/EQ31 Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ10 Tray/Detalhes', C), 'EQ10');
  assert.equal(m.donoPasta('', C), '');
  assert.equal(m.donoPasta('EQ10 Tray', new Set(['EQ10'])), 'EQ10');
});
```

- [ ] **Step 2: Run and see it fail.** Run: `node --test testes/plataforma/vac-mapa.test.mjs`. Expected: FAIL with `m.donoPasta is not a function`.
- [ ] **Step 3: Implement `donoPasta`** inside the frozen `vacMapa` in `comum/bases`, with a comment of one line citing "Entrega 3 · pasta define". Then run `npm run atualizar:metadados`.
- [ ] **Step 4: Run and see it pass.** Run: `node --test testes/plataforma/vac-mapa.test.mjs && npm run -s test:unit`. Expected: all pass.
- [ ] **Step 5: Commit.** `git add Plataforma.html testes/plataforma/vac-mapa.test.mjs` and commit "Base comum: vacMapa.donoPasta (dono da foto pela pasta)".

---

### Task 2: Dono da foto na base e no export (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha`.
- Create: `testes/plataforma/linha-fotos-dono.cjs`; register it in `scripts/testar-plataforma.mjs` right after `'linha-mapa-desenho',`.
- Modify: `testes/plataforma/linha-fotos.cjs` only if a demo name it asserts changed. No assert may be removed.

**Interfaces:**
- Consumes: `vacMapa.donoPasta` (Task 1).
- Produces:
  - op `{k:'fotoDono', it:{id: arq, arq, eq: string|null, em, por, porId}}`, applied in `applyOp` with `up(D.fotosDono, op.it)` after creating `D.fotosDono=[]` if missing (same shape as `k:'foto'`);
  - `donoFoto(arq: string) -> {eq: string, origem: 'mapa'|'pasta'|'', em?: string, por?: string, porId?: string}`. Precedence: a `fotosDono` record with `eq !== null` gives `origem:'mapa'`. Otherwise the folder (only when `Fotos.r?.ok`) gives `origem:'pasta'`. Otherwise `{eq:'', origem:''}`.
  - `codigosCadastro() -> string[]`: every equipment code in the register, active or not.
  - `fotoDonoGravar(arq: string, eq: string|null) -> void`: checks `fmPode('configurar')` and `fmSemPerm`, then calls `Store.commit`. Toasts:
    - "Foto ligada a <EQ>.";
    - "Foto volta ao equipamento da pasta.";
    - "Foto marcada sem equipamento.";
    - with ", aguardando gravação." in place of "." while the Store has not confirmed.
  - `fotosExport() -> {fotos: Array, fotosPasta: boolean}`, merged into the Linha export object next to `semLocal`.
  - Pasta reading at open: call `lerFotos()` once after `Store.init` when `raizImg()` exists. Reading the listing writes nothing.
- Demo:
  - in `vacImagens` `NOMES`, the first two photos go to the folders `EQ10 Tray Loader` and `EQ03 Gel dispensor`;
  - the other photos keep their folders;
  - EQ10 and EQ03 are codes in the demo register (check this in the test).

- [ ] **Step 1: Write the failing test** `linha-fotos-dono.cjs` (demo `?demo=1#/linha`, Configuração › Fotos). Steps and asserts:
  1. `donoFoto` of the photo in `EQ10 Tray Loader` → `{eq:'EQ10', origem:'pasta'}`; a photo in the root → `{eq:'', origem:''}`.
  2. As PROC (configurar), `fotoDonoGravar(fotoRaiz,'EQ01')` → `donoFoto(...).origem==='mapa'`, `eq==='EQ01'`, `Store.data.fotosDono` has 1 record with `porId` filled in.
  3. `fotoDonoGravar(fotoEQ10,'')` → `{eq:'', origem:'mapa'}`; then `fotoDonoGravar(fotoEQ10,null)` → back to `{eq:'EQ10', origem:'pasta'}`.
  4. Export (`Store.data.exports` after saving): `fotosPasta===true`; it contains `{arq:fotoRaiz, eq:'EQ01', origem:'mapa'}` and `{arq:fotoEQ10, eq:'EQ10', origem:'pasta'}`; a photo placed on the plant carries `x` and `y`; no item carries image content (`JSON.stringify(export.fotos)` has no `data:`).
  5. Simulate the folder not read (`Fotos.r={ok:false,itens:[],motivo:'x'}` before the export) → `fotosPasta===false`, and every item has `origem` in `['mapa','']`.
  6. Without `configurar` (LIDER, as linha-mapa-permissao does): `fotoDonoGravar` refuses, with a "não permite" toast, and `Store.queue.length` stays the same.
  7. Two stations (two contexts on the same test folder, as in `linha-mapa-permissao`): A fixes photo X, B fixes photo Y and saves after A → after rereading, both corrections are in the base. A then fixes Y to another code → Y has A's code, `por` set.
  8. Deactivated owner (condição 2): in the test, deactivate EQ10 in the demo register the Linha reads (`vacCad()` data, as other tests do) → `donoFoto(fotoEQ10)` still `{eq:'EQ10', origem:'pasta'}`.
  9. Save failure (condição 4): make the next write fail (as `linha-mapa-permissao` does for the stuck-queue notice) → `fotoDonoGravar` toast ends in ", aguardando gravação." and the `#l3Fila` notice appears; the record is not lost after the write works again.
  10. `tirarFoto` of the photo corrected in step 2 → `donoFoto` still `{eq:'EQ01', origem:'mapa'}`.
  11. No page error (`pageerror` empty).
- [ ] **Step 1b: Proofs that are not permanent tests** (record commands and numbers in the report; scripts go in the scratchpad, not in the repo):
  - **Condição 5:** a test folder whose `linha360-base.json` has a `fotosDono` block, opened by each previous version: the main the stations may have open, 3.2.143 (`git show da6d1d2:Plataforma.html > <scratch>/antiga-main.html`), and the map delivery (`git show f16c466:Plataforma.html > <scratch>/antiga-mapa.html`); run each with `PLATAFORMA_HTML`, with one change saved (for example, rename a ponto) → reread the file: `fotosDono` still there, same records. If it disappears, say so in the report (it goes to the implantação in Task 5).
  - **Condição 6:** a real folder with 1.000 small images in 4 levels under `IMAGENS/Linha` (for example 10 × 10 × 10 folders). Measure the time until `vacPagina.pronto()` with and without those images, and the time `lerFotos()` takes to finish. Expected: opening is not delayed by more than 300 ms (the listing runs after it), and the listing finishes in under 5 s. Record the numbers. If this fails, stop and report BLOCKED with the numbers.
  - **Condição 7:** `npm run test:celular` and the Equipamentos tests that read the Linha export (`node testes/tequip.js` and `grep -l "Ext.linha\|linha360" testes/plataforma/*.cjs` for the ones touching Equipamentos) exit 0 with the new export. Also check, by reading the code, that the phone map package (Linha 360° › Enviar mapa ao celular) does not copy `fotos` or that the phone ignores the extra field.
- [ ] **Step 2: Run and see it fail.** Run: `node testes/plataforma/linha-fotos-dono.cjs`. Expected: FAIL with `donoFoto is not defined`.
- [ ] **Step 3: Implement** in `motor/linha`: the op in `applyOp`, `codigosCadastro`, `donoFoto`, `fotoDonoGravar`, `fotosExport` in the export, `lerFotos()` at open, and the demo `NOMES`. Then `npm run atualizar:metadados`.
- [ ] **Step 4: Run and see it pass.** Run:
  - `node testes/plataforma/linha-fotos-dono.cjs`
  - `node testes/plataforma/linha-fotos.cjs`
  - `node testes/plataforma/linha-mapa-permissao.cjs`
  - `node testes/plataforma/base-limpa-motores.cjs`
  - `npm run -s test:unit`

  Expected: all exit 0.
- [ ] **Step 5: Commit.** Explicit paths; message "Linha 360°: dono da foto (pasta define, mapa corrige) e export de fotos".

---

### Task 3: Janela da foto e sugestão ao colocar (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha` (`verFoto`, `colocarFoto`).
- Test: `testes/plataforma/linha-fotos-dono.cjs` (new steps).

**Interfaces:**
- Consumes: `donoFoto`, `fotoDonoGravar` and `codigosCadastro` (Task 2); `pontoPerto(f)` and `eqDoPonto(p)` (existing).
- Produces: `fotoTrocarEq(arq: string) -> void`, which opens the chooser `#fotoEq` inside the photo window.

**Copy (exact):**
- Line in the photo window, below the title:
  - `Equipamento: <b>EQ31 · Elevador</b> (pela pasta)`;
  - `Equipamento: <b>EQ31 · Elevador</b> (corrigido no mapa por <nome> em <dd/mm hh:mm>)`;
  - `Sem equipamento` (with "(corrigido no mapa por …)" when it was a choice).
- Folder not read (`!Fotos.r?.ok`) and no correction: `Equipamento: pasta não lida`, with no "(pela pasta)" and no "Sem equipamento".
- Code outside the register: `EQ99 (fora do cadastro)`. Deactivated equipment: `(desativado)` after the name.
- Button **Trocar** (`data-fotoeq`), only with `configurar`.
- In the chooser `#fotoEq`:
  - a search field;
  - the list of active register equipment (`código · nome`, indented by tree level);
  - at the end, **Sem equipamento** and, when there is a correction, **Voltar ao da pasta (EQxx)** or **Voltar ao da pasta (sem equipamento)**.
- Suggestion, after `colocarFoto` of a photo with `donoFoto(arq).eq===''`, when the nearest ponto has equipment:
  - status notice `#fotoSug` (`role="status"`) with the text `Foto sem equipamento. Ligar a:`;
  - one button per equipment of the ponto (at most 3, in the ponto's order), plus **Agora não**;
  - the notice closes by itself after 15 s.
  - A photo that already has an owner gets no suggestion.

- [ ] **Step 1: Write the failing test steps** (append to `linha-fotos-dono.cjs`):
  1. Open the EQ10 photo (`verFoto`) → `#l3FotoModal` contains `Equipamento: EQ10 · Tray Loader (pela pasta)` and the **Trocar** button.
  2. Trocar → search for `EQ01` → click → the window shows `(corrigido no mapa por` and the base gets the record. Esc closes the chooser and keeps the window open; a second Esc closes the window.
  3. Trocar → **Voltar ao da pasta (EQ10)** → back to `(pela pasta)`.
  4. As LIDER: the window shows the line, without **Trocar** (`[data-fotoeq]` count 0).
  5. Place a root photo (no owner) on top of a ponto that has EQ01 → `#fotoSug` shows the `EQ01` button; click → `donoFoto` is `EQ01`/`mapa`. Place the EQ10 photo → no `#fotoSug`.
  6. **Agora não** → nothing recorded (`fotosDono` count unchanged).
  7. With `Fotos.r={ok:false,...}` and the root photo without correction → the window line is `Equipamento: pasta não lida`.
  8. With EQ10 deactivated → the window line is `Equipamento: <b>EQ10 · Tray Loader</b> (desativado) (pela pasta)`.
  9. After another station corrects the same photo and the window is opened again → the line names that person and the time.
- [ ] **Step 2: Run and see it fail.** Run: `node testes/plataforma/linha-fotos-dono.cjs`. Expected: FAIL at step 1 ("Equipamento:" missing).
- [ ] **Step 3: Implement** the window line, `fotoTrocarEq` with `#fotoEq`, and the suggestion in `colocarFoto`. The chooser uses the same look as `#eqEscolha` (card, `role="dialog"`, focus returns to Trocar on close). Then `npm run atualizar:metadados`.
- [ ] **Step 4: Run and see it pass.** Run:
  - `node testes/plataforma/linha-fotos-dono.cjs`
  - `node testes/plataforma/linha-fotos.cjs`
  - `node testes/plataforma/linha-mapa-vincular.cjs`

  Expected: exit 0.
- [ ] **Step 5: Commit.** Message: "Linha 360°: janela da foto mostra e troca o equipamento; sugestão ao colocar foto sem dono".

---

### Task 4: Banco por equipamento e fotos no painel (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha` (`fotosPainel`, `eqListaHtml`, the `Fotos` state).
- Test: `testes/plataforma/linha-fotos-dono.cjs` (new steps).

**Interfaces:**
- Consumes: `donoFoto` and `codigosCadastro` (Task 2); `eqRows` and the Equipamentos panel (Entrega 2).
- Produces:
  - state `Fotos.eq: string`, where `''` = all, `'-'` = sem equipamento, otherwise a code;
  - `fotosDoEq(cod: string) -> string[]` (paths, owner = cod);
  - `abrirFotosDoEq(cod: string) -> void`.

**Bank (`fotosPainel`):**
- select `#fEq` (`aria-label="Equipamento"`) next to the subfolder filter. Options:
  - `Todos os equipamentos`;
  - `Sem equipamento (N)`;
  - one `EQxx · Nome (N)` per equipment with at least one photo, sorted by code.
- It combines with the existing filters (Todas / Não colocadas, subfolder, search).
- Each thumbnail with an owner gets a badge `<span class="l3-fdono">EQxx</span>`; one without an owner gets no badge.

**Panel (`eqListaHtml`):**
- in a row whose equipment has photos, a button **after** the row button (never a button inside a button): `data-eqfotos="COD"`, text `N fotos`, `aria-label="Ver N fotos de COD"`.
- Click → `abrirFotosDoEq(cod)`:
  - opens the photo bank of the current tab (Configuração › Fotos when it can configure and is already there; otherwise the Visão da linha Fotos layer, read-only);
  - sets `Fotos.eq=cod`;
  - redraws.
- Folder not read: no button and no count. Ausência não vira zero.

- [ ] **Step 1: Write the failing test steps:**
  1. Configuração › Fotos → `#fEq` lists `Sem equipamento (6)` and `EQ10 · Tray Loader (1)`. Choosing EQ10 leaves 1 thumbnail, with the `EQ10` badge.
  2. Combined with "Não colocadas" and the subfolder: the count matches the intersection.
  3. Panel: search `EQ10` → the row shows `1 foto`. Click → bank open with `#fEq` value `EQ10` and 1 thumbnail.
  4. With `Fotos.r={ok:false,...}` → no `[data-eqfotos]` in the panel.
  5. After correcting a root photo to EQ10 (Task 2 op), the panel shows `2 fotos` and the filter `EQ10 · Tray Loader (2)`.
  6. Orphan correction (condição 3): a `fotosDono` record (eq not null) whose path is not in the folder listing and not on the plant → the bank shows the list `Correções de fotos que não estão mais na pasta` with the path, the code, who and when, and a **Remover** button (only with `configurar`). Nothing is removed without the click. Remover → `fotoDonoGravar(arq, null)` and the item leaves the list. Folder not read → the list does not appear.
- [ ] **Step 2: Run and see it fail.** Expected: FAIL at step 1 (`#fEq` missing).
- [ ] **Step 3: Implement**, following the padrao-visual skill for the badge and the select. Then `npm run atualizar:metadados`.
- [ ] **Step 4: Run and see it pass.** Run:
  - `node testes/plataforma/linha-fotos-dono.cjs`
  - `node testes/plataforma/linha-fotos.cjs`
  - `node testes/plataforma/linha-mapa-achar.cjs`
  - `node scripts/varredura-visual.mjs --modulo "Linha 360°" --aba config`

  Expected: exit 0 and no new finding from the sweep.
- [ ] **Step 5: Commit.** Message: "Linha 360°: banco de fotos por equipamento e fotos no painel Equipamentos".

---

### Task 5: Version, documentation, homologação and regression

**Files:**
- Modify:
  - `Plataforma.html` (`NOVIDADES` in motor/portal, `PAGE.versao`/`APP_VERSION`/`VERSOES`/manifest of the Linha, `VERSION`);
  - `package.json`, `package-lock.json`;
  - `docs/FUNCIONALIDADES.md` (new section `EQ-ARV-03` at the top);
  - `docs/IMAGENS.md` (section "Dono da foto");
  - `docs/ESCOPO-EQUIPAMENTOS.md` (the photos item);
  - `PENDENCIAS.md`.
- Create: `homologacao/<versão>.json` (via `node scripts/homologacao.mjs nova`) and the generated HTML.

**Interfaces:** none new.

- [ ] **Step 1:** Ask the "Administração geral" chat (send_message) for the platform number. Use the one it gives; without an answer, use the next free number after the highest on main.
- [ ] **Step 2:** Bump Linha 360° to 3.13.0 and the platform to that number. Add the Novidades entry with short sentences:
  - novo: dono da foto pela pasta;
  - novo: trocar o equipamento na janela da foto;
  - novo: filtro Equipamento no banco;
  - novo: N fotos no painel;
  - melhoria: sugestão ao colocar foto sem dono;
  - melhoria: export de fotos para a Entrega 4.
- [ ] **Step 3:** Docs:
  - FUNCIONALIDADES `EQ-ARV-03`: rule of the folder, precedence, permission, export, what is out (gallery in the record = Entrega 4);
  - IMAGENS.md: how to name the folders (`EQ31 Elevador/`), with an example;
  - PENDENCIAS: the delivery line and "Limites da entrega 3" if any.
- [ ] **Step 4:** Homologação: `node scripts/homologacao.mjs nova`, fill in "como testar" and "esperado" (one item per test-and-click step of Tasks 2–4, in demo and in a real folder with an `EQxx Nome/` subfolder), then `node scripts/homologacao.mjs` and `node scripts/homologacao.mjs --verificar`.
- [ ] **Step 5:** Regression:
  - `npm run build && npm run test:unit && npm test && npm run test:plataforma && npm run test:reprodutibilidade`;
  - `node testes/simulacao/fluxo-mapa.cjs` must exit 0.

  Expected: all ok.
- [ ] **Step 6: Commit.** Explicit paths; message "Plataforma <versão> · Linha 360° 3.13.0: fotos ligadas ao equipamento (entrega 3)".
