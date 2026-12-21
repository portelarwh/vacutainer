# Simulador do Linha e roteiro de implantação · plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** testar o app Linha no computador, dentro da Administração, num celular desenhado na tela, e acompanhar a implantação de cada versão por aparelho.

**Architecture:**
- **Simulador:** monta o Linha com `MT_APP.gerarLinha(D)`, a mesma função de "Gerar Linha.html". Antes dos scripts do Linha entra um prelúdio que prefixa o `localStorage` e o `indexedDB`, a mesma técnica do `vacDemo` (comum/bases). O resultado roda num `<iframe srcdoc>` da Administração.
- **Transmissão:** o envio do celular é interceptado em `VAC_LINHA_ENV.partesQR` e vai para uma caixa própria e fictícia (`vac.celCaixa.sim`). Do lado da plataforma, os pacotes entram pelo `VAC_LINHA_QR.aplicar`.
- **Roteiro:** é um segundo HTML gerado por `scripts/homologacao.mjs` a partir do bloco `implantacao` do `<versão>.json`.

**Tech Stack:** JavaScript ES2022 nos blocos do `Plataforma.html`, Node 22 e Playwright 1.63.0 (testes), `node:test` (unitários).

**Spec:** [docs/superpowers/specs/2026-12-21-simulador-linha-roteiro-design.md](../specs/2026-12-21-simulador-linha-roteiro-design.md)

## Global Constraints

- Plataforma 3.2.130. O Linha continua na 2.42.0: nenhuma mudança em `celular/*`. Se for inevitável, parar e perguntar ao responsável.
- Nenhum caminho do simulador grava em base: nada na caixa real `vac.celCaixa`, nos contadores, no arquivo exportado nem em `CelImp`, `EqImp` ou nas propostas da Linha 360°.
- Edição de bloco:
  - extrair: `node scripts/bloco.mjs <bloco> > arq`;
  - gravar de volta: `node scripts/bloco.mjs <bloco> arq`;
  - depois: `npm run atualizar:metadados` e `npm run build`.
- Testes sem internet (`testes/http-local.cjs`) e dados de teste fictícios.
- Texto da tela em português, frases curtas; alvo de toque de no mínimo 44 px.
- O simulador só é montado quando o usuário abre a seção. Abrir a Administração não fica mais lento.
- Uma versão nova pede:
  - `NOVIDADES` 3.2.130 em primeiro lugar (motor/portal);
  - `VERSION` em modulo/App;
  - versão em `package.json` e `package-lock.json`;
  - checklist `homologacao/3.2.130.json`.

## Review Focus

1. **Linha.html da pasta mais antigo**, sem `VAC_LINHA_ENV` ou sem `VAC_LINHA_QR`: os botões de transmissão ficam desabilitados com o motivo e não há erro de JavaScript. Teste na Tarefa 5.
2. **Zerar**: apaga só as chaves `vac.sim.linha.` e os bancos IndexedDB com esse prefixo. As chaves da plataforma e de um Linha real no mesmo navegador ficam iguais. Teste na Tarefa 3.
3. **Troca entre "Cadastro de hoje" e "Demonstração"**: confirmar zera o celular simulado; cancelar mantém tudo. Teste na Tarefa 4.
4. **Administração sem cadastro lido** (`Cad.D` vazio): só "Demonstração" fica habilitada, com o aviso "Sem cadastro: use a demonstração". Teste na Tarefa 4.
5. **Item do simulador nunca vira gravação**: depois de um envio do simulador, `vacCelCaixa.lista()`, os contadores de pendentes de Importações e a lista da Produção (`CelImp`) ficam iguais a antes. O botão "Limpar" da caixa real não apaga a caixa do simulador. Teste na Tarefa 2.

---

### Task 1: Roteiro de implantação em `homologacao/`

**Files:**
- Modify: `scripts/homologacao.mjs`, `homologacao/LEIAME.md`, `homologacao/3.2.129.json`
- Create (gerado): `homologacao/Implantacao-3.2.129.html`
- Test: `testes/plataforma/homologacao.test.mjs`

