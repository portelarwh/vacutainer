# Base limpa (24/11/2026): inventário do que sai do código

Estado: histórico · atualizado 2026-11-28

Bloco 2 do desenho `docs/superpowers/specs/2026-11-24-base-limpa-e-paginas-sem-copia-design.md`, **concluído**. A plataforma recomeça com a base vazia. Não se escreve compatibilidade com base, cadastro ou export de versão anterior: versão diferente bloqueia a gravação ("Base de versão anterior. Comece uma base nova nesta pasta.") e o export de versão anterior de outro motor não é usado ("Dados de <página> em versão anterior").

Este documento é o inventário do que **saiu** do código e do que **ficou de propósito**, por bloco. O teste `base-limpa.test.mjs` (lista `PROIBIDO`) impede a volta ao caminho normal. Os números de linha da época foram retirados: procure pelo nome (`node scripts/bloco.mjs <id>`).

Fatos que valem:
- Todas as bases tinham versão 1 (o cadastro, 2) e `exportsVersion: 1`. "Versão anterior" é "sem número" ou menor que a atual. Versões de hoje (4.0.4, TROCA-BASE-ID): cadastro e Produção 3, as outras oito bases 2, todas com `baseId`; `exportsVersion` continua 1.
- Ficaram, por não serem base, cadastro nem export: preferências do navegador (nomes antigos de tema, lista `vac.sistemas`, aspas em chaves do Paradas), aliases de navegação (`#aba=piloto`, `#aba=panel`) e caminhos de arquivos de marca.

## comum/bases

| trecho (função ou id) | o que faz | decisão | motivo |
|---|---|---|---|
| `VAC_BASES_DIR`, `vacRaiz` ramo "arquivo vazio na pasta de bases: usa a raiz" e `return raiz.getFileHandle(nome)` quando a base não está em `00. Bases` | lê a base na raiz da pasta quando ainda não foi movida para `00. Bases` | sai (só o ramo de leitura na raiz; `vacRaiz` continua levando as bases para `00. Bases` na gravação e na leitura) | layout antigo de pasta |
| `vacMoverBases`, `vacMoverUma`, `decidir`, `tirarDaRaiz`, trava `.<base>.migrando`, backup tipo `raiz-antiga` e `antes-de-mover-para-00-Bases` | move a base da raiz para `00. Bases` e guarda a raiz antiga em `00. Backups` | sai | mudança de layout de pasta; pasta nova nasce em `00. Bases` |
| `vacAvisoBases` | mensagem do resultado de `vacMoverBases` | sai | só serve a `vacMoverBases` |
| comentário do cabeçalho "vac-bases v2" | explica a mudança da raiz | sai | só sai junto com o código que explica |
| `vacPessoa.achar` por nome, `id(nome, idGuardado)` pelo nome, `nome()` com `achar(nomeGuardado)`, `mesma`, `deTexto` quando o texto é um nome, `opcoes` | reconhece registro antigo que só tem nome, achando o ID pelo nome se único | sai (fica `porId`; `id(nome, idGuardado)` devolve só o `idGuardado`; `mesma` compara só IDs; `nome(id, nomeGuardado)` mostra o nome do ID e, se o ID não existir, o `nomeGuardado`) | contrato 8 perde "registro antigo só com nome" |
| comentário `vacPessoa` "Registro antigo só com nome…" | explica a regra acima | sai | acompanha o código |
| `vacBackupRegistro.ARQ = 'registro-backup.log'` e a leitura do arquivo legado em `ler`, export `ARQ` | lê o `registro-backup.log` único de antes dos logs por estação | sai (fica só `registro-backup-<id>.log`) | contrato 9 perde o log legado |
| `vacFila(...).importar` | importa fila antiga de localStorage para a fila durável | sai | fila de versão anterior |
| `vacFila.saude` partes de "reservas antigas" (`vac.reserva.*`) | mostra reservas locais | fica | reserva atual por pasta, contrato 3 |
| IndexedDB `vac-origens` e `vac-fila` com `onupgradeneeded` | cria os stores na primeira abertura | fica | entrada de dado novo (regra do desenho) |
| `vacFormatoBase(base, schema, versaoMax)` | valida a base: aceita sem `schemaVersion` como versão 1 e `schemaVersion` até a conhecida | sai o ramo "sem schema é aceita"; passa a exigir versão exata e devolver `'Base de versão anterior. Comece uma base nova nesta pasta.'` quando falta ou é menor, e o texto atual para a mais nova | Task 2 define; usado por paradas, equip, inic, linha |
| `vacGel` `PROC_DEF` | valor de fábrica do teórico (g 0,98; pT 2,2406; pB 0,7352; pP 0,5252) | sai | valor de fábrica do gel (seção 5, bloco 2) |
| `vacGel.procAt` | devolve perdas vigentes mesclando `PROC_DEF` | sai o mesclar; devolve `null` sem vigência | idem |
| `vacGel.teorico` `grupos.set('', { P: procAt(date) })` e `perdas: …[0].P` | teórico com perdas de fábrica | sai o uso de padrão; devolve `null` quando algum formato usado não tem vigência | idem |
| `vacGel.vigList`, `vigAt` com `cg.gTubo`/`bomG`/`bomKg`/`bomPct` soltos no catálogo | lê cadastro antigo de catálogo | sai (só `cg.vig`) | cadastro antigo |
| `vacGel.bomVals` ramo `bomG` × `bomPct` | converte BOM no formato antigo | sai o ramo (fica `bomKg`) | cadastro antigo |
| `vacGel.avisoImportacao` e `cadastroOk` com `+cad.schemaVersion >= 2` | avisa "importe das bases atuais" e aceita v2 em diante | sai o aviso; `cadastroOk` exige `schemaVersion === VAC_CAD_VERSAO` (constante nova, 2) e bloco `gel` | importação v1 deixa de existir |
| `vacGel.localGel` ramos `l.legado?.some(...)` | acha o local pelo ID antigo do Gel | sai (fica a busca por `id` + equipamento) | campo `legado` sai |
| `vacGel.ctx().cat`: `g.fmt \|\| (/75/.test(k.formato) …)` | deduz o formato (100/75) do texto do catálogo antigo | sai (usa `gel.fmt`; sem formato, o catálogo não usa gel) | cadastro antigo |
| nome de reserva do local no registro de scrap (`en.local`, em `GelTurno.exp/salvar`) | guarda o nome ao lado do ID | fica | regra "quem grava guarda o nome ao lado do ID" (chamada 7 do desenho) |
| `vacGel.avisoCadastro`: acrescentar o aviso "Sem perdas teóricas do gel vigentes em dd/mm/aaaa. Confira Administração › Gel." | aviso novo | entra | Task 2 passo 5 |
| `vacCad.gel.formato/composicao/locais` | leitura do cadastro v2 | fica | formato atual |

