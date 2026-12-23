# Avisos do Linha (entrega 4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o técnico é lembrado de finalizar os atendimentos do turno, primeiro dentro do app e depois com o app fechado; a liderança recebe os avisos do checklist.

**Architecture:** as regras ficam num bloco puro, `celular/avisos-regras`, usado igual pelo celular e pelo receptor (cópia conferida por teste). O aviso dentro do app usa só o que está no celular. O externo sai do receptor v8, por uma fila com chave única e um acionador de 10 min. O push vai sem conteúdo; o service worker monta o texto.

**Tech Stack:** JavaScript ES2022, Apps Script (V8, BigInt), Service Worker, Push API, IndexedDB, Playwright 1.63.0.

**Spec:** `docs/superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md`, seções 5 a 8.

**Parte de:** o checklist por turno já junto (receptor v7, `celular/turno-regras`, `celular/checklist-turno`, `VAC_LINHA_TURNO`, `Checklist/cadastro.json`). As tarefas 1 a 3 não dependem dele.

## Global Constraints

- `Plataforma.html` é a única fonte; editar por `scripts/bloco.mjs` e depois `npm run atualizar:metadados`. Bloco novo: `<textarea data-vac-source="celular/…" spellcheck="false">`, com `&` escapado.
- Sem mudar fórmula, situação, tempos, `atualizadoEm`, `schemaVersion`, `abertoMM`, `MM.faltas`, `MM.pacote`, `MM.rotPronta` nem as ações atuais do receptor.
- Pessoa sempre pelo ID. Sem `tecId`, sem aviso externo. Ausência nunca vira zero nem aparece como "0".
- Horas das regras são locais, em texto `AAAA-MM-DDTHH:MM`. No receptor, a hora local vem do `fuso` do pacote, nunca do fuso do projeto.
- Nada com pessoa, ID ou inscrição em `Gestao/`: o token de leitura está na página pública. Tudo dos avisos fica em `Checklist/`.
- Chave privada só nas propriedades do script. Nenhuma chave em arquivo, teste ou log. Endereço de inscrição não aparece em log nem em resposta.
- App antigo ignora campo novo; app novo com receptor v4 a v7 funciona sem o externo e diz o motivo.
- O menu do Linha cabe sem rolagem (LINHA-INICIO): nenhum cartão novo nele.
- Textos em português, curtos, sem travessão. Alvo de toque 44 px. Largura 390 sem rolagem lateral.
- `motor/portal` tem outro chat ativo: mudança num trecho só, em commit próprio. Versão e Novidades só na junção.
- Máquina dividida: 1 processo de teste por vez.

## O que a apuração mostrou (base do plano)

Nomes de função, porque as linhas mudam. Lido na árvore do checklist por turno.

| Pergunta | Resposta |
|---|---|
| "N para fechar" | `celular/linha`, `abertoMM`: `sit==='pendente'` ou (`ini` e sem `fim`). Conta o aparelho inteiro, de todos os dias e técnicos. **Não** conta atendimento com fim e dado faltando |
| Dado faltando | `MM.faltas` (contrato em `celular/manutencao`); no menu, `envIncompleto` |
| Lista atual | `pendencias()` na Manutenção: Completar (em andamento), Retomar (pendente), Abrir (ponto a corrigir) |
| Rotina fechada | `fechada:true` em `mm.rotinas`, no botão Fechar rotina. Uma por técnico e por data do calendário (`rotAchar`, `hojeIso`). Rotina de ontem vai ao Drive como `completo:true` mesmo sem fechar (`rotPronta`): usar `fechada`, nunca `_andamento` |
| Atendimento aberto chega ao Drive? | Sim. `bkItens`, 3 s depois da gravação, com `item.completo:false`, para os últimos 7 dias; exige backup ligado, sinal e app aberto. Rotina sem atividade não vai |
| Onde fica | `Gestao/equipe/<dia>.json`, listas `mt`, `mm`, `rt`, com o pacote inteiro (`sit`, `ini`, `fim`, `tecId`) mais `_em` e `_andamento` |
| Turno da pessoa | `usuarios[].turno` → `gente[].t` (`linha.gente`), `pessoas[].t` (`mm.cfg`) e `Checklist/cadastro.json` (sem nome) |
| Horário | `turnos[].vigencias[]` → `mt.cfg.jornadas` `{c,i,f,de,ate,dias}`. **Sai sem turno não produtivo** (`naoProdutivo`) e não vai se o pacote da Operação for nulo |
| Virada da meia-noite | `jornada` e `turnoAgora`, no trecho `TURNO_VIRADA` de `celular/checklist-turno` |
| Service worker | Gerado em `scripts/celular-site.mjs`: guarda a página e funciona sem rede. Não tem `push` nem `notificationclick`. O arquivo `Linha.html` avulso não tem service worker |
| Passagem de turno | Manutenção, `ptSel` e `ptCarregar`; o título na tela é "Últimos atendimentos da equipe · 24 h". Lê `VAC_GESTAO.dias()`, tira os do próprio técnico pelo ID e corta por início nas últimas 24 h |
| Permissões do receptor | Usa `DriveApp`, `LockService`, `CacheService` e propriedades. `UrlFetchApp` e `ScriptApp` são permissões novas. O repositório não tem manifesto do Apps Script |

