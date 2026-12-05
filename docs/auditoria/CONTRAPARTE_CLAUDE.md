# Parecer da contraparte técnica (Claude Code)

Revisão do HTML auditada e conferida: `08afedb02ca0deb76ff8d864f663097e2f8ff960` (plataforma 3.2.27). SHA-256 de `Plataforma.html`: `47b1f90f9e97b4ada00a69a3d80f9fcb7009f5c1702281d46e94064679c204d8`, igual ao do diagnóstico. 8.451.500 bytes, 9 módulos, 49 blocos. Linhas citadas são desta revisão e do arquivo `Plataforma.html`, salvo indicação.

Escopo: parecer independente do diagnóstico do Codex. Só dados fictícios. Nenhum arquivo do produto foi alterado. As sondas rodaram em memória, em pasta fictícia OPFS, ou como script lido da fixture existente. O único arquivo deste parecer é este.

## 1. Resumo executivo

- Nenhum dos 14 achados foi refutado. 13 confirmados, 1 parcial (VAC-04). Todas as conclusões numéricas sobre leituras foram reproduzidas três vezes com os mesmos valores.
- **VAC-03 deve subir.** Reproduzi perda silenciosa de gravação: duas abas gravando a mesma base sem trava compartilhada perderam 20 de 72 operações no Gel e 16 de 60 no Waste. Fila vazia, nenhum erro, nenhum aviso. Com uma só aba e com Web Locks compartilhados, 0 perdas. O diagnóstico tratava isso como condição de aceite sem evidência.
- **VAC-01 e VAC-02 estão certos e são piores que o descrito.** No Waste, o Relatório mensal soma R$ 200,00 sem nenhum aviso de câmbio (o aviso só existe no painel). No XLSX, a linha da aba Scrap mistura `scrap_pecas = 100` com `scrap_pct` e `producao_processada` calculados com 491.
- **VAC-06 confirmado, mas com impacto menor que o descrito.** A casca mostra o estado `semexports` e a próxima gravação do Gel recompõe o resumo. Sugiro P3.
- **Leituras:** a tabela do diagnóstico bate. A releitura do primeiro clique vem do evento de foco do iframe, não da troca de ficha. Clique por DOM, sem foco: 0 leituras. Clique real: 5 leituras (201 kB). A casca não tem limite de frequência: cada evento de foco dá 9 leituras (249 kB).
- **Novo:** abrir Equipamentos num dia novo grava a base (rev 1 → 2) sem ação da pessoa (L36176; reproduzido). Paradas e Iniciativas têm a mesma condição no código (L36909, L38074), só por inspeção. Isso entra no roteiro H1 e H2 em SMB.
- **Depende de duas estações em SMB:** VAC-03, VAC-04 (restauração integral), a divisão do tempo de 3 a 4 s, ACLs do VAC-09 e o efeito de qualquer redução de leituras por `lastModified`.

## 2. Ambiente, comandos e limites

| Item | Valor |
| --- | --- |
| Checkout | `08afedb`, árvore limpa (só `docs/auditoria/` do patch, não rastreado) |
| Patch | `git apply --check` passou; aplicado na árvore de trabalho |
| Node / npm | v22.23.5 / 10.9.9 (o diagnóstico usou npm 11.19.1) |
| Playwright / Chromium | 1.63.0 / **158.0.8127.88** (o diagnóstico usou 156.0.8078.79) |
| SO | Linux 6.18, contêiner |
| Acesso | HTTP local. Não usei `file://`, UNC, SMB, Edge corporativo, Outlook, impressora nem aparelho móvel |

Comandos executados na raiz, com resultado:

| Comando | Resultado |
| --- | --- |
| `npm ci` | ok |
| `npm run build` | ok. 9 módulos, 49 blocos, mesmo SHA-256 |
| `npm run lint:regras` | ok (3 regras) |
| `npm run lint` | 1 erro: `sup` sem uso em `testes/plataforma/waste-validacao-doc.cjs:35`. Igual ao diagnóstico |
| `npm audit --json` | 1 pacote: `cross-spawn` (7.0.6), severidade agregada crítica, 3 avisos, `fixAvailable: true` |
| `npm run test:unit` | 84 de 84 |
| `node --require ./testes/http-local.cjs testes/tgel.js` | 33 `ok`, sem erro, saída 0 |
| `npm run test:plataforma` (com `http-local.cjs`) | ver seção 9 |
| `gh api .../actions/runs/47386688823` | `success`, `head_sha` = `08afedb`, 5 jobs verdes |
| `node docs/auditoria/reproducoes/leitura-pasta.cjs` ×3 | mesmas contagens nas 3 execuções |
| Sondas desta contraparte | Apêndice A |

Não executei `npm test` inteiro (69 suítes). O CI da revisão o executou e aprovou. Não repeti a varredura estática com ESLint por bloco do diagnóstico anterior.

## 3. Parecer por achado

Legenda: **confirmado** (reproduzi ou inspecionei e bate), **parcial**, **refutado**, **não verificado**. "Prioridade" é a proposta desta contraparte.

