# Pendências · Vacutainer

Estado: vigente · atualizado 2027-01-01

Só o que está aberto. O que ficou pronto sai daqui: a história está no Git, em Administração › Novidades e em [FUNCIONALIDADES](docs/FUNCIONALIDADES.md). Item recusado no [histórico](docs/DECISOES-HISTORICAS.md) ou na lista "Não fazer" só volta com fato novo.

**Situação:** plataforma 4.0.25 e Linha 3.3.0 na main. Ninguém usa ainda. O responsável **aprovou a lista abaixo em 26/12/2026**, com as quatro recomendações e esta ordem. O que só ele pode fazer fica para o fim de todo o processo, por decisão dele em 26/12/2026: token do Drive (BK-QR), computador da empresa (T2-REDE) e os outros testes da lista dele.

**Próximo passo:** o [plano de entregas de janeiro](docs/PLANO-ENTREGAS-2027.md) ordena esta lista com as ideias novas de 01/01/2027. Aprovado em 01/01/2027 e em execução.

Tamanho: P = até meio dia, M = 1 a 2 dias, G = mais de 2 dias (estimativa de trabalho, sem contar a espera do CI).

## Regras de trabalho

- Uma entrega só fica Pronta com testes, versão e limites registrados na PR. PR, CI e merge estão autorizados (22/12/2026), com CI verde e dupla verificação.
- Mudar cálculo, critério de operação, permissão ou formato de base exige autorização explícita, item por item. Usar cópia de dado real também.
- `app-celular` publica o Linha sozinho a cada merge; não se mescla na main nem se apaga.
- O [corte](docs/CORTE.md) não foi executado. Arquivar histórico por ano só com autorização explícita.
- Microparada: 5 min, mudável só no cadastro. Scrap "Dia (sem turno)" do Gel não se converte para a Produção.
- Limpeza: Líder também puxa o dia, Supervisor também muda, "Sim" marca também as GMP. O setup do equipamento faz parte do setup da linha, sem somar duas vezes. Desafio: no máximo 10 min.
- Parecer externo: reproduzir antes de aceitar; registrar aqui só o que se confirmou.
- Trabalho com agentes, provas, parecer e merge: [FLUXO-AGENTES](docs/FLUXO-AGENTES.md). Os quatro ensaios obrigatórios de defeito estão na seção C (★).
- Teste que falha: achar a causa antes de rodar de novo. Teste novo de duas estações ao mesmo tempo só com relato de uso.
- Não ligar tela nova na fábrica sem desligar o papel ou a planilha que ela substitui.

## 1. Fazer antes do piloto

Na ordem. Vale a pena: **sim** em todos.

