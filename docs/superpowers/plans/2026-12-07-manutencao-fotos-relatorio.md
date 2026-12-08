# Manutenção: fotos da atividade e relatório PDF (PR A) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O técnico anexa fotos ao atendimento no celular (sem sinal), vê o rascunho salvo e compartilha um relatório PDF (parcial ou final) pelo WhatsApp.

**Architecture:** Tudo no app `CELULAR/manutencao.html` (bloco `celular/manutencao`): fotos em IndexedDB, texto no `LS` atual, PDF gerado no aparelho com o jsPDF que o lançador Linha já entrega ao módulo (mesmo padrão do jsQR). O pacote de envio (`manutencao` v1) ganha `osId`, `apId` e `fotos` só de texto; a plataforma atual ignora campos desconhecidos.

**Tech Stack:** HTML/JS puro (ES2022), IndexedDB, `navigator.share` com arquivo, jsPDF 2.5.1 (`biblioteca/jspdf`, já na plataforma), Playwright 1.63.0 para teste.

**Spec:** `docs/superpowers/specs/2026-12-07-manutencao-fotos-relatorio-design.md` · layout: `docs/superpowers/specs/img/manutencao-fotos-layout.png`

## Global Constraints

- Linha continua sendo o único HTML de celular. `Plataforma.html` é o único outro executável; edite blocos com `node scripts/bloco.mjs <id> <arquivo>` (ler o bloco: `node scripts/bloco.mjs <id> > arquivo`). Nunca edite o textarea à mão.
- Ao mudar `CELULAR/manutencao.html`: `node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html` (o teste `man-celular` exige igualdade). Ao mudar `CELULAR/linha.html`: o mesmo com `celular/linha`.
- Fotos: `reduzir` em 1280 px, JPEG 70%, sem EXIF; meta de 10 fotos em até 5 MB; etiquetas `Antes`, `Peça`, `Depois`, `Outro`.
- Alvos de toque de 56 px ou mais na barra fixa; tema escuro atual (variáveis `--ac2`, `--ok`, `--warn`, `--crit`).
- Nada bloqueia o PDF: campo vazio sai como "—". Faixa **PARCIAL** quando `sit==='pendente'` ou sem `fim`.
- Nome do PDF: `OS-<osId>_<equipamento>_<AAAA-MM-DD>.pdf` ou `Chamado-<id curto>_<equipamento>_<AAAA-MM-DD>.pdf`.
- Pacote `manutencao` continua `v:1`; só se acrescentam `osId`, `apId`, `fotos:[{etq,leg}]`. Nenhum campo existente muda. Não alterar fórmula, base, OS/MES/TPM nem `EqImp`.
- Pessoa = ID do cadastro (`tecId`); sem mudança nesta PR.
- Cada versão nova da plataforma ganha entrada em `NOVIDADES` (bloco `motor/portal`); o teste `novidades` exige a versão nova em primeiro.
- Testes rodam sem internet. Português do Brasil nos textos; frases curtas.

## Review Focus

1. Seletor de foto cancelado (nenhum arquivo): nada muda e não aparece erro.
2. Gravação falha (memória cheia no IndexedDB ou `LS`): aviso, a foto não é anexada e o atendimento fica intacto.
3. Arquivo que não decodifica (ex.: HEIC): aviso "Não consegui ler esta foto" e as demais fotos do lote seguem.
4. Apagar atendimento ou remover foto não deixa imagem órfã no IndexedDB; remover tem Desfazer por 5 s e sobrevive a fechar o app nesse intervalo.
5. App avulso sem jsPDF ou aparelho sem `navigator.canShare` de arquivo: o relatório cai no diálogo de impressão ou no download, sem erro de JavaScript.

Cada linha tem o teste que a fixa na tarefa dona (T1: 1–4; T4: 5; T4 também: 10+ fotos paginam).

---

## Mapa de arquivos

