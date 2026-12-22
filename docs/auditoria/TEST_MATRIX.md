# Matriz de testes e evidências

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

Base `08afedb`, Node 22.23.5, npm 11.19.1, Playwright 1.63.0, Chromium 156.0.8078.79, Debian, Poppler da imagem. Use somente dados fictícios. Os logs de auditoria estão em `/workspace/scratch/auditoria-2026-12-05`. O [CI da mesma revisão](https://github.com/portelarwh/vacutainer/actions/runs/47386688823) passou nos quatro jobs de regras e no job plataforma. Resultado local e CI são evidências distintas.

## Como repetir na nuvem

```bash
cd /workspace/vacutainer
export PATH="/workspace/scratch/vacutainer-node/node_modules/node-linux-x64/bin:$PATH"
npm run build
npm run test:reprodutibilidade
npm run lint:regras
npm run lint
npm run test:celular
# Rode em quatro sessões com N de 1 a 4.
TEST_SHARD=N/4 npm test
# Use Chromium do ambiente nas chamadas diretas ao Playwright.
NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--require=/workspace/scratch/vacutainer-chromium.cjs" npm run test:plataforma
```

## Execução local

| Frente | Comando ou evidência | Resultado e limite |
| --- | --- | --- |
| Estrutura, empacotamento e HTML | `npm run build`, `npm run test:reprodutibilidade` | Aprovados, incluindo novo build com os 59 documentos presentes. 9 motores e 49 blocos. SHA-256 `47b1f90f9e97b4ada00a69a3d80f9fcb7009f5c1702281d46e94064679c204d8`. |
| Qualidade JS | `npm run lint:regras`, `npm run lint`, `npm audit --json` | Regras personalizadas aprovadas. Lint com 1 erro preexistente: `sup` sem uso, Waste. Audit retornou um pacote de desenvolvimento sinalizado, `cross-spawn`. A análise npm não inclui bibliotecas incorporadas. |
| Unitários | Primeira etapa de `npm run test:plataforma` | 84/84 passaram. |
| Regressão | 4 divisões de `npm test` | 69/69 passaram (18 + 17 + 17 + 17). Sem suíte pulada ou não verificada no resumo do runner. |
| Plataforma | `npm run test:plataforma`, `platform.log` | 173 casos de integração/interface cobertos. O runner original passou pelos 9 casos iniciais e por pelo menos os primeiros 51 do grupo de 164. Os 113 seguintes passaram em três divisões (38 + 38 + 37), verificadas por nome contra a lista. A execução serial foi encerrada quando repetia casos aprovados nessas divisões. O teste de abertura direta registrou bloqueio de `file://`; HTTP offline foi exercitado. |
| Cálculos e relatórios | Sondas do [registro de cálculos](CALCULATION_VALIDATION.md) e `kpi.log` | VAC-01 e VAC-02 reproduzidos. 5 testes dirigidos aprovados: consolidados, fórmulas Waste, números de Produção, virada de turno e paridade Excel/PDF em 14 tabelas. A regressão histórica de família na lista de paradas e formatação do Excel passou em verificação separada. |
| Formato, persistência, concorrência e restauração | `persist.log` e testes de arquivo vazio/versão na suíte da plataforma | 6 testes dirigidos aprovados: gravação, concorrência, restauração, registro de backup, Ordens e histórico. A sonda adicional de falha de export em Gel demonstrou gravação sem resumo (VAC-06). Simulação OPFS, com roteiros de rede separados. |
| Móvel e instalação | `npm run test:celular`, `npm run celular:site -- <destino>` | Aprovados. Geração de HTML, manifesto, service worker, ícone e versão. Os testes do app usaram armazenamento local e dados fictícios. |
| Navegação, layout e erros | `sondas.cjs`, `varredura:visual -- --modulo <módulo> --largura 1440` | Nove motores atingiram o contrato de prontidão. Nenhum erro de página nem requisição HTTP externa na sonda concluída. Varredura gerada em Produção, Waste e Equipamentos. Equipamentos apontou texto abaixo de 11 px. O caso 390 px falha no utilitário com menu recolhido. |
| Performance | `sondas.log`, `ciclos.log` | Quatro passagens de navegação na demonstração: 230 a 1.581 ms até `vacPagina.pronto()` e nove iframes retidos. Heap instantâneo de 93,7 a 105,8 MiB ao fim da primeira volta. Em oito ciclos posteriores Gel → Waste → Equipamentos → Produção, após coleta em cada amostra, os listeners ficaram em 1.975 e documentos em 12. O heap foi de 52,8 a 54,9 MiB. Esse recorte não prova estabilidade em uso longo. Os tempos incluem concorrência de testes locais. |
| Duplicidade, arquivos e cobertura | Inspeção em `Plataforma.html`, manifesto, scripts e inventário | Nove declarações de navegação antiga sem chamadas encontradas, parser duplicado e artefato móvel a esclarecer. A contagem de testes não mede cobertura por linha ou ramo. A análise de mortos é candidata, sem exclusão. |

## Validações externas pendentes

| Ambiente ou insumo | Caso e aceite |
| --- | --- |
| Chrome/Edge corporativo, `file://`, caminho UNC, pasta de teste SMB | Abrir sem internet, autenticar, selecionar pasta e concluir leitura e escrita somente no teste. Rodar [H1–H9](../HOMOLOGACAO-REDE.md), incluindo duas estações, perda temporária de conexão, restauração e atualização de base. |
| Conjunto de backup integral | Restaurar em pasta separada a cópia do conjunto, validar hashes, revisões, vínculo por ID e presença de anexos/fotos e históricos. |
| Dados históricos sanitizados, amostras SAP e parâmetros reais autorizados | Comparar um mês completo e casos-limite com referência independente de PCP/Controladoria, repetindo importação e validação de não regressão. |
| Outlook e impressora corporativos | Validar renderização, página A4/SQDCP e número do relatório no aplicativo de destino, com dados fictícios. |
| Aparelho móvel e acessibilidade | Validar câmera, QR multipartes, permissões, PWA, foco e leitor de tela em aparelhos reais, além de responsividade em Chromium. |
| Desempenho sob carga e dependências incorporadas | Medir p50/p95 a frio e a quente, heap pós-coleta, duração de importação e retenção com volume representativo autorizado. Confrontar inventário das bibliotecas embarcadas com avisos aplicáveis e versão de origem. |
