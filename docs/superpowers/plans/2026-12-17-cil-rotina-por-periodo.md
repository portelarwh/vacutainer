# CIL-03 · Checklist do dia por cota de período — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cadastrar cada atividade do Limpeza e organização só com a frequência ("quantas vezes por dia/semana/mês") e gerar todo dia o checklist só com o que vence, espalhando semanais e mensais pelos dias úteis.

**Architecture:** Função pura `cilCota` calcula, a partir do histórico (`cilHistAtiv`) e dos dias úteis, quais atividades por cota vencem hoje (sem agenda gravada). `cilPlanejar` (Plano do dia) passa a consultá-la para esses itens e mantém a regra atual para "a cada X dias", dia fixo e evento. Só campos aditivos (`vezes`, `periodo`) no bloco `cil`; tudo no bloco `motor/linha` de `Plataforma.html`.

**Tech Stack:** `Plataforma.html` (JS ES2022 em blocos `data-vac-source`), Playwright 1.63.0 nos testes `testes/plataforma/*.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-17-cil-rotina-por-periodo-design.md`

## Como editar o código (vale para todas as tarefas)

- Bloco: `motor/linha`. Extrair: `node scripts/bloco.mjs motor/linha > <tmp>/linha.js`; editar o arquivo temporário; devolver: `node scripts/bloco.mjs motor/linha <tmp>/linha.js` (valida e atualiza hashes). Não formatar o arquivo inteiro.
- Testes novos entram em `testes/plataforma/limpeza-cota.cjs` (uma seção por tarefa, cada uma termina com `console.log('ok …')`), com o mesmo preâmbulo de `testes/plataforma/limpeza-plano-dia.cjs` (servidor local, `chromium.cjs`, `page.clock.setFixedTime`, `?demo=1#/linha`, iframe `f`, `ir('cil')`). O arquivo é registrado na lista de `scripts/testar-plataforma.mjs`, depois de `'limpeza-catalogo-csv'`.
- Rodar um teste: `node testes/plataforma/limpeza-cota.cjs`. Commits na branch `claude/sweet-dirac-fygrmi`, um por tarefa, com as linhas de atribuição pedidas pela sessão.

## Global Constraints

- `Plataforma.html` é a única fonte; mudança só aditiva no bloco `motor/linha`, bloco aditivo `cil` de `linha360-base.json` (operação `{k:'cil'}` idempotente; histórico de → para, auditoria; nunca apagar).
- Itens e execuções antigos continuam válidos: item sem `periodo` é lido por `freq`/`diaSemana`/`evento` como hoje.
- Não mexe em OEE, paradas (inclusive 203 CIL), fórmulas, turnos ou nas demais estruturas (contrato 7); sem `schemaVersion` novo.
- Pessoa por ID (contrato 8); toda versão nova ganha entrada em Administração › Novidades.
- Sem estado novo para o plano: o plano do dia é **calculado**, igual em todas as estações.
- Semana = segunda a domingo; mês = mês do calendário; só dias úteis contam. Dia de referência = data de **início do turno**.
- Pesos de `CIL_PESOS` (0,40/0,30/0,30) preservados; o fator "atraso" dos itens por cota passa a ser `restante ÷ dias úteis livres`, limitado a `CIL_ATRASO_MAX` (3).
- Espaçamento mínimo entre execuções de `vezes`>1: `⌊dias úteis do período ÷ vezes⌋` (mínimo 1).
- Versões desta entrega: Linha 360° **3.6.0**, plataforma **3.2.105**, semente do catálogo **1.4**.

## Review Focus

