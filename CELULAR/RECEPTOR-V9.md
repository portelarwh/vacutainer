# Receptor do Drive v9 · contrato

Estado: vigente · atualizado 2027-01-01

Formato exato do que o Linha, a plataforma e o receptor (`CELULAR/receptor-drive.gs`, `VERSAO = 9`) trocam a partir da v9. Quem programa as entregas 8 a 13, 16 e 21 do [plano](../docs/PLANO-ENTREGAS-2027.md) segue este arquivo; mudou aqui, muda no código e no teste no mesmo commit.

**Regra de versão:** campo novo e opcional não muda nada. Campo obrigatório novo, nome trocado ou sentido diferente pede `v: 2` naquele formato. Quem lê ignora campo que não conhece e recusa `v` maior que a que conhece.

| Parte | Entrega |
|---|---|
| 1 a 4 · Pedido, papéis, acesso e senha | 7 |
| 5 · Registros: receber e validar (`regEnviar`) | 7 |
| 5.6, 6, 7 e 8 · Ler registros, juntar, publicar e acionadores | 8 |

Tudo está no código e ainda não foi publicado no Google. O celular decide pelo que o GET anuncia, não pelo número da versão.

## 1. Pedido e resposta

POST com o corpo em JSON e `Content-Type: text/plain`, como na v8: o Apps Script não lê cabeçalhos nem responde a preflight. A resposta é sempre HTTP 200 com JSON; o resultado está em `ok`.

```text
pedido   { token, acao, aparelho, porId, enviadoEm, <bloco>: { … } }
resposta { ok: true, agora, v: 9, … }   ou   { ok: false, erro, agora, v: 9, … }
```

| Campo | Regra |
|---|---|
| `token` | `TOKEN`, `TOKEN_LEITURA` ou a chave do celular. Ausente em `acessoAtivar` |
| `aparelho` | O mesmo id que o app já usa em `chk*` e `aviso*`: letra ou número no começo, até 60 |
| `porId` | ID da pessoa no cadastro, texto. Com a chave pode faltar: vale o dono dela |
| `<bloco>` | `ac` nas ações `acesso*`, `reg` nas `reg*`, `adm` nas `adm*` |
| Datas e horas | Dia `AAAA-MM-DD`. Instante ISO 8601 com fuso: `2027-01-04T10:20:00.000Z` ou `…-03:00` |

**Só texto decide acesso.** `acao`, `token`, `aparelho`, `porId` e `nome` são texto; `sub` é texto ou lista de textos; em `item`, `k`, `id`, `dia` e `editadoEm` são texto e `apagado` é `true` ou `false`. Lista, objeto ou número no lugar responde `invalido` com o `campo`, em qualquer ação e com qualquer token. O mesmo vale dentro de `ac`. O GET não lê nada do pedido.

**GET** ganha `acesso: true`, `acessoPronto` (já rodou `prepararAcesso`) e `registros: true`, `juntar: true` e `publicar: true`.

**Erros que valem em toda ação nova ou com a chave:**

| `erro` | Quer dizer | O celular |
|---|---|---|
| `token` | Token errado. Com a chave vem `motivo`: `chave` (não existe) ou `cancelado` | Guarda a fila e pede convite novo |
| `papel` | A chave não pode fazer isso | Não repete |
| `outra-pessoa` | `porId`, do pedido ou do registro, não é o dono da chave | Não repete com esta chave |
| `preparar` | Falta rodar `prepararAcesso` no receptor | Guarda e tenta depois |
| `config` | Sem `PASTA_ID` ou pasta na lixeira | Guarda e tenta depois |
| `ocupado`, `falha` (`tentar: true`) | Nada foi confirmado | Repete o pedido igual |
| `ilegivel` (`arquivo`) | Arquivo do Drive estragado; nunca é recriado | Guarda e avisa o ADM |
| `invalido` (`campo`) | Campo fora do formato. Ação que não existe: `campo: 'acao'` | Corrige; não repete igual |
| `reservado` | Pasta que só a ação própria abre | Não repete |

## 2. Quem pode o quê

Chave do celular: `vk1.<id com 32 hex>.<segredo com 64 hex>`. Vai no campo `token` das ações antigas e das novas. Nunca vai em endereço, QR, arquivo ou registro de erro.

