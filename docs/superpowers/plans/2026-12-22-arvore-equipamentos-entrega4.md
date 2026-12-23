# Árvore de equipamentos · Entrega 4 · Ficha do equipamento › Mapa · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** na ficha e na gaveta do Equipamentos, o botão **Mapa** abre a Linha 360° **por cima** do Equipamentos, focada no equipamento, com mover ponto, fotos e "Colocar no mapa"; a ficha ganha caminho na árvore e galeria.

**Architecture:** a casca ganha um estado `sobre` que mostra o quadro **já existente** da Linha 360° fixo por cima do quadro ativo (sem segundo iframe, sem mover o iframe no DOM). A Linha 360° lê `#foco=COD&sobre=1` e entra num modo foco com faixa do equipamento. O Equipamentos chama `parent.vacAppHost.sobrepor(...)` e, ao fechar, relê o export da Linha 360°. Nenhuma base muda.

**Tech Stack:** HTML único `Plataforma.html` (blocos `modulo/App`, `modulo/core/runtime`, `modulo/components/*`, `css/style`, `motor/linha`, `motor/equip`, `comum/bases`), React 19 na casca, JS puro nos motores, Playwright para testes.

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md` › "Entrega 4" (e "Mapa dentro da ficha", abordagem A).

## Condições do chat "Administração geral" (aprovação de 22/12/2026), cada uma com teste

1. **Nada digitado se perde, dos dois lados.** Abrir o Mapa com ficha, OS ou observação em preenchimento no Equipamentos e fechar → texto e foco continuam (a releitura do export não redesenha campo em edição) — Task 3. Formulário, checklist ou plano em preenchimento na Linha 360°: abrir em modo sobre não troca de aba por cima; guarda e devolve aba, filtro e o digitado — Task 2.
2. **Linha 360° não carregada, sem pasta, base mais nova que o motor ou com erro:** a sobreposição diz o motivo e fecha; nunca fica em branco nem presa — Tasks 1 e 2.
3. **"Colocar no mapa":** clique duplo cria um ponto só; duas estações ao mesmo tempo não deixam dois pontos nem vínculo perdido; falha de gravação avisa e fica pendente; só com `configurar`, e a recusa vale também na aplicação da fila (`applyOp`) — Task 2.
4. **Fechar com gravação pendente:** não perde a fila; a ficha não mostra o local novo como certo antes da confirmação — Tasks 2 e 3.
5. **Esc e Voltar:** um passo por vez; Voltar não sai da plataforma nem pula módulo; abrir e fechar 10 vezes não acumula histórico, ouvinte nem quadro — Task 1 (e Task 2 para o lado da Linha 360°).
6. **Acessibilidade e tela pequena:** foco preso na sobreposição, título lido por leitor de tela, Fechar com 44 px, tudo cabendo em 360x640 com DejaVu (inclusive a janela da foto que hoje abre abaixo da dobra, se for o mesmo código) — Tasks 1, 2 e 4.
7. **Nada muda nos números:** exports e números iguais aos da main em todos os módulos; tempo de abertura do Equipamentos medido contra a main com 313 equipamentos e 1.000 fotos — Tasks 3 e 4.
- Base: main e9ef5cd (3.2.160). T1 mexe na casca: rodar também as suítes `casca-*`. Se a T1 exigir mudar o contrato de sessão (`vacLogin`) ou de trava (`vacTravas`): parar e consultar o chat Administração geral.

## Global Constraints

- **Regra 1:** só a Linha 360° grava `linha360-base.json`; o Equipamentos e a casca não gravam nada novo. Nenhuma base, bloco aditivo ou `schemaVersion` muda. `exportsVersion` continua 1; o export da Linha 360° não muda.
- **Regra 3:** mover ponto e "Colocar no mapa" gravam só por `Store.commit` da Linha 360° (fila, releitura, backup, confirmação); texto "gravado" só depois da confirmação, antes "aguardando gravação".
- **Regra 4:** mover e colocar exigem `fmPode('configurar')`; sem ela, consulta (sem arrastar, sem botão Colocar), e clique forçado é recusado com `fmSemPerm('configurar')`, sem nada na fila.
- **Ausência nunca vira zero:** pasta de fotos não lida (`fotosPasta:false` ou export ausente) aparece "não sei"/"pasta não lida", nunca "0 fotos". Export da Linha 360° ausente ou de versão anterior: a ficha diz "Mapa indisponível" no lugar do local, sem inventar "sem local".
- **Um quadro por módulo:** o `frames` da casca continua um `Map<id, iframe>`; a sobreposição reaproveita o quadro `linha` (cria se ainda não visitado) e nunca re-parenta nem duplica iframe.
- **Fechar** (botão da barra, Esc, Voltar do navegador, navegar para outro módulo, troca de pasta ou sessão) volta à ficha no mesmo ponto (mesma aba, `App.eq`, `App.gav`, rolagem), devolve o foco ao botão Mapa e faz o Equipamentos reler o export da Linha 360°.
- Esc: fecha primeiro o que estiver aberto dentro da Linha 360° (janela da foto, seletor, menu, banco, busca); só com nada aberto pede à casca para fechar a sobreposição. Um Esc fecha uma coisa só.
- Modo `sobre` some quando o quadro da Linha 360° volta a ser a página normal (rota sem `sobre=1`): nada de faixa, painel ou `Fotos.eq` do modo sobre vazando.
- No modo sobre, os links que saem da Linha 360° (Criar novo › Administração, Portal, Paradas, Nova ação, `#vacVoltar`) ficam escondidos.
- Textos de tela em português, frases curtas; aparência pela skill padrao-visual; telas de 360/390 px com a fonte DejaVu sem corte nem rolagem lateral.
- Versões (plataforma, Linha 360° prevista 3.15.0, Equipamentos previsto 3.10.0), `NOVIDADES`, manifesto e homologação **só no envio final** (número dado pelo chat Administração geral). Depois de mexer em código incorporado: `npm run atualizar:metadados`.
- **Não mexer:** funções `cil*`, Agenda, plano do dia, Limpeza e Formulários em motor/linha (outra sessão trabalha neles; nada de reformatar), `celular/*`, fórmulas, classificação de paradas. Testes sem internet; dados de demonstração só fictícios.