| ID | Parecer | Onde (arquivo e linha) | Teste e resultado observado | Divergência com o diagnóstico | Prioridade |
| --- | --- | --- | --- | --- | --- |
| VAC-01 | **confirmado** | `vigRowsAll` L25758 a L25764 (sem cotação devolve a linha original); somas L25990; cards L26007; aviso L27043; export L25876 e L25900; `docMensal` L26826 | Sonda `vac01c.cjs`, linha BRL 100 + linha USD 100, mês `2019-02`, sem cotação. Painel BRL: MUV, desvio e Real vs Teórico = **R$ 200,00**; Pareto "total R$ 200,00"; Relatório mensal contém `200,00` sete vezes. Visão USD: **US$ 200,00**. Export: `semCambio: true`, `muv: null`. Controle com cotação 5: BRL 600, USD 120, export 600 nos dois | O diagnóstico diz que o aviso "não valida a soma". É pior: o aviso (`#moedaAviso`) só existe no painel. O Relatório mensal (PDF, Excel, e-mail) não tem nenhuma menção a moeda ou cotação. O mesmo vale ao contrário (visão USD com linha BRL sem cotação): US$ 200,00 | P1 mantido. Escopo do reparo deve incluir Relatórios |
| VAC-02 | **confirmado** | `Exporter.tables`: Turnos L15286, Scrap L15287 e L15289; `scrapGelPecas` L18440; `scrapPecas` L18450 | Sonda `vac02.cjs` (tgel em memória), turno sem `summary`. S1 só gel: motor 391, UI 391, Turnos 391, **Scrap vazio**. S2 gel + 100: 491, 491, 491, **Scrap 100**. S3 gel + 0 explícito: 391, 391, 391, **Scrap 0**. S4 gel "sem scrap" + 100: 100 nas quatro. S5 nada: motor 0 e `scrapKnown=false`; Turnos 0; Scrap vazio | Linhas citadas estão 1 a 3 abaixo do real (nota de numeração). A linha da aba Scrap fica **inconsistente por dentro**: S2 mostra `scrap_pecas=100`, `producao_processada=492491`, `scrap_pct=0,000997` (= 491/492491). O `summary` só existe em turno importado de planilha, então o caminho divergente é o de turno lançado, que é o caminho normal do gel. O #260 não tocou a aba Scrap (`git show 08afedb`), então não afirmo regressão dele | P1 mantido. P2 é defensável: o total correto está no motor, na tela, em Turnos e no Resumo; só a aba Scrap diverge |
| VAC-03 | **confirmado, agravado** | `vacEditarBase` L1177 (só Portal e Waste a chamam; o Gel usa apenas `FS.busy` da própria aba); `fsWriteBase` L28247 a L28252; `fsFlush` L28258; conferência L28272 e L28273 | Sondas `vac03.cjs` (Gel) e `vac03w.cjs` (Waste). Duas abas, mesma pasta OPFS, sem trava compartilhada, 12 operações cada por rodada. **Gel:** 3 rodadas perderam 5, 7 e 8 de 24 (20 de 72). Com atraso aleatório até 400 ms: 2 de 60. Controle 1 aba: 0 de 48. **Waste** com trava por aba: 3, 6 e 7 de 20 (16 de 60). Waste com Web Locks reais compartilhados: 0 de 60. Em todas as perdas: `pend: 0`, `err: null`, nenhuma exceção | O diagnóstico não tinha reprodução e dizia "sem evidência desta auditoria". Agora há. Mecanismo provável (não instrumentado): a conferência L28272 compara só `rev` e `revBy` logo após a própria gravação; outra estação que leu antes e grava depois sobrescreve sem que a primeira reaja, porque a fila dela já foi baixada. O roteiro H2 espera "nada some em silêncio" | **Subir.** P0 condicional: bloqueia a liberação de gravação compartilhada até H1 e H2 passarem em SMB. Se SMB bloquear o arquivo (erro, fila preservada), cai para P1 residual |
| VAC-04 | **parcial** | `restoreBackup` L10629; `restoreData` L28520; `vacBackupRegistro` | Inspeção: grep por backup integral, manifesto de conjunto ou restauração entre módulos não achou nada no HTML nem em `docs/` | A lacuna de procedimento e de manifesto está confirmada por inspeção. A restauração integral em pasta isolada **não foi executada**; não dá para dizer se funciona | P1 como condição de aceite. Não é defeito de código demonstrado |
| VAC-05 | **confirmado (estrutura); origem não verificada** | `Linha.html` (532.768 bytes), commits `de13b26` e `bf908f2` (04/12/2026, mesmo autor do repositório) | Inspeção sem copiar valores: há dois `CFG_EMB` com objeto (não `null`) no arquivo raiz. `scripts/celular-site.mjs` L26 exige `null` e `CELULAR/index.html` L2392 diz "o cadastro real nunca passa pelo repositório". `CELULAR/LEIAME.md` L18 diz que "Gerar Linha.html" da Administração junta os apps "com o cadastro" | Não consegui afirmar se o conteúdo é real ou fictício e não tentei ler os valores. O artefato é, em princípio, a saída normal de "Gerar Linha.html" da Administração; o conflito é com a regra do repositório, não com o gerador | P1 só se o cadastro for real. Se for fictício, P3. Decisão do responsável |
| VAC-06 | **confirmado** | `fsWriteBase` L28249 (`try{ex=gelExports()}catch(e){console.warn(...)}`) e L28250 (`delete out.exports; if(ex)out.exports=ex`); consumidor L1777 e L1778 | Sonda `vac06.cjs`, falha induzida de `gelExports()`. Controle: rev 1→2, exports com 12 chaves. Falha: **rev 3**, nota gravada, `exports` ausente, `FS.pending` 0, `FS.err` nulo, só um `console.warn`. Próxima gravação com a derivação restabelecida: rev 4, exports de volta | A linha citada (L28246) está 3 abaixo do real. O dano é menor que o descrito: a casca não confunde com ausência de dado, mostra `estado: 'semexports'` com o texto "a base ainda não publica o resumo (exports)". Mas esse texto sugere "ainda", não "falhou", e o ramo `continue` troca os dados anteriores da casca por esse estado, sem usar o cache. A base nunca perde dados | P2 para P3. Pedir aviso visível no motor |
| VAC-07 | **confirmado, e maior** | `scripts/verificar.mjs` L19 a L22 (hash de motores + `xlsx`, `jspdf`, `autotable`); L51 devolve o SHA-256 do arquivo sem compará-lo com valor guardado | Sonda `vac07.mjs`: acrescentei um comentário inócuo, em memória, ao fim de um bloco e rodei `verify()`. Passou sem detectar: `modulo/App`, `modulo/core/data`, `biblioteca/jsqr`, `vendor/zod`, `celular/linha`, `css/style`. Reprovou: `comum/bases`, `motor/gel` | O diagnóstico cita jsQR e apps móveis. Falta dizer que **a casca inteira** (`modulo/*`), `vendor/*` e `css/*` também ficam de fora. `comum/bases` entra porque os motores o incorporam | P2 para P3. Governança, sem efeito em dado |
| VAC-08 | **confirmado** | `package-lock.json` L378 a L380; `eslint@9.39.5` pede `^7.0.6` | `npm ls cross-spawn`: 7.0.6. `npm audit`: 3 avisos (GHSA-ghv9-86vm-4v8m, -m6qr-m48x-3xhh, -w3gc-668g-rf8f), `fixAvailable: true`. `npm view cross-spawn versions`: existe 7.1.2 dentro do intervalo de `eslint` | A correção é só de lockfile, sem salto de versão maior | P2 mantido. Só ferramenta de desenvolvimento |
| VAC-09 | **confirmado** | `modulo/core/permissoes` L62111; `docs/MODELO-DE-ACESSO.md` | Suíte `permissoes-paridade` e `conta` na plataforma passaram. Inspeção: a verificação de perfil roda no navegador; quem tem escrita na pasta pode alterar o JSON | ACLs reais da rede **não verificadas** | P2 mantido. Decisão de política, não defeito |
| VAC-10 | **confirmado** | `scripts/testar-plataforma.mjs` L6 (`execFileSync` aborta na primeira falha); `eslint.config.mjs` L1 a L4 (HTML fora do lint); `testes/plataforma/consolidados-auditoria.cjs` (A05 só confere o export) | Os 84 unitários e o CI passam, e mesmo assim as sondas VAC-01, VAC-02 e VAC-03 mostram defeitos que nenhuma suíte cobre: painel Waste sem cotação, aba Scrap com gel, gravação com duas estações | O diagnóstico acerta. Acrescento a terceira lacuna (concorrência real entre dois gravadores) | P2 mantido. Subir a paridade de superfícies para junto do reparo de VAC-01 e VAC-02 |
| VAC-11 | **confirmado** | `scripts/varredura-visual.mjs` L126; `Plataforma.html` L40088 a L40091 | `varredura-visual.mjs --modulo Equipamentos --largura 390`: `TimeoutError`, "element is outside of the viewport". A 1440 px: 3 textos de 10,4167 px (`small.muted` em `div.card.sq-lg`) e 6 de 11 px. Projetos: o bloco `vac-planejado` diz "Escopo ainda não definido: esta lista de abas é provisória" | Nada a corrigir | P3 mantido |
| VAC-12 | **confirmado** | `renderSysNav_v1` em L4249, L13692, L26364, L28480, L35208, L36022, L36723, L37976, L40101; a versão ativa é `renderSysNav` L695 | `grep`: 9 definições e 0 chamadas de `renderSysNav_v1(`. `mofLer` L7368 e `parseMetaFY27` L11846; o comentário L7345 diz "Mesma leitura da Produção". Lint: `sup` | `renderSysNav` está em L695 (o diagnóstico diz L694). Paridade dos dois parsers **não testada** | P3 mantido |
| VAC-13 | **confirmado (medição)** | `W.setInterval` e `W.setTimeout` embrulhados, L61458 a L61470 | Sonda `vac13.cjs` (demonstração): após abrir 8 módulos e coletar lixo, 8 ciclos Gel → Waste → Equipamentos → Produção. Listeners 1.837, depois 1.851 em todas as amostras. Documentos 11. Iframes 8. Heap 49,4 → 51,2 MiB. Zero erro de página | Valores próprios: 1.851 e 11 (diagnóstico: 1.975 e 12, com 9 iframes). Heap +1,8 MiB em 8 ciclos: tendência pequena, não conclusiva. "Múltiplos pontos de inscrição globais em Gel e Equipamentos": **não verificado** | P4 mantido |
| VAC-14 | **confirmado** | `package.json` (1.8.51); plataforma 3.2.27; `scripts/auditoria/*.mjs|*.cjs` | `grep`: `estrutura.mjs`, `telas.cjs`, `eslint.cfg.mjs` e outros usam `/home/user/vacutainer/...` absoluto; o `LEIAME.md` da pasta cita `/tmp/claude-0/...` | Nada a corrigir | P3 mantido |

## 4. Parecer sobre as conclusões de leituras

Método: a sonda do diagnóstico (3 execuções) e sondas próprias com relógio fluindo, pilha de chamada por leitura e eventos de foco reais. As duas contam `Blob.prototype.text` em `File` de `*base.json` e `vacutainer-cadastros.json`. Não contam `slice().text()` (cabeçalho) nem metadados.

