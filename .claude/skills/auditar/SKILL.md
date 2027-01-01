---
name: auditar
description: Auditoria completa e só de leitura da plataforma com agentes em paralelo, um auditor por frente (motores, contratos, Linha, simulação de campo, visual e uso, documentação) e um juiz, terminando em relatório e perguntas ao responsável. Usar quando o pedido for "auditoria completa", "auditem a plataforma", "varredura geral" ou "o que está errado ou faltando". Só os cálculos, use auditoria-motores.
---

# Auditar · cobertura completa, sem corrigir

**Só leitura.** Quem audita não corrige. O roteiro é o modo A do [ROTEIRO-AGENTES](../../../docs/auditoria/ROTEIRO-AGENTES.md); papéis, modelo e parecer são do [FLUXO-AGENTES](../../../docs/FLUXO-AGENTES.md).

## Pedido pronto

```text
/auditar frentes [todas | A1 a A6] · versão [x] · pessoas [10 | 50]
Antes de começar, diga o custo estimado.
```

## Equipe

| Frente | Auditor usa |
|---|---|
| A1 Motores | Skill `auditoria-motores` |
| A2 Contratos | Os 10 contratos do `CLAUDE.md`, um por um, com prova |
| A3 Linha | Operação, Manutenção, Gestão e Checklist, por perfil |
| A4 Simulação de campo | [ROTEIRO-SIMULACAO-CAMPO](../../../docs/auditoria/ROTEIRO-SIMULACAO-CAMPO.md) e o robô |
| A5 Visual e uso | Só os passos 1 a 3 da skill `padrao-visual` (varrer e comparar, sem editar) e `node scripts/varredura-visual.mjs` |
| A6 Documentação | Skill `revisar-docs` e `npm run auditar:docs` |

Modelo e esforço, pela seção A do fluxo: A1 a A4 como o caçador de defeito (se a A1 usar a skill `auditoria-motores`, vale o esforço dela), A5 e A6 como o redator. Um juiz, em contexto novo, confere cada achado. Até 10 agentes por rodada.

## Passos

1. **Preparar.** Árvore limpa, commit anotado, build. Registre o que já falhava.
2. **Dividir.** Cada auditor recebe só a sua frente e a ficha do fluxo. Não lê os achados dos outros.
3. **Julgar.** Confirmado só se o juiz reproduziu. Refutado sai. Suspeita vai em lista separada.
4. **Relatar.** `Relatórios Atualizações/<data>-auditoria-agentes.md` e `.csv`.

## Entrega

Relatório, perguntas ao responsável e correções sugeridas em lotes. **Pronto quando** toda frente está coberta, ou não coberta com o motivo, e todo achado tem veredito.

## Não faz

- Não corrige nem abre PR de código. Achado confirmado vai para `PENDENCIAS.md` e entra no `/melhorar`.
- Não roda junto com `/criar` ou `/melhorar` no mesmo ciclo.
