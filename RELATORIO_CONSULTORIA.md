# Relatório da consultoria de QA · 20/12/2026

Estado: histórico · atualizado 2027-01-01. Equipe e modelos citados são os daquela rodada; os de hoje estão no [FLUXO-AGENTES](docs/FLUXO-AGENTES.md).

Escopo: Plataforma.html 3.2.125 (base `42743d9`) → 3.2.126 (rodada 1) → 3.2.127 (rodada 2) → 3.2.128 (decisões de 21/12) → 3.2.129 (rodada 3 e Linha 2.42.0). Branch `claude/tender-bell-wsz7d6`.
Dados: só fictícios (demonstração e pastas OPFS temporárias). Nada foi enviado a terceiros.

## Parecer

**Aprovado com ressalvas** para merge (detalhe na seção Parecer final).

- 16 defeitos corrigidos, cada um com teste que falha na 3.2.125 e passa na 3.2.126.
- 1 item (OEE-05) virou só aviso na prévia: a regra atual está codificada em teste (`tsqdcp`) e fica para decisão do responsável.
- Revisão independente (outro modelo): 16 aprovados, 1 devolvido (MOT-02 incompleto) e 5 ressalvas; todos tratados em `0afd089`.
- Ficam em aberto: 2 riscos de concorrência entre estações (PER-02, PER-03) e 10 itens que mudam fórmula ou critério e precisam de decisão do responsável.
- Liberação para produção: depende do roteiro mínimo no fim (pasta de rede real, duas estações).

**Rodada 2** (repositório inteiro, app Linha do celular, navegação, anexos da Manutenção; 3.2.126 → 3.2.127): **aprovado com ressalvas**. 21 defeitos corrigidos com teste (3 P1: fotos de atendimento trocadas no Drive, marcação injetada pelo mapa do Drive, lista ilegível apagando no Drive; 16 P2; 2 P3), mais licença e documentação, revisão independente com 2 devoluções tratadas, regressão completa sem falha. Detalhe na seção Rodada 2.

**Decisões do responsável de 21/12/2026** (3.2.127 → 3.2.128): as 5 decisões foram implementadas com teste (Linha do tempo sem futuro, selo e pendência da Limpeza, PDF da Manutenção com marca e aceite, fotos na OS, receptor v6 com modelos assinados). A revisão independente devolveu 5 pontos, 2 deles de segurança no receptor. Todos foram tratados. A regressão completa passou. O receptor v6 depende de implantação pelo responsável. Ver a seção Decisões do responsável.

**Rodada 3 e Linha 2.42.0** (3.2.128 → 3.2.129): **aprovado com ressalvas**. Cinco frentes (CI, motores, celular, navegação e os 8 pedidos do responsável para o Linha), cada correção com teste que falha antes e passa depois. Duas revisões independentes: as ressalvas foram tratadas ou registradas. O CI ficou 3 a 4 vezes mais rápido (4 fatias). Ver a seção Rodada 3.

## Como foi feito

| Etapa | Quem | Modelo |
|---|---|---|
| Inventário, linha de base, correções, testes | agente principal | mais forte |
| Auditoria de persistência e concorrência | subagente | mais forte |
| Auditoria de Produção/OEE | subagente | mais forte |
| Auditoria de Waste, Gel, Paradas, Equipamentos, Iniciativas | subagente | mais forte |
| Casca, segurança, desempenho, telas | subagente | econômico |
| Revisão independente das correções | subagente | outro modelo |

Tokens e custo: não medidos pelo ambiente.

## Linha de base (3.2.125)

- `npm run build`: aprovado.
- `node testes/tudo.js` (2 partes): **69/69 suítes aprovadas**.
- `npm run test:unit`: **126/126**.
- `npm run lint`: 82 erros, todos em `scripts/desempenho` e `testes/` (globais de navegador dentro de `page.evaluate`, variáveis sem uso). Nenhum no produto. CI não roda lint. Não alterado.

Teste verde não provou ausência de erro: os 16 defeitos abaixo passavam em todas as suítes.

## Achados corrigidos

Evidência: [E] reproduzido em Chromium com dados fictícios. Todos têm caso em `testes/plataforma/consultoria-qa.cjs` (incluído em `npm run test:plataforma`).

| ID | Prior. | Módulo | Defeito (antes) | Correção | Commit |
|---|---|---|---|---|---|
| MOT-01 | P1 | Paradas | MTBF/disponibilidade do mês corrente contavam dias futuros (MTBF 118,77 h em vez de 109,17 h; ~10× no dia 3) | período vai até hoje (export, ficha e clique no mês) | `057885d`, `0afd089` |
| MOT-03 | P1 | Paradas | Sem coluna ID, 2 paradas iguais no turno em horários diferentes viravam 1 (prévia dizia 2) | repetição no arquivo ganha `-2`, `-3`; a 1ª mantém o id; linha reenviada idêntica (mesmo início e registro) continua uma só | `057885d`, `0afd089` |
| PER-01 | P1 | Paradas | Restaurar backup era desfeito na releitura seguinte pela recuperação R-01 da própria estação | restauração junta a auditoria atual e esquece as confirmadas desta pasta | `057885d`, `0afd089` |
| PER-05 | P1 | Paradas | Base ausente em `00. Bases` era lida e gravada numa subpasta qualquer (cópia antiga) | sem busca em subpasta; aviso AT-02 | `057885d` |
| MOT-02 | P1 | Portal, Visão da linha, Equipamentos, Linha 360°, export do Paradas (`porOrdem`) | "Paradas" somava utilização, velocidade e qualidade (em peças): 2.349 min em vez de 369 | só perdas, como o Paradas | `839e25f`, `0afd089` |
| MOT-04 | P2 | Iniciativas | Filtro Responsável sempre 0 ações; "(sem)" escondia nome sem ID | compara pelo ID | `839e25f` |
| MOT-05 | P2 | Portal | OS atrasada nunca aparecia em "Minhas" (ID descartado) | pendência leva `responsavelId` | `839e25f` |
| MOT-08 | P2 | Iniciativas | Importar ações nunca ligava a pessoa (até "1001" virava nome) | `vacPessoa.deTexto` | `839e25f` |
| MOT-10 | P3 | Iniciativas | Concluída às 21:30 de 30/11 contava em dezembro (UTC) | dia local | `839e25f` |
| OEE-03 | P1 | Produção | Madrugada com dia seguinte "sem produção": 7.000 viravam 1.000 nos totais | dia sem produção não recebe a madrugada | `b1296f9` |
| OEE-01 | P1 | Produção | Scrap não informado virava 0: Q 100%, scrap 0 em porMes/porDia/porDiaTurno/Portal | sem nenhum scrap informado, Q e scrap ficam ausentes; OEE igual | `b1296f9` |
| OEE-08 | P2 | Produção | Desconto sem horário maior que o turno: OEE −277%, sem erro | erro que impede fechar; tempo não negativo | `b1296f9` |
| OEE-09 | P1 | Produção | Catálogo sem PPH com produção: OEE 184%, só alerta | erro do intervalo, impede fechar | `b1296f9` |
| OEE-06 | P2 | Produção | Planilha sem scrap gravava scrap conhecido 0 (Q 100%) | scrap conhecido só se veio | `a11f050` |
| PER-04 | P1 | Produção | Escrita feita + conferência falha ⇒ mesma alteração reaplicada (item duplicado ou falso conflito) | gravação já confirmada sai da fila; pendência zerada ao trocar de pasta | `a11f050`, `0afd089` |
| LIN-01 | P3 | Linha 360° | "Ordem atual" comparava UTC com hora local (3 h adiantado) | hora da planta (`vacAgora`) | `26e7439` |