| # | Conclusão do diagnóstico | Parecer | Resultado observado e onde |
| --- | --- | --- | --- |
| L1 | Entrar em Lançamento depois de conectar Produção: 6 leituras, ~216 kB | **confirmado** | 6 leituras, 215.908 B, nas 3 execuções |
| L2 | Abrir Equipamentos pela primeira vez: 8 leituras, a base própria 4 vezes, 2 pela casca | **confirmado** | 8 leituras, 216.206 B. Pilha por leitura: as 2 da casca são `protectFolder` L60851, via `safeFolder` L61257, chamado por `engineHtml` (L61369) e `connectEngine` (L61394). As 2 do módulo são `reload` (L36143, via `usar` L36132) e `save` (L36168). Os outros 4 arquivos, 1 vez cada (`paradas` 68.970 B, `oee` 112.969 B, `iniciativas` 10.505 B, `linha360` 3.514 B) |
| L3 | Primeiro clique numa ficha: 5 leituras, "junto à entrada de foco no iframe" | **confirmado, causa isolada** | Clique por DOM (`element.click()`, sem foco): **0**. Clique real do mouse: **5** (201.020 B). `document.hasFocus()` do iframe: false antes, true depois. A leitura vem do foco do iframe, não da troca de ficha. A relação não é paralela à ficha: é independente dela |
| L4 | Segunda ficha com o iframe em foco: 0 leituras | **confirmado** | 0 nas 3 execuções e na sonda com relógio fluindo |
| L5 | Evento de foco isolado no iframe: 5 leituras | **parcial (método)** | Reproduzido. O diagnóstico usa `Date.now()+3000` porque a fixture fixa o relógio (`setFixedTime`) e o limite de 1,5 s em L1377 (`voltou`) bloquearia a repetição. Com relógio fluindo: 1ª vez 5; 0,9 s depois **0**; depois de mais de 1,5 s **5**. A conclusão se mantém. A causa do atalho é do método, não do produto |
| L6 | Voltar a módulo já montado: 0 leituras | **confirmado** | 0 ao voltar para Produção e para Equipamentos já montados, com relógio fluindo |
| L7 | Foco na janela principal: 9 leituras na casca, ~249 kB | **confirmado, com acréscimo** | 9, 249.115 B. **Sem limite de frequência na casca**: dois eventos seguidos deram 9 e 9 (L59688 a L59695, `focus` direto para `refreshRef.current`). O módulo tem o limite de 1,5 s, a casca não |
| L8 | A casca também atualiza a cada minuto | **confirmado** | Ocioso 65 s, módulo Produção visível: 11 leituras, 386.715 B (9 da casca + 2 do módulo: `oee` e cadastro). Paradas tem ainda um temporizador próprio de 60 s (L35855); não conferi os demais módulos |
| L9 | (novo) ida e volta de foco entre módulo e casca | **medido agora** | Clique real numa ficha: 5 leituras (196 kB). Clique no menu lateral logo depois: 9 leituras (243 kB). Uma ida e volta custa 14 leituras, ~440 kB. Não isolei foco de mudança de rota no passo do menu |
| L10 | A leitura repetida da primeira abertura é atribuída ao módulo e à casca | **confirmado** | A atribuição por realm do `File` bate com a pilha de chamada (casca = `protectFolder`; módulo = `ler` via `reload` e `save`). Cada uma tem função: formato e proteção antes de montar, e releitura antes de gravar (contrato 3) |
| L11 | "Três a quatro segundos" em abertura, leitura, JSON, cálculo e renderização | **não verificado** | Em OPFS local a primeira abertura de Equipamentos foi de 316 a 336 ms até a lista. Não separei fases e não há SMB. Precisa de medida por fase na rede (H8) |
| L12 | Primeiro ajuste: evitar leituras integrais repetidas | **plausível, com ressalva** | `fsReadBase` do Gel já pula a leitura quando `lastModified`, `rev` e `revBy` não mudaram. `ler` de Equipamentos (L36138) e `lerParadas` (L36141) leem `text()` sempre; `Ext.parEm` guarda `lastModified` mas não o compara. Candidato de baixo risco, **sujeito a H8 e a ver se `lastModified` em SMB é confiável** |

## 5. Achados novos da contraparte

| ID | Classe | Evidência | Impacto e proposta |
| --- | --- | --- | --- |
| CTRP-01 | P2, a verificar em SMB | `save()` de Equipamentos L36168 a L36176: sem fila, só pula a gravação se `fresh.exports` existe, `appVersion` é igual e `geradoEm` é de hoje. Igual em Paradas L36909 e Iniciativas L38074. Sonda `abertura.cjs` com relógio em `2026-11-16`: **`equipamentos-base.json` foi de rev 1 para rev 2** com `revBy` da pessoa fictícia, 1 releitura extra de conferência. Com relógio em `2026-11-15`: nenhuma gravação | Abrir a tela no começo do turno grava a base sem ação da pessoa. Duas estações abrindo juntas disputam a mesma gravação, que é o caso de VAC-03. Não verifiquei se perfil só de consulta também grava. Incluir esse cenário em H1 e H2 |
| CTRP-02 | Parte de VAC-01 | `docMensal` L26826 | O relatório não carrega o aviso de câmbio |
| CTRP-03 | Parte de VAC-02 | Linha da aba Scrap | `scrap_pecas` do turno diverge do `scrap_pct` da mesma linha |
| CTRP-04 | P3, decisão de negócio | Sonda `vac02.cjs`, S5: turno "não informado" (`scrapKnown=false`) sai com **0** em Turnos e no Resumo e **vazio** na aba Scrap | Ausência vira zero em duas abas e vazio em outra. O contrato 1 diz que ausência nunca vira zero. Não propus alteração porque fórmula e regra de apontamento são do responsável |
| CTRP-05 | P3 | Casca sem limite de frequência no foco (L59688 a L59695) | Cada retorno de foco dá 9 leituras. Ver L7 |

## 6. Leitura simultânea, escrita em domínios diferentes e escrita concorrente na mesma base

| Situação | Parecer | Base da conclusão |
| --- | --- | --- |
| **Leitura simultânea** (várias estações, ninguém grava) | **Sem risco de dado no que testei.** Custo de tempo e tráfego, não de integridade | A casca lê 9 arquivos por foco e por minuto. Leitura não modifica. Custo em SMB não medido |
| **Escrita em domínios diferentes** (cada estação grava um módulo) | **Isolada por arquivo** | Contrato 1 e um arquivo por módulo. Não testei duas gravações de módulos diferentes ao mesmo tempo; fica como cenário de H1 |
| **Escrita concorrente na mesma base** | **Falha reproduzida** | VAC-03: perda silenciosa em Gel e Waste sem trava compartilhada. Web Locks resolvem só abas do mesmo computador (Waste: 0 de 60) |
| **Escrita automática ao abrir** (sem pessoa gravando) | **Cria concorrência sem intenção** | CTRP-01 |

## 7. O que ainda depende de duas estações em SMB

Rodar `docs/HOMOLOGACAO-REDE.md` com dados fictícios, em duas estações, Chrome ou Edge corporativo, `file://` e caminho UNC.

1. **H1 e H2 (VAC-03).** A minha reprodução usa OPFS, que grava por arquivo temporário e troca ao fechar. SMB pode (a) bloquear o arquivo e gerar erro com fila preservada, ou (b) repetir a perda. Só a rede responde. Repetir a sonda do Apêndice A.3 com 12 operações por estação.
2. **H1 e H2 no primeiro acesso do dia (CTRP-01).** Duas estações abrindo Equipamentos, Paradas e Iniciativas juntas.
3. **H3 a H6.** Perda de rede, arquivo travado, versão futura, restauração com fila.
4. **VAC-04.** Restauração integral em pasta isolada, com hash, contagem, vínculos por ID, fotos e histórico JSONL.
5. **L11 e L12.** Tempo por fase na rede (leitura, JSON, cálculo, desenho) e se `lastModified` em SMB é confiável antes de pular leituras.
6. **VAC-09.** ACLs de consulta, gravação e administração, com contas fictícias.
7. **VAC-01, relatório.** PDF, impressão e corpo de e-mail no Outlook, com e sem cotação.
8. **VAC-05.** Origem do cadastro embutido e canais de entrega do `Linha.html`; QR em aparelho real.
9. **`file://`.** O diagnóstico registrou bloqueio do Chromium; eu também não usei. Abrir o HTML direto da pasta é parte do aceite.

## 8. Correções ao diagnóstico e prioridades

