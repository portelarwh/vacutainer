# Árvore de equipamentos · Entrega 5b · Celular › Cadastro de campo (proposta, importação e aprovação) · Plano

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** no módulo Cadastro (5a), o celular ADM arrasta pinos, propõe filhos e tira fotos marcadas, guarda tudo em rascunho sem sinal e envia a proposta (Drive ou arquivos). A plataforma importa na caixa e aprova em dois passos: a Administração cria os equipamentos e a Linha 360° aplica pontos e fotos. O mapa seguinte devolve quais propostas foram aprovadas, e o ADM limpa o rascunho.

**Architecture:** um contrato só para a proposta, `linha-cadastro-proposta` v1, com validação e regras de nome em `comum/bases` (`vacCadProp`). Os dois passos usam esse contrato, e o celular leva uma cópia mínima conferida por teste.
- **Caixa:** recebe o `proposta.json` em `vacCelCaixa` (tipo novo `cd`) e as fotos no IndexedDB deste navegador (`vacCelArq`), nunca no `localStorage` nem em base.
- **Passo 1 (Administração, motor/portal):** cria os equipamentos pela fila do cadastro, com código de `EqMes.proximo` e o campo aditivo `propostaCel:{id,prov}`.
- **Passo 2 (Linha 360°, motor/linha):** resolve id provisório › código pelo cadastro, aplica posições e pontos novos, copia as fotos para `IMAGENS/Linha/<COD Nome>/` sem sobrescrever e fecha com `{k:'cadProp'}`. Os ids são determinísticos e a cópia compara conteúdo, por isso retomar não duplica.
- **Volta:** o pacote `linha-mapa` ganha `aprovadas`; o ADM limpa o rascunho enviado.
- **Receptor:** o envio ao Drive usa o receptor v8 (outra sessão). Sem ele, Baixar/Compartilhar funciona sempre.

**Tech Stack:** HTML único `Plataforma.html`, com estes blocos:
- `comum/bases` (`vacCadProp`) e `comum/interface` (`vacCelCaixa`, `vacCelArq`);
- `motor/portal` (Importações › 07, passo 1, `NOVIDADES`);
- `motor/linha` (passo 2, `MapaEnv`);
- `celular/cadastro` e `celular/linha` (**só nas Tasks 6 e 7, do dono de celular/\***).

Testes com Playwright e `node --test`; receptor simulado em `testes/receptor-sim.cjs`.

**Spec:** `docs/superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md`:
- "Entrega 5": parte do ADM, "Na plataforma" e "Volta";
- "Respostas à revisão": id provisório › código entre os dois passos;
- "Calls do construtor": marcas gravadas na foto, fotos copiadas pela Linha 360°, aprovação em dois passos.

**Plano anterior:** `docs/superpowers/plans/2026-12-23-arvore-equipamentos-entrega5a.md` (consulta). Esta entrega pressupõe a 5a mesclada (módulo `cad`, `mapaLimpo` com `arv`/`pol`/`niv`).

## Base e ordem

- Levantamento em `8c9dbe0` (5a Task 1: `MapaEnv.pacote` com `arv`, `niv`, `pol`). As Tasks 2 a 6 da 5a ainda vão criar `celular/cadastro`. Antes de cada task, refazer o "Mapa do código" na `main` do momento.
- Ordem de execução:
  - **Tasks 1 a 5 (plataforma)** podem começar depois da 5a: usam propostas fictícias geradas no próprio teste.
  - **Tasks 6 e 7 tocam `celular/*` e esperam o dono** de `celular/*` e do receptor. A Task 7 ainda depende do **receptor v8** com o trecho da seção "Trecho para o dono do receptor".
  - A Task 8 (ponta a ponta, versão) fecha depois das duas frentes.
- Plataforma **3.2.196**. Linha 360° sobe um minor sobre o valor da 5a (previsto 3.19.0 → 3.20.0). Administração sobe um minor sobre o da 5a (previsto 3.1.0 → 3.2.0). O app Linha é numerado pelo coordenador no merge.

## Restrições do coordenador (todas com teste)

1. **Retomar sem duplicar:** se o 2º passo for interrompido (pasta perdida no meio da cópia das fotos, aba fechada antes de gravar), aprovar de novo continua de onde parou, sem equipamento, ponto ou foto em dobro. O mesmo vale para o 1º passo (fila do cadastro não gravada) e para aprovar duas vezes. Testes em `cad-retomar.cjs` (Task 4, R1 a R5).
2. **Contratos:**
   - **Regra 1:** código novo só nasce na Administração (`EqMes.proximo`, fila do cadastro). A Linha 360° só lê o código pelo cadastro e nunca grava `vacutainer-cadastros.json`.
   - **Regra 2:** nenhuma vigência gravada muda. Equipamentos não têm vigência, e o passo 1 só **cria**: não edita equipamento existente.
   - **Bases só aditivas, sem mudar `schemaVersion`:**
     - cadastro: `equipamentos[].propostaCel`;
     - `linha360-base.json`: bloco `cadPropostas`, que nasce na 1ª aprovação como `fotos`, e a op `{k:'cadProp'}`;
     - pacote `linha-mapa`: `aprovadas`.
3. **Nenhuma permissão nova:**
   - no celular, só `GD.adm()` edita e envia;
   - na plataforma, o passo 1 exige `Cad.podeEditarAssunto('equipamentos')` e o passo 2 exige `fmPode('configurar')`, as duas já existentes;
   - a recusa vale também no clique forçado e na aplicação da fila.
4. **Receptor:** a pasta `Cadastro/` entra no **receptor v8**, de outra sessão. Não haverá v9. Baixar/Compartilhar funciona sem receptor novo. A importação na plataforma aceita os arquivos venham do Drive (pasta baixada) ou do compartilhamento.
5. **Molde ModProp/Checklist** onde couber:
   - o rascunho só com a diferença e um id estável;
   - envio com nome por ADM e contador, com reenvio do mesmo rascunho sem duplicar;
   - análise linha a linha (`ok`, `conflito`, `repetida`, `ausente`, `invalida`), com escolha em conflito e sem aplicar sem escolha;
   - `aprovadas` no pacote oficial e conciliação no celular (`RASC.conciliar`).

## Global Constraints

