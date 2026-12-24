# Checklist por turno, módulos por perfil e avisos no Linha

Estado: desenho para aprovação · 23/12/2026 · pedido do responsável (conversa de 22 e 23/12/2026). Nada foi desenvolvido.

Prévia das 20 telas: https://claude.ai/artifact/5i3cJoQrhhsAjSCvkW2zdk (nomes, IDs e resultados são exemplos). Os números entre parênteses abaixo são os das telas.

## Intenção

A liderança monta um checklist no celular e envia ao turno. As pessoas do turno recebem um aviso mesmo com o app fechado, preenchem juntas como um formulário, cada uma no seu celular, e a liderança recebe o resultado. O resultado vai para o Drive e alimenta a plataforma. Cada perfil vê no celular só os módulos dele.

Este desenho cobre a execução prevista em MOD-FASE2 ([PENDENCIAS](../../../PENDENCIAS.md)) para o checklist de limpeza. Formulários A4, validades e autoclave continuam naquela pendência.

## Decisões do responsável

| Tema | Decisão |
|---|---|
| Celular | de cada pessoa, não do posto |
| Checklist | um por turno, preenchido em conjunto |
| Quem cria, edita e envia | a liderança |
| Preenchimento | como formulário (Forms), não PDF |
| Destino | Drive e plataforma |
| Módulos | definidos no perfil |
| Avisos | poucos, configuráveis: o quê e para quem. Sem aviso a cada atualização |
| Quem conclui | qualquer pessoa do turno, com o nome registrado |
| NOK | não vira ação sozinho; a liderança decide |

## Fora do escopo

- Mudar fórmula, OEE, turno, parada, OSM/MES/AM/TPM ou `schemaVersion`.
- Login com senha no celular.
- A plataforma ler o Drive sozinha. O resultado entra por Importações, como hoje.
- Executar formulários A4 no celular.

## O que seria um fracasso mesmo funcionando

- Resposta de uma pessoa apagar a de outra, ou sumir sem sinal.
- Checklist editado depois do envio mudar o que já foi respondido.
- NOK escondido por um OK de outra pessoa.
- Tantos avisos que a liderança passe a ignorá-los.
- Checklist montado contar como N1, N2 ou N3 cumprido.

## 1. Módulos por perfil (telas 1, 2, 3 e 18)

- **Onde:** Administração › Perfis › No celular. Marca Operação, Manutenção, Indicadores, Checklist e a permissão Enviar checklist.
- **Dado:** campo aditivo `celular` em `perfis[]`: `{op, man, ges, chk, enviar}`. Perfil sem o campo vê os quatro módulos e não envia, salvo Liderança, Supervisor e Administrador, que enviam.
- **Pacote do celular:** `linha-cadastro` ganha `gente: [{id, n, t, p}]` (ID, nome, turno e código do perfil, só ativos) e `perfis: [{c, n, celular}]`. Sem e-mail nem senha.
- **Identificação:** uma vez por celular, em `linha.eu` (ID). Quem já tem `mt.operadorId` ou `mm.tecId` recebe a sugestão. Trocar fica em Dados e envio e pede confirmação.
- **Um módulo só:** o app abre direto nele.
- **Mudou de perfil ou saiu do cadastro:** vale ao receber o cadastro novo. Dado não enviado de um módulo escondido continua guardado e segue para o Drive.
- **Limite:** isto organiza a tela. Não é trava de segurança, porque o app não pede senha.
- **Operador II:** é um perfil novo a criar no cadastro. O código precisa conter `OPER` para a pessoa continuar na lista da Produção.

## 2. Montar e enviar (telas 4 a 8)

1. **O que limpar:** equipamento × N1, N2 e N3, com quantidade e minutos, como em Montar checklist da plataforma.
2. **Perguntas:** tirar, reordenar e incluir pergunta avulsa (OK/NOK, número, texto ou foto), que vale só naquele checklist.
3. **Para quem:** turno, dia, prazo e pessoas. O turno já marca as pessoas dele no cadastro; a liderança inclui ou tira.

