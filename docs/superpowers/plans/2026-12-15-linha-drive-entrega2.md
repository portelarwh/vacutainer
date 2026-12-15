# Linha · Entrega 2 (envio na hora, resumo da equipe no Drive, 👥 Equipe) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada atendimento, rotina ou turno salvo no celular vai sozinho para o Drive em segundos (um arquivo por item). O receptor junta tudo num resumo por dia, e Indicadores, Passagem de turno e o novo 👥 Equipe leem esse resumo a cada 15 min.

**Architecture:**
- **Receptor v4** (`CELULAR/receptor-drive.gs`): ao receber um POST com `item`, grava o arquivo e, na mesma trava, atualiza `Gestao/equipe/<dia>.json` e `Gestao/equipe/indice.json`.
- **Lançador** (`celular/linha`): `bkItens()` substitui `bkOrdens()`. Envia o que mudou, 3 s depois da última gravação dos módulos.
- **Leitores** (`GD`): baixam o índice da equipe e só os dias com `rev` novo. O ADM deixa de juntar os backups quando o resumo existe.

**Tech Stack:** Google Apps Script (V8), JavaScript ES2022 nos blocos do `Plataforma.html` (`node scripts/bloco.mjs`), Node 22 (`node:test`, `vm`), Playwright 1.63.

**Spec:** `docs/superpowers/specs/2026-12-15-linha-drive-automatico-design.md` › "Entrega 2".

## Global Constraints

- **Versões:** Linha 2.28.0 (4 `VERSAO`) · plataforma 3.2.91 (`VERSION`, `package.json`, `package-lock.json`). Entrada em `NOVIDADES` (a primeira). `npm run atualizar:metadados` depois de mudar blocos.
- **Receptor:** passa a `VERSAO = 4`, e o GET acrescenta `equipe: true`. POST sem `item` grava exatamente como na v3, para o app 2.27.0 continuar funcionando.
- **Arquivos do item:** `item-mm-<id>.json`, `item-rt-<id>.json` e `item-mt-<id>.json`, com o id passado por `bkSlug(id, 40)`. Ficam na pasta da pessoa:
  - `Técnicos/<ID> <Nome>` para `mm` e `rt`;
  - `Operação/<ID> <Nome>` para `mt`.
  - O nome é fixo pelo ID: editar substitui, não duplica.
- **Conteúdo do item:** `{a:'linha-plataforma',v:1,id:'item-<k>-<id>',geradoEm,origem,linha,mt:[],mm:[],rt:[],alteracoes:[],item:{k,id,dia,editadoEm,completo}}`.
  - O pacote do módulo vai sozinho em `P[k]`, com o mesmo formato do Enviar para a plataforma.
  - `editadoEm` vem do pacote (`p.editadoEm || ''`).
- **Incompletos também vão:** atendimento com faltas, turno aberto e rotina não pronta saem com `completo:false`.
- **O que o receptor lê do conteúdo:** o pacote em `P[k][0]` e `completo` em `P.item.completo`. O `item` do POST (`k`, `id`, `dia`, `editadoEm`) decide onde guardar.
- **No resumo do dia:** cada item é o pacote mais `_em` (= editadoEm). Os em andamento ganham `_andamento: true`. Os campos com `_` já são retirados do arquivo do ADM.
- **Troca no resumo:** só quando `editadoEm` do POST ≥ `_em` guardado (comparação de texto ISO). Se a data mudou, o item sai do dia antigo.
- **Leitura:** `TOKEN_LEITURA` lê `Gestao` e `Gestao/equipe`, e nada mais.
- **Tempos:**
  - envio 3 s depois da última gravação;
  - leitura ao abrir, a cada 15 min com o app aberto e em Atualizar;
  - continua a espera mínima de 5 min entre leituras automáticas.
- **Rede de segurança continua:** backup de 30 min e PDFs. `ordem-*.json` deixa de ser enviado (os antigos ficam no Drive).
- **Arquivo do ADM para a plataforma:** só itens sem `_andamento`. Os em andamento são contados na mensagem.
- **Sem receptor v4:** sem `Gestao/equipe/indice.json`, tudo funciona como na 2.27.0 (o ADM junta os backups).
- **Testes sem internet** (`testes/http-local.cjs`). Pessoa comparada pelo ID, nunca pelo nome (CLAUDE.md, contrato 8).

## Review Focus