- **Contrato da proposta** (`vacCadProp.valida`). A pasta e o `id` têm o mesmo nome:
  ```
  {a:'linha-cadastro-proposta', v:1, id:'<AAAAMMDD>-<IDadm>-<n>-<r4>', baseMapa:'<id do linha-mapa>', geradoEm, porId,
   mudancas:{
    posicoes:[{ponto:'<id>', de:{x,y}, para:{x,y}} | {eq:'<COD>|N<k>', para:{x,y}}],
    novos:[{prov:'N<k>', nome, pai:'<COD>|N<k>', em}],
    fotos:[{nome, eq:'<COD>|N<k>', w, h, bytes, sha256, marcas:[...], em}]}}
  ```
  - Coordenadas em % de 0 a 100.
  - `sha256` de cada foto = SHA-256 do arquivo JPEG final (já com as marcas), em 64 hexadecimais minúsculos; obrigatório. `bytes` = tamanho desse mesmo arquivo.
  - Limites: `novos` ≤ 50, `posicoes` ≤ 200, `fotos` ≤ 60; `nome` ≤ 60.
  - `r4` = 4 caracteres base36 sorteados quando o rascunho nasce: o mesmo ADM reinstalando o app (contador volta a 1) não repete o `id`.
  - `N<k>` só vale dentro da mesma proposta. A chave global é `(id, prov)`.
- **Nome da foto** (`vacCadProp.nomeFoto(cod, nome, dia, nn)`): `<COD>_<Nome>_<AAAAMMDD>_<nn>.jpg`.
  - `Nome` = nome do cadastro (ou do filho proposto) sem acento, só `[A-Za-z0-9]`, com hífen no lugar do resto, até 40 caracteres.
  - `nn` = sequência de 2 dígitos por código e dia dentro do rascunho e dos enviados guardados.
  - Filho novo usa `N<k>`. Na cópia do passo 2, o prefixo `N<k>` vira o código.
  - A foto já sai **com as marcas gravadas** (`vacMarcas.compor`), reduzida a 1280 px, JPEG e sem EXIF/GPS (como `reduzirFoto` da Manutenção). As marcas vão também no JSON.
- **Nada de foto em base ou `localStorage`:**
  - celular: IndexedDB `linha-cadastro`;
  - plataforma: IndexedDB `vacCelArq`, separado na demonstração como a caixa (`.demo`), até a aprovação;
  - destino final: arquivo em `IMAGENS/Linha/…`.
- **Rascunho enviado fica congelado:**
  - não se edita uma proposta enviada, e o ADM pode começar um rascunho seguinte;
  - nó `N<k>` de uma proposta enviada não recebe foto, filho nem pino até chegar o mapa com o código (o botão diz por quê);
  - "Descartar proposta enviada" pede confirmação e avisa que o que a plataforma já criou aparece no próximo mapa.
- **Ausência nunca vira zero:**
  - foto listada no JSON e não recebida aparece como "falta a foto X", não como "0 fotos";
  - receptor sem resposta aparece como "não sei se o Drive aceita o Cadastro", nunca "aceita".
- **Texto "gravado" só depois da confirmação** da fila (regra 3), na Administração (`Cad.confirmar`) e na Linha 360° (`Store.commit`).
- **Números:**
  - equipamento novo vem com `papel:'equipamento'` (nunca `oee`), `tipo:'equipamento'`, `categoria:'linha'` e `ativo:true`;
  - OEE, ITP, paradas e Waste não mudam (rodar `prod-numeros`, `paradas-disponibilidade-uniao` e `linha-mapa-nivel`).
- **Não mexer:**
  - `opMinha` (motor/linha) e o helper `botao` de `linha-descartar-espera.cjs`;
  - `cil*`, `ModProp`, Formulários e a Manutenção;
  - `CELULAR/receptor-drive.gs`, que é do dono: esta entrega só **pede** o trecho.
- Textos em português, frases curtas, padrão visual (skill padrao-visual); 360x640 e 390 px com DejaVu; alvos de 44 px.
- TDD com teste RED primeiro; testes sem internet; dados fictícios (fotos geradas por canvas no teste, sem binário no repositório); um commit por task. Depois de mexer em bloco: `npm run atualizar:metadados`.

## Review Focus

1. **Retomada:** pasta cai depois de 3 de 5 fotos copiadas; aba fechada com a fila da Linha 360° não gravada; fila do cadastro não gravada no passo 1; aprovar duas vezes. Em todos os casos, sem equipamento, ponto ou foto em dobro, e a foto igual já copiada é reconhecida pelo conteúdo (SHA-256), não pelo nome. Teste `cad-retomar.cjs`.
2. **Colisão de ids:**
   - dois ADMs (ou o mesmo ADM depois de reinstalar) com `N1` em propostas diferentes: a chave é `(id, prov)`, e `r4` impede `id` repetido;
   - dois ADMs propondo "Esteira 2" sob o mesmo pai: o passo 1 avisa o nome igual e oferece "Usar o existente EQxx";
   - a proposta reenviada (mesmo `id`) não cria nada a mais.
   - Testes em `cad-aprovar-adm.cjs` (A3, A4) e `cad-proposta.test.mjs`.
3. **Foto de nó provisório:**
   - depois do envio, o nó `N1` congelado não aceita foto nova;
   - depois da aprovação, a foto `N1_…` chega como `EQ45_…` em `IMAGENS/Linha/EQ45 Esteira-2/`, e a Entrega 3 dá o dono pela pasta;
   - a pasta que já existe para o código (`EQ45_Esteira`) é reaproveitada.
   - Testes em `cad-aprovar-linha.cjs` (L4) e `cad-celular-editar.cjs` (E6).
4. **Rascunho sobrevive:**
   - recarregar, ficar sem sinal e atualizar o app (Linha gerado de novo, mesmo armazenamento) mantêm o rascunho e as fotos;
   - foto listada sem o arquivo no IndexedDB (despejo de memória) aparece como "foto perdida" e não sai numa proposta quebrada;
   - `navigator.storage.persist()` é pedido no 1º rascunho;
   - rascunho de versão desconhecida não é apagado.
   - Teste `cad-celular-editar.cjs` (E7, E8).
5. **Plataforma mudou e proposta grande:**
   - ponto desativado ou apagado → `ausente`;
   - ponto movido depois do `de` do celular → `conflito`, com escolha;
   - pai desativado depois da proposta → o filho fica de fora, assim como os netos dele;
   - 60 fotos: o envio retoma a partir da última aceita, a importação diz quantas fotos vieram e quantas faltam, e cota cheia do IndexedDB na plataforma dá mensagem clara sem item meio-gravado.
   - Testes em `cad-aprovar-linha.cjs` (L5, L6), `cad-caixa.cjs` (C5) e `cad-celular-envio.cjs` (V4).

