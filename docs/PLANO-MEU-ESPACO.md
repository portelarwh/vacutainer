# Meu espaço (gestão individual de atividades): análise do protótipo My Workspace e proposta de integração

Estado: proposta · atualizado 2026-11-29

28/11/2026 · Fontes analisadas:
- `my-workspace.html`: protótipo de 88 KB, entregue pelo responsável e mantido fora do repositório;
- `my-workspace-especificacao.md`;
- a primeira versão já feita na plataforma: Iniciativas › Minha área (ATV-PES, plataforma 1.8.114).

Nada disto foi implementado além do ATV-PES. As decisões abertas estão no fim.

## 1. Onde a plataforma já resolve o que o protótipo refaz

| Tema | Protótipo | Plataforma hoje | Decisão proposta |
|---|---|---|---|
| Identidade | Usuário e senha próprios do módulo, cifrando o `localStorage` | Login único com ID e senha (PBKDF2), cadastro de pessoas e perfis da Administração, sessão `vacLogin` | Usar o login da plataforma; nada de senha própria do módulo |
| Onde ficam os dados | `localStorage` do navegador, cifrado; some ao trocar de PC, navegador ou caminho | Base do módulo na pasta da rede, com fila durável, Web Locks, releitura antes de gravar, backup diário e auditoria (contratos 3 e 9) | Base de Iniciativas, que já existe, com blocos aditivos. Sem base nova e sem `localStorage` como fonte |
| Atividade | Entidade própria | **Ação** de Iniciativas: responsável e apoio por ID, prazo, status, checklist, comentários, evidências, histórico (`eventos`), vínculos (ordem, lote, equipamento, código de parada, ponto da Linha 360°), origens (Paradas, Waste, OEE, Linha 360°, KAS, OSM, 5S, pessoal) | Atividade = Ação. Uma tarefa só, vista no painel pessoal, nos programas e nos relatórios |
| Projetos | Lista própria dentro do módulo | Módulo **Projetos** existe, mas é um esboço com o escopo pendente (E15) | O projeto do Meu espaço vira o começo do módulo Projetos, com ID e vínculo `projeto` na ação. Evita duas listas de projetos |
| Kanban e listas | Implementados | Quadro, Lista e Por responsável na aba Ações | Reaproveitar com o filtro "minhas" |
| Gantt | Implementado | Projetos prevê a aba Cronograma | Construir uma vez, no Projetos |
| Modelos de atividade | Implementados | Programas com checklist-modelo (Administração › Programas) | Modelos pessoais com o mesmo formato |
| E-mail / Outlook | `copyHTML` próprio, com HTML inline | Molde comum `vacEmail`, já validado no Outlook (MAIL-02) | Usar o `vacEmail`. Não criar outro molde |
| PDF | `window.print` | `vacPdf` (jsPDF incorporado) e impressão A4 | Os dois que já existem |
| CSV | CSV com `;` e BOM | SheetJS incorporado (XLSX de verdade) e `vacXlsxTabela` | XLSX nativo |
| Datas | Relógio local do navegador | `vacHoje` / `vacAgora` no fuso da planta (`parametros.fusoHorario`) | O fuso da planta |
| Pessoa em campo | Texto livre (solicitante, interessados) | `vacPessoa`: guarda o ID, mostra o nome atual (contrato 8) | ID do cadastro; nome digitado ambíguo fica para confirmação |

## 2. Falhas e riscos do protótipo (para não carregar para a plataforma)

1. **Perda de dados:**
   - os dados ficam só no navegador; trocar de computador, limpar o navegador ou mudar o caminho do arquivo perde tudo;
   - na linha, os computadores são compartilhados;
   - não há backup automático nem fila durável;
   - várias abas abertas gravam por cima uma da outra.
2. **Segurança aparente:**
   - a senha do módulo cifra o `localStorage`, mas é outra senha, sem recuperação e sem ligação com o cadastro;
   - o próprio documento reconhece que isso não é controle de acesso;
   - na plataforma, o controle de acesso é o login comum, e o "reservado" é filtro por pessoa (decisão do responsável).