**Interfaces:**
- Produces:
  - `validarImplantacao(imp) -> string[]`
  - `gerarImplantacaoHtml(doc) -> string`
  - bloco JSON opcional `implantacao: { passos: [{id, tit, como}], porAparelho: [{id, tit, como}] }`
  - chaves no navegador: `vac-implantacao-aparelhos` (lista de nomes, vale para todas as versões) e `vac-implantacao-<versão>` (marcações).

- [ ] **Step 1:** Testes novos em `homologacao.test.mjs`:
  - `'roteiro <v>: HTML em dia'`: para cada versão com `implantacao`, o arquivo `homologacao/Implantacao-<v>.html` é igual a `gerarImplantacaoHtml(doc(v))`, sem `https?://`, sem `fetch(`, sem `showDirectoryPicker`;
  - `'validarImplantacao recusa passo sem título e id repetido'`: retorna erros com "passo sem título" e "passo repetido";
  - `'checklist e roteiro se ligam'`: o checklist de uma versão com `implantacao` contém `href="Implantacao-<v>.html"`, e o roteiro contém `href="Homologacao-<v>.html"`.
- [ ] **Step 2:** Rodar `node --test testes/plataforma/homologacao.test.mjs`. Esperado: FAIL (`gerarImplantacaoHtml` não existe).
- [ ] **Step 3: Gerador** (`scripts/homologacao.mjs`):
  - implementar `validarImplantacao` e `gerarImplantacaoHtml`;
  - chamar `validarImplantacao` dentro de `validar(doc)` quando houver `doc.implantacao`;
  - a geração e o `--verificar` passam a cobrir também o roteiro;
  - no checklist, um link "Roteiro de implantação" no cabeçalho quando existe `implantacao`.
- [ ] **Step 4: Página do roteiro** (mesmo visual do checklist):
  - topo com o título "Implantação · plataforma <v> · Linha <linha>" e a barra de progresso;
  - "Passos gerais": caixa de marcar, com "como fazer";
  - "Aparelhos": campo para adicionar e botão para remover. A lista fica em `vac-implantacao-aparelhos`;
  - quadro "aparelho × passo": cada célula alterna Falta → Feito → Não se aplica;
  - filtro "Só quem falta";
  - botão "Gerar relatório", com Copiar e Baixar .md. O Baixar some dentro de quadro, como no checklist.
- [ ] **Step 5: Bloco no `homologacao/3.2.129.json`:**
  - `passos`:
    - `RCP` Implantar o receptor v6 no Apps Script;
    - `PAG` Republicar a página do Linha (GitHub › Actions › App da linha);
    - `GER` Gerar o Linha.html na Administração.
  - `porAparelho`:
    - `LIN` Linha.html 2.42.0 instalado (rodapé "versão 2.42.0");
    - `CON` Testar conexão OK;
    - `MOD` Modelos de checklist recebidos.
  - Os textos de "como" saem dos itens RECEPTOR-V6, LINHA-242 e PAG-LINHA do mesmo arquivo.
- [ ] **Step 6:** Rodar `node scripts/homologacao.mjs` e depois `node --test testes/plataforma/homologacao.test.mjs`. Esperado: PASS. Abrir no Chromium em 1280 e 390 px e conferir: sem erro de JavaScript e sem rolagem lateral.
- [ ] **Step 7:** No `LEIAME.md`, acrescentar a seção "Roteiro de implantação" (formato do bloco e chaves). Commit: `homologacao: roteiro de implantação por aparelho (3.2.129)`.

### Task 2: Caixa fictícia do simulador

**Files:**
- Modify: `comum/bases` (`vacCelCaixa`, perto da linha 1487 do HTML), `motor/portal` (`viewImpCelular`)
- Test: `testes/plataforma/sim-linha.cjs` (novo, registrado na lista do `scripts/testar-plataforma.mjs`)

**Interfaces:**
- Produces: `vacCelCaixa.sim = { K: 'vac.celCaixa.sim', receber(P) -> {n:number}, lista() -> item[], limpar() -> void }`.
  - Cada item é `{k, tipo, p, recebidoEm, ficticio: true}`.
  - Reaproveita `vacCelCaixa.itens(P)` para validar o pacote.
  - Nunca toca em `vacCelCaixa.chave()`.

