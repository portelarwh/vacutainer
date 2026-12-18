# Checklist e formulários · Fase 1 (editor de modelos do ADM) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o ADM cria e edita, no celular, as perguntas do CIL, os parâmetros de Center Line, as categorias e os modelos de formulário; a mudança vira uma proposta que a plataforma aprova; a versão oficial chega aos demais celulares pelo Drive.

**Architecture:** a Linha 360° continua dona do catálogo e ganha a aprovação de propostas e o pacote oficial `linha-modelos`. O celular ADM guarda um rascunho (diferença sobre a oficial), envia a proposta ao Drive (`Checklist/`) e publica a oficial em `Gestao/modelos.json`, no mesmo molde do mapa. Um módulo novo `celular/checklist` (4º botão do Linha) traz a consulta para todos e o editor só para o ADM.

**Tech Stack:** `Plataforma.html` por blocos `data-vac-source` (`motor/linha`, casca `vacCelCaixa`, `celular/linha`, novo `celular/checklist`); Playwright com receptor simulado (`testes/receptor-sim.cjs`, `testes/plataforma/chromium.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-18-checklist-modelos-fase1-design.md` (modelo visual: https://claude.ai/artifact/A25DDEfpFArsZSbmAmQGnX, telas 1, 6 e 7).

## Global Constraints

- Código do Linha só em blocos do `Plataforma.html`; editar com `node scripts/bloco.mjs <bloco> > arq` e devolver com `node scripts/bloco.mjs <bloco> arq`. Nada de HTML solto. O bloco `celular/checklist` é novo: criar o `<textarea data-vac-source="celular/checklist">` ao lado de `celular/gestao`.
- Receptor do Drive continua **v5** (sem mudança). Oficial em `Gestao/modelos.json` (token de leitura já lê `Gestao`); proposta em `Checklist/proposta-r<base>-<n>.json` (token de gravação). Se o simulador de testes recusar `sub` novo, ajustar o simulador, nunca o receptor.
- A plataforma não grava no Drive. Plataforma → celulares passa sempre pelo celular ADM (QR ou arquivo).
- Bloco aditivo na base da Linha 360° (`cil.rev`, `cil.categorias`, `cil.propostas`, lista nova `modelosForm`); `schemaVersion` não muda; o bloco só nasce na 1ª operação; `formularios` (lista de formulários emitidos) não muda.
- Pessoa sempre por ID do cadastro (`atualizadoPorId`, `porId`); nome só informativo. Nada se apaga: desativa. Código e categoria de pergunta existente nunca mudam. Código de pergunta nova é dado na plataforma, ao aprovar (por `chave`).
- Só o ADM edita (mesma regra da Gestão: ID em `meta.adms` + token de gravação). Outros celulares só consultam.
- Pacote oficial mais antigo (menor `rev`, ou mesmo `rev` com `geradoEm` igual ou menor) é recusado e não toca no guardado.
- Nenhum cadastro real, token ou planta no repositório. Testes usam dados fictícios.
- Cor do módulo `#0B7285`; alvos de toque ≥ 48 px; visual do Linha (fundo `#F9F4F1`, navy `#060A3D`, cartões brancos com faixa de cor à esquerda).
- Fora do escopo: execução, fotos, marcações, assinatura, plano do dia no celular; emitir A4 a partir do modelo; validades e autoclave; mudar o receptor.
- Testes novos entram na lista de `scripts/testar-plataforma.mjs` (linha 13). Playwright já está instalado: não reinstalar. **Linha de base:** `testes/plataforma/equipe-resumo.cjs` já falha na `main` (R6, `eqrev`); não é desta entrega e não deve ser mexido aqui. Rode os demais e cite a falha como pré-existente.
- Commits em português, no estilo do repositório, terminando com as linhas de atribuição da sessão. Branch `claude/elegant-allen-stnwdj` (PR #327).

## Review Focus

1. Mesma proposta aprovada duas vezes (reenvio, duas abas): não duplica pergunta nem sobe `rev` de novo. (Task 4)
2. Dois ADMs criam pergunta nova na mesma categoria ao mesmo tempo: códigos distintos (`-101`, `-102`), e a mesma `chave` reenviada cria uma só. (Task 4)
3. Pacote oficial corrompido, sem `cil.itens` ou com `rev` menor chega ao celular: o catálogo guardado fica intacto e o app avisa. (Task 6)
4. ADM edita sem sinal, fecha o app e reabre: rascunho intacto; QR de proposta grande remonta mesmo lido fora de ordem. (Tasks 8 e 10)
5. Celular não-ADM, ou ADM retirado da lista `meta.adms`, não vê o editor e as funções de escrita recusam. (Tasks 8 e 9)

---

### Task 1: Catálogo com categorias criadas e pergunta da semente totalmente editável

**Files:** Modify bloco `motor/linha` (`CIL_ORD` ~40603, `cilCatNome` ~40677, `cilAplicar` ~40700, relatórios ~40920 e ~41063, seletor de categoria ~41240, formulário Editar do item da semente); Test: `testes/plataforma/modelos-catalogo.cjs` (novo; registrar).

**Interfaces:**
- Produces: `cilCats(D?) -> [{id,nome,ordem,ativo?,criado?}]` (semente + `D.cil.categorias`), `cilOrd(D?) -> {[id]:ordem}` (substitui todo uso de `CIL_ORD`), `cilCatNome(c, D?) -> string`.
- Produces: operação `{k:'cil',t:'cat',it:{id,nome,ordem?,ativo?}}`, idempotente por `id` (2 a 4 letras maiúsculas; id da semente ou já existente não cria outra; `ordem` omitida = maior + 1; nada se apaga, só `ativo:false`).
- Produces: em `cilAplicar`, `t:'item'` sobre pergunta da semente aceita qualquer campo **exceto** `id`, `cat`, `chave`, `criado` (esses são descartados em silêncio).

- [ ] **Step 1: Escrever o teste (falha primeiro).** Demonstração da Linha 360° (padrão de `limpeza-itens-novos.cjs`). Asserções: (a) op `cat` `ZZ` → `cilCats().map(c=>c.id)` contém `ZZ` e `cilCatNome('ZZ')` devolve o nome; reaplicar não duplica; `id:'LIM'` não cria nada; (b) op `novo` com `cat:'ZZ'` → código `ZZ-101` e aparece em `cilItens(null,true)`; (c) op `item` em `LIM-01` com `o`, `como`, `resp`, `vezes:2`, `periodo:'semana'`, `cat:'SEG'` → valores novos aparecem, `cat` continua `LIM`, `id` inalterado; (d) execução concluída com `catalogo` instantâneo não muda depois de editar ou desativar a pergunta; (e) o modal "Editar" de pergunta da semente habilita os campos de texto, tempo, nível, GMP, frequência e equipamento (hoje só tempo, critério, nível e ativo), mas não categoria nem código.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-catalogo.cjs`. Expected: FAIL (`cilCats` não existe).
- [ ] **Step 3: Implementar** `cilCats`, `cilOrd` e `cilCatNome(c,D?)` em `motor/linha`; trocar os 6 usos de `CIL_ORD` e os 3 de `CIL_SEMENTE.categorias` por `cilCats()/cilOrd()`; ramo `t:'cat'` em `cilAplicar` (cria `C.categorias` na 1ª operação); descartar `id/cat/chave/criado` em `t:'item'` de pergunta da semente; liberar os campos no formulário Editar. `PAGE.versao` da Linha 360° +1 e `VERSOES.linha` em `ferramenta/verificar` acompanha.
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-catalogo.cjs && for t in limpeza-3-niveis limpeza-itens-novos limpeza-plano-dia limpeza-cota limpeza-qualidade limpeza-catalogo-csv limpeza-nivel-pessoa; do node testes/plataforma/$t.cjs || break; done`. Expected: todos `ok`, sem mudança de resultado nos antigos.
- [ ] **Step 5: Commit** "Linha 360°: categorias criadas e pergunta da semente editável".

### Task 2: Modelo de formulário (dados na Linha 360°)

**Files:** Modify bloco `motor/linha` (despacho de operações ~39790, antes do ramo `{k:'form',it}`); Test: `testes/plataforma/modelos-form.cjs` (novo; registrar).

**Interfaces:**
- Produces: operação `{k:'form',t:'modelo',it}` → lista aditiva `D.modelosForm`, idempotente por `it.id`, mescla campos, nada se apaga. `it = {id,nome,tipo,freq,prazoDias,equipCod?,pontoId?,tarefas:[{id,texto,foto?}],ativo,atualizadoEm,atualizadoPorId}`. `tipo` é um dos tipos que o formulário A4 já usa (ler no seletor de tipo de `fmNovo`). Sem `id`, sem `nome` ou tarefa sem `id` → operação ignorada.
- Produces: `modelosFormLista(D?) -> it[]` (inclui inativos).

- [ ] **Step 1: Teste (falha primeiro).** Asserções: base sem `modelosForm` continua sem ele depois de abrir e conectar; a 1ª operação cria a lista; reaplicar o mesmo `id` não duplica e mescla; `schemaVersion` da base inalterado; `D.formularios` (emitidos) inalterado; `{k:'form',it}` antigo continua funcionando (regressão `formularios.cjs`); tipo desconhecido é recusado.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-form.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** ramo `t==='modelo'` antes do tratamento atual de `form`, e `modelosFormLista`.
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-form.cjs && node testes/plataforma/formularios.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha 360°: modelo de formulário como dado".

### Task 3: Pacote oficial `linha-modelos` e botão "Enviar modelos ao celular"

**Files:** Modify bloco `motor/linha` (ao lado de `MapaEnv`, ~39825, e do botão `#mapaEnv`, ~41833); Test: `testes/plataforma/modelos-pacote.cjs` (novo; registrar; molde `linha-mapa-pacote.cjs`).

**Interfaces:**
- Produces: `ModelosEnv.pacote(D?) -> {a:'linha-modelos',v:1,id,rev,geradoEm,semente:'1.4',aprovadas:[id],cil:{categorias,itens,centerline},form:{modelos}}`. `rev = D.cil.rev || 0`; `aprovadas = D.cil.propostas`; `itens` = catálogo completo e resolvido (`cilItens(D,true)`, inclui desativados com `ativo:false`); `categorias = cilCats(D)`; `centerline = cilCL(D,true)`; `form.modelos = modelosFormLista(D)`.
- Produces: `ModelosEnv.partes(P) -> string[]` (`MT1:<id>:<k>/<N>:…`, mesma codificação do `MapaEnv`) e botão **Enviar modelos ao celular** (janela com QR por partes e "Baixar arquivo (.json)" → `modelos-linha.json`).

- [ ] **Step 1: Teste (falha primeiro).** Asserções: `a`, `v`, `rev:0` na base limpa; `itens.length === cilItens(null,true).length` e cada item tem `id,cat,o,como,crit,resp,min,nivel,gmp,vezes,periodo,ativo`; categoria criada (Task 1) e modelo de formulário (Task 2) aparecem; item desativado vem com `ativo:false`; `partes` remonta (também embaralhadas) em JSON igual ao pacote; o arquivo baixado é igual ao pacote; o teste imprime o número de partes do catálogo atual; nenhuma operação gravada (`D.cil` idêntico antes e depois).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-pacote.cjs`. Expected: FAIL (`ModelosEnv` não existe).
- [ ] **Step 3: Implementar** `ModelosEnv` copiando `partes` e `qrSvg` do `MapaEnv`; botão na Configuração, ao lado de "Enviar mapa ao celular".
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-pacote.cjs && node testes/plataforma/linha-mapa-pacote.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha 360°: pacote oficial linha-modelos".

### Task 4: Análise e aprovação de proposta (lógica)

**Files:** Modify bloco `motor/linha`; Test: `testes/plataforma/modelos-aprovar.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `cilCommit`/`Store.commit`, `cilPode('configurar')`, `cilProxId` (código por `chave`), `ModelosEnv.pacote`.
- Produces: `ModProp.analisar(P, D?) -> {id, base, rev, baseEm, repetida:boolean, linhas:[{i, m, estado:'ok'|'conflito', atual?}]}`. `P` = `{a:'linha-modelos-proposta',v:1,id,base,baseEm,geradoEm,porId,mudancas:[{alvo:'cil.item'|'cil.cl'|'cil.cat'|'form.modelo',ref,tipo:'novo'|'item'|'desativar'|'ativar',chave?,campos:{campo:[de,para]},em}]}`. Uma linha é `conflito` quando o alvo tem `atualizadoEm` maior que `baseEm`. Proposta com `base` maior que o `rev` da plataforma, ou malformada, lança `Error` com mensagem em português e não grava nada.
- Produces: `ModProp.aplicar(P, escolhas:{[i]:'aceitar'|'recusar'}, D?) -> {rev, aplicadas:number, recusadas:number, repetida:boolean}`. Linhas `ok` entram por padrão; `conflito` sem escolha fica de fora (nunca sobrescreve). Cada mudança vira operação `cil` (`item`/`novo`/`cl`/`cat`) ou `form` (`modelo`) com `h` de histórico `tipo:'modelo'` e `porId`; no fim `{k:'cil',t:'aprov',it:{id:P.id,rev}}` grava `C.rev = rev anterior + 1` e põe `P.id` em `C.propostas`. Reaplicar o mesmo `P.id` devolve `{repetida:true}` sem gravar. Recusa sem permissão de configurar.

- [ ] **Step 1: Teste (falha primeiro).** Casos: (a) `base===rev`: tudo `ok`; aplicar → `rev` 1, `propostas` contém o id, histórico com `tipo:'modelo'` e `porId`; (b) reaplicar → `repetida:true`, `rev` continua 1, `cil.itens.length` igual; (c) dois ADMs, duas propostas com `chave` diferentes na mesma categoria → `LIM-101` e `LIM-102`; mesma `chave` em duas propostas → uma pergunta só; (d) item editado na plataforma depois de `baseEm` → linha `conflito` com `atual`; `recusar` mantém o da plataforma, `aceitar` aplica, sem escolha não aplica; (e) `desativar` põe `ativo:false` e `cil.itens.length` não diminui; execução concluída mantém o `catalogo` instantâneo; (f) `base` maior que o `rev` e JSON malformado lançam erro e a base fica igual; (g) sem permissão de configurar → recusa.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-aprovar.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** `ModProp` mapeando cada `alvo`/`tipo` para as operações existentes (Tasks 1 e 2) e o ramo `t:'aprov'` em `cilAplicar` (cria `C.rev` e `C.propostas` na 1ª operação; idempotente por id). Confirmação, backup e fila são do `Store`; não reimplementar.
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-aprovar.cjs && node testes/plataforma/limpeza-itens-novos.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha 360°: aprovar proposta de modelos".

### Task 5: Caixa de entrada 07 e tela de aprovação

**Files:** Modify casca `vacCelCaixa.itens` (~1490) e a lista da Importações › 07 (~5448); Modify bloco `motor/linha` (card **Modelos** na Configuração + modal de aprovação); Test: `testes/plataforma/modelos-caixa.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `ModProp.analisar/aplicar` (Task 4), `ModelosEnv` (Task 3), `vacCelCaixa.ler()/gravar()`.
- Produces: `vacCelCaixa.itens(P)` aceita `P.a==='linha-modelos-proposta'` (exige `id`, `base` numérico e `mudancas` array; senão erro em português) e devolve `[P]`; o 07 mostra "Proposta de modelos · n mudanças · Abrir na Linha 360°". A caixa guarda quem e quando gravou, como nos outros itens.
- Produces: Linha 360° › Configuração › card **Modelos**: `rev`, quando e quem aprovou por último, botão Enviar modelos ao celular (Task 3) e "Propostas na caixa (n)". O modal lista as linhas (nova, alterada, desativada, conflito lado a lado), escolha por conflito, "Aprovar" (usa `ModProp.aplicar`) e, ao fim, oferece "Enviar modelos ao celular".

- [ ] **Step 1: Teste (falha primeiro).** Demonstração: colocar uma proposta fictícia na caixa; o 07 a lista; o card mostra "Propostas na caixa (1)"; o modal lista as linhas e o conflito pede escolha; aprovar → `D.cil.rev===1`, item da caixa marcado como gravado, o card mostra o novo `rev`; reabrir não oferece a mesma proposta; pacote `linha-plataforma` e `linha-dados` continuam tratados como antes.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-caixa.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** o aceite na casca, a linha no 07, o card e o modal na Linha 360° (modal no padrão das janelas existentes; botões ≥ 44 px).
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-caixa.cjs`, depois os testes que citam `vacCelCaixa` (`grep -l vacCelCaixa testes/plataforma/*.cjs`). Expected: `ok`.
- [ ] **Step 5: Commit** "Plataforma: proposta de modelos pela caixa 07, com aprovação".

### Task 6: Linha recebe, publica e baixa os modelos (Drive)

**Files:** Modify bloco `celular/linha` (`TX.aplicar` ~60044, `GES.publicar` ~59899, `GES.baixar` ~59911); Test: `testes/plataforma/modelos-drive.cjs` (novo; registrar; molde `mapa-drive.cjs`).

**Interfaces:**
- Produces: `TX.aplicar` aceita `o.a==='linha-modelos'`: valida `id`, `rev` inteiro ≥ 0, `cil.itens` array não vazio; recusa pacote com `rev` menor (ou igual com `geradoEm` igual ou menor); guarda em `localStorage['linha.modelos']`; no celular ADM marca `linha.gestao.mdPend='1'`. Mensagem de retorno: `['Modelos v<rev>: <n> perguntas']`.
- Produces: `GES.publicar` grava `Gestao/modelos.json` e `md:{h}` no `indice.json` quando `mdPend`; `GES.baixar` baixa quando `md.h` muda (hash em `linha.gestao.mdh`) e não pisa pendente do ADM.
- Produces: `window.VAC_LINHA_MODELOS = {oficial(), ehAdm(), enviar(nome, conteudo) -> Promise<{ok:boolean,erro?:string}>}`; `enviar` usa o mesmo `post` do mapa com `sub:'Checklist'` e recusa fora do ADM.

- [ ] **Step 1: Teste (falha primeiro).** A1 ADM aplica o arquivo → `linha.modelos` gravado e Atualizar publica `Gestao/modelos.json` com `md.h` no índice; A2 outro celular baixa o mesmo; A3 `rev` menor, pacote sem `cil.itens`, JSON corrompido e pacote de outro tipo são recusados com aviso e o guardado fica intacto; A4 oficial novo é publicado de novo e o leitor troca; A5 pendência do ADM não é pisada pela baixa; A6 `enviar('proposta-r1-1.json', …)` aparece no receptor em `Checklist/`; A7 `enviar` em celular não-ADM recusa.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-drive.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** conforme as Interfaces (copiar o tratamento de `mp` e `linha.mapa`).
- [ ] **Step 4: Rodar e passar.** Run: `for t in modelos-drive mapa-drive gestao-drive gestao-arquivo gestao-adm; do node testes/plataforma/$t.cjs || break; done`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha: modelos oficiais pelo Drive".

### Task 7: Módulo `celular/checklist` (consulta) e 4º botão do Linha

**Files:** Create (bloco) `celular/checklist` no `Plataforma.html`; Modify bloco `celular/linha` (`menu()` ~60739, CSS `.mods2 .mod.chk`); Modify `scripts/celular-site.mjs` (linhas 28 a 31) e o montador da Administração (`vacCodigo.celular('linha')`, `MT_APP.gerarLinha` ~7124); Test: `testes/plataforma/modelos-consulta.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `window.VAC_LINHA_MODELOS` (Task 6).
- Produces: módulo `chk` no `/*MODS*/` (`seg({op, man, ges, chk, meta})`); botão `data-m="chk"` "Checklist e formulários" com faixa e tile `#0B7285`. Telas só leitura: início (versão `rev`, data, origem; sem pacote: "Receba os modelos da plataforma"), lista por abas **Perguntas** (por categoria, desativadas marcadas) | **Center Line** | **Formulários**, e ficha de cada item com todos os campos. Funciona sem sinal.

- [ ] **Step 1: Teste (falha primeiro).** Gerar o Linha com `scripts/celular-site.mjs --arquivo` (padrão de `mapa-drive.cjs`); semear `linha.modelos`; botão aparece como 4º; sem pacote mostra a mensagem; categoria criada e item desativado aparecem; ficha mostra os campos; não há botão de editar em celular não-ADM; funciona com `context.setOffline(true)`; a saída do Voltar do Android fecha a ficha antes do módulo; o HTML gerado por `MT_APP.gerarLinha` também contém o módulo.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-consulta.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** o bloco (CSS e JS próprios, no molde de `celular/gestao`), o botão e a rota no lançador, e a inclusão nos dois montadores. `VERSAO` sobe nos 5 blocos celular (Linha 2.36.0).
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-consulta.cjs && npm run -s celular:site && npm run -s test:celular`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha: módulo Checklist e formulários (consulta)".

### Task 8: Rascunho do ADM (motor, sem tela)

**Files:** Modify bloco `celular/checklist`; Test: `testes/plataforma/modelos-rascunho.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `VAC_LINHA_MODELOS.oficial()` e `.ehAdm()`.
- Produces: objeto `RASC` guardado em `localStorage['linha.modelos.rascunho'] = {base, baseEm, mudancas:[…]}`: `RASC.ler()`, `RASC.editarItem(id, campos)`, `RASC.novoItem(cat, campos) -> chave`, `RASC.ativar(alvo, ref, ligado)`, `RASC.novaCategoria({id,nome})`, `RASC.editarCL(id|null, campos)`, `RASC.editarModelo(id|null, campos)`, `RASC.desfazer()`, `RASC.proposta() -> P` (formato da Task 4, `porId` = ID do ADM), `RASC.limpar()`. Todas lançam `Error('Receba os modelos da plataforma')` sem oficial e `Error('Só o ADM edita')` fora do ADM. Editar o mesmo campo duas vezes guarda o `de` original e o `para` último; voltar ao valor original remove a mudança. Novo item leva `chave` estável, sem código.

- [ ] **Step 1: Teste (falha primeiro).** Casos: persistência depois de recarregar a página e depois de `setOffline(true)`; desfazer uma a uma; colapso de edições do mesmo campo; edição de volta ao original some; `proposta()` tem `a`, `v:1`, `id`, `base`, `baseEm`, `porId`, `mudancas` e nenhum texto de pessoa além do ID; sem oficial e fora do ADM lançam os erros acima; `cat`, `id` e código de pergunta existente não aceitam edição.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-rascunho.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** `RASC`.
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-rascunho.cjs && node testes/plataforma/modelos-consulta.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha: rascunho do ADM para modelos".

### Task 9: Editores do ADM (telas)

**Files:** Modify bloco `celular/checklist`; Test: `testes/plataforma/modelos-editor.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `RASC` (Task 8).
- Produces: telas só para o ADM, como a tela 6 da prévia: **Editor de pergunta** (texto, como fazer, critério, responsável, tempo, nível, GMP, frequência vezes e período, equipamento, ativo; código e categoria só leitura), **Nova pergunta**, **Nova categoria** (id de 2 a 4 letras maiúsculas, nome; id repetido ou inválido é recusado com mensagem), **Center Line** (nome, unidade, nominal, mínimo, máximo; novo, editar, desativar), **Modelo de formulário** (nome, tipo, frequência, prazo em dias, tarefas com opção de exigir foto; novo, editar, desativar) e **Rascunho** (lista de mudanças com desfazer por linha e botões Enviar proposta, ligado na Task 10). Chip "Rascunho (n)". Alvos ≥ 48 px. Mensagem fixa: "Nada é apagado: pergunta antiga é desativada."

- [ ] **Step 1: Teste (falha primeiro).** Como ADM: editar tempo de `LIM-07` (3 → 4) mostra "Rascunho (1)"; criar pergunta e categoria entram no rascunho; id de categoria inválido ou repetido é recusado; desativar não remove da lista, só marca; desfazer pela tela; tudo com `setOffline(true)`; celular não-ADM e ADM retirado de `meta.adms` não veem o editor e uma chamada direta a `RASC` lança; medir que os botões têm ≥ 48 px.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-editor.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** as telas, reaproveitando o visual da consulta (Task 7).
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-editor.cjs && node testes/plataforma/modelos-consulta.cjs && node testes/plataforma/modelos-rascunho.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha: editor de modelos do ADM".

### Task 10: Enviar a proposta e limpar o rascunho

**Files:** Modify bloco `celular/checklist`; Test: `testes/plataforma/modelos-envio.cjs` (novo; registrar).

**Interfaces:**
- Consumes: `RASC.proposta()` (Task 8), `VAC_LINHA_MODELOS.enviar` (Task 6), `VAC_LINHA_ENV.partesQR` (já exposto pelo Linha, ~60234; o teste `mapa-drive` confere que o QR leva o mesmo pacote do arquivo).
- Produces: `RASC.enviar() -> Promise<{ok, nome}>`: grava `Checklist/proposta-r<base>-<n>.json` (`n` = contador local), marca o rascunho com `enviada:{id,em}` e mantém as mudanças até a aprovação. Plano B na mesma tela: **Gerar QR** (partes `MT1`) e **Baixar arquivo** (`proposta-modelos.json`).
- Produces: ao chegar uma oficial com `aprovadas` contendo o `id` da proposta enviada, o rascunho se limpa sozinho. Oficial com `rev` maior que `base` sem `aprovadas` mantém o rascunho e marca "pode conflitar" nas mudanças em itens que a oficial também alterou (`atualizadoEm` > `baseEm`).

- [ ] **Step 1: Teste (falha primeiro).** Envio grava em `Checklist/` o JSON igual a `RASC.proposta()`; falha de rede mantém o rascunho e mostra "Não enviou, tente de novo."; QR remonta a proposta lido fora de ordem; arquivo baixado igual; oficial com `aprovadas` limpa o rascunho; oficial nova sem `aprovadas` mantém e marca "pode conflitar"; reenviar não duplica o arquivo (nome pelo contador).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/modelos-envio.cjs`. Expected: FAIL.
- [ ] **Step 3: Implementar** envio, QR, arquivo e a regra de limpeza (rodar a regra sempre que `linha.modelos` mudar).
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/modelos-envio.cjs && node testes/plataforma/modelos-drive.cjs`. Expected: `ok`.
- [ ] **Step 5: Commit** "Linha: enviar proposta de modelos ao Drive, QR e arquivo".

### Task 11: Ponta a ponta, documentação, versões e regressão

**Files:** Test: `testes/plataforma/modelos-ponta-a-ponta.cjs` (novo; registrar); Modify `CELULAR/LEIAME.md` (seção "Checklist e formulários · modelos"), `docs/FUNCIONALIDADES.md` (novo `MOD-01`), `CLAUDE.md` (linha de `celular/checklist` no bloco do Linha), `PENDENCIAS.md` (fase 2), `NOVIDADES` em `Plataforma.html` (nova versão no topo, frases curtas), `VERSAO` dos blocos celular (2.36.0), `VERSION` da plataforma (3.2.108).

- [ ] **Step 1: Teste de ponta a ponta (falha primeiro).** Plataforma em demonstração gera o pacote oficial → celular ADM aplica e publica → celular leitor baixa → ADM edita uma pergunta e cria outra → `proposta()` → plataforma `ModProp.aplicar` → novo pacote oficial com `aprovadas` → celular ADM aplica → rascunho limpo → leitor vê `rev` 1 e as duas perguntas, com códigos dados pela plataforma.
- [ ] **Step 2: Rodar e ver falhar, implementar o que faltar de costura, rodar e passar.** Run: `node testes/plataforma/modelos-ponta-a-ponta.cjs`. Expected: `ok`.
- [ ] **Step 3: Documentar** nos arquivos acima (decisões da seção "Decisões do responsável" do desenho; limites a liberar; fluxo; nomes dos arquivos no Drive; "fase 2" em PENDENCIAS).
- [ ] **Step 4: Versões e metadados.** Run: `npm run -s atualizar:metadados`. Expected: hashes atualizados sem erro; o teste `novidades` exige a versão nova como primeira entrada.
- [ ] **Step 5: Regressão.** Run: `npm run -s build && npm run -s test:unit && npm run -s test:plataforma && npm run -s test:celular && npm run -s auditar:docs`. Expected: tudo verde, **exceto** `equipe-resumo.cjs` (pré-existente na `main`); citar essa falha como tal.
- [ ] **Step 6: Commit** "Checklist e formulários · fase 1: modelos do ADM · Linha 2.36.0 · plataforma 3.2.108". Atualizar o título do PR #327 para refletir que agora tem código.
