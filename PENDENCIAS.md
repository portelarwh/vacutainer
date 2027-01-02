# Pendências · Vacutainer

Estado: vigente · atualizado 2027-01-01

Só o que está aberto. O que ficou pronto sai daqui: a história está no Git, em Administração › Novidades e em [FUNCIONALIDADES](docs/FUNCIONALIDADES.md). Item recusado no [histórico](docs/DECISOES-HISTORICAS.md) ou na lista "Não fazer" só volta com fato novo.

**Situação:** plataforma 4.0.31 e Linha 3.5.0 na main. Ninguém usa ainda. O responsável **aprovou a lista abaixo em 26/12/2026**, com as quatro recomendações e esta ordem. O que só ele pode fazer fica para o fim de todo o processo, por decisão dele em 26/12/2026: token do Drive (BK-QR), computador da empresa (T2-REDE) e os outros testes da lista dele.

**Próximo passo:** o [plano de entregas de janeiro](docs/PLANO-ENTREGAS-2027.md) ordena esta lista com as ideias novas de 01/01/2027. Aprovado em 01/01/2027 e em execução.

Tamanho: P = até meio dia, M = 1 a 2 dias, G = mais de 2 dias (estimativa de trabalho, sem contar a espera do CI).

## Regras de trabalho

- Uma entrega só fica Pronta com testes, versão e limites registrados na PR. PR, CI e merge estão autorizados (22/12/2026), nas condições do fluxo abaixo.
- Mudar cálculo, critério de operação, permissão ou formato de base exige autorização explícita, item por item. Usar cópia de dado real também.
- `app-celular` publica o Linha sozinho a cada merge; não se mescla na main nem se apaga.
- O [corte](docs/CORTE.md) não foi executado. Arquivar histórico por ano só com autorização explícita.
- Microparada: 5 min, mudável só no cadastro. Scrap "Dia (sem turno)" do Gel não se converte para a Produção.
- Limpeza: Líder também puxa o dia, Supervisor também muda, "Sim" marca também as GMP. O setup do equipamento faz parte do setup da linha, sem somar duas vezes. Desafio: no máximo 10 min.
- Parecer externo: reproduzir antes de aceitar; registrar aqui só o que se confirmou.
- Trabalho com agentes, modelo, esforço, Codex, provas, parecer e merge: [FLUXO-AGENTES](docs/FLUXO-AGENTES.md). Os quatro ensaios obrigatórios de defeito estão na seção C (★).
- Teste que falha: achar a causa antes de rodar de novo. Teste novo de duas estações ao mesmo tempo só com relato de uso.
- Não ligar tela nova na fábrica sem desligar o papel ou a planilha que ela substitui.

## 1. Fazer antes do piloto

Na ordem. Vale a pena: **sim** em todos.

| ID | Estado | O que é, ganho e o que falta | Tam. |
|---|---|---|---|
| ESPERA-PRODUCAO | A fazer, defeito leve | **O que é:** o que sobrou da CONFERE-SEM-PRAZO. Na Produção, Gravar de novo, Sincronizar, backup manual, importar e restaurar, troca de base e as gravações de Ordens ainda esperam a pasta sem prazo e sem aviso. Além disso, uma leitura que saiu antes de uma gravação e chega depois dela pode acusar "a base voltou" sem ter voltado; só visto simulado. **Ganho:** a tela diz o que houve, sem alarme falso. | M |
| ABONO-GUARDADO | A testar | **O que é:** abono guardado no navegador e enviado depois de fechar e abrir a página, com produção lançada por outra estação no mesmo horário. Com a página aberta, a base recusa e avisa (78 ordens, 4.0.9); depois de reabrir, ninguém testou. **Ganho:** certeza de que o abono não entra por cima da produção. | P |
| OEE-CASOS-RAROS | A decidir | **O que é:** o que sobrou dos casos raros do OEE. Zero digitado no dia seguinte e virada em branco: mexe na regra da madrugada e precisa de autorização própria. No Início, a meta ausente ainda não diz qual é o dia. Dia sem vigência de meta: as peças entram no OEE do período na Produção e ficam fora na Administração. **Ganho:** nenhum número raro engana. | P |
| LEITURA-OUTROS | A fazer, defeito leve e raro | **O que é:** o que sobrou da LEITURA-ATRASADA (4.0.14), quando a pasta troca no meio de uma leitura. A Administração mostra dados da pasta de antes até a próxima leitura (nos outros quatro módulos, resolvido na 4.0.19: ORIGEM-VOLTA). Na Produção, trocar durante a conferência de uma gravação deixa a pasta nova em conflito falso até reler (nada se perde), e "Descartar e ler a base" pode trazer a base antiga sobre o arquivo aberto. Erro ao reler o cadastro já carregado não avisa. Gravar antes de o cadastro carregar publica o resumo sem OEE até a gravação seguinte: outras páginas mostram "–", nunca número errado. **Ganho:** trocar de pasta sem tela velha. | M |
| RELER-DEPOIS | A fazer, entrega 3 | **O que é:** reler a base uns 4 s depois de gravar em Equipamentos, Iniciativas e Linha 360°. Hoje elas só releem quando a pessoa volta à janela ou na próxima gravação. Se outra estação gravar por cima no mesmo instante, a tela demora a perceber. Paradas e turnos do celular, na Produção, já voltam a pendente sozinhos (4.0.30). **Ganho:** gravação coberta por outra estação aparece em segundos. | P |
| GEL-COR-RESTO | A fazer, leve | **O que é:** o que sobrou da cor do Gel: `metasOee.semaforo*` ficou sem uso no cadastro. **Ganho:** cadastro sem campo morto. | P |
| PLANO-3-DIAS | A fazer, leve | **O que é:** Produção › Plano do mês só mostra ritmo e projeção a partir de 3 dias decorridos. O resumo publicado (`exports.planoMes`) leva o ritmo desde o 1º dia, e o celular o mostra (Gestão). **Ganho:** a mesma regra nos dois lugares. | P |
| MTBF-MES-ANTIGO | A decidir, raro | **O que é:** mês que já saiu dos 120 dias que a Produção publica, sem o Forms importado e com poucas paradas lançadas à mão, passa a mostrar "poucos dados" no MTBF, mesmo que antes mostrasse o número. **Ganho:** o número do mês fechado não some. | P |
| INICIO-DIA-SEM-META | A fazer, leve | **O que é:** o Início não diz qual dia está sem meta. Sobra da entrega 5. **Ganho:** a pessoa vai direto ao dia que falta. | P |