1. **Atendimento apagado no celular depois de enviado** (Apagar, inclusive em lote): tem de sumir do Equipe e dos Indicadores. O app manda `item:{k,id,apagado:true}` e o receptor tira do dia e põe o arquivo no lixo. Testado nas Tasks 1 e 2.
2. **Hora de início trocada para o dia anterior:** o item sai do dia antigo e entra no novo, sem aparecer em dobro. Testado na Task 1.
3. **Envio que ficou na fila sem sinal e chega depois de uma edição mais nova:** não sobrescreve (editadoEm mais antigo). Testado na Task 1.
4. **Receptor ainda na v3** (o responsável não atualizou o Apps Script): o app continua enviando os arquivos e o ADM continua juntando os backups, sem erro na tela. Testado na Task 3 (o `gestao-drive` segue passando e há uma asserção explícita).
5. **Técnico digitando** (várias gravações seguidas): sai 1 POST por item, 3 s depois da última. Conteúdo igual não é reenviado. Testado na Task 2.

---

### Task 1: Receptor v4 (resumo da equipe)

**Files:**
- Modify: `CELULAR/receptor-drive.gs`
- Create: `testes/receptor-sim.cjs`: o Drive em memória e o `receptor(props)` que hoje estão dentro de `receptor-drive.test.mjs`, exportados com `module.exports = { receptor }`. Acrescente `getFolderById`, que devolve a raiz.
- Modify: `testes/plataforma/receptor-drive.test.mjs`: passa a usar o helper (`createRequire`) e ganha os testes v4.

**Interfaces:**
- Produces:
  - POST `{token, nome, conteudo, sub, item:{k,id,dia,editadoEm}}` → `{ok:true, nome, v:4}`;
  - POST `{token, nome, sub, item:{k,id,apagado:true}}` → `{ok:true, v:4}`;
  - `Gestao/equipe/<dia>.json` = `{a:'linha-equipe-dia',v:1,dia,em,rev,mt:[],mm:[],rt:[]}`;
  - `Gestao/equipe/indice.json` = `{a:'linha-equipe-indice',v:1,em,dias:{<dia>:{rev,em}},itens:{'<k>:<id>':<dia>}}`;
  - GET `v:4, equipe:true`.
  - `rev` é um inteiro que sobe a cada mudança do dia.
- Consumes: `testes/receptor-sim.cjs` também é usado pelos testes de navegador das Tasks 2–4.

- [ ] **Step 1: Escrever os testes v4 em `receptor-drive.test.mjs`** (o mesmo `P`, dados fictícios):
  - `'GET anuncia a versão 4 com resumo da equipe'`: `v === 4`, `equipe === true`.
  - `'item grava o arquivo e entra no resumo do dia'`:
    - POST `item-mm-a1.json` em `Técnicos/9002 João` com `item:{k:'mm',id:'a1',dia:'2026-12-15',editadoEm:'2026-12-15T10:00:00Z'}` e `conteudo` com `mm:[{id:'a1',tec:'João',tecId:'9002'}]` e `item.completo:false`;
    - ler `Gestao/equipe/2026-12-15.json`: `mm[0].id === 'a1'`, `mm[0]._andamento === true`, `rev === 1`;
    - o índice tem `itens['mm:a1'] === '2026-12-15'`.
  - `'edição substitui pelo id, sem duplicar'`: 2º POST com `editadoEm` mais novo → `mm.length === 1`, `rev === 2`, conteúdo novo.
  - `'editadoEm mais antigo não sobrescreve'`: POST com `editadoEm` anterior → o conteúdo continua o mais novo e o `rev` não muda. O arquivo `item-*.json` também não é trocado.
  - `'troca de dia tira o item do dia antigo'`: mesmo id com `dia:'2026-12-14'` → some de `2026-12-15.json` e aparece em `2026-12-14.json`; o índice aponta `2026-12-14`.
  - `'apagado tira do resumo e põe o arquivo no lixo'`: `{item:{k:'mm',id:'a1',apagado:true},nome:'item-mm-a1.json',sub:'Técnicos/9002 João'}` → o dia fica sem `a1`, o índice fica sem a chave e o arquivo tem `lixo === true`.
  - `'token de leitura lê Gestao/equipe e mais nada'`:
    - `listar` e `ler` com `sub:'Gestao/equipe'` funcionam;
    - `sub:'Técnicos/9002 João'` responde `erro:'token'`;
    - POST de item com o token de leitura responde `erro:'token'`.
  - `'POST sem item segue como na v3'`: grava o arquivo e não cria a pasta `Gestao`.
