# Árvore de equipamentos · Entrega 5a · Celular › Cadastro (consulta) · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** em qualquer celular, o app Linha ganha o 5º botão **Cadastro**: árvore de equipamentos, busca e "onde está" no mapa, tudo só leitura e sem sinal. Para isso, o pacote `linha-mapa` v1 passa a levar a árvore (`arv`) e, por ponto, o contorno (`pol`) e o nível (`niv`).

**Architecture:** a Linha 360° acrescenta três campos ao pacote que já existe (`MapaEnv.pacote`). O lançador do Linha (`celular/linha`) passa a guardar esses campos em `linha.mapa`, venha o mapa do QR ou do Drive (`Gestao/mapa.json`, o mesmo caminho de hoje). O módulo novo `celular/cadastro`, no molde de `celular/gestao` e `celular/checklist`, lê só `linha.mapa` e a planta já guardada (`window.VAC_LINHA_PLANTA`). Não grava em nenhum lugar e não manda nada a ninguém. Nenhuma base, export ou `schemaVersion` muda.

**Tech Stack:** HTML único `Plataforma.html` (blocos `motor/linha`, `celular/linha`, novo `celular/cadastro`, `motor/portal` só no montador `MT_APP.gerarLinha`, em `celPerfil`/`celularEd` e em `NOVIDADES`), `scripts/celular-site.mjs`, Playwright (Pixel 7 e 360x640) e `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md` › "Entrega 5" (só "Pacote para o celular" e a parte "Todos os celulares: consulta" do módulo `cad`) e "Testes (por entrega)" › 5 (pacote `arv` aditivo, app antigo ignora).

## Escopo (recorte do coordenador, 23/12/2026)

- **5a (esta, plataforma 3.2.195):** pacote aditivo + módulo Cadastro **só de consulta** em todos os celulares: árvore, busca, onde está, mapa.
- **Fora da 5a:** edição, proposta do ADM, fotos, rascunho, envio ao Drive, importação e aprovação. Ficam para a 5b (seção no fim).
- **Base:** plano levantado em `ceb50f0` (3.2.189). A execução parte da `main` **depois do merge do PR #388**, que mexe no app Linha e ainda está aberto. Antes da Task 2, refazer o levantamento de `celular/linha` (linhas de `NOMES`, `PERF`, `menu()`, `mapaLimpo`, `aplicar`, CSS `.mods2`) e reler o que o #388 mudou nos testes `linha-inicio*`, `celular-perfis*` e `mapa-drive`. Se o #388 mudar `PERF.MODS`, `so()` ou o encaixe do menu em 360x640, adaptar as Tasks 2 e 3 a ele em vez de reverter.

## Global Constraints

- **Pacote aditivo:** `a:'linha-mapa'` e `v:1` continuam iguais. `id`, `geradoEm`, `vb` e `pontos[].{id,n,nome,x,y,eqs}` não mudam de nome, tipo nem regra (os mesmos pontos de hoje, com os mesmos `eqs`, inclusive os sugeridos). O que é novo só se acrescenta: `arv`, `pontos[].pol` (só quando o contorno tem 3 ou mais vértices) e `pontos[].niv`. O app antigo ignora o que não conhece porque o `mapaLimpo` dele copia só os campos conhecidos. A Manutenção, que é a outra consumidora, não muda.
- **Regra 1:** nada novo grava base. A Linha 360° só gera o pacote (como hoje, sem `Store.commit`). A Administração grava um campo novo **opcional**, `perfis[].celular.cad`, e só pelo caminho atual do perfil (`Cad.op`/fila do cadastro, regra 3). Ele é aditivo como `perfis[].celular` (3.2.181): o cadastro continua na versão 2, sem mudança de `schemaVersion`. **Regra 10:** nenhuma base, export ou versão de schema muda, e `exportsVersion` continua 1. Por isso não há caminho de compatibilidade a proibir.
- **Regra 4:** o perfil não é trava de segurança (CEL-PERFIL). Sem o campo `cad`, o Cadastro aparece. A caixa "Cadastro (consulta)" no quadro **No celular** do perfil esconde o módulo. Mudar o perfil continua exigindo a permissão de hoje.
- **Regra 2:** códigos de equipamento sempre como texto (`String`), nunca número.
- **Ausência nunca vira zero:**
  - Sem `linha.mapa`, aparece "Os pontos do mapa ainda não chegaram…" (o mesmo texto do Manutenção).
  - Mapa sem `arv` (plataforma antiga, ou ADM com app antigo) aparece como "A árvore ainda não chegou…", com a lista por ponto. Nunca "0 equipamentos" nem "sem local".
  - Sem planta, o botão do mapa diz o motivo (`VAC_LINHA_PLANTA_ESTADO`), e a árvore e a busca continuam funcionando.