## Fatos externos

| Fato | Fonte |
|---|---|
| Push sem conteúdo é aceito; `Content-Encoding` dispensado; `TTL` positivo obrigatório; `Topic` até 32 letras; JWT com `sub` em URL ou `mailto:` e no máximo 1 dia; não renovar o JWT mais de 1 vez por hora; iOS 16.4 com app na Tela de Início; pedido de permissão só com toque | Apple, "Sending web push notifications in web apps and browsers" (lida) |
| Safari não aceita push invisível: sem notificação imediata, tira a permissão do site | a mesma página da Apple (lida) |
| Chrome e Edge recusam a inscrição sem `userVisibleOnly:true` | MDN, `PushManager.subscribe` (lida no repositório da MDN) |
| Sem notificação ao fim do `waitUntil`, o Chrome mostra "This site has been updated in the background." | web.dev, "Push events" (só o resumo da busca) |
| Cotas por dia: acionadores 90 min em conta pessoal e 6 h no Workspace; 20 mil e 100 mil chamadas externas | Google, "Quotas for Google Services" (só o resumo da busca) |

**Prova local do service worker (23/12/2026, Chromium com `channel:'chromium'`):** push vazio, com `ServiceWorker.deliverPushMessage`, mostrou a notificação nos três casos: consulta certa, erro 500 e sem resposta (limite de tempo). O `chromium_headless_shell` nega a permissão de notificação: o teste precisa do Chromium completo.

## Decisões sobre pontos que o desenho deixou abertos

- **Contagem (A):** três grupos: `fechar` (igual a `abertoMM`, restrito à pessoa e ao turno), `falta` (tem fim e `MM.faltas` não vazio) e `rotina`.
- **"Continua" fora do atendimento (B):** mapa `mm.continua`. Gravar no atendimento mudaria `atualizadoEm` e `enviado`, e a plataforma mostraria alteração.
- **Contato (C):** o celular diz ao receptor se ainda tem item para enviar. Sem contato no turno, nada sai: evita avisar quem está de folga.
- **Perder ou repetir (D):** a fila marca `tentando` antes do envio. Queda no meio perde o aviso.
- **Chave por aparelho (E):** `avisoNovos` usa a chave da inscrição, não o token.
- **JWT guardado (F):** um por serviço, 5 h no `CacheService`. São poucas assinaturas por dia; o tempo de cálculo não pesa.
- **Números do celular vencem os do receptor (G):** o service worker lê o resumo que o app gravou no IndexedDB.

## Review Focus

- 05:30 no 3º turno: o lembrete é do dia anterior, conta as duas rotinas da noite e não repete depois da meia-noite.
- O técnico marca "Continua", o item é reenviado e o pacote para a plataforma sai idêntico, byte a byte.
- O receptor vê zero aberto, mas o celular disse que tem item na fila: texto genérico, nunca "0".
- Dois acionadores ao mesmo tempo, ou queda entre marcar e enviar: no máximo um aviso por chave.
- O responsável cola o v8 e publica sem aceitar as permissões: o guia impede essa ordem.
- A consulta do service worker falha, demora ou devolve lixo: há sempre uma notificação.
- O toque no aviso com `?av=man` não prende o app no módulo ao voltar ao menu.

---

## Parte A · dentro do app (sem passo do responsável)

### Task 1: regras puras (`celular/avisos-regras`)

**Files:** Create bloco `celular/avisos-regras` em `Plataforma.html`; `testes/plataforma/avisos-regras.test.mjs`. Modify `scripts/celular-site.mjs`, `celular/linha` (marcador `/*AVREGRAS*/null/*AVREGRAS*/` e `window.VAC_AVISOS_REGRAS`), `motor/portal` (só o mesmo marcador em `gerarLinha`).