**Texto a corrigir**
- VAC-03: trocar "sem evidência desta auditoria" por "reproduzido em OPFS com duas abas; SMB pendente" e citar a sonda.
- VAC-01: dizer que o Relatório mensal não tem aviso e que a visão USD sofre o mesmo problema.
- VAC-02: registrar a inconsistência dentro da linha da aba Scrap e que o caminho é o de turno lançado.
- VAC-06: dizer que a casca mostra `semexports`, descarta o cache e se recupera na próxima gravação.
- VAC-07: ampliar a lista de blocos não cobertos (casca, `vendor/*`, `css/*`).
- Numeração de linhas: VAC-02 (L15286 → L15287 a L15289), VAC-06 (L28246 → L28249), VAC-12 (L694 → L695).
- Leituras: acrescentar a causa do primeiro clique (foco, não ficha), a ausência de limite na casca e o custo de 14 leituras por ida e volta. Registrar que a fixture com relógio fixo exige o atalho `Date.now()+3000`.

**Prioridades que eu mudaria**
1. **VAC-03 para o topo, como P0 condicional.** É o único achado com perda de dado demonstrada. Vale também para Administração, Paradas e os demais gravadores que usam o mesmo desenho; testei só Gel e Waste.
2. **CTRP-01 em P2**, junto de H1 e H2.
3. **VAC-01 e VAC-02 seguem P1.** O reparo de VAC-01 deve cobrir painel, Pareto, relatório e export.
4. **VAC-06 e VAC-07 para P3.**
5. **Leituras (L12) para P2**, depois de H8. Candidato de baixo risco: comparar `lastModified` antes de `text()` em Equipamentos e nas leituras de Paradas, Iniciativas, Produção e Linha 360° feitas por Equipamentos.
6. **Medidas imediatas sem mudar código** (decisão do responsável): enquanto H1 e H2 não passarem, tratar a gravação do mesmo módulo por duas estações ao mesmo tempo como não suportada.

## 9. Suíte da plataforma

- `npm run test:unit`: 84 de 84.
- `npm run test:plataforma` (com `testes/http-local.cjs`): o runner é fail-fast. Passou da etapa unitária e de todos os arquivos de integração anteriores a `hora-extra` na lista (873 linhas `ok` no log) e parou em `testes/plataforma/hora-extra.cjs:24`. A asserção recebeu `''` no cartão do turno (`[data-hxps]` ainda não desenhado).
- Reexecução isolada de `hora-extra.cjs`: **2 de 2 passaram**. Tratei a falha como instável sob carga (a máquina também rodava sondas de leitura minutos antes). Não tenho prova da causa. O CI da revisão passou.
- Como o runner parou ali, rodei um a um, sem parada na falha, os 12 arquivos restantes da lista (`turno-virada`, `novidades`, `abas-config`, `grade-larguras`, `lancamento-topo`, `lancamento-cabecalho`, `lancamento-validacao`, `lancamento-modos`, `par-lote`, `par-duplicar`, `par-sim`, `par-matriz`): **12 de 12, saída 0**.
- Em resumo: toda a lista do runner passou, com um arquivo (`hora-extra`) exigindo segunda execução. Isso confirma o ponto do VAC-10 sobre o runner que aborta na primeira falha, e acrescenta uma suspeita de teste instável de `hora-extra`.
- Não rodei `npm test` (69 suítes) nem `test:reprodutibilidade` e `test:celular`.

## Apêndice A. Sondas (dados fictícios, só em memória)

Todas partem da raiz do checkout (`R='/home/user/vacutainer'`, ajuste se preciso) e usam o `Plataforma.html` do disco. Nenhuma grava no repositório. As de pasta usam a fixture OPFS de `testes/plataforma/pasta-ficticia.cjs`. Cada bloco abaixo é o arquivo como foi executado.

### A.1 · VAC-01 · Waste com moeda sem cotação

Duas linhas na competência 2019-02 (BRL 100 e USD 100). Alterna a visão BRL/USD e cotação nula/5 (substitui `cotUSD`, zera o cache `_cv`). Imprime somas, cards, aviso, Pareto, export e o Relatório mensal.

Arquivo `vac01c.cjs`. Execução: `node vac01c.cjs`.

```js
// Sonda VAC-01 (contraparte) · dados fictícios, somente em memória. Não grava nada.
const R='/home/user/vacutainer';
const { chromium } = require(R+'/node_modules/playwright'), http=require('http'), fs=require('fs');
const html=fs.readFileSync(R+'/Plataforma.html');
(async()=>{
  const srv=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(html)});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch(require(R+'/testes/plataforma/chromium.cjs')());
  const ctx=await browser.newContext({viewport:{width:1440,height:900},timezoneId:'UTC'}),p=await ctx.newPage();
  const erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());
  await p.clock.setFixedTime(new Date('2026-11-19T15:00:00Z'));
  await p.goto('http://127.0.0.1:'+srv.address().port+'/?demo=1#/perdas');
  const f=await(await p.locator('iframe[title="Módulo Waste"]').elementHandle({timeout:60000})).contentFrame();
  await f.waitForFunction(()=>window.vacPagina&&vacPagina.pronto(),null,{timeout:60000});
  const out=await f.evaluate(async()=>{
    const per='2019-02';
    const lin=(id,ordem,v,extra={})=>({id,imp:'impU',ordem,per,comp:'C1',compDesc:'Componente fictício',prod:'P1',cat:'CAT-FICT',cT:100,cR:100+v,dSap:null,dEstr:v,dEmp:0,dPreco:0,qT:1,qR:1,un:'UN',moeda:'BRL',...extra});
    B.imports.push({id:'impU',tipo:'KKBC_ORD',arquivo:'f.txt',data:'2026-11-01T10:00:00Z',periodos:[per],status:'importado'});
    B.rows.push(lin('r-brl','ORD-FICT-V01B',100),lin('r-usd','ORD-FICT-V01U',100,{moeda:'USD'}));
    F.de=per;F.ate=per;F.fy='';F.prod='';F.linha='';F.sem='';
    const origCot=window.cotUSD;
    const snap=async(rotulo)=>{
      MOEDA_FALTA.clear();_cv.k=null;
      renderAll();
      const {ords}=filtered();
      const txt=sel=>(document.querySelector(sel)||{}).innerText||null;
      const ex=buildExports();const m=ex.porMes.find(x=>x.per===per);
      return {rotulo,moedaVer:moedaVer(),MOEDA_FALTA:[...MOEDA_FALTA],
        soma_muv_filtered:ords.reduce((s,o)=>s+o.muv,0),soma_rvt_filtered:ords.reduce((s,o)=>s+o.rvt,0),
        kpis:(txt('#kpis')||'').replace(/\s+/g,' ').slice(0,400),
        aviso:txt('#moedaAviso'),
        pareto:(txt('#chPz')||'').replace(/\s+/g,' ').slice(0,200),
        export_mes:m&&{semCambio:m.semCambio,muv:m.muv,ordens:m.ordens},
        relatorio:(()=>{try{const d=docMensal(per);const js=JSON.stringify(d);return 'avisoCotacaoNoRelatorio='+/cota[cç][aã]o|moeda|sem c[aâ]mbio/i.test(js)+' · '+JSON.stringify(Object.keys(d))+' | '+(js.match(/Pareto[^"]{0,40}/)||[''])[0]+' || '+JSON.stringify((d.blocos||d.secoes||d.tabelas||d).constructor===Array?(d.blocos||d.secoes||d.tabelas||d).length:Object.keys(d)) + ' | ' + (JSON.stringify(d).match(/R\$ ?200[,.]00|US\$ ?200[,.]00|"200"|200,00/g)||[]).join(';')}catch(e){return 'ERR '+e.message}})()};
    };
    const r={};
    localStorage.setItem('perdas.moeda','BRL');
    window.cotUSD=()=>null;r.brl_semcot=await snap('BRL sem cotação');
    localStorage.setItem('perdas.moeda','USD');
    r.usd_semcot=await snap('USD sem cotação');
    localStorage.setItem('perdas.moeda','BRL');
    window.cotUSD=()=>5;r.brl_comcot=await snap('BRL com cotação 5');
    localStorage.setItem('perdas.moeda','USD');
    r.usd_comcot=await snap('USD com cotação 5');
    window.cotUSD=origCot;
    return r;
  });
  console.log(JSON.stringify(out,null,1));console.log('erros:',JSON.stringify(erros));
  await browser.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
```

### A.2 · VAC-02 · Scrap do Gel, motor × tela × XLSX

Compila `testes/tgel.js` em memória com um trecho extra depois do `SCRAP-GEL-PECAS`; chama `Exporter.tables([dia])` em cinco cenários (gel só, gel + 100, gel + 0, gel "sem scrap" + 100, nada).

Arquivo `vac02.cjs`. Execução: `node --require ./testes/http-local.cjs vac02.cjs`.

