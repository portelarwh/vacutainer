# Camada Atendimentos na Linha 360° (Entrega 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** o local e as marcas que o técnico põe no celular chegam ao Equipamentos, saem num export aditivo e viram a camada **Atendimentos** (bolhas por local) na Visão da linha do Linha 360°. Plataforma 3.2.94.

**Architecture:** (1) Equipamentos guarda `local` e a contagem de marcas por tipo ao importar o atendimento (`ap.cel` e `origem.dados`) e `local`/`txt` na linha da Rotina. (2) `calcExports` ganha `atendimentosMapa` (aditivo, `exportsVersion` fica 1). (3) Linha 360° lê `Ext.equip.atendimentosMapa`, agrupa por proximidade e desenha bolhas na planta (tamanho = raiz da contagem, cor fixa pelo tipo, número dentro), com chips de tipo, contagem OS × Itens marcados e contador "Sem local no mapa".

**Tech Stack:** blocos `motor/equip`, `motor/linha`, `comum/marcas`; Playwright com a demonstração (`?demo=1`), no molde de `equip-rotina.cjs` e `limpeza-3-niveis.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-16-linha-marcas-mapa-design.md` (Entrega 3).

## Global Constraints

- Campos novos são aditivos; nada do que existe muda de valor (contrato 6/7 do CLAUDE.md). Registro importado sem `local`/marcas fica **idêntico** ao de antes.
- `exportsVersion` continua 1. Export novo: `atendimentosMapa:[{id, dia, origem:'os'|'rotina', tipo, local:{x,y,ponto}|null, equipamento, itens:{emergencia,corretiva,preventiva,melhoria}, min}]`.
- Ausência nunca vira zero: sem export do Equipamentos, ou export sem o campo `atendimentosMapa`, a camada mostra "sem dados". Nunca desenha 0.
- Cores = paleta única `vacMarcas.PALETA` (🔴 `#c93c3c`, 🟠 `#d9822b`, 🔵 `#2f6fd6`, 🟢 `#2f9e6e`); preto/branco e tipo `outros` nunca contam nem aparecem na camada.
- Contagem: **OS** = 1 por atendimento (OS ou linha da Rotina); **Itens marcados** = soma das marcas dos 4 tipos nas fotos. A Rotina não tem fotos: conta 1 em OS e 0 em Itens.
- A camada respeita o período da página (filtros Turno/Ordem/Fluxo não se aplicam: aviso curto como nas camadas de estado).
- Pessoa = ID do cadastro (contrato 8): nada novo guarda nome.
- Versões: plataforma `VERSION` 3.2.94 (+ `package.json`, `package-lock.json`); entrada NOVIDADES 3.2.94 primeiro; Linha 360° `PAGE.versao` 3.7.2→3.7.3 e Equipamentos `PAGE.versao` 3.8.1→3.8.2, com `ferramenta/verificar` (`VERSOES.linha`, `VERSOES.equip`) acompanhando. App Linha não muda (continua 2.30.0).
- Dados reais nunca entram no repositório; testes usam a demonstração.

## Review Focus

1. Atendimento importado **sem** local/marcas: OS, apontamento e export idênticos aos de antes (`deepEqual`); aparece só em "Sem local no mapa".
2. Linha da Rotina **com atendimento ligado** (`atId`): não conta de novo (o atendimento já conta); linha tipo `outros` fica fora.
3. Sem export do Equipamentos (`Ext.equip` nulo) ou export antigo sem `atendimentosMapa`: "sem dados", nenhuma bolha, nenhum zero.
4. Reimportar o mesmo atendimento (revisão nova: pendente → concluída) conta **uma vez** (chave = id do atendimento).
5. Dois atendimentos no mesmo ponto/lugar viram uma bolha só com a soma; chip de tipo desligado remove o tipo da bolha e do número; período fora do intervalo não conta.

---

### Task 1: Equipamentos guarda local e marcas ao importar