- [ ] **Step 1:** `sim-linha.cjs`, parte "caixa", com `?demo=1#/portal` e relógio fixo em `2026-11-20T10:00:00`, igual ao `app-cel-linha.cjs`:
  - `vacCelCaixa.sim.receber(pacote 'linha-plataforma' com 1 turno e 1 atendimento)` resulta em `sim.lista().length === 2`;
  - `vacCelCaixa.lista()`, `vacCelCaixa.pendentes('mt')` e `pendentes('mm')` ficam iguais a antes;
  - em Importações › 07, aparece o cartão `#icSim` com "Simulador · fictício", 2 linhas e nenhum botão ou link de gravar;
  - `#icLimpar` não muda `sim.lista()`;
  - `vacCelCaixa.sim.limpar()` deixa `sim.lista().length === 0`.
- [ ] **Step 2:** Rodar `node testes/plataforma/sim-linha.cjs`. Esperado: FAIL (`vacCelCaixa.sim` indefinido).
- [ ] **Step 3:** Implementar `vacCelCaixa.sim` (comum/bases) e o cartão `#icSim` em `viewImpCelular` (motor/portal). O cartão:
  - só aparece com itens;
  - mostra a tabela "Recebido / Origem / O quê";
  - tem o texto "Itens do simulador. Não gravam nas bases.";
  - tem um botão "Limpar simulador".
- [ ] **Step 4:** Atualizar metadados, build e rodar `node testes/plataforma/sim-linha.cjs`, `imp-celular.cjs` e `imp-celular-maquina.cjs`. Esperado: PASS nos três.
- [ ] **Step 5:** Commit: `simulador: caixa fictícia separada na Importação via celular`.

### Task 3: Montagem isolada do Linha

**Files:**
- Modify: `motor/portal` (novo objeto `SimLinha` perto de `MT_APP`)
- Test: `testes/plataforma/sim-linha.cjs`, parte "montagem"

**Interfaces:**
- Consumes: `MT_APP.gerarLinha(D) -> string`.
- Produces:
  - `SimLinha.PREFIXO = 'vac.sim.linha.'`;
  - `SimLinha.prelude(modo) -> string`, um `<script>` que, dentro do quadro:
    - troca `window.localStorage` por um Storage com prefixo `vac.sim.linha.<modo>.`;
    - prefixa `indexedDB.open` e `indexedDB.deleteDatabase`;
    - copia a técnica do `vacDemo`, comum/bases, perto da linha 560 do HTML;
  - `SimLinha.html(D, modo) -> string`: `gerarLinha(D)` com o prelúdio logo depois de `<head>`;
  - `SimLinha.zerar(modo) -> Promise<void>`: apaga as chaves e os bancos do prefixo;
  - `modo` vale `'hoje'` ou `'demo'`.

- [ ] **Step 1:** Testes da parte "montagem":
  - com relógio fixo, `SimLinha.html(D,'hoje')` sem o prelúdio é `===` a `MT_APP.gerarLinha(D)`;
  - abrir o quadro, entrar na Operação e salvar um rascunho; antes e depois, as chaves do `localStorage` da plataforma fora de `vac.sim.linha.` ficam iguais;
  - as chaves gravadas pelo Linha começam com `vac.sim.linha.hoje.`;
  - depois de `SimLinha.zerar('hoje')`, nenhuma chave com esse prefixo e `indexedDB.databases()` sem nomes com esse prefixo;
  - uma chave `linha.dia` criada antes no `localStorage` real continua igual.
- [ ] **Step 2:** Rodar. Esperado: FAIL (`SimLinha` indefinido).
- [ ] **Step 3:** Implementar `SimLinha.prelude`, `SimLinha.html` e `SimLinha.zerar` como nas Interfaces.
- [ ] **Step 4:** Atualizar metadados, build e rodar `sim-linha.cjs` e `app-cel-linha.cjs`. Esperado: PASS.
- [ ] **Step 5:** Commit: `simulador: Linha montado com armazenamento próprio`.