| Ação | `TOKEN` | `TOKEN_LEITURA` | Chave `pessoa` | Chave `adm` |
|---|---|---|---|---|
| Gravar e apagar (POST comum) | Como na v8 | Não | `backup-linha-*.json` na raiz; itens e PDFs em `Técnicos/<pessoa>` e `Operação/<pessoa>`; outro arquivo, só na própria pasta; apaga só `item-*`. Regras do item abaixo | Como o `TOKEN` |
| `listar`, `ler` | Como na v8, menos `ADM/` | Como na v8, menos `Gestao/cadastro.json` e `Gestao/dia.json` | `Gestao`, `Gestao/equipe` e PDFs de `Técnicos/<pessoa>` | Tudo, com `ADM/` |
| `chk*` | Como na v8 | Não | Sim, menos `chkCadastro` | Sim |
| `aviso*` | Como na v8 | Não | Sim, menos `avisoConfig` | Sim |
| `cadEnviar` | Como na v8 | Não | Não | Sim |
| `acessoSenha`, `acessoTrocarSenha` | `papel` | `papel` | Sim | Sim |
| `acessoConvidar`, `acessoListar`, `acessoCancelar` | `papel` | `papel` | `papel` | Sim |
| `regEnviar` | Sim | `leitura-apenas` | Só os próprios registros | Só os próprios registros |
| `regLer` | Sim | `leitura-apenas` | Sim | Sim |
| `adm*` | `papel` | `papel` | `papel` | Sim |

- **O `TOKEN` não cria convite nem abre `ADM/`**, porque hoje está em todos os celulares e já vazou uma vez. Ele convive com as chaves até todos ativarem; depois, o responsável apaga a propriedade `TOKEN`. Para trocar o valor: apagar a propriedade e rodar `criarToken` no editor, que sorteia e grava; com `TOKEN` preenchido ela não faz nada.
- **A chave responde só pelo dono.** Resposta de outra pessoa que ficou na fila do celular volta `outra-pessoa` naquele evento; as demais entram.
- **Item com a chave `pessoa`:** o nome do arquivo tem de ser o de `k` e `id` (`item-mm-<id>.json`, como o Linha já monta) e o `id` do conteúdo tem de ser o do `item`; senão, `item`. Dono é `tecId` (`mm`, `rt`) ou `opId` (`mt`) do que **já está no Drive**; sem dono, qualquer um mexe.
  - Mudar item de outra pessoa: `outra-pessoa`. A mesma edição, reenviada por um colega, responde `antigo: true` e nada muda.
  - Apagar item de outra pessoa: `ok: true` com `mantido: true`. Nada é apagado; o celular só tira da fila.
  - Item novo na pasta de um colega continua aceito. PDF com o mesmo nome na pasta de um colega entra ao lado, sem tirar o anterior.
- `ADM/` e `Registros/` não aceitam o POST comum, nem com a chave `adm`.
- **No `Gestao/equipe/<dia>.json`** cada item ganha `_recebidoEm` (hora do servidor; o reenvio igual não muda) e, só com relógio adiantado, `_antes` (seção 5.1). O dia ganha `apagados: [{ k, id, em }]`. O app atual ignora os três; `_antes` não vai ao `ADM/tudo.json`. Relógio adiantado deixa de travar a correção (seção 5.1).
- **Quatro diferenças da v8 com os tokens:** `ADM/` fechada, `Registros/` sem o POST comum, os dois arquivos com nomes da equipe fora do `TOKEN_LEITURA` e a regra de só texto (seção 1). O resto é igual (teste `receptor-acesso`).

## 3. Convite e ativação

Um registro só: nasce convite e vira o celular. Fica nas **Propriedades do script** (`ACESSO_0` a `ACESSO_f` e `ACESSO_USO`), não num arquivo do Drive: quem abre a pasta não vê nem muda quem tem acesso. De código, chave e senha só existe o resumo (HMAC com `ACESSO_SEGREDO`).

### 3.1 `acessoConvidar` (adm)

```text
ac: { porId, papel: 'pessoa' | 'adm' }          papel ausente = 'pessoa'
→   { convite: { id, porId, papel, venceEm, codigo: '012345' }, trocou }
```