- [ ] **Step 2: Rodar.** `node --test testes/plataforma/receptor-drive.test.mjs`. Expected: os testes v4 FALHAM e os v3 PASSAM.
- [ ] **Step 3: Implementar no receptor**, depois da gravação do arquivo e dentro do `trava.waitLock` que já existe.
  - Funções `equipe(raiz, d)` e `apagar(raiz, d)`:
    - leem e gravam os JSON pela `subpasta(raiz, 'Gestao/equipe')` (cria se faltar);
    - JSON inválido conta como vazio.
  - `apagado` não exige `conteudo`.
  - Validação: `k ∈ {mm, rt, mt}`, `dia` no formato `AAAA-MM-DD`, `id` não vazio. Fora disso → `erro:'item'`, sem gravar nada.
  - O arquivo do item só é substituído quando o `editadoEm` é ≥ ao guardado. Se for mais antigo, responde `{ok:true, antigo:true}`.
  - Atualize o cabeçalho com "Versão 4".
- [ ] **Step 4: Rodar.** `npm run test:unit`. Expected: PASS (todos).
- [ ] **Step 5: Commit** `Receptor v4: resumo da equipe por dia em Gestao/equipe`.

### Task 2: Envio na hora (`bkItens`)

**Files:**
- Modify (blocos):
  - `celular/linha`: `bkItens`, `VAC_LINHA_BK.itens`; sai `bkOrdens`;
  - `celular/manutencao`: chama em `salvar()` e `rotSalvar`;
  - `celular/meu-turno`: chama em `salvarT`.
- Create: `testes/plataforma/item-envio.cjs` (registrar em `scripts/testar-plataforma.mjs` depois de `bk-auto`).
- Modify: `testes/plataforma/bk-auto.cjs`: as asserções de `ordem-` passam a `item-mm-`, e `linha.bk.ordens` vira `linha.bk.itens`.

**Interfaces:**
- Consumes: protocolo da Task 1.
- Produces:
  - `window.VAC_LINHA_BK.itens()`: agenda `bkItens()` para 3000 ms depois da última chamada (debounce);
  - `localStorage['linha.bk.itens']` = `{'<k>:<id>': {h, nome, sub}}`;
  - `bkTick` chama `bkItens` no lugar de `bkOrdens`.

- [ ] **Step 1: Escrever `item-envio.cjs`.** Pixel 7, `--arquivo` do `celular-site.mjs`. O receptor é o `testes/receptor-sim.cjs` servido por `ctx.route` (POST → `post(JSON)`, GET → `get()`). Backup configurado na semente.
  - E1: abrir a Manutenção, criar um atendimento só com equipamento (incompleto) e Salvar.
    - Em ≤ 6 s existe `Técnicos/<ID> <nome>/item-mm-<id>.json`;
    - o resumo do dia tem o item com `_andamento:true`.
  - E2: digitar a ação em 3 gravações seguidas. Sai 1 POST novo, só depois do último Salvar (contar os POSTs com `item`).
  - E3: Salvar de novo sem mudar nada. Nenhum POST novo.
  - E4: completar o atendimento. O mesmo nome de arquivo e, no resumo, sem `_andamento`.
  - E5: sem sinal (`context.setOffline(true)`), editar e Salvar: nenhum POST. Ao voltar o sinal (evento `online`), o POST sai.
  - E6: apagar o atendimento (lote, deixar o Desfazer expirar). Sai o POST `apagado` e o resumo fica sem o item.
  - E7: Operação: abrir o turno e lançar 1 hora. `Operação/<ID> <nome>/item-mt-<id>.json` com `completo:false`.
  - E8: Rotina: 1 linha. `item-rt-<id>.json`.
  - Nenhum `ordem-*.json` é enviado. Nenhum erro de JS.
- [ ] **Step 2: Rodar.** `node testes/plataforma/item-envio.cjs`. Expected: FAIL em E1 (sem arquivo `item-`).
- [ ] **Step 3: Implementar `bkItens()` no lançador**, no lugar de `bkOrdens`. Ela percorre:
  - `mm.atend` (`MM.pacote`, completo = `!envIncompleto(a)`, dia `diaAt(a)`);
  - `mm.rotinas` (`MM.pacoteRotina`, completo = `MM.rotPronta(r, hoje)`, dia `r.data`);
  - `mt.turnos` (`pacMT`, completo = `!!t.fechado`, dia `t.data`).
  - **Janela:** só itens dos últimos 7 dias (mesmo `de` do `bkConteudo`).
  - **Hash:** `bkHash(url + JSON.stringify(item))`, como hoje.
  - **Apagados:** chave do mapa cujo id não existe mais em nenhuma lista → POST `apagado`.
  - **Rodada:** no máximo 40 POSTs; no primeiro erro, para (`BKO.erro`). O mapa só é marcado depois do `ok`.
  - **Receptor sem subpasta** (`!cap.sub`): não envia.
  - **Nome da pasta:** igual ao `bkOrdens` (`tecId` + nome; `bkSubDe` para mt).
  - Nos módulos: `const bkItens=()=>{try{window.VAC_LINHA_BK&&window.VAC_LINHA_BK.itens&&window.VAC_LINHA_BK.itens()}catch(e){}}`, chamado onde hoje está `pdfAutoAgendar()` depois de uma gravação ok.