- **Modify** `CELULAR/manutencao.html`: fotos, viewer, vínculo com OS, relatório. Todo o código novo fica em seções comentadas `/* 0.5 · … */` dentro do `<script>` existente.
- **Modify** `CELULAR/linha.html`: marcador `/*JSPDF*/null/*JSPDF*/` e `window.VAC_LINHA_JSPDF()`.
- **Modify** bloco `motor/portal` (`MT_APP.gerarLinha`): injeta o jsPDF. **Modify** `scripts/celular-site.mjs`: idem na página publicada.
- **Create** `testes/plataforma/man-fotos.cjs`; **Modify** `scripts/testar-plataforma.mjs` (registrar depois de `'man-celular'`).
- **Modify** versões e docs (Tarefa 6).

Testes novos servem `CELULAR/manutencao.html` direto (sem cadastro, config `CFG0`) em Pixel 7, com `./chromium.cjs`.

---

### Task 1: Fotos no rascunho (dados, IndexedDB, redução, etiquetas)

**Files:**
- Modify: `CELULAR/manutencao.html` (junto de `novo()`, `LS`, `salvar`; `VERSAO` passa a `'0.5'`)
- Create: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Produces (globais do app):
  - `FotoDB = { abrir():Promise<IDBDatabase>, por(id,blob):Promise<void>, ler(id):Promise<Blob|null>, apagar(id):Promise<void>, ids():Promise<string[]> }` (banco `manutencao`, store `fotos`; rejeita com erro legível se a gravação falhar).
  - `reduzirFoto(file:File, max=1280, q=0.7): Promise<Blob>` (JPEG, rejeita se não decodifica).
  - `anexarFotos(a, files:File[]): Promise<{ok:number, falhas:number}>`: reduz, grava no `FotoDB`, empurra `{id,etq,leg:'',w,h,auto:true}` em `a.fotos`, chama `salvar()`.
  - `fotoEtq(a, fid, etq)`, `fotoLeg(a, fid, txt)`, `removerFoto(a, fid)` (tira de `a.fotos` na hora, apaga o blob após 5 s), `desfazerRemover()`, `limparFotosOrfas():Promise<void>` (chamada na abertura e em `apagarAtendimento`).
  - `a.fotos` (array, padrão `[]` em `novo()`); `etqAuto(a)`: 1ª foto `Antes`, demais `Outro`; `concluirEtq(a)`: ao marcar Concluído, a última foto com `auto:true` vira `Depois` (fotos que o técnico etiquetou à mão ficam como estão).
  - `memFotos(a): number` (bytes somados lidos do `FotoDB`), usado pelo selo.

- [ ] **Step 1: Escrever o teste `man-fotos.cjs` (parte T1)**, com servidor que entrega `CELULAR/manutencao.html`, Pixel 7, `pageerror` coletado, `/^https?:\/\/(?!127\.0\.0\.1)/` abortado e contado. Funções auxiliares: `jpg(cor,w=3000,h=2000)` gera um JPEG no `page` via canvas e devolve `Buffer`. Casos (cada um com `assert` e `console.log('ok …')`, no estilo de `man-celular.cjs`):
  - `anexa 3 fotos`: `setInputFiles` com 3 JPEGs de 3000×2000 → `AT[0].fotos.length===3`, etiquetas `['Antes','Outro','Outro']`, cada blob lido do `FotoDB` tem maior lado ≤ 1280 e `type==='image/jpeg'`, tamanho < 400 KB.
  - `concluir vira Depois`: `concluirEtq` troca só a última `auto` → `['Antes','Outro','Depois']`; depois de `fotoEtq(a,id2,'Peça')`, concluir não altera a 2ª.
  - `cancelar seletor` (RF1): `setInputFiles([])` → `fotos.length` igual e nenhum toast `Não consegui`.
  - `memória cheia` (RF2): stub `FotoDB.por = () => Promise.reject(new Error('QuotaExceededError'))` → `anexarFotos` devolve `{ok:0,falhas:1}`, `a.fotos` inalterado, toast com `Não guardei a foto`.
  - `imagem ilegível` (RF3): lote `[texto.txt renomeado .jpg, jpg válido]` → `{ok:1,falhas:1}` e toast `Não consegui ler esta foto`.
  - `remover e desfazer` (RF4): `removerFoto` → some de `a.fotos`; `desfazerRemover()` antes de 5 s → volta na mesma posição com o blob intacto; sem desfazer, `page.clock.fastForward(5100)` → `FotoDB.ler(id)===null`.
  - `órfãs` (RF4): grava um blob avulso `FotoDB.por('x1',…)`, `limparFotosOrfas()` → `FotoDB.ids()` só tem ids presentes em algum `AT[i].fotos`. Apagar o atendimento (`#del`) → `ids()` vazio.
  - `pedido de armazenamento`: `navigator.storage.persist` espionado é chamado uma vez na primeira foto.
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL (`FotoDB is not defined` ou similar)