- **"Onde está"** usa a mesma regra da Linha 360° (`ondeEq`/`ondeTxt`):
  1. o ponto que tem o código em `eqs` dá "Ponto N · nome";
  2. senão, o ancestral mais próximo, pela `arv`, que tenha ponto dá "dentro de <nome do pai> (Ponto N)";
  3. senão, "sem local no mapa".
- **Visibilidade por nível no mapa do celular:** os mesmos limites de `vacMapa.ZOOM` (150 / 300 / 500 %, sendo nível 4+ o menor entre 500 % e o zoom máximo do celular, que é 6). O selecionado e o achado pela busca aparecem em qualquer zoom.
- **Telas:**
  - português, frases curtas, padrão visual do Linha;
  - 360x640 e 390 px com DejaVu, sem corte nem rolagem lateral, alvos de 44 px;
  - a tela inicial do menu continua sem rolagem com 5 módulos (Linha 2.46.0);
  - o Voltar do Android fecha uma camada por vez (mapa › ficha › lista › menu).
- **Versões:**
  - Plataforma **3.2.195** (`VERSION` em modulo/App, `package.json` e lock).
  - Linha 360° **3.18.0 → 3.19.0** (motor/linha muda o pacote).
  - Administração (motor/portal) **3.0.21 → 3.1.0**: muda código além de Novidades (montador, `celPerfil`, caixa do perfil).
  - Atualizar `VERSOES` em ferramenta/verificar.
  - **Não definir a versão do app Linha:** o bloco novo `celular/cadastro` leva o mesmo `VERSAO` dos outros blocos celular no ponto de rebase, e o coordenador numera no merge.
  - `NOVIDADES` com 3.2.195 no topo e homologação `homologacao/3.2.195.json` (`node scripts/homologacao.mjs nova`) só na Task 6.
  - Rodar `node scripts/cenario-demo.cjs --gravar` (mudam só as versões dos exports) e `npm run atualizar:metadados` depois de cada mudança em bloco.
- **Não mexer:**
  - `opMinha` em motor/linha e o helper `botao` em `testes/plataforma/linha-descartar-espera.cjs`;
  - funções `cil*`, Agenda, Formulários e `ModProp` em motor/linha;
  - o receptor do Drive (`CELULAR/receptor-drive.gs`);
  - a Manutenção (`celular/manutencao`), fórmulas e classificação de paradas.
- TDD: teste RED primeiro em cada task; testes sem internet (rota externa aborta e conta como falha); dados só fictícios; um commit por task.

## Review Focus

1. **Versões misturadas:** pacote novo em app antigo, pacote antigo (sem `arv`) em app novo, ADM com app antigo publicando `Gestao/mapa.json` sem os campos novos.
   - O app antigo aceita o mapa e mostra os mesmos pontos.
   - O app novo mostra "A árvore ainda não chegou", com a lista por ponto.
   - O mapa novo do ADM (com `geradoEm` mais novo) substitui o antigo nos leitores.
   - Testes em `linha-mapa-pacote.cjs` (M5) e `mapa-drive.cjs` (A6 a A8).
2. **Tamanho real:** 313 equipamentos fictícios com árvore de 4 níveis e 40 contornos.
   - Partes do QR: medir e registrar o número de partes.
   - O arquivo `.json` tem o mesmo conteúdo do QR.
   - No celular: abrir o Cadastro, buscar e abrir o mapa em menos de 1 s no Pixel 7 emulado.
   - `localStorage` não estoura: o `mapaLimpo` corta textos e quantidades.
   - Testes em `linha-mapa-pacote.cjs` (M6) e `cad-celular-consulta.cjs` (C7).
3. **Menu e perfis:**
   - O 5º botão cabe em 360x640 sem rolagem.
   - Perfil com um só módulo de trabalho continua abrindo direto nele: o Cadastro não conta para `so()` nem para o aviso "Seu perfil não tem módulo".
   - O perfil com `cad:false` esconde o botão.
   - Testes em `cad-celular.cjs` e `linha-inicio-perfil.cjs`.