## Review Focus

1. **Duas estações:** outra estação move o ponto enquanto a sobreposição está aberta → a releitura da Linha 360° mostra a posição nova; ao fechar, a ficha mostra o local atual. Teste em `linha-sobre.cjs` (duas estações via `duas-estacoes.cjs`).
2. **Clique duplo** no botão Mapa, em Fechar e em "Colocar no mapa" → uma sobreposição, um fechamento, um ponto (uma op na fila). Testes em `casca-sobre.cjs` e `linha-sobre.cjs`.
3. **Pasta fora do ar ou lida pela metade** → faixa e galeria dizem "pasta não lida"/"não sei", sem contagem; o mapa e mover continuam funcionando. Teste em `equip-mapa.cjs`.
4. **Redesenho:** o Equipamentos redesenha (`render()`) enquanto a sobreposição está aberta, e a Linha 360° redesenha por gravação de outra estação → a sobreposição continua aberta, o foco não pula para trás dela. Teste em `casca-sobre.cjs`.
5. **Base antiga / export ausente** da Linha 360° → ficha mostra "Mapa indisponível" (sem "sem local"), botão Mapa ainda abre a Linha 360°, que mostra o aviso de base de versão anterior dela. Teste em `equip-mapa.cjs`.

---

## Mapa do código (levantado em 22/12/2026, conferir antes de editar)

