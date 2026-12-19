# Auditoria independente · Linha 2.40.1 (PR #338)

Data: 19/12/2026. Escopo: app Linha (lançador, Operação, Manutenção, Indicadores, Checklist), incluindo as alterações do PR #338.
Método: leitura dos blocos `celular/*`, Linha.html gerado pela Administração (dados fictícios), cenários próprios em Chromium (Pixel 7, America/Sao_Paulo, relógio fixo) e 41 suítes existentes.
Não validado: aparelho físico, câmera real, Drive real, iPhone/Safari, memória cheia real (o Chromium headless aceitou a gravação no teste de cota).

## Resultado

- **Nota: 6,5 / 10.**
- **Produção:** liberar só como piloto controlado (1 aparelho por pessoa, 1 aba, sem importar arquivos, scrap conferido na plataforma). Antes de ampliar: corrigir A1, A2, A3 e A5. A4 em seguida.

## Problemas por gravidade

### Alta

| ID | Problema | Evidência |
|---|---|---|
| A1 | **Rascunho do conflito não é recuperável.** "Baixar cópia" gera um JSON que o Importar ignora: o import só acrescenta turnos com `id` novo. A edição da aba bloqueada se perde. | Cenário S1: aba A grava hora 3 = 35; aba B digita hora 4 = 45 → bloqueio → Baixar cópia → Recarregar → Histórico › Importar a cópia → toast "0 turno(s) importado(s)"; hora 4 = `null`. |
| A2 | **Importar arquivo malformado trava o Operação de forma permanente.** O import não valida estrutura nem exige `id`. O item sem `slots` é gravado e a tela quebra em toda abertura. | S4: arquivo `{turnos:[{data,turno,fechado:true}]}` → "1 turno(s) importado(s)" + erro `Cannot read properties of undefined (reading 'reduce')`; ao reabrir Operação, tela vazia. Só sai limpando os dados do navegador. |
| A3 | **Scrap aceita separador de milhar como decimal.** `numero()` aceita `^\d+([.,]\d+)?$`. "1.000" grava **1** tubo; "2,000" grava **2**. Erro de 1000× sem aviso, enviado à plataforma (`st`). Gel "1.250" vira 1,25 kg (ambíguo). | S3, etapa Scrap e Gel. |
| A4 | **Manutenção sem proteção entre abas.** `salvar()` grava `mm.atend` sem conferir a versão (o PR protegeu só `mt.turnos`). A última aba apaga o atendimento da outra. O mesmo vale para `mm.rotinas` e para o recebimento de um colega (lançador) com a Manutenção aberta em outra aba ou no PWA. | S7: aba A salva atendimento "A", aba B salva "B" → armazenamento só tem `["B"]`. |
| A5 | **Token de gravação do Drive na página pública.** `celular-site.mjs` injeta `LINHA_DRIVE_TOKEN` em `window.VAC_LINHA_PADRAO` no github.io (CELULAR/LEIAME.md, "uso interno nesta rodada"). Quem tiver o link grava no receptor. O ADM consolida backups pelo `editadoEm` mais novo: dado forjado pode chegar aos Indicadores e ao arquivo para a plataforma. Além disso, no GitHub Pages a origem é compartilhada por todos os sites do usuário (localStorage com produção, nomes e token). | `scripts/celular-site.mjs:41-53`; `CELULAR/LEIAME.md` › Drive automático. |

### Média

| ID | Problema | Evidência |
|---|---|---|
| M1 | **Dois botões, dois turnos.** Com o 3º turno de ontem aberto, às 07:10 o "Lançar 07:00" abre o 1º turno, mas a aba inferior "Meu turno" abre o 3º de ontem (`atual()` cai no último aberto). | S2: aba "Meu turno" mostrou "20 / 392 mil" (3º turno). |
| M2 | **Turno esquecido fica invisível.** Início e menu (`stOp`) mostram só o último turno aberto. Criado o turno atual, o de ontem some até o Histórico. | Código: `abertoTurno()` usa `slice(-1)`; `vInicio` não lista abertos. |
| M3 | **Não há como criar turno fora do relógio.** `novoTurno` só é chamado pelo "Lançar" do turno atual. Domingo ou hora extra sem jornada: "Nenhum turno cadastrado para hoje". Turno não iniciado antes da virada não pode mais ser lançado no celular. | S6: 20/12 10:00 sem botão Lançar; 23:10 só oferece o 3º turno. |
| M4 | **Regra de quantidade em milhares inconsistente.** O PR passou a recusar decimais ("56,5" mil), mas a plataforma converte `real × 1000` e aceitava antes: perda de até 500 tubos por hora se o quadro tiver decimal. O campo "produção boa dos turnos anteriores" (`data-ant`) ainda aceita decimal e grava "-5" como **0** e "abc" como vazio, sem aviso. | Código: `lerV` (inteiro) × `data-ant` (`Math.max(0,+v)`); importação em motor/oee `Math.round(real*mil)`. |
| M5 | **Base local ilegível = beco sem saída.** `mt.turnos` corrompido ou não-lista ativa o bloqueio na partida; "Recarregar dados" volta ao mesmo estado e "Baixar cópia" exporta lista vazia (o texto original não é oferecido). | Código: partida do Operação, `catch → conflitoTurnos=true`. |
| M6 | **Proteção parcial no Operação.** `mt.alteracoes`, `mt.cfg` e preferências gravam sem conferir versão; a aba desatualizada não ouve o evento `storage` e só descobre o conflito ao gravar. | Código: `salvarALT`, `LS.set`. |

