# Regras por funcionalidade

Estado: vigente · atualizado 2027-01-01

Registro por funcionalidade (ID, módulo, versão e data em que entrou). Cada entrada descreve a regra em vigor. A interface entre a casca e os módulos fica em [CONTRATO-MOTORES](CONTRATO-MOTORES.md).

## SENHA-4 · Senha de 4 números e sessão sem prazo · 01/01/2027

Autorização A1 do [plano de entregas](PLANO-ENTREGAS-2027.md), seção 4.1. A senha do aplicativo do celular não entra aqui.

- **Senha:** 4 números. Iguais (1111) ou em sequência (1234, 4321, 7890) são recusados. Cinco erros bloqueiam o ID naquele computador por 5 minutos. A provisória do administrador também tem 4.
- **Quem tem a de 6:** digita a antiga uma última vez e cria a de 4 na mesma janela. Se não puder criar agora (pasta fora do ar), toca em **Entrar e criar depois**; a janela pede de novo na próxima entrada. Sem acertar a antiga, ninguém passa. No cadastro, a senha nova traz `tam: 4` (campo aditivo); sem o campo, é a de 6.
- **Sessão:** não acaba por tempo. Acaba em **Sair**, em **Trocar usuário** ou quando o cadastro, lido com sucesso, diz que ela não vale mais: pessoa desativada, fora do cadastro ou com a senha mudada em outro computador. O login abre com o motivo, em todas as abas e depois de recarregar. Erro de leitura não derruba ninguém. Quem troca a própria senha continua em todas as abas daquele computador. A sessão guarda a data da senha (`senhaEm`), nunca o resumo dela; a de versão anterior recebe a data sem cair. O que a pessoa deixou na fila fica guardado no nome dela. A sessão gravada por versão anterior (com `ate`) vale até o prazo dela e, vencida, não volta a valer.
- **Edição do cadastro liberada com a senha de edição:** vale em todas as abas até **Bloquear**, **Sair** ou **Trocar usuário**. Entrar de novo, mesmo com a mesma pessoa, começa bloqueado.
- **Virada do turno:** a barra do topo pergunta "Você ainda é Fulano?", com **Sim** e **Trocar**. Em janela de até 1250 px, a pergunta fica numa tira abaixo da barra. Nome comprido encurta com reticências na barra (o nome completo fica na dica) e quebra em linhas na tira. Ela não fecha nada nem impede nada. **Sim** vale até a virada seguinte. Sem turno cadastrado, pergunta 12 h depois. Não aparece na demonstração nem na consulta.
- **Entre computadores:** a sessão e a edição liberada ficam só no navegador. Na pasta não há reserva nem trava, então uma máquina parada ou desligada não prende as outras; quem grava relê e confere o arquivo (contrato 3).
- **Pasta que não responde ao gravar a própria senha:** a janela espera até 30 s e volta a atender, dizendo que a senha não foi confirmada. Ninguém entra antes da confirmação, e a alteração sai da fila: não é gravada sozinha depois. Se a senha já tinha entrado e só a conferência demorou, um aviso diz que ela já vale. Quem recarrega no meio volta à janela do login, com o aviso de que a gravação foi interrompida. A senha trocada em outro computador enquanto a janela estava aberta não é sobrescrita. Depois do prazo, a tentativa para em todo ponto em que esperou a pasta (leitura, trava, backup, conferência): se a pasta volta, ela não grava mais.
- **Senha sem quem a fez:** na fila, sai com aviso e não vale, sem travar as alterações das outras pessoas. Se já está no cadastro, serve para provar quem é, e a pessoa cria outra.
- **Memória do navegador cheia:** as senhas erradas contam também na aba, e o bloqueio acontece, inclusive se o relógio do computador for adiantado com a plataforma aberta; a troca de pessoa que não coube deixa a anterior inteira. Nos módulos, o backup diário feito (Waste e Administração) é registrado como feito, e a "Linha de 80 %" das Paradas liga e desliga.

Limite: 4 números dizem quem é a pessoa; não são proteção forte ([MODELO-DE-ACESSO](MODELO-DE-ACESSO.md)). Testes: `senha-quatro`, `senha-leitura-presa`, `sessao-conferida`, `sessao-sem-fim`, `memoria-cheia`, `tlogin`, `auth`.

## GRAVA-SOZINHA · Gravação que a página faz sozinha · 01/01/2027

Vale para o histórico das versões (Administração), a ação que chega da Reunião diária (Iniciativas), a importação automática do SAP (Gel) e o resumo do dia (Equipamentos, Iniciativas, Linha 360° e Paradas).

- Só sai com quem pode gravar na sessão (`vacPodeSozinho`). Sem ninguém, espera; o Gel só avisa do arquivo novo.
- Se a pessoa sai no meio e a gravação é recusada (`vacRecusaSessao`), a mudança é desfeita na memória e no navegador. Nada fica pendente nem é avisado, e ela se refaz na próxima vez.
- A pendência de uma pessoa que já existia continua inteira. Falha da pasta continua pendente, com aviso.
- A pendência que versões anteriores deixaram assim sai sozinha ao abrir ou na próxima gravação recusada, sem cópia baixada.

Teste: `gravacao-sozinha`.

## GEL-E-WASTE-22 · Gel no dia da Produção, filtro por catálogo e cor do Waste pela meta (01/01/2027; em revisão)

Autorizado pelo responsável: itens A10, A11 e A12 do [plano de 2027](PLANO-ENTREGAS-2027.md), seção 7. Os números do gel seguem a regra de GEL-SEM-PESO, abaixo.

- **Produção, quadro do gel no dia (GEL-QUADRO-DIA):** índice e ganho usam só os turnos com resposta, com o gel, a meta, a BOM e o scrap deles, igual à Gestão de Gel. O quadro, o relatório do dia e o e-mail dizem "X de Y turnos sem pesagem", só dos turnos de catálogo com gel. Dia com todos os turnos respondidos não muda. Registro de gel vazio deixou de valer como resposta. O teórico e os totais do quadro continuam do dia inteiro.
- **Produção, dia lançado pelo total (GEL-DIA-PRODUCAO):** o bloco "Produção do dia" tem "Sem scrap de gel neste dia", só com catálogo de gel, a partir da data de corte e com o dia aberto. Vale apenas no modo Dia. Se houve scrap, a pesagem é por turno; peso já guardado em turno impede a resposta do dia. Sem resposta, índice e ganho ficam "—". Produção, catálogo e resposta do dia exigem a permissão de lançar, na tela e na gravação. Se outra estação pesou o gel antes, a resposta não entra, a pessoa vê o motivo e as outras alterações dela seguem.
- **Gestão de Gel no mesmo dia:** lê a resposta e calcula como "Sem scrap neste dia". A linha do dia é só consulta, com o atalho para a Produção.
- **Campos novos e opcionais:** `lancDia.gel` (`none`, `em`, `por`) na base da Produção, com auditoria, e `gel` na linha `lancadoPorDia` de `porDiaCatalogo`. As versões da base e do export não mudam.
- **Gel, filtro por catálogo (GEL-FILTRO-CATALOGO):** o scrap pesado de um catálogo que não rodou no dia entra no filtro dele: ganho, consumo, custo, gráfico e turno em que foi pesado. O índice fica "—", porque não há tubo. A soma dos filtros por catálogo é o total. Sem produção no dia, nada entra, como no total.
- **Waste, cor (WASTE-LEITURA):** o padrão da cor do MUV é a meta; o sinal do valor continua como opção em Configurações. Período em que a meta não cobre todos os meses fica sem cor de meta e diz "meta em N de M meses, sem semáforo". Ordens e componentes, que não têm meta própria, seguem o sinal. Na Administração, o MUV sem meta também fica sem cor. A comparação é em centavos: MUV igual à meta é dentro, no Waste, na Administração, na Reunião diária e no celular.
- **Waste, filtro de linha:** o filtro da Visão Geral troca a meta só no painel. Mensal, por tipo de ordem, TV, Qualidade e Fechamento somam todas as linhas e usam a meta de todas.
- **Waste, Fechamento:** mesma regra do painel, com a coluna "Meta do MUV" (dentro ou acima). Mês fechado compara o MUV congelado. Com a tela em dólar, o MUV, a meta e o oficial aparecem convertidos pela cotação do mês; sem cotação, "–" e sem cor.
- **Waste, leitura:** valor longo diminui para caber no cartão. "De onde vem o desvio", que repete os cartões, começa recolhido; a escolha da pessoa fica guardada.
- **Não mudou:** MUV, desvios, metas e exports do Waste; consumo, teórico, estoque e FIFO do Gel.
- **Testes:** `gel-dia-producao`, `gel-dia-total-tela`, `gel-dia-estacoes`, `gel-filtro-catalogo`, `waste-leitura` e `waste-cor-centavos`.

## EQUIPE-NA-OPERACAO · Linha: o recado do turno anterior chega sozinho ao celular que só usa a Operação (28/12/2026; em revisão)

Só lia os turnos da equipe quem usava os Indicadores ou a Manutenção, ou o celular ADM. Agora o celular com operador escolhido, perfil com Operação e Drive configurado lê o mesmo resumo (`Gestao/equipe`).

- **Quando:** ao abrir o Linha ou a Operação, quando o sinal volta (também com a Operação aberta) e a cada 15 min. A volta do sinal também busca os Indicadores e os modelos com qualquer módulo aberto. Nunca menos de 5 min entre duas tentativas, mesmo reabrindo. Só relê o dia que mudou, dos últimos 8 dias.
- **O que fica no celular:** só os turnos, sem produção, em `linha.recado.equipe`, à parte dos Indicadores. O arquivo do dia no Drive é um só e passa inteiro pela rede; atendimentos e rotinas são descartados ao chegar.
- **Sem resposta do Drive, ou Drive desligado:** fica o que já chegou, sem aviso na tela. Dia ilegível no Drive não segura os outros: é pedido de novo quando mudar ou depois de 1 h. Outro Drive não mostra o recado do anterior. Precisa do receptor v4 ou mais novo.
- **Conta o perfil de hoje (LINHA-BAIXA-SOBRA, 01/01/2027):** o celular que já abriu os Indicadores ou a Manutenção e hoje só mostra a Operação deixa de baixar os Indicadores e passa a ler só o recado. O índice dos modelos só é consultado com o Checklist no perfil; com o Cadastro, o índice e o mapa. Mapa, modelos, índice da equipe e cada dia dos Indicadores são independentes: um arquivo recusado pelo Drive não segura os outros, e nos Indicadores a falha continua escrita. No celular ADM, que publica em seguida, a primeira falha para a rodada, como antes.
- **Não mudou:** quem usa os Indicadores ou a Manutenção lê como antes, uma vez por rodada. Perfil sem Operação não pede nada. Receptor e permissões são os mesmos.
- **Teste:** `equipe-operacao`.

## CAIXA-UNICA · Importações › 07: uma caixa de entrada para tudo o que vem do celular (plataforma 4.0.30, 02/01/2027)

A caixa recebe num lugar só turnos, paradas do painel, atendimentos, rotinas, checklists e propostas de modelos e de cadastro, por QR, arquivo ou `ADM/tudo.json` do receptor v9. Ela não grava base: cada página dona grava a sua.

**Na tela**

- **Quadro por tipo:** chegaram, gravados, faltam e o próximo passo. No pé da caixa de cada página há o link para a página seguinte, sem voltar a Importações.
- **Gravado:** só quando o registro está na base e a pasta confirmou. Durante a gravação aparece "Gravando na pasta", na lista e no aviso do clique, em turnos, paradas, rotinas, atendimentos e OS. Turno ou parada que outra estação cobriu no mesmo instante volta a pendente até a pasta confirmar de novo (TURNO-COBERTO e PAR-COBERTA; testes `caixa-revisao` 14 e 15, `par-pasta` 7b e 7c). Se o registro sair da base, o item volta a faltar e pede conferência. O que foi apagado da página não entra no botão de gravar todos: só volta um a um. Vale também na outra estação: a Produção guarda o dia excluído, e Equipamentos usa a auditoria da base (últimos 5.000 registros).
- **Já há versão mais nova gravada:** a base tem uma edição mais nova que a deste item, também nas paradas do painel. Não falta gravar e não aparece como Gravado.
- **Relógio de celular adiantado:** a hora dita pelo celular nunca vale depois da hora em que a versão chegou ou foi gravada. Parada do painel: se a versão da base diz ser mais nova, mas foi gravada antes desta edição, não dá para saber. Ela fica em Faltam, com as duas versões e as horas delas na linha, e só entra com a confirmação de quem grava (nunca no Gravar todas). Limite: gravada na base depois da hora falsa, a versão adiantada passa por mais nova.
- **Cópia antiga restaurada:** com a base da pasta lida, o item gravado que está nela em versão mais antiga (checklist também sem os pedidos da liderança), ou que não está mais, volta a faltar, um a um. Vale para turno, parada, rotina, atendimento, checklist e propostas. Corrigido depois no computador continua gravado. Antes de a base ser lida, nada muda.
- **Sem permissão ou sem entrar:** só consulta. Os botões ficam travados e a tela diz por quê.
- **Listas longas:** até 200 linhas por grupo, com o total escrito. O botão de gravar todos vale para todos.

**O que entra e o que vale**

- **Mesmo registro por caminhos diferentes:** entra uma vez. Vale a edição mais nova, e a hora da edição nunca passa da hora em que chegou. Celular mais de 5 min adiantado só prova que a edição foi antes de chegar. Se isso não basta para saber qual é a mais nova, a pessoa escolhe vendo as duas: na página dona, se já estava gravado; em Verificar manualmente, se ainda está na caixa. No checklist vale a maior `rev`. Com a mesma `rev`, vale o arquivo juntado por último, e o pedido da liderança já recebido não se perde.
- **Pedido da liderança depois de gravado:** o checklist volta a faltar. A Linha 360° acrescenta só os pedidos novos, sem mexer nas respostas. O pedido que só um dos arquivos tem soma na caixa, em qualquer ordem de chegada; o que já está nela não se repete nem volta ao valor antigo. Cada pedido é de uma pergunta: dois pedidos iguais em perguntas diferentes são dois (teste `caixa-revisao` 16).
- **Duas abas no mesmo instante:** se outra aba recebe uma versão mais nova enquanto esta marca a que conferiu, a nova continua pendente, em todos os tipos (teste `caixa-revisao` 17).
- **Um atendimento, uma OS:** na gravação, Equipamentos relê a base e compara `origem.ref`. Se outra estação já criou a OS, usa a dela.
- **Rotina e atendimento rápido:** vale a edição mais nova. Mesma hora com dado diferente, ou registro corrigido no computador, só um a um e com pergunta. Campos aditivos na base: `rev` (hora da edição no celular) e `assin` (assinatura do conteúdo) e, só com o celular adiantado, `chegou` (quando chegou; também na revisão da OS e no `celular` do turno). Registro sem eles e com dado diferente também pergunta.
- **Navegador apagou os dados com a página aberta:** a lista volta pela memória da página, mas sem o conteúdo dos checklists. O gravado continua gravado; o que falta gravar aparece como problema e pede o arquivo. Abrir o mesmo arquivo de novo devolve o conteúdo (testes `caixa-nucleo` 11 e `caixa-revisao` 23).
- **Gravado que chega de novo:** igual não muda nada; mudado volta a pendente, sem o nome e a hora de quem gravou a versão anterior.
- **Versões diferentes com a mesma hora:** cada uma gera a sua pergunta, também a terceira. Sem entrar, não dá para responder.
- **Turno sem hora de edição:** a caixa o reconhece na base pelo conteúdo (`assinaturaPacote`). O que foi gravado antes da 4.0.30 sem essa hora precisa de um Gravar a mais.
- **`tudo.json`:** registro ausente não quer dizer apagado. Só a lista `apagados` apaga, e a página dona (Produção ou Equipamentos) avisa se o apagado ainda está na base dela, mesmo sem o item na caixa. Registro editado depois de apagado não conta em Equipamentos. Checklist cancelado no celular depois de importado (entrou aguardando conferência) gera o aviso na Linha 360°, até alguém cancelar a execução ali.
- **Item tirado da lista:** deixa uma marca. O `tudo.json` do dia seguinte não o traz de volta; o QR ou o arquivo só dele traz. A tela diz quantos ficaram fora e oferece **Trazer de volta**. Sem entrar, Remover e Trazer de volta ficam travados.
- **Registro fora do formato:** fica de lado, com o motivo e Remover. O resto segue. Vale também para o que já estava guardado, menos o já gravado. Entram aqui o turno sem dia ou sem a unidade da produção (`u`; o Linha manda `mil`), a parada do turno sem minutos, a rotina sem dia ou com ação sem minutos, e a parte do pacote que devia ser lista e não é. A unidade nunca é suposta.
- **Em branco é ausente:** hora ou scrap `''` vale como não informado, nunca zero. Ação de rotina com 0 min não entra, e a linha diz quantas.
- **Versão nova fora do formato:** continua à vista quando a antiga boa é lida de novo. Sai quando chega uma boa igual ou mais nova.
- **Tipo desconhecido:** fica na caixa como Não reconhecido, até 500; a tela diz quantos ficaram e quantos não couberam. Dois com o mesmo código e conteúdo diferente ficam os dois (teste `caixa-nucleo` 8). **Versão mais nova:** o pacote inteiro é recusado, com o aviso de atualizar a plataforma.
- **Arquivo cortado:** é recusado inteiro.
- **Outra linha:** a tela pergunta quando nenhum equipamento nem catálogo dos registros está no cadastro. Nome de linha diferente só gera aviso, porque o nome no celular pode estar antigo. O `tudo.json` não diz a linha.

**Onde fica guardado**

- **IndexedDB `vacCelCaixa`** deste navegador (`.demo` na demonstração), no lugar do `localStorage`. As fotos do cadastro continuam em `vacCelArq`.
- **Passagem da caixa antiga:** tudo numa transação, e a antiga só é apagada depois da confirmação. Interrompida no meio, recomeça na próxima abertura. Caixa antiga ilegível não é apagada: a tela avisa.
- **Duas abas:** cada mudança é aplicada ao que está guardado na hora. Uma aba não apaga o que a outra recebeu.
- **Cheio ou negado:** nada daquela vez entra e a tela diz que não guardou. **Apagado com a página aberta:** a tela avisa e oferece Guardar de novo; o corpo do checklist precisa ser aberto de novo.
- **É deste navegador.** Não substitui o `tudo.json` no Drive.

**Contrato de `vacCelCaixa`** (`comum/interface`), base da entrega 17

| Uso | Regra |
|---|---|
| `await pronto()` | Espera a leitura e o que outra aba mudou. Nunca falha; veja `estado` (`lendo`, `ok`, `negado`, `apagada`) e `erro`. |
| `await guarda(P)` | Caminho das telas. Só termina com tudo guardado; se falha, nada entrou. `receber(P)` responde na hora, mas só vale depois de `await r.gravou`. |
| `lista(tipo)`, `pendentes(tipo)`, `item(k)` | Cópias, da memória. Tipos: `mt`, `pa`, `mm`, `rt`, `ck`, `md`, `cd`, `x`. |
| `await corpo(k)` | Documento inteiro do checklist. O item traz só o resumo. |
| `situacao(i)` | `gravar`, `validar`, `espera`, `problema`, `conferir`, `gravado`, `superado` (a base tem versão mais nova), `nada` ou `x`. **"Gravar tudo que está certo" usa só `gravar`.** `conferir` (estava na base e saiu) é sempre escolha de uma pessoa. |
| `painel()`, `proximo(aqui)`, `DONAS` | Contagem por tipo e ordem das páginas donas. |
| `marcarVarios([[k, st, extra, p]])` | Uma gravação para muitos. Com `p`, o pacote usado, um registro mais novo que chegou no meio continua pendente. |
| `confere(tipo, na)` | A página dona diz se o item está na base. Só responde "não está" com a pasta confirmada. É o que marca gravado. |
| `aoMudar(f)` | Avisa quem desenha; devolve a função que desliga. |

- **Quem grava:** `CelImp` e `ParCel` (Produção), `EqImp` (Equipamentos), `CelCk` e `ModProp` (Linha 360°) e `CadPasso1` (Administração). A entrega 17 chama esses caminhos; não grava base de outra página (contrato 1).
- **Muitos de uma vez:** `EqImp.emLote` grava em fatias curtas, com uma cópia da fila e uma marca na caixa por fatia. Serve de modelo.
- **Quem assina (AUTOR-ESPERA):** quem clicou, na base e na caixa. Se a pessoa muda entre duas fatias, a gravação para: o que entrou fica com quem clicou, o resto continua na caixa e a tela diz quantos. Quem espera a pasta antes de marcar passa a pessoa do clique em `gravado(k, ok, erros, ref, p, eu)`. Trazer de volta também confere a pessoa antes de a caixa guardar.
- **Não mudou:** fórmulas, bases, exports e o que o celular envia.
- **Medida:** 30 dias cheios (90 turnos, 1.800 atendimentos, 210 rotinas e 2.400 paradas; 4,2 MB), na máquina de teste com pasta: receber 1,0 a 1,6 s, com a tela presa no máximo 0,45 s; gravar os 90 turnos 1,4 a 1,9 s, com a tela presa até 0,8 s; criar 1.350 OS 1,1 a 2,4 s, presa até 0,3 s. Computador da fábrica não medido.
- **Testes:** `caixa-nucleo` (guarda, duas abas, cheio, negado, apagado, passagem interrompida, ordem), `caixa-unica` (modo normal com pasta), `caixa-revisao` (duas estações) e `autor-na-espera equip-caixa` (troca de pessoa no meio do lote).

## LINHA-DATAS · Linha: uma barra de data na Manutenção, na Operação e nos Indicadores (01/01/2027; em revisão)

Uso: [LEIAME](../CELULAR/LEIAME.md) › Datas. A barra é uma só (`window.VAC_DATA`, em `celular/linha`); cada módulo decide o que mostra e o que grava no dia.

- **Dia errado.** Fora de hoje, a data ganha borda âmbar e a faixa diz em que dia a pessoa está, com "Ir para hoje". Na Manutenção, "Atendimento na máquina" e a aba Atender perguntam a hora e o dia antes de criar. O rascunho da Rotina é do dia e de quem usa o celular.
- **Virada.** Sem rascunho, a tela segue o dia novo. Com rascunho, fica no dia dele e avisa. Na Operação, hoje é o dia do turno de agora: de madrugada, o dia em que ele começou. O limite de 7 dias para lançar conta desse mesmo dia, na barra e em Outro turno.
- **Já enviado.** Mudar atendimento, rotina ou turno que já foi, por QR ou pelo Drive (`VAC_LINHA_BK.foi`), marca "alterado após o envio" (`alteradoEm`, só no celular) e reenvia com o mesmo ID. Quando o Drive recebe, a marca vira "correção no Drive". Reabrir pergunta. O que ainda estava em andamento não conta como correção. O aviso `alt` do pacote do turno continua só para o que foi à plataforma.
- **Fim acima de 24 h.** "Agora" em atendimento de outro dia diz quanto daria e pede a data e a hora do fim. Parada longa de verdade confirma.
- **Drive.** Além dos últimos 7 dias, vai sozinho o registro de até 60 dias atrás lançado ou corrigido nesses 7 dias (`bkJanela`). O receptor não mudou.
- **Memória cheia.** A rotina que não gravou volta ao que está guardado: a tela não diz "fechada" nem mostra a linha.
- **Não mudou.** Fórmulas, turnos, pacotes e contratos.
- **Limites.** Relógio adiantado não é percebido sem internet; atrasado em relação ao cadastro, avisa. Corrigir dia com mais de 60 dias sai por QR, arquivo ou backup completo. O PDF automático continua só nos últimos 7 dias.
- **Teste.** `linha-datas` (M1 a M11, O1 a O3 e I); `linha-turno-extra` (7 dias); `imp-celular` (turno de 7 dias atrás na Produção).

## PAROU-AGORA · Paradas do operador: painel (4.0.24, Linha 3.2.0), confirmação do líder e entrada na Produção (4.0.25, Linha 3.3.0) · 01/01/2027

O operador marca, o líder decide e a Produção grava. Passo a passo: [LEIAME](../CELULAR/LEIAME.md) › Paradas.

**Operador**

- **Quem vê:** pessoa identificada, com `perfis[].celular.par`. Sem o campo, só o perfil com `OPER` no código. Cadastro recebido antes não mostra o painel. Abre direto, salvo se a pessoa escolheu outro módulo em "Abrir direto no último módulo"; Home leva ao menu.
- **Registro:** `parada` do [RECEPTOR-V9](../CELULAR/RECEPTOR-V9.md), um `id` por parada, que não muda ao fechar nem ao corrigir. Guardado em `linha.par` antes de aparecer na tela e enviado depois do prazo de Desfazer. Uma parada aberta por vez para cada pessoa no celular.
- **Hora:** a duração sai das horas guardadas. Fim antes do início vale o início. Parada sem volta pertence ao turno em que começou.
- **Tipo:** `parametros.celular.painel = { parada, manutencao, insumo, outro }` (aditivo) com códigos do cadastro. Tipo desativado vai vazio. O motivo é texto à parte e não troca o tipo.
- **Resposta do Drive:** `antigo` (vale outra versão) e `fora-da-janela` (data do celular errada) viram aviso na parada, que fica no celular até ser acertada. Na data errada, acertar cria o registro no dia certo e apaga o outro.
- **Leitura negada:** erro ao ler as paradas ou a pessoa nunca é lista vazia nem "ninguém". O painel não mostra PRODUZINDO sem ter lido. Nada é gravado por cima, a tela avisa e tenta de novo.
- **Relógio:** o erro vem da hora do Drive. Se o relógio pula com a parada aberta, ela fica com `rel` e pede para conferir a hora.
- **Duas abas:** a folha compara o que mostrava com o que está guardado. Se mudou, avisa antes de salvar.
- **De outra pessoa:** a parada continua com o `porId` do dono. Quem encerra fica na observação ("Encerrada por …").
- **Backup:** o pacote `linha-plataforma` leva `par` (aditivo; a plataforma ignora). Volta pelo `id`, a mais nova vence; `linha.par.fora` guarda os `id` retirados deste celular, que não voltam. O que voltou (`ver`) passa pelo `regLer` antes de ser enviado: apagada no Drive sai, volta que já está lá vale, e a marcada aqui fica em `nao` com aviso.
- **Resposta do líder:** aparece na lista do operador. O celular dele lê só os dias das próprias paradas.

**Líder** (celular, `window.VAC_LIDER` em `celular/linha`; tela na Operação)

- **Quem confirma:** `perfis[].celular.conf` (aditivo). Sem o campo, `LIDER`, `SUP` e `ADMIN`. O celular ADM também confirma.
- **Decisão:** registro `decisao` do receptor v9, um por parada. Parou a linha (com a máquina que causou), Só a máquina ou Juntar. Vale a mais nova pelo servidor; quem respondeu antes é avisado. Voltar para sem resposta é a decisão apagada.
- **Guardado** em `linha.lid`: paradas e decisões lidas dos últimos 7 dias, a fila do que falta enviar e o que já foi à plataforma. Sem sinal, a resposta espera e vai sozinha.
- **Operador corrigiu depois:** com outra hora ou outra máquina, a parada volta ao líder como "Mudou depois da sua resposta" e vai à plataforma sem decisão. Fechar a que estava aberta e pôr observação não derrubam a resposta. A decisão leva as horas e a máquina que o líder viu (`inicioEm`, `fimEm`, `causaMaq`).
- **Sem resposta:** aparece no que falta ao fechar o turno, sem impedir, e fica fora do OEE.
- **Microparada:** abaixo de `parametros.limiteMicroMin` (vai no cadastro do celular; 5 min se vazio), recolhida. Celular e Produção comparam o tempo exato, sem arredondar.

**Entrada na Produção** (`ParCel` e `Actions.paradaCelular`, em `motor/oee`)

- **Caminho:** o de sempre. Enviar para a plataforma › Importações › 07 › Gravar na Produção. O pacote `linha-plataforma` ganhou a lista `pa` (aditiva), com a parada e a decisão juntas.
- **Parou a linha:** um evento só, com início e fim, na máquina que causou, dividido entre as horas pelo cálculo que já existe. Guarda `paradaCel` (ID de origem), `porId` e `decPorId`. Nenhuma fórmula nem classificação mudou: o OEE é igual ao da mesma parada digitada.
- **Só a máquina:** fica em `db.paradasCel` (aditivo) e aparece na faixa da máquina na Linha do tempo. Não entra no OEE nem nas categorias da linha.
- **Comparação:** com toda parada do mesmo horário, também a digitada. Pede Juntar ou São duas. Em São duas, cada parada é gravada inteira e o motor conta a união uma vez; se uma muda ou sai, a outra não perde minutos. Com parada lançada só em minutos, se a hora passar da duração dela, não grava.
- **Soma por tipo, por máquina e exports:** usa os minutos de cada parada, como nas simultâneas que já existiam. Duas de 30 min com 15 em comum somam 60 por tipo e 45 no OEE.
- **Pausa e abono com horário:** saem da parada, como na digitada à mão. 08:50–10:20 com pausa 10:00–10:15 entra como 08:50–10:00 e 10:15–10:20 (75 min em tudo). Se a pausa mudar depois, pede gravar de novo. Toda dentro da pausa ou do abono, ou com menos de 1 minuto: não entra, diz por quê e fica em Não entraram no turno, fora dos pendentes. Troca de turno não divide a parada.
- **Escolha feita na Produção** (Juntar, São duas, máquina ou tipo): vale só enquanto a hora, a decisão e a máquina do celular não mudarem. Depois, pergunta de novo; a máquina nova do líder vence, com aviso.
- **Fora do turno:** fica em falta, com o motivo, e entra quando o turno existir. Menos de 1 minuto não entra no lançamento.
- **Caixa:** só diz gravado depois que a pasta confirma. Conflito, backup, recarga antes de gravar ou alvo do Juntar apagado: a parada volta a pendente. Gravação coberta por outra estação no mesmo instante (limite conhecido): a página relê cerca de 2,5 s depois (com a pasta mais lenta que isso, ao voltar à janela ou em até 60 s), avisa e a parada volta a pendente até a pasta confirmar de novo ou a pessoa resolver o conflito (testes `par-pasta` 7b e 7c).
- **Muitas de uma vez:** Gravar as paradas prontas faz uma gravação só. A lista mostra até 200 linhas por grupo.
- **Turno fechado:** fica em Chegaram depois. Entra só depois de reabrir o turno.
- **Sem repetir:** uma linha em `db.paradasCel` por parada. Reenvio igual não faz nada; decisão trocada corrige ou tira o que estava lançado. Parada mudada à mão no Lançamento pede confirmação.
- **Não mudou:** Lançamento à mão, importação dos turnos e exports.
- **Testes:** `par-regras`, `par-falhas`, `par-painel`, `par-painel-falhas`, `par-painel-adm`, `par-lider`, `par-corrige`, `par-oee` (prova com números) e `par-pasta` (com pasta e 2.400 paradas).

## RECEPTOR-ACESSO · Drive: convite, chave por celular, senha, registros, junção e publicação · receptor v9 (01/01/2027; em revisão)

Regra, formato e limites: [RECEPTOR-V9](../CELULAR/RECEPTOR-V9.md). Só o receptor; o app e a plataforma entram nas entregas 9 a 16 e 21.

- **Não mudou:** as ações da v8 com os tokens respondem e gravam igual, fora as quatro restrições da seção 2 do contrato.
- **Junta e publica sozinho, depois de `prepararJuncao`:** `ADM/tudo.json` a cada 6 h e `ADM/atualizacao.json` a cada 15 min, ou na hora pelo celular ADM. Em falha, vale o arquivo anterior. Relógio adiantado, do celular ou do computador, não vence a correção feita depois.
- **Testes:** `receptor-acesso`, `receptor-registros`, `receptor-juntar`, `receptor-publicar` e `receptor-versoes` (o app atual com os receptores v6 a v9).

## IND-BLOCOS · Indicadores em 4 blocos (01/01/2027; em revisão)

- **Tela:** Indicadores › Resumo em Produção, Perdas, Gel e Pendências. Todo cartão abre o detalhe; sem dado, o detalhe diz por quê.
- **OEE, Produção boa e Scrap:** por turno e o OEE dos 7 dias do calendário até o dia aberto. Dia que não chegou é "—".
- **Plano:** plano, feito, falta e ritmo. Passou do plano, a linha vira "Acima do plano".
- **Waste:** mês, meta, diferença e as 3 piores ordens do mês, pelo mesmo critério do cartão (MUV ou líquido). Ordem com ganho não entra. Ordem sem cotação fica fora e é contada à parte.
- **Gel:** disponível, cobertura, barris vencendo em até 7 dias (vence hoje entra), vencidos à parte e o saldo total por local (os 8 maiores e a soma dos outros). Sem cor, porque não há meta. Gel nunca importado e sem barril é "sem dado", não zero.
- **Ações:** abertas e atrasadas. A lista com responsável e prazo continua em Iniciativas.
- **Hora:** Waste e Gel mostram quando cada um foi gravado (`em`), não a hora do pacote.
- **Vencimento do gel:** contado pela validade de cada barril no dia em que o pacote sai, com a regra da página do Gel, e não pelos dias gravados. O peso é o da última gravação. O cartão mostra as duas datas, para quem abre o celular dias depois. O que a lista do Gel já não alcança (gravação antiga com aviso curto) é "—".
- **Contas:** falta e diferença saem da plataforma (`pacoteGestao`); o celular só mostra. A largura das barras é só desenho.
- **Dados (aditivos, versões iguais):** `estado.plano.falta`; `estado.waste.dif`, `em`, `piores`, `semCot`, `semCambio`; `estado.gel`. O Gel publica `exports.vencendoAte`, o prazo do aviso: contado da gravação; se alcança menos de 7 dias, o celular mostra o prazo usado. Pacote antigo abre como antes, com Gel "sem dado".
- **Teste:** `gestao-blocos`.

## GEL-VENCE-HOJE · Vencimento do gel na data de hoje (plataforma 4.0.29, 01/01/2027)

O export do Gel traz os dias e as contagens do momento em que gravou. Lido dias depois, somava barril já vencido em "vencem em 7 d".

- **Regra única (`vacGelVence` e `vacGelNoDia`, bloco `modulo/core/gel-no-dia`):** conta pela validade na data de hoje. Vence hoje ainda não venceu. O export e a base não mudam.
- **Usam:** Reunião diária, cartão "Vencendo" e pendências do Gel na Administração, pendências e Resumo da linha na casca (tela, CSV e HTML), detalhe do lote no Waste e Indicadores do celular (`pacoteGestao`).
- **Reunião de um dia passado:** a linha do Gel é "agora" em qualquer dia, como antes. O número do dia da decisão fica em "Fotografar números" e não muda.
- **Gravado hoje:** cartão e pendências aparecem como o Gel publicou. Gravado antes: o total continua o da lista, com "inclui N vencido(s)", e o prazo é o que a lista ainda alcança (60 dias gravados há 10 viram 50).
- **Sem dado:** o que a lista já não alcança é "—" ou "sem dado de hoje", nunca zero. Se ela não chega até ontem, a pendência diz "pelo menos N barril(is) vencido(s)" (4.0.30), porque outros podem ter vencido depois do fim dela.
- **Limite:** o prazo crítico do Gel só sai no texto da pendência urgente. Sem ela, os barris a vencer ficam como atenção, sem supor 30 dias.
- **Teste:** `gel-vence-hoje`.

## LOTES-CELULAR · Lotes, setup e troca de catálogo nos Indicadores (01/01/2027; em revisão)

Pedido do responsável: ver no celular o início e o fim dos lotes, o tempo de setup e a troca de catálogo. O celular só mostra.

- **Tela:** Indicadores › Resumo › **Lotes e trocas**. O cartão conta lotes diferentes, como a aba Lotes: A, B, A, C são 3. O toque abre a lista do dia: lote, catálogo, início, fim e duração; e as trocas, com o tempo, se foi de lote ou de catálogo, e o setup lançado no turno. No último dia recebido, mostra também o dia seguinte até a importação. No alto, a hora da última importação do servidor e até que hora vão os dados.
- **De onde vem cada número:** nenhum é calculado de outro jeito. Da aba Lotes vêm o dia, a contagem e o catálogo (se o lote mudou de catálogo, vale o que ela mostra). Da aba Setup (`setupDados`) vêm as trocas, com o tempo, o dia e o setup ligado a cada uma. Um setup que a aba liga a duas trocas aparece nas duas, e a segunda diz que é o mesmo. Setup que ela não liga a nenhuma troca aparece à parte.
- **Casos:** o lote que cruza o turno ou o dia aparece em cada dia em que rodou, com a data quando não é a do dia. A troca sai uma vez, no dia da aba Setup: a que começa às 05:30 e termina às 06:20 fica no dia anterior, longe do lote seguinte. Lote que volta a rodar diz isso. O último lote não tem fim nem duração, só a última caixa. Troca acima do limite de setup do servidor diz "longa".
- **Sem dado:** "—", nunca zero. "Nenhum lote rodou" só aparece quando o registro cobre o dia inteiro, sem buraco de mais de 30 min. Dia com buraco diz de que hora a que hora não há registro; lote ou troca que atravessa um buraco avisa. Nestes dois casos só conta buraco com mais de 30 min de turno produtivo. Setup lançado sem a hora do fim sai com "—", nunca "0 min".
- **Sem registro não é falta de importação:** o período importado acaba na última linha do CSV, então linha parada e importação que falta ficam iguais na base. A tela diz "sem registro do servidor depois das 20:00: linha parada ou falta importar", sem afirmar nenhuma das duas.
- **Dia em andamento:** enquanto o dia de produção corre, também de madrugada, o que vem depois do último registro não é falta. A lista guarda até que hora ia (`aberto`) e a tela diz, se ela for vista depois.
- **QR, arquivo e Drive:** o QR leva os lotes de hoje e de ontem (sem dado de hoje, dos 2 dias anteriores), para não passar de 1 parte a mais com 5 lotes por dia. Nos outros dias vai só o aviso de que a lista vem no arquivo. O arquivo leva todos. O Drive leva os que o celular ADM já recebeu: quem lê o QR todo dia completa a semana; depois de dias sem ler, o arquivo traz o que falta.
- **Qual lista fica:** a que a Produção fez por último, em qualquer ordem de chegada: QR, arquivo ou Drive, pacote velho ou novo. A data do pacote não conta. Na mesma base, vale o número da gravação (`v`), que não depende de relógio. Sem ele, ou em outra base, vale a data da lista (`em`), limitada à hora do recebimento quando vem do futuro: um relógio adiantado não segura a lista errada. Pacote sem lotes não apaga nada. Se o QR avisa de uma lista mais nova e de outro conteúdo (`h`), a tela diz que ela vem no arquivo ou pelo Drive.
- **Importação desfeita:** a última lista recebida fica, com o aviso "A Produção não tem mais registro deste dia". Uma lista nova tira o aviso.
- **Limite:** se alguém voltar à mão uma cópia antiga da base da Produção, sem usar Restaurar, o número da gravação recua, e a lista já recebida fica até ele passar do que era. O mesmo acontece ao conectar uma pasta vazia com a base da Produção na tela e aceitar criar a base nela: a base nova é a da tela, com a mesma identificação (`baseId`), e o número volta a 1.
- **Importar de novo** muda só os dias em que algo mudou: a hora da importação vai no retrato do momento (`estado.lotes`), e a data da lista não conta como mudança. O Drive não reenvia os outros dias.
- **Dados (aditivos, `exportsVersion` continua 1):** a Produção publica `exports.lotesDia` (10 dias, até 30 lotes por dia). O pacote `linha-gestao` leva `dias[].lotes` e `estado.lotes`, este com o dia de hoje. App antigo ignora os campos; pacote antigo abre sem a lista. A lista só existe depois que a Produção gravar uma vez nesta versão.
- **Não mudou:** OEE, paradas, aba Setup, aba Lotes, Lançamento e bases.
- **Teste:** `gestao-lotes` (do CSV do servidor ao celular, com gabarito escrito à mão, um sorteio que compara o pacote com as abas Setup e Lotes, e outro de chegadas fora de ordem em dois celulares e no Drive).

## LINHA-AUTOR-TARDIO · Linha: a pessoa muda no meio de uma operação (28/12/2026; em revisão)

Vale quem tocou, com nome e ID lidos no toque. O toque seguinte já é da pessoa nova.

- **Ativar avisos:** se a pessoa muda antes da inscrição, ninguém é inscrito e a tela diz "A pessoa deste celular mudou. Ative de novo.". A limpeza desse pedido não apaga o endereço que a pessoa nova acabou de criar.
- **PDF de vários técnicos e de rotina sem técnico:** vai à pasta de quem tocou, com ID e nome (`Técnicos/9002 João`), a mesma dos outros PDFs. Homônimos ficam em pastas separadas. Sem ninguém escolhido, `Sem técnico`.
- **Envio automático dos itens:** leva quem usava o celular no começo do envio. Antes, se o dono do atendimento entrasse nesse meio, a marca "Continua no próximo turno" que ele fez em outro celular sumia do Drive.
- **Indicadores publicados pelo celular ADM:** o índice diz quem começou a publicação, mesmo que outro ADM entre ou ele saia.
- **Não mudou, porque ninguém usa esse ID:** `ajustes.json`, o cadastro do checklist e a configuração dos avisos publicados pelo ADM. Cada ajuste já leva o próprio autor.
- **Teste:** `linha-autor-tardio` (a espera fica presa até a troca, sem depender de tempo).

## LEITURA-ATRASADA · Leitura começada antes de trocar de pasta não vale depois · plataforma 4.0.14, Produção 3.2.12 (27/12/2026; em revisão)

- A Produção relê a base e o cadastro sozinha. Se a pessoa abre um arquivo, sai da pasta ou troca de pasta enquanto a leitura corre, o que chega depois é ignorado. Antes, o OEE sumia, o abono era recusado com "Cadastre um tipo de parada" e a base da pasta podia tomar o lugar da aberta.
- Erro real de leitura continua avisando. A pendência fica guardada para a pasta de origem.
- Limites, em PENDENCIAS › LEITURA-OUTROS: os outros módulos e a troca de pasta no meio da conferência de uma gravação. Teste `prod-leitura-atrasada`.

## AVISO-PRAZO · O prazo de um aviso não apaga o seguinte · plataforma 4.0.8 (27/12/2026; em revisão)

O aviso da casca some sozinho em 7 segundos. Cada prazo apaga só o próprio aviso. Antes, se o prazo de um vencia junto com o pedido do próximo, o novo era apagado sem aparecer: quem entrava no lugar de outra pessoa podia não ver "O texto que outra pessoa não salvou foi descartado". O texto era descartado do mesmo jeito; faltava só o aviso. Teste: `casca-aviso-prazo`, que força essa ordem.

## FIM-ANTES · O alerta do Lançamento oferece "Produção encerrada antes" · plataforma 4.0.9, Produção 3.2.9 (27/12/2026; em revisão)

Quando o plano acaba antes do turno, as horas que sobram viravam "sem produção" e quem lançava era levado a registrar parada. O aviso agora oferece o mesmo "Produção encerrada antes" do Abono.

- **Onde.** Na Validação e na janela de Fechar turno ou dia: no aviso de intervalos sem produção informada ou, se digitaram 0 depois do fim do plano, no de cobertura baixa. A linha acima do botão diz a hora em que o plano termina.
- **Ação.** Abre a janela do Abono já preenchida, do fim do plano ao fim do turno, com as horas e os minutos que vão ser abonados. Nada é gravado antes de Salvar abono; a gravação, a permissão e a auditoria são as do Abono (`Actions.saveAbono`).
- **Outra estação.** Ao salvar por esta janela, a Produção relê a pasta e confere o caso de novo. Se o turno ou o plano mudou (produção depois do fim, plano estendido, turno fechado), nada é gravado e a janela diz o que mudou. Durante a conferência, Cancelar, ✕, Esc e clique fora esperam, e a janela diz que está conferindo. Se a pasta não responde em 10 segundos, a janela destrava, mantém o preenchido e diz que nada foi gravado; a resposta tardia não grava. O Abono aberto pelo botão dele não relê antes de salvar.
- **O mesmo prazo nas outras telas (CONFERE-SEM-PRAZO, 28/12/2026).** Concluir turno, comentário do relatório e Segurança e qualidade também conferem a pasta antes de salvar. Sem resposta em 10 segundos, a tela diz que não deu para conferir e o que não foi feito ("O turno não foi concluído" ou "As respostas não foram salvas"), o preenchido fica, e a leitura que chega depois não grava nada. "✓ Salvo" só aparece depois da conferência. Teste `prod-confere-prazo`. Com outra gravação em curso, a conferência espera por ela dentro dos mesmos 10 segundos (CONFERE-GRAVANDO). "Turno concluído", "Comentário salvo" e "✓ Salvo" só aparecem com a gravação confirmada na pasta; até lá a tela diz que está guardado neste navegador e ainda não confirmado na base, porque a escrita pode já ter chegado. O prazo é um só, do toque ao aviso. Em conflito, a faixa manda resolver em vez de prometer o envio. Teste `prod-confere-gravando`. O comentário fica preso ao relatório em que foi escrito, mesmo que a pessoa abra outro durante a espera (NOTA-TROCA, teste `prod-nota-troca`).
- **Aviso de gravação** (pelo alerta e pelo botão do Abono). "Abono salvo" só com a gravação confirmada na releitura do arquivo. Se a pasta falha ao ler ou ao gravar, ou não termina de gravar em 10 segundos: "Abono guardado neste navegador, ainda não confirmado na base", e a gravação é tentada de novo. Se, na volta, o turno já mudou, o abono aberto pelo alerta não entra e o aviso "Alterações suas que a base não aceitou" diz o motivo. Limite: se a página for fechada antes de gravar, reaplicar a cópia guardada segue o caminho comum, sem conferir o fim do plano.
- **Fim do plano.** O maior fim entre as ordens que tocam o turno: o fim real apontado ou, sem ele, o previsto. O início sugerido é esse, e não a última caixa do servidor: se a linha parou antes de o plano acabar, esse trecho continua como perda. A janela mostra a última caixa, quando há, e avisa se a produção da ordem ficou abaixo da prevista.
- **Hora cortada pelo fim do plano.** A produção lançada nela precisa caber na capacidade até o fim do plano (o PPH e os descontos que o motor já usa, menos a parada com perda de Disponibilidade nessa hora, como o setup). Se passa, a linha produziu depois do fim e o botão não aparece.
- **Hora toda abonada.** Tem 0 min planejado e deixa de contar como "sem produção informada" (`Engine.faltaProducao`), também pelo Abono comum ou por outro desconto que cubra a hora inteira: Validação, Concluir turno, Fechar turno e dia (e os alertas guardados no fechamento), `ausentes` do resumo publicado e "apontamento incompleto" do SQDCP. A hora abonada em parte e a hora sem meta continuam contando. OEE, Pendências, Confiabilidade, Excel e relatórios não mudam.
- **Ordem sem fim.** Deixa o plano incompleto se é deste dia. A de dia anterior, já sucedida pela ordem deste turno, e a de outro mês sem datas não contam.
- **O botão não aparece:** ordem do turno sem data ou sem hora de fim, ou turno sem ordem; hora cortada com mais produção do que cabe; outra ordem que segue até o fim do turno; produção ou caixa do servidor depois do fim do plano, também no turno seguinte do dia; parada ou abono com horário depois do fim; parada só em minutos que possa estar nesse trecho; "Produção encerrada antes" já lançada; hora extra depois do turno; dia ou turno fechado; turno sem produção; perfil sem permissão de lançar ou sem sessão; hoje, antes da hora em que o plano termina.
- **Fora desta entrega.** Modo Dia, turno lançado pelo total e turno importado: não há hora para conferir. O Abono continua disponível como antes.
- **Não mudou.** Fórmula do OEE, abono, plano, turnos, classificação de paradas, exports e formato das bases.
- **Teste.** `fim-antes` (modo normal, clique real, resultados escritos à mão): evento, auditoria e resultado do dia iguais aos do botão do Abono, cancelar sem gravar, turno que cruza a meia-noite, borda exata da hora cortada (outra velocidade, troca de catálogo, setup, depois da meia-noite, caixas do servidor), outra estação com a janela aberta, falha de leitura e de escrita, leitura lenta e cada caso sem o botão.

## RECADO · Transmissão, recado do turno anterior e rótulo do Waste no celular · plataforma 4.0.8, Linha 3.1.0 (27/12/2026; em revisão)

- **Arquivo do colega (CEL-04):** um turno ou atendimento vazio, sem ID ou fora do formato recusa o arquivo inteiro. O turno também precisa estar fechado, com a data do fechamento; o atendimento precisa ter data válida (início ou, sem ele, criação). Observação, operador, lote, ordem e categoria que não são texto também recusam. A mensagem diz quantos e por quê, e "Nada foi recebido". Atendimento em andamento é válido: a Transmissão o envia assim. Arquivo sem nenhum item também é recusado; o QR privado pode levar só a configuração do Drive.
- **Ao transmitir:** o que o outro celular recusaria (por exemplo, turno de uma cópia importada sem a data do fechamento) fica de fora, e a tela diz qual e por quê. O resto vai. Reabrir o turno e fechar de novo resolve.
- **Faltou memória ao receber:** turnos, atendimentos e rotinas são gravados cada um por si, inteiros ou nada. A tela "Recebido em parte" (ou "Nada foi salvo") lista o que ficou e o que não ficou. Receber de novo não duplica.
- **Recado do turno anterior:** a abertura da Operação mostra as observações do turno anterior e quem escreveu (nome atual pelo ID), abaixo do cartão do turno e do aviso de turno aberto. Recado longo fica em 3 linhas, com "Ver tudo". Anterior é o turno do cadastro que terminou até 60 min antes ou depois do começo do atual (sem nenhum, o último que terminou), mais o que começou depois dele: turno extra e turno sobreposto, como o administrativo. Havendo mais de um, cada recado aparece com o turno e o autor. Recado mais antigo não aparece; sem recado, não há cartão. Turno ainda aberto diz isso. Quem abre a Operação só para concluir não vê.
- **Mesmo turno em duas cópias:** é um só pelo ID, mesmo com o operador corrigido. Vale o fechado por último; no empate, o deste celular, salvo se a equipe já o tem reaberto. Turno apagado neste celular não volta pela equipe (guardado por 10 dias, só neste aparelho; Desfazer desfaz).
- **Limite:** se o turno foi reaberto na origem e a equipe ainda não recebeu isso, nada no celular mostra a reabertura: aparece o recado do último fechamento conhecido.
- **De onde vem o recado:** turnos guardados neste celular, recebidos pela Transmissão ou da equipe, pelo Drive. O celular que só usa a Operação também recebe sozinho (EQUIPE-NA-OPERACAO).
- **Waste do mês nos Indicadores:** o rótulo é "MUV total do mês", porque o valor e a meta são o total do mês em R$. A conta não mudou.
- **Teste:** `transmissao-recusa` (pacote válido; cada campo obrigatório retirado, um por vez, sozinho e junto de item bom; memória cheia em cada lista e nas combinações, com nova tentativa; envio sem o que seria recusado); `mt-recado` (R1 a R21, com o Linha.html gerado pela Administração, pessoa desativada e leitura negada); `gestao-tela` (rótulo do Waste).

## OEE-CASOS-RAROS · Número ausente aparece como "—", nunca como 0 · Produção, Administração e Gel (01/01/2027; em revisão)

Nenhuma fórmula mudou. Os números do cenário de demonstração são idênticos aos de antes (`prod-numeros`).

- **Turno em branco com o outro não programado.** O dia fica sem número e fora do período, como já era com o outro turno programado (antes, 0%). Com todos os turnos não programados, ou com as outras horas todas abonadas (nada falta lançar), é 0%. Zero digitado é lançamento. O recorte só do turno não programado também continua 0%.
- **Meta de OEE vazia.** Meta de OEE, meta operacional, meta diária, desvio e atendimento saem "—" e sem cor em telas, TV, relatórios, e-mail, Excel e resumo publicado (`null`, não 0; `exportsVersion` continua 1). Basta uma hora do recorte com capacidade e sem meta, ou com produção e sem vigência nenhuma (capacidade 0), para a meta do recorte inteiro ser "—": somar só parte dela dava meta baixa e verde falso. O OEE aparece igual. Hora toda abonada tem meta 0 de verdade e não entra nessa regra. Vale também no hora a hora com quadro: a hora não fica verde com o dia em "—". A Administração (`oeePublicado`, `oeePer`: cartões, relatório, boletim e Reunião diária) e a Gestão de Gel (`GelProd.metaDe`) fazem o mesmo ao ler o período; no Gel, a meta própria (Parâmetros › Gel), se preenchida, continua valendo. Pendências lista como "sem meta" também a meta cadastrada sem OEE.
- **Motivo na tela.** Onde a meta sai "—", a tela diz quantos dias e quais: "1 dia sem meta: 10/11" (até 3 datas e "+N"). Produção (telas, TV, relatórios, e-mail, Excel, SQDCP), Administração e ficha do dia. O dia citado é o do turno sem meta: se a noite de 12/11 não tem meta, a meta de OEE de 13/11 também sai "—" (as peças da madrugada estão nele), mas o aviso diz 12/11, e a meta diária oficial de 13/11, que só soma as horas dele, continua. Nesse caso o resumo publicado leva o campo opcional `semMetaDias` em `porDia`. O Início ainda diz só "Meta não publicada para este recorte"; no celular, "sem meta" no cartão do dia.
- **Produção em hora toda abonada.** A conta não muda: as peças entram sem capacidade e o OEE sobe. Há um alerta por hora no Lançamento, na conferência de fechamento e em Pendências ("Produção em hora abonada", informativo, fora do contador).
- **Pendências olha o período aberto.** Cobertura baixa e produção em hora abonada usam o De e Até da Produção (antes, 7 dias fixos). O período aparece escrito. As listas vão por mês, do mais novo para o mais antigo, com 10 dias à vista e "Mostrar mais", que não refaz a conta.
- **Gel (GEL-COR-RESTO).** Na Administração, baixa mais de 8% abaixo do teórico (a faixa da Gestão de Gel) fica sem cor, com "baixa incompleta". A ficha do dia mostra o desvio em %, não em kg.
- **Limites.** Zero digitado no dia seguinte com a virada em branco não mudou (mexe na regra da madrugada). Fotografia de fechamento antigo não é reescrita. Dia sem vigência tem capacidade 0: a Produção soma as peças dele no OEE do período e a Administração, não; os dois números podem diferir até a meta ser cadastrada (já era assim).
- **Teste.** `oee-casos-raros` (modo normal, resultados escritos à mão) e `nomes-fora-de-escopo` (motores, código comum e celular: nenhum nome usado sem estar declarado na página).

## N-OEE · Um OEE só: dia sem lançamento fora da conta em toda tela · plataforma 4.0.5, Produção 3.2.6, Administração 3.1.10 (27/12/2026; em revisão)

O resumo publicado, a Administração e o celular já deixavam fora do OEE o dia criado e não lançado. As telas da Produção, o Excel e a casca contavam esse dia com produção zero, e o mesmo período aparecia com dois números. Agora todos usam a regra do resumo publicado, numa função só (`Engine.semLancamento`, `turnoSemLancamento`, `diasLancados`, `foraDoOee`). A fórmula do OEE não mudou.

- **Regra.** Fica fora o dia em que nenhum intervalo tem quantidade e nada foi recebido da madrugada anterior (no modo Dia, a quantidade do dia em branco). **Zero digitado é lançamento e conta**; turno "sem produção" e dia importado também seguem como antes. Dia fora não soma capacidade, meta, tempo, paradas nem perda. Período só com dias em branco mostra "—".
- **Turno em branco de dia lançado.** Conta no total do dia; no recorte por turno, sai. Por isso os turnos e o total podem diferir, e as visões por turno dizem quantos turnos ficaram fora.
- **Aviso visível.** Visão geral, Paradas, Histórico, Semanal, Mensal, Painel, relatórios e a gaveta do dia listam os dias fora e o motivo: só com parada, só com scrap ou fechado em branco (se não produziu, digite 0). O aviso também diz quantos minutos de parada ficaram fora: o total de Paradas apontadas é o do OEE; o Pareto mostra todas as paradas.
- **Excel e CSV.** O dia em branco continua na lista, sem número nas medidas do Resumo e de Turnos (antes, zero); o turno em branco também sai vazio em Turnos. Abas e colunas são as mesmas. As paradas e o scrap digitados nesses dias continuam nas abas Paradas e Scrap.
- **Scrap parcial.** Quando há scrap informado, mas falta em algum turno com produção, Scrap, Qualidade e Performance levam o selo "parcial · falta em N turno(s)". O número não muda. O resumo publicado ganha `scrapParcial: true` em `porMes`, `porDia` e `porDiaTurno`, só quando falta (opcional e aditivo; `exportsVersion` continua 1), e a Administração mostra "parcial". Sem nenhum scrap informado, a Qualidade por catálogo e por família é "—", não 100%.
- **Projeção do mês.** Dias realizados são os lançados. O dia de hoje criado e ainda em branco conta como restante.
- **Casca.** O OEE e a meta do Início ignoram o dia em branco. Não calculam nada novo: com um só dia lançado no período, vale a taxa dele.
- **Limites.** (1) Turno que passa da meia-noite: a divisão entre os dois dias não mudou; o dia lançado que recebe a madrugada de um turno em branco ainda soma a capacidade dela. (2) A Gestão de Gel não mudou e trata o turno em branco pela regra dela. (3) A fotografia gravada em fechamento antigo não é reescrita: um dia fechado em branco pode mostrar 0 na fotografia e "—" no cálculo atual. (4) Turno da noite (22h às 6h) com zeros digitados depois da meia-noite, quando o dia seguinte foi criado em branco: esses zeros pertencem ao dia seguinte, que sai do OEE com eles, e o Mensal sobe (no exemplo de 1.600 peças, de 20% para 80%). Lance o dia seguinte para o tempo voltar à conta.
- **Simulador do plano.** Sem scrap informado, a performance da família é OEE ÷ Disponibilidade, embora a tela mostre "—" em Qualidade e Performance. Desde a entrega 23 (DEC-SIM-SCRAP, autorizado em 01/01/2027) isso vale também para o dia lançado por dia (modo Dia); antes a família caía em 100%. Família sem nenhuma performance no período continua em 100%, com aviso.
- **Ordem do PCP e programação do Gel (SIM-PLANO-F3).** Na Simulação do plano, a ordem do PCP colada no Plano do mês aparece como está, ao lado da sugerida com as mesmas ordens (cada ordem é um lote). **Mandar ao Gel** abre Programação e simulador com a lista para conferir; quem grava é o Gel. A mesma ordem, lote e catálogo não entra de novo, nem com duas estações gravando a mesma lista. Lote sem ordem vem desmarcado, e a lista mostra o que o Gel já tem no período. O que não entra (sem quantidade, repetida, catálogo desconhecido) aparece com o motivo. Testes `sim-plano-ordens` e `gel-programa-pcp`.
- **Mapa da Linha 360° (MAPA-PULA).** Tocar num ponto mostra a ficha sem voltar ao topo; **Voltar ao mapa** traz o ponto de volta. O layout não mudou: em tela larga a ficha fica ao lado; nas menores, embaixo. Teste `linha-mapa-pula`.
- **Início.** O scrap de um dia sem produção lançada também fica fora da soma, e o cartão "Scrap informado" diz quantos dias ficaram fora.
- **Teste.** `um-oee` (modo normal, resultados escritos à mão): compara realizado, reportado, real, Painel, Mensal, Semanal, Histórico, TV, SQDCP, Excel, Administração, casca e pacote do celular.

## N-CONF · Confiabilidade do OEE considera a perda explicada · plataforma 4.0.6, Produção 3.2.7 (27/12/2026; em revisão)

Os cartões "Confiabilidade do OEE" e "Confiabilidade do apontamento" da Visão geral diziam "Alta" num dia em que o Lançamento mostrava a Qualidade do apontamento como "crítico". Agora usam o mesmo veredito do Lançamento (`Engine.pointingQuality`), sem limite novo.

- **Regra.** Perda explicada = minutos de parada apontados ÷ perda total. Crítico por cobertura dá **Baixa**; só abaixo do mínimo dá **Média**. É crítico quando a cobertura fica mais de 30 p.p. abaixo do mínimo, ou abaixo do mínimo junto com divergência acima do limite. Divergência sozinha não rebaixa. As regras anteriores (hora em branco, scrap, servidor, turno aberto) continuam, e vale o pior nível.
- **Recorte.** Vale o período e os filtros de turno e catálogo, como no cartão Cobertura do apontamento: um dia bem explicado pode compensar outro. As pendências antigas continuam contadas no dia inteiro.
- **Parada que o filtro não alcança.** Parada sem turno (filtro de turno ou catálogo) e parada sem horário de turno importado (filtro de catálogo) ficam fora do recorte, mas a perda não. Por isso vale o melhor caso: a perda explicada do recorte mais todos os minutos que ficaram fora, na mesma régua do Lançamento. Se nem assim chega ao mínimo, o nível cai como sempre. Se chega, não rebaixa. Nos dois casos o cartão diz "N min de parada fora do filtro; perda explicada entre X% e Y%". Se o recorte sozinho já atinge o mínimo, não há aviso. Parada de fora que desconta do tempo planejado reduz a perda, como no total do dia. O cartão Cobertura do apontamento não mudou e ainda mostra o número baixo.
- **Modo Dia.** Com a produção do dia lançada, as horas em branco não são pendência, porque esse modo não as usa: antes dava Baixa com "16 hora(s) sem produção". É correção de mensagem, não critério novo. Sem a produção do dia, nada muda; num período misto, contam só as horas dos dias Hora a hora.
- **Sem dados.** Recorte sem resultado (nenhum dia lançado, por exemplo) e sem pendência mostra "Sem dados", sem cor.
- **Texto.** Diz o motivo: "79,00% da perda explicada (mínimo 80,00%)", com "nível crítico" quando for o caso. Se o arredondamento igualar os dois números, aparecem mais casas ou "menos de".
- **Não mudou.** Fórmula do OEE, Lançamento, exports e formato das bases.
- **Limite.** No modo 2 da Performance (padrão), a divergência costuma passar do limite quando falta explicação; por isso, abaixo do mínimo, "Baixa" é mais comum que "Média".
- **Limite.** No modo 2, uma parada sem turno que desconta do tempo planejado e fica fora do filtro pode levar uma "Média" a "Baixa". É raro, e o cartão mostra a faixa de X% a Y%.
- **Pendências.** O clique abre a lista de cobertura baixa do período aberto na Produção (desde OEE-CASOS-RAROS; antes, só 7 dias).
- **Dia em andamento.** Desde a N-HOJE, o nível usa o mesmo recorte do OEE: a hora que ainda não entrou na conta não é falta; a hora pulada antes da última lançada é.
- **Limite.** Abonar pode piorar o nível em casos raros. O abono reduz a perda total e o tempo planejado; a perda explicada sobe, mas a divergência pode passar do limite. Visto: de Média, com 53,86% explicada, para Baixa, com 70,80%. Segue a regra aprovada (abaixo do mínimo junto com divergência acima do limite é crítico).
- **Teste.** `confiabilidade-perda` (modo normal, resultados escritos à mão, nos dois cartões).

## GEL-SEM-PESO · Sem pesagem do scrap, o Gel não diz "100, na meta" · plataforma 4.0.16, Gel 3.1.7 (27/12/2026; em revisão)

Critério aprovado pelo responsável em 26/12/2026. Testes: `gel-sem-peso`, `gel-sem-scrap-dia`, `gel-soma-bate` e `gel-resposta-scrap`.

- **Resposta do turno:** pesagem completa ou "Sem scrap neste turno". Índice de uso, ganho sobre a BOM e "contra a meta" somam gel, meta, BOM e scrap só dos turnos com resposta, com o aviso "X de Y turnos sem pesagem" (Y = turnos com tubos bons). Sem nenhuma resposta: "—, falta pesar". Onde todos responderam, o número é o de sempre.
- **Regras mantidas:** pesagem pendente em algum turno deixa o dia inteiro fora do índice; scrap informado para o dia, sem turno, responde pelo dia inteiro.
- **Dia só pelo total, sem turnos (registro do Gel):** o bloco do dia tem "Sem scrap neste dia", com o mesmo campo `none` do turno, em `turns._dia`. Peso digitado depois desmarca. Se o dia passar a ter turnos com tubos, digitados ou da Produção, a resposta do dia deixa de valer, a tela avisa e cada turno responde por si.
- **Dia com dois catálogos e parte dos turnos pesada:** o catálogo de cada turno vem da Produção (`porDiaCatalogo`); sem ele, a divisão é proporcional aos tubos.
- **O que é resposta:** 0 digitado na balança vale como "Sem scrap". Dia só com o total pede a resposta do dia ou de todos os turnos ativos. Turno com dois catálogos e "sem scrap" só num deles, ou com o registro de gel vazio da Produção, fica sem resposta.
- **Filtro de turno:** scrap lançado para o dia, sem turno, aparece como "—" com esse motivo.
- **Calculadora:** a média e "Contra a projeção" usam só os dias com resposta; "Atingido" segue sobre a projeção inteira, com "N dias sem pesagem".
- **A soma bate:** o ganho total é a soma por dia, por catálogo e da cascata. Catálogo com scrap pesado e sem tubo nos turnos com resposta fica sem índice ("—"), mas o gel dele entra no ganho. Na previsão de fechamento, catálogo sem ganho medido fica "—" e fora da soma, com aviso.
- **Não mudam:** consumo, teórico, gel real usado, custo, scrap relativo, estoque, FIFO e formato da base.
- **Export (`porDiaGel`):** `indice` e `savingKg` são `null` sem resposta; `turnos` e `turnosSemPesagem` são campos novos e opcionais. O `schemaVersion` não muda.
- **Gráficos do Gel:** o desenho usa a largura real da coluna; em 1366 px a letra tem 11 px ou mais.

## N-HOJE · No dia de hoje, o OEE conta até a última hora lançada · plataforma 4.0.13, Produção 3.2.11, Gel 3.1.6, Administração 3.1.13 (27/12/2026; em revisão)

Uma hora a 80% com 15 em branco aparecia como 5%, porque as horas que ainda não chegaram contavam como perda. Critério do responsável (26/12/2026): no dia de hoje, o OEE conta só até a última hora lançada, com o selo "faltam N horas"; encerrado o dia, conta tudo. A fórmula (Disponibilidade × Performance × Qualidade) não mudou, só o recorte de tempo.

- **Hoje.** Dia não fechado com a data da planta, ou o dia de ontem enquanto o último turno dele não acabou (turno das 22h às 6h: até as 6h). "Pendente de conferência" não é encerrado. Fechado e reaberto hoje volta a ser dia em andamento.
- **Última hora lançada.** Fim do último intervalo com quantidade digitada, no dia todo. Zero digitado é lançamento. Hora pulada antes dela, e turno anterior em branco, contam como perda. Hora adiantada vale o que foi digitado, com aviso. Só parada ou só scrap não é produção lançada: "—", como na N-OEE.
- **Selo.** "até 07:00 · faltam 15 horas (3 já passaram sem lançamento)". A segunda parte impede que atrasar o lançamento esconda uma hora ruim; fica visível ao lado do OEE, não só na dica. Sem hora faltando, sem selo. Conta horas, não intervalos: a hora dividida conta uma vez, o turno lançado pelo total conta as horas dele, e a fração que sobra vale 1 hora (6,5 h aparecem como 7). A hora pulada antes da última lançada não entra no selo; ela já baixou o OEE.
- **Selo junto do número.** Todo OEE do recorte tem o selo no mesmo cartão, linha de tabela ou quadro. Gráfico conta com o aviso da página; na TV, no relatório e no SQDCP, onde não há esse aviso, o selo vai embaixo do gráfico. O atendimento diz "meta até agora". As tabelas do relatório ganham a última coluna `Situação do OEE` enquanto o dia está em andamento; no Excel, o selo e a nota da parada vão nela e os números continuam números, que somam. No Excel do Gel essa coluna é fixa: vazia nos dias encerrados.
- **Conferência.** A lista "Turnos para conferir" e a janela Conferir usam o turno inteiro, porque é o que o fechamento grava, com a frase "turno inteiro, como será fechado" e sem selo.
- **Parada depois do corte.** O cartão mostra o total lançado e quanto conta: "120 min · 0 contam no OEE até 07:00". Nas tabelas da tela, "120 (0 no OEE)"; em Relatórios › Tabelas e no Excel, 120, com a nota na última coluna.
- **Gel.** O OEE do dia, da semana e do período sai das linhas do dia publicadas pela Produção (`porDia`), não da soma dos turnos: o turno em branco sai sem capacidade em `porDiaTurno` e sumia da conta. Vale também para dias passados e fechados: o número deles no Gel muda e passa a ser o da Produção (decisão de 27/12/2026; média de turnos não vale). A meta segue a mesma regra. Com filtro de turno ou catálogo, o cartão diz que o OEE é do dia.
- **Virada da hora.** A cada 15 s a tela compara a situação de agora com a de quando foi desenhada, e se redesenha se mudou; painel recolhível que a pessoa abriu continua aberto.
- **Abono e "Produção encerrada antes".** Hora toda abonada sai de "faltam"; hora abonada em parte continua. Abono só depois do corte não muda o OEE de agora. O alerta de produção encerrada antes e a conferência dele olham o dia inteiro.
- **Contam inteiros:** dia fechado, dia passado, turno fechado com o dia aberto, turno "sem produção", modo Dia (não há hora lançada) e dia importado.
- **O que acompanha o recorte.** Meta em peças ("meta até agora"), meta de OEE ponderada, cor, capacidade, perdas, paradas com horário (só os minutos dentro dele) e confiabilidade. Parada e abono sem horário entram pela fração das horas contadas. O scrap entra inteiro. Semana e mês em curso usam o mesmo recorte de hoje.
- **Cor da Produção boa.** A meta escrita continua a operacional, arredondada na hora (800 vira 1.000), que é a que o operador vê. No dia em andamento, a cor compara com a meta sem arredondar até agora: 800 peças com OEE de 80% ficam verdes nos dois cartões. Hora ajustada pela compensação segue a meta escrita. A frase, o percentual e a diferença seguem o valor escrito ("80%", "−200 peças da meta"), como na N-COR. Vale também com todas as horas lançadas e o dia ainda aberto. Dia passado ou fechado não muda. Semana e mês em curso tiram o arredondamento só de hoje. No resumo publicado, é o campo opcional `metaCor` dentro de `hoje`.
- **O que fica do dia inteiro.** Meta diária oficial, compensação, plano do mês, projeção, limite de scrap aceito, conferência e retrato do fechamento, importação, Pareto e lista de paradas. No código, quem precisa do dia inteiro pede `{ inteiro: true }` a `Engine.computeDay`.
- **Peças fora de turno (servidor).** Não têm capacidade. Com o dia andando, contam na produção boa e ficam fora do OEE; o selo diz quantas entram ao encerrar o dia.
- **Virada.** A tela aberta troca sozinha para o dia inteiro à meia-noite, ou no fim do turno da noite, sem perder o que está sendo digitado. O OEE pode cair nessa hora se faltou lançar.
- **Na dúvida, o dia inteiro.** Relógio, chave ou campo ilegível nunca dá o número melhor.
- **Resumo publicado.** Todos os campos de sempre continuam do dia inteiro (`exportsVersion` 1). Entra o campo opcional `hoje` em `porDia`, `porDiaTurno`, `porDiaCatalogo` e `porMes`, e `kpisHoje`, só com o dia em andamento: `em`, `valeAte`, `ate`, `faltam`, `partes` (em `fins`, o fim de cada hora que falta) e os números do recorte. Quem mostra usa `vacOeeHoje` (`modulo/core/oee-hoje`), que só aceita o campo com agora < `valeAte` e `em` ≤ agora, com folga de 30 minutos no mesmo dia da planta (decisão de 27/12/2026: diferença de minutos entre computadores é comum; diferença grande é suspeita); lido no dia seguinte, vale o dia inteiro.
- **Onde aparece.** Produção (Lançamento, operador, Visão geral, gaveta, Histórico, Semanal, Mensal, Painel, TV, SQDCP), Início, Administração (cartões, TV, Reunião diária, relatório, newsletter), Gestão de Gel (também a linha por turno do gráfico de OEE) e ficha do dia.
- **O que sai do sistema** leva a data, "até 07:00 de 15/11/2026": relatórios, PDF, e-mail, texto, newsletter, fotografia da Reunião e resumo gravado pela Administração. No Excel e no CSV da Produção vai na coluna `status`, sem mudar colunas.
- **Não mudou.** Na Produção: fórmula, dia passado, dia fechado (no Gel, ver acima), turnos, madrugada, classificação de paradas, metas, formato das bases, pacotes do celular e tempo programado do Paradas.
- **Limites.** (1) Turno ainda não começado segue "—", com a meta do turno inteiro. (2) Depois das 6h, o resumo gravado durante o turno da noite deixa de valer até a próxima gravação da Produção. (3) O melhor ou o pior dia do período pode ser hoje, com o selo. (4) Computador mais de 30 minutos atrasado em relação ao de quem gravou, ou ainda no dia anterior: a Produção dele mostra o recorte, mas Início, Administração e Gel mostram o dia inteiro, sem selo, até o relógio alcançar.
- **Teste.** `oee-hoje`, `oee-hoje-export`, `oee-hoje-consumo`, `oee-hoje-textos`, `oee-hoje-cor` (cor da Produção boa) `oee-hoje-juntos` (com as entregas da 4.0.11), `oee-hoje-telas` (conferência, parada depois do corte, horas do selo, virada da hora), `oee-hoje-varredura` e `oee-hoje-varredura-resumo` (todas as telas e saídas no cenário difícil: T1 em branco, T2 em andamento e parada depois do corte) e `oee-hoje-estacoes` (relógio atrasado, digitação na troca de turno, duas abas) e `oee-hoje-gel-dias` (45 dias sorteados: Gel = Produção), em modo normal, com resultados escritos à mão, e `oee-hoje-chamadores`, que falha se surgir um uso novo de `computeDay`, `periodResult` ou `aggF` fora da lista conhecida, um apelido deles ou `inteiro: false`.

## N-COR · O mesmo OEE com a mesma cor em toda tela · plataforma 4.0.7, Produção 3.2.8, Administração 3.1.11, Gel 3.1.5 (27/12/2026; em revisão)

A Produção e o Início pintavam o OEE pela faixa da Administração (verde, amarelo, vermelho). Situação da linha, relatório, TV, Reunião diária, newsletter, ficha do dia e Gestão de Gel usavam regras próprias: 72% com meta 77,5% saía amarelo num lugar e vermelho no outro. Agora todos usam `vacSemaforo` (comum/bases), que lê Administração › Parâmetros › Semáforo.

- **Regra.** Valor ÷ meta: verde a partir do "verde" (padrão 100%), amarelo a partir do "amarelo" (padrão 90%), vermelho abaixo. Com "Usar amarelo" desligado, só verde e vermelho. Sem valor ou sem meta, sem cor. A borda exata conta como atingida (72% com meta 80% é 90%: amarelo). Faixa gravada em parte usa o padrão no campo que falta, também na Produção (`ProdCad`).
- **Onde.** Administração: Situação da linha, OEE do mês, relatório, TV, Reunião diária e newsletter (`corMeta`), com PDF e Outlook. Todos os módulos: ficha do dia. Produção: o PDF do relatório pinta a atenção de amarelo escuro (antes, vermelho). Gestão de Gel: cartões, painel, TV, registro do dia, relatório e gráfico de colunas, com a legenda "Na faixa de atenção". Resumo publicado da Produção: "OEE do mês" e "Produção × meta" em `exports.kpis` podem trazer `warn` (texto num campo que já existia; `exportsVersion` continua 1).
- **Produção boa** usa a mesma faixa contra a meta operacional. Como essa meta é arredondada, a cor dela pode diferir da do OEE.
- **A cor não é o único sinal.** A frase diz "dentro", "na meta" ou "abaixo da meta" pelo valor, não pela faixa: com verde a partir de 95%, 74% com meta 77,5% é verde e continua "abaixo da meta". Vale também no Início (cartões e legenda) e na Produção (Visão geral, selos, dica dos gráficos, histórico do plano e e-mail), e a legenda do verde passa a dizer "a partir de 95% da meta". O valor e a meta aparecem juntos; os dois cartões de OEE do Gel mostram a meta usada.
- **Meta usada no Gel.** A cor e a meta escrita saem da meta do período mostrado (dia, turno, semana ou coluna do gráfico). A média de 30 dias fica só onde não há período. Se a meta muda dentro do gráfico, a linha "Meta do período" acompanha. Período sem OEE mantém a linha e a legenda, com a meta publicada.
- **Meta de OEE vazia** com PPH preenchido: a Visão geral da Produção mostra "Sem meta vigente", com meta e desvio "—", e as colunas de OEE ficam sem cor de meta (antes, "Na meta" em verde).
- **Gel baixado × teórico.** Com teórico e nenhuma baixa, o cartão mostra -100,0% sem cor, com "sem baixa registrada" (antes, verde). Desde GEL-COR-RESTO, abaixo de -8% também fica sem cor.
- **Não mudou.** Números, valor das metas, conta da média de 30 dias do Gel, SQDCP (só verde e vermelho), ritmo em "Agora na linha" e app do celular (os Indicadores mudaram depois, em COR-CELULAR).
- **Limites.** A Reunião diária por turno não mostra meta e fica sem cor. A Reunião e a ficha do dia leem o OEE publicado com 4 casas; a Situação divide produção por capacidade: a menos de 0,005 p.p. de uma borda, as cores podem diferir.
- **Teste.** `cor-oee` (modo normal, resultados escritos à mão): o mesmo dia lançado na Produção, lido em cada tela, no PDF e no Outlook, com contraste nos temas claro e escuro.

## COR-CELULAR · Cor do OEE nos Indicadores do celular (28/12/2026; em revisão)

- **Regra:** OEE e Produção boa, no cartão do dia e na tabela por turno, seguem a faixa de Administração › Parâmetros, como no computador (N-COR): verde, amarelo e vermelho. Sem valor ou com meta vazia ou 0: sem cor, "sem meta".
- **Envio:** cada dia do pacote `linha-gestao` leva o campo opcional `faixa` (`v` e `a`, em %), com os padrões do `vacSemaforo`.
- **Terceiro turno:** da meia-noite ao fim do turno da noite, com o dia de ontem completo, a Produção boa compara com a meta sem arredondar, como no computador (N-HOJE). Vai no campo opcional `metaCor` do dia e do turno; o texto segue a meta escrita.
- **Limites:** mudou a faixa, reenviar os Indicadores recolore só os 7 dias do pacote; os anteriores guardam a faixa velha. Com hora faltando no dia de ontem, o celular mostra o dia inteiro e o computador, até a última hora lançada: número e cor podem diferir. A cor é a do momento do envio.
- **Compatível:** dia recebido antes, sem a faixa, abre e fica como era: verde na meta, vermelho abaixo. O Linha anterior ignora o campo.
- **Fora:** Waste do mês. A mensagem de WhatsApp é a COR-WHATSAPP, abaixo.
- **Teste:** `cor-celular`.

## COR-WHATSAPP · Bolinha do OEE na mensagem da Operação (31/12/2026)

- **Regra:** na mensagem de WhatsApp, o OEE do turno e o OEE do dia usam a faixa de Administração › Parâmetros: 🟢, 🟡 e 🔴. Sem valor ou com meta vazia ou 0: ⚪.
- **Não mudou:** plano x meta e hora a hora seguem só verde ou vermelho.
- **Envio:** a faixa vai no cadastro do app (`faixaOee`, `v` e `a` em %). Mudou a faixa: Atualizar cadastro no celular, ou gerar o Linha.html de novo e reenviar. A prévia na Administração segue a mesma faixa.
- **Compatível:** app sem a faixa (gerado antes, com cadastro recebido antes da 4.0.22, ou a página publicada sem cadastro) fica como era: verde na meta, vermelho abaixo.
- **Teste:** `app-cel-whats`.

## META-HOJE-CELULAR · Meta de hoje antes de começar (28/12/2026; em revisão)

- **Regra:** em "Dia", no celular, o turno de hoje sem lançamento mostra a meta que o Hora a hora da Produção mostra para ele. Turno fechado em branco, sem produção programada ou sem meta: "—", nunca 0. "Não programado" conta como parada e mantém a meta, como no computador.
- **Envio:** a Produção publica o campo opcional `metaPrevista` em `porDiaTurno`, só no dia de hoje; o `pacoteDia` copia para `metasHoje[].metaOp`, que já existia. Formato, bases e `exportsVersion` iguais.
- **Limites:** a meta exige o dia aberto na Produção e o resumo gravado hoje. Com o resumo de ontem, a linha "Meta de hoje por turno" não aparece; a meta de ontem nunca passa por hoje. Pacote de outro dia ainda no celular diz o dia: "Meta de 24/11 por turno". Depois da meia-noite, "hoje" é a data nova, não a do turno da noite em andamento. A meta do turno pode mudar quando outro turno lança (compensação): reenviar o dia.
- **Teste:** `meta-hoje-celular`.

## ORIGEM-VOLTA · Trocar de pasta durante uma leitura · plataforma 4.0.19, Paradas 3.2.5, Equipamentos 3.12.6, Iniciativas 3.0.16, Linha 360° 3.22.8 (28/12/2026; em revisão)

- **Defeito:** a leitura ou gravação da pasta antiga que terminava depois da troca devolvia a origem da fila à pasta antiga. A alteração seguinte não gravava ("Há alterações pendentes de outra pasta") e, na volta à pasta antiga, podia ser gravada nela.
- **Regra:** a pasta e a origem mudam no mesmo passo. Leitura ou gravação vencida para sem gravar, sem mudar a tela e sem aviso. Entre duas escolhas, vale a mais nova que foi aceita; a recusada não conta. Alteração feita na pasta de antes enquanto a nova é identificada recusa a troca e grava na pasta dela.
- **Não mudou:** formato de base e de fila, e as perguntas "Vincular e gravar?" e "Criar a base nesta pasta?".
- **Teste:** `origem-volta`, nos quatro módulos.

## LEITURA-CRIA-RECUSADA · Pergunta de criar a base · plataforma 4.0.3, Paradas 3.2.3, Equipamentos 3.12.4, Iniciativas 3.0.14, Linha 360° 3.22.6 (26/12/2026; em revisão)

- **Regra:** a pasta recusada em "Vincular" não conta como escolha mais nova. Antes, se a página tentasse voltar à pasta anterior durante a escolha de uma pasta vazia, a pergunta "Criar a base nesta pasta?" sumia e a gravação criava a base ali. Vale também com o módulo escondido: a pergunta agendada para quando ele abrir não é cancelada.
- **Não mudou:** gravar numa pasta sem nenhuma base da plataforma continua criando a base; numa pasta com cadastro ou outra base, a gravação pergunta antes (LEITURA-CRIA).
- **Teste:** `leitura-cria-recusada`, nos quatro módulos.

## ABERTURA-TEMA · Preferência de tela que o navegador recusa guardar · plataforma 4.0.2, Waste 3.1.27, Administração 3.1.8, Gel 3.1.3 (26/12/2026; em revisão)

- **Regra:** tema, aba, centavos, cor, moeda e última pessoa digitada são preferência. Se o navegador recusa guardar (memória cheia ou bloqueada), a escolha vale só naquela tela e nada mais para. No Waste, a mensagem diz que não guardou. Fila, rascunho e base continuam avisando como antes.
- **Administração:** a cópia da lista de páginas e do logo neste navegador segue a mesma regra; o que vale é o que está na base.
- **Leitura negada (dados do site bloqueados):** a tela de entrada diz o motivo e como liberar, com "Recarregar a página" no lugar de conectar; na consulta, o aviso fica no alto. Os módulos não abrem e a pasta não conecta, porque sem ler não dá para separar uma pasta da outra nem saber quem entrou.
- **Entrar com ID e senha:** se o navegador não guarda a sessão, a janela continua aberta e diz o motivo; nada da entrada fica pela metade, e a senha nova ou o autocadastro não são gravados.
- **Teste:** `armazenamento-recusado` (escrita negada, cota cheia e leitura negada, com controle lado a lado; tela de entrada e login como a pessoa vê, sem o atalho dos testes automáticos).
- **Limites:** com a memória cheia não se entra com ID e senha até o navegador ter espaço (a consulta funciona); o Linha no celular não mudou.

## Fechamento das correções · plataforma 4.0.0, Linha 3.0.0 (25/12/2026)

- Gravação entre computadores: Waste não perde alteração gravada junto, cadastro que volta grava o que esperava e some o falso "não consegui gravar".
- Produção e Gel: o digitado e recusado fica no campo; outra estação não é coberta calada; importação não confirmada fica guardada.
- Administração: primeiro uso pergunta uma vez depois da entrada; conflito do mesmo campo em um clique; prazo da Reunião diária aceito.
- Menu e tela: a aba pedida abre e fica destacada; sem folha de impressão só com aviso nem aviso falso de fila pendente.
- Linha 3.0.0: duas abas no checklist, Juntar, foto do quadro e cadastro não apagam nem trazem de volta o que a outra fez.
- Linha 360°, Equipamentos, Gel e Paradas: ponto desativado avisa, F5 volta à ficha, o cursor fica onde se digita e a limpeza do Gel registra quem fez.
- Ao trocar de pessoa, o app pergunta sobre texto não salvo e a tela começa limpa.
- **Limites:** em [PENDENCIAS](../PENDENCIAS.md).

## PRAZO-REUNIAO · Administração: prazo da ação na Reunião diária (25/12/2026; em revisão)

- **O que era:** o "+ Ação" lia o texto do prazo (20/11/2026) no lugar da data e recusava todo prazo digitado, com "Prazo inválido". Reconectar a pasta ou sincronizar apagava a ação digitada e não salva; e a data digitada, ainda com o cursor nela, sumia quando uma gravação terminava.
- **Como ficou:** o prazo digitado é gravado; data que não existe continua recusada, com o texto no campo. O digitado e o cursor ficam nesses redesenhos. A data em digitação volta em todas as páginas que usam a guarda comum (`vacPagina`).
- **Teste:** `adm-reuniao-digitado`.

## Perdas ao gravar e restaurar · plataforma 3.2.244, Produção 3.2.3, Administração 3.1.6 (25/12/2026; em revisão)

- **ORD-GRAVA-JANELA (Ordens da Produção).** Gravar uma importação confere `ordens-base.json` na hora de escrever. Se outra estação gravou no meio, a página relê o arquivo e reaplica só as competências que você importou: meses diferentes ficam os dois. Na mesma competência fica a última gravada, a anterior vai para 00. Backups/Ordens, e quem gravou a anterior vê uma faixa vermelha na aba Ordens, com quem trocou e quando. A faixa também aparece se a importação sumiu do arquivo, até 30 dias depois, neste navegador, e sai com "Entendi". Quem substitui já vendo a versão anterior não gera aviso.
- **ORD-PEND-VELHA (Ordens da Produção).** A importação que ficou pendente entra sozinha só se a competência na base ainda é a que você via ao importar, ou se não existe. Se outra pessoa a gravou depois, a faixa diz quem e quando e pergunta: "Manter a da base" (a sua sai deste navegador) ou "Usar a minha" (a da base vai para 00. Backups/Ordens e quem gravou é avisado). A resposta vale só para a versão mostrada; se ela mudar de novo, a página pergunta outra vez. Se outra aba estiver gravando há mais de 30 s, a importação fica pendente, com aviso.
- **ORD-AUD-MES e ORD-PASTA-FIXA (Ordens da Produção).** Importar vários meses de uma vez grava uma linha de auditoria por mês. A gravação lê, copia, escreve e confere só na pasta em que começou; se a pasta muda no meio, a importação fica pendente para a de origem. O aviso de que a versão de outra pessoa foi trocada pela sua só aparece depois da troca confirmada.
- **PROD-IMPORTA-DIRETO (Produção, importar base JSON).** "Base importada." só aparece depois de a página reler o arquivo e achar a importação nele. A gravação vale só para a pasta em que a importação começou: se a pasta conectada muda no meio, nada vai para a nova. A base de agora é copiada antes (`_antes-importar_` em 00. Backups/OEE); se outra estação grava durante a cópia ou por cima, a página copia de novo e recomeça (até 5 vezes). Se não gravar, a tela continua com a base da pasta e a mensagem diz o motivo e que a importação está em "guardadas". Sem espaço no navegador, uma faixa oferece Baixar, Tentar gravar de novo ou Descartar.
- **PROD-RESTAURA-VIGIA e PROD-CRIA-JANELA (Produção).** Restaurar backup confirmado é vigiado por 24 h, como a importação: se outra base ficar por cima, a faixa vermelha diz. Criar a base numa pasta vazia só escreve se o arquivo ainda não existe na hora de gravar; se outra estação criou a dela, a página abre a dela.
- **PROD-IMPORTA-PERDA (Produção, importar base JSON).** A base importada fica guardada no navegador antes de ir para a pasta. Se outra estação gravou na hora e a página recarregou, ela é oferecida em "Alterações não gravadas encontradas"; sobre outra versão da base não é juntada: exporte e importe de novo, se ainda valer. Se foi gravada e, em até 24 h, outra base ficou por cima, a faixa vermelha da Produção diz.
- **ADM-RESTAURA-F5 (Administração, base portal-base.json).** A alteração, inclusive Restaurar cópia, fica guardada no navegador antes de ir para a pasta. Se a página recarrega no meio e outra estação gravou por cima, a sua cópia é baixada (_NAO-GRAVADO) e o aviso cita a alteração, por exemplo "Base restaurada de cópia (arquivo.json)".
- **ADM-SEM-ESPACO (Administração, base portal-base.json).** Pasta fora e página recarregada: a alteração guardada é gravada quando a pasta volta, se a base dela não mudou, inclusive Restaurar cópia. Se este navegador estiver sem espaço, a alteração não fica guardada: a página avisa na hora e mostra uma faixa vermelha com Baixar, que sai quando a gravação na pasta dá certo. Se a página recarregar antes disso, a mensagem seguinte diz qual alteração não ficou.

## WASTE-CORRIDA · Waste: a alteração que outra estação cobriu no mesmo instante volta sozinha · 25/12/2026, plataforma 4.0.0; r2 na 4.0.1

- **O que acontece:** duas estações conferem o arquivo e gravam no mesmo instante; a última a fechar cobre a outra. A coberta volta à fila sozinha, com aviso, e é gravada uma vez, com o autor e a hora de quem fez. Uma alteração seguinte espera a coberta entrar antes.
- **Mesmo campo mudado pela outra estação:** fica o da pasta, e a minha vai para "Alterações não gravadas". Quem já tinha escolhido "Gravar o meu" responde de novo.
- **Quando é corrida:** a base da pasta tem linhas da auditoria que eu também tinha e termina numa que eu não tinha, com data a até 2 min da minha gravação e a mesma última restauração. Fora disso (cópia recolocada, restauração, auditoria esvaziada) só aparece o aviso da WASTE-AVISO.
- **Só lançamento simples volta sozinho:** comentário, ação, comentário de relatório e Configuração. Restaurar, importar, desfazer importação, excluir e restaurar ordem, fechar e reabrir mês só avisam. Fechar e reabrir têm o botão Refazer no aviso: abre a confirmação de sempre, com os números de agora.
- **Mês fechado:** a alteração coberta não entra sozinha em mês fechado. Fica em "Alterações não gravadas", com o motivo.
- **Guardado só no navegador** (24 h, `vacFila('perdas').confirmar`); a alteração vista na pasta mais de 2 min depois de gravada deixa de ser acompanhada. Nada novo na base.
- **Teste:** `waste-corrida` (corridas forçadas e um sorteio de 5 s; mais tempo: `node testes/plataforma/waste-corrida.cjs 20 100 5 so`).

## WASTE-BASE-INTEIRA · Waste: a base inteira pendente só grava sobre o arquivo de que partiu · plataforma 3.2.243, Waste 3.1.24 (25/12/2026; em revisão)

Vale para o que espera a pasta sem ser operação da fila: Restaurar, e a alteração que não coube na fila. As operações da fila continuam reaplicadas sobre a base relida.

- **Um registro só:** a pendência guarda a base, as linhas da auditoria por gravar e a partida (a pasta e o conteúdo do arquivo de que ela saiu). A cópia de consulta do navegador só tem partida conhecida se as duas marcas baterem.
- **Uma porta só** (`gravaInteira`): grava se o arquivo da pasta agora for o da partida. Se as linhas dela já estão na pasta, não grava de novo: usa a base da pasta, sem aviso.
- **Dúvida:** arquivo mudado, outra pasta (mesmo com cópia idêntica), partida desconhecida ou pendência salva por versão anterior. Nada é gravado por cima; a cópia é baixada (`_NAO-GRAVADO`), com aviso, e a página usa a base da pasta. A data do arquivo não decide.
- **Base criada em outra pasta, vazia, com os dados deste navegador:** a pendência entra só na pasta nova. A cópia é baixada e o aviso diz que ela não foi gravada na pasta de origem. Na mesma pasta, com a base recriada, não há cópia nem aviso.
- **Pendência da versão anterior marcada como "tudo na fila":** se a cópia do navegador tem alteração fora da fila que não está na pasta (entre as 200 últimas linhas da auditoria), a cópia é baixada, com aviso, uma vez.
- **Navegador sem espaço:** nada fica para gravar depois do F5. No Restaurar, a cópia é baixada na hora, com aviso; a alteração com operação tem Baixar em "Alterações não gravadas". Com a página aberta, ela ainda grava quando a pasta responde, pela mesma regra.
- **Duas abas:** a aba que assume a pendência de outra assume também a partida dela.
- **Testes:** `waste-aviso` (P1-a, P1-b, P3) e `waste-base-sorteio` (sorteado, sementes fixas; mais sementes: `node testes/plataforma/waste-base-sorteio.cjs 1 40 20`).

## WASTE-AVISO · Waste: o aviso de alteração que saiu da base só fala do que sabe · plataforma 3.2.243, Waste 3.1.24 (25/12/2026; em revisão)

- **Escrita que falhou antes de trocar o arquivo:** nunca chegou à pasta e deixa de ser procurada nela, se está mesmo guardada na fila deste navegador (conferido uma a uma). A que não coube no navegador mantém o rastro: se a página fechar, o aviso diz que a gravação foi interrompida.
- **Por pasta:** descartar uma cópia não gravada só mexe no acompanhamento da pasta conectada.
- **Gravação interrompida** (página fechada ou erro ao fechar o arquivo): se a alteração não está na base e não está na fila nem em "Alterações não gravadas", o aviso diz que a gravação foi interrompida e pode não ter chegado à pasta. "Já gravada" só aparece para a que foi confirmada. A que foi gravada, mas a página fechou antes da conferência, aparece como "Não foi possível confirmar".
- **Refeita pela fila:** a mesma operação com outra linha na auditoria conta como a mesma, uma vez só.
- **Auditoria esvaziada à mão:** sem linha tão antiga quanto a alteração, vale o efeito dela na base (campos da Configuração, ordem restaurada, comentário editado). O que continua valendo não vira aviso. Limite: se o mesmo campo da Configuração foi mudado de novo depois, a primeira mudança ainda gera aviso, porque não há registro que prove a troca. O mesmo vale para o que foi gravado antes desta versão.
- **Pendência da base inteira** (Restaurar que não chegou à pasta): fica marcada como tal no navegador e não depende da fila. Alteração de outra pasta retida na fila não a descarta: ela grava quando a pasta responde. A regra de gravar está em WASTE-BASE-INTEIRA. Havendo também alteração desta pasta na fila, a base inteira vai antes.
- **Guardado só no navegador:** a linha da auditoria, o código do item e, para edição sem item novo, os valores da operação (7 dias). Nada novo na base.
- **Teste:** `waste-aviso`.

## Avisos, checklist com memória cheia e impressão · plataforma 3.2.242, Linha 2.54.2 (25/12/2026; em revisão)

- **Avisos com o app fechado (AVISO-RESPOSTA):** se o Drive não confirma a ativação, o celular guarda o pedido e repete sozinho na próxima abertura e a cada rodada com sinal, até ter o número, sempre com o mesmo endereço de push. Se o Drive recusa de vez (token, por exemplo), aparece "recusados pelo Drive" com o motivo, e o celular para: tenta de novo em Tentar agora, com outra configuração ou em nova abertura do app. O receptor troca a inscrição anterior do mesmo aparelho, então fica uma só. Em Dados e envio aparece "esperando o Drive confirmar", com Tentar agora e Desativar. Teste `avisos-inscrever` (I a I5).
- **Checklist do turno com a memória cheia (CHK-MEMORIA):** o que não coube vai para uma área reserva do celular (IndexedDB) e volta depois de fechar ou recarregar. O app tenta guardar de novo sozinho: ao voltar para a tela, quando outra aba libera espaço e em intervalos de 5 s a 1 min, só com a tela visível. Se nem a área reserva aceitar, o aviso pede para não fechar a página e o navegador pergunta antes de sair (o iPhone pode não perguntar). Com o Linha em duas abas, o rascunho da montagem é juntado campo a campo: fica o que só uma mudou e, no mesmo campo, o mais novo, com aviso. Na resposta, vale a última da pergunta. A aba parada não grava a cópia velha nem traz de volta o que foi enviado ou descartado; com a memória normal também (CHK-ABA-PARADA): ela sai do rascunho com aviso, mostra o que a pessoa acabou de digitar e oferece "Começar outro com isto"; a resposta sai se a outra aba viu tudo o que está nela e fica inteira, com aviso, se a pessoa escreveu algo aqui depois. Com várias abas, cada uma confere e grava na sua vez (Web Lock; sem ele, um intervalo sorteado), e enviar ou descartar numa aba vale também na que tinha a sobra. Cada gravação leva um carimbo no próprio registro (`_c`: a aba, o número da gravação e a última vista de cada uma das 8 abas mais recentes). Se ele prova que quem gravou não tinha visto a gravação desta aba, ela junta e grava de novo; se tinha visto, vale o que veio, e o que foi enviado ou descartado não volta (CHK-ABAS-JUNTAS, plataforma 4.0.15, Linha 3.1.1, 27/12/2026). O que a pessoa escreveu sem a outra aba ver, no instante do descarte, segue a mesma regra da aba parada: no rascunho aparece com "Começar outro com isto"; na resposta fica inteira, com aviso. Guardar ou descartar numa aba só apaga o que ela leu, e a foto só sai se nenhuma resposta mantida a usa. Se outra pessoa passa a usar o celular, a aba antiga troca junto, com aviso do nome; ela confere também ao voltar à tela e em cada toque, e um toque dado depois da troca não grava no nome de quem saiu. O autor é quem está na tela no momento do toque, em toda resposta, foto, mudança e modelo salvo ou apagado; a fila guarda esse ID, mesmo que a troca de pessoa venha logo depois. Quem descarta é avisado quando fica um texto que outra aba escreveu. A foto que sobrou porque a página fechou sai na abertura seguinte, só com uma aba aberta e se nada mais a usa; se algo não puder ser lido, a foto fica (CHK-ABAS-RESTO). O carimbo não vai ao Drive, e registro sem ele segue como antes. A limpeza do checklist encerrado alcança a área reserva. Testes `chk-parecer-t5` (`memoriaReserva`, `memoriaDuasAbas`, `limpaReserva`) e `chk-abas-cheias`.
- **Impressão pela plataforma (Ctrl+P):** no computador, o quadro do módulo toma a altura do conteúdo ao imprimir, e o fim da página sai no papel. SQDCP e impressões próprias não mudam. Teste `impressao-casca`.

## Colocar no mapa da Linha 360° · plataforma 3.2.241, Linha 360° 3.22.4 (25/12/2026; em revisão)

- **Mesmo equipamento em dois pontos (LINHA-COLOCAR-VOLTA):** quando o mesmo navegador coloca o mesmo equipamento em dois pontos (o primeiro voltou pelo R-01 ou veio de outra aba), vale o feito por último. O outro ponto continua no mapa, sem o equipamento e com o que foi feito nele, e o aviso diz quem colocou.
- **Prova exigida:** isso só vale se a alteração que deixou o equipamento onde ele está é deste navegador e desta pasta: a última entrada dele na auditoria da base, ou a fila já aplicada. Sem a prova (outra estação por último, mais de 24 h, auditoria sem a linha), o Colocar é recusado com aviso.
- **Vincular e desvincular na mesma leva:** não tira calado o equipamento que outra estação pôs; quem tinha posto é avisado.
- **Duas abas no mesmo instante (LINHA-EMPATE-ABAS):** o desempate é um só (hora, depois o identificador da alteração), na fila e na conferência com a base; a que fica coberta aparece na faixa.
- **Vínculo que não muda nada (LINHA-COLOCAR-ORDEM e LINHA-SEM-EFEITO):** leva, no campo `det` da auditoria, que já existia, "já estava nesse ponto" ou "sem efeito". Não conta como prova de que foi este navegador que pôs o equipamento ali; o de outra estação conta como dela. Na dúvida, o Colocar é recusado com aviso. Em bases gravadas antes disso, o nome no aviso ainda pode ser o de quem só gravou a sugestão.
- **Limites:** LINHA-AVISO-PROPRIO, em PENDENCIAS.
- **Testes:** `linha-fila-propriedade`, `linha-fila-recolhe` e `fila-recolhe-sorteio`.

## Fila do cadastro, resgate e foco · plataforma 3.2.240, Administração 3.1.5, Equipamentos 3.12.2, Produção 3.2.2 (25/12/2026; em revisão)

Limites:

- Cadastro recriado: a edição que não couber nele abre o conflito de sempre.
- Permissão na fila: alteração guardada por versão anterior não tem o ID de quem fez e vale a permissão de quem está usando; no conflito de gravação, quem está na tela ainda decide também pela alteração de outra pessoa (a janela diz de quem é).
- Aviso de resgate: se outra pessoa mudou depois o mesmo dia, turno ou parada, a pendência continua no aviso; a cópia no navegador não é apagada.
- Aba pelo endereço: na Administração, só pelo clique em outra aba, como antes.
- Campo sem identificação: se a quantidade de campos iguais muda no redesenho, o foco não volta, para não cair em outro campo.

- **Cadastro que some com edição na fila (CAD-SUMIU-RECRIA):** a edição espera guardada no navegador. Recriar ou Restaurar, com a senha e a permissão de sempre, grava primeiro o cadastro e depois as edições que esperavam. Teste `cad-recria-fila`.
- **Permissão na fila do cadastro (CAD-FILA-PERM):** a alteração vale com a permissão de quem a fez, conferida contra o cadastro relido na gravação. Se essa pessoa perdeu a permissão, foi desativada ou saiu do cadastro, nada é gravado: a alteração fica guardada neste navegador, aparece em Cadastros com o motivo e entra sozinha se a permissão voltar. Outra pessoa logada não a assina. Só quem fez pode descartar. Exceção: com essa pessoa desativada ou fora do cadastro, quem edita o assunto pode descartar (nunca aplicar), vendo antes o que será descartado; com a edição bloqueada pela senha, o botão fica desligado e diz por quê; a auditoria registra quem descartou, de quem era e o que era. Esse registro sempre grava quando a pasta voltar, e ninguém o descarta. Se a pessoa for reativada, a alteração só grava quando ela entrar. A auditoria da alteração gravada fica no nome de quem fez. Alterações salvas juntas ficam juntas; descartada a que prendia, as outras são reavaliadas na hora. A edição de um item cuja criação foi descartada continua guardada, com o motivo, sem travar a fila. A conta própria (contrato 4) dispensa a permissão do assunto só na troca da senha da própria pessoa e no autocadastro dela em Consulta (com o perfil Consulta padrão, se faltar). Teste `cad-fila-permissao`.
- **Aviso de resgate (RESGATE-JA-GRAVADA):** a pendência da Produção que já entrou na base não é listada. Só quando é certo; na dúvida, ela aparece. Teste `casca-resgate-gravada`.
- **Aba pedida pelo endereço (CASCA-ROTA-MESMA):** link, Voltar ou pedidos seguidos levam o módulo à aba do endereço, também quando ele tinha saído dela por dentro. Se já está nela, nada é redesenhado: a edição da planta e o contorno continuam. Teste `casca-rota-mesma`.
- **Espaço num botão (TECLA-REDESENHO):** em Equipamentos, a tela não se redesenha enquanto o Espaço está apertado num botão. O clique vale ao soltar e a tela se atualiza em seguida (limite de 10 s, o mesmo do mouse). Teste `equip-foco-releitura`.
- **Cursor parado num filtro (FOCO-VIRADA):** sem nada digitado e sem ninguém mexer há 5 s, o dia da tela vira e o cursor volta ao filtro. Com texto digitado, lista aberta ou campo de formulário, espera o foco sair. Quem sai do filtro na hora em que a tela se atualiza começa a próxima visita sem nada digitado (3.2.242). Teste `foco-virada`.
- **Campo sem identificação (FOCO-SEM-ID):** quando a pasta reconecta, o cursor volta também aos campos sem `id`, como a data dd/mm/aaaa, em Produção, Paradas, Equipamentos, Linha 360° e Iniciativas. O campo é achado pelo rótulo e pela ordem; se a quantidade de campos iguais mudou, o cursor não vai para outro. Teste `foco-sem-id`.

## GEL-DESFAZ-PARCIAIS · Gestão de Gel: desfazer ou editar uma baixa mexe só nela · plataforma 3.2.239, Gel 3.1.0 (25/12/2026; em revisão)

A fórmula do saldo (`qtyKg − partialOut`) é a mesma; mudou o valor gravado em `partialOut`.

- **Desfazer baixa:** devolve só a retirada desfeita, na parte que o relatório do SAP ainda não baixou. As outras parciais continuam descontadas, e a "última baixa" do barril volta a ser a anterior. Desfazer uma total devolve o barril à fila com as parciais descontadas.
- **Editar baixa:** vale para qualquer parcial, não só a última: o saldo muda pela diferença. A parcial que o SAP já baixou inteira muda só no histórico.
- **Quantidade na edição:** a mesma regra de Registrar. Vazio, zero e negativo são recusados. Aumento que passa do saldo (sem contar a própria baixa) avisa e só entra se a pessoa confirmar de novo. Se outra estação retirou no mesmo instante e a soma não cabe, a edição é recusada.
- **Ordem do SAP:** o relatório baixa primeiro as parciais mais antigas.
- **Duas estações:** a conta é refeita sobre o barril de agora. Se a outra já desfez ou corrigiu a mesma retirada, a segunda é recusada, com aviso.
- **Limite:** o que já estava gravado errado não é recalculado; o próximo relatório do SAP acerta a quantidade.
- **Teste:** `gel-restaura-saldo`, casos 21 a 31, 35 e 36, e o sorteio com desfazer, editar e relatório parcial.

## GEL-RESTAURA-SALDO · Gestão de Gel: Restaurar mostra o que foi lançado depois do backup · plataforma 3.2.239, Gel 3.1.0 (25/12/2026; em revisão)

O saldo do barril restaurado é o do backup mais o que o histórico diz que foi feito depois dele. Nenhum registro sai do histórico. Vale para a lista da pasta e para o arquivo.

- **Quando aparece:** só se há lançamento posterior. "Posterior" é o que não está no backup, seja qual for a data digitada. Sem isso, a janela é a de antes.
- **O que a lista mostra, por barril:** a retirada, quem, quando, os kg e o saldo antes e depois. A escolha vale para todos, com ajuste em cada linha.
  - **Manter** (padrão): desconta do saldo restaurado.
  - **Cancelar o lançamento:** o mesmo registro de "Desfazer baixa" (a linha fica marcada, com pessoa, hora e motivo). Pede o Responsável, já preenchido.
- **Exige decisão, sem escolha pronta:** retirada que passa do saldo do backup (folga de 0,5 kg, a da janela de retirada) e barril fora do estoque do backup. Mantido, esse barril continua como está hoje.
- **Retirada do backup desfeita depois:** continua desfeita. **Kg corrigidos depois:** vale o corrigido.
- **Barril finalizado depois do backup** por retirada total mantida ou com destino registrado: continua finalizado. Os outros voltam ao estoque, como antes, e saem dos finalizados (antes ficavam nos dois).
- **Barril que voltou ao estoque pelo SAP depois do backup:** vale a quantidade que voltou, se ele está na lista.
- **Barril bloqueado depois do backup:** continua bloqueado; ver GEL-RESTAURA.
- **Barril liberado depois do backup:** volta com o bloqueio do backup. A janela diz quais são e o motivo; libere de novo se for o caso.
- **Outra estação:** lançamento feito com a lista aberta recusa a restauração e refaz a lista. O gravado no instante da escrita soma. Barril que ela finalizou antes de a restauração entrar continua finalizado.
- **Consumo dos relatórios do SAP:** a saída já contada num relatório posterior ao backup não conta de novo. O barril restaurado guarda, no campo opcional `qtyCont`, a quantidade que aquele relatório deixou; o próximo relatório conta a partir dela e o campo some. O saldo não usa esse campo.
- **Base:** fora o `qtyCont`, nenhum campo novo. Base sem ele é lida como antes.
- **Limites:** o que não é retirada (cabeçote, local, auditoria, observação) volta ao estado do backup, como antes, e a janela diz. Estação em versão anterior que importar o relatório ainda conta o consumo em dobro e não apaga o `qtyCont`, que pode ficar velho até o próximo relatório importado na versão nova (só afeta o consumo, não o saldo). Atualizar todas as estações resolve.
- **Teste:** `gel-restaura-saldo` (casos pela janela e 60 sequências sorteadas). Cada caso só zera a base depois de terminar a gravação do anterior, e um caso que falha solta a escrita que prendeu.

## Filas da Linha 360° · plataforma 3.2.238, Linha 360° 3.22.3 (25/12/2026; em revisão)

- **Aba fechada (FILA-RECOLHE-ABERTA):** a aba aberta recolhe a alteração pendente em cerca de 10 s, uma única vez. A recolhida leva o que a aba que fechou via: o que outra estação gravou e ela não tinha visto só é coberto com aviso.
- **Outra pasta (FILA-OUTRA-PASTA):** aviso fixo diz quantas alterações esperam e o nome da pasta; nada é gravado na pasta errada.
- **Duas abas:** a alteração mais velha de uma aba não volta o campo que outra já gravou depois.
- **Criar base recusado (LEITURA-CRIA-ORIGEM):** volta à pasta anterior e à origem dela.
- **Limites:** sem Web Locks, a aba olha uma vez, e a que abriu sozinha não recolhe até o F5. Com duas abas alteradas no mesmo instante, fica uma, e as duas aparecem na auditoria.

## Waste confere antes de gravar e filas de aba fechada · plataforma 3.2.236, Waste 3.1.23, Gel 3.0.13, Paradas 3.2.1, Equipamentos 3.12.1, Iniciativas / Ações 3.0.12 (25/12/2026; em revisão)

- **Waste (WASTE-CONFERE):** toda gravação confere a base antes de escrever. Se ela mudou, relê e refaz a alteração, até 3 vezes; depois a alteração espera na fila, com aviso. Base que sumiu não é recriada.
- **Waste, F5 no meio da gravação (WASTE-F5-GRAVANDO):** a página lê a própria fila antes de conectar e grava logo.
- **Waste, excluir comentário (WASTE-EXCLUI-EDITADO):** se outra estação acabou de editar, nada é excluído e o aviso diz quem mudou.
- **Aba fechada (FILA-RECOLHE-ABERTA):** em Waste, Gel, Paradas, Equipamentos e Iniciativas, a aba aberta recolhe o lançamento pendente em cerca de 10 s, uma única vez.
- **Navegador com muitos dados (FILA-CHAVES):** olhar as abas abertas e as reservas lê as chaves do navegador uma vez só. Antes, com 2.000 chaves, a página parava de 4 a 5 s a cada olhada (já era assim). Teste `historico-auditoria-lotes`.
- **Outra pasta (FILA-OUTRA-PASTA):** aviso fixo diz quantas alterações esperam e o nome da pasta; nada é gravado na pasta errada.
- **Criar base recusado (LEITURA-CRIA-ORIGEM):** volta à pasta anterior e à origem dela.
- **Linha 360°:** a parte dela entrou na 3.2.238.

## Correções de gravação e redesenho da Linha 360° · plataforma 3.2.234, Linha 360° 3.22.1 (25/12/2026; em revisão)

- **Base que some durante a gravação (SUMIU-NA-ESCRITA):** não é criada vazia; a alteração fica guardada, com o motivo.
- **Aviso antigo (LEITURA-ERRO-VELHO):** a releitura boa com a fila vazia tira o aviso da gravação que falhou antes. Com alteração na fila, ou se a releitura falha, ele fica.
- **Redesenho que a pessoa não pediu (ABRE-FOCO-CAMPO, ROLAGEM-INTERNA):** pasta que conecta, base relida ou aba reposta pela casca mantêm foco, cursor, texto não salvo e rolagem, também a de dentro da árvore e das tabelas largas. Na Limpeza, o Tempo e as Pessoas digitados e não confirmados ficam.
- **Arrasto na planta (ARRASTO-REDESENHO):** o redesenho espera soltar o ponto, posto ou foto. Se outra estação moveu o mesmo item no meio, a faixa avisa; se desativou o ponto, nada é gravado e a tela diz.
- **Modelos para o celular (MODELOS-FILA):** o envio grava antes o que está pendente e relê a base. Se não gravar ou não ler, uma janela diz o motivo e nada é enviado.

## LINHA-R01-VELHA e FORM-EQ-VAZIO · plataforma 3.2.233, Linha 360° 3.22.0 (25/12/2026; em revisão)

Limites de cada item em PENDENCIAS.

- **Mesmo registro e campo:** a edição mais nova vence; a que não entra aparece na faixa da fila (o que não entrou, o que vale e quem gravou). Outro registro ou outro campo continua voltando sem aviso.
- **Fotos do formulário A4:** entram no rascunho atual mesmo com a tela redesenhada ou salvando durante a cópia; se o formulário foi fechado, um aviso diz quantas não entraram.
- **Formulário A4 sem equipamento:** a lista vazia vale (ponto ou área continua obrigatório).

## GEL-CONFERE, SUMIU-NA-ESCRITA e avisos · plataforma 3.2.232, Gel 3.0.12, Administração 3.1.3, Paradas 3.1.15, Equipamentos 3.11.13 e Iniciativas / Ações 3.0.11 (25/12/2026; em revisão)

Limites de cada item em PENDENCIAS.

- **Gel:** toda gravação confere o arquivo; se o outro computador gravou, relê e refaz a alteração sobre a base dele (Limpar não limpa e avisa).
- **Restaurar na Administração:** se outra estação gravou agora, nada é restaurado.
- **Base que some durante a gravação** (Administração, cadastro, Paradas, Equipamentos, Iniciativas / Ações): não é criada vazia; a alteração fica guardada, com o motivo.
- **Paradas, Equipamentos, Iniciativas / Ações:** o aviso de erro de leitura sai quando a leitura volta com a fila vazia.
- **Pasta que conecta** (Paradas, Iniciativas / Ações): cursor e texto digitado ficam no lugar.

## EQUIP-MAPA-FOCO · Foco do teclado no Equipamentos · plataforma 3.2.230, Equipamentos 3.11.12 (24/12/2026; em revisão)

Limites do item em PENDENCIAS.

- **Botões e links:** ao fechar o mapa, trocar de aba ou quando a pasta conecta, o foco do teclado volta ao botão em que a pessoa estava.

## CHK-MEMORIA, CEL-CONFLITO-BLOCO e RESTAURA-JANELA · plataforma 3.2.229, Linha 2.54.1, Administração 3.1.2, Paradas 3.1.14 e Waste 3.1.22 (24/12/2026; em revisão)

Limites de cada item em PENDENCIAS.

- **Checklist do turno:** com a memória do celular cheia, o que não coube fica na memória da página enquanto ela viver; ao fechar ou recarregar, vale a área reserva (ver "Avisos, checklist com memória cheia e impressão").
- **Apps de celular:** o conflito mostra uma linha por campo, com o texto inteiro, e a escolha é por linha; "Quem recebe" é uma escolha só.
- **Restaurar em Paradas, Waste e Produção** (Produção em 25/12/2026): se outra estação gravou depois da última leitura, nada é restaurado e a tela pede para conferir e restaurar de novo.

## TROCA-BASE · Base de outra pasta posta em 00. Bases · plataforma 3.2.228, Paradas 3.1.13, Equipamentos 3.11.11, Iniciativas 3.0.10, Linha 360° 3.21.1 e Produção 3.1.31 (24/12/2026)

Antes, se alguém trocava a base da pasta por outra, a fila do navegador gravava nela as alterações feitas sobre a primeira.

- **Âncora:** cada alteração leva, só na fila do navegador, a base sobre a qual foi feita. Nunca vai para a base, a auditoria, os exports ou o arquivo baixado.
- **Quando pergunta:** só se a base da pasta não tem nada da história da âncora (outra base). A mesma base, restaurada, copiada por cima ou com revisão menor, grava como antes. Desde a 4.0.4, a identidade da base decide primeiro (TROCA-BASE-ID, abaixo).
- **Faixa no alto** (também na Linha 360°), só para a aba e as alterações dela: **Gravar na base que está agora na pasta** ou **Baixar as alterações e ler a base atual**.
- **Já gravadas:** as alterações desta página que estão na base anterior e não nesta entram na faixa. O Gravar pergunta à parte se elas vão também. **Cancelar é definitivo:** elas ficam só na base anterior e não são oferecidas de novo.
- **Baixar:** o arquivo `recuperacao-…` leva só as que saem da fila, e elas saem depois de você dizer que o arquivo foi salvo.
- **Produção:** usa o `baseId` da base, com a mesma faixa; Restaurar recusado e a janela ao reabrir dizem que a alteração é de outra base.

### TROCA-BASE-ID · Identidade de cada base · plataforma 4.0.4, Administração 3.1.9, Produção 3.2.5, Waste 3.1.28, Gel 3.1.4, Paradas 3.2.4, Equipamentos 3.12.5, Iniciativas 3.0.15, Linha 360° 3.22.7 (26/12/2026; em revisão)

A âncora só deduzia que a base era outra. Base recriada no mesmo lugar, com pouca história ou revisão maior, passava e recebia a alteração (visto em nove das dez bases; a Produção já recusava).

- **`baseId`:** as dez bases têm identidade própria (cadastro, Administração, Produção, Ordens, Waste, Gel, Paradas, Equipamentos, Iniciativas e Linha 360°). Ela nasce uma vez, quando a página cria a base, e fica: gravar não a troca, e a leitura nunca a inventa. Restaurar ou importar a base inteira traz a identidade do conteúdo.
- **Na fila:** cada alteração leva a identidade da base em que foi feita (`_base`, ao lado da âncora; só no navegador). No Waste o campo é `baseId`. Identidade diferente = outra base: nada é gravado. Identidade igual: vale a âncora, como antes, e o backup antigo da mesma base recebe a alteração.
- **Alterada sobre a cópia:** se a leitura falha ao abrir e a pessoa altera o que está na tela, a alteração leva a identidade da cópia deste navegador.
- **Alteração guardada pela versão anterior:** sem `_base` (nas Ordens, sem `bases`), conta como de outra base: fica guardada, com a mesma saída na tela, e nunca entra sozinha. A feita antes de haver base (página sem pasta, base ainda não criada) leva `_base` vazio e entra na base que nascer, como antes.
- **Saída na tela:** a mesma faixa em Paradas, Equipamentos, Iniciativas, Linha 360°, Produção, Cadastro e Gel. O Waste usa "Alterações não gravadas", as Ordens usam "Manter a da base / Usar a minha", e a base da Administração baixa a cópia `_NAO-GRAVADO` e mostra a da pasta. Se a base original voltar, a alteração guardada entra sozinha; no Waste, ela espera a escolha.
- **Cadastro (regra CAD-FILA-PERM também na faixa):** Gravar vale só para quem fez, com a sessão aberta, e a permissão dessa pessoa é conferida de novo no cadastro de agora. Baixar leva todas as alterações ao arquivo, mas só tira da fila as de quem está usando; com quem fez desativado ou fora do cadastro, quem edita o assunto pode tirar, vendo o que descarta, com linha na auditoria. As outras continuam guardadas e a faixa diz por quê. A conferência se repete na hora de gravar ou de tirar. Teste: `cad-fila-permissao`.
- **Formato:** cadastro e Produção passam a 3; as outras oito bases, a 2. Base de versão anterior abre só para consulta, sem migração. Base da versão nova sem `baseId` também não recebe gravação, e a tela diz o motivo. Saúde dos dados › Verificar pasta confere as duas coisas.
- **Página usada sem pasta (Waste, Gel):** a cópia do navegador ainda não tem identidade e continua valendo; a identidade nasce quando o arquivo é criado. O backup baixado nessa situação também não tem identidade: pode ser restaurado, e a base da pasta continua com a dela. Backup de versão anterior continua recusado.
- **Cópia do navegador de versão anterior (Gel):** não aparece na tela nem entra na base nova. A tela diz isso e oferece Baixar cópia ou Descartar.
- **Começar uma base nova na mesma pasta (Paradas, Equipamentos, Iniciativas e Linha 360°):** com o arquivo antigo fora da pasta e a cópia do navegador de versão anterior, **Recriar a base** oferece criar a base vazia, com confirmação. Recriar e **Escolher outra pasta** ficam na faixa acima da página, porque a plataforma oculta o topo do módulo; com o arquivo antigo ainda na pasta, a mesma faixa diz que é só consulta e como sair. A pendente feita na base antiga continua na fila e a faixa pergunta. Pasta nova: a pergunta de criar a base é a de sempre.
- **Gel sem base na pasta:** o evento lançado só no navegador, mesmo sem barril nem importação, continua depois do F5 e entra na base que nascer.
- **Pendente do cadastro sem o ID de quem fez** (fila anterior a 25/12/2026): a faixa não grava nem tira, porque não sabe de quem é. O arquivo baixado leva a alteração, e ela continua guardada neste navegador.
- **Navegador sem espaço:** se a alteração recusada não pôde ser guardada, a faixa diz que ela se perde ao fechar a página e pede para baixar agora.
- **Limite:** cópia do arquivo posta no mesmo lugar tem a mesma identidade e não se distingue da original.
- **Não mudaram:** exports, `exportsVersion`, pacotes do celular e receptor. No uso normal não há pergunta nova. Testes: `base-id` e `base-id-copia`.

## EQ-ARV-06 · Análise por área · plataforma 3.2.235, Equipamentos 3.12.0, Paradas 3.2.0, Linha 360° 3.22.2, Produção 3.1.33, Administração 3.1.4 (25/12/2026; em revisão)

Entrega 6 de 6. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md) › Entrega 6. Sem árvore no cadastro, nenhum controle novo aparece e os números são os de antes.

- **Área:** equipamento com filhos e todos os descendentes. A regra única é o `vacArea` (comum/bases). Pai ausente, ciclo ou pai desativado deixam o item como principal, como na árvore da Administração. Filho desativado sai da tela, e as paradas antigas dele continuam na soma.
- **Números:** ITP, utilização e estados da área são os da máquina principal; nada é somado. Paradas, OS e ações somam a principal e os subsistemas. A soma de paradas é em **minutos-máquina**, sempre com esse nome: não é tempo de linha parada.
- **Gargalo, limitante e espera** comparam só equipamentos sem pai, no Equipamentos, na Linha 360° e na Newsletter. O mesmo vale para "Mais tempo produzindo" e para os 8 menores ITP da Newsletter. Na Linha 360°, os valores dos pontos nas camadas não mudam com a árvore; já "Perdendo tempo por espera" e "Mais tempo produzindo" usam só o tempo dos principais do ponto, como no Equipamentos.
- **Equipamentos › Quadro:** a principal vira peça de área, com paradas, OS e ações da área e um botão para cada subsistema que pede atenção. **Abrir** mostra os subsistemas embaixo. O filtro **Área** vale para Quadro, Linha do tempo, planta e lista; as respostas do período continuam da linha inteira. Com filtro de saúde, pais e subsistemas aparecem lado a lado.
- **Equipamentos › ficha da principal:** seção **Área** com Pareto por subsistema e por motivo, ITP de cada subsistema (só informação), OS e ações. Em Falhas, **Incluir subsistemas**. Em Ordens de serviço, o filtro Equipamento aceita a área.
- **Paradas:** filtro **Área** e dimensões Área e Subsistema no Pareto. Com área, o MTBF da linha e o % do tempo programado ficam "—", porque não valem para minutos-máquina. Os links `#janela=` e `#pareto=` aceitam `area:CODIGO` no lugar do equipamento; se a área não existe mais no cadastro, a tela mostra a linha inteira e avisa.
- **Relatórios:** "Paradas por área" no relatório do Paradas (some com filtro de equipamento) e na Newsletter, como opção desligada por padrão. A linha "Fora de área" fecha a conta com o total.
- **Produção › Linha do tempo:** filtro **Área**, com a mesma regra do filtro Máquina. OEE, lançamentos e exports não mudam.
- **Ausência não é zero:** sem o Paradas ou as Iniciativas, "sem dado"; parada sem minutos fica fora da soma e é contada à parte.
- **Export do Equipamentos (aditivo; `exportsVersion` continua 1):** `areas: [{pai, filhos, de, ate, paradasMin, paradasN, porSubsistema: [{cod, min, n}]}]`, dos últimos 14 dias. Sem o Paradas, os três últimos são `null`; sem árvore, a lista é vazia.
- **Limite:** o campo `pai` não tem vigência no cadastro. A árvore de hoje vale para todas as datas; trocar o pai muda a área das paradas antigas.
- **Impressão A4:** a tabela de ordens de serviço (ficha e aba geral) cabe na folha, sem partir OS, tipo, data programada e nota SAP.
- **Linha 360°, mesma aba reaberta (ARRASTO-CASCA e CONTORNO-CASCA):** quando a plataforma reabre a aba em que a pessoa já está, a edição da planta continua ligada e o contorno em desenho fica; o redesenho espera o contorno terminar. Só o clique da pessoa na aba encerra a edição. Teste `linha-redesenho`.
- **Testes:** `vac-area`, `equip-area`, `linha-area`, `paradas-area`, `newsletter-area`, `timeline-area`.

## EQ-ARV-05b · Cadastro de campo pelo celular ADM · plataforma 3.2.226, Linha 2.53.0, Linha 360° 3.21.0, Administração 3.1.0 (24/12/2026)

Entrega 5, parte b. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md) › Entrega 5. Passo a passo: [CELULAR/LEIAME.md › Cadastro de campo](../CELULAR/LEIAME.md). Receptor: [receptor-v8-cadastro](receptor-v8-cadastro.md).

- **Contrato único:** `linha-cadastro-proposta` v1, validado por `vacCadProp.valida` (comum/bases): `id` `<AAAAMMDD>-<IDadm>-<n>-<r4>`, `mudancas.{posicoes,novos,fotos}`, coordenadas em % (0 a 100), até 200 posições, 50 novos e 60 fotos. Cada foto leva `sha256` e `bytes` do JPEG final, já com as marcas. Nome da foto por `vacCadProp.nomeFoto`: `<COD>_<Nome>_<AAAAMMDD>_<nn>.jpg`; códigos comparados em NFC, sem reescrever o que está gravado. `N<k>` só vale dentro da proposta: a chave global é `(id, prov)`.
- **Celular ADM (`celular/cadastro`):** só `GD.adm()` edita e envia. Move pino (Editar, segurar 400 ms), propõe filho (`N<k>`, que não volta), põe pino de quem não tem e tira foto com marcas (`vacMarcas.compor`, 1280 px, JPEG, sem EXIF). Rascunho em `linha.cad.rascunho` (só a diferença, id estável) e fotos no IndexedDB `linha-cadastro`, nunca no `localStorage`; `navigator.storage.persist()` no 1º rascunho. Foto sem arquivo aparece como "foto perdida" e trava Enviar e Baixar.
- **Envio:** Enviar ao Drive pelo receptor v8 (`cadEnviar`, `Cadastro/<id>/`, fotos antes e `proposta.json` por último, retoma pelo `listar`) ou Baixar ou compartilhar (sempre). Depois do envio a proposta congela em `linha.cad.enviadas`; o que entrou no rascunho no meio do envio vai para um rascunho novo, com outro id. Resposta da `proposta.json` perdida trava o rascunho e o Editar do mapa, com o motivo, até terminar o envio. Receptor sem resposta: "Não sei se o Drive aceita".
- **Número da foto:** `nn` por código e dia olha o rascunho, o envio em andamento, as enviadas e o maior número já usado no dia (`linha.cad.fotoN`): a enviada aprovada sai da lista e o número não recomeça.
- **Rascunho guardado à parte** (`linha.cad.rascunho.defeito-*`): aprovar ou descartar a enviada de mesmo id não apaga as fotos dele. Memória cheia logo depois do envio diz que as mudanças feitas depois ficaram à parte e saíram da tela.
- **Caixa (Importações › 07):** tipo `cd` em `vacCelCaixa`; fotos no IndexedDB `vacCelArq` deste navegador (`.demo` na demonstração), conferidas por SHA-256. Abrir pasta separa por proposta; Abrir arquivos aceita o que veio do compartilhamento. Foto que falta é nomeada ("falta a foto X"), nunca "0 fotos". Arquivo `.cortada-*`/`proposta.cortado-*` do receptor fica de fora.
- **Passo 1, Administração:** Criar equipamentos (passo 1) exige `Cad.podeEditarAssunto('equipamentos')`. Cria pela fila do cadastro, com `EqMes.proximo`, `papel:'equipamento'`, `tipo:'equipamento'`, `categoria:'linha'`, `ativo:true` e o campo aditivo `propostaCel:{id,prov}`. Só cria: não edita equipamento existente (regra 2). Pai desativado deixa o filho e os netos de fora; nome igual sob o mesmo pai oferece "Usar o existente". "Gravado" só depois de `Cad.confirmar`.
- **Passo 2, Linha 360°:** Configuração › Propostas de cadastro exige `fmPode('configurar')`. Análise linha a linha (`ok`, `conflito`, `repetida`, `ausente`, `invalida`, `semCodigo`); conflito só entra com escolha. Aplica posições e pinos novos (`pc-<id>-<prov>`) e copia as fotos para `IMAGENS/Linha/<COD Nome>/` sem sobrescrever (Web Lock por pasta, conferência por SHA-256, `_2` se o nome existe com outro conteúdo). Cada equipamento novo tem a sua linha: sem código (passo 1 não gravado) a proposta não fecha, mesmo sem pino nem foto. O que o passo 1 deixou de fora (`passo1.fora`, por exemplo pai desativado) aparece com o motivo e só fecha sem ele com a confirmação "Fechar a proposta sem o que o passo 1 deixou de fora". Equipamento desativado continua no cadastro e recebe a foto; a linha mostra "(desativado)" ao lado do nome (no celular não aparece: o mapa não leva os desativados). Com muitos nomes de fora, a lista do rodapé rola por dentro. Fecha com a op `{k:'cadProp'}` no bloco aditivo `cadPropostas`; `fora` (aditivo) lista o que ficou de fora, com o motivo. Retomar ou aprovar de novo não duplica; o arquivo trocado por outra estação no meio da conferência é lido de novo. "Arquivar e limpar" confere cada foto antes de apagar a cópia do navegador; foto que não foi para a pasta (equipamento fora do cadastro) aparece com Baixar e só sai com confirmação, anotada em `arquivado.semCopia`.
- **Volta:** `MapaEnv.pacote` leva `aprovadas` (as 50 mais recentes, só confirmadas) e, aditivo, `fora: {<id>: [N<k>]}` para a proposta fechada sem o que o passo 1 deixou de fora (essa não vai em `aprovadas`; as 50 contam juntas). Também aditivo, `fotosFora: {<id>: [nome]}` (juiz 2): as fotos do `fecho.fora` que não voltam com um `N<k>` (até 60 nomes por proposta). O celular ADM tira as enviadas, com as fotos, menos as de `fotosFora`, que ficam em `linha.cad.fotosFora` com aviso, Baixar e Apagar; os `N<k>` de `fora` voltam ao rascunho com os pinos e as fotos deles, e um aviso (até 50 novos e 60 fotos no rascunho; senão a enviada espera). Sem espaço no navegador para esse registro (ou para o aviso da devolução), a enviada fica com as fotos e o próximo mapa, ou abrir o Cadastro de novo, tenta outra vez. Juiz 4: a devolução não traz de novo o que já está noutra enviada aberta (N<k>, pino ou foto); a devolução começada e não terminada fica marcada (`linha.cad.devolvendo`) e Enviar ao Drive e Baixar tentam terminá-la antes; se não dá, recusam com o motivo (`RV.devMotivo`/`RV.faltaDev`, juiz 5): falta de espaço, "não cabe no rascunho" (saída: Desfazer) ou "o mapa recebido não traz mais a proposta" (saída: Descartar a proposta). Se a devolução terminada ali muda o rascunho, o envio para ("confira a lista e envie de novo"). O mesmo `N<k>` com outro nome ou pai noutra enviada aberta (ou no rascunho) é outro equipamento: a devolução espera, com aviso (`[data-conflito]`), e nada se perde; escolhida a opção menor e segura (sem renumerar, porque o nome das fotos começa pelo `N<k>`). O Enviar ao Drive e o Baixar seguram a trava `linha-cad-conciliar` e marcam `linha.cad.envioAtivo` (renovado a cada 15 s, vale 60 s): a devolução de outra aba espera o envio terminar, também sem Web Locks, e tenta de novo quando a marca sai. Descartar uma proposta tenta logo a devolução que esperava por ela. As cópias de foto de um rascunho que não gravou saem, e o aviso das fotos fora só mostra foto com arquivo no IndexedDB. Limite: um mapa de plataforma sem `fotosFora` tira a enviada com todas as fotos, como antes. O rascunho com a proposta.json sem resposta (`linha.cad.enviando.proposta`) e fechado no mapa vira enviada antes (`congelaPerdida`). O `N<k>` cujo pai não está na árvore recebida mostra "o equipamento de cima não está mais no cadastro" (ou "o equipamento de cima (N<j>) foi desfeito", quando o pai era um `N<j>` desfeito), a ficha troca o pai (`trocaPai`) e Enviar ao Drive e Baixar ficam travados até a troca (`RV.bloqueio`, também na chamada direta). Com texto digitado num formulário do Cadastro, o redesenho pelo evento `storage` espera. Um Web Lock (`linha-cad-conciliar`) faz uma aba de cada vez; as outras redesenham pelo evento `storage`. Publica o mapa em `Gestao/mapa.json`. Com 50 ids reais no tamanho do teste M6 (313 equipamentos) o QR fica em 11 partes.
- **Bases e números:** só acréscimos, sem mudar `schemaVersion` (`equipamentos[].propostaCel`, `cadPropostas`, `cadPropostas[].fora`, `aprovadas`, `fora`). OEE, ITP, paradas e Waste não mudam; os equipamentos novos aparecem no export da Produção como qualquer equipamento criado à mão.
- **Drive:** ninguém apaga nada em `Cadastro/`. A pasta da proposta aprovada e arquivada é apagada à mão.
- **Testes:** `cad-proposta.test.mjs`, `cad-caixa` (C1 a C11), `cad-aprovar-adm` (A1 a A7), `cad-aprovar-linha` (B0, L1 a L7), `cad-retomar` (R1 a R5, R3c), `cad-nfc` (N1 a N5), `linha-mapa-pacote` (M7, M7c), `cad-celular-editar` (E1 a E8), `cad-juiz` (J1 a J7: proposta só com novos, passo 1 com sobra, foto fora do cadastro, renomeado, foto de desativado), `cad-janela` (JA1 a JA5: as janelas de revisão na casca, 1440×900 e 1366×768, letra DejaVu, clique real no Aprovar, rodapé com 50 nomes de fora e o QR do mapa e dos modelos inteiro na tela; JA5, sem rolar nada, de 1280×720 a 1920×1080: janela sem rolagem lateral, o mapa mais pesado com pelo menos 3 px por módulo, Pausar/Baixar arquivo/Fechar à vista por elementFromPoint e a captura da tela inteira lida pelo jsQR), `cad-celular-devolve` (D1 a D11b e D2c: limites de 50 novos e 60 fotos, duas abas, formulário e lista entre abas, memória cheia, pai fora e N<k> desfeito, devolução pela metade sem repetir, aviso sem foto, cópias que não se acumulam, motivo do limite e do mapa, mudança antes do envio, o mesmo N<k> com outro nome, envio e devolução juntos), `cad-celular-fotos` (F1 a F6), `cad-celular-envio` (V1 a V7), `receptor-cad-sim.test.mjs` e `cad-ponta-a-ponta` (P1 a P11: mapa, envio, Abrir pasta, passos 1 e 2, `aprovadas`, técnico, a variante sem receptor novo e o `fora` de volta ao rascunho; P10 e P11: resposta perdida, pai fora do cadastro, reenvio sem repetição e `fotosFora`).
- **Substituto do receptor:** `testes/receptor-cad-sim.cjs` roda o contrato v8, o mesmo do receptor da main.

## WASTE-FILA · Alteração do Waste feita sem a pasta · plataforma 3.2.218, Waste 3.1.19 (24/12/2026)

Antes, a alteração feita com a pasta fora do ar era a cópia inteira da base. Se outra pessoa gravasse nesse meio-tempo, a alteração saía da tela ou ia para um arquivo baixado.

- **Fila por operação:** cada alteração vai para a fila do navegador (IndexedDB) com quem, quando, a pasta de origem e o que a pessoa viu. Quando a pasta responde, cada operação é aplicada sobre a base lida agora, na ordem, e o export sai do que foi gravado no arquivo.
- **Mesma regra da gravação direta:** os 12 comandos do Waste usam o mesmo código pelos dois caminhos (`OPS`), com o teste `waste-ops-paridade`.
- **Não deu para gravar:** campo mudado por outra pessoa, item excluído, mês fechado, importação repetida ou versão mais nova vão para "Alterações não gravadas", no alto da página, com o motivo. Botões: Gravar o meu (quando faz sentido), Baixar e Descartar. A que depende de outra não gravada espera junto. Sem espaço no navegador, a alteração não sai da fila: fica na lista só desta página, com Baixar e Descartar, e é guardada na sincronização seguinte, sem recarregar. Ela não trava a gravação comum. Descartar uma de que outras dependem: a pergunta diz quantas são; o que ainda vale sem ela grava, e a que mexe num item que a descartada criaria vai para "não gravadas", com o motivo e Baixar. Nada é descartado sozinho.
- **Duas abas:** "Alterações não gravadas" é um registro por operação no IndexedDB (`nao:<id>`), relido antes de usar; uma aba não apaga a da outra, e a outra aba atualiza a lista sozinha.
- **Já gravada:** a linha da auditoria leva o id da operação. Reaplicar depois de uma confirmação que falhou não duplica item nem linha; mudança posterior de outra pessoa não é desfeita.
- **Pasta de origem:** atualizada em toda conexão. A operação de outra pasta espera aquela pasta. Sem pasta definida, a página pergunta "Vincular e gravar?" antes de gravar; Cancelar não grava essas (nem a que depende delas), que ficam na faixa com Baixar e Descartar. As outras alterações da pasta atual continuam gravando. Já cancelado nesta pasta, a faixa mostra as retidas, e as que dependem delas, ao reconectar, sem perguntar de novo.
- **Fechar a página** pergunta enquanto houver alteração que não coube na fila do navegador.
- **Restaurar cópia** não roda com fila pendente. Erro inesperado numa operação, ao aplicar ou ao conferir, a manda para "não gravadas" e as seguintes gravam.
- **Reabrir mês e restaurar ordem:** valem para o fechamento (data e quem fechou) e as exclusões vistos (ao abrir a janela de Restaurar), na operação `viu` e `viuIds`; a base não muda. Outra estação fechou o mês ou excluiu a ordem de novo: nada é desfeito; pela fila vai para "não gravadas" sem Gravar o meu; com a pasta, a página avisa.
- **Comentário de relatório e nomes padrão:** levam o que a pessoa viu no clique. Se outra estação mudou depois, a tela pergunta antes de gravar por cima; pela fila, vai para "não gravadas" com Gravar o meu.
- **Base:** campo novo e opcional `op` (id da operação) nas linhas de `audit` de perdas-base.json, aditivo; `schemaVersion` não muda (liberado pela coordenação, 24/12/2026). Sem mudança em fórmulas, números ou export.
- **Ações abertas no export (r5):** toda gravação do arquivo relê Iniciativas, também a fila aplicada pela sincronização e pela conexão, a alteração antiga pendente e Criar a base. Leitura já em curso que começou antes do pedido, ou em outra pasta, não serve: é esperada e Iniciativas é lida de novo, tudo no mesmo prazo de 3 s por gravação (gravar, sincronizar, conectar), que conta só o tempo esperando Iniciativas, mesmo com duas releituras; sem tempo, null. Leitura pedida antes não conta como leitura feita.
- **Auditoria cortada (WASTE-RELOGIO-CORTADA, 25/12/2026; 3.2.243, em revisão):** a conferência "já gravada" não usa hora de computador. A alteração guarda na fila qual era a última linha da auditoria. Só se essa linha saiu da base o histórico do item vale como prova; na dúvida, a alteração não conta como gravada.
- **Testes:** `waste-fila` (24 casos, duas estações e duas abas), `waste-reabre-mes` (7 casos), `waste-fila-r4` (14 casos: sem espaço, nota, auditoria cortada, Vincular, erro na conferência, nomes padrão, gravação com alteração presa, prazo de Iniciativas, base lenta, descartada com dependentes (3), fechar a página, outra aba), `waste-ops-paridade`, `export-leitura-firme` (Waste, casos r4 e r5).

## EQ-ARV-05a · Cadastro no celular (consulta) · plataforma 3.2.213, Linha 2.51.0, Linha 360° 3.19.0, Administração 3.0.31 (23/12/2026)

Entrega 5, parte a (só consulta). Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md) › Entrega 5. Passo a passo: [CELULAR/LEIAME.md › Cadastro](../CELULAR/LEIAME.md).

- **Pacote aditivo:** `linha-mapa` continua `v:1`, com `id`, `geradoEm`, `vb` e `pontos[].{id,n,nome,x,y,eqs}` iguais. A Linha 360° (`MapaEnv.pacote`) acrescenta `arv` (`[{c,n,p?,x?}]`: equipamentos ativos, sem a linha; `p` é o ancestral ativo mais próximo; `x` marca o pai gravado que não vai, desativado, ausente ou em ciclo: 1 avisa, 2 quando o onde está da Linha 360° vem desse pai), `pontos[].niv`, `pontos[].pol` (só com 3 ou mais vértices) e `pontos[].sug` (1 = os `eqs` do ponto são só sugestão). Nenhuma base, export ou `schemaVersion` muda. Não grava (sem `Store.commit`).
- **Celular ADM e Drive:** o `mapaLimpo` do lançador guarda os campos novos, cortados em texto e quantidade (até 2000 códigos por ponto; `x` só 1 ou 2, `sug` só 1), venha o mapa do QR, do arquivo ou de `Gestao/mapa.json`. O Linha antigo descarta o que não conhece e mostra os mesmos pontos. Mapa sem `arv` continua aceito. O mais novo (`geradoEm`) substitui o anterior.
- **Para a árvore chegar:** plataforma 3.2.213 ou mais nova, Linha 2.51.0 no celular ADM e o mapa gerado de novo na Linha 360°. Com o Linha antigo, o ADM publica o mapa sem a árvore.
- **Módulo `celular/cadastro`:** 5º botão do menu, em todos os celulares. Lê só `linha.mapa` e a planta guardada (`VAC_LINHA_PLANTA`). Não grava e não chama a rede. Árvore, Por ponto, Sem local, busca sem acento (até 50) e ficha com caminho e onde está.
- **Onde está:** a regra da Linha 360° (`ondeEq`/`ondeTxt`), conferida por `cad-celular-onde.test.mjs`: o ponto gravado com o código em `eqs`; senão, o ancestral mais próximo com ponto gravado ("dentro de <pai> (Ponto N)"); senão, a sugestão do próprio código ("Ponto N · sugerido"); senão, "sem local no mapa". Com `x` 2 no caminho, "sem local" e o aviso "O pai não está no cadastro enviado". Sem local conta só o vínculo gravado. A lista de um ponto mostra 30 e "e mais N". A linha (código `LINHA`) não entra.
- **Mapa:** zoom por nível com os limites de `vacMapa.ZOOM` (150 / 300 / 500 %, nível 4 ou mais no menor entre 500 % e o máximo do celular, 6). O marcado aparece em qualquer zoom. O foco do Ver no mapa e o toque no contorno usam a regra da Linha 360° (`enquadrarPonto`). `CADMAPA` é uma cópia mínima do `vacMapa`, conferida por teste.
- **Ausência não é zero:** sem mapa, "Os pontos do mapa ainda não chegaram…". Sem `arv`, "A árvore ainda não chegou. O ADM envia o mapa de novo pela Linha 360° (plataforma 3.2.213 ou mais nova)." e a lista por ponto, nunca "0 equipamentos" nem "sem local". Sem planta, o motivo (`VAC_LINHA_PLANTA_ESTADO`), e a árvore e a busca continuam.
- **Árvore suja:** ciclo e pai ausente vão para a raiz, sem laço, com o aviso "O pai não está no cadastro enviado". Código em `eqs` fora da `arv` aparece como "fora do cadastro enviado". Nomes sempre escapados.
- **Voltar:** o Voltar do Android fecha uma camada por vez (lista do ponto, mapa, ficha, lista, menu). Escape e ✕ fazem o mesmo, mesmo depois de tocar na planta.
- **Perfis:** campo opcional `perfis[].celular.cad`, gravado só pela fila do cadastro. Sem ele, o Cadastro aparece: os perfis que já existem passam a ver o módulo. A caixa **Cadastro (consulta)** no quadro No celular esconde. O Cadastro não conta para abrir direto no único módulo; o perfil só com ele vê "Seu perfil só tem a consulta do Cadastro no celular". Não é trava de segurança.
- **Tamanho real:** 313 equipamentos em 4 níveis e 40 contornos dão 11 partes de QR (33,5 kB). No celular, abrir, buscar e abrir o mapa levam menos de 1 s.
- **Diferença conhecida (dado sujo):** contorno de 2 vértices não vai no pacote, e o celular enquadra o pino. A Linha 360° enquadra a caixa desses 2 vértices, que ela também não desenha.
- **Número da plataforma:** `node scripts/renumerar-versao.mjs <de> <para>` troca o número provisório em VERSION, Novidades, aviso do Cadastro, package, homologação e na documentação que cita o número com a marca da entrega (EQ-ARV-05a ou os arquivos da homologação); `--verificar` prova a ida e volta numa cópia. **Renumere antes de juntar a main:** com o mesmo número duas vezes em Novidades, o script recusa.
- **Testes:** `linha-mapa-pacote` (M4 a M6), `mapa-drive` (A8 a A10), `cad-celular` (B1 a B6), `cad-celular-consulta` (C1 a C10), `cad-celular-mapa` (K1 a K9), `cad-celular-mapa.test.mjs` (paridade com `vacMapa` e `enquadrarPonto`), `linha-inicio-perfil`, `renumerar-versao.test.mjs`.

## CHK-TURNO · Checklist preenchido em equipe no celular · plataforma 3.2.217, Linha 2.52.0, Linha 360° 3.20.0 (23/12/2026)

A liderança monta e envia; o turno preenche junto, cada um no seu celular; outra pessoa confere. O Drive guarda pelo receptor v7. Passo a passo em [CELULAR](../CELULAR/LEIAME.md) › Checklist do turno.

- **Onde está:** telas em `celular/checklist-turno` (incluído em `celular/checklist`), fila e envio em `celular/linha` (`TURNO`), regras em `celular/turno-regras`. As mesmas regras valem no celular, no receptor e na importação da plataforma.
- **Quem monta:** perfil com **Envia checklist para o turno**. Sem o campo no perfil, só LIDER, SUP e ADMIN. O receptor confere com `Checklist/cadastro.json`.
- **O que entra:** células equipamento e nível do catálogo oficial, a base fixa de Segurança, GMP e Registro, Center Line e perguntas avulsas (OK/NOK, número, texto ou foto). Item desativado não entra; a base fixa desativada fica fora com aviso.
- **Turno e dia:** o código do turno é o do cadastro (T1, T2, T3). O dia é o do início do turno; turno que cruza a meia-noite não muda de dia.
- **Quem faz:** a equipe se combina (**Eu faço**) ou já vai dividido pelos minutos. Quem não está em "Quem recebe" pode ajudar, com o nome registrado.
- **Resposta:** OK, NOK ou N/A. NOK pede observação e foto, ou o motivo de ir sem foto. Mudar um NOK pede observação, e o resultado continua dizendo que foi NOK.
- **Respostas diferentes** da mesma pergunta ficam as duas visíveis e impedem concluir até alguém resolver, com observação.
- **Conferência:** itens de GMP e Qualidade são conferidos por quem não os respondeu nem resolveu, só depois de abrir a lista. Resposta que muda ou chega depois precisa ser vista de novo. A GMP-05 é preenchida pela conferência, ninguém responde à mão, e não entra nos totais.
- **Conclusão:** quem conclui responde se a linha toda foi limpa. Situações finais: **Concluído**, **Encerrado com falta** (motivo obrigatório) e **Cancelado** (só a liderança, com motivo). **Aguardando conferência** vale quando ninguém do turno pode conferir o que falta.
- **Chegou depois:** resposta que chega com o checklist fechado fica registrada à parte e não muda o resultado.
- **Totais:** OK + NOK + N/A + falta + diferentes + valor = número de perguntas, sem a GMP-05. Pergunta com respostas diferentes e algum NOK conta em NOK.
- **Sem sinal:** respostas ficam na fila do aparelho e saem na ordem, com o autor original. Reenvio não duplica. Enviar um checklist novo precisa de rede; o rascunho fica guardado.
- **Limite:** o receptor v7 foi testado em simulador, não no Apps Script real nem com vários celulares ao mesmo tempo.

Testes: `chk-regras`, `chk-montar`, `chk-fila`, `chk-fila-falhas`, `chk-enviar`, `chk-parecer`, `chk-juntos`, `chk-concluir`, `chk-parecer-t5`, `receptor-turno` e `chk-cadeia` (do celular à importação, com os mesmos números).

## CHK-CRONO · Checklist com cronômetro no celular · entrega 13 (01/01/2027)

Quem monta o checklist do turno escolhe o **Cronômetro** no último passo. Quem preenche toca em **Iniciar** uma vez; depois, cada **OK e próxima** conclui a atividade e começa a seguinte.

- **Escolhas:** Sem tempo (padrão, igual a antes), Tempo total ou Por atividade; Na ordem ou Ordem livre. Vai no documento (`crono: {por, ordem}`) e fica no modelo salvo. Depois de enviado não muda. Na ordem livre, **Fazer esta agora** na lista troca a atividade e guarda o tempo da anterior.
- **Tela:** atividade de agora, tempo, previsto, a próxima e quanto falta, com os botões no pé, sem rolar em 320 × 568. Passou do previsto: fica vermelho, diz quanto passou e continua. Nada conclui sozinho. O topo conta o **checklist todo**; o pé conta o que falta **para você**, com a atividade de agora e o tempo previsto dela. Em tela pequena o título encolhe e o tempo fica inteiro.
- **Toque duplo:** quando a tela muda debaixo do dedo (começar, pausar, retomar, voltar, corrigir, concluir, trocar de pessoa), o segundo toque em menos de 700 ms não vale.
- **Pausa e pular:** a pausa começa no toque; o motivo é opcional. **Pular** manda a atividade para o fim e guarda o tempo dela. N/A guarda o tempo, mas não entra na soma do previsto. Corrigir depois não apaga a medida.
- **De onde sai o tempo:** das horas guardadas no celular (`linha.turno.crono.<ID>`), nunca de um contador. Tela apagada, app fechado ou celular reiniciado não param nem zeram. Acerto do relógio com a tela acesa é descontado para todas as pessoas do celular; com ela apagada nada é comparado, porque o aparelho dormindo pareceria acerto. Se o relógio voltou com o app fechado, fica o que já estava medido.
- **Tempo para conferir:** o tempo suspeito fica guardado e marcado **conferir** (`med.conferir`): `relogio`, quando o relógio mudou 1 min ou mais durante a medida; `alto`, quando passa de 3 vezes o previsto e de 15 min a mais (sem previsto, acima de 15 min). Aparece assim na lista, no Concluir e na Linha 360°, e fica fora do total e do CSV até alguém tocar em **Confirmar**, no celular ou na Linha 360°. Confirmar não muda a resposta nem a conferência. **Não contar este tempo** deixa a atividade em "—". Acima de 24 h o tempo não é guardado: a tela diz antes, e de novo ao responder. A resposta vale. Limite: relógio adiantado com o app fechado, sem chegar ao tempo alto, não dá para perceber.
- **Equipe:** cada pessoa tem o próprio cronômetro e só um corre por vez. Quem inicia sem escolher grupo fica com o grupo da atividade que começou, para dois não fazerem a mesma. Respostas dadas pela lista, fora da atividade do cronômetro, ficam sem tempo.
- **Resposta:** campo novo `med: {s, de, ate, pausas: [{de, ate, motivo}]}`, com `s` em segundos inteiros, de 1 a 86400, até 60 pausas, e `conferir` só quando suspeito. A confirmação vai no evento `responder` com `confirma`. Medida inválida é descartada e a resposta vale. Sem medida aparece "—", nunca zero. App antigo ignora os campos e continua respondendo.
- **Memória cheia ou leitura negada:** o app avisa, não diz que começou nem que pausou, e a resposta continua valendo.
- **Linha 360°:** ao importar, o cartão **Tempo previsto × real** ganha "Medido no celular", com a **soma das pessoas**, em quantas atividades, e o **tempo corrido**, do primeiro início ao último fim. A mesma pessoa em dois celulares não conta duas vezes o mesmo intervalo. Por atividade, cada pergunta mostra **Tempo medido** por pessoa. O CSV da execução ganha duas colunas no fim e a linha do total. O tempo real (fim menos início) e o tempo com a equipe não mudam.
- **Receptor:** as regras do turno mudaram. O v9 precisa ser publicado com o `CELULAR/receptor-drive.gs` atual. Com o receptor anterior o checklist funciona, sem cronômetro, e o app avisa.
- **Limpeza e organização:** abre no Plano do dia, com **Nova execução** e **Importar do celular** à vista. OK, NOK e NA têm 44 px.

Testes: `chk-crono`, `chk-regras` e `limpeza-abre-hoje`.

## CHK-RESULTADO · Resultado do checklist do turno na Limpeza · plataforma 3.2.217, Linha 2.52.0, Linha 360° 3.20.0 (23/12/2026)

O checklist preenchido no celular pelo turno (`linha-checklist`) entra em Linha 360° › Limpeza e organização como execução montada, uma vez só.

- **Como importar:** baixe do Drive os arquivos de `Checklist/turno/` e use **Importar do celular** (um ou vários; **Abrir JSON** também aceita). A prévia mostra dia, turno, quem concluiu, OK, NOK, NA, sem resposta e avisos. Nada grava antes de **Importar**. Arquivo inválido fica na lista com o motivo; os outros entram.
- **Permissão:** a Linha 360° não tem linha própria em Administração › Perfis; usa a de **Equipamentos**. Importar pede **Lançar / editar** em Equipamentos. Trocar uma execução já concluída aqui pede também **Fechar / reabrir** em Equipamentos. Marcar essas permissões libera o mesmo na página Equipamentos: lançar OS, e fechar e reabrir. Nos perfis padrão, Liderança e Supervisor não têm nenhuma das duas em Equipamentos: veem a prévia, mas não importam.
- **Entra concluída** só a que o celular concluiu e que passa nas regras da Limpeza. Encerrada com falta, aguardando conferência, com respostas diferentes sem decisão, sem quem concluiu ou com data impossível entra **em andamento**, com o motivo. Aberta ou cancelada não entra.
- **É parcial:** conta por atividade e nunca cumpre N1, N2 ou N3. Dia e turno são os do documento. Turno fora do cadastro aparece como veio, com aviso.
- **Executor e verificador:** executor é quem mais respondeu entre os conferidos por outra pessoa (empate pelo ID); verificador é quem mais o conferiu. Cada item guarda quem fez e quem conferiu, pelo ID. Quem respondeu sem estar em "Quem recebe" aparece normalmente. Pessoa que saiu do cadastro aparece pelo ID, "fora do cadastro".
- **NOK corrigido** aparece como OK com **Era NOK** e a observação original.
- **NOK fora das contas:** NOK de Center Line e de pergunta avulsa não somam no % OK nem no NOK. Aparecem na prévia, no histórico e na execução com o selo "N NOK fora das contas", e no CSV do histórico na última coluna, "NOK fora das contas". O NOK é o registro do celular: medir o Center Line depois na plataforma muda o valor, mas não tira o selo nem o NOK do CSV.
- **Avulsas e respostas que chegaram depois** ficam em seção própria na tela, no CSV da execução e na folha, fora dos totais. A que chegou depois não muda o resultado.
- **GMP-05:** é preenchida pela conferência. A prévia mostra os totais das regras do celular (`turno-regras`) e, à parte, "Verificação independente" com o nome de quem conferiu (conferência completa), "parcial, por <nome>. Ainda falta conferir." ou "pendente" (campos `verificado` e `verificadoPor` das regras). Na execução, o item GMP-05 só fica OK com a conferência completa.
- **Código fora do catálogo:** atividade ou Center Line que esta plataforma não tem entra e conta igual. Pergunta criada no celular e aprovada com outro código (a mesma `chave`) é gravada com o código aprovado e não gera aviso. A prévia e a execução avisam "Fora do catálogo desta plataforma" com o código. Sem as atividades de um nível, o checklist não aparece como nível cheio.
- **Categoria que não existe aqui:** o arquivo inteiro é recusado, e a mensagem diz a atividade e a categoria. Ela manda aprovar a proposta de modelos ou, sem proposta, conferir se a pasta é a certa; se o arquivo passou pelo receptor, diz que ele continua no Drive. Tirar só a atividade não é seguro: a resposta dela (até um NOK) sumiria, os totais ficariam diferentes dos do celular, "linha toda" e o item conferido na GMP-05 deixariam de bater, e a segunda importação diria "Já está na plataforma", porque a `rev` é a mesma. Aprove a proposta de modelos e importe de novo.
- **Chave de pergunta repetida:** o arquivo é recusado, e a mensagem diz a chave e as duas perguntas. Na gravação, as duas ficariam com o mesmo código e uma resposta sumiria.
- **Mesmo arquivo de novo:** "Já está na plataforma". Se outra estação importou antes, a tela diz que já estava. Arquivo mais novo mostra a diferença. Execução mudada aqui só é trocada com **Substituir pela do celular**; se ela mudar de novo depois da marcação, a caixa desmarca e avisa. Ponto, posto, anomalias e nº da OS ficam os da plataforma.
- **Datas:** dia do turno mais de 7 dias no futuro gera aviso. Resposta ou conclusão fora do período entre a véspera do dia do turno e 45 dias depois também; a hora absurda e o tempo real ficam em branco.
- **Pedidos de ação e OS:** desligados de fábrica; ligar e regras em CHK-PEDIDOS, abaixo. A Linha 360° lê o campo `pedidos` do arquivo e, se ele vier, os botões Criar ação e Pedir OS (com **Lançar / editar** em Equipamentos) abrem o formulário de Iniciativas ou de Equipamentos já preenchido. Nada nasce sem gravar lá. Criado, aparece o vínculo e não é oferecido de novo. Pedido com mais de 365 dias não oferece criar: a OS ou ação fechada pode ter saído da lista publicada; confira na página dela.
- **Fotos:** só a referência. O arquivo fica no Drive, em `Checklist/turno/<id>`.
- **Base:** campos aditivos na execução (`origemCelular`, `origemRev`, `origemSel`, `importadoEm`, `importadoPorId`, `avulsas`, `atrasadas`, `faltas`, `pedidos`, `avisosCelular`) e por item (`porId`, `em`, `confId`, `confEm`, `tambemIds`, `resId`, `resEm`, `eraNok`, `nokObs`, `fotos`, `semFoto`, `vCel`; no Center Line, também `valorCel`). `schemaVersion`, fórmulas e níveis não mudam.
- **Exports depois de importar:** nenhum campo novo, mas `exports.cil` passa a contar o que veio do celular, como já conta um checklist montado aqui.
  - `desafios`: numa execução **concluída**, desafio de Qualidade OK soma em `aprovados` e NOK soma em `reprovados`. NOK sem anomalia/OS informada entra em `semOS` e vira pendência sev 2 (`cilDesafioReprovado`).
  - `atrasadas` e as pendências sev 2 `cilAtrasada`: atividade que já tinha registro, não fechou a cota do período anterior e ainda não foi feita no atual. Um único OK no período atual já a tira da lista, mesmo que a cota ainda não esteja completa. O contrário também acontece: o primeiro registro de uma atividade de mais de uma vez por período pode pô-la na lista no período seguinte, se faltou a outra vez.
  - `cumprimento`: só entram semanas, quinzenas e meses já fechados. O OK soma em `cumpridas` do período do dia do turno (até a cota), então importar o turno de hoje só muda o número quando o período fechar. A primeira vez de uma atividade também a põe em `previstas`.
  - `atrasadas` e `cumprimento` (este, depois de o período fechar) contam o OK já na execução em andamento, não só na concluída. Atividade geral (SEG, GMP, REG-01 e as sem equipamento) só conta com "A linha toda foi limpa?" em Sim.
  - Não mudam: `niveis`, `concluidas`, `emAndamento` e `tempoRealMin`. NOK de Center Line e de avulsa não entra em `exports.cil`.
- **Limites:** a mesma `rev` do documento conta como igual, então pedido novo precisa subir a `rev`. Quem mantém a versão da plataforma não recebe as respostas atrasadas do arquivo novo. Página de plataforma anterior que já estava aberta quando a base mudou de versão, ao mudar um valor de Center Line importado, apaga, daquele parâmetro, o NOK, a observação, quem respondeu, o motivo sem foto e o valor original (o resto fica). Aberta ou recarregada depois, a estação antiga fica só para consulta na Linha 360° ("Base mais nova que o motor"). Atualize todas as estações e feche ou recarregue as páginas abertas antes de importar.
- **Testes:** `chk-converter`, `chk-importar` e `chk-ressalvas`.

## Limpeza e checklist · entrega 21 (01/01/2027; plataforma 4.0.32, Linha 3.6.0): CIL-TROCA, CIL-KAL04, CHK-PEDIDOS e DESAFIO-AVISO

### CIL-TROCA · a troca de catálogo pede o desafio
- **Na tela:** Linha 360° › Limpeza e organização › Plano do dia. Quando a Produção registra uma troca de catálogo, aparece o cartão "Desafio pendente", com hora e catálogos, e o botão **Fazer desafio**. A opção "Hoje tem troca" do plano, da Agenda e das pílulas acompanha; desmarcar vale para aquela data.
- **De onde vem:** só do export da Produção (`lotesDia`, trocas do servidor e setups lançados; 10 dias). A Linha 360° não grava nada na Produção nem recalcula a troca. Sem esse dado, a tela diz que a Produção não informou e a marca manual continua.
- **Uma troca, um desafio:** a lista é refeita a cada leitura, então troca corrigida, apagada ou reimportada vale como está agora. Dois registros viram uma troca só quando se cruzam ou quando um catálogo informado é igual e a distância é de até 150 min (6 h com os dois catálogos). Setup sem catálogo só se junta à troca do servidor a até 60 min; dois setups sem catálogo são duas trocas.
- **Ligação:** a execução guarda a troca a que responde em `troca` (campo aditivo: `em`, `fim`, `dia`, `de`, `para` e `vistas`, as outras trocas que existiam perto na hora de ligar). O export não traz ID nem máquina da troca; valem o início e os catálogos.
  - Aberta pelo cartão, liga sozinha. Aberta por outro caminho, liga sozinha se só há uma troca pendente, a daquela hora, e mostra qual é; com mais de uma, a pessoa escolhe num toque.
  - Sem ligação (registro antigo ou do celular), nunca fica verde: aparece "Desafio feito às HH:MM: confirmar a troca", com **É desta troca** (operação `liga`, com pessoa, hora e histórico).
  - Troca apagada: o desafio fica "Sem troca" e não passa para outra, nem de catálogos iguais. Troca corrigida: continua dela quando os horários se cruzam, ou quando os catálogos são iguais, a hora mudou até 6 h e o desafio é posterior ao novo início. Na dúvida, pede confirmação.
- **Duas estações:** o código da execução sai da hora da troca (`CIL-aammdd-Thhmm`), e as duas gravam na mesma execução, também com a hora corrigida no meio do caminho.
- **Hora que vale:** a do fato, que é o início da execução; no celular, a hora em que a pessoa respondeu lá. Quem gravou aqui e quando fica em `reg`, só para auditoria.
- **Feito (verde):** só com todos os desafios QUA ativos em **OK**, na execução ligada à troca, concluída e anterior à troca seguinte. NOK mostra "Desafio reprovado" até ser refeito com OK; N/A mostra "Não aplicado: confirmar" e continua pendente; N/A não apaga um NOK. "Feito" do plano não traz resultado e não conta. Execução cancelada pede de novo.
- **Nada se apaga:** resposta trocada fica em `hist`, com a pessoa e a hora dela; vale a última, com "Reprovado antes" à vista. A edição não muda `porId` nem `em` do que veio do celular.
- **Cada troca tem o seu:** o que não foi feito antes da troca seguinte aparece como "Não feito antes da troca seguinte", no cartão por 3 dias e em Qualidade e validades; feito tarde, a tela diz a hora e não fica verde. Ao abrir o desafio da troca seguinte, a falta vai guardada em `troca.antes`. A pendência da troca atual não expira enquanto a Produção a informar (10 dias).
- **Sem dado não é "nenhuma troca":** dia sem registro do servidor mostra "sem dado da Produção", com até quando ela foi lida.
- **Limites:** confirmar um N/A com motivo ainda não existe: ele fica pendente até ter OK ou NOK. Troca sem desafio só fica além dos 10 dias se alguém abrir o desafio de uma troca seguinte nesse prazo; a tela diz o limite. Apagar uma troca e chegar outra igual, sem nenhuma no meio, é o mesmo dado que corrigir a hora: vale como corrigida.

### CIL-KAL04 · setup da Kallfass com tempo a confirmar
- `aConfirmar` em `itens.json` guarda o item pronto, com 15 min. Ele fica fora do catálogo, dos níveis, do plano, das execuções e do pacote do celular.
- **Confirmar:** em Execuções e catálogo, cartão "Tempo a confirmar", com permissão de configurar. O item entra na base com histórico e passa a ser um item da semente como os outros.

### CHK-PEDIDOS · NOK no celular pede ação ou OS
- **Chave:** Administração › Apps de celular › Checklist: pedir ação ou OS no NOK (`parametros.celular.pedidos`). Desligada de fábrica. Desligada, o pacote, o documento e a tela são os de sempre.
- **Caminho:** a chave vai ao celular dentro de `avisos`; o checklist montado depois disso leva `pedir:true`. Na tela do NOK, a pessoa escolhe Não, Ação ou OS. A resposta guarda `pede` e o documento traz `pedidos`, um por pergunta e tipo.
- **Na caixa de entrada (4.0.32):** pedido que nasce da resposta vale com a versão dela: retirado ou trocado no celular, o da versão anterior do checklist não volta. Pedido com código próprio (registro `pedido` do receptor) soma entre versões, e a Linha 360° o recebe mesmo já estando numa versão maior, sem mexer nas respostas.
- **Apagado no Drive:** pedido e tempo listados em `apagados` do `tudo.json` saem do checklist na caixa, e um arquivo antigo não os traz de volta. Se o checklist já entrou na Limpeza, nada é apagado lá: aparece em **Verificar manualmente**.
- **Sai sozinho:** NOK corrigido, ou resolvido como OK ou N/A, tira o pedido. NOK que chega depois da conclusão ainda pede.
- O celular não abre nada. A ação e a OS nascem na execução importada, pelos botões de sempre e com a mesma origem (`cil|<execução>|<pergunta>`). Com OS aberta dessa origem, Equipamentos mostra a que existe e não cria outra, também com duas estações. OS concluída ou cancelada libera outra.
- **Receptor anterior ao 9:** descarta a escolha, e o app avisa quem enviou.

### DESAFIO-AVISO · desafio reprovado avisa
- **Chave:** Administração › Apps de celular › Avisos do celular › Desafio de qualidade reprovado (`desafioNok`). Desligado de fábrica e sem ninguém na lista. Sem quem receba, não salva ligado e diz o que falta. Desligado, não vai no pacote.
- **No receptor 9:** NOK num desafio QUA, respondido, resolvido como NOK ou chegado depois da conclusão, avisa cada pessoa da lista uma vez por autor e desafio, menos o autor. Corrigido para OK no mesmo envio não avisa. O texto traz o desafio e o checklist, nunca a pessoa, e manda seguir o procedimento oficial.
- **Limite:** só o checklist do celular avisa; reprovado lançado na plataforma continua na pendência de sempre.

Testes: `limpeza-troca` (com combinações geradas), `os-limpeza-unica`, `chk-pedidos`, `avisos-painel`, `chk-regras`, `avisos-regras` e `receptor-avisos-chk`.

## PACOTE-A · Ações sem dado, alvos de 24 px, Formulários A4 em 360 px e A4 do Montar sem corte · plataforma 3.2.189, Equipamentos 3.11.0, Linha 360° 3.18.0 (23/12/2026)

- **A1 · Ações sem o resumo de Iniciativas (contrato 1):** no Equipamentos, sem `iniciativas-base.json` (ausente, com erro ou de versão anterior) Ações diz "sem dado" no cartão do Quadro, na gaveta (com o motivo, no lugar de "Nenhuma ação aberta.") e na ficha (`saudeEq` dá `ac:null`). Na Linha 360°, a camada Ações abertas e o resumo da área dizem "sem dados". Com o resumo lido e nenhuma ação, 0. Teste `equip-acoes-sem-dado`.
- **A2 · Formulários A4 em 360 px:** o filtro (`#fmFiltro`) encolhe com a barra (`min-width:0`, `max-width:100%`); sem rolagem lateral em 360x640, 390x844 e 1366x768 com a DejaVu. Teste `form-360`.
- **A3 · Alvos de 24 px no Equipamentos (WCAG 2.5.8):** botões, links, abas e campos com pelo menos 24 px de área de clique em todas as abas, visualizações do Quadro, seções da ficha, OS, gaveta, parada marcada e janela Abrir OS, em 1366x768 e 390x844. Só a área cresce (altura mínima, bloco em linha); a parada curta da Linha do tempo ganha 24 px de largura de clique sem mudar a barra; o botão do calendário dos campos de data (comum/interface) tem 24 px em todas as páginas. Ficam de fora só os links no meio de frase (exceção "inline"). Teste `equip-alvos-24`.
- **A4 · A4 do Montar checklist sem corte:** a faixa "mensagem do nível · Previsto …" quebra a mensagem em até duas linhas e mantém o Previsto inteiro; antes era uma linha só, medida pela largura da Arial, e com a DejaVu o Previsto saía do papel. Teste `limpeza-montar-papel-fontes` (9 fontes).
- **A4b · Testes com pasta fictícia:** a ajuda `pasta-ficticia` só entrega o quadro depois de a casca mostrar a pessoa; antes, a casca ainda sem perfil abria a Linha 360° na aba da visão V1 (Limpeza) e a levava à Planta quando a sessão chegava. Teste `pasta-ficticia-sessao`.
- **Devolução do juiz do #397 (mesma 3.2.189):**
  - **Linha do tempo, paradas vizinhas (regressão do A3):** a área extra de clique da parada (alvo de 24 px) deixou de ser um `::after` que cobria a barra visível da vizinha. Agora é um elemento à parte (`i.tl-hit`, mesmo `data-tls`), por baixo de toda barra visível, e para na metade do vão. Em tela estreita a barra visível (mínimo de 3 px) também não passa dessa metade. Teste `equip-tl-vizinhas`: 5/8/5, 10/5/3, 15/3/5 e 5/3/5 min em 1440, 1366 e 390 px, com o "Abrir no Paradas". Só layout.
  - **E-mail da Linha 360° (contrato 1):** sem Iniciativas ou Equipamentos, a linha Risco diz "sem dado" para a parte que falta e a situação não conclui "Adequado". Teste `linha-ausencia-sem-dado`.
  - **Ausência não vira zero (contrato 1):** na Linha 360°, o resumo da área e o pino dizem "sem dado" quando a página de origem não foi lida (`fonteCam`: Paradas para tempo, ocorrências e quebras; Equipamentos para OS; Iniciativas para ações). No Equipamentos, o quadro e a gaveta dizem "Paradas: sem dado" sem o resumo do Paradas. A Linha 360° passa a usar exatamente "sem dado". Teste `linha-ausencia-sem-dado`.
  - **Sessão guardada na partida da casca:** o `setUserId` depois da leitura do cadastro via o runtime ainda sem o cadastro novo, e a pessoa só aparecia na consulta de 1 s. Até lá valia a visão V1: a Linha 360° mostrava Limpeza e pulava para a Planta. Agora um `useLayoutEffect` logo depois do que configura o runtime (mesmas dependências) lê a pessoa, com a mesma regra de sessão (sessão vencida continua sem pessoa). Depois de um clique ou tecla, a aba padrão em uso fica fixa na página (`abaFixa`): a sessão que chega depois não troca a aba nem perde o digitado. Teste `linha-sessao-guardada`.

## SESSAO-NOME · Nome de quem entrou · plataforma 3.2.190, Produção 3.1.21, Gel 3.0.7, Waste 3.1.14, Paradas 3.1.1, Administração 3.0.22 (23/12/2026)

Antes, digitar outro nome trocava o nome da sessão e mantinha o ID. A auditoria e o registro de backup saíam com o nome de uma pessoa e o ID de outra.

- **Com sessão:** o nome vem do cadastro, pelo ID. "Seu nome", na Configuração do Waste e de Paradas, só pode ser lido e diz de onde vem.
- **Sem sessão:** vale o nome digitado, e o ID e o perfil antigos saem do navegador.
- **Gel:** o campo Responsável guarda a última pessoa digitada só para ele. O cabeçalho e o PDF seguem com quem entrou.
- **Administração, "Esqueci a senha":** a auditoria e o campo "alterada por" registram quem está na sessão.
- **Nome diferente do cadastro no navegador:** trocado numa versão anterior ou pessoa renomeada na Administração. Com sessão válida, volta ao nome do ID ao abrir a página e quando o cadastro muda, em todos os módulos.
- **Sessão sem nome guardado:** as páginas usam o nome do cadastro e não perguntam "Seu nome".
- **Código (comum/bases):** `vacNomeLivre` grava o nome digitado fora do login; `vacNomeIguala` acerta o nome guardado.
- **Limite:** registro já gravado com o nome trocado não é corrigido.
- **Teste:** `sessao-nome`.

## PROD-REDESENHO-OUTROS · Campos da Produção que perdiam o digitado no redesenho · plataforma 3.2.182, Produção 3.1.20 (23/12/2026)

Juiz da coordenação (22/12/2026). Quando outra estação grava, a tela da Produção se relê e se redesenha. Alguns campos perdiam o que estava digitado.

- **Esperam a confirmação, como as horas:** scrap e observação do Lançar meu turno (`#opScrap`, `#opNote`; antes eram substituídos sem aviso quando a outra estação gravava: agora o dela fica, o digitado fica no campo e o aviso pede confirmação, como `d-note` e `ps-note`), quantidade real da ordem no Plano do mês (`[data-ord]`) e observação do lote (`[data-lnote]`) entraram em `CAMPOS_LANC`. Nada é gravado no meio da digitação; Tab ou Enter grava o valor inteiro.
- **Formulário que só grava no botão:** minutos da hora extra e Segurança e qualidade (`CAMPOS_RASCUNHO`). O redesenho espera a digitação; se a tela é refeita (troca forçada depois de 15 s), o que estava preenchido (inclusive "Sim" e a quantidade) e o foco voltam. No campo de número que volta, o cursor fica no fim: a tecla seguinte à troca forçada (a pessoa digitando no segundo 15) continua o número (3, troca, 7 = 37).
- **Foco sem `data-fk`:** o campo em foco volta pelo atributo de dados ou pelo `id`; também o botão em que o Tab parou depois da hora (Registrar parada, `data-addev`), quando a gravação termina ou é recusada com o arquivo fora.
- **Pergunta "Criar base":** enquanto está aberta, a página confere a pasta a cada 1,5 s; se o arquivo voltou (ou a releitura já leu a base), fecha sozinha e a conexão (inclusive a da casca, `vacPagina.conectar`) lê a base existente. "Criar" nesse instante não regrava: `Store.connect` só cria quando o arquivo continua ausente; se o clique cai junto com o fechamento automático, vale o arquivo que voltou.
- **Virada do dia (NAV-04-B, 3.2.170):** com observação, scrap ou segurança e qualidade do Lançar meu turno, minutos da hora extra, quantidade de segurança e qualidade, quantidade real da ordem ou observação do lote em edição, o dia novo espera a saída do foco (o digitado e o foco ficam) e entra quando o foco sai, sem a página ficar presa.
- **Quadro de scrap:** guarda o scrap que mostrou ao abrir. Se outra estação gravou outro scrap no turno (ou no catálogo) depois disso, Gravar avisa com os dois totais e não grava; Gravar de novo grava o que está no quadro.
- **Chave da tela:** calculada já com a aba do grupo (Lotes abre em Ordens); antes o 1º redesenho parecia troca de tela. No Lançar meu turno ela leva também a data e o turno resolvidos (`opResolvido`, inclusive "Turno atual"): trocar de turno ou de data é troca de tela, e o digitado recusado de um turno não é reposto no outro (é avisado como não gravado).
- **Rascunho preso ao registro (devolução do juiz do #385):** cada rascunho guarda a que registro pertence e só volta para ele: Segurança e qualidade pelo dia e turno do próprio formulário (`data-sq-day`, `data-sq-turno`), hora extra pelo turno. Antes ele voltava pela posição do campo, e trocar de turno ou de data levava o preenchido para o outro registro (o Salvar e o Concluir turno gravavam nele). Trocar de turno, data, linha ou aba com rascunho aberto avisa que não foi salvo; o rascunho fica guardado (`App.rascunhos`, só da pessoa e da pasta) e volta quando a pessoa abre aquele registro de novo, marcado "Preenchido e não salvo" com Descartar (no formulário de SQ, ao lado do Salvar; na hora extra, depois do campo).
- **Rascunho da pessoa e da pasta (2ª devolução do juiz):** a tela desenhada guarda a pessoa e a pasta (`App.telaDono`). Se mudaram (sair, entrar outra pessoa, outra pasta), o que estava preenchido e não salvo (SQ, hora extra, observação, scrap, ordem, lote) não é lido como rascunho de quem entrou nem gravado por ela: a tela é desenhada de novo sem isso, com aviso. Trocar de pessoa redesenha a tela (`vacAoTrocarUsuario`).
- **Digitar depois de Salvar:** o que foi salvo é a foto do formulário no clique. Depois da gravação, só sai do rascunho o campo igual ao salvo; o que a pessoa digitou enquanto a gravação corria fica (marcado), e a versão de partida passa a ser a da própria gravação, sem aviso de "outra estação" no Salvar seguinte.
- **Concluir turno com SQ não salva:** o clique não grava mais nada. A confirmação diz que há valor não salvo e o que será gravado; Concluir relê a pasta, confere a outra estação, grava e conclui. Voltar não grava.
- **Segurança e qualidade com duas estações:** o formulário guarda a versão do registro que a pessoa via quando começou a preencher (`data-sq-ver`: conteúdo, quem e quando). Salvar e Concluir turno releem a pasta; se a outra estação salvou outro registro, nada é salvo, o aviso mostra o dela e diz que o preenchido fica e que os campos não mexidos passam a mostrar o dela. Salvar de novo grava o formulário como está na tela.
- **Ordem e lote com duas estações:** quantidade, início e fim real da ordem e observação do lote passam pela mesma conferência dos campos do Lançamento (`confereTela`): se a outra estação gravou outro valor no campo, o dela fica, o aviso mostra os dois e confirmar de novo grava o digitado.
- **Fora:** sem mudança de fórmula, meta ou formato da base. Virada do dia e Observação ficaram como estavam.
- **Quem salva é quem clicou (3ª devolução do juiz, 23/12/2026):** o dono do rascunho é a pessoa pelo ID do cadastro (homônimos não dividem; sem ID ou sem sessão, o nome) e a pasta pela entrada (`idDaPasta`, `isSameEntry`: duas pastas com o mesmo nome são donos diferentes). `noClique()` guarda o dono no clique e o confere depois de cada espera (releitura da pasta) e antes de montar o registro; mudou, nada é salvo, com aviso. Passam por ele Salvar de segurança e qualidade, Concluir turno (com e sem SQ pendente) e Salvar comentário do relatório. Sem espera (hora extra, observação, ordem, lote, diálogos com motivo), `run()` recusa a ação vinda de tela desenhada para outro dono. Quando o dono muda, os diálogos abertos (menos os fixos, como a pendência deste navegador) fecham, o Concluir pendente e o comentário não salvo do relatório de quem saiu são descartados, com aviso. Comentário digitado enquanto o Salvar grava fica no campo, marcado, com o salvo como ponto de partida. Voltar à mão ao valor salvo tira a marca. Concluir turno que outra estação já concluiu avisa e não grava de novo no clique; na reaplicação da fila (4ª devolução) o Concluir não muda nada, avisa quem concluiu (`S.reaplicando`, `avisosReapl`) e o resto da fila grava. As perguntas da pasta (criar a base ou o arquivo de ordens, horário do cadastro, situação da base: `daPasta`) não fecham quando o dono muda. Com ID, o dono é só o ID: renomear no Portal não descarta o preenchido. Testes `producao-fila-concluido`, `producao-criar-base-troca-pessoa` e casos 27 do `producao-rascunho-dono`.
- **F5 ou fechar a página com rascunho:** o navegador pergunta antes de sair (`beforeunload`, como o comentário do relatório). Se a pessoa sai mesmo assim, o rascunho se perde: ele vive só enquanto a página está aberta.
- **Comentário e resumo do relatório (RP-RASC, juiz da coordenação, 22/12/2026):** na Produção › Relatórios, o comentário e o resumo editados ficam como rascunho de cada relatório (tipo e período) até salvar ou descartar, marcados "Rascunho não salvo" com Descartar. Antes, sair do campo e mudar o período (ou o dia virar, ou a outra estação gravar) apagava o que foi escrito. Trocar de relatório avisa; o rascunho nunca vai para outro relatório, nem pelo Salvar de lá. Salvar relê a pasta e, se a outra estação salvou outro comentário depois que o rascunho começou, nada é salvo e o aviso mostra o dela. O rascunho parte do texto que a tela mostrava (mesmo que a releitura já tenha trazido o da outra estação). Salvar sem ter mudado o comentário (ou depois de digitar e voltar ao mostrado, ou só com espaço no fim) não grava nada e a tela passa a mostrar o salvo. F5 pergunta; PDF, Excel, cópia e impressão levam o que está no campo e avisam que não está salvo. Só da pessoa e da pasta (`rpDono`): trocar de pessoa refaz a tela, e Salvar e digitar conferem o dono.
- **Testes:** `producao-relatorio-rascunho` (RP-RASC, 18 casos; 11, 12, 12b e 12c (25/12/2026) vermelhos antes da correção; 1, 1b, 2 e 4 vermelhos na 3.2.172 e 10b antes da 2ª devolução), `producao-rascunho-dono` (2ª devolução do juiz: troca de pessoa com SQ, observação e hora extra, troca de pasta com SQ, marca e Descartar, digitar depois de Salvar, Concluir com SQ não salva e com a outra estação, F5; 11 casos vermelhos antes da correção; 3ª devolução, casos 19 a 26 com a pasta lenta de 0,4, 1 e 2 s: 17 vermelhos antes), `producao-rascunho-registro` (devolução do juiz do #385: troca de data, turno, "Turno atual" e linha com rascunho e com gravação recusada, Concluir e Fechar turno com o foco no campo, SQ, ordem e lote com duas estações, hora extra incluída; 9 casos vermelhos no #385 antes da correção), `producao-redesenho-virada` (7 campos na virada) e `producao-redesenho-formularios` (casos 1 a 9c; 9 e 9b vermelhos antes do cursor no fim; 1, 1b, 2, 3, 4, 5, 6, 7, 7b e 8 vermelhos em 3.2.169; 3b e 8b guardam o que já valia), `producao-redesenho-outros` e `producao-tela-edicao` ajustados ao novo comportamento.

## EXPORT-LEITURA-FIRME · Leitura do arquivo de outra página · plataforma 3.2.214, Linha 360° 3.19.1, Equipamentos 3.11.7, Paradas 3.1.10, Produção 3.1.28, Waste 3.1.18, Administração 3.0.32; Gel e Iniciativas pela ficha comum (24/12/2026)

As páginas leem o export das outras (Produção, Waste, Gel, Paradas, Equipamentos, Iniciativas, Linha 360°, Ordens). Números provisórios até a reserva da coordenação.

- **Troca do arquivo no meio:** a leitura passa por `vacLerOutra` (comum/bases). NotFoundError por um momento (no nome ou no conteúdo) ou NotReadableError é lido de novo, antes de dizer "não está na pasta".
- **Falha que continua:** a página mantém os números da última leitura boa **da mesma pasta** e mostra a faixa comum `vacLeituraAnterior` logo antes do conteúdo, em todas as abas, também dentro da plataforma: página, arquivo, motivo e hora da leitura anterior. A faixa some quando a leitura volta. Sem leitura anterior, sem dado (nunca zero).
- **Relatório e impressão:** os PDFs (`vacPdf`) levam o mesmo texto numa faixa sob a faixa BD (uma linha); o relatório da Administração leva o texto inteiro; a impressão mostra a faixa.
- **O que sai do módulo não usa a leitura anterior:** `exports.resumo` da Administração fica null para o módulo com aviso; os pacotes do celular (Gestão e Dia) usam só a leitura de agora. No Waste, as Iniciativas são lidas de novo ao conectar e antes de cada gravação, só esse arquivo (sem esperar as outras bases; arquivo sem mudança não é relido), com prazo de 3 s: a gravação nunca falha nem espera mais por causa delas. Vale para todo caminho que grava o arquivo, e a leitura em curso de antes do pedido não serve (ver WASTE-FILA). `acoesAbertas` por ordem é null só se a leitura falhou ou não terminou no prazo; com as Iniciativas ausentes de verdade, conta só as ações do Waste. A ficha da ordem mostra — para null, nunca 0, e a soma de competências com parte null também.
- **0 byte:** arquivo de outra página com 0 byte é falha de leitura em todas as páginas (antes, no Waste lendo o Gel e no Paradas, contava como ausente). A regra BASE-VAZIA continua só para a base própria.
- **Uma linha por arquivo:** a Produção lê o arquivo do Waste para o SQDCP e para as Ordens; a faixa mostra uma linha só, com a hora mais antiga. Export de versão incompatível não é leitura anterior: a faixa não fica.
- **Menos leitura:** Waste e Administração só leem o texto se a data ou o tamanho mudaram; a Administração lê os módulos ao mesmo tempo e confere a pasta pela entrada (`isSameEntry`), não pelo nome da subpasta.
- **Só a leitura mais nova vale:** uma leitura antiga que termina depois da nova não apaga nem volta o dado.
- **Não mudou:** números, fórmulas, filtros e formato das bases.
- **Testes:** `export-leitura-firme` (um só, por módulo e arquivo: troca passageira, falha contínua com a faixa visível, o PDF, o relatório e o pacote da Administração, 0 byte, leitura antiga, ausência de verdade e ações abertas do Waste) e `gel-base-vazia-conectar` (0 byte do Gel lido pelo Waste).

## GEL-DIA-ABERTO · Registro do dia só aberto acompanha a outra estação · plataforma 3.2.214, Gel 3.0.10 (24/12/2026)

- Na Produção do dia do Gel, ao reler a base, o registro aberto sem nada digitado é refeito com o que outra estação gravou no mesmo dia. Antes era preciso trocar de dia e voltar.
- O que a pessoa está digitando continua (GEL-DIGITA). Teste `gel-dia-aberto`.

## TOQUE-POS · Toque repetido, atalhos e dias futuros · Linha no celular · plataforma 3.2.217 (provisória), Linha 2.52.0

- **Dois toques rápidos (TOQUE-DUPLO-TIPO):** em botão que liga e desliga (tipo, condição, conserto, motivo, situação, atividade da rotina, dia do Histórico, blocos que abrem e fecham, microfone do ditado e, no checklist, Eu faço, Tirar e Manter na edição, o que limpar e Mudar a ordem), o segundo toque no mesmo botão em menos de 300 ms não conta. Outro botão vale na hora, e dois toques com pausa continuam desligando. Contador e chip de tempo ou quantidade aceitam toque rápido. A lista está em `VAC_AVISO.LIGA`.
- **Segundo toque no vizinho (TOQUE-VIZINHO, 3.2.221, Linha 2.52.1):** quando o toque muda a tela (remover parada ou peça, trocar de passo, abrir uma folha), o segundo toque rápido cairia no botão que entrou no lugar. No mesmo ponto da tela (menos de 30 px, menos de 400 ms), ele não conta se o botão anterior saiu dali ou se era de tirar ou acrescentar item (`VAC_AVISO.TIRA`). O mesmo botão, como mais e menos, vale toque a toque; o vizinho que já estava ao lado e a pergunta que a pessoa trouxe rolando a tela com o dedo, também; a rolagem do próprio app não solta a trava, mesmo num celular lento. Mouse, teclado e campo de escrever ficam fora. A regra é uma só (`VAC_AVISO.vizinho`), inclusive para o checklist do turno. Remover parada e remover peça mostram Desfazer. No mapa do Cadastro, a folha do ponto abre no clique, não ao levantar o dedo, para o clique do mesmo toque não cair nela. Testes `linha-toque-vizinho` e `modelos-editor` (E11).
- **Pergunta repetida no checklist (3.2.221):** Incluir, na montagem e na edição, não oferece a pergunta cuja `chave` já está no checklist, mesmo com outro código. Teste `chk-enviar`.
- **A lista muda debaixo do dedo:** ao montar o checklist (Novo checklist › Perguntas), e também em Vão entrar na edição e em Remover foto, depois de Tirar, Incluir, Remover ou das setas de ordem, outro toque no mesmo lugar só vale após 400 ms sem tocar, para não atingir a pergunta vizinha nem desfazer o primeiro. A mesma seta na mesma pergunta vale toque a toque. A tela fica onde está ao tirar ou incluir, então duas perguntas seguidas saem no mesmo lugar, com pausa.
- **Atalhos do Resumo do turno (ATALHO-MUDO):** Paradas, Scrap, Gel e Foto do quadro aparecem na Operação em Ver tudo numa tela. Levam ao bloco, abrem o que está recolhido e contornam o bloco por quase 2 segundos, também quando ele já está à vista. Sem paradas, Paradas mostra as horas, onde elas são lançadas. Logo depois de digitar uma hora, o redesenho da tela cortava a rolagem e nada acontecia; agora o destino é mantido (`irAoBloco`, `mostraBloco`). Sem animação quando o aparelho pede menos movimento.
- **Dias futuros do Histórico (DIA-FUTURO):** na Operação e na Manutenção, o dia que ainda não chegou aparece tracejado, sem fundo, e não abre. O leitor de tela diz "ainda não chegou"; antes dizia "sem turno fechado" ou "nada", como um dia sem registro. Com o Histórico aberto na meia-noite, o dia novo abre na batida do relógio dos avisos (60 s) ou ao voltar ao app; com o dedo na tela ou campo em uso, espera (`VAC_VIRADA`).
- **Não mudou:** número gravado, fórmula, formato das bases e telas da plataforma no computador.
- **Testes:** `linha-toque-pos`.

## TOQUE-LINHA · O toque vale logo depois de digitar · Linha no celular · plataforma 3.2.210, Linha 2.50.0 (24/12/2026)

Na Operação e na Manutenção do celular, sair de um campo refazia a tela no meio do toque, e o botão saía de baixo do dedo.

- **Redesenho espera o toque:** o que um campo pede ao mudar só acontece depois do clique, ou 350 ms depois de o dedo sair. Com a pessoa em outro campo ou com uma folha aberta, espera até ela sair (`depoisDoToque`, `VAC_AVISO.semToque`).
- **Número calculado não espera:** cada tela tem uma função `textos()`, que desenha a própria tela à parte e passa para a aberta texto, cor, aviso e valor dos campos que ninguém está usando. O campo em uso, o foco e o que ainda não é valor (hora pela metade, minutos acima do limite) ficam como estão.
- **Espera sair do campo:** botão, campo e linha de lista novos, porque só o redesenho liga o toque deles. Botão que não vale mais some na hora.
- **Conserto:** o botão de um tempo maior que o total atual é recusado, com aviso, e nada muda.
- **Dedo na tela:** a rolagem até o campo em uso, quando a altura muda ou o campo recebe o foco, espera o dedo sair (no máximo 30 s). Sem dedo, sai em 60 ms, como antes.
- **Duas abas:** Descartar devolve a imagem trocada nesta aba. A caixa do Juntar diz "Há outros campos: baixe a cópia" só para o que a lista dela não mostra.
- **Abrir para concluir:** o desfazer do "assumi" some depois do envio e é guardado por pessoa.
- **Não mudou:** número gravado, fórmula, formato das bases e telas da plataforma no computador.
- **Testes:** `linha-toque-campo` (todos os campos, tela com o foco preso comparada com a tela redesenhada) e `celular-perfis-dono`, casos 20 a 23.

## AVISO-MAN · Avisos do Linha: atendimentos do turno e avisos com o app fechado · plataforma 3.2.209 e 3.2.227, Linha 2.49.0 e 2.54.0, Administração 3.0.28 e 3.1.1 (24/12/2026)

Aviso dentro do app para o técnico fechar o que abriu no turno. Passo a passo: [CELULAR/LEIAME.md › Aviso para fechar os atendimentos do turno](../CELULAR/LEIAME.md). Regras completas: [desenho](superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md), seção 5.

- **Só com o app aberto.** O aviso com o app fechado é a próxima etapa (AVISO-MAN em [PENDENCIAS](../PENDENCIAS.md)).
- **Quando:** 30 min antes do fim do turno e 1 h depois, uma vez por pessoa e horário, só com algo aberto. Fechar numa aba tira a faixa da outra. Em dia sem jornada do turno, o card sai sem hora.
- **Desligar ou mudar os minutos:** Administração › Apps de celular › Avisos do celular › Atendimentos do turno para finalizar (`parametros.celular.avisos.man`, aditivo; sem o campo, 30 min antes e 60 depois, ligados). Vai no Linha.html gerado, no QR comum e privado, no arquivo e na transmissão entre celulares (`linha.avisos`, o mais novo vence), sempre com o valor em vigor. Celular antigo ignora; cadastro de plataforma antiga, sem o campo, mantém o que o celular tem. Cada horário tem o próprio liga e desliga, de 5 a 120 min. Desligado o de depois, depois do fim do turno um botão discreto no Início da Manutenção ainda leva a Falta fechar.
- **Painel Avisos do celular:** sete eventos (atendimentos do turno; checklist enviado, concluído e fora do prazo; turno fechado; atendimento aberto há mais de 12 h; versão nova do app), cada um com liga e desliga, quem recebe e prévia do texto. Perfis e turnos se cruzam (Liderança do 1º turno); as pessoas somam. Mostra quantas vão receber e avisa quando não há ninguém. Grava só o que mudou em `parametros.celular.avisos`. Se outra pessoa mudou o mesmo aviso até o Salvar, nada é gravado: a tela diz quem e quando, mostra a versão gravada e guarda a sua para **Aplicar a minha** ou **Descartar a minha**. Em avisos diferentes, ficam os dois. Quem recebe vai no cadastro enviado: mudou perfil, turno ou pessoa, envie o cadastro de novo aos celulares do ADM.
- **Com o app fechado (3.2.227):** precisa do receptor 8 e de Ativar avisos em cada celular; sem isso vale só o lembrete dos atendimentos, com o app aberto. A notificação sai do Google sem texto, e o celular busca a mensagem no Drive. Menos de 20 min antes do fim do turno vira 20. Instalação: [guia por aparelho](../CELULAR/GUIA-APARELHOS.md), parte 9. Nada testado ainda no Google nem em celular real.
- **Pacote do celular:** `avisos = {v, fuso, jornadas, ev}`, com quem recebe já em IDs e os turnos não produtivos, no formato que o `avisoConfig` do receptor 8 confere. O fuso é o do computador que envia o cadastro.
- **O que entra:** atendimento em andamento ou pendente sem motivo, atendimento com dado faltando e rotina não fechada. Pendente com motivo registrado aparece à parte e não avisa.
- **Continua no próximo turno:** marca à parte (`mm.continua`), com motivo. Não altera o atendimento, some depois de 7 dias e vai ao Drive junto do atendimento.
- **Dono pelo ID:** vale quem usa o celular. Item sem ID fica em grupo próprio e diz o que fazer. Na Rotina, quem está fora da lista escolhe o nome por dia.
- **Liderança:** Indicadores › Equipe › Ficou aberto no turno, até o último envio de cada celular.
- **Não mudou:** situação, tempos, o número "para fechar" do menu e o formato das bases.
- **Testes:** `avisos-regras`, `avisos-base`, `avisos-man-app`, `avisos-man-lista`, `avisos-man-juiz`, `avisos-adm`, `avisos-painel` e `avisos-painel-duas`.

## CEL-PERFIL · Módulos do Linha por perfil · Administração e Linha no celular · plataforma 3.2.206, Linha 2.48.0, Administração 3.0.26 (23/12/2026)

O perfil diz quais módulos aparecem no app Linha. Passo a passo: [CELULAR/LEIAME.md › Módulos por perfil](../CELULAR/LEIAME.md).

- **Cadastro:** campo aditivo `perfis[].celular = {op, man, ges, chk, enviar}`; `schemaVersion` não muda. O campo só é gravado quando alguém muda uma caixa, sempre com os cinco valores.
- **Sem o campo:** os quatro módulos aparecem e só os códigos `LIDER`, `SUP` e `ADMIN` (exatos, em maiúscula ou minúscula) enviam checklist. Substituir o código de um perfil grava no novo o que valia no antigo e avisa quantas pessoas ativas ficam no antigo; o celular recebe para elas o código ativo no fim da cadeia, sem mudar o cadastro da pessoa.
- **Envia checklist para o turno:** libera **Montar checklist**, Editar e Cancelar em Checklist e formulários (CHK-TURNO, acima). Quem não tem a caixa preenche e confere.
- **Pacote:** `linha-cadastro` e o Linha.html gerado levam `gente` (`id`, `n`, `t`, `p`) e `perfis` (`c`, `n`, `celular`), só ativos. Nunca vão e-mail, senha ou área, nem nada disso na página pública. Com 150 pessoas fictícias, o cadastro passou de 6 para 8 QR.
- **No celular:** `linha.gente` guarda a lista mais nova, `linha.eu` o ID escolhido e `linha.eu.depois` o Agora não. Pacote sem `gente` mantém a lista guardada; cadastro mais antigo é recusado. A pessoa é sempre o ID: homônimos se distinguem por ele, e os avisos mostram o ID quando o nome se repete.
- **Quem usa também assina:** ao confirmar "Sim, sou eu", os próximos turnos, atendimentos e rotinas saem em nome da pessoa (`mt.operador`, `mm.tec`, com o ID). Se ela não está na lista do módulo, ele pede o nome. O que já foi lançado não muda. Agora não não muda quem assina. Cadastro novo com o nome corrigido atualiza a assinatura do mesmo ID, só para os próximos registros.
- **Módulo escondido com dado:** o menu avisa turno, atendimento e rotina guardados e o rascunho do Checklist (celular ADM). O menu cabe sem rolagem com até um aviso.
- **Aberto num módulo escondido:** se é da própria pessoa ou não tem ID de dono, o aviso mostra **Abrir para concluir** e o módulo abre sem ganhar cartão no menu nem mudar o perfil (`PERF.conclui`, `VAC_LINHA.soConcluir`). Lá dentro não começa turno, atendimento nem rotina: os botões ficam desativados, com o motivo escrito, e **Lançar** só continua turno da própria pessoa ou sem dono. O que é da pessoa segue editável. Registro sem ID de dono mostra de quem é e só aceita ajuste do que já existe e a conclusão; o de outra pessoa é só consulta. A gravação confere isso também (`PERF.avalia`), só no registro que a pessoa mexeu: diferença em outro registro ou de formato antigo nunca barra o dela, e a gravação do próprio app (juntar abas) não é recusada. Se a junção desfaz algo que não é da pessoa (o perfil ou a pessoa mudou com a tela aberta), o aviso "Abas juntadas, menos o que não é seu" diz de quem é, mostra o texto para copiar e oferece a cópia desta aba; "Nada se perdeu" só aparece quando nada se perdeu. Se a junção não grava (memória cheia), os atendimentos já gravados voltam ao que eram, a tela e a memória continuam como estavam, e o mesmo aviso, com o texto e a cópia, aparece a cada tentativa. Se esse retorno também falha, o quadro de conflito diz que os atendimentos já foram gravados e as rotinas não, e **Descartar** só recarrega depois de retirar o que foi gravado. Se outra aba gravou no meio, o dela fica, e Descartar avisa antes de recarregar. Descartar também devolve a foto trocada e não gravada, sem passar por cima da que outra aba gravou. A junção e a releitura põem o conteúdo novo nos mesmos registros da memória (`assenta`): foto em preparo, mapa e Desfazer continuam valendo, e "anexada" só aparece com a foto gravada. Foto: a permissão é conferida antes de gravar ou apagar a imagem, e a troca que não vale devolve a imagem anterior. Atendimento sem ID e sem nome é só consulta até a própria pessoa tocar em **É meu, vou concluir** (o nome dela aparece junto); aí os campos liberam, e **Não é meu, desfazer** vale enquanto ela não mudou nada, mesmo depois de recarregar (`linha.assumiu`, só no aparelho). Turno sem ID e sem nome só aceita o nome da própria pessoa, com confirmação. Em registro sem ID, apagar o que já existe não grava; corrigir grava. Zero lançado é valor e pode ser corrigido. ID repetido no aparelho: abre e conclui o da própria pessoa. No registro da pessoa, o campo Técnico ou Operador fica fixo. O dono é achado por `linha.eu`, mesmo fora da lista da Manutenção, e a rotina de dia anterior abre no dia dela. Concluído tudo, a tela diz "Tudo concluído. Volte ao menu." Rotina antiga sem técnico fecha sem ganhar dono e não entra na plataforma. Rotina fechada sem nenhum minuto também não entra e sai do aviso. Limite: com a memória do celular cheia, o texto que não coube em registro de outra pessoa (o app avisa "Não gravou") volta ao gravado na próxima gravação da pessoa. O acesso é conferido a cada abertura e some quando nada mais está aberto. Se é de outra pessoa, o aviso diz para ela se identificar em Dados e envio › Trocar.
- **Conflito na Administração:** se duas pessoas mudam o quadro No celular do mesmo perfil, a janela mostra cada caixa com o nome da tela e a escolha é por caixa. A caixa que só a outra pessoa mudou fica como está na pasta.
- **Cadastro (consulta), 3.2.213:** sexta caixa, campo opcional `cad`. Sem ele, o Cadastro aparece; não conta para abrir direto nem para o aviso de perfil sem módulo (EQ-ARV-05a).
- **Limite:** organiza a tela, não é trava de segurança. Quem tem o token de gravação consegue agir em nome de outra pessoa no checklist, inclusive na conferência.
- **Testes:** `adm-conflito-celular`, `celular-perfis-adm`, `celular-perfis`, `celular-perfis-concluir`, `celular-perfis-dono`, `linha-inicio-perfil`, `celular-perfis-simulacao` (12 celulares, 4 cadastros, semente fixa).

## GEL-PES · Gestão de Gel: ID do cadastro ao lado do nome · plataforma 3.2.179, Gel 3.0.6 (23/12/2026)

Antes, o Gel gravava a pessoa só pelo nome digitado. Se o nome mudasse na Administração, o registro perdia o vínculo (contrato 8).

- **Campo novo, aditivo:** o ID fica ao lado do nome (`respId`, `byId`, `regById`, `editedById`, `deletedById`, `resolvedById`, `closedById`) em eventos, auditoria, pendências de baixa, finalizados, registro de produção e plano. `schemaVersion` igual.
- **Quando grava o ID:** só se o nome ou código digitado é de uma pessoa só do cadastro. O campo Responsável sugere as pessoas cadastradas.
- **Nome repetido ou fora do cadastro:** o ID fica vazio e a tela mostra "sem ID do cadastro". Com nome repetido, digite o código.
- **Campo Responsável já preenchido:** traz a última pessoa usada neste login; se ninguém digitou ainda, a pessoa da sessão. Nome e ID ficam guardados juntos: sem mexer no campo, o registro sai com o nome que ele mostra e o ID dessa pessoa. Isso vale também com nome repetido e depois do F5. Fora do cadastro continua sem ID.
- **Trocar a pessoa da sessão:** o campo volta a trazer quem entrou.
- **Nome da sessão:** digitar outra pessoa no Gel não muda quem está na sessão (ver SESSAO-NOME).
- **Nome que passou a ser de outra pessoa:** o nome digitado vale para quem tem esse nome hoje no cadastro. A cópia de um registro mantém o ID que já tinha.
- **Registro de produção e seu evento:** saem sempre com a mesma pessoa.
- **Registro anterior:** não tem o campo e continua como está, sem ID e sem selo. Restaurar e importar não preenchem o passado.
- **Editar e trocar a pessoa:** troca o ID, ou limpa se o nome novo não é do cadastro.
- **Quem mostra:** telas, planilhas e PDF usam o nome atual do cadastro quando há ID. **Quem compara:** finalizados por responsável contam pelo ID. Pessoas com o mesmo nome aparecem com o código.
- **Liberação ainda não gravada (GEL-PRESO, item 7):** a tabela de lotes, a de LPs, a TV e a planilha FIFO também dizem que falta gravar.
- **Toque:** o "i" e o botão de recolher têm área de 26 px. O desenho é o mesmo.
- **Leitor de tela:** todas as tabelas do módulo têm título (oculto) e cabeçalho com `scope`. A tela e a impressão não mudam.
- **Decisão:** o responsável autorizou, em 22/12/2026, seguir a melhor recomendação na ausência dele; campo aditivo, reversível.
- **Teste:** `gel-pessoa-id` e `gel-toque-tabelas`.

## GEL-DIGITA e WASTE-DIGITA · O que está sendo digitado não se perde nem é gravado pela metade · plataforma 3.2.171, Gel 3.0.5, Waste 3.1.10 (22/12/2026)

Antes, a tela era refeita quando chegava dado de outra estação ou quando a gravação própria terminava. No Simulador do Gel, o campo refeito gravava o número como estava, pela metade. No Waste, o texto sumia da tela.

- **Gel, campos do Simulador:** plano em barris e em tubos, barris de gel produzidos e de REMIX por dia, parâmetros desses barris (kg, validade e atraso) e lote planejado. Nada é gravado antes de sair do campo ou de apertar Enter. Quem está digitando mantém o texto, o foco e o cursor.
- **Gel, atualização adiada:** o dado novo já está na memória e a tela se atualiza ao sair do campo. Enquanto espera, aparece "Há dados novos. A tela se atualiza quando você sair do campo.". Com o foco num campo sem nada digitado, a tela se atualiza na hora; o número continua marcado, então digitar substitui. O clique em andamento não se perde.
- **Gel, registro de produção:** o que foi preenchido e ainda não salvo continua. Se outra estação gravou o mesmo dia, Salvar não cobre o que ela gravou.
- **Waste:** filtros, busca, relatório por ordem e Configurações mantêm texto e foco. Vale até salvar ou trocar de aba. Cada Salvar grava os valores do momento do clique e só do seu bloco.
- **Waste, salvar:** o botão fica travado até a gravação terminar, então o segundo clique não grava de novo. Recarregar ou fechar a página durante a gravação pede confirmação.
- **Mesmo campo em duas estações, Gel:** no plano, nos barris por dia, nos parâmetros e no lote do Simulador, fica o que a outra estação gravou primeiro, com aviso. Digitar de novo grava o seu.
- **Mesmo campo em duas estações, Waste › Configuração:** Salvar mostra o valor da pasta e o seu, e pergunta. OK grava o seu; Cancelar não grava nada e mantém o seu texto na tela. Campo que você não mexeu fica como está na pasta.
- **Valor que muda com o cursor no campo:** texto fica com o cursor no fim, para a primeira tecla não apagar o que a outra estação escreveu; número fica marcado e o digitado substitui. No Waste, Salvar pergunta também nesse caso.
- **Busca e filtros:** ir logo para outro campo não puxa mais o foco de volta nem perde o que já foi digitado.
- **Gel, Liberar barril:** sem permissão para gravar, o botão fica travado e mostra o motivo.
- **Teste:** `gel-digitacao`, `waste-digitacao`, `waste-salvar`, `campo-preenchido` e `mesmo-campo`.

## ABRE-OUTROS · Pasta que recusa a leitura da base ao abrir · Gel 3.0.5 e Waste 3.1.10 na plataforma 3.2.171; Administração 3.0.21 na 3.2.183 (22/12/2026)

Antes, com a leitura recusada por um instante, a página seguia com a cópia do navegador, editável, e não voltava sozinha.

- **Recusa passageira:** a página tenta de novo e abre normal.
- **Recusa que continua:** um aviso toma o lugar da edição. Nada é editável, importado ou restaurado. A página tenta sozinha e volta quando a pasta responde. "Ler de novo agora" tenta na hora.
- **Conectar e trocar de pasta:** a base da pasta nova é lida antes da troca. Se falha, a página continua na pasta de antes. Dois cliques fazem uma leitura só. Edição durante a leitura é recusada, com aviso.
- **Base que voltou depois do OK em "Criar a base?":** o aviso "O arquivo da base voltou" só aparece quando a leitura seguinte dá certo.
- **Base nova:** só nasce em pasta sem o arquivo, depois da confirmação. Recusa de leitura nunca conta como ausência.
- **Administração:** as mesmas regras. Cadastro com a leitura recusada não é cadastro ausente: a tela não oferece criar. A exceção do primeiro uso (contrato 4) continua a mesma.
- **Primeiro uso:** "Cadastro criado" só aparece com o cadastro gravado e sem fila. Se o cadastro voltou, a tela mostra só o conflito.
- **Administração, configuração não salva:** a leitura automática não refaz a tela enquanto houver alteração por salvar em Configurações ou na frequência das importações. Trocar de aba descarta, como antes.
- **Administração, gravação em andamento:** recarregar ou fechar a página antes de a configuração chegar ao arquivo pede confirmação. Antes, a mudança se perdia sem aviso.
- **Administração, buscas:** nos cadastros, na matriz de paradas, nas vigências, na auditoria e no histórico arquivado, ir logo para outro campo não puxa mais o foco de volta. Quem continua digitando segue no mesmo lugar.
- **Administração, versões das páginas:** todas as páginas incorporadas entram no histórico já na primeira varredura. Base que está sendo regravada naquele instante é relida. Antes, uma página podia ficar para a segunda varredura, com uma gravação a mais.
- **Trocar de pasta com o módulo aberto:** a casca espera o módulo novo ficar pronto antes de conectar. Antes, um aviso atrasado do módulo antigo podia deixar a página sem a pasta, com "Contrato indisponível".
- **Teste:** `abre-recusa`, `base-ok-cria`, `adm-digitacao` e `casca-pronto-tardio`.

## FILA-ABA-VIVA · Cada alteração pendente tem uma aba dona, e só uma · plataforma 3.2.225, Waste 3.1.21, Administração 3.0.35 (24/12/2026)

- **O que era:** o navegador atrasa o sinal de vida de uma aba em segundo plano. Depois de 20 s, outra aba do mesmo módulo, ao abrir, tomava a fila dela. Medido em Equipamentos, Iniciativas e Paradas: a mesma alteração entrava duas vezes na auditoria e a antiga podia voltar por cima da mais nova. Na Linha 360° a fila era tomada, sem repetir. No Waste, a aba dona ficava sem poder gravar até a outra gravar ou fechar.
- **Como ficou:** cada aba segura uma trava do navegador (Web Lock) enquanto existir. Quem abre depois não toma a fila de aba com a trava, mesmo com o sinal velho. Aba fechada, que caiu ou descartada pelo navegador solta a trava, e a fila é recolhida. F5 na dona: a fila volta para ela, uma vez.
- **ADM-FILA-FECHADA:** no cadastro da Administração, a outra aba aberta recolhe a fila assim que a dona fecha (ou cerca de 20 s depois de cair), sem F5. Aparece na tela, conta na faixa e é gravada uma vez. Uma aba por vez, nunca no meio de uma gravação. A de outra pasta continua separada.
- **PENDENTE-FANTASMA:** no Waste e na Administração, quem abre com outra aba tendo alteração por gravar não copia mais a marca dela, e a primeira segue gravando e alterando. Quando a primeira grava ou fecha, a segunda conecta sozinha à pasta em poucos segundos, sem F5, e grava o que a outra deixou. Nada é sobrescrito.
- **Abrir não trava:** a Administração não espera a gravação de outra aba para abrir (até 2 s; depois tenta de novo sozinha), e nenhum módulo espera mais de 1,5 s o navegador dizer quais abas existem.
- **Limites:** navegador sem Web Locks segue só pelo sinal, como antes. Waste, Gel, Paradas, Equipamentos, Iniciativas e Linha 360° também recolhem com a página aberta, em cerca de 10 s, e avisam as que esperam em outra pasta.
- **Testes:** `fila-aba-viva`, `cad-fila-fechada`, `cad-fila-pasta-abas`, `pendente-fantasma` e `fila-trava-prazo`.

## CASCA-ABA-AGORA · A casca pergunta ao módulo em que aba ele está · plataforma 3.2.222 (24/12/2026)

- **O que era:** o módulo informa a aba à casca com atraso de até 1,8 s. Com duas trocas seguidas na Administração, a casca seguia a aba de passagem e mandava o módulo de volta: Configurações virava Situação da linha e não voltava. Na Linha 360°, quem voltava por um atalho à aba padrão de antes, logo ao entrar, clicava em "Visão da linha" e a tela não mudava (CASCA-ABA-ANTES).
- **Como ficou:** antes de seguir a Administração, a casca pergunta a aba ao próprio módulo (`vacPagina.aba`) e não a devolve a uma aba de que ela já saiu. O clique na aba da rota também pergunta: se o módulo está em outra, volta; se já está nela, nada é refeito e o texto digitado fica.
- **Não mudou:** link direto, Voltar e Avançar, e o acompanhamento normal.
- **Plataforma 3.2.225 (24/12/2026):** a troca por dentro do módulo até 2 s depois do clique na casca também é seguida, nos 7 módulos (CASCA-ABA-PRESA). Em Situação da linha, Pendências, Reunião diária, Relatórios, Importação e Formulários, clicar na aba já marcada traz o módulo de volta (CASCA-ABA-PORTAL). Teste `casca-aba-presa`.
- Testes `casca-segue-portal` e `casca-aba-abertura`.

## LINK-NA-PARTIDA · O link pedido enquanto a casca posiciona o módulo não se perde · plataforma 3.2.222 (24/12/2026)

- **O que era:** o endereço do módulo muda na hora, mas o aviso ao módulo chega milissegundos depois. Se a casca o posicionava nesse meio, a Administração trocava o endereço por `#cadastros` e a ficha pedida não abria. O mesmo valia para Equipamentos, Iniciativas e Linha 360°. Já existia na 3.2.218. A queda do `v3-abono-vig` no CI da 3.2.220 tem o mesmo sintoma; o registro do CI não mostra a ordem dos eventos.
- **Como ficou:** o endereço que o módulo ainda não tinha lido volta antes da leitura (`irAgora`, comum/interface). O endereço que a própria casca pôs não conta, e o clique da pessoa numa aba da casca, depois do link, vence. Na 3.2.222, em Waste, Gel, Produção e Paradas o link ainda abria por cima do clique; corrigido na 3.2.225, em que o mesmo link pedido de novo logo depois do clique também abre. Não cria entrada no histórico; ficha com edição não salva continua perguntando. Teste `casca-link-na-partida`.
- **Limites:** clicar de novo na mesma aba já pedida, nos milissegundos antes da leitura, não cancela o link. Na Linha 360° aberta sem sessão, se a sessão chega e a aba padrão muda, esse segundo posicionamento ainda pode perder o link pedido naquele instante.

## NAV-SETA · As setas do dia ficam no mesmo ponto · plataforma 3.2.220, Produção 3.1.30 (24/12/2026)

- **O que era:** no Lançamento, a seta "Dia anterior" mudava de lugar entre o dia com dados e o vazio, e a "Próximo dia" também com o dia da semana. O segundo clique no mesmo ponto caía na data e o dia não mudava.
- **Como ficou:** cada clique anda um dia. A data tem largura fixa e a barra do dia vazio reserva o espaço do botão de recolher.
- **Tela estreita (até 560 px):** as setas têm 44 × 44 px e ficam nas pontas da linha, na mesma altura com o dia cheio ou vazio; o botão de recolher vai para depois de "Mais ações".
- **Só layout:** nenhum número, filtro, quadro ou impressão muda. Teste `lancamento-setas-dia`.

## ABA-ABERTURA · O link pedido na abertura abre a aba certa · plataforma 3.2.220 (24/12/2026)

- **O que era:** a sessão chega com a página já aberta e a aba padrão muda (na Linha 360°, de Limpeza para o Mapa). Por cerca de 1 s a casca tomava a aba de antes por uma troca feita no módulo e a escrevia no endereço. Um link para ela nesse instante não mudava o endereço e se perdia: terminava no Mapa.
- **Como ficou:** quando só a aba padrão muda, a aba de antes não conta até o módulo confirmar a nova. Qualquer outra aba informada por ele é troca feita por dentro e é seguida na hora: endereço e destaque acompanham.
- **Link repetido (CASCA-ROTA-MESMA):** o link para a aba da rota, depois de a pessoa ter saído dela por um atalho do módulo, volta a ela. Antes mudava o endereço e não a tela. Desde 25/12/2026 vale também logo depois da saída, no Voltar e em pedidos seguidos (teste `casca-rota-mesma`).
- **Volta por dentro (ROTA-PEDIDO):** se o módulo volta sozinho à aba da rota, o destaque e o endereço voltam com ele em até 1 s. O endereço que só escolhe a aba (`#aba=`) vale como aba pedida, também quando repetido. Na Administração, o link para a seção do endereço leva a ela mesmo com outra seção aberta. Teste `casca-rota-volta`.
- **Não mudou:** aba aberta por atalho dentro do módulo continua no endereço; Voltar e Avançar também.
- **Onde aparecia:** só na Linha 360°, a única com aba padrão diferente por perfil. A correção é da casca e vale para todas.
- **Teste:** `casca-aba-abertura`.

## GEL-LIMPAR-AUSENTE e GEL-PES-VAZIO · Limpar base confere a pasta; dia antigo sem código · plataforma 3.2.220, Gel 3.0.11 (24/12/2026)

- **Limpar base (Configuração › Backup)** relê a pasta antes de gravar, como toda gravação do Gel. Nada é limpo, e a janela diz o motivo, quando:
  - o arquivo foi apagado ou está com 0 byte: não é recriado; o botão leva a Pasta da rede, que já pergunta antes de criar;
  - a base é de versão mais nova ou anterior;
  - outra estação gravou depois que a janela abriu: mostra o que mudou e pede LIMPAR de novo;
  - há alteração deste computador que ainda não foi para a pasta: ela é gravada antes; se não entra, não limpa;
  - a pasta conectada mudou ou a gravação falhou. Antes a falha aparecia como "Base de dados limpa".
- **Cópia antes de limpar:** a base inteira vai para `00. Backups/Gel/fifo-base_antes-limpar_<data>_<hora>.json`, e o aviso diz o nome. Se a cópia falha, ou se relida não é igual à base (0 byte, pela metade), nada é limpo. A pasta é conferida de novo depois da cópia e no instante da escrita (`vacEscreverSeIgual`): o que outra estação gravou nesse meio-tempo fica.
- **GEL-LIMPAR-COPIA (25/12/2026; 3.2.243, Gel 3.1.1, em revisão):** se a base foi regravada sem gravação nova, a cópia é refeita uma vez e a limpeza segue. Se outra estação gravou, o motivo diz isso (antes podia dizer "cópia incompleta"). Quem gravou no instante da limpeza recebe "Confira suas alterações" com o que registrou; nada volta sozinho. Limite medido em [PENDENCIAS](../PENDENCIAS.md). Teste `gel-limpar-copia`.
- **Quem limpou (GEL-LIMPAR-QUEM, 25/12/2026):** a base limpa nasce com um registro no Histórico, tipo "Limpeza da base", com a pessoa da sessão (nome e ID) e a hora. Usa os campos que todo registro já tem.
- Backup do dia e configurações mantidas: como antes.
- **Dia antigo sem código:** salvar sem mexer no Responsável não muda a pessoa dos próximos registros. O registro antigo continua sem código, sem ligar ninguém pelo nome (contrato 8). Digitar o nome ou o código continua valendo para ele e para os próximos.
- **Testes:** `gel-limpar-base` e `gel-pessoa-id`.

## CLIQUE-REDESENHO · A releitura não tira o foco nem perde o clique · plataforma 3.2.215, Equipamentos 3.11.8 (24/12/2026)

- **Foco:** cadastro mudado em outra aba e troca de pessoa redesenham guardando foco e rolagem (`renderGuardando`), como a releitura da pasta já fazia.
- **Clique e toque:** com o mouse, a caneta ou o dedo apertado, o redesenho espera soltar (`vacPagina.aoSoltar`, em `comum/interface`, sobre a detecção da virada do dia). No dedo o clique chega depois de soltar: espera por ele, até 350 ms; isso vale também para a virada do dia em todas as páginas. Arrastar a tela solta na hora. Se o navegador não avisa que soltou, espera no máximo 10 s.
- **Registro de agora:** os botões da OS, da anomalia e da TAG procuram o registro na base na hora do clique. Se ele saiu, se a situação da OS não é mais a que estava na tela ou se a anomalia já ganhou OS, um aviso diz e nada é gravado.
- **Editar OS:** grava só os campos mexidos; sem mudança, não grava. O que outra estação mudou nos outros campos fica.
- **Comentário da OS:** o texto ainda não apontado volta ao campo depois da releitura ou do cadastro novo, só na mesma OS e com a mesma pessoa.
- **Produção (PROD-CLIQUE-REDESENHO):** o redesenho depois de gravar, do cadastro lido e da base de outra estação também espera soltar. Troca de pessoa ou de pasta e escolha numa lista redesenham na hora. Vale também para a tela que ficou adiada enquanto a pessoa digitava, a virada da hora e as leituras que chegam depois (Ordens, gel, SQDCP). O clique que esperou abre a janela com o que está na base agora, mesmo que o registro tenha mudado, por outra estação ou pela própria pessoa. Só é recusado, com aviso e tela nova, quando o registro foi excluído ou quando o botão gravaria na hora uma sugestão (responsável, dia sem produção prevista) por cima do que outra pessoa pôs. Teste `producao-clique-redesenho`.
- **Período (PERIODO-CLIQUE):** enquanto o período da casca espera a pessoa sair de um campo, o período, o turno ou o dia que ela troca na Produção não é desfeito: o último clique vence. Teste `periodo-reconexao`.
- **Limites:** só Equipamentos e Produção seguram a releitura. A troca de pessoa redesenha na hora, para a tela de quem saiu não ficar. Espaço segurado num botão durante a releitura também vale desde 25/12/2026 (TECLA-REDESENHO).
- **Teste:** `equip-foco-releitura` e `equip-clique-base`.

## CAD-FILA-PASTA · Alteração pendente presa à pasta de origem · plataforma 3.2.211, Administração 3.0.30 (23/12/2026)

- **Origem:** cada alteração do cadastro guarda a pasta (`_pasta`), como nos outros motores (`vacVincularFila`).
- **Outra pasta:** a pendente sai da tela, fica guardada neste navegador e é gravada quando a pasta dela é conectada. Se havia um conflito aberto, a janela fecha e ele volta com a pasta.
- **Sem origem:** pergunta "Vincular e gravar?". Cancelar não grava nada, e a faixa diz como sair. A alteração feita no meio de uma troca de pasta também pergunta.
- **Troca no meio da gravação:** nada começa durante a troca. Se a pasta mudar antes da escrita, a gravação para e a alteração segue pendente.
- **CAD-QUEDA-20S:** se outra aba ainda conta como aberta, a página recolhe a fila de novo 21 s depois de abrir. Só no cadastro. Depois disso, ver ADM-FILA-FECHADA em FILA-ABA-VIVA.
- **TROCA-FORM-FUNDO:** o formulário digitado e não salvo conta também com o módulo em segundo plano, nos oito módulos. Painel sem nada digitado, fechado ou salvo não dá aviso.
- **Testes:** `cad-fila-pasta`, `cad-fila-pasta-abas`, `cad-fila-reserva`, `troca-form-fundo` e `cad-duas-falha`.

## CAD-FILA-RESERVA · Alteração pendente do cadastro que o navegador não guardou · plataforma 3.2.207, Administração 3.0.27 (23/12/2026)

- **Reserva:** quando o navegador recusa a fila durável, cada alteração do cadastro vai para `vac.reserva.portal-cad|<id>`, com a aba dona. É a reserva do kit, a mesma dos outros motores.
- **Ao abrir:** a página lê as reservas dela e as de abas já fechadas, na ordem em que foram feitas (`_seq`). A de uma aba aberta fica com a dona.
- **Sem dobro:** a alteração que já está no arquivo sai da fila sem gravar de novo. Quando a fila volta a ser guardada, a reserva sai.
- **Gravação:** a fila recuperada grava ao conectar a pasta. Versões mostra quantas estão em reserva.
- **Restaurar (CAD-RESTAURA-SEM-ANTES):** sem a cópia "antes", compara com a base que está na tela. Se outra estação gravou, nada é restaurado.
- **Aba fora da faixa (NAV-ABA-MESMA):** nenhuma aba fica destacada, o endereço acompanha a aba aberta e clicar na aba de antes volta a ela.
- **Limite:** se o navegador recusa também a reserva, a alteração só existe na página aberta.
- **Testes:** `cad-fila-reserva`, `cad-grava-janela` e `consultoria-qa-r3-nav` (caso NAV-ABA-MESMA).

## CAD-GRAVA-JANELA · Gravação de outra estação durante a cópia de backup · plataforma 3.2.204, Administração 3.0.25 (23/12/2026)

- **O que era:** a Administração lia o arquivo, escrevia a cópia de backup e só depois gravava. O que outra estação gravasse durante a cópia saía do arquivo.
- **Regra:** relê logo antes de gravar e compara o texto inteiro. Se mudou, não grava.
- **Cadastro:** a fila é reaplicada sobre a versão nova; o mesmo campo ou uma restauração vira conflito.
- **`portal-base.json`:** a alteração é reaplicada sobre a versão nova. A que já estava pendente é baixada (`_NAO-GRAVADO`) e fica a base da pasta. Restaurar cópia não restaura e avisa. Se a leitura para a cópia "antes" falha e a pessoa segue, compara com a base que está na tela.
- **Leitura que falha:** nada é gravado; a alteração fica pendente.
- **Limite:** resta o instante entre essa leitura e o fim da escrita. Nele vale a conferência depois de gravar.
- **Recriar em duas estações (CAD-RECRIA-CORRIDA):** a recriação também entra na conferência de 24 h. Se a escrita demorada de outra estação ficar por cima, quem ficou de fora recebe o aviso; nada é refeito sozinho.
- **Abertura:** a alteração feita enquanto a fila guardada é lida continua na fila.
- Testes: `cad-grava-janela` e `cad-sumiu-casca`.

## CAD-SUMIU-CASCA · Cadastro que saiu da pasta · plataforma 3.2.194, Administração 3.0.24 (23/12/2026)

- **Quando vale:** a pasta `00. Bases` foi lida, o `vacutainer-cadastros.json` não existe ou tem 0 byte, e a página já tinha lido um cadastro válido nesta pasta com o mesmo login.
- **Quem pode:** só quem já podia. Sessão válida, perfil que grava a Administração e edita o assunto Sistema.
- **O que grava:** só o `vacutainer-cadastros.json`, com a recriação ou a restauração que está na fila. Nenhuma outra base grava nesse estado.
- **O que continua bloqueando:** pasta não lida, erro de leitura, arquivo corrompido e versão mais nova. O primeiro uso não mudou.
- **Duas estações ao mesmo tempo:** uma grava; a outra avisa que já existe um cadastro na pasta.
- **Código:** `podeRecriarCad` (core/auth), `host.recria` e a guarda do quadro (core/runtime), `filaRecria` e `validarDocumentoRecriado` (comum/interface), `cadNaoLibera` (motor/portal).
- Teste: `cad-sumiu-casca`.
- **Recriar falhou:** a liberação continua para essa recriação, sem pedir a senha de novo; o botão fica e a página tenta de novo em até 1 minuto. Ao gravar, a liberação termina.
- **O arquivo voltou antes da escrita:** nada é gravado por cima; o aviso diz isso e a tela mostra o conflito.
- **Limite: página recarregada com o arquivo fora.** Não há como conferir quem é a pessoa, então a tela não recria. Ela ensina a copiar o `vacutainer-cadastros` mais recente de `00. Backups/Cadastros` para `00. Bases`, com o nome `vacutainer-cadastros.json`, e recarregar.

## ADM-VIGENCIA · Conflito de vigência, desbloqueio e Frequências · plataforma 3.2.188, Administração 3.0.22, Linha 360° 3.17.1 (23/12/2026)

- **Conflito em vigências (contrato 2):** a janela não oferece "Aplicar a minha" quando ela tiraria ou desfaria a vigência que outra pessoa gravou, ou traria de volta a que outra pessoa retirou. O texto diz qual é a vigência. A janela diz o que fazer em cada caso.
- **O que é a mesma vigência:** mesma data, formato e carimbo de criação (no Gel, `em`). Vigências criadas pelas duas pessoas na mesma data são diferentes, também sem carimbo (perdas teóricas do Gel). Só a vigência que já existia e foi ajustada pelas duas fica para quem grava decidir.
- **Restauração de backup em conflito:** continua possível, com aviso de que apaga tudo o que foi gravado depois do pedido. O botão é "Restaurar mesmo assim".
- **Desbloqueio:** todo desbloqueio do cadastro com senha vai para a auditoria. A senha não é registrada. A edição não é liberada para quem não grava na Administração, com o cadastro ainda não lido ou com problema, ou se o registro for recusado.
- **Arquivo do cadastro fora da pasta (ou com 0 byte):** a senha, conferida pela cópia local, libera, até Bloquear, Sair ou Trocar usuário, só Recriar a partir da cópia local e Restaurar em Backups, para quem edita o assunto Sistema. O resto da edição espera o arquivo voltar. O desbloqueio entra na auditoria junto com a recriação. Desde a 3.2.194 vale também depois que a casca relê a pasta (CAD-SUMIU-CASCA). "Esqueci a senha" não grava e diz quem pode recriar.
- **Linha 360°, alterações que esperam um ponto:** sem ninguém na sessão, ninguém descarta, nem as próprias; a página pede para entrar de novo.
- **Frequências de importação:** salvar e voltar ao padrão exigem permissão de editar o assunto Sistema.
- **NAV-ENCOLHE (casca):** quando o conteúdo encolhe com a página rolada, o quadro só diminui até onde a rolagem não recua; o resto sai quando a pessoa rola. Isso vale se pelo menos 2/3 da tela ficam com conteúdo, ou se o recuo seria de até 120 px; senão encolhe tudo, como antes. O Voltar e o F5 guardam só a posição que existe sem essa folga.
- Testes: `adm-conflito-vigencia`, `adm-desbloqueio`, `nav-encolhe`, `cad-perdidas-24h`, `vira-aviso`.

## VIRA-DIGITA · Texto digitado e não salvo continua no campo na virada do dia · plataforma 3.2.183 (23/12/2026)

- **Antes:** com o foco já fora do campo, a mudança de período ou a virada do dia redesenhava a página e apagava o que não tinha sido salvo. Conferido campo a campo na demonstração: Waste (Configurações e Relatórios), Administração (Parâmetros, Importação, Sistema, Apps, Segurança, Reunião), Linha 360° (Pessoas, Verificações, Configurações), Gel (Quando termino?) e Paradas (busca de código). Equipamentos e Iniciativas não perderam nada nos campos fora de janela.
- **Agora:** o texto volta ao mesmo campo. Só volta se a tela, o registro e o dia forem os mesmos (escolhas da página, botões marcados, datas e listas ao lado, títulos e linha da tabela). Se a tela passou para outro dia, posto ou pauta, o texto não vai para lá e um aviso mostra o que ficou de fora (senha nunca aparece). Se o campo foi redesenhado com valor diferente do que tinha antes de a pessoa mexer, vale o valor novo. Nada é gravado sozinho.
- **De quem é o campo (CENA-CAMPO, 25/12/2026):** o quadro do registro diz de quem é com `data-vira-de`, posto no desenho (ação, projeto, KAS e caixa de entrada nas Iniciativas; OS; posto, área e execução do formulário na Linha 360°; dia e recorte da Reunião). Comentário novo, contador, "há 2 dias" ou lista mudada por outra estação deixam de contar como outro registro. Sem a marca, vale a tela, como antes, sem o contador do botão marcado e sem a barra dos gráficos. A caixa marcada e não salva que não volta também aparece no aviso. O digitado é de quem digitou: se entra outra pessoa, não vai para o campo dela e o aviso não mostra o texto; se a mesma pessoa sai e entra de novo, na mesma página, o texto volta. Outro registro que já tem valor no campo também gera o aviso. Limite: no Gel, um campo solto acrescentado ao painel por fora da página não é reposto na reconexão; os campos da página (Observação, Quando termino? e janelas) ficam. No Equipamentos, a releitura guarda todos os campos, não só o Apontar. Teste `cena-campo`.
- **De quem é a fila (FILA-DE-QUEM-SAIU, 28/12/2026):** se outra pessoa deixou alteração na fila deste navegador, a casca diz o nome e o módulo: no aviso de fila pendente e ao trocar de pasta ("Quem deixou: Ana (Paradas, Waste).") e no topo do módulo ("Alterações pendentes de Ana"; com alguma da própria pessoa, "também de"). Vale o ID, com o nome atual do cadastro, ou o guardado se o ID saiu dele; a fila da própria pessoa não aparece como de outro. Se o nome dela é igual ao de quem está aqui, diz "outra pessoa de nome …". Paradas e Equipamentos guardam o ID junto do nome na fila (4.0.20). Alteração sem ID não é ligada a ninguém, mesmo com o nome igual ao de quem está aqui: aparece como "Ana, nome gravado sem código". Nome longo no topo do módulo sai com reticências; o texto inteiro fica na dica e no aviso. O Gel não guarda quem deixou, e nada é dito. Quem envia a fila e quando não muda. Teste `fila-de-quem`. Na Administração, `portal-base.json` de versão anterior mostra no alto "Base de versão anterior. Comece uma base nova nesta pasta."
- **Troca de pessoa (TROCA-PESSOA, 25/12/2026):** uma regra só, no login do kit e na casca, para todos os módulos. **Trocar usuário** e **Sair** com texto não salvo em qualquer módulo aberto perguntam antes, com o nome dos módulos: Voltar (padrão) ou Descartar e trocar. Entrou outro ID (nesta aba, em outra aba ou depois da sessão vencida, quando não dá para perguntar), cada quadro é coberto na hora e recomeça do zero na mesma aba; nenhuma janela, campo ou rascunho em memória da pessoa anterior continua. Se havia texto, um aviso só, sem o conteúdo: "O texto que outra pessoa não salvou foi descartado.". Gravação em curso termina antes, com o autor original; o que está na fila tem 4 s para ir à pasta e depois segue na fila durável, também com o autor. A mesma pessoa que sai e volta, sem ninguém no meio, encontra o texto (a Produção descarta a tela já na saída, com aviso dela). Se outra pessoa entrou no meio, o texto não volta: a pergunta antes da troca é a proteção. O módulo com rascunho fora do campo informa por `vacRascunho()`, lido por `vacPagina.temDigitado()`. Na demonstração nada muda. Teste `troca-pessoa`. Com gravação em curso, Trocar usuário e Sair esperam ela terminar; quem entra por outra aba espera a capa "Terminando de gravar". Nos dois casos, até 30 s: vencido o prazo, a pasta parada vale como pasta que não respondeu, a alteração segue na fila deste navegador com quem a fez (na Produção, fica guardada e é oferecida com o nome dela) e a troca continua. Se ela não coube no navegador, a capa pede para baixá-la antes de seguir. O Waste termina com quem clicou, como os outros módulos; se a base recusar a alteração depois da troca, a casca diz qual ação, de quem e o motivo, sem perguntar nada a quem entrou. Se quem entrou não grava no Waste, a alteração fica na fila com o nome de quem a fez e entra uma vez quando alguém que grava voltar. O texto que estava sendo gravado não conta como descartado, e ficha salva que continua aberta não conta como texto por salvar, nem o formulário cuja gravação venceu o prazo e foi para a fila. A recarga que aplica o layout de quem entrou espera a janela aberta fechar, o texto digitado e a gravação em curso.
- **Recarga do layout (RECARGA-CALA, plataforma 4.0.16, 27/12/2026):** a página que avisou que vai recarregar não relata mais o estado dela à casca até sair (volta a relatar em 5 s, se a recarga for cancelada). Antes, em computador lento, o relato atrasado apagava o aviso, e a página voltava sem a pasta até o F5. Teste `troca-pessoa-3`.
- **Mesma aba reaberta** pela plataforma (volta ao módulo, reconexão da pasta): o texto também fica.
- **Reunião diária:** item, decisão ou ação digitada e não gravada não some na leitura automática da pasta.
- **Administração › Gel:** vigência nova criada antes da meia-noite continua editável; antes ela travava, sem poder corrigir nem excluir. Gravar com data passada continua recusado.
- **Salvar apertado na virada:** o redesenho espera o botão ser solto; no máximo 10 s, e sem ficar preso se a janela perder o foco, no arrasto ou no toque. Antes o clique se perdia, ou o Waste dizia "Tipos salvos." e gravava o valor antigo.
- **Limites:** data digitada pela metade (ex.: "7") não é mantida. A Produção continua como estava. Trocar de aba ainda descarta o que não foi salvo.
- Código em `comum/interface` (`guardaDigitado`); no Waste, a guarda dele (`guardaCampos`). Testes `vira-digita` e `vira-registro` (registro A para B em cada página).

**Quem salvou e o que vem depois (Administração).**
- A auditoria, a autoria da base e a da decisão são de quem clicou em salvar, mesmo que outra pessoa entre antes de a pasta responder.
- O formulário salvo é redesenhado na hora. O que foi digitado depois do clique, ou está pela metade em outro cartão, continua.
- Janela aberta por uma pessoa não é gravada por outra. Rascunhos do Gel, da matriz de paradas e da importação são de cada pessoa.
- Senha e chave nunca são guardadas nem repostas no campo, mesmo mostradas como texto. O aviso diz só "(senha)".
- Salvo, o campo deixa de ser "digitado" em todos os módulos: a tela acompanha a outra estação e o texto enviado não reaparece.
- Waste: o texto que volta ao reabrir a página mantém a referência do valor anterior. Salvar grava, e pergunta se outra estação mudou o mesmo campo.
- Se a página se redesenha no meio da digitação, a virada seguinte também mantém o texto.
- Se outra estação gravou o mesmo campo, fica o valor dela e um aviso mostra o que estava digitado. Data, lista e busca não avisam.
- Texto que a própria página só formatou (ID que vira nome, espaço nas pontas) não gera aviso. O aviso exige que a base tenha mudado desde o começo da digitação.
- Testes: `adm-pessoa`, `salvo-acompanha`, `vira-aviso`.

## LINHA-INICIO · Tela inicial do Linha sem rolagem e versão na pílula · plataforma 3.2.178, Linha 2.46.0 (23/12/2026)

Pedido do responsável: "Faça a primeira página caber sem rolagem. Deixe a informação da versão dentro de uma pílula no canto superior, semelhante ao Crono Máquina. Ao clicar na versão pode mostrar mais detalhes."

| O quê | Como é |
|---|---|
| Caber | Sem rolagem em 360×640, 390×664, 390×844 e 412×915 no uso normal (cadastro, Dia, turno aberto, atendimento atrasado, 4 módulos, Dados e envio, "Abrir direto"), com a letra do sistema e com a DejaVu do CI. Reduz espaço, não informação. |
| Rolar | Com avisos juntos, letra ampliada, 320 px ou tela deitada, a página rola. Nada é cortado nem escondido; a página não usa overflow hidden. |
| Pílula | "v2.46.0" no canto superior direito do cabeçalho: borda 1 px, raio 999 px, 12 px semibold, números tabulares, contraste de 4,5:1 ou mais sobre o azul, toque de 44 px. Com versão nova, ganha um ponto e o texto acessível diz "há versão nova". |
| Sobre a versão | Folha com Linha, plataforma (publicada em, ou arquivo gerado em), cadastro (data e rev), modelos do checklist (rev), última verificação e "Os dados ficam neste celular". Só o que existe aparece; ausência não vira zero. Fechar e o Voltar do Android fecham. |
| Verificar agora | Só na página publicada: lê `versao.json` do site, nunca recarrega. Sem internet, ou no Linha.html por arquivo, diz que não dá para verificar. Só "Atualizar agora", tocado pela pessoa, recarrega. Verificação sozinha ao abrir o menu com internet, no máximo a cada 12 h. |
| Não muda | Regras, contagens, cores de estado, bases, pacotes e o modo com um módulo só. |

Teste: `linha-inicio` (4 tamanhos, com e sem cadastro, as duas letras; pílula, folha, Voltar, sem rede, versão nova; 320 px, letra a 130% e tela deitada rolam sem corte).

## NAV-04-B · A aba aberta pelo módulo continua na virada do dia · plataforma 3.2.170 (22/12/2026)

| O quê | Como é |
|---|---|
| Só o período mudou | A casca manda o período (`vacPagina.periodo`) e não reposiciona o módulo. A aba aberta por dentro (barra lateral da Administração, atalho da Produção) continua e é redesenhada, para o "hoje" de cada módulo virar (Gel, Equipamentos, Iniciativas, Linha 360°, Paradas, Waste, Administração). Na Produção, o período da casca também é aplicado. |
| Aba, endereço ou pasta mudaram | A casca reposiciona o módulo na aba dela, como antes. Se a mesma aba volta com um campo em uso nesta janela (ex.: a pasta reconecta no meio da digitação), só o período é recebido. |
| Campo em uso | Com o foco num campo (digitado ou não: lançamento, observação, formulário, janela aberta), o período fica pendente, sem prazo, e entra 0,4 s depois que o foco sai dos campos (as buscas com espera, como a do Plano, terminam antes do redesenho). O que se digita é gravado no dia que estava na tela. Devolução do juiz (22/12/2026): o prazo de 15 s gravava o resto do texto no dia novo. |
| Dia aberto pelo endereço | Dia aberto por `#dia=` (gráfico da Visão da linha) não é trocado na virada. |
| Período com a aba | Um período que chega junto com a troca de aba descarta o pendente, que é mais velho. A volta rápida ao módulo (repetição adiada de 40 ms) leva o período novo. |
| Menus Mais e TV | Fecham na rolagem só se o botão que os abriu saiu do lugar. |
| Limite | Dentro de um módulo, a casca vê o dia novo no próximo redesenho dela (até cerca de 1 min). Pergunta em [PENDENCIAS](../PENDENCIAS.md). |

Testes: `nav04b-periodo-aba`, `nav04b-periodo-edicao` (clique e teclado, pasta fictícia, virada pelo relógio; `CONTRAPROVA=1` mostra cada caso vermelho no código antigo, `CASOS=` roda casos soltos), `nav04b-virada-modulos` e `nav04b-virada-modulos2` (sete módulos: aba aberta por dentro e digitação na virada), `nav04b-virada-campos` (Formulários A4 da Linha 360°, Lotes (MES) e Plano), `nav04b-pasta-cai` (arquivo da base fora da pasta no meio da digitação e na abertura, com a reconexão da casca e "7 dias") e `menu-rolagem`.

## PROD-ABRE · Abertura da Produção com a leitura da base recusada · plataforma 3.2.169 (22/12/2026)

Vale para a abertura e a conexão da Produção (`motor/oee`: `FolderBackend`, `Store.connect`, `boot`, `Religa`). Nenhuma fórmula, turno, OEE, formato de base ou export mudou.

- **Leitura firme:** a leitura da base (`oee-vacutainer-base.json`) e dos arquivos irmãos lidos com rigor (`ordens-base.json`) repete só a recusa passageira (`NotReadableError`, arquivo que mudou entre pegar e ler) até 3 vezes (150, 300 e 450 ms), como o LER-FIRME da casca (`lerFirme`).
- **Recusa que continua:** com a pasta conectada, a Produção nunca abre a base vazia editável "só neste navegador". Fica aguardando a pasta, com a cópia do navegador se houver (senão sem dados), sem edição, com o aviso "A pasta está conectada, mas não deixou ler a base da Produção" e o botão "Ler de novo agora". Lê de novo sozinha em 2, 4 e 8 s e depois a cada 15 s. Sem permissão da pasta, mostra o aviso de reconectar.
- **Falha não é ausência:** só "arquivo não existe" conta como pasta sem base. A recusa de leitura nunca cria nem regrava a base.
- **Ler antes de mudar (devolução do juiz):** `Store.connect` lê a base antes de mudar o modo. Enquanto lê, a página continua no modo de antes (em "aguardando", sem edição); erro de leitura ou de escrita não muda nada. `Religa` faz uma releitura por vez: clique duplo em "Ler de novo agora" ou o clique junto com a releitura automática usam a mesma.
- **Nunca criar sozinha:** arquivo ausente ou de 0 byte na abertura, na releitura ou na pasta lembrada não cria a base (antes a base da pasta virava vazia v1 ou era regravada com a cópia velha do navegador). A página fica aguardando, confere de novo sozinha e avisa "o arquivo da base da Produção não está na pasta ou está vazio", com os backups de `00. Backups/OEE` se houver. Só a pessoa cria: botão "Criar base nova nesta pasta…" com confirmação, ou a pasta escolhida agora sem a base (relida 3 vezes antes de perguntar, como antes).
- **Gravar sobre a base já lida (P0):** se esta página já leu ou gravou a base e, ao salvar, o arquivo aparece ausente ou com 0 byte, `flush` relê 3 vezes (0,4 s) e, se não voltar, não grava: avisa, guarda o digitado neste navegador e tenta de novo em 15 s; quando o arquivo volta, grava sobre a versão da outra estação (`lerConhecida`; também em restaurar backup e importar a base JSON). Antes gravava a versão 1 por cima (versão 5 virava 1 e o dado da outra estação sumia). Criar a base pedida pela pessoa relê depois do OK, dentro da trava da gravação, e só cria se o arquivo continuar ausente.
- **Leitor único (2ª devolução do juiz):** `lerConhecido` trata "arquivo já lido nesta página que aparece ausente ou com 0 byte" como falha de leitura em todos os caminhos: gravar, restaurar backup (o "antes" sai da pasta, nunca da memória), importar JSON, backup manual (recusa sem a base lida), criar (relê 3 vezes depois do OK), Ordens (`Ord.gravar` não apaga a competência da outra estação; `Ord.carregar` diz "não consegui ler" ou, depois de 3 leituras sem o arquivo, "não está na pasta ou está vazio", nunca "ainda não existe"; só depois dessa conferência a gravação volta a criar o arquivo, como já era) e o cadastro (recusa nunca vira "não encontrado").
- **Criar a base:** um diálogo só (`confirmaCriarBase`) em Conectar pasta e no aviso de arquivo ausente, com o alerta de pasta já usada e os backups. A pendência de antes não é apagada: é oferecida depois de criar. Cópia do navegador de versão anterior não vira a base criada: nasce vazia (contrato 10). Sem sessão, o aviso continua de arquivo ausente e a mensagem diz que o motivo é a sessão.
- **Pendência protegida:** ao ir para "aguardando", o digitado ainda não gravado é guardado com o modo de antes; em "aguardando" nada troca a pendência guardada. O aviso de alterações feitas fora da pasta lista data, linha e turno do que foi digitado.
- **Período e conexões:** quando a pasta volta, a casca chama de novo com o mesmo contexto e o período escolhido na página (ex.: "7 dias") continua. Duas conexões ao mesmo tempo: só a mais recente muda a página e a pasta lembrada; a releitura automática nunca passa à frente de Conectar pasta (com o diálogo de criar aberto, confirmar continua criando).
- **Conectar e trocar de pasta:** primeira conexão, troca de pasta e a pasta entregue pela casca (`connectFolder`) com a leitura recusada ficam aguardando a pasta escolhida, sem edição, e leem sozinhas, como a abertura (antes: base vazia, local e editável, ou a pasta anterior).
- **Sem gravar nem importar sem ler:** em "aguardando", `flush` não grava na pasta (guarda neste navegador); importar a base JSON (`replaceWithImported`) e o MB51/Ordens (`Ord.gravar`) são recusados ("A base da Produção ainda não foi lida na pasta… Nada foi gravado."). O aviso diz o motivo: recusa de leitura, arquivo ausente ou conteúdo que não abre (JSON inválido, versão mais nova); a Visão geral mostra "ainda não foi lida" em vez de "Sem lançamentos no período".
- **Alterações só deste navegador:** a pendência guardada fora da pasta (modo local, arquivo ou "aguardando") é oferecida ao ler a pasta ("Alterações não gravadas encontradas") só para exportar ou descartar, nunca para gravar por cima da base da pasta. Antes era ignorada e a edição seguinte na pasta a sobrescrevia.
- **Testes:** `producao-abre-juiz-2.cjs` (2ª devolução: casos 10 a 26, cada um vermelho no código anterior, mais duas abas, pasta nova com cópia, base de versão anterior, 360/390 px com DejaVu e CPU 4x); `testes/plataforma/producao-abre.cjs` (recusa única, recusa que continua sem e com cópia, arquivo intacto, pendência local) e `producao-abre-juiz.cjs` (0 byte depois de 8 recusas, 0 byte na abertura, ausência que continua, clique duplo, modo sem piscar, flush em "aguardando", primeira conexão e troca de pasta, importações bloqueadas, período mantido, JSON inválido).
- **Período ao reconectar:** só a reconexão automática (a pasta voltou) mantém o período escolhido na página; clique na aba, volta de outro módulo, troca de período e virada do dia aplicam o período da plataforma, e o Lançamento volta para o dia dela (`religou` em `routeEngine` › `vacPagina.ir`).
- **Ordens antes de criar:** `Ord.gravar` lê o arquivo 3 vezes a mais antes de criá-lo, mesmo sem leitura boa nesta página; já lido e ausente é falha; ausente com a cópia deste navegador na tela pede confirmação (testes `producao-abre-juiz-2` 14b e 14c; `tordens` caso 9 continua: apagado de propósito e conferido, cria).
- **Número marcado pelo Tab:** quando a tela se redesenha com o foco num campo, o valor que estava todo marcado (ou o campo vazio) volta todo marcado; o cursor no meio do que se digita volta à mesma posição, mesmo que a tela passe por um valor intermediário antes de o digitado ser gravado (`selDe`; testes `producao-tab-marcado` e `producao-redesenho-outros`: a observação do turno sai "Falta de rolha", não mais "lhaFalta de ro").

## BASE-OK-CRIA · Arquivo que some por um instante não vira base nova · plataforma 3.2.162, Waste 3.1.8, Administração 3.0.20 (22/12/2026)

Antes, uma única leitura de arquivo ausente ou com 0 bytes ao conectar a pasta levava à pergunta "Criar a base?". Com OK, o Waste e a Administração gravavam a cópia do navegador, ou a base vazia, por cima da base que já tinha voltado. No cadastro geral, o mesmo instante ao abrir e ao gravar trocava o `vacutainer-cadastros.json`.

- **Antes de perguntar:** a página lê até 4 vezes, com 0,4 s entre elas. Se o arquivo aparece, usa o da pasta e não pergunta. Erro que não seja "não encontrado" nunca conta como ausência.
- **Depois do OK:** lê de novo, na mesma reserva da pasta (`vacEditarBase`). Só cria se o arquivo continua ausente. Se voltou, nada é criado, a tela avisa e usa o da pasta.
- **Alteração pendente:** segue a regra de sempre. Se a base da pasta mudou, a cópia local é baixada como `_NAO-GRAVADO`; nunca vai por cima.
- **Pergunta:** diz que o arquivo não foi encontrado agora, que pode estar sendo gravado ou com a pasta fora do ar, e que na dúvida é Cancelar. Se há cópia neste navegador ou backup do módulo, diz que a base parece já ter existido. 0 bytes não é prova de base nova.
- **Cadastro geral (`Cad.gravar`):** ausente ou 0 bytes é lido de novo antes de decidir e logo antes de gravar. Se o cadastro voltou, o primeiro uso e o "Recriar a partir da cópia local" viram conflito. Uma edição comum é gravada sobre o cadastro da pasta.
- **Primeiro uso (contrato 4):** a exceção é a mesma. Pasta sem cadastro, ou com 0 bytes que continuam, ainda recebe o cadastro inicial sem login.
- **Gestão de Gel:** já relia antes de criar. Nada mudou; o teste trava esse comportamento.
- **Limite:** no "Recriar a partir da cópia local", se o cadastro fica ausente ou com 0 bytes em seis leituras seguidas, a gravação acontece; se volta antes disso, a tela mostra o conflito e nada é gravado. Além disso, entre a última leitura e a gravação resta um intervalo de milissegundos. O navegador não oferece "criar só se não existir" na pasta.
- **Waste ao salvar:** a releitura logo antes de gravar tenta 3 vezes. Se a leitura volta e outra estação gravou, a alteração é reaplicada sobre a base dela. Se não volta, nada é gravado: a alteração fica pendente e a sincronização confere a base antes.
- **Teste:** `base-ok-cria` e `waste-gravou-por-cima`.

## PROD-CONF · Confirmação da gravação na Produção com duas estações · plataforma 3.2.161 (22/12/2026)

Vale para a gravação da Produção (`motor/oee`, `Store`). Nenhuma fórmula, turno, madrugada, OEE, formato de base ou export mudou; nenhum campo novo na base.

- **Prova da própria gravação:** "salvo" só com a própria gravação (`saveId`) na releitura. Se outra estação já gravou uma versão maior, só conta como salvo com todos os IDs de auditoria das nossas alterações e o último registro do que gravamos nela (vale também sem fila, depois de reabrir com pendência, restaurar ou importar); senão, as alterações ficam na fila e são reaplicadas sobre a versão dela. Vale na conferência logo depois de gravar e no começo da gravação seguinte (PER-04). Toda alteração deixa ao menos um registro de auditoria (a que não registrava nada ganha um "alteração").
- **Mesma versão, outra gravação:** a releitura compara também o `saveId`, e a tela relê a versão da outra estação.
- **Revisão de 24 h:** as gravações confirmadas ficam 24 h em memória. Se somem da base (outra estação leu antes e gravou depois da nossa conferência), voltam para a fila, são reaplicadas sobre a base atual e aparece um aviso com a hora e o campo de cada uma e que já estão sendo gravadas de novo. 2,5 s depois de cada gravação confirmada a base é relida uma vez; depois, na releitura periódica e no foco.
- **Base anterior:** backup recolocado (versão menor sem nada gravado depois da base em que gravamos, ou essa base sumiu do arquivo), outra base (`baseId`), restauração ou importação feita noutra estação: nada volta para a fila e aparece um aviso. Versão menor com gravação de outra estação depois da nossa base (ela leu antes de duas gravações nossas e gravou por cima) não é base anterior: as nossas voltam para a fila. Trocar de pasta, restaurar ou importar esvazia a lista.
- **Mesmo campo:** ao reaplicar, um campo que outra pessoa mudou depois do que a alteração viu não é gravado por cima. Vira conflito; o aviso mostra o que estava, o que a outra pessoa gravou (quem e quando) e o que você digitou. O digitado fica na tela e na exportação. No hora a hora a comparação é por célula.
- **Parada aberta com dado antigo:** o modal de parada grava só o que foi mudado nele; o que outra pessoa mudou na mesma parada fica. Os dois mudaram o mesmo campo (o tempo conta como um só): aviso com o valor dela no modal, o digitado continua e uma segunda gravação mantém o seu sem desfazer o que a outra pessoa mudou em outro campo. Parada excluída noutra estação: aviso no modal, nada gravado nela.
- **Juiz da coordenação (22/12/2026):** registro de auditoria que já foi para uma gravação não é juntado à edição seguinte (corrigir a mesma hora durante a gravação não some nem vira conflito consigo mesma). Ao reaplicar, os IDs que a alteração criou (parada, abono, intervalo) são os mesmos e a auditoria fica no nome de quem fez. Os ancestrais são os últimos 500 registros da base lida (três estações). Só "restauração de backup" e "importação" da base inteira contam como restauração. Abono e registro do dia com tela antiga juntam campos como a parada; exclusão com tela antiga sobre a edição da outra estação avisa. Campo de lançamento em edição (hora, total do turno, produção do dia, campos do dia e do turno, com foco e valor diferente do mostrado): o redesenho espera a pessoa confirmar ou sair, e nada é gravado pela metade; data, busca e filtros não esperam, e trocar de aba, dia ou linha redesenha. Com o redesenho adiado, a confirmação (hora, total do turno, produção do dia, scrap e observação do dia, campos do turno) é comparada com o que a tela mostrava (`Store.S.dbTela`); se outra estação gravou outro valor, nada é gravado: aviso com os dois valores; confirmar de novo grava o digitado. No aviso, o campo fica marcado na hora ("Não gravado · Enter grava · Esc desfaz", ligado por `aria-describedby`) e o digitado continua nele depois que o aviso some; Enter grava o seu, Esc volta ao gravado. Se a outra estação gravar um terceiro valor depois do aviso, avisa de novo. Trocar de aba, dia ou linha descarta o digitado com o aviso "O que você digitou em <campo> não foi gravado". Foco esquecido: a tela se redesenha 15 s depois da última digitação, com o digitado reposto e marcado. O cursor fica onde estava (continuar digitando mantém a ordem, em hora e em texto). Sair do campo reposto (Tab, clique noutra hora ou noutra aba) grava como antes se o arquivo não mudou naquele campo desde que a pessoa começou; se mudou, nada é gravado, aviso e marca (campo já avisado só grava com Enter). O redesenho nunca grava sozinho. Redigitar o valor gravado e Enter (ou sair) tira a marca, sem gravar e sem aviso depois. Colar várias horas: o que estava digitado dá lugar ao colado; hora que a outra estação mudou não é gravada, o aviso diz quais, e colar de novo grava. Apagar o total do turno também compara. Casca (`modulo/App`): Trocar pasta escolhendo a mesma pasta (na mesma página ou com a pasta lembrada depois do F5) volta a abrir o quadro do módulo; antes a página podia ficar vazia (contador de conexões no efeito dos quadros; teste `casca-mesma-pasta`, também com alteração guardada no navegador, que o módulo reaberto oferece gravar). A releitura de fundo das bases (foco da janela, 1 min, aviso de gravação) usa o estado `lendo`, não o `busy` da conexão: "Trocar pasta" não fica desabilitado durante ela, e o clique não se perde quando a releitura começa entre o pressionar e o soltar; Atualizar, Criar o cadastro inicial e o guia de entrada esperam as duas. Trocar durante uma leitura lenta mantém só a pasta escolhida. Abono e registro do dia na fila se juntam por campo (`mescla`) e o aviso mostra o valor atual. Lista de seleção não fica em edição. Vazio e sem valor são iguais na comparação do abono. Casca (C-JAN): janela do módulo que abre logo depois de outra fechar cancela a volta de rolagem pendente, e a rolagem até o quadro vem depois de ele ter a altura da janela; o rodapé (Gravar) fica à vista (teste `casca-janela-seguida`). "Gravar agora" ao reabrir exige a mesma gravação (versão e `saveId`). Alteração que não muda nada não grava nem cria auditoria. O aviso mostra a hora da parada.
- **Redesenho dos 15 s (4ª e 5ª devoluções do juiz):** com um campo de lançamento em edição (`emEdicao`), o "change" e a saída do campo que o navegador dispara ao trocar a tela (com o valor que o redesenho repôs) não chegam a ouvinte nenhum (`App.desenhando`, ligado só nesse caso). O redesenho nunca grava nem troca o que a pessoa digitou (hora, scrap do dia e responsável do turno; teste `producao-redesenho`). Nos campos fora de `CAMPOS_LANC` (scrap e observação do Lançar meu turno, quantidade real da ordem, observação do lote) nada muda em relação à main: o "change" da troca da tela continua salvando o digitado (teste `producao-redesenho-outros`; limite em PROD-REDESENHO-OUTROS).
- **Limite:** a lista de 24 h é só da sessão aberta (recarregar a página perde a revisão das já confirmadas). Ver PROD-CONF-LISTA em [PENDENCIAS](../PENDENCIAS.md). A auditoria da Produção não é cortada por tamanho nem por prazo.
- **3.2.198 (PARADAS-LEITURA-TROCA):** Paradas, Equipamentos, Iniciativas e Linha 360° leem a base de novo quando a leitura responde NotFoundError no instante da troca do arquivo (`vacLerSemTroca`: até 3 releituras curtas do arquivo achado; o que não é achado custa só 50 ms), como a casca (`lerTextoFirme`); a gravação sem base conhecida confere de novo se o arquivo existe (`vacBaseVoltou`) e nunca grava a base vazia por cima. Em disco real a janela não foi comprovada; o teste simula a medida no OPFS. 2ª rodada (juiz da coordenação): só o nome não encontrado, já repetido, é base ausente; o arquivo achado cujo conteúdo não abre vira erro de leitura (`NotReadableError`: nada gravado, fila mantida, aviso "não consegui ler", que sai quando a base é lida); Recriar confere antes se a base voltou; o Restaurar das Paradas não restaura sem ler a base que está na pasta (testes `leitura-troca-longa` e `paradas-restaura-troca`). 3ª rodada: a abertura do módulo com a base que não abriu tenta de novo sozinha a cada 3 s, com o botão na tela (teste `casca-abre-troca`); Recriar que falha não fica armado, o erro de escrita não some na releitura e o backup das Paradas avisa (teste `leitura-troca-r3`).
- **3.2.216 (LEITURA-CRIA):** Paradas, Equipamentos, Iniciativas e Linha 360°, sem a própria base numa pasta que já tem outra base da plataforma ou o cadastro (`vacPastaEmUso`), perguntam uma vez antes de criar a base na 1ª gravação ("A base de <página> não está nesta pasta. Criar uma nova?"); Cancelar mantém a fila sem perguntar em laço; no Mapa por cima da ficha não pergunta nem cria; pasta sem nenhuma base cria como antes. Waste e Administração guardam como cópia "antes" do Restaurar o arquivo da pasta (`vacTextoAtual`). Teste `leitura-cria`. A pergunta só aparece com a página aberta (escondida ou por cima de outra página, a fila fica e a pergunta aparece ao abri-la); qualquer arquivo em 00. Bases, menos os do sistema, conta como pasta em uso, e o arquivo de nome parecido é citado; "Não" ao trocar de pasta relê a pasta anterior.
- **3.2.198 (PARADAS-LEITURA-TROCA):** Paradas, Equipamentos, Iniciativas e Linha 360° leem a base de novo quando a leitura responde NotFoundError no instante da troca do arquivo (`vacLerSemTroca`: até 3 releituras curtas do arquivo achado; o que não é achado custa só 50 ms), como a casca (`lerTextoFirme`); a gravação sem base conhecida confere de novo se o arquivo existe (`vacBaseVoltou`) e nunca grava a base vazia por cima. Em disco real a janela não foi comprovada; o teste simula a medida no OPFS. 2ª rodada (juiz da coordenação): só o nome não encontrado, já repetido, é base ausente; o arquivo achado cujo conteúdo não abre vira erro de leitura (`NotReadableError`: nada gravado, fila mantida, aviso "não consegui ler", que sai quando a base é lida); Recriar confere antes se a base voltou; o Restaurar das Paradas não restaura sem ler a base que está na pasta (testes `leitura-troca-longa` e `paradas-restaura-troca`).
- **3.2.192 (PROD-FILA-RECUSA):** na reaplicação da fila, só a recusa de regra (lançamento fechado, turno já concluído, parada inválida com o cadastro presente, registro excluído pela outra estação) tira a alteração da fila; o resto grava. A recusada fica guardada no navegador (`Recusadas`, chave `recusadas`) com o registro, o valor e o motivo, presa à pessoa (ID) e à pasta, num aviso que não some sozinho, com Exportar, até Conferi. Cadastro não lido mantém a fila e tenta de novo; fila só com recusadas não gera conflito; Concluir e Fechar ficam bloqueados (no clique e na reaplicação) enquanto houver recusada da própria pessoa naquele dia e turno sem Conferi (o item guarda `dia` e `turno`; sem turno trava o dia; fechar o último turno aberto vale como fechar o dia; `recusaTrava`); o bloqueio diz o motivo e abre o aviso, que aparece logo depois de guardar e só diz que as outras seguiram depois de gravar na pasta daquele aviso. Alteração feita durante as esperas da gravação não é dada como salva; `confirmar`/`revisar` levam `conclui` e `existia` de volta à fila; guardar e Conferi usam Web Lock (`oee-recusadas`), com fila na aba sem ele, e avisam as outras abas.
- **3.2.186 (PROD-BASE-EMPILHA):** uma pergunta "Criar base" por vez, a da pasta atual: conectar outra pasta vazia com a pergunta aberta fecha a da pasta anterior (como Cancelar; a conexão mais recente é a que vale). Teste `producao-base-empilha`.
- **3.2.186 (PROD-PROX):** a pendência da pasta lista o que está guardado (`pendLista`); o conflito nomeia o registro (turno, dia, ordem, lote) e o campo, e a alteração que não pôde ser reaplicada é avisada (`data-cf-falha`); a exclusão do abono do dia é auditada como abono; segurança e qualidade se juntam por pergunta (`choquesDe`, `CAMPOS_SQ`): a pergunta (resposta, quantidade, números, resumo) é a unidade, e as duas estações na mesma pergunta dão conflito; "Criar base" é um pedido só por pasta. Na casca, `host.status` ignora o relato de um quadro que não é mais o do módulo (CASCA-RELATO). Testes `producao-menores`, `producao-estacoes-campos`, `producao-abre-dois-dialogos`, `casca-relato-quadro-antigo`.
- **Testes:** `producao-confirmacao` (casos A a Y, P = peso com 60 mil auditorias), `producao-parada-aberta` (inclui modal aberto durante a releitura), `producao-duas-estacoes` (duas estações por clique; auxiliar `prod-estacoes`) `producao-tela-antiga` (abono, registro do dia, exclusão e releitura com a hora em edição), `producao-tela-juiz` (colar, Enter depois do aviso, terceiro valor, 15 s, troca de dia, peças), `producao-tela-edicao` (por teclado: Enter em sequência, número pela metade, observação e scrap do dia, Tab e Enter com a outra estação) e `producao-oee-manual` (OEE, D, P e Q do turno depois de conflito resolvido, refugo e paradas, contra a conta feita à mão).
## EQ-ARV-04 · Ficha do equipamento › Mapa · plataforma 3.2.184, Equipamentos 3.10.0, Linha 360° 3.17.0 (22/12/2026)

Entrega 4 de 6. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md) › Entrega 4.

- **Botão Mapa:** na ficha e na gaveta do Equipamentos, no lugar do "Ver na planta" do equipamento (o "Ver na planta ›" da camada ITP continua na linha do período). Abre a Linha 360° por cima do Equipamentos, focada no equipamento. Vale também para equipamento sem local. Fora da plataforma, é um link para a Linha 360°.
- **Por cima:** a casca usa o quadro da Linha 360° que já existe (um quadro por módulo). O Equipamentos fica embaixo, parado. A barra tem o título e **Fechar** (44 px). O foco fica dentro da sobreposição.
- **Fechar:** pelo botão, Esc, Voltar do navegador, outro módulo ou troca de pasta. A ficha volta no mesmo ponto: aba, equipamento, seção, rolagem, texto digitado e cursor. O foco volta ao botão que abriu. O período da casca e a aba não mudam. Abrir e fechar várias vezes não acumula histórico.
- **Esc:** um passo por vez. Primeiro fecha o que está aberto na Linha 360° (janela da foto, seletor, menu, banco, busca). Depois fecha a sobreposição.
- **Na Linha 360°:** faixa com código, nome, caminho na árvore e local. O local tem o mesmo texto da ficha. O ponto fica selecionado e à vista ao abrir, depois de Mover ponto e depois de arrastar; um redesenho não puxa a planta depois que a pessoa rolou. Sem local, nenhum ponto fica marcado. Os links que saem da Linha 360° ficam escondidos. Formulário, checklist ou plano em preenchimento não se perdem: aba, filtro e digitado voltam ao fechar.
- **Mover ponto e Colocar no mapa:** só com `configurar`; sem ela, só consulta. Gravam pela fila da Linha 360° (`viaSobre:1`). Na hora de gravar, quem não pode configurar grava o resto da fila e essas operações esperam na fila quem pode, com aviso (como a CIL-08); a auditoria só registra o que valeu. O que espera não é passado para trás: as seguintes do mesmo ponto ou do mesmo equipamento (também as que usam o ponto criado) esperam junto, na ordem; as independentes gravam. Ponto sem posição não vira pino, e o Colocar no mapa completa a posição de um ponto que já existe sem ela. Recusada na base com `configurar` (outra estação já colocou o equipamento, ponto desativado) avisa qual operação não valeu e por quê, e sai da fila e das confirmadas: o R-01 não a devolve. Clique duplo cria um ponto só. Duas estações colocando o mesmo equipamento: um ponto só, com aviso na outra. Antes da confirmação, "aguardando gravação".
- **Fotos na Linha 360°:** as do equipamento e, com a chave, as dos filhos. Clicar amplia. **Localizar na planta** enquadra a foto.
- **Na ficha:** caminho na árvore (pelo pai do cadastro) e local: "Ponto N · nome", "dentro de <pai>", "sugerido" ou "sem local no mapa". Galeria com a capa do cadastro e as fotos do export, 12 por vez, com **Mostrar todas** e **Incluir filhos**. Uma foto da galeria abre o Mapa nela.
- **Ausência não é zero:** export da Linha 360° ausente ou de versão anterior: "Mapa indisponível", nunca "sem local". Pasta de fotos não lida: "pasta não lida", sem contagem. O Mapa abre mesmo assim; a Linha 360° diz o motivo dela e fecha.
- **Gravação pendente:** a ficha só mostra o local novo depois que a Linha 360° confirma a gravação.
- **Bases e exports:** nenhum muda. `exportsVersion` continua 1. `vacImagens` passou do motor da Linha 360° para comum/bases, sem mudar o código.
- **Marca do modo sobre:** `viaSobre:1` não se confunde com o `op.sobre` da limpeza (CIL-08). Operação guardada na fila com a marca antiga (`sobre:1`) vale como `viaSobre`, com as mesmas regras. Código com `&` ou `%` chega inteiro à Linha 360°.
- **Limites:** em [PENDENCIAS](../PENDENCIAS.md) › Limites conhecidos › Árvore de equipamentos.
- **Testes:** `casca-sobre`, `casca-sobre-periodo`, `linha-sobre`, `linha-sobre-colisao`, `equip-mapa` (com o tempo de abertura medido contra a main), `equip-planta`.

## EQ-ARV-03 · Fotos ligadas ao equipamento · Linha 360° 3.14.0, plataforma 3.2.160 (22/12/2026)

Entrega 3 de 6. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md). Como nomear as pastas: [IMAGENS › Dono da foto](IMAGENS.md#dono-da-foto).

- **Pasta define:** o dono é a pasta mais funda do caminho (em `IMAGENS/Linha`, até 4 níveis) cujo nome começa por um código do cadastro seguido de espaço, `_`, `-` ou fim. Sem diferenciar maiúscula. Vale qualquer equipamento do cadastro, ativo ou desativado. O dono pela pasta é calculado na leitura e nunca gravado.
- **Mapa corrige e vence a pasta:** bloco aditivo `fotosDono` em `linha360-base.json` (`{k:'fotoDono'}`), por caminho, com `eq`, `em`, `por`, `porId`. `eq` vazio é "sem equipamento" de propósito; `eq` nulo volta ao dono da pasta. Na mesma foto, vale a última gravação.
- **Permissão:** `configurar`. Sem ela, e na Visão da linha, o dono é só leitura.
- **Janela da foto:** mostra o equipamento, se veio da pasta ou do mapa (com quem e quando) e, na Configuração, **Trocar**. Desativado aparece como "(desativado)".
- **Sugestão:** ao colocar na planta uma foto sem dono, a tela oferece até três equipamentos do ponto mais perto. Só grava no clique. Foto marcada "sem equipamento" não recebe sugestão.
- **Banco e painel:** filtro **Equipamento** (inclui **Sem equipamento**); no painel Equipamentos, **N fotos** abre o banco do equipamento. Na consulta, com um equipamento escolhido, aparecem também as fotos fora da planta.
- **Foto que saiu da pasta:** a correção fica listada em "Correções de fotos que não estão mais na pasta". Só sai com **Remover** e confirmação.
- **Pasta não lida:** é "não sei", nunca zero: sem contagem, sem filtro, sem dono pela pasta.
- **Export:** aditivo, `fotos: [{arq, eq, origem, x?, y?}]` e `fotosPasta`; `exportsVersion` e `schemaVersion` continuam 1. As fotos não entram nas bases: só o caminho.
- **Aviso de ponto desativado** (ajuste da entrega 2): quando a mesma gravação tira o equipamento de um ponto e o leva a um ponto desativado, a tela diz "ficou sem local".
- **Galeria na ficha do equipamento:** veio na Entrega 4 (EQ-ARV-04).
- **Na implantação:** atualize todas as estações antes de corrigir donos; antes de voltar uma estação para versão anterior, confira que o aviso de fila está vazio.
- **Testes:** `vac-mapa`, `linha-fotos-dono`, `linha-fotos`, `linha-mapa-desativado`.

## CIL-08 · Calendário da limpeza · entregas A (3.2.165) e B (plataforma 3.2.168, Linha 360° 3.16.0) (22/12/2026)

- **Agenda:** calendário Semana ou Mês com todas as frequências; diárias e obrigatórias resumidas ("42 diárias"). Cada dia mostra quantidade e minutos contra a capacidade do Plano do dia. Filtros por equipamento, nível e categoria. A tabela por atividade e o cumprimento continuam embaixo. O calendário calcula até cerca de 2 meses depois do plano: a tela mostra a data final e lista o que vence depois dela (ex.: a cada 90 dias).
- **O que é calculado:** a data é a do Plano do dia (início do turno). O dia do plano mostra o mesmo que o plano. Os dias seguintes são projeção, supondo o plano cumprido; nada disso é gravado. Troca de catálogo só entra no dia da troca.
- **Mudar o dia:** arrastar com o mouse, ou tocar (clicar, Enter) e escolher. Semanal e dia fixo só na semana, quinzenal na quinzena, mensal no mês. "A cada N dias" muda só aquela vez, até a véspera da próxima. Diária, obrigatória e feita não mudam; a de dia fixo já feita na semana também não. Fora disso não solta e a tela diz por quê. Dia sem turno pede confirmação.
- **O dia escolhido vence o cálculo** e não anda as outras atividades. No dia, entra no plano com prioridade. Se passar sem ser feita, fica para hoje até ser feita ou o período acabar. "Voltar ao dia calculado" desfaz. Na janela, título e botões ficam sempre à vista e os dias rolam no meio. Uma atrasada continua ATRASADA depois de mudar de dia.
- **Puxar o dia:** leva para Montar checklist as diárias, movidas e calculadas; no dia do plano, também o que ficou de ontem. O já feito fica de fora. No formulário, "Trazer o que vence hoje" segue o dia escolhido, mas não traz a que ficou de ontem e foi recalculada para outro dia.
- **Texto da frequência:** o da semente ("Semanal") só aparece enquanto a frequência é a dela; se mudou, aparece a atual. No calendário, texto próprio digitado vem entre parênteses, depois da frequência que conta.
- **Quinzena (`periodo: 'quinzena'`):** 1 a 15 e 16 ao fim do mês. Grava `freq` 15, e a versão anterior lê como "a cada 15 dias". "A cada 15 dias" continua existindo.
- **Base:** bloco aditivo `cil.movidas`, com `{id, item, periodo, de, n, dia, era, sig, atrasada, por, porId, em, ativo}`; `schemaVersion` continua 1. `de` é o começo do período ou, em "a cada N dias", a última feita; `n`, qual das vezes do período; `sig`, a frequência na hora. Frequência mudada, período acabado ou item desativado: a mudança fica guardada e não vale.
- **Gravação:** operação `{k:'cil', t:'mover'}`. Ao aplicar sobre a base relida, confere de novo autor, item, frequência, período, se já foi feita e quem mudou por último. Vale a última; quem passa por cima da escolha de outro é avisado. Recusa sempre avisa o motivo.
- **Permissão:** mudam o dia Líder, Supervisor e quem tem `configurar`. Puxam o dia quem tem `lancar` e o Líder; ver [Permissões da Linha 360°](#permissões-da-linha-360--plataforma-171-17112026).
- **Testes:** `limpeza-calendario` e `limpeza-calendario-estacoes`.

### Entrega B · "Ontem, todas foram feitas?" (22/12/2026)

- **Pergunta** no alto da Limpeza, em todas as partes: "Ontem, N atividades. Todas foram feitas?". Sim, todas (e confirmar: 2 toques), Faltou alguma ou Agora não. No celular (até 600 px) aparecem só a pergunta, Sim, todas e Responder, que abre o resto. Agora não grava nada e deixa um aviso com Responder, até o dia seguinte, neste navegador.
- **Qual dia:** hoje é a data do Plano do dia (início do turno). Às 02:00, no 3º turno, ontem é o dia anterior ao do turno. Pergunta dias úteis, ou não úteis com atividade de dia fixo ou escolhida para eles; um por vez, do mais antigo, até 7 para trás. Os anteriores são só contados. Começa no primeiro registro da limpeza; sem registro nenhum, só o último dia útil. Não diária feita num dia seguinte não é perguntada. Item criado na plataforma só entra a partir do dia (turno) em que foi criado.
- **O que entra:** só o que não tinha registro no dia. Fica como feito naquele dia, com "Confirmada no dia seguinte por X em ...". O já registrado não muda.
- **Selo GMP (decisão do responsável, 22/12/2026):** o Sim marca também as atividades com selo GMP (`gmp`), que ficam como confirmadas no dia seguinte. As que pedem mais de uma pessoa também entram.
- **Registro próprio:** o Sim não marca as categorias QUA, CL e GMP (segunda pessoa); o que pede medida, valor, foto, ciclo ou assinatura; o que manda registrar (como TUL-03, GEL-D2, INS-08 e LUB-04); bloqueio de energia (SEG-02, SEG-03, SEG-04 e LIM-15); e a não conforme em aberto. A regra lê o texto do item e fica só em `CIL_UM`, sem mudar o cadastro. O bloqueio marcado apenas no campo Bloqueio do cadastro não tira do Sim. A tela diz quantas são e abre uma execução parcial com a data daquele dia (Registrar uma a uma). Dia em que só faltam estas não gera pergunta.
- **Faltou alguma:** toque nas não feitas, com motivo (sem tempo, máquina rodando, faltou material, faltou pessoa, equipamento com defeito, outro com texto) e destino. Fazer hoje entra em Puxar o dia e não muda o plano. Escolher dia usa a janela e as regras do calendário e é do Líder, do Supervisor e de quem configura. Quem só lança deixa "Escolher dia" na resposta; o botão aparece para eles no resumo, por 7 dias. OS ou ação são links; nada é criado sozinho.
- **Depois de responder:** o resumo fica no cartão. Corrigir resposta vale para os últimos 7 dias (as de outros dias ficam recolhidas) e só desmarca o que aquela resposta confirmou. A linha da auditoria guarda a resposta em `det` e, ao corrigir, o antes e o depois ("antes: sim, 37; depois: parcial, 36, LIM-02 não feita").
- **Permissão:** a de lançar limpeza. Quem não lança vê os números e não responde nem corrige; Líder e Supervisor têm ali só o Escolher o dia.
- **Base:** bloco aditivo `cil.respostas` `[{id, dia, resp, feitas, nao:[{item, motivo, txt, destino, para}], respondidaEm, por, porId, em}]`, uma por dia. O confirmado é um `cil.feitos` comum (`item|dia|`) com `confirmadaEm` igual a `em`; marcado de novo à mão, deixa de ser confirmação.
- **Gravação:** operação `{k:'cil', t:'resposta'}`, conferida de novo na base relida. Quem chega depois não grava por cima e vê a resposta do outro. Item registrado, avaliado, não conforme ou desmarcado depois fica como estava. A confirmação nunca vence um NÃO CONFORME do mesmo dia, mesmo que ele chegue depois: o histórico e o cumprimento deixam de contar a atividade como feita naquele dia.
- **Cumprimento** (Agenda): a conta e os exports não mudaram. A tela ganhou filtros por equipamento e nível e as colunas Na hora e Confirmadas depois, que somam as cumpridas.
- **Por que não foi feito** (Agenda): Pareto dos motivos por semana ou mês, atual ou anterior, com os mesmos filtros. Conta a não feita no dia dela, mesmo que tenha sido feita depois.
- **Testes:** `limpeza-ontem`, `limpeza-ontem-estacoes` e `limpeza-ontem-ajustes`.

## LIMP-PIL · Pílulas de obrigatória e de status na limpeza · plataforma 3.2.159, Linha 360° 3.13.0, Linha 2.44.0 (22/12/2026)

- **No máximo duas pílulas ao lado do nome:** OBRIGATÓRIA (vermelho) e um status. Vale o primeiro que couber: NÃO CONFORME (laranja), FEITA (verde), NÃO SE APLICA (cinza), ATRASADA (preto), FICOU DE ONTEM (âmbar), PARA HOJE (azul) ou EM DIA (cinza-claro). A palavra aparece sempre.
- **Obrigatória** é só o item cadastrado como obrigatório (campo `essencial`, que não mudou de nome na base, no CSV nem no JSON). Feita, continua OBRIGATÓRIA. A "obrigatória hoje" da cota segue como motivo em "Por que". Item desativado não mostra obrigatória nem prazo.
- **Prazo em dia útil** (`cilPrazo`, só para a pílula). Item nunca feito não é atrasado: fica PARA HOJE quando vence.
  - Diária: faltou no último dia útil, FICOU DE ONTEM; em dois ou mais, ATRASADA.
  - A cada N dias: passou do vencimento, ATRASADA. Vencimento em dia não útil vai para o próximo dia útil.
  - Dia fixo: a última ocorrência útil passou sem registro, ATRASADA. No próprio dia, PARA HOJE, salvo se a anterior também faltou. Feito adiantado conta, como no plano.
  - Cota por semana ou mês: como no plano. O total "N atrasadas" conta só a cota, e a tela e a folha dizem isso.
- **Mesmo texto de "Por que":** o que o plano diz "em dia" não sai ATRASADA; o que diz "vencida" não sai EM DIA. Item por troca vencido, sem troca no dia, fica sem pílula de prazo.
- **Avaliações do mesmo dia:** o NÃO CONFORME só sai com um OK posterior: Feito marcado depois dele ou execução **começada** depois dele. A hora do NÃO CONFORME é a mais tardia entre o fim e a última gravação. Regravar uma execução não renova o OK dela. NÃO SE APLICA só aparece sem OK nem NÃO CONFORME no dia. Na dúvida, NÃO CONFORME. Início e fim são hora da planta, em qualquer fuso do computador.
- **Formulário aberto em outro dia** não mostra prazo, só a obrigatória e a avaliação dele.
- **Onde:** Plano do dia (junto e por pessoa), execução, montar checklist, itens do nível, Agenda, folhas A4 e tarefas de limpeza dos Formulários. O catálogo e o celular mostram só OBRIGATÓRIA: não têm o status do dia.
- **Registro concluído ou cancelado** mostra a avaliação, sem status de prazo. Folha em branco, sem data, traz só a obrigatória do cadastro.
- **Papel:** OBRIGATÓRIA com contorno, ATRASADA preenchida; distinguem-se em preto e branco. A folha com pílulas nunca tem mais páginas que sem elas (`cilPilAjusta`): a linha que criaria outra folha sai compacta e, em último caso, com texto curto que não ocupa altura (OBRIG., NC, ATRAS., ONTEM, FEITA, N/A): embaixo do código na folha da limpeza; embaixo do texto da tarefa no formulário ("OBRIG. · Situação: NC"). A tarefa avaliada no próprio formulário mostra só OBRIG., porque a caixa já diz a resposta. PARA HOJE e EM DIA são os primeiros a sair. No celular (até 600 px), a pílula fica inteira, em linha própria na montagem.
- **Só aparência.** Plano, ordem, cota, capacidade, permissão, base e exports não mudam, e nada bloqueia o envio. Uma função só: `cilPilulas` (estado por `cilEstados`).
- **Digitar no formulário:** cada tecla só guarda o texto. A prévia sai 300 ms depois da última, ou na hora ao sair do campo, trocar a versão, salvar ou imprimir. A folha é paginada uma vez por redesenho e só a tarefa que mudou é medida; trocar tema ou fonte refaz as medidas (`FmMed`).
- **Testes:** `limpeza-pilulas` e `limpeza-pilulas-fonte2` (o mesmo, em fonte mais larga), `form-digitar` (conta paginações e medições por tecla). O primeiro compara semente, plano e exports com a 3.2.148, um valor para cada (`DIGITAL`; conferido também na 3.2.157); recalcule o que mudar de propósito.

## HIST-2 · Linha cortada da trilha nunca se perde · plataforma 3.2.157 (22/12/2026)

Antes, a linha que saía da lista ativa da trilha (Administração 3.000, cadastro, Ordens, Waste 3.000, Paradas, Equipamentos, Iniciativas e Linha 360° 5.000) só ia para `historico-auditoria_AAAA-MM.jsonl` depois do "salvo". Pasta fora do ar ao gravar, releitura de confirmação que falhava ou página fechada no meio perdiam a linha sem aviso. Fórmulas, bases e exports não mudam.

- **Guardada antes de gravar a base (`vacHistoricoAuditoria.preparar`):** as linhas cortadas vão para o navegador, no escopo da pasta, antes da gravação da base, também com a página sem a pasta (Waste e Administração em modo local). O lote fica como "não confirmado".
- **Confirmada (`confirmar`):** depois do "salvo", o lote é gravado no arquivo do mês e sai do navegador.
- **Não confirmado (pasta fora do ar, releitura que falhou, página fechada):** resolvido pela base. Linha que já não está na lista ativa vai para o histórico. Linha que continua na lista ativa fica guardada (a gravação não aconteceu). Base que não pôde ser lida mantém o lote.
- **Nova tentativa:** ao abrir a página (4 s), depois de sincronizar uma alteração pendente (Waste e Administração) e a cada 30 s, dobrando até 10 min, a partir do momento em que o lote é guardado.
- **Fonte com nome fixo:** cada página registra a sua (`base`, `cadastro`, `ordens`) com a pasta de backup e a lista ativa. Os lotes guardados pela 3.2.152 são adotados ao abrir a página.
- **Sem repetir:** grava só as cópias que faltam no arquivo do mês. A mesma linha em dois lotes (duas tentativas da mesma gravação) conta pela maior quantidade de um lote, não pela soma. Consequência aceita: duas linhas idênticas de verdade, cortadas em gravações diferentes, entram uma vez.
- **Duas estações no mesmo arquivo do mês:** depois de gravar, relê o arquivo. O lote só sai do navegador numa conferência seguinte, 15 s ou mais depois (pelo relógio do computador ou da página, o que vencer primeiro), que acha as linhas lá. Se outra estação leu o arquivo antes e gravou depois, apagando a linha, ela é gravada de novo. Fica só o risco de a outra estação levar mais de 15 s entre ler e gravar o arquivo.
- **Muitos lotes:** as chaves são lidas numa passada só. 2.000 lotes são gravados sem travar a tela.
- **Sem espaço no navegador:** o lote fica na memória da página, com aviso, e segue as mesmas regras enquanto ela estiver aberta. Com mais de 5.000 linhas esperando, a tela avisa. Nada é descartado.
- **Base que não pôde ser lida:** o lote não confirmado continua guardado; o motivo vai para o console.
- **Retenção de 12 meses:** linha de mês anterior ao limite não é gravada (o arquivo seria apagado pela limpeza) e conta como resolvida; o lote sai. O mês do limite fica. Linha sem data vai para `historico-auditoria_sem-data.jsonl`.
- **Navegador totalmente cheio:** a hora da conferência fica na página; o lote gravado sai na conferência seguinte.
- **Riscos que ficam:** HIST-3 em [PENDENCIAS](../PENDENCIAS.md).
- **Cadastro mantido (HIST-CAD):** os 2 min contam pelo relógio que vencer primeiro, o monotônico do navegador ou o do computador. Computador suspenso não estica o prazo.
- **Teste:** `historico-auditoria-lotes` (pasta fora do ar e sincronização no Waste; releitura de confirmação que falha nas Iniciativas; página fechada depois de gravar o cadastro; Waste sem a pasta desde o começo; mesma linha em dois lotes; outra estação no mesmo arquivo do mês, antes e depois da releitura; navegador sem espaço e totalmente cheio; linha além de 12 meses, lote misto, mês do limite e sem data; 2.000 lotes) e `historico-cadastro-releitura` (A11 computador suspenso; lote da 3.2.152 adotado).

## BASE-VAZIA · Base nova da Administração com o resumo · plataforma 3.2.157 (22/12/2026)

- A base que a Administração cria (pasta nova ou arquivo de 0 bytes) já sai com o resumo (`exports`), como em toda gravação.
- Antes, a casca lia a base recém-criada como "não publica um resumo compatível" e o chip ficava em "Erro a conferir" até a próxima gravação.
- **Teste:** `base-vazia`.

## N-MTBF · MTBF com "poucos dados" e sem desconto em dobro (01/01/2027)

Autorização A8 de [PLANO-ENTREGAS-2027](PLANO-ENTREGAS-2027.md#7-autorizações-pedidas). Conta à mão nos testes `paradas-mtbf-cobertura` e `paradas-cobertura-dado`.

- **Turno com dado:** foi lançado na Produção, ou o dia está coberto por uma importação do Forms sem erro (a mesma regra da comparação antes e depois), ou há parada registrada nele, de qualquer máquina. Turno aberto sem lançamento não conta; turno marcado como sem produção não programada conta.
  - A Produção publica 120 dias e o Paradas mostra 13 meses. Com o Forms importado, o número do mês antigo não some. Mês antigo só com paradas lançadas à mão vale pelos turnos com parada.
  - O export `tempoProgramadoTurnos` da Produção ganhou `semLancamento: true` (aditivo) no turno aberto sem lançamento.
- **Poucos dados:** com menos da metade dos turnos do período com dado, o MTBF mostra "poucos dados" e diz quantos turnos têm dado. Metade exata mostra o número. Sem quebra continua "—".
- **Desconto único:** a hora em que a linha e a máquina pararam juntas sai uma vez só do tempo de operação. O "MTBF da linha" une também as máquinas: duas paradas na mesma hora descontam uma vez, e as quebras das duas contam. Parada sem horário que feche com os minutos soma como veio.
- **Onde:** Visão geral, Equipamentos, detalhe do equipamento, relatório do Paradas e ficha do Equipamentos. No resumo publicado, `mtbfH` sai nulo com `mtbfPoucosDados: true` (aditivo).
- **Mês do gráfico:** o clique no mês corrente filtra até hoje, não até o dia 31. Tela, relatório e resumo publicado dão o mesmo número.
- **Não mudaram:** MTBS (segue descontando linha e máquina em separado; D31 em PENDENCIAS), MTTR, quebras, tempo parado, disponibilidade e a comparação antes e depois da ação.
- **Ficha do equipamento:** "Parado" diz "da Produção" e "Paradas" diz "do módulo Paradas". Sem o resumo do Paradas, "—".

## PARADAS-DIA · Atalhos do dia, código com busca e meta no Resumo (01/01/2027)

- **Paradas, filtro:** Hoje, Ontem e 7 dias (hoje e os 6 anteriores), pelo dia da planta. A lista Atalho continua contando a partir do último dia com parada.
- **Dia virando:** com Hoje, Ontem ou 7 dias ligado, o período acompanha o dia da planta. Data mudada à mão fica como está.
- **Período sem nenhuma parada:** com turno com dado (regra do N-MTBF) ou dia sem produção, a Visão geral e o relatório mostram zero. Sem dado nenhum, "—". Com dado em parte do período, zero e quantos turnos têm dado.
- **Lançar parada:** o código vem de uma lista com busca por nome, número ou letras, com os da máquina primeiro. Velocidade e Qualidade ficam fora, como na ficha da parada.
- **Relatórios › Resumo da linha (tela, CSV, HTML e PDF):** OEE e Produção boa dizem a meta publicada, a mesma do resumo executivo. Sem meta publicada, não dizem nada.
- **Teste:** `paradas-dia`.

## MAN-TEMPO · Dois tempos no atendimento: total e conserto · plataforma 3.2.154, Equipamentos 3.9.0, Linha 2.43.0 (22/12/2026)

Pedido do responsável: num atendimento de 2 h com 30 min de conserto, a outra 1 h 30 foi monitoramento ou acompanhamento.

- **Total:** início até o fim, como sempre (`dur` no celular, `duracaoMin` na base). Nome, conta e quem usa não mudaram.
- **Conserto:** campo novo e opcional, em minutos (`conserto` no pacote, `consertoMin` em Equipamentos).
- **Acompanhamento:** total menos conserto. Calculado na leitura; nunca digitado nem gravado.
- **Celular, passo "Tipo e tempo":** "Quanto tempo foi conserto?" com Todo o tempo, Só acompanhei (zero), 15, 30, 45 min, 1h e Outro. Só aparecem opções menores que o total. Tocar de novo desfaz.
- **Todo o tempo** acompanha o total quando ele muda.
- **Não informado** nunca vira zero nem "todo o tempo". Não impede salvar nem enviar. No concluído, o último passo lembra e um toque preenche.
- **Maior que o total:** não entra, e a tela explica. Se o início ou o fim mudarem e o conserto não couber, o app avisa e pede de novo; até lá, conta como não informado.
- **Sem a pergunta:** atendimento em aberto (falta o total) e atendimento rápido.
- **PDF, imagem, prévia, WhatsApp, Equipe e Indicadores** mostram os três tempos.
- **Equipamentos:** prévia da importação, lista de OS, detalhe da OS e cada apontamento. Vale para OS nova, apontamento em OS existente e OS dos pontos.
- **Resumo:** Rotinas do dia › Tempo dos atendimentos, por equipamento, técnico (ID) e tipo. Conserto, acompanhamento e % só de quem informou, com quantos não informaram. Atendimento sem fim fica fora da soma. Não soma com a Rotina nem com os rápidos.
- **Reenvio:** o mesmo atendimento com o conserto corrigido atualiza a OS, sem duplicar e sem mudar a situação dela. Cópia mais velha não volta atrás. A mesma correção vinda de duas estações entra uma vez só.
- **Correção que não entra sozinha** (OS mexida na plataforma, ou total e conserto mudados juntos num pendente): a caixa avisa "O celular mandou uma correção que não entra sozinha nesta OS. Confira a revisão. Ajuste a OS aqui e tire o item em Importações › 07 (Remover)." e bloqueia o botão. Nunca diz "já é a OS" para uma correção que não gravou.
- **Com ponto a corrigir novo** e a OS mexida na plataforma: os pontos entram, e o item fica "Com problema" dizendo que a mudança na OS não foi aplicada.
- **Conserto de outro atendimento na mesma OS** não conta como OS alterada, então não trava a conclusão.
- **De quem é o tempo:** de quem atendeu (ID), mesmo que o responsável da OS mude depois.
- **Versões misturadas:** o conserto é lido da revisão guardada do pacote (`revisao.conteudo`), conferido contra o total. `consertoMin` só vale se não houver revisão, porque a plataforma anterior corrige a revisão e deixa o campo velho.
- **Não mudaram:** MTTR, MTBF, disponibilidade, Paradas, OEE, Rotina do dia, exports e `schemaVersion`. Pacote e base antigos abrem como "não informado".
- **Implantação:** todos os computadores juntos e depois o Linha de todos os celulares, primeiro o do ADM. Com versões misturadas nada se perde, mas a plataforma anterior ignora o conserto e pode recusar a conclusão de um pendente corrigido na nova.
- **No computador (01/01/2027):** Concluir, na OS, abre uma janela com "O que foi feito" e "Tempo de conserto (min)". Os dois são opcionais: em branco, a OS conclui como antes, sem apontamento.
  - Grava um apontamento com `txt`, `porId` e `consertoMin` (campo aditivo, fora de `cel`), na mesma alteração que muda a situação. Zero vale (só acompanhou); em branco nunca vira zero.
  - Aparece no detalhe e na lista da OS como "Conserto na conclusão". Concluir de novo depois de reabrir soma.
  - Não há início e fim, então não entra no acompanhamento nem em "Tempo dos atendimentos", que é só do celular. MTTR e exports não mudam.
  - Ao concluir, a base é lida de novo. Se outra estação mudou a OS com a janela aberta, avisa, nada é gravado e o texto continua na janela.
  - Quem conclui é quem clicou (ID). Se a pessoa sai, é desativada ou troca durante essa leitura, nada é gravado nem fica na fila, e a tela avisa. O mesmo vale para as outras ações que esperam um arquivo ou a pasta antes de gravar. Teste: `autor-na-espera`. Limite: se a página de quem anexou fecha no meio da cópia, o arquivo já copiado fica na pasta, sem ligação com nenhum registro e sem aviso, porque não há mais página para retirá-lo.
    - Iniciativas: anexar arquivo. Administração: foto e documento do equipamento. O arquivo copiado sai da pasta, ou o aviso diz onde ficou.
    - Paradas: limpar base, restaurar backup e logo. Administração: logo, restaurar a base ou o cadastro, usar a senha de um backup e gerar senha provisória.
    - Linha 360°: aprovar proposta de cadastro (as fotos já copiadas ficam e são reconhecidas ao aprovar de novo), arquivar e limpar (as fotos ficam no navegador) e abrir execução de um arquivo.
    - Waste: restaurar base e importar (KKBC_ORD). Gestão de Gel: restaurar e limpar. Produção: restaurar, importar base, reaplicar o que ficou guardado (continua guardado) e registrar a exportação do relatório (o arquivo sai, o registro não).
    - Layout da pessoa, em todas as telas: se outra entra enquanto a pasta responde, o layout de quem saiu não vai para o arquivo de quem entrou (sem aviso, é automático). Em Restaurar meu layout a tela avisa, e o layout só muda neste navegador depois de gravado na pasta. Duas abas gravando ao mesmo tempo: o arquivo no meio da troca é lido de novo, nunca tratado como ausente, e o layout das outras páginas fica. Desde a 4.0.30 (PREFS-VAZIO): primeira gravação interrompida não deixa arquivo vazio e, se ficou com 0 byte (sem ninguém na sessão a plataforma não deixa apagar), a próxima sincronização o refaz; Restaurar com o arquivo ilegível não grava nada e avisa. Teste: `prefs-dono`.
  - Conclusão que ficou na fila (sem acesso à pasta) não passa por cima de OS já concluída ou cancelada: uma janela avisa e mostra o que foi digitado. A recusa não deixa linha na auditoria.
  - Uma janela de Concluir por vez, também pelo teclado.
- **Testes:** `man-conserto` (celular), `man-tempos` (plataforma e Indicadores), `man-concluir` e `man-concluir-estacoes` (conclusão no computador, com uma e duas estações).

## HIST-CAD · Cadastro na releitura e histórico da auditoria · plataforma 3.2.152 (22/12/2026)

Antes, se a releitura do cadastro falhava enquanto um módulo o gravava, a casca ficava sem cadastro: todos os módulos perdiam a permissão de gravar até a leitura boa seguinte. A gravação do histórico da auditoria, feita logo depois do "salvo", era recusada e a linha se perdia. Fórmulas, bases e exports não mudam.

- **Falha passageira (casca, `cadPassageiro`):** só `NotReadableError` e `TimeoutError`. Na mesma pasta e com o mesmo login (ID e hora da entrada), vale o último cadastro lido por até 2 min. Se um módulo deste navegador publicou revisão mais nova, vale ela; nunca volta para uma revisão anterior. A leitura é refeita em 2 s. Aviso na tela: "Valendo o cadastro lido às HH:MM".
- **Como antes:** cadastro ausente, de 0 byte, JSON inválido, formato ou versão incompatível, troca de pasta, outro login e mais de 2 min sem leitura boa: a casca fica sem cadastro. Depois de um desses erros, a falha passageira seguinte também fica sem cadastro.
- **Leitura boa:** vale na hora. Pessoa desativada ou perfil revogado noutra estação perde o acesso na primeira leitura boa.
- **Sem mudança:** a trava do módulo dono do cadastro e a releitura antes de gravar.
- **Histórico guardado antes de gravar no arquivo do mês (`vacHistoricoAuditoria`):** depois que a base foi gravada, cada lote vai para o navegador antes da tentativa, um item por lote, no escopo da pasta, por página e ponto de chamada. Sai só depois de gravado no arquivo do mês.
- **Nova tentativa:** na próxima gravação do histórico e ao abrir a página (pasta anotada para cada chave).
- **Sem repetir:** a linha reenviada que já está no arquivo do mês não é gravada de novo (na mesma quantidade; duas linhas iguais do mesmo lote ficam as duas). Autor e hora ficam os originais.
- **Aviso:** sem espaço no navegador ou com mais de 5.000 linhas esperando, a tela avisa. Nada é descartado.
- **Prazo:** contado pelo relógio monotônico do navegador; relógio do computador atrasado não estica os 2 min.
- **Prazo e lotes:** a partir da 3.2.157 valem as regras da [HIST-2](#hist-2--linha-cortada-da-trilha-nunca-se-perde--plataforma-32157-22122026).
- **Teste:** `historico-cadastro-releitura` (recusa injetada na leitura do cadastro; pessoa desativada; JSON inválido; 2 min; revisão gravada neste navegador; pasta recusada; relógio atrasado; outro login; histórico recusado, preso no meio, repetido, com linhas iguais no lote e retomado noutra aba).
## EQ-ARV-02 · Mapa único e por nível · Linha 360° 3.12.0, plataforma 3.2.150 (22/12/2026)

Entrega 2 de 6. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md).

- **Vínculo único:** vale o gravado em `pontos[].equipamentos`. Um equipamento fica em um ponto só; vincular a outro tira do anterior, com aviso. `pontoLinha360` e o nome só sugerem; **Gravar vínculos sugeridos** grava num clique.
- **Níveis:** nível 1 sempre visível; nível 2 a partir de 150%; nível 3 a partir de 300%; nível 4 em diante a partir de 500% (ou do zoom máximo, se menor). O nível do ponto é o menor entre os seus equipamentos. O ponto selecionado, os achados na busca e o focado aparecem sempre.
- **Contorno:** o equipamento pai pode ter contorno (`pontos[].pol`); clicar aproxima no nível seguinte. O nome do ponto aparece ao passar o mouse, com o caminho na árvore.
- **Painel Equipamentos:** busca por código, nome ou apelido, árvore, filtros **Sem local** e **Sem pino próprio**. Clicar foca o ponto. Rota `#foco=COD` (na plataforma, `#/linha?rota=foco%3DCOD`); nada é gravado.
- **Filho sem pino próprio:** herda o local do pai ("dentro de …") e não conta como sem local.
- **Botão direito (Configuração):** vincular equipamento sem pino próprio, criar novo com o pai sugerido pelo contorno e separar um equipamento num ponto próprio. O cadastro abre na Administração e volta vinculado.
- **Pendência:** `equipamentoSemLocal` (sev 2) para equipamento ativo sem pino próprio nem ancestral com pino.
- **Export:** aditivo (`x`, `y`, `pol`, `nivel`, `sugerido`, `semLocal`); `exportsVersion` e `schemaVersion` continuam 1. Nenhuma fórmula mudou.
- **Permissão:** sem `configurar`, a tabela e a planta da Configuração não gravam nem põem na fila (regra de [Permissões da Linha 360°](#permissões-da-linha-360--plataforma-171-17112026)). Campos desligados, com o motivo; o rascunho não passa de uma pessoa para outra.

| Perfil | Antes | Depois |
|---|---|---|
| Sem `lancar` nem `configurar` (LIDER) | a tabela deixava na fila; o Sincronizar de outra pessoa gravava | nada entra na fila |
| `lancar` sem `configurar` (TEC) | gravava direto pela tabela ou pela planta | não grava |
| `configurar` | grava | grava, igual |

- **Fila parada:** alteração que não pôde gravar aparece na tela ("Alteração de <nome> aguardando (não gravou: <erro>)"), com a cópia de recuperação.
- **Voltar ao módulo** (foco de volta ou **Atualizar**): a base é relida. Na planta (Visão e Configuração), a tela só é redesenhada se mudou algo do que ela mostra; nas outras abas é sempre redesenhada. Conta como mudança: a base (revisão), a fila, o estado de leitura ou de erro, os dados lidos de Paradas, Produção, Equipamentos e Iniciativas, o cadastro, o dia, o turno ou a hora cheia. Com o menu ou a escolha abertos, ou um contorno em desenho, o redesenho espera; linhas abertas e o foco são mantidos.
- **Rascunho dos pontos:** o que foi digitado e não salvo fica guardado por pessoa, só na memória da tela. Se outra entrar (**Trocar usuário**), vê o gravado; o rascunho volta só para quem digitou, com aviso. Recarregar ou fechar a página perde o rascunho.
- **Ponto desativado por outra estação:** vincular, mover o vínculo, separar, desenhar o contorno e **Gravar vínculos sugeridos** não gravam nada nele: o equipamento fica onde estava. A tela avisa ("Ponto N desativado: EQ continua no Ponto M" ou "continua sem local") e é redesenhada, também quando a fila é gravada depois, inclusive após recarregar a página.
- **Ponto que mudou na base:** se nome ou fluxo (no rascunho devolvido, também os vínculos) mudaram depois do começo do rascunho, a linha mostra a base e um quadro pede **Manter o da base** ou **Usar o meu** (aplica só o que a pessoa alterou). Sem escolha, **Salvar alterações** não envia o ponto; antes de gravar, a pasta é relida e a conferência é refeita.
- **Troca de pessoa:** o modo de edição e o contorno em desenho são encerrados, com aviso.
- **Contorno em desenho:** o mapa não se move (nada que mude a altura acima da planta entra na tela até salvar ou cancelar).
- **Na implantação,** em cada estação, antes de alguém entrar com ID na 3.2.150, e todas juntas (operações no formato antigo não seguem a regra de um ponto por equipamento):
  1. Na versão instalada, sem abrir a Linha 360°: botão do usuário › **Sair**; feche todas as abas.
  2. Abra a 3.2.150 e use **Entrar só para consulta**. Se abrir com alguém dentro, não abra a Linha 360°: **Sair** primeiro.
  3. Administração › **Versões das páginas**, linha Linha 360°, coluna **Pendentes neste navegador**. Com 0, pronto. Com **?** a fila não pôde ser lida (não é zero): repita; se continuar, ninguém com permissão entra nessa estação até o responsável decidir.
  4. Acima de 0: abra a Linha 360°, ainda sem entrar. A faixa "Alteração de <nome> aguardando (não gravou: <erro>)" mostra quem e por quê; **Baixar cópia de recuperação**. Sem a faixa, feche todas as abas, espere 1 minuto e repita.
  5. Fale com quem fez antes de alguém com permissão entrar. A alteração é gravada quando quem pode abrir a Linha 360° nessa estação (às vezes só na abertura seguinte, depois de 1 minuto com as abas fechadas); não há botão de descartar. Se não deveria valer, corrija o ponto na tela depois.
- **Fora desta entrega:** local na planta e "Ver no mapa" na árvore da Administração (vêm na Entrega 4); fotos, ficha, celular e análise por área.
- **Testes:** `vac-mapa`, `linha-mapa-unico`, `linha-mapa-nivel`, `linha-mapa-achar`, `linha-mapa-vincular`, `linha-mapa-permissao`, `linha-mapa-desenho`; simulação `testes/simulacao/fluxo-mapa.cjs`.

## ADM-PROVA · Administração: "salvo" com prova no arquivo · plataforma 3.2.143, Administração 3.0.18 (22/12/2026)

Antes, a conferência olhava só o número da revisão. Duas estações podiam gravar a mesma revisão, e uma alteração sumia depois do "salvo". Formato das bases, permissões e auditoria não mudaram.

- **Prova:** a linha de auditoria da própria gravação tem de estar no arquivo relido. Vale para o cadastro e para a base da Administração.
- **Gravação cruzada percebida na conferência:** a alteração continua na fila e é reaplicada sobre a versão nova, como antes.
- **Saiu da pasta depois de confirmada** (outra estação gravou por cima, backup recolocado, cadastro recriado): só avisa. Nada volta sozinho, porque a máquina não distingue com certeza uma perda de uma troca de propósito.
- **Aviso** (`Sumiu`): no alto da Administração, até "Entendi", inclusive depois de recarregar. Mostra o que era, de quem e quando. Mudança de acesso vem primeiro. Vale para o cadastro e para a base da Administração, por 24 h e por pasta.
- **O que o navegador guarda:** um registro por gravação, com o resumo e a última linha da auditoria dela (que traz o antes e o depois daquele campo). Senha, hash e chaves nunca.
- **Voltou ao arquivo por outra estação:** o aviso daquela alteração sai sozinho e ela continua acompanhada.
- **Reunião diária:** a auditoria e o aviso dizem qual item, decisão ou ação (até 60 letras).
- **Lote com conflito descartado:** a tela diz quantas foram gravadas e qual foi descartada.
- **Conflito com a ficha aberta:** espera, e abre quando a pessoa fecha a janela ou tenta salvar. Se for da gravação que ela acabou de pedir, abre na hora. Nos dois casos, o que estava sendo digitado e ainda não tinha sido salvo volta na ficha; os outros campos mostram o que vale na pasta. O que já tinha sido salvo aparece só na janela do conflito.
- **Conflito em vigência:** a janela diz qual vigência de outra pessoa "Aplicar a minha" remove.
- **Restauração:** confere também o identificador da revisão, não só o número.
- **Base da Administração:** segunda alteração feita sem a pasta, depois de a conferência da primeira falhar, é gravada junto.
- **Reunião diária:** o botão fica travado até a gravação terminar.
- **Administração 3.0.19 (plataforma 3.2.145):** navegador sem espaço avisa também na base da Administração; ficha sem alteração pendente volta do conflito com o valor da pasta; o registro automático "Versões das páginas" não entra no aviso.
- **Casca (`modulo/core/runtime`, 3.2.145):** janela que abre logo depois de outra fechar cancela a volta da rolagem pendente, que tirava o botão da tela.
- **Testes:** `cad-prova-gravacao`, `cad-perdidas-24h`, `adm-prova-gravacao`, `adm-duas-estacoes` e `conta`.

## ADM-CONFIRMA · Administração: "salvo" só depois de gravar · plataforma 3.2.143, Administração 3.0.18 (22/12/2026)

Antes, várias telas do cadastro diziam "salvo" ao clicar, sem esperar a pasta. Com a pasta fora do ar, a pessoa achava que tinha gravado. Regras, permissões e formato do cadastro não mudaram.

- **Uma resposta só** (`Cad.confirmar`): gravado, guardado neste navegador, em conflito ou recusado.
- **Pasta fora do ar:** um aviso diz que ficou guardada neste navegador. A fila grava quando a pasta volta.
- **Conflito:** a tela só confirma depois da decisão. Descartada, diz que vale o que está na pasta.
- **Sem permissão:** a janela fica aberta, com o que foi digitado.
- **Senha provisória:** se não foi gravada, a janela diz que ainda não vale.
- **Limites:** em [PENDENCIAS](../PENDENCIAS.md), "Administração, defeitos que já existiam".
- **Teste:** `adm-cadastro-confirmacao` (30 telas por clique, com a pasta normal e fora do ar).

## MOT-13B · Ação suspensa não conta como atrasada fora de Iniciativas · Produção 3.1.17, Equipamentos 3.8.3, Linha 360° 3.11.2, Administração 3.0.17, plataforma 3.2.141 (22/12/2026)

Decisão do responsável (22/12/2026): "Ação suspensa não conta como atrasada". A regra já era essa (ST-PRIO, 1.8.115) e já valia em Iniciativas, na Visão geral e Reunião diária da Administração e na casca. Quatro telas refaziam "prazo antes de hoje" e contavam a suspensa.

- **Agora usam a regra única** (`vacInicNoDia`, bloco `modulo/core/inic-no-dia`, incluído em cada motor): atrasada = aberta, não suspensa, prazo antes do dia da leitura.
  - Produção › SQDCP: cartão "Ações atrasadas — posição atual".
  - Equipamentos: Quadro de saúde, ficha e tabela Ações do equipamento (esta usava a marca do dia do export; passa a valer o dia da leitura).
  - Linha 360°: ações atrasadas por ponto da planta e na lista de ações.
  - Administração › Pendências e ações: grupo Atrasadas e número da aba (itens seus atrasados) usam a marca da ação; a suspensa fica no grupo Suspensas, com "prazo dd/mm" e sem "venceu". Pendências publicadas pelas páginas continuam pelo prazo, como antes.
- **Efeito:** o número de atrasadas pode cair nessas telas; só saem as suspensas com prazo vencido. Exemplo da demonstração (22/12), suspendendo a AC-T-0153: SQDCP 2 → 1, EQ01 1 → 0, Linha 360° 1 → 0.
- Nenhum formato de base ou export muda. O cenário da demonstração não muda.
- A suspensa continua entre as abertas (demonstração: SQDCP "Ações abertas" 6 e Linha 360° 3, antes e depois).
- **Testes:** `acao-suspensa-atrasada` (mede na tela, antes e depois; na versão anterior, com a suspensa, fica 2, 1 e 1) e `fila-suspensa`.

## CIL-07 · Executar o checklist montado e não perder avaliação · Linha 360° 3.11.1, plataforma 3.2.140 (22/12/2026)

- **Executar:** o checklist montado abre na tela com a lista congelada daquele momento. Mudar o checklist depois não muda a execução aberta.
- **É parcial:** nunca cumpre N1, N2 ou N3, nem a cota do Plano do dia. O item geral só conta para a linha com "Itens gerais feitos na linha toda" marcado. O desafio de qualidade conta sempre.
- **Duas estações na mesma limpeza (N1, N2, N3 e montado):** cada campo entra sozinho. Se as duas mudam o mesmo campo, a tela mostra os dois valores; vale o que a pessoa escolher. Com conflito aberto, Salvar grava o resto e Concluir é barrado.
- **Concluída ou cancelada não reabre** por gravação atrasada de outra estação. "Execução concluída" só fica com a prova da gravação; quem perde a disputa é avisado.
- **Rascunho:** o digitado fica no navegador, por pasta e por pessoa. Ao trocar de usuário, a execução fecha e o rascunho fica com quem digitou.
- **Fila de versão anterior:** não apaga avaliação mais nova nem reabre execução; vira conflito.
- **Base:** execução com `nivel: 0`, `parcial` e `montadoId`. `schemaVersion` e `exportsVersion` não mudam.
- **Limites:** plataforma anterior à 3.2.140 mostra a execução montada como "N0" e a soma nas contagens; atualize todos os computadores juntos. O conflito fica no navegador de quem digitou; outra estação pode concluir antes da decisão.
- **Testes:** `limpeza-montar-executar` e `limpeza-execucao-perda`.

## CASCA-F5 · Recarregar dentro de um módulo e ver o que ficou preso · plataforma 3.2.140 (22/12/2026)

- **Antes:** F5 numa página de módulo abria o quadro no escopo provisório `real-inicial`. O que era lançado ali com a pasta fora não ia para a pasta depois.
- **Agora:** com pasta conhecida, o módulo abre sempre no escopo dela, mesmo sem permissão (aí só consulta, até reconectar).
- **Pasta fora na hora do F5:** a casca tenta ler de novo a cada 10 s quando a leitura dá erro (com uma leitura em curso ela espera, para a pasta lenta também voltar), ou na releitura de 1 min quando a pasta parece vazia. Quando consegue, o módulo se refaz sozinho. "Tentar conexão novamente" também relê a casca.
- **O que já tinha ficado preso:** ao conectar a pasta, um aviso mostra por módulo a quantidade, a data e o autor, se houver. Ver o que ficou abre a lista em palavras; Baixar cópia gera um arquivo só para consulta; Já conferi tira o aviso.
- **Só leitura:** nada é gravado na base nem apagado do navegador. A pessoa confere na pasta e lança de novo o que faltar. Item novo volta a avisar. A lista fica em Saúde dos dados.
- **Acesso:** a lista e a cópia exigem sessão e mostram só os módulos que a pessoa vê. Senha, hash, sal, chave e token não saem. Anotação pessoal de outra pessoa sai sem o conteúdo.
- **Limites:** o autor muitas vezes não foi registrado. Administração, Waste e Produção mostram as linhas da auditoria. A lista mostra até 300 linhas por módulo; o resto está na cópia.
- **Teste:** `casca-resgate`.

## BKP-09 e WST-05 · Backups em Versões e escala de gravidade do Waste · Administração 3.0.16, Produção 3.1.16, Waste 3.1.6, plataforma 3.2.139 (22/12/2026)

Correção de dois contratos do CLAUDE.md achados na auditoria: o 9 (registro do backup diário) e o 5 (sev 1 = urgente, sev 2 = atenção, aqui só na escala interna do Waste).

- **Versões lê todas as pastas de backup:** a Linha 360° (`00. Backups/Linha360`) e as ordens da Produção (`00. Backups/Ordens`, `ordens-base.json`) entram no quadro. Falha aberta vira aviso urgente e pendência sev 1, como nos outros módulos. Erro ao ler o registro vira aviso de atenção.
- **Ordens:** o backup diário roda ao gravar MB51 ou COOIS (`Ord.gravar`) ou ao reenviar uma pendência, não ao abrir a Produção. O que dá certo também vai para `vacBackupRegistro` e fecha a falha anterior. O aviso das ordens diz o que fazer: some na próxima importação de MB51/COOIS gravada. Sem retenção em `00. Backups/Ordens` (`limpar:false`): nenhuma cópia é apagada ali.
- **Cópia sem perder gravação (COPIA-DIA-ORDENS, 3.2.201):** depois da cópia de segurança (diária, ou antes de substituir uma competência), `Ord.gravar` e a gravação da base da Produção (`flush`) releem o arquivo, também quando a cópia falha. Se outra estação gravou durante a cópia, voltam ao começo e reaplicam sobre a versão nova, sem aviso novo quando não há conflito; até 3 voltas, depois a alteração fica pendente neste navegador.
- **Pendência das Ordens e troca de pasta (ORD-PEND, TROCA-NA-COPIA, 3.2.212):** a pendência das Ordens guarda o que a estação tinha visto de cada competência e a pasta em que nasceu. Competência que outra estação mudou depois disso vai para `00. Backups/Ordens` (`antes-sobrepor`) antes de ser trocada, também depois de um F5, com aviso uma vez; uma cópia só por volta. Noutra pasta, a pendência de lá não é aplicada nem impede importação nova, que é gravada normalmente; ela é oferecida para Exportar, Descartar ou Gravar nesta pasta (recusado se esta pasta já tem pendência da mesma competência). A cópia deste navegador vale só para a pasta em que foi guardada; sem `ordens-base.json`, a pendência da pasta é aplicada sobre ela e só sai depois que a releitura confere o conteúdo. Pendência antiga, sem o que foi visto, conta como não vista. Na Produção, fechar no X a janela da pendência não a apaga: ela fica guardada e volta a ser oferecida. Pasta trocada durante a gravação (Ordens ou Produção): nada vai para a pasta nova; na Produção, a alteração fica como pendência da base de origem e é oferecida.
- **Pendências guardadas da Produção (PROD-PEND-PASTA, PROD-RETENTA, 3.2.231, Produção 3.1.32):** cada pendência fica numa chave própria do navegador (`pend:` + id) e cada aba grava só a sua; assumir, descartar e passar do formato anterior acontecem dentro da trava. Ao abrir uma pasta, é oferecida a pendência desta base e pasta, depois a do modo local, depois a desta aba e, por último, a de outra base na mesma pasta; a de uma aba ainda aberta não é oferecida. F5 sem pasta traz de volta a mais recente sem dono vivo. Sem Web Locks, a janela diz que não se sabe se a outra aba está aberta, e assumir copia sem apagar até gravar. Nada sai por idade nem por quantidade: o botão "N guardada(s) neste navegador" lista data, pasta e número de alterações, com Abrir, Exportar e Descartar (com confirmação). Sem espaço no navegador, o aviso diz isso e não diz que a alteração ficou guardada. Depois de qualquer erro de gravação, nova tentativa em 15 s; a gravação que escreveu e caiu é reconhecida e não se repete.
- **Reaplicar a guardada na base da pasta (PROD-ABRE-REAPLICAR, 25/12/2026):** a alteração feita sem a pasta (modo local, arquivo) não precisa ser redigitada. Na janela da guardada, "Reaplicar na base da pasta" mostra: "Entram sozinhas" (lançamento simples que só você mudou: produção, refugo, observação, parada, abono), "Mudaram nas duas: escolha" ("Manter o da base" ou "Usar o meu"), "Não podem entrar sozinhas" (operação estrutural, como excluir, mover o dia, fechar, sem produção, hora extra ou dividir a hora; o que não é do dia, como comentário de relatório ou quadro SQDCP; ou o que a tela recusaria: cada um com o motivo, o botão "Abrir o dia" e a opção "Descartar") e "Já na base". Cada lançamento entra pela mesma função da tela, com as mesmas recusas; o resultado é o mesmo de digitar à mão. Se a outra estação criou o mesmo dia, o dia dela é usado; se excluiu ou moveu o dia, ele não volta sozinho (fica na lista com o motivo). O que já entrou uma vez e a outra estação mudou depois pede escolha. Abono ou parada sem horário igual ao que a outra estação lançou depois é escolha, sem pré-marcar: "É o mesmo lançamento" ou "É outro, lançar também"; os iguais da própria guardada entram todos. Parada com o mesmo tipo e horário é a mesma (a tela não aceita duas sobrepostas): a observação diferente é escolha sobre a da base. "Já na base" mostra o motivo do que a outra estação mudou. Refugo pelo total contra refugo por catálogo é escolha (não soma). Um botão só confirma e grava. A guardada sai quando tudo entrou ou foi decidido. Só da mesma base; de outra base, só exportar. A auditoria registra quem fez e quem aplicou.
- **Testes do Reaplicar (plataforma 3.2.237, Produção 3.2.0):** em dia útil (segunda, 16/11/2026): `prod-reaplicar` R0–R20, `prod-reaplicar-regras` T1–T34 (os casos das devoluções da coordenação, cada um vermelho antes da correção dele), `prod-reaplicar-propriedade`, `prod-reaplicar-campos` e `prod-reaplicar-mao` (sorteio: o dia final depois de reaplicar é o mesmo digitado à mão na tela, com produção, refugo pelo total e por catálogo, paradas, abonos, lançamentos iguais legítimos nas duas estações, situação, metas congeladas e OEE; `PROD_REAP_SEED`/`PROD_REAP_N`). Restaurar cópia na Produção confere o arquivo na escrita (`writeSeIgual`; teste `producao-restaura-pasta`).
- **Comentário do relatório (plataforma 3.2.238, Produção 3.2.1):** quem continua digitando no instante em que o Salvar termina, antes de a tela se refazer, não recebe mais o aviso falso de que outra estação salvou. O ponto de partida do rascunho passa a ser o comentário salvo na hora. Teste: `producao-rascunho-dono`, caso 21b.
- **Primeiro uso:** uma falha antiga, que antes não aparecia, pode surgir mesmo com cópias boas depois dela (antes da 3.2.139 o sucesso das ordens não era registrado). Some no próximo backup que der certo.
- **Waste › Qualidade dos dados:** a gravidade interna passa a seguir a escala da plataforma (sev 1 = urgente, sev 2 = atenção). A versão anterior usava a escala invertida também na leitura, então cores, ordem, contador e exports não mudam para quem usa.
- **Testes:** `versoes-backup-pastas`, `ordens-backup-registro` e `waste-qualidade-sev`.

## WASTE-JUNTO · Waste com dois computadores na mesma pasta · plataforma 3.2.148, Waste 3.1.7 (22/12/2026)

Antes, o Waste comparava só o número da revisão. Duas estações podiam gravar a mesma revisão com conteúdo diferente: cada uma achava que estava atualizada, e a gravação seguinte apagava a alteração da outra, sem aviso. Fórmulas, exports e formato da base não mudaram.

- **Identidade da base (`marca`):** revisão, última linha da auditoria, tamanho e último item das listas. Nenhum campo novo na base.
- **Base diferente na pasta:** a página adota a da pasta e reaplica só a operação em curso.
- **Mesmo milissegundo (`horaNova`):** cada linha nova da auditoria tem hora própria.
- **Aviso (`Sumiu`):** o que foi gravado neste navegador nos últimos 7 dias e saiu da base aparece no alto, com a ação, o detalhe, quem e quando, até "Entendi". Vale por pasta. "Entendi" de outra pessoa não apaga o aviso de quem gravou. O aviso não refaz nada; a coberta no mesmo instante volta pela WASTE-CORRIDA, com o autor original, também se outra pessoa já estiver na página (o aviso então diz de quem é).
- **Guardado no navegador:** só a linha da auditoria e o código do item. Sem espaço, a página avisa.
- **Sem aviso falso:** linha arquivada pelo corte da auditoria e restauração feita pela própria pessoa neste navegador (em outro computador, o primeiro avisa).
- **Feita com a pasta fora do ar e enviada depois:** também é acompanhada. A intenção é guardada antes de gravar (`Sumiu.intencao`), para o caso de a página fechar no meio.
- **Fechar mês:** se os valores mudaram na pasta depois da confirmação, nada é fechado. Causa, comentário ou ação de outra pessoa não impedem; o retrato guardado leva a causa atual.
- **Limite:** a mesma pessoa, em dois computadores, com a mesma ação e o mesmo detalhe no mesmo milissegundo: as duas bases ficam com a mesma `marca` e a diferença não é percebida.
- **Limite:** duas pessoas fecham o mesmo mês no mesmo milissegundo: vale o fechamento de uma, sem aviso à outra.
- **3.2.163 (Waste 3.1.9):** a importação aparece no aviso com o número da ordem (até 5, depois o total); desfazer importação que já saiu da base diz que nada foi desfeito; a cópia não gravada que sai da tela não apaga mais o acompanhamento de outra gravação.
- **Pasta fora do ar e outra pessoa grava nesse meio-tempo:** ver [WASTE-FILA](#waste-fila--alteração-do-waste-feita-sem-a-pasta--plataforma-32219-waste-3119-24122026).
- **Teste:** `waste-gravou-por-cima` (duas estações, com importação KKBC_ORD, fechamento e reabertura reais).

## GEL-PRESO · Gestão de Gel: bloqueio que quem liberou não viu continua valendo · plataforma 3.2.163, Gel 3.0.4 (22/12/2026)

Regra decidida pelo responsável em 22/12/2026: "Manter o barril preso". Antes, se o barril já estava bloqueado, uma pessoa sem rede bloqueava de novo e outra liberava no meio, o barril ficava livre sem ninguém saber do segundo motivo.

- **Regra:** a liberação só tira os bloqueios que quem liberou tinha na tela. O que chega depois da fila vale, com motivo, autor e hora do registro.
- **Vale para:** observação impeditiva e bloqueio de pessoa. Bloqueio do SAP não mudou.
- **Aviso:** quem bloqueou e quem liberou veem "continua bloqueado: motivo, por pessoa". O aviso sai quando alguém libera. A ficha do barril mostra o mesmo para todos.
- **Liberar barril:** a janela mostra os bloqueios em vigor. Liberado vendo o motivo, o bloqueio não volta (página recarregada, fila reenviada, relógio adiantado ou atrasado, restauração).
- **Liberação só na fila:** com a pasta fora do ar, a tela diz "Liberação guardada, ainda não gravada na pasta". O cartão e a ficha do barril mostram que falta gravar, até gravar.
- **Liberado na fila e bloqueado de novo (item 7, Gel 3.0.11):** o selo "liberação não gravada" sai; vale o bloqueio.
- **Quem pode liberar:** o aviso de barril que continua bloqueado lista os perfis do cadastro que podem gravar na Gestão de Gel (a permissão que a plataforma já exige; nada mudou nela).
- **Liberação feita sem ver um bloqueio que já chegou:** não entra, e a recusa diz o motivo e a pessoa.
- **Barril já retirado ou finalizado:** o consumo não muda. O bloqueio fica no histórico, avisa quem bloqueou e aparece em "Confira o barril" por 30 dias. Se o barril finalizado voltar ao estoque, volta preso (como já voltava o que saiu bloqueado). A prévia e o aviso da importação dizem o motivo; a ficha do barril mostra "Bloqueado por".
- **Uma regra só:** está em vigor o bloqueio gravado depois da última liberação, ou que ela não viu. Liberar, editar ou excluir observação, auditar e avisar usam essa conta (`blVigor`). Observação já liberada não bloqueia de novo quando outra é editada ou excluída.
- **"Não localizado":** sai quando a auditoria acha o barril. Se havia bloqueio da Qualidade no mesmo barril, ele fica. Nota de "não localizado" que virou comum e depois impeditiva conta só como impeditiva: achar o barril não a libera.
- **Observação comum que vira impeditiva:** vale a partir da mudança e mostra quem mudou.
- **Base gravada pela versão anterior, ou backup restaurado:** não diz tudo o que a liberação tirou. Na dúvida, o barril fica preso: editar ou excluir uma observação não solta enquanto houver outra impeditiva sem liberação comprovada. A tela diz o motivo e que Liberar barril uma vez resolve (aviso depois de editar ou excluir, e na janela de observações). Liberar sempre solta e, depois disso, a dúvida acaba.
- **Base:** no barril, `libOk` (a última liberação feita por esta versão). Na liberação, `tirou` (notas da versão anterior que viraram impeditivas e saíram ali). No registro, três campos opcionais, `libSem` (última liberação ou auditoria, que não viu este bloqueio), `tarde` (chegou depois da saída do barril) e `imp` ("não localizado" marcado também como impeditiva).
- **Limite:** ver GEL-PRESO em [PENDENCIAS](../PENDENCIAS.md). `schemaVersion` igual.
- **Computador ainda na versão anterior:** a página que já estava aberta continua gravando até ser recarregada. A que abre depois da primeira gravação da 3.0.4 só consulta ("Base mais nova que o motor") e guarda a fila até atualizar. Nos dois casos o bloqueio e a liberação ficam certos: se ela gravar por cima, a liberação volta com o `libOk`; o que ela liberar ou bloquear entra pela regra da dúvida. Conferido com a página da 3.2.152 aberta na mesma pasta. O aviso de bloqueio atrasado não sai para o que ela gravar. Atualize e recarregue todos os computadores no mesmo momento.
- **Teste:** `gel-restaura`, casos "segundo bloqueio" em diante.

## GEL-RESTAURA e GEL-CONFIRA · Gestão de Gel: o bloqueio feito depois do backup continua · plataforma 3.2.145 e 3.2.163, Gel 3.0.4 (22/12/2026); bloqueio mantido na 3.2.239, Gel 3.1.0 (25/12/2026; em revisão)

Antes, restaurar um backup liberava sem aviso o barril bloqueado depois dele. O registro do bloqueio continuava no histórico e contava como prova de que estava tudo certo. Regra de consumo, formato da base e exports não mudaram.

- **Restaurar não libera barril (3.2.239):** o bloqueio posterior ao backup, de pessoa ou do SAP, continua no barril restaurado, com o motivo. É a regra do GEL-PRESO. Liberar é em Liberar barril; o do SAP sai com o relatório novo.
- **Antes de confirmar:** a tela relê a pasta e lista esses barris: LP, motivo, quem, quando e como fica. O barril bloqueado que já foi finalizado também aparece; se voltar ao estoque, volta bloqueado. Vale para restaurar por arquivo e pela lista da pasta.
- **Bloqueio que veio do SAP:** status diferente de Available e lote restrito também entram na lista, no aviso e em "Confira o barril". Vale para o barril que voltou ao estoque já bloqueado (o texto do registro de retorno traz o status). Um relatório mais novo com o barril livre tira o aviso.
- **Os itens de aviso abaixo** valem quando uma estação ainda em versão anterior restaura e libera o barril.
- **Só um dos bloqueios sai:** o aviso diz que o barril continua bloqueado e por quê. Quem libera o outro bloqueio vê na janela o bloqueio do SAP que se perdeu.
- **Restauração não gravada:** sem permissão, a tela diz que nada foi restaurado e a restauração não fica na fila; a tela volta ao que era, mesmo se a pasta não responder. Com a pasta fora do ar, diz que ainda não entrou e a restauração fica na fila. Sem sessão e com a pasta fora, também fica na fila e entra depois do login.
- **Bloqueio feito com a lista aberta:** nada é restaurado; a pessoa vê a lista de novo.
- **Depois:** aviso no topo nas estações com o Gel aberto. Barril liberado depois, do jeito normal, não entra no aviso. Nenhum bloqueio volta sozinho: a pessoa decide, com "Bloquear de novo".
- **Aviso resolvido:** barril bloqueado de novo, por qualquer pessoa, sai do aviso.
- **Confira o barril** (Pendências Almox, `bloqConferir`): barris do estoque cujo último registro é um bloqueio, sem liberação depois, e que estão liberados. Só leitura, fora do total de pendências. Cobre quem estava com a página fechada.
- **Textos:** retirada recusada diz o tipo e os kg; liberação recusada diz se a outra estação só anotou; alteração à espera de outra estação aparece no topo.
- **Fila de versão anterior:** dia de produção, plano, catálogos, reposição e item composto da configuração não entram por cima de valor diferente na base. Aparece aviso.
- **Testes:** `gel-restaura` (três estações, sem limpar a base antes) e `gel-confira-barril`.

## GEL-JUNTO · Gestão de Gel: duas estações no mesmo barril · plataforma 3.2.138, Gel 3.0.2 (22/12/2026)

Antes, cada gravação mandava o barril inteiro como estava na tela. Se outra estação tivesse mudado o barril nesse meio tempo, a mudança dela sumia, inclusive bloqueio de qualidade. Nenhuma fórmula, regra de consumo, formato de base ou export mudou.

- **Só o que mudou:** a gravação compara o que a pessoa viu com o que ela mudou e aplica só isso sobre a base relida. Vale para barril, evento, configuração, zonas e plano.
- **Bloqueio:** só sai por liberação, e a liberação só vale para o bloqueio que a pessoa viu.
- **Recusa, com aviso na janela e o digitado guardado:** retirada ou entrada na linha de barril bloqueado por outra estação; retirada total com outra baixa no mesmo barril; retirada acima do saldo, inclusive quando o SAP baixou o saldo com a janela aberta; o mesmo campo mudado dos dois lados. O aviso diz quem e quando, e tem o botão "Ver barril atual".
- **Somam:** duas retiradas parciais do mesmo barril, até o saldo.
- **Mesma baixa regularizada nos dois lados:** grava uma só.
- **Rodada de auditoria:** barril no cabeçote e bloqueado por outra estação entra na rodada, porque está lá. O bloqueio continua e o aviso pede para tirar o barril da linha.
- **Configuração, zonas e plano:** itens diferentes ficam os dois. No plano, cada dia vale inteiro. No mesmo item vale o que já estava gravado, com aviso.
- **Revisão de 24 h:** se a minha gravação confirmada some da base, há dois caminhos.
  - **Volta para a fila, uma vez só:** quando há prova de que outra estação leu antes e gravou por cima (`jPorCima`). As três valem juntas: a data do arquivo agora e a data dele na minha gravação diferem até 2 min, para qualquer lado; esta estação nunca viu aquela versão; e não houve restauração nem limpeza no meio.
  - **Só avisa no topo:** em qualquer outro caso, como backup recolocado, base limpa ou restaurada. Nada é regravado. O aviso traz uma linha por item (barril, ação e hora), com os bloqueios primeiro. "Bloquear de novo" abre a janela normal, preenchida.
  - As duas datas são do relógio da pasta. A hora dos computadores não entra na comparação.
  - Se a estação conferiu a pasta mais de 2 min depois de gravar e a alteração estava lá, ela não volta mais sozinha: o que a tirar depois é troca do arquivo, mesmo com data antiga. O computador só mede esse intervalo.
- **Mudei um registro de outra pessoa e os dois sumiram:** a minha mudança espera até 1 min o registro voltar. Se não voltar, avisa.
- **Bloqueio que você não viu:** a janela guarda quais bloqueios o barril tinha ao abrir. Qualquer outro conta como novo, sem depender da hora do registro. A retirada e a entrada na linha não entram; liberar, ou excluir e editar observação, não tira esse bloqueio.
- **Fila de versão anterior:** entram os registros e só o efeito de cada um; o barril guardado nunca entra inteiro. Retirada ou entrada na linha de barril bloqueado, liberação quando outra pessoa também bloqueou, edição e importação não entram e são avisadas.
- **Restauração:** coberta por outra estação antes da conferência, a tela avisa em vez de dizer que restaurou.
- **Gravando…:** durante a gravação, o botão da janela fica desabilitado.
- **Plano, configuração, catálogos e reposição nunca voltam sozinhos:** não têm histórico, e o valor antigo pode ter sido escolha de alguém. O aviso diz qual item.
- **Conferência rápida:** a estação relê a base 4, 15 e 45 s depois de gravar.
- **Marca de restauração:** vai no fim do `revBy` da base (`quem~marca`) e passa de uma gravação para a outra. Sem campo novo.
- **Limites:** em [PENDENCIAS](../PENDENCIAS.md), "Gel com duas estações".
- **Testes:** `gel-duas-estacoes`, `gel-janelas` (32 situações por clique), `gel-gravou-por-cima` e `gel-achados-juiz` (três estações e fila antiga).

## CIL-06 · Limpeza por equipamento e checklist montado · Linha 360° 3.11.0, plataforma 3.2.137 (22/12/2026)

Pedido do responsável: ao escolher N1, N2 ou N3, separar também por equipamento, reorganizar as atividades e montar um checklist específico. Decisões em [desenho](superpowers/specs/2026-12-22-checklist-limpeza-montado-design.md).

- **Agrupar por:** Categoria (padrão), Equipamento, Frequência ou Responsável, com as mesmas opções na lista do nível, na folha A4, no papel por pessoa, no catálogo e na ordem do CSV. É preferência de tela: não vai para a base.
- **Por equipamento:** abertura (SEG-01 a SEG-04), equipamentos, demais gerais e fechamento (GMP-01 a GMP-05 e REG-01). O item geral nunca some da lista.
- **Cadeado pessoal:** a folha de cada pessoa com atividade de bloqueio traz a linha do SEG-02, sem somar minutos nem mudar a divisão.
- **Montar checklist** (subaba): escolha por equipamento e nível, ou uma atividade por vez. N1, N2 e N3 são independentes; a tela avisa quando o N1 ficou de fora. A ordem muda por arrasto, botões ou teclado, com Desfazer.
- **Base fixa:** SEG-01 a SEG-03, GMP-01 a GMP-05 e REG-01 entram sempre e não saem da lista.
- **Folha A4:** sai na ordem montada e diz "Parcial": não cumpre o nível da linha. Salvar e imprimir não registram execução.
- **Base:** bloco aditivo `cil.montados`, operação `{k:'cil', t:'mont'}`. `schemaVersion` e `exportsVersion` não mudam. A lista guarda o código e a chave do item, não o texto. Nada se apaga: desativa.
- **Duas pessoas no mesmo checklist:** a segunda versão vira cópia "(conflito)" e a tela avisa. "Salvo na base" só aparece com a gravação confirmada; antes disso, a tela diz que está na fila.
- **Permissão:** salvar para todos pede `configurar`; montar e imprimir, `lancar`.
- **Rolagem:** tocar em um botão da aba não volta a página ao topo. Editar um item mostra o título do formulário.
- **Limites:** executar na tela entrou na 3.2.140 (CIL-07). Duplicar fixa o nome sugerido. O pacote do celular não leva os montados.
- **Testes:** `limpeza-por-equipamento` e `limpeza-montar`.

## MOT-13 · Iniciativas: ação vencida sem nova gravação · plataforma 3.2.136 (22/12/2026)

Antes, a ação só virava "vencida" quando alguém gravava em Iniciativas. Sem gravação, continuava como "a vencer" nas outras telas. A regra de vencida não mudou: ação aberta, não suspensa, com prazo antes de hoje.

- **Iniciativas:** publica junto a pendência vencida (`acaoVencida`), que passa a valer no dia seguinte ao prazo (`aPartirDe`), como Waste e Equipamentos já faziam. Sem campo novo no formato.
- **Quem lê:** da mesma ação, a vencida substitui a "a vencer", sem contar duas vezes. Vale para Administração, casca e ferramenta de conferência.
- **Regra única (`vacInicNoDia`, bloco `modulo/core/inic-no-dia`):** marca de atrasada e os números "Ações abertas" e "Vencem em 7 dias" valem no dia da leitura (dia da planta). A Administração e a casca usam a mesma função: Visão geral, Pendências, Reunião diária, selo da Visão da linha e Resumo da linha (tela, CSV, HTML e PDF) contam o mesmo.
- **Nunca menos atrasadas que o publicado** para uma ação ainda aberta. O critério foi definido pela coordenação das entregas, por delegação do responsável.
- **Export sem a lista de ações:** na Administração os dois números de prazo ficam sem valor ("sem dado" e "—"); na casca a fonte aparece como não disponível. Nunca zero.
- **Verificar pasta:** usa o dia da planta (`parametros.fusoHorario`); sem fuso no cadastro, o do aparelho.
- **Limite:** export gravado por versão anterior mostra as atrasadas certas no cartão, mas nas Pendências elas seguem como "vence em" até Iniciativas gravar de novo.
- **Testes:** `inic-virada-prazo`, `inic-resumo-prazo`, `core`, `executivo` e `ferramentas-auditoria`.

## FUSO-FONTES e CTRP-05 · Hora da planta na casca e releitura por foco · plataforma 3.2.135 (22/12/2026)

Vale para a casca (`modulo/App`, `modulo/core/data` e `modulo/core/runtime`). Nenhuma fórmula, turno, madrugada, formato de base ou export mudou.

- **Demonstração:** o cenário da casca anda no dia da planta (fuso do cadastro do cenário), como o dos módulos. Antes usava o dia do computador: em Tóquio, depois da meia-noite local, a Visão da linha abria com OEE "—".
- **Data e hora mostradas:** `quandoPlanta` formata no fuso da planta (`parametros.fusoHorario`), o mesmo de "hoje". Sem fuso ou com fuso inválido, o do computador; a troca de pasta não herda o fuso da pasta anterior. Vale para "Publicação das fontes", o status da página, a coluna "Atualização publicada" da Saúde dos dados e o "Gerado em" do resumo exportado (impresso e HTML). Datas de calendário, como prazos, não mudam.
- **Foco:** voltar para a janela relê as bases no máximo a cada 1,5 s. Foco dentro desse intervalo agenda uma releitura única no fim dele, para a gravação de outro computador aparecer sem esperar o intervalo de 1 min. Com o relógio do computador atrasado depois de aberto, a espera não passa de 1,5 s. O botão Atualizar e o intervalo de 1 min releem na hora. O temporizador é limpo ao desmontar.
- **Teste:** `casca-fuso-foco` (Brasília, Los Angeles e Tóquio).

## LER-FIRME · Leitura da base durante uma gravação · plataforma 3.2.134 (22/12/2026)

Vale para a leitura das bases pela casca (`modulo/core/data`). Nenhuma fórmula, formato de base ou export mudou.

- **Causa:** no Chrome, se a base é gravada entre `getFile()` e `.text()`, a leitura dá `NotReadableError`. A casca mostrava "Erro a conferir" até a leitura seguinte.
- **Regra:** `lerTextoFirme` lê de novo só em `NotReadableError`, até 3 vezes (150, 300 e 450 ms), pegando o arquivo de novo a cada vez, dentro do prazo de abertura. Outro erro sobe na hora.
- **Recusa que continua:** segue como erro ("Erro a conferir"). Arquivo ausente e arquivo inválido não mudam.
- **Teste:** `casca-leitura-firme`.
- **3.2.184, conferência de versão (`protectFolder`):** usa a mesma leitura firme. Antes, uma recusa só ao criar o módulo ou ao conectar deixava a página sem a pasta até o clique em "Tentar conexão novamente". Teste: `casca-versao-firme`.
- **3.2.184, versões das páginas:** a Administração só grava o histórico das versões quando quem está na sessão pode gravar (`vacAppHost.canWrite`). Sem sessão, nada fica pendente e o registro entra na conferência seguinte (5 min ou Sincronizar). Teste: `adm-versoes-sessao`.

## ADM-CONFIRMA · Administração só confirma o que está na pasta · plataforma 3.2.133 (22/12/2026)

Vale para a base da Administração (`portal-base.json`). Nenhuma fórmula, permissão ou estrutura de base mudou. O cadastro (`vacutainer-cadastros.json`) tem fila própria e fica para uma entrega seguinte.

- **Mensagem de sucesso:** `Store.confirmar` só diz "gravada" ou "salvo" quando a alteração está na pasta. Se a pasta falhou, fica só o aviso de falha. Sem pasta, diz que ficou neste computador. Vale para Reunião diária, Módulos, Links, Frequências e Logo.
- **Reunião diária:** decisão ou ação de um item que saiu da base é recusada (`reuItem`). O texto digitado continua na tela.
- **Com alteração por gravar neste computador:** a base é relida logo antes de gravar, até 3 vezes. Se outra estação gravou, segue o caminho de conflito: baixa a cópia `_NAO-GRAVADO` com a pendência e a alteração nova, e grava só a alteração nova sobre a base atual.
- **Base de versão mais nova:** recusa antes do conflito, com um aviso só. A pendência continua no computador.
- **Testes:** `adm-base-recusada` e `adm-confirmacao-real` (cliques reais).

## ROT-FORA-ENV e ADM-FORMATO · Rotina fora da máquina no envio e versão da base na Administração · plataforma 3.2.132, Linha 2.42.1 (22/12/2026)

Duas correções. Nenhuma fórmula, formato de pacote ou estrutura de base mudou.

- **Rotina fora da máquina:** Enviar para a plataforma e o backup montam o pacote só com o trecho `MANUTENCAO_CONTRATO`. As categorias (`FORA_CATS`, `foraCats`, `foraNome`) agora ficam nesse trecho. Antes, Gerar QR falhava com `foraNome is not defined`.
- **Regra:** o que `contratoManutencao()` usa fica dentro do trecho.
- **Administração:** a gravação comum (`Store._commit`) confere a versão da base da pasta, como a sincronização já fazia. Base de outra versão com a mesma revisão não é sobrescrita; a pendência continua no computador.
- **Testes:** `linha-revisao`, `persistencia-concorrencia` e `simulacao-linha` (10 pessoas no Linha, no CI).

## EQ-ARV-01 · Árvore de equipamentos no cadastro · plataforma 3.2.131 (21/12/2026)

Entrega 1 de 6. Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md).

- **Campo:** Administração › Equipamentos › **Equipamento pai** (`pai`, código). Opcional e aditivo; `schemaVersion` do cadastro continua 2. Sem pai em nenhum equipamento, nada muda.
- **Regras:** recusa o próprio, ciclo e pai inexistente. A LINHA não tem pai nem é pai. Pai desativado é recusado só ao definir ou trocar.
- **Planilha:** o pai é conferido no estado resultante do lote.
- **Nível:** calculado pela profundidade, nunca gravado (`vacArvore`, comum/bases).
- **Árvore:** seletor Lista | Árvore, com **+ filho** e **+ componente**. A escolha fica no navegador. Pai ausente, desativado ou ciclo já gravado: o item sobe para a raiz, com aviso.
- **Ficha:** caminho com links e lista de filhos.
- **Inativar ou Substituir código de um pai:** a confirmação lista os filhos ativos. Eles não são reescritos.
- **Fora desta entrega:** mapa, fotos, celular e análise por área. Nenhuma fórmula ou export mudou.
- **Testes:** `vac-arvore` e `eq-arvore`.

## SIM-LIN-01 · Simulador do Linha na Administração · plataforma 3.2.130, Linha 2.42.0 (21/12/2026)

Testar o Linha no computador, sem celular e sem gravar nas bases.

- **Onde:** Administração › Apps de celular › Abrir o simulador. Só é montado ao abrir; a Administração não fica mais lenta.
- **Aparelho:** Android (360×800), iPhone (390×844) ou Tablet (800×1280); Girar; Tamanho real ou ajustado à tela.
- **Qual Linha:** o da plataforma (`MT_APP.gerarLinha`, o mesmo de Gerar Linha.html) ou, se a pasta tiver `Linha.html`, o da pasta, para comparar. Linha antigo sem `VAC_LINHA_ENV`/`VAC_LINHA_QR` abre, mas a transmissão fica desabilitada com o motivo.
- **Cadastro:** "Cadastro de hoje" (cadastro lido da pasta) ou "Demonstração" (cenário fictício: 3 turnos, 6 atendimentos, 2 rotinas, 3 OS e o dia). Sem cadastro, só a demonstração. Trocar pede confirmação e zera o celular simulado.
- **Isolamento:** um prelúdio prefixa `localStorage`, `sessionStorage`, IndexedDB e Cache Storage com `vac.sim.linha.<modo>.`. Zerar apaga só esse prefixo; um Linha real no mesmo navegador não muda. O celular simulado tem histórico próprio, só em memória: Voltar e telas por `#` ficam dentro dele e nada entra no histórico do navegador da plataforma. Home e Receber recarregam o próprio quadro, sem sair da Administração.
- **Celular → plataforma:** Enviar para a plataforma › Compartilhar arquivo cai em `vacCelCaixa.sim` (`vac.celCaixa.sim`), mostrada em Importações › Importação via celular no cartão "Simulador · fictício". Nunca entra na caixa real, nos contadores, em `CelImp`, `EqImp` nem nas propostas da Linha 360°. Limpar da caixa real não apaga a do simulador, e vice-versa. Zerar o celular simulado limpa também a caixa do simulador.
- **Plataforma → celular, sem QR:** Enviar o dia de hoje (demonstração: dia fictício), Abrir arquivo (mapa, modelos, OS, cadastro) e Mostrar QR do último envio. Entram pelo `VAC_LINHA_QR.aplicar` do Linha simulado.
- **Perfil:** Operador e Técnico. ADM precisa do Drive: fora do simulador nesta versão.
- **Testes:** `sim-linha` (montagem, tela, transmissão e Linha.html da pasta).

## MAPA-02 · Camada Atendimentos na Linha 360° · Equipamentos 3.8.2, Linha 360° 3.7.3, plataforma 3.2.94 (16/12/2026)

O local que o técnico marca no celular (MAPA-01) agora aparece na Visão da linha como mapa de calor de atendimentos.

- **Equipamentos (importação):** o atendimento do celular guarda `local:{x,y,ponto}` e as marcas contadas por tipo (`marcas`, só os 4 tipos; preto e branco não contam) e o id do atendimento (`atId`): em `origem.dados` da OS nova e em `cel` do apontamento. A linha da Rotina guarda `local` e `txt`. Sem local nem marcas, o registro fica igual ao de antes.
- **Export aditivo** (`exportsVersion` continua 1): `atendimentosMapa:[{id, dia, origem:'os'|'rotina', tipo, local:{x,y,ponto}|null, equipamento, itens:{emergencia,corretiva,preventiva,melhoria}, min}]`. Um item por atendimento (reimportar não duplica); `local:null` = sem local. Linha da Rotina ligada a atendimento (`atId`) e tipo "outros" ficam fora. Janela de 365 dias, como as OS. As rotinas usam as cores do app (`ROT_COR`).
- **Camada Atendimentos** (Linha 360° › Visão da linha, ao lado de Ações abertas): uma bolha por local agrupado (a menos de 4% da largura da planta se juntam); **tamanho** cresce com a raiz da contagem (14 a 46 px de raio), **cor** pelo tipo (mista = fatias), número dentro. **Chips** ligam/desligam cada tipo. **Contar: OS | Itens marcados**: OS conta 1 por atendimento (OS ou linha da Rotina); Itens soma as marcas das fotos (a Rotina não tem foto e não aparece nesse modo). **Sem local no mapa: N** conta à parte. Clicar na bolha lista os atendimentos do local por tipo. Respeita o período; Turno, Ordem e Fluxo não se aplicam.
- **Sem dados:** sem export do Equipamentos (ou export antigo sem o campo) a camada diz "Sem dados" e não desenha nada; nunca vira zero.
- **Cor da marca:** `vacMarcas.svg` só aceita `#rgb`/`#rrggbb` em `m.c`; outro valor cai na cor do tipo.

## MAPA-01 · Mapa da linha na OS e na Rotina · Linha 2.30.0, Linha 360° 3.7.2, plataforma 3.2.93 (16/12/2026)

Pedido do responsável: ao abrir uma OS (atendimento) e a Rotina, o técnico aponta no mapa da linha onde está trabalhando; isso alimenta, depois, o mapa de calor da Linha 360° (Entrega 3).

- **Linha 360° (Configuração › Pontos e equipamentos):** botão **Enviar mapa ao celular** gera o pacote `linha-mapa` v1 (`vb` = medida da planta, `pontos:[{id,n,nome,x,y,eqs}]`, posições em % do desenho) em QR por partes (MT1) ou arquivo `mapa-linha.json`. Só leitura; nada é gravado na base.
- **Celular ADM:** lê o pacote (Atualizar cadastro ou dia), guarda em `linha.mapa` e, em Atualizar, publica `Gestao/mapa.json`; o hash vai no `indice.json` (`mp.h`). Os outros celulares baixam só quando o hash muda. Mapa mais antigo que o do aparelho é recusado.
- **Planta:** o arquivo `planta_baixa.svg` (o mesmo `IMAGENS/PLANTA_BAIXA.SVG` da plataforma) é colocado à mão na pasta `Gestao/` do Drive. O Linha baixa uma vez, guarda no aparelho (Cache Storage) e confere a data do arquivo a cada 15 min. Sem mapa ou sem planta nada bloqueia: o botão mostra "Mapa ainda não baixado".
- **Tela do mapa (Manutenção):** tela cheia; planta com zoom por pinça (1×–6×) e arrastar; os pontos aparecem como bolinhas numeradas; um toque põe o marcador e mostra o ponto mais próximo e os equipamentos dele como sugestão; **Confirmar**, **Pular** (ou **Tirar o local** na edição), **Mesmo local de antes**. Arrastar e pinça nunca põem marcador.
- **Quando abre:** ao tocar em **+ Novo** (o atendimento já fica salvo) e ao adicionar uma linha da Rotina (a linha só nasce depois do mapa; ✕ cancela). Atendimento já salvo nunca reabre sozinho; o botão **📍 Local no mapa** muda o local. Ponto com um equipamento só preenche o equipamento vazio; o já escolhido não é trocado.
- **Dados (aditivos):** atendimento `local:{x,y,ponto,mapaRev}`; linha da Rotina `local` e `txt` (o que fez, até 120 caracteres; editável sem mapa por "+ o que fez"). Os pacotes `manutencao` e `rotina` levam os campos só quando existem (sem eles ficam idênticos aos de antes).
- **Receptor:** sem mudança. **Próxima entrega (3.2.94):** importação em Equipamentos, exportação `atendimentosMapa` e camada Atendimentos na Linha 360° (desenho em `docs/superpowers/specs/2026-12-16-linha-marcas-mapa-design.md`).

## MARCAS-01 · Marcas coloridas na foto, paleta única · Linha 2.29.0, Linha 360° 3.7.1, plataforma 3.2.92 (16/12/2026)

Pedido do responsável: marcar a foto no celular como se faz na plataforma, e a cor ter o mesmo significado nos dois lugares.

- **Paleta única** (bloco `comum/marcas`, `vacMarcas` / `window.VAC_MARCAS`): 🔴 Emergência `#c93c3c`, 🟠 Corretiva `#d9822b`, 🔵 Preventiva `#2f6fd6`, 🟢 Melhoria `#2f9e6e`; preto `#111111` e branco `#ffffff` são **informativos e nunca contam**. Cada marca nova guarda `tp` (tipo) e `c` (cor); a contagem usa só o `tp`.
- **Marca antiga** (só `c`, de antes da paleta) continua desenhada com a cor que tinha e é informativa: nunca se infere o tipo pelo hexadecimal.
- **App (Manutenção):** na foto aberta, ✏️ Marcar abre o editor de tela cheia com seta, círculo, retângulo e Nº; o dedo desenha (sem rolar a tela), cor padrão = tipo do atendimento (sem tipo: preto informativo), texto de até 80 caracteres por marca, desfazer, apagar e ✕ para descartar. Concluir grava `foto.marcas` (vetores em % da foto; a imagem não muda) e o atendimento volta a "não enviado". Trocar a foto zera as marcas.
- **Saídas:** a miniatura e o visualizador mostram as marcas; o PDF e a impressão do atendimento levam a foto composta (`compor`); o pacote para a plataforma leva `fotos[].marcas` (campo opcional, foto sem marcas fica `{etq,leg}`).
- **Plataforma:** Linha 360° › Formulários usa a mesma paleta (6 cores); as marcas já gravadas não mudam.
- **Sem o bloco** `comum/marcas` (módulo avulso) não há botão Marcar e nada dá erro.
- **Correções do envio ao Drive (mesma versão):** técnico renomeado manda o arquivo antigo para o lixo (receptor v4); item recusado é pulado e volta na rodada seguinte (3 recusas seguidas, ou token recusado, encerram a rodada); `eqrev` não guarda dias que saíram do aparelho.
- **Próximas entregas** (desenho em `docs/superpowers/specs/2026-12-16-linha-marcas-mapa-design.md`): mapa na OS e na Rotina (2.30.0) e camada Atendimentos na Linha 360°.

## MAN-FOTOS · Fotos da atividade e relatório PDF na Manutenção (celular) · Manutenção 0.5, Linha 0.14, plataforma 3.2.41 (07/12/2026)

- **Atendimento:** fotos (câmera ou galeria) com etiqueta e legenda, salvas no celular (IndexedDB), sem sinal; relatório em PDF (PARCIAL enquanto em andamento), compartilhado pelo menu do celular.
- **ANX-05/09 (21/12/2026):** o PDF leva marca, "Gerado em", duração no formato do resumo e bloco de aceite (técnico e produção); a OS na plataforma mostra "N foto(s) · PDF <arquivo> em Técnicos/<ID> <nome>" (campo aditivo `arq` do pacote; sem ele, "(no PDF)"). Testes `man-pdf-aceite`, `os-fotos-pdf`.
- **Pacote `manutencao` v1:** acrescenta `osId`, `apId` e `fotos` (só etiqueta e legenda). Plataforma 3.2.42 (MAN-FOTOS-B): Equipamentos envia a lista de OS abertas (`linha-os`) e importa o apontamento na OS existente pelo `osId`/`apId`, com bloco aditivo `cel` dentro do apontamento (regra 7 autorizada pelo responsável em 07/12/2026). Teste: `os-celular`.
- **jsPDF no Linha:** `MT_APP.gerarLinha` e `scripts/celular-site.mjs` preenchem `/*JSPDF*/`; o módulo carrega no primeiro relatório. Sem fórmula nem base alterada.
- Teste: `man-fotos`. Detalhe: [CELULAR/LEIAME](../CELULAR/LEIAME.md).

## AUDIT-MOTORES · Correções da auditoria dos motores · plataforma 3.2.32 (07/12/2026)

Origem: auditoria da 3.2.30 (Claude + Codex), catálogo em `.claude/skills/auditoria-motores/catalogo-achados.md`. Sem mudar fórmula de OEE, MUV, MTBF/MTTR nem estrutura de base. Testes em `testes/plataforma/` (um por correção).

- **Waste · moeda (`waste-moeda-brl`):** só BRL entra. Moeda não BRL (USD, REAIS, "Moeda USD" no cabeçalho) bloqueia com "Moeda incorreta para importação de Waste. Exporte a KKBC_ORD em BRL e tente novamente.", sem opção de passar. Arquivo sem a coluna Moeda, ou com moeda em branco, é inválido (decisão do responsável, 07/12/2026: a KKBC_ORD sempre traz a coluna), também sem confirmação manual. `config.moedaPadrao` saiu da tela e é ignorado. A moeda e a Origem fazem parte da assinatura de duplicata.
- **Waste · reimportar em BRL (`waste-reimportar-brl`):** ordem já gravada fora de BRL (importada antes do bloqueio), ou sem moeda quando a Configuração antiga guardava outra moeda padrão, aparece como "a reimportar": aviso no topo do Waste e lista (com cópia) na aba Importar. A prévia do arquivo em BRL diz quantas dessas ordens ele substitui. Importar a KKBC_ORD completa em BRL substitui cada ordem pela mesma chave da importação (ordem, ou ordem e mês), sem duplicar; a ordem sai da lista sozinha.
- **Waste · substituição:** reimportar só parte de uma ordem pede confirmação (`#substOk`) e o registro da importação guarda `moedaConfirmadaBRL` e `substituicaoReduzida`. O fechamento mensal continua congelado por desenho; a tag "fechado com alterações" explica a diferença.
- **Waste · relatório (`waste-relatorio-rvt`):** o líquido do relatório e da tabela por tipo de ordem usa `o.rvt` (RvT = cR − cT), igual ao painel.
- **Produção · modo Dia (`modo-dia-consumidores`):** o total do dia (`lancDia.good`) entra no Plano do mês, nas exportações (`porDia`, `porDiaCatalogo`) e no Gel pelo catálogo do dia. Vai para uma ordem só com uma única ordem aberta; senão fica em "Produção do dia a atribuir". Em branco é ausência.
- **Produção · MB51 (`mb51-estorno-ambiguo`):** estorno (102) com quantidade positiva e sem Cód. D/C vira pendência de conferência e não entra no saldo.
- **Produção · Excel (`excel-scrap-turnos`):** na aba Scrap, scrap não informado fica vazio.
- **Paradas (`paradas-disponibilidade-uniao`):** a disponibilidade usa a união dos intervalos do mesmo equipamento e dia. **MTTR/MTBF (P-02, definição do responsável, 07/12/2026):** cada ocorrência é uma falha (de disponibilidade ou performance, conforme o técnico aponta); `nQ` = soma das ocorrências dos eventos de quebra, MTTR = minutos de quebra ÷ `nQ`, MTBF = tempo operando ÷ `nQ`. Espera e reparo técnicos seguem por apontamento.
- **Gel · valor e perdas (`decisoes-gel-portal`, G-02 e G-04, decisão do responsável, 07/12/2026):** LP sem preço vigente e sem valor do SAP tem valor ausente (não zero); a soma ignora o ausente e, sem nenhum valor, o total mostra "–". Perdas T+B+P de 99% ou mais não geram gel (antes o piso de 0,01 inflava até 100x): fica ausente e avisa.
- **Administração · OEE sem capacidade (`decisoes-gel-portal`, O-05):** sem capacidade publicada o OEE e a meta do período ficam ausentes ("–"), em vez da média ponderada pela produção boa.
- **Gel (`gel-ordem-varios-lotes`):** ordem com vários lotes soma tubos, tamanho e scrap; `porDiaGel.scrapKg` sem `?? 0`.
- **Portal (`ausencia-nao-e-zero-portal-gel`):** período fora da cobertura do Paradas, ou sem dia de Gel, mostra "–".
- **Produção · categorias (`oee-categorias-uniao`, O-03, autorizado pelo responsável em 07/12/2026):** o mesmo minuto não conta em duas categorias. Descontada, Disponibilidade (A) e Performance (P) dividem uma união com prioridade descontada > A > P (dentro da categoria, ordem do dia); a informativa fica à parte. Sem coincidência nada muda; com coincidência avisa "coincide com outra já contada".
- **Não alterado:** W-09 (decisão: legado em USD segue convertido pela cotação, com o aviso "a reimportar"), W-11, G-03 (ramo US$ morto) e I-01 (por desenho).

## VISAO-V1 · Visão V1 por perfil · plataforma 3.2.30 (07/12/2026)

Pedido do responsável (07/12/2026): começar por uma versão enxuta e assertiva. É só filtro de menu e de abas (`VISAO_V1`, modulo/App): nenhuma base, fórmula, permissão ou gravação muda, e as permissões do perfil continuam valendo por cima.
- **Quem vê o quê.** Todos os perfis e quem está sem sessão veem a V1. Só o perfil ADMIN vê a visão completa. O ADMIN alterna com o botão "Ver como V1", no rodapé do menu; a escolha fica só no navegador dele (`vac.visao`).
- **Abas da V1:**
  - Visão da linha: Resultado, Pendências e ações, Reunião diária.
  - Produção: Visão geral, Lançamento, Pendências, Paradas, Resultados, Plano do mês, SQDCP.
  - Paradas: Visão geral, Eventos, Fila técnica, Validação, Pareto, Ações.
  - Equipamentos: Quadro de saúde, Equipamentos, Ordens de serviço.
  - Iniciativas / Ações: Ações, Minha área.
  - Waste: Visão Geral, Comparativos.
  - Linha 360°: Limpeza e organização.
  - Relatórios e formulários: Todos os relatórios, Formulários.
  - Importações: Central de importações.
- **Fora da V1:** Gestão de Gel, Projetos e Saúde dos dados. A Administração aparece na V1 sem sessão (é onde fica o login), no primeiro uso, quando a pasta ainda não tem cadastro (contrato 4), e para quem edita algum assunto do cadastro. Para os demais ela só sai do menu: o endereço continua abrindo (conta própria, troca de senha). Um perfil com `visao: "completa"` no arquivo do cadastro também vê tudo; o perfil fictício dos testes usa.
- **Endereço fora da visão.** Não há redirecionamento: um endereço digitado ou um link interno de um módulo ainda abre a página ou a aba fora da lista. É filtro de menu, não bloqueio. A sessão é lida depois da primeira pintura, e redirecionar tirava o ADMIN da página pedida.
- **Perfis-semente novos:** Supervisor (`SUP`, abre na Visão da linha) e Especialista de automação (`AUTO`, abre em Equipamentos). Eles entram pelo botão "Criar os perfis padrão" em Administração › Perfis; nada muda em cadastro existente.
- **Para a V2:** acrescentar abas em `VISAO_V1`.
- Teste: `testes/plataforma/visao-v1.cjs`.

## MENU-FUNCAO · Menu por função · plataforma 4.0.10 (27/12/2026; em revisão)

Aprovado pelo responsável em 26/12/2026. Operador, Liderança e Supervisor veem no menu e na faixa de abas só o que a função usa. É filtro de menu, não segurança: permissão, base, sessão e gravação não mudam.

| Perfil (código exato) | Visão da linha | Outra página |
|---|---|---|
| `OPER` | Resultado | Produção: Visão geral, Lançamento |
| `LIDER` | Resultado, Pendências e ações, Reunião diária | Produção: Visão geral, Lançamento, Pendências |
| `SUP` | Resultado, Reunião diária | Iniciativas / Ações: Ações |

- **Para mudar:** a lista `MENU_FUNCAO`, ao lado de `VISAO_V1` (modulo/App). A página ou a aba precisa estar na V1.
- **Também aparecem:** a página e a aba abertas agora, a aba que a página abre sozinha, a página inicial da pessoa e a Administração de quem edita o cadastro. Página sem a permissão "Ver" não aparece.
- **O que saiu do menu continua abrindo** por cartão, busca, pendência, link, avatar e endereço. A página aberta entra no menu enquanto a pessoa está nela, com as abas da V1. Com uma aba só, a faixa não aparece.
- **Ver todas as páginas**, no fim do menu, traz a V1 inteira e mantém a página inicial e a página e a aba abertas, mesmo fora da V1. Vale para aquele ID neste navegador (`vac.casca.menuTodas.<ID>`). Se o navegador recusar guardar, vale até recarregar.
- **Não mudam:** quem está sem sessão, ADMIN, perfil com `visao: "completa"` e qualquer outro código, inclusive personalizado (`OPER2`).
- **Página inicial:** `INICIAL_ONDE` (modulo/App) repete os nomes de `VAC_INICIAL_ALVO` (comum/bases). O teste compara os dois.
- Teste: `testes/plataforma/menu-funcao.cjs`.

## TELA-PILOTO · Consulta de todo dia com menos rolagem · plataforma 4.0.11, Produção 3.2.10, Administração 3.1.12 (27/12/2026; em revisão)

Aprovado pelo responsável em 26/12/2026. Só tela: número, unidade, filtro, meta, período, permissão e formato de base não mudam.

- **OEE na primeira tela (Produção › Visão geral).** Em 1366×768 e com o navegador em 125%, OEE, meta e desvio aparecem sem rolar, com a faixa e o cabeçalho da casca. As folgas diminuíram. "Recolher tudo / Expandir tudo" fica na linha do título "Situação do período". Em tela média, a Visão e os filtros ocupam uma linha só. Com o quadro abaixo de 820 px, duas linhas, para não cortar o texto escolhido. Nada foi escondido. Abaixo de 700 px, igual a antes. O cartão de filtros é o mesmo de Paradas e Resultados. O título compacto é só da Visão geral. Estilos em `VGL` (motor/oee).
- **Mês inteiro (Visão da linha › Produção boa por dia).** Até 31 dias, quando os dias não cabem numa linha, o gráfico se divide em linhas de mesma escala, sem rolar para o lado. A unidade ("mil peças") aparece uma vez, no alto. O dia traz o mês só no começo da linha e na virada do mês. Acima de 31 dias o gráfico ainda rola. `MonthBars` (modulo/components/ui).
- **Últimos 7 dias (Reunião diária).** OEE e meta de cada dia, até o dia escolhido, do `porDia` publicado pela Produção; no recorte de turno, do `porDiaTurno`. Sem OEE fica "—", com o motivo: "sem lançamento" só quando a Produção publica `semLancamento`; "lançado pelo total do dia" no recorte de turno de dia lançado por dia; "sem dado publicado" sem linha no resumo (dia futuro, além de 120 dias ou, por turno, de 60). Zero lançado aparece como 0,0%. Não há média. O PDF e a fotografia da reunião não levam esse quadro. `reuOee7` (motor/portal).
- **Pendências e ações.** Sem escolha da pessoa, abre em Minhas; com Minhas vazia, abre em Linha e diz por quê. A escolha vale enquanto a página estiver aberta; recarregar começa de novo. A aba é decidida uma vez por abertura, na primeira leitura terminada, mesmo com erro; depois só a pessoa troca: nem a releitura, nem a página que volta, nem entrar no sistema com a tela aberta (o convite dá lugar à lista da pessoa). Sem pessoa (sem sessão), ou com alguma página em erro, com leitura anterior ou sem resumo, fica em Minhas: não se sabe se está vazia. Pasta sem a base de alguma página também fica em Minhas. `filaAbre` (motor/portal).
- **Um sinal só.** O desvio e a comparação positivos da Visão geral mostravam "++". `U.pp` já traz o sinal: quem o usa não acrescenta outro.
- Teste: `testes/plataforma/tela-piloto.cjs` (28, 30 e 31 dias, um dia só, sem meta e sem dados, em 1366×768, 125%, 1920×1080 e 360 px).
- **Aba repetida (PEND-REPETE, 4.0.21).** A casca repete a aba já na tela (dado novo, entrada de pessoa, pasta que volta): isso não é nova abertura, e a visão fica. Voltar de outro módulo é. Teste `tela-piloto`.

## WASTE-FIX · Correções do painel do Waste · Waste 3.1.5, plataforma 3.2.29 (07/12/2026)

Pedido do responsável (07/12/2026), a partir da revisão de código. Sem base nova.
- **Tabela MUV × target por linha.** Com target cadastrado, a linha Total soma o MUV só das linhas com target. Antes somava todas e comparava com a meta de parte delas. O MUV de todas as linhas fica na nota.
- **Sustaining.** `WASTE-SUS-<linha>` só soma ao target da linha que tem `WASTE-MUV-<linha>` com valor naquele mês. Sem target MUV na linha ele não é usado: a meta do período segue `WASTE-MES` ou a Configuração, e a tela, a nota da meta e a tabela avisam ("Sustaining sem target MUV, não usado").
- **Real vs Teórico.** Custo real − Custo teórico. Com só um dos custos, o outro vale zero, como sempre (ex.: material fora da estrutura). Sem nenhum custo usa o desvio do SAP; sem nada a linha fica fora da soma, como ausência. O card mostra quantas linhas ficaram fora. Efeito preço: o formato antigo (sem Desv. empregado) continua 0 e "aprox."; sem Real vs Teórico é ausência.
- **Semáforo.** Só o MUV tem cor, sempre contra a meta: cards MUV, MUV % e Acumulado no FY (contra o target acumulado do FY; com filtro de linha fica sem cor, porque o acumulado é da área), quadro "De onde vem o desvio" e relatório mensal. Sem meta, sem cor, nos cards e nos gráficos de tendência e de acumulado. Efeito quantidade, Efeito preço e Desv. estrutura mostram o sentido por escrito; dentro de ± 0,01 é "sem efeito".
- **Validações VAL-DOC.** V1 (MUV) e V3 (Efeito preço) são a fórmula do painel aplicada às colunas importadas: aparecem como "fórmula do painel" e não entram no selo. O selo verde "Conferência com o SAP sem divergência" vale só para V2 e V4, que cruzam com colunas do SAP. A checagem "Desvio do SAP diferente do calculado" saiu de Qualidade dos dados, porque era a V2 com tolerância maior e contava a mesma divergência duas vezes.
- **Relatório mensal.** Avisa quando falta cotação do dólar no mês do relatório (VAC-01, CTRP-02). O Excel da ordem aceita efeito preço ausente (fica vazio).
- Testes: `waste-kpi-config` e `waste-validacao-doc`. A referência do `twaste_vg` foi regravada com os mesmos valores; só mudaram 3 legendas.

## EQ-FICHA · Ficha do equipamento em seções · Equipamentos 3.2.0, plataforma 3.2.16 (03/12/2026)

- A ficha abre com o estado de saúde (mesma regra do Quadro de saúde, `saudeEq`), a faixa de indicadores do período (ITP, utilização, parado, paradas, OS e ações) e o que precisa de atenção. Só disposição: nenhuma conta nova, nenhuma base nova.
- Seções em abas com contagem (`App.fsub`): Visão geral, Falhas, Ordens de serviço, Anomalias, TAGs, Ações e Padrões AM/TPM. A lista lateral ganha o ponto de saúde; `saudeEq` recebe o dia e o período já calculados para não consultar "hoje" a cada item.
- Teste: `testes/plataforma/equip-ficha-secoes.cjs`.

## EQ-VIZ · Seletor de visualização e ficha em gaveta · Equipamentos 3.3.0, plataforma 3.2.17 (03/12/2026)

- Desenho combinado (mockup v5): o topo (respostas) e a legenda dos estados valem para todas as visualizações; o seletor (`VIZ`, gravado em `equip.viz`) troca a forma de olhar os mesmos dados; a ficha da máquina abre em gaveta (`gaveta`) com a cascata de tempo, a conta do ITP, as paradas por motivo, as OS e as ações. Só leitura: nenhuma conta nova, nenhuma base ou export novo.
- Entregue: Quadro de saúde e Diagnóstico e regras. Planta (fatia 3) e Linha do tempo (fatia 5) entram pela matriz `docs/ESCOPO-EQUIPAMENTOS.md`, que toda PR de Equipamentos atualiza. Seletor de turno adiado por decisão do responsável (03/12/2026).
- Teste: `testes/plataforma/equip-viz.cjs`.

## EQ-LINHA-TEMPO · Linha do tempo das máquinas · Equipamentos 3.7.0, Produção 3.1.14, Paradas 3.1.0, plataforma 3.2.22 (03/12/2026)

- **Produção (export aditivo; `exportsVersion` continua 1):** `exports.estadosEquipamento` ganha `trechosDias` (3), `trechos` (`dia`, `equipamento`, `estado` prod|parada|bloq|ociosa, `ini`, `fim` em AAAA-MM-DDTHH:MM, `min`, `evento`, `codigo`) e `turnos` (`dia`, `turno`, `ini`, `fim`). Mesma regra dos minutos por estado (dentro do turno produtivo, já decorrido, só dias com lançamento; ausência = null, nunca zero); só leitura da Timeline, nada é recalculado. Export de Produção sem esses campos: o Equipamentos avisa que precisa da Produção 3.1.14.
- **Equipamentos:** visualização `vizTempo` (eixo de horas comum, marca de turno, escolha do dia); clicar numa parada marca o intervalo e soma, por máquina, os minutos bloqueada e ociosa dentro dele. O link primário do Paradas (peça, ficha, gaveta e parada) leva equipamento e período.
- **Paradas:** `#janela=EQUIPAMENTO|DE|ATE|EVENTO` abre a lista de paradas já filtrada e a parada marcada (EVENTO opcional); as chaves antigas (`equipamento=`, `evento=`) continuam.
- Testes: `testes/plataforma/equip-linha-tempo.cjs`, `paradas-janela.cjs`. Cenário da demonstração regenerado (`node scripts/cenario-demo.cjs --gravar`).

## EQ-LIMPEZA · Acessibilidade, ficha enxuta, Pareto em barras e OS com prazos · Equipamentos 3.6.0, plataforma 3.2.22 (03/12/2026)

- Lista de equipamentos e linhas de OS por teclado (`button.eqi`, `button.lk`); abas TAGs e Padrões AM/TPM da ficha só com itens; um botão de OS por tela (a casca monta a barra de comandos lendo os botões da página, então o botão da página sai do DOM quando a ficha tem o seu).
- Falhas: resumo, Pareto por código (com barras) e por catálogo usam o período da página (`spJanela`), no lugar das janelas 7/30/90. O resumo de componentes continua o do Paradas (90 d), rotulado.
- Aba Ordens de serviço: faixa de prazos (abertas, atrasadas, vencem em 7 dias, sem data), cada uma filtra a lista (`App.f.pz`); "há N dias" nas atrasadas. Mesma regra de atraso (`osAtrasadaEm`); só disposição, sem base nova.
- Testes: `testes/plataforma/equip-limpeza.cjs`, `equip-os-prazos.cjs`.

## EQ-PLANTA · Visualização Planta · Linha 360° · Equipamentos 3.5.0, Linha 360° 3.4.1, plataforma 3.2.22 (03/12/2026)

- A planta continua sendo um mapa só, o da Linha 360°. A visualização do Equipamentos (`vizPlanta`, `App.cam` gravado em `equip.cam`) lista cada equipamento com o ponto dele (`Ext.lin`, mesmo export do EQ-QUADRO) e o valor da camada, com os mesmos números do Quadro; equipamento sem ponto vai para o aviso, continua no Quadro e nos totais.
- Link para a Linha 360°: `camada=itp|util|est` e, opcional, `&ponto=ID`. A rota da Linha 360° passou a aceitar os dois juntos (`camada=itp&ponto=ID`); o formato antigo (`camada=...`, `ponto=...` sozinhos) continua valendo. Só navegação: nenhuma base, export ou conta mudou.
- Teste: `testes/plataforma/equip-planta.cjs`.

## KPI-CFG · Cards em destaque configuráveis no Waste · Waste 3.1.1, plataforma 3.2.22 (03/12/2026)

Só disposição: números, fórmulas, relatórios e bases não mudam. Em Números do período, seis cards ficam em destaque (levemente maiores) nesta ordem padrão: Custo teórico, Custo real, Desv. estrutura, Desv. empregado (cartão "Efeito quantidade"), MUV e Desvio Real vs Teórico; os demais ficam em "Mais indicadores". O botão "Configurar cards" permite incluir, retirar e reordenar os destaques. A escolha fica na chave `vac.waste.kpis` (lista de rótulos) e entra no arquivo de preferências da pessoa por `vacPrefs` (chave solta, como o Pareto); sem escolha salva, ou com valor inválido/nomes que não existem mais, vale o padrão. Escolha vazia é respeitada (tudo em "Mais indicadores"). Teste: `waste-kpi-config`.

## KPI-CFG-2 · Resumo do FY, MUV × target por linha e Sustaining · Waste 3.1.2 a 3.1.4, plataformas 3.2.23 a 3.2.25 (03/12/2026)

Do documento de teste "Dashboard Scrap FY27". Sem cadastro novo e sem mudar fórmula. (1) Resumo do acumulado no FY: MUV, target, diferença e % consumido. (2) Tabela MUV × target por linha com o target `WASTE-MUV-<linha>` já cadastrado (total só das linhas com target; ver WASTE-FIX). (3) Sustaining MUV: itens `WASTE-SUS-<linha>` em Metas da área, mesmo formato do MUV; o target do mês passa a ser MUV + Sustaining (decisão do responsável, 03/12/2026; só na linha com target MUV, ver WASTE-FIX) e o real continua comparado como teto de perda. Moeda: só a de exibição global. Comparativo por linha, sem cadastro de áreas. Teste: `waste-kpi-config`.

## EQ-OS · Ordens de serviço com faixa de prazos · Equipamentos 3.4.1, plataforma 3.2.20 (03/12/2026)

- Faixa no topo da aba: abertas, atrasadas, vencem em 7 dias e sem data; cada uma filtra a lista (`App.f.pz`) e os contadores respeitam o filtro de equipamento. A OS atrasada mostra "há N dias". Mesma regra de atraso de antes (`osAtrasadaEm`); só disposição, sem base nova.
- Teste: `testes/plataforma/equip-os-prazos.cjs`.

## EQ-QUADRO · Filtros e agrupamento do Quadro de saúde · Equipamentos 3.4.0, plataforma 3.2.18 (03/12/2026)

- Filtros Todas / Críticas / Atenção / Saudáveis com contagem (`App.fq`) e agrupamento por saúde ou por fluxo da Linha 360° (`App.agr`, `quadroGrupos`). Só reorganiza as peças já calculadas: nenhuma conta nova.
- O fluxo de cada equipamento vem da leitura (somente leitura) do export aditivo dos pontos da Linha 360° (`Ext.lin`, `lerLinha`, `linha360-base.json`; na demonstração, `vacDemo.exports('linha')`). Equipamento em pontos de fluxos diferentes aparece em cada um; sem ponto, em "Sem fluxo na Linha 360°". Sem o export, aviso e quadro por saúde, nunca zero.
- Teste: `testes/plataforma/equip-quadro.cjs`.

## NEWS-01 · Newsletter da linha · administração 3.0.11, plataforma 3.2.14 (03/12/2026)

- Fica em Relatórios e formulários (motor/portal, `newsUi`/`newsDoc`). Só lê exports (Produção, Paradas, Waste, Equipamentos, Iniciativas); não grava base nova nem altera fórmula.
- Períodos: diário (ontem), semanal (segunda a domingo anterior), mensal (mês anterior), mês até hoje e período livre. Comparação com o período anterior de mesmo tamanho.
- OEE reaproveita `oeePer` (mesma conta de `kpisPer`); produção boa é a soma do período. Ausência de dado aparece como "sem dado", nunca como zero.
- Sai pelo `Report` existente: PDF, Excel, texto e Outlook, com comentário salvo.
- Assuntos escolhidos por caixa e seis modelos prontos (`NEWS_MODELOS`); o e-mail do Outlook usa cartões e marcadores (`doc.news` em `vacEmail.deDoc`, Administração 3.0.12, plataforma 3.2.15).
- Teste: `testes/plataforma/newsletter.cjs`.

## EST-EQ · ITP e utilização por equipamento · Produção 3.1.13, Equipamentos 3.1.0, Linha 360° 3.4.0, plataforma 3.2.13 (02/12/2026)

Pedido do responsável (autorização expressa; nenhuma fórmula de OEE, interpretação de turnos nem classificação de paradas muda).

- **Export novo e aditivo da Produção** (`exportsVersion` continua 1): `estadosEquipamento = { dias: 14, itens: [{dia, equipamento, prodMin, paradaMin, bloqMin, ociosaMin, limitouMin}] }`.
  Vem da Timeline Operacional (`Timeline.modelo`), por equipamento (código do cadastro) e dia de produção. Conta só o tempo **dentro dos turnos produtivos** e **já decorrido**, de dias com lançamento
  (dia sem lançamento é ausência, não zero; turno que cruza a meia-noite fica no dia em que começa). `limitouMin` = minutos em que as outras máquinas ficaram bloqueadas ou ociosas durante paradas deste equipamento.
  Erro na Timeline não impede a gravação: o campo sai `null`. Quem lê trata ausência como "sem dados".
- **Definições (validadas pelo responsável):** **ITP** = produzindo ÷ (produzindo + parada); **Utilização** = produzindo ÷ tempo total (bloqueada e ociosa dentro do total, fora do ITP).
  Ociosa por "sem ordem" não conta como perda da máquina; bloqueada e ociosa são perda de fora. **Gargalo** = menor ITP entre os equipamentos com tempo ativo (produzindo + parada) ≥ 50% do total, pelo dia inteiro.
  **Mais limitante** = maior `limitouMin` somado. **Perdendo tempo por espera** = ITP ≥ 92% e utilização < 90%. **Saúde:** crítica com ITP < 85%; atenção com ITP < 92%, OS ou ação atrasada, ou 5 paradas ou mais no período.
  Ponto da Linha 360° com vários equipamentos: soma os minutos e só então divide (nunca média simples de taxas).
- **Leitores:** Equipamentos (aba **Quadro de saúde**, inicial) e Linha 360° (camadas **ITP**, **Utilização** e **Estado**, cartão ao clicar no ponto, `#camada=itp|util|est`). Só leitura dos exports; Equipamentos passou a ler `oee-vacutainer-base.json`.
- Testes: `testes/ttimeline.js` (EST-EQ), `testes/plataforma/linha-estados.cjs`, `testes/plataforma/equip-saude.cjs`.

## CIL-01 · Limpeza e organização em 3 níveis · Linha 360° 3.1.0, plataforma 3.2.4 (02/12/2026); 3.3.0, plataforma 3.2.9 (02/12/2026)

Pedido do responsável (autorização expressa para o bloco aditivo novo; fórmulas, OEE, classificação de paradas e estruturas existentes não mudam).
Checklist de limpeza e organização do 3º turno pelo método TPM (Manutenção Autônoma, CIL) + GMP, na Linha 360° (aba `cil`, "Limpeza e organização").

- **Conteúdo:** semeado de `docs/checklist-3-niveis/itens.json` (fonte única do conteúdo; o motor guarda uma cópia como semente). Até a Linha 360° 3.2.0:
  semente v1.0, 41 itens em 7 categorias (N1 = 19 itens / 125 min, N2 = 32 / 240 min, N3 = 41 / 420 min). **Desde a Linha 360° 3.3.0 (plataforma 3.2.9):
  semente v1.3**, 91 atividades em 8 categorias (SEG, LIM, INS, LUB, CL, **QUA**, GMP, REG) e 9 parâmetros de Center Line; soma das durações
  N1 = 42 atividades / 375 min, N2 = 65 / 595 min, N3 = 91 / 1130 min (ver "Tempo pela equipe" abaixo). **Cumulativo:** o Nível 2 inclui os itens do 1 e o Nível 3 os do 2; cada item
  guarda o nível mínimo. O previsto de cada nível (soma das durações) é a soma do
  catálogo **ativo** (semente editada + itens criados; desativados ficam de fora). As faixas do Center Line nascem em branco
  (nada é inventado; a Manutenção preenche nominal, mín. e máx.).
- **Itens criados (Linha 360° 3.2.0, plataforma 3.2.7, 02/12/2026; autorizado pelo responsável):** "+ Novo item" na aba cria um item com
  categoria (uma das 7), atividade (`o`), como fazer, critério, responsável, tempo previsto (min, inteiro 0–600), nível mínimo (1/2/3) e GMP.
  Código `<CAT>-101`, `-102`… (a semente usa 2 dígitos, então não colide), sempre maior que todos os já dados na categoria e que `cil.seq`:
  nunca é reaproveitado, nem depois de desativar. Item criado leva `criado: true` e o selo "criado aqui" (tela, folha A4; coluna Origem no CSV);
  pode ser editado (a categoria e o código não mudam) e desativado, **nunca apagado**. Criação, edição e desativação entram em `cil.historico`
  (`tipo: 'novo'|'item'`, `mudou: {campo: [de, para]}`, `porId`/`por`, `em`).
- **Instantâneo da execução:** ao concluir ou cancelar, a execução grava `catalogo` (itens do nível naquele momento: `id, cat, o, como, crit, resp,
  min, nivel, gmp, criado?`) e `previstoMin`. Concluída ou cancelada, ela é mostrada, impressa, exportada e resumida por esse catálogo: mudar,
  desativar ou criar itens depois não muda o previsto nem os itens dela. Em andamento (ou reaberta), segue o catálogo atual. Execuções concluídas
  na 3.2.6, sem `catalogo`, continuam pelo catálogo atual.
- **Base:** bloco aditivo `cil` em `linha360-base.json` (`schemaVersion` continua 1; o bloco só nasce na 1ª operação, como `formularios`, então abrir ou
  conectar não muda uma base): `cil.itens` (só os itens editados, por cima da semente: `min`, `crit`, `nivel`, `ativo`, `atualizadoEm/PorId/Por`),
  `cil.centerline` (`unidade`, `nominal`, `min`, `max`, `ativo`), `cil.execucoes`, `cil.historico` (criação e edição do catálogo: `{id, em, porId, por, tipo, alvo,
  mudou:{campo:[de, para]}}`) e `cil.seq` (maior número dado por categoria aos itens criados; só cresce). `cil.itens` também guarda os itens criados
  (`chave`, `criado: true`, `cat`, `o`, `como`, `crit`, `resp`, `min`, `nivel`, `gmp`, `ativo`, `criadoEm/PorId/Por`). O catálogo não tem vigência (não é cadastro com data do fato), mas toda edição fica no histórico e na auditoria da base.
- **Operação** `{k:'cil', t:'item'|'novo'|'cl'|'exec', it, h?}`: idempotente e reaplicada sobre a base mais nova (mescla pelo `id`; em `exec`, `itens` e `cl`
  mesclam item a item, então duas estações avaliando itens diferentes não se apagam); `h` entra uma vez por `id`. Nada se apaga: cancelar é situação.
  `novo` leva uma `chave` única e **não** leva o código: o código é dado na aplicação, sobre a base em que a fila é reaplicada (a mais nova ao gravar),
  então duas estações que criam ao mesmo tempo ficam com `-101` e `-102`; reaplicar a mesma chave não cria outro. `item` com `chave` acha o item
  criado pela chave (a edição feita antes de gravar acerta o código definitivo).
- **Execução:** `{id, nivel, dia, turno, ponto, posto, inicio, fim, itens:{<item>:{v:'ok'|'nok'|'na', obs, os}}, cl:{<parâmetro>:{valor, nominal, min, max,
  un, fora}}, executorId, executor, verificadorId, verificador, anomalias, status:'aberta'|'concluida'|'cancelada', criado…/concluida…/cancelada…}`.
  `dia` é a **data de início do turno**: `turnoEm(início, turno)` usa os turnos vigentes do cadastro (`vacTurnosEm`, fim em 24 h+, ex.: 23:00–30:00), como a
  sessão e o Lançamento da Produção; o 3º turno de 02/12 que termina às 06:00 de 03/12 fica em 02/12. `turnoAgora()` (Checklists) não mudou.
  Concluir exige todos os itens do nível avaliados, observação em todo NOK, início e fim (fim depois do início), executor e verificador GMP **pelo ID do
  cadastro** (contrato 8: nome digitado ambíguo ou não cadastrado fica sem ID e não conclui) e verificador diferente do executor. O Center Line marca
  `fora` só quando mín. e máx. são números e o valor medido também; a faixa usada fica gravada na execução. % OK = OK ÷ (OK + NOK); NA fica de fora.
- **Anomalia/OS:** item NOK mostra "Abrir anomalia/OS em Equipamentos", pelo caminho que já existia (`#novaOS=` de Equipamentos, tipo `anomalia`, origem
  `linha360` com `ref` `cil|<execução>|<item>` e o equipamento do ponto escolhido); a Linha 360° só guarda o número informado (`os`).
- **Folha A4 e arquivos:** a mesma folha dos Formulários (`.fm-pg`, `fmCabecalho`, `#fmPrint`, `@page fmA4`, função comum `imprimirFolhas`): A4 retrato,
  cabeçalho com marca, título, código e "Página x / N" em todas, rodapé "Página x de N", dados na 1ª e "Continuação do registro" nas seguintes, seções
  por categoria, Center Line, legenda OK / NOK / NA e o quadro A Execução · B Anomalias · C Liberação GMP. Em branco (nível escolhido, para caneta) ou
  preenchida; paginação pela altura medida de cada bloco (item nunca é cortado). "Salvar como PDF" na janela de impressão. JSON da execução
  (`schema: 'vac-linha360-cil-execucao'`, salvar e abrir, com validação; abrir grava pela operação normal) e CSV (itens e Center Line da execução, e
  o histórico).
- **Exports (aditivo, `exportsVersion` 1):** `cil: {codigoParada:'203 CIL', nota, niveis:[{nivel, nome, gatilho, previstoMin, ultima:{id, nivel, dia,
  turno, executorId, verificadorId}|null, tempoRealMin, pctOk, nok, clFora, vencido}], catalogo:{ativos, criados, criadosAtivos, desativados},
  concluidas, emAndamento, tempoRealMin}` (`previstoMin` = soma do catálogo ativo) e a pendência **sev 2**
  `cilVencido` por nível com o gatilho vencido (N1 sem execução hoje nem ontem; N2 há mais de 7 dias; N3 há mais de 31 dias; uma execução de nível maior
  cumpre os menores). Sem o bloco `cil` na base, nada disso aparece. O tempo real executado é **só informação**: a parada continua lançada e classificada
  como 203 CIL no Paradas; a casca e a Linha 360° não recalculam OEE.
- **Permissões (VAC_PODE_MAPA.linha):** lançar = nova execução, avaliar, salvar, concluir, cancelar e abrir JSON; fechar = reabrir uma execução concluída;
  configurar = salvar o catálogo e o Center Line, criar e editar item ("+ Novo item", Editar). As funções que gravam recusam sem a permissão.
- **Limites:** `docs/checklist-3-niveis/itens.json` continua sendo só a semente (itens criados ficam na base, não no arquivo); não se criam categorias
  nem parâmetros de Center Line; item da semente edita só tempo, critério, nível mínimo e ativo; a execução não gera
  a parada 203 CIL no Paradas (lançamento continua lá); a OS nasce em Equipamentos só depois da confirmação da pessoa.
- **Planejamento, qualidade e validades (Linha 360° 3.3.0, plataforma 3.2.9, 02/12/2026; autorizado pelo responsável; fases 1, 2, 3, 5 e parte da 4 de
  `docs/checklist-3-niveis/ESPECIFICACAO-PLATAFORMA.md`):**
  - **Campos por atividade** (semente e itens criados): `equip` (texto da semente), `sub`, `area`, `equipCod` (vínculo opcional), `freq` (dias) e `freqTxt`,
    `diaSemana` (0 = domingo … 6 = sábado), `evento` (`'troca'` = troca de catálogo/setup), `criticidade` e `efetividade` (1–3), `pessoas`,
    `req {bloqueio[], ferramentas[], autorizacao[]}`, `parada`, `essencial`, `est[]` (campos estimados, mostrados com "~"; o campo editado deixa de ser
    estimativa), `origem`, `gatilho`. Item criado antes da 3.3.0 recebe padrão na leitura (frequência pelo nível, criticidade/efetividade 2, 1 pessoa,
    marcados como estimativa). "Editar" vale para todos os itens: o criado edita tudo menos a categoria; o da semente mantém o texto do itens.json
    (o que, como fazer, categoria, responsável) e ajusta tempo, critério, nível, GMP, ativo, equipamento e os campos de planejamento.
  - **Tempo pela equipe:** tempo do nível = esforço (min × pessoas) ÷ equipe, nunca menor que a atividade mais longa (`cilTempoEq`). Equipe de
    referência 3 (`equipeReferencia`); seletor 1–4 em "Tempos e equipe". Com a semente v1.3 e 3 pessoas: N1 ≈ 2h05, N2 ≈ 3h18, N3 ≈ 7h28; com 2 pessoas
    o N3 (≈ 11h13) passa da janela. Janelas: N1 120–180, N2 210–270, N3 360–450 min ("cabe com folga" abaixo, "acima da janela" acima). Tabela de tempo
    por equipamento: todo dia, itens semanais por semana (min × 7 ÷ freq), troca de catálogo (cada ocorrência) e total por semana; durações sem multiplicar
    por pessoas. A execução guarda `equipe` e, ao concluir/cancelar, `tempoEquipeMin`; `previstoMin` continua a soma das durações.
  - **Plano do dia** (`cilPlanejar`, regra do protótipo `docs/checklist-3-niveis/modelo.html`): entradas data (início do turno, por `turnoEm`), turno,
    tempo disponível, pessoas, "hoje tem troca de catálogo" (marcado pela troca que a Produção registrou no dia, CIL-TROCA; a pessoa pode marcar ou desmarcar) e "incluir em dia". Essenciais entram sempre.
    As demais entram se vencidas: atraso = dias desde a última ÷ frequência (máximo 3; nunca registrada = 3); dia fixo vence no dia ou depois de 7 dias;
    evento `troca` vence na troca ou no dia fixo. Pontuação = 0,40 × atraso/3 + 0,30 × criticidade/3 + 0,30 × efetividade/3 (`CIL_PESOS`); ordem
    decrescente (empate: menor esforço); cabe se pessoas ≤ equipe, duração ≤ tempo e esforço ≤ capacidade restante (tempo × pessoas). Mostra o que
    fica para depois e o motivo (pessoas, tempo, capacidade).
  - **Histórico por atividade:** `cil.feitos` (`{id: '<item>|<dia>|<turno>', item, dia, turno, feito, porId, por, em}`; marcar "Feito" no plano;
    desmarcar grava `feito: false`) + itens OK de execuções não canceladas (pela `dia` da execução). A última data ≤ data do plano define o vencimento.
  - **Desafios de qualidade (QUA):** na execução, Aprovado / Reprovado / NA (`v` ok/nok/na), `valor` medido, `peca` (peça-desafio, texto livre; ainda
    não definida), `tempo` gasto (aviso acima de 10 min, `CIL_DESAFIO_MAX`) e verificador (`verId`/`ver` pelo ID; vazio = o verificador GMP da execução),
    sempre diferente do executor. Reprovado exige a observação, mostra "parar a linha e acionar a Qualidade" e o atalho de anomalia/OS em Equipamentos.
  - **Validades** (`cil.validades`: `{id, componente, local, inicio, validade, obs, ativo, criado…, baixada…, substituidaPor}`): vencida, "vence em
    breve" (até `CIL_VAL_AVISO_DIAS` = 2 dias, só na tela), troca (a anterior é baixada) e baixa; nada se apaga. **Autoclave** (`cil.autoclave`:
    `{id, data, ciclo, carga, indicador: 'aprovado'|'reprovado', executorId, executor, validade, obs}`).
  - **Operações** `{k:'cil', t:'feito'|'val'|'auto', it}`: idempotentes, mesclam pelo `id`; o array nasce na 1ª operação do tipo. Permissão: lançar
    (`[data-cilfeito]`, `#cilValSalvar`, `#cilAutoSalvar`, `[data-cilvaltr]`, `[data-cilvalbx]`); editar item continua em configurar.
  - **Vínculo com o cadastro (fase 4, parcial):** só leitura de `vacCad().equipamentos`. `equipCod` (seletor "Equipamento do cadastro", gravado na base
    da Linha 360°) vale; sem ele, correspondência pelo nome normalizado (sub, equip e os apelidos do glossário/hierarquia da semente) igual a código, nome
    ou apelido do cadastro; ambíguo ou sem correspondência fica no texto original. Nada é criado nem gravado no cadastro. A leitura da troca de catálogo da
    Produção não foi implementada.
  - **Exports (aditivo, `exportsVersion` continua 1):** por nível `tempoEquipeMin`, `janelaMin`, `janelaMax`; `equipeReferencia`; `desafios {aprovados,
    reprovados, semOS[], ultimosReprovados[]}`; `validades {ativas, vencidas, vencendo, vencidasLista[]}`; `autoclave {ciclos, reprovados, ultimo, vencida}`.
    Pendências **sev 2**: `cilValidadeVencida` (por validade ativa vencida), `cilAutoclaveVencida` (último ciclo com validade vencida) e
    `cilDesafioReprovado` (reprovado em execução concluída sem número de anomalia/OS). Nada de parada 203 lançada nem OEE recalculado.
  - **Arquivos:** folha A4 do Plano do dia e de Validades e autoclave (mesmo cabeçalho, paginação medida e `imprimirFolhas`), folha da execução com os
    campos do desafio; JSON `vac-linha360-cil-plano` e `vac-linha360-cil-validades` (só exportação); CSV do plano, das validades/autoclave e da
    execução (colunas Equipamento, Pessoas, Peça-desafio, Tempo gasto, Verificador do desafio antes de Origem); JSON da execução leva os campos do desafio e a equipe.
- **Teste:** `testes/plataforma/limpeza-3-niveis.cjs`, `testes/plataforma/limpeza-itens-novos.cjs` (itens criados), `testes/plataforma/limpeza-plano-dia.cjs`
  (semente v1.3, tempo pela equipe, Plano do dia, histórico, vínculo com o cadastro) e `testes/plataforma/limpeza-qualidade.cjs` (desafios, validades, autoclave, exports).

## IMP-CEL · 07 Importação via celular · plataforma 3.2.40, Linha 0.13 (07/12/2026)

- **Celular (Linha › Enviar para a plataforma):** um QR (ou arquivo) com os turnos fechados e atendimentos ainda não enviados; marca como enviado só no "A plataforma leu tudo".
- **Plataforma (Importações › 07):** leitura para a caixa de entrada (`vacCelCaixa`, sem gravar base); a Produção grava os turnos (`CelImp.caixa`, endereço `caixa=celular`) e Equipamentos cria as OS (`EqImp.caixa`). Contrato 1: cada página grava só a sua base.
- **Não estou na lista:** `MT_APP.todos` manda todos os usuários ao app quando a lista da área é menor; o app grava o ID escolhido.
- Teste: `imp-celular`.

## MAN-PEND · pendências, situação em 3 opções, pontos a corrigir e troca de peça · plataforma 3.2.47, Manutenção 0.9, Linha 0.18 (08/12/2026)

- **Situação:** ⏳ Pendente (a OS continua aberta; motivo: aguardando peça, parada, terceiro ou outro), ✅ Concluída sem pendência, ✅ Concluída com pendência (pede o ponto a corrigir). Campos aditivos no pacote `manutencao` v1: `comPend`, `motivoPend`, `pontos[{id,eq,tipo,desc}]`, `pecasT[{cod,desc,qtd}]`. `pecas` (texto) continua sendo gerado a partir de `pecasT`.
- **Pendências (Início):** atendimentos pendentes (Retomar) e pontos ainda não atendidos (Abrir cria um atendimento novo já preenchido e baixa o ponto), com "há N dias".
- **Troca de peça:** linhas de código, descrição e quantidade; 📷 Ler lê QR (jsQR do Linha, `window.VAC_LINHA_JSQR`, Android e iPhone) e código de barras (`BarcodeDetector`, só Chrome/Android); sem leitor ou sem câmera, avisa e a pessoa digita. Não há leitura de letras (OCR).
- **Plataforma (autorizado pelo responsável, 08/12/2026):** Equipamentos › Importar do celular cria, para cada ponto, uma OS aberta ligada à de origem (`origem.ref = celular:<atendimento>:p<ponto>`, `origem.dados.osOrigem`); reabrir o mesmo arquivo não duplica. Importações › 07 abre **vários arquivos** de uma vez. Não muda fórmula nem base: só OS novas pelo caminho de gravação de Equipamentos.
- **Limite:** atendimento já importado que muda de situação (pendente → concluído) e é reenviado **não atualiza** a OS que já existe; só os pontos novos viram OS. Voz e câmera foram testadas só com simuladores.
- Testes: `man-pendencias`, `man-pontos`, `man-resumo`, `man-celular`, `man-fotos`, `imp-celular`.

## MT-APAGAR · apagar turno no celular e aviso de verificação na plataforma · plataforma 3.2.46, Operação 1.4, Linha 0.17 (08/12/2026)

- **Operação:** ⋮ em cada turno (Histórico e Último turno) e, segurando o dedo, a mesma folha (Abrir/Prévia do relatório, Reabrir, Apagar). Confirmação com o resumo do turno e **Desfazer** por 8 s. Turno aberto: **Descartar este turno**. **Reabrir** vale para qualquer dia.
- **Depois do envio:** o Linha marca `enviadoEm`. Turno enviado e **apagado** entra em `mt.alteracoes` (`tipo:'apagado'`); turno enviado e **reaberto** ganha `alteradoEm`, mostra "alterado após envio" e volta à lista do Enviar; o pacote `meu-turno` leva `alt` e o `linha-plataforma` leva `alteracoes` (campos aditivos).
- **Plataforma:** Importações › 07 mostra **Verificar manualmente** (turno apagado ou corrigido no celular) com **Já conferi**. É só aviso: não apaga nem altera base nenhuma (a gravação continua sendo da Produção, com a prévia de sempre). Dados em `vacCelCaixa` (`avisos`, `visto`).
- **iPhone:** data do Histórico com fonte menor só dentro de `@supports (-webkit-touch-callout:none)`.
- Teste: `mt-apagar`.

## MAN-TIPOS · tipo e condição do atendimento, tela Enviar única, apagar · plataforma 3.2.45, Manutenção 0.8 (08/12/2026)

- **Classificação:** `tipo` (emergencia, corretiva, preventiva, melhoria; planejado = tudo menos emergência) e `cond` (linha, equip, roda; `parou` = linha parada). Atendimento antigo com `parou=true` vale linha parada. Campos aditivos no pacote `manutencao` v1 (`tipo`, `cond`).
- **Enviar:** uma tela só (`abrirEnviar`): WhatsApp · PDF + texto, só texto, Enviar para a plataforma, PDF. Texto por tipo (padrão com mais de um tipo, tabela TIPO | QTD | MIN), por horário, ou um tipo por vez. Saíram os botões Relatório e Baixar PDF.
- **Plataforma (autorizado pelo responsável, 08/12/2026):** Equipamentos › Importar do celular mapeia o tipo da OS (`celTipoOS`: preventiva, melhoria, corretiva; emergência = corretiva) e a prioridade (`celPrio`: linha parada > equipamento parado > rodando). Não muda fórmula nem base.
- **Apagar:** ⋮ ou segurar o dedo (`pressLongo`) abre a folha; confirmação; Desfazer 8 s (devolve as fotos); aviso de já enviado. iPhone: data e hora com fonte menor só em `@supports (-webkit-touch-callout:none)`.
- Testes: `man-resumo`, `man-tipos`, `man-celular`, `man-fotos`, `os-celular`.

## MAN-RESUMO · resumo para o WhatsApp, PDF de vários atendimentos e voz · plataforma 3.2.44, Manutenção 0.7 (08/12/2026)

- **Resumo:** seleção na lista de atendimentos (um, vários ou todos) e texto-macro editável (tabela de tempo, falhas, `Tec:`, totais), em formato Resumo ou Completo. Atendimento sem fim fica fora do total.
- **Envio:** PDF consolidado (resumo + um atendimento por página, com fotos) compartilhado com o texto, só texto, ou só PDF. `gerarPdfLista`, `txtResumo`.
- **Voz:** 🎤 nos campos de texto longo, quando o navegador tem reconhecimento de voz.
- Não muda o pacote `manutencao`, o QR, a OS nem qualquer cálculo. Teste: `man-resumo`.

## APP-CEL-12 · PDF, jornada 5x2, categorias e WhatsApp · plataforma 3.2.43, Operação 1.3 (07/12/2026)

- **PDF:** gerado no app (A4, foto do quadro), salvo no celular e entregue ao compartilhar (Web Share com arquivo); "WhatsApp · PDF + texto" manda o PDF com a mensagem. Sem compartilhar de arquivos, só salva. Sem impressão no caminho normal.
- **Jornada 5x2:** `MT_APP.cfg` manda `turnosVig` (vigências de turno com início depois de hoje); o celular aplica a mais recente cuja data chegou (`aplicaVig`). A vigência gravada no cadastro não muda. Turno lançado guarda `tSnap`.
- **Categoria da parada:** `MT_APP.catPar` (categoria do cadastro, senão a família do número).
- **WhatsApp:** 🟢/🔴 dentro das tabelas (sem OK/!!); linha "Plano x meta" depois do OEE do turno.
- Testes: `app-cel-pdf`, `app-cel-vigencia`, `testes/celular/meu-turno.cjs`.

## APP-CEL-11 · app do celular: hora a hora, paradas, meta de OEE e WhatsApp · plataforma 3.2.39, Operação 1.1 (07/12/2026)

- **Hora a hora (Opção A):** lista compacta; Próx./Enter grava a hora e vai para a próxima hora vazia, sem fechar o teclado; tocar em outra hora também grava. A parada fica no ⏱ da linha.
- **Parada:** primeiro a categoria do cadastro (`motivosCat` no cadastro do celular), depois os tipos dela. Sem categoria, a lista de sempre.
- **Meta de OEE por catálogo:** `MT_APP.metaCat` segue o `resolveTarget` da Produção (catálogo + ponto de OEE › catálogo › família + ponto › família › ponto › linha; só metas da linha ou sem linha). Sem fórmula nova.
- **WhatsApp:** `waGrade` monta as tabelas: até 25 colunas, " | " entre colunas, dentro das crases só ASCII e as bolinhas 🟢/🔴 na última coluna (3.2.43; o OK e o !! saíram), linha vazia antes e depois.
- Testes: `app-cel-enter`, `app-cel-meta-oee`, `mt-celular`, `app-cel-oee`, `app-cel-whats`, `testes/celular/meu-turno.cjs`.

## CIL-02 · Plano do dia por pessoa e organizado por grupo · Linha 360° 3.5.0, plataforma 3.2.38 (07/12/2026)

Pedido do responsável: gerar um checklist para cada pessoa do turno (3 pessoas = 3 listas; com uma 4ª, divide entre as 4) e organizar por categoria, equipamento ou grupo de equipamentos.
- **Onde:** Linha 360° › Limpeza e organização › Plano do dia. Campos novos: **Organizar por** (Pontuação, Categoria, Equipamento, Grupo de equipamentos) e **Um checklist por pessoa**. As pessoas são as "Pessoas disponíveis" do plano.
- **Só apresentação:** quem entra no plano (`cilPlanejar`: essenciais, vencimento, pontuação, tempo e capacidade) não muda. Nada novo é gravado na base; o "Feito" continua por atividade, dia e turno.
- **Divisão (`cilDividir`):** atividade de 2+ pessoas vai para as pessoas menos carregadas (cada uma conta a duração inteira). As de 1 pessoa vão em blocos do mesmo grupo (menos deslocamento), de até meia parte justa (esforço ÷ pessoas ÷ 2), para quem tem menos carga; depois um acerto passa atividades da lista mais pesada para a mais leve enquanto a diferença cai, preferindo manter o grupo junto. Com a semente v1.3, 240 min e 3 pessoas: 240 / 240 / 240 min; com 4: 180 cada.
- **Grupo de equipamentos (`cilGrupoEq`):** `area` da atividade; senão a área da `hierarquia` da semente que lista o equipamento (KALLFASS › PACKOUT); senão o próprio equipamento. Categoria segue a ordem da semente; GERAL vem primeiro.
- **Quem faz:** cada lista escolhe a pessoa pelo ID do cadastro (contrato 8); sem escolha, "Pessoa k". Fica só no plano aberto, na folha, no CSV e no JSON.
- **Arquivos:** folha A4 por pessoa ("Checklist k de N", quem faz, tempo estimado, início/fim/assinatura, seções por grupo); CSV com Categoria, Grupo de equipamentos e, dividido, Checklist e Quem faz (ID e nome); JSON com `organizar` e `porPessoa` (`checklist`, `pessoaId`, `pessoa`, `tempoMin`, `atividades`).
- **Teste:** `testes/plataforma/limpeza-por-pessoa.cjs`.

## CIL-03 · Rotina por período: o checklist do dia traz só o que vence · Linha 360° 3.8.0, plataforma 3.2.106 (17/12/2026)

Pedido do responsável: cadastrar cada atividade uma vez, só com a frequência (diária, semanal, mensal, a cada X dias, "2× por semana"), e a folha do dia sair só com o que vence hoje, sem 50 atividades para a equipe procurar.
- **Cadastro:** campos `vezes` (1–31) e `periodo` (`dia`, `semana`, `mes`, `dias`) em cada atividade; `freq` (dias) continua derivada (`cilFreq`). Semente v1.4 (`docs/checklist-3-niveis/itens.json`): 42 diárias, 38 semanais, 9 mensais, 1 a cada N dias, LUR-02 2× por semana. Formulário e lista (agrupar por frequência), CSV com colunas Vezes e Por. Atividade com dia fixo ou gatilho de troca não entra na cota.
- **Dias úteis:** turnos do dia (`vacTurnosEm`) e calendário do cadastro (sem produção / dia extra); sem calendário, segunda a sexta. Semana vai de segunda a domingo; mês é o calendário.
- **Cota (`cilCota`):** determinística e sem estado novo. Cada atividade tem dia-alvo dentro do período (nivelado por esforço, espaçado em ⌊dias úteis ÷ vezes⌋). Quando faltam tantas execuções quanto dias úteis restantes, vira obrigatória no dia (`forca`) e passa por cima só da checagem de capacidade.
- **Estável no dia:** a cota parte do estado do início do dia (histórico só até ontem); "Feito" hoje é marca por cima. Marcar Feito não faz item entrar nem sair da lista, então a folha impressa de manhã vale o dia todo (teste na seção 8 de `limpeza-cota`).
- **Atrasada:** período anterior não cumprido, com histórico antes dele e nada feito no período atual. Vem primeiro no dia seguinte e o histórico registra "não cumprida no prazo". Atividade nunca feita não vira atrasada (evita enxurrada no primeiro uso).
- **Plano e folha:** resumo "n a vencer hoje · m atrasadas · k ficam para depois" na tela e no cabeçalho A4; o motivo diz "alvo de hoje (faltam N na semana/mês)", "alvo em dd/mm" ou "cota do período cumprida". O nível (N1/N2/N3) segue como filtro de visão, não decide a folha.
- **Agenda:** nova sub-aba com a semana ou o mês por dia útil (`cilAgenda`).
- **Cumprimento:** `cilCumprimento` fecha 4 semanas e 3 meses; exports `atrasadas` e `cumprimento`; pendência sev 2 `cilAtrasada`.
- **`cilVencemHoje(ref, D)`:** lista do que vence em `ref`, sem corte por tempo ou pessoas, na ordem do plano. Usada pelos Formulários A4 (abaixo); os Checklists do ponto ainda não a usam.
- **Selo "ficou de ontem" (21/12/2026):** no Plano do dia, a atividade por cota que era alvo do dia útil anterior (`cilCota` refeita para esse dia, só com o histórico até lá), não tem "Feito" nem OK nesse dia e ainda tem cota a cumprir ganha o selo. Não aparece em atrasada nem em feita hoje. Só informativo: cota, ordem, capacidade e regra de "atrasada" não mudam (`cilFicouOntem`).
- **Autoclave reprovada (21/12/2026):** se o último ciclo está `reprovado`, o export traz `autoclave.reprovada` e a pendência sev 2 `cilAutoclaveReprovada` ("Autoclave reprovada"), no mesmo lugar da vencida. Um ciclo aprovado posterior a remove. Sev 2, como a vencida e o desafio reprovado.
- **Não muda:** OEE, paradas, fórmulas e cadastros. Bloco aditivo `cil` da base: itens antigos sem `periodo` são lidos pela `freq` (`cilDef`); nada é apagado.
- **Testes:** `testes/plataforma/limpeza-selo-reprovada.cjs`, `testes/plataforma/limpeza-cota.cjs` (e ajustes em `limpeza-plano-dia.cjs`).

## MENU-REC · Menu lateral recolhível · plataforma 3.2.62 (11/12/2026)

- **Onde:** casca (`modulo/App`, `css/style`). Botão redondo na borda do menu (desktop, > 760 px): recolhe para 64 px só com ícones (nome no `title`), o conteúdo acompanha; selo de ações da Iniciativas vira distintivo no ícone.
- **Estado:** por pessoa, `localStorage` `vac.casca.menuRecolhido` ("1" recolhido, "0" expandido; padrão expandido). Chave própria, separada de `vac.sidebarCollapsed` das páginas avulsas dos módulos. No celular o menu continua o de sempre.
- **Só layout:** nada de número, filtro, rota ou permissão muda. Teste: `testes/plataforma/menu-recolhivel.cjs`.

## CIL-05 · Impressão do plano e lista de itens em CSV · plataforma 3.2.61, Linha 360° 3.6.0 (11/12/2026)

Pedido do responsável: escolher se o plano sai num papel só ou em papéis separados por pessoa; baixar os 91 itens e enviar atualizações ou itens novos.
- **Impressão (Plano do dia):** seletor **Impressão** ao lado de Imprimir / PDF: "Tudo no mesmo papel" ou "Um papel por pessoa (N)" (N = Pessoas disponíveis). Só decide a folha; a tela e a divisão (`cilDividir`) seguem como antes. Sem escolha, segue o campo "Ver na tela um checklist por pessoa". JSON e CSV não mudam.
- **Baixar lista de itens (CSV):** `cilCatalogoCsv`, todos os itens (ativos e desativados), `;`, BOM, colunas do catálogo (Código, Categoria, O que fazer, Como fazer, Critério, Responsável, Tempo, Nível, GMP, Ativo, Equipamento, Sub, Área, Código no cadastro, Frequência, Dia fixo, Evento, Criticidade, Efetividade, Pessoas, Bloqueio/Ferramentas/Autorização separados por `|`, Parada, Essencial, Origem).
- **Enviar atualização (CSV):** `cilCatalogoLer` (prévia, não grava) e `cilCatalogoAplicar`. Código existente atualiza; sem código (ou código que não existe) cria item novo, com o código da categoria (<CAT>-101…). Coluna ausente não muda nada. Usa `cilEditarItem` e `cilCriarItem`: mesmas validações, histórico de → para e permissão **configurar**. Nunca apaga: desative com Ativo = não.
- **Regras:** item da semente só muda tempo, critério, nível, GMP, ativo e planejamento (o texto vem do `itens.json`; mudança de texto aparece como ignorada). Atividade repetida na mesma categoria, categoria inexistente e número inválido viram erro e ficam de fora; as demais linhas aplicam.
- **Teste:** `testes/plataforma/limpeza-catalogo-csv.cjs`.

## ROT-01 · Rotinas do dia na plataforma · Equipamentos 3.8.0, plataforma 3.2.66 (11/12/2026)

Pedido do responsável: a rotina do técnico (app Manutenção 2.7.0) chega à plataforma. Autorizado o bloco aditivo `rotinas` na base de Equipamentos.
- **Caminho:** celular › Dados e envio › Enviar para a plataforma (pacote `linha-plataforma` com `rt`, ou `a:'rotina'` sozinho) → Importações › 07 (caixa, tipo `rt`, contada à parte) → Equipamentos › caixa › **Gravar** (uma) ou **Gravar todas**.
- **Base:** `rotinas[]` em `equipamentos-base.json` (`id`, `d`, `tec`, `tecId`, `fechada`, `l[]` com `eq`, `eqn`, `tipo`, `min`, `atId`, `tot`, `gravadaEm`, `gravadaPor`). Bloco aditivo: `schemaVersion` continua 1; a chave só nasce na primeira rotina gravada (abrir e gravar sem rotina não muda o arquivo). Operação `rot` = upsert por `id` (regravar troca, não duplica; reaplicação da fila é idempotente). Linha sem minutos é descartada; rotina sem nenhuma linha com tempo é recusada.
- **Aba Rotinas do dia:** período (padrão 7 dias) e técnico (chave = `tecId`, nome atual do cadastro; sem ID, o nome digitado). Cartões (tempo, rotinas, técnicos, ações), barra e % por tipo, tabelas por equipamento × tipo e por dia/técnico (dia ainda aberto marcado). Período sem rotina avisa, não mostra zero.
- **Não faz:** não cria OS, não soma atendimento (`atId` é só ligação), não entra em OEE, parada ou fórmula.
- **Permissão:** `[data-rtg]` e `#rtTodos` são ação de lançamento do Equipamentos (`VAC_PODE_MAPA`).
- **Teste:** `testes/plataforma/equip-rotina.cjs`.

- **Atendimentos ⚡ rápidos (3.2.103, 17/12/2026):** o app Manutenção 2.34.0 envia o atendimento rápido (`porte:'rapido'`) como `manutencao`; a caixa de Equipamentos tem a seção "Atendimentos rápidos" e grava em `rapidos` (bloco aditivo, `schemaVersion` não muda), sem OS e sem OEE; regravar o mesmo id troca o registro; duração mínima 1 min; equipamento fora do cadastro espera validação. A aba Rotinas do dia ganha o cartão "Atendimentos rápidos" (visitas e minutos por equipamento e técnico; mesmos filtros). Autorização do responsável para o campo `porte` e o bloco `rapidos`. Teste: `equip-rapido`.

## CIL-04 · Impressão do nível (N1/N2/N3) por pessoa · plataforma 3.2.63, Linha 360° 3.7.0 (11/12/2026)

Pedido do responsável: o nível também imprime um papel por pessoa da equipe.
- **Onde:** seletor **Impressão** ao lado de Imprimir / PDF na execução do nível e ao lado de "Imprimir em branco" na lista. Mesmo ajuste do Plano do dia (`cilImpModo`). N = campo Equipe da execução (na folha em branco, a equipe padrão).
- **Como divide:** `cilFolhasNivelPessoas` usa `cilDividir` (mesma divisão do Plano do dia, por pontos). Atividade de 2+ pessoas sai na lista de cada uma. Cada papel traz "Checklist k de N", só as atividades daquela pessoa, tempo previsto da lista e o fechamento (execução, anomalias, liberação GMP). O Center Line sai só no 1º papel.
- **Só folha:** a execução gravada, o JSON e o CSV seguem inteiros; nada de fórmula, ID ou meta muda.
- **Teste:** `testes/plataforma/limpeza-nivel-pessoa.cjs`.

## SRV-DATA · data ambígua no arquivo do servidor · Produção, plataforma 3.2.38 (07/12/2026)

- Antes: sem dia > 12 na 1ª posição, a data era lida como M/D. Um arquivo D/M em 24 h de 1 a 12 do mês (ex.: 03/12/2026) entrava como 12 de março e a importação substituía o período errado.
- Agora (`ServerData.parseCsv`): dia > 12 na 1ª posição → D/M; na 2ª posição ou AM/PM → M/D (historiador); sem nenhum sinal, vale a leitura com o menor intervalo entre a 1ª e a última data e, no empate, a mais perto de hoje. A prévia avisa ("Confira o período") e o botão **Ler como …** relê o arquivo na outra ordem.
- Verificação de ponta a ponta da importação (07/12/2026): CSV de 24 h com parada, troca de lote/catálogo e virada da meia-noite, nos três formatos de data; cada hora do hora a hora recebe exatamente as caixas do arquivo × peças por caixa e o total do dia fecha. Testes `servidor-hora-a-hora.cjs` e `servidor-data-ambigua.cjs`. Sem mudança de cálculo.

## Bloco 3 · Produção sem cópia dos cadastros · Produção 2.6.47, plataforma 1.8.66 (25/11/2026)

- A base da Produção (`oee-vacutainer-base.json`, `schemaVersion` 3) **não guarda** `lines`, `machines`, `families`, `catalogs`, `shifts`, `targets` nem `downtimeCodes`. O `ProdCad.montar` (motor/oee) gera essas tabelas, as marcas de calendário do cadastro e os parâmetros derivados, **em memória**, a partir de `vacutainer-cadastros.json`, toda vez que a base ou o cadastro mudam. O `serialize` as deixa fora do arquivo.
- IDs derivados do código: `line_<código>`, `fam_<código>`, `mac_<código>`, `cat_<código>_<de>`, `sh_<código>`, versão de turno `sv_<código>_<de>_<dias>`, `dc_<código>`, meta `tg_<código da meta>_<de>`. Os lançamentos gravam esses ids; nenhum índice é guardado.
- Vigência desativada na Administração continua na tabela, inativa, para o dia já lançado achar o catálogo (contrato 2).
- O ponto de medição do OEE (`mac_line`, código LINHA, papel `oee`) é acrescentado em memória para a linha que não tiver equipamento de papel `oee` no cadastro.
- Cadastro ausente (sem arquivo) e ilegível (JSON inválido ou outro tipo) são estados diferentes (`Store.S.cadastroEstado`: `ok`, `ausente`, `erro`); em ambos a Produção avisa e não calcula com ele.
- Sai o `CadSync` e a semente (`Model.seed`). `CadPortal` guarda só o que as telas de Configuração usam (`dominios`, `portalHref`, `SEC_PORTAL`).
- Prova: `testes/plataforma/prod-numeros.cjs` (OEE, D, P, Q, paradas, hora a hora e agregados do mês iguais aos de antes da troca), `prodcad-equivalencia` (contra a saída congelada do `CadSync`), `prodcad-casos` e `prodcad-memoria`.

## Bloco 3b · Configurações da Produção vêm da Administração · Produção 2.6.48, plataforma 1.8.67, Administração 1.9.86 (25/11/2026)

- `ProdCad.montar` passa a derivar também de `parametros` e `parametros.producao`: `unidade`→`unitName`, `setor`→`sector`, `fusoHorario`→`timezone`; `perfModo`, `perdaVelocidadePct`, `coberturaMinPct`, `divergenciaMaxPct`, `fimTurnoMaxMin`, `pendDias`, `pendHoras`, `servCaixaQtd`, `servLacunaMin`, `servTolHora`, `servTrocaMaxMin`, `horaExtraMaxMin`, `diasPlano` e `qnProblemas`. Campo vazio no cadastro = padrão do cálculo (os mesmos de antes; fórmulas e números não mudam). Os campos são opcionais: **não há troca de `schemaVersion`**.
- Na Produção essas chaves de `settings` (lista `PARAM_ADM`) são só leitura: a tela mostra os valores com link para a Administração, `Actions.setSettings` as recusa e `serialize` não as grava (base antiga com cópia local é limpa na próxima gravação).
- Administração › Parâmetros › Produção ganhou os campos acima e a lista de Problemas de QN; Parâmetros gerais ganhou `plantaSap`. A Ordens lê a planta do SAP de `parametros.plantaSap` (vazia se não cadastrada; a constante `4017` saiu do código).
- Saíram dos padrões de código `unitName`, `sector`, `timezone`, `calendar` e `users`. A lista de nomes do "Quem está usando?" vem de `usuarios[]` do cadastro.
- Ficam como estão, por contrato 7 ou por não terem tela na Administração: `abDefault` (abono padrão por dia), tags (`TAGS_PADRAO`, decisão 5), `DEFAULT_CAUSAS`/`DEFAULT_TIPOS` do Paradas (classificação).
- Prova: `prod-numeros` e `prodcad-equivalencia` iguais; `prod-config-adm` (campos só leitura, recusa, sem cópia no arquivo, derivação e ausência sem invenção).

## Carga por tabela e abono na Administração · Produção 2.6.49, plataforma 1.8.68, Administração 1.9.87 (26/11/2026)

- `CargaTab` (motor/portal): ⇩ Modelo e ⇧ Importar planilha em Linhas, Famílias, Materiais, Equipamentos, Componentes, Modos de falha, Programas, Calendário, Catálogos e Turnos (`CARGA_T`). Prévia (novo, alterado campo a campo, igual, erro); só o marcado é gravado, pelas operações de sempre (`Cad.ops`: auditoria, fila, releitura) e com a mesma validação da ficha (`cadValidarItem`).
- Célula vazia não apaga; código fora da planilha não muda; valor igual ao gravado não é erro, mesmo fora da lista de hoje. Catálogo e turno novos nascem com UMA vigência (`vigDe` e as colunas do período); em item existente a vigência gravada não muda (contrato 2): diferença vira aviso "use a ficha". A BOM segue pela importação CS12; Códigos de parada têm o seu lote (`ParLote`).
- Abono: `parametros.producao.abonoPadrao` (`{dia: {min, motivo}}`) vem da Administração e o `ProdCad` o entrega como `abDefault`; os tipos continuam em `motivosAbono`. A Produção mostra somente leitura; o lançamento do abono por turno continua nela.
- Prova: `carga-tabela` (ida e volta sem mudança nas 10 tabelas, importação em ordem, vigência única, existente só no cabeçalho, erros) e `prod-config-adm`.

## Itens do contrato 7 autorizados e logo único · Produção 2.6.50, plataforma 1.8.69, Administração 1.9.88 (26/11/2026)

Autorizados pelo responsável em 26/11/2026 (decisões 5, 7 e 9 de `CONFIGURACOES`) e o logo único (decisão 14).

- **Tags (decisão 5):** o mapa de tags da Linha do tempo é cadastro da Administração, `CAD_T.tagsMapa` (Equipamentos › Tags da linha do tempo), com vigência (`estado`, `categoria`, `prioridade` por período), `tag` (texto do equipamento/MES; vazio = o código) e `equipamento` opcional. O `ProdCad` o entrega como `db.timeline.tagMap`, uma linha por vigência, id `tm_<código>_<de>`; o arquivo da Produção não o guarda (`semCadastro`). Cfg.tags na Produção é só leitura. Estados, regras de resolução e `TAGS_PADRAO` (mapeamento inicial) não mudam; as TAGs de Equipamentos (`D.tags`, base própria, TPM) não foram tocadas.
- **Paradas (decisão 7):** `CAD_T.paradas` ganha `descricao`, `vigenciaDe` e `vigenciaAte` (opcionais). O `ProdCad` usa `vigenciaDe`/`vigenciaAte` como `validFrom`/`validTo` do código (sem eles, 2025-01-01 e sem fim, como antes) e `descricao` (ou a do guia). Classificação, pilar, classe e impacto não mudaram.
- **Padrões do Waste (decisão 9):** a base nova do Waste nasce com `config.causas = ''` e `config.tipos = null`; `DEFAULT_TIPOS` e `DEFAULT_CAUSAS` só entram no campo pelo botão "Usar a sugestão de partida" e valem depois de salvar. Base já gravada mantém o que tem. Sem tipos, todo material fica em "Outros". (`GEL_FMT_DEF` já tinha saído; `DEFAULT_PERFIS` é só semente.)
- **Logo (decisão 14):** o envio fica só na Administração (Configuração › Logo); com a pasta conectada grava `Logo.png` nela (as páginas já o liam) e a remoção apaga o arquivo. Waste e Gel perderam o envio próprio.
- Prova: `prod-config-adm` (tagMap e códigos de parada derivados), `carga-tabela` (tagsMapa e validação das paradas), `logo-unico`, `padroes-embutidos`, `ttimeline`.

## Primeiro uso: cadastro inicial com o primeiro administrador · Administração 1.9.89, plataforma 1.8.70 (26/11/2026)

- Problema: numa pasta sem cadastro, a gravação exigia sessão e a sessão depende do cadastro; "Criar cadastro vazio" era recusado (a recusa chegava como `NotFoundError`).
- Decisão do responsável (26/11/2026): a Administração cria o primeiro administrador. `cadCriarInicial` grava uma operação `carga` com `origem: 'bootstrap'` (um usuário ADMIN com senha de 4 números, perfis padrão, nenhuma outra tabela). A guarda do quadro (runtime) libera só `00. Bases` e `vacutainer-cadastros.json` (arquivo novo e vazio) enquanto `vacPagina.filaBootstrap()` for verdadeira; o documento é conferido por `validarDocumentoInicial` (rev 1, `appVersion`, mesmo conteúdo da operação). Com o cadastro criado, a exceção deixa de valer (`Cad.fonte !== 'nenhum'`).
- A casca ganhou o botão "Criar o cadastro inicial (primeiro administrador)" no cartão "Cadastro não encontrado" e `vacAppHost.sairConsulta()`, usado depois da criação para a tela pedir ID e senha. A senha de edição inicial (`seguranca`) saiu da criação: o perfil ADMIN edita sem ela.
- Prova: `testes/plataforma/primeiro-uso.cjs` (pasta nova → cadastro inicial → entrar → cadastrar → Produção monta; sem sessão e com o cadastro criado nada grava).

## Gel, textos de local e MES no lote · Gel 2.52, Administração 1.9.90, plataforma 1.8.71 (26/11/2026)

- `parametros.gel.ritmo` (`meta`, `nominal`, `avgDays`, `maxRate`, `oeeMeta` em %) e `parametros.gel.scrapBase` vêm de Administração › Parâmetros › Gel; o Gel os lê por `vacCad.param` (`pcpPar`, `relK`) e, no que faltar, usa o padrão do cálculo (900.000, 1.200.000, 10, 72.000 e 100). `S.config.pcpParams` e `S.config.scrapBase` saíram.
- Preço do Gel: `priceRec`/`priceFrom` não leem mais `S.config.prices`; vale `precoGelPortal` e `fxCad` (Preços e Câmbio). Sem preço, o custo fica sem valor.
- `cadVazio` e o modelo de linha não trazem mais unidade e setor de local; o fuso parte do navegador.
- `CargaTab` (equipamentos): o código MES é conferido contra o estado resultante do lote (erro "ficaria em mais de um equipamento"; o lote que libera um MES e o entrega a outro passa).
- Prova: `gel-ritmo`, `carga-tabela` (3b2, 3b3), `primeiro-uso`.

## Troca de pasta com pendência (casca 1.0.2, 15/11/2026)

Antes era só uma mensagem e a troca ficava bloqueada; um módulo parado conectando (por exemplo, esperando confirmação depois de escolher a pasta errada) prendia a pessoa na pasta. Agora a casca abre a janela "Há alterações pendentes nesta pasta", que diz o que está pendente e onde: cada módulo aberto com o motivo (ainda abrindo, conectando à pasta, alteração não gravada ou formulário aberto, não respondeu) e o que está guardado no navegador por módulo (`queueDetail`, em `modulo/core/scopes`; `pendingDetail`, em `modulo/core/runtime`). Falha ao consultar a fila aparece na janela e conta como pendência.

"Voltar e conferir" mantém a pasta. "Trocar mesmo assim" troca: o que está guardado no navegador continua no escopo desta pasta e volta quando ela for conectada de novo; só um formulário aberto e não salvo se perde. Testes: `testes/plataforma/scopes.test.mjs` e `testes/plataforma/integracao.cjs`.

## Pessoa pelo ID, registro do backup e cenário da demonstração (16/11/2026)

Versões desta entrega: casca 1.1.1, Portal 1.9.41, Produção 2.4.79, Waste 1.12.10, Gel 2.37, Paradas 1.2.13, Equipamentos 1.0.18, Iniciativas 1.1.14, Linha 360° 1.1.5 e Projetos 0.1.14.

- **Pessoa = ID** (`vacPessoa`, em comum/bases). `id(nome, idGuardado)`, `nome(id, nomeGuardado)` (nome atual do cadastro), `mesma(aId, aNome, bId, bNome)` (verdadeiro apenas com dois IDs iguais e inequívocos), `eu()` (sessão), `deTexto(t)` (ID ou nome digitado → `{id, nome}`; fora do cadastro fica só o nome; nome repetido no cadastro fica sem ID). Registros antigos com nome único resolvem o ID na leitura, sem migração em lote; nome ambíguo ou não cadastrado nunca decide a comparação. `opcoes()` fornece IDs como valores e nomes como rótulos. Campos opcionais existentes: Iniciativas `responsavelId`, `apoiosIds`, `criadaPorId` e eventos `deId`/`paraId`; Equipamentos `responsavelId`, `criadaPorId`; Produção `ps.responsibleId`, `day.responsibleId` e `auditLog[].userId`. Os exports publicam nome atual e ID. Portal › Sem responsável inclui registros com vínculo a confirmar, preservando nome e origem; Minhas/Minha equipe só reconhecem pessoa pelo ID resolvido.
- **Registro do backup** (`vacBackupRegistro`, em comum/bases): cada módulo aguarda o registro do resultado diário (ok/falha, erro, pessoa/ID e versão). Cada perfil do navegador escreve `00. Backups/<módulo>/registro-backup-<id>.log`, com até 50 linhas; `id` identifica o perfil na pasta, não o equipamento físico. Uma fila e Web Locks serializam abas do mesmo perfil. Sem suporte/permissão a Web Locks, o nome inclui ID de instância para separar escritores. `registrar()` devolve `registroArquivo`, `estacao` e `soLocal`; erro ao escrever o log mantém o resultado no cache local e `erroRegistro`. A extensão .log não conta como backup e nenhuma base JSON muda de formato.
- `ler(pagina, dir)` é somente consulta: consolida logs por estação, o legado `registro-backup.log` e o último ok/falha do navegador, elimina cópias do mesmo evento e devolve `registros`, `ok`, `falha`, `aberta` e `erroLeitura`. Erro de leitura/linha inválida vira aviso, sem esconder outros logs. Falha com horário maior ou igual ao último ok permanece aberta: relógios empatados entre estações não provam recuperação. O Portal mostra aviso crítico e pendência urgente. Sem rede, o registro local não está disponível às outras estações e não é reenviado automaticamente; uma nova tentativa de backup gera outro evento. Produção mantém a regra existente de impedir gravação quando o próprio backup falha.
- **Cenário da demonstração**: `node scripts/cenario-demo.cjs --gravar` abre cada módulo em demonstração, aplica pelo código da página os dados fictícios que faltavam (caixas do MES pelo importador, lote confirmado no dia, desvio da KKBC dividido em estrutura/empregado/preço, lote no PCP do Gel, data de leitura da produção pelo Gel) e grava as bases e exports atuais com as datas de volta ao dia de referência.
  - **Plano do mês (CENARIO-PLANO, 01/01/2027):** a cada vez, o gerador refaz o plano fictício para o mês inteiro, com a conta da Produção, e a produção fictícia (um dia) fica em 96% do esperado. Antes, refeito no dia 1º, dava 2.600%. A demonstração aberta dias depois refaz o plano com a data aberta (`planoDia` no cenário). `--dia=AAAA-MM-DD --saida=arquivo` gera como se fosse outro dia, sem gravar. Teste: `cenario-plano`.
- **Paradas 1.2.12**: na demonstração a 1ª tela era montada antes do kit carregar (vacLayout); agora espera o documento terminar.
- **Testes sem internet**: `testes/http-local.cjs` atende as bibliotecas pela CDN com os blocos `biblioteca/*` e reprova qualquer outro pedido à internet.

## Visão executiva 1.2.0 (16/11/2026)

A apresentação consulta os mesmos exports. `executiveView` em modulo/core/data seleciona período/turno e organiza listas para a tela; `productionView` e as regras dos motores permanecem iguais. Nenhum campo foi acrescentado às bases ou aos exports. O hash dos motores é o mesmo da entrega anterior.

Produção por turno vem de porDiaTurno; por dia vem de porDia. OEE só aparece com a taxa já publicada para o recorte, sem média de percentuais. Quantidade consolidada de QN é lida de sqdcp.porDia; entre vários dias não se inventa contagem consolidada. Paradas só recebem total com eventosCobertura compatível e minutos válidos; somar registros não elimina simultaneidade nem determina a perda de OEE. A fila mostra posição atual e atraso publicado; não é filtrada silenciosamente pela data de produção.
**Produção em branco (análise comum, 26/11/2026, P2):** em `exports.porDia`, um dia cujos intervalos não têm nenhuma produção lançada sai com `semLancamento: true` e `boa`, `oee`, `cap`, `metaOp` e `metaDec` nulos (ausência, nunca zero; contrato 1). Quem consolida ignora o dia (Portal e Visão da linha já o fazem). Dia parcial sai com o lançado e `ausentes: <n>` (quantos intervalos faltam; a hora toda abonada não conta). Zero só quando alguém digita 0.

Atalhos e impressão continuam usando as rotas e permissões existentes. O painel não abre uma base operacional para recalcular indicadores, nem grava dados para produzir o novo layout. A tipografia é injetada pelo css/brand, também nos documentos dos módulos, com regras de tela separadas da impressão.

## Navegação 1.3.0 (16/11/2026): telas do Portal como abas da casca

- `SHELL_TABS` (modulo/App): páginas da casca com abas. Uma aba com 3º campo mostra o quadro do Portal (motor da Administração) naquela aba, com o cabeçalho e as abas da página da casca: Visão da linha (`resultado`, `situacao`→geral, `pendencias`→fila, `reuniao`→reuniao), Relatórios (`resumo`, `todos`→rel), Importações (`central`, `por-pagina`→imp).
- Administração (`#/portal`) mostra só as abas do Portal que não mudaram de lugar (hoje, `cad`); sem barra quando sobra uma aba.
- Rotas antigas do Portal (`#/portal?tab=fila`, `#/portal?rota=#fila`, `#reuniao=…`, `#importacao/<sec>`, `#rel`, `#geral`) são normalizadas para a página nova (`normalizeRoute`), e o endereço é reescrito. Links dos módulos para o Portal (`vacPortalHref`) continuam valendo.
- `vacPagina.info().aba` (opcional): a tela aberta no módulo (`App.tab`). A casca acompanha quando o Portal troca de aba sozinho (ex.: "Ver todas" vai para Pendências); o estado é publicado a cada 1,8 s e logo depois de um clique.
- Nenhum dado, cálculo, permissão ou gravação mudou: o Portal é o mesmo motor, só mostrado em outro lugar.

## Identidade e consulta de Status — 1.4.0 (16/11/2026)

Extensão autorizada de R02-B, mantendo schemaVersion 1: Paradas acrescenta `tecnicoId` e `porId` na parte técnica e publica técnico/nome atual e ID nos eventos; Waste guarda `userId`, `alteradoPorId`, `excluidoPorId` e o ID do autor de cada versão no histórico do comentário; Linha 360° guarda `pessoasIds[turno]` ao lado de `pessoas[turno]`, publica os dois e registra `porId` na conclusão do checklist. Campos são opcionais e aditivos. Não há migração em lote de bases reais. Texto livre e homônimos sem ID continuam sem associação automática. Editar outro campo preserva o ID escolhido mesmo com nomes iguais.

Iniciativas (consultoria QA r3, 21/12/2026, ANX-10): comentário, evidência, etapa marcada, evento do histórico e auditoria guardam `porId` ao lado do nome. A tela mostra o nome atual pelo ID; registro antigo sem ID mostra o nome guardado.

O Status usa `info()` para estado corrente e `diagnostico()` para consultar registros existentes do próprio módulo. Revisão/publicação das demais bases vêm dos resumos já lidos pela casca. Publicação não comprova importação completa; um log de sucesso não substitui verificar a cópia física. A operação não concede permissão, não calcula indicadores e não grava bases. A nomenclatura visual preserva IDs internos como portal e valores canônicos como paginaInicial=Portal.

## Usabilidade 1.5.0 (17/11/2026)

Plataforma 1.5.0, Produção 2.4.82, Administração 1.9.44.

- `vacLayout` (comum/interface): seções numeradas (`.vk-sec`, e `.vgl-sec` da Visão Geral da Produção) ganham seta própria e uma barra "Recolher tudo / Expandir tudo" (`[data-vk-todos]`); a página que já tem a dela (Gel, `[data-colall]`) usa a dela, e o kit recolhe as seções junto. O kit liga sozinho (observa a tela); estado por pessoa em `vac.grupos.<página>` (chave `sec:<nº>:<título>`). O corpo escondido usa `display:none !important` inline (vence regras de display das próprias páginas) e volta ao original. Na impressão tudo aparece.
- `vacPagina.guia()` abre o guia da aba aberta; o "?" da casca chama quando há módulo na tela.
- Casca: `normalizeRoute` leva `#/oee?tab=equip` para a página Equipamentos. Botões em destaque: `parametros.destaques` = linhas "Página · texto do botão · cor" (laranja, azul, verde, vermelho; laranja com texto azul-marinho pelo contraste); sem configuração, "Produção · Lançar meu turno · laranja"; "nenhum" desliga. Só muda a cor.
- Produção: `exports.atual.catalogoMes` = {mes, planejado, realizado, falta, previsaoFim} — o que falta do catálogo no Plano do mês ÷ ritmo da corrida atual (estimado; sem plano ou sem ritmo, sem previsão). O "Agora na linha" mostra.
- Backups: `parametros.backupDias` (inteiro ≥ 7) e `vacBackupRegistro.limpar(dir)`, chamado pelo registro depois de um backup que deu certo.

## Timeline Operacional — Produção 2.5.0, plataforma 1.7.0 (17/11/2026)

Aba Linha do tempo da Produção (`docs/timeline-operacional.md`). Só leitura de `day.events` e `db.server`; não altera OEE, metas, classificação de paradas, turnos nem exports. Bloco **aditivo** na base da Produção, autorizado pela especificação: `db.timeline = { tagMap[], tagEvents[], comments{}, imports[] }` (base sem o bloco continua válida; `Model.ensure` completa). Vigência do mapa de tags segue o contrato 2 (encerra e cria outra). Comentário, importação de tags e mapa passam por `Store.mutate` (releitura, backup, fila, auditoria). Testes: `testes/ttimeline.js` e `testes/plataforma/timeline.cjs`.

## TUR-05 e PAR-BUSCA · dia em aberto no horário vigente do turno e busca do tipo de parada · Produção 2.6.16, Paradas 1.2.18, entregue na versão 1.8.21 (19/11/2026)

Pedidos do responsável: (1) com a vigência nova do turno (sábado 06:00–13:30), o lançamento de um sábado mostrava 14:30 e dava ao 1º turno mais produção do que devia; (2) escolher o tipo da parada digitando (ex.: "setup").
- **Causa (1):** a Produção aplica o cadastro da Administração quando a revisão muda, mas o dia que já existia (criado antes de ler a vigência nova) mantinha o horário do momento da criação. O assistente que oferece o horário novo aos dias em aberto só rodava quando o turno era editado na própria Produção.
- **TUR-05:** o Lançamento do dia em aberto avisa "O horário do turno mudou no cadastro" (turno, antes → depois) com **Aplicar o horário novo**: cada turno em aberto passa ao horário vigente da data; cada intervalo antigo vai para o intervalo novo que o contém (ex.: 12:00–13:00 → 12:00–13:30), levando produção, troca de catálogo, observação e paradas ligadas; lançamento num intervalo que não cabe em nenhum novo (ou dois intervalos com lançamento no mesmo novo) faz recusar, dizendo qual. "Mudou" é o horário cadastrado (início, fim e pausas da versão), não o desenho dos intervalos: turno lançado pelo total ou com intervalos divididos à mão não acusa mudança (revisão do PR #110). Turno lançado pelo total pede voltar ao hora a hora. Registro no histórico do dia. Depois de aplicar um cadastro com turno mudado, a Produção lista os dias em aberto com o horário antigo (sem produção: aplica com um clique). **Dias e turnos fechados nunca mudam** (a decisão de recalcular histórico ficou para depois).
- **PAR-BUSCA:** campo de busca acima da lista do tipo de parada (Registrar parada e turno não produtivo, na Produção; reclassificação no Paradas): filtra pelo código, nome e grupo, sem diferença de acento e maiúscula, várias palavras = todas; uma opção só é escolhida sozinha; Enter escolhe a primeira. Função comum `vacFiltroSelect` (comum/interface). Não muda códigos nem valores.
- Teste: `testes/plataforma/turno-vigente.cjs` (demonstração, dados fictícios).

## TUR-07 · turno que passa da meia-noite dividido no total diário · Produção 2.6.21, plataforma 1.8.29 (20/11/2026)

Decisão do responsável (20/11/2026; dias desde 01/11/2026, a mesma data da TUR-06): com o 3º turno habilitado (ou qualquer turno produtivo que passe de 00:00), o total do dia segue o calendário.
- **Lançamento:** o turno continua um só, no dia em que começou, com o OEE do turno inteiro (resultado do turno não muda).
- **Total do dia (`computeDayRaw`):** a parte depois de 00:00 (`res.virada`) sai do total do dia do turno e entra no total do dia seguinte (`res.vem`, lido de `computeDayRaw(diaAnterior, { semVizinho: true })`). Horas: pelos minutos de cada lado (a hora que atravessa 00:00 divide-se pelos minutos); paradas com horário: pelo horário real (`f.tAll`/`f.tPos`, mesmo dentro da hora que atravessa 00:00); paradas sem horário: proporcionais ao tempo; scrap do turno: proporcional à produção (sem produção, ao tempo); capacidade e meta: pela mesma escala do turno. Scrap diário (modo dia) e as contagens de intervalos e paradas ficam no dia do turno.
- **Dia seguinte sem lançamento:** a parte fica no dia do turno (os relatórios só somam dias lançados) e o dia avisa; ao criar o lançamento do dia seguinte, ela passa para ele.
- **Scrap diário no dia seguinte:** o scrap que veio do turno soma ao scrap do dia.
- **Cache:** o resultado do dia guarda a revisão do dia anterior e se o dia seguinte existe.
- **Avisos:** "X produzido(s) depois de 00:00 contam no total de dd/mm" no dia do turno e "Inclui X … de dd/mm" no seguinte.
- **Limite:** turno lançado pelo total (sem horas) não se divide.
- **Teste:** `testes/plataforma/turno-virada.cjs`.

## HEX-01 · "Houve hora extra?" no cartão do turno · Produção 2.6.20, plataforma 1.8.28 (20/11/2026)

Pedido do responsável: na aba Lançamento não havia como dizer se o turno fez hora extra; com hora extra (até 60 min) o OEE deve contar o tempo a mais (ex.: 500 → 560 min).
- **O cálculo já existia:** o intervalo de hora extra (`kind: 'extra'`, botão "Hora extra / intervalo" do hora a hora) entra no tempo planejado, na meta e na capacidade do turno. Nada muda na fórmula.
- **Novo:** bloco "HORA EXTRA" na coluna "Uma vez por turno" do cartão: minutos (padrão e máximo 60, `settings.horaExtraMax`) e "Antes do início" / "Depois do fim" com o horário; só aparece a opção cujo horário está livre no dia (o depois do fim do 1º turno é do 2º). Com hora extra: o horário, "Tempo do turno: 510 + 60 = 570 min" e "Remover" (só sem produção e sem parada na hora, regra do deleteInterval).
- **Relação com TUR-06:** com a hora extra lançada, a produção do servidor nesse horário entra no hora a hora do turno; sem ela, conta pela regra da meia-noite e o dia avisa ("confira se faltou lançar a hora extra").
- **Teste:** `testes/plataforma/hora-extra.cjs`.

## TUR-06 · produção no turno não produtivo pela meia-noite · Produção 2.6.19, plataforma 1.8.27 (20/11/2026)

Decisão do responsável (autorizada em 20/11/2026; muda a interpretação da madrugada, contrato 7): com o 3º turno não produtivo, a produção da janela dele vai pelo relógio, não pela continuidade.
- **Regra (ForaTurno.doDiaRelogio):** na janela fora dos turnos produtivos, as caixas do servidor feitas **antes da meia-noite seguinte ao fim do turno anterior** contam nesse turno (o 2º até 00:00); as feitas **depois** contam no próximo turno produtivo (o 1º do dia seguinte), mesmo com paradas no meio. Sem turno anterior ou seguinte, vai para o que existir.
- **Desde 01/11/2026** (`RELOGIO_DESDE`; `settings.foraTurnoRelogioDesde` muda a data): janelas de dias operacionais anteriores seguem a regra antiga (D1: trecho contínuo, até "Continuidade entre caixas", emendado com o fim do turno anterior conta nele; o resto vai para o próximo). Os dias de novembro, inclusive fechados, são recalculados.
- **Hora extra (60 min, `settings.horaExtraMax`):** produção além de 60 min depois do fim do turno anterior (ex.: 2º até 23:47) ou antes de 60 min do início do próximo (1º a partir de 05:00) continua contando pela regra, mas o dia que recebe mostra um alerta.
- **Sem mudança:** o hora a hora lançado, a hora real das caixas, o OEE real do trecho e o 3º turno habilitado no dia (produtivo: a produção é dele, como antes).
- **Pendente (TUR-07):** com o 3º turno produtivo, separar a parte antes e depois de 00:00 no total diário.
- **Teste:** `testes/plataforma/turno-meia-noite.cjs`.

## PAR-CAT · tipo de parada por categoria e com busca · Produção 2.6.18, plataforma 1.8.26 (20/11/2026)

Pedido do responsável: nas sugestões do servidor não havia digitação livre para o tipo de parada, e a lista vinha inteira.
- **Onde:** "Sugestões do servidor" (seção Paradas), importação de paradas ("Observação → tipo de parada") e turno sem produção (tipo de parada não programada). O registro manual de parada já tinha as duas coisas (PAR-BUSCA, 2.6.16).
- **Como:** `tipoParadaOpts` monta a lista com um grupo por categoria, na ordem do cadastro; `vacFiltroSelect` (comum/interface) filtra em tempo real pelo código, pelo nome ou pela categoria ("setup" deixa só os tipos de Setup), escolhe sozinho quando sobra um e aceita Enter.
- **Sem mudança** de tipos, valores, filtros de vigência ou classificação de paradas: só a forma de escolher.
- **Teste:** `testes/plataforma/parada-categorias.cjs`.

## FORM-01 · Formulários A4 com fotos marcadas · Linha 360° 1.4.0, plataforma 1.8.25 (19/11/2026)

Pedido do responsável: formulário de tarefas (checklist, limpeza, confirmação de processo, manutenção, AM, 5S), pontuais, recorrentes ou planejadas, em A4, com o local vindo da Linha 360° e fotos marcadas. A página **Relatórios** passa a se chamar **Relatórios e formulários**, com a aba **Formulários**.
- **Dono:** Linha 360° (aba `form`), que já tem a planta, as áreas, os pontos e os checklists. Bloco aditivo `formularios` em `linha360-base.json` (bases antigas são completadas com lista vazia; `schemaVersion` continua 1) e a operação `{k:'form',it}` (idempotente, mescla campos; nada se apaga: cancelar é situação). A casca mostra essa aba pelo 4º campo de `SHELL_TABS` (módulo; sem ele, Portal).
- **Folha A4 retrato:** título e cabeçalho repetidos em todas as páginas com "Página x de N". O cabeçalho traz área, máquina/local (ponto da planta e equipamento do cadastro), turno e pessoa responsáveis, aberto por, data de abertura, conclusão esperada (em vermelho quando vencida), quem confirma, tipo de tarefa (e frequência), código e situação, linhas de "Executado por / data" e "Confirmado por / data", e o recorte da planta com a área e o ponto. Logo abaixo, a observação. Depois, as tarefas sem foto e as fotos (1, 2 ou 4 por página).
- **Fotos:** escolher uma ou várias abre o editor na primeira, com seta, círculo, retângulo ou só o número, em 6 cores (a paleta única de MARCAS-01: 4 tipos que contam, preto e branco informativos). Cada marcação ganha o próximo número e uma linha com caixa de seleção na lista ao lado da foto; a numeração é única no formulário (tarefas primeiro, depois as fotos em ordem). Foto de outro ponto ou equipamento mostra a pílula com o local. Assim que escolhida, a foto é convertida para **WebP** e reduzida (lado maior até 1.600 px; JPEG só se o navegador não gerar WebP) e gravada em `Formularios/<formulário>/<foto>.webp` na pasta; **nunca dentro da base**. Sem pasta (ou na demonstração), fica só na sessão, e a tela avisa. As marcações são vetores em % da foto, guardados na base.
- **Layout corporativo (modelo do responsável, 20/11/2026):** em todas as páginas, marca (`Marca/BD_2-Color_RGB.svg`; sem o arquivo, o texto "BD"), "BD Vacutainer / Linha 360°", título em caixa alta, tipo e o quadro com o código e "Página x / N". Na 1ª, a faixa Registro nº / Status e a grade (área principal, máquina/local, tipo/programação, emitido por, data de emissão, conclusão prevista, turno, responsável pela execução e pela confirmação) com o recorte da planta. Nas seguintes, "Continuação do registro". Corpo em seções numeradas: 01 Atividades com referência visual (faixa "PONTO x / LINHA 360° / local" acima de cada foto, legenda "marcadores a–b vinculados ao checklist" e itens com OK / NC / N/A), 02 Atividades complementares (sem foto), legenda e 03 Execução, desvios e confirmação: um quadro de três colunas (A Registro da execução, B Desvios (NC), com fundo rosado e o selo "com NC" quando houver, e C Confirmação), aprovado pelo responsável em 20/11/2026 no lugar das três seções separadas (cerca de 88 mm em vez de 180 mm). **Preenchimento a caneta:** campos de uma linha com 9 mm de altura e cerca de 56 mm de largura; pendências, ação corretiva e comentário com 3 linhas pautadas de 8 mm (24 mm; as linhas só saem com o campo vazio); caixas OK / NC / N/A de 4,5 mm e Confirmado / Devolver para ajuste de 5 mm. Imprimir em 100% (sem "ajustar à página"). Numeração: marcações das fotos primeiro, tarefas depois. A orientação geral (antes "Observação") tem a barra laranja.
- **Execução item a item:** cada item (marcação ou tarefa) recebe OK, NC ou N/A na tela (`exec.aval`, pelo id do item). "Marcar como executado" exige todos avaliados e, havendo NC, a ação corretiva e o responsável pela tratativa (`desvio`: plano, respId, resp, acao). O atalho "+ Criar a ação corretiva em Iniciativas" abre Iniciativas com a ação preenchida (`vacNovaAcaoHref`, vínculo ao ponto e ao equipamento); a Linha 360° só guarda o número informado. A folha impressa traz os valores gravados (caixas marcadas, executado por, data e hora, tratativa e confirmação) ou em branco para preencher à mão.
- **Confirmação:** quem confirma pode "Confirmar" (comentário opcional, `confComentario`) ou "Devolver para ajuste" (comentário obrigatório; volta para aberto e fica em `devolucoes`, com a avaliação preservada). "Nova emissão" limpa execução, tratativa, comentário e devoluções.
- **Situação:** aberto → executado (botão "Marcar como executado") → confirmado (só quem está em "Quem confirma"; vazio, qualquer um com permissão). Executado e confirmado ficam só para consulta; "Reabrir" antes da confirmação; "Nova emissão" copia o formulário (fotos e marcações) com a data de hoje e o prazo pela frequência. Pessoa pelo ID do cadastro (`emissorId`, `respId`, `confId`, `concluidoPorId`, `confirmadoPorId`).
- **Permissões (VAC_PODE_MAPA.linha):** configurar = criar, editar, salvar, nova emissão e cancelar; lançar = avaliar OK/NC/N/A e marcar como executado; fechar = confirmar, devolver para ajuste e reabrir. Os botões travam pelo perfil e as funções que gravam recusam sem a permissão.
- **Base:** o bloco `formularios` só nasce no primeiro formulário (só abrir ou conectar não muda uma base antiga).
- **Exports da Linha 360°:** `formularios: {abertos, vencidos, aguardandoConfirmacao, confirmados, comNaoConformidade}` e a pendência sev 2 `formularioVencido` quando há conclusão esperada vencida.
- **Impressão:** "Imprimir / PDF" imprime só as folhas (página nomeada A4, sem margem do navegador); para PDF, "Salvar como PDF".
- **Limites desta versão:** duas estações editando o mesmo formulário ao mesmo tempo ficam com a última gravação de cada campo; o formulário recorrente não gera as próximas emissões sozinho (usa "Nova emissão"); a estimativa de altura da paginação é conservadora (texto muito longo num item pode ser cortado na folha; a tela mostra tudo).
- **Teste**: `testes/plataforma/formularios.cjs`.
- **Trazer o que vence hoje (3.2.108, Linha 360° 3.9.0, 18/12/2026):** em *Atividades complementares*, o botão **+ Trazer o que vence hoje (Limpeza e organização)** põe no formulário, como tarefas, o que `cilVencemHoje` devolve para a **data de abertura** (essenciais, diárias, cota da semana/mês, atrasadas, intervalo, dia fixo e troca), no formato "CÓDIGO · o que fazer — critério" (até 200 caracteres). Cada tarefa guarda o código em `cil` (campo aditivo da tarefa; `schemaVersion` não muda), então tocar de novo não repete e remover (✕) e tocar devolve só a removida. Só copia texto: não grava na Limpeza e organização, o "Feito" de lá não muda, e executar o formulário não marca o CIL. Exige a permissão **configurar** e formulário aberto. **Nova emissão:** as tarefas com `cil` são trocadas pelas que vencem na data da nova emissão (hoje), no lugar da primeira delas; as digitadas ficam; se a Limpeza e organização não puder ser lida, a lista antiga é mantida e o aviso diz isso. Teste: `form-cil-hoje`.

## SRV-DIA · aviso de produção do servidor em dia sem lançamento · Produção 2.6.17, plataforma 1.8.24 (19/11/2026)

Pedido do responsável: dia sem lançamento (botão "Criar lançamento do dia") que tem produção nos dados importados do servidor (MES) mostra um aviso claro.
- **Aviso** acima do quadro do dia: peças, caixas, primeiro e último horário e lotes, contados pela mesma `ServerData.countWindow` do cartão "Produção registrada no servidor", na janela dos turnos vigentes da data (sem turno, o dia civil a partir do início do dia de produção). Sem caixas no período, nada aparece.
- **Botão** "Abrir o dia com os dados do servidor": usa a ação do próprio quadro (Criar lançamento; no dia marcado sem produção ou não útil, Iniciar a produção) e leva ao cartão do servidor, realçado. As sugestões continuam sendo revisadas e aplicadas como antes; nada é gravado só por ver o aviso.
- **Sem mudança** de cálculo, turno, regra de lote ou base. Na demonstração, o deslocamento de datas (`vacDemo.mover` e o inverso em `scripts/cenario-demo.cjs`) agora também desloca o minuto absoluto `base` dos segmentos do servidor, para que as caixas fictícias caiam no dia da demonstração.
- **Teste**: `testes/plataforma/servidor-dia.cjs`.

## EQ-ORD · ordem dos equipamentos, gel do formato e lista enxuta · Administração 1.9.51, plataforma 1.8.20 (19/11/2026)

Pedido do responsável (Administração › Cadastros › Equipamentos): reorganizar do primeiro ao último, sendo a Linha a posição 0, arrastando ou digitando a posição (a ocupada empurra as seguintes +1); no equipamento de gel que segue o formato, mostrar esses dados e o link para alterar; tirar da tabela Fabricante/modelo, Comp. e Docs e deixar a foto ao lado do Código MES.
- **Arrastar e soltar** pela alça ⠿ (ponteiro: mouse, toque e caneta; vale para o tablet): os equipamentos **ativos** da mesma linha de produção ficam 1, 2, 3… na ordem nova; a Linha (`tipo` linha ou código `LINHA`) fica 0, no topo e sem alça. Só com a lista mostrando a ordem real (Ativos, sem busca e sem ordenar por coluna). Grava direto (sem confirmação, pedido do responsável em 1.9.52); a mudança fica na auditoria.
- **Posição digitada na ficha**: se o número já é de outro equipamento ativo da mesma linha, ele e os seguintes em sequência andam +1 até o primeiro número livre (os demais não mudam). A posição 0 é recusada para quem não é a Linha. Sem confirmação; o aviso diz quantos andaram +1.
- **Gravação**: uma operação de edição de `posicao` (antes → depois) por equipamento, numa mesma gravação da fila do cadastro: aparece na auditoria e passa pela reaplicação sobre a pasta (mudança concorrente vira conflito, não sobrescreve). Inativos não ocupam posição nem são renumerados. Nenhum campo novo.
- **Ordem da lista**: corrigida a ordenação que mandava a posição 0 para o fim (`+posicao||999`); vale também para a prévia da importação do MES.
- **Equipamento de gel** ("Embalagem própria · vazio = a do formato"): quadro com o formato vigente de Parâmetros › Gestão de Gel (saco da pesagem, folha da purga, sobra do barril e composição por tubo de 100 e 75), ou o padrão quando não há vigência, e "Alterar em Parâmetros › Gestão de Gel ↗" (fecha a ficha, perguntando se há alteração, e abre `#cadastros/parametros/gel`, já no bloco do gel).
- **Tabela**: sem Fabricante/modelo, Comp. e Docs (continuam na ficha); Foto em miniatura ao lado do Código MES (arquivo da pasta; sem pasta, "–"). No Excel a coluna Foto continua "sim"/vazio.
- Teste: `testes/plataforma/equip-ordem.cjs` (demonstração, dados fictícios).

## REL-01 · gel nos relatórios da Produção e "Enviar relatório" na janela do dia · Produção 2.6.15, plataforma 1.8.19 (18/11/2026)

Pedido do responsável: os relatórios da Produção não traziam o consumo nem o scrap de gel (o quadro "Gel · teórico × real" só aparecia na tela do Lançamento); e um botão na janela do dia para enviar o relatório do dia, de um turno, só do gel ou de scrap e perdas, ou levar à aba Relatórios. Decisões: gel como item padrão; Waste por ordem acumulado da competência; telas aprovadas.
- **Gel no relatório e no e-mail (só apresentação, nenhuma conta nova):** "Gel do dia · teórico × real" no Relatório do dia (prévia, PDF, Excel) e no e-mail do dia; "Gel · scrap pesado no turno" na Passagem de turno e no e-mail do turno. Os números são os do quadro da tela (`GelDia.calc`: teórico, scrap pesado Tubos/Barril/Purga, índice, ganho sobre a BOM; barris baixados lidos do exports da Gestão de Gel). Aparece só com catálogo de gel. Item novo "Gel" em "Itens do e-mail", ligado por padrão (quem já tinha a lista gravada recebe o item no fim). Linha do gel no resumo automático e no texto.
- **"Enviar relatório" (janela do dia, ao lado de "Hora a hora"):** pergunta Dia inteiro, Um turno (escolha do turno), Só o gel do dia ou Scrap e perdas; "Copiar para o Outlook" (o mesmo e-mail da aba Relatórios) ou "Abrir na aba Relatórios" (já no tipo, dia e turno). "Só o gel" abre o relatório da própria Gestão de Gel no dia (`#relgel`). "Scrap e perdas": scrap de tubos por turno (Produção), gel do dia e o **Waste (MUV) das ordens que rodaram no dia, por ordem e acumulado da competência** (o Waste não tem valor por dia; o e-mail diz isso). Ordens do dia pela ligação dia ↔ lote (a mesma dos `diasLote` do exports); Waste lido de `perdas-base.json › exports.porOrdem` (competência do mês do dia, ou a mais recente). Só leitura: nada é gravado.
- Teste: `testes/plataforma/enviar-relatorio.cjs` (demonstração, dados fictícios).

## ADM-CENTRAL · Gel e Produção (plataforma 1.8.63)

A Administração grava os formatos com vigência e os locais em `vacutainer-cadastros.json`. Os motores Gel e Produção leem pelo `vacCad.gel` de `comum/bases`. A pesagem usa a vigência da data do fato. A embalagem própria é uma propriedade do local. A falta de cadastro, vigência ou peso necessário deixa o cálculo indisponível.

Novas pesagens guardam o ID e o nome do local. A consulta exibe o nome atual quando o ID resolve e o nome gravado quando o local foi removido. A importação guarda as referências dos IDs antigos no cadastro e preserva os lançamentos originais. Locais de equipamentos inativos ficam fora dos novos lançamentos e continuam disponíveis na consulta.

Na pasta real, a conversão é acionada em Administração › Sistema › **Importar das bases atuais**. Confira a prévia, importe e revise Administração › Gel. A data de corte do scrap entre Gel e Produção continua no cadastro.

## GEL-07 · Gestão de Gel com os números da Produção e relatório completo · Produção 2.6.14, Gestão de Gel 2.42, plataforma 1.8.18 (18/11/2026)

Pedido do responsável: o OEE do Gel deve estar certo e toda a produção deve vir do que foi lançado na Produção; o relatório do Gel deve trazer ordem e lote; a Produção deve abrir o relatório do Gel e das perdas de gel; o relatório do Gel ganha as funções das demais páginas (Copiar para o Outlook etc.).
- **Produção como fonte (decisão do responsável: também os dias antes da data de corte, dentro dos 120 dias do exports):** tubos bons, catálogo e OEE do Gel vêm do `exports` da Produção (`porDiaTurno`: OEE = Σ boa ÷ Σ cap, sem média de taxas; meta ponderada pela capacidade). Sem dado da Produção o OEE fica "—" (ausência não vira zero). Nenhuma fórmula da Produção muda.
- **Proteção de dados (revisão do PR #108):** antes da data de corte, os números da Produção entram só como vista em memória: a base do Gel, o cache local, o backup e os exports continuam com o registro original do dia (scrap, ordens, turnos, responsável), e o scrap da tela vem sempre desse original, por mais que a leitura da Produção se repita. Salvar o dia no Gel grava um registro novo, como antes. A partir do corte, o dia é o da Produção (GEL-02/GEL-06). A meta do OEE é a da Produção nos mesmos dias e turno do OEE mostrado (relatório, registro, painel do dia); painéis sem período próprio usam os últimos 30 dias.
- **Relatório do Gel:** coluna "OP · lote" em Por dia e Pesagens (tela e PDF) e quadro "Ordens e lotes do período" (dias em que o lote rodou, mesma regra do GEL-06). Botões novos: Texto, Copiar para o Outlook (`vacEmail` comum, com comentário), Imprimir e Excel (abas Resumo, Por dia, Por turno, Pesagens, Ordens e lotes).
- **Link direto do Gel:** `#relgel&de=AAAA-MM-DD&ate=AAAA-MM-DD[&foco=perdas]` abre o relatório da própria Gestão de Gel (não uma cópia) no período; `perdas` = indicadores, Paretos por equipamento e motivo, tipo de descarte, equipamento × descarte/motivo e pesagens.
- **Produção:** "Relatório do Gel ↗" e "Perdas de gel ↗" no detalhe do turno com catálogo de gel (dia do turno) e na aba Relatórios (período do tipo escolhido: dia, semana, mês, intervalo).
- **Casca (modulo/core/runtime):** um link entre módulos já adaptado ao endereço da plataforma (`…#/módulo?rota=…`) é aberto pela casca; antes o quadro do módulo abria outra plataforma dentro dele (afetava também o "Editar na Produção ↗" do GEL-06).
- Teste: `testes/plataforma/gel-relatorio.cjs` (demonstração, dados fictícios).

## GEL-06 · scrap de gel lançado na Produção · Produção 2.6.13, Gestão de Gel 2.41, plataforma 1.8.17 (18/11/2026)

Pedido do responsável: o "Registrar scrap" da Gestão de Gel passa para a Produção; na Gestão de Gel fica só a consulta. Usa o que já existia (GEL-02/03/05): o registro do turno (`ps.gelScrap`, base da Produção) vai no `exports.porDiaTurno[].gel` e, a partir de "Gel lido da Produção a partir de" (Administração › Parâmetros › Gestão de Gel), a Gestão de Gel monta o dia com o exports. Nenhuma fórmula, campo ou estrutura de base muda.
- **Produção › Lançamento › detalhe do turno:** botão "Scrap gel" abaixo do "Editar scrap", com o resumo (Tubos · Barril · Purga kg, "sem scrap" ou "sem registro"). Aparece quando o turno produziu catálogo que usa gel; fica desabilitado, com o motivo, sem equipamento de gel na Administração › Equipamentos, antes da data de corte (o dia ainda é da Gestão de Gel) ou com o turno fechado. Mesma regra no "Lançar meu turno".
- **Link direto:** `#dia=AAAA-MM-DD&turno=CÓDIGO` abre o Lançamento do dia com o turno aberto.
- **Gestão de Gel (dias a partir do corte, só consulta):** "Lançado na Produção neste dia" com tubos bons por catálogo, OP e lote (exports.porOrdem); aviso quando o catálogo lançado na Produção não está no cadastro do Gel (antes os tubos sumiam do teórico sem aviso); em cada turno, as pesagens lançadas e "Editar na Produção ↗".
- Teste: `testes/plataforma/gel-producao.cjs` (equipamento de gel e data de corte simulados só na memória).

## KKBC-02 · competência da KKBC amarrada à Produção · Waste 1.12.17, plataforma 1.8.16 (18/11/2026)

A lista da KKBC_ORD copiada do SAP não traz data: antes, todas as ordens recebiam o "Mês de referência" da tela, e um mês errado levava a ordem para a competência errada sem aviso.
- **Regra (só leitura dos exports, nada recalculado, nenhum campo novo nas linhas):** para cada ordem, (1) MB51 (`ordens-base.json › exports.porOrdem.competencia`): o mês da tela vale se for uma das competências da ordem; se ela tem uma só e é outra, vale a do MB51 ("ajustada"); com várias e nenhuma igual, a mais recente, marcada "conferir"; (2) sem MB51, o mês da ordem no Plano do mês (`oee-vacutainer-base.json › exports.porOrdem.mes`), com a mesma regra; (3) sem os dois, o mês da tela.
- **Prévia:** coluna Competência por ordem (com a fonte), aviso "N ordem(ns) com a competência ajustada pela Produção (a tela dizia …)" e a opção "Usar o mês da tela para todas as ordens". O mês da tela só é obrigatório se alguma ordem não tiver MB51 nem plano.
- **Arquivo com a coluna de mês:** vale o mês do arquivo; a prévia só avisa quando ele não é uma das competências da ordem na Produção.
- Teste: `testes/plataforma/kkbc-competencia.cjs` (ordem e lista fictícias).

## TUR-04 · turno com horário diferente no sábado · Administração 1.9.50, Produção 2.6.12, plataforma 1.8.15 (18/11/2026)

Pedido do responsável: no sábado não há revezamento; o turno trabalha 1 h a menos (1º turno 06:00–13:30, 2º 13:30–21:00).
- **Cadastro (`vacutainer-cadastros.json › turnos[].vigencias[]`, sem campo novo):** um turno pode ter **mais de uma linha no mesmo período** (mesmo `de`), cada uma com os próprios `inicio`, `fim`, `dias`, pausas e intervalos. Regra: o mesmo dia da semana não pode estar em duas linhas que se sobrepõem no tempo (`vigErrosTurno`, por dia; antes a regra recusava qualquer sobreposição de datas).
- **Administração › Turnos:** a vigência nova ganha "+ Horário para outros dias" (linha nova com os dias que sobraram, ex.: Sáb). O dia já marcado numa linha fica desabilitado nas outras do mesmo período. "+ Nova vigência" copia todas as linhas do período anterior e encerra todas na véspera. Remover/desativar uma linha que tem irmã no período não mexe no período anterior. A vigência gravada continua imutável (regra 1.7).
- **Leitura comum `vacTurnosEm(data)`:** devolve a linha que tem o dia da semana da data (sem nenhuma, a vigência mais recente, como antes).
- **Produção:** a sincronização casa cada versão pelo início **e** pelos dias (`validFrom` + `weekdays`); o motor já escolhia a versão pelo dia da semana (`shiftVersionAt`). O dia novo de sábado nasce com a janela do sábado, os intervalos do sábado e a meta de cada hora pela fórmula de sempre (PPH × minutos × OEE meta): a meta diária oficial do sábado fica menor sozinha. Dias já lançados guardam o próprio turno (usar "Restaurar intervalos padrão" num sábado futuro já criado).
- Teste: `testes/plataforma/turno-sabado.cjs`.

## Abas agrupadas da Produção · Produção 2.6.11, plataforma 1.8.14 (18/11/2026)

Proposta A aprovada pelo responsável. As telas são as mesmas; só mudam de lugar (nenhum número, filtro, relatório ou export muda).
- **Barra da casca (11 abas):** Lançamento · Pendências · Visão Geral · Resultados · Paradas · Plano do mês · Ordens e lotes · Relatórios · SQDCP · Equipamentos · ⚙ Config.
- **Ordens e lotes** (`ordens`): Ordens produzidas · Ordens (plano do mês) · Conciliação · Histórico de competências · Lotes (MES) · Importar ↗. "Ordens (plano do mês)" e "Lotes (MES)" abrem dentro da aba (`Ord.sub = 'plano' | 'lotes'`, com as views `plan` e `lots` de sempre); antes "Ordens (plano do mês)" saía para o Plano do mês e a barra sumia.
- **Resultados** (`history`): Histórico (dia a dia) · Semanal · Mensal. **Paradas** (`stops`): Análise · Linha do tempo. A escolha fica em `App.prefs.grpSub` (por pessoa).
- A barra de escolha (`GrpAbas.barra`) fica separada no topo da página, fora do cartão de filtros, e sempre à vista.
- **Endereços antigos:** `weekly`, `monthly`, `timeline` e `lots` (go, `?tab=`, `#aba=`) abrem a aba do grupo já na tela certa (`GrpAbas.normalizar`). Guia, tabelas e a atualização automática da Linha do tempo usam a tela aberta (`GrpAbas.rota()`).
- **Casca:** a Produção publica a aba aberta (`App.tab`, lido por `vacPagina.info().aba`) e a casca acompanha o destaque quando a página troca de aba sozinha (só o destaque; não navega de novo).
- **Plano do mês:** a tela usa segunda a sábado quando o plano não tem `workdays` gravado, o mesmo padrão do cálculo (`Engine`); antes a tela quebrava na demonstração.
- Teste: `testes/plataforma/abas-agrupadas.cjs`.

## Ajustes da casca e do Lançamento · Produção 2.6.10, plataforma 1.8.13 (18/11/2026)

- **Sem "Imprimir módulo"** na barra de comandos da casca (pedido do responsável: a impressão certa fica em Relatórios). Ctrl+P continua imprimindo a página ativa.
- **Abas da Produção na casca:** `vacPagina.abas()` passa a publicar as abas visíveis (`visibleRoutes`), não a lista completa de rotas. Saem Painel (= Visão Geral, já escondido na página desde 2.6.3) e Hora a hora (agora no Lançamento); as abas escondidas pela pessoa também deixam de aparecer. Os endereços antigos continuam abrindo.
- **Lançamento:** nenhum turno aberto por padrão; clicar abre o detalhe, clicar de novo fecha, clicar em outro troca. A escolha vale enquanto a página está aberta (`TurnoResumo.sel`, não é mais gravada nas preferências).

## LANC-02 · Lançamento unificado · Produção 2.6.9, plataforma 1.8.12 (18/11/2026)

Layout aprovado pelo responsável: as abas Lançamento e Hora a hora viram uma só (LANÇAMENTO). Nenhum número, fórmula, turno ou export muda; as telas usam o mesmo cálculo (`Engine.computeDay`).
- **Turnos lado a lado:** os cartões de resumo de todos os turnos do dia ficam numa linha, inclusive o turno não produtivo do cadastro (ex.: 3º turno), mesmo sem produção. Clicar abre o detalhe; clicar de novo fecha; outro troca (`App.prefs.lcTurno`, por pessoa).
- **Detalhe do turno:** faixa com catálogo, responsável, produção dentro do turno × meta, tempo planejado, scrap (Editar), paradas, OEE reportado, OEE real e D · P · Q. Embaixo, 1/3 "Uma vez por turno" (Segurança, Qualidade, ABONO/REVEZAMENTO com "Turno sem produção", Observações do turno) e 2/3 o hora a hora do turno (`hhLinhas`/`hhLigar`, as mesmas linhas e o mesmo comportamento da grade do dia: "Produção total do turno" no topo, todas as colunas, "ligado"; lançado pelo total, as horas ficam em cinza e as paradas continuam lançáveis). O gráfico "Atendimento hora a hora" fica embaixo, recolhível (`App.prefs.lcGraf`).
- **3º turno (não produtivo):** o detalhe junta "Habilitar 3º turno neste dia" (TUR-02, sem mudança) e a produção fora do turno, agora só da janela do dia escolhido (antes juntava os trechos dos dias vizinhos). Trechos de outro dia que contam neste dia aparecem numa linha de texto.
- **Faixa de indicadores:** um card "Produção · <turno>" por turno (r.good e r.metaOp do turno, editável em Editar cards). "Produção registrada no servidor" fica ao lado de "Lotes do dia".
- **Hora a hora:** sai da navegação. O endereço continua (links antigos e "Ver o dia inteiro (24 h)" na barra do dia, que abre a visão Dia (24 h)).
- **Responsável sugerido:** com o campo vazio, mostra o responsável mais frequente do mesmo turno (código) nos últimos 10 lançamentos, empate para o mais recente. Só grava quando a pessoa confirma ou altera.
- **Segurança e qualidade:** Segurança em verde (#16803C, escudo) e Qualidade em azul (#1769D2, selo), as cores do SQDCP. Os campos só aparecem com "Sim". Campo opcional novo `sqdcp.qn.problema` (texto até 120, autorizado pelo responsável), escolhido na lista `settings.qnProblemas` (Configurações › Problemas de QN, um por linha); o campo "Resumo operacional" passa a se chamar Observação (mesmo campo `resumo`). Ao salvar, o formulário mostra "✓ Salvo · último registro: quem · quando".
- Teste: `testes/plataforma/lancamento-unificado.cjs` (3º turno não produtivo e dias anteriores fictícios só na memória da página).

## Semáforo sem amarelo e Parâmetros por cartão · plataforma 1.8.10, Administração 1.9.49, Produção 2.6.8 (18/11/2026)

- **Novo parâmetro opcional `parametros.semaforoAmarelo`** (autorizado pelo responsável): `false` = só verde e vermelho; sem o campo, como antes (com amarelo). A regra comum `vacSemaforo` (igual nas nove páginas) usa o verde como início do amarelo quando ele está desligado; a Produção recebe `semaphore.yellow = green` pelo CadSync e esconde "atenção" nas legendas; a Visão da linha esconde "Atenção" na legenda. Metas de OEE com semáforo próprio continuam com as faixas delas.
- **Administração › Parâmetros:** cada cartão (Parâmetros gerais, Semáforo, Produção e Gel) tem o próprio Salvar no topo, e a mensagem aparece logo abaixo dele. O Semáforo ganha "Usar amarelo (atenção)" e a prévia das faixas ao vivo. Com amarelo, ele continua precisando começar abaixo do verde.
- **Avisos flutuantes (toast) dentro da plataforma:** o quadro de cada página tem a altura do conteúdo, e o aviso "fixo embaixo" ficava no fim da rolagem. O runtime da casca reposiciona os avisos fixos ancorados embaixo para a parte visível da tela, acompanhando a rolagem. O texto e a duração não mudam.
- Teste: `testes/plataforma/parametros-semaforo.cjs`.

## Tela de entrada · plataforma 1.8.9 (18/11/2026)

Pedido do responsável: ao abrir, a plataforma só aparece depois do login ou da escolha "Entrar só para consulta".
- **Casca (`modulo/App`):** tela de entrada em três passos: abrindo; sem pasta (Conectar ou Reconectar a pasta da linha); login. Fundo `Marca/login.png` ou `login.svg` desfocado, ou o azul da marca. Botões "Entrar só para consulta" e "Ver a demonstração". Ao entrar, a plataforma abre na página que estava no endereço.
- **O login continua sendo do `vacLogin`** (contrato: a casca não cria sessão). No passo login, a casca abre a Administração atrás da tela e chama `vacAutenticacao.porta(true)` (comum/interface): a Administração mostra só a janela de login, centrada e com o fundo transparente, sobre a tela de entrada. Primeiro acesso, troca de senha e bloqueio por erros não mudam. Sessão e senha: [SENHA-4](#senha-4--senha-de-4-números-e-sessão-sem-prazo--01012027).
- **Consulta:** `sessionStorage vac.platform.consulta = 1`, só nesta aba do navegador. `vacAppHost.consulta` informa as páginas, e `vacLogin.dispensado()` não abre a janela de login nelas. Sem sessão, nada é gravado (`vacPodeAqui`), como antes. O login pode ser feito depois, pelo botão da pessoa no alto.
- **Fora da tela:** demonstração e testes automáticos (mesma regra do `vacLogin`: `navigator.webdriver`, salvo `vac.login.forcar = 1`).
- **Revisão do PR #103 (plataforma 1.8.11):** pasta lida sem cadastro válido mostra "Cadastro não encontrado", com "Escolher outra pasta" e "Entrar só para consulta", em vez de ficar em "abrindo". No modo consulta, `vacLogin` só deixa de abrir a janela automática; o login pedido pela pessoa (`vacAutenticacao.abrir` e `vacPagina.autenticar`, com `pedido: true`) continua aberto.
- **Login pedido na consulta (LOGIN-PEDIDO, plataforma 4.0.12, 27/12/2026):** vale para todo botão que abre o login, não só o avatar. "Entrar com o ID" (Visão da linha › Situação da linha) e "Minha área › Entrar" fechavam sozinhos em até 20 s, com o ID digitado. Na consulta a janela tem **Cancelar** em todos os passos, inclusive em pasta sem cadastro; o foco volta ao botão que a abriu. Se alguém entra por outra aba ou pelo avatar, ela fecha; Trocar usuário só vale para a sessão em que foi aberto. O módulo se redesenha ao ligar a pasta: se troca o botão (`data-vac-entrar`) entre apertar e soltar, o clique vale do mesmo jeito. Ao criar ou trocar a senha, a janela só fecha ou segue com a gravação confirmada na pasta; até lá mostra "Gravando na pasta da linha", com os botões desligados. Em teste automático a janela pedida ainda fecha (`navigator.webdriver`): para testá-la, o navegador se apresenta como o de uma pessoa. Teste: `login-pedido-consulta`.
- Teste: `testes/plataforma/entrada.cjs` (pasta e pessoa fictícias; login com ID e senha, consulta, demonstração).

## IMP-01 · conferência das importações por período · Administração 1.9.47, plataforma 1.8.7 (17/11/2026)

- **Exports (campos opcionais, autorizados pelo responsável em 17/11/2026):** cada item de `exports.importacoes` ganha `lidas`, `gravadas`, `duplicadas` e `rejeitadas` (número ou `null` quando o importador não guarda). Só o que já estava gravado na base de cada página; nada é recalculado. Produção 2.6.5 (MES: linhas encontradas, caixas, linhas ignoradas; planilhas: encontradas, novas + atualizadas, repetidas de paradas, inválidas), Paradas 1.2.16 (novas + atualizadas, erros), Gel 2.40 (linhas do relatório), Waste 1.12.16 (importadas, rejeitadas). `exportsVersion` não muda: leitores antigos ignoram os campos.
- **Frequência e prazo por fonte** (Importações › Importação por página › "Frequência e prazo de cada importação"): `portal-base.json › config.importacao = { <fonte>: { freq: 'diaria'|'semanal'|'mensal'|'nao', prazo } }`; sem configuração, o padrão: MES, Forms e LPs diárias com prazo 1; MB51 e COOIS semanais com prazo 1; KKBC_ORD mensal com prazo 10 dias após o fim do mês; plano do PCP mensal até o dia 5. Fonte mensal só aceita mensal ou não obrigatória. Gravação pela fila da Administração, com a edição liberada.
- **Conferência por período** (`impGrade`): Ontem, Últimos 7 dias, Mês atual ou Personalizado (até 62 dias). Grade fonte × dia operacional (06:00–06:00) para as diárias e semanais e competência para as mensais. Estados: coberto, parcial/desatualizado, falta (prazo vencido), no prazo, não obrigatória e sem leitura (página não lida; nunca vira zero nem completo). Resumo de dias completos, parciais e com falta; clique no dia mostra as importações e as contagens. O resumo do dia e a tabela da sequência passam a seguir a frequência configurada.
- **Revisão do PR #101 (Produção 2.6.6, Administração 1.9.48, plataforma 1.8.8):** a Produção publica `planosMeses` (meses com plano do PCP gravado); o plano conta pela competência gravada, não pela data da importação. As contagens do período somam só as importações que cobrem os dias (ou as competências) do período, as mesmas do detalhe do dia.
- Teste: `testes/plataforma/importacoes-periodo.cjs`; `testes/timportacao.js` lê a sequência por `#impSeq`. Cenário da demonstração regravado com os exports novos.

## Piloto incorporado à Visão da linha · Linha 360° 1.3.0, plataforma 1.8.6 (17/11/2026)

O Piloto de consulta (1.2.0) foi retirado a pedido do responsável, por repetir a Visão da linha. A ficha do ponto da Visão da linha (`fichaPonto`) recebeu o que só o piloto tinha: checklists previstos agora (`#fCk`), pessoas do posto por turno (`#fPes`), fontes de cada número (`fontesHtml`, `#fFontes`; página não lida = "sem dados") e a etiqueta do recorte de cada bloco (`secRc`: no período · agora · cadastro). Só leitura, como antes: nada novo é gravado e nenhum número muda. `ir()` leva aba desconhecida (ex.: o link antigo `#/linha?tab=piloto`) para a Visão da linha. Teste: `testes/plataforma/linha-ficha.cjs` (substitui `linha-piloto.cjs`).

## Equipamentos do MES e conexão da Administração · Administração 1.9.46, plataforma 1.8.5 (17/11/2026)

- **Campos novos, opcionais, no cadastro de equipamentos** (autorizados pelo responsável em 17/11/2026): `codigoMes` (Resource Name do MES; prefixo das TAGs; não repete), `departamento`, `centroTrabalho` (Work Center). Equipamento antigo sem eles continua válido. O código EQ continua o identificador.
- **Importar › Equipamentos (MES)** (`EqMes`, `cadImportarEqMes`): cola Resource Name · Description · Department · Work Center · Resource Type. Liga por Código MES, outro nome ou nome igual; "1 - Collection" é o registro LINHA. Parecido pelo nome só vira sugestão ("confira"); empate ou pouco parecido fica para escolher. Description substitui o nome (desmarcável por linha) e o nome anterior vai para Outros nomes (de-para da Paradas). "+ Novo equipamento" recebe o próximo EQ. Nada é apagado; tudo pela fila do cadastro (backup e auditoria, origem "planilha do MES").
- **Editar visível**: botão Editar/Ver em cada linha das listas de cadastro; edição bloqueada mostra o motivo (mesma regra de `Cad.podeEditar`, via `Cad.motivoEdicao`) com "Desbloquear edição" ou "Conectar agora".
- **ADM-01**: a conexão da Administração que falha guarda o motivo (`Store.motivo`: permissão, leitura ou falta de `00. Bases/portal-base.json`) e `vacPagina.conectar` avisa a casca, que mostra "Tentar conexão novamente". O aviso "Sem a pasta da rede" traz o motivo e "Conectar agora". O pedido para criar `portal-base.json` explica que, com backup, restaurar é melhor.
- Teste: `testes/plataforma/equipamentos-mes.cjs`.

## Semáforo só pelas faixas configuradas · Produção 2.6.4, Waste 1.12.15, plataforma 1.8.4 (17/11/2026)

Revisão do PR #98: a cor passa a sair só das faixas do semáforo (Administração › Parâmetros, copiadas para a Produção). Antes, "atingiu a meta" virava verde mesmo com o verde configurado acima de 100% (ex.: verde 110%, 105% da meta saía verde no gráfico e amarelo no cartão). Vale para `Charts.combo` (maior e menor é melhor), OEE do período, OEE do dia, resumo e cartão do turno, `BarChart` da Visão da linha e MUV do Waste (estado e tendência). Meta zero ou negativa: atingiu ou não. Com verde em 100% (padrão) nada muda. Teste: `testes/plataforma/semaforo.cjs`.

## Lançamento mais enxuto · Produção 2.6.3, plataforma 1.8.3 (17/11/2026)

- **Scrap (total)** no topo do Lançamento (`ScrapDia`): `r.scrap` e `r.scrapPct` do cálculo (soma dos turnos ou total diário, mesmo % do card Qualidade). Sem meta de scrap na Produção: card neutro. Nada lançado: "—" (contrato 1); lançamento parcial diz qual turno falta. Entra no Editar cards.
- **OEE do dia** (gráfico por hora) passa a constar no Editar cards (`KC.filtrar(html, extras)`, chave `KC.OEE_DIA`) e pode ser desligado; barras pelo semáforo contra a meta de OEE do dia.
- **Turnos em resumo** (`TurnoResumo`): resumo de cada turno lado a lado (produção × meta, OEE, paradas, scrap, hora a hora); o clicado abre o cartão completo embaixo, clicar no aberto recolhe. Escolha lembrada por dia neste computador (`App.prefs.lcTurno = {date, id}`); sem escolha, abre o turno em lançamento agora ou o primeiro não fechado. Todos os cartões continuam na página (o fechado fica escondido, `section.tl.tr-oculto`); "cartão ↓" abre o turno; impressão abre tudo. Turno não produtivo com caixas segue no cartão próprio abaixo.
- **Cartão do turno** com semáforo de três cores na barra, no % e nas metas de produção e de OEE (lacuna da 1.8.2).
- **Aba Painel** sai da barra: desde a 2.4.31 ela abre a Visão Geral (mesma tela). `#aba=panel` e `go('panel')` continuam abrindo a Visão Geral; visões do Painel seguem dentro dela.
- Só apresentação: números, fórmulas, metas, filtros e bases iguais. Teste: `testes/plataforma/lancamento-183.cjs`.

## Semáforo de três cores · plataforma 1.8.2, Produção 2.6.2, Waste 1.12.14 (17/11/2026)

Indicador com meta segue o semáforo configurado (Produção: `settings.semaphore`, padrão verde ≥ 100 %, atenção ≥ 90 %; demais: `parametros.semaforoVerdePct/semaforoAmareloPct` via `vacSemaforo`): verde na meta, amarelo (atenção) perto dela, vermelho abaixo. Antes, gráficos e alguns cartões eram só verde/vermelho.

- Produção: barras do `Charts.combo` com meta (`metaSem`, também "menor é melhor"), legenda e dica com "atenção"; número dos cartões em amarelo na atenção (`belowCls`); OEE do período (`vgl-oee`); legenda do e-mail.
- Visão da linha: cartões OEE publicado e Produção boa (`semTone`) e gráfico por turno (`BarChart`, prop `semaforo`).
- Waste: estado do MUV e gráfico de tendência com `vacSemaforo(..., {inverso:true})`.
- Só cor: números, metas, fórmulas, filtros e períodos iguais. Fora, por decisão: SQDCP (verde/vermelho por contrato 6), Gel (regra própria dosagem × BOM) e medidores D/P/Q. Desde N-COR, o OEE do Gel, da Administração e da ficha do dia também segue a faixa. Teste: `testes/plataforma/semaforo.cjs`.
- Hora a hora: o bloco Produção total do turno passa a quebrar linha (`.tt-box{white-space:normal}`); antes, a tabela sem quebra deixava o campo sobre o título em 1440 px.

## Ajustes de lançamento · Produção 2.6.1, plataforma 1.8.1 (17/11/2026)

- Gráficos hora a hora (`hhChartOpts`, ritmo por hora e gráfico do e-mail do turno): o período de um turno lançado pelo total leva no eixo o código do turno (`snap.code`, ex.: 2T), não a hora de início; com troca de catálogo, `2T 1/2`, `2T 2/2` (`rotuloIv`).
- Janelas da Produção: `.overlay .kv .v` e `.modal .kv .v` voltam a 15 px (a regra de KPI de `css/brand` deixava a categoria da parada com 28 px).
- E-mail (`vacEmail.pecas.cabecalho`, comum/interface): cabeçalho claro com texto azul-marinho; ver `docs/DESIGN_SYSTEM.md` §19.

## Produção total do turno · Produção 2.6.0, plataforma 1.8.0 (17/11/2026)

Para o turno sem hora a hora (sem foto do quadro, servidor fora do ar), o bloco **Produção total do turno** aparece no "Lançar meu turno" e no Hora a hora. Preencher o total bloqueia as horas; lançar uma hora bloqueia o total; apagar o total volta ao hora a hora. Com troca de catálogo, o turno é dividido em **períodos** (hora da troca, catálogo e produção de cada um, com a média por hora).

- **Base (campo novo, opcional, autorizado pelo responsável):** `productionDays[].shifts[].lancamento = { modo: 'total', em, por }`. Sem o campo, o turno é hora a hora, como antes; dias antigos não mudam. Os intervalos do turno viram os períodos (`kind: 'total'`); o catálogo do 1º período é o `initialCatalogId` do turno. `schemaVersion` continua 1.
- **Ações:** `Actions.lancarTotal(dayId, psId, periodos)` e `Actions.voltarHoraAHora(dayId, psId, descartar)`, com auditoria (`field: 'produção total do turno'`). Os períodos precisam cobrir o turno inteiro, sem buraco; da 2ª em diante, com catálogo. Paradas com horário não mudam; paradas só com o tempo vão para o período (ou, na volta, para a hora) que contém a hora em que estavam. Turno ou dia fechado não muda. No modo total, `setIv` (produção e catálogo), `setGoods` (colar), dividir, excluir e mudar horário de intervalo recusam com a mensagem do bloco.
- **Números:** mesmo cálculo de sempre. Produção, capacidade, meta oficial, D, P, Q e OEE iguais aos do turno lançado hora a hora; a meta operacional é arredondada por período e pode ficar um pouco abaixo da soma hora a hora (decisão do responsável). Exports não mudam de chave.
- **Servidor (MES):** sugestões de produção e catálogo não entram num turno lançado pelo total. O Hora a hora e a revisão avisam "existem dados apontados de produção" e oferecem **Trocar o total pelo hora a hora do servidor**: o turno volta às horas e a revisão reabre com as sugestões marcadas para aceitar. `Srv.applyDay` recusa produção em turno pelo total. A prévia da importação lista os dias do arquivo que já têm produção apontada (por hora, pelo total ou resumo), marcando dia ou turno fechado.
- **Teste:** `testes/plataforma/total-turno.cjs` (demonstração). Versão de referência da Produção em `ferramenta/verificar`: 2.6.0. O cenário da demonstração (`dados/cenario`) não foi regenerado: os exports de Produção, Waste e Linha 360° já estavam em versões anteriores e as chaves não mudaram.

## Escala de espaçamento nos demais módulos · plataforma 1.7.5 (17/11/2026)

Mesma regra da Produção nos blocos `<style>` de Administração (237 valores), Waste (153), Gel (370), Paradas (149), Equipamentos (44), Iniciativas (35) e Linha 360° (68). Mantidos: CSS montado no JavaScript, blocos `@media print` e `@page`, e as regras de relatório impresso (`.rep`, `.printarea`). Projetos não tem bloco `<style>`. Fora do `<style>` cada bloco é idêntico; versões dos motores não mudam. Verificado com 212 capturas antes e depois (todas as abas, 1440 e 1024 px, claro e escuro), sem erro nem rolagem lateral.

Testes ajustados nesta etapa: `testes/tsqdcp_layout.js` volta a rodar (navegador da plataforma) e entra em `npm run test:plataforma`; `testes/ttimeline.js` (CA-13) centraliza o gráfico antes de passar o mouse, porque com a página mais compacta o ponto caía sob um aviso no rodapé da janela.

## Escala de espaçamento na Produção · plataforma 1.7.4 (17/11/2026)

`motor/oee`: 340 valores de padding, margin e gap dos blocos `<style>` convertidos para `var(--sp-N,Npx)`. Ficaram como estavam: o CSS montado no JavaScript (vai para relatórios e Outlook, que não leem `var()`), as 95 regras do SQDCP (A4 paisagem) e os 6 blocos `@media print`. Fora do `<style>` o bloco é idêntico. Versão do motor não muda. Verificado: capturas das 17 abas (1440 e 1024 px, claro e escuro) e o teste de layout do SQDCP rodado com o navegador da plataforma (`testes/tsqdcp_layout.js` ainda abre as páginas antigas e não roda sozinho).

## Escala de espaçamento · plataforma 1.7.3 (17/11/2026)

Tokens `--sp-4` … `--sp-32` em `css/brand` (regras em `docs/DESIGN_SYSTEM.md`, seção 11). `css/kit` e `css/style` passaram a usá-los em padding, margin e gap: 438 valores avulsos convertidos para o passo mais próximo; 32 mantidos (0, 1–3 px, acima de 32 px ou com calc). Só apresentação: nenhum ID, evento, cálculo, filtro ou dado muda. `modulo/App` volta a mostrar a versão da plataforma (`VERSION`, que tinha ficado em 1.7.0 nas entregas 1.7.1 e 1.7.2). Módulos (`motor/*`) ainda com os valores antigos; entram em etapas.

## Favicon e ícones · plataforma 1.7.2 (17/11/2026)

- Favicon: `aplicarFavicon` (modulo/design/marca), chamado em `modulo/main`, testa `Marca/favicon.svg` (nome definido pelo responsável) e só então insere `<link id="vacFavicon" rel="icon">`; sem o arquivo, nada é inserido. A marca continua fora do HTML (`docs/MARCA.md`). Teste: `testes/plataforma/favicon.cjs`.
- Ícones: os ⚠ visíveis viraram `vacIcone('alerta','sm')` (Lucide, a biblioteca do kit): prévia de quantidade da Produção (`bindQtyPreview`, mesmo texto e mesmas regras), marcador "srv" do hora a hora e auditoria do Gel. Sem `vacIcone`, volta o ⚠. Mantidos de propósito: 🔒/🔓 do Portal (decisão do responsável); o ⌕ do botão Buscar e o ⚠ do selo de versão dos módulos, que ficam ocultos dentro da plataforma (a casca tem cabeçalho e busca próprios). Versões dos motores não mudaram.

## Permissões da Linha 360° · plataforma 1.7.1 (17/11/2026)

`VAC_PODE_MAPA.linha` (comum/interface) passa a listar os botões da própria Linha 360°; antes apontava para os de Equipamentos, que não existem na página, e nada ficava desligado na tela (a gravação já era barrada pela casca). A permissão continua sendo a do módulo `equip` (`VAC_PODE_MOD`); nenhum perfil ou ação nova no Portal. Opção A do responsável: **lançar** = marcar e desfazer checklist e salvar o posto; **configurar** = editar posições, desenhar e salvar áreas, salvar pontos e equipamentos, cadastrar, editar e desativar checklist. Sem sessão na plataforma, tudo desligado. Teste: `testes/tpermissoes.js` (telas Checklists, Pessoas e postos, Configuração e Piloto).

**Mudar o dia da limpeza (CIL-08, decisão do responsável, 22/12/2026: "Líder pode arrastar"; o Supervisor também, na mesma data).** Movem e desfazem os perfis `LIDER` e `SUP` e quem tem `configurar` (`vacPodeMoverLimpeza`). Operador, Técnico, Qualidade e os demais só veem, mesmo com `lancar`. O Líder não ganha `lancar` nem `configurar`: criar, editar, desativar e mudar frequência continuam só com `configurar`. Da fila do Líder só sai a mudança de dia; o resto espera quem pode, e ele não cria nem recria a base. A regra vale também ao aplicar a fila, pelo autor da mudança.

**Puxar o dia (mesma decisão).** O Líder puxa o dia para Montar checklist, ajusta a lista e imprime (`vacPodePuxarLimpeza`, permissão `montar` da página, que também vale para quem tem `lancar`). A lista fica só na tela: executar continua com `lancar` e salvar para todos, com `configurar`. O Supervisor não puxa.

**O que a casca confere na gravação do Líder e do Supervisor (`limpezaConfere`).** Só os campos conhecidos da mudança, com tamanho limitado; o dia dentro do período; a hora até 10 min à frente do relógio da estação (ou logo depois da escolha anterior). Mudança de outra pessoa só sai se estiver na fila deste navegador, igual à de lá e com o nome dela na mudança e na auditoria; `revBy` é sempre de quem está na sessão. O resumo (`exports`) nulo, com forma ou campo desconhecido é recusado; pontos, áreas e postos batem com a base e com as contagens. **Não é conferido:** atrasadas e pendências da limpeza, formulários, checklists, fotos e nomes do cadastro dentro do resumo, que dependem do cálculo da página; a próxima gravação de quem lança refaz tudo. A pessoa é conferida pelo ID: se o nome mudou no cadastro com a mudança ainda na fila, ela grava com o nome que tinha. Só é recusado o nome de outra pessoa do cadastro.

**O que a casca deixa o Líder e o Supervisor gravar** (`soMudaLimpeza`, `limpezaArquivo` e `limpezaConfere`, em `modulo/core/auth`; `mayWrite` continua falso para ele). Só na Linha 360° e só estes arquivos, conferidos contra o que está na pasta:
- `linha360-base.json`: só podem mudar `cil.movidas` (sem apagar nenhuma, com autor que pode mover e linha na auditoria), linhas novas na auditoria, revisão, carimbos e o resumo (`exports`);
- em `00. Backups/Linha360/`: o backup do dia (cópia exata da base, sem trocar o que já existe), o registro de backup (uma linha nova) e o histórico da auditoria (só acréscimo).

Apagar arquivo é recusado, então a retenção de backups espera quem grava a página. Se outra estação grava no meio, a página relê e aplica de novo. O conteúdo do resumo (`exports`) não é recalculado pela casca. Quem não pode gravar e não tem pendência não vê mais "Gravação pendente" ao abrir.

## Linha 360° 1.2.0 · Piloto de consulta (17/11/2026) · encerrado

A aba `piloto` foi retirada na plataforma 1.8.6 (Linha 360° 1.3.0): o que só ela tinha foi para a ficha do ponto da Visão da linha, e o link antigo `#/linha?tab=piloto` abre a Visão da linha. O documento do piloto saiu da árvore em 21/11/2026; o texto continua no Git.

## Rolagem, gráficos e pasta 1.6.0 (17/11/2026)

Plataforma 1.6.0, Waste 1.12.13, Administração 1.9.45. Nenhum número, filtro, cálculo ou base mudou.

- Tela pulando para o topo: a faixa de abas da casca (`ModuleTabs`) usava `scrollIntoView` na aba ativa a cada mudança de tamanho, o que rolava a página inteira até as abas; agora só a faixa rola, na horizontal. O quadro do módulo (`host.resize`) só encolhe depois de 700 ms com o conteúdo menor (redesenho, sincronização) e, ao fechar janela/login, devolve a tela à posição de antes. Importações do Portal rola até a seção do link uma vez, não a cada redesenho.
- `vacGrade` (comum/interface): arrastar pelo ⠿ também entre grupos (`prefs.__mov[cartão] = grupo`; a página redesenhando a grade de origem não duplica o cartão), com rolagem automática perto da borda; gráfico sempre cabe no cartão (sem a largura mínima que gerava rolagem lateral); `data-vg-larg` define a largura padrão; pílula Exibição (`<span data-vg-exibir="área">`, `prefs.__oculto`), por computador.
- Waste: Pareto por componente e por catálogo viram cartões do grupo B (metade cada, por padrão); Exibição em 04 Análises; Comparativos mostra só as ordens do grupo escolhido (a lista de todas as ordens fica em Visão geral › 05).
- Pasta: o handle já ficava salvo; ao reabrir, o Chrome pede permissão de novo. O botão vira "Reconectar pasta" e pede a permissão da pasta lembrada (`requestPermission`), sem abrir o seletor. "Permitir em todas as visitas", quando o Chrome oferece, evita o pedido nas próximas vezes.

## Paradas 1.2.17 e Produção 2.6.7

- **Importação Forms.** Cada lote novo guarda as versões anteriores dos eventos atualizados na própria base de Paradas. O desfazer restaura essas versões, remove inclusões do lote e preserva edições posteriores. Lotes antigos com atualizações e sem versões anteriores ficam disponíveis para consulta. O backup é a fonte para recuperar essas versões antigas. O histórico técnico continua pelo ID do evento.
- **Validação diária.** Os filtros localizam dias, e a revisão inclui todos os eventos de cada dia. A validação guarda uma assinatura dos dados conferidos. Mudanças de duração, classificação, quantidade ou composição do dia exigem nova revisão, inclusive nos exports. Validações antigas sem assinatura aparecem como revisão necessária quando há eventos no dia.
- **Programação e indicadores.** A Produção publica `exports.tempoProgramadoTurnos` para os últimos 120 dias, com `dia`, `turno`, `minutosProgramados`, `semProducao` e `fechado`. O campo é aditivo e deriva de `netMin` da Produção. Paradas usa o turno do filtro e explicita a cobertura. Horários estimados vêm da vigência da data. Paradas não programadas mantêm o turno no tempo planejado. O MTTR histórico continua sendo minutos de parada por registro de quebra. Espera e reparo têm médias próprias sobre os registros preenchidos, com contagem de cobertura.
- **Paradas e planos de ação.** Recorrência aplica o mesmo recorte na tela e no relatório e conta as ocorrências agrupadas. Casos com ação do Planner vinculada à recorrência ou a um de seus eventos continuam visíveis sem novas falhas. A comparação mostra ocorrências por 100 horas estimadas de operação nos 30 dias de cada lado da conclusão, excluindo o dia da conclusão. Ela requer turnos de Produção fechados e dias planejados dentro de períodos de importação do Forms sem rejeições. A decisão de eficácia continua registrada em Iniciativas.
- **Conciliação e Pareto.** O Forms continua sendo a fonte de eventos de Paradas. O melhor vínculo Forms × Produção é escolhido por início, duração e código, e empates, concorrência pelo mesmo evento e registros agrupados com candidatos aparecem para conferência. O Pareto calcula o acumulado sobre todos os itens da dimensão antes de limitar as barras exibidas.

## Linha 360° · menu da planta em Configuração (1.6.0)

Com permissão de configurar a Linha 360°, clique com o botão direito no local desejado. Equipamento e processo ganham um ponto próprio. Checklist e formulário usam o ponto clicado ou ganham um ponto no local livre. Ao clicar sobre uma área, também é possível alterar seu nome, os pontos vinculados e o contorno. Clique num ponto para voltar aos detalhes.

A operação `local` em `linha360-base.json` cria o ponto e o registro associado e atualiza a área na mesma operação da fila. A posição usa porcentagens da planta. O número exibido é atribuído ao criar o ponto sobre a base relida. Os vínculos usam o ID estável do ponto.

Em **Adicionar equipamento**, a Administração atribui o código e abre a ficha do cadastro geral. O campo opcional `pontoLinha360` só sugere o ponto; o vínculo é o gravado em `pontos[].equipamentos` (EQ-ARV-02). Se o cadastro estiver bloqueado para edição, o ponto continua disponível para concluir o cadastro pela ficha após desbloquear.

Em **Configuração**, selecione a área e escolha **Redimensionar área**, ou use o botão direito sobre ela. Arraste os vértices do contorno existente ou clique numa borda para inserir um vértice. **Desfazer** reverte o último ajuste, **Cancelar** descarta a edição e **Salvar contorno** grava o perímetro. O nome e os pontos operacionais vinculados à área continuam preservados.

## FORM-03 · campos do formulário A4 · Linha 360° 1.7.0, plataforma 1.8.56 (23/11/2026)

Pedido do responsável. Campos **aditivos** do item de `formularios` (nada antigo muda de sentido):

- `pontos` (lista de IDs de ponto) e `equipamentos` (lista de códigos do cadastro): o local com várias máquinas e vários equipamentos.
  `ponto` continua com o 1º ponto e `equipamento` com o único equipamento (vazio quando há vários), para quem lia um só. Escolher a área marca
  todos os pontos dela e os equipamentos de cada ponto (área → máquina → equipamento); marcar um ponto traz os equipamentos dele, desmarcar leva.
- `tarefas[].sub` (verdadeiro = subtarefa da tarefa de cima): numeração 5, 5.1, 5.2… na tela e na folha; cada subtarefa tem a sua avaliação
  OK / NC / N/A (pelo id, como os outros itens). Colar várias linhas numa tarefa cria uma tarefa por linha; linha recuada (tab ou 2 espaços),
  numerada 1.1 ou na 2ª coluna do Excel vira subtarefa.
- `obs` (orientação geral): texto livre até 4000 caracteres; o campo e o quadro da folha crescem com o texto (a altura da paginação acompanha).
- `fotos[].marcas[].rot`: rotação em graus (−180 a 180) do retângulo e do círculo, em volta do centro, no editor e na folha.

## GEL-09 · local do descarte · plataforma 1.8.59 (23/11/2026)

Pedido do responsável. Campo **aditivo** `equipamentos[].gel.descs[].local` (texto) no `vacutainer-cadastros.json`: onde o descarte acontece
na máquina (ex.: "Caixa rejeição", "Funil berço", "Purga múltipla – cabeçote A"). Nenhuma conta muda; o registro da pesagem continua
`{e, d, cat, kg, nb, mots}` (equipamento e id do descarte). Produção e Gestão de Gel mostram máquina · local · tipo.

**Trazer das páginas › Só no Gel:** no Gel antigo cada ponto era um equipamento com o local no nome ("TULLIP A - CAIXA REJEIÇÃO - VATU01"),
vários ligados (`portal`) à mesma máquina da Administração. Os pontos da mesma máquina passam a se juntar, cada descarte com o Local tirado
do nome (sem a máquina e sem a etiqueta, ex.: VATU01). Antes, cada ponto sobrescrevia o anterior; quando a máquina já tem descartes e falta
algum ponto do Gel (ou o local), a proposta "Refazer descartes" acrescenta o que falta e mantém o que já está na Administração.

## SCRAP-GEL-PECAS · tubos completos do scrap de gel contam como peças · plataforma 3.2.27 (04/12/2026)

Decisão do responsável (04/12/2026), com autorização explícita para alterar o Q do OEE neste ponto.

- O scrap de gel grava em `ps.gelScrap` (kg). Antes, só `ps.scrap` (peças) alimentava o OEE e o status "informado": lançar só o gel deixava o turno "Não informado" (card, Pendências, alerta de fechamento).
- Agora as pesagens de composição **Tubo completo** (`GEL_COMP_PECA = ['completo']`) contam como peças de scrap do turno: `scrapGelPecas(ps, date[, cat])` = Σ `vacGel.pesagem(...).n`, arredondado. As demais composições (Tubo + gel, Spray, Gel puro, Barril) continuam só em kg. Para incluir outra composição, acrescente-a à constante.
- **Calculado na hora, nunca gravado em `ps.scrap`.** `Engine`: `scrap = ps.scrap + tubos do gel` e `scrapKnown = ps.scrap != null || tubos > 0`. `ps.scrap`/`scrapCat` seguem sendo só o scrap de máquina: editar a máquina não soma duas vezes e corrigir a pesagem corrige o número.
- "Informado" = `scrapInformado(ps, date)` (máquina informada ou ≥ 1 tubo completo no gel). Gel só em kg, ou "sem scrap de gel", não informa peças.
- O card (Lançamento) mostra o total de peças com "inclui N tubo(s) completo(s) do gel", por catálogo e no total do turno, ao lado dos kg de gel.
- Teste: `tgel` (SCRAP-GEL-PECAS).

## MEU-ESPACO · Meu espaço (gestão individual de atividades) · plataformas 1.8.115 a 1.8.121 (28/11/2026)

Plano, decisões e fases: [PLANO-MEU-ESPACO](PLANO-MEU-ESPACO.md).

- **1.8.115 · ST-PRIO:** situações "em validação" e "suspensa" (abertas; a suspensa não conta como atrasada, a vencer nem pendência de prazo) e prioridade "crítica" (chave `critica`) em Iniciativas 1.3.0; a Reunião diária ordena crítica antes de alta; o Waste mostra a ação com prioridade crítica. Testes `status-prioridade` e `core.test.mjs` (ST-PRIO).
- **1.8.116 · fase 1 completa:** saúde da atividade (no prazo, em risco até 3 dias, atrasada, suspensa), peso opcional nas etapas do checklist (sem peso, etapas iguais; com peso em alguma, a sem peso vale 0; soma 0 → 0%), suporte com situação (necessário, solicitado, em atendimento, resolvido) e impacto, com histórico, próximos passos e comentário para o relatório (campos `proximosPassos`, `comentarioPublico`), aviso "sem atualização há 7 dias". Teste `meu-espaco-f1`.
- **1.8.117 · fase 2:** Meu dia (escolha do dia com ☀, sugestões atrasada/em risco/suporte, trazer as abertas do dia anterior), caixa de entrada (guardar, virar atividade pessoal, descartar), matriz urgente × importante (automático pela saúde e pela prioridade, ajuste por pessoa), calendário do mês e da semana (prazo, feita e retorno do suporte) e filtros salvos na aba Ações. Bloco aditivo `pessoal[<ID>]` na base de Iniciativas (operação `pes`), só da própria pessoa, fora dos exports e da busca. Teste `meu-espaco-f2` (inclui 360 e 1440 px).
- **1.8.118 · fase 3:** central de relatórios na Minha área › Relatórios: modelos (status, resumo executivo, entregas, pedidos de suporte, uma atividade), seções escolhidas, período relativo (semana atual/anterior, 14 dias, mês atual/anterior, calculado na hora), prévia numa moldura sem scripts, Outlook, PDF e Excel (`vacXlsxTabela`), presets com nome (guardam o período relativo), histórico dos 30 últimos emitidos com o documento, a configuração, o período e a versão do molde (não muda depois de editar), e comparação dos indicadores com um relatório anterior. O relatório por projeto entra na fase 4. Teste `meu-espaco-f3`.
- **1.8.119 · fase 4, E15 parte 1:** aba Iniciativas › Projetos (nome, objetivo, dono pelo ID, prazo, situação ativo/pausado/concluído/cancelado; operação `proj`, lista `projetos` aditiva na base de Iniciativas, sem base nova), campo `projeto` na ação (formulário e "+ Ação do projeto"), progresso pelo método explícito (média das ações ligadas sem canceladas e sem atividades pessoais; sem progresso conta 0; concluída 100), exports `projetos` e `acoes[].projeto`, relatório "Um projeto" na central de relatórios e link da página Projetos para a lista. Cronograma, marcos e investimento ficam para as próximas partes do E15. Teste `meu-espaco-f4`.
- **1.8.120 · fase 5:** decisões registradas no projeto (quem decidiu pelo ID) e entregas com métrica (antes, depois, unidade, fonte; operação `pjItem`), portfólio de entregas em Projetos com diferença depois − antes e totais por unidade (sem unidade não soma; número inválido recusado), decisões e entregas no relatório do projeto; diário de trabalho (Minha área › Diário) e nota privada na ação no bloco pessoal (decisão 2: filtro por pessoa, sem cifra), fora de relatórios, busca e exports. Teste `meu-espaco-f5`.
- **1.8.121 · fase 6:** evidência como arquivo na pasta da rede (`Iniciativas/Anexos/<ação>/`, sem sobrescrever: nome_2), a base guarda só a referência (caminho, nome, tamanho, tipo); prévia só de PDF, imagem e texto com o tipo fixado (C24), o resto é baixado; arquivo que sumiu avisa; limite de 20 MB; sem pasta (consulta ou demonstração) o botão fica desligado. Teste `meu-espaco-f6`. Com isso as fases 0 a 6 do plano estão feitas; seguem para a homologação com dados reais (H03).

## MOD-01 · Modelos de checklist e formulários editados no celular ADM · Linha 360° 3.10.0, plataforma 3.2.109, Linha 2.36.0 (18/12/2026)

Fase 1 do pedido "Checklist e formulários" (substituir o checklist em papel): o ADM edita os modelos no celular, a plataforma aprova, e a versão oficial chega a todos os celulares. Execução, foto, marcação e carimbo ficam na fase 2 ([PENDENCIAS](../PENDENCIAS.md)). Fluxo e quem vê o quê: [CELULAR/LEIAME.md › Checklist e formulários](../CELULAR/LEIAME.md).

- **Limites liberados (decisão do responsável).** (1) Pergunta da semente muda texto, como fazer, critério, responsável, tempo, nível, GMP, frequência e equipamento; só código e categoria ficam fixos (o CSV continua só com os campos antigos). (2) O ADM cria **categorias** (`cil.categorias`, 2 a 4 letras maiúsculas, nunca recria as da semente) e **parâmetros de Center Line** (código `CLP-<n≥101>`). (3) Formulários ganham o **modelo** (`modelosForm`: nome, tipo, frequência, prazo, tarefas com foto opcional); a lista `formularios` (emitidos) não muda.
- **Base da Linha 360°.** Bloco aditivo: `cil.rev` (versão dos modelos), `cil.categorias`, `cil.propostas` (ids já aprovados) e `modelosForm`; `schemaVersion` não muda; o bloco nasce na primeira operação. Pessoa sempre por ID (`atualizadoPorId`, `porId`).
- **Pacote oficial** `linha-modelos` v1 (`ModelosEnv`): catálogo completo e resolvido (semente + alterações), `rev`, `aprovadas`; QR em partes `MT1` ou `modelos-linha.json`. O celular recusa pacote de `rev` menor (ou mesma `rev` com `geradoEm` igual ou menor).
- **Proposta** `linha-modelos-proposta` v1: `{id, base, baseEm, porId, mudancas:[{alvo, ref, tipo, chave?, campos:{campo:[de,para]}}]}`. Pergunta nova e Center Line novo levam `chave` estável; o código é dado pela plataforma ao aprovar (dois ADMs não geram o mesmo código; a mesma `chave` reenviada cria uma só). Mudança em algo que a plataforma alterou depois da base fica "em conflito" e pede escolha; sem escolha, a plataforma é mantida. Proposta toda recusada não é registrada.
- **Caixa.** A proposta entra por Importações › Importação via celular (`vacCelCaixa`, tipo `md`, sem gravar base) e é aprovada em Linha 360° › Configuração › Propostas na caixa (permissão `configurar`). Aprovar sobe `cil.rev` e oferece enviar a nova versão ao celular.
- **Drive.** Oficial `Gestao/modelos.json` (token de leitura); proposta `Checklist/proposta-r<base>-<ID do ADM>-<n>.json` (token de gravação, só o ADM). A plataforma não grava no Drive.
- **Assinatura (REP-09, 21/12/2026).** Com a Chave dos modelos (Administração › Parâmetros, `parametros.chaveModelos`; Gerar chave; depois de salva não volta para a tela; auditoria "(oculto)"), `ModelosEnv.assinado()` acrescenta `assinatura` (HMAC-SHA256 hex sobre o JSON canônico do pacote sem esse campo, `MOD_ASSINA`). O celular guarda e repassa, sem a chave; o receptor v6 com `MODELOS_CHAVE` recusa `Gestao/modelos.json` sem assinatura válida ou de rev menor que a do publicado (só se este também conferir). Sem chave, o pacote sai sem assinatura e o diálogo avisa. Passo a passo: [CELULAR/LEIAME.md › Modelos assinados pela plataforma](../CELULAR/LEIAME.md).
- **Testes:** `modelos-catalogo`, `modelos-form`, `modelos-pacote`, `modelos-aprovar`, `modelos-caixa`, `modelos-drive`, `modelos-consulta`, `modelos-rascunho`, `modelos-editor`, `modelos-envio`, `modelos-ponta-a-ponta`, `modelos-assinatura`.