- Casca: `frames: Map<id,iframe>` (modulo/core/runtime); `App` mantém `visited` e renderiza um `ModuleFrame` por id (`active` só o atual; os outros `<section hidden>`); `navigate(page,tab,hash)` com `history.pushState`; `vacAppHost` (runtime `configureRuntime`) tem `ir(href,origin)` › `callbacks.navigate`; rota chega ao quadro por `engineHtml(id,hash)` (primeira vez) e `routeEngine` › `vacPagina.ir` (`irAgora` em comum/interface: `location.hash=...; rota()`).
- Armadilhas da casca: `host.resize(id,h,modal)` ajusta a altura do iframe e rola a janela pai quando há modal no quadro; `--vac-topo-fixo` é a altura do topo (a Linha 360° usa); `.module-frame:not([hidden])` tem animação; precedente de quadro fixo: `body.vac-porta .module-frame:not([hidden]) iframe{position:fixed!important;inset:0!important;z-index:1001}` (css/style). Teclas dentro do iframe não chegam ao pai.
- Linha 360°: `rota()` já aceita `#foco=COD[&sobre=1]` e ignora `sobre` (comentário "entrega 4"); `focarEq(cod)` abre o painel, seleciona e enquadra; arrastar só com `App.edit` em Configuração (`arrastar(el,salvar)` › `Store.commit({k:'ponto',it:{id,x,y}})`); `criarPonto(xy,area)` + `vincularEq(cod,id)`; fotos: `fotosDoEq(cod)`, `abrirFotosDoEq`, `verFoto` com "Localizar na planta" (`[data-flocal]`); `vacImagens` está definido **dentro** de motor/linha (autossuficiente, sem dependência de `Store`/`App`).
- Equipamentos: `hrefPlanta(cam,pt)` › links "Ver na planta" na gaveta (`gaveta()`), na vista Planta (`vizPlanta`), na barra do Quadro e no cartão da ficha (`viewEquip`); `App={tab,eq,fsub,gav,...}`; `Store.lerLinha()` › `Ext.lin` (`exports` da Linha 360°), hoje só lê `pontos`; nenhuma foto na ficha.
- Testes: cada teste serve `Plataforma.html` com `http.createServer`, `require('./chromium.cjs')()`, `page.goto(base+'/?demo=1#/equip')`, `require('./quadro-pronto.cjs')(page,'Módulo Equipamentos')`; lista em `scripts/testar-plataforma.mjs`; `equip-planta.cjs` (linha 41) espera "Ver na planta" na gaveta e precisa mudar; `linha-mapa-achar.cjs` já usa `hash('foco=EQ02&sobre=1')`.

---

### Task 1: Casca · sobreposição de um módulo (modulo/App, modulo/core/runtime, ModuleFrame, css/style)

**Files:**
- Modify: blocos `modulo/App`, `modulo/core/runtime`, `modulo/components/*` que contém `ModuleFrame`, `css/style`
- Create: `testes/plataforma/casca-sobre.cjs`; acrescentar à lista de `scripts/testar-plataforma.mjs`

**Interfaces:**
- Produces: `window.vacAppHost.sobrepor(id:string, hash:string, origem:string) → boolean` (false se o módulo não é permitido ao perfil ou já há sobreposição do mesmo id com o mesmo hash); `window.vacAppHost.fecharSobre() → void`; `window.vacAppHost.sobre() → {id,hash,origem}|null`; evento no quadro de origem ao fechar: `window.vacAoFecharSobre?.(id)` chamado no `contentWindow` do módulo de origem.
- Consumes: nada das outras tarefas.

- [ ] **Step 1: Teste que falha** `casca-sobre.cjs` (demo, `#/equip`):
  - `host.sobrepor('linha','foco=EQ02&sobre=1','equip')` → o quadro `linha` fica visível e fixo por cima (`getBoundingClientRect` cobre a área de conteúdo, abaixo do topo), o quadro `equip` continua no DOM, com `inert` e sem `hidden`; `frames.size` não cresce além dos módulos visitados; a barra mostra "Mapa" e um botão "Fechar".
  - Clique duplo em Fechar → um fechamento; o quadro `equip` volta sem `inert`, a URL da casca continua `#/equip…`, a rolagem da janela é a de antes, e `vacAoFecharSobre('linha')` foi chamado uma vez no Equipamentos.
  - `sobrepor` duas vezes seguidas com o mesmo hash → uma sobreposição.
  - Navegar para outro módulo pelo menu com a sobreposição aberta → ela fecha (a página nova abre normal).
  - Voltar do navegador com a sobreposição aberta → fecha a sobreposição e continua no Equipamentos.
  - Esc pedido pela Linha 360° (`parent.vacAppHost.fecharSobre()`) fecha.
  - Abrir a Linha 360° pelo menu depois de fechar → página normal, sem barra de sobreposição.
  - Perfil sem acesso à Linha 360° → `sobrepor` devolve false e nada aparece.
  - Redesenho do Equipamentos (`f.evaluate(()=>render())`) com a sobreposição aberta → ela continua aberta.
