# Configurações: inventário do cadastro e da configuração (etapa 0)

Estado: histórico · atualizado 2026-11-28

Etapa 0 do desenho [Administração central](superpowers/specs/2026-11-23-administracao-central-design.md), levantamento de 23/11/2026. Lista o que é configuração ou cadastro, onde ficava, quem lê e para onde foi no formato v2. As 14 decisões no fim foram aceitas pelo responsável e seguem valendo. A comparação com as nove páginas antigas (colunas "Perdido ou resumido?" e "Cópias hoje") e os achados da época foram retirados; estão no histórico do Git.

## Como ler

- **Onde estava**: `bloco · tela · campo`. Blocos: `portal` (Administração), `oee` (Produção), `gel`, `perdas` (Waste), `paradas`, `equip`, `inic`, `linha`, `projetos`, `comum/bases`, `comum/interface`.
- **Destino v2**: assunto e tela da Administração onde a configuração passou a ser editada.

### Os oito assuntos

1. Planta e linha · 2. Produto · 3. Gel · 4. Equipamentos · 5. Turnos e metas · 6. Paradas e perdas · 7. Pessoas e acesso · 8. Sistema.

### Regra usada para separar configuração de dado do dia a dia

Vai para a Administração o que **define** como a linha funciona (cadastros, vigências, parâmetros, metas-padrão, motivos, calendário, regras de cálculo). Fica na página dona o que se **lança ou planeja** (plano do mês, ordens, programação de barris, abastecimento e estoque do gel, lançamentos, ações, ordens de serviço, checklists feitos). Preferência de tela (abas, tema, TV, filtros salvos) não é cadastro e não vai para a Administração.

---

## 1. Planta e linha

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Unidade fabril (nome) | portal · Parâmetros gerais · `parametros.unidade`; oee · `settings.unitName`; `linhas[].unidade` | relatórios, cabeçalhos | Planta e linha › Planta |
| Setor | portal · `parametros.setor`; oee · `settings.sector`; `linhas[].setor` | relatórios | Planta e linha › Planta |
| Fuso horário | portal · `parametros.fusoHorario`; oee · `settings.timezone` | todas as datas | Planta e linha › Planta |
| Calendário aplicável (texto "Segunda a sábado") | oee · `settings.calendar` (sem tela no Portal) | cabeçalho da Produção | Planta e linha › Calendário (texto vira dias de trabalho) |
| Dias de trabalho do plano do mês | oee · `settings.planWorkdays` (sem tela de edição) | Plano do mês | Planta e linha › Calendário |
| Linhas (código, nome, unidade, setor) | portal · `CAD_T.linhas`; oee · `db.lines` | todas | Planta e linha › Linhas |
| Descrição da linha | oee · `db.lines[].description` (não sincroniza) | Produção | Planta e linha › Linhas |
| Calendário de produção: dia sem produção e dia extra | portal · `CAD_T.calendario` (código = data); oee · `db.calendar` | Produção, Plano do mês | Planta e linha › Calendário; Plano do mês só lê |
| Motivos de "sem produção" programado | portal · `parametros.motivosSemProducaoProg`; oee · `settings.offMotivosProg` | Lançamento, Plano | Paradas e perdas › Motivos |
| Motivos de "sem produção" não programado | portal · `parametros.motivosSemProducaoNP`; oee · `settings.offMotivosNP` | Lançamento, OEE | Paradas e perdas › Motivos |
| Logo da planta | oee · `settings.logo`; paradas · `config.logo`; perdas · `Logo`; gel · `S.config.logo`; localStorage `vac.logo`; pasta `Marca/` | cabeçalhos e PDFs | Sistema › Marca (um só, ver seção 8) |
| Pasta da rede e base de cada página | cada motor · tela Base de dados / Pasta | gravação | Fica na página (infraestrutura) |

