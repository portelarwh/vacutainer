---
name: melhorar
description: Corrige um defeito ou melhora uma função que já existe na plataforma ou no Linha, com a equipe mínima pelo risco, do teste que falha até o PR e o merge. Usar quando o pedido for "corrija", "melhore", "ajuste", "resolva o item X das pendências" ou quando um achado de /testar, /revisar ou /auditar precisa virar código. Página ou módulo novo, use /criar.
---

# Melhorar · corrigir ou evoluir o que já existe

Altera código, em branch própria. Segue a **Rotina** do [FLUXO-AGENTES](../../../docs/FLUXO-AGENTES.md) do começo ao fim.

## Pedido pronto

```text
/melhorar
Quero que [pessoa] consiga [resultado]. Preserve [restrição].
Entregue até [mudança local | PR | merge]. Decisões já aprovadas: [itens].
```

## Equipe pelo risco

A da **Rotina** do fluxo, com o modelo e o esforço da seção A.

## Passos

1. **Investigar.** Prove o problema, a causa e a menor mudança. Causa incerta: um investigador separa duas hipóteses com um ensaio.
2. **Construir.** Reserve os blocos na fila. Teste que falha pela causa esperada, correção e o mesmo teste verde. Procure o mesmo erro nos outros módulos e consumidores.
3. **Fechar o candidato.** Versão reservada pelo coordenador, Novidades, documentação e homologação (redator) entram antes da revisão. Só aparência: skill `padrao-visual`.
4. **Antes de enviar.** As três conferências da seção C. Um envio por rodada.
5. **Codex e CI juntos**, correção num envio só e parecer pelo `/revisar` no commit final (passos 3 a 5 da Rotina).
6. **Integrar.** O coordenador roda a trava de merge (passo 6 da Rotina).

## Entrega

PR com falha antes e sucesso depois, parecer do juiz e a tabela curta: PR, situação, próximo passo e o que depende do responsável.

## Não faz

- Não muda fórmula, turno, parada, permissão nem formato de base sem decisão explícita: prepare a prova, isole a pergunta e siga nas outras frentes.
- Não fecha defeito pelo exemplo: só depois de testar a regra inteira.
