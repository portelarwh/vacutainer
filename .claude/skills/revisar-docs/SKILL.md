---
name: revisar-docs
description: Audita e enxuga a documentação do projeto (CLAUDE.md, AGENTS.md, docs/, PENDENCIAS.md, skills, LEIAMEs) para que seja consistente, concisa e sem conflito entre arquivos. Usar quando o pedido for "revisar a documentação", "limpar os MDs", "achar conflito/inconsistência nos docs", antes de abrir PR que altere .md, ao fechar uma versão, ou quando um doc novo for proposto. Só trata documentação; nunca altera Plataforma.html, fórmulas, contratos nem testes.
---

# Revisar docs · uma verdade por assunto

Objetivo: **nenhum fato escrito em dois lugares**. Documento duplicado, velho ou sem dono vira conflito, e conflito vira erro de desenvolvimento. Esta skill acha, classifica e propõe. Só aplica depois do "ok" do responsável.

## Regra de ouro

- **Um fato, um dono.** Os outros arquivos apontam com link; não copiam.
- **Fato mutável não se escreve à mão** (versão, contagem de testes, lista de blocos): aponta-se a fonte.
- **Doc tem estado e data.** Vigente, proposta ou histórico. Sem isso, ninguém sabe em qual confiar.

## Quem vence num conflito

1. Instrução explícita e datada do responsável.
2. Contratos do `CLAUDE.md` (1 a 10).
3. O que o código, os testes e o `package.json`/HTML realmente fazem (fato verificável).
4. Docs vigentes.
5. Históricos e relatórios (`DECISOES-HISTORICAS`, `BASE-LIMPA`, `CONSOLIDACAO`, `docs/superpowers/`, `Relatórios Atualizações/`).

**Doc contra código:** corrige o doc. **Código contra contrato do CLAUDE.md:** NÃO decide sozinho. Levanta ao responsável (contrato 7: nada de fórmula, madrugada, paradas ou estrutura de base sem autorização).

## Dono de cada assunto

| Assunto | Dono único |
|---|---|
| Contratos protegidos e mapa do código | `CLAUDE.md` |
| Procedimento do agente | `AGENTS.md` |
| Por onde começar, comandos | `docs/COMECE-AQUI.md` |
| Visual e componentes | `docs/DESIGN_SYSTEM.md` (+ skill `padrao-visual`) |
| Marca | `docs/BD_Dashboard_Brand_Guidelines.md`, `docs/MARCA.md` |
| Arquitetura atual / requisitos | `docs/ARQUITETURA.md` / `docs/ARQUITETURA-REQUISITOS.md` |
| Regras de negócio | `docs/REGRAS_DE_NEGOCIO.md` |
| Integração entre módulos | `docs/CONTRATO-MOTORES.md` |
| Pendências | `PENDENCIAS.md` (nasce e morre lá) |
| Decisão já tomada ou recusada | `docs/DECISOES-HISTORICAS.md` |
| O que saiu | `docs/BASE-LIMPA.md`, `docs/CONSOLIDACAO.md` |
| Versão da plataforma e novidades | `NOVIDADES` em `motor/portal` (a 1ª entrada é a versão real) |
| Cada módulo | o doc do módulo, ligado no `COMECE-AQUI` |

Assunto novo sem dono: criar o doc **e** ligar no `COMECE-AQUI` no mesmo commit.

## Roteiro

1. **Inventariar.** Rodar e guardar a saída no scratchpad:
   ```bash
   node scripts/auditar-docs.mjs --saida <scratchpad>/docs-antes.md
   ```
   Cobre: link e âncora quebrados, órfãos, tamanho, caminho citado que não existe, código/teste/HTML apontando para doc inexistente, versão errada, contagem divergente, parágrafo duplicado, doc sem `Estado:`. Código de saída 1 = tem erro.
2. **Classificar cada doc** em uma só classe: **Vigente · Plano · Histórico · Relatório · Duplicado**.
3. **Cruzar com a realidade.** O script não pega isto; conferir à mão:
   - IDs `data-vac-source` do mapa do `CLAUDE.md` × `grep -o 'data-vac-source="[^"]*"' Plataforma.html | sort -u`.
   - Comandos `npm run …` nos docs × `package.json`.
   - Nomes de scripts, motores, abas e bases citados × o que existe.
   - Número de suítes e testes × `testes/tudo.js`.
   - Contrato do `CLAUDE.md` × `AGENTS.md`, `COMECE-AQUI`, `REGRAS_DE_NEGOCIO`, `CONTRATO-MOTORES` (a mesma regra dita diferente?).