4. **Árvore suja:**
   - Ciclo ou pai ausente na `arv` (arquivo editado à mão): o nó fica na raiz, sem laço infinito.
   - Pai desativado não vai na `arv`, e o filho sobe para a raiz como na Administração.
   - Código em `eqs` que não está na `arv` aparece como "fora do cadastro enviado".
   - Filho sem pino próprio aparece como "dentro de <pai>".
   - Nome com `<script>` aparece escapado.
   - Testes em `cad-celular-consulta.cjs` (C4 a C6).
5. **Sem sinal e Voltar:**
   - Com `context.setOffline(true)`, árvore, busca e mapa (com a planta já guardada) funcionam.
   - Sem planta guardada, aparece o motivo e nada trava.
   - O Voltar do Android fecha o mapa, depois a ficha, depois a lista, e então volta ao menu.
   - O Cadastro nunca chama a rede (rota externa conta como falha).
   - Testes em `cad-celular-mapa.cjs` (K5 a K7).

---

## Mapa do código (levantado em `ceb50f0`; linhas relativas ao bloco de `node scripts/bloco.mjs <bloco>`; conferir de novo depois do rebase)

- **motor/linha:**
  - `MapaEnv.pacote()` (~827) monta `{a,v,id,geradoEm,vb,pontos:[{id,n,nome,x,y,eqs}]}` com `eqDoPonto(p).lista`;
  - `MapaEnv.abrir()` (QR MT1 + `mapa-linha.json`);
  - texto do botão `#mapaEnv` (~4137: "para o app Manutenção");
  - `eqsTodos()`/`eqs()`/`arvEq()`/`eqNome()` (~1222);
  - `nivelDoPonto`, `vacMapa.nivelPonto(lista, arvEq())` (~959);
  - `lerVertices(p.pol)`;
  - `ondeEq`/`ondeTxt` (~976 a 985), a regra "onde está" que o celular copia;
  - export `pontos[].pol/nivel` (~1408), que não muda.
- **comum/bases:** `vacArvore` (~159: `pai`, `filhos`, `caminho`, `aviso`; a linha e o pai ausente viram raiz) e `vacMapa` (~177: `ZOOM`, `minZoom`, `visivel`, `vertices`, `caixa`, `enquadrar`). Não vão ao celular. A cópia mínima no `celular/cadastro` é conferida por teste.
- **celular/linha:**
  - `VAC_MODS` em `/*MODS*/` (~166);
  - `NOMES` e `abrir(id)` (~234, com `document.write`; `window` e `VAC_LINHA_PLANTA` continuam);
  - `window.VAC_LINHA_PLANTA`/`_ESTADO` (~482);
  - `QR.aplicar` › `linha-mapa` (~535: rejeita mapa mais antigo; ADM marca `mpPend`);
  - `mapaLimpo` (~633: hoje **descarta** campos desconhecidos);
  - publicação e baixa de `Gestao/mapa.json` (~376, ~397), as duas pelo `mapaLimpo`;
  - `PERF` (~1295: `MODS:['op','man','ges','chk']`, `limpa`, `ve`, `visiveis`, `so`, `avisos`);
  - `menu()` (~1437, `.mods2` com um `button.mod` por módulo; `stChk()` como modelo de subtítulo).
- **celular/manutencao:** `mapaLer`, `mapaPronto` e `abrirMapa` (~2850 a 2900), modelo de pinça e arrasto (`S={k,tx,ty}`, k de 1 a 6, toque < 800 ms e < 8 px) e de folha `role=dialog aria-modal` que fecha no `hashchange`. **Não alterar.** O Cadastro tem o seu próprio visor, só leitura, no mesmo molde.
- **motor/portal:**
  - `MT_APP.gerarLinha(D)` (~3768: `mods={op,man,ges,chk,meta,...genteCel}`);
  - `celPerfil(p)` (~3792);
  - `celularEd()` (~4686, quadro "No celular");
  - `NOVIDADES`;
  - `PAGE.versao:'3.0.21'` (~874).
