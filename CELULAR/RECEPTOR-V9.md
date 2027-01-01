# Receptor do Drive v9 · contrato

Estado: vigente · atualizado 2027-01-01

Formato exato do que o Linha, a plataforma e o receptor (`CELULAR/receptor-drive.gs`, `VERSAO = 9`) trocam a partir da v9. Quem programa as entregas 8 a 13, 16 e 21 do [plano](../docs/PLANO-ENTREGAS-2027.md) segue este arquivo; mudou aqui, muda no código e no teste no mesmo commit.

**Regra de versão:** campo novo e opcional não muda nada. Campo obrigatório novo, nome trocado ou sentido diferente pede `v: 2` naquele formato. Quem lê ignora campo que não conhece e recusa `v` maior que a que conhece.

| Parte | Entrega | No código |
|---|---|---|
| 1 a 4 · Pedido, papéis, acesso e senha | 7 | Pronto |
| 5 · Registros: receber e validar (`regEnviar`) | 7 | Pronto |
| 5.6 · Registros: ler (`regLer`) | 8 | Falta |
| 6 · `ADM/tudo.json` e junção | 8 | Falta |
| 7 · `ADM/atualizacao.json` e publicação em `Gestao/` | 8 | Falta |
| 8 · Acionadores | 8 | Falta |

Ação que falta responde `invalido`, `campo: 'acao'`. O celular decide pelo que o GET anuncia, não pelo número da versão.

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

**GET** ganha `acesso: true`, `acessoPronto` (já rodou `prepararAcesso`) e `registros: true`. A entrega 8 acrescenta `juntar: true` e `publicar: true`.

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
| `invalido` (`campo`) | Campo fora do formato | Corrige; não repete igual |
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
| `adm*` (entrega 8) | `papel` | `papel` | `papel` | Sim |

- **O `TOKEN` não cria convite nem abre `ADM/`**, porque hoje está em todos os celulares e já vazou uma vez. Ele convive com as chaves até todos ativarem; depois, o responsável apaga a propriedade `TOKEN`.
- **A chave responde só pelo dono.** Resposta de outra pessoa que ficou na fila do celular volta `outra-pessoa` naquele evento; as demais entram.
- **Item com a chave `pessoa`:** o nome do arquivo tem de ser o de `k` e `id` (`item-mm-<id>.json`, como o Linha já monta) e o `id` do conteúdo tem de ser o do `item`; senão, `item`. Dono é `tecId` (`mm`, `rt`) ou `opId` (`mt`) do que **já está no Drive**; sem dono, qualquer um mexe.
  - Mudar item de outra pessoa: `outra-pessoa`. A mesma edição, reenviada por um colega, responde `antigo: true` e nada muda.
  - Apagar item de outra pessoa: `ok: true` com `mantido: true`. Nada é apagado; o celular só tira da fila.
  - Item novo na pasta de um colega continua aceito. PDF com o mesmo nome na pasta de um colega entra ao lado, sem tirar o anterior.
- `ADM/` e `Registros/` não aceitam o POST comum, nem com a chave `adm`.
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

`prepararAcesso` lê `ACESSO_ADM` (o ID da pessoa ADM), cria `ACESSO_SEGREDO` na primeira vez e escreve no registro um convite de ADM. Rodar de novo faz só outro convite (celular ADM perdido). Apagar `ACESSO_SEGREDO` e rodar cancela **todos** os celulares.

## 4. Senha do app

```text
acessoSenha        ac: { senha }        → { }
acessoTrocarSenha  ac: { atual, nova }  → { repetido? }
```

- Precisa da chave. O app não guarda a senha, nem em resumo. Não é a senha da plataforma.
- 5 erros seguidos bloqueiam por 5 minutos, para conferir e para trocar: `senha` traz `restam`; `senha-bloqueada` traz `ate` e `faltamS`. A chave continua valendo para enviar dados: bloqueio de senha nunca segura registro.
- Cada pedido de troca vale um palpite. Repetir a troca com a mesma `atual` e a mesma `nova` responde `repetido: true` (resposta perdida).
- Sem rede não há como conferir; o que fazer nesse caso é da entrega 9.

## 5. Registros do celular

### 5.1 `regEnviar`

```text
reg: { registros: [ … ] }      1 a 50, de qualquer tipo e dia
→    { resultados: [{ id, ok: true, repetido?, antigo? } | { id, ok: false, erro, campo? }] }      na mesma ordem
```

Um recusado não segura os outros. `repetido` e `antigo` (o Drive tem um mais novo) saem da fila. Erros por registro: `invalido`, `outra-pessoa` (também quando o id já é de outra pessoa), `conflito` (mesmo `editadoEm`, conteúdo diferente) e `ilegivel`.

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

Texto não passa do limite: é recusado, não cortado. Campo fora da lista é descartado. O receptor acrescenta `recebidoEm` e `r` (revisão do dia em que entrou).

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

Um registro por pessoa e pergunta. Fica fora do documento `linha-checklist`, que não muda.

### 5.5 `pedido` do NOK (entrega 21)

| Campo | Obrigatório | Regra |
|---|---|---|
| `chk`, `item` | Sim | Como em `tempo` |
| `pede` | Sim | `acao` ou `os` |
| `equip`, `texto` | Não | Até 80 e 300 |

Na junção vira `pedidos: [{ item, tipo: pede, porId, em: criadoEm }]` dentro do checklist, o campo que a Linha 360° já lê.

### 5.6 `regLer` (entrega 8)

