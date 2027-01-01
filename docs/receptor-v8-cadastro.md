# Receptor do Drive v8 · Cadastro de campo (contrato)

Estado: histórico · atualizado 2027-01-01. O contrato em vigor é o [RECEPTOR-V9](../CELULAR/RECEPTOR-V9.md). Os planos citados aqui foram entregues e estão só no Git.

Contrato aprovado pelo coordenador em 24/12/2026, com as decisões da seção 9. É para o chat do celular (dono de `celular/*` e de `CELULAR/receptor-drive.gs`). Base lida: `main` em `e5742f6` (receptor `VERSAO = 6`) e o plano da Entrega 5b (`docs/superpowers/plans/2026-12-23-arvore-equipamentos-entrega5b.md`, seção "Trecho para o dono do receptor"). O que não deu para confirmar no código está marcado **[suposição]**.

## 1. Objetivo e escopo

- **O que já existe.**
  - v6 (em produção): grava backup, itens, PDFs, `Gestao/` e `Checklist/proposta-…json` pela rota genérica (`{token, nome, sub, conteudo, b64?, tipo?}`). Sobrescreve arquivo de mesmo nome, sem validar `Cadastro/`. Também confere `Gestao/modelos.json` com `MODELOS_CHAVE`.
  - v7 (checklist por turno; plano `2026-12-23-checklist-turno.md`, Task 2): ações `chk*` com `{token, acao, aparelho, porId, enviadoEm, chk}`, GET com `chk:true`, e recusa a rota genérica em `Checklist/turno/`, `Checklist/cadastro.json` e `Checklist/modelos-turno.json`.
- **O que a v8 acrescenta ao Cadastro.** A pasta `Cadastro/<id>/` aceita só a proposta `linha-cadastro-proposta` v1 e as fotos dela. Só cria, nunca sobrescreve nem apaga. O reenvio igual responde "já recebido", e o GET anuncia `cadastro: true`.
- **Dependência.** A v8 vem depois da v7, que ainda está em revisão em outro chat: na `main` não há v7. A v8 também leva os avisos (plano `2026-12-23-linha-avisos.md`, Task 5: `avisoConfig`, `avisoInscrever`, `avisoSair`, `avisoContato`, `avisoNovos`, GET `aviso`/`avisoPub`). O Cadastro entra **na mesma v8** e não haverá v9 (plano 5b, restrição 4). Por isso o celular decide pelo indicador `cadastro:true`, não por `v >= 8`: uma v8 só com avisos não libera o Cadastro.
- **Fora do escopo:** ações v6 e v7 continuam iguais, fora o campo `v`. `TOKEN_LEITURA` não ganha acesso novo, e o receptor não lê nem edita a proposta além do que está na seção 3.

## 2. Pastas e nomes

Segue a nomenclatura atual (`Checklist/proposta-r<base>-<ID do ADM>-<n>.json`, `Técnicos/<ID> <nome>/`, `Gestao/`): pasta de primeiro nível com nome em português e sem acento no código.

| O quê | Caminho no Drive (dentro de `PASTA_ID`) |
|---|---|
| Pasta da proposta | `Cadastro/<id>/`, com exatamente 2 níveis (`MAX_NIVEIS = 3` continua valendo para o resto) |
| Proposta | `Cadastro/<id>/proposta.json` |
| Fotos | `Cadastro/<id>/<COD ou N<k>>_<Nome>_<AAAAMMDD>_<nn>.jpg`, de `vacCadProp.nomeFoto` |

- `<id>` = `P.id` = `<AAAAMMDD>-<IDadm>-<n>-<r4>`, que casa com `vacCadProp.ID_RX` = `^\d{8}-[A-Za-z0-9]{1,20}-\d{1,4}-[a-z0-9]{4}$`. Tem no máximo 39 caracteres e passa intacto por `partes()`/`limpa(p,60,false)`.
- **Proposta e fotos ficam na mesma pasta.** Não há pasta de fotos separada: Importações › 07 › "Abrir pasta" agrupa as fotos pela subpasta (`webkitRelativePath`, `donoDaFoto` em motor/portal na e5b), e o fechamento por `proposta.json` vale para a pasta inteira.
- **Nome da foto com sequência, não com sha256.** `nn` tem 2 dígitos por código e dia. O `sha256` vai no JSON (`fotos[].sha256`) e no pedido (seção 3). `vacCadProp.valida` já recusa nome repetido na proposta, nome fora de `^[\p{L}\p{N}_.\-]{1,120}\.jpe?g$` e nome que não começa por `limpaCod(eq)+'_'`.