**Files:**
- Modify: `Plataforma.html` bloco `motor/equip` (`EqImp.apontamento`, criação da OS em `aplicar1`, `rotinaRegistro`; marcador `@@vac:comum/marcas@@` junto dos outros `@@vac:comum/...@@`)
- Test: `testes/plataforma/equip-mapa-import.cjs` (novo, registrar em `scripts/testar-plataforma.mjs` depois de `equip-rotina`)

**Interfaces:**
- Produces: `EqImp.mapaCel(P) → {local:{x,y,ponto}, marcas:{emergencia,corretiva,preventiva,melhoria}} | null` (null quando `P.local` não é numérico **e** não há marca contada). `ap.cel.local`/`ap.cel.marcas` (apontamento) e `origem.dados.local`/`origem.dados.marcas` + `origem.dados.atId` (OS nova) só quando `mapaCel` não é null. Linha da Rotina: `local:{x,y,ponto}` e `txt` (≤120) só quando existem.
- Consumes: `vacMarcas.contar(marcas[])` (comum/marcas); campos do pacote `manutencao`: `P.local{x,y,ponto,mapaRev}`, `P.fotos[].marcas[].tp`; do pacote `rotina`: `l[].local`, `l[].txt`.

- [ ] **Step 1: teste que falha** — `equip-mapa-import.cjs` (módulo Equipamentos da demonstração, como `equip-rotina.cjs`). Casos:
  - atendimento fictício `P` (sit concluída, eq da demonstração, `local:{x:41.5,y:22,ponto:'p3',mapaRev:'r1'}`, 2 fotos com marcas `tp` emergencia×2, melhoria×1 e uma `info-preto`) aplicado por `EqImp.aplicar1(EqImp.plano(P))`: a OS criada tem `origem.dados.local` = `{x:41.5,y:22,ponto:'p3'}`, `origem.dados.marcas` = `{emergencia:2,corretiva:0,preventiva:0,melhoria:1}` (preto não conta), `origem.dados.atId` = `P.id`.
  - mesmo `P` sem `local` e sem marcas: `JSON.stringify(os.origem.dados)` não contém `local`, `marcas` nem `atId` (idêntico ao de antes).
  - atendimento em OS já existente (caminho `apontamento`): `ap.cel.local` e `ap.cel.marcas` presentes só quando há local/marcas; `ap.cel.atId` = `P.id`.
  - rotina: `EqImp.rotinaRegistro({a:'rotina',id:'r1',tec:'T',l:[{id:'1',eq:'EQ01',tipo:'corretiva',min:20,local:{x:10,y:20,ponto:'p1',mapaRev:'r'},txt:'troquei o sensor'},{id:'2',eq:'EQ01',tipo:'outros',min:5}]})`: linha 1 tem `local` `{x:10,y:20,ponto:'p1'}` e `txt`; linha 2 não tem as chaves; `local` com `x` não numérico é descartado; `txt` longo corta em 120.
- [ ] **Step 2:** rodar `node testes/plataforma/equip-mapa-import.cjs` → Expected: FALHA (`mapaCel` inexistente / chaves ausentes).
- [ ] **Step 3: implementar** `EqImp.mapaCel(P)`; `apontamento(X)` põe `local`/`marcas`/`atId` em `cel` quando `mapaCel` não é null; a OS nova (`aplicar1`, ramo `Store.commit({k:'os',it})`) idem em `origem.dados`; `rotinaRegistro` repassa `local` (x,y numéricos, `ponto` texto) e `txt` (`limpo`, ≤120) por linha, só quando existem. O caminho `fimCel` (concluir) também leva `local`/`marcas`/`atId` em `dados` pelo mesmo helper. Inserir `@@vac:comum/marcas@@` na lista de includes do `motor/equip`.
- [ ] **Step 4:** `node testes/plataforma/equip-mapa-import.cjs` → Expected: todos `ok`; depois `equip-rotina`, `imp-celular`, `imp-celular-maquina`, `os-celular` → exit 0.
- [ ] **Step 5: commit** "Equipamentos guarda local e marcas do atendimento e a linha da Rotina".

### Task 2: Export aditivo `atendimentosMapa` + cores da Rotina

