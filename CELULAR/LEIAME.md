# CELULAR · Linha no celular (Operação, Manutenção, Gestão, Checklist e Cadastro)

Estado: vigente · atualizado 2026-12-23

**Vai configurar os celulares da equipe?** Siga o [guia de configuração por aparelho](GUIA-APARELHOS.md).

**Contrato (decisão do responsável, 07/12/2026):** fora do `Plataforma.html`, o único outro HTML do produto é o **Linha** (`Linha.html` e a página publicada), **exclusivo para uso no celular**. Operação ("Meu Turno") e Manutenção são módulos dele, nunca distribuídos separados.

**Fonte única (14/12/2026):** o código do Linha fica só no `Plataforma.html`, em 9 blocos: `celular/linha` (lançador), `celular/painel` (Paradas, o painel do operador), `celular/meu-turno` (Operação), `celular/manutencao` (Manutenção), `celular/gestao` (Gestão), `celular/checklist` (Checklist e formulários), `celular/cadastro` (Cadastro, só consulta), `celular/checklist-turno` (telas do checklist do turno, incluído dentro de `celular/checklist`) e `celular/turno-regras` (regras do checklist do turno, usadas no celular, na Linha 360° e no receptor). Não há HTML solto nesta pasta. Para editar um módulo: `node scripts/bloco.mjs celular/<bloco> > /tmp/x.html`, edite e grave de volta com `node scripts/bloco.mjs celular/<bloco> /tmp/x.html`. A Administração e `npm run celular:site` montam o mesmo app com esses blocos; a única diferença é o cadastro embutido.

## Testar no simulador (plataforma 3.2.130, 21/12/2026)

Sem celular: Administração › Apps de celular › **Abrir o simulador**.

1. Escolha o aparelho (Android, iPhone ou Tablet).
2. Escolha o Linha: o da plataforma ou o `Linha.html` da pasta (para comparar com o instalado).
3. Escolha o cadastro: de hoje ou demonstração.
4. Use como no celular. O envio (Compartilhar arquivo) cai na caixa fictícia da Importação via celular e **nunca grava nas bases**.
5. Para mandar dia, mapa, modelos ou OS ao celular simulado: seção 5 · Transmissão sem QR.
6. **Zerar** limpa só o celular simulado e a caixa fictícia.

ADM não roda no simulador (precisa do Drive). Regras em docs/FUNCIONALIDADES.md › SIM-LIN-01.

## Cadastro de campo: proposta do ADM (plataforma 3.2.226, Linha 2.53.0, 24/12/2026)

Só o **celular ADM** edita. Os outros celulares continuam só com a consulta. Nada muda na plataforma até alguém aprovar.

**Antes de usar:** plataforma 3.2.226 ou mais nova, Linha 2.53.0 no celular ADM e o mapa com a árvore já recebido (seção abaixo).

**No celular ADM (funciona sem sinal):**

1. **Mover um pino:** Ver no mapa › **Editar** › segure o pino até vibrar e arraste. **Desfazer** volta a última mudança (um arrasto de cada vez).
2. **Equipamento novo:** na ficha do pai, **+ Filho**, escreva o nome e toque em **Propor**. Ele entra na árvore como `N1`, `N2`…, marcado "Novo no rascunho".
3. **Pino de quem não tem:** na ficha, **Pôr no mapa** e toque no lugar.
4. **Foto:** na ficha, **Tirar foto** ou **Da galeria**. Marque na foto o que importa e toque em **Concluir**. A foto sai com as marcas, reduzida e sem localização. O nome é `<código>_<nome>_<AAAAMMDD>_<nn>.jpg`.
5. Tudo fica no **rascunho**, no próprio celular, também sem sinal. O início do Cadastro mostra quantas mudanças há.
6. **Enviar:** no início do Cadastro, **Enviar ao Drive** (precisa do receptor v8) ou **Baixar ou compartilhar** (sempre funciona: manda `proposta.json` e as fotos, por exemplo pelo WhatsApp ou e-mail). O envio pelo Drive retoma de onde parou se a rede cair.
7. Depois do envio, a proposta fica **aguardando aprovação** e não muda mais. Pode começar outro rascunho. O equipamento `N1` enviado não recebe foto, filho nem pino até o mapa trazer o código dele.
8. **Descartar proposta enviada** tira a proposta e as fotos deste celular, com confirmação. O que a plataforma já criou dela aparece no próximo mapa.

**Na plataforma (quem aprova):**

1. **Importações › 07 Importação via celular:** **Abrir pasta** (a pasta `Cadastro` do Drive para computador) ou **Abrir arquivos do celular (.json e fotos .jpg)** (o que veio por Baixar ou compartilhar). A linha mostra o que veio e a foto que falta, pelo nome.
2. **Passo 1, Administração:** na linha da proposta, **Criar equipamentos (passo 1)**. Os novos recebem o próximo código, com o pai escolhido. Nome igual sob o mesmo pai pede escolha ("Usar o existente").
3. **Passo 2, Linha 360°:** Configuração › **Propostas de cadastro** › **Revisar** › **Aprovar**. Entram os pinos movidos, os pinos novos e as fotos, em `IMAGENS/Linha/<código> <nome>/`. A foto de `N1` chega com o código novo. Ponto que mudou na plataforma depois pede escolha. Equipamento novo sem o passo 1 deixa a proposta aberta. O que o passo 1 deixou de fora (pai desativado, por exemplo) aparece com o motivo; para fechar sem ele, marque **Fechar a proposta sem o que o passo 1 deixou de fora**.
4. **Volta ao celular:** Linha 360° › Configuração › **Enviar mapa ao celular**. O mapa diz quais propostas foram aprovadas. No celular ADM, **Dados e envio › Atualizar cadastro ou dia** e depois **Atualizar**: a proposta aprovada sai da lista, com as fotos, e o mapa novo vai para os outros celulares. O equipamento que a plataforma deixou de fora volta ao rascunho, com o pino e as fotos dele, e um aviso diz qual proposta; corrija e envie de novo, ou toque em Desfazer. Se o equipamento de cima saiu do cadastro (ou era um equipamento novo que foi desfeito), o aviso diz isso, **Enviar ao Drive** e **Baixar ou compartilhar** ficam travados e a ficha do equipamento deixa escolher outro na árvore. Vale também para a proposta cuja resposta do Drive se perdeu (o envio ficou esperando). Não cabe com mais de 50 equipamentos novos ou 60 fotos no rascunho: a proposta fica na lista como "fechada na plataforma" e volta depois. A foto que a plataforma não guardou (equipamento fora do cadastro) fica no celular, com um aviso, **Baixar** e **Apagar** (pede confirmação).
5. **Arquivar e limpar** (Linha 360° › Propostas de cadastro): confere cada foto em `IMAGENS/Linha` e só então apaga a cópia deste navegador. Foto que não foi para a pasta (equipamento fora do cadastro) aparece com o motivo e **Baixar**; ela só sai com **Apagar essas fotos e arquivar**.

**Limpar o Drive (à mão):** ninguém apaga nada em `Cadastro/` no Drive, nem o receptor, nem o celular, nem a plataforma. Depois que a proposta foi aprovada e arquivada na Linha 360°, apague no Drive a pasta `Cadastro/<id da proposta>` (o id aparece na lista de propostas). Não apague a pasta de proposta ainda pendente: o celular pode estar retomando o envio.

**Mensagens:**

- "Não sei se o Drive aceita: sem resposta do receptor.": sem rede ou receptor fora do ar. Tente de novo ou use Baixar ou compartilhar.
- "O receptor do Drive ainda não aceita o Cadastro (precisa da versão 8). Use Baixar ou compartilhar.": receptor antigo.
- "foto perdida": o celular apagou o arquivo (memória cheia). Use **Refazer** ou **Tirar da lista**; Enviar e Baixar esperam.
- "Falta espaço no celular para terminar a devolução…": a proposta voltou ao rascunho pela metade. Libere espaço e abra o Cadastro de novo; Enviar e Baixar tentam terminar antes e, se não der, esperam (nada se repete).
- "A devolução da proposta … não cabe no rascunho…": toque em Desfazer até caber, ou em Descartar a proposta. "O mapa recebido não traz mais a proposta…": leia o mapa mais novo ou descarte a proposta.
- "A devolução terminou e mudou o rascunho; confira a lista e envie de novo.": o Enviar terminou uma devolução que estava pela metade; confira a lista e toque de novo.
- "A proposta … não voltou ao rascunho: N1 (…) dela não é o N1 (…) da proposta …": são equipamentos diferentes com o mesmo número; nada se perdeu. O aviso tem um botão para cada saída: Descartar a outra proposta (ou desfazer o N1 do rascunho) e a que espera volta na hora; ou Descartar a proposta que espera. A proposta descartada sai do celular, com as fotos, e não volta.
- "A proposta pode já ter chegado ao Drive…": a resposta do envio se perdeu. Toque em Enviar ao Drive de novo (ou em Baixar ou compartilhar) para terminar. Até lá o rascunho e o Editar do mapa ficam parados.
- Memória cheia logo depois de enviar: a proposta foi; as mudanças feitas depois dela ficam guardadas à parte no celular e saem da tela.

Regras e testes: docs/FUNCIONALIDADES.md › EQ-ARV-05b. Contrato do receptor: [receptor-v8-cadastro](../docs/receptor-v8-cadastro.md).

## Cadastro: consulta da árvore e do mapa (plataforma 3.2.213, Linha 2.51.0, 23/12/2026)

5º botão do menu, em todos os celulares. Mostra a árvore de equipamentos, a busca e onde cada um está no mapa. Só consulta: não grava nada e não usa a rede. Funciona sem sinal.

**Para a árvore chegar aos celulares (nesta ordem):**

1. Plataforma 3.2.213 ou mais nova.
2. Linha 2.51.0 no **celular ADM**. Com o Linha antigo, o ADM publica o mapa sem a árvore.
3. **Linha 360° › Configuração › Enviar mapa ao celular**, gerado de novo. O pacote `linha-mapa` continua o mesmo e ganha a árvore (`arv`), o contorno (`pol`, só com 3 ou mais vértices) e o nível (`niv`) de cada ponto.
4. No celular ADM: **Dados e envio › Atualizar cadastro ou dia** (QR ou `mapa-linha.json`) e depois **Atualizar**, que publica `Gestao/mapa.json`. Os outros celulares baixam sozinhos, também os que só leem.

**No celular:**

- **Árvore**, **Por ponto** e **Sem local**. Busca por nome ou código, sem acento e sem maiúscula (até 50 resultados).
- **Ficha:** código, nome, caminho e onde está: "Ponto N · nome", "dentro de <pai> (Ponto N)", "Ponto N · nome · sugerido" (vínculo ainda não gravado) ou "sem local no mapa". É a mesma regra da Linha 360°. Pai desativado que não veio no mapa: o aviso "O pai não está no cadastro enviado".
- **Ver no mapa:** abre perto do equipamento, com o pino marcado. O zoom mostra os níveis como na Linha 360° (150, 300 e 500 %). O marcado aparece em qualquer zoom. Tocar num pino abre a lista do ponto.
- **Voltar do Android:** fecha uma camada por vez (lista do ponto, mapa, ficha, lista, menu). Escape e ✕ fazem o mesmo.

**Mensagens (ausência nunca vira zero):**

- "Os pontos do mapa ainda não chegaram…": o ADM ainda não enviou e publicou o mapa.
- "A árvore ainda não chegou. O ADM envia o mapa de novo pela Linha 360° (plataforma 3.2.213 ou mais nova).": o mapa veio de plataforma ou de Linha do ADM antigos. A lista por ponto aparece com os códigos.
- "Mapa sem a planta: <motivo>": a árvore e a busca continuam. O motivo é o mesmo do 📍 da Manutenção.

**Perfis:** os perfis que já existem passam a ver o Cadastro. Para esconder: Administração › Perfis e permissões › abra o perfil › No celular › desmarque **Cadastro (consulta)**, salve e envie o cadastro ao celular. O Cadastro não conta para "abrir direto no único módulo"; o perfil só com ele vê "Seu perfil só tem a consulta do Cadastro no celular".

**Edição do ADM:** seção acima (Entrega 5b).

Regras e testes: docs/FUNCIONALIDADES.md › EQ-ARV-05a.

## Checklist do turno (plataforma 3.2.217, Linha 2.52.0, receptor v7, 23/12/2026)

A liderança monta o checklist, envia ao turno pelo Drive e a equipe preenche junto, cada um no seu celular. Fica em **Checklist e formulários**. Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › CHK-TURNO.

**Antes de usar:**