## 2. Produto

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Famílias (código, nome, cor) | portal · `CAD_T.familias`; oee · `db.families` | Produção, metas, Waste | Produto › Famílias |
| Cor da família | portal · `familias[].cor` | gráficos | Produto › Famílias (uma linha para as cores) |
| Catálogos: código, nome, tipo (tubo/preparação), unidade | portal · `CAD_T.catalogos`; oee · `db.catalogs`; gel · `S.catalogs[].num/desc` | Produção, Gel, Waste | Produto › Catálogos |
| Catálogo: família, linha, formato (texto), volume, aditivo, código SAP, cor | portal · `catalogos[]`; gel · `S.catalogs[].color`; oee · `catalogs[].color` | idem | Produto › Catálogos |
| Catálogo: "Máquina" (escopo do catálogo) e "Observação" | oee · `catalogs[].machineId/note` | Produção | Produto › Catálogos (observação) · máquina some (a meta já escopa por máquina) |
| Catálogo: situação (ativo) e vigência inicial/final | portal · `catalogos[].ativo`; `vigencias`; gel · `S.catalogs[].active` | todas | Produto › Catálogos |
| PPH nominal do catálogo (vigência) | portal · `catalogos[].vigencias[].pphNominal` | OEE, Gel | Produto › Catálogos (vigência) |
| Tubos por caixa e caixas por lote (vigência) | portal · `vigencias[].tubosPorCaixa/caixasPorLote`; gel · `S.catalogs[].lotSize` | Gel, PCP | Produto › Catálogos (vigência) |
| Materiais: código SAP, descrição, unidade, tipo, tipo SAP | portal · `CAD_T.materiais`; perdas · `config.tipos` | Waste, Gel, BOM | Produto › Materiais |
| Tipos de item e causas (texto) | perdas · `config.tipos`, `config.causas` | Waste | Produto › Materiais (tipos); Paradas e perdas (causas) |
| BOM (lista técnica) por catálogo, com vigência | portal · `CAD_T.bom` (itens e quantidade por milheiro) | Produção (ordens), Gel, Waste | Produto › BOM (gel dentro da BOM) |
| Preço de material (com vigência) | portal · `CAD_T.precos`; gel · `S.config.prices` | Gel, Waste | Produto › Preços |
| Câmbio (cotação com vigência) | portal · `CAD_T.cambio` | Gel, Waste | Produto › Preços (ou Sistema; ver Decisões) |
| Gel aplicado por catálogo (g/tubo) | portal · `catalogos[].gel.vig[].gTubo`; gel · `S.catalogs[].vig` | Gel, Produção (scrap) | Produto › Gel do produto |
| BOM do SAP em kg, base e tolerância % | portal · `gel.vig[].bomKg/bomBase/tol` | Gel (índice), Produção | Produto › Gel do produto |
| Formato do tubo do catálogo (100 ou 75) | portal · `catalogos[].gel.fmt` e `catalogos[].formato` (texto livre) | Gel, Produção | Produto › Catálogos (um só) |
| Tamanho do lote e velocidade (tubos/h) do Gel | portal · `gel.lotSize`, `gel.rateH` | Gel (plano) | Produto › Catálogos (usa só os campos de vigência) |
| Preparação de aditivo ligada à BOM (onde é usada) | portal · catálogo tipo `preparacao` + BOM | Portal | Produto › BOM |
| Metas por família ou catálogo |  |  |  |

## 3. Gel

