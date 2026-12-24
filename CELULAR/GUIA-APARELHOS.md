# Guia: configurar o Linha em cada celular

Estado: vigente · atualizado 2026-12-24

Para o responsável pela linha. Siga na ordem: computador, celular ADM, demais celulares.

Conferido no simulador, com dados fictícios. O que depende do Google ou de um aparelho real está marcado com **confira no piloto**.

## Antes de começar: 4 avisos

- **Não imprima nem mande em grupo o QR privado.** Ele leva os nomes da equipe, à vista, e a chave do Drive, protegida por um código. Quem tiver o QR e o código grava no seu Drive.
- **A chave do Drive também liga o backup automático** do celular, a cada 30 minutos com o app aberto.
- **Checklist montado e não enviado tem prazo.** Se o dia do turno passou há mais de 6 dias, o app recusa: "O dia do turno está fora do período aceito." Respostas de um checklist já enviado não têm esse prazo.
- **Aviso com o app fechado é a última etapa** (parte 9). Precisa do receptor versão 8 e de um toque em cada celular. Até lá, os avisos só aparecem com o app aberto.

## 1. Resumo

| Item | Vem no QR privado | Vem no QR comum |
|---|---|---|
| Turnos, produtos, equipamentos, paradas | Sim | Sim |
| Pessoas (ID, nome, turno, perfil) | Sim | Sim |
| Perfis e módulos de cada um | Sim | Sim |
| Horários do aviso de fim de turno (Manutenção) | Sim | Sim |
| Link e chave do Drive | Sim, com código | Não |
| Modelos do checklist | Não, mas chegam sozinhos do Drive logo depois | Não |

- **QR privado:** primeira configuração de cada celular.
- **QR comum:** depois, quando só o cadastro mudar. O Drive do celular continua ligado.

| Onde | O que falta fazer | Tempo |
|---|---|---|
| Computador, uma vez | Perfis, pessoas, receptor, link e chave | Não medido |
| Celular ADM, uma vez | Entrar como ADM e publicar cadastro e modelos | Não medido |
| Cada celular | Instalar, ler o QR, digitar o código, escolher o nome | Só a leitura foi medida (abaixo) |

O QR é uma sequência de partes que se repete. No **Rápido**, cada parte fica 0,9 s na tela. Com 150 pessoas fictícias, o QR comum teve 8 partes: cerca de 7 s por volta. O privado pode ter um pouco mais.

## 2. Uma vez, no computador

### 2.1 Perfis e pessoas

1. Abra **Administração › Perfis e permissões** e toque em **Editar** no perfil.
2. No quadro **No celular**, marque o que o perfil vê: **Operação**, **Manutenção**, **Indicadores**, **Checklist e formulários**, **Cadastro (consulta)**. O Cadastro mostra a árvore de equipamentos e o mapa, sem editar. Nos perfis que já existem, ele vem marcado: desmarque para esconder.
3. Marque **Envia checklist para o turno** só para quem monta e envia.
4. Toque em **Salvar alterações**. Repita nos outros perfis.
5. Abra **Administração › Usuários**. Confira o nome, o **Perfil** e o **Turno** de cada pessoa. Falta alguém: **+ Novo usuário**.
6. Confira se quem cuidará do celular ADM tem o perfil **ADMIN**.

**Avisos na Manutenção.** Com o app aberto, o Linha lembra o técnico do que falta fechar 30 minutos antes do fim do turno e 1 hora depois. Os minutos podem mudar e cada horário pode ser desligado, para todos os celulares. Exemplo, desligar o de 1 hora depois:

1. Abra **Administração › Apps de celular** e vá até **Avisos do celular**. Em **Atendimentos do turno para finalizar**, toque em **Mudar**.
2. Desmarque **Depois do fim do turno** e toque em **Salvar avisos do celular**.
3. Decida antes de gerar os QR. Se mudar depois, leia o QR comum em cada celular da Manutenção.

O horário vem do **Turno** da pessoa e da jornada do cadastro. Sem turno, não há aviso.

O perfil organiza a tela. Não é senha e não protege informação.

**Quem tem a chave de gravação consegue agir em nome de outra pessoa**: responder, conferir, concluir ou cancelar. O nome no checklist é registro, não prova de identidade. Entregue o QR privado só a quem usa o Linha e troque a chave no mesmo dia se um celular sumir (parte 8).

### 2.2 Receptor versão 7 no Google Apps Script