- **Base fixa:** SEG-01 a SEG-03, GMP-01 a GMP-05 e REG-01 entram sempre (regra do CIL-06).
- **Perguntas oficiais:** continuam com edição do ADM e aprovação na plataforma (MOD-01). A liderança monta com elas, não as altera.
- **Modelos:** Salvar modelo guarda no Drive, para toda a liderança. Duplicar anterior também serve de início.
- **Conteúdo congelado:** o envio leva o texto e o critério de cada pergunta. Mudança posterior no catálogo não altera o enviado.
- **Depois de enviar:** a liderança pode incluir pergunta, mudar o prazo ou as pessoas, e cancelar pergunta sem resposta. Pergunta respondida não sai.
- **Dia:** é o da data de início do turno. O prazo de 05:00 no 3º turno do dia 23 é o dia 24.
- **Madrugada e horários:** vêm dos turnos do cadastro, sem regra nova.

### Quem faz o quê

| Modo | Regra |
|---|---|
| A equipe se combina (padrão) | grupos por equipamento, com "Eu faço" |
| Já dividido | sugestão pelos minutos, usando a mesma regra de `cilDividir`; a liderança ajusta com Passar |

Nos dois modos qualquer pessoa pode assumir o grupo de outra. O responsável orienta, não bloqueia: vale quem respondeu.

## 3. Preencher em conjunto (telas 9 a 14)

- **Uma resposta por pergunta e por pessoa.** O celular envia só o que mudou: `{id, exec, item, v, obs?, valor?, porId, em}`. Nunca envia o checklist inteiro.
- **Ver os outros:** com o checklist aberto e a tela ativa, o celular consulta a cada 15 s. O receptor responde "sem mudança" quando a revisão é a mesma. Ao voltar para o app, consulta na hora.
- **Sem sinal:** a resposta fica numa fila no celular, com "N para enviar" na tela. O `id` único impede duplicar no reenvio.
- **Corrigir a própria resposta:** a nova vale e a anterior fica no histórico.
- **Duas pessoas com respostas diferentes:** as duas ficam. Se uma for NOK, vale o NOK até alguém resolver na tela 13. A resolução registra quem e quando.
- **NOK:** observação obrigatória. Foto pedida, com opção "Sem foto" e motivo.
- **Itens com medida:** Center Line pede o valor. Desafio da Qualidade pede valor, peça e tempo, com as regras atuais da plataforma.
- **Conferência GMP:** quem fez não confere o próprio item. A tela agrupa por pessoa e exige abrir a lista. Turno com uma pessoa só conclui o preenchimento e fica "Aguardando conferência" para a liderança.
- **Concluir:** exige tudo respondido e conferido, sem divergência aberta. Pergunta sem resposta precisa de motivo e o checklist sai como "Encerrado com falta".
- **Conclusão simultânea:** o receptor aceita a primeira. A outra pessoa vê que já foi concluído e por quem.
- **Resposta atrasada depois da conclusão:** entra como "chegou depois", aparece para a liderança e não muda o resultado sozinha.

## 4. Resultado para a liderança (telas 15 a 17)

- NOK primeiro, com foto e observação; depois N/A, faltas e o restante.
- **Criar ação** e **Pedir OS** registram o pedido no resultado. A ação ou a OS nasce na plataforma, ao importar, com confirmação de quem importa. O celular não cria registro em Iniciativas nem em Equipamentos.
- PDF é só uma saída, para guardar ou compartilhar.

## 5. Avisos (telas 9, 15, 17 e 19)

| Evento | Quem recebe | Início |
|---|---|---|
| Checklist enviado | pessoas escolhidas | ligado |
| Checklist concluído | Liderança e Supervisor | ligado |
| Checklist não concluído no prazo | pessoas do checklist, Liderança e Supervisor | ligado |
| Turno fechado | Liderança e Supervisor | ligado |
| Atendimentos do turno para finalizar (AVISO-MAN, proposta) | o próprio técnico | ligado |
| Atendimento aberto há mais de 12 h | técnico e Liderança | desligado |
| Versão nova do app | ninguém | desligado |

- **Onde configura:** Administração › Avisos do celular. Quem recebe combina perfis, turnos e pessoas. Campo aditivo `parametros.celular.avisos` no cadastro.
- **Como chega ao receptor:** pacote do celular → celular ADM → `Checklist/avisos.json`. Não vai para `Gestao/`: o token de leitura, que está na página pública, lê essa pasta, e a regra tem IDs de pessoas.
- **Autor não recebe** o próprio aviso. Um evento gera um aviso por pessoa, com chave para não repetir.
- **Texto:** só números e nome do checklist, porque aparece na tela bloqueada.
- **Reserva:** todo aviso também aparece dentro do app ao abrir. O aviso externo pode não chegar.