Cadeia que o responsável quer numa tela só: **formato com vigência → composições → equipamentos / locais de descarte → scrap**.

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Formato do tubo: vigência (a partir de) | portal · Parâmetros › Gestão de Gel › Formatos de tubo · `parametros.gel.formatos[].from`; gel · `S.config.fmts` | Gel, Produção (scrap, Teórico × Real) | Gel › Formatos |
| Peso do saco (embalagem de pesagem, g) | portal · `formatos[].tara`; `GEL_FMT_DEF.tara` = 75 | Registrar scrap | Gel › Formatos |
| Folha plástica da purga (g) | portal · `formatos[].taraP` (padrão 5) | scrap de purga | Gel › Formatos |
| Sobra padrão de gel por barril (kg) | portal · `formatos[].sobra` | composição Barril | Gel › Formatos |
| Componentes por formato: tubo vazio, gel, aditivo/spray, tampa + rolha (g), Tubo 100 e Tubo 75 | portal · `formatos[].f['100'/'75'].tubo/gel/adit/tr`; gel · `S.config.fmts` | Gel, Produção | Gel › Formatos |
| Padrão embutido do formato | portal · `GEL_FMT_DEF`; gel · `FMT_DEF`; Gel `PROC_DEF` | quando não há vigência | Sai (sem vigência = aviso) |
| Etiqueta contada em unidades (não pesa) | texto em `COMPS.completo` | explicação | Gel › Composições (texto de ajuda) |
| Composição: Tubo completo (tubo + tampa + rolha + etiqueta + gel + aditivo) | portal · `GEL_COMPS` (só rótulo); gel · `COMPS` (rótulo e partes) | descartes e Registrar scrap | Gel › Composições (calculadas, visíveis) |
| Composição: Tubo + gel | idem | idem | Gel › Composições |
| Composição: Tubo + gel + spray | idem | idem | Gel › Composições |
| Composição: Gel puro (purga, barril) | idem | idem | Gel › Composições |
| Composição: Barril (barris × sobra padrão) | idem | idem | Gel › Composições |
| Categoria de scrap (Tubos, Barril, Purga) | portal · `GEL_SCAT`; gel · `SCAT` | scrap, relatórios | Gel › Composições (lista fixa única) |
| Perda em tubos, barril e purga (% do gel) e gel/tubo padrão | portal · `parametros.gel.processo[].g/pT/pB/pP`; gel · `S.config.params` | teórico do Gel, Produção | Gel › Perdas teóricas |
| Calculadora da perda: scrap no período, tubos bons, divisão tubos/barril/purga, perda total | (não existe) | ajuda a preencher | Gel › Perdas teóricas (calculadora) |
| Registrado por, em cada vigência de processo | portal · auditoria genérica | auditoria | Gel › Perdas teóricas |
| Gel lido da Produção a partir de (corte) | portal · `parametros.gel.registroPelaProducaoDesde` | Gel (`GelProd.corte`) | Gel › Origem do scrap |
| Motivos de descarte do gel (nome, vale para quais composições, ativo) | portal · `parametros.gel.motivos[]` (id, name, comps, active); gel · `S.config.motivos` | Registrar scrap, relatórios | Gel › Motivos |
| Locais de descarte por equipamento: local, composição, categoria, motivos aceitos | portal · Equipamentos ficha · `equipamentos[].gel.descs[]`; gel · `S.config.equips[].descs` | Registrar scrap (Produção e Gel) | Gel › Locais de descarte |
| Embalagem própria do equipamento (g) | portal · `equipamentos[].gel.tara`; gel · `S.config.equips[].tara` | Registrar scrap | Gel › Locais de descarte |
| Equipamento do Gel ligado ao equipamento do cadastro (código) | gel · `S.config.equips[].portal` | Gel | Gel › Locais de descarte (só o código) |
| Ordem dos equipamentos no Registrar scrap | gel · ordem do array `S.config.equips` (ordem de entrada) | Registrar scrap | Gel › Locais de descarte (ordem) |
| Indicador relativo de scrap (kg a cada N mil tubos, padrão 100) | gel · `S.config.scrapBase` (lido por `relK`, sem editor) | relatórios do Gel | Gel › Indicadores |
| Ritmo: meta sem histórico (900 000/dia), capacidade nominal (1 200 000/dia), dias na média (10), velocidade máxima (72 000 tubos/h), meta de OEE | gel · `S.config.pcpParams` (lido por `pcpPar`, sem editor) | projeção e plano do Gel | Turnos e metas › Ritmo (ver Decisões) |
| Turnos do Gel (vigência, dias, turnos, pausa fixa) | portal · `CAD_T.turnos` (`vacTurnosEm`); gel · `S.config.shifts`, `DEF_SHIFT` | Gel (horas planejadas) | Turnos e metas › Turnos |
| Abono padrão por dia da semana e motivos de abono do Gel | portal · pausas sem horário em `turnos[].vigencias[].pausas`; gel · `S.config.abDefault`, `abMotivos` | Gel | Turnos e metas › Turnos (pausas) |
| Preço do gel (US$/kg) e cotação | portal · `precos` + `cambio`; gel · `S.config.prices` | custo do gel | Produto › Preços |
| Gel por catálogo (aplicado, BOM, tolerância, formato, lote, velocidade) | ver seção 2 |  | Produto › Gel do produto |
| Programação: modo da fila (plano ou apontamento) | gel · `S.config.fifoMode` | HOJE, TV, fichas | Gel › Regras do estoque (ver Decisões) |
| Programação: barris por dia típico e máximo | gel · `S.config.typicalPerDay`, `maxPerDay` | plano | Gel › Regras do estoque |
| Cabeçotes da máquina e barris por cabeçote | gel · `S.config.lineHeads`, `barrelsPerHead` | auditoria de cabeçotes | Gel › Regras do estoque |
| Usar catálogos na programação | gel · `S.config.useCatalog` | plano | Gel › Regras do estoque |
| Gel remanescente padrão (kg), tolerância remanescente × SAP, medição confiável desde | gel · `S.config.remKg`, `remTol`, `sapFrom` | baixa de barril | Gel › Regras do estoque |
| Bomba: kg por cm, altura útil do barril, medição desatualizada após (h) | gel · `S.config.kgPerCm`, `drumH`, `measStaleH` | estimativa de barril | Gel › Regras do estoque |
| Vencimento crítico, atenção, lotes em "Próximos", janela do consumo, alerta de Hold | gel · `S.config.critDays`, `warnDays`, `nextBatches`, `rateWindow`, `holdAlertDays`; portal · `config.avisoDias` (aviso do Portal) | alertas | Gel › Regras do estoque (um só) |
| Locais do SAP: tipo (etapa 1 a 6, alerta, fora do fluxo), zona, locais criados à mão | gel · `S.config.locs`, `locZone`, `locZonePend`, `locsManual`, `zoneSteps`, `flow`, `locAlerts` | FIFO, auditoria | Decisão: Gel › Regras do estoque ou fica no Gel |
| Plano de barris, extras, paradas, baselines, planos | gel · `S.config.pcp` | plano | Fica na página (dado do dia a dia) |
| Ordem (Work Order) ↔ lote do PCP (tabela colada) | gel · `S.config.woMap` | rastreabilidade | Fica na página |
| Projeção do ano fiscal por catálogo | gel · `S.config.calcProj`, `calcProjFY` | simulador | Fica na página |
| Origem do relatório SAP (mesma pasta ou subpasta) | gel · `S.config.sapSrc` | importação | Fica na página (infraestrutura) |
| Modelos de relatório e layouts do painel | gel · `S.config.repTpls`, `dbViews` | Gel | Preferência |
| Modo TV e Apresentação (segundos, telas) | gel · `S.config.tvSeconds`, `tvScreens`, `ldSeconds`, `ldScreens`, `ldView` | TV | Preferência |
| Nome da página, tema, abas visíveis e ordem, aba inicial | gel · `S.config.pageName`; abas em `ui.prefs` (`tabs`, `tabOrder`, `tabHl`, `home`) | tela | Preferência |
| Consulta dos cadastros do Gel (turnos, preço, catálogos, equipamentos, materiais) | gel · Config › Consulta de cadastros (`vacConsultaCad`) | Gel | Sai (o Gel só lê por `vacCad`) |

