# Módulos do Linha por perfil (entrega 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada celular mostra só os módulos do perfil de quem o usa, configurados na Administração.

**Architecture:** o perfil ganha o campo aditivo `celular`. O pacote do cadastro leva `gente` e `perfis`. No celular, o objeto `PERF` (bloco `celular/linha`) guarda quem usa o aparelho e decide quais módulos aparecem; o resto do app continua igual.

**Tech Stack:** JavaScript ES2022 dentro de `Plataforma.html`, Playwright 1.63.0 nos testes.

**Spec:** `docs/superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md` (seções 1, 6, 7 e 9)

## Global Constraints

- `Plataforma.html` é a única fonte. Editar só por `node scripts/bloco.mjs <bloco> > arquivo` e `node scripts/bloco.mjs <bloco> arquivo`; depois `npm run atualizar:metadados`.
- Mudança aditiva: sem mexer em fórmula, `schemaVersion`, gravação, `redesenhar`, `renderAll` ou estrutura existente.
- Outro chat refaz o layout de `menu()` e o rodapé com a versão. Em `menu()`, mudar só: condição de cada cartão, aviso de falta de cadastro e texto de `p.sub`. Nada de CSS dos cartões nem do rodapé.
- Outro chat mexe na Administração. Em `motor/portal`, só o quadro novo, o campo no pacote e no app gerado. Commit separado.
- Pessoa sempre pelo ID (texto). Nome é só exibição.
- `gente` nunca leva e-mail, senha, hash ou área. Nunca vai para a página pública (`scripts/celular-site.mjs`).
- Isto organiza a tela; não é trava de segurança. Os textos não podem prometer bloqueio.
- Textos em português, curtos, sem travessão. Alvo de toque mínimo 44 px. Sem identificador de modelo em commit, PR ou código.
- Não mudar números de versão nem Novidades: a coordenação define depois.

## Review Focus

- Cadastro vindo de plataforma antiga, sem `gente`: tudo aparece como hoje e a lista já guardada não se perde.
- Pessoa identificada que saiu do cadastro ou ficou inativa: o app volta a perguntar, não trava nem mostra tela vazia.
- Módulo escondido com turno ou atendimento não enviado: continua contado em pendentes e segue no backup.
- Abertura direta com um módulo só: Home leva ao menu e não reabre o módulo em laço.
- Perfil com todos os módulos desmarcados: aparece aviso claro e Dados e envio continua acessível.

---

### Task 1: Administração, quadro "No celular" e pacote

**Files:**
- Modify: bloco `motor/portal` (`Ficha.draw` onde soma `this.perms()+this.assuntosEd()`, `MT_APP.pacoteCad`, `MT_APP.gerarLinha`)
- Create: `testes/plataforma/celular-perfis-adm.cjs`; registrar em `scripts/testar-plataforma.mjs`

**Interfaces:**
- Produces: `perfis[].celular = {op,man,ges,chk,enviar}` (booleanos).
- Produces: `MT_APP.celPerfil(p) → {op,man,ges,chk,enviar}`: usa o campo gravado; sem o campo, os quatro módulos `true` e `enviar` igual a `/LIDER|SUP|ADMIN/i.test(p.codigo)`.
- Produces: `MT_APP.genteCel(D) → {gente:[{id,n,t,p}], perfis:[{c,n,celular}]}`: só usuários e perfis ativos; `t` é o turno do cadastro ou `''`.
- Produces: pacote `linha-cadastro` e `VAC_MODS` do Linha.html gerado com `gente` e `perfis` na raiz.

- [ ] **Step 1: teste que falha**, com cadastro fictício: OPER II (`celular:{op:false,man:false,ges:true,chk:true,enviar:false}`), LIDER sem campo, TEC sem campo, um usuário inativo. Assertivas: `gente` não traz o inativo; as chaves de cada pessoa são exatamente `id,n,p,t`; o texto do pacote não contém e-mail nem hash do cadastro; LIDER sem campo tem `enviar:true`; TEC sem campo tem os quatro módulos `true` e `enviar:false`; OPER II sai igual ao gravado; o Linha.html gerado contém os mesmos `gente` e `perfis`; a saída de `scripts/celular-site.mjs` não contém `"gente"`.
- [ ] **Step 2: rodar** `node testes/plataforma/celular-perfis-adm.cjs`. Esperado: FALHA em `gente`.
- [ ] **Step 3: implementar** `celPerfil`, `genteCel` e o uso em `pacoteCad` e `gerarLinha`.
- [ ] **Step 4: quadro na ficha do perfil**, depois de `assuntosEd()`: título "No celular", texto "Módulos que este perfil vê no app Linha. Organiza a tela, não substitui senha.", caixas Operação, Manutenção, Indicadores, Checklist e formulários, e separada "Envia checklist para o turno". Usar `data-p="celular.op"` etc. e `data-k="bool"` (mecanismo `inpRaw`/`pset` já existente). Abrir e fechar a ficha sem mexer não marca alteração. Ao mudar uma caixa em perfil sem o campo, grava os cinco valores completos.
- [ ] **Step 5: teste pela tela**: abrir perfil, desmarcar Manutenção, salvar pela tela com motivo, reler o arquivo do cadastro e conferir os cinco valores; perfil não tocado continua sem o campo; quem não edita Pessoas vê as caixas desabilitadas.
- [ ] **Step 6: rodar** o teste, `npm run build`, `npm run test:unit` e os testes vizinhos `gestao-adm`, `app-cel-qr`, `bk-celular`, `app-cel-site`, `sim-linha`. Esperado: todos passam.
- [ ] **Step 7: commit** só de `motor/portal`, teste e registro.