| ID | Estado | O que é, ganho e o que falta | Tam. |
|---|---|---|---|
| FOTO-DUPLICADA | A investigar, raro | **O que é:** ao aprovar fotos do celular com duas estações, uma foto pode sair repetida com `_2`. Causa provável: o arquivo some por um instante na conferência. Já existia antes da 4.0.4. | P |
| PROD-CLIQUE-REDESENHO | Correção pronta, falta aplicar | **O que é:** na Produção, se a tela se redesenha com o botão do mouse apertado, o clique se perde e nada acontece. Acontece ao digitar um número e clicar direto em outro botão (ex.: outro turno), quando o cadastro acaba de ser lido e quando outra estação grava. Achado em 01/01/2027 por `producao-restaura-info`. O Equipamentos já espera o botão soltar (`vacPagina.aoSoltar`); os outros módulos não foram medidos. **Falta:** aplicar em `motor/oee` a correção provada em cópia, com o teste novo `producao-clique-redesenho`. **Ganho:** um clique basta. | P |
| MEMORIA-CHEIA | A fazer, defeito leve | **O que é:** o que sobrou da ABERTURA-TEMA (4.0.2), com a memória do navegador cheia. No Waste e na Administração, o backup diário é feito, mas fica registrado como falha. No Paradas, o botão "Linha de 80 %" do Pareto não muda. A contagem de senhas erradas não é guardada, então o bloqueio de 5 minutos não acontece. Na troca de pessoa com poucos caracteres livres, o nome da pessoa anterior pode ficar na tela (o ID gravado é o certo): conferir também o nome e apagar as quatro chaves antes de desfazer. **Ganho:** a tela diz a verdade. | P |
| ESPERA-PRODUCAO | A fazer, defeito leve | **O que é:** o que sobrou da CONFERE-SEM-PRAZO. Na Produção, Gravar de novo, Sincronizar, backup manual, importar e restaurar, troca de base e as gravações de Ordens ainda esperam a pasta sem prazo e sem aviso. Além disso, uma leitura que saiu antes de uma gravação e chega depois dela pode acusar "a base voltou" sem ter voltado; só visto simulado. **Ganho:** a tela diz o que houve, sem alarme falso. | M |
| ABONO-GUARDADO | A testar | **O que é:** abono guardado no navegador e enviado depois de fechar e abrir a página, com produção lançada por outra estação no mesmo horário. Com a página aberta, a base recusa e avisa (78 ordens, 4.0.9); depois de reabrir, ninguém testou. **Ganho:** certeza de que o abono não entra por cima da produção. | P |
| OEE-CASOS-RAROS | A decidir | **O que é:** o que sobrou dos casos raros do OEE. Zero digitado no dia seguinte e virada em branco: mexe na regra da madrugada e precisa de autorização própria. No Início, a meta ausente ainda não diz qual é o dia. Dia sem vigência de meta: as peças entram no OEE do período na Produção e ficam fora na Administração. **Ganho:** nenhum número raro engana. | P |
| SENHA-PASTA-TRAVADA | A fazer, raro | **O que é:** o que sobrou do LOGIN-PEDIDO (4.0.12). Se a pasta trava ao gravar a senha, a janela não fecha e só recarregar resolve; depois disso, a pessoa segue conectada sem a confirmação da senha. Repetir o primeiro acesso depois que a pasta volta falhou num ensaio. Clique duplo em "Trocar senha" mostra um erro falso enquanto grava. Outros botões de entrar dentro dos módulos ainda podem perder o primeiro clique logo depois de abrir. **Ganho:** a pessoa sabe se a senha ficou gravada. | P |
| LINHA-BAIXA-SOBRA | A fazer, leve | **O que é:** o celular que já abriu Indicadores e hoje só tem a Operação continua baixando os Indicadores; e todo perfil consulta o índice dos modelos, mesmo sem o Checklist. **Ganho:** menos pedidos ao Drive e só o dado que o perfil usa. | P |
| LEITURA-OUTROS | A fazer, defeito leve e raro | **O que é:** o que sobrou da LEITURA-ATRASADA (4.0.14), quando a pasta troca no meio de uma leitura. A Administração mostra dados da pasta de antes até a próxima leitura (nos outros quatro módulos, resolvido na 4.0.19: ORIGEM-VOLTA). Na Produção, trocar durante a conferência de uma gravação deixa a pasta nova em conflito falso até reler (nada se perde), e "Descartar e ler a base" pode trazer a base antiga sobre o arquivo aberto. Erro ao reler o cadastro já carregado não avisa. Gravar antes de o cadastro carregar publica o resumo sem OEE até a gravação seguinte: outras páginas mostram "–", nunca número errado. **Ganho:** trocar de pasta sem tela velha. | M |
| GEL-COR-RESTO | A fazer, leve | **O que é:** o que sobrou da cor do Gel: `metasOee.semaforo*` ficou sem uso no cadastro. **Ganho:** cadastro sem campo morto. | P |
| TEXTOS-PEQUENOS | A fazer | **O que é:** detalhes de tela. Nome longo do operador corta o cartão em 360 px. Paradas › Resultados corta "Linha Vacutainer" com 701 px. O aviso "continuam na fila deste navegador" sai sem espaço. Na Linha 360°, o pendente repete o motivo em dois avisos. Depois de um abono confirmado tarde, só o topo avisa. **Ganho:** leitura limpa. | P |

## Controles do fluxo

Seção E do [FLUXO-AGENTES](docs/FLUXO-AGENTES.md). Correm ao lado da lista 1 e não mudam o produto.