- [ ] **Step 3: Implementar** as interfaces acima em `CELULAR/manutencao.html`. Aproveitar o corpo de `reduzir`/`FotoDB` de `CELULAR/index.html:2494-2498` como referência, mudando banco/store, `max`, qualidade e o `apagar`/`ids`. `anexarFotos` trata cada arquivo em `try/catch` separado (RF2/RF3) e chama `navigator.storage.persist()` na primeira foto de um aparelho. `novo()` ganha `fotos:[]`; atendimentos antigos sem o campo usam `a.fotos||[]`. O botão `#del` chama `limparFotosOrfas()` depois de `salvar()`; `render` inicial chama `limparFotosOrfas()` uma vez.
- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: todas as linhas `ok …`, sem erro de JavaScript e sem pedido externo.

- [ ] **Step 5: Sincronizar o bloco e conferir**

Run: `node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html && node testes/plataforma/man-celular.cjs`
Expected: `Bloco atualizado e arquivo validado: celular/manutencao`; `man-celular` verde.

- [ ] **Step 6: Commit** (`git add CELULAR/manutencao.html Plataforma.html dados testes/plataforma/man-fotos.cjs` e o que `bloco.mjs` tocar em metadados) · `feat(manutencao): fotos no rascunho do atendimento (0.5)`.

---

### Task 2: Tela do atendimento (faixa de fotos, barra fixa, foto ampliada)

**Files:**
- Modify: `CELULAR/manutencao.html` (`vAt`, `ligAt`, `vInicio`, `ligInicio`, bloco `<style>`)
- Modify: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Consumes: `FotoDB`, `anexarFotos`, `fotoEtq`, `fotoLeg`, `removerFoto`, `desfazerRemover`, `concluirEtq`, `memFotos` (Task 1).
- Produces: inputs `#fotoCam` (`accept="image/*" capture="environment" hidden`) e `#fotoGal` (`accept="image/*" multiple hidden`); botões `#bFoto`, `#bGal`, `#bRel` (barra `.bar` fixa, 56 px); faixa `#fotos` com `.th[data-f]` e `#add`; selo `#selo`; viewer com `#vw`, `.chip[data-etq]`, `#vLeg`, `#vTroca`, `#vRem`, `#vFecha`, navegação `‹ ›`; item da lista `[data-cam]` (📷). Rota `#at/<id>` abre o viewer com `?f=<fid>` não é necessário: o viewer é uma camada (`#vw`) sobre a tela.
- Produces: `abrirViewer(a, idx)`, `fecharViewer()`.