### Task 2: Linha, quem usa e módulos visíveis

**Files:**
- Modify: bloco `celular/linha`
- Create: `testes/plataforma/celular-perfis.cjs`; registrar em `scripts/testar-plataforma.mjs`

**Interfaces:**
- Consumes: `gente` e `perfis` da Task 1.
- Produces: `window.VAC_PERF` com `eu() → {id,n,t,p,perfil}|null`, `ve(mod) → boolean`, `envia() → boolean`, `gente() → array`, `turno(t) → array`. A entrega 2 usa esses nomes.
- Armazenamento: `linha.gente = {geradoEm,gente,perfis}`, `linha.eu` (ID), `linha.eu.depois='1'` quando escolheu Agora não.

- [ ] **Step 1: teste que falha**, com página gerada e viewport 390x844, cobrindo as assertivas dos passos 3 a 7 e as cinco linhas de Review Focus.
- [ ] **Step 2: rodar** e ver falhar.
- [ ] **Step 3: guardar a gente.** `QR.aplicar` grava `linha.gente` quando o pacote traz `gente`; sem `gente`, mantém a atual. Vale a mais nova entre a guardada e a embutida (mesma regra de `metaAtual`). `QR.cadastro()` (transmissão entre celulares) repassa `gente` e `perfis`.
- [ ] **Step 4: tela "Quem usa este celular?"** (tela 2 da prévia): aparece ao abrir quando há gente e não há `linha.eu` válido. Busca por nome, lista agrupada por turno, sugestão de `mt.operadorId` ou `mm.tecId` no topo ("É você?"), confirmação ao tocar e botão "Agora não" (mostra todos os módulos, como hoje, e não insiste até o próximo cadastro ou até o toque em Dados e envio). Homônimos: mostrar perfil e turno.
- [ ] **Step 5: Dados e envio** ganha a linha "Quem usa: Nome" com Trocar, que pede confirmação. Trocar não apaga nem renomeia nada de `mt.` ou `mm.`.
- [ ] **Step 6: módulos visíveis.** Cartões, "Abrir direto no último módulo", `linha.ir`, `linha.receber`, e o aviso de falta de cadastro respeitam `PERF.ve`. `p.sub` mostra "Nome · Perfil · Turno" quando identificado, senão "Escolha o módulo". `M.op` e `M.man` continuam lidos para contrato, QR e backup: não apagar de `M`. Nenhum módulo: aviso "Seu perfil não tem módulo no celular. Peça à Administração."
- [ ] **Step 7: um módulo só** abre direto, uma vez por abertura do app (marca em `sessionStorage`), com as mesmas esperas de `lembrar` (instalação, backup devido, aviso). Home mostra o menu.
- [ ] **Step 8: rodar** o teste, `npm run build`, `npm run test:unit`, `npm run test:celular` e todos os testes `app-cel-*`, `bk-*`, `linha-abertas`, `linha-ux-242`, `linha-voltar`, `gestao-adm`, `modelos-*`. Esperado: todos passam.
- [ ] **Step 9: commit** só de `celular/linha`, teste e registro.

### Task 3: documentação e simulação

**Files:**
- Modify: `CELULAR/LEIAME.md`, `docs/FUNCIONALIDADES.md`, `PENDENCIAS.md`
- Create: `testes/plataforma/celular-perfis-simulacao.cjs`; registrar

- [ ] **Step 1: simulação** com 12 pessoas em 3 turnos e 6 perfis: cada celular recebe o mesmo cadastro, se identifica, vê só o seu; troca de perfil num cadastro novo muda os módulos; um celular com turno não enviado perde o módulo Operação e o backup ainda leva o turno.
- [ ] **Step 2: docs** curtas: como configurar, como identificar, limite de segurança, Operador II com código contendo `OPER`.
- [ ] **Step 3: rodar** a simulação e `node scripts/auditar-docs.mjs --so links`. Esperado: passa, 0 erro.
- [ ] **Step 4: commit.**
