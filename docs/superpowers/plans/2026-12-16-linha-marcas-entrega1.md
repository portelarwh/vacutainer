# Marcas coloridas na foto e paleta única (Entrega 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O técnico marca a foto no celular (seta, círculo, retângulo, número) nas cores dos tipos de atendimento, e a plataforma passa a usar as mesmas cores; mais os 3 pontos menores do envio ao Drive. Versões: Linha 2.29.0 · plataforma 3.2.92.

**Architecture:** Um bloco novo `comum/marcas` (JS puro) é a única fonte da paleta e do desenho das marcas. A Linha 360° o inclui por `@@vac:comum/marcas@@`; o app o recebe pelo lançador por um marcador `/*MARCAS*/null/*MARCAS*/` (mesmo caminho do jsPDF) e o módulo Manutenção o usa por `window.VAC_MARCAS`. O editor do app é novo (toque); o da plataforma só troca a paleta.

**Tech Stack:** HTML único com blocos (`scripts/bloco.mjs`), JS ES2022, SVG, Playwright 1.63 (Pixel 7, offline), `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-16-linha-marcas-mapa-design.md` (seções Cores e Entrega 1)

## Global Constraints

- Cores: `emergencia #c93c3c`, `corretiva #d9822b`, `preventiva #2f6fd6`, `melhoria #2f9e6e`, `info-preto #111111`, `info-branco #ffffff`. Só as 4 primeiras entram em contagem.
- Marca nova guarda `tp` (chave) e `c` (hex). Marca antiga guarda só `c` e **não é reinterpretada**: segue informativa; `contar` nunca infere tipo pelo hex.
- Marca = vetor em % da foto: `{id,t:'seta'|'circulo'|'retangulo'|'numero',tp,c,x1,y1,x2,y2,txt,rot?}`. A imagem nunca é alterada.
- Cor padrão da marca nova no app = tipo do atendimento; sem tipo = `info-preto`.
- Pacote `manutencao` v1: campo aditivo `fotos[].marcas`; nada mais muda no pacote. Equipamentos › Importar do celular continua copiando só `etq` e `leg` (não muda nesta entrega).
- Sem mudança no receptor. Sem dado da fábrica na página pública. Sem token em git.
- Layout não altera números, filtros ou fórmulas. Formulários A4 existentes continuam imprimindo igual.
- Commit: termina com `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` e `Claude-Session: https://claude.ai/code/session_01K8Lz1sn1ctUgthPkR81HoX`. PR de rascunho; nenhum merge sem ok do responsável.
- Bloco novo: `scripts/bloco.mjs` só grava bloco existente; o textarea novo é inserido à mão logo depois do bloco `comum/interface`, no formato dos vizinhos (comentário `<!-- comum/marcas -->` + `<textarea data-vac-source="comum/marcas" spellcheck="false">`), e então preenchido com `node scripts/bloco.mjs comum/marcas arquivo`. Depois de mudar bloco: `npm run atualizar:metadados`.

## Review Focus

1. **Foto sem marcas** (todas as fotos de hoje): PDF, miniatura e pacote ficam idênticos aos de antes. Teste na Task 6.
2. **Marca antiga dos Formulários** (hex fora da paleta, como `#F2B705`): continua desenhada e não conta como nenhum tipo. Testes nas Tasks 1 e 2.
3. **Trocar a foto** no visualizador: as marcas da imagem antiga saem (apontariam para o lugar errado), com aviso. Teste na Task 4.
4. **Dedo rolando ou pinça durante o desenho** (`pointercancel`): não deixa marca pela metade. Teste na Task 4.
5. **Módulo Manutenção sem o lançador** (testes avulsos, `window.VAC_MARCAS` ausente): o botão Marcar não aparece e nada dá erro. Teste na Task 4.

---

### Task 1: Bloco `comum/marcas`

