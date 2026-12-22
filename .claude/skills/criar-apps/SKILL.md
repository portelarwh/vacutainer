---
name: criar-apps
description: Cria, redesenha ou revisa apps web de arquivo único para uso pessoal ou industrial (chão de fábrica, MES, apontamento, OEE, Andon, checklist, dashboard). Decide perfil, arquitetura, dados, design (espaçamento, tipografia, cor, alvo de toque), segurança e verificação, com molde testado e verificador automático. Usar quando pedirem para criar app, tela, formulário ou painel, ou para deixar um app bonito, rápido e confiável. Não usar para planilha, slide ou site de marketing.
---

# Criar apps · pessoal e industrial

Funciona igual em Claude Code, Codex e outros agentes: só usa arquivos e comandos de shell.

## Precedência

1. O pedido atual.
2. `AGENTS.md`, `CLAUDE.md` e `docs/` do repositório. Se o app pertence a um produto existente, as regras dele vencem (no Vacutainer: Plataforma.html único, contratos do CLAUDE.md, [DESIGN_SYSTEM](../../../docs/DESIGN_SYSTEM.md), skill `padrao-visual`).
3. Esta skill.

Conflito entre 2 e 3: siga 2 e diga em uma linha.

## Fluxo (cada passo tem uma saída; não pule)

| # | Passo | Saída | Ler |
|---|---|---|---|
| 0 | Contexto: ler regras do repo, apps parecidos, dados reais | lista do que já existe e deve ser reusado | — |
| 1 | Descobrir: até 3 perguntas, só o que falta | **Ficha do app** (abaixo) | `referencias/01-descoberta.md` |
| 2 | Arquitetura: nível de dados, offline, login, perfis | decisões D1–D6 na ficha | `referencias/02-arquitetura-dados.md` |
| 3 | Modelo de dados | esquema + regras (ID, tempo, vigência, ausência) | `molde/schema-*.sql` |
| 4 | Design: tokens, telas, estados | wireframe em texto de cada tela | `referencias/03-design.md` |
| 5 | Construir a partir do molde, em passos pequenos | app que abre e roda | `molde/molde-app.html` |
| 6 | Verificar | saída do verificador + 3 prints + checklist | `referencias/05-qualidade-entrega.md` |
| 7 | Entregar | versão, manual de 1 página, backup/restauração testados | `referencias/05-qualidade-entrega.md` |

Não peça aprovação a cada passo. Pare só se algo for ambíguo de verdade ou irreversível. Apps industriais: leia também `referencias/04-industria.md` no passo 1.

## Ficha do app (preencha em 8 linhas antes de codar)

```
Nome / prefixo:        ...
Perfil:                pessoal | industrial
Quem usa e onde:       (operador de luva em pé, líder no tablet, só eu no celular...)
Tarefa principal:      verbo + objeto, em ≤ 3 toques
O que vê ao abrir:     (1 número + 1 lista; o resto sob demanda)
Dados e origem:        digitado | importado | máquina | IA
D1 Dados: N1 local · N2 nuvem (Supabase) · N3 pasta de arquivos
D2 Offline: sim/não   D3 Login: nenhum/código/senha   D4 Perfis   D5 Impressão/PDF   D6 Aparelho
```

## Escolha do perfil (define os padrões)

| | Pessoal | Industrial |
|---|---|---|
| Alvo de toque | 48 px (crítico 56) | **56 px** (crítico **72**), 16 px entre alvos |
| Tema | escolha pela luz de uso; escuro só se for à noite/pouca luz | **claro, neutro**; cor só para estado |
| Rede | assume boa | **assume instável**: offline-first |
| Dados | 1 pessoa, N aparelhos | N pessoas, perfis, trilha de auditoria |
| Registro | editável com Desfazer | **append-only**: corrige-se com novo registro |
| Cliques | poucos | **o mínimo possível**; padrão = último valor usado |
| Dependências externas | aceitáveis com fallback | **nenhuma** (fonte, ícone, lib: tudo embutido) |

