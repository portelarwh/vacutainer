# 01 · Descoberta e escopo

## Perguntar pouco

Máximo 3 perguntas, só o que não dá para deduzir do repositório ou do pedido. Depois resuma em 4 linhas (nome, tarefa, quem usa onde, o que aparece ao abrir) e siga sem pedir aprovação.

Perguntas que mais mudam o resultado, nesta ordem:

1. **Quem usa, onde e com o quê?** (de luva, em pé, tablet fixo, celular pessoal, TV a 4 m). Decide alvo de toque, tema e offline.
2. **Qual é a tarefa de 10 segundos?** (apontar uma parada, ver se a linha está na meta, marcar o remédio). Esta tela é a principal.
3. **De onde vêm os dados e quem os corrige?** (digitado, importado do SAP, máquina). Decide origem, conciliação e permissão.

Se for app novo dentro de um produto existente: não pergunte o que o repositório responde (marca, cores, perfis, padrão de dados).

## O que cabe

**Pessoal:** registrar, acompanhar, organizar, consultar uma rotina de uma pessoa (hábitos, gastos, estoque da despensa, treino, checklist de viagem).

**Industrial:** apontamento de produção/parada/refugo, checklist e auditoria em camadas, Andon e gestão visual, OEE e perdas, TPM/manutenção, kaizen e ações, passagem de turno, formulários A4, consulta de ordem/lote/equipamento.

## O que não cabe (diga com clareza e ofereça a versão que cabe)

- Cobrança, pagamento, loja.
- Notificação push, SMS, WhatsApp e e-mail automático, alarme sonoro garantido (um navegador não garante).
- Controle em tempo real de máquina ou **função de segurança** (parada de emergência, intertravamento). Isso é CLP/SIS, nunca página web.
- Integração com sistema por senha/API que a pessoa não controla.
- Vídeo, arquivos grandes, app de loja.
- Cálculo regulado ou validado (protocolo de validação, liberação de lote) sem especificação e responsável.

Exemplo de resposta: "Um app onde meus clientes marcam horário" → "Cliente entrando não cabe. Cabe a sua agenda de atendimentos, que mostra o dia, a semana e quanto faturou."

## Personas industriais (cada uma vê coisa diferente)

| Persona | Quer | Tela | Não quer |
|---|---|---|---|
| Operador | registrar rápido, sem errar | lançamento: 1 ação grande, padrão preenchido | digitar texto, navegar |
| Líder | ver o turno agora e agir | situação do turno, paradas abertas, pendências | tabela longa |
| Supervisor | comparar linhas/turnos, priorizar | tendência, Pareto de perdas, ações | número sem causa |
| Engenharia | investigar | filtros, drill-down, exportação | dado agregado sem origem |
| Gerente | desvio vs. meta e prioridade | 3–5 KPIs, resumo | detalhe operacional |

Uma tela para todos serve a ninguém. Perfil decide **o que aparece primeiro**, não quem pode ver o dado (isso é permissão).

## Critérios de aceite (escreva antes de codar, 3 a 6 linhas)

Formato: "Dado X, quando Y, então Z em ≤ N toques". Exemplos:

- Operador abre o app e registra uma parada em ≤ 3 toques, sem digitar texto.
- Sem rede, o registro fica "pendente" e sobe sozinho quando a rede volta, sem duplicar.
- Se o turno não tem dado, a tela diz "Sem dado", não "0".
- Exportar CSV abre no Excel brasileiro com acentos e `;`.

## Contar cliques e campos

Para cada tarefa frequente: nº de toques e campos hoje (papel/planilha) × no app. Meta: menos que hoje. Corte campo que ninguém usa. Preencha o que dá para saber (data, turno, linha, usuário, último valor). Cada pergunta ao operador custa tempo de produção.

## Saída desta etapa

A **Ficha do app** do `SKILL.md`, mais os critérios de aceite.
