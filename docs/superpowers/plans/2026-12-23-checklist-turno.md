# Checklist por turno (entrega 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** a liderança monta e envia um checklist ao turno pelo celular, e o turno preenche junto, confere e conclui.

**Architecture:** as regras ficam num bloco puro, `celular/turno-regras`, usado igual pelo celular e pelo receptor (cópia conferida por teste). O documento vive em `Checklist/turno/<id>.json` no Drive e só muda por eventos com `id` único. O lançador guarda a fila offline; `celular/checklist` mostra as telas.

**Tech Stack:** JavaScript ES2022, Apps Script (V8), IndexedDB, Playwright 1.63.0.

**Spec:** `docs/superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md` (seções 2, 3, 6, 7) e a base técnica `.superpowers/sdd/base/entrega2-base.md` (linhas, contratos e riscos; ler as seções citadas na tarefa).

## Global Constraints

- `Plataforma.html` é a única fonte; editar por `scripts/bloco.mjs` e depois `npm run atualizar:metadados`. Bloco novo: `<textarea data-vac-source="celular/…" spellcheck="false">`, com `&` escapado.
- Sem mudar fórmula, `schemaVersion`, execução atual do CIL, ações atuais do receptor nem o banco `linha-bk`.
- Um checklist por turno e dia. Pessoa sempre pelo ID. Conteúdo congelado no envio.
- Base fixa sempre presente: SEG-01 a SEG-03, GMP-01 a GMP-05, REG-01.
- `dia` é o do início do turno. `prazo` é instante absoluto com fuso. Nunca filtrar por "hoje".
- Token, nomes e cadastro nunca na página pública nem no repositório. Tudo do checklist fica em `Checklist/`, nunca em `Gestao/`.
- id do checklist casa com `/^[\w.-]{3,40}$/`; observação até 300 letras; nome de 3 a 60.
- NOK vence até alguém resolver. NOK exige observação. Foto do NOK pode ser dispensada com motivo.
- Quem fez não confere o próprio item. Um evento repetido nunca duplica nem soma `rev`.
- Nenhuma mensagem de sucesso sem confirmação do receptor. JSON ilegível nunca é recriado.
- Textos em português, curtos, sem travessão. Alvo de toque 44 px. Largura 390 sem rolagem lateral.
- Outro chat altera `menu()` e o rodapé de `celular/linha`: não mexer no layout deles. Versão e Novidades só na junção.

## Decisões sobre pontos que o desenho deixou abertos

- **Executor e verificador (A):** guardar `concluidaPorId` à parte. Na entrega 3, executor é quem mais respondeu entre os conferidos por outra pessoa, e verificador é quem o conferiu.
- **O que se confere (B):** itens com `gmp` e itens `cat==='QUA'`. GMP-05 é preenchido pela própria conferência.
- **Linha toda (C):** pergunta ao concluir: "A linha toda foi limpa?" Sim ou Não, sem resposta marcada.
- **Mesmo dia e turno (D):** o receptor responde `ja-existe` com o id, e a tela abre o existente. Cancelado não conta.
- **`grupos[].porIds`** é lista, porque a divisão pode dar o mesmo equipamento a duas pessoas.
- **Permissão de envio:** o celular ADM publica `Checklist/cadastro.json` (`{rev,geradoEm,gente:[{id,t,p,enviar}]}`, sem nome). Sem esse arquivo, o receptor recusa `chkEnviar` com `sem-cadastro`.

## Review Focus

- Duas pessoas respondem o mesmo item sem sinal e os envios chegam fora de ordem: nada se perde e o NOK continua visível.
- O receptor ainda é o v6: o botão fica desligado com o motivo, e nada entra na fila.
- A pessoa troca de identificação com respostas na fila: elas saem com o autor original.
- 02:00 no 3º turno: o checklist do dia anterior continua aberto e em primeiro lugar.
- A gravação no Drive falha no meio: a tela mostra "para enviar", nunca "enviado".

---

### Task 1: regras puras (`celular/turno-regras`)

**Files:** Create bloco `celular/turno-regras`; `testes/plataforma/chk-regras.test.mjs`, `testes/plataforma/chk-montar.cjs`; registrar em `scripts/testar-plataforma.mjs`.

**Base técnica:** seções 2, 5 e 6.3 a 6.7.

