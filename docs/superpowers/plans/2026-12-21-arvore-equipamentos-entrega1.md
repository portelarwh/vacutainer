# Árvore de equipamentos · Entrega 1 (árvore no cadastro) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** O cadastro de equipamentos ganha o campo **Equipamento pai**, uma vista em **árvore** com "+ filho" e "+ componente", e a ficha mostra o caminho e os filhos.

**Architecture:** Um auxiliar compartilhado `vacArvore` (comum/bases) monta a árvore a partir da lista de equipamentos e é o único lugar que sabe navegar pai/filhos (as entregas 2 a 6 vão reusá-lo). A Administração (motor/portal) acrescenta o campo `pai` ao motor genérico de cadastro (`CAD_T.equipamentos`), valida ciclo e regras em `cadValidarItem` e desenha a vista em árvore ao lado da lista atual. Nada fora do cadastro muda nesta entrega. "Local na planta" e "Ver no mapa" nos nós da árvore ficam para a entrega 2, que cria o vínculo único e a rota `#foco=`.

**Tech Stack:** HTML único `Plataforma.html` (blocos editados com `node scripts/bloco.mjs <bloco> > arq` e de volta com `node scripts/bloco.mjs <bloco> arq`), JavaScript ES2022, testes Node (`node --test`) e Playwright 1.63.0 (`testes/plataforma/*.cjs`).

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md` (seção "Entrega 1"). Plano das entregas 2 a 6: um arquivo por entrega, escrito quando a anterior estiver na main (cada uma depende das interfaces reais da anterior).

## Global Constraints

- Regra 1: só a Administração grava `vacutainer-cadastros.json`.
- Regra 7: campo `pai` autorizado pelo responsável em 21/12/2026. Nenhuma fórmula, OEE, parada, turno ou export muda nesta entrega.
- Regra 10: sem compatibilidade com versão anterior; o campo é opcional e aditivo, o `schemaVersion` do cadastro (2) **não** muda.
- Pessoa = ID; nada aqui grava pessoa além do que o motor de cadastro já grava.
- Nível = profundidade (1 = sem pai), calculado, nunca gravado.
- `tipo:'linha'` não tem pai e não é pai.
- Sem `pai` em nenhum equipamento, tudo se comporta como hoje.
- Versão nova da plataforma: **3.2.131**, primeira entrada de `NOVIDADES` (frases curtas: novo/melhoria/correção).
- Checklist de homologação da versão (`node scripts/homologacao.mjs nova`, depois `node scripts/homologacao.mjs`), sem perguntar (memória do projeto).
- `npm run atualizar:metadados` depois de mexer no código incorporado.
- Testes sem internet.
- Textos de tela em português, frases curtas.

## Review Focus

1. Arquivo de cadastro com ciclo já gravado (A pai de B, B pai de A, editado fora da tela): a árvore abre sem travar, os dois aparecem como raiz marcados "ciclo no cadastro", e salvar qualquer um deles exige corrigir.
2. `pai` apontando para código que não existe ou está inativo: o filho aparece como raiz com o aviso "pai não encontrado" / "pai desativado"; o filho não some.
3. Busca na vista em árvore: o item encontrado aparece junto com toda a linha de ancestrais, já aberta.
4. Ficha de equipamento novo aberta por "+ filho" de um pai que é desativado antes de salvar: a validação recusa com a mensagem do pai inativo.
5. A LINHA (tipo `linha`, posição 0) nunca aparece na lista de opções de pai e não pode receber pai.

---

### Task 1: Auxiliar `vacArvore` (comum/bases)

**Files:**
- Modify: bloco `comum/bases` de `Plataforma.html` (logo depois de `function vacApelidos`)
- Test: `testes/plataforma/vac-arvore.test.mjs` (novo; roda em `npm run test:unit`, que pega todo `.test.mjs`)

**Interfaces:**
- Produces: `vacArvore(equipamentos: Array<{codigo, nome?, pai?, ativo?, tipo?}>) -> Arvore`, onde `Arvore` é:
  - `raizes(): string[]` códigos sem pai válido (inclui órfãos e membros de ciclo), na ordem de entrada
  - `filhos(cod): string[]` filhos diretos ativos ou não, na ordem de entrada
  - `pai(cod): string|null` pai válido (existe e não forma ciclo); `null` se raiz
  - `caminho(cod): string[]` da raiz até `cod`, inclusive (`['EQ10','EQ31']`)
  - `nivel(cod): number` `caminho(cod).length` (raiz = 1); `0` se o código não existe
  - `descendentes(cod): string[]` todos abaixo, em profundidade, sem incluir `cod`
  - `aviso(cod): null|'pai não encontrado'|'pai desativado'|'ciclo no cadastro'`
  - A função termina numa linha que contém só `}` (o teste extrai por regex `/function vacArvore\([\s\S]*?\n}\n/`).

- [ ] **Step 1: Escrever o teste que falha** em `testes/plataforma/vac-arvore.test.mjs`, carregando a função com `vm.runInNewContext(trecho + ';vacArvore', {})` a partir de `helpers.current().text('comum/bases')` (mesmo padrão de `vaccad.test.mjs`). Casos com a lista
  `L=[{codigo:'EQ10',nome:'Trayloader'},{codigo:'EQ31',nome:'Elevador',pai:'EQ10'},{codigo:'EQ40',nome:'Motor',pai:'EQ31'},{codigo:'EQ32',nome:'Talha',pai:'EQ10',ativo:false},{codigo:'EQ50',pai:'EQ99'},{codigo:'EQ60',pai:'EQ61'},{codigo:'EQ61',pai:'EQ60'},{codigo:'EQ70',pai:'EQ32'},{codigo:'LINHA',tipo:'linha'}]`:
  - `test('raízes, filhos e caminho')`: `raizes()` deepEqual `['EQ10','EQ50','EQ60','EQ61','LINHA']`; `filhos('EQ10')` deepEqual `['EQ31','EQ32']`; `caminho('EQ40')` deepEqual `['EQ10','EQ31','EQ40']`; `nivel('EQ40')===3`; `nivel('EQ10')===1`; `nivel('NAOEXISTE')===0`.
  - `test('descendentes em profundidade')`: `descendentes('EQ10')` deepEqual `['EQ31','EQ40','EQ32','EQ70']`.
  - `test('avisos sem travar')`: `aviso('EQ50')==='pai não encontrado'`; `aviso('EQ60')==='ciclo no cadastro'` e `aviso('EQ61')==='ciclo no cadastro'`; `pai('EQ60')===null`; `aviso('EQ70')==='pai desativado'` e `pai('EQ70')==='EQ32'` (pai inativo continua pai; só avisa); `aviso('EQ31')===null`.
  - `test('lista vazia e sem pai = lista plana')`: `vacArvore([]).raizes()` deepEqual `[]`; com `[{codigo:'A'},{codigo:'B'}]`, `raizes()` deepEqual `['A','B']` e `filhos('A')` deepEqual `[]`.

- [ ] **Step 2: Rodar e ver falhar**
  Run: `node --test testes/plataforma/vac-arvore.test.mjs`
  Expected: FAIL (vacArvore ausente de comum/bases).

- [ ] **Step 3: Implementar `function vacArvore(equipamentos)`** em comum/bases. Montar `Map` por código em uma passada; detectar ciclo subindo de cada nó com um `Set` de visitados (nó cujo caminho volta a si mesmo = ciclo; todos os membros do ciclo viram raiz). Códigos sempre como texto (`String(x.codigo)`). Sem dependência de `Cad`.

- [ ] **Step 4: Rodar e ver passar**
  Run: `node --test testes/plataforma/vac-arvore.test.mjs`
  Expected: PASS (4 testes).

- [ ] **Step 5: Commit**
  ```bash
  git add Plataforma.html testes/plataforma/vac-arvore.test.mjs
  git commit -m "comum/bases: vacArvore monta a árvore de equipamentos (pai, filhos, caminho, nível, avisos)"
  ```

### Task 2: Campo "Equipamento pai" e validação (motor/portal)

**Files:**
- Modify: bloco `motor/portal` (`CAD_T.equipamentos`, `cadValidarItem`, renderização de campo `ref` da `Ficha` ~ onde está `ty==='ref'||ty==='refcod'`, textos de ajuda `'equipamentos.*'`)
- Test: `testes/plataforma/eq-arvore.cjs` (novo; registrar o nome `'eq-arvore'` na lista de `scripts/testar-plataforma.mjs`, logo depois de `'equipamentos-mes'`)

**Interfaces:**
- Consumes: `vacArvore` (Task 1).
- Produces:
  - campo gravado `equipamentos[].pai: string` (código do pai; ausente = raiz);
  - `eqPaiOpcoes(cod: string|null, D) -> Array<{codigo,nome}>`: ativos, sem `tipo:'linha'`, sem o próprio `cod` e sem `vacArvore(D.equipamentos).descendentes(cod)`.

- [ ] **Step 1: Escrever o teste que falha** `testes/plataforma/eq-arvore.cjs` no molde de `equipamentos-mes.cjs` (servidor local, `?demo=1`, `#/portal`, frame "Módulo Administração", espera `Cad.D`). Parte A, via `f.evaluate`, sobre uma cópia de `Cad.D` com EQ01 como pai de EQ02:
  - `cadValidarItem('equipamentos',{...EQ02,pai:'EQ01'},D)` sem erro;
  - `{...EQ01,pai:'EQ02'}` com EQ02 filho de EQ01 → erro contendo `forma um ciclo`;
  - `{...EQ02,pai:'EQ02'}` → erro contendo `não pode ser pai de si mesmo`;
  - `{...EQ02,pai:'NAOEXISTE'}` → erro contendo `não existe em Equipamentos` (regra `ref` já existente);
  - pai inativo (EQ03 com `ativo:false`) → erro contendo `está desativado`;
  - equipamento `tipo:'linha'` com pai → erro contendo `a linha não tem pai`; e um item com `pai` igual ao código da linha → erro contendo `a linha não pode ser pai`;
  - `eqPaiOpcoes('EQ01',D)` não contém `'EQ01'`, nem `'EQ02'` (descendente), nem a linha.
  - Imprime `ok ...` por grupo, como os testes vizinhos.