- [ ] **Step 1: Escrever os testes (parte T2)** em `man-fotos.cjs`:
  - `barra fixa`: com 12 campos preenchidos e rolagem no fim, `#bFoto` continua visível (`boundingBox` dentro do viewport) com altura ≥ 56.
  - `faixa e selo`: depois de anexar 3 fotos, `#fotos .th` tem 3 miniaturas com a etiqueta no rodapé e `#selo` contém `Salvo neste celular · 3 fotos`.
  - `+ Outra foto`: depois de uma foto pela câmera aparece `#outra`; tocar nele dispara o clique em `#fotoCam` (espionar `HTMLInputElement.prototype.click`).
  - `galeria`: `#fotoGal` tem `multiple` e não tem `capture`; `#fotoCam` tem `capture="environment"`.
  - `viewer`: tocar numa miniatura abre `#vw`; chip `Peça` muda `fotos[i].etq` (e `auto=false`); digitar em `#vLeg` grava a legenda; `#vRem` mostra toast com `Desfazer`; tocar em `Desfazer` restaura; `#vTroca` com novo arquivo troca o blob mantendo `etq`/`leg`.
  - `lista`: no início, cada atendimento tem `[data-cam]`; `setInputFiles` nele anexa a foto ao atendimento certo sem abrir o formulário.
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL em `barra fixa` (`#bFoto` não existe).

- [ ] **Step 3: Implementar a UI** conforme o layout (`docs/superpowers/specs/img/manutencao-fotos-layout.png`, telas 1 e 2). Faixa de fotos como cartão logo abaixo de "Quem e onde" (antes do cartão do vínculo da Tarefa 3, que vem no topo). Miniaturas por `URL.createObjectURL` do blob (revogar ao rerenderizar). Barra `.bar` com `position:sticky;bottom:0` e `padding-bottom:env(safe-area-inset-bottom)`; `main` ganha `padding-bottom` para não esconder o último campo. Toast com ação: estender `toast(t, acao)` aceitando `{txt, fn}` (5 s) sem mudar as chamadas atuais. Ao tocar em Concluído, chamar `concluirEtq(a)`. Viewer em tela cheia como `<div id="vw">` anexado ao `body`.
- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: todos os `ok …` das Tarefas 1 e 2.

- [ ] **Step 5: Varredura visual e sincronismo**

Run: `node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html && node testes/plataforma/man-celular.cjs`
Expected: verde. Gerar captura do atendimento com 3 fotos (Pixel 7, `deviceScaleFactor:2`) em `testes/saida/` e conferir contra o layout (só olhar; não commitar a captura).

- [ ] **Step 6: Commit** · `feat(manutencao): faixa de fotos, barra fixa e foto ampliada`.

---

### Task 3: Vínculo com OS e pacote de envio

**Files:**
- Modify: `CELULAR/manutencao.html` (`novo`, `vAt`, `ligAt`, `pacote`, `vEnv`)
- Modify: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Consumes: `a.fotos` (Task 1).
- Produces:
  - Campos de `a`: `osId:string` (padrão `''`), `apId` não é guardado (é `a.id`).
  - `osAbertas(eqCod): {id,eq,sint,aberta,status}[]` lê `CFG.os` (lista opcional; hoje ausente). Devolve `[]` sem lista.
  - `pacote(a)` ganha `osId:a.osId||''`, `apId:a.id`, `fotos:(a.fotos||[]).map(f=>({etq:f.etq,leg:f.leg||''}))`. Todos os campos antigos ficam como estão.
  - UI: cartão `#vinculo` no topo do atendimento (`Vinculado à OS <id> · <equipamento>` quando `a.osId`); campo `#osId` "Número da OS (opcional)"; folha `#folhaOS` com `#osSim` ("Continuar na OS <id>") e `#osNao` ("É um chamado novo"), aberta quando se escolhe equipamento com `osAbertas(eq).length` e `a.osId===''` e o técnico ainda não respondeu para aquele equipamento (guardar `a.osRecusada=eq`).
  - Texto fixo na folha: `Lista de OS de <dd/mm hh:mm>`, a partir de `CFG.osEm`.