---

## Mapa do código (levantado em `8c9dbe0`; linhas relativas ao bloco)

- **comum/interface:**
  - `vacCelCaixa` (~167): `itens(P)` aceita os tipos do Linha e `linha-modelos-proposta` (tipo `md`, `quem = porId`); `receber`, `lista`, `pendentes`, `marcar`, `gravado(k,ok,erros,ref)`, `remover`, `resumo(i)`, `ST`;
  - caixa do simulador (`vacCelCaixa.sim`), que valida igual;
  - a chave `.demo` na demonstração.
- **comum/bases:**
  - `vacArvore` (~159), `vacMapa` (~177), `vacCad()`, `vacPessoa`;
  - prefixo do IndexedDB na demonstração (~111);
  - `VAC_CAD_VERSAO=2`.
- **motor/portal:**
  - `viewImpCelular` (~1525): `#icArq`, que hoje só aceita `.json`; `receber`; `impCelValidar`, modelo de modal de decisão na caixa;
  - links "Aprovar na Linha 360°" por `impHref({sis,hash:'caixa=celular'})`;
  - `EqMes.proximo(D,usados)` e `EqMes.ops`, molde do item de equipamento novo (~5362 a 5395);
  - `eqPaiErros`/`eqPaiConf` (~3260 a 3276), validação de pai em lote;
  - `Cad.ops`, `Cad.confirmar`, `Cad.podeEditarAssunto('equipamentos')` (~3489 a 3520);
  - `CAD_T.equipamentos` (~1786): sem vigência.
- **motor/linha:**
  - `ModProp` (~3049 a 3130), molde de `valida`, `analisar`, `aplicar` e da tela "Propostas na caixa" (`#mdCaixa`), aberta pelo `#modelosProp` em Configuração (~4141) e pela rota `#caixa=celular` (~4270);
  - `applyOp` (~779), ops `local`, `ponto`, `vinculo`, `foto` e `fotoDono`; `vinculoAplicar` (um equipamento em no máximo um ponto);
  - `criarPonto` (~3970, `uid('pt')`) e `vincularEq` (~1329);
  - `Store.sub(caminho,true)` (escrita de arquivo como em ~1470, `fmPodeArquivo`) e `raizImg`/`FOTOS_SUB='Linha'` (~913 a 922);
  - `MapaEnv.pacote` (~828, já com `arv`).
- **celular/linha** (dono):
  - `VAC_LINHA_MODELOS.enviar` (~568), molde da ponte ADM → Drive;
  - `GD.post` (~330) e `bkCap` (~1022: guarda `ok`, `v`, `sub` do GET);
  - `compartilhar` (~692, Web Share com arquivo ou download);
  - `mapaLimpo` (5a);
  - `RASC.conciliar` em celular/checklist (~143), molde da limpeza por `aprovadas`.
- **celular/manutencao:** `reduzirFoto` (~2753: 1280 px, JPEG 0,7, sem EXIF) e o editor de marcas `abrirMarcas` (~2905). **Não alterar.** O Cadastro tem a sua cópia (ver Task 7).
- **comum/marcas:** `vacMarcas.compor(blob,f)` grava as marcas num JPEG (qualidade 0,85).
- **Receptor v6:** aceita `sub` de até 3 níveis e `b64` de qualquer tipo até 25 MB, mas **sobrescreve** arquivo de mesmo nome e não valida a pasta `Cadastro/`. Por isso o envio da 5b exige v8 (ver "Trecho para o dono do receptor").

---

### Task 1: Contrato da proposta (`vacCadProp` em comum/bases)

**Files:**
- Modify: bloco `comum/bases`
- Create: `testes/plataforma/cad-proposta.test.mjs`

**Interfaces** (puras, sem `Store`, `Cad` nem DOM):
- `vacCadProp.valida(P) → P`. Lança erro com texto curto, por exemplo "Proposta sem identificação" ou "Mais de 60 fotos".
- `vacCadProp.ID_RX`.
- `vacCadProp.nomeFoto(cod,nome,dia,nn)`.
- `vacCadProp.renomear(nomeArq,prov,cod)`.
- `vacCadProp.prov(cad,id,prov) → código|null`, pelo `equipamentos[].propostaCel`, ativo ou não.
- `vacCadProp.ordemNovos(novos) → novos`, com o pai antes do filho. Ciclo ou pai `N<k>` inexistente marca `erro` no item.

- [ ] **Step 1: Teste que falha** (`vm`, como `vac-mapa.test.mjs`):
  - **P1:** proposta válida passa. Cada campo obrigatório ausente ou com tipo errado recusa com a frase esperada. Os limites (51 novos, 61 fotos, x = 101) recusam. `id` fora de `ID_RX` recusa.
  - **P2:** `nomeFoto('EQ10','Área Trayloader','2026-12-23',1)` → `EQ10_Area-Trayloader_20261223_01.jpg`. Nome com `/`, `..`, emoji ou 80 caracteres sai limpo e cortado.
  - **P3:** `renomear('N1_Esteira-2_20261223_01.jpg','N1','EQ45')` → `EQ45_Esteira-2_20261223_01.jpg`. Não troca `N1` no meio do nome.
  - **P4:** `prov(cad,'20261223-7001-1-ab12','N1')` acha `EQ45` pelo `propostaCel`. O mesmo `N1` de outra proposta não acha.
  - **P5:** `ordemNovos` com `N2` pai de `N3` e `N3` antes no vetor ordena. Ciclo `N4↔N5` e pai `N9` inexistente marcam erro sem laço.
- [ ] **Step 2:** ver falhar (`node --test testes/plataforma/cad-proposta.test.mjs`).
- [ ] **Step 3:** implementar em `comum/bases`, perto de `vacArvore`/`vacMapa`.
- [ ] **Step 4:** passar; `npm run test:unit`.
- [ ] **Step 5:** metadados, build; commit "Cadastro de campo: contrato da proposta do celular".

### Task 2: Caixa e importação (comum/interface, motor/portal)

**Files:**
- Modify:
  - bloco `comum/interface`: `vacCelCaixa.itens/receber/resumo` aceitam `linha-cadastro-proposta` como tipo `cd`; novo `vacCelArq`; a caixa do simulador valida igual;
  - bloco `motor/portal`: `viewImpCelular` com arquivos `.json` e `.jpg`, e "Abrir pasta" (`webkitdirectory`).
- Create: `testes/plataforma/cad-caixa.cjs`; registrar.