- [ ] **Step 2:** rodar e ver falhar (`node testes/plataforma/casca-sobre.cjs`).
- [ ] **Step 3: Implementar.** Estado `sobre` no `App` (não na URL, para o Equipamentos não reexecutar `routeEngine`); o id entra em `visited`; o `ModuleFrame` do id sobreposto recebe `active:true`, `hash`, `tab:''`, `sobre:true` (classe própria, `role="dialog"`, `aria-label`, barra com título e "Fechar", foco inicial no quadro); o quadro de origem recebe `inert`. CSS: quadro sobreposto `position:fixed`, abaixo do topo da casca, altura total, sem a animação de entrada, z-index acima da barra de ferramentas e abaixo de `Modal`/`CommandMenu`; `resize` ignora o quadro sobreposto (não ajusta altura nem rola a janela); `--vac-topo-fixo` vale a altura da barra da sobreposição enquanto aberta e volta depois. `navigate`, `popstate`/`hashchange`, troca de pasta e de sessão limpam `sobre`. Ao fechar: devolve o foco ao elemento que abriu (guardado em `sobrepor`, por seletor ou nó vivo), chama `vacAoFecharSobre` na origem.
- [ ] **Step 4:** `casca-sobre.cjs` passa; rodar também `browser.cjs`, `memoria-navegacao.cjs`, `linha-voltar.cjs`, `casca-resgate.cjs`.
- [ ] **Step 5:** `npm run atualizar:metadados`, `npm run build`, `npm run test:unit`; commit.

### Task 2: Linha 360° · modo sobre (motor/linha)

**Files:**
- Modify: bloco `motor/linha`
- Create: `testes/plataforma/linha-sobre.cjs`; acrescentar à lista

**Interfaces:**
- Consumes: `vacAppHost.fecharSobre()` (Task 1).
- Produces: `App.sobre:string|null` (código focado); rota `#foco=COD&sobre=1`; faixa `#l3Sobre` com `[data-sobre-mover]`, `[data-sobre-colocar]`, `[data-sobre-filhos]`, `[data-sobre-foto="arq"]`, `[data-sobre-local="arq"]`.

- [ ] **Step 1: Teste que falha** `linha-sobre.cjs` (abrir a casca com `#/linha?rota=foco%3DEQ02%26sobre%3D1` e também via `host.sobrepor` a partir de `#/equip`):
  - Faixa `#l3Sobre` com código, nome, caminho na árvore e local ("Ponto N", "dentro de <pai>" se herdado, "sem local"); ponto selecionado e enquadrado; abas da Linha 360°, links de saída e "Criar novo" escondidos.
  - Com `configurar`: "Mover ponto" liga o arrasto só do ponto focado; arrastar grava `{k:'ponto'}` (toast "aguardando gravação" e depois "gravado"); clique duplo em "Mover ponto" não duplica op.
  - Sem `configurar`: sem "Mover ponto" nem "Colocar no mapa"; arrasto e clique forçado (`f.evaluate(()=>sobreMover())`) recusados com `fmSemPerm`, fila vazia.
  - Fotos: as do equipamento (`fotosDoEq`), chave "incluir filhos" soma as dos descendentes (com o código em cada uma); clique abre `verFoto`; "Localizar na planta" enquadra a foto; pasta não lida → "pasta não lida", sem contagem.
  - Equipamento sem local: aviso e "Colocar no mapa"; o próximo clique no mapa cria o ponto com ele (`criarPonto`+`vincularEq`), uma op mesmo com clique duplo; Esc cancela o modo colocar.
  - Esc: com a janela da foto aberta fecha só ela; com nada aberto chama `fecharSobre` uma vez.
  - Rota normal depois (`#aba=mapa` pelo menu): sem faixa, `App.sobre` null, `Fotos.eq` limpo, painel no estado de antes.
  - Duas estações: outra estação move o ponto → depois da releitura a posição nova aparece com a faixa aberta.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar.** `rota()` lê `sobre=1` e põe `App.sobre=cod` (qualquer outra rota zera `App.sobre` e o que ele ligou); `render()` só acrescenta a chamada que desenha a faixa quando `App.sobre`; funções novas `sobreHtml()`, `sobreLigar()`, `sobreMover()`, `sobreColocar()`; mover reaproveita `arrastar`/`Store.commit({k:'ponto'})` e a checagem de permissão; colocar reaproveita `criarPonto` e `vincularEq` com clique único em `#cv` (`pctDe`); fotos reaproveitam `fotosDoEq`, `verFoto`, `focar`; Esc em fase de captura só chama `fecharSobre` quando nada está aberto. Não mexer em `cil*`, Agenda, plano do dia, Formulários.
- [ ] **Step 4:** `linha-sobre.cjs` passa; rodar `linha-mapa-achar`, `linha-mapa-permissao`, `linha-mapa-vincular`, `linha-fotos-dono`, `linha-fotos`, `limpeza-pilulas`, `form-digitar`.
- [ ] **Step 5:** metadados, build, unit; commit.