| Nº | ID | Estado | O que é e o que falta | Tam. |
|---|---|---|---|---|
| 1 | CI-TEMPO | Feito, [PR 449](https://github.com/portelarwh/vacutainer/pull/449) | Testes da plataforma em 12 partes divididas pelo tempo medido (`scripts/tempos-testes.json`). Medido no PR: a parte mais longa caiu de 57 para 34 min. Em 31/12/2026 uma máquina 2,9 vezes mais lenta foi cortada em 60 min: o limite do job passou a 120 min, o limite por passo a 20 min e os tempos foram medidos de novo. Em 01/01/2027: motores juntos e cópia do Chromium e das fontes em cache. Com 10 fatias e 3 testes ao mesmo tempo, cada fatia levou de 16 a 23 min, contra 38 a 42, mas de 1 a 3 testes caíam por rodada, só por lentidão. Agora são 13 fatias com 2 testes ao mesmo tempo, e os demorados não rodam juntos. Previsão de 20 min; **falta** medir no CI. | P |
| 2 | CI-NOVOS-ANTES | Feito, falta medir no CI | O trabalho `rapido` roda os testes novos e alterados em até 8 min (pelo tempo medido). Eles rodam de novo nas fatias. | P |
| 3 | CI-ESTAVEL | Faltam 2 correções no produto | Estabilizar os testes sensíveis à carga. `leitura-cria-motivo` era defeito do produto (LEITURA-CRIA-RECUSADA, 4.0.3). `tlogin` cruzava a virada do turno; agora usa hora fixa. `casca-rota-volta` contava as próprias leituras no limite de 1 s e reprovou a main em 26/12/2026; agora conta só as da casca, com o aviso do módulo seguro durante a medição. `leitura-cria-recusada` falhou em 28/12/2026 por defeito do produto (ORIGEM-VOLTA, 4.0.19). `casca-sobre-endereco` também é defeito do produto (SOBRE-VOLTAR-PERDIDO, 01/01/2027): com a página ocupada, o Voltar depois de um link com o Mapa aberto se perde e a aba não muda. Dez testes que usam a hora real passaram com o relógio cruzando a meia-noite. Em 01/01/2027, `base-id-copia 4` esvaziava a fila antes de ela ser lida (corrida do teste, corrigida) e `producao-restaura-info` mostrou um defeito do produto (PROD-CLIQUE-REDESENHO, acima). **Falta:** aplicar as duas correções, em `modulo/App` e em `motor/oee`, já provadas em cópia, com o teste de cada uma. | M |
| 4 | CI-NAO-VERIFICADO | Feito | "Não verificado" reprova no CI; local, continua aviso. | P |
| 5 | CI-DIVISOR | Feito, PR 449 | O teste das fatias lê o total do próprio workflow. | P |
| 6 | LINHA-CI-VERDE | Feito, falta ver a 1ª publicação | O Linha só é publicado quando o Testes termina verde na `main`, com o código do mesmo commit. Página igual não é gravada. O caminho antigo (Source = GitHub Actions), em desuso, saiu do workflow. | P |
| 7 | MAIN-PROTEGIDA | Passo do responsável | Proteger a `main`. Conferido em 01/01/2027: sem proteção. A verificação a exigir é uma só, `CI completo`, cujo nome não muda com o número de fatias. **Passo:** GitHub › Settings › Branches › Add branch ruleset; alvo `main`; ligar Require a pull request before merging (0 aprovações, porque a conta é única), Require status checks to pass com `CI completo` e Block force pushes. `app-celular` fica fora: é gravada com envio forçado. | P |
| + | CI-SO-DOCS | Feito, falta ver no CI | PR que só muda `.md` roda build, unitários, regras e auditoria de docs. As fatias começam, pulam os testes de navegador e respondem verde, então a verificação obrigatória não fica pendente. Na `main` roda sempre tudo, porque o Linha depende disso. | P |

## 2. Fazer quando a página for ligada

Vale a pena, mas ninguém ganha nada antes do uso.

| ID | Estado | O que é e o que falta | Tam. |
|---|---|---|---|
| PARADA-UNICA | Depois do início do piloto | **O que é:** a parada lançada no Linha já entra no OEE e no Pareto da Produção, mas não no módulo Paradas, na ficha do equipamento, nas "Maiores paradas" da Reunião nem no cartão Paradas do celular, que só leem o Forms ou o lançamento à mão. A partir de uma data, o Paradas leria a Produção. **Cuidados:** a Produção publica 90 dias e o Paradas mostra 13 meses; a parada do celular não tem hora exata de início; a comparação "a ação funcionou?" depende hoje do Forms. **Falta:** DEC-FORMS. | G |
| N-MTBF | Manutenção e Paradas | **O que é:** com menos da metade dos turnos com dado, o MTBF mostra "poucos dados" (as mesmas 5 quebras dão 373 h em 90 dias e 128 h em 30); parada da linha e da máquina na mesma hora desconta uma vez; a ficha diz de onde vêm "Parado" (Produção) e "Paradas" (Paradas). **Até lá:** usar "Ignorar nas análises antes de". **Falta:** autorizar a mudança de número. | M |
| MAN-TEMPO | Manutenção e Paradas | **O que é:** ao concluir a OS no computador, perguntar tempo de conserto e o que foi feito, sem obrigar. Não muda o MTTR, que vem das paradas. | M |
| PARADAS-DIA | Manutenção e Paradas | **O que é:** atalhos Hoje, Ontem e 7 dias em Paradas; lista de códigos com busca ao lançar parada; meta no Resumo da linha. | P |
| ACAO-EFICAZ | Ações da reunião | **O que é:** 30 dias depois de concluída, a ação mostra o antes e o depois e pede: funcionou ou não. A conta já existe em Paradas › Recorrência. | M |
| REUNIAO-PAUTA | Ações da reunião | **O que é:** o sistema sugere até 5 itens do dia para a pauta (acidente ou QN, maior parada, turno abaixo da meta, ação vencida, NOK sem ação). | M |
| CHK-PEDIDOS | Checklist e limpeza | **O que é:** NOK no celular pede ação ou OS na hora. A Linha 360° já lê o pedido; faltam o celular e o receptor. **Falta:** testar antes o checklist em celular real. | M |
| CIL-TROCA | Checklist e limpeza | **O que é:** a troca de catálogo na Produção faz o desafio aparecer sozinho na limpeza. | M |
| CIL-KAL04 | Checklist e limpeza | **O que é:** incluir o setup da Kallfass (KAL-04) no checklist. **Falta:** confirmar o tempo, estimado em 15 min. | P |
| CIL-BOTAO | Checklist e limpeza | **O que é:** no computador e no tablet, OK, NOK e NA têm 44 × 26 px; aumentar. Abrir a limpeza no que vence hoje. | P |
| MOD-FASE2 | Checklist e limpeza | **O que é:** no celular, plano do dia, foto depois, validades e autoclave. Usar o checklist atual por 2 a 4 semanas e fazer só o que faltar. | M |
| DESAFIO-AVISO | Checklist e limpeza | **O que é:** desafio reprovado avisa Líder e Qualidade na hora. Apoia, não substitui o procedimento oficial. **Falta:** avisos provados em celular real e a lista de quem recebe. | M |
| GEL-DIA-PRODUCAO | Produção · **A decidir** | **O que é:** o dia lançado pelo total na Produção não tem onde responder "sem scrap", e o Gel fica em "falta pesar". Lançar por turno resolve. **Falta:** autorizar um campo novo na base da Produção. **Recomendação:** sim. | P |
| GEL-FILTRO-CATALOGO | Gel · A fazer | **O que é:** com filtro de catálogo, o Gel ignora o scrap de catálogo que não rodou no dia; já era assim antes da 4.0.16. Exemplo medido: a soma dos filtros dá 5,616 kg de ganho e o total do dia, 0,936 kg. **Falta:** contar esse scrap no filtro do catálogo dele. | P |
| GEL-QUADRO-DIA | Produção · **A decidir** | **O que é:** no quadro do dia da Produção, um turno pesado basta para o índice, dividido pelos tubos do dia todo; o Gel usa só os turnos com resposta. Exemplo medido: 3 turnos de 100.000 tubos, só o T1 pesado (4,68 kg): a Produção mostra 101,67 e ganho de 12,168 kg; o Gel, 105,00 e 0,936 kg, com "2 de 3 turnos sem pesagem". **Falta:** decidir se a Produção segue o critério do Gel. | P |
| WASTE-LEITURA | Waste | **O que é:** valores acima de R$ 1 milhão invadem o cartão vizinho; cor pela meta como padrão; sem semáforo quando a meta não cobre todos os meses; fechamento com o mesmo critério do painel; números repetidos recolhidos. **Falta:** autorizar os dois critérios. | M |
| SIM-PLANO-F3 | PCP | **O que é:** o simulador compara com a ordem do PCP e manda a programação ao Gel, hoje digitada duas vezes ([plano](docs/PLANO-SIMULADOR.md)). | M |
| MAPA-PULA | Linha 360° | **O que é:** clicar num ponto do mapa joga a tela para o topo; em 1366 e no tablet o painel abre fora da vista. | P |
| DEMO-MES | Depois do N-OEE e do N-HOJE | **O que é:** demonstração com um mês cheio. Com 1 dia só, defeitos de período não aparecem. Vários testes usam os totais atuais. | M |
| RECEBER | Caixa única pronta, em revisão (entrega 16) | **O que é:** receber do celular passo a passo, sem ir e voltar entre 3 páginas. A caixa já recebe todos os tipos e leva de uma página à outra. **Falta:** importar e gravar tudo de uma vez (entrega 17). A importação continua manual. | M |
| PAROU-AGORA | Operador e líder prontos (4.0.24 e 4.0.25) | **O que é:** o operador marca a parada, o líder confirma e ela entra no turno. Falta testar na linha, com dois celulares e o Drive de verdade. **Limites, sem bloquear:** se a leitura da pessoa falha ao abrir, o app cai no menu, e é preciso tocar no nome ou reabrir; parada já apagada no Drive, corrigida sem sinal depois de restaurada, some sem aviso; em Importações › 07, a caixa só se atualiza quando a Produção abre. | P |
| LINHA-BARRA-48 | Registrado | **O que é:** os botões Voltar e Home da barra do app Linha têm 44 px de altura; o mínimo do painel é 48 px. Vale para todos os módulos, por isso fica para uma entrega própria. | P |
| AJUSTES | Junto de outra entrega | **O que é:** guardar na foto da reunião que o dia era parcial; Líder editar paradas em Rever lançamento, com auditoria; leitura do Drive só com QR privado; fuso da planta no celular; equipe da limpeza pelo cadastro; limpeza sugere OS e parada 203 e a pessoa confirma; código da máquina e do turno no Excel; retirar `guia-prompts.html`; a página Projetos ainda cita o plano antigo, já retirado, e deve citar este arquivo; alvos de toque em tablet com luva. | P cada |
| SCRAP-CAT | Só com 1 mês de dado | **O que é:** scrap por catálogo no Lançamento e evolução do setup por semana, turno e troca. | M |

## 3. Decisões suas

DEC-FORMS e DEC-PILOTO já têm o sim; falta só a data e os nomes. As outras esperam a página.

| ID | Estado | O que é e recomendação do time |
|---|---|---|
| DEC-FORMS | Decidido em 26/12/2026: sim | **Falta:** a data de início e dizer se o Forms é usado hoje. **O que é:** a parada do Linha passa a ser a fonte do Paradas a partir de uma data. Hoje a regra registrada é o Forms. **Recomendação:** sim, na onda da manutenção. |
| DEC-SIM-SCRAP | Falta o sim | **O que é:** no Simulador do plano, família lançada pelo total do dia e sem scrap entra como 100% de performance (no exemplo: 148%, faltam 288,5 h). Usar a performance real, de 60% no exemplo, daria 246% e 875,8 h. A 4.0.5 não mudou isso. **Recomendação:** usar a performance real, por ser a que a linha alcança. |
| DEC-PILOTO | Decidido em 26/12/2026: 1 turno | **Falta:** o nome do turno e do líder. **O que é:** o menu de cada função: operador (celular: Operação, Checklist), líder (Lançamento, Pendências, Reunião; celular: Indicadores, Checklist), supervisor (Resultado, Reunião, Ações; celular: Indicadores). **Recomendação:** começar com 1 turno. |
| IND-BLOCOS | Falta o sim | **O que é:** no celular, Indicadores › Resumo em 4 blocos, todo cartão abrindo o detalhe, e o Gel passando a aparecer (simulado em 31/12/2026 com dados fictícios). **Recomendação:** sim, em 2 entregas; o detalhe de Ações fica para uma 3ª ([especificação](#ind-blocos--especificação)). |
| D03 | Aguardando decisão, sem pressa | **O que é:** reimportar a planilha só com o T1 apaga o T2 do dia; e turno sem meta puxa a meta do dia para baixo. **Recomendação:** o T2 fica, com aviso; turno sem meta sai da conta. |
| D04 | Aguardando decisão, sem pressa | **O que é:** na madrugada da virada do mês, o Plano usa o dia do turno e o OEE corta na meia-noite. **Recomendação:** os dois cortam na meia-noite, como já decidido para o OEE. |
| D11 | Aguardando decisão, sem pressa | **O que é:** a limpeza 203 em turno produtivo conta como perda no OEE, igual à preventiva e à corretiva programada. **Recomendação:** manter. |
| D17 | Aguardando decisão, sem pressa | **O que é:** Líder e Supervisor lançarem em Equipamentos. Sem isso, não gravam o resultado do checklist do celular. **Recomendação:** sim. |
| D29 | Aguardando decisão, sem pressa | **O que é:** abrir Equipamentos num dia novo grava a base (CTRP-01, não reproduzido). **Recomendação:** gravar só quando alguém muda algo. |
| D30 | Aguardando decisão, sem pressa | **O que é:** regras da limpeza: gatilho de cada nível, se N1 e N2 são com a linha parada e quem verifica no 3º turno. **Recomendação:** N1 todo dia, N2 por semana, N3 por mês em parada programada. |

### IND-BLOCOS · especificação

**Hoje** (`celular/gestao`, função `resumo`): 9 cartões soltos em 2 colunas. `ABRE` e `det()` abrem OEE, Produção boa, Scrap, Paradas, OS e Atendimentos abertos. Waste, Ações e Plano não abrem. Gel não vai no pacote.

**Tela.** Sem menu antes dos números; as abas Resumo, Equipe e Histórico ficam como estão. "Largo" ocupa as 2 colunas.

| Bloco | Cartões |
|---|---|
| Produção | OEE · Produção boa · Plano do mês (largo, com barra de avanço) |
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
- **Administração, defeitos que já existiam:** alteração do administrador parada na fila impede criar senha no mesmo computador. Confira a pasta antes de reconectar.
- **LINHA-AVISO-PROPRIO:** depois de a base ser trocada e de um F5, quem refaz o mesmo vínculo na Linha 360° pode receber um aviso sobre a própria alteração anterior. O valor final está certo.
- **NAV-04-B:** dentro de um módulo, a casca leva até cerca de 1 min para ver o dia novo, e na virada o período dela passa por cima do período escolhido na Produção.
- **Árvore de equipamentos:** Ctrl+K não acha equipamento da Linha 360°. Imprimir a árvore pelo menu do navegador quebra a folha; use o botão. Pai novo e filho dele pedem duas importações, primeiro o pai; depois de trocar o código de um pai, reaponte os filhos à mão. A pasta antiga da proposta no Drive se apaga à mão.
- **CEL-02:** a foto do quadro não é lida sozinha; encerrado em 21/11/2026, porque exige serviço de internet.
- **Base grande:** se o painel do Waste passar de 300 ms ou de 2 mil comentários, criar índice (PERF-01).

## 8. Futuro, só se o uso pedir

Juntar os dados do Drive sozinho · chamado da manutenção com escalada · próxima troca no celular · formulários recorrentes · calculadora de OEE (adiada em 21/12) · simulador para a Administração · pareto de atendimento rápido · crachá no login · arquivos CSV para Power BI, quando houver um usuário com nome.
