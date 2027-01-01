# Plano de entregas · janeiro de 2027

Estado: proposta · atualizado 2027-01-01

Pedido do responsável em 01/01/2027: juntar as pendências com as ideias novas. Este plano diz o que será feito, em que ordem e em quanto tempo. **Nenhum código começa antes do sim dele.** Estado de cada item: [PENDENCIAS](../PENDENCIAS.md). Papéis, provas e merge: [FLUXO-AGENTES](FLUXO-AGENTES.md).

## 1. Objetivo

- Cada pessoa registra no próprio celular; o responsável recebe tudo num arquivo só.
- O líder vê as paradas das 9 máquinas, não só as que ele percebeu.
- O celular chega configurado: a pessoa abre o convite, cria a senha e usa.
- O que é alimentado na plataforma volta aos celulares sem QR em cada um.

**Não é objetivo:** mudar a fórmula do OEE, ligar a plataforma à internet ou criar servidor próprio.
**Seria fracasso:** a mesma parada contada duas vezes, a chave do Drive pública de novo ou o operador precisar de mais de 2 toques para marcar uma parada.

## 2. Decisões do responsável (01/01/2027)

| Assunto | Decisão |
|---|---|
| Parada do operador | Só entra no OEE depois que o líder confirma |
| Aparelho | Celular de cada um |
| Senha | 4 dígitos no app e na plataforma; no app, só na primeira vez |
| Inatividade | Nada trava nem volta ao login por tempo |
| Drive | Todos salvam na pasta atual; a pasta `ADM` recebe um arquivo único, por comando dele ou sozinho a cada 6 h |
| Configuração inicial | Link de convite pelo WhatsApp |
| Computador | Acessa o Drive só pelo navegador: baixa e sobe o arquivo à mão |
| Ordem | Base do Drive antes do painel de paradas |

## 3. Caminhos avaliados

| Caminho | A favor | Contra |
|---|---|---|
| Conectividade toda no fim | Telas novas primeiro | Painel parado até a última etapa; envio e entrada do app refeitos |
| **Base do Drive antes do painel (escolhido)** | O painel já nasce compartilhado; aproveita o que existe hoje | Telas novas chegam depois |
| Chave dentro da página publicada | Nenhum passo na configuração | A página é pública; o token antigo vazou assim |

## 4. Desenho

### 4.1 Entrar e ficar aberto

- Plataforma: senha de 4 dígitos, sem sequência nem repetição. Senha de 6 já criada precisa ser refeita (ninguém usa ainda).
- A sessão acaba só em **Sair** ou **Trocar usuário**. A edição do cadastro bloqueia só em **Bloquear**.
- Na virada do turno, uma faixa pergunta "Você ainda é João? Trocar". Não cobre a tela nem impede o uso.
- Continua o bloqueio de 5 minutos depois de 5 senhas erradas.
- Limites: 4 dígitos identificam a pessoa; não são proteção forte. O ADMIN edita o cadastro sem senha, então em computador compartilhado ele deve tocar em **Sair**.

### 4.2 Datas

Barra `‹ Qui, 31/12 ›`; tocar na data abre o calendário. Não passa de hoje.

| Tela | Regra |
|---|---|
| Manutenção | No início, acima da Rotina do dia. Vê e completa qualquer dia guardado no celular. Dia fechado pede Reabrir |
| Operação | Consulta qualquer dia guardado. Turno fechado continua podendo ser reaberto em qualquer dia, como hoje. Lançar turno esquecido passa de 2 para 7 dias atrás |
| Indicadores | Só dias recebidos; dia sem dado aparece apagado |

Mudar um registro já enviado marca "alterado" e reenvia com o mesmo ID.

### 4.3 Drive, convite e chaves

```
celulares ──► Drive (pasta atual) ──► ADM/tudo.json ──► plataforma
    ▲                                                      │
    └──────────── Gestao/ ◄── ADM/atualizacao.json ◄───────┘
```