**Files:**
- Create (bloco no `Plataforma.html`): `comum/marcas`
- Test: `testes/plataforma/marcas.test.mjs`

**Interfaces:**
- Produces (global `vacMarcas` e `window.VAC_MARCAS`, o bloco termina com `if(typeof window!=='undefined')window.VAC_MARCAS=vacMarcas;`):
  - `vacMarcas.PALETA: [{tp,cor,nome,conta}]` na ordem emergencia, corretiva, preventiva, melhoria, info-preto, info-branco (nomes "Emergência", "Corretiva", "Preventiva", "Melhoria", "Informativa (preto)", "Informativa (branco)"; `conta` true só nas 4 primeiras);
  - `vacMarcas.FERRAMENTAS: [['seta','Seta','➚'],['circulo','Círculo','◯'],['retangulo','Retângulo','▭'],['numero','Só o número','①']]`;
  - `vacMarcas.cor(tp): string` (hex; tp desconhecido → `#111111`);
  - `vacMarcas.tpDe(hex): string` (tp cujo hex é igual, sem diferenciar maiúscula; senão `''`);
  - `vacMarcas.contar(marcas): {emergencia,corretiva,preventiva,melhoria}` (conta só `m.tp` das 4 primeiras; ignora `info-*`, ausente e hex);
  - `vacMarcas.svg(f,n0,selId): {W,H,svg}` (o `fmSvgMarcas` da Linha 360° movido sem mudar o visual; `f={marcas,w,h}`; cor da marca = `m.c||PALETA[0].cor`; texto escuro sobre o número quando a cor for branca);
  - `vacMarcas.compor(blob,f): Promise<Blob>` (JPEG com as marcas desenhadas por cima, mesma largura e altura da foto; sem marcas devolve o próprio `blob`).

- [ ] **Step 1: Escrever `marcas.test.mjs` (falha primeiro).** Carrega o texto do bloco com `helpers.load().text('comum/marcas')` e avalia com `vm.runInNewContext(texto,{window:{}})`. Asserções: `PALETA.map(p=>p.cor)` igual às 6 cores da Global Constraints; `cor('melhoria')==='#2f9e6e'` e `cor('xx')==='#111111'`; `tpDe('#2F9E6E')==='melhoria'`, `tpDe('#F2B705')===''`; `contar` de `[{tp:'melhoria'},{tp:'melhoria'},{tp:'corretiva'},{tp:'info-preto'},{c:'#2f9e6e'}]` = `{emergencia:0,corretiva:1,preventiva:0,melhoria:2}`; `svg({marcas:[seta,circulo,retangulo,numero],w:800,h:600},1)` devolve `W:1000,H:750` e o `svg` contém 4 `data-mk` e os números 1 a 4; foto sem `w`/`h` não lança (usa 1000×750); coordenadas fora de 0–100 não lançam; `window.VAC_MARCAS` fica definido.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node --test testes/plataforma/marcas.test.mjs`. Expected: FAIL (`Fonte ausente: comum/marcas`).
- [ ] **Step 3: Criar o bloco.** Inserir o textarea (ver Global Constraints), escrever o JS em arquivo temporário, gravar com `node scripts/bloco.mjs comum/marcas arquivo`. `svg` copia a lógica de `fmSvgMarcas` (motor/linha, `scripts/bloco.mjs motor/linha`, procurar `function fmSvgMarcas`), trocando `FM_CORES[0][0]` por `PALETA[0].cor` e o teste `claro` por `/^#fff/i`. `compor` monta `<svg xmlns viewBox>` a partir de `svg(f,1)`, carrega como `Image` por data URL e desenha foto + SVG num canvas do tamanho natural da foto, `toBlob('image/jpeg',.85)`.
- [ ] **Step 4: Rodar e ver passar.** Run: `node --test testes/plataforma/marcas.test.mjs; npm run atualizar:metadados && npm run build`. Expected: PASS; build "HTML único verificado: 9 módulos, 51 blocos".
- [ ] **Step 5: Commit.** `git add Plataforma.html testes/plataforma/marcas.test.mjs dados package.json` (o que o `atualizar:metadados` alterar) e commit "Bloco comum/marcas: paleta e desenho das marcas".