- [ ] **Step 4: Rodar.** `item-envio`, `bk-auto`, `bk-celular`, `man-celular`, `mt-celular`, `man-lote`, `man-duracao`. Expected: PASS.
- [ ] **Step 5: Commit** `Linha: cada item salvo vai na hora para o Drive (item-<k>-<id>.json)`.

### Task 3: Leitura do resumo (Indicadores, Passagem, ADM)

**Files:**
- Modify (blocos): `celular/linha` (`GD`, `GES`, `VAC_GESTAO.consolidado`), `celular/gestao` (texto do arquivo do ADM).
- Create: `testes/plataforma/equipe-resumo.cjs` (registrar depois de `gestao-arquivo`).

**Interfaces:**
- Consumes:
  - Task 1 (`Gestao/equipe/indice.json` e `<dia>.json`);
  - Task 2 (celular A gera itens).
- Produces:
  - `GES.trocarEquipe(dia, equipe, em) → Promise<boolean>`: troca a equipe do dia sem comparar datas (a fonte é o receptor);
  - `GD.baixarEquipe(tok) → Promise<{existe:boolean, novos:number}>`, que guarda os revs em `linha.gestao.eqrev`;
  - `GD.resumo: boolean`;
  - `consolidado(n)` passa a devolver também `andamento: number`.

- [ ] **Step 1: Escrever `equipe-resumo.cjs`** (2 contextos e o mesmo receptor-sim):
  - R1: A (técnico 9002) salva um atendimento. B (técnico 9003, só o token de leitura) clica em Atualizar nos Indicadores › Equipe e vê o item de A em 1 atualização.
  - R2: A edita. B atualiza e vê o texto novo, e só os dias com `rev` novo são lidos (conte os `ler` de `Gestao/equipe/*.json`).
  - R3: o ADM (semente com `linha.gestao.adm` e `adms`):
    - não lê nenhum `backup-linha-*.json` (o `agregar` não roda);
    - o `Gestao/<dia>.json` publicado não tem `equipe`;
    - o arquivo para a plataforma tem só os completos, e a mensagem diz "1 em andamento ficou de fora".
  - R4: receptor sem `indice` de equipe (não mande POST com `item`; use backups como no `gestao-drive`): `baixarEquipe` → `existe:false`, e o ADM junta os backups como antes.
  - R5: `GD.ligar` com `page.clock`: a 2ª leitura automática acontece aos 15 min, não antes.
- [ ] **Step 2: Rodar.** Expected: FAIL em R1.
- [ ] **Step 3: Implementar.**
  - **`atualizar()`:** chama `baixarEquipe` antes de `baixar`. Com `existe`, `this.resumo = true`. O ADM pula o `agregar`.
  - **`baixar()`:** com `resumo`, ignora `equipe` e `equipeEm` dos `Gestao/<dia>.json`.
  - **`publicar()`:** com `resumo`, publica o dia sem `equipe`, e o hash usa `[plataforma, estado]`.
  - **`ligar()`:** intervalo `15*60e3`.
  - **`usa()`:** também é verdadeiro quando há `mm.tecId` ou `mm.tec` (técnico usa a Manutenção).
  - **`consolidado`:** pula `x._andamento` e conta em `andamento`. A tela do ADM acrescenta "· N em andamento ficou/ficaram de fora" quando `andamento > 0`.
- [ ] **Step 4: Rodar.** `equipe-resumo` e todos os `gestao-*`, `man-passagem`, `app-cel-padrao`. Expected: PASS.
- [ ] **Step 5: Commit** `Linha: Indicadores e ADM leem o resumo da equipe do Drive a cada 15 min`.

### Task 4: 👥 Equipe na Manutenção e "em andamento" nas telas

**Files:**
- Modify (blocos):
  - `celular/manutencao`: botão `#eqBt` na tela inicial, rota `equipe`, `vEquipe()`, `ligEquipe()`; a ficha reusa `ptFicha`;
  - `celular/gestao`: selo "em andamento" em `item()`, e `mm` com em andamento primeiro.
- Create: `testes/plataforma/man-equipe.cjs` (registrar depois de `man-passagem`).