Para quem já usa uma versão anterior. O link e a chave continuam valendo: o link é da implantação e a chave fica nas propriedades do script, fora do código. **Confira no piloto.**

1. Abra script.google.com com a conta dona da pasta do Drive e entre no projeto do receptor.
2. Guarde uma cópia do código atual.
3. Apague o código e cole todo o conteúdo do [receptor versão 7](https://github.com/portelarwh/vacutainer/blob/4028a9c17abbadd37e3f3438df098bf7f06544aa/CELULAR/receptor-drive.gs). Salve. **Não use aqui o arquivo atual do projeto:** ele já é a versão 8, que pede permissões novas e tem passos próprios (parte 9).
4. Em **Configurações do projeto › Propriedades do script**, confira que `PASTA_ID` e `TOKEN` estão preenchidos. Não mude os outros valores.
5. Vá em **Implantar › Gerenciar implantações**.
6. Edite a implantação **atual** e escolha **Nova versão**. Não crie outra implantação: o link mudaria.
7. Confirme e veja se o link é o mesmo de antes. Abra o link no navegador: deve aparecer `"v":7`. Se aparecer 6, refaça o passo 6.

**Não adie a versão 7.** Com a 6, se a pasta principal do Drive for para a lixeira, o celular mostra "enviado" e o Google apaga tudo em 30 dias. A 7 segura o envio e avisa.

**A chave antiga já esteve na página pública?** Se você ainda não trocou o `TOKEN` depois disso, troque agora, antes de gerar os QR. Trocar depois obriga a refazer todos os celulares. Em **Gerenciar implantações**, desative as implantações antigas que você não usa mais.

Primeira instalação do receptor: veja [Link e token do Drive](LEIAME.md#link-e-token-do-drive).

### 2.3 Preparar o QR privado

1. Use o seu computador, não um compartilhado: o link e a chave ficam guardados no navegador.
2. Abra **Administração › Apps de celular** e vá até **Backup diário para o Drive**.
3. Preencha **Link do receptor** e **Token** (o valor de `TOKEN`). Se usa os Indicadores com chave de leitura, preencha **Token de leitura (Gestão)**.
4. Toque em **Salvar**. Deve aparecer "ligado neste navegador".
5. Toque em **QR privado com cadastro e Drive**.
6. Anote o código que aparece e feche o aviso. O QR surge em seguida.
7. Deixe essa tela aberta enquanto configura os celulares. O mesmo QR e o mesmo código servem para todos.
8. Fechou a tela? Gere de novo. O código será outro.

Fale o código em voz baixa ou mostre no papel. Não o mande junto com uma foto do QR.

### 2.4 Celular ADM

Faça antes dos outros. Ele publica o cadastro e os modelos no Drive.

1. Configure o celular pela parte 3 (Android) ou 4 (iPhone).
2. No Linha, abra **Indicadores** e toque em **Drive**.
3. Digite seu ID em **ADM (quem é ADMIN na plataforma): seu ID** e toque em **Entrar como ADM**. Deve aparecer "ADM ligado". Toque em **Cancelar** para fechar a folha.
4. Feche o app e abra de novo, com internet. O cadastro do checklist vai sozinho para o Drive.
5. No Drive, abra a pasta do receptor e confira o arquivo `cadastro.json` na pasta `Checklist`.
6. No computador, abra **Linha 360° › Configuração** e toque em **Enviar modelos ao celular**.
7. No celular ADM, abra **Dados e envio › Atualizar cadastro ou dia** e leia esse QR.
8. Abra **Indicadores** e toque em **Atualizar agora**. Os modelos vão para o Drive.

Se você usa a **Chave dos modelos**, a tela do passo 6 precisa dizer "Assinado com a chave dos modelos".

**Mudou o cadastro depois?** Use **Enviar cadastro ao celular (QR)**: primeiro no celular ADM, depois nos outros. Reabra o app no ADM com internet.

## 3. Android

O endereço da página não aparece na Administração. Ele está no GitHub do projeto, em **Settings › Pages**. Pode ser enviado à equipe: não leva nomes nem a chave de gravação.

1. Abra o endereço no **Chrome**.
2. Na janela **Instalar o app Linha**, toque em **Instalar**. Sem esse botão: menu **⋮** do Chrome e **Instalar app** ou **Adicionar à tela inicial**.
3. Feche o Chrome e abra o Linha pelo ícone.
4. Toque em **Dados e envio › Atualizar cadastro ou dia** e permita a câmera.
5. Aponte para o QR no computador até ler todas as partes. O app mostra quais faltam.
6. Digite o código do Drive e confirme.
7. Na pergunta "Ativar o backup do Drive neste aparelho?", toque em **OK**.
8. Confira "Configuração do Drive salva neste aparelho." e toque em **Voltar**.
9. Em "Quem usa este celular?", toque no nome da pessoa e em **Sim, sou eu**.

Os modelos do checklist chegam sozinhos do Drive, com internet, em qualquer perfil. Depois, o app confere se há versão nova no máximo a cada 6 horas.

## 4. iPhone

A diferença principal: instale primeiro e leia o QR **dentro do app instalado**. O que se lê no Safari pode não aparecer no app da Tela de Início. **Confira no piloto.**

1. Abra o endereço no **Safari**.
2. Toque em **Compartilhar** (o quadrado com a seta para cima).
3. Role e toque em **Adicionar à Tela de Início**. Depois, **Adicionar**.
4. Feche o Safari e abra o Linha pelo ícone.
5. Siga os passos 4 a 9 do Android.

Se a câmera não abrir, toque em **Enviar fotos dos QR** e escolha as fotos de todas as partes. No computador, use **Pausar** para fotografar cada parte. Apague as fotos depois.

## 5. Teste em cada aparelho

Reserve cerca de 2 minutos (tempo previsto, não medido).

| Faça | Deve aparecer |
|---|---|
| 1. Abra o Linha pelo ícone | Tela cheia, sem a barra do navegador |
| 2. Olhe o topo | Nome, perfil e turno da pessoa |
| 3. Olhe os botões | Só os módulos do perfil |
| 4. Olhe **Dados e envio** | "backup automático" |
| 5. **Dados e envio › Configurar backup › Testar conexão** | "✅ Receptor v7 respondeu." (v8, depois da parte 9) e "✅ Token de gravação aceito" |
| 6. Volte e olhe **Checklist e formulários** | "Modelos v" e o número de perguntas. Se não aparecer, abra o checklist, espere alguns segundos e volte |
| 7. Abra **Checklist e formulários** | Liderança: **Montar checklist**. Equipe: **Do turno** |
| 8. Ligue o modo avião e reabra o app | O app abre normalmente |

No teste 5, as linhas "Planta" e "Pontos do mapa" podem vir com ❌. Elas só importam para quem usa o mapa da Manutenção.

Desligue o modo avião ao final.

## 6. Piloto: 2 ou 3 celulares, um turno

Use o celular ADM, o de um líder e o de um operador. Inclua um iPhone, se a equipe tiver.

1. O líder monta um checklist curto e envia.
2. O operador abre o Linha e confere se o checklist chegou.
3. Dois celulares respondem ao mesmo tempo.
4. Um deles fica sem sinal, responde e volta ao sinal.
5. Reinicie um dos celulares e abra o app.
6. Outra pessoa, que não respondeu nem resolveu aqueles itens, abre o checklist e toca em **Conferir e concluir**. Em cada pessoa, toque em **Ver itens e conferir**, leia a lista e toque em **Conferi** (o botão traz o número de itens).
7. Responda **A linha toda foi limpa?** e toque em **Concluir checklist**. Se faltar resposta, o botão vira **Encerrar com falta** e pede o motivo.
8. O líder abre o resultado e toca em **Baixar arquivo para a plataforma**. Só quem tem **Envia checklist para o turno** no perfil vê o botão. Ele libera quando nada estiver "Para enviar". Passe o arquivo `.json` para o computador.
9. No computador, abra **Linha 360° › Limpeza e organização › Execuções e catálogo** e use **Importar do celular**. Confira a prévia e toque em **Importar 1 checklist**. Precisa de **Lançar / editar** em Equipamentos; Liderança e Supervisor não vêm com essa permissão.
10. Compare OK, NOK e o nome de quem conferiu com os do celular.
11. No fim do turno, confira o Drive: respostas e backup chegaram.
12. Se houver um técnico no piloto, ele deixa um atendimento aberto e o app na tela. Nos 30 minutos finais do turno, deve aparecer a faixa com o botão **Ver lista**.

**A plataforma não lê o Drive sozinha.** Sem os passos 8 e 9, o resultado fica só no celular e no Drive.

**Antes do passo 9, atualize a plataforma em todas as estações e feche ou recarregue as páginas abertas.** A página antiga que ficou aberta, ao mudar o valor de um Center Line importado, apaga o NOK, a observação, quem respondeu, o motivo sem foto e o valor original. Depois da primeira gravação da versão nova, a estação antiga que for aberta ou recarregada fica só para consulta na Linha 360°. O mesmo acontece com quem voltar para a versão anterior: a Linha 360° abre só para consulta, até atualizar de novo.

Observe e anote:

- quanto tempo levou configurar cada celular;
- se a câmera leu o QR sem repetir muitas voltas;
- quanto demora para a resposta de um aparecer no outro;
- com todos os celulares do piloto abertos no mesmo checklist e respondendo juntos, quanto tempo cada resposta fica "Para enviar";
- se "para enviar" em **Dados e envio** volta a zero com sinal;
- se algum celular pediu cadastro ou código de novo, principalmente o iPhone;
- se o link e a chave antigos continuaram valendo.

Só leve aos demais celulares depois de um turno sem perda.

## 7. Problemas comuns

| Aparece na tela | O que fazer |
|---|---|
| "Câmera bloqueada." | Libere a câmera nas configurações do navegador ou use **Enviar fotos dos QR**. |
| "falta a parte" ou "faltam as partes" | Continue apontando. Se demorar, escolha **Lento** no computador. |
| "Código incorreto ou QR alterado. Nada foi gravado." | Leia de novo e use o código do QR que está na tela agora. |
| "Este cadastro … é mais antigo que o deste celular" | Sincronize a plataforma e gere outro QR. |
| "Configuração do Drive mantida." | A pessoa tocou em Cancelar. Leia o QR privado de novo e toque em OK. |
| "backup desligado" | O celular leu o QR comum. Leia o QR privado. |
| "Este celular não está ligado ao Drive. Receba o QR privado da plataforma." | Leia o QR privado. |
| "O receptor NÃO aceitou este token." | A chave mudou. Salve a nova na Administração e leia outro QR privado. |
| "sem a pasta do Drive configurada … ou a pasta está na lixeira do Drive: restaure antes de criar outra" | Olhe primeiro a lixeira do Drive e restaure a pasta. O Google apaga tudo em 30 dias. Não crie outra pasta. Se ela não está na lixeira, confira o `PASTA_ID` (parte 2.2). O que faltava enviar sai sozinho depois. |
| "O receptor do Drive precisa ser atualizado para a versão 7." | Faça a parte 2.2. |
| "O cadastro do checklist não está no Drive. Abra o Linha no celular ADM com internet." | Faça isso e tente de novo. |
| "O cadastro do checklist não foi publicado." | No celular ADM: leia o motivo ao lado e reabra o app com internet. |
| "Receba os modelos da plataforma" | Com internet, espere alguns segundos: o app busca sozinho. Continua? Confira se o celular ADM publicou os modelos (parte 2.4, passo 8). O app tenta de novo sozinho, com espera de até 1 hora. Para não esperar, toque em **Receber por QR** e leia o QR de **Enviar modelos ao celular**. |
| "Este ID não é ADM na plataforma." | Confira o perfil ADMIN na Administração e leia o cadastro novo. |
| "Seu perfil não envia checklist" | Marque **Envia checklist para o turno** no perfil. Atualize o ADM e depois este celular. |
| "Seu perfil não tem módulo no celular. Peça à Administração." | Marque ao menos um módulo no perfil e leia o cadastro novo. |
| "Seu perfil só tem a consulta do Cadastro no celular. Para lançar ou atender, peça à Administração." | O perfil só tem **Cadastro (consulta)**. Se a pessoa lança, atende ou responde checklist, marque o módulo dela no perfil e leia o cadastro novo. Se ela só consulta, está certo. |
| O aviso de fim de turno não aparece | Confira o **Turno** da pessoa em Usuários, se há algo aberto no nome dela e se o app estava aberto. A faixa sai só até 30 minutos depois da hora. |
| O nome da pessoa não está na lista | Confira o usuário na Administração e leia o cadastro novo. |

## 8. Celular perdido, trocado ou de quem saiu

### Perdido ou roubado

A plataforma não apaga nada à distância. Troque a chave no mesmo dia.

1. Com a parte 9 feita, tire antes a inscrição do celular: [passo a passo](LEIAME.md#avisos-com-o-app-fechado-no-receptor-v8-24122026), em "Celular perdido ou roubado".
2. No Apps Script, em **Propriedades do script**, troque o valor de `TOKEN`. O celular perdido deixa de gravar e de ler com a chave antiga. **Confira no piloto.**
3. Na Administração, salve o novo **Token** e gere outro QR privado.
4. Leia o QR em **todos** os outros celulares. Até lá, o que eles registrarem fica guardado e não vai para o Drive.
5. Faça **Testar conexão** em cada um.
6. Se possível, apague o aparelho pelo serviço do Google ou da Apple: os nomes e os registros continuam nele.

Se você usa `TOKEN_LEITURA`, troque também. Ele fica na página pública, então peça a atualização da página a quem cuida do projeto. Até lá, os Indicadores podem falhar.

### Trocado por outro

1. No celular antigo, com internet, abra **Dados e envio**. Espere "para enviar" chegar a zero.
2. Feche os turnos e complete os atendimentos abertos.
3. Toque em **Backup do histórico completo** e em **Enviar agora**. Espere "Seus dados foram enviados com sucesso".
4. Confira o arquivo no Drive.
5. Configure o celular novo pela parte 3 ou 4. O histórico não passa sozinho para ele.
6. No antigo, abra **Configurar backup** e toque em **Desligar e apagar o token**.
7. Só então desinstale o Linha e apague os dados do site no navegador. Isso apaga os registros do aparelho.

Era o celular ADM? Faça também a parte 2.4 no novo.

### Quem saiu da equipe

1. Se o celular é da empresa, envie o que falta e use **Dados e envio › Trocar** para escolher a nova pessoa.
2. Se o celular é da pessoa, faça os passos 1 a 4, 6 e 7 de "Trocado por outro", com ela presente.
3. Na Administração, abra o usuário e toque em **Inativar…**.
4. Atualize o cadastro no celular ADM e depois nos outros.
5. Se o celular já foi embora com a chave, trate como perdido.

## 9. Avisos com o app fechado (última etapa)

Faça só depois de um turno de piloto sem perda (parte 6). **Nada desta parte foi testado no Google nem em celular real.**

### 9.1 No Google, uma vez

Siga os 8 passos de [Publicar a versão 8](LEIAME.md#avisos-com-o-app-fechado-no-receptor-v8-24122026), na ordem. O principal:

- **Rode `prepararAvisos` antes de publicar.** Sem isso, o Google pode barrar uma permissão nova e parar o receptor para todos, com backup e checklist juntos.
- **Anote a versão em uso.** Se um celular falhar, volte a ela na mesma tela.

### 9.2 Na Administração, uma vez

1. Abra **Administração › Apps de celular › Avisos do celular**.
2. Escolha o que avisa e para quem. Em cada aviso, **Mudar** abre perfis, turnos e pessoas.
3. Toque em **Salvar avisos do celular**.
4. Gere o QR comum e leia primeiro no celular ADM, com internet, depois nos outros.

| Aviso | Quem recebe se você não mudar |
|---|---|
| Atendimentos do turno para finalizar | O próprio técnico |
| Checklist enviado | Quem foi escolhido no checklist |
| Checklist concluído | Liderança e supervisão |
| Checklist não concluído no prazo | Quem está no checklist, mais liderança e supervisão |
| Turno fechado | Liderança e supervisão |
| Atendimento aberto há mais de 12 h | **Vem desligado.** Ligado: o próprio técnico, mais a liderança |
| Versão nova do app | **Vem desligado.** Ligue e escolha quem recebe |

### 9.3 Em cada celular

A própria pessoa faz, com internet:

1. Abra o Linha **pelo ícone**. No iPhone, só funciona assim, com iOS 16.4 ou mais novo.
2. Toque em **Dados e envio** e em **Ativar avisos**.
3. Na pergunta do celular, toque em **Permitir**.
4. Confira "Avisos ativos para" com o nome da pessoa.

Se o botão não aparecer, a tela diz o motivo e o que fazer. Trocar quem usa o celular leva os avisos para a nova pessoa.

### 9.4 Teste com 1 Android e 1 iPhone

1. Feche o Linha nos dois celulares.
2. Em outro celular, a liderança envia um checklist para essas duas pessoas.
3. Veja se a notificação chega e se o toque abre o checklist.
4. Conclua o checklist e veja se a liderança recebe.

Não chegou? Veja a tabela de causas em [Piloto](LEIAME.md#avisos-com-o-app-fechado-no-receptor-v8-24122026). Só ligue nos demais depois disso.

**Parar tudo:** rode `pararAvisos` no Apps Script. Backup e checklist continuam.