Mais `26e7439` e `b94943c`: plataforma 3.2.126 e entrada em Administração › Novidades.

## Comparação antes × depois (mesmo cenário fictício)

| Medida | 3.2.125 | 3.2.126 |
|---|---|---|
| MTBF EQ03 nov/26 (hoje 27/11) | 118,77 h | 109,17 h |
| Paradas no Portal, nov/26 + 1 utilização 480 min + 1 qualidade 1.500 pç | 2.349 min | 369 min (= Paradas) |
| Import com 2 paradas iguais 08:00 e 13:00 | 1 gravada | 2 gravadas |
| Produção do período com madrugada e domingo "sem produção" | 1.000 | 7.000 |
| Reimportação só do T1 de um dia com T1+T2 | 410.000, sem aviso | 410.000, prévia avisa "T2 sai deste dia" |
| Q com scrap não informado | 100% | ausente |
| OEE com desconto de 600 min num turno de 510 | −277,78%, sem erro | erro, sem valor negativo |
| Item criado após conferência falha | 2 cópias | 1 |

## Controles do roteiro (seção 6)

- Qualidade consolidada 90/100 + 400/500 = 490/600 = **81,67%**: aprovado em turno, dia, período, porMes, Portal e Excel. Nenhuma média simples de taxas.
- Paradas sobrepostas 10:00–10:20 e 10:10–10:30: o OEE usa a união (30 min), entre categorias e máquinas. Pareto, Excel e Portal mostram minutos por evento (40), por desenho.
- Fuso: data e turno sugerido seguem Brasília com relógio em UTC, inclusive 29/02/2028.

## Decisões pendentes do responsável (sem alteração de código)

Regra mantida em todos. Cada item muda número publicado ou critério.

| ID | Exemplo | Opções e impacto |
|---|---|---|
| OEE-02 | Hoje 07:00, só 06–07 lançada a 80%; 16 horas em branco. OEE do dia 4,71%; mês 54,9% (dias anteriores 80%) | (a) manter: hora em branco conta capacidade; (b) só horas lançadas ou já decorridas; (c) porMes/Portal ignoram o dia aberto com horas faltando |
| OEE-07 | Dia criado sem nenhum intervalo lançado: Portal 80%, telas da Produção 53,3% | alinhar as telas à regra escrita (FUNCIONALIDADES: "quem consolida ignora o dia") muda o número da Produção |
| OEE-05 | Dia importado com T1 400.000 + T2 380.000; reimportar planilha só com T1 410.000: o dia fica com 410.000 (T2 sai). Desde a 3.2.126 a prévia avisa | (a) manter: o RELATÓRIO é o dia inteiro, turno ausente = sem produção (regra atual, testada em `tsqdcp`); (b) turno ausente fica como estava (protege importação parcial, mas mantém turno apagado de propósito) |
| OEE-03b | Madrugada de 30/11 → 01/12 com 01/12 "sem produção": depois da correção OEE-03 a madrugada fica inteira em 30/11 (novembro) | manter (dia sem produção não recebe produção) ou abrir o dia seguinte só para a madrugada |
| OEE-04 | Madrugada de 30/11 → 01/12: Plano do mês conta 7.000 em nov; porMes conta 1.000 | contar o Plano pela data do turno (hoje) ou pelo corte de 00:00 (TUR-07) |
| OEE-01b | Dia com T1 sem scrap e T2 com scrap: Q = 490/590 (T1 entra como 0) | Q só dos turnos informados ou marcar "parcial" |
| OEE-06b | Linha do RELATÓRIO sem OEE meta grava meta 0 | segmento sem meta fora da meta do dia |
| MOT-06 | Out e nov com MUV −64 cada, meta só em nov: "dentro (−R$ 1.128)" | comparar só meses com meta, ou não mostrar semáforo com cobertura parcial |
| MOT-07 | Componente cT 100 / cR 130 e entrega cT −1000 / cR −1005: painel 30, exports e fechamento 25 | aplicar o critério do W-10 também a exports e fechamento (muda fórmula) |
| MOT-11 | EQ03 parado 08–09 e LINHA 08:30–09:30: MTBF 22,0 h; com união 22,5 h | estender a união do P-01 entre LINHA e equipamento (muda fórmula) |

## Riscos residuais

| ID | Prior. | Risco | Mitigação atual |
|---|---|---|---|
| PER-02 | P1 | Gravação de outra estação que cai entre a releitura final e a escrita (janela inclui backup e limpeza do registro) é perdida sem aviso em Waste, Administração, Produção, Cadastro, Ordens e Gel | Paradas, Equipamentos, Iniciativas e Linha 360° recuperam em 24 h (R-01). Correção exige mudar a ordem backup → releitura → escrita e tirar a limpeza do caminho (contrato 9 hoje manda aguardar o registro). Sem servidor, só reduz a janela |
| PER-03 | P1 | Waste, Administração e Produção identificam versão só pelo número; duas gravações com a mesma rev não são percebidas | Acrescentar `revId`/`saveId` na comparação (campo aditivo nas bases). Precisa de aval |
| PER-04b | P3 | Produção: a gravação confirmada sem releitura é reconhecida pelo `saveId` ou por versão maior; com 3 estações gravando na mesma janela, uma versão maior de outra estação pode ser tomada como a nossa | a operação só sai da fila se a base nova já é posterior à nossa escrita; risco só no caso de falha de releitura + 2 outras gravações no mesmo segundo |
| PER-06/07/08 | P2 | Restaurar no Waste/Administração apaga auditoria posterior; nome de backup com precisão de minuto; edição concorrente no Paradas troca o registro inteiro | — |
| UI-01 | P2 | 1ª abertura de módulo: 0,5–0,9 s em CPU normal; **2,6–3,0 s** com CPU 4× mais lenta (Produção, Waste, Gel). 60–70% é o navegador compilando o módulo (1–2,8 MB) | pré-carregar módulos ocultos quando o navegador está ocioso; carregar SheetJS/jsPDF do Gel só na exportação |
| UI-07 | P3 | Permissões por botão desabilitado; Equipamentos, Gel e Waste sem checagem na função | o próprio código declara "identifica, não é cofre" |
| MOT-12/13/14 | P3 | Gel: ausência vira zero em parte do export; pendência de ação não vence sem nova gravação; código morto | — |
| OEE-10/11/12, UI-02..06, UI-08/09 | P3–P4 | vigência de meta já usada pode ser corrigida; meta do recorte some com um dia sem lançamento; telas sem indicador de carregamento, foco em modal, menu abaixo da dobra a 1366×768 | backlog |