4. **Decidir por doc**, uma ação só:
   - **Manter** (vigente e único).
   - **Fundir** (dois sobre o mesmo assunto → um dono; o outro vira link).
   - **Enxugar** (tirar log de versão, passo a passo já feito, texto repetido).
   - **Arquivar** (histórico útil → `docs/historico/`, com `git mv`, e `Estado: histórico`).
   - **Apagar** (sem leitor e sem referência; o Git guarda).
5. **Propor.** Entregar a tabela abaixo. **Parar e esperar o ok.**
6. **Aplicar em lotes pequenos**, um commit por tipo (links, arquivar, fundir, enxugar). Usar `git mv` para mover.
7. **Reverificar.** Rodar o script de novo (0 erros, avisos só os aceitos), `npm run build`. Se mexeu em `NOVIDADES`, o teste `novidades`.
8. **Registrar.** Resultado em 5 linhas no PR: o que fundiu, arquivou, apagou, o que ficou para decisão.

## Formato da proposta

| Arquivo | Classe | Problema | Ação | Risco |
|---|---|---|---|---|
| docs/X.md | Duplicado | repete Y §3 | Fundir em Y | baixo |

Depois da tabela: **decisões que só o responsável toma** (conflito com contrato, apagar histórico, mudar o dono de um assunto).

## Antes de mover, apagar ou renomear

- `grep -rn "<nome-do-arquivo>" testes scripts Plataforma.html CELULAR .claude` e `docs`. Teste, skill e HTML podem ler ou citar o arquivo. Há referências hoje a docs que não existem; **não repetir** (o script as lista em `codigo`).
- `npm run build` (check-setup) confere os links dos `.md` e a lista de docs obrigatórios. Rode depois de apagar ou mover; já reprovou uma exclusão que o auditor não pegou.
- O auditor só lê arquivos versionados: `git add` antes de rodar, ou os arquivos novos ficam fora.
- Nunca apagar entrada de `DECISOES-HISTORICAS.md`: "item recusado só volta com fato novo".
- `docs/checklist-3-niveis/itens.json` e outros `.json` em `docs/` são dado de semente do código. Não são documentação.
- `docs/BD_Dashboard_Brand_Guidelines.md` é do responsável e "preservada integralmente". Não editar.
- Não tocar `Plataforma.html`, `CELULAR/*.html`, testes nem `package.json`. Se o doc está certo e o código está errado (ou o contrário), registrar em `PENDENCIAS.md`, não corrigir aqui. Exceção: texto do próprio doc.

## Como escrever (concisa e objetiva)

- Título; logo abaixo: `Estado: vigente | proposta | histórico · atualizado AAAA-MM-DD`. O dono do assunto está na tabela acima, não no doc.
- Exceções sem `Estado:`: `README.md`, `CLAUDE.md`, `AGENTS.md`, skills e `docs/BD_Dashboard_Brand_Guidelines.md`.
- Um assunto por arquivo; **até 400 linhas**. Passou disso, dividir por assunto.
- Tabela e lista no lugar de parágrafo. Frase curta. Resposta primeiro, contexto depois.
- Data absoluta (`2026-12-05`), nunca "ontem" ou "recentemente".
- Link no lugar de cópia. Nunca "veja acima".
- Sem diário de versão em doc vigente: isso é `NOVIDADES` e o Git. O doc diz **como é hoje**.
- Plano concluído vira `Estado: histórico` ou é apagado. Não fica "em andamento" parado.
- Pendência só em `PENDENCIAS.md`; os docs apontam para ela.
- Relatório de agente/auditoria é efêmero: resumir o que valeu em `DECISOES-HISTORICAS` ou `PENDENCIAS` e arquivar o resto.

## Cadência (para não poluir de novo)

- **Todo PR que mexe em `.md`:** rodar o script; não aumentar o número de erros nem de avisos.
- **Toda versão nova:** conferir `package.json`, `NOVIDADES` e o número de suítes em `testes/tudo.js` (o `CLAUDE.md` não guarda esse número).
- **Mensal:** rodar o roteiro completo e arquivar o que virou histórico.
- **Doc novo:** só com dono, estado e link no `COMECE-AQUI`.

## O que esta skill não faz

Não mede se o conteúdo técnico está **correto** (isso é do motor e dos testes). Só garante que está **consistente, ligado, atual e sem duplicata**. Não decide regra de negócio.