## comum/interface

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `vacExportsOk(ex, conhecida)` | aceita export sem número ou até a versão conhecida | sai o "sem número usa"; passa a exigir `exportsVersion === conhecida`; versão menor ou ausente devolve `{ok:false, motivo:'Dados de <página> em versão anterior'}` | contrato do export em versão anterior |
| `vacFicha.FONTES` perdas `acoesLegado: ex.acoesLegado` | repassa as ações antigas do Waste para o Iniciativas | sai | migração de ações antigas |
| `vacFicha` leitura com `typeof vacExportsOk === 'function' ? … : {ok: !!ex}` | leitor da ficha | ajustar para o aviso "Dados de <página> em versão anterior" | idem |
| IIFE "kit v2.1 · 10/11/2026" que corrige `vac.sistemas` com nome antigo ou marca "futuro" | conserta lista local de páginas | fica | preferência do navegador, não base (ponto de atenção 6) |
| `vacPrefs` `schemaVersion: 1` | escreve o arquivo de preferências | fica | formato atual |
| `DEFAULT_PERFIS.find(p => p.codigo === 'CONSULTA')` em `filaSoContaPropria` | compara o perfil criado no autocadastro com o padrão | fica, mas acompanhar a mudança de `DEFAULT_PERFIS` (Task 3 acrescenta `assuntos`; a comparação `canon(op.item) === canon(padrao)` continua igual porque o autocadastro grava o próprio `DEFAULT_PERFIS`) | semente |
| `vacLogin`, `vacTravas`, `vacQR` | sessão e travas | fica | contrato 4 |
| `DEFAULT_SYSTEMS` em `vacEstadoDe` | estado das páginas | fica | configuração atual, não compatibilidade |
| `#mwTrazer` na lista de seletores `importar` | seletor do botão "Trazer ações do Waste" | sai | o botão sai na Task 5 (nesta task só o seletor) |
| `indexedDB.open('vac-ficha', 1)` com `onupgradeneeded` | cria o store | fica | entrada de dado novo |