**Interfaces:**
- Produces `contratoAvisos() → {VERSAO:1, PADRAO, janela, abertos, horarios, decide, texto}`. Sem relógio, rede ou tela. `JLO` = hora local em texto.
- `PADRAO = {man:{on:true,antes:true,depois:true,antesMin:30,depoisMin:60}, chkEnviado:{on:true}, chkConcluido:{on:true}, chkPrazo:{on:true}, turnoFechado:{on:true}, aberto12h:{on:false}, versao:{on:false}}`.
- `janela({jornadas, turno, agora}) → {dia, turno, ini, fim, prox} | null`: o turno mais recente da pessoa com `ini - 120 min <= agora`, procurado até 7 dias para trás; `prox` é o início seguinte ou `''`. `fim <= ini` no relógio soma 1 dia.
- Item neutro: `{k:'mm'|'rt', id, tecId, ini, fim, sit, falta:boolean, d, fechada, criadaEm, motivoPend, continua:{dia,turno,motivo,txt}|null}`.
- `abertos({itens, porId, janela}) → {fechar:[id], falta:[id], rotina:[id], continua:[id], motivo:[id], antes:[id]}`. `motivo` = pendente com `motivoPend` válido (`peca`, `parada`, `terceiro`, `outro`): não avisa. Com `janela` nula, os outros abertos ficam em `fechar`, `falta` e `rotina`, e `antes` vazio.
- `horarios(janela, man) → [{h:'antes',de,ate},{h:'depois',de,ate}]`: `antes` vale de `fim-antesMin` até `fim`; `depois`, de `fim+depoisMin` por 30 min. Só os ligados (`antes`, `depois`); em `decide`, horário desligado dá `motivo:'desligado'` sem afetar o outro.
- `decide({janela, man, agora, abertos, contato:{em,fila}|null, enviados:[h]}) → {h, enviar, generico, motivo}`; `motivo`: `desligado, sem-turno, fora-de-hora, ja-enviado, nada-aberto, sem-contato, aberto, fila`.
- `texto(ev, dados) → {titulo, corpo}`; `dados` nulo dá o genérico.

- [ ] Teste vermelho, com jornadas T1 06:00 a 14:30, T2 14:30 a 23:00 e T3 23:00 a 06:00 (segunda a sexta):

```js
const T3 = { jornadas: J, turno: 'T3' };
assert.deepEqual(R.janela({ ...T3, agora: '2026-12-24T05:30' }), { dia: '2026-12-23', turno: 'T3', ini: '2026-12-23T23:00', fim: '2026-12-24T06:00', prox: '2026-12-24T23:00' });
assert.equal(R.janela({ jornadas: J, turno: '', agora: '2026-12-24T05:30' }), null);
assert.equal(R.janela({ ...T3, agora: '2026-12-24T21:30' }).dia, '2026-12-24');      // folga de 2 h
const D = (agora, o) => R.decide({ janela: R.janela({ ...T3, agora }), man: R.PADRAO.man, agora, abertos: vazio, contato: null, enviados: [], ...o });
assert.equal(D('2026-12-24T05:29', { abertos: um }).motivo, 'fora-de-hora');
assert.deepEqual(D('2026-12-24T05:30', { abertos: um }), { h: 'antes', enviar: true, generico: false, motivo: 'aberto' });
assert.equal(D('2026-12-24T05:40', { abertos: um, enviados: ['antes'] }).enviar, false);
assert.equal(D('2026-12-24T07:00', { abertos: um, enviados: ['antes'] }).h, 'depois');
assert.equal(D('2026-12-24T07:31', { abertos: um }).enviar, false);
assert.equal(D('2026-12-24T05:30', { contato: { em: '2026-12-24T05:10', fila: 0 } }).motivo, 'nada-aberto');
assert.deepEqual(D('2026-12-24T05:30', { contato: { em: '2026-12-24T05:10', fila: 2 } }), { h: 'antes', enviar: true, generico: true, motivo: 'fila' });
assert.equal(D('2026-12-24T05:30', { contato: { em: '2026-12-23T14:00', fila: 2 } }).motivo, 'sem-contato');  // contato de antes do turno
```