### Task 4: Tela do simulador e dados de demonstração

**Files:**
- Modify: `motor/portal` (`cadApps`: novo cartão `#simLinha`; `SimLinha.abrir(el)`, `SimLinha.demo(win)`), `comum/bases` (`vacDemo.cadastro()` se ainda não existir: devolve uma cópia de `cenario.bases.cad`)
- Test: `testes/plataforma/sim-linha.cjs`, parte "tela"

**Interfaces:**
- Consumes: `SimLinha.html` e `SimLinha.zerar` (Tarefa 3); `vacDemo.ler('cad')` ou `vacDemo.cadastro()`.
- Produces:
  - `SimLinha.estado = {modo, aparelho: 'android'|'iphone'|'tablet', deitado: boolean}`, guardado em `vac.sim.estado`;
  - `SimLinha.demo(win) -> Promise<{turnos:number, atend:number, rotinas:number}>`;
  - quadro `#simLinhaFrame`.

- [ ] **Step 1:** Testes da parte "tela":
  - o cartão `#simLinha` fica fechado até clicar em `#simAbrir`; antes disso não existe nenhum `iframe` de simulador;
  - os botões `[data-simap=android|iphone|tablet]` dão ao quadro 360×800, 390×844 e 800×1280;
  - `#simGirar` troca largura e altura;
  - com a janela de 1440×900, a moldura cabe na tela, com escala de no máximo 1;
  - "Demonstração" carrega o Linha com o cadastro fictício. `SimLinha.demo` devolve `turnos >= 3`, `atend >= 6` e `rotinas >= 2`;
  - na Operação aparece ao menos um turno fechado e um aberto; na Manutenção, atendimentos em pelo menos 2 situações; o módulo Indicadores mostra o dia;
  - trocar o modo chama `confirm`; aceitar zera o simulador e cancelar mantém (Review Focus 3);
  - com `Cad.D` vazio, `[data-simmodo=hoje]` fica desabilitado e aparece o texto "Sem cadastro: use a demonstração" (Review Focus 4);
  - nenhum erro de JavaScript e nenhum pedido externo.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3: Cartão `#simLinha`** em `cadApps`, conforme a tela aprovada no protótipo (aparelho, qual Linha, dados, transmissão e "já existe hoje"):
  - escala com `transform: scale()`;
  - o modo e o aparelho ficam em `SimLinha.estado`.
- [ ] **Step 4: `SimLinha.demo(win)`:**
  - os pacotes entram por `win.VAC_LINHA_QR.aplicar`: `linha-dia` a partir de `MT_APP.pacoteDia()` com o cadastro fictício, `linha-os` com 3 OS fictícias e `linha-modelos`;
  - turnos, atendimentos e rotinas são escritos nas chaves que o Linha lê (`mt.turnos`, `mm.atend`, `mm.rotinas`), no formato que `envItens` lê em celular/linha;
  - IDs de pessoas e máquinas vêm do cadastro fictício.
- [ ] **Step 5: Perfil.** Operador e Técnico só escolhem o módulo de abertura. ADM: o Linha exige o Drive configurado (`GD.adm()` em celular/linha). Nesta versão o botão ADM aparece desabilitado, com o texto "ADM precisa do Drive configurado: fora do simulador nesta versão".
- [ ] **Step 6:** Atualizar metadados, build e rodar `sim-linha.cjs` e `desempenho-abas.cjs`. Esperado: PASS.
- [ ] **Step 7:** Commit: `simulador: tela na Administração e dados de demonstração`.

### Task 5: Transmissão sem QR e Linha.html da pasta

**Files:**
- Modify: `motor/portal` (`SimLinha.ligarEnvio(win)`, `SimLinha.receber(win, pacote)`, `SimLinha.daPasta()`)
- Test: `testes/plataforma/sim-linha.cjs`, parte "transmissão"