## 3. Tipos de arquivo e limites

**Ação própria `cadEnviar`** (decisão 1, no padrão `chk*` da v7). A rota genérica (`sub`/`nome`) passa a recusar qualquer `Cadastro/` com `cadastro: use cadEnviar`.

**Pedido da foto:**
```
{token, acao:'cadEnviar', id:'<id>', nome:'<foto>.jpg', conteudo:<base64>, b64:true, tipo:'image/jpeg', sha256:'<64 hex>'}
```
**Pedido da proposta:**
```
{token, acao:'cadEnviar', id:'<id>', nome:'proposta.json', conteudo:<texto JSON>, tipo:'application/json'}
```
**Validação por expressão fechada** (ajuste a), antes de qualquer acesso ao Drive:
- `id`: `^[0-9]{8}-[A-Za-z0-9]{1,20}-[0-9]{1,4}-[a-z0-9]{4}$`. Começa por número, sem `.`, `/` ou espaço.
- `nome`: `proposta.json` ou o padrão abaixo, com a flag `u`, aplicada depois de `nome.normalize('NFC')` (rodada 1 da Task 7, 24/12/2026). É o formato de `vacCadProp.nomeFoto`, que mantém no código letras com acento, números, `.`, `_` e `-` (`limpaCod`). Começa por letra ou número, sem `..`, `/`, `\` ou espaço, até 100 caracteres antes de `_AAAAMMDD_nn`.

  ```text
  ^[\p{L}\p{N}](?!.*\.\.)[\p{L}\p{N}_.\-]{0,99}_[0-9]{8}_[0-9]{2}\.jpe?g$
  ```
  - **NFC:** o celular manda o nome em NFC (um nome que muda com `normalize('NFC')` é recusado no celular, antes de enviar). O receptor normaliza para NFC o `nome` do pedido, os nomes dos arquivos da pasta e os `mudancas.fotos[].nome` da proposta antes de comparar, e grava em NFC. Assim `MÁQ1_…` em NFC e em NFD é o mesmo arquivo.
  - **Na plataforma** (rodada 1): o receptor não mexe em `fotos[].eq`, e o cadastro guarda o código como foi digitado (contrato 2). Por isso a comparação é que vale em NFC, sem reescrever nada: `vacCadProp.valida` (nome da foto contra `limpaCod(eq)`), o código do equipamento no passo 1 (`CadPasso1.eq`, o pai) e no passo 2 (`CadProp.codigo`/`eqCad`, que devolvem o código com os bytes do cadastro) e o par foto e proposta em Importações › 07 (nome do arquivo em NFC). Teste `cad-nfc`.
  - **Código guardado em NFD** (rodada 2): na proposta o celular manda os códigos em NFC (`fotos[].eq`, `posicoes[].eq` e `novos[].pai`) e monta o nome da foto pelo `nomeFoto` com o código em NFC (`MÁQ1_…`, não `MA-Q1_…`, que vinha do `limpaCod` trocando o acento solto por `-`). O rascunho, o mapa recebido e o cadastro guardam o código como veio. O `valida` aceita o prefixo byte a byte (`limpaCod(eq)+'_'`, o que já foi gerado como `MA-Q1_`) ou em NFC. Teste `cad-nfc` (N5, proposta feita pelo bloco do celular).
  - O celular (`NOME_RX` em celular/cadastro, `CAD_NOME_RX` em celular/linha) e o receptor usam a mesma expressão. O teste (`cad-celular-fotos`, F4) confere que os nomes do `vacCadProp.nomeFoto` com acento, ponto e código longo passam.
  - **O que ainda não passa:** código que começa por `.`, `-` ou `_`, que tem `..`, longo demais, ou a 100ª foto do mesmo código no mesmo dia (`nn` com 2 dígitos). O `nomeFoto` não muda. O celular avisa antes de abrir a câmera, com o motivo, e o rascunho com essa foto vai só por Baixar ou compartilhar (o Enviar ao Drive recusa antes de mandar qualquer arquivo).
- Fora disso: `cadastro: pasta inválida` ou `cadastro: nome inválido`.
**Respostas:** `{ok:true, nome, v:8}`; repetição igual `{ok:true, nome, ja:true, v:8}`; recusa `{ok:false, erro, v:8}`.

| Item | Regra no receptor |
|---|---|
| `proposta.json` | texto, sem `b64`, até **1 MB**. Precisa ser JSON com `a==='linha-cadastro-proposta'`, `v===1` e `id` igual a `<id>` da pasta. A validação completa fica com `vacCadProp.valida` na plataforma: o receptor não copia o contrato. |
| Foto | só JPEG: `b64:true`, `tipo:'image/jpeg'` e bytes começando por `FF D8 FF`. WebP **não** é aceito: `vacCelCaixa.foto` na plataforma (e5b) recusa o que não é JPEG, e o celular já gera JPEG (`reduzirFoto`, `vacMarcas.compor`). |
| Tamanho por foto | até **8 MB** decodificados (o mesmo limite de `vacCelCaixa.foto`). Abaixo do `MAX_BYTES` geral de 25 MB e da checagem `conteudo.length > MAX_BYTES*1.4`. |
| Tamanho por pedido | 1 arquivo por pedido: no máximo cerca de 11 MB de corpo (8 MB em base64 mais o JSON). |
| Fotos por proposta | até **60** (`vacCadProp.valida`: "Mais de 60 fotos"). Também valem `novos ≤ 50`, `posicoes ≤ 200` e `nome ≤ 60`. |
| Tamanho por proposta | sem soma no receptor: o teto é 60 × 8 MB mais 1 MB. o celular avisa acima de 60 MB no total, sem recusar. |
| `sha256` no pedido (decisão 3) | o receptor calcula `Utilities.computeDigest(SHA_256, bytes)`. Se o resultado diferir do campo, recusa com `cadastro: foto não confere`. |

- **Peso real esperado [suposição]:** foto de 1280 px em JPEG 0,7 (`reduzirFoto`) e, com marcas, recodificada a 0,85 (`vacMarcas.compor`), fica entre 150 e 500 KB. Assim, 60 fotos dão uns 30 MB. Não há medição no repositório.
- **Limites do Apps Script [suposição, não documentados no repositório]:** corpo do POST de app da Web com teto prático perto de 50 MB, execução de até 6 min e `waitLock(20000)` já usado. Um arquivo por pedido fica longe desses tetos. `GD.post` usa 30 s de timeout por padrão: para foto, ver o ponto aberto 4.

## 4. Quem grava e quem lê

- **Celular ADM grava**, só pelo receptor e só com `TOKEN` (`GD.adm()` e `bkCfg().token`). Celular não-ADM não mostra o envio, e `VAC_LINHA_CAD.enviar` recusa (plano 5b, Task 7).
- **Celular ADM lista** `Cadastro/<id>` com `acao:'listar'` e `TOKEN`, para retomar. `TOKEN_LEITURA` continua sem `listar` e `ler` em `Cadastro/`: o código atual só abre `Gestao`, `Gestao/equipe` e `.pdf` de `Técnicos/`, então não muda nada. `ler` de `Cadastro/` não é necessário.
- **A plataforma lê** a pasta sincronizada pelo Drive para computador (CELULAR/LEIAME.md: "com o Drive para computador sincronizando a pasta, é só apontar para ela"), por Importações › 07 › "Abrir pasta" ou "Abrir arquivos do celular (.json e fotos .jpg)". A plataforma não escreve no Drive.
- **Ninguém apaga nada em `Cadastro/`:** nem o receptor (rota `apagado` e `setTrashed` recusados ali), nem o celular, nem a plataforma.
- **"Arquivar e limpar" é a única limpeza, e só local.**
  - Importações › 07 (`#icLimpar`) e Linha 360° › Configuração › Propostas de cadastro › Arquivar e limpar liberam a caixa e o IndexedDB `vacCelArq` **deste navegador**, depois de conferir o SHA-256 de cada destino em `IMAGENS/Linha/…`.
  - Os arquivos no Drive não são apagados. Para limpar `Cadastro/` no Drive, o responsável apaga à mão (ponto aberto 7).