### Task 2: Linha 360° usa a paleta única

**Files:**
- Modify (bloco): `motor/linha`
- Test: `testes/plataforma/formularios.cjs`, `form-resumido.cjs`, `form-campos.cjs`

**Interfaces:**
- Consumes: `vacMarcas.PALETA`, `vacMarcas.svg`, `vacMarcas.tpDe`.
- Produces: no editor de marcações dos Formulários, `data-cor="<hex>"` para as 6 cores da paleta; marca nova gravada com `tp` e `c`.

- [ ] **Step 1: Atualizar os testes (falham primeiro).** Em `formularios.cjs` troca `#F2B705` por `#d9822b` (linha 47) e `#E5322D` por `#c93c3c` (cor padrão, linha 50); acrescenta asserção de que os botões `.fm-cor` são exatamente as 6 cores da paleta, na ordem, e de que a marca nova tem `tp` (`'emergencia'` e `'corretiva'`). Em `form-resumido.cjs` e `form-campos.cjs` as marcas antigas com `#E5322D`/`#1F6FE5` ficam como estão: acrescentar a asserção de que a foto continua com a cor antiga no SVG e que `contar` as ignora.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/formularios.cjs`. Expected: FAIL (botão `#d9822b` inexistente).
- [ ] **Step 3: Implementar.** Em `motor/linha`: incluir `<script>@@vac:comum/marcas@@</script>` antes do script principal (junto de `@@vac:comum/interface@@`); `const FM_CORES=vacMarcas.PALETA.map(p=>[p.cor,p.nome])`; `fmSvgMarcas=(f,n0,selId)=>vacMarcas.svg(f,n0,selId)` (apagar a implementação antiga); onde a marca nova é criada no editor (`fmEdDesenhar`/ponteiro, perto da linha 1227), gravar `tp:vacMarcas.tpDe(E.cor)`. A versão da página (`PAGE.versao`) sobe um patch (3.7.1) e a nota de versão cita a paleta.
- [ ] **Step 4: Rodar e ver passar.** Run: `for t in formularios form-resumido form-campos form-planta; do node testes/plataforma/$t.cjs || break; done` (só os que existirem em `testes/plataforma`). Expected: todos `ok`.
- [ ] **Step 5: Commit** "Formulários: paleta única das marcas".

### Task 3: O lançador entrega `VAC_MARCAS` ao módulo

**Files:**
- Modify (blocos): `celular/linha`, `motor/portal` (função `gerarLinha`), shell (`vacCodigo` em `runtimePrelude`, `Plataforma.html` ao redor de `W.vacCodigo =`)
- Modify: `scripts/celular-site.mjs`
- Test: `testes/plataforma/app-cel-marcas.cjs` (novo; registrar em `scripts/testar-plataforma.mjs` depois de `bk-auto`)

**Interfaces:**
- Consumes: bloco `comum/marcas` (texto puro).
- Produces: no lançador, `const MARCAS=/*MARCAS*/null/*MARCAS*/` e, no início do script, `if(MARCAS)(0,eval)(MARCAS)` (define `window.VAC_MARCAS` antes dos módulos); `vacCodigo.comum(nome)` devolve `parent.vacFonte.texto('comum/'+nome)` (ou `null`).