## Controles do fluxo

Seção E do [FLUXO-AGENTES](docs/FLUXO-AGENTES.md). Correm ao lado da lista 1 e não mudam o produto.

| Nº | ID | Estado | O que é e o que falta | Tam. |
|---|---|---|---|---|
| 1 | CI-TEMPO | Feito, [PR 449](https://github.com/portelarwh/vacutainer/pull/449) | Testes da plataforma em 12 partes divididas pelo tempo medido (`scripts/tempos-testes.json`). Medido no PR: a parte mais longa caiu de 57 para 34 min. Em 31/12/2026 uma máquina 2,9 vezes mais lenta foi cortada em 60 min: o limite do job passou a 120 min (90 desde 01/01/2027), o limite por passo a 20 min e os tempos foram medidos de novo. Em 01/01/2027: motores juntos e cópia do Chromium e das fontes em cache. Com 10 fatias e 3 testes ao mesmo tempo, cada fatia levou de 16 a 23 min, contra 38 a 42, mas de 1 a 3 testes caíam por rodada, só por lentidão. Agora são 14 fatias com 2 testes ao mesmo tempo, e os demorados não rodam juntos. Previsão de 20 min; **falta** medir no CI. | P |
| 2 | CI-NOVOS-ANTES | Feito, falta medir no CI | O trabalho `rapido` roda os testes novos e alterados em até 8 min (pelo tempo medido). Eles rodam de novo nas fatias. | P |
| 3 | CI-ESTAVEL | Em andamento | Estabilizar os testes sensíveis à carga. `leitura-cria-motivo` era defeito do produto (LEITURA-CRIA-RECUSADA, 4.0.3). `tlogin` cruzava a virada do turno; agora usa hora fixa. `casca-rota-volta` contava as próprias leituras no limite de 1 s e reprovou a main em 26/12/2026; agora conta só as da casca, com o aviso do módulo seguro durante a medição. `leitura-cria-recusada` falhou em 28/12/2026 por defeito do produto (ORIGEM-VOLTA, 4.0.19). `casca-sobre-endereco` também era defeito do produto (SOBRE-VOLTAR-PERDIDO, 01/01/2027): com a página ocupada, o Voltar depois de um link com o Mapa aberto se perdia; corrigido, com caso novo no teste. Dez testes que usam a hora real passaram com o relógio cruzando a meia-noite. Em 01/01/2027, `base-id-copia 4` esvaziava a fila antes de ela ser lida (corrida do teste, corrigida) e `producao-restaura-info` mostrou um defeito do produto (PROD-CLIQUE-REDESENHO), corrigido com teste próprio. À noite, mais cinco corridas do teste, sem defeito do produto: `sessao-conferida` (2), `gravacao-sozinha`, `leitura-cria` e `gel-dia-total-tela`. **Falta:** `producao-rascunho-dono` travou 20 min na `main` (5cdae45) e não travou em cerca de 530 repetições locais; causa não achada. Possíveis frágeis, sem falha vista: `adm-restaura-f5` e `linha-mapa-desativado` (avisos lidos pelo script de início), `leitura-troca-longa` e `leitura-troca-r3` (espera só a pasta) e `boundingBox()` em tela que se redesenha. | M |
| 4 | CI-NAO-VERIFICADO | Feito | "Não verificado" reprova no CI; local, continua aviso. | P |
| 5 | CI-DIVISOR | Feito, PR 449 | O teste das fatias lê o total do próprio workflow. | P |
| + | CI-SO-DOCS | Feito, falta ver no CI | PR que só muda `.md` roda build, unitários, regras e auditoria de docs. As fatias começam, pulam os testes de navegador e respondem verde, então a verificação obrigatória não fica pendente. Na `main` roda sempre tudo, porque o Linha depende disso. | P |

## 2. Fazer quando a página for ligada

Vale a pena, mas ninguém ganha nada antes do uso.

| ID | Estado | O que é e o que falta | Tam. |
|---|---|---|---|
| PARADA-UNICA | Depois do início do piloto | **O que é:** a parada lançada no Linha já entra no OEE e no Pareto da Produção, mas não no módulo Paradas, na ficha do equipamento, nas "Maiores paradas" da Reunião nem no cartão Paradas do celular, que só leem o Forms ou o lançamento à mão. A partir de uma data, o Paradas leria a Produção. **Cuidados:** a Produção publica 90 dias e o Paradas mostra 13 meses; a parada do celular não tem hora exata de início; a comparação "a ação funcionou?" depende hoje do Forms. **Falta:** DEC-FORMS. | G |
| ACAO-EFICAZ | Ações da reunião | **O que é:** 30 dias depois de concluída, a ação mostra o antes e o depois e pede: funcionou ou não. A conta já existe em Paradas › Recorrência. | M |
| REUNIAO-PAUTA | Ações da reunião | **O que é:** o sistema sugere até 5 itens do dia para a pauta (acidente ou QN, maior parada, turno abaixo da meta, ação vencida, NOK sem ação). | M |
| CHK-PEDIDOS | Checklist e limpeza | **O que é:** NOK no celular pede ação ou OS na hora. A Linha 360° já lê o pedido; faltam o celular e o receptor. **Falta:** testar antes o checklist em celular real. | M |
| CIL-TROCA | Checklist e limpeza | **O que é:** a troca de catálogo na Produção faz o desafio aparecer sozinho na limpeza. | M |
| CIL-KAL04 | Checklist e limpeza | **O que é:** incluir o setup da Kallfass (KAL-04) no checklist. **Falta:** confirmar o tempo, estimado em 15 min. | P |
| MOD-FASE2 | Checklist e limpeza | **O que é:** no celular, plano do dia, foto depois, validades e autoclave. Usar o checklist atual por 2 a 4 semanas e fazer só o que faltar. | M |
| DESAFIO-AVISO | Checklist e limpeza | **O que é:** desafio reprovado avisa Líder e Qualidade na hora. Apoia, não substitui o procedimento oficial. **Falta:** avisos provados em celular real e a lista de quem recebe. | M |
| GEL-TABELA-CATALOGO | Gel · **A decidir** | **O que é:** sem filtro, a tabela por catálogo e a cascata põem o scrap de um catálogo que não rodou no dia na conta do que rodou. Exemplo medido: 4,68 kg do 360061 em dia só do 360060; a tabela dá ao 360060 índice 105 e +0,936 kg, e o filtro, 100 e +5,616 kg. O total não muda. **Falta:** decidir se o scrap ganha linha própria. **Recomendação:** sim. | P |
| GEL-SCRAP-SEM-CATALOGO | Gel · **A decidir** | **O que é:** em dia com dois catálogos, a pesagem sem catálogo entra inteira no filtro de cada um. Exemplo medido: 4,68 kg; os filtros somam +1,872 kg e o total é +6,552 kg. **Falta:** decidir se divide pelos tubos, como a tabela por catálogo já faz. **Recomendação:** sim. | P |
| GEL-TURNO-SEM-GEL | Gel · **A decidir** | **O que é:** turno só com catálogo sem gel conta como "sem pesagem" no aviso do Gel ("1 de 2 turnos"); o índice não muda. A Produção já conta só os turnos de catálogo com gel. **Falta:** decidir se o Gel faz igual. **Recomendação:** sim. | P |
| GEL-SEM-SCRAP-PARCIAL | Produção · **A decidir** | **O que é:** em turno com dois catálogos, "sem scrap" dito só para um é gravado como resposta do turno inteiro, porque o campo por catálogo (`noneCats`) se perde ao salvar. O índice sai sem a resposta do outro. **Falta:** autorizar gravar o campo; muda índice e ganho desses turnos. **Recomendação:** sim. | P |
| WASTE-META-PARCIAL | Waste · **A decidir** | **O que é:** quatro pontos da comparação do MUV com a meta. Linha sem meta, cujo MUV entra no total contra a meta das outras linhas. Meta em moeda sem câmbio cadastrado. Painel filtrado por catálogo, tipo de ordem, semana, componente ou nível: o MUV é só da parte filtrada e a meta é a do mês inteiro (só o filtro de linha troca a meta). MUV pouco acima da meta: com 3% acima, o cartão e o Fechamento ficam vermelhos, e a Situação e a tendência, amarelas, porque só essas duas usam a faixa de atenção da Administração. Já era assim. **Falta:** decidir se nos três primeiros o total fica sem semáforo e se o amarelo vale em todos os lugares ou em nenhum. | P |
| WASTE-MES-FECHADO | Waste · **A decidir** | **O que é:** em mês fechado e depois reimportado, o Fechamento usa o MUV congelado, e a Visão Geral, o relatório mensal, o export, a Administração e o celular usam o atual. O mesmo mês pode sair "acima" num lugar e "dentro" no outro. Não há desvio de estrutura, desvio empregado nem ordens do mês congelados para todo fechamento, então trocar só o MUV deixaria o relatório sem fechar a soma. **Falta:** decidir se os outros lugares passam a mostrar o oficial, com a diferença ao lado; muda número em tela, relatório e export. **Recomendação:** sim. | M |
| PROD-PERMISSAO-ACAO | Produção · **A fazer** | **O que é:** perfil sem "lançar" ainda grava a produção de hora em hora: o campo fica aberto e a ação não confere a permissão. Medido em 01/01/2027. O dia lançado pelo total foi corrigido na entrega 22. **Falta:** conferir a permissão em todas as ações de lançamento da Produção, não só na tela. | M |
| DEMO-MES | Depois do N-OEE e do N-HOJE | **O que é:** demonstração com um mês cheio. Com 1 dia só, defeitos de período não aparecem. Vários testes usam os totais atuais. | M |
| RECEBER | Caixa única (4.0.30, entrega 16) e gravar de uma vez (4.0.31, entrega 17) prontas | **O que é:** receber do celular passo a passo, sem ir e voltar entre 3 páginas. A caixa já recebe todos os tipos e leva de uma página à outra. Um botão grava nas páginas tudo o que não tem dúvida. **Falta:** medir no computador da fábrica. Abrir o arquivo continua manual. | M |
| PAR-PC-ATRASADO | Aberto (4.0.30, baixo) | **O que é:** computador mais de 5 min atrasado grava a correção de uma parada do painel. Na outra estação, a versão anterior, já gravada, volta a Faltam com a pergunta "Há outra versão". Nada é trocado sem confirmar. **Falta:** distinguir de cópia antiga restaurada, que tem as mesmas horas. | P |
| CK-PEDIDO-VERSAO | Aberto, antes da entrega 21 | **O que é:** pedido da liderança que só existe no arquivo de uma versão anterior do checklist, com a Linha 360° já na versão maior e sem o arquivo maior na caixa: o item aparece Gravado e o pedido não entra. Hoje o celular ainda não cria pedidos. **Falta:** a Linha 360° somar o pedido também de versão anterior. | P |
| CAIXA-ABA-REMOVIDO | A fazer, baixo | **O que é:** item removido da caixa em outra aba volta, porque esta aba o devolve com a memória defasada. Antigo; achado na revisão da 4.0.30. **Falta:** a aba respeitar o que a outra removeu. | P |
| CK-RESPOSTA-MENOS | A fazer, baixo | **O que é:** arquivo da mesma versão do checklist, com respostas a menos, é aceito sem aviso e fica no lugar do que estava na caixa. Antigo; achado na revisão da 4.0.30. **Falta:** avisar e mostrar a diferença. | P |
| CK-GRAVAR-SEM-CORPO | A fazer, baixo | **O que é:** checklist sem conteúdo neste navegador continua como "gravar" na aba que já estava aberta. Nada errado é gravado: o Gravar tudo lê o conteúdo antes e deixa o item em Precisam de você (teste `caixa-tudo-regras` 14). Antigo; achado na revisão da 4.0.30. **Falta:** a lista da aba aberta mostrar o problema. | P |
| CAIXA-OS-REABERTA | A fazer, defeito leve | **O que é:** OS criada pelo celular e reaberta na plataforma. Na caixa da outra estação o atendimento fica pendente e travado ("OS alterada na plataforma. Confira manualmente antes de concluir"), e o "Faltam" não chega a zero. Achado na revisão da 4.0.30. **Ganho:** o quadro zera quando não há nada a gravar. | P |
| CAIXA-OSID | A fazer, defeito leve | **O que é:** atendimento que aponta uma OS (`osId`) que esta estação ainda não leu. A tela avisa que a OS não existe nesta base e cria outra, com o mesmo apontamento. Achado na revisão da 4.0.30. **Ganho:** uma OS por atendimento também nesse caso. | P |
| PAROU-AGORA | Operador e líder prontos (4.0.24 e 4.0.25) | **O que é:** o operador marca a parada, o líder confirma e ela entra no turno. Falta testar na linha, com dois celulares e o Drive de verdade. **Limites, sem bloquear:** se a leitura da pessoa falha ao abrir, o app cai no menu, e é preciso tocar no nome ou reabrir; parada já apagada no Drive, corrigida sem sinal depois de restaurada, some sem aviso; em Importações › 07, a caixa só se atualiza quando a Produção abre. | P |
| LINHA-BARRA-48 | Registrado | **O que é:** os botões Voltar e Home da barra do app Linha têm 44 px de altura; o mínimo do painel é 48 px. Vale para todos os módulos, por isso fica para uma entrega própria. | P |
| AJUSTES | Junto de outra entrega | **O que é:** guardar na foto da reunião que o dia era parcial; Líder editar paradas em Rever lançamento, com auditoria; leitura do Drive só com QR privado; fuso da planta no celular; equipe da limpeza pelo cadastro; limpeza sugere OS e parada 203 e a pessoa confirma; código da máquina e do turno no Excel; a página Projetos ainda cita o plano antigo, já retirado, e deve citar este arquivo; alvos de toque em tablet com luva. | P cada |
| SCRAP-CAT | Só com 1 mês de dado | **O que é:** scrap por catálogo no Lançamento e evolução do setup por semana, turno e troca. | M |

## 3. Decisões suas

DEC-FORMS e DEC-PILOTO já têm o sim; falta só a data e os nomes. As outras esperam a página.

| ID | Estado | O que é e recomendação do time |
|---|---|---|
| DEC-FORMS | Decidido em 26/12/2026: sim | **Falta:** a data de início e dizer se o Forms é usado hoje. **O que é:** a parada do Linha passa a ser a fonte do Paradas a partir de uma data. Hoje a regra registrada é o Forms. **Recomendação:** sim, na onda da manutenção. |
| DEC-SIM-SCRAP | Aplicado; exemplo corrigido para 48% | **O que é:** o Simulador do plano já usa a performance real na família lançada pelo total do dia e sem scrap. O exemplo desta lista estava errado: 60% era boa ÷ meta. A performance real do mesmo caso é 48% (9.600 ÷ 20.000), o que dá 307% e faltam 1.242,9 h, e não 246% e 875,8 h. **Recomendação:** manter a performance real; é a mesma conta do dia lançado por hora. |
| SIM-SEM-PERF | Falta o sim | **O que é:** no Simulador, família sem nenhuma produção nos 90 dias entra com 100% de performance e um aviso. **Recomendação:** pedir que a pessoa digite a performance, sem supor 100%. |
| DEC-PILOTO | Decidido em 26/12/2026: 1 turno | **Falta:** o nome do turno e do líder. **O que é:** o menu de cada função: operador (celular: Operação, Checklist), líder (Lançamento, Pendências, Reunião; celular: Indicadores, Checklist), supervisor (Resultado, Reunião, Ações; celular: Indicadores). **Recomendação:** começar com 1 turno. |
| IND-BLOCOS | Entregas 1 e 2 feitas; em revisão | **Feito (01/01/2027):** Resumo em 4 blocos, todo cartão abre e o Gel aparece ([como funciona](docs/FUNCIONALIDADES.md#ind-blocos--indicadores-em-4-blocos-01012027-em-revisão)). **Falta:** a entrega 3, lista das ações atrasadas no detalhe, só se fizer falta no uso ([especificação](#ind-blocos--especificação)). |
| D03 | Aguardando decisão, sem pressa | **O que é:** reimportar a planilha só com o T1 apaga o T2 do dia; e turno sem meta puxa a meta do dia para baixo. **Recomendação:** o T2 fica, com aviso; turno sem meta sai da conta. |
| D04 | Aguardando decisão, sem pressa | **O que é:** na madrugada da virada do mês, o Plano usa o dia do turno e o OEE corta na meia-noite. **Recomendação:** os dois cortam na meia-noite, como já decidido para o OEE. |
| D11 | Aguardando decisão, sem pressa | **O que é:** a limpeza 203 em turno produtivo conta como perda no OEE, igual à preventiva e à corretiva programada. **Recomendação:** manter. |
| D17 | Aguardando decisão, sem pressa | **O que é:** Líder e Supervisor lançarem em Equipamentos. Sem isso, não gravam o resultado do checklist do celular. **Recomendação:** sim. |
| D29 | Aguardando decisão, sem pressa | **O que é:** abrir Equipamentos num dia novo grava a base (CTRP-01, não reproduzido). **Recomendação:** gravar só quando alguém muda algo. |
| D30 | Aguardando decisão, sem pressa | **O que é:** regras da limpeza: gatilho de cada nível, se N1 e N2 são com a linha parada e quem verifica no 3º turno. **Recomendação:** N1 todo dia, N2 por semana, N3 por mês em parada programada. |
| D31 | Aguardando decisão, sem pressa | **O que é:** o MTBS ainda desconta duas vezes a hora em que a linha e a máquina pararam juntas; o MTBF já desconta uma (A8 só autorizou o MTBF). Exemplo: 22 h hoje, 22,5 h com desconto único. **Recomendação:** descontar uma vez também no MTBS. |

### IND-BLOCOS · especificação

**Antes das entregas 1 e 2** (`celular/gestao`, função `resumo`): 9 cartões soltos em 2 colunas. `ABRE` e `det()` abrem OEE, Produção boa, Scrap, Paradas, OS e Atendimentos abertos. Waste, Ações e Plano não abrem. Gel não vai no pacote.

**Tela.** Sem menu antes dos números; as abas Resumo, Equipe e Histórico ficam como estão. "Largo" ocupa as 2 colunas.

| Bloco | Cartões |
|---|---|
| Produção | OEE · Produção boa · Plano do mês (largo, com barra de avanço) · Lotes e trocas (largo, da entrega 14) |
| Perdas | Paradas · Scrap · Waste do mês (largo) |
| Gel | Estoque de gel (largo) |
| Pendências | OS abertas · Ações abertas · Atendimentos abertos (largo) |

O toque abre a folha já usada (`camada`). A proposta rola mais que a tela atual; se incomodar, reduzir a altura mínima do cartão (104 px).

**Detalhes e dados.** O pacote é `linha-gestao`, montado por `pacoteGestao` (bloco `motor/portal`). Os campos novos são aditivos, dentro de `estado`.

| Detalhe | Conteúdo | De onde vem | Entrega |
|---|---|---|---|
| OEE, Produção, Scrap | Por turno (já abre) e OEE dos últimos 7 dias | `dias[]` guardados no celular | 1 |
| Paradas, OS, Atendimentos | Sem mudança | já implementado | - |
| Plano | Plano, feito, falta (`atual` − `realizado`, só com os dois; calculada na plataforma), ritmo | `estado.plano` já chega | 1 |
| Waste | Mês, meta, diferença (calculada na plataforma) e 3 piores ordens (ordem, catálogo, valor) | export do Waste, `porOrdem` com `per` = mês do cartão | 2 |
| Gel | Disponível (kg), cobertura (dias), barris vencendo em 7 dias, saldo total por local | export do Gel: `estoque.disponivelKg`, `coberturaDias`, `porLocal`; `vencendo[]` com `dias` ≤ 7 | 2 |
| Ações | Atrasadas: `titulo`, `responsavel` (com `responsavelId`), prazo | export de Iniciativas, `acoes[]` com `atrasada` | 3, se fizer falta |

**Regras.**

- Ausência é "—" ou "sem dado", nunca zero. Pacote antigo, sem o campo, mostra o cartão como hoje; o de Gel, que é novo, mostra "sem dado".
- Waste: ordenar por `porOrdem[].muv` se `oficial` for `muv`, senão por `porOrdem[].desvio` (não há `liquido` por ordem). Competência ou ordem `semCambio` não entra como zero.
- Gel: `estoque.kg` é o total e `disponivelKg` o disponível (a simulação mostrou o total como disponível). `porLocal` inclui bloqueados e barris na linha: fecha com `kg`, e o título diz "total".
- Gel vencendo: `vencendo[]` é por barril (`lp`), traz vencidos (`dias` < 0) e bloqueados e vai só até o `warnDays` do Gel (padrão 60). Mostrar vencidos à parte; com `warnDays` abaixo de 7, dizer o prazo usado.
- Gel sem cor até haver decisão. A simulação usou âmbar com lote vencendo; é regra nova.
- Gel e Waste são a situação da última gravação do módulo, não a da geração do pacote: levar o `geradoEm` de cada export e mostrá-lo no detalhe (`estadoEm` é a data do pacote).
- O celular guarda um `estado` em cada dia que já foi o último de um pacote; o detalhe usa o do dia aberto.
- Ações: mesmo filtro de abertas do cartão em `pacoteGestao` (o export traz concluídas). O nome do responsável é resolvido na plataforma; o celular não tem `vacPessoa`.
- OEE de 7 dias: são os últimos 7 dias guardados, como em `spark()`; dia sem dado mostra "—". `det()` hoje não abre sem turnos: mudar essa saída.
- Incluir `plano`, `waste` e `gel` em `ABRE` e o Gel no aviso "só no último dia recebido".
- Nenhuma fórmula, base ou export de motor muda.

**Caminhos:** QR, arquivo e Drive levam o `estado` inteiro, sem filtro por campo. Falta só medir quantas partes o QR passa a ter.

**Entrega 1** (só `celular/gestao`, P): blocos, Plano e OEE de 7 dias. **Entrega 2** (`pacoteGestao` e `celular/gestao`, M): Gel e Waste. Cada uma com teste do Linha, versão, Novidades e homologação.

## 4. Testes seus

Na ordem. Se o T2 falhar, nada mais importa.

| ID | Estado | O que fazer |
|---|---|---|
| BK-QR | Pendente de teste | **O que é:** segurança do Drive. **Falta:** publicar o receptor 9 (já inclui o 6, o 7 e o 8), trocar o token que ficou exposto em links antigos de WhatsApp e arquivar as implantações antigas, tudo num [roteiro só](CELULAR/LEIAME.md); gerar a Chave dos modelos na Administração e criar `MODELOS_CHAVE` com o mesmo valor ([passo a passo](CELULAR/LEIAME.md)) e testar a conexão em cada celular. [Procedimento](CELULAR/LEIAME.md#link-e-token-do-drive). |
| T2-REDE | Pendente de teste | **O que é:** computador da empresa e pasta de rede (H01, H02, VAC-03). **Falta:** abrir em Chrome e Edge da empresa, sem internet, com dois computadores na mesma pasta. |
| T3-CADASTRO | Pendente de teste | **O que é:** pasta nova e cadastro real ([PRIMEIRO-USO](docs/PRIMEIRO-USO.md)). **Falta:** criar o administrador e carregar equipamentos, catálogos, códigos de parada, metas e turnos (5x2 e sábado); sem a jornada certa, o plano do mês sai errado. |
| T4-CELULAR | Pendente de teste | **O que é:** Linha 3.1.5 em Android e iPhone reais. **Falta:** módulos por perfil (CEL-PERFIL), câmera, QR, WhatsApp, checklist do turno, avisos aos técnicos com o app fechado (AVISO-MAN) e proposta de cadastro. |
| T5-SEMANA | Pendente de teste | **O que é:** uma semana com dado real (H03, H04). **Falta:** um turno pelo total, setup, linha do tempo, Waste, arquivo real do servidor (SRV-DATA) e conferência dos números. |
| T6-PAPEL | Pendente de teste | **O que é:** impressora, PDF, SQDCP e Outlook reais (H05). |
| T7-LIMPEZA | Pendente de teste | **O que é:** limpeza com a equipe do 3º turno: tempos, critérios e plano do dia. **Falta:** Manutenção e Qualidade validarem tempos e limites. |
| E10c | Pendente de teste | **O que é:** ver como cada função usa a plataforma antes de redesenhar a tela do operador (OP-01). |

## 5. Material que falta

| ID | Estado | O que destrava |
|---|---|---|
| E7 | Aguardando material | Planilha OSM: OSM dentro de Iniciativas. |
| E12 | Aguardando material | Amostras do MES e regras de conciliação: ligação direta e linha do tempo por equipamento (TL-03). |
| E13 | Aguardando material | Padrões AM/TPM, CILT, center line e lubrificação: parte técnica de Equipamentos e dos checklists. |
| CIL-SETUP | Aguardando material | Peça-desafio e limites (visão, metal, vácuo, draw), autoclave, "desvios" da TULLIP e lista de apelidos. |
| IMG-01 | Aguardando material | Planta em SVG e fotos dos equipamentos ([IMAGENS](docs/IMAGENS.md)). |
| L360-PDF | Aguardando material | Um PDF real de formulário da Linha 360°. |
| SETUP-PROG | Aguardando material | Fonte do tempo programado, para o setup em %. |
| MAR-01 | Aguardando material | Fontes e logos oficiais, com licença. Não publicar arquivos comerciais. |

## 6. Não fazer

| Assunto | Por quê |
|---|---|
| Acabamento visual em lote (Produção, Waste), emojis, saltos de tela, tema automático | Preciosismo. Fica só o que atrapalha a leitura, já listado acima |
| Projetos completo, mapa de calor da limpeza, painel por pessoa | Grande e sem dado; Iniciativas › Projetos atende |
| Estoque de peças, tela própria de Power BI | O SAP já faz o primeiro; o Excel exportado serve ao segundo |
| Chamado da manutenção com escalada automática | Aviso que atrasa é pior que rádio. Rever com os avisos provados |
| "Ver no mapa" na Administração, turno em Equipamentos, tela dos pesos da limpeza, SQDCP pelo menu do navegador, checklist apagado no Drive, guardar sozinho com memória cheia | Raro, ou já existe outro caminho |
| Juntar edição campo a campo em todos os módulos, árvore com vigência, mudar a madrugada do dia sem produção, limpar espaço no código da máquina, avisos fora do turno | Custo alto ou caso que não acontece. Volta com fato novo |
| Dividir o arquivo único, unificar código repetido, reescrever os testes, zerar os avisos antigos do `npm run lint` | Sem ganho para a fábrica |
| CHK-LIXEIRA-LISTA, PROD-IMPORTA-COPIAS, ROTA-OCULTA, ROTA-HASH, CAD-PODE-EDITAR-ERR, CAD-RELE-RAJADA, WASTE-CONFIRMA-CORTADA, RECARGA-LAYOUT-PRAZO, AVATAR-VOLTA-ADM, GEL-BASE-NOVA-LACO, WASTE-COBRE-TEXTO, WASTE-CHEIO-TEXTO, PROD-CONF-ABA, AVISO-RESPOSTA, link em instante raro | Conferidos: caso raríssimo ou só texto, sem perda de dado |

## 7. Limites conhecidos

Aceitos. Só voltam se atrapalharem o uso.

- **Duas estações na mesma fração de segundo:** uma gravação pode cobrir a outra, em qualquer módulo. Quem perdeu recupera ou é avisado ao reabrir a página, em até 24 h; se nunca reabrir, a alteração se perde.
- **PROD-CONF-LISTA:** na Produção, gravação coberta depois de fechar a página só avisa ao reabrir, não regrava.
- **Waste:** fechar ou reabrir mês, importar, excluir ordem e restaurar, se cobertos por outra estação, só avisam. Lançamento simples volta sozinho.
- **WASTE-ENTENDI-OUTRO:** no aviso de mês fechado ou reaberto coberto por outra estação, o Entendi de outra pessoa também apaga o aviso de quem fechou o mês.
- **AVISO-12H-ROTA:** no aviso de atendimento aberto há mais de 12 h, quem tem Indicadores e não tem Manutenção vê só o aviso geral, sem som. Tratar se acontecer no piloto.
- **ANX-06:** PDF antigo fica no Drive.
- **Duas importações da mesma MB51 ou COOIS quase juntas (ORD-MESMA-COMP):** fica a última, com cópia e aviso. Uma pessoa só importa. MB51 e COOIS do mesmo mês também entram neste caso.
- **Navegador ou celular sem espaço:** o que está na tela pode se perder ao fechar. Há aviso.
- **Mesma página em várias abas:** use uma. Duas abas mudando o mesmo dado no mesmo instante: vale uma.
- **Gel com duas estações:** com a pasta fora do ar, a tela diz "salva" e a alteração fica na fila. Limpar ou restaurar troca a base inteira: só com as outras páginas fechadas.
- **GEL-PRESO:** em casos raros o barril preso não mostra o motivo certo. Depois de restaurar um backup, confira os bloqueios; o histórico guarda.
- **HIST-3:** uma linha antiga da auditoria pode sumir do arquivo do mês se a página fechar em até 15 s e outra estação gravar junto. Os dados não mudam. A auditoria não é prova contra má-fé.
- **Bloqueio de 5 erros e relógio:** adiantar o relógio do computador e recarregar a página ainda libera o bloqueio de 5 minutos. Com a página aberta, não libera.
- **Administração, defeitos que já existiam:** alteração do administrador parada na fila impede criar senha no mesmo computador. Confira a pasta antes de reconectar.
- **LINHA-AVISO-PROPRIO:** depois de a base ser trocada e de um F5, quem refaz o mesmo vínculo na Linha 360° pode receber um aviso sobre a própria alteração anterior. O valor final está certo.
- **NAV-04-B:** dentro de um módulo, a casca leva até cerca de 1 min para ver o dia novo, e na virada o período dela passa por cima do período escolhido na Produção.
- **Árvore de equipamentos:** Ctrl+K não acha equipamento da Linha 360°. Imprimir a árvore pelo menu do navegador quebra a folha; use o botão. Pai novo e filho dele pedem duas importações, primeiro o pai; depois de trocar o código de um pai, reaponte os filhos à mão. A pasta antiga da proposta no Drive se apaga à mão.
- **CEL-02:** a foto do quadro não é lida sozinha; encerrado em 21/11/2026, porque exige serviço de internet.
- **Base grande:** se o painel do Waste passar de 300 ms ou de 2 mil comentários, criar índice (PERF-01).

## 8. Futuro, só se o uso pedir

Juntar os dados do Drive sozinho · chamado da manutenção com escalada · próxima troca no celular · formulários recorrentes · calculadora de OEE (adiada em 21/12) · simulador para a Administração · pareto de atendimento rápido · crachá no login · arquivos CSV para Power BI, quando houver um usuário com nome.