**Interfaces:**
- Produces `contratoTurno() → {VERSAO:1, montar, ordenar, minutos, dividir, centerline, validarEnvio, aplicar, vigentes, situacao, podeConferir, podeConcluir, mudancas}`.
- `montar({itens, centerline, celulas:[{eq,nivel}], tirar:[id], ordem:[id]|null, avulsas:[{id,texto,tipo}]}) → {lista, cl, avulsas, minutos}`.
- `dividir(lista, pessoas:[id]) → grupos:[{id,eq,itens:[id],porIds:[id]}]`.
- `aplicar(doc, evento, {agora, gente}) → {doc, mudou, resultado:{ok, erro?, …}}`; não altera o `doc` recebido. Tipos de `evento.acao`: `responder`, `grupo`, `resolver`, `conferir`, `concluir`, `editar`.
- `situacao(doc) → {porItem:{[id]:'ok'|'nok'|'na'|'falta'|'divergente'}, totais:{ok,nok,na,falta,divergente,valor}, chegouDepois:[…]}`.
- `mudancas(doc, rev) → {rev, …só registros com r > rev}`.
- Documento: o da seção 6 do desenho, mais `regras:1`, `cl`, `linhaToda`, `atrasadas`, e `r` em cada registro.

- [ ] Teste vermelho de `aplicar`: evento repetido (mesma `rev`); ordem por chegada e `seq`, nunca por `em`; OK e NOK de pessoas diferentes dá `divergente` e conta como NOK até `resolver`; NA e OK também diverge; resposta nova depois de resolver reabre; NOK sem observação recusado; autor muda NOK para OK exige observação e fica com `eraNok:true`; conferir o próprio item recusado; correção depois da conferência a invalida; concluir com falta exige motivo e dá `encerrado-falta`; segunda conclusão por outra pessoa dá `ja-concluido` com quem e quando; resposta após a conclusão vai para `atrasadas` e não muda o resultado; editar não tira pergunta respondida; turno com uma pessoa fica `aguardando-conferencia`.
- [ ] Teste vermelho de `chk-montar`: contra a plataforma aberta no Playwright, para todas as células equipamento × nível da semente, e 40 combinações com semente fixa, `montar` dá a mesma lista, ordem e minutos que `cilMtOpc`/`cilMtPor`; `dividir` com 1 a 6 pessoas dá a mesma divisão que `cilDividir`.
- [ ] Implementar, rodar os dois, `npm run build`, `npm run test:unit` e `limpeza-montar*`. Commit.

### Task 2: receptor v7

**Files:** Modify `CELULAR/receptor-drive.gs`, `testes/receptor-sim.cjs`, `testes/plataforma/receptor-drive.test.mjs`; Create `scripts/receptor-regras.mjs`, `testes/plataforma/receptor-turno.test.mjs`; registrar.

**Base técnica:** seção 3 (protocolo, inserção, gravação sob a trava) e 6.1 a 6.4.

**Interfaces:**
- Consumes `contratoTurno()` da Task 1, copiado entre `/* TURNO_REGRAS */` e `/* /TURNO_REGRAS */` por `node scripts/receptor-regras.mjs` (`--verificar` falha se a cópia divergir).
- Produces as ações `chkEnviar, chkLista, chkLer, chkResponder, chkGrupo, chkResolver, chkConferir, chkConcluir, chkEditar, chkFoto, chkModelos, chkCadastro`, com pedido `{token,acao,aparelho,porId,enviadoEm,chk:{…}}` e resposta `{ok,agora,v:7,…}`. Erros: `token, leitura-apenas, sem-cadastro, sem-permissao, ja-existe, conflito, ilegivel, ausente, ja-concluido, invalido`.
- GET ganha `chk:true`.

- [ ] Teste vermelho: cada ação, caminho certo e recusado; token de leitura recusado em todas; ações v6 com resposta idêntica à de hoje; ação `chk*` desconhecida não grava arquivo; rota genérica recusa gravar e apagar em `Checklist/turno/`, `Checklist/cadastro.json` e `Checklist/modelos-turno.json`, sem diferenciar maiúsculas; falha de `setContent` devolve erro e o reenvio com o mesmo `id` completa; documento ilegível não é recriado; índice reconstruído quando falta; `chkLer` com `rev` igual responde `semMudanca` sem usar a trava; foto acima de 1,5 MB recusada; seis celulares em 100 rodadas intercaladas terminam com todas as respostas uma única vez.
- [ ] Implementar, com um só `getProperties()` por pedido e `rev` em `CacheService`. Rodar os testes do receptor, `gestao-adm`, `modelos-*`, `bk-*`. Commit.

### Task 3: fila no lançador e cadastro publicado

**Files:** Modify blocos `celular/linha` e `motor/portal` (só marcador em `gerarLinha`), `scripts/celular-site.mjs`; Create `testes/plataforma/chk-fila.cjs`; registrar.

**Base técnica:** seções 4 e 6.5, 6.8.

