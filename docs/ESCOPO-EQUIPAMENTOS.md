# Escopo combinado · Equipamentos, Linha 360° e Newsletter (matriz de rastreio)

Estado: vigente · atualizado 2026-12-24

Criado em 03/12/2026, depois que se constatou que parte do desenho combinado para Equipamentos (seletor de visualizações, ficha única) não tinha sido construída. Esta é a lista única do que foi pedido e combinado, linha por linha, com o estado real **conferido no código da main** e o teste que prova. Regra daqui em diante: nenhuma entrega é dada como concluída sem que cada linha desta matriz esteja **Entregue** (com teste) ou **Adiado por decisão** (com data e quem decidiu). Toda PR de Equipamentos atualiza este arquivo.

Fontes: pedidos do responsável nesta conversa (P1 a P39) e o mockup aprovado (versão 5, "Quadro de saúde · Linha do tempo · Planta · Diagnóstico e regras").

Legenda: **Entregue** (na main, com teste) · **Parcial** (existe, falta parte) · **Pendente** (não construído) · **Adiado** (decisão do responsável).

## A. Linha 360° · fotos (P1, P3)

| ID | Requisito | Estado | Onde / teste |
|---|---|---|---|
| F-01 | Alternar Fotos ou Pinos no mapa; pinos agrupam com a contagem ao afastar o zoom | Entregue (#244) | `motor/linha`, teste de fotos |
| F-02 | Mesma chave também na Visão da linha (P3) | Entregue (#244) | idem |
| F-03 | Guia exato ao arrastar: a foto some, vira ponteiro, ao soltar vira foto ou pino conforme a escolha | Entregue (#244) | idem |

## B. Equipamentos · definições (P5, P11, P13, P19)

| ID | Requisito | Estado | Onde / teste |
|---|---|---|---|
| D-01 | Quatro estados: Produzindo, Parada, Bloqueada, Ociosa; bloqueada e ociosa fora do índice, dentro da utilização | Entregue | `estadosEquipamento` (Produção 3.1.13), `EST-EQ` no `ttimeline.js` |
| D-02 | ITP = produzindo ÷ (produzindo + parada); Utilização = produzindo ÷ tempo total | Entregue | `estEq` |
| D-03 | Gargalo = menor ITP entre máquinas com tempo ativo ≥ 50%, dia inteiro | Entregue | `estEq`, `equip-saude` |
| D-04 | Equipamento mais limitante (quem mais travou as outras, minutos-máquina) | Entregue | idem |
| D-05 | Perdendo tempo por espera: ITP ≥ 92% e utilização < 90% | Entregue | idem |
| D-06 | Ociosa "sem ordem" não é perda da máquina; bloqueada e ociosa são perdas externas | Entregue | `estadosEquipamento` |
| D-07 | Ponto com várias máquinas: soma os minutos e divide, nunca média simples | Entregue | `estadosNum` (Linha 360°) |
| D-08 | Saúde: crítica ITP < 85%; atenção ITP < 92%, OS ou ação atrasada, ou ≥ 5 paradas | Entregue | `saudeEq` |

## C. Equipamentos · o desenho combinado (P11, P15, P16, P17, P19)

Mockup v5: **quatro visões sobre a mesma ficha**, com topo fixo e ficha única.

| ID | Requisito | Estado | Observação |
|---|---|---|---|
| E-01 | Seletor de visualização na página: Quadro de saúde (padrão), Linha do tempo, Planta · Linha 360°, Diagnóstico e regras; a escolha fica gravada no navegador | Entregue (3.7.0) | Seletor com Quadro de saúde, Linha do tempo, Planta · Linha 360° e Diagnóstico e regras, gravado no navegador (`equip-viz`, `equip-planta`, `equip-linha-tempo`). |
| E-02 | Topo fixo igual nas visualizações: Gargalo, Máquinas com problema, Perdendo por espera, Mais tempo produzindo (+ o limitante) | Entregue (3.3.0) | Fica acima do seletor e vale para todas as visualizações (`equip-viz`). |
| E-03 | Legenda das quatro cores e das duas fórmulas (ITP e Utilização) sempre visível | Entregue (3.3.0) | `legEst`, acima do seletor. |
| E-04 | Quadro: uma peça por máquina com faixa de estados, ITP, utilização, parado, paradas, OS, ações e motivos | Entregue | `tileSaude`, `equip-saude` |
| E-05 | Quadro: filtros Todas / Críticas / Atenção / Saudáveis, com contagem | Entregue (3.4.0) | `quadroCorpo`, `equip-quadro`. |
| E-06 | Quadro: agrupar por saúde ou pelo fluxo da Linha 360° (Comum, SST, EDTA) | Entregue (3.4.0) | Lê o export dos pontos da Linha 360° (`Ext.lin`); `equip-quadro`. |
| E-07 | Etiqueta "Esperando" na peça | Entregue | `tileSaude` |
| E-08 | Clicar numa peça abre a ficha numa gaveta, sem sair da visualização | Entregue (3.3.0) | Peça, nome nas respostas e etiquetas abrem a gaveta; Esc fecha e devolve o foco; "Ficha completa" abre a ficha em seções (`equip-viz`). |
| E-09 | Ficha única da máquina, igual em todas as visualizações, com a cascata de tempo (tempo total, ociosa, bloqueada, tempo ativo, parada, produzindo e a conta do ITP) | Entregue (3.3.0) | `gaveta`; a mesma gaveta serve às visualizações que abrirem máquinas. |
| E-10 | Ficha: Paradas por motivo com barra, OS e Ações lado a lado, botão "Abrir no Paradas" em destaque | Entregue (3.3.0) | `gaveta` (o link ainda leva só o equipamento; a janela de tempo está em E-18). |
| E-11 | Ficha: "nas paradas dela, as outras máquinas esperaram X" | Entregue (3.3.0) | `gaveta`, a partir de `limitouMin`. |
| E-12 | Linha do tempo: todas as máquinas no mesmo eixo de horas, com marca de turno | Entregue (3.7.0) | Lê `exports.estadosEquipamento.trechos` e `turnos` (Produção 3.1.14, aditivo, últimos 3 dias); escolha do dia (`equip-linha-tempo`). |
| E-13 | Linha do tempo: clicar numa parada marca o intervalo e lista o que ficou bloqueado e ocioso ao mesmo tempo nas outras | Entregue (3.7.0) | Minutos de cada máquina dentro do intervalo, somados; clicar de novo desmarca (`equip-linha-tempo`). |
| E-14 | Planta · Linha 360°: a visualização abre a Linha 360° já na camada escolhida (ITP, Utilização, Estado). Um mapa só | Entregue (3.5.0) | Visualização Planta · Linha 360°: camada ITP, Utilização ou Estado, ponto de cada equipamento, link para a Linha 360° já na camada e no ponto (`camada=itp&ponto=ID`), "Ver na planta" na gaveta; os sem ponto vão para o aviso (`equip-planta`). |
| E-15 | Planta: lista "Sem ponto na planta" com o aviso para vincular na Configuração | Entregue (na Linha 360°) | `l3-av`, `linha-estados` |
| E-16 | Diagnóstico e regras: as regras (ITP, utilização, gargalo, limitante, espera, saúde) e de onde vêm os números | Entregue (3.3.0) | `vizDiag`. A "leitura da página atual" do mockup era a auditoria desta conversa e não faz parte do produto. |
| E-17 | Seletor de turno (Dia todo, T1, T2, T3) | **Adiado** | Decisão do responsável em 03/12/2026: fica para depois. Hoje há período (hoje, ontem, 7 e 14 dias). |
| E-18 | Link do Paradas com janela de tempo e a parada marcada | Entregue (3.7.0) | `#janela=EQUIPAMENTO\|DE\|ATE\|EVENTO` no Paradas 3.1.0 abre a lista no equipamento e no período, com a parada aberta (`paradas-janela`). |
| E-19 | Cor de estado ≠ cor de resultado: Produzindo azul; verde, amarelo e vermelho só para saúde | Entregue | `sq-m` |

## D. Equipamentos · críticas da auditoria que viraram requisito (mockup, "O que a página atual faz")

| ID | Requisito | Estado | Observação |
|---|---|---|---|
| A-01 | Abrir na visão da linha inteira, não na ficha da primeira máquina | Entregue | Quadro de saúde é a aba inicial |
| A-02 | Mostrar estado, utilização e ITP por máquina | Entregue | |
| A-03 | Lista de equipamentos e linhas de OS acessíveis por teclado (botão ou link real, foco visível, nome acessível) | Entregue (3.6.0) | Lista lateral em `button` com nome acessível e `aria-current`; cada OS tem botão com o número (`equip-limpeza`). |
| A-04 | Só aparece o que tem conteúdo; TAGs e Padrões AM/TPM vazios não ocupam a ficha | Entregue (3.6.0) | As abas TAGs e Padrões AM/TPM só aparecem com itens; sem eles, uma linha na Visão geral (`equip-limpeza`). |
| A-05 | Link para o Paradas como ação primária em cada ficha, linha e peça | Entregue (3.7.0) | Peça, ficha (cabeçalho), gaveta e parada da linha do tempo levam o equipamento e o período (`equip-saude`, `equip-viz`). |
| A-06 | Um título, um botão de OS na ficha; sem "Voltar" sem destino; "Nova OS" não duplicada | Parcial (3.6.0) | Entregue: um só botão de OS por tela (na ficha e na gaveta, o da ficha; nas demais, o da página). **Fica fora:** o título da aba e o "Voltar" são do padrão da casca para todos os módulos (`vacCabAba`, `vacVoltar`); mudar é decisão da casca, não de Equipamentos (ver PENDENCIAS). |
| A-07 | Falhas com Pareto em barras, no mesmo período do restante da página | Entregue (3.6.0) | Resumo, Pareto por código (com barras) e catálogo seguem o período da página; sem as janelas 7/30/90 (`equip-limpeza`). |
| A-08 | Alerta de cada máquina (OS atrasada, ação atrasada) visível sem abrir a ficha | Entregue | Peça do Quadro e ponto na lista |

## E. Linha 360° · indicadores sobre o mapa (P17, P19)

| ID | Requisito | Estado | Onde / teste |
|---|---|---|---|
| L-01 | Camadas ITP, Utilização e Estado na Visão da linha, lendo o export da Produção | Entregue (#245) | `CAMADAS_EST`, `linha-estados` |
| L-02 | Cor do ITP pela meta (92% e 85%), não escala relativa | Entregue | idem |
| L-03 | Selos de Gargalo, Limitante e Espera nos pontos | Entregue | idem |
| L-04 | Ao clicar no índice, um cartão pequeno ao lado com o detalhe explicado | Entregue | `l3-cart` |
| L-05 | Equipamento sem ponto: aviso, entra no total | Entregue | `l3-av` |
| L-06 | Abrir a Linha 360° já na camada (`camada=itp\|util\|est`) | Entregue | `rota()` |

## F. Relatórios · Newsletter da linha (P23, P25, P26)

| ID | Requisito | Estado | Onde / teste |
|---|---|---|---|
| N-01 | Resumo semanal, diário, mensal e período livre | Entregue (#246) | `newsletter.cjs` |
| N-02 | Soma da produção e OEE em % contra a meta e o período anterior | Entregue | idem (confirmado pelo responsável em 03/12/2026) |
| N-03 | Gargalo, mais limitante e ITP por equipamento; paradas, scrap e Waste; OS e ações atrasadas | Entregue | idem |
| N-04 | PDF, Excel, texto e Outlook | Entregue | `rel02-formatos`, `outlook` |
| N-05 | Escolher quais assuntos entram (P25) | Entregue (#246) | `newsletter.cjs` |
| N-06 | Modelos prontos (P26) | Entregue (#246) | idem |
| N-07 | E-mail do Outlook em formato de newsletter (cartões, marcadores) | Entregue (#247) | idem |

## G. Outros pontos abertos

| ID | Item | Estado |
|---|---|---|
| X-01 | Outras abas de Equipamentos: ficha (#248) e Ordens de serviço com faixa de prazos (3.6.0, `equip-os-prazos`) | Entregue |
| X-02 | `base-limpa-formato` corrigido (relógio e texto do aviso) | Entregue (#247) |

## H. Árvore de equipamentos e mapa único (21/12/2026)

Desenho: [árvore e mapa único](superpowers/specs/2026-12-21-arvore-equipamentos-mapa-design.md).

| ID | Entrega | Estado | Onde / teste |
|---|---|---|---|
| AR-01 | Árvore no cadastro: Equipamento pai, vista em árvore, + filho, + componente, caminho e filhos na ficha | Entregue (3.2.131) | `motor/portal`, `vacArvore`; `vac-arvore`, `eq-arvore` |
| AR-02 | Mapa único e por nível; na árvore, local na planta ("Ponto N" ou "sem local") e "Ver no mapa" em cada nó (vieram da entrega 1) | Parcial (3.2.150): mapa único e por nível, painel com o local e `#foco=`. Falta o local e "Ver no mapa" na árvore da Administração (não entrou na Entrega 4) | `motor/linha`, `vacMapa`; `vac-mapa`, `linha-mapa-unico`, `linha-mapa-nivel`, `linha-mapa-achar`, `linha-mapa-vincular`, `linha-mapa-permissao` |
| AR-03 | Fotos ligadas ao equipamento | Entregue (3.2.160): dono pela pasta, correção no mapa, filtro, contagem e export. A galeria na ficha veio na Entrega 4 | `motor/linha`, `vacMapa`; `vac-mapa`, `linha-fotos-dono` |
| AR-04 | Ficha do equipamento › Mapa | Pronta na plataforma 3.2.184 (Equipamentos 3.10.0, Linha 360° 3.17.0): botão Mapa na ficha e na gaveta abre a Linha 360° por cima, com mover ponto, Colocar no mapa e fotos; caminho e galeria na ficha | `modulo/App`, `motor/linha`, `motor/equip`, `comum/bases` (`vacImagens`); `casca-sobre`, `casca-sobre-periodo`, `linha-sobre`, `linha-sobre-colisao`, `equip-mapa` |
| AR-05 | Celular: cadastro de campo | Pronta (3.2.226): 5a (EQ-ARV-05a, 3.2.213), a consulta em todos os celulares (árvore, busca, onde está e mapa por nível, sem sinal); 5b (EQ-ARV-05b), o celular ADM move pinos, propõe filhos e tira fotos marcadas, envia pelo Drive (receptor v8) ou por arquivos, e a plataforma aprova em dois passos (Administração cria os equipamentos; Linha 360° aplica pontos e fotos) | `celular/cadastro`, `celular/linha`, `comum/bases` (`vacCadProp`), `comum/interface` (`vacCelCaixa`, `vacCelArq`), `motor/linha` (`MapaEnv.pacote`, `CadProp`), `motor/portal` (Importações › 07, `CadPasso1`, caixa do perfil); `cad-celular*`, `cad-caixa`, `cad-aprovar-adm`, `cad-aprovar-linha`, `cad-retomar`, `cad-nfc`, `cad-ponta-a-ponta`, `linha-mapa-pacote`, `mapa-drive` |
| AR-06 | Análise por área | Pronta, sem número de versão (EQ-ARV-06) | `comum/bases` (`vacArea`), `motor/equip`, `motor/paradas`, `motor/linha`, `motor/portal`, `motor/oee`; `vac-area`, `equip-area`, `linha-area`, `paradas-area`, `newsletter-area`, `timeline-area` |

## Rota de implementação (ordem)

Cada fatia é uma PR, com a matriz atualizada, teste novo e captura de tela conferida contra o mockup v5.

1. **Fatia 1 · Estrutura (E-02, E-03, E-08, E-09, E-10, E-11, E-16 e parte de E-01): feita na 3.3.0** (PR desta branch).
2. **Fatia 2 · Quadro (E-05, E-06): feita na 3.4.0.** filtros por saúde; agrupar por fluxo (leitura aditiva do export dos pontos da Linha 360°).
3. **Fatia 3 · Planta (E-14): feita na 3.5.0.**
4. **Fatia 4 · Acessibilidade e limpeza (A-03, A-04, A-06, A-07): feita na 3.6.0**, junto com a aba Ordens de serviço.
5. **Fatia 5 · Linha do tempo (E-12, E-13, E-18, A-05): feita na 3.7.0.**
6. **Adiado:** E-17, seletor de turno.

As Ordens de serviço (X-01) entram na main pela PR própria, depois que as fatias 1 e 4 definirem o desenho da página, para não haver retrabalho.
