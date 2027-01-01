# Fluxo de entrega com agentes

Estado: vigente · atualizado 2027-01-01

Quem faz o quê, com qual modelo, em que ordem e com qual prova, do pedido ao merge. **Este arquivo é o único dono de equipe, modelo, esforço, Codex, CI e merge; os outros só apontam para cá** (estratégia adotada pelo responsável em 2027-01-01, a partir da 4.0.29). Regras do produto: [AGENTS](../AGENTS.md) e [CLAUDE](../CLAUDE.md). Estado das entregas: [PENDENCIAS](../PENDENCIAS.md). Simulação com pessoas fictícias: [ROTEIRO-AGENTES](auditoria/ROTEIRO-AGENTES.md).

**O gargalo medido é o CI, não a falta de agentes** (seção F). Agente a mais só entra quando adianta a próxima decisão; a velocidade vem de enviar certo na primeira vez e de preparar a entrega seguinte enquanto o CI roda.

## Escolha o modo

Cada pedido tem um cartão curto (skill), que aponta para este arquivo. Quem testa, revisa ou audita não corrige: o achado vira entrada do `/melhorar`.

Pedido que cabe inteiro numa especialidade vai direto para ela: só cálculos, `auditoria-motores`; só aparência de uma página, `padrao-visual`; só documentação, `revisar-docs`; app fora da plataforma, `criar-apps`. O cartão geral chama a especialidade como parte do trabalho.

| Pedido | Comando | Altera código | Termina em |
|---|---|---|---|
| Testar a plataforma pronta | [`/testar`](../.claude/skills/testar/SKILL.md) | Não | Lista de defeitos com prova |
| Revisar uma mudança ou versão | [`/revisar`](../.claude/skills/revisar/SKILL.md) | Não | Parecer |
| Auditoria completa | [`/auditar`](../.claude/skills/auditar/SKILL.md) | Não | Relatório e perguntas |
| Página, módulo ou função nova | [`/criar`](../.claude/skills/criar/SKILL.md) | Sim | PR com antes e depois |
| Corrigir ou melhorar o que existe | [`/melhorar`](../.claude/skills/melhorar/SKILL.md) | Sim | PR e merge |

## Pedido pronto

> Quero que [pessoa] consiga [resultado]. Preserve [restrição]. Siga o fluxo de agentes. Entregue até [análise, mudança local, PR, merge ou publicação]. Decisões já aprovadas: [itens].

**Exemplo:** "Corrija a abertura da Plataforma quando o navegador recusa o tema. Teste abrir, trocar o tema e recarregar. Mantenha visíveis as falhas de gravação operacional."

## O que já está autorizado

| Segue sem perguntar | Pede decisão explícita, item por item |
|---|---|
| Criar agentes, escolher modelo e skill, ordenar a fila | Fórmula, madrugada e turnos, classificação de paradas, OSM/MES/AM/TPM/Projetos e estrutura de base (contrato 7 do `CLAUDE.md`) |
| Abrir PR e rodar CI, em qualquer chat; merge pelo coordenador, com Codex, CI verde e parecer independente no mesmo commit (2026-12-22 e 2027-01-01) | Permissão, critério de operação e qualquer outro contrato do `CLAUDE.md` (1 a 10) |
| Tarefa após tarefa de um plano aprovado (2026-12-21) | Cópia de dado real, risco de segurança ou ação que não se desfaz |

A coluna da esquerda vale para todos os chats deste repositório. Faltou regra protegida: prepare a prova, isole a decisão numa pergunta com exemplo do impacto e siga nas outras frentes. A decisão do responsável sobre um item protegido vale só para aquele item: não passa para outra entrega, conta ou chat.

## Rotina

| Risco | Equipe mínima | Prova |
|---|---|---|
| Consulta | Coordenador | Resposta com fonte e limite |
| Texto ou visual | Autor e juiz, com revisão breve | Diferença e tela, com ações e valores iguais |
| Comportamento | Autor e juiz, que também caça defeito | Falha antes, sucesso depois e controle válido |
| Cálculo, acesso, dados ou publicação | Autor, especialista em testes, caçador de defeito separado e juiz | Gabarito independente, falha induzida, recuperação e consumidores |