- Vale 7 dias e um uso. O código, com 6 dígitos e zeros à esquerda, só aparece nesta resposta. Resposta perdida: convidar de novo.
- Um convite pendente por pessoa: o novo cancela o anterior (`trocou` = quantos). Celular já ativo não muda.
- **Link:** `<página do Linha>#convite=<id>`. O `#` não vai ao servidor. O código vai na mensagem, fora do link.
- Erro próprio: `grande` (240 registros, ou menos se os textos forem muito longos): cancele celulares que não são mais usados. O cancelado e o vencido saem da lista depois de 90 dias; com a lista cheia, depois de 7. O convite só sai se houver espaço para ativá-lo.

### 3.2 `acessoAtivar` (sem token)

```text
ac: { convite, codigo, senha, pedido, rotulo }      aberto pelo link
ac: { porId,   codigo, senha, pedido, rotulo }      iPhone, na Tela de Início: a pessoa digita o ID e o código
→   { chave: 'vk1.…', id, porId, papel, ativadoEm, repetido? }
```

| Campo | Regra |
|---|---|
| `convite` ou `porId` | Um dos dois. Com `convite`, o `porId` é ignorado |
| `codigo`, `senha` | Texto com 6 e com 4 números |
| `pedido` | 22 a 64 letras, números, `_` ou `-`, de `crypto.getRandomValues`. **Guardar no celular antes de enviar** |
| `rotulo` | Como o ADM reconhece o aparelho, até 40. Opcional |

- **Resposta perdida:** repetir com o mesmo `pedido`. Volta a mesma chave, com `repetido: true`, por 7 dias e só até o primeiro uso dela. Se a senha mudou entre as tentativas, vale a última. Ao receber a chave, guardar e apagar o `pedido`.
- Nem link, nem ID, nem código sozinho traz a chave. São 5 erros de código pelo link e 5 pelo ID, contados à parte: quem tenta adivinhar pelo ID não derruba o link.
- **Pelo ID, todo erro é `codigo`**, com ou sem convite e também depois de bloqueado. Texto do app: "Código errado ou convite bloqueado. Confira ou peça outro ao ADM."
- **Sugestão para a entrega 9:** no iPhone, aceitar também colar o link do convite; assim a ativação usa o `convite`, e não o ID.
- No iPhone, aberto no navegador, o app **não** ativa: manda adicionar à Tela de Início. Ativar ali gastaria o convite no lugar errado.

| `erro` | Quando |
|---|---|
| `codigo` | Código errado (`restam`, só pelo link) ou, pelo ID, pessoa sem convite ou bloqueada |
| `convite-invalido` | O id do link não existe |
| `convite-bloqueado` (só pelo link), `convite-vencido`, `convite-usado`, `convite-cancelado` | Pedir outro ao ADM |
| `senha-fraca` | 4 números iguais ou em sequência (`1111`, `1234`, `4321`). Não conta como erro |

### 3.3 `acessoListar` e `acessoCancelar` (adm)

```text
acessoListar    ac: {}      → { aparelhos: [{ id, porId, papel, sit, criadoEm, venceEm, ativadoEm, canceladoEm, ultimoUso, aparelho, rotulo, este }] }
acessoCancelar  ac: { id }  → { id, avisos, repetido? }
```

- `sit`: `convidado`, `bloqueado` (5 erros), `vencido`, `ativo` ou `cancelado`. `ultimoUso` é um dia (UTC). Vazio = não aconteceu. `este` marca o celular que pergunta. Nome não vem: o app usa o cadastro. Com uma propriedade `ACESSO_…` estragada, a resposta traz também `ilegiveis`: a lista está incompleta e os celulares daquela gaveta recebem `falha`.
- Cancelar vale no pedido seguinte e não mexe nos outros. Também tira a inscrição de avisos feita com aquela chave; `avisos: false` = não deu, cancelar de novo tenta outra vez.
- Erros próprios: `ausente` e `ultimo-adm` (o único celular ADM ativo não se cancela; ative outro antes).
- **Esqueceu a senha ou trocou de celular:** convite novo e cancelar o antigo.

### 3.4 No editor do Apps Script

`prepararAcesso` lê `ACESSO_ADM` (o ID da pessoa ADM), cria `ACESSO_SEGREDO` na primeira vez e deixa um convite de ADM na propriedade `ACESSO_CONVITE` (`Código: 000000 · Link: …#convite=<id>`, ou `Convite: <id>` sem `AVISO_SITE`). O registro de execução não mostra código nem convite. A propriedade some quando ele é usado, trocado ou cancelado. Rodar de novo faz só outro convite (celular ADM perdido). Apagar `ACESSO_SEGREDO` e rodar cancela **todos** os celulares. Os acionadores da seção 8 são de `prepararJuncao`, depois de publicar.