- **scripts/celular-site.mjs:** linha 34, `seg({op,man,ges,chk,meta})`.
- **Testes de molde:**
  - `linha-mapa-pacote.cjs` (pacote, QR e arquivo);
  - `mapa-drive.cjs` (`celular-site --arquivo`, receptor simulado, ADM e leitor);
  - `man-mapa.cjs` (módulo avulso com `VAC_LINHA_PLANTA` falso);
  - `modelos-consulta.cjs` (4º botão);
  - `linha-inicio-perfil.cjs` (menu por perfil em 360x640, `MODS[n][1]` comparado com os `data-m`);
  - `celular-perfis.cjs` (`cel(op,man,ges,chk,enviar)`);
  - `vac-mapa.test.mjs` (extrai `vacArvore`/`vacMapa` por regex).
  - Cada `.cjs` novo entra na lista de `scripts/testar-plataforma.mjs`; os `.test.mjs` são achados sozinhos.

---

### Task 1: Pacote `linha-mapa` v1 com `arv`, `pol` e `niv` (motor/linha)

**Files:**
- Modify: bloco `motor/linha` (só `MapaEnv.pacote` e o texto de ajuda do `#mapaEnv`)
- Modify: `testes/plataforma/linha-mapa-pacote.cjs`

**Interfaces:**
- Produz `MapaEnv.pacote()` com `{...hoje, arv:[{c,n,p?}], pontos:[{...hoje, niv, pol?}]}`.
- `arv`:
  - entram os equipamentos **ativos** do cadastro (`eqs()`) com `tipo` diferente de `linha`, em ordem de código (numérica, pt-BR);
  - `c` e `n` são texto (`n` cortado em 80);
  - `p` = `arvEq().pai(c)` só quando esse pai também está na lista; pai desativado ou ausente omite `p`.
- `niv` = `nivelDoPonto(p)`, inteiro ≥ 1, o mesmo `nivel` do export.
- `pol` é a mesma string do export, só quando `lerVertices(p.pol).length>=3`.
- Gerar continua sem gravar nada.

- [ ] **Step 1: Teste que falha.** Acrescentar ao `linha-mapa-pacote.cjs` (cadastro fictício por `vacDemo.salvar('cad', c)`, como em `linha-mapa-nivel.cjs`):
  - **M4 árvore:**
    - com EQ02 de pai EQ01 e EQ03 de pai EQ02: `P.arv` tem `{c:'EQ02',n,p:'EQ01'}` e `{c:'EQ03',...,p:'EQ02'}`;
    - `typeof c/n/p === 'string'`; a linha fica de fora;
    - equipamento desativado fica de fora, e o filho dele vem sem `p`;
    - a ordem é por código.
  - **M4b nível e contorno:**
    - o ponto de EQ01 tem `niv:1` e `pol` igual ao gravado (depois de `Store.commit({k:'ponto',it:{id,pol:'40,40 60,40 60,60 40,60'}})`);
    - o ponto de EQ03 tem `niv:3`;
    - ponto sem contorno não tem a chave `pol`;
    - `niv` igual ao `nivel` de `calcExports(Store.data).pontos`.
  - **M5 aditivo:**
    - tirando `arv`, `niv` e `pol`, o pacote tem exatamente as chaves de hoje (`a,v,id,geradoEm,vb,pontos`), e cada ponto exatamente `id,n,nome,x,y,eqs`, com os mesmos tipos e `v===1`;
    - `pontos.map(p=>p.eqs)` igual ao de antes da mudança para o cenário (comparar com `eqDoPonto(p).lista`).
  - **M6 tamanho:**
    - 313 equipamentos fictícios (`EQF001…`, 4 níveis) e 40 contornos: `MapaEnv.partes(P)` gera N partes, com N impresso no `ok` e `assert.ok(N <= 60)`;
    - o arquivo baixado é igual a `P` (`deepEqual`);
    - `Store.data.rev` não muda.
- [ ] **Step 2:** rodar e ver falhar (`node testes/plataforma/linha-mapa-pacote.cjs`).
- [ ] **Step 3: Implementar.**
  - Em `MapaEnv.pacote`, montar `arv` a partir de `eqs()` e `arvEq()` e acrescentar `niv`/`pol` ao objeto de cada ponto, sem mudar o filtro de pontos nem `eqs`.
  - Texto do botão: "Pontos, contornos e árvore de equipamentos para os apps Manutenção e Cadastro".
  - Nada em `calcExports`, `Store` ou `applyOp`.