```js
// Sonda VAC-02 (contraparte): usa o tgel.js em memória, sem alterar o repositório. Dados fictícios.
const fs=require('fs'),path=require('path'),Module=require('module');
const R='/home/user/vacutainer',file=R+'/testes/tgel.js';
let t=fs.readFileSync(file,'utf8');
const A="    const ed = Engine.computeDay(db(), Store.S.db.productionDays.find(x => x.id === d2.id)).shifts.find(s => s.ps.id === ps2.id);\n";
if(!t.includes(A))throw new Error('âncora A');
const probe=`
    const xl = {};
    const XL = (rot) => { const dd = Store.S.db.productionDays.find(x => x.id === d2.id), pp = dd.shifts.find(p => p.id === ps2.id);
      const T = Exporter.tables([dd]); const hT = T['Turnos'][0], hS = T['Scrap'][0], hR = T['Resumo'][0];
      const tr = T['Turnos'].find((r, i) => i && r[2] === pp.id), sr = T['Scrap'].filter((r, i) => i && r[2] === pp.snap.name);
      const eng = Engine.computeDay(db(), dd).shifts.find(s => s.ps.id === pp.id);
      xl[rot] = { ps_scrap: pp.scrap, gelNone: pp.gelScrap && pp.gelScrap.none, summary: !!pp.summary, scrapMode: dd.scrapMode,
        motor_agg_scrap: eng.agg.scrap, motor_scrapKnown: eng.agg.scrapKnown, ui_scrapPecas: scrapPecas(pp, dd.date), ui_informado: scrapInformado(pp, dd.date),
        xlsx_Turnos_scrap: tr && tr[hT.indexOf('scrap')], xlsx_Scrap_scrap_pecas: sr.map(r => r[hS.indexOf('scrap_pecas')]), xlsx_Scrap_cabecalho: hS, hdrTurnos: hT.filter(h=>/scrap|inform/.test(h)), linhaScrap: sr, xlsx_Resumo_scrap: T['Resumo'][1][hR.indexOf('scrap')] }; };
    Actions.setShiftField(d2.id, ps2.id, 'scrap', null);
    XL('S1 só gel (tubo completo), sem scrap de máquina');
    Actions.setShiftField(d2.id, ps2.id, 'scrap', 100); XL('S2 gel + 100 de máquina');
    Actions.setShiftField(d2.id, ps2.id, 'scrap', 0); XL('S3 gel + 0 explícito de máquina');
    Actions.setShiftField(d2.id, ps2.id, 'scrap', 100); GelTurno.salvar(d2.id, ps2.id, { none: true, eq: [] }); XL('S4 100 de máquina, gel "sem scrap" (none)');
    Actions.setShiftField(d2.id, ps2.id, 'scrap', null); XL('S5 gel none, máquina vazia');
    GelTurno.salvar(d2.id, ps2.id, { none: false, eq: [{ e: 'EQ91', d: 'dc1', cat: catCode, kg: 3.2, nb: 0, mots: [] }] });
    Actions.setShiftField(d2.id, ps2.id, 'scrap', 100);
`;
t=t.replace(A,A+probe);
t=t.replace("return { scrapAntes, knownAntes,","return { xl, scrapAntes, knownAntes,");
t=t.replace("  ok(pc.knownAntes === false","  console.log('XLPROBE '+JSON.stringify(pc.xl,null,1));\n  ok(pc.knownAntes === false");
const m=new Module(file,module);m.filename=file;m.paths=Module._nodeModulePaths(path.dirname(file));
process.chdir(R);m._compile(t,file);
```

### A.3 · VAC-03 · Gel, duas abas gravando a mesma base

Duas abas do mesmo contexto na mesma pasta OPFS. Cada operação grava uma chave única em `config`. Ao fim lê `fifo-base.json` e lista as chaves que sumiram.

Arquivo `vac03.cjs`. Execução: `N=12 RODADAS=3 node vac03.cjs   # controle: SO_A=1 N=24 RODADAS=2   # escalonado: ESCALONA=400 N=10`.

```js
// Sonda VAC-03 (contraparte): duas "estações" (duas abas, mesma pasta fictícia OPFS) gravando o Gel ao mesmo tempo, sem trava entre elas.
// Limite: OPFS não é SMB. Mede o protocolo do aplicativo (releitura, gravação, conferência), não a semântica do compartilhamento.
const R='/home/user/vacutainer';process.chdir(R);
const abrir=require(R+'/testes/plataforma/pasta-ficticia.cjs');
const N=+process.env.N||12, RODADAS=+process.env.RODADAS||3;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await abrir('gel','Módulo Gestão de Gel',async(f1,p1,erros)=>{
    const ctx=p1.context();const url=p1.url().split('#')[0];
    const p2=await ctx.newPage();p2.on('pageerror',e=>erros.push('p2 '+e.message));p2.on('dialog',d=>d.dismiss());
    await p2.goto(url+'#/gel');
    let f2;
    for(let t=0;t<40&&!f2;t++){
      const q=p2.locator('iframe[title="Módulo Gestão de Gel"]');
      if(await q.count()){f2=await(await q.elementHandle()).contentFrame()}else await sleep(500);
    }
    await f2.waitForFunction(()=>window.vacPagina?.pronto(),null,{timeout:60000});
    await f2.waitForFunction(()=>typeof FS!=='undefined'&&FS.on,null,{timeout:30000}).catch(()=>{});
    const est=async f=>f.evaluate(()=>({on:FS.on,rev:FS.rev,modo:S.mode,writer:FS_WRITER,locks:!!navigator.locks}));
    console.log('A',JSON.stringify(await est(f1)),'B',JSON.stringify(await est(f2)));
    const rodada=async(tag)=>{
      const job=(f,L)=>(process.env.SO_A&&L==='B')?Promise.resolve({pend:0,err:null,falhas:[]}):f.evaluate(async({N,L,tag,ESC})=>{const falhas=[];for(let i=0;i<N;i++){if(ESC)await new Promise(r=>setTimeout(r,Math.random()*ESC));const ch=newCh();ch.config={['v03_'+tag+'_'+L+'_'+i]:1};try{await fileBackend.commit(ch)}catch(e){falhas.push(String(e.message||e))}}
        await new Promise(r=>setTimeout(r,500));try{await fsFlush()}catch(e){}return{pend:FS.pending.length,err:FS.err||null,falhas}},{N,L,tag,ESC:+process.env.ESCALONA||0});
      const [ra,rb]=await Promise.all([job(f1,'A'),job(f2,'B')]);
      await sleep(4000);
      await Promise.all([f1.evaluate(()=>fsFlush()).catch(()=>{}),f2.evaluate(()=>fsFlush()).catch(()=>{})]);await sleep(2500);
      const arq=await f1.evaluate(async()=>{const j=JSON.parse(await (await (await parent.fixtureDir.getFileHandle('fifo-base.json')).getFile()).text());return{rev:j.rev,chaves:Object.keys(j.config||{}).filter(k=>k.startsWith('v03_'))}});
      const esperado=[];for(const L of(process.env.SO_A?['A']:['A','B']))for(let i=0;i<N;i++)esperado.push('v03_'+tag+'_'+L+'_'+i);
      const perdidas=esperado.filter(k=>!arq.chaves.includes(k));
      console.log(tag,'rev',arq.rev,'| esperado',esperado.length,'| no arquivo',esperado.length-perdidas.length,'| PERDIDAS',perdidas.length,JSON.stringify(perdidas.slice(0,6)),'| A',JSON.stringify(ra),'B',JSON.stringify(rb));
      return perdidas.length;
    };
    let tot=0;for(let r=1;r<=RODADAS;r++)tot+=await rodada('r'+r);
    console.log('TOTAL PERDIDAS',tot,'de',RODADAS*N*(process.env.SO_A?1:2));
    console.log('pageerrors',JSON.stringify(erros));
  });
})().catch(e=>{console.error(e);process.exit(1)});
```

### A.4 · VAC-03 · Waste, duas "estações"

Substitui `navigator.locks` por uma trava por aba e por nome (não compartilhada), como seriam dois computadores. Com `TRAVA_REAL=1` mantém os Web Locks reais.

Arquivo `vac03w.cjs`. Execução: `node vac03w.cjs   # controle: TRAVA_REAL=1 node vac03w.cjs`.