- [ ] **Step 2: Rodar e ver falhar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: FAIL (sem a mensagem de ciclo / `eqPaiOpcoes` indefinido).

- [ ] **Step 3: Implementar**
  - Em `CAD_T.equipamentos.campos`, depois de `['posicao',...]`: `['pai','Equipamento pai','ref','equipamentos']`.
  - Ajuda `'equipamentos.pai'`: "Equipamento de que este faz parte (ex.: Elevador › pai Trayloader). Vazio = equipamento principal. Monta a árvore da linha e a área no mapa."
  - Em `cadValidarItem`, para `t==='equipamentos'` com `it.pai`: mensagens exatas `o equipamento não pode ser pai de si mesmo`, `o pai escolhido forma um ciclo (ele está abaixo deste equipamento)`, `o pai "<cod>" está desativado`, `a linha não tem pai`, `a linha não pode ser pai`. Ciclo = `it.pai` está em `vacArvore(D.equipamentos com it no lugar do antigo).descendentes(it.codigo)` ou `caminho` volta ao próprio.
  - `eqPaiOpcoes(cod,D)` em motor/portal; a renderização do `<select>` de `ref` usa `eqPaiOpcoes(this.novo?null:this.cod,Cad.D)` quando `this.t==='equipamentos'&&f==='pai'` (mantendo a opção do valor atual se ele estiver inativo, como o `ref` já faz).