## motor/portal

Locadores: tudo em `Plataforma.html` bloco `motor/portal`.

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `ImportarV1`, `cadImportarV1`, caso `'importação v1'` em `aplicarOp` | importador de uso único do formato 1 | sai | desenho, "Do bloco 1" |
| faixa `#cadV1` com o botão `#cadV1Abrir` e o handler `cadV1Abrir` | aviso "Cadastro no formato antigo" | sai | idem |
| trava v1 em `Cad.ops`: `if(this.D&&!(+this.D.schemaVersion>=2)){const x=list.find(o=>!ImportarV1.permitida(o))…` | só deixa gravar a importação enquanto o cadastro é v1 | sai | idem |
| item `importarV1` em `CAD_SECS`, no menu Sistema, em `ADM_ROT`, no seletor de menu, no mapa de telas | rota e botão "Importar das bases atuais" | sai | idem |
| `admNivelTransicao` e a chamada em `Cad.nivelAssunto` | decide o nível do perfil sem `assuntos` pelo nome do perfil | sai; `Cad.nivelAssunto` lê só `perfil.assuntos[assunto]` e sem `assuntos` devolve `'ver'` | contrato do desenho |
| `admPerfilEdita` (usado só pela transição) | fecha o nível por `permissoes` | sai se ficar sem uso; conferir | idem |
| `DEFAULT_PERFIS` | semente do botão "Criar os perfis padrão" e do autocadastro | fica, acrescentando `assuntos`: Processos edita tudo; PCP edita planta e turnos; Almoxarifado edita gel; ADMIN edita tudo; os outros só veem | decisão do responsável (semente) |
| `TrazCfg` e o botão `#cadTrazerCfg`, sua ajuda `CAT_AJUDA.trazerCfg` e as ajudas `AJUDA_CAMPO['trazer.*']`, item de guia `#cadTrazerCfg` | "Trazer configurações das páginas" | sai | desenho |
| `Carga`, botões `#cadCarga` e `#cadCompletar`, "Criar cadastro a partir das páginas" | carga inicial a partir das bases dos motores | sai | migração de base antiga |
| `parCargaLinhas`, `parCargaHtml`, `parCargaWire`, `parCargaOps`, `PAR_NOVOS`, `PAR_TXT` | carga do catálogo proposto do Paradas (`exports.cadastros`) | sai | só é chamado de `Carga.completar`; ficaria órfão |
| aviso `MOD.data.paradas.cadProp` em `allPend` | pendência "N códigos do catálogo proposto do Paradas" | sai | depende do item acima |
| `GEL_PROC_DEF` e seu uso em "+ Vigência" | valor de fábrica do gel | sai; "+ Vigência" sem anterior abre com campos vazios | desenho |
| `cadVazio` com `schemaVersion:2` | cadastro novo | fica | formato atual |
| `cadFix` `if(+d.schemaVersion>=2){…gel…}` | completa o bloco `gel` só em v2 | sai a condição (o bloco `gel` é sempre criado) | só existe v2 |
| validação `+d.schemaVersion>2` | só recusa versão mais nova | passa a exigir `=== VAC_CAD_VERSAO`; versão menor ou ausente: "Base de versão anterior. Comece uma base nova nesta pasta.", só consulta | desenho |
| gravação `novo.schemaVersion=Math.max(1,+novo.schemaVersion\|\|1)` | preserva v1 ao gravar | sai (grava `VAC_CAD_VERSAO`) | idem |
| tela Gel `if(!(+D.schemaVersion>=2)\|\|!D.gel){… formato 1 …}` | aviso de cadastro v1 na tela Gel | sai | idem |
| `acao==='carga'` com `cadFix(clone(o.doc))` e botão `#cadRecriar` | cria ou recria o cadastro inteiro | fica | é a criação da base vazia e a restauração de backup, não migração |
| `Cad` leitura da fila antiga: `if(Array.isArray(f)){… this.fq.importar(f, …'cadFila.antiga')` | importa fila de uma versão sem fila durável | sai | fila de versão anterior |
| `migrarSistemas`, `NOMES_ANTIGOS`, `IDS_SAIRAM` e a chamada em 4220 | converte lista local `vac.sistemas` | fica | preferência do navegador (ponto de atenção 6) |
| busca da base e do HTML em subpastas e nomes antigos: `loc` com `antigo`, `def.alt`, `MOD.files[...].antigo`, `cardPastaUnica`, `Store` "local antigo" | acha módulo em local antigo e avisa para mover | sai | layout antigo de pasta; pasta nova nasce certa |
| aviso "cabeçalho antigo (sem o vac-cabecalho)" e "cabeçalho vN" em `Versões` | confere o cabeçalho dos HTML | fica | é verificação do HTML atual |
| `exV1` e seus usos | aceita export sem `exportsVersion` ou versão 1 | ajustar: exige `exportsVersion === 1`; sem número ou menor: aviso "Dados de <página> em versão anterior" e não usa | contrato |
| `adaptOEE`, `adaptGel`, `adaptPerdas` ramos "dados brutos" (922-972, 984-994, `bruto:true`) | calculam números a partir da base crua quando não há exports | fica (decisão da Task 3) | usado pela demonstração do Portal; a casca "não recalcula" por contrato, mas remover exige trocar a demo para exports |
| `adaptPerdas` `wv=x=>…x.muv!=null?x.muv:x.liquido` | exports sem MUV (Waste antigo) usa o desvio líquido | sai o caso sem `muv` | export anterior |
| `NOVIDADES` com textos "Trazer" | histórico | fica | é registro; só acrescentar a entrada nova |
| `indexedDB.open(name,1)` com `onupgradeneeded` | cria o store `kv` | fica | entrada de dado novo |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |
| `exports` do Portal `exportsVersion:1` | publica o próprio export | fica | formato atual |
| `portal-base` sem `schemaVersion` | base do Portal | acrescentar `schemaVersion: 1` e bloquear a anterior | ponto de atenção 2 |