**Interfaces:**
- `vacCelArq.por(id,nome,blob)`, `ler(id,nome)`, `nomes(id)`, `apagar(id)` sobre o IndexedDB `vacCelArq`, com chave `<id>/<nome>`.
- A foto só é aceita se for JPEG (bytes `FF D8 FF`), com até 8 MB, se estiver listada na proposta e se o tamanho e o SHA-256 forem os declarados (`bytes`, `sha256`).
- Item da caixa: `{k:'linha-cadastro-proposta:<id>', tipo:'cd', p, st, arq:{<nome>:bytes}, faltam:[nomes]}`.
- `resumo` mostra "N novos · N posições · N fotos (faltam F)".
- `Descartar` apaga também os arquivos do `vacCelArq`.

- [ ] **Step 1: Teste que falha** `cad-caixa.cjs` (demo, `#/portal` › Importações › 07; proposta e JPEGs gerados por canvas):
  - **C1:** abrir `proposta.json` e 3 JPEGs de uma vez → um item `cd` pendente, "3 fotos (faltam 0)"; o `localStorage` da caixa não contém `base64` nem `blob`.
  - **C2:** "Abrir pasta" com duas subpastas de proposta → dois itens; as fotos vão para a proposta da mesma subpasta.
  - **C3:** proposta antes e fotos depois (em duas leituras) → a mesma linha completa "faltam" → 0. A mesma proposta de novo → "já estava na caixa", sem item a mais.
  - **C4:** JPEG fora da lista → "foto fora da proposta: X", não guardada. PNG renomeado para `.jpg` → recusado. Foto de 9 MB → recusada. JSON de outro tipo → a mensagem atual da caixa.
  - **C5:** cota do IndexedDB esgotada (espião que lança `QuotaExceededError` na 2ª foto) → mensagem "Memória do navegador cheia…", item com "faltam" correto, nenhum item "completo" falso.
  - **C6:** simulador: a proposta vai para a caixa fictícia, com selo e sem botão de aprovar. A caixa real continua vazia.
  - **C7:** Descartar → item e arquivos saem.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3:** implementar. A leitura dos arquivos agrupa por pasta relativa (`webkitRelativePath`) ou, sem ela, pelos nomes listados em cada proposta.
- [ ] **Step 4:** passar; rodar `imp-celular`, `imp-celular-maquina`, `modelos-caixa`, `modelos-aprovar`, `celular-perfis-simulacao`.
- [ ] **Step 5:** metadados, build, unit; commit "Importação via celular: proposta de cadastro e fotos na caixa".

### Task 3: Passo 1 · Administração cria os equipamentos (motor/portal)

**Files:**
- Modify: bloco `motor/portal` (botão "Criar equipamentos (passo 1)" no item `cd` de Importações › 07; modal de revisão no molde de `impCelValidar`)
- Create: `testes/plataforma/cad-aprovar-adm.cjs`; registrar.

**Interfaces:**
- `CadPasso1.analisar(P,D)` devolve uma linha por `novo`, no formato `{prov, nome, pai, paiCod, estado, motivo?, cod?, parecido?}`:
  - `estado` é `ok`, `repetida`, `ausente` ou `invalida`;
  - `repetida`: já existe equipamento com `propostaCel` igual a `(id, prov)`, e a linha vem com `cod`;
  - `ausente`: pai desativado ou inexistente, ou o pai `N<k>` está de fora; os netos também ficam de fora;
  - `parecido`: equipamento ativo com o mesmo nome normalizado sob o mesmo pai.
- `CadPasso1.aplicar(P,escolhas)`:
  - monta as ops `{acao:'criação', tipo:'equipamentos', codigo:EqMes.proximo(D,usados), origem:'proposta do celular '+id, motivo, item:{codigo, nome, pai, linha:<linha do pai>, posicao, tipo:'equipamento', papel:'equipamento', categoria:'linha', fabricante:null, modelo:null, numeroSerie:null, ano:null, dados:{}, foto:null, documentos:[], ativo:true, propostaCel:{id, prov}}}`, em `ordemNovos`;
  - grava por `Cad.ops` e espera `Cad.confirmar`;
  - guarda no item da caixa `cd.prov = {N1:'EQ45', …}` e `cd.passo1 = {em, porId, por}`;
  - "Usar o existente EQxx" não grava nada no cadastro: só põe o código em `cd.prov`.

- [ ] **Step 1: Teste que falha** `cad-aprovar-adm.cjs` (demo; proposta com `N1` pai `EQ10`, `N2` pai `N1`, `N3` pai `EQ99` inexistente):
  - **A1:** passo 1 → cria `N1` e `N2` com códigos seguidos de `EqMes.proximo` e `N2.pai` = código de `N1`; `N3` fica "pai não existe mais"; os itens têm `propostaCel` e `papel:'equipamento'`; o texto "gravado" só aparece depois de `Cad.confirmar`; `cd.prov` está preenchido.
  - **A2:** passo 1 de novo → tudo `repetida`, nenhuma op na fila, nenhum código novo.
  - **A3:** a mesma `N1` em outra proposta (`id` diferente) → cria outro equipamento (chave `(id, prov)`). Nome igual sob o mesmo pai → aviso "parecido", com a escolha "Usar o existente"; escolhido, nada é gravado no cadastro e `cd.prov.N1` = existente.
  - **A4:** perfil que só consulta Equipamentos → botão desabilitado, com o motivo; `CadPasso1.aplicar` forçado → `Cad.ops` recusa e nada vai para a fila.
  - **A5:** regra 2: nenhum equipamento existente muda (`JSON` dos antigos igual antes e depois). `exports` da Produção e das Paradas iguais (`calcExports` comparado).
  - **A6:** fila do cadastro não gravada (pasta fora: `Store.mode` sem gravação) → "guardada neste navegador"; recarregar e repetir o passo 1 → `repetida` pelas ops na fila (`Cad.D` recomposto), sem código em dobro.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3:** implementar. Conferir antes que `cadValida`/`cadValidarItem` aceitam o campo extra `propostaCel` (como `pontoLinha360`). Se não aceitarem, acrescentar só esse campo à lista de extras permitidos, sem mudar `VAC_CAD_VERSAO`.
- [ ] **Step 4:** passar; rodar `eq-arvore`, `adm-cadastro-confirmacao`, `adm-duas-estacoes`, `equipamentos-mes`, `base-limpa-formato`, `prod-numeros`.
- [ ] **Step 5:** metadados, build, unit; commit "Administração: passo 1 da proposta do celular cria os equipamentos".