### Baixa (visual e uso)

| ID | Problema |
|---|---|
| B1 | Menu do Linha ignora o tema escuro: capturas claro e escuro idênticas. À noite, o menu acende claro entre módulos escuros. |
| B2 | Tela Horas a 320×740: só 1 hora visível antes de rolar (barra do Linha + cabeçalho do módulo ≈ 125 px, KPIs, 6 etapas, dica, barra inferior). |
| B3 | Navegação duplicada: "Voltar" do Linha + "‹" do módulo; barra inferior repete Histórico e Gel do Início. |
| B4 | Calendário do Histórico a 320 px: 31 alvos de 33×50 px (abaixo de 44). |
| B5 | Manutenção a 360 px: rótulo "2 · Tipo e tempo" quebra e fica acima da barra do passo, desalinhado dos outros. |
| B6 | Botão de tema "◐" aparece como meia-bola pequena, sem rótulo. |
| B7 | Scrap/gel inválido: ao trocar de etapa o valor digitado some sem aviso (a troca só confere `[data-real]:invalid`). |
| B8 | "Receber por QR" em Indicadores e Checklist limpa o módulo lembrado; a próxima abertura cai no menu. |
| B9 | Teste `imp-celular` intermitente (1 falha em 2: troca rápida `#inicio` → `#turno` com `history.go`). |

## Correções do PR #338 que funcionaram

- Lançar após reabrir turno anterior vai ao turno do relógio (teste e S2: "Lançar 07:00").
- Cartão da madrugada com datas de início e fim ("18/12 23:00 – 19/12 06:00").
- Toque com tela desatualizada na virada não cria turno; pede nova conferência.
- Hora inválida não apaga o último valor válido; zero ≠ vazio na grade.
- Conflito entre abas bloqueia a sobrescrita de `mt.turnos` e avisa com clareza.
- Grade sem rolagem lateral de 320 a 412 px; títulos fixos; com teclado (360×400) a hora em foco fica visível e Enter avança.
- Indicadores sem Drive oferece Configurar e Receber por QR; Checklist ganhou Receber por QR.
- Menu não acusa "turno de ontem" para o 3º turno em curso.
- Fórmulas: o diff não toca OEE, produção, scrap, gel nem motores (só `NOVIDADES` no Portal).

## Correções incompletas ou com regressão

- Conflito: detecta, mas não recupera (A1) e cobre só o Operação (A4, M6).
- Validação: rigor só na hora a hora; scrap, gel e turnos anteriores seguem frouxos (A3, M4). A recusa de decimais em milhares pode ser regressão de precisão (M4).
- Virada: tratada no Início, não na aba "Meu turno" (M1).

## Testes executados

41 suítes OK: linha-operacao, mt-celular, mt-rascunho, mt-avisos, mt-etapas, mt-apagar, app-cel-enter, app-cel-vigencia, app-cel-transmissao, app-cel-pdf, app-cel-qr, app-cel-pwa, app-cel-site, app-cel-whats, app-cel-oee, celular-lancamento, celular-hora-a-hora, turno-meia-noite, turno-virada, turno-sabado, bk-celular, bk-auto, bk-pdf-auto, bk-migracao, backup-concorrencia, linha-voltar, linha-abertas, linha-estados, linha-fotos, gestao-tela, gestao-drive, gestao-pdf, man-celular, man-fotos, man-rotina, modelos-ponta-a-ponta, modelos-rascunho, cel-legibilidade, ini-igual, imp-celular (intermitente), build.
Varredura visual: 14 telas × 5 larguras (320, 360, 375, 390, 412) × 2 temas, sem rolagem lateral.

## Recomendações (ordem de execução)

1. **Importar com mescla por id:** validar estrutura (lista `slots`, `data`, `turno`, `id`) e recusar o arquivo inteiro se inválido; para id existente, mostrar "cópia mais nova · substituir?".
2. **Recuperação do conflito:** guardar o rascunho da aba bloqueada em `sessionStorage` e, após recarregar, oferecer "Reaplicar minhas horas" por hora (base × local × armazenamento). Ouvir `storage` para bloquear a aba velha na hora.
3. **Uma função de gravação com versão** para `mt.turnos`, `mt.alteracoes`, `mm.atend`, `mm.rotinas`.
4. **Scrap só com dígitos** (`^\d+$`); gel com vírgula decimal e eco do valor lido ("= 1,25 kg").
5. **Turnos abertos no Início e no menu:** lista com "fechar"; aba "Meu turno" com o mesmo destino do Lançar.
6. **Lançar outro turno** (data e turno da jornada, últimos 2 dias; turno extra para domingo).
7. **Decidir a regra de milhares** com o responsável: inteiro (quadro) ou 1 casa decimal; aplicar igual em todos os campos.
8. **Segurança:** retirar o token de gravação da página pública, trocar o `TOKEN` no Apps Script e distribuir só por QR privado; considerar domínio próprio para isolar a origem.
9. **Visual:** barra única no topo, KPIs em 1 linha, tema escuro no menu, corrigir o passo da Manutenção, alvos ≥ 44 px no calendário.