## 4. Senha do app

```text
acessoSenha        ac: { senha }        → { }
acessoTrocarSenha  ac: { atual, nova }  → { repetido? }
```

- Precisa da chave. O app não guarda a senha, nem em resumo. Não é a senha da plataforma.
- 5 erros seguidos bloqueiam por 5 minutos, para conferir e para trocar: `senha` traz `restam`; `senha-bloqueada` traz `ate` e `faltamS`. A chave continua valendo para enviar dados: bloqueio de senha nunca segura registro.
- Cada pedido de troca vale um palpite. Repetir a troca com a mesma `atual` e a mesma `nova` responde `repetido: true` (resposta perdida).
- Hoje o app não chama estas duas ações: a senha é criada na ativação e não é pedida de novo.

## 5. Registros do celular

### 5.1 `regEnviar`

```text
reg: { registros: [ … ] }      1 a 50, de qualquer tipo e dia
→    { resultados: [{ id, ok: true, repetido?, antigo?, vale?, aviso? } | { id, ok: false, erro, campo? }] }      na mesma ordem
```

Um recusado não segura os outros. `repetido` e `antigo` (o Drive tem um mais novo) saem da fila. Erros por registro: `invalido`, `outra-pessoa` (também quando o id já é de outra pessoa), `conflito` (mesmo `editadoEm`, conteúdo diferente) e `ilegivel`.

- `antigo` traz `vale: { porId, editadoEm, recebidoEm }`, a versão que ficou. Mostre à pessoa quando `vale.porId` não for ela.
- `aviso: 'fora-da-janela'`: guardado, mas o dia do `id` tem mais de 30 dias e não entra em `ADM/tudo.json`. Em geral é a data do celular errada.
- **`enviadoEm` do pedido é a hora do celular no envio**, não a de quando o registro foi feito. Por ela o receptor mede o erro do relógio.

**Qual versão vale.** A mais nova pelo relógio do servidor: a hora da edição, descontado o erro do relógio do celular (`relogioMin`), e nunca depois de `recebidoEm`. Assim o celular 20 h adiantado não vence a correção feita depois, e a versão antiga que chega atrasada não vence a nova. **Da mesma pessoa no mesmo `aparelho` vale só o `editadoEm` maior**, mesmo que o relógio tenha sido acertado entre dois envios. Por isso o app grava sempre o maior entre a hora atual e o `editadoEm` anterior mais 1 ms.

**Nos turnos, atendimentos e rotinas** (`item` do POST comum), vale a hora da edição (`_em`), nunca depois de `_recebidoEm`. Duas edições com mais de 5 min de adiantamento contam como o mesmo relógio errado: vale a ordem dele. Até 5 min é sobra de acerto e não recusa o turno fechado. A edição que já foi trocada por outra não volta: a cópia antiga responde `antigo`. Para isso o item guarda `_antes`, até 10 horas de edição, só enquanto elas passam da que vale (relógio adiantado).

**Nada some calado.** A versão de outra pessoa ou de outro aparelho que não valeu fica em `outras`, no registro que valeu.

### 5.2 Campos comuns

| Campo | Obrigatório | Regra |
|---|---|---|
| `v` | Sim | `1` |
| `tipo` | Sim | `parada`, `decisao`, `tempo` ou `pedido` |
| `id` | Sim | `<par, dec, tmp ou ped>-<AAAAMMDD>-<6 a 20 letras minúsculas ou números>`. O dia é o da criação no celular, **escolhe o arquivo e nunca muda**, nem se a hora for corrigida |
| `dia`, `turno` | Sim | Dia de produção e código do turno, pela regra que o app já usa. O receptor não calcula turno nem madrugada |
| `porId`, `aparelho` | Sim | Quem fez |
| `criadoEm`, `editadoEm` | Sim | Instantes. Mais de 1 dia no futuro é recusado. Cada correção leva `editadoEm` maior |
| `apagado` | Não | `true` com o registro completo. Ele fica no arquivo, marcado |

Texto não passa do limite: é recusado, não cortado. Campo fora da lista é descartado, e também o que o celular mandar nos campos do receptor.