- [ ] **Step 1: Escrever `app-cel-marcas.cjs` (falha primeiro).** (a) o modelo do repositório contém `/*MARCAS*/null/*MARCAS*/` (como o teste do `/*JSPDF*/` em `man-fotos.cjs` T5); (b) `node scripts/celular-site.mjs <dir>` gera `index.html` em que o marcador não é mais `null` e, aberto no Pixel 7 offline, `typeof window.VAC_MARCAS.svg==='function'` e `VAC_MARCAS.PALETA.length===6`; (c) o mesmo com `--arquivo` (Linha.html avulso); (d) o texto de `motor/portal` usa `vacCodigo.comum('marcas')` (asserção sobre o texto do bloco). Nenhum pedido externo.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/app-cel-marcas.cjs`. Expected: FAIL (marcador ausente).
- [ ] **Step 3: Implementar.** Marcador e `eval` no lançador (mesmo estilo do `/*JSQR*/`); em `celular-site.mjs` trocar o marcador por `seg(texto('comum/marcas'))` com a função `troca` já usada; em `gerarLinha` (motor/portal) preencher o marcador com `vacCodigo.comum('marcas')`, junto do bloco do jsPDF; acrescentar `comum` ao `vacCodigo`.
- [ ] **Step 4: Rodar e ver passar.** Run: `node testes/plataforma/app-cel-marcas.cjs; node testes/plataforma/app-cel-linha.cjs; node --test testes/plataforma/linha-revisao.test.mjs`. Expected: ok; o teste de revisão pode precisar do marcador novo na lista de marcadores esperados.
- [ ] **Step 5: Commit** "Linha: o lançador entrega VAC_MARCAS aos módulos".

### Task 4: Editor de marcas no app (Manutenção)

**Files:**
- Modify (bloco): `celular/manutencao`
- Test: `testes/plataforma/man-marcas.cjs` (novo; registrar depois de `man-fotos`)

**Interfaces:**
- Consumes: `window.VAC_MARCAS` (Task 1); foto do app `f={id,etq,leg,w,h,auto,marcas?}`; `FotoDB.ler(f.id)`; `salvar()`; `esc`, `toast`, `$`, `$$`, `render`.
- Produces: `f.marcas` no formato da Global Constraints; `abrirMarcas(a,i)` abre `#mk` em tela cheia; botões `#vMarcar` (no visualizador, só quando `window.VAC_MARCAS` existe), `[data-mkferr]`, `[data-mkcor="<tp>"]`, `#mkTxt`, `#mkDesf`, `#mkApagar`, `#mkOk`, `#mkCancel`; miniaturas `.fth` e `.vwi` mostram as marcas por cima.

