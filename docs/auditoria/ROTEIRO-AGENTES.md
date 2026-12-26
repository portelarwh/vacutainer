# Roteiro · agentes simulados para auditar e desenvolver

Estado: proposta · atualizado 2026-12-26

Papéis, modelo por papel, parecer, PR e merge seguem o [FLUXO-AGENTES](../FLUXO-AGENTES.md); onde os dois divergem, vale ele. Este roteiro cuida da simulação com pessoas fictícias.

Um roteiro, dois modos. A base (pessoas, cenários, gabarito, juiz) é a mesma.

| Modo | Quando usar | Altera código? | Termina em |
|---|---|---|---|
| **A · Auditar** | Saber o que está errado, faltando ou difícil de usar | Não | Relatório e perguntas ao responsável |
| **D · Desenvolver** | Criar ou melhorar uma função | Sim, em branch própria | PR rascunho com antes × depois |

Achado do modo A vira entrada do modo D. Os dois não rodam juntos no mesmo ciclo: quem audita não corrige.

## 1. Base comum

| Peça | Fonte |
|---|---|
| Pessoas, meios, jeitos de lançar, cenários SIM-* e medidas de uso | [ROTEIRO-SIMULACAO-CAMPO](ROTEIRO-SIMULACAO-CAMPO.md), seções 2 a 6 |
| Varredura dos cálculos | skill [auditoria-motores](../../.claude/skills/auditoria-motores/SKILL.md) |
| Contratos protegidos | [CLAUDE.md](../../CLAUDE.md), 1 a 10 |
| Aparência | skill [padrao-visual](../../.claude/skills/padrao-visual/SKILL.md) |
| Comandos de teste | [COMECE-AQUI](../COMECE-AQUI.md) |

**Gerador de pessoas, gabarito e robô:** [testes/simulacao](../../testes/simulacao/LEIAME.md), com 10 pessoas no Linha (Operação e Manutenção). O LEIAME lista o que ainda não cobre. Validar com 10 pessoas antes de usar 50.

**Simulador do Linha** (Administração › Cadastros › Apps de celular): serve para tela, navegação e envio até a caixa da Importação. Ele recusa gravar nas bases, de propósito. Gravação e consolidação se testam com a pasta fictícia (`testes/plataforma/pasta-ficticia.cjs`).

### Regras dos dois modos

- Só dados fictícios, sem internet, relógio e semente fixos.
- O esperado sai do **gabarito** (o que cada pessoa lançou), nunca da tela.
- Mudar fórmula, turno, classificação de parada ou estrutura de base: parar e perguntar (contrato 7).
- Antes de começar, conferir se outro chat ou PR usa os mesmos blocos ou a mesma versão. Se usar, avisar o responsável.
- Registrar o commit, a semente e a quantidade de pessoas. Sem isso, a rodada não se repete.

## 2. Papéis

| Papel | Faz | Não faz |
|---|---|---|
| **Coordenador** | Divide, junta, decide dúvidas técnicas e registra a decisão | Não aprova o próprio trabalho |
| **Pessoas simuladas** | Executam as tarefas do seu perfil e registram toques, tempo e erro | Não leem o código antes de usar a tela |
| **Auditor** (modo A) | Cuida de uma frente e traz achado com prova | Não corrige |
| **Construtor** (modo D) | Faz uma tarefa, com teste | Não muda o escopo |
| **Juiz** | Reexecuta a prova e dá o veredito | Não julga o que ele mesmo fez |

Até 10 agentes por rodada. As 50 pessoas são roteiros do gerador, não 50 agentes.
Dois construtores nunca editam `Plataforma.html` ao mesmo tempo.

### Veredito do juiz

| Alvo | Vereditos | Critério |
|---|---|---|
| Achado | Confirmado · Refutado · Suspeita | Só é Confirmado se o juiz reproduziu. Suspeita vai em lista separada |
| Tarefa | Aprovada · Devolvida | Atende ao pedido, respeita os contratos, tem teste que falha antes e passa depois |

Tarefa devolvida 2 vezes: sai do lote, com o motivo registrado, e o resto segue.

## 3. Modo A · Auditar

1. **Preparar.** `git status` limpo, commit anotado, build e testes. Registrar o que já falhava.
2. **Dividir.** Um auditor por frente:

