# Árvore de equipamentos · Entrega 2 (mapa único e por nível) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Linha 360° passa a ser o único lugar do "onde está" de cada equipamento. O mapa mostra mais detalhe conforme o zoom e acha qualquer equipamento em poucos cliques.

**Architecture:**
- **Auxiliar compartilhado `vacMapa` (comum/bases):** concentra as regras puras de nível, zoom e polígono. O celular (entrega 5) vai reusá-lo.
- **motor/linha:**
  - grava o vínculo só em `pontos[].equipamentos`;
  - desenha pinos por nível, com o contorno do pai;
  - ganha o painel "Equipamentos", a rota `#foco=` e o menu "vincular ou criar";
  - amplia o export de forma aditiva.
- **motor/portal:** só três mudanças:
  - devolve o código criado na volta para a Linha 360° (`&eq=`);
  - aceita o `pai` sugerido no pedido de criação;
  - Novidades.

**Tech Stack:**
- HTML único `Plataforma.html`, editado bloco a bloco: `node scripts/bloco.mjs <bloco> > arq` e depois `node scripts/bloco.mjs <bloco> arq`.
- JavaScript ES2022.
- Testes Node (`node --test`) e Playwright 1.63.0 (`testes/plataforma/*.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md` (seções "Entrega 2", "Calls do construtor" e "Respostas à revisão do construtor").

**Base:** main já com o PR #351 (3.2.132). Não criar a branch nem editar `Plataforma.html` antes disso.

## Global Constraints

- **Regra 1:** só a Linha 360° grava `linha360-base.json`, e só a Administração grava `vacutainer-cadastros.json`. A Linha 360° lê o cadastro por `vacCad()`.
- **Regra 7:** nenhuma fórmula, ITP, Utilização, estado, turno, parada ou OEE muda. As camadas ITP, Utilização, Estado e Fluxo continuam iguais; a visibilidade por nível só se aplica por cima delas.
- **Regra 10 (base limpa):**
  - o `schemaVersion` da Linha 360° continua **1**;
  - campos novos são aditivos (`pol` no ponto);
  - `pontoLinha360` é lido só como **sugestão**, nunca como vínculo.
- **Exports aditivos:** `exportsVersion` continua 1. O campo `pontos[].equipamentos` do export mantém o significado de hoje (gravados ou sugeridos) e ganha a marca `sugerido`.
- **Um equipamento fica em no máximo um ponto.** Vincular a outro ponto tira do anterior, com aviso.
- **Limites de zoom** (constantes num só lugar, `vacMapa.ZOOM`):
  - nível 1: sempre visível;
  - nível 2: zoom ≥ 1,5 (150%);
  - nível 3: zoom ≥ 3 (300%);
  - nível 4 em diante: zoom ≥ `Math.min(5, zMax())`.
- **Nível do ponto** = menor nível (`vacArvore(...).nivel`) entre os equipamentos dele. Ponto sem equipamento é nível 1.
- **Sempre visíveis**, em qualquer zoom:
  - o ponto selecionado (`App.sel`);
  - os pontos do resultado da busca do painel;
  - o ponto focado por `#foco=`.
- **Pendência nova:** `{sev:2,tipo:'equipamentoSemLocal',txt,link:'aba=config&semlocal=1'}`. Conta só equipamento ativo de `tipo:'equipamento'` sem pino próprio **e** sem ancestral com pino. Filho de pai com pino herda o local.
- **Versões:**
  - plataforma **3.2.133**, primeira entrada de `NOVIDADES`;
  - Linha 360° **3.11.0** (`PAGE.versao`, `APP_VERSION`, `VERSOES`, manifesto);
  - checklist de homologação 3.2.133 gerado pelo script.
- **Números nunca reservados:** não usar 3.2.132. Não mexer em celular/* nem no pacote `linha-mapa` (são da entrega 5).
- Depois de mexer no código incorporado: `npm run atualizar:metadados`.
- Testes sem internet.
- Textos de tela em português, frases curtas.
- Aparência pela skill padrao-visual (`node scripts/varredura-visual.mjs --modulo "Linha 360°" --aba mapa`).

## Review Focus

1. **Cadastro com equipamentos sem nenhum `pai`** (o de hoje): o mapa abre igual ao atual. Todos os pontos são nível 1 e visíveis em 100%; nenhum pino some.
2. **Ponto com equipamentos de níveis diferentes** (pai e filho no mesmo pino): o nível é o menor, e o pino aparece no zoom do pai.
3. **Equipamento do `#foco=` desativado, inexistente ou sem local:**
   - o mapa abre sem erro;
   - o painel abre filtrado no código e mostra "sem local" ou "não encontrado";
   - nada é gravado.
4. **Vincular a outro ponto um equipamento já vinculado:** sai do ponto anterior, com aviso. Nenhum ponto fica com o mesmo código duas vezes, inclusive pela tabela de Configuração.
5. **Pasta antiga com vínculos só por `pontoLinha360`:**
   - aparecem como "sugerido";
   - "Gravar vínculos sugeridos" grava uma vez;
   - nada se perde e nada é gravado sem o clique.

---

### Task 1: Auxiliar `vacMapa` (comum/bases)

**Files:**
- Modify: `Plataforma.html`, bloco `comum/bases`. Acrescentar logo depois de `vacArvore`.
- Create: `testes/plataforma/vac-mapa.test.mjs` (molde: `testes/plataforma/vac-arvore.test.mjs`, que extrai `comum/bases` com `vm`).

**Interfaces:**
- Consumes: `vacArvore(equipamentos)`, com `nivel(cod)` = profundidade (1 = sem pai).
- Produces (objeto global `vacMapa`):
  - `ZOOM = {2:1.5, 3:3, 4:5}`;
  - `minZoom(nivel:number, zMax:number) → number`: 1 se nível ≤ 1; `ZOOM[2]`; `ZOOM[3]`; `Math.min(ZOOM[4], zMax)` se nível ≥ 4;
  - `visivel(nivel, zoom, zMax) → boolean`: `zoom >= minZoom(nivel, zMax) - 1e-9`;
  - `nivelPonto(cods:string[], arv) → number`: menor `arv.nivel(c)` entre os códigos que `arv` conhece; 1 se vazio ou se nenhum é conhecido;
  - `vertices(pol:string) → [[x,y]]`: formato `'x,y x,y …'` em %, o mesmo de `lerVertices` da Linha 360°;
  - `dentro(x, y, pol) → boolean`: ray casting; `false` para polígono com menos de 3 vértices;
  - `caixa(pol) → {x0,y0,x1,y1} | null`;
  - `enquadrar(cx:{x0,y0,x1,y1}, zMax) → {z, x, y}`:
    - `z = clamp(min(100/((x1-x0)*1.2), 100/((y1-y0)*1.2)), 1, zMax)`;
    - `x,y` = centro da caixa;
    - lado 0 conta como 1%.

- [ ] **Step 1: Write the failing test.** Em `vac-mapa.test.mjs`, um teste por função:
  - `minZoom(1,8)===1`, `minZoom(2,8)===1.5`, `minZoom(3,8)===3`, `minZoom(4,8)===5`, `minZoom(6,4)===4`;
  - `visivel(2,1.5,8)===true`, `visivel(2,1.49,8)===false`, `visivel(4,4,4)===true`;
  - `nivelPonto(['B'],arv)===2` com A pai de B;
  - `nivelPonto(['A','B'],arv)===1`;
  - `nivelPonto([],arv)===1`;
  - `nivelPonto(['X'],arv)===1`, com X desconhecido;
  - `dentro(50,50,'40,40 60,40 60,60 40,60')===true`;
  - `dentro(10,10,…)===false`;
  - `dentro(1,1,'1,1 2,2')===false`;
  - `caixa('40,40 60,40 60,60')` dá `{x0:40,y0:40,x1:60,y1:60}`;
  - `enquadrar({x0:40,y0:40,x1:60,y1:60},8)` dá `{z:100/24, x:50, y:50}`;
  - `enquadrar({x0:0,y0:0,x1:100,y1:100},8).z===1`.
- [ ] **Step 2: Rodar `node --test testes/plataforma/vac-mapa.test.mjs`.** Expected: FAIL (`vacMapa is not defined`).
- [ ] **Step 3: Implementar `vacMapa` em comum/bases**, como objeto congelado com as funções acima.
- [ ] **Step 4: Rodar o teste e `npm run test:unit`.** Expected: PASS.
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Base comum: vacMapa (nível, zoom e contorno do mapa)"`.

---

### Task 2: Vínculo único, pendência e export (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha`:
  - `eqs()` (~L902), `eqDoPonto` (~L906), `mapaEq()` (~L908);
  - tabela de Configuração e salvar (~L2803-2813, L2870-2873);
  - `calcExports` (~L969-985).
- Create: `testes/plataforma/linha-mapa-unico.cjs` (molde: `linha-pontos.cjs`). Registrar em `scripts/testar-plataforma.mjs` logo depois de `'linha-pontos'`.

**Interfaces:**
- Consumes: `vacMapa` (Task 1), `vacArvore`, `vacCad()`.
- Produces (motor/linha):
  - `eqs()`: passa a devolver também `pai`, `tipo` e `ativo`. Continua só com ativos. Fica também `eqsTodos()`, com todos os equipamentos, para `vacArvore`.
  - `arvEq() → vacArvore(eqsTodos())`, com cache por render.
  - `eqDoPonto(p) → {lista:[cod], sugerido:boolean}`:
    1. Se `Array.isArray(p.equipamentos)`, vale `{lista:p.equipamentos, sugerido:false}`.
    2. Senão, sugestão: os equipamentos com `pontoLinha360===p.id`, mais os achados pelas `chaves`. Se achou algum, `sugerido:true`.
    - O ramo antigo que tratava `pontoLinha360` como vínculo confirmado sai.
  - `pontoDoEq(cod) → id|null`: só vínculos **gravados**.
  - `localDoEq(cod) → {ponto:id|null, herdado:cod|null}`: o próprio ponto; senão, o ponto do ancestral mais próximo com ponto gravado (`herdado` = código desse ancestral).
  - `semLocal() → [cod]`: ativos de `tipo:'equipamento'` com `localDoEq(c).ponto===null`.
  - `vincularEq(cod, pontoId) → Promise<void>`:
    - grava `{k:'ponto',it:{id:pontoId,equipamentos:[...lista,cod]}}`;
    - se o código estava em outro ponto gravado, grava antes esse ponto sem ele e mostra o toast `"EQ31 saiu do Ponto 7 e foi para o Ponto 9."`.
  - `desvincularEq(cod, pontoId)`.
- Export (aditivo), por ponto:
  - `x`, `y`;
  - `pol`, só se houver;
  - `nivel` (`vacMapa.nivelPonto`);
  - `sugerido`, só quando for `true`.
- Export, raiz: `semLocal: semLocal()`.
- Pendência nova, ao lado de `pontoSemEquipamento`:
  - `{sev:2, tipo:'equipamentoSemLocal', txt:'N equipamento(s) sem local no mapa.', link:'aba=config&semlocal=1'}`, só se `semLocal().length>0`;
  - mais o kpi `semLocal`.
- Configuração: botão `#cfGravarSug` "Gravar vínculos sugeridos (N)".
  - Só aparece com N>0 e `fmPode('configurar')`.
  - Grava, numa vez só, `{k:'ponto',it:{id,equipamentos:lista}}` para cada ponto com `sugerido:true`.
  - Respeita "um ponto por equipamento": o primeiro ponto, por `numeroPonto`, vence; os outros perdem o código.
- Tabela de Configuração: ao gravar uma linha com um código que já está em outro ponto gravado, usa `vincularEq` (move e avisa). Não duplica.

- [ ] **Step 1: Write the failing test** `linha-mapa-unico.cjs`, com a demo `?demo=1#/linha` e o cadastro ajustado por `vacCad()` no frame, em partes:
  - **A.** Com `pontoLinha360` no cadastro e `pontos[]` sem `equipamentos`:
    - `eqDoPonto(P(id)).sugerido===true`;
    - `pontoDoEq(cod)===null`;
    - o export marca `sugerido:true`.
  - **B.** Clicar em `#cfGravarSug`:
    - a base grava `equipamentos` no ponto;
    - `pontoDoEq(cod)===id`;
    - o botão some.
  - **C.** `vincularEq('EQ01', outro)`:
    - EQ01 só aparece no ponto novo;
    - houve o toast com "saiu do Ponto";
    - pela tabela de Configuração, o mesmo resultado.
  - **D.** Export:
    - `pontos[0]` tem `x`, `y` e `nivel`;
    - `semLocal` é array;
    - `exportsVersion===1`.
  - **E.** Pendência:
    - com um equipamento ativo sem ponto e sem ancestral com ponto, existe `equipamentoSemLocal` sev 2 com `link:'aba=config&semlocal=1'`;
    - um filho cujo pai tem ponto não entra na lista.
  - **F.** `assert.deepEqual(erros, [])`.
- [ ] **Step 2: Rodar `node testes/plataforma/linha-mapa-unico.cjs`.** Expected: FAIL na parte A.
- [ ] **Step 3: Implementar as interfaces acima no motor/linha.** Trocar `mapaEq()` para usar só vínculos gravados mais sugeridos, como hoje. As camadas usam `mapaEq`; o mapa de pontos de cada código não muda para quem tem vínculo.
- [ ] **Step 4: Rodar o teste novo**, e também `linha-pontos`, `linha-estados`, `linha-ficha`, `equip-planta`, `equip-quadro`, `linha-mapa-pacote` e `equip-mapa-export`. Expected: todos passam (os números das camadas não mudam).
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Linha 360°: um vínculo só por equipamento, sugestões gravadas num clique e pendência de equipamento sem local"`.

---

### Task 3: Criar a partir do mapa volta com o código e o pai sugerido (motor/portal + motor/linha)

**Files:**
- Modify: `Plataforma.html`:
  - `motor/linha`: `abrirEquipamento` (~L2667) e `rota()` (~L2895);
  - `motor/portal`: `cadRota` (~P3257-3275) e `irVoltar` (~P4159-4163).
- Test: `testes/plataforma/linha-mapa-unico.cjs`, parte G.

**Interfaces:**
- Consumes: `vincularEq` (Task 2), `vacMapa.dentro` (Task 1), `pol` do ponto (Task 4 grava; aqui só se lê se existir).
- Produces:
  - **Pedido `localStorage['linha.criarEquipamento']`** ganha `pai` (código ou `null`), o pai sugerido:
    1. o pai do contorno onde se clicou: o ponto com `pol` cujo `vacMapa.dentro` é verdadeiro e cujo equipamento de menor nível é o pai;
    2. senão, `null`.
  - **Portal `cadRota`:** põe `pai` no `preset` quando o pedido tem `pai` e esse código existe ativo no cadastro.
  - **Portal `irVoltar`:** depois de gravar um equipamento criado por esse pedido, a volta fica `aba=config&ponto=<id>&eq=<COD>`. Se fechou sem salvar, não leva `&eq`.
  - **Linha `rota()`:** entende `&eq=COD` junto de `aba=config&ponto=ID`. Se COD existe ativo no cadastro e o ponto existe, chama `vincularEq(COD, ID)` uma vez (idempotente: se já está lá, não grava).

- [ ] **Step 1: Write the failing test** (parte G, Playwright):
  1. criar o pedido como `abrirEquipamento` faz, com `pai:'EQ01'`;
  2. navegar a casca para a rota do Portal;
  3. criar pela ficha;
  4. conferir que o equipamento novo tem `pai:'EQ01'`;
  5. conferir que, de volta na Linha 360°, `pontoDoEq(novo)===id`.

  Variante: fechar sem salvar não grava vínculo.
- [ ] **Step 2: Rodar o teste.** Expected: FAIL (`pai` ausente e vínculo não gravado).
- [ ] **Step 3: Implementar** as quatro mudanças acima.
- [ ] **Step 4: Rodar** `linha-mapa-unico.cjs`, `eq-arvore.cjs` e `linha-pontos.cjs`. Expected: PASS.
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Linha 360° e Administração: equipamento criado no mapa volta com o código e o pai sugerido"`.

---

### Task 4: Nível por zoom e contorno do pai (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha`:
  - `plantaHtml` (~L2465-2496): pinos e polígonos;
  - `iniciarContorno`, `ligarContorno` e salvar do desenho (~L2737-2797, L2857-2864);
  - CSS `.l3-pin` (~L187);
  - `ligar()` (~L2834-2839): cliques.
- Create: `testes/plataforma/linha-mapa-nivel.cjs`, registrado depois de `'linha-mapa-unico'`.

**Interfaces:**
- Consumes: `vacMapa` (Task 1), `arvEq()` e `eqDoPonto` (Task 2).
- Produces:
  - `nivelDoPonto(p) → number`: `vacMapa.nivelPonto(eqDoPonto(p).lista, arvEq())`.
  - `pinoVisivel(p, modo) → boolean`: verdadeiro se qualquer um vale:
    - `modo==='config'`;
    - `vacMapa.visivel(nivelDoPonto(p), App.zoom, zMax())`;
    - `p.id===App.sel`;
    - `App.achados?.has(p.id)` (Task 5).
  - **Pinos:**
    - classe `lv2` (28 px) para nível 2 e `lv3` (22 px) para nível ≥ 3; nível 1 continua com 34 px;
    - pino invisível não é desenhado.
  - **Contorno do pai:**
    - `App.desenho` ganha `alvo:'area'|'ponto'`, e `iniciarContorno` passa a aceitar um ponto;
    - salvar grava `{k:'ponto',it:{id,pol}}` quando `alvo==='ponto'`;
    - o menu do ponto em Configuração ganha "Desenhar contorno" e "Redesenhar contorno".
  - **Desenho do contorno:**
    - `<polygon class="pcont" data-pcont="<id>">`, com traço leve e o nome do primeiro equipamento de menor nível;
    - aparece na Visão e em Configuração, sem a classe `.zona`;
    - as áreas de processo não mudam.
  - `enquadrarPonto(id)`:
    - se o ponto tem `pol`, aplica `vacMapa.enquadrar(vacMapa.caixa(pol), zMax())` com `focar(x, y, z)`;
    - senão, `focar(p.x, p.y, vacMapa.minZoom(nivelDoPonto(p)+1, zMax()))`.
  - **Visão da linha:** clicar no contorno ou no pino de um ponto cujo equipamento tem filhos (`arvEq().filhos(c).length>0`) seleciona o ponto **e** chama `enquadrarPonto`. O clique nos outros pinos continua como hoje.

- [ ] **Step 1: Write the failing test** `linha-mapa-nivel.cjs`:
  - **A.** Sem `pai` no cadastro, em 100%: o número de `[data-pin]` na Visão é igual ao número de pontos com fluxo visível (o mesmo de hoje).
  - **B.** Com EQ02 filho de EQ01, cada um no seu ponto, em 100%:
    - o pino de EQ02 não aparece;
    - em 150%, aparece com a classe `lv2`.
  - **C.** Neto (nível 3): aparece só com zoom ≥ 3.
  - **D.** Ponto selecionado de nível 2 em 100%: visível.
  - **E.** Desenhar contorno em Configuração:
    - clicar 4 vértices e salvar;
    - a base tem `pol` no ponto;
    - existe `[data-pcont]` na Visão.
  - **F.** Na Visão, clicar `[data-pcont]` faz `App.zoom` ficar > 1 e o pino do filho aparecer.
  - **G.** Camadas ITP, Estado e Fluxo: os mesmos valores `.vl` de antes nos pinos visíveis (comparar com uma leitura antes de criar o `pai`).
  - **H.** Sem erros.
- [ ] **Step 2: Rodar.** Expected: FAIL na parte B.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar** `linha-mapa-nivel.cjs`, `linha-fotos.cjs` (zoom até 800%), `linha-estados.cjs` e `linha-pontos.cjs`. Expected: PASS.
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Linha 360°: pinos por nível de zoom e contorno do equipamento pai"`.

---

### Task 5: Achar rápido: hover, painel Equipamentos, busca e `#foco=` (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha`:
  - `plantaHtml` (o `title` dos pinos);
  - `vMapa` (~L2557) e `vConfig` (~L2790): painel lateral;
  - `rota()` (~L2895);
  - `PAGE.busca` (~L2903).
- Create: `testes/plataforma/linha-mapa-achar.cjs`, registrado depois de `'linha-mapa-nivel'`.

**Interfaces:**
- Consumes: `localDoEq`, `semLocal`, `pontoDoEq` e `arvEq` (Task 2); `pinoVisivel` e `enquadrarPonto` (Task 4).
- Produces:
  - **Hover:** `title` e `aria-label` do pino = `Ponto N · EQ31 Elevador · EQ32 Talha`, mais o caminho do pai do primeiro equipamento (`Área Trayloader › Elevador`) quando ele tiver pai. Vale na Visão e em Configuração.
  - **Painel `aside#eqPainel`:**
    - botão `#eqPainelAbre` "Equipamentos" na barra do mapa (Visão e Configuração); estado em `App.eqPainel` (aberto ou fechado);
    - busca `#eqBusca` por código, nome ou apelido;
    - filtros `[data-eqf="todos"|"semlocal"|"herdado"]` (Todos · Sem local · Sem pino próprio);
    - lista em árvore com `[data-eqfoco="<COD>"]` e a indicação de local `Ponto N`, `dentro de <pai>` ou `sem local`;
    - a busca preenche `App.achados = Set(ids de ponto)`.
  - `focarEq(cod)`:
    - ponto = `localDoEq(cod).ponto`;
    - se existe: `App.sel` = ponto, depois `enquadrarPonto`, e o painel fica aberto e rolado até o código;
    - se não existe: painel aberto com o filtro "Sem local" e o código destacado, sem gravar nada.
  - **Rotas:**
    - `#foco=COD`: aba mapa e `focarEq(COD)`, aceitando `&sobre=1` sem efeito agora (entrega 4);
    - `aba=config&semlocal=1`: Configuração com o painel aberto no filtro "Sem local".
  - **`PAGE.busca`:** um resultado por equipamento, com `go:()=>{ir('mapa');focarEq(cod)}`.
  - **Clique:** clicar em `[data-eqfoco]` chama `focarEq`.

- [ ] **Step 1: Write the failing test** `linha-mapa-achar.cjs`:
  - **A.** Hover: o `title` do pino com EQ01 contém `Ponto` e o nome do EQ01.
  - **B.** `#foco=EQ02` (filho, nível 2) em 100%:
    - `App.sel` é o ponto do EQ02;
    - o pino está visível;
    - `#eqPainel` está aberto.
  - **C.** Busca `#eqBusca` com parte do nome de EQ02:
    - aparece `[data-eqfoco="EQ02"]`;
    - o ponto entra em `App.achados` e fica visível em 100%.
  - **D.** `#foco=` de código inexistente e de código sem local: sem erro, painel aberto, nada gravado (`Store.data.rev` igual).
  - **E.** `aba=config&semlocal=1`: filtro "Sem local" ativo, listando o equipamento sem local.
  - **F.** Filho sem pino com pai com pino:
    - aparece como `dentro de …` em "Sem pino próprio";
    - `#foco=` dele seleciona o ponto do pai.
  - **G. Medida do caso comum.** Achar EQ02 e ver onde está, do mapa aberto até o pino selecionado, leva ≤ 3 cliques ou toques: abrir o painel, digitar, clicar no resultado (a digitação conta como 1).
  - **H.** Sem erros.
- [ ] **Step 2: Rodar.** Expected: FAIL na parte A.
- [ ] **Step 3: Implementar.** Seguir a skill padrao-visual para o painel: mesmo cartão lateral de `#ficha`, coluna de 360 px e uma coluna abaixo de 1250 px.
- [ ] **Step 4: Rodar** `linha-mapa-achar.cjs`, `linha-ficha.cjs` e `abas` (ou o teste de navegação geral que cobre a Linha 360°), mais `node scripts/varredura-visual.mjs --modulo "Linha 360°" --aba mapa`. Expected: PASS, sem achado visual novo.
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Linha 360°: painel Equipamentos com busca e árvore, nome no pino e rota #foco="`.

---

### Task 6: Botão direito: vincular existente, criar novo, adicionar e separar (motor/linha)

**Files:**
- Modify: `Plataforma.html`, bloco `motor/linha`: `menuLocal` (~L2674-2735) e `criarLocal` (~L2646-2666).
- Test: `testes/plataforma/linha-mapa-unico.cjs` (parte H) e `testes/plataforma/linha-pontos.cjs`. Ajustar só o que o menu novo muda, sem tirar verificação.

**Interfaces:**
- Consumes: `vincularEq`, `desvincularEq` e `semLocal` (Task 2); `vacMapa.dentro` (Task 1); `abrirEquipamento` com `pai` (Task 3).
- Produces:
  - **Fundo do mapa**, "Adicionar aqui › Adicionar equipamento": abre `#eqEscolha`, uma escolha com duas abas:
    - **Vincular existente sem local** `[data-esc="vincular"]`:
      - lista `semLocal()` com busca;
      - se o clique caiu dentro do `pol` de um ponto, os filhos do equipamento pai desse ponto vêm primeiro;
      - escolher cria o ponto em `xy` (`{k:'local'}`, como hoje) já com `equipamentos:[cod]`.
    - **Criar novo** `[data-esc="criar"]`: o fluxo atual (`criarLocal('equipamento',…)`), com o `pai` sugerido.
  - **Sobre um ponto existente:**
    - "Adicionar equipamento a este ponto" abre a mesma escolha; vincular usa `vincularEq(cod, p.id)`;
    - "Separar EQxx num ponto próprio", para cada código, quando o ponto tem 2 ou mais:
      1. cria o ponto em `x+2, y+2` (%), limitado a 0..100, com o mesmo fluxo e `equipamentos:[cod]`;
      2. tira o código do original;
      3. seleciona o ponto novo e liga `App.edit=true` (modo mover).
- [ ] **Step 1: Write the failing test** (parte H):
  - **H1.** Botão direito no fundo, depois "Adicionar equipamento":
    - `#eqEscolha` com as duas abas;
    - vincular o EQ sem local cria o ponto com `equipamentos:[cod]` e o tira da lista `semLocal`.
  - **H2.** Clique dentro do contorno do pai: o primeiro da lista é um filho do pai.
  - **H3.** "Separar EQ02":
    - o ponto original fica sem EQ02;
    - o ponto novo tem só EQ02;
    - `App.edit===true`.
  - **H4.** "Criar novo" grava o pedido com o `pai` do contorno (ler `localStorage['linha.criarEquipamento']`).
- [ ] **Step 2: Rodar.** Expected: FAIL em H1.
- [ ] **Step 3: Implementar.** Atualizar `linha-pontos.cjs` só onde o rótulo ou o fluxo do menu mudou.
- [ ] **Step 4: Rodar** `linha-mapa-unico.cjs`, `linha-pontos.cjs`, `linha-fotos.cjs` e `formularios.cjs` (o menu também cria formulário). Expected: PASS.
- [ ] **Step 5:** `npm run atualizar:metadados`, depois commit `"Linha 360°: botão direito vincula equipamento sem local, cria novo com pai sugerido e separa ponto"`.

---

### Task 7: Simulação antes × depois do caso comum (modo D)

**Files:**
- Create: `testes/simulacao/fluxo-mapa.cjs`. Molde: `testes/simulacao/fluxo-equipamentos.cjs`, com o mesmo contrato:
  - exporta `tarefasMapa(pessoa, rnd)`, `rodar({pessoas, semente, arquivoHtml})` e `comparar`;
  - aceita `--antes` / `SIM_ANTES=1`, `--semente`, `--saida` e `PLATAFORMA_HTML`.

**Interfaces:**
- Consumes: `gerar`, `sorteio` (testes/simulacao/gerador.cjs) e `cadastroDe`, `comPessoas` (plataforma.cjs).
- Produces: JSON `{porPessoa, resumo:{modo,…}, diferencas}`. Sai com 1 se houver diferença do gabarito, tarefa que falhou, "não existe" fora do modo antes, erro de JS ou pedido externo.

**Tarefas** (cada uma ao menos 1 vez a cada 10 pessoas; pela tela, com cliques reais; o gabarito sai da agenda):
1. Achar um equipamento e ver onde está: medir os toques até o pino selecionado.
2. Vincular um equipamento sem local pelo botão direito.
3. Separar um equipamento num ponto próprio.
4. Mover um ponto: o vínculo continua o mesmo.
5. Gravar vínculos sugeridos.
6. Erro de propósito: vincular a outro ponto um equipamento já vinculado. O gabarito diz "fica só no novo".

**Bloqueia a entrega:** vínculo perdido, código em dois pontos ou ponto diferente do gabarito.

- [ ] **Step 1: Write** o arquivo.
- [ ] **Step 2: Rodar o antes:** `git show origin/main:Plataforma.html > /tmp/antes.html` e `PLATAFORMA_HTML=/tmp/antes.html node testes/simulacao/fluxo-mapa.cjs --antes --saida …`. Expected: saída 0, com "não existe" nas tarefas novas.
- [ ] **Step 3: Rodar o depois:** `node testes/simulacao/fluxo-mapa.cjs --saida …`. Expected:
  - saída 0;
  - a tarefa 1 com ≤ toques do antes, que é a meta: "não ter mais cliques que hoje para o caso comum";
  - 0 perdido, duplicado ou diferente.
- [ ] **Step 4:** rodar o depois de novo com a mesma semente. Expected: JSON idêntico.
- [ ] **Step 5:** `npx eslint testes/simulacao/fluxo-mapa.cjs`, depois commit `"Simulação: fluxo do mapa com as 10 pessoas do gerador (modo D, antes × depois)"`.

---

### Task 8: Versão 3.2.133, documentação, homologação e regressão

**Files:**
- Modify: `Plataforma.html`:
  - `const VERSION = "3.2.133"`;
  - `NOVIDADES` em motor/portal;
  - Linha 360° `PAGE.versao` e `APP_VERSION` = `"3.11.0"`, e `VERSOES`;
- Modify também:
  - `package.json` e `package-lock.json` (3.2.133);
  - `docs/FUNCIONALIDADES.md` (entrada EQ-ARV-02);
  - `docs/ESCOPO-EQUIPAMENTOS.md` (AR-02 Entregue, com os testes);
  - `PENDENCIAS.md` (entregas 3 a 6 e limites conhecidos desta);
  - `docs/IMAGENS.md`, se citar o vínculo por `pontoLinha360`.
- Create: `homologacao/3.2.133.json` e o HTML gerado.

- [ ] **Step 1: Novidades**, como primeira entrada:

  `{v:'3.2.133',d:'<data do dia>',itens:[['novo','Linha 360°: painel Equipamentos com busca, árvore e filtro Sem local.'],['novo','Mapa por nível: os subsistemas aparecem ao aproximar; o contorno do pai aproxima nele.'],['novo','Botão direito: vincular equipamento sem local, criar novo com o pai sugerido e separar ponto.'],['melhoria','Um equipamento fica em um ponto só; vínculos sugeridos gravam num clique.'],['melhoria','Pendência nova: equipamento sem local no mapa.']]}`

- [ ] **Step 2: Versões** e `npm run atualizar:metadados`. Expected: termina sem erro.
- [ ] **Step 3: Homologação.** Rodar `node scripts/homologacao.mjs nova` e preencher "como testar" e "esperado" para:
  - vínculo sugerido e gravar;
  - mover vínculo;
  - zoom por nível;
  - contorno;
  - hover;
  - painel e busca;
  - `#foco=`;
  - vincular sem local;
  - criar novo com pai;
  - separar;
  - pendência.

  Depois `node scripts/homologacao.mjs` e `--verificar`. Expected: HTML gerado e em dia.
- [ ] **Step 4: Docs** em frases curtas.
- [ ] **Step 5: Regressão:** `npm run build && npm run test:unit && npm test && npm run test:plataforma`. Expected:
  - tudo passa (`N/N passos ok`);
  - falha intermitente: reproduzir e corrigir a espera do teste, sem tirar verificação.
- [ ] **Step 6: Commit** `"Plataforma 3.2.133: mapa único e por nível na Linha 360° (entrega 2)"`.