## motor/oee

Não mexe no `CadSync` (bloco 3).

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `Schema.ensure(db)` completando listas, `db.server`, `db.timeline`, `settings` com `DEFAULT_SETTINGS` | completa campos que faltam em "bases antigas ou importadas" | sai o que só existe para base antiga (`db.timeline` "base antiga sem ele continua válida", conversão do calendário do plano de "versões antigas" 887-893, `ServerData.semCaixaRepetida` "base com dias importados antes da correção" 879), desde que `emptyBase` já crie os blocos; conferir `emptyBase` antes | desenho |
| `parseBaseText`: `missing`, `_migrated` e comentário "bases antigas é completado e listado" e o consumo em `Store` (2007-2010: auditoria "migração da base", `_needBackup=['migração']`) | grava a migração com backup ao abrir base antiga | sai | desenho |
| `validateStructure`: `schemaVersion inválido`; `parseBaseText`: `db.schemaVersion > SCHEMA_VERSION` | só recusa a mais nova | passa a exigir `schemaVersion === SCHEMA_VERSION`; ausente ou menor: "Base de versão anterior. Comece uma base nova nesta pasta." (somente leitura) | desenho |
| `if (!db.schemaVersion) db.schemaVersion = SCHEMA_VERSION` e `if (db.databaseVersion == null) db.databaseVersion = 0` | preenche versão ausente | sai | idem |
| `DEFAULT_SETTINGS` | configuração inicial da base nova | fica | semente da base nova, tela de configuração existe |
| `emptyBase`/`seed` | base nova | fica | é a base vazia |
| `Cfg.demo.render`: `legacy = !ex && Demo.present()` e o cartão "Restos da demonstração antiga" | limpa restos da demonstração gravada nas bases de versões anteriores | sai (`Demo.present` e o botão de limpeza, se só servirem a isso) | demonstração só existe na memória |
| `Store` `backupRoot`/`listBackups`/`readBackup(name, legacy)` e o cartão "Os backups antigos soltos em 00. Backups" | lista backups em `00. Backups` solto, "local antigo" | sai | layout antigo de pasta |
| `OrdensSAP` `vazio()` com `schemaVersion: 1` e leitura da base de ordens | base de ordens | fica; conferir leitor de `ordens-base.json` | formato atual |
| `vacExportsOk(ex).ok` com "Fonte sem exports compatível." | lê exports de outro motor | ajustar para o aviso "Dados de <página> em versão anterior" | contrato |
| leitor do Waste: `vk = vacExportsOk(...)` | idem | ajustar | idem |
| `GelTurno.estado/ensure` mensagem "Portal › Cadastros › Início › Trazer configurações" | texto que aponta para a função removida | sai o texto | acompanha a Task 3 |
| `sqdcpTurnos` "registro SQDCP preservado da importação" | mostra SQDCP de turno que não existe mais no dia | fica | regra de importação atual, não compatibilidade (contrato 6 e 7) |
| `GelDia.calc` | ver "Chamadores do teórico de gel" | ajustar | Task 2 faz; Task 4 só confere |
| `GelTurno` `vacGel.localGel`, `antigas`, `antiga?.local` | nome de reserva do local | fica | chamada 7 do desenho |
| `TUR-05` "horário antigo do turno" | recalcula dias com horário de turno mudado no cadastro | fica | regra de negócio, não compatibilidade de formato |
| `indexedDB onupgradeneeded` | cria o store | fica | entrada de dado novo |
| `CadSync` | lê o cadastro do Portal e aplica na base | fica | sai só no bloco 3 |
| `Cfg` redireciona seção antiga de cadastro (`cfgAdmRota`, 6198-6205), `#aba=panel` | navegação | fica | alias de navegação (ponto de atenção 6) |
| `Cfg` importação de planilha antiga RELATÓRIO/PARADAS | lê arquivos externos | fica | dado que entra (planilha de origem) |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |
| `TAGS_PADRAO` | tags da Timeline | fica | sai no bloco 3 |