- [ ] **Step 4:** passar; rodar também `linha-mapa-nivel`, `linha-mapa-desenho`, `linha-mapa-unico`, `equip-mapa-export`, `man-mapa`.
- [ ] **Step 5:** `npm run atualizar:metadados`, `npm run build`, `npm run test:unit`; commit "Linha 360°: pacote do mapa leva árvore, contorno e nível".

### Task 2: Lançador do Linha guarda os campos novos (celular/linha)

**Files:**
- Modify: bloco `celular/linha` (só `mapaLimpo` e o subtítulo de "Testar conexão" › Pontos do mapa, se couber)
- Modify: `testes/plataforma/mapa-drive.cjs`

**Interfaces:**
- `mapaLimpo(o)` devolve também:
  - `arv`: lista de `{c,n,p?}` com `c` não vazio, até 2000 itens; `c` e `p` cortados em 40 e `n` em 80; `p` igual a `c` é descartado;
  - por ponto, `niv`: inteiro de 1 a 9 (fora disso, 1);
  - por ponto, `pol`: string com 3 a 200 pares `x,y` finitos, cada um preso a 0–100; fora disso, sem `pol`.
- `arv` ausente ou que não é lista fica **ausente** (nunca `[]`). É isso que deixa o Cadastro dizer "não chegou" em vez de "nenhum".
- O mesmo `mapaLimpo` vale para QR, arquivo, publicação do ADM e baixa do leitor, como hoje.

- [ ] **Step 1: Teste que falha** (`mapa-drive.cjs`):
  - **A6:** o ADM aplica um mapa com `arv`/`pol`/`niv` fictícios → `linha.mapa` guarda os três; Atualizar publica `Gestao/mapa.json` com os três; o leitor baixa e guarda os três.
  - **A7:** mapa sem `arv` (formato 2.47) continua aceito e fica sem a chave `arv`; o mapa seguinte com `arv` e `geradoEm` mais novo substitui o anterior no ADM e no leitor.
  - **A8:** `arv` sujo (item sem `c`, 2500 itens, `n` de 500 caracteres, `p===c`), `pol` com 2 pares ou com `NaN`, `niv` 0 ou `'x'` → são cortados ou descartados como na Interface, sem erro de JavaScript; os pontos continuam iguais aos de A1.
  - Os casos A1 a A5 continuam passando sem mudança.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar** só em `mapaLimpo` (e em `aplicar` nada: a recusa de mapa sem pontos ou mais antigo continua). Não mudar `mpPend`, `mp.h` nem a planta.
- [ ] **Step 4:** passar; rodar `man-mapa`, `man-celular`, `app-cel-qr`, `bk-adm-celular`, `gestao-drive`, `modelos-drive`.
- [ ] **Step 5:** metadados, build, unit; commit "Linha: mapa guarda árvore, contorno e nível (QR e Drive)".

### Task 3: Bloco `celular/cadastro`, 5º botão, montadores e perfil

**Files:**
- Create (bloco): `<textarea data-vac-source="celular/cadastro">` ao lado de `celular/checklist`, documento completo no molde de `celular/gestao`, com `const VERSAO` igual ao dos outros blocos celular.
- Modify:
  - bloco `celular/linha`: `NOMES.cad='Cadastro'`, botão `data-m="cad"` em `menu()`, `stCad()`, CSS `.mods2 .mod.cad`;
  - `PERF`: `MODS` ganha `'cad'`; `so()` e `avisos()` contam só `op, man, ges, chk`;
  - bloco `motor/portal`: `gerarLinha` com `cad:vacCodigo.celular('cadastro')`; `celPerfil` com `cad`; caixa "Cadastro (consulta)" em `celularEd`;
  - `scripts/celular-site.mjs`: `cad:texto('celular/cadastro')`.
- Create: `testes/plataforma/cad-celular.cjs`; registrar.
- Modify (fixtures): `linha-inicio-perfil.cjs` e `celular-perfis.cjs` (a lista de módulos esperada passa a ter `'cad'` quando o perfil não o esconde; `cel()` ganha `cad`).

**Interfaces:**
- Módulo `cad` em `/*MODS*/`.
- `PERF.ve('cad')` é verdadeiro sem o campo e falso só com `perfil.celular.cad===false`.
- `MT_APP.celPerfil(p)` devolve `{op,man,ges,chk,cad,enviar}`.
- Subtítulo do botão:
  - "Árvore e mapa · N equipamentos" (`arv.length`);
  - "Árvore ainda não chegou" (mapa sem `arv`);
  - "Receba o mapa da plataforma" (sem `linha.mapa`).