1. Atualize o receptor para a **versão 7**: cole no Apps Script o [arquivo da versão 7](https://github.com/portelarwh/vacutainer/blob/4028a9c17abbadd37e3f3438df098bf7f06544aa/CELULAR/receptor-drive.gs) (o atual do projeto já é a 8, com passos próprios) e edite a implantação que já existe (Nova versão). O link e as propriedades não mudam. Com o receptor antigo, o resto do app funciona e o checklist avisa que precisa da versão 7.
2. Na plataforma, marque **Envia checklist para o turno** no perfil de quem monta (Administração › Perfis e permissões › No celular). Liderança, Supervisor e Administrador já vêm com ela.
3. Envie o cadastro e os modelos ao celular ADM. Ele publica as pessoas em `Checklist/cadastro.json`, só com o ID e a permissão de enviar.
4. Cada pessoa escolhe o próprio nome em **Quem usa este celular?**.

**Liderança:** Montar checklist › o que limpar › perguntas › turno, dia, prazo e pessoas › Enviar. Depois, no próprio checklist: Editar ou Cancelar (pede o motivo).

**Equipe:** abra o checklist, toque em **Eu faço** e em **Preencher**. NOK pede observação e foto, ou o motivo de ir sem foto. Respostas diferentes para a mesma pergunta aparecem juntas e alguém decide em **Resolver**.

**Fechar:** em **Conferir e concluir**, outra pessoa confere os itens de GMP e Qualidade. Sem resposta nunca vira OK: com motivo, sai como **Encerrado com falta**. Se ninguém do turno pode conferir, fica **Aguardando conferência**, e outra pessoa do cadastro confere.

**Sem sinal:** enviar um checklist precisa de rede; o rascunho fica guardado. As respostas ficam guardadas no celular e saem sozinhas quando o sinal volta. O que o Drive recusar aparece com o motivo.

**No Drive**, pasta `Checklist/` (o token de leitura não abre):

| Arquivo | O que é |
|---|---|
| `turno/<id>.json` | Um checklist, com todas as respostas |
| `turno/<id>/` | Fotos |
| `turno/indice.json` | Lista dos checklists |
| `cadastro.json` | Pessoas que podem participar (ID e permissão) |
| `modelos-turno.json` | Modelos salvos pela liderança |

Quem muda `celular/turno-regras` ou `celular/avisos-regras` roda depois `node scripts/receptor-regras.mjs`, para o receptor levar as mesmas regras (`--verificar` confere). O mesmo vale para `scripts/receptor-es256.js` (assinatura dos avisos). Testes: `chk-*` e `receptor-turno`; `chk-cadeia` vai do celular à plataforma.

**Cronômetro (entrega 13):** ao montar, escolha Sem tempo, Tempo total ou Por atividade. Quem preenche toca em **Iniciar** e depois em **OK e próxima**. Precisa do receptor publicado com o `receptor-drive.gs` atual; com o anterior, o checklist vai sem cronômetro e o app avisa. Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › CHK-CRONO.

**Pedido no NOK e aviso de desafio reprovado (entrega 21):** os dois vêm desligados e precisam do receptor 9. Ligue em Administração › Apps de celular e envie o cadastro aos celulares, primeiro ao da liderança. Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › entrega 21.

## Cadastro de campo no Drive (receptor v8, 24/12/2026)

O lado do celular é o Cadastro de campo do ADM (seção acima, Linha 2.53.0). O receptor v8 inclui tudo o que a v7 faz. Também recusa (`invalido`) criar checklist com duas perguntas de mesma `chave`, ou incluir num já enviado uma com a `chave` de outra dele: a plataforma recusaria o arquivo na importação. O que já estava gravado não é conferido.

O celular ADM grava cada proposta em `Cadastro/<id>/`: primeiro as fotos (JPEG de até 8 MB) e, por último, `proposta.json`, que fecha a pasta. O receptor só cria: não regrava nem apaga. Reenvio igual responde "já recebido". O que o Drive gravou cortado muda de nome quando o completo chega: `proposta.cortado-<data e hora>.json` ou `<foto>.cortada-<data e hora>`. O token de leitura não abre a pasta.

Se houver duas pastas com o mesmo `<id>`, o receptor usa sempre a mais antiga, e a proposta em qualquer uma fecha todas.

**Limpeza (passo do responsável):** nada em `Cadastro/` é apagado sozinho. Depois de importar e aprovar a proposta na plataforma, apague a pasta `<id>` à mão no Drive. "Arquivar e limpar" libera só o navegador. Teste: `receptor-cadastro`.

## Ativar os avisos com o app fechado (no celular, 24/12/2026)

Precisa do receptor 8 publicado, do cadastro novo e do Linha aberto pela **página publicada**. O `Linha.html` avulso mostra os avisos só dentro do app.

- **Ligar e desligar:** Dados e envio › **Ativar avisos** ou **Desativar**. O app também oferece uma vez, na lista do que falta fechar ou no primeiro checklist recebido. Quando não dá, a tela diz o motivo e o que fazer. Desativar vale na hora neste celular; se o Drive não confirmar (sem sinal, ocupado), o app guarda a saída e manda de novo sozinho até confirmar.
- **iPhone:** iOS 16.4 ou mais novo, com o Linha na Tela de Início.
- **Uma pessoa por celular:** trocar quem usa o celular leva a inscrição para ela. Os avisos da pessoa anterior saem da bandeja na troca, e o toque num aviso dela só abre o Linha. Sem rede na hora da troca, os avisos param e voltam quando o Drive responder. Sem pessoa, ou com perfil sem Manutenção, Checklist e Gestão, a inscrição sai.
- **Não repete:** com o app na tela, só a faixa avisa. Fechado, sai a notificação. O que foi visto num lado não volta com som no outro. Vários avisos de uma vez tocam um som só, e "Há novidade no Linha." sai da bandeja ao abrir o app ou quando chega o aviso certo. A regra completa está no comentário de `contratoPush` (`celular/linha`).
- **Toque:** abre a lista do que falta ou o checklist do aviso. Se o app já está aberto, aparece a faixa com o botão, sem trocar a tela de quem está digitando.
- **Perfil sem o módulo:** quem está na lista de um evento, mas tem perfil sem o módulo dele no celular (Checklist, ou Indicadores no turno fechado e no de 12 h), não entra na lista publicada, e a Administração mostra quantos ficaram de fora. Vale depois de enviar o cadastro de novo. Quem foi escolhido num checklist sem ter o módulo recebe só o aviso geral, sem som.
- **Sem ativar:** o app mostra os avisos do checklist por dentro, conferindo o Drive no máximo de 10 em 10 min. Turno fechado, atendimento aberto há mais de 12 h e versão nova só chegam a quem ativou.
- **Celular ADM:** publica a configuração dos avisos junto do cadastro do checklist. Se Dados e envio disser que o cadastro é de uma plataforma antiga, receba o cadastro novo.

Testes: `avisos-push`, `avisos-sw` (Node e Chromium), `avisos-inscrever` e `avisos-chk-app`.

## Convite, chave por celular e senha no receptor (v9, 01/01/2027)

O app já usa; o receptor ainda precisa ser publicado. Ações, campos, erros e arquivos: [RECEPTOR-V9](RECEPTOR-V9.md). Sem rodar `prepararAcesso`, a v9 funciona como a v8.

**Para quem usa.** Abra o convite do WhatsApp, digite o código de 6 números, crie uma senha de 4 números e toque em **Entrar**. O cadastro chega sozinho. A senha só é pedida nessa hora e não é a da plataforma.

- **iPhone:** o app da Tela de Início não enxerga o que foi aberto no Safari. O Safari só ensina a instalar e copia o convite. No app, toque em **Colar** (link ou mensagem inteira) ou digite o ID e o código.
- **Não entrou?** Convite vencido, usado, cancelado ou com 5 códigos errados não volta: peça outro. Sem internet ou sem resposta, o mesmo convite continua valendo.
- **Um celular, uma pessoa.** Para outra usar, ela entra com o convite dela. O que já foi lançado fica guardado. Se um envio estava em curso na troca, ele para, e o que é da nova pessoa sai com a chave dela.
- **Acesso cancelado:** o menu avisa e o que foi lançado fica no celular. Com convite novo, volta a enviar.

**Para o ADM.** Em **Dados e envio › Acesso da equipe**: quem falta, quem foi convidado e quem ativou.

- **Convidar** gera o convite (7 dias, um uso) e **Abrir o WhatsApp** leva a mensagem pronta. O código aparece só nessa hora; fechou sem mandar, toque em **Mandar convite novo**. O anterior deixa de valer.
- **Cancelar celular** corta só aquele aparelho. O último celular ADM não se cancela.
- **Acesso de ADM** só é oferecido a quem é ADM na plataforma.
- Sem `Gestao/cadastro.json` no Drive, a tela oferece **Publicar o cadastro** deste celular. Faça antes de convidar.

**Onde fica a chave.** Só no celular, em `linha.backup`. Não vai para a página, endereço, QR, arquivo, log nem tela. Com ela, o celular não gera QR privado e ignora o que receber. O link abre o WhatsApp direto (`whatsapp://`), para o código não passar por site. Celular com o QR privado antigo continua igual até ativar o convite; aí as chaves antigas saem dele. Testes: `convite-entrada`, `convite-adm` e `pagina-sem-chave`.

Depois de `prepararJuncao` (passo 11 do roteiro abaixo), o receptor também junta 30 dias em `ADM/tudo.json`, a cada 6 h, e publica em `Gestao/` o arquivo `atualizacao.json` posto na pasta `ADM`, a cada 15 min. O `atualizacao.json` sai da plataforma ([Atualização para todos](#atualização-para-todos-os-celulares-entrega-10-02012027-plataforma-4038-linha-380)); até a entrega 16, ela ainda não lê o `tudo.json`. Não edite `ADM/partes`.

Celular ADM perdido: rode `prepararAcesso` no editor, ative o novo e cancele o antigo. Parar todos: apague a propriedade `ACESSO_SEGREDO`, rode `prepararAcesso` e troque também o `TOKEN`; cada um vai precisar de convite novo.

## Atualização para todos os celulares (entrega 10, 02/01/2027; plataforma 4.0.38, Linha 3.8.0)

Precisa do receptor 9 publicado e de celulares com convite ativo.

1. Na plataforma: **Administração › Apps de celular › Gerar atualização**. Baixa o `atualizacao.json` e mostra o que foi e o que ficou fora.
2. Suba o arquivo na pasta **ADM** do Drive. Pode repetir o nome: vale o gerado por último.
3. No celular ADM: **Dados e envio › Publicar agora**. Sem tocar, o Drive publica em até 15 min.
4. Os celulares baixam ao abrir. Em **Sobre a versão › Dados do Drive**, a hora dos dados.

- **Uma parte foi recusada:** a tela diz por quê e o que fazer. As outras entram, e a recusada continua na versão anterior.
- **Não há atualizacao.json na pasta ADM:** o arquivo não subiu ou foi para outra pasta.
- **A pessoa saiu da equipe:** com o cadastro novo, o celular dela para de baixar. Cancele também em **Acesso da equipe**, para cortar o envio.
- **A pessoa voltou para a equipe:** o celular dela não volta sozinho. Gere a atualização e mande um convite novo em **Acesso da equipe**, ou passe o cadastro por QR.
- **"Este cadastro é mais antigo que o publicado":** abra a plataforma na pasta certa e gere de novo. Só se a pasta voltou de um backup e é a certa, execute `publicarRevMenor` no projeto do receptor.
- **"A data deste arquivo está à frente":** acerte a hora do computador ou do celular e gere de novo.
- **Sem o Drive:** em **Atualizar cadastro ou dia**, leia o QR da atualização ou abra o arquivo. No celular ADM, ele também publica no Drive.
- O arquivo tem nomes da equipe. Deixe só na pasta `ADM`, sem mandar em grupo.

Regra e testes: [GERAR-ATUALIZACAO](../docs/FUNCIONALIDADES.md).

## Avisos com o app fechado no receptor (v8, 24/12/2026)

Ainda não publicado. O receptor já monta a fila do lembrete do técnico, do checklist, do turno fechado, do atendimento aberto há mais de 12 h e da versão nova do app, e envia. O aviso vai sem texto: o celular busca a mensagem no receptor, e o serviço de push não vê nome nem conteúdo.

**Não publique sem o passo de `prepararAvisos` (passo 4).** Se o Google barrar uma permissão nova, o receptor pode parar para todos os celulares, com backup e checklist juntos.

**App novo com receptor antigo.** O Linha funciona com o receptor nas versões 6, 7, 8 e 9: o backup grava os mesmos arquivos em todas. Na 6 o checklist do turno pede a versão 7; na 6 e na 7 os avisos pedem a versão 8, e nenhum pedido novo é enviado. Teste `receptor-versoes`, com o `.gs` real de cada versão.

**Publicar a versão 9, que já inclui a 8 (passo do responsável, nesta ordem).** Publique uma vez só. Reserve cerca de 1 h, de preferência fora da troca de turno:

1. Duas preparações, antes de mexer no código. Entre no Google com a **mesma conta que publicou o receptor**: a permissão vale por conta, e aceitar com outra não serve.
   - **Quem vê a pasta.** No Drive, clique com o botão direito na pasta do receptor › **Compartilhar**. Em **Acesso geral** tem de estar **Restrito**. Na lista, deixe só quem pode ver tudo: a pasta vai guardar turnos, atendimentos e nomes de toda a equipe. Não sabe qual é a pasta? O passo 2 mostra como achar.
   - **Cópia para poder voltar.** Em script.google.com, abra o projeto do receptor. Copie o código inteiro para um arquivo de texto e guarde. Em **Implantar › Gerenciar implantações**, anote o número da versão em uso.
2. No projeto, clique na engrenagem (**Configurações do projeto**) e desça até **Propriedades do script**. Cada linha tem um nome e um valor:
   - `PASTA_ID` já existe: só confira. É o código da pasta do Drive. Abra a pasta no navegador e olhe o endereço: o ID é o que vem depois de `/folders/`, até o fim ou até o `?`. Os dois têm de ser iguais. Se não souber qual é a pasta, abra `https://drive.google.com/drive/folders/` com o valor de `PASTA_ID` no fim.
   - Crie `AVISO_SITE`, com o endereço https da página do Linha.
   - Crie `ACESSO_ADM`, com o seu ID no cadastro: o mesmo que você digita em **Entrar** na plataforma. Está em **Administração › Usuários**, no campo **ID / matrícula**.
   - Salve. Não mude as outras; o `TOKEN` troca no passo 10.
3. No editor, apague o código, cole o `CELULAR/receptor-drive.gs` inteiro e salve. Os celulares continuam na versão antiga.
4. No alto do editor, escolha a função **prepararAvisos** e toque em **Executar**. Na tela do Google, marque **todas** as permissões. São novas as de acessar serviços externos (enviar o aviso) e de criar acionadores.
   Se aparecer "O Google não verificou este app": é o seu próprio script. Confira se a conta e o nome do projeto são os seus. Se forem, toque em **Avançado** e depois em **Acessar <nome do projeto>**. Se a conta ou o nome não forem os seus, feche a tela e não aceite.
5. No registro de execução deve aparecer "Avisos prontos", com o tempo de cada assinatura em ms. Anote o tempo. Se não aparecer, ou se vier erro, não publique: leia o texto, corrija e rode de novo.
   Depois escolha **prepararAcesso** e toque em **Executar**. Na tela do Google, aceite o que faltar. O registro mostra "Acesso pronto". O seu convite de ADM fica na propriedade `ACESSO_CONVITE`, vale 7 dias e some quando é usado. Não mande a ninguém. Rodar de novo faz outro.
6. Antes de mexer na implantação oficial, abra **Implantar › Testar implantações**, copie o link do app da Web (termina em `/dev`) e abra no navegador com a mesma conta. A resposta deve ter `"v":9`, `avisoPub`, `"acessoPronto":true` e `"juntar":true`. Se pedir permissão ou der erro, não siga.
7. Só então, em **Implantar › Gerenciar implantações**, edite a implantação **atual**, escolha **Nova versão** e publique. Não crie outra: o link mudaria.
8. Confira num celular: **Testar conexão** mostra a versão 9, e o backup e o checklist continuam enviando. Em **Acionadores** há um só `avisosRodada`, a cada 10 minutos. **Se o celular falhar, volte já à versão anotada** (abaixo).
9. Em **Gerenciar implantações**, **arquive todas as outras implantações**. Elas rodam o código antigo, que abre a pasta `ADM` para quem tem o `TOKEN`. Isso não impede de voltar: a versão anotada continua na lista de versões.
10. **Convide a equipe e depois troque os tokens.** A página publicada já tem de ser a que tem **Entrar com convite**.
    - **Seu celular:** em **Propriedades do script**, copie o valor de `ACESSO_CONVITE`. No Linha, abra **Dados e envio › Entrar com convite** e cole.
    - **Cadastro e convites:** em **Dados e envio › Acesso da equipe**, publique o cadastro se a tela pedir e mande um convite por pessoa.
    - **Espere** a lista **Ativaram** encher. Marque um limite, por exemplo os 7 dias do convite: o `TOKEN` antigo ficou em links de WhatsApp e vale até você trocar.
    - **Troque:** em **Propriedades do script**, apague as linhas `TOKEN` e `TOKEN_LEITURA` inteiras e salve. Os antigos deixam de valer na hora. No editor, execute **criarToken**. Deve aparecer "TOKEN novo criado". Quem já ativou não percebe. Quem não ativou guarda os envios até usar o convite.
    - No GitHub, apague os segredos `LINHA_DRIVE_TOKEN` e `LINHA_DRIVE_TOKEN_LEITURA`. Deixe o `LINHA_DRIVE_URL`.
11. Ligue a junção, depois do passo 9. Não precisa esperar todos ativarem: no editor, escolha **prepararJuncao** e toque em **Executar**. Deve aparecer "Junção pronta". Depois execute **admRodadaJuntar**. Em até 5 minutos aparece "Tudo junto em ADM/tudo.json"; se aparecer "Ainda juntando", espere 15 minutos: continua sozinho. Anote o tempo e o tamanho do `tudo.json` na pasta `ADM`. Em **Acionadores** passam a ser três: `avisosRodada` (10 minutos), `admRodadaPublicar` (15 minutos) e `admRodadaJuntar` (6 horas).

**Parou no meio?** O acionador usa o código do editor mesmo sem publicar. Antes de deixar para outro dia:

| Parou depois do passo | O que já funciona | O que fazer |
|---|---|---|
| 1 a 3 | Nada mudou nos celulares | Cole de volta o código guardado |
| 4 a 6 | O acionador dos avisos está ligado; os celulares seguem na versão antiga | Rode `pararAvisos` e cole de volta o código guardado |
| 7 a 9 | A versão 9 está no ar, sem juntar nem publicar | Pode ficar assim. Não rode `prepararJuncao` com implantação antiga ativa |
| 10 | Celular sem convite usado envia pelo `TOKEN` antigo até a troca; depois guarda os envios | Apagou o `TOKEN` e não rodou `criarToken`? Rode agora. Termine de mandar os convites |
| 11 | Tudo ligado | Para desligar só a junção, rode `pararJuncao` |

**Desligar só os avisos, sem voltar de versão:** rode **pararAvisos** no editor. Nenhum aviso entra na fila nem sai, também os do checklist e do turno. Backup, checklist e a inscrição dos celulares continuam. O que já estava na fila há mais de 1 h não sai depois. Para religar, rode **prepararAvisos**.

**Voltar atrás, nesta ordem:**

1. No editor, rode **pararJuncao** e depois **pararAvisos**. O acionador usa o código do editor, não o publicado: sem isto ele recria os arquivos do passo 2.
2. No Drive, mova para outra pasta sua, **fora da pasta do receptor** e sem compartilhar: a pasta `ADM` inteira e, da pasta `Gestao`, os arquivos `cadastro.json` e `dia.json`, se existirem. A versão antiga abre os três para quem tem os tokens, e eles têm nomes e registros da equipe.
3. Em **Gerenciar implantações**, edite a implantação atual, escolha a versão que você anotou e publique. O link continua o mesmo e os celulares voltam a enviar.
4. Cole de volta o código guardado e salve. Deixe as propriedades `AVISO_…`, `ACESSO_…` e `ADM_…` como estão: a versão antiga não as usa, e com elas ninguém precisa ligar os avisos nem ativar de novo.
5. Para voltar à 9 depois: publique a 9, arquive as outras implantações, devolva a pasta `ADM` ao lugar e rode `prepararAvisos` e `prepararJuncao`. `cadastro.json` e `dia.json` voltam sozinhos se a atualização ainda estiver em `ADM`.

**Piloto, antes de ligar para todos:** use um Android, um iPhone e, se houver, um Edge no Windows, um de cada vez. O aviso vai sem corpo, e não há documentação que prove como o Google envia esse pedido nem se cada serviço o aceita. Em cada um, veja se o aviso chegou e o que saiu em **Execuções**, na linha "Avisos que não saíram, por causa":

- sem essa linha: o serviço aceitou. Se mesmo assim nada aparecer no aparelho, o problema é no celular (permissão, economia de bateria);
- `pedido`: o serviço recusou o formato. É o sinal do corpo vazio (`Content-Length` ou `Content-Type`). Pare e avise quem cuida do código, dizendo qual aparelho era;
- `chave`: recusou a assinatura ou o `AVISO_SITE`;
- `servico`, `limite` ou `rede`: tente de novo no próximo aviso antes de concluir.

**Meça também a espera**, no piloto, com um cronômetro ou gravando a tela: do toque em **Enviar** até o checklist aparecer como enviado, e do toque em **Concluir** até aparecer concluído. Faça 5 vezes de cada, com os avisos ligados, e mais 5 depois de rodar `pararAvisos`; religue com `prepararAvisos`. Repita no fim do turno, com mais gente usando. Anote os tempos e diga se algum passou de 10 s: aos 40 s o celular desiste e tenta de novo.

**Celular perdido ou roubado:**

1. No Drive, abra `Checklist/avisos/` e baixe `inscricoes.json`.
2. Abra num editor de texto. Cada registro tem `porId` (o ID da pessoa) e `em` (quando ligou). Se a pessoa já usa um celular novo, o registro dele é o mais recente.
3. Apague só o registro do celular perdido, com a vírgula que sobrar. Guarde uma cópia do original.
4. No Drive, clique com o botão direito no arquivo › **Informações do arquivo** › **Gerenciar versões** › **Fazer upload de nova versão**. Não crie um segundo arquivo com o mesmo nome.
5. Espere 15 minutos e rode **prepararAvisos**. Se aparecer "Atenção" com `inscricoes.json`, o arquivo ficou ilegível: volte a versão anterior.
6. **Troque também o `TOKEN`** (passo 10 acima) e passe o QR privado novo aos outros celulares. Sem isso, o celular perdido se inscreve de novo quando alguém abre o Linha nele, e continua podendo gravar no Drive.

Para parar todos de uma vez: **pararAvisos** (volta com `prepararAvisos`) ou, se a chave vazou, **trocarChaveAvisos**, logo abaixo.

**Chave dos avisos:**

- `prepararAvisos` cria `AVISO_PRIV` e `AVISO_PUB` nas propriedades do script. Nunca copie `AVISO_PRIV` para mensagem, arquivo ou print. Rodar de novo não troca a chave nem repete o acionador.
- Trocar a chave faz **todos os celulares pararem de receber** até ligarem os avisos de novo. Só troque se ela vazou ou se perdeu: crie a propriedade `AVISO_TROCAR` com o valor `SIM` e rode **trocarChaveAvisos**. Vale uma vez. Se der erro, crie a propriedade de novo antes de repetir. As inscrições antigas saem da lista no envio seguinte.

**Aviso que não saiu:** o registro mostra a causa e a quantidade, sem nome nem endereço. `chave`: o serviço recusou a chave. `inscricao`: o celular não existe mais no serviço e sai da lista, ou o endereço guardado não é de um serviço aceito. `limite`, `servico` e `rede`: falha do serviço ou da internet. Nenhum é enviado de novo.

**Escolhido sem o módulo.** Na lista de quem recebe, na montagem e ao editar um já enviado, o nome leva "sem Checklist no celular". Ao enviar, a conferência repete com o nome de quem tem o Checklist desligado no perfil. É só um alerta: o envio continua valendo.

**Avisos do checklist e do turno fechado.** Quem recebe é a lista publicada em Administração › Avisos do celular. Quem fez a ação e quem saiu do cadastro não recebem. No máximo um aviso por pessoa em cada linha:

| Quando | Quem recebe | Regra |
|---|---|---|
| Checklist enviado | pessoas do checklist | Quem é incluído depois recebe o dele. |
| Concluído ou encerrado com falta | liderança | Leva feitos, NOK, N/A e sem resposta. O que é zero não aparece. |
| Só falta conferir | liderança | Um pedido. Se o checklist for reaberto e voltar a esperar conferência, avisa de novo, uma vez por reabertura. |
| Prazo vencido | pessoas do checklist e liderança | Sai em até 10 min. Se só falta conferir, só a liderança recebe. Adiar o prazo permite outro aviso; adiantar, não. |
| Turno da Operação fechado | liderança | **Um aviso por turno.** Com mais de um operador no mesmo turno, só o primeiro que fecha avisa. Reabrir e fechar de novo não repete. Turno de antes de ontem não avisa. |
| Atendimento aberto há mais de 12 h (desligado até ligar na Administração) | o técnico e a lista | Uma vez por atendimento. Na mesma rodada, um só aviso por pessoa, com a quantidade. Fechado, cancelado, apagado, sem hora de início, com "Continua" ou pendente com motivo não avisa. |
| Versão nova do app (desligado até ligar na Administração) | só a lista | Uma vez por versão. O receptor lê `versao.json` na página do `AVISO_SITE`, no máximo 1 vez por hora. A primeira leitura só guarda a versão. Versão menor, página fora do ar ou resposta estranha não avisa. |

**Limites do aviso de 12 h:** corrigir o início não avisa de novo o mesmo atendimento, enquanto o envio anterior estiver guardado (7 dias). Vale para quem começou entre 12 h e 35 h atrás. O que passou de 35 h quando o aviso foi ligado, ou quando o item chegou ao Drive, não avisa. O receptor conta o que está no Drive: atendimento já fechado num celular sem sinal ainda aparece como aberto. Ligado, o acionador lê a mais, em média, cerca de 14 vezes o Drive por rodada; desligado, nada.

Resposta, conferência, resposta atrasada e cancelamento não avisam. O aviso sai logo depois da gravação; se não der, sai na rodada seguinte, em até 10 min, e depois de 1 h se perde. Se a gravação foi feita e o aviso não entrou na fila, o reenvio do celular repõe o que faltou, sem repetir o que já entrou; a conclusão, só na primeira hora. Checklist concluído com os avisos parados não avisa depois de religar. Se o celular recebeu a confirmação, ele não reenvia, e esse aviso se perde. Falha no aviso não muda a gravação nem a resposta. Só o pedido que envia, inclui pessoa, conclui ou fecha o turno espera o envio.

- **Hora do lembrete "antes":** o acionador roda de 10 em 10 min, então, se a Administração pedir menos de 20 min, o aviso externo sai entre 10 e 20 min antes do fim do turno. Dentro do app, o aviso continua no minuto configurado.
- Dia sem jornada cadastrada para o turno, como hora extra no sábado, não tem lembrete. Atendimento sem hora de início recebe o texto geral, sem número.
- **"Continua no próximo turno":** só o técnico dono tira a marca no resumo da equipe. O celular de um colega que reenvia o mesmo atendimento sem ela não a apaga, por até 7 dias. Limite: se o celular do dono usa outro ID na Operação, a retirada dele também não vale nesse prazo.
- A fila fica em `Checklist/avisos/envios-<dia>.json`, por 7 dias. A limpeza roda uma vez por dia com o acionador e ao rodar `pararAvisos`. Depois de parar, sobram os últimos dias, com ID de pessoa: para apagá-los, rode `pararAvisos` de novo 8 dias depois. Cada aviso sai no máximo uma vez: se o envio cair no meio, ele se perde e não repete.
- **Código do aparelho:** o campo `aparelho` dos avisos tem de ser um código sorteado e longo, feito pelo app só para isso. Não use o nome digitado nem o código curto do backup: dois celulares com o mesmo código se derrubam, e a primeira pessoa para de receber sem saber.
- **Arquivo ilegível** (`Checklist/avisos.json`, ou `inscricoes.json`, `contatos.json` e `envios-<dia>.json` em `Checklist/avisos/`): os avisos param e o receptor não grava por cima. O registro de execução diz qual arquivo, e `prepararAvisos` mostra "Atenção" até ele voltar; o mesmo vale quando `Checklist/cadastro.json` falta ou está ilegível, e aí ninguém recebe aviso do checklist nem do turno. Sem `Checklist/avisos.json`, os avisos só não saem, sem erro no registro: publique pelo celular ADM. Primeiro, no Drive, tente **Gerenciar versões** e volte à última que abre. Se não der, baixe uma cópia e apague o arquivo à mão:
  - `avisos.json`: publique de novo pelo celular ADM.
  - `inscricoes.json`: cada pessoa liga os avisos de novo no celular.
  - `contatos.json`: volta sozinho quando os celulares falarem com o Drive.
  - `envios-<dia>.json`: não apague. Os avisos voltam sozinhos dois dias depois da data do nome. Apagado antes, um aviso já enviado pode sair outra vez.

Testes: `receptor-avisos`, `receptor-avisos-fila`, `receptor-avisos-chk`, `receptor-push` e `es256`.

## Resultado do checklist do turno na plataforma (plataforma 3.2.217, Linha 360° 3.20.0, 23/12/2026)

A plataforma não lê o Drive. Para levar o resultado à Limpeza:

1. No celular de quem envia checklist, abra o resultado e toque em **Baixar arquivo para a plataforma**. Ou, no Drive, abra `Checklist/turno/` e baixe o `.json` (pode ser mais de um).
2. Na plataforma, Linha 360° › Limpeza e organização › **Importar do celular**. Confira a prévia e toque em **Importar**.
3. Para NOK que precisa de ação ou OS: com os pedidos ligados (CHK-PEDIDOS, desligados de fábrica), o pedido feito no celular vem na execução importada, com o botão. Sem pedido, abra na página Iniciativas ou Equipamentos.

Precisa de **Lançar / editar** na linha **Equipamentos** de Administração › Perfis (a Linha 360° usa essa permissão); ela libera também lançar OS em Equipamentos. Os perfis padrão Liderança e Supervisor não têm. O mesmo checklist não entra duas vezes. As fotos continuam no Drive. A verificação independente (GMP-05) vem da conferência e aparece à parte na prévia: com o nome, "parcial" ou "pendente". Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › CHK-RESULTADO.

**Não volte a plataforma para uma versão anterior depois de importar.** A versão antiga não conhece o NOK do Center Line: se alguém editar ali a execução que veio do celular, a avaliação, a observação, o autor e a hora desse item se perdem na base. O arquivo no Drive continua inteiro. Se precisar voltar, não edite essas execuções.

## Datas: uma barra só (01/01/2027; em revisão)

Manutenção, Operação e Indicadores têm a mesma barra: `‹ Qui, 31/12 ›`. As setas andam um dia. O toque na data abre o calendário. Não passa de hoje. Fora de hoje, uma faixa diz o dia e traz **Ir para hoje**.

- **Manutenção:** no alto do Início e na Rotina do dia. Mostra a rotina e os atendimentos do dia escolhido e deixa completar. Rotina fechada pede Reabrir. Atendimento novo em outro dia pergunta a hora em que começou. **Agora** na hora do fim, se passar de 24 h, pergunta quando terminou.
- **Operação:** mostra os turnos guardados do dia. Turno esquecido pode ser lançado até 7 dias atrás. Reabrir vale em qualquer dia. De madrugada, o dia é o do turno de agora, e os 7 dias contam dele.
- **Indicadores:** só os dias recebidos se abrem; os outros aparecem apagados.
- Dia sem registro mostra "—". Ao abrir o módulo de novo, a barra volta para hoje.

## Paradas: o painel do operador (01/01/2027; em revisão)

O app do operador abre no painel da máquina dele. Um toque marca a parada; **Voltou a produzir** fecha.

**Ligar, na plataforma:**

1. Administração › Perfis e permissões › perfil › No celular › **Paradas (o app abre no painel)**. Já vem marcada no perfil com `OPER` no código.
2. Opcional: Administração › Apps de celular › **Painel de paradas (operador)**. Escolha o tipo de parada de cada botão. Sem tipo, a parada vai assim mesmo e o líder escolhe.
3. Envie o cadastro aos celulares (QR ou Linha.html novo). Antes disso nada muda neles.

**Usar, no celular:**

- **Primeira vez:** diga quem usa o celular e toque na sua máquina. Ele lembra; **Trocar** muda.
- **Parou:** PARADA, MANUTENÇÃO, TROCA DE INSUMO ou OUTRO. Mudou a causa? Toque na nova: a anterior fecha na mesma hora.
- **Errou:** **Desfazer**, por 8 segundos.
- **Depois, se quiser:** motivo, observação e hora certa, em Minhas paradas.
- **Sem sinal:** fica guardada no celular e vai sozinha quando o sinal voltar.

**Bom saber:**

- O cronômetro conta da hora em que parou. Continua certo com a tela bloqueada, o app fechado e a virada do dia.
- **Hora do celular errada ou acertada no meio da parada:** aparece "Confira a hora". Toque e acerte.
- **Colega deixou uma parada aberta neste celular:** ela aparece com o nome dele. Toque em **Já voltou: encerrar** e diga a hora.
- **Escreveu e saiu sem Salvar:** o motivo e a observação ficam guardados. A hora só muda com Salvar.
- **Celular trocado:** as paradas vão no backup. Em Dados e envio › Atualizar cadastro ou dia › Abrir arquivo, escolha o backup baixado do Drive. Nada entra repetido e o que foi apagado não volta.
- **Parada que voltou do backup:** com sinal, o app confere primeiro o Drive. A volta que já está lá vale; a marcada no celular novo só entra se você acertar a hora na parada.
- **Limite: relógio um dia ou mais errado (25 h, 49 h).** Depois de acertar o relógio e a hora, a tela mostra "parou ontem" e a parada vai com o dia anterior. A folha só muda a hora, não o dia. Apague essa parada, marque de novo e acerte a hora.
- Parada aberta no fim do turno: o app pergunta se ainda está parada. Com o app fechado não há aviso.
- **Só entra no turno e no OEE o que o líder confirmar.** A resposta dele aparece em Minhas paradas.
- Relógio do celular errado: o painel avisa. Acerte a hora do celular; a duração nunca fica negativa.
- "No Drive vale outra versão": a sua continua no celular. Se ela é a certa, abra e salve de novo.
- Precisa do receptor v9. Com um mais antigo, as paradas ficam guardadas até ele ser atualizado.

### Líder: confirmar as paradas

Quem confirma: perfil com **Confirma as paradas dos operadores** (Administração › Perfis e permissões › No celular). Liderança, Supervisor e Administrador já vêm marcados. Envie o cadastro aos celulares depois de mudar.

1. Operação › **Paradas a confirmar**. As paradas de todos chegam pelo Drive, separadas por hora.
2. Toque na resposta. **Desfazer** vale por 8 segundos; depois, **Mudar**, em Já respondidas.
   - **Parou a linha:** entra no turno e no OEE, na máquina que causou.
   - **Só a máquina:** aparece na Linha do tempo, fora do OEE.
   - **Juntar:** é a mesma parada de outra. Não soma.
   - **Outra máquina ou outra hora:** para acertar antes de responder.
3. Menu › Dados e envio › **Enviar para a plataforma**. Na plataforma: Importações › 07 › **Gravar na Produção**.

Se o operador corrigir a hora ou a máquina depois da sua resposta, a parada volta para a lista com **Mudou depois da sua resposta**. Responda de novo.

Não digite no turno a parada que já foi confirmada: o Meu turno mostra quais são. Parada sem resposta não impede fechar o turno.

Na Produção, se já houver outra parada no mesmo horário, escolha **Juntar** ou **São duas**. Com o turno fechado, a parada fica em **Chegaram depois**: reabra o turno para ela entrar.

Regras e testes: docs/FUNCIONALIDADES.md › PAROU-AGORA. Formato: [RECEPTOR-V9](RECEPTOR-V9.md).

## Módulos por perfil (plataforma 3.2.206, Linha 2.48.0, 23/12/2026)

Cada celular mostra só os módulos do perfil de quem o usa.

**Configurar, na plataforma:**

1. Administração › Perfis e permissões › abra o perfil › **No celular**. Marque os módulos e, se for o caso, **Envia checklist para o turno** (libera Montar checklist, ver Checklist do turno). Salve.
2. Confira o perfil e o turno de cada pessoa em Usuários.
3. Administração › Apps de celular › **Enviar cadastro ao celular (QR)**, ou gere o Linha.html de novo. A mudança só vale no celular depois disso.

**Identificar, em cada celular:**

1. Ao abrir ou receber cadastro novo, o app pergunta **Quem usa este celular?** Toque no nome (há busca por nome ou ID), confira o ID e confirme. A partir daí, os registros novos da Operação e da Manutenção saem em nome dessa pessoa. Se ela não está na lista de um módulo, ele pede o nome.
2. **Agora não** mostra todos os módulos. Não muda quem assina. O app pergunta de novo só quando chegar um cadastro com outra data.
3. Para mudar depois: **Dados e envio › Quem usa › Trocar** (ou **Informar**). Mudam os módulos e o nome dos próximos registros. O que já foi lançado, aberto ou fechado, não muda de dono. Se alguém escolher outro nome dentro do módulo, vale o do módulo e o menu avisa.

**Bom saber:**

- **Não é trava de segurança.** Organiza a tela e não pede senha: qualquer pessoa pode escolher outro nome ou Agora não. Quem tem o token de gravação consegue agir em nome de outra pessoa no checklist (responder, conferir, concluir, cancelar); perdeu o celular, troque o token no mesmo dia.
- Todos os módulos aparecem quando o cadastro veio de plataforma antiga ou quando o perfil da pessoa está inativo e não foi substituído. Se o código do perfil foi substituído, valem os módulos do código novo. Quem saiu do cadastro é perguntado de novo.
- Rascunho do Checklist num perfil sem esse módulo (celular ADM): o menu avisa e o rascunho continua guardado.
- Módulo escondido com turno ou atendimento não enviado: o menu avisa e ele continua nos pendentes. O aviso só diz que vai para o Drive quando o envio automático está ligado e o registro é dos últimos 7 dias; senão, use Dados e envio.
- Turno, atendimento ou rotina **aberto** num módulo escondido: se é seu ou não tem dono, toque em **Abrir para concluir** no aviso do menu. O módulo abre só para terminar o que está aberto; não dá para começar outro. Se não tem dono, a tela diz de quem é, e só dá para ajustar o que já existe e concluir; nada novo entra nele. Atendimento que também não tem nome é só consulta até você tocar em **É meu, vou concluir**; se foi engano, desfaça antes de mudar qualquer coisa. Se é de outra pessoa, ela mesma se identifica em **Dados e envio › Trocar**. O Enviar, que deixa de fora o que está aberto, conta em separado o que é seu e o que é de outra pessoa e indica o mesmo caminho. Sem o cadastro do módulo no celular, receba-o antes em **Dados e envio › Atualizar cadastro ou dia**.
- Perfil com um módulo só abre direto nele. Home volta ao menu.
- **Operador II:** crie o perfil com um código que contenha `OPER` (ex.: `OPER2`). Sem isso, e sem "Produção" na área, a pessoa sai da lista principal da Operação e só aparece em "Não estou na lista".
- O cadastro no celular leva ID, nome, turno e perfil das pessoas ativas, nunca e-mail ou senha. A página publicada não leva ninguém, e a lista não vai ao Drive. Quem repassa o cadastro (QR ou `.json`) repassa a lista junto.

Regras e testes: docs/FUNCIONALIDADES.md › CEL-PERFIL.

## Digitar e tocar (plataforma 3.2.210, Linha 2.50.0, 24/12/2026)

Digite e toque direto no próximo botão ou campo: o primeiro toque vale. Totais, duração e avisos mudam na hora. Botão novo (por exemplo, conserto de 1h depois de aumentar a duração) aparece ao sair do campo. Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md), TOQUE-LINHA.

## Aviso para fechar os atendimentos do turno (plataforma 3.2.209, Linha 2.49.0, 23/12/2026)

**Só aparece com o app aberto.** Com o app fechado, o aviso virá depois.

1. Escolha o nome em **Quem usa este celular?**. O turno vem do cadastro da pessoa e o horário, das jornadas do cadastro. Sem isso, a lista diz o que falta.
2. 30 min antes do fim do turno e 1 h depois, se houver algo aberto, aparece uma faixa com o que falta. **Ver lista** abre **Falta fechar**. A faixa de 1 h depois só sai até 30 min depois dessa hora: quem abrir o app mais tarde vê o card no Início da Manutenção, que continua. Em dia sem jornada do turno (hora extra no sábado), o card vem sem hora.
3. Em cada item: **Completar**, **Retomar** ou **Abrir rotina**.
4. Não dá para fechar agora? **Continua no próximo turno**, escolha o motivo e **Confirmar**. O item sai do aviso. **Desfazer** volta atrás. O atendimento não muda.
5. Liderança: **Indicadores › Equipe › Ficou aberto no turno**. Vale até o último envio de cada celular.

**Desligar o de 1 h depois:** Administração › Apps de celular › Avisos do celular › Atendimentos do turno para finalizar › **Mudar**, desmarque **Depois do fim do turno** e toque em **Salvar avisos do celular**. Ali também mudam os minutos. Depois envie o cadastro ao celular (QR) ou gere o Linha.html de novo. O de 30 min antes continua; depois do fim do turno, nem a faixa nem o card aparecem: no Início da Manutenção fica só um botão discreto, sem hora, que abre **Falta fechar**.

Cada pessoa vê só o que é dela, pelo ID. O número "para fechar" do menu não mudou. Regras e testes: docs/FUNCIONALIDADES.md › AVISO-MAN.

## Mapa, token e acesso: guia rápido (Linha 2.30.2 · plataforma 3.2.97, 17/12/2026)

O mapa precisa de **2 arquivos** e de **1 token válido**. Falta qualquer um: o 📍 avisa o motivo.

| Peça | O que é | De onde vem | Quem coloca |
|---|---|---|---|
| **Pontos** (`Gestao/mapa.json`) | cada ponto da planta (x, y, nome) e os equipamentos dele | Linha 360° › Configuração › Enviar mapa ao celular → QR ou arquivo → **celular ADM** (Atualizar cadastro ou dia) → **Atualizar** publica no Drive | ADM |
| **Planta** (`Gestao/planta_baixa.svg`) | só o desenho | colocado à mão na subpasta `Gestao` da pasta do receptor; o app baixa sozinho e guarda | responsável |
| **Token** | a senha do receptor do Drive | `TOKEN` (gravação: backup, PDFs, Indicadores) e `TOKEN_LEITURA` (só vê Indicadores), nas Propriedades do script | responsável |
| **Chave dos modelos** | assina o `Gestao/modelos.json` oficial; **nunca vai ao celular** | Administração › Parâmetros e `MODELOS_CHAVE` do receptor v6 (mesmo valor) | responsável |

**Por que passa pelo celular ADM:** a plataforma não escreve no Drive; só o celular ADM, pelo receptor. Mesmo caminho do cadastro.

**Qual token cada celular usa:** o celular que já tem link e token próprios (QR privado ou digitado) mantém o dele e **não** adota o da página. Se o `TOKEN` do Apps Script mudou depois disso, esse celular fica com o token velho: backup e mapa falham com "o receptor não aceitou o token".

**Testar conexão** (Dados e envio › Configurar backup) mostra uma linha para cada item: receptor, token, planta, pontos. Foi feito para achar o que falta sem adivinhar.

**Mensagens do 📍:**
- "Os pontos do mapa ainda não chegaram": o ADM ainda não enviou e publicou o mapa.
- "Sem a planta: o receptor não aceitou o token": digite o `TOKEN` atual em Configurar backup.
- "Sem a planta: planta_baixa.svg não está na pasta Gestao": nome exato e subpasta `Gestao` dentro da pasta do receptor.
- "Sem a planta: sem internet / sem conexão com o receptor": abra o app com sinal.

## Mapa da linha (Linha 2.30.0 · plataforma 3.2.93, 16/12/2026)

- **Linha 360° › Configuração › Enviar mapa ao celular** gera o pacote `linha-mapa` (QR ou `mapa-linha.json`). O celular ADM lê em Atualizar cadastro ou dia; Atualizar publica `Gestao/mapa.json`; os outros celulares baixam sozinhos.
- **Planta:** coloque `planta_baixa.svg` (o mesmo `IMAGENS/PLANTA_BAIXA.SVG`) na pasta `Gestao/` do Drive. O Linha baixa uma vez e confere a data a cada 15 min.
- **Manutenção:** **+ Novo** e **adicionar linha da Rotina** abrem o mapa: toque onde está, confira o ponto e o equipamento, Confirmar (ou Pular). **📍** no atendimento e na linha da Rotina muda o local; na Rotina, "o que fez" fica na linha.
- **Sem mapa ou planta** nada bloqueia: o app segue como antes. Desde a 2.30.2 o 📍 diz o motivo (ver o guia acima).
- **Conferir no celular:** atualizar a página (2.30.0), tocar em + Novo, tocar no mapa, Confirmar.
- **Na plataforma (3.2.94):** o local de cada atendimento e da Rotina chega pelo envio normal, o Equipamentos guarda e a Linha 360° mostra a camada **Atendimentos** (bolhas por local; sem local conta à parte).

## Marcas na foto (Linha 2.29.0 · plataforma 3.2.92, 16/12/2026)

- **✏️ Marcar** (Manutenção): na foto aberta, seta, círculo, retângulo e Nº com o dedo; cor padrão = tipo do atendimento (🔴 Emergência, 🟠 Corretiva, 🔵 Preventiva, 🟢 Melhoria; preto e branco só informam). Concluir grava as marcas; trocar a foto as apaga.
- **Saem no PDF, na impressão e no pacote** da plataforma (`fotos[].marcas`). Mesma paleta do Linha 360° › Formulários.
- **Código compartilhado:** o bloco `comum/marcas` entra no lançador (marcador `/*MARCAS*/`) por `celular-site.mjs` e pela Administração (Gerar Linha). Módulo avulso sem ele não mostra o botão.
- **Envio ao Drive:** técnico renomeado leva o arquivo para a pasta nova (o antigo vai para o lixo, receptor v4); item recusado não trava os outros; 3 recusas seguidas ou token recusado encerram a rodada.
- **Conferir no celular:** atualizar a página, ver 2.29.0, abrir foto › ✏️ Marcar, desenhar uma seta, Concluir, gerar o PDF.

## Fluxo da Manutenção: na máquina × fora da máquina (Linha 2.33.0 · plataforma 3.2.102, 17/12/2026)

- **Tela inicial:** 🔧 Atendimento na máquina e 🧰 Atividade fora da máquina; 📋 Rotina do dia continua como resumo do dia.
- **Atendimento › Porte:** ⚡ **Rápido** (reset, ajuste, orientação; minutos): pede só equipamento, início, duração (chips de 1 a 30 min ou digitar, mínimo 1 min), parada e "o que foi feito"; fica completo sem modo de falha, causa, peças e situação (sempre concluído). 🛠 **Com intervenção:** o formulário de sempre. "Virou intervenção" = tocar de volta no porte.
- **Rápido vai à plataforma, sem OS** (Linha 2.34.0 · plataforma 3.2.103, decisão do responsável, 17/12/2026): segue no arquivo, no QR e no backup como `manutencao` com `porte:'rapido'` (sem modo de falha, causa, peças nem OSM); não gera PDF. Em Equipamentos › Caixa do celular a seção **Atendimentos rápidos** grava em `rapidos` (bloco aditivo da base; `schemaVersion` não muda); não cria OS e não entra no OEE; regravar o mesmo id troca o registro; equipamento fora do cadastro espera a validação do ADM. Aba Rotinas do dia: cartão com visitas e minutos por equipamento e técnico. Teste: `equip-rapido`.
- **Atividade fora da máquina:** linha da Rotina sem equipamento, com categoria (`cat`: oficina, limpeza, treino, almox, suporte, outros; lista em `CFG.foraCats` quando o cadastro trouxer), **horário de início obrigatório**, minutos e texto opcional (`txt`). Na plataforma segue como tipo "outros", sem equipamento (o pacote só ganha `cat` e `ini` nessas linhas). Desde a 2.42.0 a Rotina registra só fora da máquina (ver abaixo).
- **Conflito de horário:** atividade nova pergunta antes se a janela bate com atendimento ou outra atividade do dia; atendimento salvo avisa. O tempo do dia mostra 🧰 Fora na barra e na legenda. Teste: `man-fluxo`.

## Ordens abertas (Linha 2.32.0 · plataforma 3.2.101, 17/12/2026)

- **Aberta** = atendimento pendente ou em andamento (tem início e não tem fim) e turno de Operação não fechado. **Atrasada** = aberta de um dia para o outro ou há mais de 12 h.
- **Técnico/operador:** o lançador mostra "N para fechar · M atrasados" na Manutenção e "Turno aberto de ontem · feche" na Operação; o cartão de pendências da Manutenção inclui o atendimento em andamento (botão Completar) com a idade em horas ou dias; o ícone do app leva o total (`setAppBadge`, atualiza quando o lançador aparece).
- **ADM (Indicadores):** cartão "Atendimentos abertos" (vermelho se há atrasado) sobre os dias guardados; ao tocar, lista por técnico/operador com a idade e abre a ficha. Atualiza com a Equipe (a cada 2 min com a tela aberta). Testes: `gestao-abertas`, `linha-abertas`.
- **Situação na ficha (Linha 2.34.1, 17/12/2026):** item incompleto (`_andamento`) mostra "Em andamento · ainda não completado no celular" na Equipe da Manutenção e nos Indicadores, em vez do valor escolhido no formulário ("concluida"). Testes: `man-equipe` (Q4), `gestao-andamento`.
- **Push com o app fechado:** não incluído (exige servidor de notificações); o aviso aparece ao abrir o app.

## PDF do atendimento na ficha da Equipe (Linha 2.31.0 · plataforma 3.2.100 · receptor v5, 17/12/2026)

- **Botão PDF** na ficha (Indicadores › Equipe › toque na atividade): atendimento, e rotina do técnico. Busca no Drive o PDF que o celular do técnico já manda (`Técnicos/<ID> <nome>/`), mostra o tamanho e oferece **Compartilhar** (menu do celular: WhatsApp, e-mail, outro celular) e **Abrir / baixar**. Sem compartilhar com arquivo no aparelho, baixa.
- **Como acha o arquivo:** atendimento com OS: `AT-<id em hexa>` no nome; chamado sem OS: data + `CHAMADO-<6 últimos do id>`; rotina: `DATA_ROTINA.pdf`.
- **Receptor v5 (passo do responsável):** colar `CELULAR/receptor-drive.gs` no Apps Script e editar a implantação existente (Nova versão). O token de leitura passa a listar e ler só `.pdf` dentro de `Técnicos/<pessoa>` (não lista as pessoas, não lê JSON de item, Operação nem a raiz). Receptor antigo: o botão avisa para atualizar.
- **Limites:** só vale o que o celular do técnico já enviou (atendimento completo dos últimos 7 dias, com internet). PDF que ainda não chegou: aviso, dá para tentar de novo. Teste: `gestao-pdf` (+ `receptor-drive.test`).

## Envio na hora e Equipe (Linha 2.28.0 · plataforma 3.2.91 · receptor v4, 15/12/2026)

- **Envio na hora:** cada atendimento, rotina (com atividade) e turno dos últimos 7 dias vai para a pasta da pessoa no Drive, 3 s depois da última gravação: `Técnicos/<ID> <nome>/item-mm-<id>.json`, `item-rt-<id>.json` e `Operação/<ID> <nome>/item-mt-<id>.json`. Nome fixo pelo ID: editar substitui, não duplica. Incompleto e turno aberto também vão (`item.completo:false`, "em andamento"). Conteúdo igual não sai de novo. Sem sinal: sai quando o sinal volta. Apagado no celular: sai do resumo e o arquivo vai para o lixo. Substitui o `ordem-*.json` (os antigos ficam). Backup de 30 min e PDFs continuam.
- **Resumo da equipe (receptor v4):** o receptor junta cada item em `Gestao/equipe/<dia>.json` e `Gestao/equipe/indice.json` (rev de cada dia). Edição mais antiga que a guardada não sobrescreve; dia trocado tira o item do dia antigo; o índice guarda 60 dias. `TOKEN_LEITURA` lê também `Gestao/equipe`.
- **Leitura:** Indicadores, Passagem de turno, 👥 Equipe e ADM baixam o índice e só os dias que mudaram: ao abrir, a cada 15 min com o app aberto e em Atualizar. Sozinho, só se o perfil de quem usa o celular hoje mostra os Indicadores ou a Manutenção (01/01/2027); perfil só com o Cadastro baixa o índice e o mapa. Técnico (Manutenção) também lê sozinho. O celular que só usa a Operação lê sozinho só os turnos, para o recado do turno anterior (docs/FUNCIONALIDADES.md › EQUIPE-NA-OPERACAO).
- **Tempo de ponta a ponta:** Salvar → ~5–15 s no Drive → até 15 min nos outros celulares (na hora, com Atualizar).
- **ADM:** com o resumo, não junta mais os backups (ficam como recuperação) e publica os dias só com os números da plataforma. Arquivo para a plataforma: só os completos; os em andamento ficam de fora e aparecem contados.
- **👥 Equipe (Manutenção):** botão na tela inicial; o dia (◀ ▶, hoje por padrão) com atendimentos dos colegas (em andamento primeiro), rotinas e turnos da Operação; os do próprio técnico ficam de fora pelo ID; toque abre a ficha só leitura.
- **Passo do responsável:** Apps Script › colar o `CELULAR/receptor-drive.gs` v4 › Implantar › Gerenciar implantações › editar a implantação **existente** › Nova versão (o link não muda). Sem a v4, tudo funciona como na 2.27.0 (o ADM junta os backups).

## Modelos assinados pela plataforma (receptor v6, 21/12/2026; REP-09)

Decisão do responsável: "Token só da plataforma". Antes, qualquer celular com o token de gravação podia gravar um `Gestao/modelos.json` falso (o checklist oficial que todos baixam).
- **Como funciona:** a plataforma assina o pacote `linha-modelos` (campo `assinatura`: HMAC-SHA256 em hexadecimal, com a **Chave dos modelos**, sobre o JSON canônico do pacote sem esse campo: chaves em ordem, sem espaços). O celular ADM guarda e repassa a assinatura junto do `modelos.json`, sem conhecer a chave. O receptor v6 com `MODELOS_CHAVE` confere antes de gravar.
- **Receptor v6 recusa** (com `MODELOS_CHAVE`): sem assinatura ("modelos.json sem assinatura da plataforma"), assinatura que não confere ou conteúdo alterado ("assinatura dos modelos não confere"), rev mais antiga que a publicada (só compara com um `modelos.json` publicado que também confere com a chave: arquivo antigo sem assinatura ou forjado é ignorado e sobrescrito), conteúdo que não é texto, PDF, apagar e `MODELOS_CHAVE` com menos de 16 caracteres. Sem `MODELOS_CHAVE`, grava como a v5. Os outros arquivos (backup, itens, PDFs, índice, propostas em `Checklist/`) não mudam. O GET anuncia `mdAssinado: true` e `mdChave` (se há chave; o valor nunca sai).
- **No celular ADM:** pacote recusado sai da fila (não tenta de novo), o resto da publicação continua e Checklist e formulários mostra "O Drive recusou os modelos v<n> (…)". Resolve com um pacote novo da plataforma, gerado com a chave.
- **Na plataforma:** Linha 360° › Enviar modelos ao celular diz "Assinado com a chave dos modelos" ou avisa "Sem chave dos modelos: o receptor v6 com chave recusará este pacote". A chave fica em `parametros.chaveModelos` do cadastro (campo de senha; depois de salva não volta para a tela: vazio = manter, "remover a chave" apaga; a auditoria registra "(oculto)").
- **Passo do responsável (nesta ordem):**
  1. Atualize o Linha.html do **celular ADM** (Administração › Gerar Linha.html). O Linha anterior não sabe tirar da fila o pacote recusado e repetiria o erro a cada Atualizar.
  2. Plataforma: Administração › Parâmetros › Parâmetros gerais › **Chave dos modelos** › **Gerar chave** (ou 16 caracteres ou mais, sem espaço), copie o valor e Salvar parâmetros gerais. Guarde fora do celular: depois de salva ela não aparece mais.
  3. Linha 360° › Configuração › **Enviar modelos ao celular** e confira "Assinado"; o celular ADM recebe (Atualizar cadastro ou dia) e publica em Atualizar.
  4. Apps Script: cole `receptor-drive.gs` (v6) e edite a implantação **existente** (Nova versão; o link não muda). Em Propriedades do script, crie `MODELOS_CHAVE` com o **mesmo** valor. Testar conexão no celular deve mostrar o receptor v6.
  5. Trocar a chave: troque nos dois lugares e reenvie os modelos. Pacote assinado com a chave antiga passa a ser recusado.
  6. Base nova ou restaurada com versão (rev) do catálogo menor que a publicada: o receptor recusa "mais antigo que o publicado". Apague `Gestao/modelos.json` no Drive e publique de novo.
- **Limites:** a chave fica no `vacutainer-cadastros.json`, legível por quem abre a pasta da plataforma. O receptor confere a origem, não a aprovação: um pacote antigo assinado só não passa se a rev for menor que a publicada. Qualquer usuário da plataforma com acesso à Linha 360° gera o pacote assinado. O celular refaz o pacote por lista de campos (`normalizar`): campo novo no pacote da plataforma precisa entrar nessa lista, senão a assinatura deixa de conferir. Testes: `receptor-drive.test` (v6) e `modelos-assinatura`.

## Consultoria de QA, rodada 3 (21/12/2026)

- **Transmissão (CEL-04):** pacote de colega com turno ou atendimento fora do formato é recusado inteiro ("Nada foi recebido"). A regra do turno é a da importação do Operação (trecho `TURNO_VALIDO`), mais o fechamento com data. Se faltar memória ao receber, a tela "Recebido em parte" lista o que ficou e o que não ficou. A abertura da Operação mostra o recado do turno anterior. Regras e testes: docs/FUNCIONALIDADES.md › RECADO.
- **Relógio (CEL-05):** com a data do celular antes da data do cadastro recebido, o início do Operação avisa para conferir data e hora. Não bloqueia. O fuso do aparelho ainda não é conferido (o cadastro não leva o fuso ao celular).
- **Indicadores (CEL-06):** o cabeçalho mostra "gerado dd/mm hh:mm" (data do pacote da plataforma) e "Atualizado" (recebimento). Dados de mais de 2 dias ganham faixa âmbar. OS, ações, Waste e plano dizem a data da situação.
- **Equipe:** no dia de hoje, o que começou ontem e ainda está em andamento aparece também, em "Em andamento desde ontem" ("em andamento desde dd/mm hh:mm"). Continua no dia em que começou e não entra em contagem.
- **Teclado (CEL-07):** na Manutenção, o campo em foco fica entre a barra do Linha e a barra de baixo.
- **Voltar (CEL-08):** no menu, o Voltar do Android fecha Dados e envio, o backup e as telas de Receber, Transmissão, Enviar e Dia (desliga a câmera) em vez de sair do app.
- **Armazenamento (CEL-10):** o primeiro turno gravado e o menu com dados pedem armazenamento persistente ao navegador (uma vez).
- **Datas (CEL-11):** carimbos UTC aparecem na data local (às 22:30 não vira o dia seguinte).
- **Ícones (CEL-09):** ⌂ só leva ao menu do Linha (o "Trocar de módulo" do Operação também usa ⌂); o Início dos módulos tem ícone próprio; Manutenção e Atender com chave de boca desenhada; ⚙ só para ajustes; ⇄ só Transmissão.
- **Tema (CEL-14):** uma escolha só para o Linha inteiro (`linha.tema`). A escolha antiga (`mt.tema`, depois `mm.tema`) vale até a primeira troca.
- **Receptor (CEL-15):** a recusa por token também lembra o receptor sem pasta configurada (PASTA_ID). Com `erro:'config'` (sem PASTA_ID ou, no receptor v7, com a pasta dele na lixeira), o app guarda tudo na fila e diz: "sem a pasta configurada (PASTA_ID) ou a pasta está na lixeira do Drive: restaure antes de criar outra".
- **PDF da Manutenção:** OS da plataforma sem "OS-OS-" no nome nem "OS OS-" no texto; equipamento longo é cortado antes do nº da OS (ANX-13). PDF de vários atendimentos do mesmo técnico vai para `Técnicos/<ID> <nome>`; técnicos diferentes, para a pasta de quem gerou (ANX-06). Na ficha da Equipe abre o PDF mais recente do atendimento (ANX-06). Título "Fotos" sempre junto da 1ª linha de fotos (ANX-11).
- **Prévia e impressão (ANX-07):** palavra longa quebra; foto inteira (sem corte); quebras de linha de Sintoma, Causa, Ação e Observação ficam; na impressão, 3 fotos por linha (45 mm).
- **Fotos (ANX-08, ANX-14):** PNG transparente fica com fundo branco. Foto que não abre mostra o nome do arquivo e o motivo (HEIC: escolher JPG na câmera).
- Teste: `testes/plataforma/consultoria-qa-r3-cel.cjs`.

## Consultoria de QA e decisões de 21/12 (Linha 2.41.0 · plataforma 3.2.128, 21/12/2026)

- **Drive (rodada 2):** mapa do Drive conferido antes de usar (CEL-01); lista ilegível não apaga nada no Drive (CEL-02); scrap "Por máquina" vazio = não informado (CEL-03).
- **Anexos da Manutenção:** atendimento sem as fotos neste aparelho não gera nem envia PDF (ANX-01); PNG com as marcas (ANX-02); símbolos legíveis no PDF (ANX-03); "Foto não encontrada neste celular" (ANX-04).
- **PDF da Manutenção (ANX-09):** marca, "Gerado em", duração num formato só e campo de aceite. **Fotos na OS (ANX-05):** o pacote leva o nome do PDF (`arq`).
- **Modelos assinados:** o celular guarda e repassa a assinatura da plataforma; pacote recusado pelo receptor v6 sai da fila (ver Modelos assinados pela plataforma).
- Atualize o Linha.html de todos os celulares, **primeiro o do ADM**. O rodapé mostra "Linha no celular 2.41.0".

## Toque e orientação (Linha 2.40.9 · plataforma 3.2.125, 20/12/2026)

- **Histórico abaixo de 360 px:** o Meu mês mostra a semana (domingo a sábado). Os dias passam de 50 para 64 px de altura; a largura continua a das 7 colunas. ‹ › andam por semana; **Ver o mês inteiro** troca para o mês e **Ver só a semana** volta. De 360 px para cima, nada muda.
- **Vazio que orienta:** sem turno fechado na semana ou no mês, aparece "Feche o turno em Meu turno e ele aparece aqui", com o botão **Ir para Meu turno**.
- **Campos de 56 px** no Operação e na Manutenção (eram 48). A grade hora a hora mantém a altura compacta.
- Números do calendário alinhados (tabular). Teste `linha-toque`.

## Cor e estado (Linha 2.40.8 · plataforma 3.2.124, 20/12/2026)

- **Menu:** o estado pendente de cada módulo vem com ponto e cor. Âmbar = pendente (turno aberto, atendimentos para fechar); vermelho = atrasado ou de ontem ("feche"); verde = Indicadores e Checklist com dados. Sem pendência, fica a descrição do módulo.
- **Manutenção:** botão principal azul, como no Operação. O âmbar (`--man`, igual a `--warn`) fica para atenção e para a faixa do módulo. Botões do início sem emoji. "Nenhum atendimento ainda" diz o que tocar. Sem Drive, "Últimos atendimentos da equipe" tem **Abrir Indicadores** (`VAC_LINHA.ir('ges')`).
- **Indicadores e Checklist** seguem o tema do Linha (Automático, Claro, Escuro; a mesma escolha do Operação). Sai o "Trocar de módulo": o ⌂ da barra faz isso.
- Só visual: números e gravação não mudam. Teste `linha-cor-estado`.

## Barra única e grade compacta (Linha 2.40.7 · plataforma 3.2.123, 20/12/2026)

- **Uma barra só no Operação:** dentro do Linha, a barra azul leva Voltar, ⌂ (Home, só ícone), o nome da tela com o subtítulo (ex.: Meu turno / 1º Turno · 18/12/2026) e o ⚙. O cabeçalho do módulo some. O tema fica em ⚙ › Configuração › Aparência.
- Como funciona: o módulo marca o cabeçalho com `data-barra` e o ⚙ com `data-barra-cfg`; o lançador copia título, subtítulo e link para a barra. Módulo sem a marca (Manutenção, Indicadores, Checklist) fica como antes.
- **Grade hora a hora compacta** abaixo de 400 px: cada hora com cerca de 56 px (eram 83). Cabem 7 horas inteiras a 320, 360 e 412 × 740 (eram 5).
- **Acumulado numa linha fixa** no topo da grade, abaixo de 400 px: o mesmo número e a mesma cor do acumulado da última hora lançada, e acompanha a digitação. De 400 px para cima continua a coluna ACUM.
- Só visual: números, gravação e cálculo não mudam. Teste `linha-barra-unica`.

## Outro turno e ajustes visuais (Linha 2.40.5 · plataforma 3.2.121, 19/12/2026; auditoria M3, B1–B8)

- **Lançar outro turno** (Início e tela "Qual turno?"): hoje (só os turnos que já começaram) e os 7 dias anteriores. Aberto: continua. Fechado: abre a folha (Reabrir para corrigir). Sem duplicar.
- **Turno extra:** dia sem jornada (domingo, feriado) oferece os turnos do cadastro, com confirmação. O turno sai marcado `extra:true`, com só o próprio horário (não pede produção de outros turnos do dia). Na plataforma, o dia precisa ter esse turno para importar.
- **Menu do Linha** segue o tema do Operação (Automático, Claro, Escuro).
- **Um Voltar só:** dentro do Linha, o "‹" do cabeçalho dos módulos sai (fica o Voltar da barra do Linha). Início do Operação sem Histórico e Gel repetidos (estão na barra de baixo).
- **Calendário do Histórico** mais largo a 320 px; **passos da Manutenção** alinhados; **botão de tema** com ícone desenhado.
- **Receber por QR** (Indicadores, Checklist) não apaga o módulo lembrado.
- Testes `linha-turno-extra` e `linha-visual`.

## Página pública sem chave (entrega 9, 01/01/2027; plataforma 4.0.33, Linha 3.7.0)

- **A página leva só o endereço do receptor** (`LINHA_DRIVE_URL`), que o convite usa. Sem ele, a página sai e o convite não funciona. Link com `?` ou fora de `script.google.com`: o build falha.
- `LINHA_DRIVE_TOKEN` e `LINHA_DRIVE_TOKEN_LEITURA`, se vierem, são ignorados, e o log avisa sem mostrar o valor.
- **Celular novo** não lê mais Indicadores sem convite. O que já tinha a leitura guardada continua até a troca do `TOKEN_LEITURA`.

## Drive padrão só de leitura (Linha 2.40.4 · plataforma 3.2.120, 19/12/2026; auditoria A5)

> Substituído pela seção acima: o token de leitura também saiu da página.

- **A página publicada não leva mais o token de gravação.** Só o link do receptor e o token de leitura (Indicadores, Equipe, Passagem de turno).
- **Backup e envio na hora:** só com o token de gravação recebido pelo **QR privado** (código do Drive) ou digitado em Dados e envio › Configurar backup.
- **Celular que adotou o token da página antiga:** o token sai do aparelho ao abrir a 2.40.4; link e leitura ficam. O backup mostra "Backup desligado" até o QR privado. Nada se perde: os itens ficam no celular e saem quando o token voltar.
- **Celular novo:** lê os Indicadores pelo padrão (`linha.gestao.cfg`, `origem:'pagina'`), sem ligar backup. Com o QR privado, o backup manda.
- **Segredos do repositório:** `LINHA_DRIVE_URL` e `LINHA_DRIVE_TOKEN_LEITURA` vão juntos (só um deles: o build falha). `LINHA_DRIVE_TOKEN` não é mais usado; se vier, é ignorado e o log avisa. Pode apagar esse segredo.
- **Passo do responsável (obrigatório):** o token antigo ficou público. No Apps Script, troque `TOKEN` (gravação), implante nova versão e reenvie o QR privado aos celulares que fazem backup. `TOKEN_LEITURA` continua na página; troque também se quiser tirar a leitura de quem já teve o link.

## Drive automático e Indicadores (Linha 2.27.0 · plataforma 3.2.90, 15/12/2026)

> Substituído em parte pela 2.40.4 (acima): a página não traz mais o token de gravação.

- **Sem configuração inicial:** a página publicada (`github.io`) já traz o link do receptor, o token de gravação e o de leitura. O celular que abre o app sem Drive configurado adota esse padrão sozinho: backup automático e PDFs ligados. Vale para Android e iPhone.
- **De onde vem:** 3 segredos do repositório (GitHub › Settings › Secrets and variables › Actions › New repository secret): `LINHA_DRIVE_URL`, `LINHA_DRIVE_TOKEN` e `LINHA_DRIVE_TOKEN_LEITURA`, com os mesmos valores do Apps Script. O workflow `app-linha.yml` repassa ao `scripts/celular-site.mjs`. Sem os 3, a página sai sem padrão; com só 1 ou 2, o build falha. O token nunca entra no Git, mas fica visível na página publicada (uso interno nesta rodada).
- **Não troca o que já existe:** celular com link e token próprios (ex.: ADM pelo QR) fica como está; só o token de leitura vazio é completado quando o link é o mesmo. Configurar › Desligar fica desligado (o padrão não religa).
- **Linha.html da Administração** e `celular-site.mjs --arquivo` não recebem o padrão.
- **Backup automático a cada 30 min** com o app aberto (antes 6 h). Falha espera 15 min.
- **Gestão agora se chama Indicadores** (só o texto; pasta `Gestao`, id `ges` e chaves `linha.gestao.*` iguais).
- **Quando o padrão sair da página** (próxima rodada, links por WhatsApp): troque `TOKEN` e `TOKEN_LEITURA` no Apps Script e reenvie a configuração aos celulares.

## Gestão (Linha 2.15.0 · plataforma 3.2.78, 14/12/2026)

3º botão do Linha, **só leitura**, sempre ligado (não depende do cadastro). Resumo da fábrica por dia. Projeto: `docs/superpowers/specs/2026-12-14-linha-gestao-design.md`.

**Fluxo**
1. Plataforma › Administração › Apps de celular › **Enviar a gestão ao celular (QR)**: últimos 7 dias até ontem (OEE, produção boa × meta, scrap, paradas, por turno, lotes e trocas) + retrato de hoje (Waste do mês, gel, OS, ações, plano, lotes de hoje). No QR, os lotes vão só de hoje e de ontem; o arquivo leva os de todos os dias. Só números já publicados; ausência = `null`, nunca zero.
2. Celular ADM lê o QR (Dados e envio › Atualizar cadastro ou dia). Pacote mais antigo que o do aparelho é recusado.
3. Técnicos e operadores já mandam o backup ao Drive (automático, 6 h).
4. Celular ADM (Gestão › Drive › **Entrar como ADM** com o próprio ID; só quem é ADMIN ativo na plataforma, lista `meta.adms` do cadastro, e com o token de gravação do QR privado; tirado de ADMIN, perde o ADM no próximo cadastro): lê os `backup-linha-*.json` da raiz, junta por ID (vale o `editadoEm` mais novo) e publica `Gestao/AAAA-MM-DD.json` + `Gestao/indice.json`. Só regrava o dia que mudou. Dias atrasados (ex.: 3 dias sem publicar) saem juntos.
5. Todo Linha com link + token baixa só os dias novos: ao abrir, a cada 1 h e em **Atualizar agora**. O automático só roda no ADM e em quem usa a Gestão (já abriu o módulo ou configurou o Drive dela); celular só com backup não consulta o Drive. Guarda 90 dias (IndexedDB `linha-gestao`).

**Tela:** Resumo em 4 blocos: **Produção** (OEE, Produção boa, Plano do mês, Lotes e trocas), **Perdas** (Paradas, Scrap = scrap ÷ (boa + scrap), Waste do mês), **Gel** (estoque disponível) e **Pendências** (OS, Ações, Atendimentos abertos). ◀ dia ▶. Todo cartão abre o detalhe (IND-BLOCOS e LOTES-CELULAR em docs/FUNCIONALIDADES.md). Cor só com meta: OEE e Produção boa pela faixa da Administração, Waste verde ou vermelho; sem dado = "—". Aba **Equipe**: turnos, atendimentos e rotinas do dia de todos (só leitura).

**Consulta (Linha 2.20.0 · plataforma 3.2.83):** todo lançamento abre a **ficha completa**, só leitura. Turno: operador com ID, ordem, lote, hora a hora, paradas (máquina, motivo, obs.), scrap por máquina, observação. Atendimento: técnico com ID, tipo, situação, início/fim/duração, OSM, linha parou, modo de falha, sintoma, causa, ação, peças, pendência, observações, nº de fotos. Rotina: atividades e minutos. Paradas e OS abrem a lista do dia; cada item abre a ficha por cima. Aba **Histórico**: 7/30/90 dias (padrão 30), Tudo/Turnos/Atendimentos/Rotinas e busca (pessoa, ID, máquina, motivo, OSM), agrupado por dia. O Voltar do Android fecha a camada de cima primeiro. Teste `gestao-consulta`.

**Passagem de turno na Manutenção (Linha 2.21.0 · plataforma 3.2.84):** na tela inicial, cartão com o que o outro turno fez nas últimas 24 h, com os dias da Gestão (Drive): atendimentos dos colegas (pendente primeiro), rotinas e os 2 últimos turnos da Operação (produção, paradas). Os do próprio técnico ficam de fora pelo ID. Toque abre a ficha; Voltar fecha. Sem dados da Gestão, o cartão diz como ligar o Drive. Teste `man-passagem`.

**Ajustes do ADM (Linha 2.22.0 · plataforma 3.2.85; exceção liberada pelo responsável):** no celular ADM, Gestão › Drive › **Equipamento provisório** (nome obrigatório, sem repetir) e, na ficha do atendimento, **Corrigir (ADM)** (equipamento, tipo, modo de falha, causa, ação, OSM, observações). O original nunca muda: a correção fica por cima, com "antes:", ID de quem corrigiu e hora. No Atualizar, vai a todos em `Gestao/ajustes.json`; entre ADMs vale a entrada mais nova. A Manutenção mostra o provisório na lista ("(provisório)"); o atendimento sai no pacote com `eq` vazio e `eqNovo {nome, onde, prov}`, e o ADM valida na plataforma (fluxo de equipamento fora do cadastro). Só o ADM altera. Teste `gestao-ajustes`.

**Arquivo do ADM para a plataforma (Linha 2.23.0 · plataforma 3.2.86):** a plataforma não sobe nada para a nuvem. No celular ADM, Gestão › Drive › **Baixar arquivo para a plataforma** (7, 30 ou 90 dias): um `linha-consolidado-<linha>-<data>.json` no formato de "Enviar para a plataforma" (`linha-plataforma`) com turnos, atendimentos e rotinas de todos, sem campos internos do celular. Correções do ADM vão aplicadas, com o original em `ajusteADM.antes`; provisório vai como `eqNovo`; modo de falha corrigido vai sem código (`mf` vazio) para validar. Na plataforma: Importações › 07 (caixa de entrada; a gravação continua nas páginas donas). A volta (plataforma → celulares) segue pelo QR **Enviar a gestão ao celular**. Teste `gestao-arquivo`.

**Tokens**
- Gravação (`TOKEN`): só no celular que faz backup; vem no QR privado. Também lê.
- Leitura (`TOKEN_LEITURA`): para quem só vê a Gestão; o receptor deixa ler só a pasta `Gestao`. Na plataforma: Configurar backup › **Token de leitura (Gestão)**; vai no QR privado. No celular: Gestão › Drive.
- Nunca em QR comum, HTML ou JSON aberto.

**Para ligar (responsável)**
1. Apps Script: substitua o código por `receptor-drive.gs` (v3) e **atualize a implantação** existente.
2. Propriedades do script: crie `TOKEN_LEITURA` com um valor novo.
3. Plataforma: informe o token de leitura em Configurar backup e reenvie o QR privado.
4. No seu celular: receba o cadastro e o QR privado; depois Gestão › Drive › digite seu ID › **Entrar como ADM** (Linha 2.16.0 · plataforma 3.2.79). Sem senha fixa: a página é pública.

Testes: `gestao-pacote`, `gestao-base`, `gestao-drive`, `gestao-tela`, `gestao-lotes`, `gestao-adm`, `receptor-drive.test.mjs`.

## Layout final (Linha 2.14.0 · plataforma 3.2.76, 14/12/2026)

Escolha do responsável na prancha de telas (13 e 14/12/2026). Layout não muda fórmula nem número; o único campo novo é `ini` na linha da Rotina (autorizado).

- **Menu.** Estrutura B no visual claro A: cabeçalho azul-marinho com linha âmbar; botão de cada módulo com o próximo passo ("Turno aberto · 2 de 8 horas", "2 pendências").
- **Operação.** Hora pintada só de verde (no plano ou acima) ou vermelho (abaixo); sem amarelo no app, menos nos Indicadores (COR-CELULAR) e na bolinha do OEE da mensagem de WhatsApp (COR-WHATSAPP), que seguem a faixa da Administração. Abaixo da grade, Resumo do turno (paradas, scrap, gel, foto). Histórico: Meu mês (calendário verde/vermelho por dia; toque filtra o dia) → produção por dia com linha de 100% e os números do período (aderência = soma produzida ÷ soma planejada) → Minhas paradas por motivo → turnos.
- **Manutenção · tempo do dia.** Linhas da Rotina + atendimentos do dia do mesmo técnico, contra 8h. Atendimento ligado a uma linha (atId) conta uma vez, pela linha. Cartão no Início.
- **Rotina.** Tipos pintados; "Começou às" sugere o fim do último bloco (vazio hoje = agora menos o tempo) e grava `ini` (HH:MM) na linha; agenda em ordem com "Livre" entre blocos (toque sugere início e minutos); lista "Sem horário". O pacote para a plataforma não leva `ini`.
- **Histórico (Manutenção).** Resumo (7 dias, 30 dias, mês: atendimentos, horas, pendentes, horas por tipo, tempo por dia, equipamentos) e Calendário (coluna empilhada por tipo; filtro deixa em cinza o dia trabalhado sem o tipo; toque no dia mostra o que foi feito e o total). Só deste celular. Teste `man-dia`.
- **Atendimento.** Cartões de tipo e de condição sempre na cor; o marcado ganha ✓ e contorno.

## Fase 2 da usabilidade (Linha 2.13.0 · plataforma 3.2.75, 14/12/2026)

Pedido do responsável (13/12/2026). Os avisos só avisam: não bloqueiam, não mudam número, fórmula nem formato de dado.

- **Hora fora do padrão (Operação).** Logo abaixo da hora: "Confere? 85 = 152% do plano." quando passa do limite (padrão 150% do plano da hora) e "Hora zerada sem parada." quando a hora tem 0 com plano e sem parada. Some ao corrigir ou ao lançar a parada.
- **Scrap (Operação).** Aviso no cartão do scrap quando o scrap do turno passa do limite (padrão 2,5%).
- **Limites.** Administração › Apps de celular › Avisos no Meu Turno (`parametros.celular.alertas = {horaPct, scrapPct}`); vazio = padrão. Vão embutidos no MeuTurno.html gerado (`CFG.alertas`).
- **Pendências ao fechar.** Turno: horas sem produção, horas zeradas sem parada, horas acima do limite, scrap e gel. Rotina: atendimentos do dia fora da rotina, linhas sem tempo e total diferente de 8h. Fecha do mesmo jeito; operador e lote continuam obrigatórios, como antes.
- **PDF do resumo da Manutenção com nome curto:** `2026-12-08_MANUT. VACT_5 ATEND.pdf` ("Linha" sai; Vacutainer vira VACT; número da linha vira L3).
- Testes `mt-avisos` e `man-rotina`.

## Fase 1 da usabilidade (Linha, Operação e Manutenção 2.12.0 · plataforma 3.2.74, 13/12/2026)

Pedido do responsável (13/12/2026). Só comportamento e tamanho de toque; nenhuma fórmula, regra ou formato de dado muda.

- **Hora em digitação × gravada (Operação).** A hora que está sendo digitada fica com borda tracejada, a etiqueta "editando" e o acumulado em prévia (itálico, cinza). Depois de gravada, mostra "✓ salvo" por 2 s e o acumulado volta à cor do resultado.
- **Grava sozinho.** A hora é gravada 0,7 s depois da última tecla, sem fechar o teclado. Ao trocar de app, bloquear a tela ou fechar, o que estiver digitado (hora, scrap, gel) é gravado na hora. A barra de baixo mostra "✓ Salvo neste celular às HH:MM", "● Não salvo · digitando" ou "! Não gravou neste celular". Apagar o número continua "não informado", nunca zero.
- **Toque de 48 px.** Botões pequenos, etiquetas, botões de opção, campo e ⏱ da hora, remover parada, links de ação, Retomar, microfone, − e + da Rotina e o botão do aviso passam a ter pelo menos 48 px. A linha da Rotina ficou em duas faixas (nome em cima, − tempo + embaixo).
- Teste `mt-rascunho`.



## Linha 2.11.0 · Plataforma 3.2.73 · 13/12/2026

Para gerar a cópia avulsa sem cadastro, execute `npm run celular:site -- --arquivo`. O resultado fica em `CELULAR/gerado/Linha.html`, pasta ignorada pelo Git (é saída, não fonte). Para publicar a versão instalável, gere o site com `npm run celular:site` e use a pasta `_site`.

### Link e token do Drive

**Atualização.** A 2.11.0 mantém a configuração local e o backup desligado. Antes de instalar, abra a 2.10.1, 2.10.2 ou 2.10.3 no mesmo navegador, perfil e endereço. Confira **Dados e envio › Configurar backup**. Se aparecer “Configuração salva neste aparelho”, o destino foi gravado localmente. A entrega na pasta deve ser conferida à parte. Se faltar espaço, libere espaço sem apagar os dados do Linha e reabra. Um arquivo local em outro caminho pode usar armazenamento separado.

**Instalação nova.** O Drive começa desligado. Para ativar manualmente, abra **Dados e envio › Configurar backup**, informe o link do receptor e o token e salve. Para trocar o link, informe também o token do novo destino.

**QR privado offline.** Em Administração › Apps de celular, salve o link e o token no navegador autorizado e escolha **QR privado com cadastro e Drive**. Anote o código exibido antes do QR e passe-o separadamente ao destinatário. No celular, use **Dados e envio › Atualizar cadastro ou dia**, leia todas as partes, digite o código e confirme a configuração do Drive. Para trocar apenas a configuração e transmitir os registros do período entre celulares, use **Transmissão › Transmitir dados › Gerar QR privado com o Drive**. É possível enviar o Drive mesmo sem registros. No destino use **Receber dados**. Recusar a troca do Drive mantém a configuração anterior e recebe os demais dados.

O QR privado cifra a configuração do Drive com AES-GCM e autentica os dados do pacote. O código aleatório é gerado a cada emissão e a chave é derivada com PBKDF2-SHA-256. O cadastro e os registros permanecem legíveis. Proteja também as fotos e os arquivos. Uma cópia do QR com o código pode ser reutilizada. O QR comum, o HTML e o arquivo JSON de cadastro ou transmissão não incluem a credencial. A configuração local continua acessível a quem tem acesso ao perfil do navegador. Sem Web Crypto, use a opção manual.

**Receptor.** Em Configurações do projeto › Propriedades do script do Google Apps Script, defina PASTA_ID com o identificador da pasta existente (o que vem depois de `/folders/` no endereço dela). Substitua o código pelo receptor-drive.gs. Apague o TOKEN antigo, se houver, e execute **criarToken** no editor: ela sorteia e grava o novo. Atualize a implantação que usa o endereço atual. Desative as implantações anteriores que ainda aceitem o token antigo. Distribua a nova credencial aos aparelhos autorizados. A troca no receptor invalida a credencial antiga mesmo quando salva no aparelho. Confira na pasta um backup e um PDF de teste antes da distribuição geral. Testar conexão só verifica a resposta do receptor.

### Reenvio e histórico

- **Manutenção.** Informe o horário de fim para enviar como concluída. Reenvie a conclusão pela mesma identificação do atendimento. Confira pendências quando a OS já tiver edição local.
- **Operação.** Use a mesma identificação de turno na correção. A plataforma verifica a revisão e a grade. Conflitos pedem conferência individual. Em históricos de versões anteriores sem vínculo com a origem, confira paradas e lançamentos antes de reimportar.
- **Arquivar.** Em Dados e envio › Arquivar histórico ou Administração › Importações › 07, baixe a cópia JSON, selecione o mesmo arquivo para conferência e confirme. Só registros elegíveis com mais de 30 dias saem do navegador. Pendências ficam. No celular, mantenha também os registros com fotos ou pontos vinculados. Guarde o JSON em local protegido para consulta. A cópia de arquivo não substitui o backup do sistema.

## PDF automático no Drive (Linha, Operação e Manutenção 2.9.0 · plataforma 3.2.68, 12/12/2026)

- Sem apertar nada: a Manutenção gera em segundo plano o PDF de cada atendimento **completo** (sem faltas) e de cada **rotina do dia pronta** (fechada ou de dia passado; `2026-12-11_ROTINA.pdf`, também no botão **PDF** da tela da rotina) dos últimos 7 dias, e a Operação o de cada turno **fechado**. O envio requer configuração privada. Vai para `Técnicos/<nome>` ou `Operação/<nome>` com o nome padrão (`2026-12-11_TULLIP-A_OS-123_AT-4131.pdf`, `2026-12-11_TURNO-T1.pdf`).
- Roda 6 s depois de abrir o módulo e 8 s depois de cada gravação, até 3 por rodada, sem aviso na tela. Uma vez por conteúdo (hash em `mm.pdfauto` / `mt.pdfauto`); se mudar, gera de novo com o mesmo nome e o receptor substitui o arquivo.
- Só dentro do Linha, com o backup ligado e "Salvar na pasta do Drive" marcado. Sem sinal ou receptor antigo, o PDF fica na fila do aparelho (lotes de até 25, sem descarte automático por idade ou contagem). Teste: `bk-pdf-auto`. Acima de 50 PDFs ou com PDF de mais de 30 dias, o menu e Dados e envio avisam (2.10.0).

## Backup automático, PDFs e ordens no Drive (Linha, Operação e Manutenção 2.8.0 · plataforma 3.2.67, 11/12/2026)

- **Automático (padrão):** o Linha manda o backup (mesmo pacote de 7 dias) sozinho quando passaram **6 h** do último envio. Confere ao abrir, ao voltar para o app, ao voltar o sinal e a cada 10 min com o app aberto. Sem popup: só um aviso de 4 s. Falha: aviso (no máximo 1 por hora) e nova tentativa depois de 15 min. Desmarcar **Backup automático** em Configurar volta o popup do dia. O botão manual e o histórico completo seguem iguais.
- **PDF:** todo PDF gerado nos módulos (turno, período, OS, resumo de rotina) também vai ao Drive: `DATA_EQUIPAMENTO_OS_AT-ID.pdf` em maiúsculo (ex. `2026-12-11_TULLIP-A_OS-123_AT-4131.pdf`; turno: `2026-12-11_TURNO-T1.pdf`; o mesmo nome vale para o arquivo baixado/compartilhado no celular e para a imagem PNG, função `nomePdfPadrao`) em `Técnicos/<ID> <nome>` (Manutenção; sem ID, `Técnicos/<nome>`) ou `Operação/<nome>`. Fila no aparelho (IndexedDB `linha-bk`, lotes de até 25); sem sinal sai quando voltar. Só funciona dentro do Linha (`window.VAC_LINHA_BK.pdf`).
- **Ordens:** cada atendimento completo vira `ordem-<Técnico>-<dia>-<equip>-<id>.json` (pasta `Técnicos/<nome>`), uma vez e de novo só se o conteúdo mudar (hash em `linha.bk.ordens`).
- Chaves: `linha.backup` (`auto`, `arq`), `linha.bk.auto`, `linha.bk.cap`, `linha.bk.ordens`, `linha.bk.arq`. Teste: `bk-auto`.

## Rotina do dia, Manutenção (Linha, Operação e Manutenção 2.7.0 · plataforma 3.2.65, 11/12/2026)

- **Para quê:** o técnico não consegue abrir uma OS por item num dia corrido. A **Rotina** é o resumo macro do turno: cada linha diz **onde atuou** (equipamento do cadastro ou Geral), o **tipo** (Emergência, Corretiva, Preventiva, Melhoria — os da OSM — e **Outros**: deslocamento, reunião, 5S) e **quanto tempo**. Sem foto, peça, causa ou detalhe.
- **Tela:** botão **📋 Rotina do dia** ao lado de "+ Novo atendimento". Escolha o tipo, o equipamento (recentes, Geral ou a lista) e toque no tempo (15 min a 2 h ou "Outro…"): a linha entra na hora. O botão redondo da linha troca o tipo (muda de cor); − e + mexem de 15 em 15 min; × apaga (Desfazer). **Atendimentos do dia** podem entrar na rotina por "+ Rotina" (tipo, equipamento e duração do atendimento; `atId` liga os dois, sem somar duas vezes: a plataforma soma só as linhas da rotina).
- **Resumo:** total × 8 h do turno (`ROT_TURNO_MIN`), barra e etiquetas por tipo. **Fechar rotina** trava a edição (Reabrir libera). WhatsApp envia o texto do dia. Dá para voltar a dias anteriores pela barra de data (ver Datas).
- **Dados:** `mm.rotinas` (uma por técnico e dia). **Pacote** `rotina` v1 (`MM.pacoteRotina`, no bloco `MANUTENCAO_CONTRATO`): `d`, `tec`, `tecId`, `fechada`, `l` (`eq`, `eqn`, `tipo`, `min`, `atId`; só minutos > 0), `tot`, `cr`, `cadRev`. Vai em `rt` do `linha-plataforma`: no **backup** (7 dias ou completo) e em **Enviar para a plataforma** (marca `enviado`). Só segue rotina **fechada** ou de **dia que já passou**; a aberta de hoje fica de fora e conta como item aberto.
- Teste: `man-rotina`; `bk-celular` cobre o backup e o envio no Linha.
- **Plataforma (3.2.66):** Importações › 07 recebe `rt`; Equipamentos grava em `rotinas` e mostra a aba **Rotinas do dia** (ver ROT-01 em docs/FUNCIONALIDADES.md). Teste: `equip-rotina`.

## Menu em uma tela e backup de 7 dias (Linha, Operação e Manutenção 2.6.0 · plataforma 3.2.64, 11/12/2026)

- **Menu do Linha sem rolagem (360×640):** Operação e Manutenção lado a lado, **Dia** (quando há) e um botão **Dados e envio** com bolinha do que está pendente (itens a enviar + backup do dia por fazer). A folha **Dados e envio** reúne: Enviar para a plataforma, Enviar backup, Transmissão, Atualizar cadastro ou dia, **Backup do histórico completo** e Configurar backup. Mesmos ids (`#envp`, `#bkEnv`, `#tx`, `#atu`, `#bkTudo`, `#bkCfg`), agora dentro da folha (abre em `#dados`).
- **Backup:** o padrão passou de 3 para **7 dias** (hoje e os 6 anteriores). **Histórico completo** (a pedido): pede confirmação, manda tudo o que está no celular (turnos fechados e atendimentos completos) e o arquivo termina em `-completo.json` (`backup.completo: true`, id do pacote com `-completo`). Não adia o backup diário e conta como enviado do dia. A plataforma importa igual ao backup normal (mesmo ID e mesmo conteúdo = igual). Nos apps avulsos o cartão de backup ganhou o botão **Histórico**.
- **Operação:** Histórico, Gel e Trocar de módulo numa linha só; rodapé curto. **Manutenção:** pendências viram uma linha (toque para abrir) e a lista mostra os **3 últimos** atendimentos com **Ver todos**.
- Testes: `bk-celular` (7 dias, completo, menu e folha sem rolagem, 3 últimos), e os testes do Linha passaram a abrir `#dados` antes de Transmissão, Atualizar e Enviar.

## Backup diário para o Drive (Linha, Operação e Manutenção 2.4.0–2.5.0 · plataforma 3.2.57–3.2.58, 11/12/2026)

- **Na home do Linha:** o botão **Enviar backup** manda **tudo de todos os módulos** de uma vez (quem usou Operação e Manutenção não precisa entrar em cada um). Um arquivo só: `backup-linha-<linha>-<aparelho>-<data>.json`. Dentro do Linha, Operação e Manutenção ficam quietas (sem cartão nem popup de backup).
- **Fluxo:** na primeira abertura do dia aparece "Enviar backup para a plataforma?" (**Enviar agora** / **Depois**). Enviar mostra "Enviando…" e só diz **"Seus dados foram enviados com sucesso"** quando o receptor responde `ok:true`. Erro ou sem sinal: "Não enviou, tente de novo.", o dia **não** conta como enviado e o popup volta na próxima abertura. **Depois** adia até a próxima abertura. Sem sinal ao abrir ou sem nada para enviar, o popup não aparece. Com o backup do dia por fazer, o menu abre antes do módulo lembrado ("Abrir direto no último módulo"); depois de enviado, volta a abrir direto.
- **Configurar backup** (home): link, token e nome do aparelho; **Testar conexão** confere se o receptor responde.
- **Conteúdo:** os últimos 7 dias (hoje e os 6 anteriores; até 2.5.0 eram 3): turnos **fechados** (Operação) e atendimentos **completos** (Manutenção), no pacote `linha-plataforma` de "Enviar para a plataforma", mais `backup` (app, aparelho, período). Turno aberto e atendimento incompleto ficam de fora e o popup avisa quantos. Reenviar no mesmo dia sobrescreve (o receptor já faz isso). **Não** marca nada como enviado à plataforma ("A plataforma leu tudo" continua sendo o único marcador).
- **Receptor:** Google Apps Script publicado como app da Web ("Qualquer pessoa"), que grava o arquivo na pasta compartilhada do Drive. O app faz `POST` com `Content-Type: text/plain;charset=utf-8` (não dispara preflight de CORS) e `{token, nome, conteudo}`, seguindo o redirect para ler a resposta. O link deve começar com `https://script.google.com/`.
- **Plataforma:** os arquivos entram por Importações › 07 (vários de uma vez; com o Drive para computador sincronizando a pasta, é só apontar para ela). Receber o mesmo backup de novo não duplica (mesmo ID e mesmo conteúdo = igual). Plataforma 3.2.57: o item **já gravado** que só trocou `cr`/`cadRev` (revisão do cadastro no celular) também conta como igual; mudança de conteúdo de verdade continua voltando a pendente.
- Código: bloco `bk*` no Linha, comum a todos os módulos (muda só `bkConteudo`). Testes: `bk-celular`, `bk-adm-celular`.

## Imagens PNG e Salvar PNG (Linha, Operação e Manutenção 2.3.0 · plataforma 3.2.53, 09/12/2026)

- **Por quê:** o WhatsApp descarta o texto que vai junto com um PDF (só dá para copiá-lo e colar). Com imagem, a legenda costuma ir junto no Android; no iPhone o WhatsApp pode ignorá-la.
- **Manutenção (Enviar):** **WhatsApp · imagens + texto** gera **uma imagem PNG por atendimento** (mesmo conteúdo do PDF, desenhada no canvas, sem biblioteca), abre o compartilhar com **todas as imagens de uma vez** e leva o texto de legenda; o texto também é copiado, como reserva. Até 30 imagens por envio (limite do WhatsApp): acima disso, envie por tipo. **Salvar PNG** baixa as imagens. Se o celular pedir um novo toque para compartilhar, o aviso traz o botão **Compartilhar**. O **PDF** continua igual.
- **Operação (relatório do turno):** já tinha **WhatsApp · imagem + texto**; ganhou **Salvar PNG do turno**.
- Nenhuma base, pacote ou regra da plataforma muda. Teste: `man-png`.

## OSM no atendimento e WhatsApp (Linha, Operação e Manutenção 2.2.0 · plataforma 3.2.51, 09/12/2026)

- **OSM:** no começo do atendimento, **É uma OSM? Não / Sim**. Com **Sim**, o **Número da OSM** é obrigatório. É uma marcação: o tipo (Emergência, Corretiva, Preventiva, Melhoria) continua valendo.
- **Pacote:** `osm` (texto) só quando marcada. Aparece no relatório (prévia e PDF), no texto do WhatsApp e na lista de atendimentos. Na plataforma, entra no detalhe da OS (`origem.dados.osm`) e na caixa de entrada. Nenhuma base muda de estrutura e nenhuma regra de OSM da plataforma foi alterada.
- **WhatsApp · PDF + texto:** o WhatsApp descarta o texto que vai junto com o PDF; agora o texto é copiado antes do compartilhamento e o app avisa para colar (com atalho "Enviar o texto").
- **Prévia do relatório:** o antigo "Ver relatório" da tela Enviar (Manutenção) e da folha do turno fechado (Operação).
- Testes: `man-resumo` (cópia do texto), `man-osm`.

## Validação do ADM (plataforma 3.2.50, 09/12/2026)

- **Regra:** o que o técnico envia com equipamento ou modo de falha/tipo de melhoria **fora do cadastro** não vira OS direto. Na caixa de entrada (Administração › Importações › 07) o item fica **A validar** até o ADM decidir.
- **Validar:** escolhe o equipamento do cadastro (a tela sugere pelo nome ou por "Outros nomes"), marca se quer **lembrar o nome como outro nome do equipamento** (grava `apelidos` pela fila do cadastro, só com permissão de editar Equipamentos) e, para modo/tipo novo, escolhe o do cadastro ou mantém como texto.
- **No item:** a escolha fica em `val` (quem, quando, equipamento, modo); o pacote original não muda. `vacCelCaixa.efetivo(i)` devolve o pacote já validado.
- **Equipamentos:** item a validar mostra "Aguardando validação do ADM" e não cria OS (caixa e importação avulsa). Depois de validado, Criar OS funciona como antes.
- **Só Manutenção por enquanto.** Operação (turnos) fica para uma segunda etapa.
- Teste: `man-novo-cadastro` (N3, N4, N6).

## Equipamento e falha fora do cadastro (Linha, Operação e Manutenção 2.1.0 · plataforma 3.2.49, 09/12/2026)

- **Manutenção:** em Equipamento, a opção **＋ Não está na lista (escrever)** pede o nome e, se quiser, onde fica. Vale o mesmo para **Modo de falha**; quando o tipo é Melhoria, o campo vira **Tipo de melhoria**. O envio exige o nome escrito.
- **Pacote:** com equipamento novo, `eq` vai vazio e o pacote leva `eqNovo` = `{nome, onde}`; `eqn` leva o nome escrito. O modo de falha novo continua em `mfn` (com `mf` vazio).
- **Plataforma (Equipamentos › Importar do celular e caixa de entrada):** a prévia mostra o equipamento novo e uma lista para **ligar a um equipamento cadastrado**; sem ligar, a OS não é criada. Na caixa, a ligação fica no item (`eqVinc`) e o pacote original não muda. O nome escrito pelo técnico entra no detalhe da OS. **Nada é cadastrado automaticamente**: o cadastro continua sendo da Administração.
- Teste: `man-novo-cadastro`.

## Início da Operação ao vivo e visual dos módulos (Linha, Operação e Manutenção 2.0.0 · plataforma 3.2.48, 09/12/2026)

- **Início da Operação:** cartão do turno com produzido/plano, barra (a marca é o plano das horas já lançadas), situação (No plano, Atenção, Abaixo do plano, com a diferença) e minutos parados. Sem lançamento, tudo neutro, sem vermelho. A situação usa as mesmas faixas do acumulado do Hora a hora (100% e 90%); nenhuma fórmula mudou.
- **Botão "Lançar HH:MM":** abre o Meu turno já na hora atual, com o campo em foco.
- **Último turno fechado:** se ainda não foi enviado, aparece o botão **Enviar** (abre Enviar para a plataforma).
- **Meu turno mais curto:** **Lote e ordem** recolhe depois de preenchido e fica aberto enquanto falta o lote (obrigatório para fechar). **Foto do quadro** e **Observações** recolhem quando vazias e abrem quando têm conteúdo. O resumo aparece na linha do bloco; tocar abre ou fecha.
- **Visual:** Manutenção em âmbar (botões principais e faixa do topo; Operação em azul); botões do topo com 48 px; títulos de seção em frase normal; **Galeria** com nome no rodapé do atendimento; barra do Meu turno neutra enquanto não há lançamento.
- Testes ajustados: `meu-turno`, `app-cel-linha`, `app-cel-qr`, `mt-apagar`.

## Pendências, situação em 3 opções e troca de peça (Manutenção 0.9, Linha 0.18 · plataforma 3.2.47, 08/12/2026)

- **Situação:** Pendente (com motivo), Concluída sem pendência, Concluída com pendência (registra o ponto a corrigir; na plataforma vira uma OS nova ligada à de origem).
- **Início:** cartão **Pendências** (Retomar / Abrir) com há quantos dias.
- **Troca de peça:** código, descrição e quantidade por linha; 📷 Ler (QR em qualquer celular; código de barras só no Android/Chrome) ou digitar; 🎤 na descrição.
- **Plataforma:** Importações › 07 abre vários arquivos `.json` de uma vez.
- Testes: `man-pendencias`, `man-pontos`.

## Apagar turno e aviso de alteração depois do envio (Operação 1.4, Linha 0.17 · plataforma 3.2.46, 08/12/2026)

- **Apagar:** ⋮ em cada turno do Histórico e do "Último turno fechado", ou segurar o dedo. A folha tem Abrir/Ver relatório, Reabrir para corrigir e **🗑 Apagar turno** (confirma e tem **Desfazer** por 8 s). Turno aberto: **Descartar este turno**. Reabrir vale para qualquer dia.
- **Já enviado:** o aviso da confirmação diz que a plataforma **não** é alterada. Apagado → registro em `mt.alteracoes`; reaberto → `alteradoEm` e selo "⚠ alterado após envio". No menu **Enviar para a plataforma** aparecem o turno corrigido (volta à lista) e o aviso do apagado; o QR/arquivo leva `alt` e `alteracoes`; só marca como avisado no "A plataforma leu tudo".
- **Plataforma:** Importações › 07 › **Verificar manualmente** (Já conferi). Só aviso: nenhuma base é alterada.
- **iPhone:** data do Histórico com fonte menor (só iOS). Não verificado em aparelho real.
- Teste: `mt-apagar`.

## Tipo e condição, tela Enviar única e apagar (Manutenção 0.8 · plataforma 3.2.45, 08/12/2026)

- **Tipo:** 🔴 Emergência (não planejada), 🟠 Corretiva, 🔵 Preventiva, 🟢 Melhoria (planejadas). **Durante o serviço:** 🛑 linha parada, ⏸ só equipamento parado, ▶ tudo rodando. Tocar de novo desmarca. Enviar à plataforma exige os dois.
- **Enviar:** botão fixo **📤 Resumo WhatsApp** na lista (hoje ou selecionados). Tela única com **WhatsApp · PDF + texto**, **WhatsApp · só texto**, **Enviar para a plataforma** e **PDF**. Texto **por tipo** (padrão com mais de um tipo; tabela TIPO | QTD | MIN e Planejado x Emergência) ou **por horário**; escolha um tipo para mandar um por vez (✓ nos enviados, avança sozinho).
- **Apagar:** ⋮ na linha ou segurar o dedo; confirma; **Desfazer** por 8 s. Já enviado: aviso de que a OS na plataforma continua.
- **iPhone:** campos de data e hora com fonte menor (só iOS; Android igual). Não verificado em aparelho real.
- **Plataforma:** Equipamentos › Importar do celular grava preventiva/melhoria como tipo da OS e a prioridade pela condição.
- Testes: `man-resumo`, `man-tipos`, `man-celular`, `man-fotos`.

## Resumo para o WhatsApp, PDF de vários atendimentos e voz (Manutenção 0.7 · plataforma 3.2.44, 08/12/2026)

- **Lista de atendimentos:** caixa de seleção em cada um e **Selecionar todos**. Com seleção, a barra de baixo mostra **📤 Resumo WhatsApp (n)**.
- **Texto (editável):** `🔧 MANUTENÇÃO · linha`, data, `Tec:` (técnicos distintos), tabela em monoespaçado (até 25 colunas: equipamento e minutos, total), falhas com horário (`06h10 às 06h55`, 🛑 se parou a linha) e o sintoma, totais (tempo, tempo com a linha parada, concluídos e pendentes). Atendimento sem fim aparece como "em andamento", com `-` na tabela e **fora do total** (ausência não é zero). **Resumo / Completo:** o Completo traz OS, falha, sintoma, causa, ação, peças e observação. Trocar o formato ou **↺ Refazer** apaga as edições (pede confirmação). Texto acima de 3.500 caracteres é cortado com "(continua no PDF)".
- **Envio:** **WhatsApp · PDF + texto** (compartilhar com o arquivo; sem compartilhar de arquivos, salva o PDF e abre o `wa.me`), **WhatsApp · só texto** (tira a linha "PDF em anexo") e **PDF dos selecionados**.
- **PDF consolidado:** `gerarPdfLista`. Com mais de um atendimento, a primeira página é o resumo (tabela e totais) e cada atendimento começa em página nova, com fotos; arquivo `<início>_a_<fim>_<linha>_<n> ATEND.pdf` (ex.: `2026-12-14_a_2026-12-15_MANUT. TESTE_3 ATEND.pdf`; `nomeResumoPdf`). Um atendimento sai com o nome de `nomeRelatorio`. **Padrão do PDF (ANX-09, 21/12/2026):** sobretítulo "LINHA VACUTAINER · MANUTENÇÃO" no topo da capa e de cada atendimento (e da Rotina); rodapé com nome do arquivo (cortado com reticências se não couber), "página x de y" e "Gerado em dd/mm/aaaa hh:mm" (hora do aparelho); duração no mesmo formato do resumo (2h15) também na ficha, e fim antes do início sai "—"; no fim de cada atendimento, bloco "Aceite do atendimento" com as linhas Técnico (nome impresso) e Produção (nome e assinatura) e "Data: ____/____/______", sempre inteiro na mesma página. A prévia/impressão HTML (`relHtml`) espelha o PDF; o PNG leva só o sobretítulo e o "Gerado em" (sem aceite). **Fotos na OS (ANX-05):** o pacote do atendimento com fotos leva `arq` (campo aditivo, = nome do PDF) e a plataforma mostra "N foto(s) · PDF <arq> em Técnicos/<ID> <nome>" na OS nova e no apontamento em OS existente; sem `arq` (pacote antigo ou enviado pelo lançador Linha), só "N foto(s) (no PDF)". Sem jsPDF (app avulso), cai na impressão.
- **Voz:** botão 🎤 em Sintoma, Causa, Ação, Peças e Observação (reconhecimento de voz do navegador, pt-BR, precisa de internet); sem suporte do navegador o botão não aparece e vale o microfone do teclado. Peças: cada fala vira uma linha.
- Teste: [testes/plataforma/man-resumo.cjs](../testes/plataforma/man-resumo.cjs).

## PDF, jornada 5x2, categorias e WhatsApp (Operação 1.3 · plataforma 3.2.43, 07/12/2026)

- **PDF sem imprimir:** o botão **PDF** do turno e do período monta o arquivo no próprio app (A4, com a foto do quadro), salva no celular (Downloads) e abre o compartilhar. **WhatsApp · PDF + texto** compartilha o PDF com a mensagem; sem compartilhar de arquivos (computador), só salva e abre o WhatsApp com o texto. A impressão fica só como último recurso, se o PDF falhar.
- **Jornada 5x2 (14/12/2026):** cadastre os turnos novos na Administração com vigência a partir de 14/12 e envie o cadastro ao celular **uma vez, antes**. O cadastro leva os horários de hoje (`turnos`) e as vigências futuras (`turnosVig`); no dia, o celular troca sozinho (`aplicaVig`). Turno já lançado guarda o próprio horário (`tSnap`). O app não bloqueia sábado: sem turno no sábado, simplesmente não se lança. Turno que deixa de existir (ex.: 3º) some das escolhas; turnos antigos dele seguem no histórico.
- **Categorias da parada:** `motivosCat` usa a categoria do cadastro e, vazia, a família do tipo (centenas do número, `ParMatriz`). Cadastro antigo no celular (sem `motivosCat`) mostra o aviso para atualizar.
- **WhatsApp:** dentro das tabelas a situação é 🟢/🔴 (o OK e o !! saíram); no desempenho do turno: OEE do turno e depois Plano x meta.
- Testes: `app-cel-pdf`, `app-cel-vigencia`, `meu-turno`.

## Fotos da atividade e relatório PDF (Manutenção 0.5, Linha 0.14 · plataforma 3.2.41, 07/12/2026)

- **Fotos no atendimento:** faixa "Fotos da atividade" no topo. **📷 Foto** abre a câmera traseira (uma por vez, com "+ Outra foto"); **🖼** abre a galeria (várias de uma vez); 📷 também na lista de atendimentos. Cada foto tem etiqueta (Antes, Peça, Depois, Outro: a 1ª é Antes, as outras Outro, e Concluído marca a última como Depois) e legenda opcional. Tocar na miniatura amplia; dá para trocar ou remover (Desfazer por 5 s).
- **Rascunho sem sinal:** o texto fica no `localStorage`; as fotos, no IndexedDB `manutencao`, reduzidas a 1280 px, JPEG 70%, sem EXIF/GPS. O selo mostra "Salvo neste celular · n fotos · tamanho". O app pede armazenamento persistente na primeira foto. Apagar o atendimento ou a foto apaga o arquivo; imagem sem dono é limpa ao abrir o app.
- **Relatório:** botão **📄 Relatório** na barra fixa. A prévia leva faixa **PARCIAL** quando o atendimento está Pendente ou sem fim; **Compartilhar PDF** abre o menu do celular (WhatsApp) e **Baixar PDF** salva o arquivo. Nome: `OS-1234_Equipamento_AAAA-MM-DD.pdf` ou `Chamado-<id>_…`. Campo vazio sai como "—"; nada bloqueia o PDF. Tela de envio: **Enviar o PDF também?**.
- **jsPDF:** o PDF é feito no celular com o jsPDF (`biblioteca/jspdf`, MIT) que o Linha entrega ao módulo (`window.VAC_LINHA_JSPDF`; marcador `/*JSPDF*/` no `linha.html`, preenchido por `MT_APP.gerarLinha` e por `scripts/celular-site.mjs`). Só é avaliado no primeiro relatório; o Linha gerado e a página publicada ficam cerca de 370 KB maiores. No app avulso, sem Linha, o relatório cai no diálogo de impressão ("Salvar como PDF").
- **OS:** campo "Número da OS (opcional)" e cartão "Vinculado à OS". Com a lista de OS abertas (`CFG.os`, `CFG.osEm` é a data dela) que Equipamentos envia, escolher o equipamento abre "Já existe OS aberta": Continuar na OS ou É um chamado novo. Trocar de equipamento solta o vínculo que veio da lista.
- **Pacote `manutencao` (v1):** ganha `osId`, `apId` (o id do atendimento) e `fotos: [{etq, leg}]`. As fotos **não** vão no QR; vão no PDF.
- **Lista de OS (Linha 0.15, Manutenção 0.6 · plataforma 3.2.42):** Equipamentos › Ordens de serviço › **Enviar OS ao celular** gera o pacote `linha-os` v1 (`{a,v,id,geradoEm,os:[{id,eq,sint,status,ab,resp}]}`, só as OS abertas, até 150) em QR por partes (`MT1`) ou arquivo `os-linha.json`. No celular: Linha › Atualizar cadastro ou dia. A lista fica em `linha.os` e vale sem sinal.
- **Importação na OS:** em Equipamentos › Importar do celular, atendimento com `osId` de OS existente entra como apontamento `ap-<apId>` (bloco aditivo `cel`: situação, horários, duração, modo de falha, etiqueta e legenda das fotos). Não cria OS, não muda o status, reimportar não duplica. OS de outro equipamento é recusada; `osId` que não existe cria a OS como antes. As fotos não entram na base: ficam no PDF.
- Teste: [testes/plataforma/man-fotos.cjs](../testes/plataforma/man-fotos.cjs). Design: [docs/superpowers/specs/2026-12-07-manutencao-fotos-relatorio-design.md](../docs/superpowers/specs/2026-12-07-manutencao-fotos-relatorio-design.md).

## Enviar para a plataforma e "Não estou na lista" (Linha 0.13, Operação 1.2, Manutenção 0.4 · plataforma 3.2.40, 07/12/2026)

- **Celular:** menu › **Enviar para a plataforma**. Lista o que ainda não foi enviado: turnos fechados (Operação) e atendimentos completos (Manutenção). Turno aberto e atendimento incompleto não vão. Dá para tirar item. **Gerar QR** mostra um QR só (partes de 450 caracteres, as mesmas `MT1:id:k/n:`) e **Compartilhar arquivo** leva o mesmo conteúdo (`linha-para-plataforma-<dia>.json`). Pacote `linha-plataforma`: `mt` com cada turno no formato `meu-turno` e `mm` com cada atendimento no formato `manutencao`.
- **A plataforma leu tudo:** só depois disso os itens ficam marcados como enviados (`enviadoEm` no turno, `enviado` no atendimento). **Reenviar (7 dias)** manda de novo.
- **Plataforma:** Importações › **07 Importação via celular** lê o QR (webcam) ou o arquivo e põe cada item na caixa de entrada (`vacCelCaixa`, no navegador; não grava base). **Gravar na Produção** abre o Lançamento com os turnos da caixa (um clique grava todos, com a mesma regra do Importar do celular). **Gravar em Equipamentos** cria a OS de cada atendimento. Cada item fica Gravado, com quem e quando.
- **A mesma pessoa nos dois módulos** (ex.: o técnico que lança o turno nas férias): o QR leva os dois. Na Operação e na Manutenção, **Não estou na lista…** mostra todos os usuários do cadastro (`todos`, só ID, nome e turno) e grava o ID de quem escolheu. Sem essa lista, o nome é digitado e fica sem ID.
- Parada de tipo que no cadastro não permite duração manual fica **Com problema** na gravação (o celular lança só a duração).
- Teste: [testes/plataforma/imp-celular.cjs](../testes/plataforma/imp-celular.cjs).

## Hora a hora, paradas, meta e WhatsApp (Operação 1.1 · plataforma 3.2.39, 07/12/2026)

- **Hora a hora (Opção A, escolha do responsável):** lista compacta, uma linha por hora (hora, plano, produzido, acumulado, ⏱). Digite e aperte **Próx.** (Enter): grava e vai para a próxima hora vazia, sem fechar o teclado. Tocar em outra hora também grava. A parada fica para depois, no ⏱ da linha, que passa a mostrar os minutos.
- **Parada em duas etapas:** primeiro a categoria do cadastro (`motivosCat`, a `categoria` do tipo de parada), depois só os tipos dela. Tipo sem categoria vai em "Outras". Sem categoria (ou uma só), a lista de sempre.
- **Meta de OEE por catálogo:** a Administração manda a mesma meta que a Produção usa (`resolveTarget`): só metas da linha (ou sem linha), na ordem catálogo + ponto de OEE, catálogo, família + ponto de OEE, família, ponto de OEE, linha.
- **WhatsApp:** cada tabela com uma linha vazia antes e depois, no máximo 25 colunas, colunas separadas por ` | `, só ASCII dentro das crases (`OK` na meta, `!!` abaixo, `-` sem dado, hífen na divisória), texto à esquerda e números à direita. Fora das tabelas, as bolinhas continuam.

## Partes que faltam (Linha no celular 0.12 · plataforma 3.2.38, 07/12/2026)

- Na leitura do QR em partes (câmera ao vivo ou fotos), o app diz quais faltam: "Partes lidas: 3 de 5 · faltam as partes 2 e 5".
- Na plataforma, a janela "Enviar cadastro/dia ao celular" tem a velocidade da troca: Rápido (0,9 s), Normal (1,5 s) ou Lento (2,5 s). Fica lembrada no computador (`vac.qrVel`).

## Câmera do QR (Linha no celular 0.11 · plataforma 3.2.37, 07/12/2026)

- Visor **quadrado** com mira nos cantos, como um app de leitura de QR (antes era um retângulo vertical).
- Câmera **principal em 1x**: onde o navegador deixa ajustar, zoom 1 (sem grande-angular 0,5x) e foco contínuo.
- Lê só o quadrado que aparece no visor (o centro do vídeo).

## PWA com popup de instalação (Linha no celular 0.10 · plataforma 3.2.36, 07/12/2026)

- **Só na página publicada (https).** Ao abrir o app, se ele ainda não estiver instalado, aparece o popup de instalação. O arquivo `Linha.html` gerado pela plataforma não mostra.
- **Android (Chrome, Samsung Internet):** botão **Instalar**, que usa o aviso do próprio navegador (`beforeinstallprompt`). Se o aviso ainda não chegou, o popup mostra o caminho pelo menu (⋮ › Instalar app ou Adicionar à tela inicial) e vira o botão quando o aviso chega.
- **iPhone (Safari):** não há aviso do navegador, então o popup ensina os passos: Compartilhar › Adicionar à Tela de Início › Adicionar.
- **Quando some:** instalado (aberto em tela cheia) não aparece; **Já instalei** some de vez; **Agora não** (ou Esc) some por **1 dia** (`PWA.DIAS` no `linha.html`).
- Com "Abrir direto no último módulo", o menu e o popup vêm primeiro; adiado ou instalado, o módulo abre direto.
- O app já era instalável (manifesto, ícones, service worker); o popup só avisa. Instalar exige https: no `file://` não existe instalação.
- Teste: [testes/plataforma/app-cel-pwa.cjs](../testes/plataforma/app-cel-pwa.cjs). O aviso do navegador é simulado; o popup nativo no celular real não foi testado.

## Logo e ícone do app (Linha no celular 0.9 · plataforma 3.2.35, 07/12/2026)

- A imagem **BD** (engrenagem azul com o tubo de tampa roxa), enviada pelo responsável, é o logo no cabeçalho do menu do Linha e o ícone do app.
- **Adicionar à tela inicial / Instalar:** Android usa os ícones PNG do manifesto (192 e 512, mais a versão `maskable` de tela cheia); iPhone usa o `apple-touch-icon` de 180 px. O favicon (128 px) vai embutido no `linha.html`, então o arquivo aberto direto também mostra a logo.
- Arquivos em [icones](icones): `logo-original.jpg` (a imagem enviada) e os PNG gerados. Para trocar a logo: substitua `logo-original.jpg`, rode `python3 scripts/celular-icones.py` (Pillow), cole o novo `logo-128.png` como data URI no `<link rel="icon">` do `linha.html` e atualize o bloco (`node scripts/bloco.mjs celular/linha CELULAR/linha.html`).
- Quem já instalou o app antes mantém o ícone antigo até remover e adicionar de novo à tela inicial (o Android costuma atualizar sozinho em alguns dias).
- Teste: [testes/plataforma/app-cel-icone.cjs](../testes/plataforma/app-cel-icone.cjs).

## Transmissão entre colegas (Linha no celular 0.8 · plataforma 3.2.33, 07/12/2026)

- **Linha › Transmissão** tem duas opções: **Transmitir dados** e **Receber dados**. Um celular transmite, o outro recebe; depois invertem.
- **Transmitir:** escolha **Dados deste celular** (período **Último dia** = hoje e ontem, ou **Última semana** = 7 dias) ou **Cadastro da linha**. O QR passa sozinho em partes (pausar, ‹ ›). **Compartilhar arquivo (.json)** leva o mesmo conteúdo (WhatsApp, Teams, e-mail). O que o outro celular recusaria fica de fora do envio, e a tela diz qual e por quê (docs/FUNCIONALIDADES.md › RECADO).
- Vão os **turnos fechados**, os **atendimentos** e as **rotinas prontas** do período. Rotinas precisam de técnico e tempo positivo. A mais recente substitui a anterior pelo mesmo ID. Turno aberto não vai. Fotos ficam no celular de origem.
- **Receber:** câmera ao vivo, fotos dos QR (em qualquer ordem) ou o arquivo. Junta pelo ID, **sem duplicar**: receber de novo não muda nada; turno fechado de novo depois (fechadoEm mais novo) e atendimento mais completo (concluído ou com fim) substituem o antigo. A tela mostra novos, atualizados e já existentes.
- **Cadastro para os colegas:** o responsável recebe o cadastro da plataforma (Atualizar cadastro ou dia), depois Transmissão › Transmitir › Cadastro da linha › **Exportar cadastro (.json)**. O colega abre em Atualizar cadastro ou dia › Abrir arquivo (ou lê o QR na tela).
- Para a plataforma, nada muda: **Enviar para a plataforma** em cada turno ou atendimento (QR na webcam ou arquivo). Turnos recebidos aparecem no Histórico da Operação.
- Teste: [testes/plataforma/app-cel-transmissao.cjs](../testes/plataforma/app-cel-transmissao.cjs).

## Página publicada por branch (07/12/2026)

- A branch `app-celular` tem só a página montada (`npm run celular:site`): `index.html`, manifesto, service worker e os ícones. Sem cadastro.
- **Caminho em uso (o único):** GitHub › Settings › Pages › Source = **Deploy from a branch** › `app-celular` / `(root)`. Endereço: `https://<usuário>.github.io/vacutainer/`.
- **Atualizar:** automático. Quando o workflow Testes termina verde na `main`, o `app-linha.yml` monta a página com o código desse mesmo commit e publica, se ela mudou. Testes vermelho ou cancelado: nada é publicado. Não precisa de variável. Para pausar, crie a variável `PUBLICAR_APP_RAMO` = `nao`. À mão: Actions › App da linha (página) › Run workflow (publica o commit verde mais novo).
- **Quem já instalou o app:** com internet, a página busca a versão nova sozinha ao abrir (service worker busca primeiro na rede); sem internet, usa a última guardada. Ninguém precisa receber o HTML de novo.
- **O que a página não leva:** o cadastro (decisão da TI, 27/11/2026: página pública só com o código). Dados novos chegam por Administração › Apps de celular › Enviar cadastro/dia (QR ou arquivo), ou pelo `Linha.html` gerado, que é o mesmo código com o cadastro dentro.
- Na página (https) a câmera ao vivo funciona para ler e o QR aparece na tela para transmitir.

## Telas

| Tela | O que faz |
|---|---|
| Início | "Lançar meu turno" (o turno sai da hora do celular; o 3º turno, que cruza a meia-noite, fica no dia em que começou), Histórico e Gel na ordem. |
| Meu turno | Operador, catálogo, lote e OP. Hora a hora com plano, acumulado e cor (verde ≥ 100%, amarelo ≥ 90%, vermelho abaixo). Paradas por hora (minutos, motivo, máquina e nota). Scrap total ou por máquina. Gel, quando o catálogo tem gel: aplicado (kg), purga, sobra no barril e outros (g), teórico e real ÷ teórico. Foto do quadro. Observações. |
| Fechar turno | Resumo e avisos. Hora sem lançamento vai como "não informado", nunca como zero; operador e lote são obrigatórios. |
| Relatório | Imagem (cartão 1080 × 1350) com o texto pelo compartilhar do celular; WhatsApp só com o texto; PDF A4 (com a foto do quadro). Reabrir só no mesmo dia. |
| Histórico | Por turno ou por período (7 dias, 30 dias, mês ou datas), com filtro de turno, paradas por motivo, WhatsApp e PDF do período. Exportar e importar histórico (.json). |
| Gel na ordem | g/tubo do catálogo (ou digitado) × quantidade da ordem (tubos ou mil) = gel para apontar sem perda. Opcional: perda prevista e quanto já foi apontado. |
| Configuração | Linha, turnos, sobra final que junta à hora anterior, catálogos (meta em mil/h e gel em g/tubo), máquinas e motivos. "Compartilhar configuração" gera um .json que o operador abre em "Receber configuração". |

## Regras (as mesmas da plataforma)

- Intervalos de hora cheia. A sobra do fim do turno até o limite configurado (padrão 45 min, como no quadro: 21:00–22:45) junta à hora anterior.
- Plano do intervalo = meta do catálogo (mil/h) × minutos ÷ 60. Produção em mil tubos; scrap em tubos; % de scrap = scrap ÷ (produção × 1000 + scrap).
- Gel teórico = tubos × g/tubo. "Gel na ordem": 800 tubos × 0,834 g = 667,2 g.

## Distribuição (decisão do responsável, 20/11/2026)

O arquivo `index.html` é enviado aos celulares (por exemplo, renomeado `MeuTurno.html`) e aberto direto, sem servidor e sem link: nenhum dado sai do celular a não ser pelo WhatsApp ou PDF que o operador envia. O teste é feito primeiro no celular do responsável.

- Abrir pelo **Chrome** (Android: tocar no arquivo › Abrir com › Chrome) e, se quiser, "Adicionar à tela inicial". Outros visualizadores de arquivo podem não guardar os dados; nesse caso a tela inicial avisa.
- Para atualizar, enviar o arquivo novo **no mesmo lugar e com o mesmo nome**; a versão aparece no rodapé da tela inicial. Antes, use "Exportar histórico" por segurança.
- iPhone: o app de Arquivos não executa o HTML; é preciso abrir no Safari (testar antes de distribuir).
- Validado no Chromium aberto como arquivo local: dados e foto continuam depois de fechar e reabrir. Não validado ainda: o celular real de cada operador.

## Configuração real (sem passar pelo repositório)

O repositório é público e só tem dados fictícios; o cadastro real nunca entra nele. O responsável faz o cadastro no próprio celular (⚙ Configuração › Salvar) e escolhe uma das formas:

1. **Gerar app com esta configuração** (recomendado): cria um `MeuTurno.html` com a configuração embutida. Envie esse arquivo aos operadores; eles só abrem no Chrome. Não leva o histórico de quem gerou. Num celular que já tinha o app, a configuração embutida mais nova substitui a antiga; o histórico do operador continua.
2. **Compartilhar configuração**: gera `configuracao-linha.json`; cada operador abre ⚙ › Receber configuração uma vez.

Para mudar um catálogo, meta ou turno depois, repita: salve, gere o app de novo e reenvie.

## Legibilidade e tema (Linha 2.40.0 · plataforma 3.2.116, 18/12/2026)

Etapa 4 da proposta aprovada. Só layout e aparência: nenhum número, fórmula, meta ou regra mudou.

- **Letras:** nenhum texto abaixo de 12 px; os textos comuns (subtítulo, abas, avisos, selos, legendas) têm 13 px ou mais. Só rótulos de gráfico e calendário ficam em 12 px.
- **Contraste (4,5:1, ou 3:1 no texto grande):** no tema claro o azul, o verde, o âmbar e o vermelho de texto ficaram mais escuros; no escuro o vermelho ficou um pouco mais claro. Texto escuro sobre o laranja, o verde e o cinza dos tipos (Corretiva, Melhoria, Outros, "Equip. parado", "Tudo rodando"), e o verde do WhatsApp ficou mais escuro. As cores dos tipos nos gráficos e nas marcas não mudaram.
- **Tema:** Automático (segue o claro ou escuro do aparelho, ao vivo), Claro ou Escuro. O ◐ gira entre os três e mostra um aviso; a escolha fica neste celular (`linha.tema`, uma para o Linha inteiro desde a rodada 3 de QA) e aparece em Ajustes (Manutenção) e Configuração (Operação). Sem escolha antes: Automático; o valor antigo vazio continua Escuro e "claro" continua Claro.
- **Manutenção:** "É uma OSM?" tem uma explicação curta; a caixa de seleção da lista ficou com 28 px (toque de 52 px); sem mapa o campo "Local no mapa" some do atendimento e o motivo fica em Ajustes › Mapa.
- Teste: `cel-legibilidade` (fonte e contraste nas telas principais nos dois temas, tema, OSM, mapa e 360×640).

## Início igual nos dois apps (Linha 2.39.0 · plataforma 3.2.115, 18/12/2026)

Etapa 3 da proposta aprovada. Só layout: nenhum número, fórmula, meta ou regra mudou; o backup envia o mesmo que antes.

- **Cabeçalho:** ◐ (tema) e ⚙ nos dois apps. O ⚙ da Operação abre Configuração (`#config`); o da Manutenção abre Ajustes (`#ajustes`, tela nova).
- **Barra de baixo com 4 abas:** Operação (Início, Meu turno, Histórico, Gel na ordem) e Manutenção (Início, Atender, Histórico, Ajustes). **Atender** cria o atendimento como o botão grande. A barra some dentro do atendimento, da rotina e do envio; a barra de ações (Resumo WhatsApp) sobe acima das abas.
- **Backup:** o cartão grande saiu do Início. Fica uma linha de estado no topo (`#bkBadge`): "Backup desligado" + **Ligar**, "Backup: hoje ainda não enviado" + **Enviar agora**, ou "Backup enviado hoje às HH:MM". Os botões Enviar backup, Histórico e Configurar e o texto completo (`#bkEnv`, `#bkTudo`, `#bkCfg`, `#bkst`) ficam no ⚙. Dentro do lançador Linha nada mudou: o backup continua em Dados e envio.
- **Rodapé:** "Dados só neste celular · versão X" nos dois; o texto sobre QR e arquivo foi para Ajustes › Sobre este celular.
- Teste: `ini-igual`. `bk-celular` agora abre o ⚙ antes de usar os botões.

## Linha 2.46.0 · tela inicial sem rolagem e versão na pílula (plataforma 3.2.178, 23/12/2026)

- **Sem rolagem:** a tela inicial cabe em 360×640, 390×664 (Chrome com barra), 390×844 e 412×915, com cadastro, Dia, turno aberto, atendimento atrasado, 4 módulos, Dados e envio e "Abrir direto". Cabeçalho mais baixo, cartões pela altura da tela (`dvh`), "Abrir direto" no fim. Alvos de 48 px ou mais e texto de 12 px ou mais.
- **Nada cortado:** com avisos juntos, letra ampliada, 320 px ou tela deitada, a página rola. As reticências que cortavam o estado do módulo em tela baixa saíram.
- **Um aviso cabe:** um aviso só (Drive desligado ou PDFs na fila) não faz rolar em 360×640: textos curtos, o detalhe fica em Dados e envio, e o espaço entre os blocos encolhe em tela baixa. Com dois ou mais avisos, a página rola. O título fica em uma linha com folga (letra limitada pela largura da tela).
- **Versão na pílula:** "v2.46.0" no canto superior direito do cabeçalho, no lugar do rodapé. O toque abre **Sobre a versão** (Voltar do Android fecha): Linha, plataforma (publicada em, ou arquivo gerado em), cadastro (data e rev), modelos do checklist (rev) e última verificação. O que não existe não aparece. "Os dados ficam neste celular" continua ali.
- **Verificar agora (página publicada):** lê `versao.json` do próprio site, sem recarregar. Com versão nova, a pílula ganha um ponto e a folha mostra **Atualizar agora**, que é o único botão que recarrega. Sem internet, diz que não dá para verificar. Ao abrir o menu com internet, verifica sozinho, no máximo a cada 12 h. No Linha.html por arquivo, diz que a versão nova vem num arquivo novo da Administração.
- **Só diz "em dia" com o site respondendo:** o service worker não guarda `versao.json` (vai sempre à rede). Site fora do ar, 503, 404 ou sem resposta em 8 s: "O site não respondeu"; a última verificação boa, o ponto da pílula e **Atualizar agora** ficam como estavam. Ao fechar a folha (Fechar, Voltar ou Esc), o foco volta à pílula.
- **Aviso sem cadastro:** "Sem cadastro da linha: receba em Dados e envio › Atualizar cadastro ou dia." A tela de receber continua com o passo da plataforma.
- O Linha.html gerado pela Administração leva a versão da plataforma (`meta.versao`); a página publicada leva a data da versão da plataforma (`meta.publicadoEm`, da 1ª entrada de Novidades), para sair igual a cada montagem. Dados, pacotes e envio não mudam.
- Teste: `linha-inicio`. Regra em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › LINHA-INICIO.

## Linha 2.45.0 · frequência por quinzena no checklist (22/12/2026)

- **Checklist e formulários:** a atividade da limpeza com frequência por quinzena (1 a 15 e 16 ao fim do mês) aparece como "por quinzena" e o celular ADM pode propor essa frequência. No Linha 2.44.0 ou anterior ela aparece como "a cada 15 dias". Regra em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › CIL-08.
- Dados, propostas e envio não mudam de formato.

## Linha 2.44.0 · OBRIGATÓRIA em vermelho no checklist (22/12/2026)

- **Checklist e formulários:** a atividade de limpeza cadastrada como obrigatória mostra a pílula OBRIGATÓRIA em vermelho. A situação do dia (ATRASADA, PARA HOJE) aparece só na plataforma. Regra em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › LIMP-PIL.
- Só aparência: dados, propostas e envio não mudam.

## Linha 2.43.0 · tempo de conserto no atendimento (22/12/2026)

- **Novo:** na Manutenção, logo abaixo da duração, "Quanto tempo foi conserto?". O resto do total é acompanhamento. Detalhes em [Tempo do atendimento](#app-manutenção-man-01-22112026) e em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › MAN-TEMPO.
- **Indicadores e Equipe** mostram os três tempos.
- **O que já estava no celular não muda:** atendimento antigo abre como "não informado" e o pacote dele sai igual.
- Testes: `man-conserto` e `man-tempos`.

## Linha 2.42.1 · rotina fora da máquina no envio (22/12/2026)

- **Correção:** a Rotina com atividade fora da máquina volta a sair em Enviar para a plataforma e no backup. As categorias passaram para o trecho `MANUTENCAO_CONTRATO`, o único que o menu do Linha avalia.
- **O que já estava no celular não se perde:** depois de atualizar, a rotina antiga pode ser enviada.
- Testes: `linha-revisao` e `simulacao-linha`.

## Linha 2.42.0 · menos cliques e menos ruído (pedidos do responsável, 21/12/2026)

Só layout e fluxo de tela: nenhum número, fórmula, campo obrigatório ou formato de pacote mudou.

- **Passo a passo sempre:** todo atendimento (novo ou aberto) e todo turno abrem passo a passo. "Ver tudo numa tela" fica no fim da página e vale só para a tela aberta; some ao sair ou abrir outro. Nada é gravado no celular (`mm.passos` e `mt.etapas` antigos são ignorados). Os testes que rodam "numa tela só" usam `window.VAC_TUDO`, que o app nunca grava.
- **Ícones:** só os essenciais (📷, 🎤, ✓, !, ‹ ›, ⏱ da grade hora a hora, ícones da barra de baixo, do cabeçalho e do menu). Saíram as bolinhas dos tipos (a cor do botão já diz; nas listas virou um ponto de cor), ⚡/🛠 do porte, os emojis das categorias de fora da máquina e ⏳ ✅ 📊 🖼 💾 📤 ☁ 🧪 ⚗ 🔧 📋 🏭 dos botões e títulos. O texto do WhatsApp e do PDF continua com os emojis (é saída, não tela).
- **Seleção em destaque:** num grupo de escolha (`data-esc`) com algo escolhido, os outros perdem a cor (texto com 4,5:1) e o escolhido fica com ✓ e borda forte; tocar num apagado troca. Passos e etapas não entram.
- **Fontes:** 14 / 16 / 18 / 22+ px, pesos 400 / 600 / 700, rótulos de campo 16 px peso 600; a legenda da barra de baixo fica com 13 px. Subtítulo do cabeçalho quebra em vez de cortar a 320 px; o número do passo foi para a linha da barra (1 ━━) e o nome cabe numa linha.
- **Rotina do dia só fora da máquina:** sem o alternador Fora/Na máquina. "Foi na máquina? Abrir atendimento na máquina" abre um atendimento novo. Linhas "na máquina" já gravadas continuam na lista, editáveis e apagáveis, e vão à plataforma no mesmo formato. "+ Rotina" dos atendimentos continua manual.
- **Passo 1:** Porte primeiro; Equipamento antes de "É uma OSM?"; a explicação da OSM abre em "O que é OSM?".
- **Passo 3:** "Salvar e enviar" principal; "Só salvar" secundário. Operação: a dica diz "Próx. no teclado vai para a próxima hora".
- **Textos:** "OS-…" sem prefixo duplicado nas telas internas (vínculo, pendências, ponto a corrigir); título do módulo Indicadores é INDICADORES.
- Teste: `linha-ux-242`.

## Operação · Lançar por etapas (Linha 2.38.0 · plataforma 3.2.114, 18/12/2026)

Proposta C aprovada. Só layout: nenhum número, fórmula, meta ou regra mudou; o turno fecha do mesmo jeito.

- **Topo:** produzido ÷ plano (com a aderência) e minutos parados, atualizados ao digitar.
- **Etapas:** Turno (operador, catálogo, lote), Horas (n/N), Paradas (lista do turno e botão por hora), Scrap, Gel (só catálogo com gel) e Mais (dia até agora, foto, observações, descartar). Cada uma mostra ✓ ou ! e a contagem. Os campos das outras etapas ficam na página, escondidos.
- **Barra:** "Falta para fechar: operador, lote, 6 horas, scrap, gel" (mesma lista das pendências ao fechar) e dois botões: **Salvar rascunho** (guarda e volta ao início, turno segue aberto) e **Fechar turno** (continua só avisando; fica neutro enquanto falta algo).
- **Ver tudo numa tela** mostra a página inteira como antes. Desde a 2.42.0 fica no fim da página e vale só para a tela aberta (ver abaixo).
- Teste: `mt-etapas`; os testes antigos da Operação rodam em "Ver tudo numa tela".

## Manutenção, passo 3 fechado (Linha 2.37.1 · plataforma 3.2.113, 18/12/2026)

Completa a proposta aprovada. Só layout, no modo passo a passo; "Ver tudo numa tela" continua como era.

- **Modo de falha:** todos os modos viram botões (os mais usados primeiro, depois "＋ Outro (escrever)"). A lista (`#mf`) segue na página, escondida, e guarda o valor.
- **Peças:** botão "Houve troca", um botão por peça pronta (descrição · quantidade) e "+ Peça". Só a peça em edição mostra código, descrição e quantidade; tocar no botão reabre.
- **Resumo escuro** no fim do passo 3 (equipamento, tipo, condição, início → fim, duração, peças), atualizado ao vivo; o que falta aparece como "—" ou "sem fim", nunca como zero.
- **Barra do passo 3:** 📷, Só salvar (secundário, desde a 2.42.0) e "Salvar e enviar" (verde, principal: salva e abre o envio). **‹ Voltar: Tipo e tempo** com texto fica abaixo do Resumo.
- Teste: `man-passos` (cobre os itens acima).

## Manutenção em 3 passos (Linha 2.37.0 · plataforma 3.2.111, 18/12/2026)

Só layout: nenhum campo, valor, ID ou regra mudou; o que falta continua vindo de `MM.faltas`.

- **Novo atendimento em 3 passos:** Quem e onde (técnico, OSM, local, equipamento, modo de falha, porte, fotos) → Tipo e tempo → O que houve. Os campos dos outros passos ficam na página, escondidos, então voltar nunca perde nada.
- **Falta ao vivo:** a barra de baixo mostra "Falta: …" do passo atual e some quando completo. No último passo mostra tudo o que falta; Salvar e Enviar só aparecem lá.
- **Ver tudo numa tela** volta ao formulário antigo. Desde a 2.42.0 fica no fim da página e vale só para a tela aberta (ver abaixo).
- **Recentes e Mais usados:** até 3 equipamentos recentes e 4 modos de falha mais frequentes, calculados dos atendimentos já salvos (nada novo é gravado).
- **Barra com nomes:** 📷 Foto, Só salvar e Salvar e enviar (2.42.0); a galeria é "Escolher da galeria" dentro do cartão de fotos.
- Teste: `man-passos`; os testes antigos do formulário rodam em "Ver tudo numa tela".

## Checklist e formulários · modelos (Linha 2.36.0 · plataforma 3.2.109, 18/12/2026)

4º botão do Linha, bloco `celular/checklist`. **Fase 1: o editor dos modelos e a sincronização.** A execução em equipe está em Checklist do turno.
Desenho: [docs/superpowers/specs/2026-12-18-checklist-modelos-fase1-design.md](../docs/superpowers/specs/2026-12-18-checklist-modelos-fase1-design.md). Detalhe das funções: [docs/FUNCIONALIDADES.md › MOD-01](../docs/FUNCIONALIDADES.md).

**Decisões do responsável (18/12/2026).** Só o celular ADM edita (ID em `meta.adms` + token de gravação). A edição só vale depois de **proposta e aprovação na plataforma**. A assinatura da fase 2 será só o carimbo (ID do cadastro + data/hora + código do conteúdo). Liberados: pergunta da semente editável em tudo menos código e categoria; o ADM cria categorias e parâmetros de Center Line; Formulários ganham o conceito de **modelo**. Nada é apagado: pergunta antiga é desativada.

**Fluxo.**
1. Linha 360° › Configuração › **Enviar modelos ao celular** (QR em partes `MT1` ou `modelos-linha.json`) → celular ADM: Dados e envio › Atualizar cadastro ou dia. O pacote oficial é `linha-modelos` (perguntas, categorias, Center Line, modelos de formulário, `rev`, `aprovadas`); fica em `linha.modelos`. Pacote mais antigo ou corrompido é recusado e o guardado fica intacto.
2. O celular ADM publica `Gestao/modelos.json` (hash `md` no `indice.json`); os demais baixam sozinhos, só leitura, se o perfil tem o Checklist: ao gravar a configuração do Drive, ao abrir o app e ao entrar no Checklist sem modelos. Com modelos no aparelho, a conferência é no máximo 1 vez a cada 6 h depois que o Drive responde (quem usa os Indicadores confere também com eles); se o Drive não responde, ou sem modelos no aparelho, a espera dobra a cada tentativa, de 1 min até 1 h (`linha.modelos.auto`). O mapa do Cadastro tem a própria espera (`linha.mapa.auto`): um arquivo que falha não segura o outro, e quem ganha o Cadastro recebe o mapa em cerca de 1 min. Sem mapa publicado, o celular com os dois confere de novo em 6 h. Ficam guardados e funcionam sem internet. Com o receptor **v6** e `MODELOS_CHAVE`, só grava o pacote assinado pela plataforma (ver Modelos assinados pela plataforma, acima).
3. O ADM edita em **Checklist e formulários**: tudo vai para o **Rascunho** (só a diferença sobre a oficial, em `linha.modelos.rascunho`, sobrevive sem sinal e a fechar o app). Chip "Rascunho (n)", desfazer por linha, descartar tudo.
4. **Enviar ao Drive** grava `Checklist/proposta-r<base>-<ID do ADM>-<n>.json` (mesmo rascunho reenviado reusa o arquivo). Plano B: **Gerar QR** (partes `MT1`, lidas em qualquer ordem) e **Baixar arquivo** (`proposta-modelos.json`).
5. Na plataforma (que não lê o Drive): Importações › Importação via celular recebe a proposta, pelo arquivo `Checklist/proposta-….json` baixado do Drive, pelo `proposta-modelos.json` ou pelo QR; Linha 360° › Configuração › **Propostas na caixa** mostra o que muda, pede escolha onde a plataforma mudou depois da base e **aprova** (sobe `cil.rev`, dá o código `<CAT>-1xx` à pergunta nova, registra o histórico). Aprovar duas vezes a mesma proposta não duplica.
6. A nova oficial volta pelo passo 1. Quando ela traz o id da proposta enviada em `aprovadas`, o rascunho se limpa sozinho; oficial nova sem aprovação mantém o rascunho e marca "pode conflitar" onde a plataforma mexeu depois.

**Quem vê o quê.** Todos os celulares: perguntas por categoria (busca, desativadas à parte), Center Line e modelos de formulário, com a ficha completa. Só o celular ADM: botões Editar, Desativar/Reativar, + Pergunta, + Categoria, + Parâmetro, + Modelo e Rascunho; as funções de escrita (`VAC_RASCUNHO`) também recusam fora do ADM.

Testes: `modelos-consulta`, `modelos-rascunho`, `modelos-editor`, `modelos-envio`, `modelos-drive`, `modelos-ponta-a-ponta` (e `modelos-catalogo`, `modelos-form`, `modelos-pacote`, `modelos-aprovar`, `modelos-caixa` na plataforma).

## Dados e limites

- Os dados ficam só no celular: turnos no armazenamento do navegador e fotos no IndexedDB. Limpar os dados do navegador apaga o histórico; use "Exportar histórico" como cópia.
- **A foto do quadro não preenche os números.** Ela vai como evidência no PDF. Ler a escrita à mão exige um serviço de leitura de imagem com internet, que o app não tem (ver [PENDENCIAS](../PENDENCIAS.md), CEL-02).
- O compartilhar com imagem depende do navegador (Chrome no Android). Sem ele, o app salva a imagem e abre o WhatsApp com o texto.
- Um catálogo por turno; uma troca no meio do turno fica para uma próxima versão.
- O turno guarda a meta, o gel e o nome do catálogo do momento em que foi lançado (versão 0.3): mudar a configuração depois não altera turnos já lançados nem os relatórios refeitos deles.
- A configuração do repositório é fictícia (TESTE). O cadastro real é feito no próprio app pelo responsável e enviado por arquivo; ele não entra no repositório.

## App Manutenção (MAN-01, 22/11/2026)

Bloco `celular/manutencao`, no mesmo molde do Meu Turno, para o técnico registrar o **atendimento corretivo**: técnico (da lista), equipamento, modo de falha (ou "outro"), se parou a linha, início e fim, sintoma, causa, ação, peças e situação (concluído ou pendente). Vai dentro do Linha gerado em **Administração › Apps de celular › Gerar Linha.html** com equipamentos, modos de falha e pessoas da manutenção (só ID, nome e turno). **Enviar para a plataforma** mostra o QR e baixa o `.mm.json`; em **Equipamentos › Ordens de serviço › Importar do celular** ele vira uma OS corretiva (concluída ou aberta) com o técnico (ID), detalhe e apontamento; importar de novo não duplica. Os dados ficam só no celular; a foto ainda não vai junto.


**Tempo do atendimento e Salvar (Linha 2.25.0 · plataforma 3.2.88):** "Começou às" fica sempre à vista (linha do tempo do técnico). O tempo fecha por **Duração** (15 min a 4h ou outro tempo; fim = início + duração) ou por **Hora do fim** (duração = fim − início, botão Agora); cada técnico escolhe e o celular lembra (`mm.tempoModo`). Fim depois de agora gera aviso. O pacote segue com `ini`, `fim` e `dur`. **💾 Salvar** na barra grava no celular, volta à lista e diz o que falta (Completar) ou "Completo"; não envia. Teste: `man-duracao`.

**Quanto tempo foi conserto (MAN-TEMPO, Linha 2.43.0, 22/12/2026):** logo abaixo da duração, um toque diz quanto do total foi conserto (Todo o tempo, Só acompanhei, 15, 30, 45 min, 1h ou Outro); o resto é acompanhamento. O pacote ganha `conserto` (minutos) só quando o técnico informa; `ini`, `fim` e `dur` não mudam. Não informar não impede salvar nem enviar. Regras em [FUNCIONALIDADES](../docs/FUNCIONALIDADES.md) › MAN-TEMPO. Teste: `man-conserto`.

**Seleção em lote (Linha 2.26.0 · entregue na versão 3.2.89):** com atendimentos marcados na lista, a barra mostra "N selecionados", ✕ Limpar, **Enviar** (WhatsApp, PDF e PNG dos marcados), **Plataforma** (volta ao menu e abre o Enviar para a plataforma só com os marcados; incompleto aparece com o que falta e fica fora do QR) e **🗑** (apaga só deste celular; avisa os já enviados à plataforma; Desfazer por 8 s). Sem nada marcado, a barra é "Resumo WhatsApp · hoje". Teste: `man-lote`.
Teste: `man-celular`.
- **Home, Equipe ao lado do Histórico e card recolhível (Linha 2.35.0, 17/12/2026):** a barra do Linha ganha o botão **Home** ao lado do Voltar (volta ao menu dos módulos de qualquer tela); a Manutenção perde o botão Trocar de módulo e o botão Rotina do dia (o card Rotina do dia abre a mesma tela; Atividade fora da máquina continua, pois já abre a Rotina em modo fora). Equipe e Histórico ficam lado a lado, as pendências em vermelho leve e a Passagem de turno passa a **Últimos atendimentos da equipe**, abaixo dos atendimentos do técnico, recolhível pelo título (estado em `mm.ptRec`). Testes: `man-passagem`, `app-cel-linha`, `man-rotina`.

## Histórico (antes do contrato de 07/12/2026)

App de celular para o operador lançar a produção do turno. É **independente da [Plataforma](../Plataforma.html)**: os celulares não acessam o servidor da linha, então o app não lê nem grava as bases. Ele usa a mesma lógica da plataforma e entrega o resultado por **WhatsApp**, **PDF** ou, desde a versão 0.4, **de volta para a plataforma** (QR pela webcam ou arquivo).

Bloco `celular/meu-turno` do `Plataforma.html`, HTML, CSS e JavaScript nativos, sem internet (embute a biblioteca de QR qrcode-generator, licença MIT). Teste: `npm run test:celular` ([testes/celular/meu-turno.cjs](../testes/celular/meu-turno.cjs)) e, com a plataforma, [testes/plataforma/mt-celular.cjs](../testes/plataforma/mt-celular.cjs).

## Gerado pela plataforma (0.4 · MT-01, 22/11/2026)

- **Administração › Apps de celular › Gerar Linha.html** embute na Operação o cadastro de hoje: linha, turnos (vigência do dia), catálogos com a meta por hora (PPH × OEE meta mais específica; sem meta de OEE, o PPH), equipamentos, tipos de parada e pessoas (só ID, nome e turno). Cada nome vai com o código do cadastro. Envie o arquivo aos celulares; quando o cadastro mudar, gere de novo e reenvie com o mesmo nome (o histórico do celular continua).
- No app gerado, o operador escolhe o nome na lista (o turno guarda o ID) e cada parada guarda o código do tipo e da máquina.
- **Relatório do turno › Enviar para a plataforma:** mostra o QR (partes de até 450 caracteres, compactadas, que passam sozinhas) e baixa o arquivo `.mt.json` com o mesmo conteúdo.
- Na plataforma, **Produção › Lançamento › Importar do celular** lê os QR pela webcam (ou abre o arquivo), mostra a prévia e grava hora a hora, paradas (tipo e máquina), scrap, operador e observações pelas ações normais do Lançamento. Hora vazia no celular não muda o que está lançado; reimportar não duplica paradas. O gel do celular não é gravado (é da Gestão de Gel).

## Um app só: Linha no celular (APP-CEL fase 2, 27/11/2026)

- O lançador é o bloco `celular/linha`. Sem módulos embutidos, ele avisa que o arquivo é gerado pela plataforma.
- **Administração › Apps de celular › Gerar Linha.html** junta os dois apps já configurados com o cadastro: **Operação** (Meu Turno) e **Manutenção**. No celular, a pessoa abre o arquivo e escolhe o módulo; na tela inicial de cada módulo, **Trocar de módulo** volta à escolha. Opcional: "Abrir direto no último módulo usado".
- Cada módulo é o mesmo app de sempre e guarda os próprios dados (chaves `mt.` e `mm.`); o lançador só escolhe qual abrir (substitui a página pelo módulo; trocar recarrega). Os botões dos arquivos separados saíram da Administração (plataforma 3.2.77), e o "Gerar app com esta configuração" saiu da Operação (Linha 2.14.1).
- Para quem já usa os arquivos separados: abra o `Linha.html` no Chrome, do mesmo jeito; antes, por segurança, use **Exportar histórico**. Se o celular abrir o arquivo por outro caminho (outro app de arquivos), os dados podem ficar em outro lugar: o histórico exportado volta por Importar histórico.
- Teste: [testes/plataforma/app-cel-linha.cjs](../testes/plataforma/app-cel-linha.cjs).

## OEE do turno e do dia (Meu Turno 1.0 · plataforma 1.8.112, 28/11/2026, pedido do responsável)

- **OEE do turno** = produção boa ÷ capacidade; capacidade = PPH nominal do catálogo × tempo disponível do turno (o horário menos as pausas que descontam, cadastradas no turno). É a mesma conta da Produção (o teste `app-cel-oee` confere que a capacidade é igual à publicada); no celular é prévia, e o oficial é o da Produção (outras paradas que descontam, como retrabalho, só entram lá).
- **OEE do dia** = Σ produção boa ÷ Σ capacidade dos turnos até agora (nunca média de porcentagens). No cartão **Dia até agora**, o turno seguinte digita só a **produção boa** dos turnos anteriores de hoje, como está no quadro, e confere o catálogo; a capacidade sai do cadastro. Faltando um turno, o dia fica "—".
- **Plano** (produção ÷ meta do plano) continua separado do OEE. Na mensagem: "Plano", "OEE do turno" (com a meta) e o bloco "Dia até o Nº turno", com ✎ nos turnos informados do quadro.
- A Administração manda no cadastro o PPH nominal, a meta de OEE de cada catálogo e as pausas que descontam de cada turno: gere o Linha.html (ou o cadastro por QR) de novo.

## Mensagem do WhatsApp em blocos (Meu Turno 0.9 · plataforma 1.8.111, 28/11/2026, pedido do responsável)

- Blocos curtos com o título em negrito: identificação, desempenho, paradas (por motivo; a observação de cada parada vai abaixo da tabela), scrap por estação, consumo de gel, hora a hora e observações. Blocos sem dado não aparecem.
- Tabelas entre três crases (fonte monoespaçada no WhatsApp), alinhadas com espaços (`padStart`/`padEnd`, nunca tabulação). Desde a 1.1: até 25 colunas e colunas com ` | ` (acima). Hora como `06h` (06:00 vira link em alguns aparelhos).
- 🟢 produção igual ou acima da meta, 🔴 abaixo (o OEE usa a faixa da Administração, COR-WHATSAPP); sem dado, `—` (ausência não é zero). Dentro das tabelas, desde a 1.1: `OK`, `!!` e `-`.
- A mensagem padrão é o modelo `WA_PADRAO`, o mesmo que a Administração › Apps de celular mostra. Os marcadores novos (`{titulo}`, `{catalogo_codigo}`, `{produto}`, `{nota_unidade}`, `{bloco_paradas}`, `{bloco_scrap}`, `{bloco_gel}`, `{bloco_obs}`) também servem para um modelo próprio, e `{hora_a_hora}` agora é a tabela.

## Correções da auditoria de 28/11/2026 (Linha no celular 0.5, Meu Turno 0.8, Manutenção 0.3 · plataforma 1.8.110)

- **Linha no celular:** cadastro mais antigo (rev menor) não substitui o deste celular; cada módulo espera o próprio cadastro (um pacote só da Operação não libera a Manutenção); as metas de hoje aparecem mesmo sem o plano do mês; escolher o arquivo para a câmera, e o aviso de câmera indisponível não apaga o resultado.
- **Meu Turno:** Reabrir abre o turno reaberto; as ordens do pacote do dia só aparecem no turno do mesmo dia; zero bons com descarte é 100% de scrap; se o celular não gravar (memória cheia), não diz "Turno fechado" e o turno continua aberto; foto que não grava avisa e não trava a tela. **Manutenção:** "Marcado como enviado" só depois de gravar.
- **Página publicada (service worker):** apaga só os caches deste app (linha-*), guarda só resposta 200 da própria origem e só entrega a página (index.html) para navegação.
- Teste: [testes/plataforma/celular-auditoria.cjs](../testes/plataforma/celular-auditoria.cjs). Celular físico continua na homologação.

## Página publicada: o app sempre atualizado (Linha no celular 0.4 · APP-CEL fase 4, 28/11/2026)

- `npm run celular:site` (scripts/celular-site.mjs) monta a pasta `_site` com o Linha (Operação + Manutenção + leitor de QR), o manifesto de instalação, o service worker e o ícone. **Só o código:** nenhum cadastro embutido, e a configuração de exemplo dos apps é trocada por uma neutra (sem nomes de máquinas nem catálogos). Decisão: a TI aceita página pública só com o código (27/11/2026).
- Na página, sem cadastro, os módulos ficam desligados com o aviso; o cadastro entra pelo **QR** ou **arquivo** da plataforma (Atualizar cadastro ou dia). Depois de aberta uma vez, funciona sem internet; com internet, busca a versão nova sozinha.
- **Substituído em 07/12/2026** pela publicação por branch (seção "Página publicada por branch"); não usar Source = GitHub Actions. Texto original: no GitHub, `Settings › Pages › Build and deployment › Source = GitHub Actions`. Depois, ou rode à mão `Actions › App da linha (página) › Run workflow`, ou crie em `Settings › Secrets and variables › Actions › Variables` a variável `PUBLICAR_APP_LINHA` = `sim` para publicar sozinho a cada mudança na main. O endereço aparece no resultado do workflow (algo como `https://<usuário>.github.io/vacutainer/`). Repositório privado precisa de plano que permita Pages; a página publicada é pública.
- No celular: abrir o endereço no Chrome › menu › **Adicionar à tela inicial** (ou Instalar app). No iPhone: Safari › Compartilhar › Adicionar à Tela de Início.
- Teste: [testes/plataforma/app-cel-site.cjs](../testes/plataforma/app-cel-site.cjs).

## Pacote do dia (Linha no celular 0.3, Meu Turno 0.7 · APP-CEL fase 3, parte 2, 28/11/2026)

- Na plataforma: **Administração › Apps de celular › Enviar o dia ao celular (QR)** (ou o arquivo `dia-linha.json`). O pacote sai dos exports já publicados, sem cálculo novo: **ordens e lotes** em aberto (Produção), **plano e meta** (plano do mês e meta de hoje por turno), **ações abertas** (Iniciativas, atrasadas primeiro) e o **resumo de ontem** (OEE, produção, meta e scrap do dia e dos turnos). O que não foi publicado vai como ausente e aparece como "—", nunca como zero.
- No celular: **Linha.html › Atualizar cadastro ou dia** recebe o pacote; o botão **Dia dd/mm** mostra os quatro blocos (só consulta). Na **Operação**, as ordens do dia viram a lista do campo **Lote**; escolher o lote preenche a OP quando ela está vazia.
- Teste: [testes/plataforma/app-cel-dia.cjs](../testes/plataforma/app-cel-dia.cjs).

## Cadastro da plataforma para o celular, sem reenviar o app (Linha no celular 0.2 · APP-CEL fase 3, 28/11/2026)

- Na plataforma: **Administração › Apps de celular › Enviar cadastro ao celular (QR)** mostra o cadastro em QR (as partes se alternam na tela) e **Baixar arquivo (.json)** salva o mesmo pacote (`cadastro-linha.json`).
- No celular: **Linha.html › Atualizar cadastro** liga a câmera e lê as partes (em qualquer ordem) ou abre o arquivo. Grava a configuração da Operação em `mt.cfg` e a da Manutenção em `mm.cfg`; os módulos abrem com o cadastro novo e os turnos e atendimentos do celular continuam. Arquivo que não é o cadastro é recusado com aviso.
- Formato: o mesmo do celular para a plataforma (`MT1:id:k/n:` + `Z` deflate-raw em base64). O Linha.html gerado leva o leitor jsQR (biblioteca/jsqr, Apache 2.0), cerca de 270 KB; o gerador de QR da plataforma é o mesmo do app (qrcode-generator, MIT), lido do modelo do Meu Turno.
- Ainda a testar no celular real: a câmera com o app aberto direto do arquivo no Chrome do Android. Sem câmera, o caminho é o arquivo pelo WhatsApp.
- Teste: [testes/plataforma/app-cel-qr.cjs](../testes/plataforma/app-cel-qr.cjs).

## Mensagem do WhatsApp editável (0.5 · APP-CEL fase 1, 27/11/2026)

- **Administração › Apps de celular › Mensagem do WhatsApp:** modelo com marcadores entre chaves e prévia com valores fictícios. Fica em `parametros.celular.mensagemWhats` e vai embutido no app gerado (`CFG.modeloWa`). Depois de salvar, gere o `MeuTurno.html` de novo e reenvie.
- Marcadores: `{linha}`, `{turno}`, `{data}`, `{operador}`, `{catalogo}`, `{lote}`, `{op}`, `{producao}`, `{plano}`, `{unidade}`, `{aderencia}`, `{semaforo}`, `{paradas_min}`, `{paradas_motivos}`, `{scrap}`, `{gel}`, `{hora_a_hora}`, `{obs}`. Marcador desconhecido fica como está.
- Sem modelo (vazio), o app usa a mensagem padrão de sempre (`txtWA`).
- O rodapé da tela inicial mostra a data e a revisão do cadastro embutido (ex.: "cadastro de 27/11/2026 (rev 8)"), para saber quando a base do celular está velha.
- Teste: [testes/plataforma/app-cel-whats.cjs](../testes/plataforma/app-cel-whats.cjs).