## Correções aplicadas (19/12/2026 · Linha 2.40.2 a 2.40.6 · plataforma 3.2.118 a 3.2.122)

Regra decidida pelo responsável: produção, scrap, turnos anteriores e minutos de parada **só inteiros**. Gel com vírgula decimal.
Método: teste primeiro (vermelho), correção, teste verde, regressão do Linha (até 79 suítes) e build.

| Item | Situação | Versão | Prova |
|---|---|---|---|
| A1 | Corrigido. "Juntar com a outra aba" soma as duas pela base (por hora/campo; mesma hora nos dois lados: a pessoa escolhe). Importar cópia com o mesmo turno pergunta "Substituir?". | 2.40.2 | `linha-protecao` |
| A2 | Corrigido. Arquivo inválido é recusado inteiro ("Nada foi importado"); o app segue abrindo. | 2.40.2 | `linha-protecao` |
| A3 | Corrigido. Scrap só dígitos ("1.000", "2,000", "-3", "1e3" recusados). Gel recusa ponto com 3 dígitos. | 2.40.2 | `linha-protecao` |
| A4 | Corrigido. Atendimentos e rotinas gravam conferindo a versão; aviso com Juntar. | 2.40.3 | `linha-abas-turnos` |
| A5 | Corrigido no código. A página pública leva só link e token de leitura; token adotado da página antiga sai do celular. **Falta o responsável trocar `TOKEN` no Apps Script** e reenviar o QR privado. | 2.40.4 | `app-cel-padrao` |
| M1 | Corrigido. Aba "Meu turno" pergunta qual turno quando o aberto não é o de agora. | 2.40.3 | `linha-abas-turnos` |
| M2 | Corrigido. Início e menu listam todos os turnos abertos ("2 turnos abertos · 1 de ontem"). | 2.40.3 | `linha-abas-turnos` |
| M3 | Corrigido. "Lançar outro turno": hoje (só os já começados), ontem e anteontem; dia sem jornada = turno extra com confirmação. | 2.40.5 | `linha-turno-extra` |
| M4 | Corrigido. Turnos anteriores só inteiros; "-5" e "abc" recusados com aviso, sem virar 0 ou vazio. | 2.40.2 | `linha-protecao` |
| M5 | Corrigido. Dados ilegíveis: baixa a cópia bruta e só então remove o que não foi lido. | 2.40.2 | `linha-protecao` |
| M6 | Corrigido para `mt.turnos` e `mt.alteracoes` (versão + evento `storage`: aba parada acompanha, aba com mudança avisa na hora). `mt.cfg` e preferências seguem sem versão (o cadastro mais novo substitui o inteiro; risco baixo). | 2.40.3 | `linha-abas-turnos` |
| B1 | Corrigido. Menu segue o tema. | 2.40.5 | `linha-visual` |
| B2 | Resolvido pelo foco na hora atual: 5 horas visíveis a 320×740 ao Lançar (antes 1). KPIs em 1 linha não feito. | — | captura |
| B3 | Corrigido. Um Voltar só dentro do Linha; Início sem Histórico e Gel repetidos. | 2.40.5 | `linha-visual` |
| B4 | Parcial. Dias com 36–38 px de largura e 50 px de altura a 320 px; 44 px de largura não cabe em 7 colunas nessa tela. | 2.40.5 | `linha-visual` |
| B5 | Corrigido. Barras dos passos alinhadas. | 2.40.5 | `linha-visual` |
| B6 | Corrigido. Ícone desenhado com título. | 2.40.5 | `linha-visual` |
| B7 | Corrigido. Etapa não troca com campo inválido. | 2.40.2 | `linha-protecao` |
| B8 | Corrigido. Receber por QR mantém o módulo lembrado. | 2.40.5 | `linha-visual` |
| B9 | Corrigido. `imp-celular` espera o estado da navegação (3 de 3 execuções OK). | 2.40.2 | `imp-celular` |
| Rec. 4 | Feito. Gel aceito volta ao campo com vírgula ("12.5" aparece "12,5"). | 2.40.6 | `linha-protecao` |

**Ainda aberto**
- Trocar `TOKEN` (gravação) no Apps Script e reenviar o QR privado (passo do responsável; ver CELULAR/LEIAME.md).
- Turno extra só importa se o dia tiver esse turno na plataforma (a plataforma não foi alterada; contrato 7).
- Domínio próprio para isolar a origem do github.io: decisão de infraestrutura.
- Não validado: aparelho físico, iPhone/Safari, câmera e Drive reais, memória cheia real.

**Nota revisada: 8,5 / 10.** Pode ampliar o uso depois da troca do `TOKEN`. Manter o primeiro mês com conferência do scrap e dos turnos extra na plataforma.