## 4. Equipamentos

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Equipamentos: código, nome, linha, posição, tipo, papel (oee ou equipamento) | portal · `CAD_T.equipamentos`; oee · `db.machines`; equip, linha, paradas, gel leem `vacCad` | todas | Equipamentos › Equipamentos |
| Fabricante, modelo, nº de série, ano | portal · `equipamentos[]` | Equipamentos | Equipamentos › Dados técnicos |
| Outros nomes (de-para) | portal · `equipamentos[].apelidos`; paradas · `config.deparaMaquina`; linha · `pontos[].chaves` | importação do Forms, Linha 360° | Equipamentos › Outros nomes (um só) |
| Código MES, departamento, centro de trabalho | portal · `equipamentos[].codigoMes/departamento/centroTrabalho` | Produção (servidor), SAP | Equipamentos › de-para MES |
| Categoria (equipamento da linha ou Equipamento – Gel) | portal · `equipamentos[].categoria` | Gel | Equipamentos › Equipamentos |
| Componentes (código `<EQ>-Cnn`, sistema, criticidade, material SAP) | portal · `CAD_T.componentes` | Paradas, Equipamentos | Equipamentos › Componentes |
| Modos de falha | portal · `CAD_T.modosFalha`; paradas · `MODOS_PADRAO` | Paradas | Equipamentos › Modos de falha |
| Matriz de paradas (qual código vale em qual equipamento) | portal · Matriz · `paradas[].equipamentos`; paradas · `config.matriz` | Paradas, Produção | Paradas e perdas › Códigos (matriz) |
| TAGs de equipamento (código, equipamento, propósito) | equip · `D.tags[]` (base `equipamentos-base.json`) | Equipamentos, Produção | Decisão: Equipamentos › TAGs |
| Vigência da TAG (nome no mês, tipo, unidade) | equip · `tags[].vigencias[]` | idem | idem |
| Mapa de tags da linha do tempo (tag do equipamento/MES → estado macro, prioridade, vigência) | oee · Config › Mapa de tags · `Timeline.tagMap` (`TAGS_PADRAO` embutido) | Linha do tempo | Equipamentos › Tags (ou Sistema; ver Decisões) |
| Padrões AM/TPM (tipo, equipamento, ponto, periodicidade, faixa, habilitação) | equip · `D.padroes[]` | Equipamentos | Fica na página (TPM intocado) |
| Guia do código de parada por equipamento | portal · texto "Guia" na ficha da parada | Paradas (verso do formulário) | Paradas e perdas › Códigos |
| Pontos da planta: nome, posição x/y, fluxo, chaves de equipamento | linha · `D.pontos`, `PONTOS_PADRAO` | Linha 360° | Decisão: desenho do mapa (ver Decisões) |
| Áreas (polígono, pontos) | linha · `D.areas`, `AREAS_PADRAO` | Linha 360° | idem |
| Postos de operador (OP1, OP2, OP3; ponto; área) | linha · `D.postos`, `POSTOS_PADRAO`, `OP_COR` | Linha 360° | idem |
| Fluxos (Comum, EDTA, SST) e trajetos | linha · `FLUXOS`, `TRAJETOS` | Linha 360° | idem |
| Planta baixa e fotos na planta | `IMAGENS/PLANTA_BAIXA.SVG`; `vacImagens` | Linha 360° | Decisão (ver Decisões) |
| Checklists e frequência (turno, dia, semana) | linha · `D.checklists`, `FREQ` | Linha 360° | Decisão (definição na Administração, feitos na página) |