- [ ] **Step 4: Rodar e ver passar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: linhas `ok` e saída 0.

- [ ] **Step 5: Commit**
  ```bash
  git add Plataforma.html testes/plataforma/eq-arvore.cjs scripts/testar-plataforma.mjs
  git commit -m "Administração: campo Equipamento pai com validação de ciclo, linha e pai desativado"
  ```

### Task 3: Vista em árvore com "+ filho" e "+ componente" (motor/portal)

**Files:**
- Modify: bloco `motor/portal` (`cadLista` para `t==='equipamentos'`; nova `cadArvoreEq(el, D)`)
- Test: `testes/plataforma/eq-arvore.cjs` (parte B)

**Interfaces:**
- Consumes: `vacArvore`, `eqPaiOpcoes`, `Ficha.abrir(t,cod,{novo,preset,voltar})`, `cadModelo(t)`, `EqMes.proximo(D,[])` (próximo código EQ), o gerador de código de componente existente `proxComp(eq)` (formato `<EQ>-Cnn`; se estiver em escopo local, mover para o nível do bloco com o mesmo nome).
- Produces: preferência do navegador `localStorage['vac.cad.eqVista']` = `'lista'|'arvore'`; elementos `#cadVista` (seletor), `[data-arv-no="<cod>"]` (nó), `[data-arv-abre]`, `[data-arv-filho="<cod>"]`, `[data-arv-comp="<cod>"]`.