### Como funciona por baixo

- Web Push, com o service worker que a página publicada já tem. O receptor do Drive envia.
- O aviso sai **sem conteúdo**. O celular acorda, junta o que ele mesmo sabe com o que o receptor responde e monta o texto. Assim o conteúdo não passa pelos servidores do Google e da Apple.
- **Todo aviso recebido mostra uma notificação**, sempre. O Safari tira a permissão do site que recebe e não mostra; o Chrome põe um texto padrão dele. Consulta com limite de 3 s; se falhar, mostra "Há novidade no Linha".
- A consulta usa uma chave só daquele aparelho, criada na inscrição. O token de gravação não vai para o service worker.
- Inscrição por aparelho e pessoa, em `Checklist/avisos/`. Inscrição recusada pelo serviço (404 ou 410) é apagada. O receptor só aceita endereços dos serviços conhecidos (Google, Apple, Mozilla e Microsoft).
- Os horários dependem de um acionador de tempo do Apps Script, a cada 10 min. O aviso pode atrasar até 10 min, mais o atraso do próprio serviço.
- **Prova do ES256 (23/12/2026):** a assinatura em JavaScript puro funciona no Node, sem usar `crypto` nem `Buffer` (`scripts/receptor-es256.js` e o teste `es256` entram com o Web Push). Falta provar no Apps Script real e em Android e iPhone. Se não passar, o envio muda de lugar e o desenho volta ao responsável.

### AVISO-MAN · atendimentos do turno para finalizar (proposta, ainda pode mudar)

Pedido do responsável (23/12/2026): "A ideia seria para os técnicos um aviso quando fechasse o turno dele ou 1h depois. Que ele precisa finalizar os atendimentos daquele dia".

- **Quando:** 30 min antes do fim do turno e 1 h depois. Só se ainda houver algo aberto. No máximo 2 por turno. O segundo só sai se o que ficou aberto não foi resolvido.
- **Liga e desliga por horário:** o de antes e o de depois se desligam em separado; desligar um não muda o outro.
- **Uma vez por pessoa e horário:** o lembrete dentro do app guarda quem já viu (ID, dia, turno e horário), e só conta como visto quando a faixa entrou inteira na tela. Dois técnicos do mesmo turno no mesmo celular recebem cada um o seu.
- **A faixa dentro do app:** mostra a conta de agora. É refeita a cada minuto, ao trocar de pessoa, ao gravar ou fechar um item e ao voltar ao app; some quando não há mais nada aberto, quando a pessoa muda e, no "terminando", quando o turno acaba.
- **Onde ela fica:** ocupa espaço próprio e empurra o conteúdo, nunca cobre. No menu é uma linha no lugar de "Abrir direto no último módulo usado", que volta quando ela sai; assim o menu segue sem rolagem. Espera quem está com um campo em foco. Não aparece no Início da Manutenção com o card do turno nem na lista, que já dizem o mesmo.
- **Dedo na tela:** o card, a faixa e a lista não são refeitos entre apertar e soltar, para o toque não se perder. A atualização entra quando o dedo sai, quando a página fica oculta, ou em 30 s. O registro que outra aba gravou é atualizado no lugar, para o toque valer nele. O texto que a junção de abas não gravou fica na tela até a pessoa fechar o aviso.
- **Nome por dia:** quem está fora da lista escolhe o nome uma vez por dia na Rotina. Voltar a um dia já lançado mostra a rotina no nome escolhido; "Trocar" limpa só o dia aberto (`mm.rotNomes`, até 62 dias, só neste aparelho).
- **Nome sem ID:** a lista "Falta fechar" diz por quem o atendimento foi lançado, que falta o ID e onde escolher o técnico. Sem lista no aparelho, ou só para concluir, orienta a avisar a liderança. Só para concluir e sem nome nenhum, leva ao botão "É meu, vou concluir".
- **Faixa tocada:** "Ver lista" e "Fechar" contam como vista, mesmo com a faixa cortada na tela.
- **Celular dividido:** o aviso e a lista são de quem usa o celular (`linha.eu`). O técnico escolhido na Manutenção só vale quando ninguém foi escolhido no Linha. Quem assina por outro no mesmo celular não vê os itens do outro até trocar a pessoa.
- **Dono pelo mesmo ID em todo lugar:** `linha.eu` primeiro e `mm.tecId` só sem ele, nos avisos, na Rotina, no Histórico e na Passagem. Vale para quem está fora da lista de técnicos, caso em que "Sim, sou eu" deixa `mm.tecId` vazio. Quem assina os registros novos não muda: fora da lista, a Manutenção pede o nome.
- **Dono da Rotina:** quem usa o celular, se está na lista da Manutenção ou se já tem item no dia. Escolher outro técnico num atendimento não muda o dono da Rotina. Fora da lista e sem item no dia, a pessoa escolhe o nome na Rotina: vale só para aquele dia, a tela diz "Gravando em nome de", com Trocar, e em outro dia pergunta de novo.
- **Para quem:** só o próprio técnico, pelo ID. Item sem ID de técnico não gera aviso externo e aparece no app, em grupo próprio; a rotina sem ID tem o dela.