**Files:**
- Modify: `Plataforma.html` bloco `motor/equip` (`calcExports`, `ROT_COR`)
- Test: `testes/plataforma/equip-mapa-export.cjs` (novo; registrar depois de `equip-mapa-import`)

**Interfaces:**
- Consumes: Task 1 (`origem.dados.local/marcas/atId`, `ap.cel.local/marcas/atId`, `rotinas[].l[].local`).
- Produces: `calcExports(D).atendimentosMapa: Array<{id:string, dia:'AAAA-MM-DD', origem:'os'|'rotina', tipo:'emergencia'|'corretiva'|'preventiva'|'melhoria', local:{x,y,ponto}|null, equipamento:string, itens:{emergencia,corretiva,preventiva,melhoria}, min:number}>`.

- [ ] **Step 1: teste que falha** — com a base da demonstração em memória, montar via `Store.data`: (a) OS celular nova com local (tipo `emergencia`, 30 min, `ini` de 5 dias atrás); (b) OS celular **sem** local; (c) OS existente com dois apontamentos celular (um com local, outro sem); (d) a mesma OS (a) reimportada como revisão concluída (mesmo `atId`); (e) rotina com 3 linhas: `corretiva` com local, `outros` com local, `preventiva` com `atId` e local; (f) OS manual (origem manual, sem `cel`). Asserções:
  - `'atendimentosMapa' in calcExports(Store.data)` e `exportsVersion === 1`; chaves antigas (`os`, `porEvento`, `tags`, `pendencias`, `kpis`) intactas.
  - (a)+(d) = **um** item, `origem:'os'`, `tipo:'emergencia'`, `min:30`, `itens` com as contagens das marcas; (b) item com `local:null`; (c) dois itens (um com local, um `null`); (e) um único item de rotina (`corretiva`, `origem:'rotina'`, `itens` todos 0, `min` da linha): `outros` fora, linha com `atId` fora; (f) fora.
  - `dia` vem de `ini` (OS) / `d` (rotina); itens com mais de 365 dias ficam fora (mesmo corte de `os`).
  - `ROT_COR` usa os hex da paleta: `ROT_COR.emergencia === '#c93c3c'`, `corretiva '#d9822b'`, `preventiva '#2f6fd6'`, `melhoria '#2f9e6e'`; `outros` mantém o cinza.
- [ ] **Step 2:** rodar → Expected: FALHA (`atendimentosMapa` ausente; `ROT_COR` antigo).
- [ ] **Step 3: implementar** `atendimentosMapa(D)` chamada em `calcExports`: percorre `D.os` (origem `celular` → `origem.dados`; cada `apontamentos[].cel` com `apId`), junta por `atId` (último vence; sem `atId` usa `ap-<apId>`/`origem.ref`), e `D.rotinas[].l[]` (ignora `atId` preenchido e `tipo==='outros'`). `tipo` do OS = `tipoCelular` válido (senão `corretiva`, como `celTipoOS`); `min` = `duracaoMin||0`; `equipamento` texto. `ROT_COR` ← `vacMarcas.cor(tp)` para os 4 tipos.
- [ ] **Step 4:** rodar → todos `ok`; depois `equip-rotina`, `equip-os-prazos`, `formularios`, `limpeza-3-niveis` (usam `calcExports`), `base-limpa-motores` → exit 0.
- [ ] **Step 5: commit** "Equipamentos exporta atendimentosMapa (aditivo) e usa a paleta nas rotinas".

### Task 3: Agrupamento e contagem no Linha 360° (sem tela)

**Files:**
- Modify: `Plataforma.html` bloco `motor/linha` (novo objeto `AtMapa` perto de `MapaEnv`/`numeros`)
- Test: `testes/plataforma/linha-atend-calculo.cjs` (novo; registrar depois de `linha-mapa-pacote`)

