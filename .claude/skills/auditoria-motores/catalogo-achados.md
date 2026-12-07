# Catálogo de achados conhecidos (regressão da auditoria)

Base: Plataforma 3.2.30, commit `6335075`. **Toda auditoria nova reverifica cada linha** e marca: ainda existe / corrigido / mudou. Linha sem veredito = auditoria incompleta.
Evidência: [E] reproduzido no Chromium · [C] lido no código. Origem: Claude, Codex ou ambos.

| ID | Módulo | Achado | Como reproduzir / onde olhar | Evid. | Muda fórmula? |
|---|---|---|---|---|---|
| W-01 | Waste | Mesma ordem em BRL e depois USD (arquivos separados): USD substitui BRL inteiro (`verKey` sem moeda) | Importar o mesmo texto KKBC com Moeda trocada (`variante`); comparar custo real | E | não |
| W-02 | Waste | Arquivo parcial (linha rejeitada) substitui a ordem toda; componente some sem aviso | Reimportar com 1 linha a menos | E | não |
| W-03 | Waste | `Por ordem e mês`: competências diferentes ficam as duas vigentes e somam | BRL em out + USD em nov | E | não |
| W-04 | Waste | BRL e USD no mesmo arquivo: duplica (valores diferentes) ou descarta a linha USD antes do aviso (valores iguais; prévia diz "tudo em BRL") | Colar as duas moedas na mesma colagem | E | não |
| W-05 | Waste | Assinatura anti-duplicata `[ordem,comp,cT,cR,qT,qR]` ignora Origem, Moeda e Desv. empregado (grade genérica, lista e Controladoria) | Duas linhas só com Origem/dEmp diferentes | E (lista) / C (grade, Controladoria) | não |
| W-06 | Waste | `moedaPadrao` reinterpreta todo o histórico sem coluna Moeda | Trocar Configuração e reler o custo | E | não |
| W-07 | Waste | USD sem cotação: soma R$ + US$ sem converter; export `custoReal:null`, `semCambio` | Moeda USD sem `vacCambio` | E | não |
| W-08 | Waste | Lista sem coluna Moeda: cabeçalho SAP vira moeda `DA` e `Intl.NumberFormat` lança RangeError | Colar lista com cabeçalho "Moeda da área de contabilidade de custo" | E | não |
| W-09 | Waste | Cotação do fim do mês (`cotUSD(per)`) em vez da do lançamento; fechamento mensal não acompanha reimportação | Ler `vigRowsAll`, fechamento | C | não |
| W-10 | Waste | Real vs Teórico: painel ≠ relatório mensal (`resumoPeriodo.liq` soma `o.d` com a linha de entrega e o desvio do SAP). Caso: 30 vs 35 | `aggOrders` × `resumoPeriodo` na mesma ordem com linha de entrega | E | sim (alinhar) |
| W-11 | Waste | `validacaoDoc`: V1 e V3 são a própria fórmula (tautologia); soma sem converter moeda | `validacaoDoc` | C | não |
| O-01 | Produção | Modo Dia: `lancDia.good` não entra no Plano do mês (`monthPlanResult` soma `f.good` de intervalos), na apuração por ordem nem no Gel (`porDiaTurno`). Qtd em branco entra com OEE 0% | `modoLanc='dia'` com 800.000 | E | sim |
| O-02 | Produção | Excel: aba Scrap grava `sr.ps.scrap` (manual); Turnos/Resumo usam `s.scrap` (manual + peças do Gel). Modo dia grava `scrapDay` sem o herdado da virada | `Exporter.tables` | C | sim |
| O-03 | Produção | Parada descontada + parada de Disponibilidade no mesmo horário: conta em dobro entre categorias (a união é por categoria). D=0,9375 | `uniParadas` | E | sim (exige autorização) |
| O-04 | Produção | MB51: estorno 102 positivo sem coluna D/C é somado (101 de 1.000 + 102 de 1.000 = 2.000) | `OrdensSAP.processarMB51` | E | não |
| O-05 | Portal | `oeePer` com `cap=0`: OEE vira média ponderada por produção boa | `oeePer` | C | não |
| P-01 | Paradas | Disponibilidade soma minutos de eventos sobrepostos no mesmo equipamento (120 em vez de 90; 91,67% em vez de 93,75%) | `statsEquip` com 08–09h e 08:30–09:30 | E | sim |
| P-02 | Paradas/Portal | MTTR e MTBF dividem por nº de linhas (`nQ=Q.length`); MTBS e `n` usam Σ ocorrências. 3 ocorrências/45 min: MTTR 45 (certo 15), MTBF 23,25 h (certo 7,75 h) | `statsEquip` com linha `tally` | E | sim |
| G-01 | Gel | `gelOrdersCalc` guarda 1 registro por ordem (`out.set(ordem)` por lote): um lote sobrescreve outro; g/tubo usa tubos de um lote só | Duas lotes na mesma ordem | C | sim |
| G-02 | Gel | `lpValue` cai para o valor SAP e, sem ele, 0 (decisão 12: nunca zero); usa preço de hoje, não o da data do LP | `lpValue` | C | sim |
| G-03 | Gel | Ramo US$ é código morto (`priceRec` sempre `null`) | busca `priceUsdAt`, `valueUsdOf` | C | não |
| G-04 | Gel | Divisor `max(0,01; 1−perdas)` multiplica gel até 100× sem aviso | L29118, L32211 | C | não |
| G-05 | Gel/Portal | Ausência vira zero: `scrapKg … ?? 0` no export; `kpisPer` mostra "0 kg", "0 min", "sem quebras" fora da cobertura | `gelExports0`, `kpisPer` | C | sim |
| I-01 | Iniciativas | Ação sem progresso conta 0 no projeto (decisão registrada, método explícito) | — | C | não |

Regra: achado novo recebe ID novo e entra aqui no fim da auditoria. Achado corrigido não sai; ganha "corrigido na versão X".