- [ ] **Step 1: Escrever os testes (parte T3)**:
  - `pacote leva os campos novos`: atendimento com 2 fotos (`Antes`, `Peça` com legenda) e `osId:'1234'` → `pacote(a)` tem `osId==='1234'`, `apId===a.id`, `fotos` deep-equal `[{etq:'Antes',leg:''},{etq:'Peça',leg:'selo novo'}]`, e todas as chaves do pacote antigo continuam com os mesmos valores (comparar com um pacote sem fotos/osId: só as 3 chaves novas diferem).
  - `sem lista, sem folha`: sem `CFG.os`, escolher equipamento não abre `#folhaOS`; `#osId` digitado vira `a.osId` e o cartão `#vinculo` aparece.
  - `com lista`: definir `CFG.os=[{id:'1234',eq:'EQ02',sint:'Vazamento',status:'aberta',ab:'2026-12-05'}]` e `CFG.osEm`; escolher `EQ02` abre `#folhaOS` com `OS 1234`; `#osSim` grava `a.osId='1234'` e fecha; `#osNao` grava `a.osRecusada='EQ02'` e não pergunta de novo para `EQ02`.
  - `QR`: o pacote com 10 fotos de legenda de 40 caracteres cabe em até 2 partes do QR (`qrPartes`).
  - `man-celular.cjs` continua verde sem mudança (prova que o pacote antigo segue válido para a plataforma).
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL (`pacote` sem `apId`).

- [ ] **Step 3: Implementar** `osAbertas`, os campos, a folha e o cartão conforme a tela 3 do layout. `CFG.os` e `CFG.osEm` não vêm de lugar nenhum nesta PR; o código só os lê se existirem (a PR B os entrega).
- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/plataforma/man-fotos.cjs && node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html && node testes/plataforma/man-celular.cjs`
Expected: verde.

- [ ] **Step 5: Commit** · `feat(manutencao): vínculo com OS e campos novos no pacote`.

---

### Task 4: Relatório PDF (prévia, compartilhar, baixar, imprimir)

**Files:**
- Modify: `CELULAR/manutencao.html` (nova rota `#rel/<id>`, `render`, CSS)
- Modify: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Consumes: `a.fotos`, `FotoDB`, `a.osId` (Tarefas 1 e 3).
- Produces:
  - `relModelo(a): { titulo, parcial:boolean, osId, chamado, eq, eqn, tec, ini, fim, sit, acao, pecas:string[], fotos:{id,etq,leg}[], arq:string }` (`arq` = `nomeRelatorio(a)`).
  - `nomeRelatorio(a): string`: acentos e espaços do equipamento viram `-` ASCII (`Bomba 02` → `Bomba-02`), data `AAAA-MM-DD` de `a.ini`.
  - `jsPdf(): Function|null`: `window.VAC_LINHA_JSPDF&&window.VAC_LINHA_JSPDF()` (Tarefa 5) ou `window.jspdf&&window.jspdf.jsPDF`, senão `null`.
  - `gerarPdf(a): Promise<Blob|null>`: A4 retrato, cabeçalho, dados, atividade, peças, grade de fotos 3 por linha (coluna ≈ 56 mm) com legenda sob cada foto e quebra de página quando a linha de fotos não cabe; `PARCIAL` em faixa se `parcial`; JPEG lido do `FotoDB`. Devolve `null` sem jsPDF.
  - `compartilharPdf(a)`, `baixarPdf(a)`: com Blob → `navigator.share({files:[new File([blob],arq,{type:'application/pdf'})]})` se `navigator.canShare({files:[f]})`, senão download; sem Blob (sem jsPDF) → `imprimirRel(a)` (janela `window.open` com o HTML do relatório + `print()`, como `imprimir(T)` da Operação em `CELULAR/index.html:2722`).
  - Tela `vRel(id)`/`ligRel(id)`: prévia em "papel" (layout, tela 4) com `Editar` por bloco levando a `#at/<id>`, botões `#bShare` ("Compartilhar PDF") e `#bBaixar` ("Baixar PDF"); o botão `#bRel` da barra do atendimento abre `#rel/<id>`.