- [ ] **Step 1: Escrever o teste que falha** (parte B de `eq-arvore.cjs`, gravando no demo com `Cad.ops` como em `equipamentos-mes.cjs`: EQ02 e EQ03 com `pai:'EQ01'`):
  - clicar `#cadVista` › "Árvore": `[data-arv-no="EQ01"]` visível; EQ02 e EQ03 aparecem só depois de `[data-arv-abre]` no EQ01; a escolha persiste após `cadLista` redesenhar (`localStorage['vac.cad.eqVista']==='arvore'`);
  - nó do EQ01 mostra `2 subsistemas`; componentes do EQ02 (do cenário) aparecem como folhas com o código `EQ02-C..`;
  - `[data-arv-filho="EQ01"]` abre a ficha nova com `pai` = `EQ01` e código `EQ` seguinte;
  - `[data-arv-comp="EQ02"]` abre a ficha nova de componente com `equipamento` = `EQ02` e código `EQ02-Cnn` seguinte;
  - busca `Packout` (nome do EQ03 no demo): o nó do EQ03 aparece com o EQ01 aberto acima dele (Review Focus 3);
  - item com `pai` inexistente (gravar `pai:'EQ99'` num equipamento pelo `Cad.ops`) aparece como raiz com o texto `pai não encontrado` (Review Focus 2).

- [ ] **Step 2: Rodar e ver falhar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: FAIL em `#cadVista`.

- [ ] **Step 3: Implementar**
  - Em `cadLista`, só para `t==='equipamentos'`: seletor `#cadVista` (`seg` com "Lista" e "Árvore") ao lado de Ativos/Inativos/Todos. Em "Árvore", a tabela é trocada por `cadArvoreEq(el,D)`; busca e situação continuam valendo (filtro mantém ancestrais).
  - Nó: alça abrir/fechar, código, nome, `n subsistemas` (filhos diretos), aviso de `vacArvore.aviso` em `pill w`, botões `+ filho` e `+ componente` só com `Cad.podeEditarAssunto(...)` (mesma regra do `+ Novo`), clique no nome abre a ficha.
  - Componentes (`D.componentes` com `equipamento===cod`) como folhas, só leitura, clique abre a ficha do componente.
  - Arrastar para reordenar continua só na vista Lista.
  - Visual pela skill padrao-visual (sem fórmula).

- [ ] **Step 4: Rodar e ver passar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: linhas `ok` das partes A e B, saída 0.

- [ ] **Step 5: Commit**
  ```bash
  git add Plataforma.html testes/plataforma/eq-arvore.cjs
  git commit -m "Administração: vista em árvore dos equipamentos com + filho e + componente"
  ```

### Task 4: Ficha mostra caminho e filhos; desativar pai com filhos (motor/portal)

**Files:**
- Modify: bloco `motor/portal` (`Ficha` de equipamentos: cabeçalho e caminho de inativação)
- Test: `testes/plataforma/eq-arvore.cjs` (parte C)

**Interfaces:**
- Consumes: `vacArvore`.
- Produces: na ficha de equipamento, `#eqCaminho` (texto `Trayloader › Elevador`, cada ancestral um link que abre a ficha dele) e `#eqFilhos` (lista dos filhos com link; ausente sem filhos).

