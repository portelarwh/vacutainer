# Progresso e retomada

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

## Etapa 1 · Contexto e linha de base

- Checkout limpo e SHA conferido com `git ls-remote origin refs/heads/main`. Branch dedicada criada a partir de `08afedb`.
- Consultados AGENTS, CLAUDE, Comece aqui, arquitetura, contratos, regras, modelo de acesso, homologação e relatórios de 25 a 28/11. Nenhum dos dois arquivos `.ua` apareceu no checkout ou no histórico local de `.ua`. Os campos layers, tour, nodes e edges ficaram indisponíveis. O mapa foi reconstruído a partir dos registros internos e conferido no HTML.
- O histórico de PRs incorporados inclui #249 e #257 (Waste), #256 (Equipamentos), #259 (desempenho) e #260 (scrap do Gel). `gh pr list` mostrou #261 aberto, sobre o HTML móvel por QR. O conteúdo do PR aberto fica fora da revisão fixada.
- A suíte abandonada de `wip/producao-vazia` (`a5a9bdc`) parou em 24 de 70 suítes, com 12 falhas. Esse experimento foi substituído pela estratégia registrada no relatório de 25/11. A análise comum de 26/11 e a revisão de 28/11 têm evidências recuperáveis, com ressalvas de revisão e ambiente.
- Iniciados build, reprodutibilidade, lint, regras do lint, móvel, regressão em quatro divisões e suíte da plataforma. Logs de execução em `/workspace/scratch/auditoria-2026-12-05`. São regeneráveis pelos comandos da matriz de testes.

## Próxima leitura

Inventariar blocos e dependências no manifesto, confrontar leitores e gravadores no código, rastrear fórmulas prioritárias até o relatório e revalidar os achados anteriores relevantes. Preservar cenários industriais para homologação em ambiente controlado.

## Etapa 2 · Inventário e integrações

- Conferidos os 49 blocos do verificador, os nove registros no manifesto, os caminhos da casca e os donos das bases em código. O inventário distingue Projetos (roteiro sem gravação) dos projetos que existem em Iniciativas.
- Inspecionados o verificador, as dependências, os geradores móveis, a origem de `Linha.html`, os contratos de integração e a janela de gravação do Gel. Registrados candidatos de código antigo com dependentes e condições de retirada.
- Dois caminhos selecionados para reprodução: Scrap bruto na planilha da Produção após #260 e valores do painel Waste sem câmbio versus export versionado. A sonda `sondas.cjs` no diretório de logs usa só demonstração e roda também a abertura dos nove motores.

## Etapa 3 · Evidências sobre cálculos, segurança e manutenção

- Reproduzidos VAC-01 e VAC-02 em Chromium, com a diferença numérica registrada e métodos em [Cálculos](CALCULATION_VALIDATION.md). A primeira tentativa da sonda de Gel no iframe da casca não recebeu o cadastro sintético como o motor isolado. A prova final reutilizou a fixture oficial via transporte de regressão.
- Confirmada estruturalmente a presença de cadastro em `Linha.html`, sem copiar conteúdo. A geração canônica produziu site separado. `npm audit --json` identificou `cross-spawn` na cadeia de ferramentas de desenvolvimento.
- Varredura desktop concluída em Produção, Waste e Equipamentos. Revisados descarte, listeners, candidato a código morto, versões, contratos de backup e limites de concorrência. Reproduções e visibilidade de usuários ficam distintas da homologação de campo.
- CI consultado para a revisão exata. As quatro partições e o job plataforma passaram no [run 47386688823](https://github.com/portelarwh/vacutainer/actions/runs/47386688823). Continuar coleta local e registrar exceções da imagem.

## Etapa 4 · Regressão e reprodução dos controles

- A regressão local concluiu as quatro partições com 69 aprovações. A etapa unitária da plataforma forneceu 84 aprovações. A consolidação da suíte de plataforma está registrada na etapa 5.
- A revisão da auditoria de novembro foi revalidada por amostragem direcionada: A01/A02/A09/A11/A12 em gravação e C29/C30/C31 em relatórios, além de A03/A04/A05/A08 em consolidados. O aceite cobre os casos específicos executados. A parte de câmbio na tela permanece aberta em VAC-01.
- Confirmados 6 testes de persistência e 5 dirigidos de cálculo/export, além da verificação histórica em relatórios. Em oito ciclos de uso após abrir todos os módulos, 1.975 listeners e 12 documentos ficaram estáveis nas três amostras, com coleta forçada antes de medir. Este número é local e agregado.
- Confirmada diferença estrutural entre `Linha.html` raiz e o site canônico: só o segundo tem os dois `CFG_EMB` nulos. Valores do cadastro ficaram fora dos documentos.
- Reaberto o XLSX gerado pela Produção: 391 em Turnos e célula vazia em Scrap. Em OPFS, uma falha sintética em `gelExports()` confirmou a gravação da nota e removeu o resumo, com fila vazia (VAC-06).
- Consultas de PR confirmaram #259 e #260 incorporados e o migrador histórico #155 fechado sem merge. O verificador aceitou os 59 documentos e manteve o mesmo SHA-256 do HTML.

## Etapa 5 · Fechamento do diagnóstico local

- Os 173 casos da plataforma foram cobertos: 9 iniciais e os primeiros 51 do grupo principal pelo runner normal, mais os 113 seguintes em divisões de 38, 38 e 37 sem falha. A lista das divisões foi comparada aos nomes do runner. A execução serial foi encerrada manualmente na faixa de sobreposição após a conclusão das divisões. O CI da revisão executou e aprovou a suíte inteira pelo comando normal.
- O acesso direto por arquivo foi classificado como não verificado pela política do Chromium, com passagem da alternativa HTTP local e offline. Cada teste foi feito com dados fictícios. Nenhuma base industrial foi acessada.
- A comparação com a base auditada contém somente os oito documentos desta pasta. A branch dedicada guarda os marcos do diagnóstico. A revisão remota de `main` permaneceu em `08afedb`.

## Retomada após o diagnóstico local

1. Abra [Achados](AUDIT_FINDINGS.md), VAC-01 e VAC-02. Use a reprodução de [Cálculos](CALCULATION_VALIDATION.md) para estabelecer o teste de aceite antes de propor correção. `sondas.log`, `scrap-xlsx.log` e `gel-falha-export.log` estão no diretório de evidência desta instância.
2. Em VAC-05, confirme com o responsável a procedência do cadastro embutido e o canal de entrega, preservando o histórico e usando a saída neutra para ensaiar o QR.
3. Para condições de campo, use [Roteiro SMB](../HOMOLOGACAO-REDE.md) e a seção de validações externas da [Matriz](TEST_MATRIX.md). Registre horário, versões, cenários fictícios e os resultados finais de cada estação. Mantenha a auditoria operacional aberta enquanto esses casos não tiverem evidência.