**Interfaces:**
- Consumes `VAC_PERF` (`eu, ve, envia, gente, turno`) da entrega 1 e as ações da Task 2.
- Produces `window.VAC_TURNO_REGRAS` (marcador `/*REGRAS*/null/*REGRAS*/` nos dois montadores) e `window.VAC_LINHA_TURNO`: `capaz() → Promise<{ok,motivo}>`, `lista() → Promise<array>`, `abrir(id) → Promise<doc>`, `enviarDoc(doc) → Promise<res>`, `evento(id, ev) → Promise<void>` (enfileira e tenta), `foto(id, fotoId, blob)`, `pendentes(id?) → Promise<number>`, `sincronizar(id)`, `ouvir(fn) → parar`, `modelos()`, `salvarModelo(m)`.
- IndexedDB `linha-turno`: `docs`, `fila`, `fotos`. Web Lock `linha-turno-fila`.

- [ ] Teste vermelho: sem rede enfileira e mostra a pendência; volta a rede e envia na ordem; confirmação perdida e reenvio não duplicam; fila sobrevive a recarregar, trocar de módulo, trocar de pessoa e trocar o token; recusado não trava os outros; receptor v6 dá `capaz().ok===false`; duas abas não enviam em dobro; celular ADM publica `Checklist/cadastro.json` sem nome e só quando a revisão muda; a página pública não contém token nem gente.
- [ ] Implementar. Pendências do turno entram em Dados e envio. Rodar os testes da fila, `app-cel-*`, `bk-*`, `celular-perfis*`. Commit.

### Task 4: montar e enviar (telas 4 a 8)

**Files:** Create bloco `celular/checklist-turno` (JS e CSS das telas, incluído em `celular/checklist` pelo mecanismo que os dois montadores suportarem); Modify `celular/checklist`; `motor/portal` ou `motor/linha` só para o campo `eqg` no pacote de modelos; Create `testes/plataforma/chk-enviar.cjs`; registrar.

**Base técnica:** seções 1 e 2. **Telas:** desenho, seção 2; prévia 4 a 8.

- [ ] Teste vermelho em 390x844 e 360x640: só quem tem `envia()` vê "Montar checklist"; o que limpar, perguntas (tirar, reordenar, avulsa de 4 tipos), para quem (turno, dia, prazo, pessoas), modo livre e dividido com Passar, revisar e enviar; o Voltar do Android anda uma tela por vez e não perde o rascunho; prazo de 05:00 no 3º turno do dia 23 é dia 24; `ja-existe` abre o existente; sem sinal o botão diz que precisa de rede e guarda o rascunho; duplicar anterior; salvar e usar modelo; editar depois de enviar.
- [ ] Implementar com rotas `#turno`, `#montar/1` a `#montar/4`. Rodar testes, `modelos-*`, `linha-voltar`. Commit.

### Task 5: preencher, conferir e concluir (telas 9 a 14)

**Files:** Modify `celular/checklist-turno`; Create `testes/plataforma/chk-juntos.cjs`, `testes/plataforma/chk-concluir.cjs`; registrar.

**Base técnica:** seções 1, 6.2, 6.3, 6.5 a 6.7. **Telas:** desenho, seção 3; prévia 9 a 14.

- [ ] Teste vermelho com três contextos de navegador no mesmo receptor simulado: "Eu faço" aparece aos outros; resposta de um aparece aos outros em até 15 s (relógio controlado); sem sinal, "N para enviar"; divergência mostra as duas respostas e a tela de resolver; NOK com foto e com "Sem foto" mais motivo; Center Line pede valor e avisa fora da faixa, e faixa vazia mostra "sem faixa"; conferência agrupa por pessoa e exige abrir a lista; conclusão simultânea; resposta atrasada; 02:00 do 3º turno; troca de pessoa.
- [ ] Implementar com rota `#chk/<id>`. Consulta de 15 s com variação de 3 s, 45 s após 5 min sem mudança, parada com a tela oculta e na hora ao voltar. A consulta não repinta campo em digitação. Rodar testes. Commit.

### Task 6: simulação de turnos, documentação e guia

**Files:** Create `testes/plataforma/chk-simulacao.cjs`, `CELULAR/GUIA-APARELHOS.md`; Modify `CELULAR/LEIAME.md`, `docs/FUNCIONALIDADES.md`, `PENDENCIAS.md`; registrar.

- [ ] Simulação com semente fixa: 12 checklists em 3 turnos e 4 dias, 3 a 6 celulares, quedas de rede, confirmações perdidas, relógio adiantado 25 min, divergências e conclusões simultâneas. Invariantes: nenhuma resposta perdida ou duplicada; resultado igual em todos os celulares e no Drive; NOK nunca some sem resolução registrada.
- [ ] Guia: computador e Apps Script (uma vez), Android, iPhone, teste de 2 minutos por aparelho, problemas comuns, celular perdido. Avisar que o token no celular também liga o backup.
- [ ] `node scripts/auditar-docs.mjs --so links` com 0 erro. Commit.