**O que conta**

| Grupo | Regra | De onde vem |
|---|---|---|
| Para fechar | situação pendente sem motivo registrado, ou em andamento (começou e não tem fim) | o "N para fechar" do menu (`abertoMM`), menos o pendente com motivo |
| Com dado faltando | tem fim, mas falta campo obrigatório | `MM.faltas`; o menu não conta estes |
| Rotina do dia | tem atividade e não foi fechada | `fechada` da rotina |

- Os grupos aparecem separados, e o número do menu não muda.
- **Pendente com motivo registrado** (decisão de 23/12/2026) vale como "Continua no próximo turno": não conta no aviso, aparece na lista em grupo próprio, com o motivo já escrito, e na Passagem de turno. O campo é o `motivoPend` do atendimento, com os mesmos códigos que `MM.faltas` exige. Vazio, só com espaços ou código desconhecido é "sem motivo" e avisa. Em andamento avisa mesmo com motivo.
- Técnico sem rotina aberta no dia não é cobrado pela rotina.
- **De que turno é:** o item é do turno mais recente da pessoa que já começou, com 2 h de folga antes do início. O turno da madrugada conta pelo dia em que começou. Quem trocou de turno no meio do dia leva para o turno atual o que abriu de manhã; no turno da noite, só o que abriu depois do fim da noite anterior.
- **Rotina na madrugada:** o app abre uma rotina por data do calendário. No turno que cruza a meia-noite contam a do dia do turno e a do dia seguinte criada antes do fim do turno.
- **De turnos anteriores:** aparece na lista do app, em grupo próprio, e não gera aviso externo.

**Turno e horários**

- O turno é o da pessoa no cadastro (`usuarios[].turno`) e o horário é o da vigência na data (`turnos[].vigencias[]`, com dias da semana).
- O pacote atual do celular só leva turnos produtivos. O pacote de avisos leva também o **turno não produtivo**, porque a Manutenção pode trabalhar nele. O celular lê primeiro as jornadas desse pacote (`linha.avisos.jornadas`) e, sem elas, as da Operação. Sem o horário do turno, a lista diz "Horário do turno não está neste celular. Peça o cadastro atualizado."; "sem turno no cadastro" só quando é verdade.
- Sem turno no cadastro, ou turno sem jornada naquele dia: nenhum aviso externo; a lista aparece no app.

**O que o receptor sabe**

O atendimento aberto chega ao Drive cerca de 3 s depois de gravado, com o app aberto, o backup ligado e sinal. Então o receptor conta quase sempre certo, mas pode não saber de tudo.

| Situação | O que faz |
|---|---|
| Há item aberto no Drive | envia; o celular troca pelos números dele, que são mais novos |
| Nada aberto, mas o último contato do celular neste turno disse que ainda havia item para enviar | envia texto genérico: "Confira os atendimentos do turno no Linha" |
| Nada aberto e o celular confirmou, neste turno, que enviou tudo | não envia |
| Nenhum sinal do técnico neste turno (folga, férias, celular desligado) | não envia; a lista aparece ao abrir o app |

- O texto nunca diz "0". Se o aviso chegar e já não houver nada aberto no celular, a notificação obrigatória mostra o texto genérico.
- **Texto:** "Turno terminando: 2 para fechar, 1 com dado faltando, rotina aberta." Sem equipamento e sem nome.
- **Tocar no aviso** abre a lista do que falta, com Completar em cada item (Retomar no pendente). Com o app já aberto, ele vem para a frente e mostra o botão para a lista, sem trocar a tela de quem está digitando.

**"Continua no próximo turno"**

