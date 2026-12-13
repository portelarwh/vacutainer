# Avaliação da entrega do Codex · Linha 2.10.0 · plataforma 3.2.69 (13/12/2026)

Base: a3c5b77 + 19 arquivos do pacote `entrega-linha-2.10.0.zip` (commit local do Codex d0ea9bf).
Referências: [revisão L01–L22](2026-12-12-revisao-linha.md) e [plano de correção](2026-12-13-plano-correcao-linha.md).

## Veredito

**Aceitar com ajustes.** As correções resolvem os defeitos altos. Antes do merge, corrigir os 3 itens obrigatórios.

## Testes (rodados aqui)

| Verificação | Resultado |
|---|---|
| `npm run build` / `test:reprodutibilidade` | OK, mesmo SHA |
| `npm run test:unit` | 97/97 |
| `npm run test:celular` | 7/7 |
| ESLint nos arquivos alterados | limpo |
| 45 roteiros do celular, backup, OS, turnos e paradas | 42 ok · **3 falham** |

Falhas:

- `mt-apagar.cjs:40`: o teste ainda espera "versão 2.9.0". O Codex não atualizou o teste. **Falha real.**
- `man-fotos.cjs:255`: a nova trava em `ligEnv` (ficha incompleta não abre o QR) barra a ficha usada no teste. **Falha real.** O teste precisa de ficha completa, ou a trava precisa ser revista.
- `bk-pdf-auto.cjs:56`: intermitente, só sob carga. Já falhava na main e na CI do PR #296. Sozinho, passa.

O `verificacao.txt` do Codex marca `man-fotos` como OK. Aqui ele falha sempre. O `npm test` completo não foi concluído nem pelo Codex.

## Obrigatório antes do merge

1. **Consertar os 2 testes**: `mt-apagar` (versão) e `man-fotos` (ficha completa).
2. **A04 mudou a fórmula da Produção sem autorização** (contrato 7).
   - `Engine.shiftBreakMinutes` e `turnoMinDia` agora unem pausas sobrepostas e recortam a pausa à janela do turno.
   - Efeito de borda: no T3 (23:00–30:00), uma pausa escrita "02:00–02:30", e não "26:00–26:30", passa de 30 min para 0. O tempo planejado e o OEE mudam.
   - Decidir: autorizar a A04, ou reverter na Produção e manter só no celular.
   - Se for autorizada, a validação do cadastro (Plataforma:6488) deve recusar pausa fora do turno.
3. **C04 bloqueia o pacote inteiro.**
   - `vacCelCaixa.receber` lança erro quando um item chega mais velho e diferente do que já está na caixa.
   - Um item ruim derruba o backup de 7 dias inteiro.
   - Trocar por: pular o item, contar como "conflito" e mostrar na caixa.

## Atenção (decisão do responsável)

- **Máquina fora do cadastro** bloqueia o turno inteiro na importação. Antes, entrava sem equipamento. Falta um caminho de saída na prévia.
- **Turno importado antes da 3.2.69** não pode ser reimportado ("Importação anterior sem vínculo"). Está coerente com a base limpa, mas é preciso avisar os líderes.
- **`junta` passou de 45 para 30 min** no celular. Agora segue a Produção (`fimTurnoMaxMin`), mas a grade dos aparelhos muda ao receber o cadastro novo.
- **A fila de PDFs ficou sem limite.** O descarte por 14 dias e o teto de 25 itens saíram. Itens de outro destino ficam até alguém salvar. Risco de lotar a cota do IndexedDB.
- **`responsibleId` vem de `P.opId`** sem conferir o cadastro. O ID desconhecido é gravado assim mesmo (contrato 8).
- **C02** ficou "limpa só a hora que o próprio celular gravou antes; edição local gera conflito". É mais seguro que a premissa "manter e avisar" e pode ser aceito.

## Correções confirmadas por leitura