### Task 4: Passo 2 · Linha 360° aplica pontos e fotos, com retomada (motor/linha)

**Files:**
- Modify: bloco `motor/linha`:
  - novo `CadProp` no molde de `ModProp`;
  - op `{k:'cadProp',it}` em `applyOp` e bloco aditivo `cadPropostas`;
  - botão "Propostas de cadastro" ao lado de `#modelosProp`;
  - rota `#caixa=cadastro`.
- Create: `testes/plataforma/cad-aprovar-linha.cjs` e `testes/plataforma/cad-retomar.cjs`; registrar.

**Interfaces:**
- `CadProp.analisar(P,D,item)`: cada linha tem `estado` igual a `ok`, `conflito`, `repetida`, `ausente`, `invalida` ou `semCodigo`.
  - **Código de `N<k>`:** primeiro `item.prov`, depois `vacCadProp.prov(vacCad(), id, prov)`. Sem nenhum dos dois, `semCodigo`, com o texto "faça o passo 1 na Administração".
  - **Posição de ponto** (`{ponto,de,para}`):
    - `ausente` se o ponto não existe ou está desativado;
    - `repetida` se o ponto já está em `para` (tolerância 0,05);
    - `conflito` se o ponto atual difere de `de`, com `atual:{x,y}`;
    - senão `ok`.
  - **Pino de equipamento** (`{eq,para}`):
    - ponto determinístico `pc-<id>-<prov|cod>`;
    - `repetida` se `pontoDoEq(cod)` já é esse ponto;
    - `conflito` se o equipamento já tem outro ponto ("mover para cá / manter");
    - `ausente` se o equipamento está inativo.
  - **Foto:**
    - destino `IMAGENS/Linha/<pasta do código>/<renomear(nome)>`;
    - a pasta é a primeira existente cujo nome começa pelo código seguido de espaço, `_`, `-` ou fim (`vacMapa.donoPasta`); se não houver, `<COD> <Nome>`;
    - estado `ok`, ou `invalida` sem o arquivo no `vacCelArq`.
- `CadProp.aplicar(P,item,escolhas)`. Exige `fmPode('configurar')` e `fmPodeArquivo()` e segue esta ordem:
  1. **Fotos**, uma a uma:
     - se o destino existe com o mesmo tamanho e o mesmo SHA-256, conta como já copiada;
     - se existe com outro conteúdo, recebe o sufixo `_2`, `_3`…;
     - se não existe, é criada (`getFileHandle(nome,{create:true})` só depois de confirmar que não existia; nunca sobrescreve).
  2. **Posições e pinos** com `Store.commit` (`{k:'ponto'}` para mover; `{k:'local'}` com id determinístico seguido de `{k:'vinculo'}` para pino novo).
  3. **Fecho:** `{k:'cadProp', it:{id, em, porId, por, propostoPorId, n:{posicoes, pinos, fotos}, fotos:[{de, para, marcas}]}}`.
- `analisar` marca a proposta inteira `repetida` quando `cadPropostas` já tem o `id`.
- Na caixa: `C.gravado(k, n, null, 'Linha 360°')`. Depois, `vacCelArq.apagar(id)`.

- [ ] **Step 1: Teste que falha** `cad-aprovar-linha.cjs` (demo com pasta fictícia gravável; passo 1 feito pela Task 3 ou semeado no cadastro):
  - **L1:** aprovar → os pontos movidos ficam em `para`; o `N1` (EQ45) ganha o ponto `pc-…` com o vínculo; as 3 fotos estão em `IMAGENS/Linha/EQ45 Esteira-2/` com o nome renomeado; `cadPropostas` tem o `id`; o item da caixa fica gravado; o `vacCelArq` do `id` fica vazio.
  - **L2:** aprovar de novo, já sem o item da caixa (importado de novo) → a proposta inteira `repetida`, nenhuma op e nenhum arquivo novo.
  - **L3:** item sem passo 1 → linhas `semCodigo` com o link para Importações › 07; posições de pontos existentes ainda aplicáveis.
  - **L4:** já existe `IMAGENS/Linha/EQ45_Esteira/` → a foto vai para ela. Arquivo de mesmo nome e outro conteúdo → `_2`; o original fica intacto (bytes iguais).
  - **L5:** ponto movido na plataforma depois do `de` → `conflito` com "Manter o da plataforma / Usar o do celular"; sem escolha não aplica; "Usar o do celular" aplica. Ponto desativado → `ausente`, de fora.
  - **L6:** sem `configurar` → botão desabilitado; `CadProp.aplicar` forçado → `fmSemPerm`, nenhuma op e nenhum arquivo. A op `cadProp` na fila de uma sessão sem permissão é recusada no `applyOp`.
  - **`cad-retomar.cjs`:**
    - **R1:** pasta perdida depois de 3 de 5 fotos (espião em `Store.sub` lança `NotAllowedError` na 4ª) → aviso "parou na foto 4 de 5" e nada gravado como aprovado; devolver a pasta e aprovar → as 3 primeiras são reconhecidas pelo conteúdo, só 2 são copiadas, sem `_2`.
    - **R2:** aba fechada com as ops na fila da Linha 360° antes da gravação (recarregar a página no meio) → reabrir e aprovar → nenhum ponto em dobro (ids determinísticos) e uma só entrada em `cadPropostas`.
    - **R3:** duas abas aprovando ao mesmo tempo (`duas-estacoes.cjs`) → uma entrada em `cadPropostas`, um ponto por equipamento, fotos sem `_2`.
    - **R4:** passo 1 interrompido (A6) e depois passo 2 → nenhum código em dobro.
    - **R5:** passo 2 numa outra "estação" (contexto novo, proposta importada de novo, sem `cd.prov`) → resolve `N<k>` pelo `propostaCel` do cadastro.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3:** implementar. Hash com `crypto.subtle.digest('SHA-256')`; texto da faixa "aguardando gravação" e depois "gravado". Não mexer em `ModProp`, `cil*` nem `opMinha`.
- [ ] **Step 4:** passar; rodar `modelos-aprovar`, `linha-mapa-vincular`, `linha-mapa-unico`, `linha-fotos`, `linha-fotos-dono`, `linha-protecao`, `linha-fila-propriedade.test.mjs`, `base-limpa-motores`.
- [ ] **Step 5:** metadados, build, unit; commit "Linha 360°: passo 2 da proposta do celular, com retomada sem duplicar".