- Motivo da lista (Aguardando peça, Parada da linha, Terceiro, Passado ao próximo turno, Outro) e texto opcional de até 60 letras.
- Tira o item deste aviso e vale só para aquele turno. Sem o horário do turno no celular também funciona: a marca é do dia em que o atendimento começou e vale até expirar. Expira em 7 dias, e marca com data futura não vale. O Voltar do Android fecha só a folha do motivo. Desfazer volta o item. Quando só resta o que continua, o Início da Manutenção mostra uma linha discreta, "N continua no próximo turno · ver", sem cor de alerta, que abre a lista. O item continua aberto e continua no "N para fechar" do menu.
- Fica à parte do atendimento (`mm.continua`), então não muda situação, tempos, data de edição nem o pacote enviado à plataforma. Ao Drive vai como `_continua`, só no item da equipe.
- Aparece no card da equipe na Manutenção com o selo "continua" e o motivo. Hoje esse card (a Passagem de turno, com o título "Últimos atendimentos da equipe · 24 h") corta o que começou há mais de 24 h; o marcado fica visível por 24 h a partir da marcação.
- **Limite:** o motivo vai para a pasta da equipe, que o token de leitura lê, como as observações de hoje.
- **Limite:** atendimento que começou há mais de 7 dias não é reenviado, então a marca fica só no celular; a folha avisa. Se o técnico do atendimento mudar depois da marca, ela não vale nem sai do celular.

**Liderança:** sem aviso externo por técnico. Em Indicadores › Equipe, resumo do que ficou aberto por turno, com o que foi marcado como continua.

- O item marcado conta no dia e no turno da marca; o da madrugada, no dia em que o turno começou. Sem dado da equipe naquele dia, ele aparece onde está, com a data ("turno iniciado em 14/12", "marcado em 15/12").
- "Nada aberto" só quando não há nada: turno ainda em curso e item contado em outro dia são ditos na tela.
- Mostra o nome do turno; nome repetido leva o ID; sem início registrado, conta no turno da pessoa naquele dia. A tela diz "Até o último envio de cada celular".

### Limites

- iPhone: iOS 16.4 ou mais novo e app instalado na Tela de Início.
- A pessoa precisa tocar em Ativar avisos e permitir.
- Android com economia de bateria pode atrasar; app forçado a parar não recebe.
- O Wi-Fi da fábrica pode bloquear. Testar no piloto.
- Só funciona no app da página publicada. O `Linha.html` recebido como arquivo não tem service worker: nele o aviso aparece só dentro do app.
- O segundo aviso do AVISO-MAN chega com a pessoa já fora do turno.

## 6. Dados

**No Drive, `Checklist/turno/<id>.json`:**

```
{ a:'linha-checklist', v:1, id, rev, nome, dia, turno, prazo, modo:'livre'|'dividido', status,
  criadoPorId, criadoEm, pessoas:[id], lista:[…congelada…], avulsas:[{id,texto,tipo}],
  grupos:[{id, itens:[id], porId}], respostas:[{id,item,v,obs,valor,foto,porId,em,recebidoEm}],
  resolvidas:[…], conferencias:[{deId,porId,em,itens}], concluidaPorId, concluidaEm }
```

- Índice em `Checklist/turno/indice.json`, com 60 dias. Fotos em `Checklist/turno/<id>/`. Modelos da liderança em `Checklist/modelos-turno.json`.
- Status: `aberto`, `aguardando-conferencia`, `concluido`, `encerrado-falta`, `cancelado`.
- Pessoa sempre pelo ID; o nome vem do cadastro na hora de mostrar.
- `em` é a hora do celular e `recebidoEm` a do receptor. Diferença acima de 10 min aparece no resultado.

**Receptor v7**, ações novas, todas com o token de gravação: `chkEnviar`, `chkLer` (com `rev`), `chkResponder`, `chkGrupo`, `chkConferir`, `chkConcluir`, `chkEditar`. A trava do script junta as respostas. As ações atuais não mudam, e o receptor v6 continua servindo ao resto do app.

**Receptor v8 (entrega 4):** `avisoConfig`, `avisoInscrever`, `avisoSair` e `avisoContato`, com o token de gravação; `avisoNovos`, com a chave da inscrição. Fila em `Checklist/avisos/envios-<dia>.json`, com uma chave por evento, pessoa e horário. O envio é marcado antes de sair: se o receptor cair no meio, o aviso se perde, mas não repete.