## 5. Turnos e metas

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Turnos: código, nome, linha, cor | portal · `CAD_T.turnos`; oee · `db.shifts` | Produção, Gel, apps | Turnos e metas › Turnos |
| Vigência do turno: início, fim (24 h+), dias, ativo | portal · `turnos[].vigencias[]` | idem | Turnos e metas › Turnos |
| Pausas planejadas (rótulo, início, fim, dias, desconta) | portal · `vigencias[].pausas[]` | Produção | Turnos e metas › Turnos |
| Intervalos do Hora a Hora: pela regra ou personalizados | portal · `vigencias[].intervalos[]`; oee · `breaks`/`template` | Hora a Hora | Turnos e metas › Turnos |
| Turno não produtivo | portal · `vigencias[].naoProdutivo` | Produção | Turnos e metas › Turnos |
| Somar pedaço final de até N min ao intervalo anterior | portal · `vigencias[].regraPedacoFinal`; oee · `settings.tailMergeMax` | Hora a Hora | Turnos e metas › Turnos (só na vigência) |
| Motivos de abono | portal · `parametros.motivosAbono`; oee · `settings.abMotivos`; gel · `S.config.abMotivos` | Lançamento | Turnos e metas › Abonos |
| Abono padrão por dia da semana (min e motivo) | oee · `settings.abDefault` (editado na Produção); portal · pausas sem horário | Lançamento | Turnos e metas › Abonos |
| Hora extra: máximo além do turno (60 min) | oee · `settings.horaExtraMax` (sem tela) | Lançamento | Turnos e metas › Hora extra |
| Meta de OEE (por catálogo, família, máquina, linha) com vigência | portal · `CAD_T.metasOee`; oee · `db.targets` | Produção, Gel, apps | Turnos e metas › Metas de OEE |
| PPH da meta, meta diária de referência | portal · `metasOee[].vigencias[].pph/metaDiaria` | Produção | idem |
| Semáforo próprio da meta (verde, amarelo) | portal · `vigencias[].semaforoVerdePct/AmareloPct` | Produção | idem |
| Cobertura mínima do apontamento e divergência máxima (por meta) | portal · `vigencias[].coberturaMinPct/divergenciaMaxPct`; oee · `settings.coverageMin/divergenceMax` | Pendências | Turnos e metas › Metas de OEE (padrão + por meta) |
| Quadro hora a hora da meta (intervalos importados da planilha) | portal · `metasOee[].vigencias[].quadro` (só consulta, importado); oee · `targets[].intervalBoard` | Produção | Turnos e metas › Metas de OEE |
| Prioridade de busca da meta (catálogo + máquina → … → linha) | oee · motor de metas | OEE | Regra de cálculo (não muda) |
| Arredondamento da meta (múltiplo, vigência) | portal · `parametros.producao.arredondamentoMeta[]`; oee · `settings.roundingVig`, `roundingUnit` | Hora a Hora | Turnos e metas › Metas de OEE |
| Unidade de lançamento (1000) e rótulo ("mil") | portal · `parametros.producao.unidadeLancamento/rotuloUnidade`; oee · `settings.entryUnit/unitLabel` | Lançamento | Turnos e metas › Lançamento |
| Casas decimais dos percentuais | portal · `parametros.producao.casasPct`; oee · `PCT_D` | Produção | Sistema › Exibição |
| Continuidade entre caixas (min) | portal · `parametros.producao.continuidadeMin`; oee · `settings.continuityMin` | troca de turno | Turnos e metas › Turnos |
| Produção fora de turno vale a partir de | portal · `parametros.producao.foraTurnoDesde`; oee · `settings.foraTurnoDesde` | reatribuição | Turnos e metas › Turnos |
| Metas da área (Waste mensal, SQDCP, etc.) | portal · `CAD_T.metasArea` (`WASTE-MES`); perdas · `config.meta` | Waste, Portal | Turnos e metas › Metas da área |
| Metas de OSM | portal · `CAD_T.metasOsm` | Iniciativas | Turnos e metas › Metas de OSM |
| Plano do mês e ordens | oee · `plans`, `ordens-base.json` | Produção | Fica na página |
| Meta do dia (lançada por vigência) e hora extra do dia | oee · `productionDays` | Produção | Fica na página |
| Ritmo do Gel (meta, capacidade, velocidade máxima) |  |  | Decisão |