1. **Investigar e decidir.** Prove o problema, a causa e a menor mudança. Registre o plano. Consulta termina aqui.
2. **Construir.** Reserve o escopo na fila e só escreva depois que o coordenador confirmar a reserva e a base. Em cada branch, um autor por vez edita `Plataforma.html`; duas branches nunca reservam o mesmo bloco. Teste que falha antes da correção. Só dados fictícios. Feche o candidato antes da revisão: versão, Novidades, documentação e homologação entram no commit que será julgado.
3. **Codex e CI, juntos.** Com o candidato fechado, abra o PR e tire do rascunho em seguida: o CI começa na abertura e o Codex, na saída do rascunho. Espere os dois terminarem.
4. **Corrigir num envio só.** O mesmo autor junta os achados do Codex e do CI e envia uma vez. Depois do envio, o coordenador comenta `@codex review` uma vez: o Codex não recomeça sozinho.
5. **Contestar.** Com Codex e CI concluídos, quem não criou a solução tenta derrubá-la no commit final. O juiz não repete os testes do CI: ataca o que eles não cobrem. O Codex não substitui o juiz. Devolvido, volta ao passo 4, e Codex e juiz olham só a diferença. Sem independência, a revisão fica pendente.
6. **Integrar.** `node scripts/conferir-merge.mjs NÚMERO` precisa sair verde: Codex, CI e parecer no mesmo commit, `main` verde e já contida no PR. Faltou um, não há merge. Um merge por vez, condicionado a esse commit. Integração, publicação e homologação são coisas diferentes.

**Ficha única para delegar e retomar.** Cada agente devolve só a sua prova e o que falta.

```text
ID / base e branch / papel / modelo e esforço / escrita permitida
Objetivo / esperado / controle / decisão aprovada
Blocos e testes / prova ou próxima ação / limite
```

---

## A · Papéis

| Papel | Quando | Modelo · esforço | Recebe | Não faz |
|---|---|---|---|---|
| **Coordenador** (o chat de administração geral) | Sempre | Opus · médio | Pedido e fila | Não aprova o próprio trabalho |
| **Investigador** | Causa incerta | Opus · alto | Sintoma e duas hipóteses | Não edita |
| **Autor** | Plano aprovado | Opus · alto em comportamento, cálculo, dados, acesso e publicação; Sonnet · médio em texto e visual | Ficha e blocos reservados | Não integra |
| **Especialista em testes** | Cálculo, acesso, dados ou publicação | Opus · alto | Critério, sem a função testada | Só edita o teste reservado |
| **Caçador de defeito** | Cálculo, acesso, dados ou publicação; `/testar` | Opus · alto, contexto novo | Só o cenário e o contrato, sem a lista de pendências | Não corrige |
| **Juiz independente** | Todo PR, no commit final | Opus · alto, contexto novo | Diferença, commit e ficha | Não edita |
| **Redator** | Novidades, homologação e documentação | Sonnet · baixo | Diferença aprovada | Não muda código |
| **Acompanhamento do CI** | PR enviado | Script ou notificação, não agente | Número do PR | Não consome tokens esperando |

- Skill ou plugin de fora (superpowers e outros) não muda equipe, modelo, Codex nem merge, e não deixa plano no repositório: o plano fica no PR e a pendência, em `PENDENCIAS.md`.
- **Quem abre o agente passa o modelo e o esforço da tabela.** Sem isso, ele herda os da conversa. A skill `auditoria-motores` define os seus. Auditoria geral só na entrega 26 do [plano](PLANO-ENTREGAS-2027.md).
- O coordenador reserva a versão, ordena a fila e faz o merge. Os outros chats pedem a ele lugar na fila, número de versão e merge.
- Quem desenhou a solução, ajudou a escolher entre opções ou escreveu o teste de aceite não dá o parecer. Trocar o nome do papel não cria independência; sem contexto novo, use outra sessão.
- Em revisão de PR, quem caça defeito (o caçador ou, sem ele, o juiz) roda os ensaios ★ de C que a mudança toca e diz por que deixou os outros de fora. Em revisão de versão e no `/testar`, roda os quatro. Ensaio que já tem teste automático: cite o teste e o resultado no mesmo commit, sem refazer à mão.
- Rode no modo normal. A demonstração guarda preferências em chaves próprias do navegador e não grava nas bases da pasta.
- Impasse técnico: execute o caso que separa as duas previsões. Impasse de regra: pergunte ao responsável.
- Não mantenha equipe fixa. A equipe mínima da tabela de risco é o teto inicial: agente a mais só com o motivo na ficha. Agente que só repete evidência sai na rodada seguinte.
- Sonnet devolvido uma vez ou com causa ambígua sobe para Opus · alto. Modelo indisponível: use o seguinte mais capaz e anote na ficha. Caçador e juiz não descem de Opus.