1. Semana com poucos dias úteis (feriado): 2×/semana com 2 dias úteis e 5×/semana com 3 dias úteis não quebram e viram obrigatórias todo dia (Tarefa 3).
2. Catálogo recém-criado, sem nenhum histórico: nada aparece como atrasada e o primeiro dia não despeja todas as semanais (Tarefas 3 e 4).
3. Dia sem turno (domingo) e cadastro/calendário ausente ou ilegível: nenhuma atividade por cota vence, sem erro de JavaScript; fallback segunda a sexta quando não há cadastro (Tarefa 2).
4. Resultado idêntico em duas estações: mesma lista independentemente da ordem do histórico e dos itens; marcar "Feito" duas vezes não conta duas execuções (Tarefa 3).
5. Atividade marcada "Feito" hoje continua na folha de hoje, marcada, em vez de sumir ao recarregar (Tarefa 4).

---

### Task 1: Modelo de frequência por cota e semente v1.4

**Files:**
- Modify: bloco `motor/linha` (`cilDef`, `CIL_CAMPOS_PLANO`, `cilFreqTxt`, `cilItemValidar`, constante `CIL_SEMENTE`)
- Modify: `docs/checklist-3-niveis/itens.json` (versão 1.4, `vezes`/`periodo` em todos os itens, LUR-02 = 2×/semana)
- Modify: `testes/plataforma/limpeza-3-niveis.cjs`, `limpeza-plano-dia.cjs`, `limpeza-itens-novos.cjs` (expectativas de versão da semente "1.3" → "1.4" e comentários)
- Create: `testes/plataforma/limpeza-cota.cjs` (seção 1); Modify: `scripts/testar-plataforma.mjs`

**Interfaces:**
- Produces: `cilFreq(i) -> {periodo:'dia'|'semana'|'mes'|'dias', vezes:number, freq:number}`; `cilDef(i)` devolve também `vezes` e `periodo` normalizados; `CIL_CAMPOS_PLANO` inclui `'vezes','periodo'`; `cilFreqTxt(i)` gera "2× por semana", "1× por mês", "Diária" quando `freqTxt` está vazio.

- [ ] **Step 1: Write the failing test** (seção 1 de `limpeza-cota.cjs`), no iframe, via `f.evaluate`:
  - `cilFreq(cilDef({freq:1}))` = `{periodo:'dia',vezes:1,freq:1}`; `freq:7` → `semana`/1; `freq:30` e `freq:31` → `mes`/1; `freq:3` → `dias`/1 com `freq:3`; `{periodo:'semana',vezes:2}` → `semana`/2; `{periodo:'dia',vezes:4}` → `vezes` normalizado para 1.
  - `cilFreqTxt({periodo:'semana',vezes:2,freqTxt:''})` = `'2× por semana'`; `periodo:'mes',vezes:1` = `'1× por mês'`; `periodo:'dias',freq:3` = `'A cada 3 dias'`; item com `freqTxt` preenchido mantém o texto; `evento:'troca'` e `diaSemana` mantêm os textos atuais.
  - `CIL_SEMENTE.versao === '1.4'` e `itens.json` com `versao '1.4'`; todos os 91 itens têm `periodo` e `vezes`; LUR-02 = `semana`/2; MET-01 = `dias`/`freq 3`; os demais 89 itens mantêm `freq`, `diaSemana`, `evento` inalterados; somas por nível seguem 375/595/1130 min.
  - `cilItemValidar` recusa `{periodo:'semana',vezes:8}`, `{periodo:'mes',vezes:32}`, `{periodo:'dia',vezes:2}`, `{vezes:0}` e `{periodo:'ano'}` com mensagens que citam "Quantas vezes" ou "Por".