```js
// Sonda VAC-03 (Waste): duas abas = duas "estações" com navigator.locks substituído por uma trava POR ABA (não compartilhada), como seriam duas máquinas.
const R='/home/user/vacutainer';process.chdir(R);
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=R+'/testes/plataforma/pasta-ficticia.cjs';
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
let t=fs.readFileSync(file,'utf8');const anchor="  p.on('pageerror'";assert.ok(t.includes(anchor));
if(!process.env.TRAVA_REAL)t=t.replace(anchor,`  await ctx.addInitScript(() => { const cad = new Map(); const fake = { request: (nome, a, b) => { const cb = typeof a === 'function' ? a : b; const prev = cad.get(nome) || Promise.resolve(); const r = prev.then(() => cb({ name: nome })); cad.set(nome, r.catch(() => {})); return r; }, query: async () => ({ held: [], pending: [] }) }; Object.defineProperty(navigator, 'locks', { value: fake, configurable: true }); });
`+anchor);
mod._compile(t,file);
const N=+process.env.N||10,RODADAS=+process.env.RODADAS||3,ESC=+process.env.ESCALONA||0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mod.exports('perdas','Módulo Waste',async(f1,p1,erros)=>{
  const ctx=p1.context();const url=p1.url().split('#')[0];
  const p2=await ctx.newPage();p2.on('pageerror',e=>erros.push('p2 '+e.message));p2.on('dialog',d=>d.dismiss());
  await p2.goto(url+'#/perdas');let f2;
  for(let k=0;k<40&&!f2;k++){const q=p2.locator('iframe[title="Módulo Waste"]');if(await q.count())f2=await(await q.elementHandle()).contentFrame();else await sleep(500)}
  await f2.waitForFunction(()=>window.vacPagina?.pronto(),null,{timeout:60000});
  await f1.waitForFunction(()=>ST.mode==='pasta',null,{timeout:30000});await f2.waitForFunction(()=>ST.mode==='pasta',null,{timeout:30000});
  console.log('locks falsas por aba:',await f1.evaluate(()=>String(navigator.locks.request).includes('cad.get')||'?'),'| modo',await f1.evaluate(()=>ST.mode),await f2.evaluate(()=>ST.mode));
  let tot=0;
  for(let r=1;r<=RODADAS;r++){const tag='r'+r;
    const job=(f,L)=>f.evaluate(async({N,L,tag,ESC})=>{const falhas=[];for(let i=0;i<N;i++){if(ESC)await new Promise(r=>setTimeout(r,Math.random()*ESC));try{await commit('v03 '+L+i,b=>{(b.zzV03??={})['v03_'+tag+'_'+L+'_'+i]=1})}catch(e){falhas.push(String(e.message||e))}}return{falhas}},{N,L,tag,ESC});
    const [ra,rb]=await Promise.all([job(f1,'A'),job(f2,'B')]);await sleep(3000);
    const arq=await f1.evaluate(async()=>{const j=JSON.parse(await (await (await parent.fixtureDir.getFileHandle('perdas-base.json')).getFile()).text());return{rev:j.rev,chaves:Object.keys(j.zzV03||{})}});
    const esp=[];for(const L of['A','B'])for(let i=0;i<N;i++)esp.push('v03_'+tag+'_'+L+'_'+i);const per=esp.filter(k=>!arq.chaves.includes(k));tot+=per.length;
    console.log(tag,'rev',arq.rev,'| esperado',esp.length,'| PERDIDAS',per.length,JSON.stringify(per.slice(0,5)),'| falhas A',ra.falhas.length,'B',rb.falhas.length,JSON.stringify((ra.falhas.concat(rb.falhas))[0]||''));
  }
  console.log('TOTAL PERDIDAS',tot,'de',RODADAS*N*2);console.log('pageerrors',JSON.stringify(erros));
}).catch(e=>{console.error(e);process.exitCode=1});
```

### A.5 · VAC-06 · Falha induzida de `gelExports()`

Grava com controle, com `gelExports` lançando erro e depois restabelecido; lê `fifo-base.json` a cada passo.

Arquivo `vac06.cjs`. Execução: `node vac06.cjs`.

```js
// Sonda VAC-06 (contraparte): falha induzida de gelExports() em pasta fictícia OPFS. Sem dados reais.
const R='/home/user/vacutainer';process.chdir(R);
const abrir=require(R+'/testes/plataforma/pasta-ficticia.cjs');
(async()=>{
  await abrir('gel','Módulo Gestão de Gel',async(f,p,erros)=>{
    await f.waitForFunction(()=>typeof fileBackend!=='undefined'&&FS.on,null,{timeout:30000}).catch(()=>{});
    const r=await f.evaluate(async()=>{
      const arq=async()=>JSON.parse(await (await (await parent.fixtureDir.getFileHandle('fifo-base.json')).getFile()).text());
      const est=(j)=>({rev:j.rev,temExports:!!j.exports,chavesExports:j.exports?Object.keys(j.exports).length:0,geradoEm:j.exports&&j.exports.geradoEm,nota:j.config&&j.config.notaGeral});
      const out={};const a=await arq();out.antes=est(a);
      // controle: gravação normal
      let ch=newCh();ch.config={...(a.config||{}),notaGeral:'CONTROLE'};await fileBackend.commit(ch);await new Promise(r=>setTimeout(r,1500));
      out.controle=est(await arq());out.controle_fila=FS.pending.length;out.controle_err=FS.err||null;
      // falha induzida
      const orig=window.gelExports;const avisos=[];const w=console.warn;console.warn=(...x)=>{avisos.push(String(x[0])+' '+String(x[1]&&x[1].message||x[1]));};
      window.gelExports=function(){throw new Error('FALHA-INDUZIDA-FICTICIA')};
      ch=newCh();ch.config={...(a.config||{}),notaGeral:'FALHA-EXPORT'};await fileBackend.commit(ch);await new Promise(r=>setTimeout(r,1500));
      const b=await arq();out.falha=est(b);out.falha_fila=FS.pending.length;out.falha_FSerr=FS.err||null;out.falha_console=avisos;
      out.falha_ui=(document.body.innerText.match(/(erro|falh|indispon|não consegui|aviso)[^\n]{0,80}/ig)||[]).slice(0,6);
      out.falha_statusFS={on:FS.on,rev:FS.rev,busy:FS.busy};
      // próxima gravação com derivação restabelecida recompõe o resumo?
      window.gelExports=orig;console.warn=w;
      ch=newCh();ch.config={...(b.config||{}),notaGeral:'RECUPERADO'};await fileBackend.commit(ch);await new Promise(r=>setTimeout(r,1500));
      out.recuperado=est(await arq());
      return out;});
    console.log(JSON.stringify(r,null,1));console.log('pageerrors',JSON.stringify(erros));
  });
})().catch(e=>{console.error(e);process.exit(1)});
```

### A.6 · VAC-07 · Quais blocos o verificador detecta

Acrescenta um comentário inócuo ao fim de um bloco, em memória, e chama `verify()` de `scripts/verificar.mjs`.

Arquivo `vac07.mjs`. Execução: `node vac07.mjs`.

```js
import {verify} from '/home/user/vacutainer/scripts/verificar.mjs';
import {createRequire} from 'node:module';import fs from 'node:fs';
const require=createRequire('/home/user/vacutainer/scripts/verificar.mjs');const helpers=require('/home/user/vacutainer/scripts/html.cjs');
const html=fs.readFileSync('/home/user/vacutainer/Plataforma.html','utf8');
const tent=(id,fn)=>{const re=new RegExp('(<textarea data-vac-source="'+id.replace('/','\\/')+'" spellcheck="false">)([\\s\\S]*?)(</textarea>)');
  if(!re.test(html)){console.log(id,'bloco não encontrado');return}
  const h2=html.replace(re,(m,a,b,c)=>a+fn(b)+c);
  try{const r=verify(helpers.fromHtml(h2));console.log(id,'→ verify PASSOU (mudança não detectada) · sha256 do arquivo mudou:',r.sha256.slice(0,12)+'…')}catch(e){console.log(id,'→ verify REPROVOU:',e.message)}};
// 1 comentário inócuo anexado ao final do bloco (dados fictícios; só em memória)
for(const id of ['modulo/App','modulo/core/data','comum/bases','motor/gel','biblioteca/jsqr','vendor/zod','celular/linha','css/style'])tent(id,b=>b+'\n/* contraparte: alteração inócua em memória */\n');
```

### A.7 · VAC-13 · Listeners, documentos e heap por ciclo