**Economia de tokens**

- Delegação em até 150 palavras e retorno em até 120; amplie só quando a prova exigir.
- Leia o bloco pelo ID (`node scripts/bloco.mjs ID`), nunca o HTML inteiro, o histórico ou o log completo. Ao mudar de base, releia só o que mudou.
- Retorno: comando, resultado e a primeira divergência reproduzível. Log fica fora do Git, sem credencial nem dado pessoal.
- Contagem, busca, espera e conferência repetida são de script.

## B · Paralelismo sem conflito

| Faixa | Faz | Escreve em |
|---|---|---|
| 1 · Entrega | Autor corrige e envia | `Plataforma.html`, nos blocos reservados |
| 2 · Preparo | Investiga o próximo assunto, escreve o teste ou o gabarito dele | Arquivo de teste próprio, outra árvore de trabalho |
| 3 · Contestação | Caçador e juiz, em contexto novo | Nada |

- Abra uma frente só se ela responde a outra pergunta e adianta a próxima decisão. Se depende do resultado da primeira, espere.
- Uma fila única, mantida pelo coordenador: ID, autor, branch, base, blocos, versão e estado. Reserve antes de editar e libere ao integrar ou abandonar. A reserva só vale depois de confirmada por ele, com o commit da base: `scripts/bloco.mjs` não trava nada, e dois chats podem pedir o mesmo bloco ao mesmo tempo. Sem fila compartilhada, a escrita fica só com o coordenador.
- Branch e árvore de trabalho próprias por entrega. Versão, Novidades, manifesto e cenário são de quem está na vez. Nunca troque o HTML inteiro pelo de outra branch.
- Conflito de hash ou metadado: junte a `main` e, nos blocos `dados/manifesto` e `dados/cenario`, fique com o lado dela, sem acertar hash à mão (com marcador de conflito o comando falha). Depois rode `node scripts/cenario-demo.cjs --gravar`, se o cenário conflitou, e `npm run atualizar:metadados`. Conflito de código é do dono da branch, com teste.
- Até 3 PRs abertos e **1 no CI**; a próxima entrega fica em preparo, sem PR. Um PR por assunto. PR parado por 4 h: o coordenador cobra e decide entre retomar, pausar ou fechar.
- **Um envio por rodada.** Envio novo cancela o CI em curso do mesmo PR. Junte os ajustes locais antes, com os achados do Codex.
- A branch `app-celular` é a página publicada do Linha: não se mescla nem se apaga.

## C · Provas

**Antes de enviar.** Cada rodada vermelha atrasa a fila. Falha em teste novo ou alterado aparece primeiro, no trabalho `rapido`; as outras, no fim da fatia. PR só com `.md` não roda os testes de navegador.

1. Teste focado da mudança e os demais testes do mesmo módulo. Mudança em `comum/*`: todos os módulos.
2. Teste novo de corrida, fila ou tempo: cinco execuções seguidas verdes, uma delas com outra suíte rodando ao lado.
3. A sequência curta: `build`, `test:unit`, `lint:regras`, `auditar:docs` e `test:reprodutibilidade` (comandos em [COMECE-AQUI](COMECE-AQUI.md)).

A regressão completa (`npm test` e `npm run test:plataforma`) fica com o CI; rode-a também local em mudança de `comum/*` ou outra integração compartilhada. Resultado só se reaproveita com o mesmo commit, árvore limpa e mesmo ambiente.

**Como tentar derrubar a solução**

