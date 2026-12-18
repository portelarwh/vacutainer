# CIL-03 · Checklist do dia por cota de período (design)

Estado: proposto, aguardando aprovação do responsável · 2026-12-17 · Linha 360° › Limpeza e organização (aba `cil`)

## Intenção

A equipe do 3º turno trabalha de segunda a sexta e tem atividades diárias, semanais e mensais. Hoje o responsável cadastra cada atividade com **nível mínimo (N1/N2/N3)** e, separado, com frequência em dias; o nível decide a lista e a frequência só alimenta o Plano do dia. Resultado: lista longa, dois campos para manter e nenhuma forma de dizer "2× por semana".

Pedido (17/12/2026): cadastrar cada atividade **uma vez, só com a frequência** ("quantas vezes por dia, semana ou mês"); todo dia o sistema gera o checklist **só com o que vence hoje**, alimentando semanais e mensais pelos dias úteis até todas serem cumpridas dentro do período. A folha impressa não pode ter 50 atividades para a equipe procurar o que vale hoje.

## Objetivos

1. Cadastro por cota: `vezes` + `periodo` (dia, semana, mês) ou "a cada X dias".
2. Checklist do dia = só o que vence hoje (diárias + parcela das semanais/mensais + atrasadas + essenciais).
3. Semanais e mensais **espalhadas** pelos dias úteis, com carga parecida por dia (nivelamento), respeitando tempo e pessoas do turno.
4. Atividade não cumprida no período fica **atrasada**, vem primeiro no dia seguinte e fica visível como "não cumprida no prazo".
5. Manter fácil: mudar a frequência em 1 clique na lista; ver a semana numa grade (agenda); catálogo agrupável por frequência.
6. Pronto para os Formulários e Checklists do ponto reaproveitarem "o que vence hoje" depois.

## Não objetivos

- Não mexe em OEE, paradas (inclusive 203 CIL), fórmulas, turnos ou nas demais estruturas (contrato 7).
- Não muda a execução formal por nível (N1/N2/N3 com executor, verificador e Center Line): continua como está.
- Não liga Formulários/Checklists ao catálogo agora; só deixa a função pronta (`cilVencemHoje`).
- Não apaga nada; não cria base nem `schemaVersion` novos.

## Anti-objetivos (seria falha mesmo que funcione)

- Folha do dia com atividade que não vence.
- Tudo semanal caindo na segunda-feira.
- Um segundo catálogo ou segunda lista para manter.
- Atividade sumir sem registro quando passa do prazo.

## Restrições

- `Plataforma.html` é a única fonte; mudança só aditiva no bloco `motor/linha`, bloco aditivo `cil` de `linha360-base.json` (operação `{k:'cil'}` idempotente; histórico de → para, auditoria; nunca apagar). Autorização: o pedido do responsável cobre os campos novos dentro do bloco `cil` (como no CIL-01/CIL-02).
- Itens e execuções antigos continuam válidos: item sem `periodo` é lido por `freq`/`diaSemana`/`evento` como hoje.
- Pessoa por ID (contrato 8); versão da plataforma e entrada em Administração › Novidades a cada entrega.
- Sem estado novo para o plano: o plano do dia é **calculado** (sem agenda gravada), então todas as estações veem o mesmo resultado.

## Abordagens consideradas

| | Como | Troca |
|---|---|---|
| **A (escolhida)** | Evoluir o Plano do dia existente: cota por período, dias úteis, nivelamento; folha do dia sai do plano | Regra de distribuição nova para testar; reaproveita itens, histórico, impressão |
| B | Grade semanal fixa (marcar atividade em cada dia) | Simples, mas manual e não se ajusta a faltas |
| C | Motor "Rotina" separado | Duplica itens e histórico |

Escolha do responsável: **A**.

## Design

### 1. Dados (campos novos no item; `CIL_CAMPOS_PLANO` ganha `vezes`, `periodo`)

- `periodo`: `'dia' | 'semana' | 'mes' | 'dias'`. `vezes`: inteiro ≥ 1 (para `dias`, `freq` continua sendo o "a cada X dias").
- Item sem `periodo` (semente e itens já criados) é interpretado: `evento`/`diaSemana` como hoje; senão `freq` 1 → 1×/dia, 7 → 1×/semana, 28–31 → 1×/mês, outro → "a cada `freq` dias".
- `freqTxt` é gerado ("2× por semana") quando o campo texto fica vazio.
- Semente v1.4: grava `vezes`/`periodo` nos 91 itens; **único conteúdo que muda: LUR-02 passa a 2×/semana** (o texto dele já diz isso). MET-01 fica "a cada 3 dias". As demais atividades não mudam de frequência.

### 2. Dias úteis e períodos

- Dia útil = dia em que `vacTurnosEm(dia)` devolve turno, menos dias "sem produção" e mais dias "extra" do calendário de produção do cadastro; se o calendário não puder ser lido, segunda a sexta. Referência de dia = data de **início do turno** (como hoje).
- Semana = segunda a domingo; mês = mês do calendário. Só dias úteis contam.