- [ ] **Step 1: Escrever `man-marcas.cjs` (falha primeiro).** Serve o módulo avulso com `addInitScript` injetando o texto do bloco `comum/marcas` (para a Manutenção rodar como no Linha) e `MK` de `man-fotos.cjs` para gerar a foto. Casos: **M1** com a foto anexada, abrir o visualizador mostra `#vMarcar`; **M2** desenhar uma seta e um retângulo com `page.mouse` (down, move, up) no `#mk svg` grava 2 marcas em `a.fotos[0].marcas` com `t`, `tp`, `c` e coordenadas em % entre 0 e 100, números 1 e 2 na tela; **M3** atendimento tipo `melhoria` abre com a cor padrão verde `#2f9e6e` e `tp:'melhoria'`; atendimento sem tipo abre em `info-preto`; trocar a cor para `corretiva` muda a marca selecionada; **M4** `#mkTxt` grava `txt` (máx. 80), `#mkDesf` desfaz a última, `#mkApagar` apaga a selecionada, `#mkCancel` descarta tudo; **M5** `#mkOk` grava, a miniatura `.fth` passa a ter um `svg` com 2 marcas e `a.enviado===false` (mudou o conteúdo); **M6** (Review Focus 4) `pointercancel` no meio do arrasto não grava marca; **M7** (Review Focus 3) em `#vArq` trocar a foto zera `marcas` e mostra o aviso "Marcações removidas"; **M8** (Review Focus 5) sem `window.VAC_MARCAS` não existe `#vMarcar` e nenhum `pageerror`; **M9** foto sem marcas não gera `svg` na miniatura. `touch-action:none` no `#mk svg` (asserção sobre o estilo calculado).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/man-marcas.cjs`. Expected: FAIL (`#vMarcar` inexistente).
- [ ] **Step 3: Implementar em `celular/manutencao`.** No visualizador (`abrirViewer`) acrescentar `✏️ Marcar` (`#vMarcar`) ao lado de Trocar/Remover, só com `window.VAC_MARCAS`, e as marcas por cima da imagem (`<svg>` do `VAC_MARCAS.svg(f,1)` em posição absoluta sobre `.vwi`). `abrirMarcas(a,i)`: camada `#mk` (CSS próprio, fundo escuro, mesma linguagem do `.vw`), foto + `<svg>` com `viewBox` de `VAC_MARCAS.svg`, ferramentas por `FERRAMENTAS`, chips de cor por `PALETA` (nome no `title` e rótulo curto sob o chip), eventos `pointerdown/move/up/cancel` com captura de ponteiro; seta aponta para onde solta; clique sem arrasto cria marca de tamanho padrão como o editor da plataforma; seleção por toque na marca; trabalha numa cópia (`E.marcas`) e só `#mkOk` grava em `f.marcas` e chama `salvar()` e `render()`. Cor padrão: `VAC_MARCAS.PALETA.find(p=>p.tp===a.tipo&&p.conta)?.tp||'info-preto'`. Trocar foto (`vArq`) zera `f.marcas` e avisa por `toast`. Miniaturas: dentro de `.fth` um `<svg viewBox>` pequeno quando `f.marcas?.length`.
- [ ] **Step 4: Rodar e ver passar.** Run: `node testes/plataforma/man-marcas.cjs; node testes/plataforma/man-fotos.cjs; node testes/plataforma/man-celular.cjs`. Expected: todos `ok`.
- [ ] **Step 5: Commit** "Manutenção: editor de marcas na foto".

### Task 5: Marcas no pacote da plataforma

**Files:**
- Modify (bloco): `celular/manutencao` (função `pacote`, linha do `fotos:`)
- Test: `testes/plataforma/man-marcas.cjs` (casos novos), `testes/plataforma/man-celular.cjs`

**Interfaces:**
- Consumes: `f.marcas` (Task 4).
- Produces: `pacote(a).fotos[i]` = `{etq,leg}` e, quando houver marcas, `{etq,leg,marcas:[{id,t,tp,c,x1,y1,x2,y2,txt,rot?}]}`.

