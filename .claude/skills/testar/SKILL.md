---
name: testar
description: Testa a plataforma pronta com agentes, sem mudar código - caçador de defeito, pessoas simuladas e scripts, terminando numa lista de defeitos com prova. Usar quando o pedido for "testem a plataforma", "testar o módulo X", "procurem defeito", "teste de uso" ou antes de um piloto. Não corrige; o achado confirmado vira entrada do /melhorar.
---

# Testar · achar defeito na plataforma pronta

**Só leitura.** Não edita `Plataforma.html`, base nem teste existente. Regras comuns (papéis, modelo por papel, provas e parecer): [FLUXO-AGENTES](../../../docs/FLUXO-AGENTES.md).

## Pedido pronto

```text
/testar [tudo | módulo | fluxo] · versão [x] · profundidade [rápida | completa] · pessoas [10 | 50]
```

## Equipe

| Papel | Faz |
|---|---|
| Caçador de defeito | Os quatro ensaios ★ da seção C do fluxo, no modo normal, em todos os módulos e abas do alvo. Contexto novo, sem ler `PENDENCIAS.md` |
| Pessoas simuladas | São o robô (`node testes/simulacao/robo.cjs`), não agentes. Ele cobre Operação e Manutenção do Linha, em 412 e 320 px, e conta toques e recusas, não segundos |
| Juiz | Reproduz cada achado antes de entrar no relatório. Repetidos viram um só |

## Passos

1. **Preparar.** Anote commit e semente. `npm run build`. Para a regressão, use o resultado do CI da `main` no mesmo commit em vez de rodar tudo de novo. Registre o que já falhava.
2. **Ensaios ★.** Armazenamento, arquivo recebido, gravação e preferência.
3. **Uso.** Robô da simulação e os cenários SIM-* dos fluxos do alvo ([ROTEIRO-SIMULACAO-CAMPO](../../../docs/auditoria/ROTEIRO-SIMULACAO-CAMPO.md), seções 4 a 6). O esperado sai do gabarito, nunca da tela. O que o robô não cobre está em "Ainda não cobre" do [LEIAME da simulação](../../../testes/simulacao/LEIAME.md): o caçador faz esses fluxos pela tela ou o relatório diz "não coberto", com o motivo.
4. **Julgar.** Cada achado fica reproduzido, simulado ou apenas lido.
5. **Relatar.** Formato da seção 8 do mesmo roteiro, em `Relatórios Atualizações/<data>-teste-agentes.md`.

| Profundidade | Cobre |
|---|---|
| Rápida | Ensaios ★ e o robô com a semente padrão |
| Completa | Mais: os cenários SIM-* e, pela tela, o que o robô não cobre no alvo (líder, Indicadores, Checklist, plataforma no computador), com e sem rede |

## Entrega

Lista de defeitos com passos, esperado e observado, classe, impacto, módulo, commit e semente. O que não foi coberto aparece com o motivo.

## Não faz

- Não corrige. Achado confirmado vai para `PENDENCIAS.md`, pelo coordenador, e entra no `/melhorar`.
- Não declara homologação em aparelho físico, pasta de rede, duas estações ou Outlook (`AGENTS.md`).