Demonstração (`?demo=1`). Coleta de lixo duas vezes antes de cada amostra (CDP).

Arquivo `vac13.cjs`. Execução: `node vac13.cjs`.

```js
// Sonda VAC-13 (contraparte): contadores de listeners/documentos/nós e heap após GC, em ciclos de navegação. Demonstração fictícia, só memória.
const R='/home/user/vacutainer';
const {chromium}=require(R+'/node_modules/playwright'),http=require('http'),fs=require('fs');
const html=fs.readFileSync(R+'/Plataforma.html');const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const srv=http.createServer((q,r)=>{r.setHeader('Content-Type','text/html; charset=utf-8');r.end(html)});await new Promise(r=>srv.listen(0,'127.0.0.1',r));
  const b=await chromium.launch(require(R+'/testes/plataforma/chromium.cjs')({args:['--js-flags=--expose-gc']}));
  const ctx=await b.newContext({viewport:{width:1440,height:900},timezoneId:'UTC'}),p=await ctx.newPage();const erros=[];p.on('pageerror',e=>erros.push(e.message));p.on('dialog',d=>d.accept());
  const cdp=await ctx.newCDPSession(p);await cdp.send('HeapProfiler.enable');
  await p.goto('http://127.0.0.1:'+srv.address().port+'/?demo=1');await p.waitForSelector('.sidebar',{timeout:30000});
  const mods=[['oee','Produção'],['perdas','Waste'],['gel','Gestão de Gel'],['paradas','Paradas'],['equip','Equipamentos'],['inic','Iniciativas'],['linha','Linha 360'],['portal','Administração']];
  const abrir=async(rota,nome)=>{await p.evaluate(h=>{location.hash='#/'+h},rota);await p.waitForFunction(()=>document.querySelectorAll('iframe[title^="Módulo"]').length>0,null,{timeout:30000});await sleep(900);
    const q=p.locator('iframe[title^="Módulo"]');const n=await q.count();for(let i=0;i<n;i++){try{const f=await(await q.nth(i).elementHandle()).contentFrame();if(f)await f.waitForFunction(()=>!window.vacPagina||vacPagina.pronto(),null,{timeout:20000}).catch(()=>{})}catch(e){}}};
  const amostra=async rot=>{await cdp.send('HeapProfiler.collectGarbage');await cdp.send('HeapProfiler.collectGarbage');await sleep(300);const c=await cdp.send('Memory.getDOMCounters');const h=await cdp.send('Runtime.getHeapUsage');
    const nIf=await p.locator('iframe').count();console.log(rot.padEnd(22),'listeners',c.jsEventListeners,'· documentos',c.documents,'· nós',c.nodes,'· heap',(h.usedSize/1048576).toFixed(1),'MiB · iframes',nIf);return c.jsEventListeners};
  const t0=Date.now();for(const [r,n] of mods)await abrir(r,n);console.log('abertura de todos os módulos (s):',((Date.now()-t0)/1000).toFixed(1));
  await amostra('após abrir todos');
  const ciclo=['gel','perdas','equip','oee'];const L=[];
  for(let c=1;c<=8;c++){for(const r of ciclo){await abrir(r,'');}if(c%2===0||c===1)L.push(await amostra('ciclo '+c))}
  console.log('listeners por amostra:',JSON.stringify(L),'· pageerrors',JSON.stringify(erros));
  await b.close();srv.close();
})().catch(e=>{console.error(e);process.exit(1)});
```

### A.8 · Leituras · foco, clique, ociosidade e retorno

Mesma contagem do diagnóstico, com relógio fluindo (`clock.install`), pilha de chamada por leitura e cenários C a I.

Arquivo `leituras.cjs`. Execução: `node leituras.cjs   # RELOGIO_FIXO=1 reproduz o relógio fixo do diagnóstico; SEM_OCIOSO=1 pula os 65 s`.

```js
// Sonda de leituras (contraparte): relógio fluindo (clock.install), pilha de chamada por leitura, cenários separados. Dados fictícios.
const R='/home/user/vacutainer';process.chdir(R);
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=R+'/testes/plataforma/pasta-ficticia.cjs';
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
let t=fs.readFileSync(file,'utf8');
const anchor="  p.on('pageerror'";assert.ok(t.includes(anchor));
const fixo="await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));";assert.ok(t.includes(fixo));
if(!process.env.RELOGIO_FIXO)t=t.replace(fixo,"await p.clock.install({ time: new Date(process.env.DIA || '2026-11-15T12:00:00Z') });");
t=t.replace(anchor,`  await ctx.addInitScript(() => {
    const original = Blob.prototype.text;
    Blob.prototype.text = function () {
      if (this instanceof File && /(?:base|cadastros)\\.json$/.test(this.name)) {
        const st = (new Error().stack || '').split('\\n').slice(2, 9).map(s => s.trim().replace(/\\(?(?:https?|blob|about):[^ )]*?([^/ )]*:\\d+:\\d+)\\)?/, '@$1').slice(0, 80));
        (top.__auditReads ??= []).push({ file: this.name, bytes: this.size, frame: window === top ? 'casca' : window.frameElement?.title, t: Math.round(performance.now()), st });
      }
      return original.call(this);
    };
  });
`+anchor);
mod._compile(t,file);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mod.exports('equip','Módulo Equipamentos',async(eq,p,erros)=>{
  const waitFrame=async name=>{const f=await(await p.locator('iframe[title="Módulo '+name+'"]').elementHandle()).contentFrame();await f.waitForFunction(()=>vacPagina.pronto()&&vacPagina.conectado(),null,{timeout:30000});return f};
  const reset=()=>p.evaluate(()=>{window.__auditReads=[]});
  const resumo=async()=>{const L=await p.evaluate(()=>window.__auditReads??[]);const g={};for(const r of L){const k=r.frame+' · '+r.file;g[k]=(g[k]||0)+1}return {total:L.length,bytes:L.reduce((s,r)=>s+r.bytes,0),porArquivo:g}};
  const L=[];const act=async(nome,fn,espera=700)=>{await reset();const i=Date.now();await fn();const ms=Date.now()-i;await sleep(espera);const r=await resumo();L.push({nome,ms,...r});console.log(nome,'|',r.total,'leituras',r.bytes,'B',JSON.stringify(r.porArquivo));return r};
  eq=await waitFrame('Equipamentos');await p.evaluate(()=>{location.hash='#/equip?rota=%23aba%3Dequip'});await eq.locator('[data-eq]').first().waitFor({timeout:30000});await sleep(2000);
  const itens=eq.locator('[data-eq]');
  const fichaOk=async id=>eq.waitForFunction(id=>document.querySelector('.ficha h2')?.textContent.includes(id),id);
  const foco=()=>eq.evaluate(()=>document.hasFocus());
  console.log('hasFocus iframe antes de qualquer clique:',await foco(),' · janela:',await p.evaluate(()=>document.hasFocus()));
  // C: clique por DOM, sem mover o foco
  await act('C · clique por DOM na ficha (sem evento de foco)',async()=>{const id=await eq.evaluate(()=>{const e=document.querySelector('[data-eq]:not(.on)');const id=e.getAttribute('data-eq');e.click();return id});await fichaOk(id)});
  // D: clique real (move o foco para o iframe, se ainda não está)
  await act('D · 1º clique real do mouse em outra ficha',async()=>{const it=eq.locator('[data-eq]:not(.on)').first();const id=await it.getAttribute('data-eq');await it.click();await fichaOk(id)});
  console.log('hasFocus iframe depois do clique real:',await foco());
  await act('E · 2º clique real, mesma ficha em foco',async()=>{const it=eq.locator('[data-eq]:not(.on)').first();const id=await it.getAttribute('data-eq');await it.click();await fichaOk(id)});
  // F: eventos de foco no iframe, com relógio real e intervalo curto
  await act('F1 · evento focus no iframe (1ª vez)',()=>eq.evaluate(()=>{window.dispatchEvent(new Event('focus'))}),900);
  await act('F2 · evento focus no iframe 0,9 s depois (dentro de 1,5 s do anterior)',()=>eq.evaluate(()=>{window.dispatchEvent(new Event('focus'))}),900);
  await sleep(1800);
  await act('F3 · evento focus no iframe depois de >1,5 s',()=>eq.evaluate(()=>{window.dispatchEvent(new Event('focus'))}),900);
  // G: foco da janela principal
  await act('G1 · evento focus na janela principal',()=>p.evaluate(()=>dispatchEvent(new Event('focus'))),900);
  await act('G2 · evento focus na janela principal de novo, logo em seguida',()=>p.evaluate(()=>dispatchEvent(new Event('focus'))),900);
  // I: voltar a Produção e retornar
  await act('I1 · abrir Produção (1ª vez)',async()=>{await p.evaluate(()=>{location.hash='#/oee?rota=%23aba%3Dlaunch'});await waitFrame('Produção')},1500);
  await act('I2 · voltar a Equipamentos (já montado)',async()=>{await p.evaluate(()=>{location.hash='#/equip?rota=%23aba%3Dequip'});await waitFrame('Equipamentos')},1500);
  await act('I3 · voltar a Produção (já montada)',async()=>{await p.evaluate(()=>{location.hash='#/oee?rota=%23aba%3Dlaunch'});await waitFrame('Produção')},1500);
  // H: ocioso 65 s
  if(!process.env.SEM_OCIOSO){await act('H · ocioso 65 s com módulo visível',async()=>{await sleep(65000)},500);
    const L2=await p.evaluate(()=>window.__auditReads);console.log('H · pilhas (3 primeiras leituras):',JSON.stringify(L2.slice(0,3).map(r=>({f:r.frame,a:r.file,st:r.st.slice(0,4)})),null,0))}
  console.log('SUMARIO '+JSON.stringify(L));console.log('pageerrors',JSON.stringify(erros));
}).catch(e=>{console.error(e);process.exitCode=1});
```