### 3. Quem vence hoje (função pura `cilVencemHoje(data, D)`, usada pelo Plano do dia)

1. **Diárias** (`dia`, `vezes`=1): sempre.
2. **Essenciais** (segurança, desafios de qualidade, liberação, registro): sempre, como hoje.
3. **Atrasadas**: cota do período anterior não cumprida (`vezes` − execuções feitas no período > 0) entram primeiro, marcadas "atrasada (semana de dd/mm)".
4. **Semanais/mensais** (`semana`/`mes`): `restante` = `vezes` − execuções feitas no período. Se `restante` ≥ dias úteis que restam (incluindo hoje), é **obrigatória hoje** (entra mesmo se estourar a capacidade, com aviso). As demais recebem um **dia-alvo**: empacotam-se por esforço (min × pessoas, maior primeiro; empate por código) no dia útil restante de menor carga, sem passar de hoje para trás; cada execução extra de `vezes`>1 respeita espaçamento mínimo de `⌊dias úteis do período ÷ vezes⌋` dias. Vence hoje quem tem dia-alvo ≤ hoje.
5. **Dia fixo da semana** e **evento (troca)**: regras de hoje, sem mudança; entram como pinadas na carga do dia.
6. **"A cada X dias"**: regra de hoje (intervalo desde a última).
7. Dentro do dia, o que não cabe em tempo/pessoas continua indo para "ficam para depois", na ordem da pontuação existente (pesos de CIL_PESOS preservados; o fator "atraso" passa a ser `restante ÷ dias úteis restantes`, limitado a 3, para itens por cota).

O dia-alvo é recalculado a cada leitura a partir do histórico (`cilHistAtiv`): sem gravar agenda, igual em todas as estações.

### 4. Folha e telas

- **Folha do dia** = Plano do dia atual (checklist por pessoa, organização por categoria/equipamento/grupo do CIL-02, A4), mostrando só `esc` + essenciais; cabeçalho com "n a vencer hoje · m atrasadas · k ficam para depois".
- **Cadastro do item:** "Frequência (dias)" vira **Quantas vezes + Por (dia/semana/mês/a cada X dias)**; "Nível mínimo" continua gravado, mas nasce por padrão da frequência (dia→1, semana→2, mês→3) e deixa de definir o que aparece na folha do dia.
- **Lista do catálogo:** agrupar por **frequência** (Diárias, Semanais, Mensais, A cada X dias, Por evento) como alternativa à categoria; frequência editável em 1 clique na linha (mesmo caminho de "Editar": validação, histórico, auditoria).
- **Agenda da semana** (leitura): linhas = atividades não diárias, colunas = dias úteis; célula = dia-alvo, ✓ feito, ! atrasada; barra de esforço por dia contra a capacidade do turno.
- **CSV:** colunas `vezes` e `periodo` no fim; CSV antigo sem elas funciona como hoje.

### 5. Relatório e exports

- `cilExports` ganha, por período fechado, `cumpridas`/`previstas` e a lista "não cumpridas no prazo" (calculado do histórico, sem gravar).
- Pendência sev 2 no Portal por atividade atrasada, pelo mesmo caminho de `cilPendencias`; sev 1 só onde já é hoje.

### 6. Entrega em fases (cada uma publicável)

1. Modelo e função pura `cilVencemHoje` + testes (diária, 1×/semana, 2×/semana, 1×/mês, atrasada, feriado, semana com 4 dias úteis, estação dupla).
2. Cadastro, CSV, semente v1.4 e grupo "por frequência" na lista.
3. Plano do dia e folha A4 usando a nova regra.
4. Agenda da semana e relatório de cumprimento + pendências.
5. Docs: FUNCIONALIDADES (CIL-03), LEIAME/ESPECIFICACAO do checklist, PENDENCIAS, Novidades.

## Decisões do projetista (conferir)

- Semana de segunda a domingo; só dias úteis contam; calendário de produção do cadastro quando legível, senão segunda a sexta.
- Nivelamento por esforço, determinístico e sem agenda gravada; o dia-alvo de uma pendente pode mudar de um dia para o outro se o histórico mudar.
- `nivel` continua gravado e usado pela execução formal e pelo CSV, mas não filtra a folha do dia.
- Os 17 itens N3 semanais da semente já são "dia fixo" ou "troca de catálogo": ficam como eventos, não entram na cota.
- Atrasada = cota do período anterior não cumprida, sem prazo máximo de acúmulo (aparece até ser feita; vira pendência sev 2).
- Itens com `parada: true` não ganham regra especial (como hoje).

## Aberto para o plano

- Confirmar na implementação como a Linha 360° lê o calendário de produção do cadastro (`vacCad().calendario`) e o fallback.
- Estabilidade do dia-alvo: se na prática variar demais, fixar o empacotamento no início do período.