- [ ] Casos de `abertos`: pendente completo entra em `fechar`; fim com falta entra em `falta`; item de outro `tecId` fora; `tecId` vazio fora; início em 23/12 22:10 é do T3 do dia 23; início em 23/12 05:00 vai para `antes`; `continua` do mesmo dia e turno sai dos três grupos, e de outro turno não vale; rotina de 24/12 criada às 01:00 entra, criada às 06:10 não; rotina sem fechar com `_andamento` ausente entra; pendente com motivo vai para `motivo`; pendente sem motivo (vazio, espaços, código desconhecido) e em andamento com motivo ficam em `fechar`.
- [ ] Casos de `texto`: singular e plural; grupo zerado não aparece; `dados` nulo ou todo zerado dá "Confira os atendimentos do turno no Linha."; nenhum texto casa com `/\b0\b/`.
- [ ] Teste de paridade: para `T1`, `T2` e `T3` em 14 dias, de 10 em 10 min, dentro do turno, `janela(...).dia` é igual ao `data` de `turnoAgora` do trecho `TURNO_VIRADA`.
- [ ] Implementar. `node --test testes/plataforma/avisos-regras.test.mjs`; `npm run -s build`. Commit.

### Task 2: lista do que falta e "Continua no próximo turno"

**Files:** Modify `celular/manutencao`, `celular/linha` (`bkItensLista`). Create `testes/plataforma/avisos-man-lista.cjs`; registrar em `scripts/testar-plataforma.mjs`.

**Interfaces:**
- Consumes `VAC_AVISOS_REGRAS`; pessoa = `linha.eu` ou `mm.tecId`; turno = `linha.gente` ou `mm.cfg.pessoas`; jornadas = `linha.avisos.jornadas` ou `mt.cfg.jornadas`; regras = `linha.avisos.ev.man` ou `PADRAO.man`.
- Produces `localStorage['mm.continua'] = {[atId]:{dia,turno,motivo:'peca'|'parada'|'terceiro'|'turno'|'outro',txt,porId,em}}`; some 7 dias depois de `em`.
- Produces rota `#falta` e `window.VAC_MAN_AVISO = {resumo() → {janela, grupos, dados:{fechar,falta,rotina}}, abrir()}`.
- Em `bkItensLista`: `p._continua` no `mm` marcado e `p._criadaEm` (JLO) no `rt`, só no item da equipe. `bkConteudo` e o Enviar não mudam.

- [ ] Teste vermelho em 390x844, relógio em 2026-12-14 14:05 e turno T1: card "Turno termina às 14:30" com "2 para fechar · 1 com dado faltando · rotina aberta"; toque abre `#falta`; cada item tem Completar ou Retomar e abre `#at/<id>`; rotina abre a tela dela; "De turnos anteriores" em grupo próprio; Voltar retorna ao Início.
- [ ] Às 13:50 não há card. Às 15:35 há, com "Turno terminou às 14:30". Sem turno no cadastro, a lista existe e o card não cita horário. Sem nada aberto, não há card.
- [ ] Continua: exige motivo; com Outro, exige texto; 61 letras não entram; o item sai da contagem, aparece em "Continua no próximo turno" com Desfazer, e o menu ainda diz "2 para fechar".
- [ ] Pendente com motivo registrado: fora da contagem, em grupo próprio com o motivo, sem botão Continua, e visível na Passagem de turno; sem o card, o Início mostra "N continua no próximo turno · ver", sem cor de alerta, que abre `#falta`; o atendimento não muda. Pendente sem motivo conta.
- [ ] Prova de não interferência: guardar antes e depois da marcação o texto de `mm.atend` e de `MM.pacote(a)`; `assert.equal(depois, antes)` nos dois. O item enviado ao receptor simulado muda só por `_continua`, com o mesmo `editadoEm`, e o receptor responde sem `antigo`.
- [ ] Duas abas: marcar em uma não apaga a marca da outra (reler `mm.continua` antes de gravar).
- [ ] Implementar. Rodar `avisos-man-lista`, `linha-abertas`, `man-fluxo`, `man-celular`, `bk-celular`. Commit.

### Task 3: lembrete na hora, Passagem de turno e resumo da liderança

**Files:** Modify `celular/linha` (relógio e texto do botão Manutenção), `celular/manutencao` (`ptSel`, `ptItens`, `ptFicha`), `celular/gestao` (aba Equipe). Create `testes/plataforma/avisos-man-app.cjs`; registrar.

**Interfaces:**
- Produces `AVISO` em `celular/linha`: relógio próprio na janela, de 60 s, que não depende de `bkAtivo()`; `AVISO.resumo()`; `localStorage['linha.av.vistos'] = {[porId|dia|turno|h]:em}` para lembrar uma vez por pessoa e horário (o `porId` primeiro: dois técnicos do mesmo turno no mesmo celular recebem cada um o seu). Com a lista aberta, a faixa não aparece por cima dela.
- O relógio também atualiza o resumo no IndexedDB `linha-avisos`, loja `local`, registro `man`: `{porId, dia, turno, ini, fim, fechar, falta, rotina, em}`. É o que a Task 8 lê.