- [ ] **Step 1: Escrever os testes (falham primeiro).** Em `man-marcas.cjs`: **M10** `MM.pacote(a,CFG,AT).fotos[0].marcas` tem as 2 marcas, sem campos extras e sem `FotoDB`; **M11** foto sem marcas continua `{etq,leg}` exatamente (`deepEqual`, Review Focus 1). Em `man-celular.cjs` o contrato do pacote continua válido (rodar sem editar; se o teste fixar a lista de campos de `fotos`, aceitar `marcas` opcional).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/man-marcas.cjs`. Expected: FAIL em M10.
- [ ] **Step 3: Implementar** em `pacote`: `fotos:(a.fotos||[]).map(f=>({etq:f.etq,leg:f.leg||'',...(f.marcas&&f.marcas.length?{marcas:f.marcas.map(m=>({id:m.id,t:m.t,tp:m.tp||'',c:m.c,x1:m.x1,y1:m.y1,x2:m.x2,y2:m.y2,txt:m.txt||'',...(m.rot?{rot:m.rot}:{})}))}:{})}))`.
- [ ] **Step 4: Rodar e ver passar.** Run: `for t in man-marcas man-celular os-celular man-tipos; do node testes/plataforma/$t.cjs || break; done`. Expected: ok (`os-celular` prova que Equipamentos importa o pacote com o campo novo sem erro).
- [ ] **Step 5: Commit** "Pacote da Manutenção leva as marcas das fotos".

### Task 6: Marcas no PDF e na impressão

**Files:**
- Modify (bloco): `celular/manutencao` (`gerarPdfLista`, `imprimirLista`)
- Test: `testes/plataforma/man-marcas.cjs` (casos novos)

**Interfaces:**
- Consumes: `VAC_MARCAS.compor(blob,f)` (Task 1).
- Produces: nas duas saídas, a foto com marcas vai composta; sem `VAC_MARCAS` ou sem marcas vai como hoje.

- [ ] **Step 1: Escrever os testes (falham primeiro).** **M12** com jsPDF injetado (padrão `VAC_LINHA_JSPDF` de `man-fotos.cjs`) e uma foto marcada, `gerarPdf(a)` devolve PDF e o `compor` foi chamado uma vez (espiar `VAC_MARCAS.compor`); **M13** sem marcas, `compor` não é chamado e o tamanho do PDF é igual ao de antes da mudança (comparar com PDF da mesma foto sem a chave `marcas`, Review Focus 1); **M14** sem `VAC_MARCAS`, o PDF sai sem erro; **M15** `imprimirLista` usa a imagem composta (a `<img>` do `#print` tem o `src` do blob composto).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/man-marcas.cjs`. Expected: FAIL em M12.
- [ ] **Step 3: Implementar.** Onde a foto vira `dataUrl` (linha da `doc.addImage` em `gerarPdfLista`, e o laço de `imprimirLista`): `const b2=f.marcas&&f.marcas.length&&window.VAC_MARCAS?await VAC_MARCAS.compor(b,f):b`; usa `b2`. Erro em `compor` cai para `b` (a foto sem marcas é melhor do que PDF quebrado).
- [ ] **Step 4: Rodar e ver passar.** Run: `for t in man-marcas man-fotos man-resumo; do node testes/plataforma/$t.cjs || break; done`. Expected: ok.
- [ ] **Step 5: Commit** "Marcas no PDF e na impressão do atendimento".

### Task 7: Os 3 pontos menores do envio ao Drive

**Files:**
- Modify (bloco): `celular/linha` (`bkItens`, `GES.baixarEquipe`)
- Test: `testes/plataforma/item-envio.cjs` (E9, E10), `testes/plataforma/equipe-resumo.cjs` (R6)

**Interfaces:**
- Consumes: receptor simulado `testes/receptor-sim.cjs` (`receptor(props)` → `post`, `json`, `pasta`, `arquivo`); mapa `linha.bk.itens = {'k:id':{h,nome,sub}}`.
- Produces: (1) item cujo `sub` mudou: se `cap.v>=4` e há `nome` antigo, manda `{nome:m.nome,sub:m.sub,item:{k,id,apagado:true}}` e só depois o envio novo; (2) item com erro é pulado e volta na rodada seguinte; 3 falhas seguidas ou `erro==='token'` encerram a rodada; (3) `baixarEquipe` apaga de `linha.gestao.eqrev` os dias que não existem mais no IndexedDB (`GES.dias()`).