### Task 3: Equipamentos · botão Mapa, caminho e galeria (motor/equip, comum/bases)

**Files:**
- Modify: blocos `motor/equip`, `comum/bases`, `motor/linha` (só para tirar a definição de `vacImagens`, que passa a vir de comum/bases)
- Modify: `testes/plataforma/equip-planta.cjs`
- Create: `testes/plataforma/equip-mapa.cjs`; acrescentar à lista

**Interfaces:**
- Consumes: `vacAppHost.sobrepor(id,hash,origem)` e `vacAoFecharSobre` (Task 1); rota `foco=COD&sobre=1` (Task 2); export da Linha 360° `pontos`, `semLocal`, `fotos:[{arq,eq,origem,x?,y?}]`, `fotosPasta`.
- Produces: `vacImagens` em comum/bases (mesma API: `listar`, `preencher`, `achar`, `nomeDe`, `pronta`, `arquivo`, `esquecer`), sem mudança de comportamento na Linha 360°.

- [ ] **Step 1: Teste que falha** `equip-mapa.cjs` (demo):
  - Gaveta e ficha mostram o botão **Mapa** (também para equipamento sem local); "Ver na planta" não aparece mais nelas.
  - Clicar Mapa na ficha do EQ02 → sobreposição da Linha 360° focada no EQ02; arrastar (com permissão) e Fechar → a ficha continua aberta na mesma seção e rolagem, o foco está no botão Mapa, e o local mostrado na ficha vem do export relido.
  - Caminho na árvore na ficha (`Área … › …`) a partir de `pai` do cadastro; sem pai, só o próprio.
  - Galeria: capa do cadastro (`foto`) primeiro, depois as fotos do export com `eq` igual ao código; chave "incluir filhos"; clicar numa foto abre o Mapa com a foto (rota `foco=COD&sobre=1&foto=<arq>` ou equivalente da Task 2); `fotosPasta:false` → "pasta não lida", sem número; export ausente ou de versão anterior → "Mapa indisponível" e nenhum "sem local".
  - Fora da casca (sem `parent.vacAppHost.sobrepor`) o botão vira link para a Linha 360° (comportamento de hoje).
  - Atualizar `equip-planta.cjs` para o texto novo na gaveta; a vista Planta e a barra do Quadro continuam com seus links.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3: Implementar.** Mover o IIFE `vacImagens` de motor/linha para comum/bases sem mudar o código; no Equipamentos, botão `<button data-mapa="COD">` que chama `parent.vacAppHost.sobrepor('linha','foco='+cod+'&sobre=1','equip')`; `window.vacAoFecharSobre=()=>Store.lerLinha().then(render)` preservando aba, `App.eq`, `App.gav`, seção e foco; caminho e galeria na ficha (raiz das imagens: `Store.dir` com permissão, `IMAGENS/Linha`; miniaturas por `vacImagens.preencher`).
- [ ] **Step 4:** `equip-mapa.cjs` e `equip-planta.cjs` passam; rodar `equip-viz`, `eq-ficha`, `equip-ficha-secoes`, `eq-troca-rapida`, `linha-fotos`, `linha-fotos-dono`.
- [ ] **Step 5:** metadados, build, unit; commit.

### Task 4: Docs, ataque e visual

**Files:**
- Modify: `docs/FUNCIONALIDADES.md` (EQ-ARV-04), `docs/ESCOPO-EQUIPAMENTOS.md` (AR-04), `docs/IMAGENS.md` (vacImagens em comum/bases), `PENDENCIAS.md` (Entrega 4 e limites), `homologacao/<versão>.json` gerado no envio final

- [ ] **Step 1:** lista de ataque, cada item com teste ou sonda registrada no relatório: duas estações; clique duplo (Mapa, Fechar, Mover, Colocar); pasta fora do ar e lida pela metade; redesenho dos dois lados; base antiga/export ausente; 360 e 390 px com a fonte DejaVu (sobreposição, barra, faixa, galeria, botão Mapa na gaveta). Defeito achado → correção com teste.
- [ ] **Step 2:** docs acima, frases curtas; checklist de homologação em rascunho (`node scripts/homologacao.mjs nova` só no envio final, com o número dado).
- [ ] **Step 3:** `npm run build`, `test:unit`, `homologacao --verificar`, as suítes tocadas; commit.