- [ ] **Step 2: Run** `node testes/plataforma/limpeza-cota.cjs` → FAIL (`cilFreq is not defined`).
- [ ] **Step 3: Implement** `cilFreq` e a normalização em `cilDef`: item com `periodo` válido usa `periodo`/`vezes` (dia força `vezes` 1; semana 1–7; mês 1–31); sem `periodo`, usa o mapeamento do design (freq 1 → dia; 7 → semana; 28–31 → mês; outro → dias); itens com `evento` ou `diaSemana` continuam com `periodo` derivado mas a regra de vencimento deles não muda (Tarefa 4). `cilItemValidar` ganha as três regras acima.
- [ ] **Step 4: Atualizar a semente.** Em `itens.json`: `versao "1.4"` e `periodo`/`vezes` por item pela regra do design (LUR-02 → `semana`/2, `freqTxt` mantido). Na constante embutida `CIL_SEMENTE` (cópia adaptada, **não** idêntica ao `itens.json`: tem `aviso` e `centerline` próprios), trocar apenas `versao` e `itens` pelos do `itens.json`, com um script `node` que lê o bloco, substitui na linha `const CIL_SEMENTE=…;` e devolve por `scripts/bloco.mjs`. Rodar `node docs/checklist-3-niveis/montar.mjs` para regenerar `Checklist-3-Niveis.html`.
- [ ] **Step 5: Ajustar os três testes antigos** (versão "1.3" → "1.4" nas asserções de `limpeza-plano-dia.cjs` linhas `fonte.versao`/`t.v`, e nos comentários), registrar `limpeza-cota` em `scripts/testar-plataforma.mjs`.
- [ ] **Step 6: Run** `node testes/plataforma/limpeza-cota.cjs && node testes/plataforma/limpeza-3-niveis.cjs && node testes/plataforma/limpeza-itens-novos.cjs && node testes/plataforma/limpeza-catalogo-csv.cjs` → todos `ok`. (`limpeza-plano-dia.cjs` pode falhar só no vencimento, ajustado na Tarefa 4.)
- [ ] **Step 7: Commit** `git add docs/checklist-3-niveis Plataforma.html testes scripts && git commit -m "CIL-03: frequência por cota e semente v1.4"`.

---

### Task 2: Dias úteis e períodos

**Files:**
- Modify: bloco `motor/linha`, junto de `cilDias`/`cilDow`
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 2)

**Interfaces:**
- Consumes: `vacTurnosEm(dia)`, `vacCad()` (global da plataforma; `vacCad().calendario[]` = `{codigo:'AAAA-MM-DD', tipo:'sem produção'|'dia extra', ativo?}`).
- Produces: `cilDiaUtil(dia:string) -> boolean`; `cilPeriodo(ref:string, periodo:'semana'|'mes') -> {de:string, ate:string}`; `cilDiasUteis(ref:string, periodo:'semana'|'mes', util?:(dia:string)=>boolean) -> string[]` (datas em ordem, só úteis; `util` padrão `cilDiaUtil`).

- [ ] **Step 1: Write the failing test.** Com `util = d => ![0,6].includes(cilDow(d))`: `cilPeriodo('2026-12-09','semana')` = `{de:'2026-12-07',ate:'2026-12-13'}`; `cilPeriodo('2026-12-13','semana').de` = `'2026-12-07'` (domingo fecha a semana); `cilPeriodo('2026-12-09','mes')` = `{de:'2026-12-01',ate:'2026-12-31'}`; `cilDiasUteis('2026-12-09','semana',util)` = `['2026-12-07',…,'2026-12-11']`; `cilDiasUteis('2026-12-09','mes',util).length` = 23; com `util` sem 24/12 e 25/12, o mês tem 21. Sem `cadastro` (`vacCad` devolvendo `null` por troca temporária de `window.vacCad`), `cilDiaUtil('2026-12-07')` = true, `'2026-12-06'` = false e nada lança. Com cadastro da demonstração, `cilDiaUtil` = true quando `vacTurnosEm(dia)` tem turno, false quando não tem; um `calendario` com `{codigo:'2026-12-08',tipo:'sem produção'}` força false, um `{codigo:'2026-12-06',tipo:'dia extra'}` força true, `ativo:false` é ignorado.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** as três funções (datas em UTC como `cilDow`/`cilDias`; calendário lido de `vacCad()` dentro de `try`, falha vira fallback segunda a sexta, nunca erro).
- [ ] **Step 4: Run** → PASS. **Commit** `CIL-03: dias úteis e períodos`.