| Área | Ensaio |
|---|---|
| ★ Armazenamento | No modo normal, com a cota cheia, a leitura negada e a escrita negada, uma de cada vez: abrir todos os módulos e abas, navegar e recarregar |
| ★ Arquivo recebido | Um pacote válido e um misto. Retire cada campo obrigatório, um por vez, vazio e junto de item bom. Confira a regra de cada recebimento: na Transmissão do celular (CEL-04), turno ou atendimento fora do formato recusa o pacote inteiro |
| ★ Gravação | Falha no meio da escrita: aviso, reabertura e reenvio sem duplicar |
| ★ Preferência | Tema, aba e filtro que falham ao guardar não derrubam a tela nem escondem aviso operacional |
| Cálculo | Esperado derivado sem a função testada. Compare todos os consumidores: tela, resumo, Reunião, Excel e celular. Dia parcial, lacuna e virada de turno em casos separados |
| Acesso e bases | Perfil permitido e negado. Arquivo, auditoria e fila depois de recarregar e de trocar de pasta. Duas estações: [HOMOLOGACAO-REDE](HOMOLOGACAO-REDE.md) |
| Celular | Gerar o site, receber cadastro fictício, desligar a rede, reabrir, retomar o turno e conferir dados e reenvio |
| Visual | Antes e depois no tamanho de uso, com ação, unidade, filtro, toque e teclado iguais (skill `padrao-visual`) |

Defeito só fecha depois de testar a regra inteira e procurar o mesmo erro nos outros módulos. Falha de instalação não prova defeito no produto.

**Ao construir**

- Teste de navegador novo (`.cjs`) entra na lista de `scripts/testar-plataforma.mjs`; teste de motor, na `SUITE` de `testes/tudo.js`. Confira as duas: `node scripts/testar-plataforma.mjs --listar` mostra só a lista da plataforma; a dos motores se confere na própria `SUITE`.
- Grave blocos com `node scripts/bloco.mjs ID ARQUIVO`, que refaz os metadados.
- Versão nova pede Novidades e, se o responsável precisa validar, o checklist de [homologação](../homologacao/LEIAME.md). Mudou export ou formato aprovado: `node scripts/cenario-demo.cjs --gravar` e conferir a diferença.

## D · Parecer e entrega

Cada achado é **reproduzido**, **simulado** ou **apenas lido**. O parecer vai no PR, num comentário próprio que começa exatamente com `Parecer do juiz: aprovar COMMIT` (ou `devolver`, `inconclusivo`; COMMIT com os 40 caracteres), que a trava de merge lê. Comentário pela conta do autor documenta, mas não é aprovação independente no GitHub.

```text
Assunto / risco / revisor / data / commit da base e do PR
Contrato / ambiente / semente / comando / evidência
Esperado e observado antes e depois / contraprova
Achado e impacto / arquivo e linha / menor correção / limite
Veredito [aprovar | devolver | inconclusivo] / validação de campo
```

- **Bloqueia:** erro de cálculo, perda ou duplicação, acesso indevido, quebra de contrato, alteração sem autorização e prova obrigatória inconclusiva.
- O autor corrige e o juiz reavalia a diferença. Mudança de risco ou de contrato pede revisão inteira. Devolvida duas vezes: sai do lote, com o motivo.
- Pendência durável só em `PENDENCIAS.md`.
- Ao responsável: resultado, impacto, testes, documentação, limite e a decisão que só ele toma. A cada merge, uma tabela curta com PR, situação, próximo passo e o que depende dele.

## E · Integração e publicação

**Conferência do coordenador**

