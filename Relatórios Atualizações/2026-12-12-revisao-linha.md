# Revisão do Linha (celular) em 12/12/2026

Estado: histórico · atualizado 2026-12-12

Base: `main` em `a3c5b77` (Linha, Operação e Manutenção 2.9.0 · plataforma 3.2.68). Escopo: lançador `CELULAR/linha.html`, Operação (`CELULAR/index.html`), Manutenção (`CELULAR/manutencao.html`), receptor do Drive e o lado da plataforma que recebe (Importações › 07, Produção › Importar do celular, Equipamentos › caixa e Rotinas). Só leitura: nada foi corrigido.

Severidade: **Alta** = número errado ou dado perdido sem aviso · **Média** = falha real com contorno ou risco de contrato · **Baixa** = incômodo, texto ou caso raro.

## Resumo

| # | Onde | Achado | Sev. |
|---|---|---|---|
| L01 | Plataforma › Equipamentos | OS já criada não recebe a conclusão feita depois no celular | Alta |
| L02 | Plataforma › Produção | Parada corrigida no celular é somada de novo na reimportação | Alta |
| L03 | Linha › Backup | Gatilhos do automático morrem ao abrir Operação ou Manutenção | Média |
| L04 | Linha › Backup | Aviso de falha a cada 15 min (deveria ser 1 por hora) | Média |
| L05 | Manutenção › Contrato | "Concluída" sem hora de fim passa como completa | Média |
| L06 | Plataforma › Produção | Operador gravado pelo nome, não pelo ID (contrato 8) | Média |
| L07 | Operação › Meu turno | Scrap e gel aceitam negativo; vírgula no scrap vira vazio | Média |
| L08 | Operação › Paradas | Soma das paradas da hora pode passar de 60 min | Média |
| L09 | Plataforma › Importações 07 | Caixa do celular cresce sem limite no navegador | Média |
| L10 | Celular | Histórico cresce sem limite no localStorage | Média |
| L11 | Receptor Drive | Token público permite gravar backup forjado na pasta | Média |
| L12–L22 | Vários | Itens de baixa (abaixo) | Baixa |

## 1. Lançador · `CELULAR/linha.html`

### 1.1 Menu e abertura dos módulos
- OK: um módulo por carregamento; cadastro mais antigo não substitui o mais novo (A19); bloqueio sem cadastro por módulo.
- **L18 (Baixa)** · "Atualizar cadastro ou dia": o pacote **do dia** e a **lista de OS** substituem o que está no celular sem conferir `geradoEm`. Um QR velho apaga o dia/lista mais novo. `linha.html:176`.

### 1.2 Dados e envio › Enviar para a plataforma
- OK: só turno fechado e atendimento completo; turno reaberto volta como `alt`; apagado vai em `alteracoes`; marcação só em "A plataforma leu tudo".
- `pacMT` (Linha) é cópia do `pacote()` da Operação. Hoje iguais; risco de divergência (ver L21).

### 1.3 Backup (manual, automático, PDF, ordens)
- **L03 (Média)** · O comentário diz que os gatilhos "ficam na janela e valem com Operação ou Manutenção aberta". Não valem. `abrir()` usa `document.open()`, que **apaga os ouvintes da janela** (`online`, `visibilitychange`, `focus`). Só o `setInterval` de 10 min sobrevive, e o celular congela timers em segundo plano.
  - Prova no Chromium: após `document.write`, `online` e `visibilitychange` dispararam 0 vezes; o intervalo continuou.
  - Efeito: com o módulo aberto, voltar ao app ou recuperar o sinal **não** dispara backup, fila de PDF nem ordens.
  - `linha.html:583` (`bkAutoLigar`) + `abrir()`.
  - Correção: o módulo chamar `window.VAC_LINHA_BK.tick()` nos próprios `visibilitychange`/`online`, ou religar os ouvintes depois do `document.write`.
- **L04 (Média)** · `bkAuto` grava `{tent}` no início e apaga `avisadoEm`. Na falha, `avisadoEm` nunca existe e o toast aparece **a cada tentativa (15 min)**, não 1 por hora. `linha.html:571`. Correção: ler o estado antes e preservar `avisadoEm`.
- **L22 (Baixa)** · `bkOrdens`: o erro vai para `BKO.erro` e nunca aparece na tela nem no status. `linha.html:554`.
- OK: só conta como enviado com `ok:true`; prazo de 30 s cobre o corpo; fila de PDF no IndexedDB (25 arquivos, 14 dias); hash das ordens ignora `cr/cadRev`.