- [ ] Teste vermelho: com o app aberto em qualquer módulo, às 14:00 aparece uma faixa com o texto e "Ver lista"; com campo em foco ela espera e não rouba o foco; não reaparece ao recarregar; às 15:30 aparece a segunda, só se ainda houver algo aberto; fechado tudo às 15:00, nada às 15:30.
- [ ] Menu: o botão Manutenção mostra "2 para fechar · turno até 14:30" entre 14:00 e 14:30; `linha-inicio` continua verde.
- [ ] Passagem: colega vê o selo "continua" e o motivo; item iniciado há 30 h e marcado há 2 h aparece; marcado há 25 h não; sem marca, a regra atual de 24 h não muda; texto do motivo escapado.
- [ ] Liderança: Indicadores › Equipe mostra "Ficou aberto no turno", por dia e turno do técnico, com atendimentos, rotina e continua; técnico sem turno fica em "Sem turno no cadastro"; dia sem dado diz "Sem dados da equipe", nunca 0.
- [ ] `consolidado()` (arquivo para a plataforma) sai sem `_continua`.
- [ ] Correções do parecer (23/12/2026), em `avisos-man-juiz.cjs`: faixa refeita a cada batida, ao gravar, ao trocar de pessoa e ao voltar ao app; no fluxo da tela, fora com campo em foco e no Início da Manutenção com card; menu sem rolagem no pior caso em 360x640; sem jornada no celular, texto próprio e Continua funciona; liderança pelo dia e turno da marca e nunca "Nada aberto" com item aberto; homônimos com ID; rotina sem ID em grupo próprio; Voltar fecha só a folha; marca com data futura expira; aviso dos 7 dias; marca de outro técnico não vale nem vai ao Drive; perfil sem Manutenção não vê a faixa.
- [ ] Dono pelo mesmo ID (`linha.eu`, depois `mm.tecId`) em card, lista, faixa, Continua, IndexedDB, Rotina, Histórico, Passagem e liderança, com cadastro que tem técnicos e uma pessoa de fora dele com itens próprios.
- [ ] Re-revisão (23/12/2026): dono da Rotina com ou sem item no dia; nome escolhido por quem está fora da lista só para o dia; faixa entre duas pessoas do mesmo turno; faixa só conta como vista na tela; menu com nome comprido; registros antigos no aparelho sem regravar nada ao abrir.
- [ ] Menores da aprovação (23/12/2026): nome por dia ao voltar a um dia lançado; soltar com a página oculta; atendimento com nome e sem ID; faixa fechada conta como vista; testes do toque cancelado e do dono em só concluir.
- [ ] Módulo aberto só para concluir: "Continua" só no que é da própria pessoa, sem atribuir dono nem mexer no registro.
- [ ] Implementar. Rodar `avisos-man-app`, `linha-inicio`, `linha-abertas`, `gestao-adm`, `celular-perfis`. Commit.

## Parte B · configuração

### Task 4: painel na Administração e pacote

**Files:** Modify `motor/portal` (um trecho novo em `MT_APP` e um card em `cadApps`, depois de "Salvar avisos"); `celular/linha` (`PERF.guardar` e transmissão do cadastro). Create `testes/plataforma/avisos-adm.cjs`; registrar. Commit só de `motor/portal` separado do resto.

**Interfaces:**
- Cadastro: `parametros.celular.avisos = {man:{on,antes,depois,antesMin,depoisMin}, <evento>:{on,para:{perfis:[c],turnos:[c],pessoas:[id]}}}`. Aditivo; sem o campo valem os padrões. Os irmãos `alertas` e `mensagemWhats` são preservados.
- `MT_APP.avisosCel(D) → {v:1, fuso, jornadas:[{c,i,f,de,ate,dias}], ev}`: vigências ativas com início e fim, **inclusive `naoProdutivo`**; `para` já resolvido em IDs. Entra em `pacoteCad(D)` e em `gerarLinha(D)` como `avisos`. Não entra na página pública.
- Celular: `linha.avisos`, guardado com a mesma regra de "mais novo vence" de `linha.gente`.