## 5. Idempotência

- **Chave da proposta:** o `id`. Em `vacCadProp` v1 não há campo `rev`: a revisão está no próprio `id` (contador `<n>` do ADM mais `r4`). O rascunho enviado fica congelado, e editar depois do envio abre um rascunho novo com outro `id` (plano 5b, "Decisões"). **[suposição]** "id + revisão" do pedido equivale a `id` aqui.
- **Chave da foto:** `<id>/<nome>`, conferida pelo conteúdo.
  - O receptor compara o `sha256` do pedido com o digest do arquivo que já existe. O trecho do plano compara só o tamanho em bytes.
  - Igual: `{ok:true, ja:true}`, sem regravar. Outro conteúdo: `cadastro: arquivo já existe com outro conteúdo`.
- **Reenvio de `proposta.json`:** texto idêntico ao gravado responde `ja:true`. Texto diferente recebe a mesma recusa de outro conteúdo.
- **Ordem e fechamento:** fotos primeiro, uma por vez; **`proposta.json` por último**, como marcador de fim.
  - Com `proposta.json` presente, arquivo **novo** na pasta: `cadastro: pasta fechada`. A repetição igual continua `ja:true`.
  - Antes de aceitar `proposta.json` (decisão 3), o receptor confere que cada `mudancas.fotos[].nome` está na pasta com o tamanho `bytes`. Senão, recusa `cadastro: faltam fotos`. Assim a pasta fechada é sempre completa.