- **Receptor v9** (Google Apps Script): acrescenta convite, chave por celular, senha, junção, publicação e os formatos novos (parada do operador, tempo do checklist, pedido de ação do NOK). Tudo numa versão só, para o responsável publicar uma vez. As ações da v8 continuam iguais.
- **Página pública:** hoje ela leva a chave de leitura da pasta `Gestao`. Essa chave sai da página antes de o cadastro ser publicado lá; senão os nomes da equipe ficariam públicos.
- **Convite:** um por pessoa, uso único, vence em 7 dias, com código de 6 dígitos. O código serve ao iPhone: o app da Tela de Início não herda o que foi aberto no navegador. Link e código sozinhos não trazem a chave; ela vem na ativação.
- **Chave por celular:** o Drive guarda só o resumo dela. Cancelar um celular não afeta os outros. O token único atual sai quando todos tiverem ativado.
- **Senha no app:** criada na ativação e conferida pelo receptor, com segredo que só ele tem e bloqueio de 5 erros. Não vai para cadastro, arquivo ou QR. É separada da senha da plataforma.
- **Juntar tudo:** botão **Juntar agora** no app ADM e acionador do Google a cada 6 h. `ADM/tudo.json` leva 30 dias de turnos, atendimentos, rotinas, paradas e checklists. Um registro por ID, vale o mais novo. Fotos e PDFs ficam nas pastas deles. Mostra quem não enviou e desde quando. A junção anda em partes e só trava o Drive na gravação final, para não barrar o envio dos celulares.
- **Da plataforma:** **Gerar atualização** cria `atualizacao.json` com cadastro, dia, modelos assinados, mapa e Indicadores. O responsável sobe na pasta `ADM`; o receptor procura arquivo novo a cada 15 min, ou na hora em **Publicar agora** no app ADM, confere e publica em `Gestao/`. Os celulares baixam ao abrir. Entre dois arquivos, vale o de data de geração mais nova. QR no celular ADM fica como plano B.
- A plataforma continua sem acesso à rede: só abre o atalho da pasta e lê ou gera arquivo.

### 4.4 Painel de paradas do operador

```
 ENVASE 02            ● PRODUZINDO
 [ PARADA ]      [ MANUTENÇÃO ]
 [ TROCA DE INSUMO ]  [ OUTRO ]
```

- Um toque inicia, outro volta a produzir. Tocar em outro botão fecha a atual e abre a nova.
- O tempo sai da hora de início guardada, então vale com a tela bloqueada ou o app fechado.
- A máquina é escolhida uma vez e lembrada. Motivo e observação são opcionais, depois da volta.
- Cada botão aponta para um tipo de parada do cadastro, escolhido na Administração. A classificação não muda.
- Esquecida aberta: aviso no fim do turno, com correção da hora.
- Sem sinal, guarda e envia depois, com o ID da parada.

**Líder:** lista "Paradas a confirmar", agrupada por horário.

| Escolha | Efeito |
|---|---|
| Parou a linha | Vira uma parada só no turno, na máquina que causou; entra no OEE |
| Só a máquina | Fica na faixa da máquina da Linha do tempo; fora do OEE |
| Juntar | Une à parada que já existe, do celular ou do computador, sem somar |
| Sem resposta | Aparece no que falta ao fechar o turno; fora do OEE, sem sumir |

Antes de gravar, a Produção compara com todas as paradas daquela hora, também as digitadas no computador. Se houver outra no mesmo horário, pede Juntar ou confirmar que são duas.

Parada que chega com o turno já fechado vai para **Chegaram depois**; entra só se o líder reabrir o turno.

Parada que cruza horas é dividida entre elas. A soma nunca passa da duração da hora. Abaixo do limite de microparada do cadastro, aparece recolhida.

### 4.5 Checklist com cronômetro

- Quem monta escolhe: sem tempo, tempo total ou por atividade; e sequencial ou livre.
- Mostra a atividade de agora, a próxima e quanto falta. **Concluir e ir para a próxima** num toque.
- Passou do previsto: muda de cor e continua contando. Nunca conclui sozinho.
- Pausa com motivo. Em equipe, cada pessoa tem o próprio cronômetro.
- Guarda previsto × real por atividade. Tempo não medido fica vazio, nunca zero.

### 4.6 Lotes e setup nos Indicadores