- [ ] Teste vermelho: card "Avisos do celular" com os 7 eventos, liga e desliga, dois horários do AVISO-MAN, cada um com o próprio liga e desliga (5 a 120 min; vazio volta a 30 e 60) e quem recebe; valor inválido não grava; sem mudança diz "Nada mudou."; Consulta não edita; gravação passa por `Cad.confirmar` e auditoria.
- [ ] Pacote: turno não produtivo presente; pessoa desativada fora; sem e-mail; pacote antigo sem `avisos` mantém o guardado; app da main lê o pacote novo sem erro.
- [ ] `node scripts/celular-site.mjs <pasta>`: `index.html` sem ID de pessoa, `jornadas` nem `avisos` preenchidos.
- [ ] Implementar. Rodar `avisos-adm`, `cfg-adm`, `celular-perfis-adm`, `app-cel-padrao`. Commit.

## Parte C · receptor

### Task 5: receptor v8, configuração, inscrição e contato

**Files:** Modify `CELULAR/receptor-drive.gs`, `scripts/receptor-regras.mjs` (três cópias: `TURNO_REGRAS`, `AVISOS_REGRAS`, `ES256`; a última vem de `scripts/receptor-es256.js`), `testes/receptor-sim.cjs`, `celular/linha`. Create `testes/plataforma/receptor-avisos.test.mjs`, `testes/plataforma/avisos-inscrever.cjs`; registrar o segundo.

**Interfaces:**
- Pedido `{token, acao, aparelho, porId, enviadoEm, av:{…}}`; resposta `{ok, agora, v:8, …}`. GET ganha `aviso:true` e `avisoPub:<chave pública ou ''>`.
- `avisoConfig {config}` grava `Checklist/avisos.json` `{a:'linha-avisos',v:1,rev,geradoEm,fuso,jornadas,ev}`; publicado pelo ADM junto com `chkCadastro`; mais antigo dá `conflito`.
- `avisoInscrever {endpoint} → {id, chave}`; grava `Checklist/avisos/inscricoes.json` `{itens:{[id]:{porId,aparelho,endpoint,chaveHash,em}}}`. Mesmo aparelho troca a anterior. `avisoSair {id}`.
- `avisoContato {fila}` grava em `Checklist/avisos/contatos.json` `{[porId]:{[aparelho]:{em,fila}}}`; a rodada usa o contato mais recente de cada aparelho e soma `fila`.
- `avisoNovos {id, chave}` sem token → `{mensagens:[{k,ev,dados,rota,em}]}`, últimas 24 h, sem nome.
- Servidores aceitos: `fcm.googleapis.com`, `*.push.apple.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`; só `https`, sem porta nem usuário.

- [ ] Teste vermelho: token de leitura recusado em todas; `avisoNovos` com chave errada dá `token` e não diz se o id existe; `http://`, `https://fcm.googleapis.com.exemplo.invalid` e `https://x@…` recusados; `listar` e `ler` de `Checklist/avisos` e `Checklist/avisos.json` recusados até com o token de gravação, sem diferenciar maiúsculas; gravação e exclusão pela rota comum recusadas; ações v6 e v7 com resposta idêntica, fora `v`; `inscricoes.json` ilegível não é recriado.
- [ ] Celular: "Ativar avisos" em Dados e envio só com página publicada, receptor v8 e pessoa informada; sem isso, diz o motivo. A permissão é pedida no toque. Trocar a pessoa refaz a inscrição. Chave pública nova refaz. Contato sai depois de `bkItens`, quando `fila` muda ou a cada 30 min.
- [ ] `node scripts/receptor-regras.mjs --verificar` falha se qualquer das três cópias divergir.
- [ ] Implementar. Rodar `receptor-avisos`, `receptor-drive`, `receptor-turno`, `receptor-v6-pedidos`, `es256`, `chk-fila`, `bk-celular`. Commit.

### Task 6: fila sem repetição e acionador

**Files:** Modify `CELULAR/receptor-drive.gs`, `testes/receptor-sim.cjs` (`UrlFetchApp.fetchAll`, `ScriptApp`, `Utilities.formatDate` e `getUuid` simulados). Create `testes/plataforma/receptor-avisos-fila.test.mjs`.