### Task 5: Volta · `aprovadas` no pacote do mapa (motor/linha)

**Files:**
- Modify: bloco `motor/linha` (`MapaEnv.pacote`) e `testes/plataforma/linha-mapa-pacote.cjs`

**Interfaces:**
- `aprovadas`: os ids de `cadPropostas`, os 50 mais recentes, como texto.
- Pacote sem nenhuma aprovação: sem a chave (aditivo; o app antigo ignora).

- [ ] **Step 1: Teste que falha** `linha-mapa-pacote.cjs`:
  - **M7:** depois de `Store.commit({k:'cadProp',it:{id:'20261223-7001-1-ab12',…}})`, `P.aprovadas` contém o id e o arquivo baixado também.
  - **M7b:** com 60 aprovações, só as 50 mais recentes.
  - **M5:** o teste de chaves aditivas da 5a continua passando, com `aprovadas` na lista de acréscimos.
- [ ] **Step 2 a 4:** ver falhar, implementar, passar; rodar `mapa-drive`.
- [ ] **Step 5:** metadados, build, unit; commit "Linha 360°: mapa ao celular leva as propostas aprovadas".

### Task 6: Celular ADM · editar e rascunho (celular/cadastro, celular/linha) · **AGUARDA O DONO DE celular/\***

**Files:**
- Modify: blocos `celular/cadastro` e `celular/linha`:
  - ponte `window.VAC_LINHA_CAD={ehAdm, admId, mapa()}` no molde de `VAC_LINHA_MODELOS`;
  - `mapaLimpo` guarda `aprovadas` (até 50 textos).
- Create: `testes/plataforma/cad-celular-editar.cjs`; registrar.

**Interfaces:**
- **Rascunho** em `localStorage['linha.cad.rascunho']`:
  ```
  {v:1, id, baseMapa, criadoEm, em, porId, prox, mudancas:{posicoes, novos, fotos}}
  ```
  - O `id` nasce no 1º toque de edição: `AAAAMMDD-<admId sem \W>-<n>-<r4>`, com `n` de `linha.cad.envios` + 1.
  - Proposta enviada (congelada) em `linha.cad.enviadas:[{id, em, nomes, fim}]`, até 5.
- **Arrastar:**
  - segurar o pino 400 ms liga o arrasto (vibração curta, se houver); arrastar fora do pino move o mapa;
  - soltar grava `posicoes` com `de` = posição do mapa recebido (a primeira, se mover de novo).
- **Tocar** num nó sem pino próprio e depois no mapa põe `{eq, para}`.
- **+ Filho:** pede nome e pai; `prov = 'N'+prox++` (nunca reaproveita).
- **Desfazer** tira a última mudança.
- Quem não é ADM: nada disso aparece. A chamada forçada lança "Só o celular ADM edita o cadastro."

- [ ] **Step 1: Teste que falha** `cad-celular-editar.cjs` (módulo avulso, como `man-mapa.cjs`, e Linha de `celular-site --arquivo`):
  - **E1:** celular não-ADM: sem "Editar", e arrastar o pino só move o mapa.
  - **E2:** ADM: segurar e arrastar o pino do Ponto 7 → `posicoes[0] = {ponto:'7', de:{x0,y0}, para:{x1,y1}}`. Arrastar de novo mantém o `de`. Arrasto rápido (< 400 ms) move o mapa e não o pino. A pinça não move pino.
  - **E3:** + Filho sob EQ10 → `N1`; + Filho sob `N1` → `N2` com `pai:'N1'`; desfazer `N2` e criar outro → `N3`. A árvore mostra "Novo no rascunho".
  - **E4:** tocar em `N1` e depois no mapa → `{eq:'N1', para}`; aparece o pino provisório.
  - **E5:** o `id` tem o formato `ID_RX` de `vacCadProp` (comparar com a regex extraída de comum/bases) e não muda nas edições seguintes.
  - **E6:** depois de "enviada", as edições vão para um rascunho novo, com outro `id`. `N1` da enviada não aceita filho, pino nem foto ("aguardando aprovação").
  - **E7:** recarregar, `setOffline(true)` e trocar o Linha por um gerado de novo (mesmo `localStorage` e IndexedDB) → rascunho e fotos continuam. Rascunho com `v:2` → "Rascunho de versão mais nova: atualize o app", sem apagar.
  - **E8:** mapa (QR ou Drive) com `aprovadas` que contém o `id` de uma enviada → ela some de `enviadas` com as fotos dela no IndexedDB. O rascunho atual fica. `aprovadas` com o `id` de outro ADM não mexe em nada.
- [ ] **Step 2:** ver falhar.
- [ ] **Step 3:** implementar (gestos no molde de `abrirMapa`; `navigator.storage.persist()` no 1º rascunho).
- [ ] **Step 4:** passar; rodar `cad-celular*`, `mapa-drive`, `man-mapa`, `linha-voltar`, `npm run test:celular`.
- [ ] **Step 5:** metadados, build, unit; commit "Cadastro no celular: ADM arrasta pinos, propõe filhos e guarda rascunho".

### Task 7: Celular ADM · fotos e envio (celular/cadastro, celular/linha) · **AGUARDA O DONO DE celular/\* E O RECEPTOR v8**

> **Emenda (24/12/2026, contrato aprovado pelo coordenador): [docs/receptor-v8-cadastro.md](../../receptor-v8-cadastro.md) manda sobre o texto abaixo.**
> - O envio usa a ação própria `acao:'cadEnviar'` com `{token, acao, id, nome, conteudo, b64?, tipo, sha256?}`, não a rota genérica `sub`/`nome`. Ponte: `VAC_LINHA_CAD.enviar(id, nome, conteudo, b64, sha256)` e `listar(id)` (com `bytes`).
> - Fotos com `sha256` no pedido; `proposta.json` por último; erros e textos exatos da seção 6 do contrato; timeout de 120 s só nas fotos; com `cad:false` o botão chama `bkCap(true)`; "Testar conexão" do ADM ganha a linha Cadastro; colisão de nome para e manda Baixar ou compartilhar; 6ª enviada sem aprovação avisa sem bloquear; sem QR do Cadastro.
> - O receptor v8 real ainda não existe (o dono de `celular/*` implementa depois da v7). V2 e V3 rodam contra `testes/receptor-cad-sim.cjs`, um substituto de teste que cumpre o contrato por cima de `testes/receptor-sim.cjs` (GET com `cadastro:true`, `cadEnviar`, `listar` com `bytes`, pasta fechada, proposta cortada, faltam fotos, foto não confere). O teste diz em voz alta que roda contra o substituto. Quando a v8 real chegar à `main`, o substituto sai e os mesmos casos rodam contra o `.gs` real.

