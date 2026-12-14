# Linha · módulo Gestão e agregador pelo Drive · plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 3º módulo do Linha (Gestão) com resumo diário da fábrica, alimentado pela plataforma (QR/arquivo) e pelo Drive, com o celular ADM agregando os backups de todos.

**Architecture:** A plataforma monta o pacote `linha-gestao` (7 dias) com as funções do relatório da Administração (`oeePer`, `paradasPeriodo`, `kpisPer`, `allPend`), sem cálculo novo. O lançador guarda os dias numa base local (`linha.gestao`), agrega os backups do Drive quando é ADM e publica `Gestao/` (arquivo por dia + índice). Todo Linha lê `Gestao/` pelo receptor v3 com token de leitura. O módulo `celular/gestao` só mostra.

**Tech Stack:** HTML/JS nativo nos blocos do `Plataforma.html`; Google Apps Script (receptor); testes Node 22 + Playwright 1.63 com receptor simulado.

**Spec:** `docs/superpowers/specs/2026-12-14-linha-gestao-design.md`

## Global Constraints
- Fonte única: blocos do `Plataforma.html`; editar com `node scripts/bloco.mjs <bloco> [arquivo]`; depois `npm run atualizar:metadados`.
- Ausência nunca vira zero ("—"); a Gestão não recalcula OEE nem faz média de taxas.
- Verde/vermelho só com meta; sem meta, sem cor. Sem amarelo.
- Dia guardado só é trocado por `geradoEm` maior.
- 90 dias guardados no aparelho; envio da plataforma com 7 dias.
- Leitura automática: ao abrir e a cada 1 h com internet; botão "Atualizar agora".
- Token de leitura só lista/lê `Gestao/`; token de gravação lista/lê a raiz e `Gestao/`.
- Testes sem internet (pedido externo reprova); dados fictícios.
- Versões: plataforma 3.2.78; Linha (lançador, Operação, Manutenção, Gestão) 2.15.0; entrada em `NOVIDADES`.

## Review Focus
1. Pacote antigo chegando depois de um mais novo (QR repetido, Drive atrasado): o dia guardado não volta atrás. → teste na Task 3.
2. Backup de um técnico com o mesmo registro em dois dias de envio (reenvio, edição): uma cópia só, a mais nova. → teste na Task 4.
3. Receptor sem resposta ou recusando o token: a Gestão mostra o que tem e o aviso, sem apagar nada. → teste na Task 4.
4. Dia sem dado da plataforma mas com apontamentos da equipe (ou o contrário): cartões com "—" e a Equipe preenchida. → teste na Task 5.
5. Celular sem token nenhum (só QR): a Gestão funciona com o pacote recebido e não tenta o Drive. → teste na Task 5.

---

### Task 1: Receptor do Drive v3 (listar e ler, token de leitura)

**Files:**
- Modify: `CELULAR/receptor-drive.gs`
- Test: `testes/unit/receptor-drive.test.mjs` (novo, `node:test`, DriveApp/PropertiesService/ContentService/LockService falsos via `vm`)

**Interfaces:**
- Produces: `POST {token, acao:'listar', sub?}` → `{ok:true, v:3, arquivos:[{nome, em}]}` (em = ISO da modificação); `POST {token, acao:'ler', nome, sub?}` → `{ok:true, nome, conteudo}`; `GET` → `{ok, v:3, pdf:true, sub:true, ler:true}`. Propriedade nova `TOKEN_LEITURA`: só `listar`/`ler` com `sub==='Gestao'`; qualquer outro uso → `{ok:false, erro:'token'}`. Gravação sem `acao` continua igual (só `TOKEN`).

- [ ] Step 1: teste `listar e ler respeitam o token`: com TOKEN lista a raiz e `Gestao`; com TOKEN_LEITURA lista e lê `Gestao` e recebe `erro:'token'` na raiz e ao gravar; `ler` de nome inexistente → `{ok:false, erro:'ausente'}`; `ler` não sobe de pasta (`nome` com `/` ou `..` → `erro:'nome'`).
- [ ] Step 2: rodar `node --test testes/unit/receptor-drive.test.mjs` → FAIL.
- [ ] Step 3: implementar no `.gs` (VERSAO = 3; `subpasta` só lê, sem criar, quando a ação é `listar`/`ler`).
- [ ] Step 4: rodar → PASS; `npm run test:unit` → tudo passa.
- [ ] Step 5: commit.

### Task 2: Plataforma · pacote `linha-gestao` e botão "Enviar a gestão"

**Files:**
- Modify: bloco `motor/portal` (`MT_APP`, `cadApps`, `NOVIDADES`)
- Test: `testes/plataforma/gestao-pacote.cjs` (novo; Administração com o cenário fictício)