- [ ] **Step 1: Escrever os testes (parte T4)**. Para ter o jsPDF real sem internet, o teste lê `require('../../scripts/html.cjs').load().text('biblioteca/jspdf')` e injeta com `addInitScript` `window.VAC_LINHA_JSPDF=()=>{(0,eval)(<texto>);return window.jspdf.jsPDF}` (o mesmo contrato que o Linha terá na Tarefa 5):
  - `nome do arquivo`: `nomeRelatorio` com `osId:'1234'`, eq `Bomba 02` (`EQ02`→nome), `ini:'2026-12-07T14:10'` → `OS-1234_Bomba-02_2026-12-07.pdf`; sem `osId` → `Chamado-<últimos 6 de a.id>_…`.
  - `parcial`: `relModelo` com `sit:'pendente'` ou `fim:''` → `parcial===true`; `concluida` com `fim` → `false`.
  - `vazio não bloqueia`: atendimento recém-criado (tudo vazio) → `gerarPdf` devolve Blob; `relModelo` tem `'—'` nos campos de texto.
  - `PDF real`: com 3 fotos, `gerarPdf` → Blob `application/pdf`, os 5 primeiros bytes `%PDF-`, tamanho < 1 MB; com 12 fotos de 1280 px, `getNumberOfPages()` > 1 (expor via contagem de `/Type /Page` no texto latin1 do Blob) e tamanho ≤ 5 MB.
  - `acentos`: atividade `Ação de manutenção, troca do selo` sai legível (procurar a sequência WinAnsi do `ç`/`ã` no PDF não é confiável; em vez disso, `jsPDF.getTextWidth` > 0 e sem exceção).
  - `compartilhar`: stub `navigator.canShare=()=>true` e `navigator.share` registrando `files[0].name/type` → `#bShare` chama com `type==='application/pdf'` e o nome certo; `canShare` ausente → dispara `<a download>` (capturar `download` do Playwright).
  - `sem jsPDF` (RF5): página sem `VAC_LINHA_JSPDF` → `gerarPdf` devolve `null`, `#bBaixar` chama `window.open` (espionado) sem `pageerror`.
  - `prévia`: `#rel/<id>` mostra `PARCIAL` para pendente e não mostra para concluído; `Editar` volta ao atendimento.
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL (`relModelo is not defined`).

- [ ] **Step 3: Implementar** as interfaces. O desenho do PDF segue a tela 4 do layout. Fonte padrão do jsPDF (Helvetica, aceita acentos do português). Fotos: usar `doc.addImage(dataURL,'JPEG',x,y,w,h)` mantendo proporção `f.w/f.h`; `FileReader` para o `dataURL`. Sem `window.open` permitido, `imprimirRel` avisa com toast.
- [ ] **Step 4: Rodar e ver passar**

Run: `node testes/plataforma/man-fotos.cjs && node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html && node testes/plataforma/man-celular.cjs`
Expected: verde.

- [ ] **Step 5: Commit** · `feat(manutencao): relatório PDF com fotos (prévia, compartilhar, baixar)`.

---

### Task 5: jsPDF no Linha (lançador, gerador e página publicada)

**Files:**
- Modify: `CELULAR/linha.html` (`VAC_JSQR` ao lado; `VERSAO` → `'0.14'`)
- Modify: bloco `motor/portal` (`MT_APP.gerarLinha`)
- Modify: `scripts/celular-site.mjs`
- Modify: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Produces: em `linha.html`, `const VAC_JSPDF=/*JSPDF*/null/*JSPDF*/;` e `window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf&&VAC_JSPDF)(0,eval)(VAC_JSPDF);return window.jspdf?window.jspdf.jsPDF:null}` definido antes de `abrir()` (o `document.write` do módulo preserva `window`, como já faz com `VAC_LINHA_QR`). O texto do jsPDF só é avaliado na primeira chamada.
- Consumes: `vacCodigo.biblioteca('jspdf.umd.min.js')` (já mapeado na plataforma) e `texto('biblioteca/jspdf')` no script do site.