## Regras inegociáveis

1. **Ausência não vira zero.** Sem dado: "—" e texto "Sem dado". `NULL` no banco.
2. **Erro não é "vazio".** Carregando, vazio, erro e versão incompatível são 4 telas diferentes.
3. **Nunca perder dado em silêncio.** Falha ao gravar aparece, fica pendente e o usuário consegue exportar.
4. **Todo texto vindo de dado passa por `esc()`.** Sem exceção.
5. **Só chave pública no navegador.** Segurança fica no banco (RLS), não na tela.
6. **Pessoa = ID**, nome é rótulo. **Códigos e ordens são texto** (zero à esquerda importa).
7. **Fórmula em um lugar só**, função pura, com teste. Não mude fórmula de negócio sem autorização.
8. **Cor nunca sozinha**: sempre com texto ou ícone. Verde/amarelo/vermelho só para resultado × meta.
9. **Nada abaixo de 12 px. Campo a 16 px. Zoom do usuário liberado.**
10. **Espaço só na escala 4 · 8 · 12 · 16 · 24 · 32.** Tokens, nunca número solto.
11. **Aditivo antes de reescrever.** Mexa no mínimo; preserve o que funciona.
12. **Nada de 100vh** (use `100dvh`), `alert()`, emoji como ícone, `user-scalable=no`.

## Evitar (resumo; lista completa em `referencias/03-design.md` e `04-industria.md`)

- Dashboard com 15 cartões iguais. Mostre 3–5 números que provocam ação.
- Cartão dentro de cartão. Barra colorida só num lado do cartão. Texto em gradiente. Sombra dura.
- Modal para o que não precisa interromper. Confirmação "Tem certeza?" onde Desfazer resolve.
- Placeholder no lugar de rótulo. Botão só com ícone e sem nome.
- Ranking de pessoas. Meta única para todas as linhas. OEE sem mostrar as perdas.
- Sincronização bidirecional feita à mão sem necessidade. Prefira um escritor único por registro.
- Chave secreta no HTML. Tabela sem RLS. Confiar na validação do front.

## Verificar (obrigatório antes de dizer "pronto")

```bash
node .claude/skills/criar-apps/scripts/verificar-app.mjs <app.html> [--industrial]
```

Depois olhe a tela renderizada em **360, 390 e 1280 px** (Playwright já está instalado no ambiente: `chromium.launch()`). Para app de TV/Andon, também 1920 px. O verificador acha o que é medível; só olho acha hierarquia, ritmo e densidade ruins. Se não rodou, diga que não rodou.

## Molde

`molde/molde-app.html` é um app completo e funcionando: tokens, abas, KPI, lista, folha de lançamento, validação, Desfazer, exportação CSV/JSON, 4 estados, tema claro/escuro, perfil pessoal/industrial. Copie, troque o contrato `APP` e as telas, mantenha os tokens e a camada `Store`. `molde/schema-pessoal.sql` e `schema-industrial.sql` foram executados em Postgres 16 (rodada dupla e testes de RLS).

## Exemplo resolvido

`exemplos/apontamento-paradas/` é a skill aplicada de ponta a ponta num app industrial (tablet fixo, luva, Wi-Fi instável): [FICHA](exemplos/apontamento-paradas/FICHA.md) (passos 1–2), `index.html`, `regras.test.mjs` (13 testes das regras puras, `node --test`), `e2e.cjs` (60 checks no navegador: offline, reenvio sem duplicar, backup, base corrompida, XSS, cota cheia, alvos, responsivo) e [MANUAL](exemplos/apontamento-paradas/MANUAL.md). Copie o padrão: regras num bloco `<script id="regras">` carregável pelo teste; eventos append-only; estado derivado.

## Depois de pronto

Mudança = mesma arquitetura, edição mínima, verificador de novo. Mudou tabela: migração incremental (`add column if not exists`). Nunca apague dado ou tabela sem pedido explícito.