- Lista: lote, catálogo, início, fim e duração; entre os lotes, o tempo de troca, separado em lote e catálogo.
- Usa o que a Produção já calcula, sem conta nova no celular. Mostra a hora da última importação do servidor.
- Entra junto dos quatro blocos de [IND-BLOCOS](../PENDENCIAS.md#ind-blocos--especificação).

### 4.7 Importação única

- **Importações › Importar tudo:** um arquivo, um resumo por módulo e **Gravar tudo que está certo**.
- Cada módulo grava a própria base, com releitura, backup, fila e confirmação de sempre. Se um falhar, os outros seguem e o resumo diz qual ficou.
- Conflito pede escolha. Importar de novo não duplica.
- A caixa de entrada atual guarda no espaço pequeno do navegador e não conhece paradas de operador. Ela muda para o armazenamento maior antes de receber 30 dias de todos.

## 5. Entregas

Duração em horas corridas, do início ao merge: construir, testar, contestar, parecer e CI. Um revisor por vez.

| Nº | Entrega | Inclui das pendências | Risco | Horas |
|---|---|---|---|---|
| **Onda 1** | **Base firme** | | | **19** |
| 1 | CI mais rápido e confiável | CI-NOVOS-ANTES, CI-ESTAVEL, CI-NAO-VERIFICADO, LINHA-CI-VERDE, MAIN-PROTEGIDA, CI-SO-DOCS | Publicação | 3 |
| 2 | Senha de 4 dígitos e sem trava por tempo | SENHA-PASTA-TRAVADA, MEMORIA-CHEIA | Acesso | 3 |
| 3 | Gravação e leitura sem alarme falso | ESPERA-PRODUCAO, LEITURA-OUTROS, ABONO-GUARDADO | Dados | 5 |
| 4 | Defeitos leves | FOTO-DUPLICADA, LINHA-BAIXA-SOBRA, TEXTOS-PEQUENOS, frase da 4.0.22 em Novidades | Comportamento | 2,5 |
| 5 | Números raros | OEE-CASOS-RAROS, GEL-COR-RESTO | Cálculo | 2,5 |
| 6 | Data nas três telas | | Comportamento | 3 |
| **Onda 2** | **Base do Drive** | | | **17** |
| 7 | Receptor v9: convite, chave por celular e senha | Parte de BK-QR | Acesso | 5 |
| 8 | Receptor v9: juntar a cada 6 h, publicar e formatos novos | | Dados | 4 |
| 9 | Convite no WhatsApp e primeira entrada; chave fora da página pública | Parte de BK-QR | Acesso | 5 |
| 10 | Gerar atualização e distribuir aos celulares | | Dados | 3 |
| **Onda 3** | **Chão de fábrica** | | | **21** |
| 11 | Painel de paradas do operador | PAROU-AGORA | Dados | 4 |
| 12 | Confirmação do líder e entrada na Produção | | Cálculo | 5 |
| 13 | Checklist com cronômetro | CIL-BOTAO | Dados | 5 |
| 14 | Lotes, setup e troca de catálogo nos Indicadores | | Dados | 3 |
| 15 | Indicadores em blocos | IND-BLOCOS, entregas 1 e 2 | Dados | 4 |
| **Onda 4** | **Importar tudo** | | | **9** |
| 16 | Caixa de entrada única, com todos os tipos | RECEBER | Dados | 5 |
| 17 | Distribuir e gravar nos módulos | RECEBER | Dados | 4 |
| **Onda 5** | **Melhorias por página, junto do teste na fábrica** | | | **39** |
| 18 | Manutenção e Paradas | MAN-TEMPO, PARADAS-DIA, N-MTBF | Cálculo | 4 |
| 19 | Parada única, do celular ao Paradas (2 PRs) | PARADA-UNICA | Cálculo | 8 |
| 20 | Reunião e ações | ACAO-EFICAZ, REUNIAO-PAUTA | Comportamento | 4 |
| 21 | Limpeza e checklist | CIL-TROCA, CIL-KAL04, CHK-PEDIDOS, DESAFIO-AVISO | Dados | 5 |
| 22 | Gel e Waste | GEL-DIA-PRODUCAO, GEL-FILTRO-CATALOGO, GEL-QUADRO-DIA, WASTE-LEITURA | Cálculo | 4 |
| 23 | Simulador e mapa | SIM-PLANO-F3, DEC-SIM-SCRAP, MAPA-PULA | Cálculo | 4 |
| 24 | Ajustes pequenos | AJUSTES | Comportamento | 5 |
| 25 | Decisões abertas | D03, D04, D17, D29, D30 | Cálculo | 5 |
| **Onda 6** | **Fechamento** | | | **5** |
| 26 | Demonstração com um mês, teste geral e homologação | DEMO-MES | Todos | 5 |
| | **Total** | | | **110** |

**Dependências:** 7 → 8 → 9 → 10; 8 → 11 → 12; 8 → 13 e 21; 12 → 16 → 17; 12 → 19. As outras podem trocar de lugar.

**Entrega 21:** CHK-PEDIDOS e DESAFIO-AVISO ficam prontos, mas desligados até o teste em celular real; DESAFIO-AVISO também espera a lista de quem recebe. CIL-KAL04 espera a confirmação dos 15 min.

### Como cada entrega anda

Segue o [FLUXO-AGENTES](FLUXO-AGENTES.md), com a estratégia que o chat de administração propôs em 28/12/2026 para gastar menos tokens.

1. **Uma sessão nova por entrega.** Lê só este plano, o fluxo e os blocos dela. Sessão longa relê o histórico a cada mensagem e custa mais.
2. **Um agente por vez:** autor, depois caçador de defeito, depois juiz. Cálculo, acesso e dados levam também o especialista em testes.
3. **Modelo mais capaz** só para causa, desenho, defeito e parecer; o econômico faz texto, Novidades e homologação.
4. **O GitHub roda o teste completo.** Enquanto isso, a próxima entrega é investigada.
5. **Primeiro o que leva ao uso real:** as ondas 1 a 4 vêm antes das melhorias, e a fábrica começa a testar sem esperar a onda 5.
6. Nas entregas 2, 7, 8, 9, 11, 12, 16 e 17, os quatro ensaios obrigatórios de defeito.
7. Parecer aprovado e CI verde: merge, sem esperar o responsável. Tabela curta a cada merge.

## 6. Previsão

Base medida no GitHub: 12 PRs entraram em 27/12/2026, dia de trabalho contínuo, cada um aberto de 0,6 a 3,4 h; o CI leva cerca de 40 min. As entregas daqui são maiores, por isso vão de 2,5 a 8 h. A reserva é de 30%, para devolução do juiz e CI vermelho: 110 h viram 143 h. As datas supõem o sim em 02/01 e 12 h de trabalho por dia.

| Marco | Data |
|---|---|
| Base do Drive pronta (entrega 10) | 05/01 |
| Painel e cronômetro prontos (entrega 13) | 07/01 |
| Importação única (entrega 17) | 09/01 |
| Teste na fábrica começa, com 1 turno | 11/01 |
| **Código completo (entrega 26)** | **13/01** |
| Fim do teste na fábrica | 22/01 |
| **Plataforma finalizada, com as correções do teste** | **26/01** |

Sem parar, 24 h por dia, o código fecharia em 07/01. A data final quase não muda, porque depende do teste na fábrica.

**O que atrasa:** limite de tokens (a pausa de 28 a 31/12 parou tudo por 3 dias; o consumo destas entregas não foi medido), sim pendente na seção 7 e teste na fábrica depois de 11/01. Cada dia parado empurra a data em um dia.

## 7. Autorizações pedidas

Mudam cálculo, permissão, critério ou base. Aprovar o plano "com as recomendações" vale para cada linha; uma recusa tira só aquele item.

| Nº | Item | Recomendação | Entrega |
|---|---|---|---|
| A1 | Sessão sem fim, edição do cadastro sem bloqueio por tempo e senha de 4 dígitos (contrato 4) | Sim, já pedido | 2 |
| A2 | Casos raros do OEE | Turno em branco e meta vazia mostram "—"; produção em hora abonada gera alerta, sem mudar a conta; Pendências olha o período aberto | 5 |
| A3 | Gel: baixa mínima e unidade do desvio | Sem cor de aprovação na baixa mínima; unidade igual à do valor | 5 |
| A4 | Produção: preencher início e fim da parada do celular, hoje vazios, e guardar a pessoa | Sim, só acréscimo | 12 |
| A5 | Lista nova na base da Produção para parada só da máquina, mostrada na Linha do tempo | Sim, separada das paradas do OEE | 12 |
| A6 | Tempo medido na resposta do checklist | Sim, só acréscimo | 13 |
| A7 | IND-BLOCOS | Sim | 15 |
| A8 | N-MTBF: "poucos dados" e sem desconto em dobro | Sim | 18 |
| A9 | DEC-FORMS: data em que o Linha vira a fonte das paradas | Primeiro dia do teste na fábrica | 19 |
| A10 | GEL-DIA-PRODUCAO: resposta "sem scrap" no dia lançado pelo total | Sim | 22 |
| A11 | GEL-QUADRO-DIA: Produção segue o critério do Gel | Sim | 22 |
| A12 | WASTE-LEITURA: dois critérios de cor e fechamento | Sim | 22 |
| A13 | DEC-SIM-SCRAP: usar a performance real | Sim | 23 |
| A14 | D03, D04, D17, D29 e D30 | As recomendações de [PENDENCIAS](../PENDENCIAS.md#3-decisões-suas); D11 fica como está | 25 |
| A15 | Trem de integração: até 3 entregas leves num teste completo só | Sim, nas ondas 1 e 5, com um ensaio antes; a previsão não conta com esse ganho | 4 a 6, 18 a 25 |

## 8. Depende do responsável

Fica para o fim, como ele decidiu. Só o primeiro item trava o uso do Drive real; o código segue com simulador.

1. Publicar o receptor v9 e trocar o token exposto (cerca de 20 min, com passo a passo; estimativa).
2. Ativar o próprio celular e enviar os convites.
3. Testes T2 a T7, turno e líder do piloto.
4. Confirmar na prática: convite no iPhone e no Android, e baixar e subir arquivo no computador da empresa.

## 9. Fora deste plano

- **Espera uso:** MOD-FASE2, SCRAP-CAT, E10c, IND-BLOCOS entrega 3.
- **Espera material:** E7, E12, E13, CIL-SETUP, IMG-01, L360-PDF, SETUP-PROG, MAR-01. "Finalizada", aqui, não inclui o que depende deles.
- **Não fazer e limites conhecidos:** continuam como em [PENDENCIAS](../PENDENCIAS.md).