- **L01** (OS sem conclusão): `EqImp` conclui a OS (`fimCel`), bloqueia quem foi alterado ou é de outro equipamento, e calcula a duração pelo fim.
- **L02** (parada somada de novo): `turnoCel`/`itemCel` e mutação única `Actions.importarTurno` (atômica pelo `Store.mutate`).
- **L03** (gatilhos do backup): `bkAutoLigar()` volta a rodar depois do `document.write`.
- **L05** (concluída sem fim): bloqueada no celular (`faltas`) e na plataforma.
- **L07** (scrap negativo ou NaN): scrap inteiro e gel ≥ 0 na tela e no fechamento.
- **L08** (paradas maiores que a faixa): a soma das paradas por faixa fica limitada aos minutos da faixa.
- **L09/L10** (caixa e histórico sem limite): arquivar exige cópia baixada e conferida byte a byte.
- **L11** (token público): o token saiu do código, do HTML gerado e do arquivo de cadastro. O QR leva o token só depois de confirmar. O receptor lê `TOKEN` das propriedades do script.
- **A12** (autorizada): a pausa respeita `deducts:false` no evento.
- Receptor: só apaga o arquivo antigo depois de criar o novo com o tamanho conferido.
- `envMarcar`: só marca o que não mudou desde o QR e informa o que ficou pendente.

## Ação externa (só o responsável)

- O token antigo continua no **histórico Git** (commit d5477d0) e no site publicado antes.
- Gerar um token novo como propriedade `TOKEN` do script.
- Publicar uma nova versão do receptor e **desativar as implantações antigas**.
- Reconfigurar os aparelhos pelo QR privado da Administração.

## Não verificado

- As provas da auditoria externa (`provas.cjs` e companhia) usam números de linha fixos de a3c5b77 e não rodam no código alterado. A conferência foi feita por leitura e pelos roteiros.

## Ajustes aplicados (13/12/2026, decisões do responsável)

A entrega do Codex entrou sem alteração no commit a9a2a6a. Os ajustes vieram no commit seguinte.

- **Testes:** `mt-apagar` passa a esperar a versão 2.10.0. `man-fotos` usa fichas completas.
- **C04:** a versão antiga é pulada e vira aviso "conflito" em Verificar manualmente. O resto do pacote entra.
- **A04:** autorizada. O cadastro recusa pausa com horário fora do turno.
- **Máquina fora do cadastro:** seletor na prévia, com as máquinas ou "Gravar sem máquina". A checagem acontece antes de qualquer mudança no turno.
- **opId:** só é gravado se existir no cadastro. Se não existir, a prévia avisa.
- **Fila de PDF:** sem descarte. O menu e Dados e envio avisam acima de 50 PDFs ou com PDF de mais de 30 dias.
- **Junção de 30 min:** mantida.
- **Token:** a retirada feita pelo Codex foi desfeita (ver a seção abaixo).
- **Novidades 3.2.69:** acrescentadas as entradas acima.
- **Teste `bk-pdf-auto`:** espera a fila esvaziar antes de contar. O PDF extra era o do botão PDF da rotina, legítimo, chegando atrasado.
- **Novo roteiro `imp-celular-maquina`:** cobre seletor, bloqueio, "Gravar sem máquina" e ID desconhecido.
- **Verificação:** build OK, unit 98/98, celular 7/7, reprodutibilidade OK, 47 de 48 roteiros na 1ª rodada. `bk-pdf-auto` passou 4/4 depois do ajuste.

## Token do Drive: mudança do Codex desfeita (13/12/2026)

Decisão do responsável: no início da plataforma, sem configuração extra. Link, token e receptor continuam vindo do GitHub.

- Voltaram ao original (a3c5b77): `BK_PADRAO` nos três apps, `bkAplicarMeta`, `meta.bk` no Linha.html gerado, no QR e no arquivo do cadastro (sem a pergunta da credencial), o painel Backup diário da Administração e o `TOKEN` no código do `receptor-drive.gs`.
- Continuam: PDFs pendentes ligados ao receptor de origem, gatilhos do backup depois de abrir um módulo, e o receptor criando o arquivo novo antes de apagar o antigo.
- **Mensagem do backup corrigida:** na versão do Codex, "O backup diário para o Drive veio junto e já está ligado" aparecia mesmo quando a pessoa recusava a credencial. Com a volta ao original, a mensagem só aparece com o backup de fato aplicado. Novo passo A5b no `bk-adm-celular` prova isso pela tela.
- Testes da parte do token voltaram ao original: `bk-adm-celular` (com o passo A5b), `bk-celular` (B8) e `bk-pdf-auto` (P5).