- [ ] **Step 1: Escrever os testes (falham primeiro).** **E9** (Review item 1) técnico `A` salva atendimento; o nome dele muda em `mm.cfg`/pessoas; salvar de novo: `pasta('Técnicos/<ID> <nome novo>')` tem `item-mm-<id>.json`, a pasta do nome antigo não tem mais o arquivo (foi para o lixo) e `Gestao/equipe/<dia>.json` tem o item uma vez; com receptor v3 o arquivo antigo fica (comportamento anterior, asserção explícita). **E10** receptor que recusa o item `x` com `erro:'boom'` e aceita os outros: dois atendimentos, o primeiro recusado; o segundo chega ao Drive na mesma rodada; o primeiro continua pendente (fora do mapa) e `BKO.erro` mostra o erro; com `erro:'token'` a rodada para no primeiro; 3 recusas seguidas param a rodada. **R6** com `linha.gestao.eqrev={'2026-12-01':3}` e IndexedDB sem esse dia, depois de `baixarEquipe`, a chave some de `eqrev`.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/item-envio.cjs; node testes/plataforma/equipe-resumo.cjs`. Expected: FAIL em E9, E10, R6.
- [ ] **Step 3: Implementar** em `bkItens`: antes do POST de cada `y` de `pend`, se `mapa[y.ch]&&mapa[y.ch].sub&&mapa[y.ch].sub!==y.sub&&+cap.v>=4&&mapa[y.ch].nome` mandar o `apagado` do antigo (falha dele não impede o novo); trocar o `break` por contador de falhas seguidas (`continue`, para em 3; `break` imediato se `r.erro==='token'`); em `baixarEquipe` podar `rv` pelos dias de `await this.dias()`.
- [ ] **Step 4: Rodar e ver passar.** Run: `for t in item-envio equipe-resumo bk-auto gestao-drive gestao-arquivo; do node testes/plataforma/$t.cjs || break; done`. Expected: ok.
- [ ] **Step 5: Commit** "Envio ao Drive: renomeação, falha isolada e eqrev podado".

### Task 8: Versão, Novidades, documentação e regressão

**Files:**
- Modify: `Plataforma.html` (VERSION `3.2.92`; `VERSAO='2.29.0'` nos blocos `celular/linha`, `celular/manutencao`, `celular/meu-turno`, `celular/gestao`; NOVIDADES em `motor/portal`), `package.json`, `package-lock.json` (2 lugares), `testes/plataforma/mt-apagar.cjs` (regex de versão), `testes/plataforma/linha-revisao.test.mjs` (marcador do fim da seção, se mudar), `docs/FUNCIONALIDADES.md` (entrada **MARCAS-01**, e a linha de FORM-01 que cita "6 cores"), `CELULAR/LEIAME.md` (seção "Marcas na foto (Linha 2.29.0 · plataforma 3.2.92)"), `PENDENCIAS.md` (item LINHA-MARCAS, estado "Pronto, aguardando conferência", entregas 2 e 3 listadas), `CLAUDE.md` (linha `comum/marcas` no mapa de blocos).

- [ ] **Step 1: Subir versões e textos.** NOVIDADES 3.2.92 primeiro da lista, 3 frases curtas (novo: marcar fotos no app com as cores dos tipos; melhoria: Formulários com a mesma paleta; correção: 3 ajustes no envio ao Drive).
- [ ] **Step 2: Metadados e testes unitários.** Run: `npm run atualizar:metadados && npm run test:unit && npm run build`. Expected: unitários todos verdes, "HTML único verificado".
- [ ] **Step 3: Regressão.** Run: `L="novidades metadados arquivo-unico app-cel-marcas man-marcas item-envio equipe-resumo formularios form-resumido form-campos $(cd testes/plataforma && ls app-cel-*.cjs bk-*.cjs gestao-*.cjs man-*.cjs mt-*.cjs | sed 's/\.cjs$//' | tr '\n' ' ')"; for t in $L; do node testes/plataforma/$t.cjs >/dev/null 2>&1 || echo FALHOU $t; done; echo fim`. Expected: nenhuma linha FALHOU antes de `fim`.
- [ ] **Step 4: Commit** "Linha 2.29.0 · plataforma 3.2.92: Novidades, LEIAME e PENDENCIAS".

---

## Depois do merge (responsável)

1. Abrir o Linha no celular (Android ou iPhone), atualizar a página, abrir um atendimento com foto › ✏️ Marcar. Conferir que o app mostra **2.29.0**.
2. Marcar uma seta verde numa foto de atendimento do tipo Melhoria; salvar; gerar o PDF e ver a marca nele.
3. Na plataforma, Linha 360° › Formulários: conferir que as cores do editor são as 6 da paleta.