- **Trava curta** (ajuste b). Fora da trava: validar as expressões, decodificar o base64, conferir `FF D8 FF`, o tamanho e o `computeDigest`. Dentro da trava (`LockService.getScriptLock()`, `waitLock(20000)`), só: achar a pasta, conferir se o arquivo existe e o estado da pasta, gravar. O Drive aceita dois arquivos com o mesmo nome, por isso a conferência e a gravação ficam juntas sob a trava.
- **`proposta.json` vazio ou cortado** (ajuste c). Dentro da trava, o receptor lê o `proposta.json` que existe e classifica a pasta:
  - **fechada**: o arquivo faz `JSON.parse`, tem `a==='linha-cadastro-proposta'`, `v===1` e `id` igual ao da pasta;
  - **aberta com proposta cortada**: o arquivo existe mas está vazio (0 bytes), não faz `JSON.parse` ou não tem esses campos.
  Na pasta aberta com proposta cortada, o receptor aceita fotos que faltam e aceita um `proposta.json` completo e válido. O cortado não é apagado: ganha o nome `proposta.cortado-<AAAAMMDDhhmmss>.json`, e o novo é gravado. Assim, o reenvio completo do celular sempre termina, e a proposta não trava para sempre.
- **Foto cortada** (rodada 1 da Task 7, 24/12/2026). Dentro da trava, com a pasta ainda **aberta** (sem `proposta.json` válido): se a foto que já existe com o mesmo nome tem bytes que são um **prefixo exato** dos bytes da foto nova (gravação que parou no meio, inclusive 0 bytes), o receptor não recusa. A foto velha ganha o nome `<foto>.cortada-<AAAAMMDDhhmmss>`, e a nova é gravada. Qualquer outro conteúdo continua `cadastro: arquivo já existe com outro conteúdo`. Na pasta fechada, nada muda de nome.
  - Essas duas são as únicas trocas de nome permitidas. O arquivo renomeado nunca é apagado.
  - A plataforma ignora os arquivos com `.cortada-` e os `proposta.cortado-…json` em Importações › 07 ("Abrir arquivos" e "Abrir pasta"): eles não viram "foto fora da proposta" nem erro de leitura.
- **Nome da foto que não volta** (rodada 1 da Task 7). O `nn` de uma foto nova olha o rascunho, as enviadas e o que o envio em andamento já mandou ou tentou mandar (`enviando.feitos` e `enviando.tent`). O Refazer também dá um nome novo. Assim, tirar da lista, desfazer ou refazer uma foto que já chegou ao Drive não repete o nome com outro conteúdo.
- **Envio parcial no celular:** `enviando.feitos` guarda cada foto aceita (`ok` ou `ja`). Para retomar, o celular confere com `listar` e começa pelo que falta. A proposta só entra em `linha.cad.enviadas` (congelada) depois do `ok` ou `ja` de `proposta.json`.
  - **Durante o envio (ou o Baixar), o rascunho não muda** (rodada 1 da Task 7): Desfazer, foto, + Filho, pino e arrastar ficam travados com "Envio em andamento…"; na rodada 2 também Editar e Desfazer do mapa e Refazer e Tirar da lista da foto perdida, que voltam no fim.
  - O que fica congelado é exatamente a proposta que foi ao Drive (ou foi baixada), não o rascunho relido. Se, mesmo assim, o rascunho tiver algo a mais, isso vai para um rascunho novo, com outro `id` (e as fotos dele copiadas para esse `id`): o `aprovadas` da proposta enviada nunca apaga o que não foi enviado. Se a memória do celular encher ao gravar esse rascunho novo (rodada 2), o rascunho antigo, com a diferença, não é apagado: na próxima mudança ele é guardado à parte (`linha.cad.rascunho.defeito-…`), como o rascunho já aprovado. Fica de fora (anotado): duas abas do mesmo celular gravando o rascunho ao mesmo tempo.