**Interfaces:**
- Consumes: `window.VAC_GESTAO.dias()`, `.atualizar()`, `.atualizadoEm()`; o `_andamento` da Task 1.
- Produces: rota `ir('equipe')`. Estado `EQD = { dia: 'AAAA-MM-DD' }`, padrão hoje.

- [ ] **Step 1: Escrever `man-equipe.cjs`.** Dias semeados por `VAC_GESTAO._gravar`: o técnico 9002 abre a Manutenção, com itens dele e do 9003.
  - Q1: `#eqBt` ("👥 Equipe") aparece na tela inicial só dentro do Linha.
  - Q2: a tela mostra hoje, com o atendimento do 9003 em andamento primeiro (selo "em andamento"), depois rotinas e turnos. Os do 9002 não aparecem (comparação por ID).
  - Q3: ◀ vai para ontem e ▶ volta. Não passa de hoje.
  - Q4: tocar no item abre a ficha só leitura com "Em andamento".
  - Q5: sem dados no dia → "Nada da equipe neste dia. Atualizado às HH:MM." Sem nenhum dia → "Ainda sem dados da equipe. Toque em Atualizar."
  - Q6: Atualizar chama `VAC_GESTAO.atualizar` e redesenha.
  - Q7: Indicadores › Equipe mostra o selo "em andamento".
  - Voltar do Android volta à tela inicial. Nenhum erro de JS.
- [ ] **Step 2: Rodar.** Expected: FAIL em Q1.
- [ ] **Step 3: Implementar.**
  - **Botão:** linha `g2` nova abaixo de "+ Novo atendimento", com `👥 Equipe`. Só com `window.VAC_GESTAO`.
  - **Topo:** "Equipe" e ◀ dia ▶.
  - **Lista:** o mesmo `.it` da passagem de turno.
  - **Ficha:** `PTD = dias` antes de `ptFicha`. `ptFicha` e a passagem de turno mostram "Em andamento" quando `x._andamento`.
- [ ] **Step 4: Rodar.** `man-equipe`, `man-passagem`, `gestao-tela`, `linha-voltar`, `man-celular`. Expected: PASS.
- [ ] **Step 5: Commit** `Manutenção: botão Equipe com o dia da equipe (só leitura)`.

### Task 5: Versão, Novidades, documentação e regressão

**Files:** `Plataforma.html` (`VERSAO` 2.28.0 ×4, `VERSION` 3.2.91, `NOVIDADES`), `package.json`, `package-lock.json`, `testes/plataforma/mt-apagar.cjs` (`/versão 2\.28\.0/`), `CELULAR/LEIAME.md`, `PENDENCIAS.md`.

- [ ] **Step 1: Novidades 3.2.91:**
  - "nova · Linha 2.28.0: cada atendimento, rotina ou turno salvo vai na hora para a pasta da pessoa no Drive (em andamento também, marcado).";
  - "nova · Manutenção: botão 👥 Equipe com o que os colegas fizeram no dia.";
  - "melhoria · Indicadores e Passagem de turno atualizam a cada 15 min pelo resumo do Drive (receptor v4)."
- [ ] **Step 2: LEIAME:** seção "Envio na hora e Equipe (Linha 2.28.0 · receptor v4)". Inclui:
  - os arquivos `item-*` e a pasta `Gestao/equipe`;
  - o tempo de ponta a ponta (Salvar → ~5–15 s no Drive → até 15 min nos outros celulares; na hora com Atualizar);
  - passo do responsável: colar o `receptor-drive.gs` v4 no Apps Script › Implantar › Gerenciar implantações › editar a **existente** › Nova versão (mesmo link);
  - sem v4, tudo funciona como na 2.27.0.
  - PENDENCIAS: a linha LINHA-GESTAO cita a 2.28.0 e o passo do receptor v4.
- [ ] **Step 3:** `npm run atualizar:metadados`. Depois `npm run test:unit` e os testes `novidades`, `metadados`, `arquivo-unico`, `mt-apagar`, `app-cel-*`, `bk-*`, `gestao-*`, `man-*`, `mt-*`, `item-envio`, `equipe-resumo`. Expected: PASS.
- [ ] **Step 4: Commit**, push e PR rascunho.

## Depois do merge (responsável)

1. Apps Script: colar o `CELULAR/receptor-drive.gs` v4 e atualizar a implantação existente (o link não muda).
2. Celular de teste: salvar um atendimento. Em segundos, `Técnicos/<ID> <nome>/item-mm-….json` e `Gestao/equipe/<dia>.json` aparecem no Drive.
3. Outro celular: Manutenção › 👥 Equipe › Atualizar mostra o atendimento.
