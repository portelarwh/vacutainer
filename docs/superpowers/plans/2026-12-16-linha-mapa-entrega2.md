# Mapa na OS e na Rotina (Entrega 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** o técnico toca na planta ao abrir um atendimento (OS) e ao adicionar uma linha da Rotina; o local (`{x,y,ponto,mapaRev}`) vai no pacote. Linha 2.30.0 · plataforma 3.2.93.

**Architecture:** a Linha 360° gera o pacote `linha-mapa` (pontos em % da planta + equipamentos de cada ponto, QR ou arquivo). O celular ADM o carrega e publica `Gestao/mapa.json` (hash no `indice.json`, como `ajustes.json`); os demais baixam. A planta é o arquivo `planta_baixa.svg` que o responsável coloca em `Gestao/` do Drive; o lançador baixa uma vez e guarda no Cache Storage, conferindo a data do arquivo (`listar`). A tela do mapa vive na Manutenção e recebe a planta de `window.VAC_LINHA_PLANTA()` (lançador). Sem mapa ou sem planta nada bloqueia.

**Tech Stack:** blocos `motor/linha`, `celular/linha`, `celular/manutencao`; Playwright com receptor simulado (`testes/receptor-sim.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-16-linha-marcas-mapa-design.md` (Entrega 2).

## Global Constraints

- Plantas e dados reais nunca entram no repositório: os testes usam uma planta SVG fictícia gerada no próprio teste.
- Sem mudança no receptor (`TOKEN_LEITURA` já lê `Gestao`; `ler` devolve texto de qualquer arquivo com nome limpo; `planta_baixa.svg` passa).
- Campos novos são aditivos: atendimento `local:{x,y,ponto,mapaRev}`; linha da Rotina `local` e `txt`; pacotes `manutencao` e `rotina` ganham os campos só quando existem. Pacote sem local fica idêntico ao de antes.
- Posições em % da planta (mesmo enquadramento do `PLANTA_BAIXA.SVG` da plataforma); `vb:[w,h]` do SVG vai no pacote do mapa.
- Ausência nunca vira zero: sem mapa/planta = "Mapa ainda não baixado", sem bloquear.
- Versão: `VERSAO='2.30.0'` nos 4 blocos celular; `VERSION` 3.2.93; entrada NOVIDADES 3.2.93 primeiro; Linha 360° `PAGE.versao` sobe um patch e `ferramenta/verificar` (`VERSOES.linha`) acompanha.
- Contratos do CLAUDE.md valem (Portal dono do cadastro; nada de fórmulas/OEE mexe).

## Review Focus

1. Pacote de atendimento/rotina sem `local` é idêntico ao de antes (`deepEqual`).
2. `mapa.json` ou planta ausentes/inválidos: nenhum erro, mapa não abre, botão diz "Mapa ainda não baixado".
3. Toque vs arrasto vs pinça: arrastar para mover a planta não põe marcador; dois dedos não põem marcador.
4. Planta nova (data diferente) substitui a antiga; mesma data não baixa de novo.
5. Atendimento já salvo nunca reabre o mapa sozinho; cancelar/Pular não perde o atendimento.

---

### Task 1: Linha 360° gera o pacote `linha-mapa`

**Files:** Modify (bloco) `motor/linha`; Test: `testes/plataforma/linha-mapa-pacote.cjs` (novo; registrar em `scripts/testar-plataforma.mjs`).

**Interfaces:**
- Produces: `MapaEnv.pacote()` → `{a:'linha-mapa',v:1,id,geradoEm,vb:[Planta.w,Planta.h],pontos:[{id,n,nome,x,y,eqs:[código]}]}` (só pontos com `x,y` numéricos; `n=numeroPonto(p)`; `eqs=eqDoPonto(p).lista`). Botão **Enviar mapa ao celular** (janela com QR por partes `MT1:` e "Baixar arquivo (.json)" → `mapa-linha.json`), no mesmo molde do `EqEnv.abrir` de Equipamentos.

- [ ] **Step 1: Teste (falha primeiro).** Abrir a Linha 360° (cenário de demonstração como em `linha-pontos.cjs`), `MapaEnv.pacote()`: `a`, `v`, `vb` numéricos > 0, todos os pontos com x,y em 0–100, `n` texto, `eqs` array de texto; ponto sem coordenada fora; o botão abre a janela com `svg` do QR e o arquivo baixado é o mesmo JSON.
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/linha-mapa-pacote.cjs`. Expected: FAIL (`MapaEnv` não existe).
- [ ] **Step 3: Implementar** `MapaEnv` (pacote, `partes` e `qrSvg` copiados de `EqEnv` com a mesma codificação `MT1:<id>:<k>/<N>:`), botão na barra da Configuração › pontos; `PAGE.versao` +1 patch; `VERSOES.linha` em `ferramenta/verificar`.
- [ ] **Step 4: Rodar e passar.** Run: `node testes/plataforma/linha-mapa-pacote.cjs; node testes/plataforma/linha-pontos.cjs; npm run -s atualizar:metadados; npm run -s test:unit`. Expected: ok.
- [ ] **Step 5: Commit** "Linha 360° gera o pacote linha-mapa".

### Task 2: Lançador recebe o mapa, publica e baixa; planta em cache

**Files:** Modify (bloco) `celular/linha`; Test: `testes/plataforma/mapa-drive.cjs` (novo; registrar).

**Interfaces:**
- Consumes: pacote da Task 1; receptor simulado.
- Produces: `TX.aplicar` aceita `a:'linha-mapa'` (valida `pontos` array e `vb`, recusa mais antigo que o guardado) → `localStorage['linha.mapa']` = pacote, e no ADM marca `linha.gestao.mpPend='1'`; `GES.publicar` grava `Gestao/mapa.json` (`{a:'linha-gestao-mapa',v:1,...pacote}`) e põe `mp:{h}` no `indice.json`; `GES.baixar` baixa `mapa.json` quando `I.mp.h` muda (hash em `linha.gestao.mph`) e grava em `linha.mapa` se mais novo; `window.VAC_LINHA_PLANTA = async()=>string|null` (texto do SVG): lê `listar Gestao`, acha `planta_baixa.svg` (sem diferenciar maiúsculas), se `em` ≠ guardado baixa (`ler`) e guarda no Cache Storage (`linha-planta`), com o `em`; offline/sem token/erro devolve o cache; sem nada, `null`. Verificação de data no máximo a cada 15 min por sessão.

- [ ] **Step 1: Teste (falha primeiro).** (a) celular ADM abre o arquivo `linha-mapa` → `linha.mapa` gravado e `Gestao/mapa.json` no receptor com `mp.h` no índice; (b) celular leitor atualiza → `linha.mapa` igual; (c) mapa mais antigo é recusado; (d) planta: `VAC_LINHA_PLANTA()` baixa `Gestao/planta_baixa.svg` (planta fictícia), segunda chamada não baixa de novo (conta POSTs `ler`), depois de regravar o arquivo no receptor (data nova) baixa de novo, sem rede devolve a guardada, sem arquivo devolve `null` sem erro.
- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL.
- [ ] **Step 3: Implementar** conforme as Interfaces (padrão de `ajustes.json` em `publicar`/`baixar`).
- [ ] **Step 4: Rodar e passar.** Run: `for t in mapa-drive gestao-drive gestao-arquivo bk-auto; do node testes/plataforma/$t.cjs || break; done`. Expected: ok.
- [ ] **Step 5: Commit** "Linha: mapa e planta pelo Drive".

### Task 3: Tela do mapa e local no atendimento (Manutenção)

**Files:** Modify (bloco) `celular/manutencao`; Test: `testes/plataforma/man-mapa.cjs` (novo; registrar após `man-marcas`).

**Interfaces:**
- Consumes: `localStorage['linha.mapa']`; `window.VAC_LINHA_PLANTA()`.
- Produces: `abrirMapa({titulo,local,txt,mostraTxt,aoFim})` (tela cheia): planta em `<img>` (blob do SVG) com bolinhas numeradas dos pontos; arrastar com 1 dedo move, pinça com 2 dedos dá zoom (1×–6×), toque (movimento < 8 px, 1 dedo) põe o marcador e mostra "Ponto N · nome" mais próximo (distância em unidades da planta) e os equipamentos dele como chips; botões **Confirmar**, **Pular**, **Mesmo local de antes** (se houver). `aoFim(local|null, extra)`: `local={x,y,ponto,mapaRev:mapa.id}` (x,y com 1 casa), `extra={eq?,txt?}`. `mapaDisponivel()` → `{mapa,svg}|null`.
- Atendimento: `a.local`; "+ Novo" cria e salva o atendimento e abre o mapa (se disponível) antes de ir para a tela; chip de equipamento preenche `a.eq` quando vazio; botão **📍 Local no mapa** em "Quem e onde" mostra "Ponto N · nome" ou "Escolher no mapa" e reabre; sem mapa mostra "Mapa ainda não baixado" desabilitado; pacote leva `local` só quando existe; "Mesmo local de antes" guarda `LS 'localUlt'`.

- [ ] **Step 1: Testes (falham primeiro).** Planta e mapa fictícios no `addInitScript` (`VAC_LINHA_PLANTA` devolve um SVG gerado, `linha.mapa` com 3 pontos): **P1** "+ Novo" abre o mapa; toque perto do ponto 2 mostra "Ponto 2" e os equipamentos; Confirmar grava `a.local` e vai para a tela; **P2** arrastar não põe marcador, pinça (dois toques simulados por eventos de ponteiro) muda o zoom; **P3** Pular → `a.local` ausente e atendimento existe; **P4** "Mesmo local de antes" repete o último; **P5** equipamento sugerido preenche `a.eq` vazio e não troca um já escolhido; **P6** 📍 reabre e muda o local; atendimento já salvo aberto pela lista não abre o mapa; **P7** sem `linha.mapa` ou sem planta: "+ Novo" vai direto para a tela, 📍 desabilitado com "Mapa ainda não baixado", nenhum erro; **P8** pacote com `local` leva `{x,y,ponto,mapaRev}` e sem local é idêntico (`deepEqual` com o de antes).
- [ ] **Step 2: Rodar e ver falhar.** Run: `node testes/plataforma/man-mapa.cjs`. Expected: FAIL em P1.
- [ ] **Step 3: Implementar** (CSS `.mp*`, `abrirMapa`, `mapaDisponivel`, ganchos no `#novo` e em `ligAt`, `pacote`).
- [ ] **Step 4: Rodar e passar.** Run: `for t in man-mapa man-marcas man-fotos man-celular os-celular; do node testes/plataforma/$t.cjs || break; done`. Expected: ok.
- [ ] **Step 5: Commit** "Manutenção: mapa ao abrir o atendimento".

### Task 4: Mapa e texto na Rotina

**Files:** Modify (bloco) `celular/manutencao` (`add`, lista de linhas, `pacoteRotina`); Test: `testes/plataforma/man-mapa.cjs` (casos novos), `man-rotina.cjs` (rodar).

**Interfaces:**
- Produces: linha da Rotina ganha `local` e `txt` (até 120 caracteres). Ao adicionar uma linha (`add`), com mapa disponível abre `abrirMapa({mostraTxt:true})` e a linha só é criada no fim (Confirmar ou Pular); o campo "O que fez aqui" vai para `txt`. Cada linha mostra 📍 (ponto) e o texto; tocar no 📍 reabre o mapa para essa linha. `pacoteRotina.l[i]` leva `local` e `txt` só quando existem.

- [ ] **Step 1: Testes.** **P9** adicionar linha com mapa: a linha só existe depois do Confirmar, com `local` e `txt`; **P10** Pular cria a linha sem `local`; **P11** editar o local da linha pelo 📍; **P12** sem mapa a linha é criada direto como antes; **P13** pacote da rotina sem local/txt idêntico ao de antes.
- [ ] **Step 2: Rodar e ver falhar.** Expected: FAIL em P9.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e passar.** Run: `for t in man-mapa man-rotina man-dia man-celular; do node testes/plataforma/$t.cjs || break; done`. Expected: ok.
- [ ] **Step 5: Commit** "Rotina: local no mapa e o que foi feito".

### Task 5: Versão, Novidades, documentação e regressão

**Files:** `Plataforma.html` (VERSAO 2.30.0 ×4, VERSION 3.2.93, NOVIDADES 3.2.93), `package.json`, `package-lock.json` (2), `testes/plataforma/mt-apagar.cjs` (regex), `docs/FUNCIONALIDADES.md` (MAPA-01), `CELULAR/LEIAME.md`, `PENDENCIAS.md` (LINHA-MARCAS: entrega 2 pronta), `CLAUDE.md` (sem mudança de bloco).

- [ ] **Step 1: Subir versões e textos** (3 frases: novo mapa na OS e na Rotina; novo Linha 360° envia o mapa; melhoria planta pelo Drive).
- [ ] **Step 2:** `npm run atualizar:metadados && npm run test:unit && npm run build`. Expected: verdes.
- [ ] **Step 3: Regressão.** `for t in novidades metadados arquivo-unico man-mapa man-marcas mapa-drive linha-mapa-pacote item-envio equipe-resumo $(cd testes/plataforma && ls app-cel-*.cjs bk-*.cjs gestao-*.cjs man-*.cjs mt-*.cjs | sed 's/\.cjs$//'); do node testes/plataforma/$t.cjs >/dev/null 2>&1 || echo FALHOU $t; done; echo fim`. Expected: nenhum FALHOU.
- [ ] **Step 4: Commit** "Linha 2.30.0 · plataforma 3.2.93: Novidades, LEIAME e PENDENCIAS".

## Depois do merge (responsável)

1. Colocar `planta_baixa.svg` em `Gestao/` no Drive (mesmo arquivo do `IMAGENS/PLANTA_BAIXA.SVG`).
2. Linha 360° › Enviar mapa ao celular; no celular ADM, Atualizar cadastro ou dia › ler o QR (ou abrir o arquivo); abrir Indicadores/Atualizar para publicar.
3. No celular de um técnico: atualizar a página (2.30.0), tocar em "+ Novo": o mapa abre; tocar onde está; Confirmar.