- [ ] **Step 1: Escrever o teste que falha** (parte C):
  - abrir a ficha de EQ02 (filho de EQ01): `#eqCaminho` contém o nome de EQ01 e de EQ02 separados por `›`; clicar no EQ01 abre a ficha do EQ01;
  - ficha do EQ01: `#eqFilhos` lista EQ02 e EQ03;
  - desativar EQ01 (fluxo de inativação da ficha) dispara `confirm` cujo texto contém `EQ02` e `EQ03` (capturar com `page.on('dialog')`); aceitando, EQ01 fica inativo e EQ02/EQ03 continuam ativos com `pai:'EQ01'` (nada reescrito); na árvore, EQ02 mostra `pai desativado`;
  - Review Focus 4: abrir "+ filho" do EQ03, desativar EQ03 por `Cad.ops`, salvar a ficha nova → erro `o pai "EQ03" está desativado`.

- [ ] **Step 2: Rodar e ver falhar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: FAIL em `#eqCaminho`.

- [ ] **Step 3: Implementar** caminho e filhos no topo da ficha (só `t==='equipamentos'`); no ponto onde a ficha inativa um equipamento, se `vacArvore(...).filhos(cod)` tiver ativos, `confirm('Este equipamento é pai de: <cód · nome, …>. Eles continuam ativos e passam a mostrar "pai desativado". Desativar mesmo assim?')`; cancelar não grava.

- [ ] **Step 4: Rodar e ver passar**
  Run: `node testes/plataforma/eq-arvore.cjs`
  Expected: partes A, B e C `ok`, saída 0.

- [ ] **Step 5: Commit**
  ```bash
  git add Plataforma.html testes/plataforma/eq-arvore.cjs
  git commit -m "Administração: ficha do equipamento mostra caminho e filhos; desativar pai avisa os filhos"
  ```

### Task 5: Versão 3.2.131, documentação, homologação e regressão

**Files:**
- Modify: `Plataforma.html` (`const VERSION = "3.2.131"` no bloco da casca; `NOVIDADES` em motor/portal), `package.json` e `package-lock.json` (3.2.131), `docs/FUNCIONALIDADES.md` (entrada EQ-ARV-01), `docs/ESCOPO-EQUIPAMENTOS.md` (seção nova "H. Árvore de equipamentos e mapa único" com as linhas das 6 entregas: a 1 como Entregue com o teste, as outras como Planejado), `PENDENCIAS.md` (entregas 2 a 6 como pendentes, com o link do desenho)
- Create: `homologacao/3.2.131.json` e o HTML gerado
- Test: suites existentes

- [ ] **Step 1: Novidades** — primeira entrada `{v:'3.2.131',d:'2026-12-21',itens:[['novo','Equipamentos com pai: monte a árvore da linha (ex.: Trayloader › Elevador) na Administração.'],['novo','Cadastros › Equipamentos: vista em árvore com + filho e + componente.'],['melhoria','Ficha do equipamento mostra o caminho na árvore e os filhos.']]}`.
- [ ] **Step 2: Versão** em `VERSION`, `package.json`, `package-lock.json`; rodar `npm run atualizar:metadados`. Expected: termina sem erro.
- [ ] **Step 3: Homologação** — `node scripts/homologacao.mjs nova`, preencher "como testar" e "esperado" para: campo pai, ciclo recusado, vista árvore, + filho, + componente, caminho/filhos na ficha, desativar pai com filhos; `node scripts/homologacao.mjs`. Expected: HTML gerado e teste `homologacao` passa.
- [ ] **Step 4: Docs** (FUNCIONALIDADES, ESCOPO-EQUIPAMENTOS, PENDENCIAS) em frases curtas.
- [ ] **Step 5: Regressão**
  Run: `npm run build && npm run test:unit && npm test && npm run test:plataforma`
  Expected: tudo passa (`N/N passos ok`). Qualquer falha: corrigir a causa, nunca pular teste.
- [ ] **Step 6: Commit e push**
  ```bash
  git add -A Plataforma.html package.json package-lock.json docs/FUNCIONALIDADES.md docs/ESCOPO-EQUIPAMENTOS.md PENDENCIAS.md homologacao/
  git commit -m "Plataforma 3.2.131: árvore de equipamentos no cadastro (entrega 1)"
  git push -u origin claude/upbeat-cray-90dztv
  ```