| O receptor acrescenta | O que é |
|---|---|
| `recebidoEm` | Hora do servidor em que esta versão entrou |
| `r` | Revisão do arquivo do dia em que entrou ou mudou |
| `relogioMin` | Só com mais de 5 min de erro: minutos que o relógio do celular estava adiantado (+) ou atrasado (-). As horas do registro **não** são corrigidas; avise o líder |
| `outras` | Até 5 versões que não valeram, as mais recentes, cada uma com `recebidoEm` |

### 5.3 `parada` (entrega 11) e `decisao` (entrega 12)

| `parada` | Obrigatório | Regra |
|---|---|---|
| `maq` | Sim | Código do equipamento, até 80 |
| `botao` | Sim | `parada`, `manutencao`, `insumo` ou `outro` |
| `cod` | Não | Tipo de parada do cadastro ligado ao botão, até 40 |
| `inicioEm` | Sim | Instante |
| `fimEm` | Não | Vazio = ainda parada. Nunca antes do início |
| `motivo`, `obs` | Não | Até 120 e 300 |
| `corrigida` | Não | `true` quando a hora foi acertada à mão |

Enviar ao iniciar e de novo ao voltar, com o mesmo `id`. Só o dono muda a própria parada.

| `decisao` | Obrigatório | Regra |
|---|---|---|
| `id` | Sim | O da parada, com `dec-` no lugar de `par-`: uma decisão por parada |
| `parada` | Sim | `id` da parada |
| `escolha` | Sim | `linha` (parou a linha), `maquina` (só a máquina) ou `juntar` |
| `causaMaq` | Com `linha` | Equipamento que causou |
| `juntarA` | Com `juntar` | `id` da parada que fica, do celular ou da Produção |
| `inicioEm`, `fimEm` | Não | Hora corrigida pelo líder: as duas ou nenhuma |
| `obs` | Não | Até 300 |

Sem decisão, a parada continua "a confirmar" e fora do OEE. Outro líder pode mudar a decisão: vale a mais nova. A decisão não grava na Produção; quem grava é a importação (entregas 12 e 17).

### 5.4 `tempo` (entrega 13)

| Campo | Obrigatório | Regra |
|---|---|---|
| `chk`, `item` | Sim | Id do checklist e código da pergunta (`MET-01`, `cl\|<parâmetro>` ou avulsa) |
| `previstoMin` | Não | Minutos, 0 a 1440 |
| `realS` | Não | Segundos sem as pausas, inteiro de 1 a 86400. **Não medido = `null`; `0` é recusado** |
| `inicioEm`, `fimEm` | Não | Instantes |
| `pausas` | Não | Até 20: `{ de, ate, motivo }` |

Um registro por pessoa e pergunta. Fica fora do documento `linha-checklist`.

**O app não envia este registro.** Na entrega 13 o tempo foi para a própria resposta do checklist, como campo novo `med`, e a escolha de quem monta, para `crono` no documento e no modelo (docs/FUNCIONALIDADES.md › CHK-CRONO). A ação e a versão do receptor não mudam, mas as regras copiadas nele mudam: publique o v9 com o `receptor-drive.gs` atual. Um v9 publicado sem essas regras descarta os dois campos e mantém a resposta. O registro `tempo` continua aceito. Tempo suspeito leva `med.conferir` (`relogio` ou `alto`, este posto pela regra). Quem confirma envia `responder` com `item` e `confirma: <id da resposta>`; a regra grava um passo `tempo`, sem nova resposta.

### 5.5 `pedido` do NOK (entrega 21)

| Campo | Obrigatório | Regra |
|---|---|---|
| `chk`, `item` | Sim | Como em `tempo` |
| `pede` | Sim | `acao` ou `os` |
| `equip`, `texto` | Não | Até 80 e 300 |

Na junção vira `pedidos: [{ item, tipo: pede, porId, em: criadoEm }]` dentro do checklist, o campo que a Linha 360° já lê.

### 5.6 `regLer`

```text
reg: { dia, rev }  → { dia, rev, itens: [ … ] }   ou   { dia, rev, semMudanca: true }
```

- `dia` é o do `id`. `rev` é a que o celular já tem, inteiro; 0 ou ausente = nenhuma. Voltam só os registros com `r` maior, com os apagados marcados. Se a `rev` do celular for maior que a do arquivo (foi recriado), voltam todos.
- Arquivo que não existe: `rev: 0` e `itens: []`. Estragado: `ilegivel`, com `arquivo`.
- Não usa a trava. Campos recusados: `reg`, `dia` ou `rev`.