---

### Task 3: Motor de cota `cilCota`

**Files:**
- Modify: bloco `motor/linha`, logo antes de `cilPlanejar`
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 3)

**Interfaces:**
- Consumes: `cilFreq`, `cilDiasUteis`, `cilPeriodo` (Tarefas 1–2); `cilHistAtiv(D)` (existente, `{[id]:Set<dia>}`); `cilEsforco(L)` (existente, soma min × pessoas).
- Produces: `cilCota(ref:string, itens:Item[], H:{[id]:Set<string>}, util?:(dia:string)=>boolean) -> Map<string,{venc:boolean, forca:boolean, atrasada:boolean, atraso:number, tag:string, feitoHoje:boolean, restante:number, feitas:string[], alvos:string[]}>`. Só entram na Map itens com `periodo` `semana` ou `mes` e sem `evento` nem `diaSemana`. `alvos` = data-alvo de cada execução restante (do dia de referência em diante); `feitas` = dias feitos no período; `atraso` em 0–3.

- [ ] **Step 1: Write the failing test** (função pura, itens de `cilDef({id, o:'x', cat:'LIM', min:10, pessoas:1, periodo, vezes})`, `util` segunda a sexta, histórico `{id:new Set([...])}`):
  - Semana de 2026-12-07, itens `W1..W5` (1×/semana, mesmo esforço, sem histórico): em 07/12 vence só `['W1']`; em 08/12 sem nada feito vencem `['W1','W5']`; em 08/12 com `W1` feito em 07/12 vence só `['W2']` (`W1.restante` 0, `venc` false); em 11/12 com `W1..W4` feitos, `W5` vence com `forca:true`.
  - 2×/semana `T` (gap 2): sem histórico em 07/12 vence (`alvos` = `['2026-12-07','2026-12-09']`); feito em 07/12, em 08/12 **não** vence (`alvos` = `['2026-12-09']`), em 09/12 vence sem `forca`; sem nada feito em 11/12 vence com `forca:true`.
  - Mês: `M1..M4` (1×/mês, sem histórico) em 01/12 vence só `['M1']`; 23 itens de 10 min no mês têm alvos distintos nos 23 dias úteis.
  - Atrasada: `W` com histórico `{2026-11-23}` em 07/12 → `atrasada:true`, `forca:true`, `atraso:3`, `tag` casa `/atrasada/`, `venc:true`; `W` com histórico vazio → `atrasada:false`; `W` feito em 07/12 (atrasada recuperada) em 08/12 → `venc:false`.
  - Feito hoje: `W` feito em 07/12, ref 07/12 → `venc:true`, `feitoHoje:true`, `tag` casa `/feita hoje/`.
  - Dia não útil (ref 2026-12-06): nenhum item `venc`, sem erro. Semana de 2 dias úteis (`util` sem 09–11/12): `T` (2×) com ref 07/12 → `forca:true`; item 5×/semana em semana de 3 dias úteis → `forca:true` em cada dia, sem erro.
  - Determinismo: itens embaralhados e histórico montado em outra ordem → mesma Map (`JSON.stringify` das entradas ordenadas por id igual); marcar o mesmo dia duas vezes (`Set`) não altera `restante`.
