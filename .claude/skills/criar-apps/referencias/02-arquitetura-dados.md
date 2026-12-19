# 02 · Arquitetura e dados

Regra de ouro: **o nível mais simples que cumpre os requisitos.** Suba de nível só com motivo escrito na ficha.

## D1 · Onde ficam os dados

| Nível | O que é | Use quando | Custo |
|---|---|---|---|
| **N1 · Local** | arquivo HTML + `localStorage` (pouco) ou IndexedDB (muito) | 1 aparelho, sem compartilhar | zero infraestrutura; dado preso ao aparelho |
| **N2 · Nuvem** | N1 como cache + Supabase (Postgres, Auth, RLS) | vários aparelhos, mesma pessoa ou equipe pequena | login, RLS, migrações, backup |
| **N3 · Pasta de arquivos** | JSON versionado numa pasta de rede/OneDrive, via File System Access API (Chrome/Edge) | fábrica sem nuvem, TI não libera banco | fila de gravação, travas, releitura antes de gravar |

N3 é o que o Vacutainer usa (base JSON por motor, releitura + backup + fila + Web Locks). Se o repositório já usa um nível, **continue nele**.

## D2 · Offline

Industrial: **offline-first por padrão.** Wi-Fi de fábrica cai, tem ponto cego e fica lento no troca de turno.

- O armazenamento local é a fonte de leitura e escrita; a rede sincroniza em segundo plano.
- Gravar = escrever local **e** colocar numa fila de saída. A tela confirma "Salvo no aparelho" e mostra "n pendentes" até subir.
- Cada registro nasce com `cliente_id` (UUID gerado no aparelho). Reenviar não duplica (`unique`).
- Exclusão sincroniza como **marca de exclusão** (`excluido_em`), não como linha sumida; senão o registro volta de outro aparelho.
- Conflito: escolha por dado, não por moda. Registro de evento (apontamento) é append-only: **não há conflito**, só ordem. Cadastro e configuração: um escritor (admin) e versão (`versao`). Se dois editam, mostre o conflito; não escolha em silêncio.
- Sincronização bidirecional escrita à mão "funciona na demo e gera chamado por anos". Se precisar de edição concorrente, use biblioteca de sync madura ou reduza o problema a escritor único.
- Várias abas abertas: use `BroadcastChannel`/Web Locks ou aceite uma aba só e avise.
- Service Worker só se o app precisa abrir sem rede; cache versionado e tela "nova versão disponível".

Pessoal: N1 basta na maioria; offline vem de graça.

## D3 · Login e permissões

- Pessoal de um usuário: login por código de e-mail (sem senha) ou nenhum, em N1.
- Industrial: sessão por pessoa (cadastro), perfil por pessoa, e **consulta sem login** quando o dado não é sensível. Gravar exige identificação (quem fez).
- Permissão se aplica **no banco** (RLS) ou na camada de gravação, nunca só escondendo botão.
- Cadastro de pessoa/perfil: um dono (módulo de administração). Os demais leem.

## Dados · regras que evitam os erros mais caros

| Regra | Por quê | Como |
|---|---|---|
| **ID estável, nome é rótulo** | nome muda, homônimo existe | grave `responsavel_id` e mostre o nome atual; compare por ID |
| **Código e ordem = texto** | `007` ≠ `7`; SAP tem zeros à esquerda | coluna `text`; nunca `Number()` em código |
| **Ausência = NULL, nunca 0** | média e meta enganam | UI "—" + "Sem dado"; agregações ignoram NULL e dizem quantos faltam |
| **Tempo em UTC, exibe em America/Sao_Paulo** | fuso e horário de verão | `timestamptz`; formate na borda; guarde também o **dia/turno de negócio** |
| **Turno de madrugada pertence ao turno que começou antes** | 01:30 de terça é turno de segunda à noite | derive `dia_turno` na gravação, não na leitura |
| **Cadastro com vigência** | meta de ontem não é meta de hoje | `vigente_de/vigente_ate`; **não edite valor gravado**: encerre e crie outro; leia pela data do fato |
| **Apontamento append-only** | histórico não se reescreve | correção = nova linha com `corrige_id`; sem `update/delete` |
| **Origem em todo registro** | manual × importado × sistema divergem | `origem`, `registrado_por`, `registrado_em` (≠ `ocorreu_em`) |
| **Unidade explícita** | caixa × peça × kg | guarde a unidade ou fixe uma por campo e documente |
| **Rastreabilidade sem presumir unicidade** | ordem/lote repetem entre plantas/linhas | chave composta (linha+ordem+lote); não atribua agregado a uma ordem sem evidência |

## Padrão de eventos (apontamento append-only)