### 5.7 Arquivo `Registros/<AAAA-MM-DD>.json`

```text
{ a: 'linha-registros', v: 1, dia, rev, em, itens: { <id>: registro } }
```

Um por dia, com todos os tipos e pessoas. Não é apagado por ninguém.

## 6. Juntar tudo

```text
admJuntar  adm: { rodada? }  → { sit: 'andando', rodada, feitos, total }   ou
                               { sit: 'pronto', geradoEm, conferidoEm, bytes, faltou }        faltou = quantas linhas
admEstado  adm: {}           → { junto, andando, falha, publicado, acionadores: { juntar, publicar } }
```

- **O app repete** `admJuntar` com a `rodada` recebida até `pronto`, com uns 3 s entre um pedido e outro. `feitos` e `total` são dias e servem para a barra; `total` é 0 no começo. O pedido que fecha um arquivo grande não cabe junto com outro, então pode haver um `andando` com `feitos` igual a `total`.
- Uma junção por vez. Se outra execução está com a vez, a resposta é `andando` na hora. Se o Google interromper, a vez vence em 6,5 min e a próxima continua.
- `admEstado`: `junto` é `{ geradoEm, conferidoEm, bytes, faltou: [ … ] }` ou `null`; `andando` é `{ rodada, feitos, total }` ou `null`; `falha` é `{ erro, em, proxima }` ou `null`; `publicado` é o `ADM/publicado.json` sem o campo `a`, ou `null`; acionador `null` = sem permissão para ver.
- `geradoEm` é de quando o conteúdo mudou; `conferidoEm`, da última vez que se conferiu. Sem novidade o arquivo não é regravado.
- **Quando não tem como terminar:** `grande` (passou de 45 MB) ou 3 falhas seguidas encerram a rodada. O acionador só tenta de novo em 6, 12 e depois 24 h; `falha.proxima` diz quando. O botão do ADM tenta na hora. O `tudo.json` anterior continua valendo em todo erro.
- Erros próprios: `grande` e `invalido` com `campo` `rodada` ou `adm`.

**`ADM/tudo.json`**, de 30 dias atrás até hoje (UTC), pelo dia de produção:

```text
{ a: 'linha-tudo', v: 1, id: 'tudo-<AAAAMMDDhhmmss>', geradoEm, de, ate, receptor: 9,
  mt: [], mm: [], rt: [],                 como em linha-plataforma v1, com _em = editadoEm e _recebidoEm; de Gestao/equipe/<dia>.json
  checklists: [],                         documentos linha-checklist v1, com pedidos: [{ item, tipo, porId, em, id, equip, texto }] e tempos: [registro de 5.4]
  paradas: [], decisoes: [],              registros de 5.3, sem os apagados
  tempos: [], pedidos: [],                registros de 5.4 e 5.5, só os que não acharam o checklist
  apagados: [{ id, tipo, editadoEm, recebidoEm }],   tipo: mt, mm, rt, parada, decisao, tempo ou pedido
  envios: [{ porId, ultimoEm, ultimoUso }],          cada pessoa com celular ativo; '' = nunca
  faltou: [{ arquivo, erro, quantos? }] }
```

- **Um por `id`**, vale o mais novo pela regra da hora (seção 5.1): turnos, atendimentos, rotinas e registros. Nos checklists vale a maior `rev`. Foto e PDF ficam nas pastas deles.
- **Ausência não quer dizer apagado.** Quem importa só apaga pelo que está em `apagados`. Turno, atendimento e rotina apagados ficam lá enquanto o dia deles estiver na janela, e saem se voltarem a ser enviados. O que foi apagado antes da v9 não aparece.
- `ultimoEm` é a hora **do servidor** no último envio, guardada também depois dos 30 dias. O que foi enviado antes da v9 não tem essa hora: vale a da edição, até quando o arquivo foi gravado. `ultimoUso` é o último dia em que o celular falou com o Drive.

| `erro` em `faltou` | Quer dizer |
|---|---|
| `ilegivel`, `leitura` | O arquivo não entrou nesta vez; vale a última leitura boa, se houve. A próxima tenta de novo |
| `registro` | `quantos` registros fora do formato ficaram de fora |
| `fora-da-janela` | Chegou registro de um dia com mais de 30 dias. Está no arquivo do dia, mas não neste. O aviso dura 30 dias |
| `ilegivel` em `ACESSO_<x>` | Parte das chaves está estragada: os celulares dela não estão em `envios` |
| `ilegivel` em `ADM/partes/indice.json` | Perdeu-se o último envio de quem está parado há mais de 30 dias. Sai na junção seguinte |