3. **Dados de exemplo para usuário novo:** todo perfil novo nasce com 18 atividades fictícias, o que poluiria uma base real.
4. **Escape de HTML irregular:** há 22 handlers montados com interpolação, e parte deles não escapa o ID (por exemplo `openActivity('${x.id}')`). Uma cópia de segurança alterada pode virar script. A plataforma tem `vacEsc` e `jsArg` para isso (H01).
5. **Anexos em base64 dentro do armazenamento:**
   - cada arquivo pode ter até 300 KB, e o `localStorage` tem cerca de 5 MB;
   - a base enche em poucas evidências;
   - na plataforma, o anexo vai para a pasta e a base guarda a referência (como em Equipamentos › Anexos).
6. **Relatórios com período fixo:** o preset salva datas, então o relatório "semanal" de amanhã repete a semana passada. O certo é período relativo.
7. **Indicadores:**
   - a taxa de conclusão conta canceladas no denominador;
   - "Em validação" e "Suspensa" não existem nas Ações; criar esses status muda a semântica dos programas e dos exports.
8. **Restauração de cópia:** só confere a estrutura básica e sobrescreve a base inteira.
9. **Status e prioridade em texto livre:**
   - "Não iniciada", "Crítica" etc. não são as chaves da plataforma ("a fazer", "alta");
   - traduzir na tela é fácil, mas mudar o domínio exige autorização (contrato 7).

## 3. O que vale trazer (por valor para quem usa e para a gerência)

| Ideia do protótipo | Valor | Como entra na plataforma |
|---|---|---|
| **Saúde** (no prazo / em risco ≤ 3 dias / atrasada / sem prazo) | Alto | Cálculo na tela, sem gravar |
| **Progresso por etapas com peso** | Alto | Peso opcional no item do checklist; sem peso, cada item vale igual (como hoje) |
| **Suporte com estado** (necessário, solicitado, em atendimento, resolvido), impacto, de quem, até | Alto | Amplia o `suporte` da ATV-PES; cada mudança vai para `eventos` |
| **Comentário compartilhável × nota privada** | Alto | Comentário vai no relatório; a nota privada nunca vai (nem em XLSX, busca, ficha ou exports) |
| **Próximos passos, resultado e benefício, horas estimadas e realizadas** | Médio | Campos opcionais na ação |
| **Meu dia e caixa de entrada (captura rápida)** | Médio | Preferência da pessoa (bloco `pessoal` da base, por ID), não campo da ação compartilhada |
| **Matriz urgente × importante** | Médio | Flags na preferência da pessoa |
| **Report Center:** modelos (semanal, mensal, executivo, suporte, entregas, projeto, atividade), seções, prévia, preset com período relativo, histórico e comparação | Alto | Molde `vacEmail`/`vacPdf`/XLSX. O histórico guarda os dados estruturados e a versão do molde, não só o HTML |
| **Decisões e diário** | Médio | Bloco aditivo; o diário é privado por padrão |
| **Portfólio de entregas com métricas** (unidade, base, depois, fonte) | Médio a alto | Junto com Projetos (E15); não somar unidades diferentes |
| **Calendário (mês/semana)** | Médio | Visão das ações por prazo, início, conclusão e retorno do suporte |
| **Recorrência** | Baixo | Gerar a próxima ocorrência ao concluir, com confirmação |

## 4. Proposta técnica

- **Módulo:** continua dentro de Iniciativas (`motor/inic`), na aba "Minha área", que pode ser renomeada "Meu espaço". Sem motor novo e sem base nova.
- **Dados:** tudo na base de Iniciativas (`iniciativas-base.json`), por operações na fila durável que já existe:
  - campos opcionais e aditivos na ação: `objetivo`, `proximosPassos`, `resultado`, `beneficio`, `horasEst`, `horasReal`, `progresso`, `suporte{estado,impacto,txt,deId,ate,resolvidoEm}`, `comentarioPublico`, peso no item do checklist;
  - novo bloco `pessoal[<id>]` com Meu dia, caixa de entrada, flags da matriz, presets de relatório e histórico de relatórios.
  - O bloco `pessoal` é filtrado por ID, nunca exportado e fora da busca. A nota privada fica nele, ligada à ação; opcionalmente, cifrada com a senha (decisão 2).