- O módulo abre em `#inicio` com o cabeçalho "Cadastro · só consulta".

- [ ] **Step 1: Teste que falha** `cad-celular.cjs` (Linha de `celular-site --arquivo`; `linha.mapa` semeado; 360x640 e Pixel 7):
  - **B1:** o 5º botão `[data-m="cad"]` aparece depois de `chk`, com o subtítulo das três situações.
  - **B2:** a tela inicial cabe sem rolagem em 360x640 com DejaVu e com os 5 módulos, Dia e Dados e envio (mesma medida de `linha-inicio.cjs`), com alvos ≥ 44 px.
  - **B3 perfis:**
    - perfil `{op:true,man:false,ges:false,chk:false}` sem `cad` → abre direto na Operação; Home mostra `op` e `cad`;
    - perfil com `cad:false` → sem o botão;
    - perfil com tudo falso menos `cad` → aviso "Seu perfil não tem módulo" continua.
  - **B4:** tocar abre o módulo; Home e Voltar voltam ao menu; Voltar do Android no topo do módulo fica no menu.
  - **B5:** o HTML de `MT_APP.gerarLinha` (pela Administração da demonstração) e o de `celular-site` contêm o módulo `cad`; a página publicada (sem `--arquivo`) também.
  - **B6 Administração:**
    - a caixa "Cadastro (consulta)" aparece no quadro No celular;
    - desmarcar e salvar grava `perfis[].celular.cad=false` pela fila do cadastro (`Cad.op`);
    - o pacote do QR do cadastro leva `cad:false` nesse perfil.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar.** Para caber em 360x640, encaixar o 5º botão na grade `.mods2` sem aumentar a altura total: se não couber, o Cadastro ocupa a linha inteira com altura compacta, e a medida de B2 decide. Ajustar só as fixtures de perfil que listam módulos, nunca o que elas provam.
- [ ] **Step 4:** passar; rodar `linha-inicio`, `linha-inicio-perfil`, `celular-perfis`, `celular-perfis-adm`, `celular-perfis-simulacao`, `modelos-consulta`, `app-cel-site`, `app-cel-padrao`, `linha-voltar`, `linha-versao-sw`, `npm run test:celular`.
- [ ] **Step 5:** metadados, build, unit; commit "Linha: módulo Cadastro (5º botão) e caixa no perfil".

### Task 4: Cadastro · árvore, busca e onde está (celular/cadastro)

**Files:**
- Modify: bloco `celular/cadastro`
- Create: `testes/plataforma/cad-celular-consulta.cjs`; registrar.

**Interfaces:**
- Telas por hash:
  - `#inicio`: busca + árvore + filtro **Sem local**, com a data do mapa e o número de equipamentos;
  - `#eq=<COD>`: ficha com código, nome, caminho na árvore, onde está, filhos e o botão "Ver no mapa".
- Funções internas puras, testáveis por `page.evaluate`:
  - `cadArv(mapa)` devolve `{raizes, filhos, pai, caminho, nivel}` e segue estas regras:
    - um ciclo vira raiz;
    - um pai ausente vira raiz;
    - o laço é cortado por um conjunto de visitados.
  - `cadOnde(cod)` devolve `{ponto, herdado?}` ou `null`, com a regra de "onde está" das Global Constraints.
  - `cadBusca(txt)` procura por código ou nome, sem acento e sem diferença de caixa, com até 50 resultados.

- [ ] **Step 1: Teste que falha** (módulo servido avulso, como `man-mapa.cjs`; `linha.mapa` fictício com `arv` de 3 níveis):
  - **C1:** a árvore mostra as raízes; abrir um nó mostra os filhos; cada nó mostra "Ponto N", "dentro de <pai>" ou "sem local".
  - **C2:** buscar "esteira" e "eq03" (sem acento e minúsculas) acha; tocar abre `#eq=EQ03` com caminho `Área … › … › EQ03`.
  - **C3:** o filtro Sem local lista só quem não tem ponto nem ancestral com ponto.
  - **C4:** `arv` com ciclo (A→B→A) e com pai ausente → os nós aparecem na raiz e a tela abre em menos de 1 s.
  - **C5:** código que está em `eqs` de um ponto mas não na `arv` aparece na lista do ponto como "fora do cadastro enviado"; nome `<img src=x onerror=…>` aparece como texto.
  - **C6:** mapa sem `arv` → aviso "A árvore ainda não chegou. O ADM envia o mapa de novo pela Linha 360° (plataforma 3.2.195 ou mais nova)."; lista por ponto com códigos; sem "0".
  - **C7:** 313 equipamentos → abrir, buscar e abrir a ficha, cada um em menos de 1 s; 360x640 com DejaVu, sem rolagem lateral.
  - **C8:** sem `linha.mapa` → "Os pontos do mapa ainda não chegaram…"; não há nenhum botão de editar, arrastar ou enviar em nenhuma tela; nenhuma chamada à rede.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar** as telas e as funções acima. Sem gravação: o módulo só lê `localStorage` e nunca escreve nele, exceto a última busca em `sessionStorage`, se for útil.