**Interfaces:**
- `avisosRodada()` é a função do acionador. `avisoFila(c, msgs)` põe na fila, com a trava. `avisoEnvia(msgs) → {[k]:{status}}` roda sem a trava.
- `Checklist/avisos/envios-<dia>.json`: `{a:'linha-avisos-envios',v:1,dia,itens:{[k]:{ev,porId,dados,rota,estado:'fila'|'tentando'|'enviado'|'falhou',em}}}`; guarda 7 dias.
- Chaves: `man|<dia>|<turno>|<porId>|antes` ou `depois`; `chk|<id>|enviado|<porId>`; `chk|<id>|concluido|<porId>`; `chk|<id>|prazo|<prazo>|<porId>`; `turno|<dia>|<turno>|<porId>`.
- `prepararAvisos()`, rodada no editor: gera o par se não existir (48 bytes de SHA-256 sobre 8 `Utilities.getUuid()`), guarda `AVISO_PRIV`, `AVISO_PUB` e `AVISO_SITE`, cria um acionador de 10 min se não houver e faz uma assinatura de teste. O registro diz só "pronto", o tempo da assinatura e o fuso.
- `pararAvisos()` apaga o acionador e mantém as chaves.

- [ ] Teste vermelho da rodada com relógio simulado de 10 em 10 min por 3 dias, 3 turnos e 6 técnicos: no máximo 2 por pessoa e turno; nenhum antes de `fim-30`; nenhum sem item aberto, salvo o genérico; o T3 usa o dia do início; projeto em `America/New_York` dá o mesmo resultado.
- [ ] Queda depois de marcar `tentando`: a rodada seguinte não envia de novo. Duas rodadas intercaladas: uma chave, um envio. Trava ocupada: sai sem erro. `envios` ilegível: não envia e não recria.
- [ ] A trava não fica presa durante o envio: `sim.fetchComTrava === 0`.
- [ ] Fora do horário de qualquer turno, a rodada não lê `Gestao/equipe`. Sem `Checklist/avisos.json`, nada é enviado.
- [ ] `prepararAvisos` duas vezes mantém a mesma chave e um acionador só. Nenhum registro contém a chave privada.
- [ ] Implementar. Rodar `receptor-avisos-fila`, `receptor-avisos`, `receptor-turno`. Commit.

## Parte D · Web Push

### Task 7: envio com VAPID

**Files:** Modify `CELULAR/receptor-drive.gs`. Create `testes/plataforma/receptor-push.test.mjs`. Já prontos, fora da entrega do aviso dentro do app: `scripts/receptor-es256.js`, `testes/plataforma/es256.test.mjs`. Entram nesta tarefa.

**Interfaces:**
- Consumes `contratoES256() → {chaves, publica, assina, vapid}`; `vapid({aud, sub, agora, exp}, {privada, publica}) → 'vapid t=…, k=…'`.
- Pedido: `POST` no endereço, corpo vazio, `TTL: 1800`, `Urgency: high`, `Topic` = 32 letras do SHA-256 da chave em base64url, `Authorization` do JWT. `muteHttpExceptions:true`.
- JWT: `exp` = agora + 12 h; cache de 5 h por origem.

- [ ] Teste vermelho: o crypto do Node aceita o JWT recebido pelo serviço simulado; `aud` é a origem de cada endereço; `TTL` maior que 0; corpo vazio; 200 envios ao mesmo serviço usam 1 assinatura; 201 marca `enviado`; 404 e 410 apagam só aquela inscrição; 403 não apaga e registra `chave`; 429 e 5xx ficam `falhou`, sem nova tentativa; pessoa com 2 aparelhos recebe nos 2 com uma chave de fila.
- [ ] Implementar. Rodar `receptor-push`, `es256`, `receptor-avisos-fila`. Commit.

### Task 8: service worker e toque

**Files:** Modify `scripts/celular-site.mjs` (texto do `sw.js`), `celular/linha`, `celular/manutencao`. Create `testes/plataforma/avisos-sw.cjs` (com `chromium.launch({channel:'chromium'})`); registrar.

**Interfaces:**
- `push`: dentro de um só `waitUntil`, lê `linha-avisos` (`local/man`, `inscricao`, `vistos`, com a mesma chave `porId|dia|turno|h` do app), consulta `avisoNovos` com `AbortSignal.timeout(3000)` e mostra **sempre** ao menos uma notificação: `tag` = chave do evento, `data:{rota}`.
- Ordem do texto: mensagens novas; se for `man` e o resumo local for deste turno, os números locais; sem resposta e com resumo local aberto no horário, os números locais; senão, "Há novidade no Linha.".
- `notificationclick`: com janela aberta, `focus()` e `postMessage({av:'man'})`; sem janela, `openWindow('./?av=man')`.
- Menu: lê `?av=`, tira o parâmetro com `history.replaceState` **antes** de `NAV.url()`, grava `linha.ir='man'` e `linha.tela='falta'`. Só aceita `man`, `chk` e `ges`.