**Interfaces:**
- Consumes: `vacCelCaixa.sim.receber` (Tarefa 2); `MT_APP.pacoteDia()`; `win.VAC_LINHA_ENV.partesQR(obj, tam)`; `win.VAC_LINHA_QR.aplicar(o)`.
- Produces:
  - `SimLinha.ligarEnvio(win) -> boolean`: embrulha `partesQR`, de modo que um pacote `a==='linha-plataforma'` também chame `vacCelCaixa.sim.receber(obj)`. Devolve `false` sem os ganchos;
  - `SimLinha.daPasta() -> Promise<string|null>`: o texto de `Linha.html` na raiz da pasta conectada, ou `null`.

- [ ] **Step 1:** Testes da parte "transmissão":
  - no Linha simulado: menu › Enviar para a plataforma › gerar o QR. A caixa do simulador ganha os itens, e `vacCelCaixa.lista()` não muda;
  - o botão `#simDia` aplica o dia; o módulo Indicadores mostra a data do pacote;
  - `#simArq` com um arquivo `linha-mapa` fictício troca o mapa no celular simulado;
  - `#simQR` mostra um SVG de QR;
  - com uma pasta fictícia contendo um `Linha.html` antigo, sem `VAC_LINHA_ENV`:
    - a opção "Linha.html da pasta" aparece;
    - os botões `#simDia`, `#simArq` e "Celular → plataforma" ficam desabilitados com o texto "Este Linha é antigo: transmissão só pelo QR real";
    - não há erro de JavaScript (Review Focus 1).
  - sem `Linha.html` na pasta, a opção não aparece.
- [ ] **Step 2:** Rodar. Esperado: FAIL.
- [ ] **Step 3:** Implementar `ligarEnvio`, `receber`, `daPasta` e os botões `#simDia`, `#simArq` e `#simQR`. O `Linha.html` da pasta também passa pelo prelúdio da Tarefa 3, com o modo `'pasta'`.
- [ ] **Step 4:** Atualizar metadados, build e rodar `sim-linha.cjs`, `imp-celular.cjs` e `app-cel-linha.cjs`. Esperado: PASS.
- [ ] **Step 5:** Commit: `simulador: transmissão sem QR e Linha.html da pasta`.

### Task 6: Versão 3.2.130, documentação e regressão

**Files:**
- Modify:
  - `motor/portal` (`NOVIDADES`);
  - `modulo/App` (`VERSION`);
  - `package.json` e `package-lock.json`;
  - `PENDENCIAS.md`;
  - `docs/FUNCIONALIDADES.md` (nova entrada SIM-LIN-01);
  - `CELULAR/LEIAME.md` (como testar no simulador).
- Create: `homologacao/3.2.130.json` e o HTML gerado
- Test: `npm run test:unit`, `npm test`, `npm run test:plataforma`, `npm run test:reprodutibilidade`

- [ ] **Step 1:** `NOVIDADES` 3.2.130:
  - `['novo','Administração › Apps de celular: simulador do Linha. Android, iPhone ou tablet na tela, com o cadastro de hoje ou a demonstração.']`;
  - `['novo','Simulador: envio do celular sem QR para uma caixa fictícia, que nunca grava nas bases; dia e arquivos chegam ao celular simulado.']`;
  - `['novo','Roteiro de implantação por aparelho, junto do checklist de homologação.']`.

  Atualizar VERSION e package para 3.2.130.
- [ ] **Step 2:** `node scripts/homologacao.mjs nova` e completar "como testar" e "esperado" de cada novidade. Incluir no grupo Pedidos novos os itens PED-* da 3.2.129. Depois `node scripts/homologacao.mjs`.
- [ ] **Step 3:** Rodar `npm run atualizar:metadados`, `npm run build`, `npm run auditar:docs` (0 erros) e a regressão completa. Esperado:
  - unit 100%;
  - `tudo.js` 69/69;
  - plataforma com 0 falhas, incluindo `sim-linha`;
  - reprodutibilidade OK.
- [ ] **Step 4:** Revisão independente do ramo inteiro e prints antes/depois da Administração › Apps de celular.
- [ ] **Step 5:** Commit, push e PR em rascunho.