## 6. Paradas e perdas

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Códigos de parada: código, nº (3 dígitos), nome, categoria, subcategoria, cor, macro | portal · `CAD_T.paradas`; oee · `db.downtimeCodes`; paradas · catálogo `CAT_PROPOSTO` | Produção, Paradas, Portal | Paradas e perdas › Códigos |
| Pilar (U, D, P, Q), classe (fixa, por duração, calculada, em peças), onde se aponta | portal · `paradas[].pilar/classe/ondeAponta` | classificação | idem |
| Impacto: planejada, desconta do planejado, afeta D, P, Q, entra no Pareto, aparece no relatório | portal · `paradas[].planejada/descontaPlanejado/afetaD/afetaP/afetaQ/pareto/relatorio` | OEE | idem (contrato 7: classificação não muda) |
| Regras: exige observação, horário, catálogo anterior/seguinte, componente, troca de peça, duração manual, temporário | portal · `paradas[].exige*`, `duracaoManual`, `temporario` | Lançamento, Paradas | idem |
| Vigência do código de parada (inicial/final) | oee · `downtimeCodes[].validFrom/validTo`; portal · sem `vig` | Produção | Paradas e perdas › Códigos (vigência) |
| Descrição do código | oee · `downtimeCodes[].description` | Produção | idem |
| Edição em lote e importação dos códigos | portal · Matriz de paradas, Importar | Portal | idem |
| Código de parada no Forms (de-para de tipo) | paradas · `config.deparaTipo` | importação | Paradas e perdas › Códigos (de-para) |
| Limite de microparada (5 min) | portal · `parametros.limiteMicroMin`; paradas · `config.limiteMicroMin` (local) | Paradas, Produção | Sistema › Parâmetros de cálculo |
| Parada longa (30 min) / fila técnica | portal · `parametros.paradaLongaMin`; oee · `settings.longStopMin`; paradas · `config.filaMin` | Produção, Paradas | Sistema › Parâmetros de cálculo |
| Horas programadas por dia (sem OEE) | paradas · `config.horasDia` (17) | tempo de operação | Sistema › Parâmetros de cálculo |
| Ignorar nas análises antes de | paradas · `config.ignorarAntesDe` | análises | Sistema › Parâmetros de cálculo |
| Ações padrão ("ação tomada") | portal · `parametros.acoesPadrao`; paradas · `ACOES_PADRAO` | Paradas | Paradas e perdas › Listas |
| Motivos de abono e de "sem produção" |  |  | Paradas e perdas › Motivos |
| Problemas da QN (lista) | oee · `settings.qnProblemas` (Config › Problemas de QN) | Lançamento | Paradas e perdas › Listas |
| Waste: limites de criticidade (atenção, alto, crítico em R$ e %, piso) | perdas · `config.thr` | semáforo do Waste | Paradas e perdas › Waste |
| Waste: regra de sinal (calculado × SAP, inverter) | perdas · `config.sign`, `sapInv` | cálculo | Paradas e perdas › Waste |
| Waste: formato de número, versão da KKBC (por ordem, por ordem e mês) | perdas · `config.num`, `ver` | importação | Paradas e perdas › Waste |
| Waste: grupos de custo usados | perdas · `config.grupos` | análise | idem |
| Waste: moeda das importações | sem opção: só BRL entra (3.2.32); sem coluna de moeda pede a confirmação "este arquivo é BRL"; `config.moedaPadrao` antigo é ignorado, com aviso em Qualidade dos dados | importação | idem |
| Waste: casas decimais (cards e tabelas) | perdas · localStorage `perdas.cents`, `perdas.centsTab` (por computador) | exibição | Preferência |
| Waste: nomes de cabeçalho (alias) e escolhas da prévia | perdas · `config.alias`, `layouts` | importação | Paradas e perdas › Waste |
| Waste: causas (por tipo, lista) | perdas · `config.causas` | ações de causa | Paradas e perdas › Listas |
| Waste: tipos de item (rolha, tubo…) | perdas · `config.tipos`; portal · `materiais[].tipo` | Waste | Produto › Materiais |
| Iniciativas: status, prioridade, origem, vínculos, eficácia, status do KAS | inic · `STATUS`, `PRIO`, `ORIGENS`, `VINC`, `EFIC`, `KAS_ST` | Iniciativas | Sistema › Vocabulários (ver Decisões) |
| Programas de melhoria (KAS, OSM, 5S e outros) | portal · `CAD_T.programas`; inic · `ABAS`, `ORIGENS` | Iniciativas | Sistema › Programas |