## motor/gel

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `Store.load()` `LS.get('fifo.data.v1')` | carrega dados de um formato de localStorage anterior | sai | versão anterior |
| `snapshotData` `version:1` e backup `version:2` | formato do snapshot | conferir; acrescentar `schemaVersion: 1` no `fifo-base.json` e bloquear a anterior | ponto de atenção 2 |
| `F.importar(velha, …'fsPending.antiga')` | importa fila antiga `fsPending` | sai | fila anterior |
| `vacGel.vigList/vigAt` locais: `catVigList` e `bomVals` com `bomG × bomPct` | cópia local do cadastro antigo de catálogo | sai (só `vig`, `bomKg`) | cadastro antigo (a cópia comum sai na Task 2) |
| programação "formato antigo: número de barris" | lê dia com número em vez de `{orders}` | conferir o código; sai se existir ramo de leitura | formato anterior |
| "cadastros antigos só em R$" | converte preço antigo | sai o ramo | formato anterior |
| "baixas antigas, sem o dado, contam inteiras" `bxNet` | cálculo da baixa sem o campo `rem` | fica | `rem` é opcional no formato atual |
| `pcpOldBaseDel`, "Congelamentos antigos, sem plano" | trata congelamentos de antes do plano | sai (função e alerta) | versão anterior |
| "projeção anual antiga (antes do FY)" | converte projeção | sai | versão anterior |
| listagem de backups "local antigo" | backups soltos em `00. Backups` | sai | layout antigo |
| `vacThemeGet` aceita `claro/escuro/automatico` | aliases de tema | fica | preferência do navegador (ponto de atenção 6) |
| `DEFAULT_CFG`, `DEFAULT_NAME`, `DBK_DEF`, `DBB_DEF`, `REP_DEF` | padrões do estoque, do painel e do relatório | fica | padrões de estoque saem no bloco 4; os de painel são modelos de tela |
| vínculo de rotas antigas `cfgAdmGel(sec)` → consulta | navegação | fica | alias |
| `indexedDB.open('fifo-fs',1)` com `onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `GelCad`, `GelProd`, `lerExports` e `exports` `exportsVersion:1` | leituras entre motores | ajustar para "Dados de <página> em versão anterior" onde lê export de outro motor | contrato |
| `PROC_DEF` / chamadores do teórico | ver "Chamadores do teórico de gel" | ajustar | Task 2 |

## motor/perdas (Waste)

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `WAc.legado()`, `migradas()`, `todas()`, `desvia()` com o ramo "antiga já trazida", e o aviso/ajuda das "ações antigas" | mantém as ações do Waste anteriores à Iniciativas | sai; a ação só tem `origem` | desenho (Iniciativas) |
| `exports.acoesLegado` | publica as ações antigas para a Iniciativas | sai | idem |
| comentário "As antigas vêm UMA vez…" | acompanha | sai | acompanha |
| ordens no "formato antigo (sem Desv. empregado)": `o.aprox`, `nAprox`, o aviso em 1397 e 1856, a faixa "N de M ordens no formato antigo" e `dEmpOf` ramo `null` | aproxima o MUV de linha antiga até reimportar | sai o rótulo e a faixa; a ordem sem Desv. empregado é tratada como dado ausente (nunca vira zero, contrato 1) | formato de importação anterior |
| `DEFAULT_ALIAS`, `DEFAULT_CAUSAS`, `DEFAULT_TIPOS` | nomes de cabeçalho e listas de causas e tipos | fica | `DEFAULT_CAUSAS` e `DEFAULT_TIPOS` saem no bloco 4; os nomes de cabeçalho são do leitor SAP (entrada de dado novo) |
| `1.9.0: nomes novos do padrão valem também em base antiga` | acrescenta aliases novos a bases com alias antigo | sai o comentário; conferir o laço (é mescla do padrão com o salvo) | desenho |
| `emptyBase()`/`fixBase()` sem `schemaVersion` | base do Waste | acrescentar `schemaVersion: 1` e bloquear a anterior | ponto de atenção 2 |
| `OEE.incompat`/`vk = vacExportsOk(...)` e `GEL.src.exports.exportsVersion` | lê exports do OEE e do Gel | ajustar para o aviso "Dados de <página> em versão anterior" e tirar `exportsVersion==null` | contrato |
| listagem de backups com `antigo` | backups soltos em `00. Backups` | sai | layout antigo |
| `indexedDB.open('perdas-ordem',1)` com `onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `restoreBase` | restaura backup | fica | recuperação do formato atual |
| `systems()` com `ren` do nome "Perdas"→"Waste" | renomeia entrada da lista local | fica | preferência do navegador |