**Files:**
- Modify:
  - bloco `celular/cadastro`: fotos e envio;
  - bloco `celular/linha`: `bkCap` guarda `cad: j.cadastro===true`; `VAC_LINHA_CAD.enviar(sub,nome,conteudo,b64)` e `listar(sub)` pelo token de gravação, só ADM; `compartilhar` aceita vários arquivos.
- Create: `testes/plataforma/cad-celular-fotos.cjs` e `testes/plataforma/cad-celular-envio.cjs`; registrar.

**Interfaces:**
- **Foto:**
  - câmera ou galeria; redução (cópia mínima de `reduzirFoto`: 1280 px, JPEG, sem EXIF); editor de marcas com `VAC_MARCAS` (as mesmas ferramentas e cores);
  - "Concluir" grava `vacMarcas.compor`, ou seja, as marcas **na imagem**;
  - o blob vai para o IndexedDB `linha-cadastro` e `fotos[]` ganha `{nome:vacCadProp.nomeFoto(...), eq, w, h, bytes, sha256, marcas, em}` (`sha256` e `bytes` do blob final, por `crypto.subtle.digest('SHA-256')`);
  - `nomeFoto` é uma cópia mínima, com teste de igualdade contra comum/bases.
- **Baixar ou compartilhar** (sempre, sem receptor): `proposta.json` mais as fotos, num `navigator.share({files})` só; sem Web Share, um download por arquivo. Nomes iguais aos da pasta do Drive.
- **Enviar ao Drive:** só com `bkCap().cad`.
  - Envia as fotos em `Cadastro/<id>/` (`b64:true`, `tipo:'image/jpeg'`), uma por vez.
  - Guarda em `enviando.feitos` cada aceita (`ok` ou `ja`).
  - `proposta.json` vai **por último**.
  - Ao fim, a proposta entra em `enviadas` (congelada) e o contador `linha.cad.envios` sobe.
  - Retomar começa pelo que falta (confere com `listar`).
  - Sem `cad`: "O receptor do Drive ainda não aceita o Cadastro (precisa da versão 8). Use Baixar ou compartilhar."
  - Receptor sem resposta: "Não sei se o Drive aceita: sem resposta do receptor."

- [ ] **Step 1: Teste que falha.**
  - **`cad-celular-fotos.cjs`:**
    - **F1:** foto de 4000x3000 gerada por canvas → 1280x960, JPEG, nome `EQ10_Area-Trayloader_20261223_01.jpg`; a 2ª do dia → `_02`.
    - **F2:** marca seta vermelha → o pixel sob a seta é vermelho no JPEG guardado; `marcas` no JSON com 1 item.
    - **F3:** foto de `N1` → `N1_…`. Foto listada e blob apagado do IndexedDB → "foto perdida", e Enviar/Baixar ficam bloqueados até tirar ou refazer.
    - **F4:** igualdade de `nomeFoto` celular × comum/bases numa tabela de 20 nomes.
  - **`cad-celular-envio.cjs`:**
    - **V1:** receptor v6 simulado → o botão do Drive explica que precisa do v8; Baixar/compartilhar entrega `proposta.json` mais 3 JPEGs com os nomes certos (Web Share simulado), e a proposta baixada passa em `vacCadProp.valida`.
    - **V2:** receptor v8 (simulado, depois do merge do dono) → arquivos em `Cadastro/<id>/`, com `proposta.json` por último, e a proposta fica congelada.
    - **V3:** rede cai depois da 2ª foto → recomeça pela 3ª; a 2ª reenviada responde `ja:true`, sem arquivo em dobro no Drive.
    - **V4:** 60 fotos → envio completo e contagem certa. Celular não-ADM → nenhum botão de envio, e `VAC_LINHA_CAD.enviar` recusa.
- [ ] **Step 2:** ver falhar. O V2 e o V3 ficam marcados como pendentes até o receptor v8 estar na `main`, com um aviso explícito no teste: nunca passam em silêncio.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** passar; rodar `bk-adm-celular`, `bk-celular`, `modelos-envio`, `man-marcas`, `app-cel-marcas`, `receptor-drive.test.mjs`.
- [ ] **Step 5:** metadados, build, unit; commit "Cadastro no celular: fotos com marcas e envio da proposta".

### Task 8: Ponta a ponta, versão 3.2.196 e docs

**Files:**
- Create:
  - `testes/plataforma/cad-ponta-a-ponta.cjs` (registrar);
  - `homologacao/3.2.196.json` e o HTML gerado.
- Modify:
  - `Plataforma.html`: `VERSION` 3.2.196, `NOVIDADES`, `PAGE.versao` da Linha 360° e da Administração, `VERSOES`;
  - `package.json` e lock;
  - `dados/cenario`, por `node scripts/cenario-demo.cjs --gravar`;
  - `CELULAR/LEIAME.md` ("Cadastro de campo: proposta do ADM");
  - `docs/FUNCIONALIDADES.md` (`EQ-ARV-05b`);
  - `docs/ESCOPO-EQUIPAMENTOS.md` (AR-05 pronta);
  - `CLAUDE.md` (motor/linha: `cadPropostas`; motor/portal: passo 1);
  - `PENDENCIAS.md`.

- [ ] **Step 1: Teste** `cad-ponta-a-ponta.cjs`, ADM e técnico simulados com receptor v8 simulado:
  1. A Linha 360° gera o mapa e o ADM recebe.
  2. O ADM arrasta um pino, cria `N1`, tira 2 fotos e envia.
  3. Os arquivos do receptor simulado são passados à plataforma por Importações › 07 › Abrir pasta.
  4. Passo 1, depois passo 2.
  5. Enviar mapa ao celular leva `aprovadas`.
  6. O ADM limpa a enviada e publica `Gestao/mapa.json`.
  7. O técnico baixa e vê `EQ45` na árvore com o pino.
  - Variante sem receptor novo: Baixar/compartilhar → Abrir arquivos → mesmo resultado.