- [ ] **Step 2: Run** → FAIL (`cilCota is not defined`).
- [ ] **Step 3: Implement `cilCota`.** Algoritmo (por `periodo`, itens ordenados por esforço desc, depois `id`):
  1. `U` = `cilDiasUteis(ref, periodo, util)`; se `ref` não é útil, nenhum item vence. `i0` = índice de `ref` em `U`; `livres = U.length - i0`.
  2. `feitas` = dias de `H[id]` dentro do período e ≤ `ref`; `restante = max(0, vezes - feitas.length)`; `feitoHoje` = `ref` em `feitas`.
  3. **Atrasada:** o período imediatamente anterior (mesmo `periodo`) fechou com `feitas < vezes` **e** o item tem algum dia de histórico antes do início do período atual **e** `feitas.length === 0` no atual → `atrasada`, `forca`, `atraso 3`, `venc`, `tag` "atrasada (semana de dd/mm)" ou "atrasada (mês de mm/aaaa)".
  4. **Forçada:** `restante > 0` e `restante >= livres` → `forca`, `venc`, `alvos` = próximos `restante` dias úteis.
  5. **Demais com `restante > 0`:** `gap = max(1, floor(U.length / vezes))`; para cada execução restante `k` (1..restante): início = (último dia feito ou alvo anterior no índice de `U`) + `gap` (a primeira, se nenhuma feita, começa em `i0`; se há feita, começa em `max(i0, idx(última feita)+gap)`), fim = `U.length-1 - (restante-k)*gap` (no mínimo o início); escolhe nesse intervalo o dia de menor carga (esforço já atribuído), empate no mais cedo, e soma o esforço dele. `venc` = primeiro alvo é `ref`. A carga inicial do dia inclui o esforço dos itens forçados em `ref`.
  6. `atraso` = `min(CIL_ATRASO_MAX, restante / livres)` (3 para atrasada); `tag` vazio, "obrigatória hoje" para forçada.
  7. Item feito hoje com `restante` 0 entra com `venc:true`, `feitoHoje:true`, `tag` "feita hoje".
- [ ] **Step 4: Run** → PASS. **Commit** `CIL-03: motor de cota por período`.

---

### Task 4: Plano do dia usa a cota

**Files:**
- Modify: bloco `motor/linha` — `cilPlanejar`, `cilMotivo`, `cilPlanoHtml`, `cilPlanoFolhas` (cabeçalho), `cilPlanoObj`/`cilPlanoCsv` (colunas de motivo, sem mudar as existentes)
- Modify: `testes/plataforma/limpeza-plano-dia.cjs` (linha da asserção `nunca`)
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 4)

**Interfaces:**
- Consumes: `cilCota`, `cilHistAtiv`, `cilDiaUtil`.
- Produces: `cilPlanejar(p, D)` mantém a assinatura e o retorno atuais e acrescenta em cada candidato `forca:boolean`, `atrasada:boolean` e, em `R`, `atrasadas:number`, `forcadas:number`, `hojeN:number` (quantas por cota vencem hoje, sem contar essenciais). `cilVencemHoje(ref:string, D?) -> Item[]`: itens que vencem em `ref` (essenciais, diárias, cota, intervalo, dia fixo, evento), sem limite de tempo/pessoas, ordenados como no plano; é a função que Formulários e Checklists do ponto reaproveitarão depois.