## 7. Pessoas e acesso

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Usuários: ID/matrícula, nome, perfil, turno, especialidade, área, e-mail, página inicial | portal · `CAD_T.usuarios` | todas | Pessoas e acesso › Usuários |
| Perfis: código, nome, página inicial, descrição, "edita sem senha" | portal · `CAD_T.perfis`, `DEFAULT_PERFIS` | todas | Pessoas e acesso › Perfis |
| Permissões por página e função (ver, lançar, fechar, importar, exportar, excluir, configurar) | portal · `perfis[].permissoes`, `PERM_MODS`, `PERM_FN` | `vacPode` em todas | Pessoas e acesso › Perfis |
| Permissão para editar por assunto da Administração | (não existe) | Administração | Pessoas e acesso › Perfis |
| Layout padrão do perfil (cópia do arquivo de preferências de um usuário) | portal · `perfis[].layout` (chaves de preferência) | cabeçalho/kit | Pessoas e acesso › Perfis |
| Senha de edição do cadastro e editores | portal · `D.seguranca` (hash, editores, trocar) | Administração | Pessoas e acesso › Segurança |
| Senha de cada pessoa (login `vacLogin`) | portal · `usuarios[].senha` (PBKDF2) | todas | Pessoas e acesso › Usuários |
| Autocadastro (perfil Consulta) | portal · perfil `CONSULTA` | login | Pessoas e acesso › Perfis |
| Nome do usuário na página (identificação local) | localStorage `vac.userId`; oee · `Store.S.user`; gel · `myName`; paradas · `user()` | gravações | Preferência (vem do login) |

## 8. Sistema

| Configuração | Onde estava | Quem lê | Destino v2 |
|---|---|---|---|
| Semáforo comum: verde a partir de, amarelo a partir de, usar amarelo | portal · `parametros.semaforoVerdePct/AmareloPct/semaforoAmarelo`; oee · `settings.semaphore`; por meta | todas as páginas | Sistema › Parâmetros de cálculo |
| Modo da Performance (1 ou 2) e premissa de perda de velocidade | oee · `settings.perfMode`, `speedLossPremise` (só Produção) | OEE | Sistema › Parâmetros de cálculo (sem mudar o efeito) |
| Cobertura mínima e divergência máxima (padrão geral) | oee · `settings.coverageMin`, `divergenceMax` | Pendências | Sistema › Parâmetros de cálculo |
| Pendências: dias para trás, alerta de lançamento aberto (h) | oee · `settings.pendDaysBack`, `openHoursAlert` | Pendências | Sistema › Parâmetros de cálculo |
| Servidor/MES: peças por caixa, sem caixa por mais de N min, tolerância por hora, troca acima de N min | oee · `settings.serverBoxQty`, `serverGapMin`, `serverHourTol`, `serverSetupMax` | importação do servidor | Sistema › Servidor / MES |
| Recarga automática (s) e rodízio da TV (s) | oee · `settings.autoReloadSec`, `tvRotateSec` | tela | Preferência |
| Abas da página (ordem, visíveis, destaque, aba inicial) | oee · `Cfg.abas` (`App.prefs.tabs`); gel · `ui.prefs.tabs/tabOrder/tabHl/home` | tela | Preferência |
| Estado das abas (em construção) | oee · `settings.tabState` | tela | Sistema › Páginas |
| Exibição das quantidades (milheiros ou número completo) | localStorage `vac.qtd`; portal · Neste computador | todas | Preferência |
| Botões em destaque na barra | portal · `parametros.destaques` | barra de comandos | Sistema › Páginas |
| Backup: retenção em dias | portal · `parametros.backupDias` | `vacBackupRegistro` | Sistema › Backup |
| Backup: pasta, criar, restaurar | cada motor · tela Backup; portal · Backups do cadastro | gravação | Fica na página (restaurar) + Sistema › Backup (política) |
| Módulos: caminho do HTML, ocultar, menu Outros, situação (estável, atualização, construção) | portal · `config.sistemas` (em `portal-base.json`) | barra de navegação | Sistema › Páginas |
| Links do menu Outros | portal · `config.links` | barra | Sistema › Páginas |
| Aviso de gel vencendo (dias de antecedência) | portal · `config.avisoDias` | Portal | Gel › Regras do estoque |
| Versões das páginas, Novidades, Auditoria | portal · telas Versões, Novidades, Auditoria | Portal | Sistema › Versões / Auditoria |
| Importações SAP (CS12, BOM, componentes, equipamento × mês, Meta OEE FY27) | portal · Integrações SAP | cadastro | Sistema › Importações |
| "Trazer configurações das páginas" | portal · `TrazCfg` (Só no Gel, Só na Produção, Parâmetros, Pausas e abonos, Regras de apontamento, Câmbio, Preço do gel, Metas…) | uso único | Sai na etapa 8 (importador único) |
| Apps de celular (Meu Turno e Manutenção) | portal · Apps de celular (`MT_APP.cfg`, gera o HTML com o cadastro) | celular | Sistema › Apps de celular |
| TV (telas, segundos) | cada motor | TV | Preferência |
| Demonstração e dados de exemplo | portal · Configuração › Demonstração | — | Fica na página |
| Limpar base | cada motor | — | Fica na página (restrito) |
| Integração entre páginas (leitura do exports) | `vacFicha` e `exports` em cada base | todas | Fica (exports só de resultados) |