- [ ] **Step 2: Ataque.** Os 5 itens do Review Focus, com 360/390 px e DejaVu nas telas novas (modal do passo 1, "Propostas de cadastro" e telas do ADM). Defeito achado → correção com teste.
- [ ] **Step 3: NOVIDADES** (frases curtas):
  - "novo · Linha no celular: o ADM ajusta pinos, propõe equipamentos filhos e tira fotos marcadas no Cadastro; envia pelo Drive ou por arquivos."
  - "novo · Importações › 07 recebe a proposta de cadastro com as fotos."
  - "novo · Aprovação em dois passos: Administração cria os equipamentos; Linha 360° aplica pontos e fotos."
  - Homologação: `node scripts/homologacao.mjs nova`, completar e rodar `node scripts/homologacao.mjs`.
- [ ] **Step 4:**
  - Rodar `node scripts/cenario-demo.cjs --gravar`, `npm run atualizar:metadados`, `npm run build`, `npm run test:unit`, `npm test`, `npm run test:plataforma`, `npm run test:celular`, `npm run test:reprodutibilidade` e `node scripts/homologacao.mjs --verificar`.
  - Commit "Plataforma 3.2.196: cadastro de campo pelo celular ADM".

---

## Trecho para o dono do receptor (pedido para o v8; nenhuma linha deste plano mexe no `.gs`)

Mudança mínima pedida no `CELULAR/receptor-drive.gs` v8 (a mesma versão dos avisos). Tudo o que não está aqui continua como no v6/v7.

1. **GET:** acrescentar `cadastro: true` à resposta.
2. **Pasta:** POST com `sub` que começa por `Cadastro` só é aceito com **exatamente 2 níveis**, `Cadastro/<pasta>`. A `<pasta>` tem de casar com `^\d{8}-[A-Za-z0-9]{1,20}-\d{1,4}-[a-z0-9]{4}$`. Senão, `{ok:false, erro:'cadastro: pasta inválida'}`.
3. **Tipos aceitos em `Cadastro/<pasta>/`:**
   - `proposta.json`: texto, `b64` ausente, até **1 MB**. O conteúdo precisa ser um JSON com `a==='linha-cadastro-proposta'`, `v===1` e `id` igual a `<pasta>`. Senão, `erro:'cadastro: proposta inválida'`.
   - Foto: nome que casa com `^[\p{L}\p{N}_.\-]{1,120}\.jpe?g$` (com a flag `u`), `b64:true` e `tipo:'image/jpeg'`. Decodificada, até **8 MB** (abaixo do limite geral de 25 MB). Os bytes começam por `FF D8 FF`.
   - Qualquer outro nome ou tipo (PDF, PNG, `item`, `apagado`): `erro:'cadastro: tipo de arquivo não aceito'`.
   - Foto acima de 8 MB: `erro:'cadastro: arquivo grande (máx. 8 MB)'`.
4. **Só cria, nunca sobrescreve nem apaga** dentro de `Cadastro/`, na mesma trava (`LockService`):
   - nome que já existe com o **mesmo tamanho** em bytes → `{ok:true, nome, ja:true, v}`, sem regravar;
   - nome que já existe com outro tamanho → `erro:'cadastro: arquivo já existe com outro conteúdo'`;
   - com `proposta.json` já presente, qualquer arquivo **novo** na pasta → `erro:'cadastro: pasta fechada'`. A repetição igual continua `ja:true`.
5. **Tokens:** gravar e listar `Cadastro/` só com `TOKEN` (o `listar` atual já serve para o celular conferir o que subiu). `TOKEN_LEITURA` continua sem acesso a `Cadastro/` (como hoje). `ler` de `Cadastro/` não é necessário.
6. **Testes do dono** em `testes/plataforma/receptor-drive.test.mjs`, com o `receptor-sim.cjs`:
   - GET com `cadastro`;
   - cada um dos 6 textos de erro;
   - `ja:true` no reenvio igual;
   - `pasta fechada` depois do `proposta.json`;
   - foto de 8 MB passa e a de 8 MB + 1 byte não;
   - `TOKEN_LEITURA` recusado;
   - os outros caminhos (backup, itens, PDFs, `Gestao/modelos.json` assinado) iguais ao v7.
7. **Documentação** no cabeçalho do `.gs` ("Versão 8 · … Cadastro de campo") e em `CELULAR/LEIAME.md`, junto com a parte dos avisos.

Os textos de erro são lidos pelo celular como estão (prefixo `cadastro:`), então pede-se que fiquem exatamente iguais. Sem o v8, o celular não tenta o Drive e oferece Baixar/compartilhar.

## Decisões tomadas neste plano (para conferir)

- **`propostaCel:{id, prov}`** no equipamento, em vez de `origem:{proposta, prov}` da spec. `origem` já é o campo da operação e da auditoria no cadastro (`o.origem`, `a.origem`), e o mesmo nome no item confundiria.
- **`id` da proposta = nome da pasta com o sufixo `-<r4>`** (`AAAAMMDD-IDadm-n-r4`). Sem ele, o contador local reinicia quando o app é reinstalado e repete o `id`; aí o `N1` novo seria tomado pelo equipamento criado da proposta antiga.
- **Rascunho enviado congelado** (diferente do Checklist, em que editar depois de enviar troca o `id`). Com ids provisórios, editar e reenviar criaria equipamentos em dobro.
- **Conflito pelo `de` de cada posição**, não pelo `baseMapa`. A plataforma não guarda os mapas antigos; `baseMapa` fica só como informação.
- **Fotos na plataforma em IndexedDB (`vacCelArq`)**, não no `localStorage` nem numa pasta temporária. O passo 2 em outro computador importa os arquivos de novo lá: `cd.prov` falta, e o código vem do `propostaCel` do cadastro (R5).
- **"Usar o existente"** no passo 1 fica só no item da caixa. Gravar `propostaCel` num equipamento existente seria editar o cadastro sem necessidade.
- **Retomada por conteúdo (SHA-256)** para as fotos e por id determinístico (`pc-<id>-<prov|cod>`) para os pontos. Assim não depende de um registro de progresso gravado no meio.
- **O prefixo `N<k>` do arquivo vira o código na cópia.** A pasta do código é reaproveitada quando já existe (a Entrega 3 dá o dono pela pasta).
- **Envio ao Drive só com v8 (`cadastro:true`).** O v6 aceitaria tecnicamente (subpasta e `b64`), mas sobrescreve e apaga arquivo de mesmo nome e não valida a pasta. Baixar/compartilhar cobre a falta do v8.
- **Sem binários no repositório:** as fotos de teste são geradas por canvas.
- **Fora desta entrega:** componentes pelo celular (spec › Fora do escopo), renomear ou desativar equipamento pelo celular, mudar contorno (`pol`) pelo celular.