### 1.4 Transmissão entre celulares
- OK: junta por ID sem duplicar; turno aberto do colega não entra.
- **L19 (Baixa)** · A Transmissão **não leva as Rotinas do dia** (`mm.rotinas`). Técnico que troca de celular perde a rotina no aparelho novo.

## 2. Operação (Meu Turno) · `CELULAR/index.html`

### 2.1 Motor de cálculo (conferido)
| Indicador | Conta no app | Situação |
|---|---|---|
| Plano da hora | `round(meta × min / 60)` por hora; plano do turno = soma das horas | OK (arredonda por hora) |
| Aderência | produzido ÷ plano | OK |
| OEE do turno | produção boa ÷ (PPH × tempo disponível), pausas descontadas, pausa que cruza meia-noite tratada | OK |
| OEE do dia | Σ boa ÷ Σ capacidade (não é média de %); meta ponderada pela capacidade | OK |
| Scrap % | scrap ÷ (boa × 1000 + scrap); 0 bons e scrap > 0 = 100% | OK |
| Gel teórico | mil tubos × g/tubo (kg) | OK |
| Hora vazia | "não informado", nunca zero | OK |
| Turno lançado | guarda horário (`tSnap`) e catálogo (`catSnap`): cadastro novo não muda o passado | OK |

### 2.2 Início
- **L14 (Baixa)** · Depois de fechar o turno, ainda no mesmo horário, "Lançar meu turno" cria **outro** turno do mesmo dia e turno (`abertoHoje` só procura aberto). Na plataforma os dois caem no mesmo turno: horas sobrescrevem, paradas somam. `index.html:2574`.

### 2.3 Meu turno (hora a hora, paradas, scrap, gel)
- **L07 (Média)** · Scrap total e por máquina usam `+valor`, sem trocar vírgula e sem mínimo zero. Gel aplicado e scrap de gel aceitam negativo.
  - "1,5" vira `NaN` → vai como vazio no pacote, sem aviso.
  - "-50" vira scrap negativo e chega à Produção.
  - `index.html:2674–2675`. A hora a hora já faz certo (`Math.max(0, …replace(',','.'))`): usar a mesma regra.
- **L08 (Média)** · Cada parada é limitada aos minutos da hora, mas **a soma não**: 3 × 40' numa hora de 60 passa. Na plataforma vira erro na importação ou disponibilidade distorcida. `index.html:2705`.

### 2.4 Relatório, PDF e WhatsApp
- **L16 (Baixa)** · PDF manual vai para a pasta do **operador atual** do celular; o automático usa o **operador do turno**. O mesmo turno pode ir para duas pastas. `index.html:2891`.

### 2.5 Gel na ordem
- **L20 (Baixa)** · "Falta apontar" usa o valor sem perda, mesmo com "Perda prevista" preenchida. Confirmar a regra com o responsável.

## 3. Manutenção · `CELULAR/manutencao.html`

### 3.1 Contrato (`MANUTENCAO_CONTRATO`, usado também pelo Linha)
- OK: fonte única (o Linha extrai o mesmo bloco); fim antes do início bloqueia; OSM exige número; pendente exige motivo.
- **L05 (Média)** · `faltas()` **não exige hora de fim** em atendimento "Concluída". Vai completo, a OS nasce concluída **sem duração** e a rotina mostra "sem duração". Afeta MTTR e tempo de linha parada. `manutencao.html:2484`.
- **L15 (Baixa)** · Peça com quantidade 0 ou vazia vira **1** (`Math.max(1, …)`). Ausência vira número. `manutencao.html:2469`.

### 3.2 Rotina do dia
- OK: total × 8 h; "+ Rotina" liga pelo `atId` sem somar duas vezes; só vai fechada ou de dia passado.
- **L12 (Baixa)** · Botão **−** numa linha de 10 min (digitada em "Outro…") **sobe para 15**: `Math.max(15, min − 15)`. `manutencao.html:3025`.
- **L13 (Baixa)** · Dá para lançar sem escolher o técnico. A rotina fica com técnico vazio, some da tela quando o nome é escolhido, mas segue no backup e no envio como "Sem técnico". `manutencao.html:2988`. Exigir técnico antes de registrar.

### 3.3 PDF automático
- **L17 (Baixa)** · Dois atendimentos na **mesma OS no mesmo dia** geram o mesmo nome (`DATA_EQUIP_OS-N`). No Drive o segundo substitui o primeiro.

## 4. Plataforma · lado que recebe