- [ ] **Step 1: Write the failing test** (seção 4). Usar `cilPlanejar({data, turno:'T3', tempo:600, pessoas:3, troca:false}, D)` com `D = {cil:{feitos:[…]}}` (itens vêm da semente) e `window.cilDiaUtil = d => ![0,6].includes(cilDow(d))`:
  - Em 07/12/2026 sem histórico, a lista (`esc`+`fora`) tem **menos** itens por cota que o total de itens por cota da semente; itens "a cada X dias", dia fixo e evento aparecem como antes (GEL-D2, PKT-01, SIL-02, EDT-02 na segunda).
  - Semana simulada de segunda a sexta: a cada dia, marcar como feitos (`feitos.push({id:item+'|'+dia+'|T3',item,dia,turno:'T3'})`) todos os `esc` por cota; ao fim de sexta cada item semanal por cota tem exatamente `vezes` dias feitos e nenhum foi planejado em dia posterior ao cumprimento.
  - Uma atividade marcada feita hoje continua em `esc` com `feitoHoje` (não some ao recarregar).
  - `forca:true` entra mesmo sem capacidade (`tempo` pequeno): item forçado aparece em `esc` e `R.usado > R.cap` sinaliza estouro; item de `pessoas` > equipe continua em `fora` com `porque:'pessoas'`.
  - Ordem: forçadas e atrasadas antes das demais (`esc[0..n]` têm `forca`), depois pontuação decrescente.
  - Catálogo sem nenhum histórico: `R.atrasadas === 0`.
  - Dia sem turno (domingo 06/12): nenhum item por cota, sem erro de página (`pageerror` vazio).
  - `cilVencemHoje('2026-12-07')` contém todas as essenciais e as diárias, não contém item semanal por cota fora do alvo de hoje, e seus ids coincidem com `R.ess` + `R.esc` + `R.fora` de `cilPlanejar` com `tempo` 600 e `pessoas` 10 (sem corte por capacidade).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Em `cilPlanejar`: calcular `cilCota(ref, itensPorCota, H, cilDiaUtil)` uma vez; no `.map` dos candidatos, itens presentes na Map usam `venc/atraso/tag` dela (e `feitoHoje` mantém o item no plano); os demais seguem os ramos atuais sem mudança. Ordenar por `forca` (verdadeiro primeiro), depois a pontuação existente; no laço de encaixe, candidato com `forca` pula só o teste `custo<=livre` (continua barrado por `pessoas` e `tempo`).
- [ ] **Step 4: Implement UI.** `cilMotivo` mostra "obrigatória hoje", "atrasada…", "feita hoje" ou "alvo de hoje (n de m na semana)"; resumo acima da tabela: "n a vencer hoje · m atrasadas · k ficam para depois"; mesmo resumo no cabeçalho da folha A4 (`cilPlanoFolhas`); `cilFreqTxt` já mostra "2× por semana".
- [ ] **Step 5: Ajustar** a asserção `nunca` de `limpeza-plano-dia.cjs` para valer só para itens com `cilFreq(i).periodo` `dia` ou `dias`; demais expectativas permanecem.
- [ ] **Step 6: Run** `node testes/plataforma/limpeza-cota.cjs && node testes/plataforma/limpeza-plano-dia.cjs && node testes/plataforma/limpeza-por-pessoa.cjs` → `ok`.
- [ ] **Step 7: Commit** `CIL-03: Plano do dia por cota de período`.

---

### Task 5: Cadastro, CSV e lista por frequência

**Files:**
- Modify: bloco `motor/linha` — `cilFormHtml`, `cilFormLer`, `cilCriarItem`/`cilEditarItem` (campos já passam por `CIL_CAMPOS`), `CIL_COLS`, `cilCatalogoCsv`, `cilCatalogoLer`, `cilCatalogoHtml`, `ligarCil`
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 5)

**Interfaces:**
- Consumes: `cilFreq`, `cilItemValidar` (Tarefa 1).
- Produces: ids de tela `#cilNfVezes` (número), `#cilNfPor` (select com `dia`, `semana`, `mes`, `dias`); `#cilNfFreq` vira "A cada (dias)", só vale com `Por = dias`; seletor `[data-cilfreq="<id>"]` em cada linha da lista, com `1× por dia`, `1× por semana`, `2× por semana`, `3× por semana`, `1× por mês`; seletor `#cilCatGrupo` (`cat`|`freq`); colunas CSV `Vezes` (`vezes`) e `Por` (`periodo`) no fim de `CIL_COLS`.