- [ ] **Step 4:** passar; rodar `cad-celular`.
- [ ] **Step 5:** metadados, build, unit; commit "Cadastro no celular: árvore, busca e onde está".

### Task 5: Cadastro · mapa com níveis e contornos (celular/cadastro)

**Files:**
- Modify: bloco `celular/cadastro`
- Create: `testes/plataforma/cad-celular-mapa.cjs` (registrar) e `testes/plataforma/cad-celular-mapa.test.mjs`

**Interfaces:**
- `#mapa=<COD>` (ou `#mapa` sem foco): tela cheia `role=dialog aria-modal` que fecha no `hashchange`, como o mapa do Manutenção.
- Planta de `VAC_LINHA_PLANTA(false,true)` e, sem ela, `VAC_LINHA_PLANTA(true)` com o motivo de `VAC_LINHA_PLANTA_ESTADO`.
- Pinos com o número, filtrados por `niv` e zoom; contornos (`pol`) leves com o nome.
- Tocar no contorno enquadra a caixa dele (`enquadrar`). Tocar no pino abre uma folha com os equipamentos do ponto (nomes da `arv`) e "Ver na árvore".
- Com foco: centra e aproxima até o nível do equipamento aparecer. O pino do equipamento, ou o do ancestral se ele herda, fica marcado e visível em qualquer zoom.
- `CADMAPA = {ZOOM, minZoom, visivel, vertices, caixa, enquadrar}` é uma cópia mínima de `vacMapa`, com zoom máximo 6.

- [ ] **Step 1: Teste que falha.**
  - **`cad-celular-mapa.test.mjs`:** extrai `vacMapa` de comum/bases e `CADMAPA` de celular/cadastro por regex e roda os dois em `vm` sobre a mesma tabela:
    - níveis de 1 a 6 com zMax 4, 6 e 8;
    - zooms 1, 1.49, 1.5, 3, 5;
    - contornos quadrado, triângulo, degenerado e vazio;
    - `deepEqual` em `minZoom`, `visivel`, `caixa` e `enquadrar`.
    - Assim a cópia não diverge.
  - **`cad-celular-mapa.cjs`** (módulo avulso com `VAC_LINHA_PLANTA` falso, Pixel 7):
    - **K1:** "Ver no mapa" do EQ03 (nível 3) abre com zoom ≥ 3 e o pino marcado; em zoom 1, os pinos de nível 2 e 3 somem e o marcado fica.
    - **K2:** filho sem pino → marca o pino do pai, com a faixa "EQ03 está dentro de EQ01".
    - **K3:** tocar no contorno do EQ01 enquadra (o zoom sobe e o centro fica na caixa); a pinça vai de 1 a 6; arrastar move o mapa e não abre folha.
    - **K4:** tocar no pino abre a folha com os nomes; "Ver na árvore" abre `#eq=`.
    - **K5:** sem planta → mensagem com o motivo (`estado` falso) e a árvore continua; com `setOffline(true)` e a planta guardada, o mapa abre.
    - **K6:** Voltar do Android fecha a folha, depois o mapa, depois a ficha.
    - **K7:** nenhum pedido externo; nenhum `localStorage.setItem` feito pelo módulo (espião em `Storage.prototype.setItem` filtrando as chaves do módulo); 360x640 sem corte.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar** o visor só leitura (gestos no molde de `abrirMapa` do Manutenção, sem marcador nem Confirmar) e `CADMAPA`. Não tocar no bloco `celular/manutencao`.