**Na plataforma** (Linha 360° continua dona de `cil`):

- O resultado vira uma execução montada: `nivel: 0`, `parcial: true`, com a lista congelada e `origemCelular: <id>`. O mesmo `id` não entra duas vezes; resultado mais novo mostra a diferença antes de substituir.
- Campos aditivos em cada item: `porId`, `em`, `confId`, `confEm`. As avulsas ficam em campo próprio, fora do catálogo e do cumprimento.
- `executorId` é quem concluiu e `verificadorId` quem conferiu os itens dessa pessoa. Assim a regra atual (verificador diferente do executor) continua valendo.
- Conta por atividade, não cumpre N1, N2 ou N3. `schemaVersion` não muda.
- Gravação pelo caminho atual: releitura, backup, fila e confirmação.

## 7. Segurança e acesso

- Responder, enviar e concluir exigem o token de gravação, que só chega pelo QR privado. Os celulares do turno passam a precisar dele.
- **Risco aceito a confirmar:** quem tem o token e conhece o formato consegue gravar em nome de outra pessoa. É o mesmo limite de hoje no backup. O registro guarda também o identificador do aparelho.
- O receptor confere pelo cadastro publicado se quem envia tem permissão, mas confia no ID informado.
- Celular perdido ou pessoa desligada: trocar o `TOKEN` e reenviar o QR privado.
- A chave privada dos avisos fica nas propriedades do script, nunca na página nem no repositório. A pública vai ao celular.
- **Ordem da implantação:** o v8 pede permissões novas (acesso externo e acionador). Elas precisam ser aceitas no editor **antes** de publicar a nova versão; se não, o receptor pode parar para todos os celulares.

## 8. Entregas

| # | Entrega | Serve sozinha? |
|---|---|---|
| 1 | Módulos por perfil e identificação | sim |
| 2 | Montar, enviar e preencher em conjunto, com receptor v7 | sim, com aviso só dentro do app |
| 3 | Resultado, importação na plataforma e pedidos de ação e OS | sim |
| 4 | Avisos com o app fechado e tela de regras; prova técnica e piloto com 2 ou 3 celulares | sim |

Cada entrega sai com testes, novidades, documentação e checklist de homologação da versão.

A entrega 4 tem uma parte que não depende do receptor: o aviso dentro do app e "Continua no próximo turno" saem primeiro ([plano](../plans/2026-12-23-linha-avisos.md)).

**Testes previstos:** `celular-perfis`, `chk-montar`, `chk-juntos` (três celulares, fila sem sinal, reenvio, divergência), `chk-concluir` (conferência, simultânea, atrasada), `chk-importar` (idempotência, parcial, avulsas), `avisos-regras`, `receptor-drive` (v7) e os testes atuais de limpeza e modelos, sem mudança de resultado.

**Passos do responsável:** colar o receptor v7 e atualizar a implantação existente (entrega 2); entregar o QR privado aos celulares do turno (entrega 2); colar o receptor v8, rodar `prepararAvisos` no editor (aceita as permissões, cria as chaves e o acionador) e só então atualizar a implantação (entrega 4).

## 9. Autorizações que a aprovação deste desenho concede

1. A liderança monta e envia checklist pelo celular, com pergunta avulsa. Hoje só o ADM edita modelos.
2. Campos aditivos em `perfis[]`, `parametros.celular`, `cil.execucoes` e nos pacotes do celular.
3. Nomes, turnos e perfis de todos os ativos no pacote do celular, entregue pelo QR ou arquivo, nunca na página pública.
4. Token de gravação nos celulares do turno.

## 10. Decisões minhas, para corrigir se for o caso

1. Consulta a cada 15 s, só com o checklist aberto.
2. "Eu faço" por equipamento, não por pergunta.
3. NOK vence OK até alguém resolver.
4. Foto do NOK pode ser dispensada com motivo.
5. Conferência GMP por uma segunda pessoa antes de concluir.
6. Supervisor e Administrador também enviam.
7. Turno avisa só ao fechar, não a cada gravação.
8. AVISO-MAN: atendimento com fim e dado faltando também avisa, em grupo separado do "N para fechar".
9. AVISO-MAN: item de turno anterior aparece na lista e não gera aviso externo.
10. AVISO-MAN: sem sinal do técnico no turno, nenhum aviso externo.
11. Na dúvida entre perder e repetir um aviso, perde: a lista está no app.