**Como anda.** Cada dia vira `ADM/partes/<AAAA-MM-DD>.json`, guardado por arquivo de origem; `ADM/partes/indice.json` diz de qual versão de cada origem ele saiu. Só o que mudou é lido de novo, e o que muda durante a junção entra na próxima. As partes são cópia: apagadas, a rodada seguinte refaz. O arquivo novo nasce inteiro como `tudo.parcial.json`, a trava serve só para ele assumir o nome e o anterior vai para a lixeira depois. Uma falha no meio deixa sempre um `tudo.json` completo.

## 7. Da plataforma para os celulares

**`ADM/atualizacao.json`**, gerado pela plataforma e enviado à mão ao Drive:

```text
{ a: 'linha-atualizacao', v: 1, id, geradoEm, cadRev,
  partes: { cadastro: linha-cadastro v1, dia: linha-dia v1, modelos: linha-modelos v1 (assinado), mapa: linha-mapa v1, gestao: linha-gestao v1 } }
```

- `id` é texto de até 60. `cadRev` é opcional. Cada parte é o pacote que já existe, sem mudança, com até 9,5 MB. Parte ausente = não mexer no que está publicado.
- O cadastro vai **sem** `meta.bk` e sem `meta.drivePrivado`: são do QR privado.
- O navegador cria `atualizacao (1).json` ou repete o nome. O receptor olha todo `atualizacao*.json` da pasta `ADM`, também "Cópia de", fora da lixeira (os 30 enviados por último), e cada parte sai do arquivo mais novo em que ela serve. Nenhum é apagado: o responsável limpa quando quiser.

```text
admPublicar     adm: {}              → { id, geradoEm, partes: { <nome>: <situação> }, repetido?, recusados?, preteridos? }
admAtualizacao  adm: { atualizacao } → guarda em ADM/atualizacao-celular.json e publica. É o plano B, pelo QR lido no celular ADM

<situação>  { ok, erro, geradoEm, arquivo, detalhe?, recusada?: { arquivo, erro, detalhe? } }
recusados   [{ arquivo, erro }]         arquivo que não serve inteiro
preteridos  [{ arquivo, geradoEm }]     arquivo bom de que nenhuma parte foi usada, porque outro é mais novo
```

- `ok: true`: a parte enviada é a que vale. Se um arquivo mais novo trazia essa parte com defeito, ele aparece em `recusada`, e vale a anterior boa.
- `ok: false`: nada foi trocado; `erro` e `arquivo` dizem o que foi recusado.
- **`geradoEm` é sempre a data do que está valendo** em `Gestao/`; `''` = não há nada publicado. Mostre: "Continua a de <data>".
- `preteridos` com `geradoEm` vazio = nem foi lido, por haver 30 arquivos enviados depois dele.

| Parte | Arquivo em `Gestao/` | Data que vale | Tem de ter |
|---|---|---|---|
| `cadastro` | `cadastro.json` | `meta.geradoEm` | `op` ou `man` |
| `dia` | `dia.json` | `geradoEm` | `dia` |
| `modelos` | `modelos.json` | `geradoEm` | `rev`, `cil.itens` e a assinatura da v6 |
| `mapa` | `mapa.json` | `geradoEm` | `vb` e `pontos` |
| `gestao` | `gestao.json` | `geradoEm` | `dias` com pelo menos um |

| `erro` da parte ou do arquivo em `recusados` | Quer dizer |
|---|---|
| `ilegivel` | Não é JSON. Pode ter subido pela metade: envie de novo |
| `leitura` | O Drive não entregou agora; a próxima rodada tenta de novo |
| `formato`, `versao` | Não é o pacote esperado, ou é de versão mais nova que o receptor |
| `data` | Sem instante válido, ou mais de 10 min no futuro. **Não passa a valer depois**: acerte o relógio do computador e gere de novo |
| `antiga` | A publicada é mais nova |
| `assinatura` | Modelos sem a assinatura certa; `detalhe` explica |
| `credencial` | A parte levou a chave do Drive |
| `grande`, `desconhecida` | Mais de 9,5 MB; nome de parte que o receptor não conhece |