- [ ] `node scripts/conferir-merge.mjs NÚMERO` verde, logo antes do merge.
- [ ] Um assunto por PR. Árvore limpa, `git diff --check BASE...HEAD` e a diferença completa, sem segredo, base operacional ou temporário.
- [ ] Parecer independente e matriz completa verde na combinação atual de código e base. Caso "não verificado" reprova no CI. Local, sai com código 0: leia o resumo; sem conclusão, o veredito é inconclusivo e não há merge.
- [ ] CI vermelho: ache a causa antes de rodar de novo. No máximo uma nova execução, com a falha original guardada. Nunca afrouxar teste, usar commit vazio ou reescrever histórico alheio.
- [ ] Um merge por vez, condicionado ao commit do parecer (campo `sha` do merge no GitHub). Ele sozinho não fixa a base: reconfira os dois. Se a base ou o PR avançar, atualize a branch, repita as provas afetadas e o CI e peça parecer atualizado.
- [ ] Merge que muda `Plataforma.html` ou `CELULAR/**` publica o Linha sozinho, depois que o CI da nova `main` termina verde. Confira o CI e a versão servida.
- [ ] **`main` vermelha suspende a fila** até a causa ser conhecida. Depois, corrija em PR novo ou reverta o merge, conferindo antes a compatibilidade. Volta de versão em uso segue o [CORTE](CORTE.md). Ninguém restaura dados por conta própria.

**Controles a implantar, em ordem.** Aqui fica só a ordem; o estado de cada um é de `PENDENCIAS.md`.

| # | Controle | Por quê (seção F) |
|---|---|---|
| 1 | Folga no limite de tempo e fatias divididas pela duração medida | Feito: limite de 20 min por passo e 120 por fatia |
| 2 | Testes novos e alterados rodam primeiro no CI | A falha aparece em minutos, não em 50 |
| 3 | Estabilizar os testes sensíveis à carga | 3 de 15 execuções da `main` ficaram vermelhas depois de PR verde |
| 4 | "Não verificado" reprova no CI; local, continua aviso | Feito |
| 5 | A prova das fatias usa o mesmo divisor do workflow | Feito |
| 6 | O Linha só é publicado com o CI verde do mesmo commit | Feito: retido com a `main` vermelha e publicado com a verde em 2027-01-01 |
| 7 | Proteger a `main`: PR, verificações obrigatórias, sem envio forçado | Feito em 2027-01-01: exige PR com todos os commits da `main`, `CI completo` verde e conversas resolvidas. `app-celular` fica fora: é gravada com envio forçado. Com conta única, não há aprovação de outra identidade |

**Trem de integração**, autorizado em 2027-01-01 só para entregas leves (A15 do [plano](PLANO-ENTREGAS-2027.md)). O coordenador junta até 3 PRs aprovados numa branch, carimba versão e Novidades uma vez e roda o CI uma vez. Verde, entram juntos; vermelho, cada um volta a rodar sozinho. Antes do primeiro uso: CI do conjunto, um commit de merge por PR para rastrear cada entrega, regra escrita para isolar a falha e um ensaio de reversão. Muda duas regras adotadas em 2026-12-23: quem reserva a versão e quem junta a `main`.

## F · Linha de base (2026-12-26)

Fonte: GitHub, PRs 419 a 448 e execuções do workflow Testes de 2026-12-25 até 2026-12-26 10:30 UTC.

| Medida | Valor |
|---|---|
| Abertura do PR até o merge, 30 PRs | Mediana de 50 min; 10 levaram mais de 90 min |
| Uma execução do CI na `main` | 36 a 57 min; a mais recente, 57 |
| Fatias da plataforma na execução mais recente | 35 a 57 min, com limite de 60 |
| Execuções em PR | 33: 16 verdes, 10 vermelhas e 7 canceladas por envio novo |
| Execuções na `main` | 15: 12 verdes e 3 vermelhas, cada uma por um teste diferente |
| Testes que derrubaram uma rodada vermelha | De 1 a 6 falhas por execução, em até 4 fatias. A execução mais recente tem 639 passos |
| Revisões formais nos PRs 444, 446, 447 e 448 | Nenhuma. Não prova que não houve análise |

Mais agentes não encurtam esse ciclo. O que encurta: menos rodadas vermelhas e canceladas (C e B), CI mais curto (controles 1 e 2) e mais entregas por rodada (trem de integração).

## G · Medir

Compare os cinco próximos PRs com a linha de base, pela mediana. Uma linha por entrega:

```text
PR | risco | abertura até merge | rodadas de CI (verdes, vermelhas, canceladas) | devoluções do juiz | defeitos até 7 dias depois
```

Tokens e custo entram quando houver telemetria; sem ela, registre "indisponível". Mantenha a frente extra se reduzir o tempo sem piorar a qualidade ou se revelar risco. Defeito grave: investigue antes de ampliar.