- [ ] **Step 1: Escrever o teste (parte T5)**:
  - `Linha gerado leva o jsPDF`: na plataforma (`?demo=1#/portal`, Administração › Apps de celular, `#linhaGerar`, como em `app-cel-foto.cjs`), baixar o `Linha.html`; abrir no celular, entrar em Manutenção, criar atendimento com 1 foto e em `#rel` clicar `#bBaixar` → `download` de um arquivo `.pdf` cujos bytes começam com `%PDF-`; `window.jspdf` é `undefined` antes do primeiro relatório (carga preguiçosa) e definido depois.
  - `site publicado`: `node scripts/celular-site.mjs <pasta-tmp>` produz um `index.html` que contém `/*JSPDF*/` seguido de texto não nulo (e o marcador `null` não permanece); o arquivo continua abrindo sem erro e o menu mostra os dois módulos.
  - `modelo no repositório`: `CELULAR/linha.html` ainda tem `/*JSPDF*/null/*JSPDF*/` (só modelo).
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL (`window.jspdf` ausente no Linha gerado).

- [ ] **Step 3: Implementar**: em `gerarLinha`, depois do trecho do `JSQR`, injetar `JSPDF` com o mesmo padrão (`const P='/*JSPDF*/',k=h.indexOf(P+'null'+P)` … `vacCodigo.biblioteca('jspdf.umd.min.js')`); no `celular-site.mjs`, `troca(h,'/*JSPDF*/null/*JSPDF*/', …seg(texto('biblioteca/jspdf'))…)`. Atualizar os dois blocos por `bloco.mjs` (`celular/linha`, `motor/portal`; ler o `motor/portal` para um arquivo, editar o arquivo, gravar de volta).
- [ ] **Step 4: Rodar e ver passar**

Run: `node scripts/bloco.mjs celular/linha CELULAR/linha.html && node testes/plataforma/man-fotos.cjs && node testes/plataforma/app-cel-linha.cjs && node testes/plataforma/app-cel-site.cjs`
Expected: verde (o peso do Linha gerado sobe cerca de 370 KB; aceitável).

- [ ] **Step 5: Commit** · `feat(linha): entrega o jsPDF ao módulo Manutenção (0.14)`.

---

### Task 6: Envio com PDF, versões, documentação e verificação final

**Files:**
- Modify: `CELULAR/manutencao.html` (`vEnv`, `ligEnv`: botão `#pdfEnv` "Enviar o PDF também?")
- Modify: bloco `modulo/App` (`VERSION` → `"3.2.41"`), bloco `motor/portal` (`NOVIDADES`), `package.json`, `package-lock.json` (3 ocorrências de versão)
- Modify: `CELULAR/LEIAME.md`, `docs/FUNCIONALIDADES.md`, `PENDENCIAS.md`
- Modify: `scripts/testar-plataforma.mjs` (registrar `'man-fotos'` depois de `'man-celular'`)
- Modify: `CELULAR/gerado/Linha.html` (regenerar)
- Modify: `testes/plataforma/man-fotos.cjs`

**Interfaces:**
- Consumes: `compartilharPdf(a)` (Tarefa 4).
- Produces: `NOVIDADES[0] = {v:'3.2.41', d:'2026-12-07', itens:[…]}` com 3 itens curtos (`novo`: fotos e relatório PDF na Manutenção; `novo`: vínculo com OS e "Continuar na OS" quando a plataforma enviar a lista; `melhoria`: o Linha leva o jsPDF).

- [ ] **Step 1: Escrever o teste (parte T6)**: na tela `#env/<id>`, `#pdfEnv` existe quando o atendimento tem fotos ou texto, e chama o mesmo compartilhamento da Tarefa 4 (espionar `navigator.share`); `Marcar como enviado` continua funcionando (`a.enviado===true`).
- [ ] **Step 2: Rodar e ver falhar**

Run: `node testes/plataforma/man-fotos.cjs`
Expected: FAIL (`#pdfEnv` ausente).