**Interfaces:**
- Consumes: `Ext.equip.atendimentosMapa` (Task 2), `periodo()→[de,ate]`, `pontos()`, `vacMarcas.PALETA`.
- Produces: `AtMapa.dados() → {itens:Item[], semLocal:number, total:number}|null` (null = sem dados: `Ext.equip` nulo ou sem o array; só itens com `dia` no período e `tipo` ativo); `AtMapa.bolhas(itens, modo:'os'|'itens') → Array<{x,y,ponto,n,porTipo:{emergencia,corretiva,preventiva,melhoria},lista:Item[]}>` agrupando itens a menos de `AtMapa.RAIO` (4 unidades em % da planta, em x e y combinados) com centro = média ponderada; `AtMapa.raio(n, max) → px` (cresce com √n, mínimo 14, teto 46); `AtMapa.cor(tp)`; estado em `App.at = {tipos:{emergencia:true,…}, modo:'os'}`.

- [ ] **Step 1: teste que falha** — injetar `Ext.equip={atendimentosMapa:[...]}` (fictícios) e `App.f.per='p'` com datas fixas:
  - `AtMapa.dados()` com `Ext.equip=null` → `null`; com `Ext.equip={}` (sem o campo) → `null`; com `atendimentosMapa:[]` → `{itens:[],semLocal:0,total:0}` (zero **real**, distinto de null).
  - período: item fora de `[de,ate]` não entra; `local:null` entra só em `semLocal`/`total`.
  - `bolhas(...,'os')`: dois itens a 2% um do outro → 1 bolha `n:2`; a 20% → 2 bolhas. `'itens'`: `n` = soma de `itens.*` (item de rotina soma 0 → a bolha de uma rotina só tem `n:0` e **não** é desenhada nesse modo).
  - chip `emergencia` desligado: item emergência sai de `dados()`; bolha mista perde só aquela cor em `porTipo`.
  - `raio(1)` < `raio(4)` < `raio(100)` ≤ 46; `AtMapa.cor('emergencia') === '#c93c3c'`.
- [ ] **Step 2:** rodar → Expected: FALHA (`AtMapa` indefinido).
- [ ] **Step 3: implementar** `AtMapa` (puro; sem DOM) e `App.at`.
- [ ] **Step 4:** rodar → todos `ok`; `linha-pontos`, `linha-estados`, `linha-ficha` → exit 0.
- [ ] **Step 5: commit** "Linha 360°: agrupamento e contagem dos atendimentos no mapa".

### Task 4: Camada Atendimentos na Visão da linha

**Files:**
- Modify: `Plataforma.html` bloco `motor/linha` (`CAMADAS`, `plantaHtml`, `vMapa`, eventos em `ligar`, CSS `.l3-at*`, atalho `#aba=mapa` camada `atend`)
- Test: `testes/plataforma/linha-atend.cjs` (novo; registrar depois de `linha-atend-calculo`)

**Interfaces:**
- Consumes: Task 3 (`AtMapa.dados/bolhas/raio/cor`, `App.at`). Usa o padrão da camada Fotos (`App.camada==='fotos'`): painel próprio ao lado da planta, sem o cartão de ponto.
- Produces: camada `atend` (rótulo **Atendimentos**) em `CAMADAS` (depois de "Ações abertas"); `plantaHtml` desenha `AtMapa.bolhas` como `button.l3-at` (`data-atg`=índice, número dentro, cor do tipo dominante, anel com as demais cores quando mistura); painel `#atPainel` com chips `[data-attp]` por tipo (aria-pressed), botões `[data-atmodo="os|itens"]` "Contar: OS | Itens marcados", contador `#atSem` "Sem local no mapa: N", e a lista do local clicado (`#atLista`) por tipo e período.

- [ ] **Step 1: teste que falha** — na demonstração, ir a Visão da linha, injetar `Ext.equip.atendimentosMapa` fictício (≥ 3 locais, tipos variados, 1 sem local) e clicar `[data-cam="atend"]`:
  - bolhas `.l3-at` = número de grupos; texto da bolha = contagem; o `width` da bolha de contagem maior > da menor; teto respeitado.
  - `[data-atmodo="itens"]` muda os números para a soma das marcas e remove bolhas de rotina; voltar a `os` restaura.
  - chip desligado: `aria-pressed=false`, bolhas recontadas; todos desligados: aviso "Nenhum tipo escolhido", sem bolhas.
  - `#atSem` mostra a quantidade sem local do período (e não aparece como zero quando não há export: nesse caso o painel diz "sem dados" e **não há** `.l3-at`).
  - clicar numa bolha preenche `#atLista` com os itens (tipo, dia, equipamento, min) e destaca a bolha (`.on`).
  - trocar o período (`#fPer`) reconta; camadas antigas (`min`, `os`, `fotos`) continuam desenhando como antes (regressão: `linha-pontos`, `linha-estados` verdes).
