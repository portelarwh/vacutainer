---
name: criar
description: Desenvolve com agentes uma página, aba, módulo ou função nova da plataforma ou do Linha - medir o jeito atual, comparar 2 ou 3 protótipos, construir com teste, contestar e entregar em PR com antes e depois. Usar quando o pedido for "criar a página X", "novo módulo", "nova aba", "nova função". App de arquivo único fora da plataforma, use criar-apps; corrigir ou melhorar o que já existe, use /melhorar.
---

# Criar · página, módulo ou função nova

Altera código, em branch própria. O roteiro é o modo D do [ROTEIRO-AGENTES](../../../docs/auditoria/ROTEIRO-AGENTES.md); papéis, provas, parecer e integração são do [FLUXO-AGENTES](../../../docs/FLUXO-AGENTES.md).

## Pedido pronto

```text
/criar
Problema: [o que incomoda hoje]
Perfil e local: [quem usa e onde]
Meta: [número a atingir]
Não pode mudar: [regras]
Fora do escopo: [o que não entra]
```

Sem meta que se possa medir, não começa.

## Passos

| Passo | Quem | Sai |
|---|---|---|
| 1 · Medir hoje | Robô da simulação ou "não existe" | O antes: toques, tempo, erro e dado perdido |
| 2 · Protótipos | Autor, 2 ou 3 opções descartáveis, fora do repositório | Imagem e medida de cada opção |
| 3 · Escolher | O responsável, se o pedido disser "pare para eu escolher" ou se tocar item protegido. Sem isso, o coordenador com um consultor de desenho, que não será o juiz final | Opção, motivo registrado, plano em lotes, blocos e riscos |
| 4 · Construir | Autor, uma tarefa por vez, teste que falha primeiro | Um commit por tarefa |
| 5 · Medir de novo | As mesmas pessoas e a mesma semente | O depois. Dado perdido, duplicado ou fora do gabarito bloqueia |
| 6 · Fechar o candidato | Redator e autor: versão, Novidades, documentação e homologação | O commit que será julgado |
| 7 · Contestar e entregar | Caçador de defeito e juiz, que não participaram da escolha, e o coordenador | PR com antes e depois |

## O que uma página ou módulo novo exige

- Aparência: skill `padrao-visual`, com a varredura. Tela nova: skill `criar-apps`; `CLAUDE.md` e o Design System prevalecem.
- Código só em blocos do `Plataforma.html`, por `node scripts/bloco.mjs`. Reaproveite `comum/*` antes de criar outra implementação.
- Módulo grava só as suas bases e lê os exports dos outros (contrato 1). Base nova já nasce com `schemaVersion` (contrato 10).
- **Formato de base, fórmula, turno, parada ou permissão: decisão explícita do responsável** antes de construir (contrato 7).
- Teste registrado na lista, regra em `docs/FUNCIONALIDADES.md`, mapa do `CLAUDE.md`, Novidades e checklist de homologação.

## Equipe

Investigador, autor e especialista em testes (se há cálculo ou dados) no modelo mais capaz; redator no econômico; consultor de desenho, caçador e juiz em contexto novo.

## Não faz

- Não muda o escopo. Meta não atingida em duas voltas: leve os números ao responsável.
- Protótipo não entra no repositório.