- [ ] **Step 1: Write the failing test.** (a) "+ Novo item": escolher `Por = semana`, `Quantas vezes = 2`, salvar → `cilItens().find(código novo)` tem `periodo 'semana'`, `vezes 2`, `freqTxt` vazio, `cilFreqTxt` = `'2× por semana'`, `nivel` 2 (padrão por frequência); `Por = dia` com vezes 3 mostra a mensagem de validação e não grava. (b) Editar item da semente: mudar para `1× por mês` grava só o override (`cil.itens`), histórico com `mudou.periodo = ['semana','mes']`. (c) Seletor da lista em um item: escolher `2× por semana` muda `cilItens()` e entra no `cil.historico`; sem permissão `configurar` o seletor fica `disabled`. (d) `#cilCatGrupo = freq`: grupos na ordem Diárias, Semanais, Mensais, A cada X dias, Por evento / dia fixo; a soma de itens dos grupos = total do catálogo. (e) CSV baixado tem `Vezes` e `Por` por último; reenviar o CSV com `Vezes=3`, `Por=semana` em uma linha altera só aquele item; CSV antigo (sem as duas colunas, gerado removendo-as) reenviado não altera `vezes`/`periodo`; valor `Por=ano` vira erro de linha na prévia.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** os campos no formulário (o campo "Nível mínimo" nasce por padrão da frequência — dia 1, semana 2, mês 3 — só em item novo e só enquanto o usuário não mexeu no nível), `cilFormLer` (devolve `vezes`, `periodo`, `freq`), colunas do CSV (aceitar `dia|semana|mes|mês|dias` normalizados por `cilN`), seletor de linha (usa `cilEditarItem(id,{vezes,periodo})`, mesmo caminho de "Editar") e agrupamento por frequência (estado em `App.cil.catGrupo`).
- [ ] **Step 4: Run** `node testes/plataforma/limpeza-cota.cjs && node testes/plataforma/limpeza-catalogo-csv.cjs && node testes/plataforma/limpeza-itens-novos.cjs` → `ok`. **Commit** `CIL-03: cadastro por cota, CSV e lista por frequência`.

---

### Task 6: Agenda da semana

**Files:**
- Modify: bloco `motor/linha` — navegação das sub-abas da aba `cil` (onde estão `data-cilsub="plano"` e `"tempos"`), nova `cilAgendaHtml`, CSS mínimo com os tokens existentes
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 6)

**Interfaces:**
- Consumes: `cilCota` (usa `alvos` e `feitas`), `cilDiasUteis`, `cilEsforco`, `cilPlanoPadrao`.
- Produces: `cilAgenda(ref:string, periodo:'semana'|'mes', D?) -> {dias:string[], linhas:{i:Item, cel:{[dia:string]:'alvo'|'feito'|'atrasada'|''}}[], carga:{[dia:string]:number}, cap:number}`; sub-aba `data-cilsub="agenda"` ("Agenda"), com alternador Semana/Mês.

- [ ] **Step 1: Write the failing test.** `cilAgenda('2026-12-09','semana',D)` com `util` segunda a sexta: `dias` tem 5 datas; só itens por cota semanais entram (nenhum `dia`/`dias`/evento/dia fixo); cada linha tem exatamente `vezes` células `feito`+`alvo`; item atrasado tem `atrasada` no primeiro dia; `carga[dia]` é soma de min × pessoas dos alvos do dia, e em cada dia fica ≤ `ceil(total ÷ 5) + maior atividade` (nivelamento). Tela: clicar `[data-cilsub="agenda"]` mostra uma tabela com cabeçalho dos dias úteis e uma barra por dia; alternar para Mês mostra os itens mensais; sem erro de página.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** `cilAgenda` e `cilAgendaHtml` (somente leitura; legenda: ✓ feito, ● alvo, ! atrasada; barra de carga contra `cap` do plano).
- [ ] **Step 4: Run** `node testes/plataforma/limpeza-cota.cjs` → `ok`. **Commit** `CIL-03: agenda da semana`.

---

### Task 7: Cumprimento, exports e pendências

**Files:**
- Modify: bloco `motor/linha` — `cilExports`, `cilPendencias`, resumo na sub-aba Agenda
- Test: `testes/plataforma/limpeza-cota.cjs` (seção 7)