- **Pasta parcial na plataforma:** sem `proposta.json`, as fotos da pasta dão "foto fora da proposta: X" (e5b, `donoDaFoto`), a não ser que a proposta já esteja na caixa.
  - Mesma proposta de novo: `vacCelCaixa.receber` conta como igual.
  - Mesmo `id` com outro conteúdo: "Esta proposta já está na caixa com outro conteúdo…".
  - Os passos 1 e 2 são idempotentes por `(id, prov)` e por `cadPropostas`.

## 6. Erros

O celular lê `erro` como está. `GD.post` corta o texto em 60 caracteres, e todos abaixo cabem. Nenhuma linha apaga o rascunho: ele fica no celular (`linha.cad.rascunho` ou `linha.cad.enviadas`, fotos no IndexedDB `linha-cadastro`) até chegar um mapa com o `id` em `aprovadas`.

| Resposta | Celular mostra | Celular guarda / faz |
|---|---|---|
| `ok:true` | conta a foto ("enviada") | marca em `enviando.feitos` |
| `ok:true, ja:true` | "já recebido" | marca em `enviando.feitos` |
| sem resposta, timeout, corpo que não é JSON | "Não enviou, tente de novo." ("sem conexão com o receptor" / "demorou demais"; corpo que não é JSON: "resposta inválida do receptor: confira se ele está publicado para Qualquer pessoa") | tudo; retoma do que falta |
| `token` | texto atual: "o receptor não aceitou o token… ou… sem a pasta configurada (PASTA_ID)" | tudo; encerra a rodada |
| `config` | "o receptor está sem a pasta configurada (PASTA_ID)" | tudo; encerra a rodada |
| `cadastro: pasta inválida` | "O Drive recusou a pasta da proposta. Use Baixar ou compartilhar." | tudo; encerra (defeito do app) |
| `cadastro: proposta inválida` | idem, com "proposta" | tudo; encerra |
| `cadastro: tipo de arquivo não aceito` | "O Drive recusou a foto X (tipo)." | tudo; encerra |
| `cadastro: arquivo grande (máx. 8 MB)` | "A foto X passou de 8 MB. Refaça a foto." | tudo; bloqueia o envio até trocar a foto (o rascunho ainda não está congelado) |
| `cadastro: arquivo já existe com outro conteúdo` | "Já há outro arquivo com esse nome no Drive. Use Baixar ou compartilhar." | tudo; encerra (ponto aberto 5). Não vem para a foto cortada (prefixo exato na pasta aberta), que o receptor renomeia para `<foto>.cortada-<AAAAMMDDhhmmss>` e responde `ok:true` |
| `cadastro: nome inválido` | "O Drive recusou o nome da foto X. Use Baixar ou compartilhar." | tudo; encerra (defeito do app) |
| `cadastro: use cadEnviar` | (não deve acontecer: app antigo) | tudo; encerra |
| `cadastro: pasta fechada` | confere com `listar`: com `proposta.json` lá e reenvio igual `ja`, marca como enviada; senão, mesma mensagem do item anterior | tudo |
| `cadastro: foto não confere` | "A foto X chegou diferente. Tente de novo." | tudo; reenvia a foto uma vez e depois encerra |
| `cadastro: faltam fotos` | "Faltam fotos no Drive. Tente de novo." | tudo; refaz `listar` e reenvia as que faltam |
| `vazio`, `grande`, outro texto (`String(err)`, por exemplo trava) | "Não enviou, tente de novo." mais o texto | tudo |

## 7. Compatibilidade

- **Detecção pelo mecanismo atual.**
  - `bkCap(force)` (celular/linha) faz GET e guarda `{ok, v, sub}` em `linha.bk.cap`: 6 h de cache quando `sub`, 20 min quando não.
  - A Task 7 acrescenta `cad: j.cadastro===true`.
  - "Testar conexão" já mostra "✅ Receptor v<N> respondeu" (ponto aberto 2).