Em vez de gravar "a parada" e editá-la, grave **eventos** e derive o estado: `inicio`, `fim`, `corrige`, `reabre`, `anula`, todos com `parada_id`, `em`, `por`, `origem`, `linha`, `turno`, `diaTurno`. Uma função pura `montarParadas(eventos)` ordena por `em` e aplica os eventos. Ganhos: Desfazer é um evento (`anula`, `reabre`), correção deixa rastro, a fila offline pode chegar fora de ordem, e o servidor deduplica por `id`. Regras: `fim` antes do `inicio` e evento sem parada são ignorados; `fim` duplicado não vale; anulada não conta nos números. O campo local `sync` (pendente/enviado) é a única coisa que muda num evento, e não é dado de negócio. Implementação e testes: `exemplos/apontamento-paradas/`.

## Versão e evolução do formato

- Todo documento/banco local tem `schemaVersion`.
- Versão **maior** que o app: bloqueie escrita (app antigo não pode estragar dado novo).
- Versão **menor**: abra só para consulta, avise ("Base de versão anterior"), ofereça exportar. Migração automática só se for pedida e testada com cópia.
- Mudança de tabela = migração incremental e idempotente (`if not exists`, `add column if not exists`).

## Gravação segura (N1 e N3)

1. Reler o estado atual. 2. Fazer backup. 3. Aplicar a mudança. 4. Confirmar lendo de volta. **Erro de leitura não é arquivo ausente.**
Backup: exportação manual sempre disponível (JSON completo + CSV) e, se houver pasta, backup automático diário com retenção.
**Teste a restauração**, não só o backup.

## Segurança (checklist curto)

- RLS ligada em **toda** tabela; política por dono ou por perfil; `with check` junto de `using`.
- `(select auth.uid())` dentro da política (avalia uma vez, não por linha).
- Só chave **anon/publishable** no cliente. Procure `service_role`, `sb_secret_`, `sk_live_` no build.
- Funções `security definer` com `set search_path = ''` e `revoke` de `public`/`anon`.
- App de uma pessoa: desligue cadastro aberto no painel de Auth, ou restrinja a política ao e-mail dela.
- Validação **no banco** (`check`, `not null`, `unique`) além da tela. A tela só ajuda.
- Escape de saída (`esc()`), CSP quando houver servidor, nada de `eval`/`innerHTML` com dado cru.
- Rate limit e captcha só quando houver endpoint público (login por código, formulário aberto).
- Nunca guarde segredo no `localStorage`, no HTML, em nota de IA ou no commit.

## Performance (sem exagero)

- Meta: abrir e responder em < 2 s no aparelho mais fraco que a fábrica usa.
- Lista longa: pagine ou virtualize; render incremental; `content-visibility:auto`.
- Gráfico: calcule agregados antes de desenhar; não desenhe 10 mil pontos.
- Imagem: reduza no cliente antes de gravar; não grave foto bruta.
- Um arquivo só: mantenha enxuto (alvo < 150 KB sem bibliotecas). Biblioteca grande: carregue sob demanda.

## Arquitetura do código no arquivo único

Separe por **blocos nomeados** dentro do `<script>`, nesta ordem (o molde já segue):

1. `APP` (contrato: chave, versão, unidade, metas)
2. utilitários puros (`esc`, formatação, datas)
3. `Store` (ler/gravar, versão, erro)
4. regras de negócio (funções puras, testáveis)
5. telas (funções que devolvem HTML a partir do estado)
6. ações (eventos → alteram estado → `desenhar()`)
7. início

Estado em um objeto só, `desenhar()` único. Sem framework até o app passar de ~3 telas com interação cruzada; aí avalie uma biblioteca pequena embutida. Se o repositório já usa React/Zod embutidos (como o Vacutainer), use-os.

## Fontes consultadas

- Local-first e sync: [Evil Martians](https://evilmartians.com/chronicles/cool-front-end-arts-of-local-first-storage-sync-and-conflicts), [conflitos sem mentir ao usuário](https://dev.to/crisiscoresystems/sync-conflict-handling-in-offline-first-pwas-how-to-merge-without-lying-to-the-user-59i3).
- Erros comuns em apps gerados por IA (RLS desligada, chave exposta): [Inithouse](https://dev.to/jakub_inithouse/5-supabase-mistakes-we-catch-in-every-vibecoded-app-audit-at-inithouse-4bj8), [Zapier](https://zapier.com/blog/vibe-coding-security/).
- Li apenas trechos de busca, não os artigos inteiros. Trate como convergência de opinião, não como norma. As regras de vigência, append-only, versão e gravação segura vêm do CLAUDE.md do Vacutainer.