- [ ] **Step 3: Implementar o botão** e então fazer o resto:
  - Sincronizar `celular/manutencao`.
  - Subir versões: `3.2.40`→`3.2.41` em `package.json`, `package-lock.json` e no bloco `modulo/App`; adicionar a entrada em `NOVIDADES`.
  - Registrar `'man-fotos'` em `scripts/testar-plataforma.mjs`.
  - `CELULAR/LEIAME.md`: seção nova no topo (formato das anteriores) com "Manutenção 0.5, Linha 0.14, plataforma 3.2.41", o que o técnico vê e a **limitação conhecida**: até a PR B a plataforma cria uma OS nova mesmo com `osId` (o campo só aparece no PDF e no pacote).
  - `docs/FUNCIONALIDADES.md`: item curto (ID `MAN-FOTOS`). `PENDENCIAS.md`: linha nova "MAN-FOTOS-B: PR B (Equipamentos: enviar as OS ao celular e importar o apontamento por `osId`/`apId`); exige autorização explícita, regra 7".
  - Regenerar `CELULAR/gerado/Linha.html` pelo mesmo caminho que a gerou (`git show fdce94a --stat` mostra o arquivo; gerar pela Administração com o cenário de demonstração, como no teste `app-cel-linha.cjs`, e salvar o download nesse caminho).
  - `npm run atualizar:metadados`.
- [ ] **Step 4: Verificação final**

Run, em ordem:
1. `node testes/plataforma/man-fotos.cjs` → todos `ok`.
2. `npm run build` → sem erro.
3. `npm run test:unit` → verde.
4. `npm run test:celular` → verde.
5. `node scripts/testar-plataforma.mjs` (suíte completa; se demorar, rodar ao menos `man-celular`, `man-fotos`, `imp-celular`, `app-cel-linha`, `app-cel-site`, `app-cel-foto`, `novidades`, `metadados`, `browser`).
Expected: tudo verde. Se algo falhar, mostrar a saída e corrigir a causa (nunca pular teste).
- [ ] **Step 5: Commit, push e PR** · `feat(manutencao): fotos da atividade e relatório PDF (plataforma 3.2.41)`; push em `ccr-1e58e615-tzdwxy`; a PR #275 (design) passa a ser a PR A: atualizar o título e o corpo dela, mantendo o rascunho.

---

## Auto-revisão

- **Cobertura da spec:** fotos a um toque e barra fixa (T2); etiquetas automáticas, legenda, ampliar/trocar/remover com Desfazer, "Outra foto" (T1, T2); rascunho, persistência, selo, memória cheia (T1, T2); PDF com PARCIAL, nome, compartilhar/baixar, nada bloqueia (T4); folha "Já existe OS", "Minhas OS" local, digitar o número, `osId`/`apId` (T3); QR só texto e "Enviar o PDF também?" (T3, T6); jsPDF embutido (T5); versão, Novidades, LEIAME, teste (T6). Faltou na spec e vira decisão aqui: o item **"Minhas OS" como lista navegável** só existe com `CFG.os` (a PR B); nesta PR há folha automática e campo de número.
- **Decisões minhas:** etiqueta automática das demais fotos é `Outro` (o layout tem 4 chips; "Durante" não existe); o jsPDF entra pelo Linha (carga preguiçosa), não por dentro do `manutencao.html`, para o app avulso não pesar 370 KB; sem jsPDF o relatório cai na impressão.
- **Consistência de nomes:** `anexarFotos`, `fotoEtq`, `fotoLeg`, `removerFoto`, `desfazerRemover`, `concluirEtq`, `limparFotosOrfas`, `memFotos`, `osAbertas`, `relModelo`, `nomeRelatorio`, `jsPdf`, `gerarPdf`, `compartilharPdf`, `baixarPdf`, `imprimirRel`, `VAC_LINHA_JSPDF` usados do mesmo jeito em todas as tarefas.
- **Proporção:** código só onde o contrato exige (nomes, assertivas, marcadores); corpos ficam com quem implementa.