- [ ] Teste vermelho com `ServiceWorker.deliverPushMessage` vazio: consulta certa, 500, sem resposta, JSON inválido, sem inscrição, IndexedDB vazio: em todos `getNotifications().length >= 1`. Local 0 aberto mostra genérico, nunca "0". Mesmo aviso duas vezes ocupa um `tag`. Resumo local de outra pessoa ou de outro turno não é usado.
- [ ] `?av=man` abre a lista; Home volta ao menu e fica nele; recarregar não reabre; `?av=x` abre o menu; perfil sem Manutenção mostra o aviso atual de `foraDoPerfil`.
- [ ] O cache da página, a abertura sem rede e `versao.json` continuam iguais (`app-cel-*`).
- [ ] Implementar. Rodar `avisos-sw`, `app-cel-linha`, `linha-voltar`, `linha-inicio`. Commit.

## Parte E · avisos do checklist

### Task 9: enviado, concluído, prazo e turno fechado

**Files:** Modify `CELULAR/receptor-drive.gs` (`chkEnviar`, `chkAplica`, `equipe`, `avisosRodada`), `celular/checklist-turno`. Create `testes/plataforma/receptor-avisos-chk.test.mjs`, `testes/plataforma/avisos-chk-app.cjs`; registrar o segundo.

**Interfaces:**
- Os eventos entram na fila na mesma trava da gravação do documento; o envio é tentado depois de soltar a trava. Falha no aviso nunca muda a resposta do checklist.
- Quem recebe: `ev.<evento>.para` publicado, sem o autor. `chkEnviado` vai a `pessoas` do documento.
- Rota do toque: `chk/<id>`.

- [ ] Teste vermelho: enviar avisa cada pessoa uma vez, menos o autor; reenvio com o mesmo `id` não avisa de novo; concluir, aguardar conferência e encerrar com falta avisam conforme a regra; prazo vencido avisa uma vez, e prazo mudado para mais tarde permite novo aviso; cancelado não avisa; evento desligado não entra na fila; turno da Operação avisa só na passagem para fechado, não a cada gravação; serviço de push fora não muda o `ok` do checklist.
- [ ] Texto só com números e nome do checklist, cortado em 60 letras.
- [ ] Dentro do app, os mesmos eventos aparecem ao abrir, com ou sem push.
- [ ] Implementar. Rodar os dois, `receptor-turno`, `chk-juntos`, `chk-concluir`. Commit.

## Parte F · fechamento

### Task 10: documentação, homologação e piloto

**Files:** Modify `CELULAR/LEIAME.md`, `CELULAR/GUIA-APARELHOS.md`, `docs/FUNCIONALIDADES.md`, `PENDENCIAS.md`, `CLAUDE.md` (linha dos blocos `celular/*`), Novidades; Create `homologacao/<versão>.json`.

- [ ] Guia do responsável, nesta ordem: (1) copiar o código atual do receptor para um arquivo de reserva; (2) colar o v8 e salvar; (3) rodar `prepararAvisos` e aceitar as permissões; (4) só então Gerenciar implantações › editar a atual › Nova versão; (5) abrir o link e conferir `v:8` e `aviso:true`; (6) receber o cadastro novo no celular ADM. Voltar atrás: `pararAvisos` e republicar a versão anterior.
- [ ] Piloto com 1 Android e 1 iPhone: app fechado, tela bloqueada, Wi-Fi da fábrica e 4G, economia de bateria. Anotar atraso, texto e tempo da assinatura no Apps Script. Depois, um turno inteiro com 2 ou 3 técnicos.
- [ ] `node scripts/auditar-docs.mjs --so links` e `npm run -s build`. Commit.

## O que sai sem nenhum passo do responsável

| Parte | Sem passo dele | Precisa dele |
|---|---|---|
| A | tudo, para técnico de turno produtivo com o cadastro já no celular | nada |
| B | o painel, com os padrões já valendo | enviar o cadastro novo, para mudar regra ou incluir turno não produtivo |
| C, D, E | código e testes simulados | receptor v8, permissões, QR privado e celulares reais |

O selo "continua" para os colegas e o resumo da liderança já funcionam com o receptor v4 ou mais novo, com o backup ligado.

## O que só se prova fora daqui

- BigInt, tempo da assinatura, cotas e permissões no Apps Script real.
- Google e Apple aceitarem o JWT e o push vazio vindos do `UrlFetchApp`.
- iPhone mostrar a notificação quando a consulta leva até 3 s, sem tirar a permissão.
- Chegada com o app fechado, atraso e bloqueio do Wi-Fi da fábrica.
