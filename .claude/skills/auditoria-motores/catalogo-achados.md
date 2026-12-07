# Catálogo de achados conhecidos (regressão da auditoria)

Base: Plataforma 3.2.30, commit `6335075`. **Toda auditoria nova reverifica cada linha** e marca: ainda existe / corrigido / mudou. Linha sem veredito = auditoria incompleta.
Evidência: [E] reproduzido no Chromium · [C] lido no código. Origem: Claude, Codex ou ambos.
Revisão 2 (07/12/2026): ajustada após a validação cruzada do Codex. Coluna **Status** nova: `falha`, `a confirmar` (depende de definição do responsável) ou `por desenho` (comportamento intencional; o risco é outro).

| ID | Módulo | Achado | Como reproduzir / onde olhar | Evid. | Muda fórmula? | Status |
|---|---|---|---|---|---|---|
| W-01 | Waste | Mesma ordem em BRL e depois USD (arquivos separados): USD substitui BRL inteiro (`verKey` sem moeda) | Importar o mesmo texto KKBC com Moeda trocada (`variante`); comparar custo real | E | não | falha |
| W-02 | Waste | Arquivo parcial (linha rejeitada) substitui a ordem toda; componente some sem aviso | Reimportar com 1 linha a menos | E | não | falha |
| W-03 | Waste | `Por ordem e mês`: competências diferentes ficam as duas vigentes e somam | BRL em out + USD em nov | E | não | falha |
| W-04 | Waste | BRL e USD no mesmo arquivo: duplica (valores diferentes) ou descarta a linha USD antes do aviso (valores iguais; prévia diz "tudo em BRL") | Colar as duas moedas na mesma colagem | E | não | falha |
| W-05 | Waste | Assinatura anti-duplicata `[ordem,comp,cT,cR,qT,qR]` ignora Origem, Moeda e Desv. empregado (grade genérica, lista e Controladoria) | Duas linhas só com Origem/dEmp diferentes | E (lista) / C (grade, Controladoria) | não | falha |
| W-06 | Waste | `moedaPadrao` reinterpreta, na leitura, todo o histórico sem coluna Moeda (as linhas gravadas não mudam). Regra desejada: sem evidência inequívoca de BRL no cabeçalho/layout, bloquear; liberar só com confirmação "este arquivo é BRL" registrada na auditoria | Trocar Configuração e reler o custo | E | não | falha |
| W-07 | Waste | USD sem cotação: soma R$ + US$ sem converter; export `custoReal:null`, `semCambio` | Moeda USD sem `vacCambio` | E | não | falha |
| W-08 | Waste | Lista sem coluna Moeda: cabeçalho SAP vira moeda `DA` (regex captura o "da" de "Moeda da área…") e `Intl.NumberFormat` lança RangeError. Corrigir exigindo 3 letras **e** reconhecendo o campo de moeda e conferindo o valor | Colar lista com cabeçalho "Moeda da área de contabilidade de custo" | E | não | falha |
| W-09 | Waste | Cotação do último dia da competência (`cotUSD(per)`, critério atual) em vez da do lançamento. **O fechamento é congelado por desenho** (congela o MUV). Risco real: divergência entre o valor vigente e o oficial após reimportação ou mudança cambial, sem aviso | Ler `vigRowsAll`, fechamento, Novidades do Waste | C | não | por desenho |
| W-10 | Waste | Real vs Teórico: painel ≠ relatório mensal (`resumoPeriodo.liq` soma `o.d` com a linha de entrega e o desvio do SAP). Caso: 30 vs 35 | `aggOrders` × `resumoPeriodo` na mesma ordem com linha de entrega | E | sim (alinhar) | falha |
| W-11 | Waste | `validacaoDoc`: V1 e V3 são a própria fórmula (tautologia); soma sem converter moeda | `validacaoDoc` | C | não | falha |
| O-01 | Produção | Modo Dia: `lancDia.good` não entra no Plano do mês (`monthPlanResult` soma `f.good` de intervalos), na apuração por ordem nem no Gel (`porDiaTurno`). Qtd em branco entra com OEE 0%. Regra desejada: o total entra no Plano do mês e no Gel por catálogo/família; atribuir a uma ordem só com vínculo inequívoco, senão "a atribuir" | `modoLanc='dia'` com 800.000 | E | sim | falha |
| O-02 | Produção | Excel: aba Scrap grava `sr.ps.scrap` (manual); Turnos/Resumo usam `s.scrap` (manual + peças do Gel). Modo dia grava `scrapDay` sem o herdado da virada | `Exporter.tables` | C | sim | falha |
| O-03 | Produção | Parada descontada + parada de Disponibilidade no mesmo horário: conta em dobro entre categorias (a união é por categoria). D=0,9375 | `uniParadas` | E | sim (exige autorização) | falha |
| O-04 | Produção | **Prioridade alta.** MB51: estorno 102 positivo sem coluna D/C é somado (101 de 1.000 + 102 de 1.000 = saldo 2.000, ordem válida, sem aviso). Com D/C `H` ou 102 negativo o saldo é 0 e a ordem sai estornada. Regra: sinal indeterminável = ordem pendente de conferência | `OrdensSAP.processarMB51` | E (ambos) | não | falha |
| O-05 | Portal | `oeePer` com `cap=0`: OEE vira média ponderada por produção boa | `oeePer` | C | não | falha |
| P-01 | Paradas | Disponibilidade soma minutos de eventos sobrepostos no mesmo equipamento (120 em vez de 90; 91,67% em vez de 93,75%) | `statsEquip` com 08–09h e 08:30–09:30 | E | sim | falha |
| P-02 | Paradas/Portal | **Definição a confirmar.** MTTR e MTBF dividem por nº de linhas (`nQ=Q.length`); MTBS e `n` usam Σ ocorrências. O teste `tparadas_confiabilidade.js` trava `minutos:90, ocorrencias:3` → `nQ=1`, MTTR 90. Só trocar o denominador se `ocorrencias` representar quebras distintas. Separado de P-01 | `statsEquip`; `testes/tparadas_confiabilidade.js` | E (comportamento) / C (intenção) | sim | a confirmar |
| G-01 | Gel | `gelOrdersCalc` guarda 1 registro por ordem (`out.set(ordem)` por lote): um lote sobrescreve outro; g/tubo usa tubos de um lote só | Duas lotes na mesma ordem | C | sim | falha |
| G-02 | Gel | `lpValue` cai para o valor SAP e, sem ele, 0 (decisão 12: nunca zero); usa preço de hoje, não o da data do LP | `lpValue` | C | sim | falha |
| G-03 | Gel | Ramo US$ é código morto (`priceRec` sempre `null`) | busca `priceUsdAt`, `valueUsdOf` | C | não | falha |
| G-04 | Gel | Divisor `max(0,01; 1−perdas)` multiplica gel até 100× sem aviso | L29118, L32211 | C | não | falha |
| G-05 | Gel/Portal | Ausência vira zero: `scrapKg … ?? 0` no export; `kpisPer` mostra "0 kg", "0 min", "sem quebras" fora da cobertura | `gelExports0`, `kpisPer` | C | sim | falha |
| I-01 | Iniciativas | Ação sem progresso conta 0 no projeto (decisão registrada, método explícito) | — | C | não | por desenho |

Regra: achado novo recebe ID novo e entra aqui no fim da auditoria. Achado corrigido não sai; ganha "corrigido na versão X".

Prioridade de correção (revisão 2): Waste (moeda com evidência de BRL, integridade da substituição, divergência vigente × oficial) → modo Dia → MB51 → demais. P-02 só depois da definição de `ocorrencias`. O-03 exige autorização (contrato 7).