**Interfaces:**
- Consumes: `cilCota`, `cilHistAtiv`, `cilDiasUteis`.
- Produces: `cilCumprimento(ref:string, D?, util?) -> {periodos:{periodo:'semana'|'mes', de:string, ate:string, previstas:number, cumpridas:number, naoCumpridas:{id:string, o:string, vezes:number, feitas:number}[]}[]}` (4 semanas e 3 meses fechados antes de `ref`); `cilExports(D)` ganha `cumprimento` e `atrasadas:{id,o,periodo,desde}[]`; `cilPendencias` ganha `{sev:2, tipo:'cilAtrasada', txt}` por atividade atrasada.

- [ ] **Step 1: Write the failing test.** Histórico montado: semana 30/11–06/12 com um item semanal feito e outro não → `previstas` 2, `cumpridas` 1, `naoCumpridas` = o segundo; mês anterior idem; item criado sem histórico não conta como não cumprido; `cilExports(D).atrasadas` lista o item atrasado em 07/12; `cilPendencias(cilExports(D))` contém um `cilAtrasada` com `sev 2` e nenhum com `sev 1` por isso. Conferir antes, por `grep "cilVencido"` no `Plataforma.html`, como o Portal consome o tipo existente, e espelhar o mesmo caminho para o novo tipo.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** e mostrar o resumo "Cumprimento" (tabela das últimas semanas/meses) abaixo da agenda.
- [ ] **Step 4: Run** `node testes/plataforma/limpeza-cota.cjs && node testes/plataforma/limpeza-qualidade.cjs` → `ok`. **Commit** `CIL-03: cumprimento, exports e pendências`.

---

### Task 8: Documentação, versão e verificação final

**Files:**
- Modify: `docs/FUNCIONALIDADES.md` (seção nova `CIL-03`), `docs/checklist-3-niveis/LEIAME.md` e `ESPECIFICACAO-PLATAFORMA.md` (semente v1.4, cota por período), `PENDENCIAS.md` (linha CIL-03), bloco `motor/portal` (`NOVIDADES`), `PAGE.versao` em `motor/linha`, constante `VERSION`/manifesto da plataforma

- [ ] **Step 1:** `NOVIDADES` ganha `{v:'3.2.105', d:'2026-12-17', itens:[['novo', …]]}` como primeira entrada (frases curtas: checklist do dia só com o que vence; cadastro por "quantas vezes por dia/semana/mês"; agenda da semana; atividades atrasadas). `PAGE.versao` = `3.6.0`; atualizar a versão da plataforma nos pontos que hoje dizem `3.2.104` (`grep -n "3.2.104" Plataforma.html`).
- [ ] **Step 2:** Documentar em `FUNCIONALIDADES.md` › CIL-03 (contrato: campos `vezes`/`periodo`, regras de vencimento do design, atrasada, dias úteis e fallback, o que não muda) e atualizar as outras docs; linha em `PENDENCIAS.md` com "Pronto, aguardando conferência" e as decisões do projetista a conferir (semana seg–dom; dia-alvo pode mudar; `nivel` não filtra a folha; 17 itens N3 ficam por evento/dia fixo; atrasada sem prazo de acúmulo).
- [ ] **Step 3:** `npm run atualizar:metadados`, depois `npm run build` → sem erro.
- [ ] **Step 4:** Aparência: seguir a skill `padrao-visual` (`node scripts/varredura-visual.mjs --modulo "Linha 360°" --aba cil`) e corrigir só o visual do que for novo.
- [ ] **Step 5:** Rodar `node testes/plataforma/limpeza-cota.cjs`, os `limpeza-*.cjs`, `node testes/plataforma/novidades.cjs`, `node testes/plataforma/metadados.cjs`, depois `npm test` e `npm run test:plataforma` → tudo `ok`; `git diff` não pode mudar nenhum bloco além de `motor/linha`, `motor/portal` (Novidades) e metadados.
- [ ] **Step 6: Commit** `CIL-03: documentação, versão 3.6.0 / plataforma 3.2.105`; `git push`; atualizar o título e o corpo do PR #324 para descrever a implementação.