### 4.1 Importações › 07 (caixa do celular, `vacCelCaixa`)
- OK: mesmo ID e mesmo conteúdo = igual; troca só de `cr/cadRev` não volta a pendente; ADM valida equipamento/modo fora do cadastro.
- **L09 (Média)** · A caixa fica no **localStorage do navegador**, sem limpeza dos itens gravados. Com backup a cada 6 h (7 dias), ela só cresce. O limite (~5 MB) é dividido com o resto da plataforma; ao estourar, a importação para ("memória cheia?"). Também é por computador: outro PC não vê o que já foi gravado. `Plataforma.html:1489`. Sugestão: apagar gravados com mais de N dias.

### 4.2 Produção › Importar do celular (`CelImp`)
- **L02 (Alta)** · Parada repetida só é reconhecida quando **intervalo, tipo e minutos** são iguais. `Plataforma.html:14264`.
  - Turno reaberto no celular com a parada corrigida de 10 para 15 min: a plataforma fica com **10 + 15**.
  - Parada apagada no celular continua na plataforma.
  - Duas paradas legítimas iguais na mesma hora: a segunda é descartada.
  - Efeito: disponibilidade e OEE errados. Hoje só existe o aviso "alterado após envio".
  - Correção: marcar a parada com o ID do pacote (`[Meu Turno id]`/ID da parada) e, na reimportação, trocar as paradas daquela origem.
- **L06 (Média)** · O operador é gravado pelo **nome** (`setShiftField('responsible', nome)`); o ID sai de `deTexto(nome)`. `Plataforma.html:14294`.
  - Com `opId` no pacote, homônimo faz perder o ID.
  - Nome digitado sem ID é ligado à pessoa pelo nome, o que o contrato 8 proíbe.
  - Correção: gravar `responsibleId = P.opId` quando vier.

### 4.3 Equipamentos › caixa e importação (`EqImp`)
- **L01 (Alta)** · `aplicar1`: se a OS do atendimento já existe (`X.ja`), devolve a OS e **não atualiza nada**. `Plataforma.html:37523`.
  - Caso real: técnico envia "Pendente" (OS aberta) e depois conclui no celular. O item volta à caixa como pendente; "Criar OS" marca como gravado, mas a OS continua **aberta**, sem fim, duração, ação e peças.
  - O caminho do ponto a corrigir (`gravarPontoAtendido`) já trata pendente → concluída; o atendimento comum não.
  - Efeito: backlog falso e MTTR/MTBF sem a conclusão.
  - Correção: na reimportação, atualizar o apontamento `ap-<apId>` e concluir a OS quando `sit` passar a "concluida" (com auditoria).

### 4.4 Equipamentos › Rotinas do dia
- OK: grava por ID (repete sem duplicar), só minutos > 0, técnico pelo ID.

## 5. Receptor do Drive e publicação
- **L11 (Média)** · Link e token estão no código e na página pública (decisão de 11/12/2026). Com eles, qualquer pessoa grava arquivos na pasta. Um `backup-*.json` forjado entra em Importações › 07 como turno ou atendimento. O risco é de **dado falso**, não só de espaço.
  - Mitigação simples: mostrar o aparelho e a origem na caixa; aceitar só aparelhos conhecidos (`backup.aparelho`) ou token por linha gerado na Administração.
- OK: receptor limpa nome e subpasta, limita profundidade e tamanho, usa trava.

## 6. Celular · armazenamento
- **L10 (Média)** · `mt.turnos`, `mm.atend` e `mm.rotinas` crescem sem limite no localStorage (~5 MB). Num celular compartilhado, em meses o `LS.set` falha. O app avisa, mas não há limpeza. Sugestão: apagar o que já foi enviado e passou de 90 dias (as fotos estão no IndexedDB e já têm limpeza de órfãs).

## 7. Código e documentação
- **L21 (Baixa)** · Comentários desatualizados:
  - `bkConteudo` diz "hoje e os 2 anteriores"; são 6.
  - O bloco de backup dos módulos diz "nada disso vai no código"; o `BK_PADRAO` está no código.
  - O bloco de backup está repetido em 3 arquivos, e `pacMT` repete o `pacote()`: risco de divergência a cada versão.

## 8. Ordem sugerida de correção
1. **L01** OS não recebe a conclusão: maior impacto em manutenção.
2. **L02** parada somada de novo: impacto direto no OEE.
3. **L03 + L04** backup automático: gatilhos e aviso.
4. **L05, L07, L08** validações de entrada no celular.
5. **L06** ID do operador (contrato 8).
6. **L09, L10, L11** limpeza e segurança.
7. Baixas, junto com a próxima versão.

## 9. Verificação
- `npm run test:celular`: 7 de 7 ok.
- Prova no Chromium (Playwright) do L03: ouvintes da janela apagados por `document.open()`, intervalo mantido.
- Os demais achados vêm da leitura do código, com arquivo e linha. Não houve teste em celular físico nem com o receptor real.