- [ ] **Step 4:** passar; rodar `cad-celular-consulta`, `cad-celular`, `man-mapa`, `vac-mapa.test.mjs`.
- [ ] **Step 5:** metadados, build, unit; commit "Cadastro no celular: mapa por nível com contornos".

### Task 6: Versão 3.2.195, docs e ataque

**Files:**
- Modify:
  - `Plataforma.html`: `VERSION` 3.2.195; `NOVIDADES` 3.2.195 no topo; Linha 360° `PAGE.versao` 3.19.0; Administração `PAGE.versao` 3.1.0; `VERSOES` em ferramenta/verificar;
  - `package.json` e lock;
  - `dados/cenario` por `node scripts/cenario-demo.cjs --gravar`;
  - `CELULAR/LEIAME.md` (seção "Cadastro: consulta da árvore e do mapa");
  - `docs/FUNCIONALIDADES.md` (novo `EQ-ARV-05a`);
  - `docs/ESCOPO-EQUIPAMENTOS.md` (AR-05: "5a pronta; 5b pendente");
  - `CLAUDE.md` (bloco `celular/cadastro` na frase do Linha);
  - `PENDENCIAS.md` (linha 3.2.195 e a 5b).
- Create: `homologacao/3.2.195.json` e o HTML gerado.

- [ ] **Step 1: Ataque.** Cada item tem teste ou sonda registrada no relatório:
  - versões misturadas (Review Focus 1);
  - 313 equipamentos (2);
  - menu e perfis (3);
  - árvore suja (4);
  - sem sinal e Voltar (5);
  - 390 px e tema escuro do menu;
  - Linha publicado (`npm run celular:site`) com Drive padrão de leitura: o leitor recebe o mapa com `arv` sem token de gravação.
  - Defeito achado → correção com teste.
- [ ] **Step 2: NOVIDADES** (frases curtas):
  - "novo · Linha no celular: módulo Cadastro mostra a árvore de equipamentos, a busca e onde cada um está no mapa, sem sinal."
  - "melhoria · Linha 360° › Enviar mapa ao celular leva a árvore, os contornos e o nível de cada ponto."
  - "novo · Perfis › No celular: caixa Cadastro (consulta)."
  - Homologação: `node scripts/homologacao.mjs nova`, completar "como testar" e "esperado" (celular ADM recebe o mapa, publica e outro celular consulta), `node scripts/homologacao.mjs`.
- [ ] **Step 3:**
  - Rodar `node scripts/cenario-demo.cjs --gravar`, `npm run atualizar:metadados`, `npm run build`, `npm run test:unit`, `npm test`, `npm run test:plataforma` (ou as suítes tocadas mais `novidades`, `base-limpa`, `metadados`, `arquivo-unico`), `npm run test:celular`, `npm run test:reprodutibilidade` e `node scripts/homologacao.mjs --verificar`.
  - Commit "Plataforma 3.2.195: Cadastro no celular (consulta)".

---

## Entrega 5b, depois (plataforma 3.2.196, PR separado)

Fica fora deste plano. Restrições já fixadas para quando for planejada:

- **Escopo:** edição no celular ADM (arrastar o pino, + Filho com id provisório, fotos com marcas), proposta ao Drive, importação na plataforma (Importação via celular › `vacCelCaixa`) e aprovação em dois passos (Administração cria os equipamentos; Linha 360° aplica posições, pontos e fotos).
- **Retomada sem duplicar:** se o segundo passo for interrompido (aba fechada, pasta fora do ar, falha no meio da cópia das fotos), aprovar de novo continua de onde parou, sem duplicar equipamento, ponto ou foto. Exige teste próprio que interrompe no meio e repete. O mesmo vale para aprovar duas vezes a mesma proposta.
- **Contrato 1:** código novo só nasce na Administração (`EqMes.proximo`, fila do cadastro); a Linha 360° só lê o código pelo export.
- **Contrato 2:** vigências gravadas não mudam.
- **Bases:** só campos aditivos, sem mudança de `schemaVersion`.
- **Permissões:** nenhuma permissão nova; quem decide no celular é o ADM que já existe (`GD.adm()`); na plataforma valem as permissões de hoje.
- **Receptor:** a pasta `Cadastro/` entra no **receptor v8**, que é de outra sessão (dona de `celular/*`). Não haverá v9. O envio dos arquivos precisa funcionar também sem o receptor novo: plano B por compartilhar os arquivos e importar pela Importação via celular.