### A.9 · Leituras · primeira abertura de Equipamentos, com pilha

As 3 últimas linhas da execução com `REV` são leituras da própria sonda, não do produto.

Arquivo `abertura.cjs`. Execução: `node abertura.cjs   # DIA=2026-11-16T12:00:00Z mostra a gravação ao abrir (CTRP-01)`.

```js
// Sonda de leituras (contraparte): relógio fluindo (clock.install), pilha de chamada por leitura, cenários separados. Dados fictícios.
const R='/home/user/vacutainer';process.chdir(R);
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=R+'/testes/plataforma/pasta-ficticia.cjs';
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
let t=fs.readFileSync(file,'utf8');
const anchor="  p.on('pageerror'";assert.ok(t.includes(anchor));
const fixo="await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));";assert.ok(t.includes(fixo));
if(!process.env.RELOGIO_FIXO)t=t.replace(fixo,"await p.clock.install({ time: new Date(process.env.DIA||'2026-11-15T12:00:00Z') });");
t=t.replace(anchor,`  await ctx.addInitScript(() => {
    const original = Blob.prototype.text;
    Blob.prototype.text = function () {
      if (this instanceof File && /(?:base|cadastros)\\.json$/.test(this.name)) {
        const st = (new Error().stack || '').split('\\n').slice(2, 9).map(s => s.trim().replace(/\\(?(?:https?|blob|about):[^ )]*?([^/ )]*:\\d+:\\d+)\\)?/, '@$1').slice(0, 80));
        (top.__auditReads ??= []).push({ file: this.name, bytes: this.size, frame: window === top ? 'casca' : window.frameElement?.title, t: Math.round(performance.now()), st });
      }
      return original.call(this);
    };
  });
`+anchor);
mod._compile(t,file);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mod.exports('oee','Módulo Produção',async(oee,p,erros)=>{
  const waitFrame=async name=>{const f=await(await p.locator('iframe[title="Módulo '+name+'"]').elementHandle()).contentFrame();await f.waitForFunction(()=>vacPagina.pronto()&&vacPagina.conectado(),null,{timeout:30000});return f};
  await waitFrame('Produção');await sleep(2500);
  await p.evaluate(()=>{window.__auditReads=[];window.__t0=performance.now()});
  const i=Date.now();
  await p.evaluate(()=>{location.hash='#/equip?rota=%23aba%3Dequip'});
  const eq=await waitFrame('Equipamentos');await eq.locator('[data-eq]').first().waitFor();const ms=Date.now()-i;
  await sleep(3000);
  const rv=await p.evaluate(async()=>{const o={};for(const n of ['equipamentos-base.json','paradas-base.json','oee-vacutainer-base.json']){const j=JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text());o[n]={rev:j.rev,revBy:j.revBy,exports:j.exports&&j.exports.geradoEm}}return o});console.log('REV',JSON.stringify(rv));
  const L=await p.evaluate(()=>window.__auditReads);
  console.log('primeira abertura de Equipamentos: ms até lista',ms,'· leituras',L.length,'· bytes',L.reduce((s,r)=>s+r.bytes,0));
  for(const r of L)console.log(String(r.t).padStart(6),r.frame.padEnd(22),r.file.padEnd(26),r.bytes,'|',r.st.slice(0,3).map(x=>x.replace(/@[0-9a-f-]{36}/,'@blob')).join(' < '));
  console.log('pageerrors',JSON.stringify(erros));
}).catch(e=>{console.error(e);process.exitCode=1});
```

### A.10 · Leituras · ida e volta de foco entre módulo e casca

Só o primeiro ciclo é válido: depois do clique no menu o seletor `[data-eq]` deixa de existir e a sonda termina com `TimeoutError`.

Arquivo `pingpong.cjs`. Execução: `node pingpong.cjs`.

```js
// Sonda de leituras (contraparte): relógio fluindo (clock.install), pilha de chamada por leitura, cenários separados. Dados fictícios.
const R='/home/user/vacutainer';process.chdir(R);
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=R+'/testes/plataforma/pasta-ficticia.cjs';
const mod=new Module(file,module);mod.filename=file;mod.paths=Module._nodeModulePaths(path.dirname(file));
let t=fs.readFileSync(file,'utf8');
const anchor="  p.on('pageerror'";assert.ok(t.includes(anchor));
const fixo="await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));";assert.ok(t.includes(fixo));
if(!process.env.RELOGIO_FIXO)t=t.replace(fixo,"await p.clock.install({ time: new Date(process.env.DIA || '2026-11-15T12:00:00Z') });");
t=t.replace(anchor,`  await ctx.addInitScript(() => {
    const original = Blob.prototype.text;
    Blob.prototype.text = function () {
      if (this instanceof File && /(?:base|cadastros)\\.json$/.test(this.name)) {
        const st = (new Error().stack || '').split('\\n').slice(2, 9).map(s => s.trim().replace(/\\(?(?:https?|blob|about):[^ )]*?([^/ )]*:\\d+:\\d+)\\)?/, '@$1').slice(0, 80));
        (top.__auditReads ??= []).push({ file: this.name, bytes: this.size, frame: window === top ? 'casca' : window.frameElement?.title, t: Math.round(performance.now()), st });
      }
      return original.call(this);
    };
  });
`+anchor);
mod._compile(t,file);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
mod.exports('equip','Módulo Equipamentos',async(eq,p,erros)=>{
  const waitFrame=async name=>{const f=await(await p.locator('iframe[title="Módulo '+name+'"]').elementHandle()).contentFrame();await f.waitForFunction(()=>vacPagina.pronto()&&vacPagina.conectado(),null,{timeout:30000});return f};
  eq=await waitFrame('Equipamentos');await p.evaluate(()=>{location.hash='#/equip?rota=%23aba%3Dequip'});await eq.locator('[data-eq]').first().waitFor({timeout:30000});await sleep(2500);
  const grupo=async()=>{const L=await p.evaluate(()=>window.__auditReads??[]);const g={};for(const r of L){const k=(r.frame==='casca'?'casca':'módulo');g[k]=(g[k]||0)+1}return {n:L.length,kB:Math.round(L.reduce((s,r)=>s+r.bytes,0)/1024),...g}};
  const passo=async(nome,fn)=>{await p.evaluate(()=>{window.__auditReads=[]});await fn();await sleep(1200);console.log(nome.padEnd(58),JSON.stringify(await grupo()))};
  let tot=0;
  for(let c=1;c<=3;c++){
    await passo('ciclo '+c+' · clique real numa ficha (foco entra no iframe)',async()=>{const it=eq.locator('[data-eq]:not(.on)').first();await it.click()});
    await sleep(1800);
    await passo('ciclo '+c+' · clique real no menu lateral da casca (foco volta à casca)',async()=>{await p.locator('.sidebar').getByRole('button',{name:/Equipamentos/}).first().click()});
    await sleep(1800);
  }
  console.log('pageerrors',JSON.stringify(erros));
}).catch(e=>{console.error(e);process.exitCode=1});
```