**Interfaces:**
- Produces: `MT_APP.pacoteGestao(dias=7)` → `{a:'linha-gestao', v:1, id, linha, geradoEm, ate, dias:[Dia]}`, com `Dia = {dia, oee, oeeMeta, boa, metaOp, scrap, turnos:[{turno, oee, oeeMeta, boa, metaOp, scrap}], paradas:{min, quebras, top:[{motivo, min}]}|null}` (de `oeePer(ex,d,d)` e `paradasPeriodo(ex,d,d)`; campo ausente = `null`) e o retrato do momento `estado = {waste:{per, valor, tipo}|null, os:{abertas, urgentes}|null, acoes:{abertas, atrasadas}|null, plano:{mes, atual, realizado, ritmo}|null}` no pacote (não por dia).
- Botão `#linhaGestao` "Enviar a gestão ao celular (QR)" ao lado de `#linhaDia`, usando `MT_APP.enviarQR(D, MT_APP.pacoteGestao(), 'Enviar a gestão ao celular')`; arquivo `gestao-linha.json`.
- Administração › Backup: campo `#bkAdmL` "Token de leitura (Gestão)"; `bkLer()` passa a devolver `leitura`; o QR privado leva `bk:{url, token, leitura}`.

- [ ] Step 1: teste: `pacoteGestao()` tem 7 dias terminando ontem; dia sem lançamento → `oee:null, boa:null`; OEE do dia = `oeePublicado` da Produção (mesmo número da tela); `estado.acoes.atrasadas` = contagem de `allPend()` atrasadas de Iniciativas; botão abre o QR e o arquivo baixa como `gestao-linha.json`; QR privado leva `leitura`.
- [ ] Step 2: rodar `node testes/plataforma/gestao-pacote.cjs` → FAIL.
- [ ] Step 3: implementar; versão 3.2.78 (`modulo/App`, `package.json`, `package-lock.json`) e `NOVIDADES`.
- [ ] Step 4: `npm run atualizar:metadados`; rodar o teste e `novidades` → PASS.
- [ ] Step 5: commit.

### Task 3: Lançador · base da Gestão e recebimento por QR/arquivo

**Files:**
- Modify: bloco `celular/linha`
- Test: `testes/plataforma/gestao-base.cjs` (novo; Linha de `scripts/celular-site.mjs --arquivo` com cadastro fictício)

**Interfaces:**
- Produces (em `window.VAC_GESTAO`, para o módulo): `dias()` → `[DiaGuardado]` ordenado do mais novo, `DiaGuardado = {dia, geradoEm, plataforma: Dia|null, estado|null, equipe:{mt:[], mm:[], rt:[]}}`; `atualizadoEm()` → ISO|null; `origem()` → `'drive'|'qr'|null`; `atualizar()` → `Promise<{ok, novos, erro?}>`.
- Base: IndexedDB `linha-gestao`, store `dias` (chave `dia`); guarda 90 dias (apaga os mais velhos); `gravarDia(d)` só troca se `geradoEm` for maior.
- Receber: `aplicar` aceita `a:'linha-gestao'` (QR em partes ou arquivo) e grava cada dia (`plataforma`; `estado` só no dia `ate`).

- [ ] Step 1: teste: recebe pacote de 7 dias → 7 dias guardados; recebe o mesmo pacote com `geradoEm` menor → nada muda (Review Focus 1); pacote com 95 dias acumulados → ficam 90; aviso "Gestão: 7 dias recebidos".
- [ ] Step 2: rodar → FAIL.
- [ ] Step 3: implementar.
- [ ] Step 4: rodar → PASS.
- [ ] Step 5: commit.

### Task 4: Lançador · agregador ADM e leitura do Drive

**Files:**
- Modify: bloco `celular/linha`
- Test: `testes/plataforma/gestao-drive.cjs` (novo; receptor simulado em HTTP como em `bk-celular.cjs`, com pasta raiz e `Gestao/` em memória)