- [ ] **Step 2:** rodar → Expected: FALHA (camada inexistente).
- [ ] **Step 3: implementar** conforme Interfaces; legenda da camada (cores + "tamanho = quantidade"); aviso "Turno e Ordem não se aplicam a esta camada" como nas camadas de estado; nada de número/fórmula do que já existe muda.
- [ ] **Step 4:** `node testes/plataforma/linha-atend.cjs` → todos `ok`; depois `linha-atend-calculo`, `linha-pontos`, `linha-estados`, `linha-ficha`, `equip-planta`, `desempenho-abas`, `abas-agrupadas` → exit 0.
- [ ] **Step 5: commit** "Linha 360°: camada Atendimentos (bolhas por local)".

### Task 5: cor da marca validada (pendência menor da Entrega 1)

**Files:**
- Modify: `Plataforma.html` bloco `comum/marcas` (`svg`)
- Test: `testes/plataforma/linha-atend-calculo.cjs` (acrescentar) ou `man-marcas.cjs`

**Interfaces:** `vacMarcas.svg(f,n0,selId)` passa a aceitar só `m.c` no formato `#rgb`/`#rrggbb`; outro valor cai na cor do `tp` (ou da primeira da paleta). Entradas sem `m.c` e `tp` válidos continuam iguais.

- [ ] **Step 1: teste que falha** — `vacMarcas.svg({marcas:[{id:'a',t:'seta',tp:'corretiva',c:'red" onload="x',x1:1,y1:1,x2:5,y2:5}]},1)` não contém `onload` e usa `#d9822b`; marca com `c:'#2f6fd6'` mantém.
- [ ] **Step 2:** rodar → Expected: FALHA (a cor entra crua).
- [ ] **Step 3: implementar** `corSegura(m)` dentro de `vacMarcas` e usá-la em `svg`.
- [ ] **Step 4:** `man-marcas`, `formularios`, `app-cel-marcas`, `man-fotos` → exit 0.
- [ ] **Step 5: commit** "Marcas: cor validada ao desenhar".

### Task 6: versões, Novidades e docs

**Files:**
- Modify: `Plataforma.html` (`VERSION` "3.2.94", `NOVIDADES`, `PAGE.versao` Linha 360° 3.7.3 e Equipamentos 3.8.2, `VERSOES` em `ferramenta/verificar`), `package.json`, `package-lock.json`, `docs/FUNCIONALIDADES.md` (MAPA-02, antes de MAPA-01), `docs/ARQUITETURA.md` ou `docs/CONTRATOS`-equivalente só se citar a lista de exports (conferir `grep -n "porEvento" docs/*.md`), `PENDENCIAS.md` (LINHA-MARCAS: Entrega 3 pronta), `CELULAR/LEIAME.md` (uma linha: o mapa agora alimenta a camada)

- [ ] **Step 1:** subir versões; NOVIDADES 3.2.94 primeiro (3 frases curtas: nova camada Atendimentos no Linha 360°; Equipamentos guarda local e marcas e publica `atendimentosMapa`; melhoria: rotinas e marcas com as cores do app).
- [ ] **Step 2:** `npm run -s atualizar:metadados`, `npm run test:unit`, `npm run build` → Expected: exit 0.
- [ ] **Step 3:** regressão arquivo a arquivo (script `rr.mjs` do scratchpad, 1 repetição por arquivo) → Expected: 0 falhas persistentes; falha intermitente só passa se passar isolada e a causa for registrada.
- [ ] **Step 4: commit** "Plataforma 3.2.94: Novidades e docs da camada Atendimentos".