---

## Decisões para o responsável

> **Respondidas pelo responsável em 23/11/2026:** todas as propostas abaixo aceitas. Item 10: o gel do Tubo 100 é **0,936 g desde 01/10/2025**.

O inventário não resolve estas; a ordem das etapas 3 a 7 pode mudar conforme a resposta.

1. **Linha 360° (pontos, áreas, postos, checklists, planta, fotos) é configuração ou desenho do mapa?** Proposta: a **definição** (quais pontos existem, quais equipamentos cada um tem, postos, checklists) vai para a Administração; a **posição na planta** (x/y, polígonos, fotos) continua na Linha 360° como desenho do mapa. O de-para `chaves` dos pontos some quando o equipamento do ponto passar a ser o código do cadastro.
2. **Gel: regras do estoque** (modo da fila, barris por dia, cabeçotes, remanescente, bomba em kg/cm, altura do barril, vencimentos, locais e zonas do SAP) são configuração que muda raramente, mas pertencem ao estoque e ao abastecimento, que a regra 8 manda deixar na página. Proposta: ir para a Administração só o que é **parâmetro de regra** (remanescente, kg por cm, altura, tolerâncias, vencimento, cabeçotes); locais e zonas do SAP ficam no Gel. Decidir.
3. **Ritmo do Gel** (meta sem histórico, capacidade nominal, velocidade máxima 72 000 tubos/h, meta de OEE): hoje sem tela e com padrão embutido. Vai para "Turnos e metas" ou para "Gel"? A velocidade máxima de 72 000 tubos/h conflita com o PPH nominal por catálogo?
4. **Preços de material e câmbio**: o desenho não os coloca em nenhum dos oito assuntos. Proposta: Produto › Preços; Câmbio no mesmo lugar.
5. **Tags**: TAGs de equipamento (Equipamentos) e mapa de tags da Linha do tempo (Produção) são duas listas. Unificar em Equipamentos › Tags? Mexe com TPM e com a classificação de paradas (contrato 7); só com autorização.
6. **Padrões AM/TPM e TAGs de equipamento**: mantidos na página (TPM intocado), ou cadastro na Administração?
7. **Vigência dos códigos de parada**: a Produção antiga tinha vigência inicial/final por código e a Administração não. Recuperar? Mudar a classificação hoje vale para o passado inteiro (contrato 2 manda vigência imutável).
8. **Vocabulários fixos** (status, prioridade, origem de ações; causas e tipos do Waste): ficam no código ou viram listas editáveis na Administração?
9. **Padrões embutidos que mascaram ausência** (`GEL_FMT_DEF` 0,834, `GEL_PROC_DEF`, `DEFAULT_PERFIS`, `TAGS_PADRAO`, `DEFAULT_CAUSAS`, `DEFAULT_TIPOS`): sair com o importador (sem dado, aviso) ou ficar como sugestão de partida?
10. **Valor do gel do Tubo 100**: confirmar com o responsável qual é o 0,936 g vigente e desde quando; ele precisa estar numa vigência real antes de qualquer teste de "mesmos números do antigo".
11. **Calendário de produção**: o Plano do mês ainda permite marcar dia sem produção fora da Administração. Passar a só ler?
12. **Câmbio e preço digitados no Gel** (`S.config.prices`): descartar na importação, já que o Portal tem `precos` e `cambio`?
13. **Permissão por assunto**: usar os mesmos oito assuntos na tabela de perfis; confirmar os perfis iniciais (Processos edita tudo; PCP só Planta e Turnos e metas; Almoxarifado só Gel).
14. **Logo e marca**: um só lugar (Sistema › Marca) com a pasta externa `Marca/` como fonte, e as quatro cópias saem.