| Frente | Cobre |
|---|---|
| A1 Motores | Cálculo, duplicidade, ausência virando zero, divergência entre telas |
| A2 Contratos | Os 10 contratos, um por um, com prova |
| A3 Linha | Operação, Manutenção, Gestão e Checklist; 3 perfis; 360 e 320 px; online e offline |
| A4 Simulação de campo | Cenários SIM-* e a frente de Indicadores |
| A5 Visual e uso | Varredura visual e tarefa completa por perfil |
| A6 Documentação | `npm run auditar:docs` e doc × código |

3. **Julgar.** O juiz confere cada achado. Repetidos viram um só, com todas as origens.
4. **Relatar.** Formato na seção 8 do [ROTEIRO-SIMULACAO-CAMPO](ROTEIRO-SIMULACAO-CAMPO.md).

**Entregas:** `Relatórios Atualizações/<data>-auditoria-agentes.md` e `.csv`, perguntas ao responsável e correções sugeridas em lotes.

**Pronto quando:** toda frente está como coberta ou não coberta com motivo, e todo achado tem veredito.

## 4. Modo D · Desenvolver

### D1. Entrada
Preencher a ficha. Sem meta que se possa medir, não começa.

| Campo | Exemplo |
|---|---|
| Problema | Operador demora para lançar parada |
| Perfil e local | Operador, celular de 320 px, sem internet |
| Meta | Até 3 toques, sem campo digitado |
| Não pode mudar | Classificação de paradas |
| Fora do escopo | Relatórios |

### D2. Medir hoje
As pessoas simuladas fazem a tarefa na versão atual: toques, tempo, erro, abandono e dado perdido. Esse é o **antes**. Função nova: medir o jeito atual de resolver o problema, ou registrar "não existe".

### D3. Protótipo e plano
- 2 ou 3 opções, testadas com as mesmas pessoas e a mesma semente.
- Protótipo é descartável e não entra no repositório.
- Entregar: imagem de cada opção, medidas, recomendação, plano em lotes, blocos afetados e riscos.

**Parada única: o responsável escolhe a opção e aprova o plano.** Depois disso, seguir sem chamá-lo entre as tarefas.

### D4. Construir
Uma tarefa por vez:
1. Teste que falha.
2. Mudança menor possível, por `node scripts/bloco.mjs`.
3. Teste passa, build passa.
4. O juiz aprova ou devolve.
5. Um commit por tarefa.

### D5. Simular de novo
Mesmas pessoas e semente do D2, mais os cenários SIM-* dos fluxos afetados.

| Resultado | Ação |
|---|---|
| Meta atingida e nada piorou | Ir para D6 |
| Meta não atingida | Uma nova volta em D4. Se falhar de novo, levar os números ao responsável |
| Dado perdido, duplicado ou número diferente do gabarito | Bloqueia a entrega até corrigir |

### D6. Entregar
- Regressão completa e revisão geral por um juiz que não participou das tarefas.
- Novidades da versão, documento do módulo e checklist de [homologação](../../homologacao/LEIAME.md).
- PR rascunho com a tabela antes × depois, as decisões tomadas e o que ficou de fora.

### Parar e chamar o responsável
- Contrato, fórmula ou estrutura de base precisa mudar.
- Ação irreversível ou risco de segurança. PR, CI e merge estão autorizados (2026-12-22).
- O plano aprovado não resolve o problema.

## 5. Limites

Pessoa simulada acha erro, toque a mais e dado perdido. O tempo dela serve para comparar versões, não para prever o tempo real. Ela não prova que o operador entende ou aceita a tela.
Aparelho físico, Drive real, pasta de rede e duas estações ficam para a homologação do responsável.

## 6. Prompts prontos

**Auditar**
```text
Rode o docs/auditoria/ROTEIRO-AGENTES.md no modo A (Auditar), com agentes em paralelo.
Versão: [3.2.xxx] · Frentes: [todas, ou A1, A3...] · Pessoas: [10 ou 50]
Só leitura. Antes de começar, diga o custo estimado.
```

**Desenvolver**
```text
Rode o docs/auditoria/ROTEIRO-AGENTES.md no modo D (Desenvolver), com agentes.
Problema: [o que incomoda hoje]
Perfil e local: [quem usa e onde]
Meta: [número a atingir]
Não pode mudar: [regras]
Pare no D3 para eu escolher a opção.
```