Tempos de abertura (demonstração, 3 execuções, mediana em ms; CPU normal → CPU 4× lenta): Produção 654 → 2.611; Waste 883 → 2.986; Gel 793 → 2.581; Paradas 552 → 1.921; Linha 360° 595 → 1.765; Administração 553 → 1.893. Segunda abertura: 71–403 ms (normal).

## O que foi inspecionado, simulado e executado

- **Executado** em Chromium (Playwright 1.63, Linux) com `?demo=1` e OPFS: todos os 16 cenários corrigidos e o aviso da OEE-05, as 69 suítes, 126 unitários, varredura de 70 abas em 4 resoluções, injeção de XSS em todos os campos de texto da demonstração (0 execuções), 9 módulos por `file://`.
- **Simulado:** segunda estação (escrita no arquivo no ponto exato da janela), rede instável (falha de leitura forçada).
- **Só inspecionado:** nomes de arquivo e células de planilha importados (XSS), app do celular (auditado em 19/12 e corrigido no #339).
- **Não executado:** pasta SMB real, duas estações físicas, Edge/Chrome corporativo, Outlook, celular físico.

## Verificação final

Commit verificado: ver tabela (`c8d1077` para a regressão; `68af6a6` só ajusta a comparação do `prod-numeros`).

| Verificação | Resultado |
|---|---|
| `npm run build` | aprovado |
| `node testes/tudo.js` (2 partes) | **69/69** (1ª rodada final pegou `tsqdcp` × OEE-05; OEE-05 voltou à regra atual e passou) |
| `npm run test:unit` | **126/126** |
| `npm run test:reprodutibilidade` | aprovado; `Plataforma.html` sem diferença após os testes |
| `npm run test:plataforma` | **aprovado**: testes `.test.mjs`, contrato/abas/pasta/integração/permissões/conta, tlogin/tpermissoes/tsqdcp_layout e os 282 testes de navegador (a rodada parou em `prod-numeros`, ajustado em `68af6a6`; o restante rodou um a um no mesmo commit, 0 falhas) |
| `prod-numeros` (números da Produção × referência congelada) | iguais; só os marcadores em memória `scrapAny`/`scrapAusente` saem da comparação |
| `consultoria-qa.cjs` | 12/12 no final; cada caso falha na 3.2.125 |
| Instabilidade observada | `linha-pontos` (arrasto) falhou 1× sob carga e passou 2× em seguida |

Revisão independente (outro modelo, sem acesso ao raciocínio do desenvolvimento):

| Item | Veredito | Tratamento |
|---|---|---|
| MOT-01, MOT-04, MOT-05, MOT-08, MOT-10, OEE-01, OEE-03, OEE-06, OEE-08, OEE-09, PER-05, LIN-01 | aprovado | — |
| OEE-05 | aprovado | a regressão completa mostrou a regra atual codificada em `tsqdcp`: voltou à regra, só aviso na prévia (`c8d1077`) |
| MOT-02 | **devolvido**: Linha 360° e `porOrdem` ainda somavam tudo | corrigido em `0afd089`, com caso de teste |
| MOT-03 | ressalva: linha reenviada idêntica viraria duas | mesma linha (início + registro) mantém um id; caso de teste |
| PER-01 | ressalva: esquecer só operações desta pasta | filtrado por `_pasta` |
| PER-04 | ressalva: pendência ao trocar de pasta; 3 estações | zerada em `connect()`; 3 estações em risco residual (PER-04b) |
| MOT-01 | ressalva: clique no mês divergia do export | clique usa até hoje |
| OEE-03 | ressalva: madrugada fica no mês anterior se o dia seguinte é sem produção | documentado (OEE-03b) |

## Parecer final

**Aprovado com ressalvas para merge** na `main`, depois de o responsável ler a tabela de decisões pendentes. Motivos:

- 16 defeitos confirmados e corrigidos com teste; regressão completa verde; números da Produção no cenário de referência idênticos.
- Nenhuma mudança de formato de base, de fórmula autorizada, de layout ou de distribuição.
- Ressalvas: PER-02/PER-03 continuam (concorrência entre estações); 10 itens de regra aguardam decisão.

**Liberação em produção:** só depois do roteiro mínimo abaixo numa pasta de rede real, com duas estações.

## Como reverter

- Código: `git revert <commit>` de cada ID na tabela acima, do mais novo ao mais antigo (`68af6a6`, `c8d1077`, `b94943c`, `0afd089`, `26e7439`, `a11f050`, `b1296f9`, `839e25f`, `057885d`), seguido de `npm run build`.
- Dados: reverter commit **não** desfaz dado gravado. O que a 3.2.126 grava diferente:
  - Paradas: eventos importados repetidos ganham id com `-2`; uma restauração passa a guardar a auditoria atual.
  - Produção: nenhum campo novo é gravado na base (`scrapAusente` e `scrapAny` só existem em memória).
  - Iniciativas: ações importadas passam a ter `responsavelId` quando a pessoa é única.
  - Para voltar um dado, use o backup diário em `00. Backups/<módulo>/` do dia anterior.

## Roteiro mínimo de homologação (ambiente corporativo)

| # | Passo | Esperado | Reprova se |
|---|---|---|---|
| 1 | Abrir Plataforma.html 3.2.126 da pasta de rede em Chrome/Edge | rodapé "Plataforma 3.2.126"; Novidades com a entrada nova | erro ao abrir ou versão antiga |
| 2 | Paradas › importar um Forms sem coluna ID com 2 linhas iguais em horários diferentes | prévia e gravação com 2 eventos | grava 1 |
| 3 | Paradas › Configuração › Backups: criar backup, alterar algo, restaurar, fechar e reabrir | base igual ao backup | a alteração volta |
| 4 | Produção › importar RELATÓRIO de um dia com T1 e T2; reimportar só T1 | prévia avisa que T2 sai do dia (regra atual; decidir OEE-05) | prévia sem aviso |
| 5 | Produção › turno com produção e scrap em branco | Q e scrap em branco no painel e na Visão da linha | Q 100% ou scrap 0 |
| 6 | Visão da linha › minutos de parada do mês = "Parada no mês" do Paradas | mesmos números | diferença |
| 7 | Duas estações: A e B abrem o Waste; A grava, B grava logo depois, ambas reabrem | as duas alterações presentes | uma some (PER-02/03: risco conhecido; registrar frequência) |

---

# Rodada 2 · repositório inteiro, app Linha do celular e navegação (20/12/2026)

Pedido do cliente: auditar todo o repositório, inclusive o app Linha do celular, ícones nas páginas, transição e posição da janela ao trocar de página. Plataforma 3.2.126 → **3.2.127**. Base da rodada: `ee86096`.

## Como foi feito (rodada 2)

| Frente | Quem | Modelo |
|---|---|---|
| App Linha do celular (5 módulos, receptor v5), Pixel 7 e iPhone 13 emulados | subagente | mais forte |
| Navegação, ícones, transição, posição da janela (75 páginas e abas, 4 tamanhos, CPU 4× lenta) | subagente | mais forte |
| Linha 360° (planta, fotos, Formulários, CIL, Modelos), Linha do tempo, ferramentas, Administração, Projetos | subagente | mais forte |
| Scripts, CI, testes, receptor, documentação | subagente | econômico |
| Correções | agente principal | mais forte |
| Testes de regressão da rodada | subagente | econômico |
| Revisão independente | subagente | outro modelo |

A sessão foi interrompida uma vez pelo limite de uso; as auditorias em andamento foram retomadas de onde pararam, sem repetir trabalho.

## Achados corrigidos (rodada 2)

| ID | Prior. | Módulo | Defeito (antes) | Correção | Commit |
|---|---|---|---|---|---|
| CEL-01 | P1 | Celular › Manutenção | `Gestao/mapa.json` do Drive gravado sem limpeza; `style="left:${p.x}%"` sem escape: marcação injetada executava | mesma limpeza do QR (x/y números 0–100); style numérico | `26dbb21` |
| CEL-02 | P1 | Celular › envio ao Drive | lista local ilegível virava lista vazia e mandava "apagado" ao receptor (arquivo ia ao lixo) | lista ilegível não gera apagar | `26dbb21` |
| CEL-03 | P2 | Celular e Produção | scrap "Por máquina" sem valor = 0 (Q 100%); zero digitado não ia no pacote | sem valor = não informado; zero digitado vai | `26dbb21` |
| L36-01 | P2 | Linha 360° › Checklists | 02:30 gravava T1 do dia seguinte (hora do navegador, texto) | turno e dia pela hora da planta e início do turno | `2c622e8` |
| L36-02 | P2 | Linha 360° › Modelos (MOD-01) | proposta com categoria nova + pergunta nela: pergunta recusada e não reenviável | aceita; categorias gravadas antes | `2c622e8` |
| L36-03 | P2 | Linha 360° › Plano do dia (CIL-03) | marcar Feito numa obrigatória tirava ela e punha outras 4 | obrigatória feita continua; lista estável no dia | `2c622e8` |
| TLV-02 | P3 | Produção › Linha do tempo | tag de máquina fora do cadastro parava a linha (40 min) | ignorada, com aviso | `2c622e8` |
| FER-01 | P2 | Saúde dos dados › Verificar pasta | base com formato 1 (Produção exige 2) ou 99 dava "OK" | confere versão esperada por base | `6bd79e4` |
| FER-02 | P3 | Verificar pasta | Ordens sem versão "OK"; backups das Ordens não conferidos | Ordens conferidas | `6bd79e4` |
| FER-03 | P2 | Verificar pasta | pasta de backup só com o registro da falha dava "OK" | só `.json` conta como backup | `6bd79e4` |
| FER-04 | P2 | Comparar importação | nomes fora da tabela e células `*` iam sem troca para o texto de colar fora; conferência verde | nomes trocados; conferência acusa o que sobrou, sem acusar linha Ordem e descrição mantida (ressalva da revisão) | `6bd79e4`, `25cfd7d` |
| ADM-01 | P2 | Reunião diária → Iniciativas | ação sem ID do responsável (fora de "Minhas") | grava e publica o ID (contrato 8) | `6bd79e4` |
| NAV-01 | P2 | Casca | página nova abria na rolagem da anterior (ex.: Paradas em 841 px) | página nova no topo | `6bd79e4` |
| NAV-03 | P2 | Casca | "Explorar dados" trocava a aba e deixava a janela no fim; pulo 0,7 s depois | o `scrollTo(0,0)` do módulo agora sobe a janela da casca até a barra de abas (1ª versão devolvida na revisão: saltava no zoom da Linha do tempo) | `6bd79e4`, `25cfd7d` |
| NAV-05 | P2 | Produção, Paradas | link com aba inexistente: "Erro ao montar a tela" / tela em branco | mantém a aba atual | `6bd79e4` |
| REP-03 | P2 | Testes | `app-cel-vigencia` comparava um valor com ele mesmo | asserção real | `ee86096` |
| REP-04 | P2 | CI | `test:celular` nunca rodava no CI | incluído no `test:plataforma` | `ee86096` |
| DOC-01/02, REP-12, REP-16, DOC-06, PRJ-01 | P2–P4 | Docs | licença do jsQR ausente, mapa de blocos incompleto, versões e contagens erradas, comentário que manda recriar gerador proibido | corrigidos | `ee86096`, `6bd79e4` |

Pergunta do cliente sobre a navegação: a causa é que só a janela da plataforma rola (o quadro de cada módulo cresce com o conteúdo) e ela nunca voltava ao topo nem acompanhava a troca de aba feita pelo módulo. Transição: segunda visita a um módulo em 8–24 ms, sem tela branca e sem dupla barra de rolagem. App do celular: troca de módulo em 36–303 ms (CPU 4× lenta), Voltar restaura a rolagem.

## Decisões pendentes da rodada 2 (regra mantida)

| ID | Exemplo | Opções |
|---|---|---|
| ~~TLV-01~~ decidido 21/12 | Às 10:00, "% de produção útil" 68,7% conta 780 min ainda não decorridos como Produzindo; dia sem registro mostra 100% | (a) futuro fora do denominador; (b) dia sem registro sem número; ou manter o "estado padrão" documentado |
| ~~CIL-obs~~ decidido 21/12 | Atividade-alvo não feita hoje não ganha marca amanhã (só vira "atrasada" no período seguinte); autoclave reprovada não gera pendência (só vencida) | manter (desenho do CIL-03/CIL-01) ou criar o selo/pendência |
| ~~REP-09/11~~ decidido 21/12; REP-10 segue | Qualquer celular com o QR pode sobrescrever `Gestao/modelos.json`; texto "último vence"; token de leitura na página pública (decisão A5) | segundo token só da plataforma; recusar `modelos.json` sem `item`; entregar a leitura só pelo QR privado |

## Riscos residuais e backlog da rodada 2

| ID | Prior. | Assunto |
|---|---|---|
| NAV-02, NAV-04 | P3 | Voltar/Avançar não restaura a posição de cada página; Gel e Waste não informam a aba atual (destaque e endereço não acompanham) |
| NAV-06..10 | P3 | 1ª abertura sem indicador; barra de abas chega tarde (CLS 0,03–0,08); CLS 0,49 em Iniciativas; texto invisível enquanto a fonte da marca carrega; Produção mostra "Hoje" e troca para "Mês" |
| NAV-11..14 | P3–P4 | título da aba do navegador fixo; foco perdido após cartão; barra de abas não fixa; `#/oee?tab=equip` não corrige o endereço |
| ICO-01..07 | P3–P4 | 4 conjuntos de ícones; Exportar com 4 desenhos, Imprimir com 4; botões sem ícone; Backup = Conectar pasta; Produção = Linha 360° no menu; símbolos trocados tarde (pisca no Gel); `Logo.png` 404 oculto |
| CEL-04..10 | P3 | transmissão aceita dado malformado; app não confere relógio/fuso do aparelho; Indicadores sem data do pacote; teclado cobre campos; Voltar do Android fecha o app com folha aberta; ícones com significados trocados (⌂ ⚙ ⇄); Operação não pede armazenamento persistente |
| CEL-11..15 | P4 | datas em UTC cortado; splash escuro; textos a 320 px; tema separado; receptor diz "token" sem PASTA_ID |
| REP-01, REP-02, REP-05..08, REP-13..15, REP-17 | P2–P4 | CI sem lint/lint:regras/auditar:docs (lint com 82 erros de estilo); 12 suítes quase sem asserção; `t18b` órfã; scripts de auditoria com caminho fixo; publicação do app sem depender dos testes; runner para na 1ª falha |
| DOC-03..05, DOC-07 | P3–P4 | comandos e versões citados à mão em vários .md; AGENTS.md sem Gestão e Checklist |

## Revisão independente (rodada 2)

Outro modelo, sem acesso às decisões do agente principal. Rodou build, `test:unit` (126/126) e as suítes ligadas.

| Item | Veredito | Tratamento |
|---|---|---|
| L36-01/02/03, TLV-02, CEL-01/02/03, FER-01/02/03, ADM-01, NAV-01, NAV-05, PRJ-01 | aprovado | — |
| NAV-03 | **devolvido**: `timeline.cjs` falhava; clicar no zoom da Linha do tempo levava a janela de 789 para 161 px | causa: a aba informada pelo módulo chega com atraso e o efeito confundia atraso com troca. Troca: o sinal passou a ser o `scrollTo(0,0)` do próprio módulo (comum/interface). `timeline.cjs` passa; caso novo no teste falha em `6bd79e4` e passa agora |
| FER-04 | ressalva: "Ordem 1000 Tubo Vacutainer" e "Denominação: Tubo Vacutainer" acusados como nome sobrando | conferência ignora as linhas que a troca mantém de propósito; caso novo no teste |
| Ressalvas menores | turno escolhido à mão usa a data do navegador (L36-01); pacote antigo com scrap "por máquina" vazio vira "não informado" (CEL-03) | registradas; comportamento esperado |

Contrato 7: nenhuma correção muda fórmula, turnos ou classificação de paradas (confirmado pelo revisor).

## Testes da rodada 2

`testes/plataforma/consultoria-qa-r2.cjs` (no `test:plataforma`): 13 casos, todos falham em `ee86096` e passam na versão corrigida; os 2 casos da revisão falham em `6bd79e4` e passam agora.

## Anexos e atendimentos da manutenção (pedido em 20/12/2026, durante a rodada 2)

Auditados: atendimento no celular › Manutenção (fotos, marcas, PDF, PNG, impressão, envio ao Drive), chegada na plataforma (Equipamentos/OS), Gestão; evidências das Iniciativas; fotos da Linha 360°; Formulários A4. PDFs e imagens reais gerados com dados fictícios (texto de 2 000 caracteres, 12 fotos, foto 4000×3000 com EXIF 6, PNG transparente, HEIC, `<script>`).

Achado central: a plataforma não tem relatório próprio de OS/atendimento; o documento do atendimento é o PDF do celular, e a única cópia das fotos fora do aparelho é esse PDF no Drive.

### Corrigidos

| ID | Prior. | Defeito (antes) | Correção | Commit |
|---|---|---|---|---|
| ANX-01 | **P1** | atendimento recebido de colega chega sem as fotos; o PDF automático do celular que recebeu saía com o mesmo nome e pasta e o receptor trocava o PDF original (3 fotos, 48 KB) por um sem fotos (6,6 KB) | PDF de atendimento com foto ausente neste aparelho não é gerado no automático nem enviado ao Drive no manual (aviso na tela) | `fcaa9f8` |
| ANX-02 | P2 | PNG do relatório ("WhatsApp · imagens + texto", "Salvar PNG") saía sem as marcas da foto | PNG usa a foto com marcas, como o PDF | `fcaa9f8` |
| ANX-03 | P2 | símbolo fora da fonte do PDF virava outro: `Ω`→`©`, `≥`→`"e`, `→`→`!’`, emoji → lixo | troca por equivalente (`ohm`, `>=`, `->`, `OK`), emoji sai, resto `?`; vale para atendimento e Rotina | `fcaa9f8` |
| ANX-04 | P2 | foto ausente saía como quadro vazio com legenda, sem aviso | quadro com "Foto não encontrada neste celular" no PDF e no PNG | `fcaa9f8` |

### Backlog (não corrigido)

| ID | Prior. | Assunto |
|---|---|---|
| ~~ANX-05~~ feito 21/12 | P3 | OS nova vinda do celular não mostra que houve fotos; apontamento diz "(no PDF)" sem nome nem pasta |
| ANX-06 | P3 | editar equipamento, data ou OS muda o nome do PDF e o antigo fica no Drive; PDF de vários atendimentos vai para pasta do técnico sem o ID (contrato 8) |
| ANX-07 | P3 | palavra longa sem espaço corta texto e fotos na prévia/impressão (4 de 12 fotos); fotos recortadas a 96 px; quebras de linha somem |
| ANX-08 | P3 | PNG transparente fica com fundo preto (Formulários A4 já pintam de branco) |
| ~~ANX-09~~ feito 21/12 (PDF da Manutenção) | P3 | três modelos de relatório; PDF da Manutenção sem marca nem "Gerado em"; duração "135 min" na ficha e "2h15" no resumo. Assinatura/aceite da produção: decisão do responsável |
| ANX-10 | P3 | evidência e comentário das Iniciativas gravam só o nome, sem ID (contrato 8); retirar evidência anexada por engano: decisão do responsável |
| ANX-11..15 | P4 | "Fotos (n)" sozinho no fim da página; "-30 min" com fim antes do início; nome "OS-OS-…" e OS cortada do nome com equipamento longo; aviso de HEIC sem nome do arquivo; LEIAME com nome de PDF consolidado antigo |

Revisão independente dos anexos (outro modelo): ANX-02 e ANX-04 aprovados. ANX-01 com ressalva tratada: a 1ª versão marcava o atendimento como "feito" ao pular, e a foto que chegasse depois não era mais enviada; agora só pula e envia na varredura seguinte (caso novo no teste, falha na 1ª versão). ANX-03 com ressalvas menores tratadas: texto normalizado (acento decomposto), Ω e µ nas duas grafias, hífen não separável e espaço invisível.

O que está bom: orientação EXIF, redução e peso (12 fotos = PDF A4 de 170 KB), proporção sem distorção, recusa de arquivo ruim, `<script>` escapado em todos os documentos, duração atravessando a madrugada, "—" para campo vazio (contrato 1), Formulários A4 (marca, página, "Emitido em").

Não testado: Drive e receptor reais (envio simulado), compressão do WhatsApp no PNG alto, HEIC no Safari/iOS, impressora real.

## Verificação final da rodada 2

| Verificação | Versão | Resultado |
|---|---|---|
| `npm run build` | `efd66b0` | aprovado |
| `testes/tudo.js` (69 suítes) | `a02e12b`* | 69/69 |
| `npm run test:unit` | `efd66b0` | 126/126 |
| `npm run test:reprodutibilidade` | `efd66b0` | aprovado |
| `test:plataforma` completo (295 testes de navegador, inclusive `consultoria-qa`, `consultoria-qa-r2`, `consultoria-qa-anexos`) | `efd66b0` | 295/295, 0 falha |
| `test:celular` e suítes da Manutenção (fotos, marcas, PNG, PDF, Drive, Gestão) | `efd66b0` | aprovadas |

\* depois de `a02e12b` só mudaram o bloco `celular/manutencao`, a lista de Novidades e testes; as suítes do celular foram rodadas de novo.

## Como desfazer (rodada 2)

Cada correção está num commit: `ee86096` (testes, CI, docs), `2c622e8` (Linha 360°, Linha do tempo), `26dbb21` (celular), `6bd79e4` (ferramentas, Reunião diária, navegação, 3.2.127), `25cfd7d` (testes e retorno da revisão), `fcaa9f8` e `efd66b0` (anexos). `git revert <commit>` e `npm run atualizar:metadados`.

## Homologação mínima da rodada 2 (celular e navegação)

1. Celular A (técnico): atendimento com 2 fotos e uma seta marcada; conferir no Drive o PDF com as fotos e a seta; "WhatsApp · imagens + texto" com a seta.
2. Transmitir o atendimento ao celular B; abrir a Manutenção no B e esperar 1 min: o PDF do Drive continua com as fotos; no B o PDF mostra "Foto não encontrada neste celular".
3. Sintoma com "≥ 5 mm/s → Ω": no PDF sai ">= 5 mm/s -> ohm".
4. Plataforma: rolar até o fim da Visão geral da Produção, clicar "Paradas" em Explorar dados: barra de abas visível. Abrir a Linha do tempo, rolar até o gráfico e clicar no zoom: a janela não se move. Trocar de página pelo menu: nova página no topo.
5. Linha 360° às 02:30: marcar Feito num checklist do 3º turno e conferir dia e turno gravados.

## Decisões do responsável (21/12/2026) · implementadas na 3.2.128

| Item | Decisão | O que mudou | Teste (falha antes, passa depois) | Commit |
|---|---|---|---|---|
| TLV-01 | Tirar o futuro | Linha do tempo: minutos ainda não decorridos saem do cálculo e aparecem como "ainda não decorrido". Dia ou turno sem nenhum registro mostra "—". | `timeline-futuro.cjs`, `timeline.cjs`, `ttimeline` | `4c8b2f4`, `c0d97b8` |
| CIL | Selo amanhã + pendência na reprovada | Atividade-alvo não feita ganha o selo "ficou de ontem" no dia útil seguinte. Autoclave reprovada vira pendência sev 2 ("Limpeza e organização · Autoclave reprovada (ciclo X, dd/mm)"). | `limpeza-selo-reprovada.cjs` | `4c8b2f4` |
| ANX-09 | Marca, "Gerado em" e aceite | PDF da Manutenção: sobretítulo "LINHA VACUTAINER · MANUTENÇÃO", rodapé "Gerado em", duração num formato só (2h15), "—" quando o fim é antes do início, bloco "Aceite do atendimento" (técnico e produção). O PNG ganha sobretítulo e "Gerado em". | `man-pdf-aceite.cjs` | `4c8b2f4`, `c0d97b8` |
| ANX-05 | Fotos na OS | OS vinda do celular mostra "N foto(s) · PDF <arquivo> em Técnicos/<ID> <nome>". OS nova já nasce com o apontamento inicial. O atendimento rápido não leva PDF. | `os-fotos-pdf.cjs`, `man-fotos.cjs` | `4c8b2f4`, `c0d97b8` |
| REP-09/11 | Token só da plataforma | A plataforma assina o pacote oficial de modelos com a "Chave dos modelos" (Administração › Parâmetros). O celular só repassa a assinatura. O receptor v6 com `MODELOS_CHAVE` recusa `Gestao/modelos.json` falso, adulterado ou mais antigo. | `modelos-assinatura.cjs` (S1–S6), `receptor-drive.test` (27) | `f3e4d5c`, `1dcebb7` |

Contrato 7: nenhuma fórmula de OEE, turno ou classificação de parada mudou. A Linha do tempo mudou só o denominador do "% de produção útil", e isso foi decisão do responsável.

### Revisão independente (outro modelo)

| Frente | Veredito | Tratamento |
|---|---|---|
| CIL, ANX-09 | aprovado | — |
| TLV-01 | ressalva: no modo Dia e com resumo do turno, o dia contava como "sem registro" | `temRegistro` passou a olhar a quantidade do dia e o resumo dos segmentos (caso novo em `timeline-futuro`) |
| ANX-05 | ressalva: o campo `arq` contava como mudança na revisão da OS; o atendimento rápido recebia nome de PDF | `arq` saiu da comparação; o rápido ficou sem `arq` (casos novos em `os-fotos-pdf` e `man-pdf-aceite`) |
| Receptor v6 | ressalva com 2 furos médios, sem bypass da regra principal | **A:** uma chave `__proto__` ficava fora do texto assinado e o pacote era aceito. Agora o texto é montado direto das chaves lidas. **B:** um `modelos.json` antigo ou forjado com rev 999999 travava a plataforma. Agora só se compara com um publicado que também confere. Também: o conteúdo precisa ser texto, chave com menos de 16 caracteres é recusada no receptor, a chave não volta para a tela (Gerar chave, vazio = manter, remover), e o LEIAME ganhou a ordem de implantação. 3 casos novos no receptor (falham antes) e S2 ampliado. |

### Implantação do receptor v6 (passo do responsável, nesta ordem)

1. Atualize o Linha.html do celular ADM (Administração › Gerar Linha.html). O rodapé deve mostrar "Linha no celular 2.41.0".
2. Administração › Parâmetros › Chave dos modelos › **Gerar chave**. Copie o valor e salve. Depois de salva, a chave não aparece mais.
3. Linha 360° › Enviar modelos ao celular. Confira "Assinado". O ADM recebe e publica.
4. Apps Script: cole `CELULAR/receptor-drive.gs` (v6), crie uma Nova versão da mesma implantação (o link não muda) e crie a propriedade `MODELOS_CHAVE` com o mesmo valor. "Testar conexão" deve mostrar "Receptor v6".
5. Para trocar a chave: troque nos dois lugares e reenvie. Se uma base nova tiver rev menor que a publicada: apague `Gestao/modelos.json` no Drive e publique de novo.

Até o passo 4, nada é bloqueado: sem `MODELOS_CHAVE`, o receptor v6 se comporta como a v5.

### Riscos residuais das decisões

| Risco | Prior. | Observação |
|---|---|---|
| Chave legível no `vacutainer-cadastros.json`, nos backups do cadastro e no armazenamento do navegador | P3 | Quem abre a pasta da plataforma lê a chave. Está nos Limites do LEIAME. |
| O receptor confere a origem, não a aprovação | P3 | Qualquer usuário com acesso à Linha 360° gera o pacote assinado. Um pacote antigo assinado só é barrado se a rev for menor. |
| HMAC não testado no Apps Script real | P2 | A canonização foi conferida em Node e no Chromium (acentos, emoji, U+2028, números). No Apps Script, só a função `computeHmacSha256Signature` foi simulada. Conferir no passo 4 da homologação. |
| Celular ADM com o Linha anterior e receptor com chave | P3 | Repete o erro a cada Atualizar. Por isso o passo 1 vem antes. |
| Fuso do navegador diferente do da planta | P3 (backlog, anterior às decisões) | A data inicial da Linha do tempo pode cair no dia seguinte (`S.date = App.sel.date \|\| U.today()`). |
| `scrap-lado.cjs` intermitente no CI | observar | Uma vez, em `6aa6b9c`, falhou com "element is outside of the viewport" ao clicar em `#scOk`. Passou 3 de 3 vezes no local e na única nova execução permitida. Causa não achada. Se repetir, investigar a rolagem do diálogo. |
| `meu-espaco-f5.cjs` intermitente no CI | observar | Uma vez, em `1dcebb7`, esperou 30 s por `#pjDec` (ficha do projeto nas Iniciativas) e falhou. O commit não mexe em Iniciativas. Aqui passou 12 de 12 vezes, com 6 execuções em paralelo. O próprio teste já trata uma corrida conhecida da primeira montagem (a página volta para Ações). Se repetir, investigar essa corrida em motor/inic. |
| Duração do job `plataforma` no CI | P3 | Com os testes novos, a bateria passou de 45 min: em `b7800b1` e `e98662f` o job foi cancelado pelo limite, com todos os testes aprovados até o último (`modelos-assinatura`). Limite subiu para 60 min. A solução de fundo é dividir o job em fatias (REP-17: o runner também para na 1ª falha). |

### Verificação final (3.2.128, `1dcebb7`)

| Verificação | Resultado |
|---|---|
| `npm run build` | aprovado |
| `testes/tudo.js` | 69/69 |
| `npm run test:unit` | 137/137 |
| `npm run test:reprodutibilidade` | aprovado |
| `test:plataforma` completo (300 testes de navegador, inclusive os 5 novos) | 299/300. A falha foi `gestao-andamento`, que dependia da hora: à 01:31, o atendimento de "2 h atrás" caía em ontem. Ela também falha em `fb7c784`. O teste ganhou relógio fixo e passa (`b2b0a9e`). |
| `test:celular`, `receptor-drive.test` (27), suítes de modelos e Gestão | aprovadas |

Observação (P3, a verificar com o responsável): um atendimento aberto às 23:31 e ainda em andamento à 01:31 não aparece na aba Equipe "de hoje" do celular ADM, só no dia anterior. A regra de dia e madrugada não foi mudada (contrato 7).

### Homologação mínima das decisões

1. Linha do tempo às 10:00 de hoje: o "% de produção útil" usa só os minutos até agora, e o resto aparece como "ainda não decorrido". Um dia sem registro mostra "—".
2. Limpeza: deixe uma atividade-alvo sem fazer hoje. Amanhã ela aparece com o selo "ficou de ontem". Registre uma autoclave reprovada e confira a pendência sev 2 na Visão da linha.
3. Celular › Manutenção: atendimento com 2 fotos. O PDF traz "LINHA VACUTAINER · MANUTENÇÃO", "Gerado em", a duração em "2h15" e o bloco de aceite.
4. Plataforma › Equipamentos: a OS do atendimento mostra "2 foto(s) · PDF … em Técnicos/<ID> <nome>".
5. Receptor v6: siga a implantação acima. Depois, de um celular com o QR, tente publicar um `modelos.json` editado à mão: o Drive recusa e o oficial fica.

### Como desfazer (decisões)

`git revert 1dcebb7 f3e4d5c` (receptor), `git revert c0d97b8 4c8b2f4` (demais decisões), depois `npm run atualizar:metadados`. No Apps Script, volte à implantação anterior (v5) ou apague `MODELOS_CHAVE`.

# Rodada 3 · celular, motores, navegação, CI e Linha 2.42.0 (21/12/2026)

Escopo: 3.2.128 (`442450c`) → 3.2.129, Linha 2.41.0 → 2.42.0. Cinco frentes em paralelo, cada uma num worktree próprio, integradas bloco a bloco (os blocos de cada frente não se cruzam). Cada correção tem caso de teste que falha na versão anterior e passa na nova.

## Achados corrigidos (rodada 3)

| Frente | Itens | Commit |
|---|---|---|
| CI e repositório | `test:plataforma` em 4 fatias paralelas (de mais de 45 para cerca de 13 min), sem parar na 1ª falha; `lint:regras` e `auditar:docs` no CI (REP-01, REP-15, REP-17). Portão de build antes de publicar o Linha (REP-07). Scripts sem caminho fixo (REP-06, REP-08, REP-13). Sonda sem asserção marcada (REP-02, REP-05). Docs (DOC-03..05, DOC-07) | `6c9b8d8`..`b9e2fac` |
| Receptor | Falta de PASTA_ID responde `config`, não `token` (CEL-15) | `bb6076d` |
| Motores | Iniciativas guardam o ID de quem comenta, anexa e marca etapa (ANX-10). Produção abre no dia da planta com o computador noutro fuso (TLV-03). Cópia "antes de restaurar" não é sobrescrita (PER-07). Parada excluída noutra estação não volta (PER-08, parte) | `8b3ab1c`..`420ece4` |
| Teste da Linha do tempo | Falhava no CI: media o gráfico antes de a casca terminar de ajustar a altura. Agora mede estável e espera a dica | `1e4ce00` |
| Celular | Transmissão recusa pacote de colega fora do formato (CEL-04); aviso de relógio atrasado (CEL-05); idade dos dados nos Indicadores (CEL-06); campo não fica atrás da barra (CEL-07); Voltar do Android fecha folha e câmera (CEL-08); ícones com um sentido só (CEL-09); armazenamento persistente (CEL-10); datas locais (CEL-11); textos sem corte (CEL-13); tema único (CEL-14); PDF e PNG da Manutenção (ANX-06 parte, 07, 08, 11, 13, 14, 15); Equipe mostra atendimento de ontem em andamento | `ac106bb` |
| Página do Linha | Abre sem clarão escuro e com os 4 ícones no pré-cache (CEL-12) | `fff4bce` |
| Navegação e ícones | Voltar/Avançar devolvem a posição de cada página (NAV-02); destaque e endereço seguem os atalhos do Gel e do Waste (NAV-04); 1ª abertura já no período, sem salto (NAV-06, NAV-07, NAV-10); fonte sem texto sumido (NAV-09); título da aba, foco e endereço (NAV-11, 12, 14); barra de abas fixa (NAV-13); ícones iguais para a mesma ação (ICO-01..05) | `378362a` |
| Revisão e CI da navegação | Restauração da posição sem ouvintes presos, com espera do módulo e relógio monotônico; o módulo avisa a aba logo depois de posicionado (falha real vista no CI, fatia 3 de `378362a`) | `2337a82`, `cd611af` |
| Linha 2.42.0 (pedidos do responsável) | Passo a passo sempre; escolha em destaque; menos ícones; letras 14/16/18/22; Rotina só fora da máquina com atalho para o atendimento; Porte primeiro; "Salvar e enviar" principal; sem "OS OS-"; título Indicadores | `aef36bf` |

## Não feitos (rodada 3)

| Item | Motivo |
|---|---|
| PER-08 (edição por campo) | Precisa de decisão e desenho: muda a forma da fila de Paradas. Hoje, quando duas estações editam a mesma parada, fica a última gravação. A edição de uma parada excluída noutra estação é descartada sem aviso (revisão independente, P3). |
| PER-02, PER-03 | Risco alto de mexer na ordem backup → releitura → escrita (contrato 3). Seguem como risco residual. |
| MOT-13 | A pendência "a vencer" só vira "vencida" quando há uma nova gravação. Corrigir pede mudança no Portal, que hoje geraria duas pendências para a mesma ação. |
| UI-07, OEE-10..12 | Fora das frentes ou com risco de barrar entradas automáticas. |
| CEL-05 (fuso do celular) | O pacote do cadastro não leva `parametros.fusoHorario`. Fica o aviso de relógio atrasado. |
| ANX-06 (PDF antigo no Drive) | Apagar ou renomear o PDF antigo pede uma ação nova no receptor e decisão do responsável. |
| NAV-08, ICO-06, ICO-07 | Saltos de layout e emojis dentro dos motores (Iniciativas, Paradas, Gel, Linha 360°, Equipamentos). Visual, sem efeito em número. |
| Menu do Linha (`celular/linha`) | Os ícones do menu e do diagnóstico ficaram. O pedido do responsável foi aplicado na Manutenção, na Operação e nos Indicadores. |
| Lint de estilo | 82 avisos de estilo fora do CI. Só `lint:regras` (regras do projeto) roda no CI. |

## Revisões independentes (rodada 3)

| Revisão | Parecer | Tratamento |
|---|---|---|
| Rodada 3 inteira (motores, celular, navegação, CI) | Ressalva, sem P0 a P2 | Ouvintes de rolagem presos quando a restauração da posição era substituída (P4): corrigido, com teste que achava 6 presos antes. A restauração desistia em 1,5 s com o módulo ainda abrindo (P4): passa a esperar até 15 s, com relógio monotônico. Edição de parada excluída noutra estação descartada sem aviso (P3): registrado em PER-08. Ordem das checagens do receptor (P4): registrado. |
| Linha 2.42.0 | Ressalva, sem P0 e P1 | O roxo "fora da máquina" com texto branco tinha contraste 4,27:1: escurecido para 5,7:1. "Começou às" obrigatório na Rotina (apontado como P2): já era obrigatório fora da máquina, e agora a Rotina só registra fora da máquina. O formato do pacote não mudou (`pacoteRotina` igual; `man-dia` e `man-rotina` conferem). A marca de teste `VAC_TUDO` é só lida, nunca gravada: risco aceito. |

## Falhas achadas durante a integração (rodada 3)

- **Destaque da aba no CI** (fatia 3 de `378362a`): um atalho do Gel clicado antes do 2º aviso de aba do módulo deixava o destaque na aba de antes. É falha real, não do teste. Agora o módulo avisa a aba 120 ms depois de a casca posicioná-lo (`cd611af`). O teste novo, com CPU 4×, falhava 1 vez em 3 antes da correção e passou 8 de 8 depois.
- **Lista do runner cortada**: dentro de `test:unit`, `--listar` saía com 171 de 304 passos, porque `process.exit` logo após `console.log` cortava a saída por pipe. Agora a lista vai numa escrita só (`2864267`).
- **`desempenho-abas`**: com 4 testes em paralelo na mesma máquina, a 1ª visita ao Waste marcou 474 ms, acima do limite de 450 ms. Sozinho, o teste passa. Ele já oscilava na base (Gel com 468 ms). Fica em observação.

## Verificação final (3.2.129)

| Verificação | Resultado |
|---|---|
| CI em `aef36bf` (4 fatias da plataforma e 4 de regras) | 8/8 verdes |
| `testes/tudo.js` | 69/69 |
| `npm run test:unit` | 141/141 (depois de `2864267`) |
| `npm run test:celular`, `test:reprodutibilidade`, `build` | aprovados |
| Testes novos da rodada (`consultoria-qa-r3-mot`, `-cel`, `-nav`, `linha-ux-242`) | aprovados; falham na versão anterior |
| Suítes do celular (113) e de navegação (24) | aprovadas |

## Homologação mínima (rodada 3)

1. Celular do ADM, Linha 2.42.0:
   - Abra um atendimento: ele começa no passo 1 com o Porte primeiro.
   - Escolha "Corretiva": as outras opções ficam apagadas.
   - Na Rotina, registre uma atividade fora da máquina. O atalho "Foi na máquina?" abre um atendimento novo.
2. Android: no menu do Linha, o Voltar fecha a folha e não sai do app.
3. Plataforma:
   - Role a Produção, vá para Paradas e volte: a Produção fica na mesma posição.
   - Em telas largas, a barra de abas fica fixa.
4. No Gel, clique em "Explorar dados › Consumo": o destaque da aba e o endereço mostram Consumo. Recarregue: abre em Consumo.
5. Imprima o SQDCP: continua A4 paisagem, sem a barra fixa.

## Como desfazer (rodada 3)

- **Linha 2.42.0:** `git revert 93d52c1 aef36bf`.
- **Navegação:** `git revert cd611af 2337a82 378362a`.
- **Celular:** `git revert fff4bce ac106bb`.
- **Motores:** `git revert 420ece4 67046b6 880ad5d 8b3ab1c`.
- **CI:** `git revert 2864267 6c9b8d8`.
- Depois de cada revert, rode `npm run atualizar:metadados`.
