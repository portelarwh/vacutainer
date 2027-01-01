# Plano de correção · Linha e entrada do celular (13/12/2026)

Estado: histórico · atualizado 2027-01-01. O que ainda falta está em [PENDENCIAS](../PENDENCIAS.md); a entrega segue o [FLUXO-AGENTES](../docs/FLUXO-AGENTES.md).

Base: `main` em `a3c5b77` (Linha 2.9.0 · plataforma 3.2.68). Junta duas revisões: [revisão do Linha](2026-12-12-revisao-linha.md) (L01–L22) e a auditoria consolidada externa (A01–A14, B01–B11, C01–C04; B01–B11 = L01–L11).

**Conferência:** as 3 provas do pacote (`provas.cjs`, `contraprovas.cjs`, `gatilhos.cjs`) rodaram neste commit. **29 de 29 reproduzem.** A01 vale no cadastro padrão: o T3 de semente é 23:00–30:00 (`Plataforma.html:6736`).

## Equivalência dos códigos
| Auditoria externa | Revisão Linha | Tema |
|---|---|---|
| B01 | L01 | OS não recebe conclusão |
| B02 + C01 | L02 | Parada somada / perdida na reimportação |
| B03 / B04 | L03 / L04 | Gatilhos e aviso do backup automático |
| B05 | L05 | Concluída sem fim |
| B06 | L06 | ID do operador |
| B07 / B08 | L07 / L08 | Scrap negativo, paradas > hora |
| B09 / B10 / B11 | L09 / L10 / L11 | Caixa, histórico, token |
| A01–A14, C02–C04 | — | Novos (abaixo) |

## Lotes (ordem de execução)

Cada lote: correção + teste que hoje falha e passa depois + `node scripts/bloco.mjs` (celular) + NOVIDADES + `npm run atualizar:metadados` + suíte.

### Lote 1 · Entrada na plataforma (dado errado nas bases) · plataforma 3.2.69
| ID | Correção | Teste |
|---|---|---|
| B01 | Reimportação atualiza a OS existente: apontamento `ap-<apId>` (upsert), conclusão com `concluidaEm = fim`, peças e duração; auditoria antes/depois. Edição feita na plataforma: mostrar divergência, não sobrescrever calada. | `os-celular`: pendente → concluída 2× = 1 OS, 1 apontamento, fim certo |
| B02 + C01 | Parada guarda a origem (`origem: celular:<idTurno>:<idParada>`). O celular passa a mandar ID por parada. Reimportação troca só as paradas daquela origem; manuais ficam. | `celular-lancamento`: 10 → 15 = 15; apagada sai; outra máquina entra; 2 iguais legítimas = 2 |
| C04 | Caixa compara a revisão do registro (`alteradoEm`/`fechadoEm`/`atualizadoEm`): pacote mais velho não substitui; fica como conflito visível. | `imp-celular`: chegada 12/12 → 11/12 e inverso |
| C03 | Hora preenchida sem intervalo de destino bloqueia "Gravar" (erro listado), em vez de sumir. | `celular-lancamento`: grade 06:00–07:40 |
| B06 | `responsibleId = P.opId` validado no cadastro; nunca religar pelo nome. Nome sem ID fica sem ID. | `celular-lancamento`: homônimos |
| B05 (plataforma) | Sem `fim`: `concluidaEm` vazio e aviso "conclusão sem hora", nunca a hora da importação. | `os-celular` |

### Lote 2 · Operação (Meu Turno) · Linha 2.9.1
| ID | Correção | Teste |
|---|---|---|
| A01 | `turnoAgora` aceita fim > 24:00 e a véspera: às 02h devolve T3 do dia anterior. | `app-cel-vigencia` / novo: 23h, 00h, 02h, 06h com fim 30:00 e 06:00 |
| A11 | Gerador exporta `dias` da vigência; o celular escolhe pelo dia da semana da data operacional. | `turno-sabado` no celular |
| A02 | Exportar `junta` (limite) e a grade por vigência; celular usa o mesmo. | grade 06:00–14:40 = 9 nos dois |
| A03 | Guardar a lista de turnos anteriores no fechamento (`ant` congelado); reabrir usa a guardada. | trocar cadastro após fechar = OEE igual |
| A04 | União das pausas com horário antes de somar. | 10:00–10:30 + 10:15–10:45 = 45 min |
| B07 | Tubos: inteiro ≥ 0; kg: vírgula aceita, ≥ 0; inválido fica visível com aviso. | `mt-celular` |
| B08 | Soma das paradas ≤ minutos da faixa (ao adicionar). | `mt-celular` |
| L14 | Turno fechado no mesmo dia/turno: "Lançar" pergunta antes de criar outro. | `mt-celular` |