## motor/paradas

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `LS.get` com `LS_TEXTO` e aspas "formato antigo" | lê chaves comuns gravadas com aspas até a 1.0.7 | fica | preferência do navegador (ponto de atenção 6); decisão do responsável |
| `migrarFila` e o ramo `leg`/`_leg` em `abrirFila`/`espelhar` | importa fila de localStorage anterior | sai | fila anterior |
| `findBase` com busca em subpasta, `Store.legacy`, `legacy` | acha a base em local antigo e avisa | sai | layout antigo |
| `listBackups` `antigo:true` | backups soltos em `00. Backups` | sai | layout antigo |
| `vacFormatoBase(x.obj,'vac-paradas',1)` | valida o formato | ajustar (versão exata, Task 2) | desenho |
| `vazio()` `schemaVersion:1` | base nova | fica | formato atual |
| importação "Forms antigo" e "HTML antigo" (`html-antigo`, `sugerirAntigo`, `layout==='antigo'`, 637-716, 1491-1512) | lê planilhas e HTML de origem externa | fica | dado novo que entra (arquivo de origem), não base da plataforma |
| `exports` e leitores de OEE/Equip/Inic com `vacExportsOk` | lê exports de outros motores | ajustar para o aviso | contrato |
| exports do Paradas `cadastros` ("catálogo proposto", 943) | publica o catálogo proposto para o Portal | sai | só o item `parCarga*` do Portal o lia |
| "Exportações antigas usam a vigência da data como estimativa" | tempo planejado do turno sem o dado do OEE | conferir; sai o ramo de estimativa se a Produção sempre publica | export anterior |
| `indexedDB.open('vac-sistemas',1)` com `onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |

## motor/equip

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `migrarFila` e `_leg` | importa fila antiga | sai | fila anterior |
| `vacFormatoBase(o,'vac-equipamentos',1)` | valida o formato | ajustar (versão exata) | desenho |
| leitores `lerParadas`, `lerInic` com `vacExportsOk` | exports de outros motores | ajustar para o aviso | contrato |
| `vazio()` `schemaVersion:1` | base nova | fica | formato atual |
| `indexedDB onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |
| `vigencias` de TAG | mudança de TAG gera vigência | fica | regra de vigência |