- Uma parte recusada não segura as outras, e a anterior continua valendo. Sem nenhum arquivo: `ausente`. Todos recusados: `invalido`, com `recusados`; em `admAtualizacao`, `invalido` com `causa`.
- Tudo é conferido antes da primeira gravação. A trava é solta entre uma parte e outra, para os celulares gravarem. A cada vez o receptor confere se `Gestao/` mudou no meio; se mudou, compara de novo.
- O acionador confere de novo quando muda um arquivo enviado, algo em `Gestao/` ou a `MODELOS_CHAVE`. Assim, chave acertada depois e arquivo apagado em `Gestao/` se resolvem sozinhos.
- As partes vão primeiro e os dois resumos por último:

```text
Gestao/atualizacao.json  { a: 'linha-atualizacao-indice', v: 1, id, geradoEm, publicadoEm, partes: { <nome>: { arquivo, geradoEm, sha256 } } }
ADM/publicado.json       { a: 'linha-publicado', v: 1, id, geradoEm, publicadoEm, partes: { <nome>: <situação> }, recusados, preteridos }
```

**O celular** lê `Gestao/atualizacao.json` ao abrir e baixa só a parte com `sha256` diferente (hex, do texto do arquivo). Se o que baixou não bate com o `sha256`, aceita só com data igual ou mais nova que a do índice; senão, fica com o que tem e tenta depois. Isso cobre uma publicação que parou no meio. `Gestao/indice.json` e os dias continuam como hoje: o app atual só percebe modelos e mapa novos pelo `indice.json`. `cadastro.json` e `dia.json` têm nomes: só com a chave ou o `TOKEN`.

## 8. Acionadores

| Função | Quando | Faz |
|---|---|---|
| `admRodadaJuntar` | A cada 6 h | O mesmo de `admJuntar`. Para de ler aos 3 min e 20 s e de montar aos 4 min |
| `admRodadaPublicar` | A cada 15 min | Publica se algo mudou (seção 7) e termina a junção que parou no meio |

`prepararJuncao` cria os dois, um de cada; rodar de novo não repete. Rode só depois de publicar e de arquivar as implantações antigas, que abrem `ADM/` com o `TOKEN`. `pararJuncao` tira os dois, antes de voltar de versão. Não lançam erro: o registro de execução diz o motivo, sem nome nem chave.

## 9. Limites conhecidos

- **Senha e código identificam, não blindam.** Quem tem o celular desbloqueado tem a chave.
- Quem sabe o endereço do receptor e o ID de alguém pode gastar as 5 tentativas pelo ID. O link continua valendo; no iPhone, o ADM convida de novo.
- A chave `pessoa` cria item novo na pasta de um colega (`Técnicos/<outro>`), como hoje: um técnico envia o atendimento do outro. Depois disso só o dono muda. O nome do backup na raiz não diz a pessoa: uma chave pode regravar o backup de outro celular.
- As 16 gavetas das propriedades guardam até 240 convites e celulares. Publicar com outra conta Google mantém os registros; copiar o código para outro projeto não leva.
- **Espaço e cota:** cada `tudo.json` trocado fica 30 dias na lixeira do Drive e conta no espaço. Com 16 MB e 4 trocas por dia, são cerca de 2 GB; esvaziar a lixeira libera. Os acionadores novos somam poucos minutos por dia, pela simulação; o Google limita o total diário de todos (90 min na conta comum).
- **Dois ADM publicando ao mesmo tempo** com arquivos diferentes: cada parte fica com a data mais nova, e o segundo pedido pode responder `ocupado`.
- Pessoa com o relógio adiantado e sem sinal: nos turnos, atendimentos e rotinas o app atual não manda a hora do envio, então não dá para descontar o erro. Vale até a hora em que o Drive recebeu. Dois casos ficam de fora: relógio muito adiantado que volta só em parte (ainda mais de 5 min à frente) tem a correção recusada até passar da hora anterior; e cópia de mais de 10 edições atrás, todas com o relógio adiantado, pode voltar.
- Nada disto rodou no Google: só no simulador, com tempos do Drive supostos. Num mês de 3 turnos e 60 pessoas fictícias, `tudo.json` deu 16 MB, a primeira junção 13 pedidos do celular (o maior, 29 s) e a rodada seguinte 33 s. Meça na publicação. Testes `receptor-acesso`, `receptor-registros`, `receptor-juntar` e `receptor-publicar`.