### Lote 3 · Linha (backup, fila, receptor) · Linha 2.9.1
| ID | Correção | Teste |
|---|---|---|
| B03 | Religar ouvintes após trocar de módulo (o módulo chama `VAC_LINHA_BK.tick` no `visibilitychange`/`online`). | `bk-auto` com módulo aberto |
| B04 | Preservar `avisadoEm` entre tentativas. | `bk-auto`: 2 falhas em 15 min = 1 aviso |
| A08 | Apagar da fila só a versão enviada (comparar `em`/hash antes do delete). | `bk-pdf-auto`: v2 durante envio da v1 |
| A09 | Descarte da fila avisa; módulos separam "na fila" de "entregue". | `bk-pdf-auto`: 26 PDFs |
| A10 | Receptor: cria a nova cópia, confere, só então manda a antiga para a lixeira. **Exige colar de novo no Apps Script.** | prova `L10` invertida |
| A14 | Item da fila guarda o destino (URL, sem token); troca de destino pede decisão. | `bk-pdf-auto` |
| A05 / A06 | `envMarcar` por grupo com mensagem do que gravou; marca só se o conteúdo atual = o do QR. | `app-cel-linha` |
| A13 / L17 | Pasta e nome com ID estável (`Técnicos/Nome (ID)`), PDF com sufixo quando repetir. | `bk-pdf-auto` |
| L18 / L22 | Dia e lista de OS mais velhos não substituem; erro das ordens aparece no status. | `app-cel-dia` |

### Lote 4 · Manutenção · Linha 2.9.1
| ID | Correção | Teste |
|---|---|---|
| L05 / B05 | "Concluída" exige fim (decisão abaixo). | `man-celular` |
| A07 | Se `salvar()` falhar, devolve a foto à lista e cancela a exclusão. | `man-fotos` |
| L12 / L13 / L15 | "−" não aumenta; rotina exige técnico; quantidade de peça vazia fica vazia. | `man-rotina`, `man-celular` |
| L19 | Transmissão leva as rotinas. | `app-cel-transmissao` |

### Lote 5 · Capacidade e segurança
| ID | Correção |
|---|---|
| B09 | Caixa: arquivar itens gravados com mais de 30 dias (mantém pendentes e avisos não vistos); mostrar uso. |
| B10 | Celular: aviso de espaço; arquivar só o que já foi enviado e passou de 90 dias. |
| B11 | Trocar o token e tirar do código público (depende da decisão abaixo). |

## Decisões (13/12/2026)
| # | Tema | Decisão |
|---|---|---|
| 1 | Fim obrigatório em "Concluída" | **Assumido: exigir fim** (sem resposta; recomendado). Confirmar antes do Lote 4. |
| 2 | C02 · campo apagado no reenvio | Substituído pelo item 13. |
| 3 | B11 · token do Drive | Ver item 12: a retirada do token feita pelo Codex foi desfeita. |
| 4 | A12 · pausa desmarcada na Produção | **Autorizado corrigir** (responsável, 13/12/2026). Entra no Lote 1, com teste e aviso de mudança do OEE. |
| 5 | A13 · pasta `Nome (ID)` no Drive | Pendente. |
| 6 | A04 · pausas sobrepostas e fora do turno (Produção) | **Autorizado com validação** (responsável, 13/12/2026). A fórmula nova do Codex fica. O cadastro recusa pausa fora do turno. |
| 7 | C04 · versão antiga do celular na caixa | **Pular o item e avisar** em Verificar manualmente. O resto do pacote entra. |
| 8 | Máquina do celular fora do cadastro | **Escolher na prévia** a máquina ou "Gravar sem máquina". O nome do celular fica na observação da parada. |
| 9 | Fila de PDFs do celular | **Sem limite, com alerta** acima de 50 PDFs ou com PDF de mais de 30 dias. |
| 10 | ID do operador (opId) | **Conferir no cadastro.** ID desconhecido não é gravado e o turno fica em Sem responsável. |
| 11 | Junção da última faixa no celular | **Manter 30 min**, igual à Produção. |
| 12 | Token do Drive (L11/B11) | **Volta ao que era** (responsável, 13/12/2026): link, token e receptor continuam no código do GitHub (`BK_PADRAO`, `meta.bk` no Linha.html gerado e no cadastro). A configuração por QR privado fica para quando a plataforma estiver estável. |
| 13 | C02 (revisão) | Fica a regra do Codex: a hora em branco limpa só o que o próprio celular gravou antes. Edição local gera conflito. |

## Pendente de autorização
- **L20 · Gel na ordem "Falta apontar".** Confirmar a regra antes.