```text
reg: { dia, rev }  → { dia, rev, itens: [ … ] }   ou   { dia, rev, semMudanca: true }
```

`dia` é o do `id`. `rev` é a que o celular já tem (0 = nenhuma); voltam só os registros com `r` maior. Arquivo que não existe: `rev: 0` e `itens: []`. Aceita `TOKEN` e as duas chaves.

### 5.7 Arquivo `Registros/<AAAA-MM-DD>.json`

```text
{ a: 'linha-registros', v: 1, dia, rev, em, itens: { <id>: registro } }
```

Um por dia, com todos os tipos e pessoas. Não é apagado por ninguém.

## 6. Juntar tudo (entrega 8)

```text
admJuntar  adm: {}  → { sit: 'pronto' | 'andando', feitos, total, geradoEm }
admEstado  adm: {}  → { junto: { geradoEm, bytes, faltou }, publicado: <ADM/publicado.json sem o campo a>, acionadores: { juntar, publicar } }
```

`andando`: o app chama de novo até `pronto`. A junção anda por dia, em `ADM/partes/<AAAA-MM-DD>.json`, e só usa a trava para trocar o arquivo final.

**`ADM/tudo.json`**, 30 dias:

```text
{ a: 'linha-tudo', v: 1, id: 'tudo-<AAAAMMDDhhmmss>', geradoEm, de, ate, receptor: 9,
  mt: [], mm: [], rt: [],                 como em linha-plataforma v1, com _em = editadoEm; de Gestao/equipe/<dia>.json
  checklists: [],                         documentos linha-checklist v1, com pedidos[] (5.5) e tempos[] (5.4)
  paradas: [], decisoes: [],              registros de 5.3, sem os apagados
  tempos: [], pedidos: [],                só os que não acharam o checklist
  envios: [{ porId, ultimoEm }],          último envio de cada pessoa com celular ativo; '' = nunca enviou
  faltou: [{ arquivo, erro }] }           o que não deu para ler; nunca some calado
```

Um por id, vale o `editadoEm` mais novo. Foto e PDF ficam nas pastas deles. Lista vazia = nada no período; o que não pôde ser lido está em `faltou`.

## 7. Da plataforma para os celulares (entregas 8 e 10)

**`ADM/atualizacao.json`**, gerado pela plataforma e enviado à mão ao Drive:

```text
{ a: 'linha-atualizacao', v: 1, id, geradoEm, cadRev,
  partes: { cadastro: linha-cadastro v1, dia: linha-dia v1, modelos: linha-modelos v1 (assinado), mapa: linha-mapa v1, gestao: linha-gestao v1 } }
```

- Cada parte é o pacote que já existe, sem mudança. Parte ausente = não mexer no que está publicado.
- O navegador cria `atualizacao (1).json`. O receptor olha todo `ADM/atualizacao*.json` fora da lixeira e usa o de `geradoEm` mais novo. `geradoEm` mais de 1 dia no futuro é recusado.

```text
admPublicar     adm: {}              → { id, geradoEm, partes: { <nome>: { ok, erro? } }, repetido? }
admAtualizacao  adm: { atualizacao } → grava em ADM/ e publica. É o plano B, pelo QR lido no celular ADM
```

| Parte | Arquivo em `Gestao/` |
|---|---|
| `cadastro` | `cadastro.json` |
| `dia` | `dia.json` |
| `modelos` | `modelos.json`, com a conferência de assinatura da v6 |
| `mapa` | `mapa.json` |
| `gestao` | `gestao.json` |

Cada parte é conferida e publicada sozinha: uma recusada não segura as outras e a anterior continua valendo. Parte com `geradoEm` mais antigo que a publicada não entra. Por último o receptor grava os dois resumos:

```text
Gestao/atualizacao.json  { a: 'linha-atualizacao-indice', v: 1, id, geradoEm, publicadoEm, partes: { <nome>: { arquivo, geradoEm, sha256 } } }
ADM/publicado.json       { a: 'linha-publicado', v: 1, id, geradoEm, publicadoEm, partes: { <nome>: { ok, erro, geradoEm } } }
```

O celular lê `Gestao/atualizacao.json` ao abrir e baixa só a parte com `sha256` diferente (hex, do texto do arquivo). `Gestao/indice.json` e os dias continuam como hoje. `cadastro.json` e `dia.json` têm nomes: só com a chave ou o `TOKEN`.

## 8. Acionadores (entrega 8)

| Função | Quando | Faz |
|---|---|---|
| `admRodadaJuntar` | A cada 6 h | O mesmo de `admJuntar`, até `pronto` |
| `admRodadaPublicar` | A cada 15 min | Procura arquivo novo; sem novidade, não grava |

`prepararAcesso` passa a criar os dois, um de cada, para o responsável rodar uma função só.

## 9. Limites conhecidos

- **Senha e código identificam, não blindam.** Quem tem o celular desbloqueado tem a chave.
- Quem sabe o endereço do receptor e o ID de alguém pode gastar as 5 tentativas pelo ID. O link continua valendo; no iPhone, o ADM convida de novo.
- A chave `pessoa` cria item novo na pasta de um colega (`Técnicos/<outro>`), como hoje: um técnico envia o atendimento do outro. Depois disso só o dono muda. O nome do backup na raiz não diz a pessoa: uma chave pode regravar o backup de outro celular.
- As 16 gavetas das propriedades guardam até 240 convites e celulares. Publicar com outra conta Google mantém os registros; copiar o código para outro projeto não leva.
- Nada disto rodou no Google: só no simulador. Testes `receptor-acesso` e `receptor-registros`.