- **Privacidade:**
  - a ação "pessoal" e o bloco `pessoal` não entram em `calcExports`, no pacote do dia do celular, na busca ou na ficha da ordem;
  - o líder vê só contagens e pedidos de suporte (já é assim na ATV-PES);
  - a recomendação é um teste para cada caminho de saída.
- **Relatórios:** a função `docEu(config)` gera o documento comum, e as saídas são Outlook, PDF, impressão e XLSX. O histórico guarda `{config, dados, versaoMolde, emitidoEm, privado:false}` e a comparação usa os dados estruturados.
- **Projetos:** primeira entrega do E15, com projeto (nome, objetivo, dono por ID, prazo) e vínculo `projeto` na ação. Gantt e marcos ficam para a fase seguinte, no próprio módulo Projetos.
- **Contratos:**
  - status "em validação" e "suspensa" e prioridade "crítica" aprovados (seção 6);
  - fórmulas de OEE, Waste e paradas intocadas;
  - os campos novos são opcionais, então quem lê a base hoje não quebra.

## 5. Plano por fases (cada fase com PR pequeno, versão, Novidades e teste)

| Fase | Entrega | Testes |
|---|---|---|
| 0 | ATV-PES: Minha área, atividade pessoal, progresso, suporte simples, relatório semanal (Outlook e PDF), resumo do líder | `minha-area` (feito) |
| 1 | Saúde, progresso por peso, suporte com estado, impacto e histórico, comentário compartilhável e próximos passos; "sem atualização há 7 dias" | Pesos 20/65/15 → 85%; todos zero → 0; concluída → 100%; reabrir mantém o histórico; suporte resolvido sai do relatório |
| 2 | Meu dia, caixa de entrada, matriz, calendário mês/semana, filtros salvos | Uma mudança de status aparece em todas as visões; 360 e 1440 px |
| 3 | Report Center: modelos, seções, período relativo, prévia, XLSX, histórico estruturado e comparação | Nota privada e atividade pessoal não vazam em nenhuma saída; semana e mês; período vazio; snapshot não muda depois de editar |
| 4 | Projetos (E15, parte 1): lista, ficha, vínculo na ação, relatório por projeto | Progresso do projeto pelas ações não canceladas; método explícito |
| 5 | Decisões, diário privado, portfólio de entregas com métricas | Diário fora dos relatórios; métrica sem unidade não soma |
| 6 | Evidência como arquivo na pasta (nota privada sem cifra, decisão 2) | Arquivo fora do JSON; referência quebrada avisa |

Cada fase:
- passa por lint, build, `test:unit`, `test:plataforma` e `npm test`;
- tem a revisão do Codex no PR;
- vai para a homologação com dados reais (H03).

## 6. Decisões do responsável (28/11/2026)

1. **Projetos:** começa o módulo Projetos (E15) com o projeto do Meu espaço (fase 4). Uma lista só de projetos, ligada às ações.
2. **Nota privada e diário:** filtro por pessoa, como as atividades pessoais, sem cifra. A fase 6 fica só com a evidência como arquivo na pasta.
3. **Status:** acrescentar "em validação" e "suspensa" a todas as ações da plataforma. Autorização explícita do contrato 7 para o domínio de status das Ações. Os KPIs e exports tratam "em validação" como aberta e "suspensa" como aberta sem contar atraso. Cada consumidor (programas, Visão da linha, Reunião diária, exports) ganha teste.
4. **Prioridade:** acrescentar "crítica" acima de "alta" em todas as ações. A ordenação e os filtros passam a ter quatro níveis.

As decisões 3 e 4 entram na fase 1, antes das demais, porque mudam o domínio compartilhado.