**Interfaces:**
- Consumes: Task 1 (ações `listar`/`ler`), Task 3 (`gravarDia`).
- ADM = backup configurado com token de gravação e a chave "Agregador da Gestão" ligada em Configurar (`linha.gestao.adm = '1'`).
- `gesAgregar()`: lista a raiz, lê os `backup-linha-*.json` com `em` maior que o guardado em `linha.gestao.lidos[nome]`, junta `mt`/`mm`/`rt` por `id` em cada dia (o de `geradoEm` maior vence), grava em `equipe`.
- `gesPublicar()`: para cada dia mudado desde `linha.gestao.publicado` (hash por dia), grava `Gestao/AAAA-MM-DD.json` (`{a:'linha-gestao-dia', v:1, ...DiaGuardado}`) e por último `Gestao/indice.json` (`{a:'linha-gestao-indice', v:1, geradoEm, dias:[{dia, h, em}]}`).
- `gesBaixar()` (todos com link e algum token): lê `Gestao/indice.json`, baixa os dias com `h` diferente do guardado, grava pelos mesmos critérios.
- `atualizar()` = ADM: agregar → publicar → baixar; demais: baixar. Automático ao abrir e a cada 1 h com `navigator.onLine`; no máximo 1 em andamento.
- Gestão › Configurar (cliente): link do receptor e token de leitura (`linha.gestao.cfg = {url, leitura}`), preenchidos também pelo QR privado.

- [ ] Step 1: teste: dois backups de técnicos e um de operador na raiz → ADM agrega e publica 3 dias + índice; o mesmo atendimento em dois backups vira 1 (Review Focus 2); cliente com token de leitura baixa os 3 dias; cliente com dia já igual não baixa de novo (conta pedidos); receptor fora do ar ou token recusado → mensagem "Drive: sem conexão" e os dias guardados continuam (Review Focus 3); 3 dias sem publicar → os 3 sobem de uma vez.
- [ ] Step 2: rodar → FAIL.
- [ ] Step 3: implementar.
- [ ] Step 4: rodar → PASS; `bk-celular.cjs` continua PASS.
- [ ] Step 5: commit.

### Task 5: Módulo `celular/gestao` (tela) e montagem do Linha

**Files:**
- Create: bloco `celular/gestao` (via `scripts/bloco.mjs` e registro em `dados/manifesto`/`modulo/core/modules`, se exigido pelo build)
- Modify: bloco `celular/linha` (3º botão `[data-m="ges"]`, sempre ligado), `motor/portal` (`MT_APP.gerarLinha` inclui `ges`), `scripts/celular-site.mjs` (inclui `ges`), `testes/plataforma/linha-modulo.cjs` (aceita `ges`)
- Test: `testes/plataforma/gestao-tela.cjs` (novo), `app-cel-site.cjs` e `app-cel-linha.cjs` ajustados

**Interfaces:**
- Consumes: `window.VAC_GESTAO` (Task 3/4); `window.VAC_LINHA.trocar()` para voltar ao menu.
- Tela inicial (spec): cabeçalho "GESTÃO · <linha> · dados até dd/mm", "Atualizado hh:mm (Drive|QR)", botão "Atualizar agora"; cartões OEE (meta, cor, minigráfico 7 dias), Produção boa × meta, Scrap % (de `scrap ÷ (boa+scrap)`, publicado), Waste (do `estado`), Paradas (min + 1º motivo), OS abertas (urgentes), Ações (atrasadas), Plano do mês; ◀ dia ▶; toque abre o detalhe por turno.
- Aba "Equipe": do dia escolhido, turnos (operador, turno, produção, paradas, scrap) e atendimentos/rotinas (técnico, equipamento, situação), só leitura, nome mostrado como veio do cadastro.
- Sem dados: "Nenhum dado ainda. Receba a gestão pelo QR da plataforma ou configure o Drive."

- [ ] Step 1: teste com dias fictícios: cartões mostram os números do pacote; dia sem plataforma e com equipe → cartões "—" e Equipe preenchida (Review Focus 4); celular sem token → sem pedido ao Drive e tela funcionando com o QR (Review Focus 5); ◀ ▶ trocam o dia; OEE abaixo da meta pinta vermelho, sem meta sem cor; Linha gerado pela Administração e o da página têm os 3 botões; screenshot `testes/saida/gestao-inicio.png`.
- [ ] Step 2: rodar → FAIL.
- [ ] Step 3: implementar; versões Linha 2.15.0 nos 4 blocos e ajustes dos testes que conferem a versão.
- [ ] Step 4: `npm run atualizar:metadados`; `npm run build`; testes do celular (`man-*`, `mt-*`, `app-cel-*`, `bk-*`, `gestao-*`, `test:celular`) → PASS.
- [ ] Step 5: commit.

### Task 6: Docs, suíte completa e PR

**Files:**
- Modify: `CELULAR/LEIAME.md` (seção Gestão: fluxo, tokens, reimplantar o receptor v3), `CLAUDE.md` (mapa: bloco `celular/gestao`), `PENDENCIAS.md`, `scripts/testar-plataforma.mjs` (incluir os testes novos)

- [ ] Step 1: docs.
- [ ] Step 2: `npm run build`, `npm run test:unit`, `npm run test:plataforma` → PASS.
- [ ] Step 3: commit, push e PR em rascunho com a screenshot.