- **Receptor v6 ou v7** (GET sem `cadastro`): o botão do Drive não envia nada a `Cadastro/` e diz "O receptor do Drive ainda não aceita o Cadastro (precisa da versão 8). Use Baixar ou compartilhar."
- **Receptor sem resposta:** "Não sei se o Drive aceita: sem resposta do receptor." Nunca "aceita", porque ausência não vira sim.
- **Caminho manual, que vale sempre, com ou sem v8:**
  - **Baixar ou compartilhar:** `proposta.json` mais as fotos, com os mesmos nomes da pasta do Drive, num `navigator.share({files})` só. Sem Web Share, um download por arquivo.
  - **Na plataforma:** Importações › 07 › "Abrir arquivos do celular (.json e fotos .jpg)", ou "Abrir pasta" se os arquivos estiverem numa subpasta `<id>`.
  - **QR:** só a proposta **sem fotos** (só `posicoes` e `novos`) e só se couber (molde das partes `MT1` dos modelos, lidas por `vacQR`). Com foto, sempre arquivo. **[suposição]** O QR do Cadastro não está no plano 5b nem no código da e5b (ponto aberto 6).
- **Nada se perde:** a proposta baixada também entra em `linha.cad.enviadas` (congelada). A limpeza só acontece por `aprovadas`, ou por "Descartar proposta enviada" com confirmação.

## 8. Receptor de teste

- **Onde fica:** `testes/receptor-sim.cjs`, já existente. Ele roda o **`.gs` real** num `vm`, com Drive, propriedades, trava e `ContentService` em memória. Não é uma cópia do contrato: os testes do celular exercitam o código que vai ao Apps Script.
- **Interface atual:** `receptor(props) → {raiz, post(o), get(), json(caminho), pasta(caminho), arquivo(caminho)}`, mais `assinar` e `canon`.
- **Ligação nos testes de navegador:** `ctx.route(URL_RX+'*', …)` responde o GET com `R.get()` e o POST com `R.post(o)`. Todo outro host é abortado, então tudo roda sem internet (molde de `modelos-envio.cjs`, `mapa-drive.cjs`).
- **Acréscimos:**
  - `Utilities.computeDigest` e `Utilities.DigestAlgorithm.SHA_256` simulados com `crypto`, só se o `sha256` do pedido for adotado;
  - opção `receptor(props, {sem:['cadastro']})`, que tira indicadores do GET para simular v6/v7 (V1), em vez de manter uma cópia do `.gs` antigo;
  - `est.falha` por contador (cair depois da 2ª foto, V3), no molde de `modelos-envio.cjs`.
- **Testes:**
  - **Unidade:** `testes/plataforma/receptor-drive.test.mjs`. GET com `cadastro`; cada texto `cadastro:`; `ja:true`; `pasta fechada`; 8 MB passa e 8 MB + 1 byte não; `TOKEN_LEITURA` recusado; rotas v6/v7 iguais.
  - **Navegador (plano 5b):** `cad-celular-envio.cjs` (V1 a V4) e `cad-ponta-a-ponta.cjs`. V2 e V3 ficam pendentes **com aviso explícito** até a v8 estar na `main`.

## 9. Decisões do coordenador (24/12/2026)

1. Ação própria `cadEnviar`; a rota genérica recusa `Cadastro/`.
2. Com `cad:false`, o botão Enviar chama `bkCap(true)`. "Testar conexão" do celular ADM mostra a linha "Cadastro: aceita (v8)" ou "precisa da versão 8".
3. Adotados o `sha256` no pedido e o "faltam fotos" no fechamento, com os textos de erro exatos desta página.
4. Timeout de 120 s só no envio de foto do Cadastro.
5. Colisão de nome com outro conteúdo: o celular para e manda "Baixar ou compartilhar". Não gera `id` novo.
6. QR do Cadastro fica fora agora: só arquivo.
7. A limpeza de `Cadastro/` no Drive é manual, num passo do responsável no CELULAR/LEIAME.md.
8. `listar` devolve também `bytes` (só acréscimo).
9. Na 6ª proposta enviada sem aprovação, o celular avisa e não bloqueia.
10. A v7 sai primeiro; a v8 (avisos e Cadastro) sai numa só publicação.
- Ajustes: (a) expressões fechadas na seção 3; (b) trava curta e (c) proposta cortada na seção 5; (d) sem limite por celular por dia.
