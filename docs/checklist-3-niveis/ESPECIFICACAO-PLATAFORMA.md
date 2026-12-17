# Limpeza e organização · versão final na plataforma (especificação)

Estado: vigente · atualizado 2026-12-02

Escopo pedido pelo responsável em 02/12/2026: contemplar (1) os 3 níveis com TPM + GMP, (2) a lista de atividades do chão de fábrica, (3) o checklist atual do 3º turno (foto `20261202_133518.jpg`), (4) escolha do que fazer no dia por frequência, criticidade, efetividade, duração, tempo disponível e pessoas, (5) cadastro de atividades com pessoas, ferramentas, autorizações e bloqueios, (6) impressão A4, salvar PDF, JSON e CSV, (7) tema claro e escuro. O protótipo está em `Checklist-3-Niveis.html` (versão 1.2) e o conteúdo em `itens.json` (89 atividades). Esta é a ponte para a aba **Limpeza e organização** da Linha 360° (hoje com a semente v1.0 de 41 itens; contrato CIL-01).

## 1. O que a foto do checklist atual mostra e o que melhorar

Folha "Check list de tarefas do 3º turno": blocos por equipamento (Silica coater, Gel machine, EDTA coater, Cap placer e Metro / Lubrificador de rolhas, TULLIPS, Packout, Evacuator, Label printer), uma linha "Operador:" por bloco e uma observação sobre vencimentos.

| Achado | Melhoria na versão final |
|---|---|
| Frequências misturadas no texto (diário, segunda-feira, "ou troca de catálogo", domingo, 2× por semana) | Campos próprios: frequência em dias, **dia fixo da semana** e **gatilho de evento** (troca de catálogo/setup). O plano do dia usa esses campos. |
| "Setup" aparece em quase todo bloco sem conteúdo | Atividade "Setup" por equipamento ligada ao procedimento de Setup (aba Setup da Produção); conteúdo a confirmar. |
| Desafios de qualidade (visão, metal, vácuo, draw) misturados à limpeza | Categoria própria **Desafios e verificações de qualidade**: resultado aprovado/reprovado, valor medido, peça-desafio, verificador diferente do executor; reprovado abre anomalia e sinaliza parar a linha. Entram sempre no plano do turno. |
| Vencimentos só como "observação" (seringas, reservatório de EDTA, loom, tubulações, reservatório da lavagem de bicos, componentes autoclavados) | **Controle de validades**: cadastro de componente com data de início e validade, alerta por vencimento e pendência sev 2 no Portal. |
| Autoclavagem sem registro | Registro do ciclo (data, carga, indicador, quem) e validade das peças autoclavadas. |
| Só "Operador:" por equipamento (sem verificação) | Executor e verificador GMP por ID do cadastro (executor ≠ verificador); Qualidade no Nível 3. |
| Sem tempo, critério de aceitação, pessoas, ferramentas ou bloqueio | Campos obrigatórios no cadastro da atividade (LOTO/energias, ferramentas, autorizações, pessoas). |
| Nomes diferentes dos usados na plataforma (Gel machine, Cap placer e Metro, Herma, TULLIPS, Packout) | Vincular cada atividade ao **equipamento do cadastro** (Portal) com apelidos, em vez de texto livre. |
| Troca de catálogo é gatilho de muitas tarefas | Ler a troca de catálogo do plano/Produção (leitura de export, sem gravar na Produção); até lá, caixa "hoje tem troca de catálogo" no plano. |
| Contaminação cruzada EDTA × sílica entre catálogos | Item de verificação de limpeza entre catálogos e registro do último aditivo (a validar com a Qualidade). |
| Papel sem histórico | Histórico por atividade (última execução, quem, tempo real) que alimenta o vencimento. |

## 2. Modelo de dados (bloco aditivo `cil`, evolução do CIL-01)

Atividade: `id`, `categoria` (SEG, LIM, INS, LUB, CL, **QUA**, GMP, REG), `equipamento` (código do cadastro), `nivel` mínimo (1–3), `o`, `como`, `crit` (critério de aceitação), `min` (duração), `pessoas`, `resp`, `gmp`, `essencial`, `freq` (dias) e `freqTxt`, `diaSemana`, `evento` (`troca`), `criticidade` (1–3), `efetividade` (1–3), `req {bloqueio[], ferramentas[], autorizacao[]}`, `parada`, `origem`, `est[]` (campos estimados), `ativo`. Criação, edição e desativação já seguem o histórico do CIL-01 (de → para, quem, quando; nunca apagar).

Novos registros: **validades** (componente, data de início, validade, local) e **autoclave** (ciclo, data, carga, indicador, executor, validade). Execução guarda o catálogo avaliado (instantâneo), como hoje.

## 3. Plano do dia (regra)

Entradas: data (início do turno), turno, tempo disponível, pessoas, "hoje tem troca de catálogo". Essenciais (segurança, desafios de qualidade, liberação de linha, registro) entram sempre. As demais entram se vencidas:
- atraso = dias desde a última execução ÷ frequência (limitado a 3; nunca registrada = 3);
- dia fixo da semana: vence no dia ou após 7 dias; evento `troca`: vence na troca ou no dia fixo;
- pontuação = 0,40 × atraso/3 + 0,30 × criticidade/3 + 0,30 × efetividade/3;
- ordem decrescente de pontuação; cabe se pessoas ≤ equipe, duração ≤ tempo e esforço (min × pessoas) ≤ capacidade restante (tempo × pessoas).
**CIL-03 (17/12/2026):** atividade com `periodo` (semana/mês) entra por **cota do período** (`cilCota`), não pelo atraso em dias: dias úteis restantes, nivelamento por esforço e espaçamento mínimo; quem não fecha a cota até o fim do período fica **atrasada** e vem primeiro no dia seguinte. Frequência diária e "a cada N dias" seguem a regra acima. Detalhe em docs/FUNCIONALIDADES.md › CIL-03.

Mostra o que fica para depois e o motivo. Pesos ajustáveis na configuração (decisão do responsável).

## 4. Tempo e equipe

Tempo do nível = esforço (min × pessoas) ÷ equipe, nunca menor que a atividade mais longa. Com o conteúdo atual (89 atividades), com **3 pessoas**: N1 ≈ 2h03, N2 ≈ 3h17, N3 ≈ 7h23. Com 2 pessoas o N3 passa de 11 h. Todos os tempos da foto e da lista são **estimativas (~)** a validar; N3 deve ser lançado como parada programada 203 CIL (sem alterar OEE).

## 5. Integrações e limites

Lê equipamentos e pessoas do cadastro; abre anomalia/OS em Equipamentos pelo caminho existente; exporta resumo e pendências (execução vencida, validade vencida, desafio reprovado) ao Portal. Não lança a parada 203 CIL no Paradas e não recalcula OEE. Contrato 7: classificação de paradas e fórmulas não mudam.

## 6. Entrega em fases

1. Campos novos, categoria QUA, 89 atividades e tempo por equipe na aba atual.
2. Plano do dia com histórico (dia fixo, evento, essenciais).
3. Desafios de qualidade com resultado e verificador; validades; autoclave.
4. Vínculo com o cadastro de equipamentos e leitura da troca de catálogo.
5. Tema claro (a plataforma já tem os dois temas), impressão A4 e PDF dos novos blocos, testes e Novidades.
