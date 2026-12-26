---
name: revisar
description: Revisão independente de uma mudança ou versão (PR, commit ou branch) com caçador de defeito e juiz em contexto novo, terminando num parecer de aprovar, devolver ou inconclusivo. Usar quando o pedido for "revisem o PR", "revisão da versão", "parecer independente", "contraponha esta mudança" ou para conferir o parecer de outro agente. Não edita nem faz merge. Mudança só de documentação, use revisar-docs; diagnóstico só de cálculo, use auditoria-motores.
---

# Revisar · parecer independente de uma mudança

**Só leitura.** Não edita e não faz merge. Regras comuns: [FLUXO-AGENTES](../../../docs/FLUXO-AGENTES.md), seções A, C e D.

## Pedido pronto

```text
/revisar [PR n | commit | versão x] · risco [texto | comportamento | cálculo, acesso, dados]
```

## Equipe

Caçador de defeito e juiz, os dois em contexto novo e com o modelo mais capaz. Nenhum deles desenhou a solução nem escreveu o teste de aceite. Sem isso, a revisão fica pendente.

## Passos

1. **Antes de ver a solução**, o juiz define o próprio caso a partir do pedido e do contrato.
2. Lê a diferença inteira no commit exato do candidato final, já com versão, Novidades e documentação. Sem commit, identifica o estado pela base e pelos hashes dos arquivos.
3. Executa a prova do autor e a sua: falha antes, sucesso depois e um controle.
4. O caçador roda os ensaios ★ que a mudança toca, diz por que deixou os outros de fora e procura o mesmo erro nos outros módulos e consumidores. Em revisão de versão, roda os quatro.
5. O juiz escreve o parecer no formato da seção D.

## Entrega

Parecer com veredito **aprovar**, **devolver** ou **inconclusivo**, no PR, com o commit julgado. Ele vale só para esse commit. Cada achado é reproduzido, simulado ou apenas lido.

**Bloqueia:** erro de cálculo, perda ou duplicação, acesso indevido, quebra de contrato, alteração sem autorização e prova obrigatória inconclusiva.

## Parecer de outro agente

Reproduza antes de aceitar ou de recusar. Só o que se confirmou vai para `PENDENCIAS.md`. Se ele achou o que esta revisão não viu, registre por quê.

## Não faz

- Não corrige: devolve ao autor (`/melhorar`) e reavalia a diferença.
- Comentário pela conta do autor documenta, mas não é aprovação independente no GitHub.