## motor/inic

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `MigWaste`, botão `#mwTrazer`, cartão "Ações do Waste", ajuda `config.campos`, `legadoHtml`, campo `legado` das ações, importação `MIGW-` | "Trazer ações do Waste" | sai | desenho (uma ação só tem `origem`) |
| `migrarFila` e `_leg` | importa fila antiga | sai | fila anterior |
| `vacFormatoBase(o,'vac-iniciativas',1)` | valida o formato | ajustar (versão exata) | desenho |
| `vazio()` `schemaVersion:1` | base nova | fica | formato atual |
| `indexedDB onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |

## motor/linha

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `migrarFila` e `_leg` | importa fila antiga | sai | fila anterior |
| `vacFormatoBase(o,'vac-linha360',1)` | valida o formato | ajustar (versão exata) | desenho |
| `vazio()` `schemaVersion:1` e a nota "formularios nasce no 1º formulário para não mudar uma base antiga" | base nova | fica o `vazio`; a nota sai (bloco aditivo `formularios` fica opcional por design) | formato atual |
| `FM_LOGO_ANTIGA` | logo em caminho antigo | fica | caminho de arquivo de marca (ponto de atenção 6) |
| aba `piloto` antiga abre a Visão da linha | navegação | fica | alias |
| `indexedDB onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual |
| leitor `lerExt` com `exportsVersion` | exports de outros motores | ajustar para o aviso | contrato |

## motor/projetos

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `DEFAULT_SYSTEMS` | páginas padrão | fica | configuração atual; o módulo está em construção e não tem base |

Nada sai.

## modulo/*

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `modulo/core/data` `v.data.exportsVersion != null && v.data.exportsVersion !== 1` | aceita export sem versão | sai o "sem versão usa"; exige `exportsVersion === 1`; devolve o aviso "Dados de <página> em versão anterior" | contrato |
| `modulo/core/data` estado `incompativel` e textos "compatível", `modulo/App` `s.state === 'incompativel'` | estado de fonte não usável | fica (o nome do estado não é compatibilidade com base antiga) | semântica atual |
| `modulo/App` `MARCA_DIR_ANTIGA` | procura fotos de login também na pasta `Marca/` antiga | fica | caminho de arquivo de marca (ponto de atenção 6); `docs/MARCA.md` |
| `modulo/App` rota antiga do Portal | redireciona `#portal` | fica | alias de navegação |
| `modulo/core/compatibility` (`protectFolder`) | proteção da pasta | fica | nome enganoso; não trata versão de base |
| `modulo/core/data` `onupgradeneeded` e `modulo/core/scopes` | cria/aborta store | fica | entrada de dado nova |
| demais `modulo/*` (components, auth, modules, permissoes, text, main, runtime) | casca | fica | sem compatibilidade |

## ferramenta/*

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `ferramenta/verificar` `PAGINAS_ANTIGAS` e o aviso "Páginas individuais" | avisa HTML individuais antigos na raiz da pasta | sai | layout antigo de pasta |
| `ferramenta/verificar` `versão anterior à esperada; atualiza ao gravar` | trata a base anterior como atualizável | sai; passa a dizer "Base de versão anterior. Comece uma base nova nesta pasta." | desenho |
| `ferramenta/verificar` aviso de arquivo temporário "se for antigo" | diagnóstico | fica | não é compatibilidade |
| `ferramenta/comparar` `v1.2` e `RELATORIO`/`PARADAS_XLSM` "planilha antiga" | versão da ferramenta e importadores de planilha externa | fica | dado que entra |

## celular/*

| trecho | o que faz | decisão | motivo |
|---|---|---|---|
| `celular/meu-turno` "Turno antigo sem catSnap usa a configuração atual" | lê turno gravado no próprio celular sem o instantâneo do catálogo | fica | dado local do app, sem base da plataforma; não há leitura de versão anterior da base |
| `celular/meu-turno` `indexedDB.open('meuturno',1)` com `onupgradeneeded` | cria o store | fica | entrada de dado nova |
| `celular/manutencao` `LS` "atendimentos antigos" | mensagem de memória cheia | fica | texto |

Nada sai. Os módulos do celular só existem como blocos do `Plataforma.html` (editar com `node scripts/bloco.mjs`).