**Feito (plataforma 1.8.115, ST-PRIO):** situações "em validação" e "suspensa" (abertas; a suspensa não conta como atrasada, a vencer nem pendência de prazo) e prioridade "crítica" (chave `critica`) em Iniciativas 1.3.0; a Reunião diária ordena crítica antes de alta; o Waste mostra a ação com prioridade crítica. Testes `status-prioridade` e `core.test.mjs` (ST-PRIO).

**Feito (plataforma 1.8.116, fase 1 completa):** saúde da atividade (no prazo, em risco até 3 dias, atrasada, suspensa), peso opcional nas etapas do checklist (sem peso, etapas iguais; com peso em alguma, a sem peso vale 0; soma 0 → 0%), suporte com situação (necessário, solicitado, em atendimento, resolvido) e impacto, com histórico, próximos passos e comentário para o relatório (campos `proximosPassos`, `comentarioPublico`), aviso "sem atualização há 7 dias". Teste `meu-espaco-f1`.

**Feito (plataforma 1.8.117, fase 2):** Meu dia (escolha do dia com ☀, sugestões atrasada/em risco/suporte, trazer as abertas do dia anterior), caixa de entrada (guardar, virar atividade pessoal, descartar), matriz urgente × importante (automático pela saúde e pela prioridade, ajuste por pessoa), calendário do mês e da semana (prazo, feita e retorno do suporte) e filtros salvos na aba Ações. Bloco aditivo `pessoal[<ID>]` na base de Iniciativas (operação `pes`), só da própria pessoa, fora dos exports e da busca. Teste `meu-espaco-f2` (inclui 360 e 1440 px).

**Feito (plataforma 1.8.118, fase 3):** central de relatórios na Minha área › Relatórios: modelos (status, resumo executivo, entregas, pedidos de suporte, uma atividade), seções escolhidas, período relativo (semana atual/anterior, 14 dias, mês atual/anterior, calculado na hora), prévia numa moldura sem scripts, Outlook, PDF e Excel (`vacXlsxTabela`), presets com nome (guardam o período relativo), histórico dos 30 últimos emitidos com o documento, a configuração, o período e a versão do molde (não muda depois de editar), e comparação dos indicadores com um relatório anterior. O relatório por projeto entra na fase 4. Teste `meu-espaco-f3`.

**Feito (plataforma 1.8.119, fase 4, E15 parte 1):** aba Iniciativas › Projetos (nome, objetivo, dono pelo ID, prazo, situação ativo/pausado/concluído/cancelado; operação `proj`, lista `projetos` aditiva na base de Iniciativas, sem base nova), campo `projeto` na ação (formulário e "+ Ação do projeto"), progresso pelo método explícito (média das ações ligadas sem canceladas e sem atividades pessoais; sem progresso conta 0; concluída 100), exports `projetos` e `acoes[].projeto`, relatório "Um projeto" na central de relatórios e link da página Projetos para a lista. Cronograma, marcos e investimento ficam para as próximas partes do E15. Teste `meu-espaco-f4`.

**Feito (plataforma 1.8.120, fase 5):** decisões registradas no projeto (quem decidiu pelo ID) e entregas com métrica (antes, depois, unidade, fonte; operação `pjItem`), portfólio de entregas em Projetos com diferença depois − antes e totais por unidade (sem unidade não soma; número inválido recusado), decisões e entregas no relatório do projeto; diário de trabalho (Minha área › Diário) e nota privada na ação no bloco pessoal (decisão 2: filtro por pessoa, sem cifra), fora de relatórios, busca e exports. Teste `meu-espaco-f5`.

**Feito (plataforma 1.8.121, fase 6):** evidência como arquivo na pasta da rede (`Iniciativas/Anexos/<ação>/`, sem sobrescrever: nome_2), a base guarda só a referência (caminho, nome, tamanho, tipo); prévia só de PDF, imagem e texto com o tipo fixado (C24), o resto é baixado; arquivo que sumiu avisa; limite de 20 MB; sem pasta (consulta ou demonstração) o botão fica desligado. Teste `meu-espaco-f6`. Com isso as fases 0 a 6 do plano estão feitas; seguem para a homologação com dados reais (H03).
