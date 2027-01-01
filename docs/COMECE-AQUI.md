# Comece aqui · plataforma única

Estado: vigente · atualizado 2026-12-26

15/11/2026. O aplicativo inteiro está em **Plataforma.html, na raiz**, incluindo código editável, componentes, estilos, motores, bibliotecas e ferramentas. Nenhum build procura paginas/, fontes/ ou outro projeto. O arquivo pode ser copiado sozinho para usar o sistema; bases e backups são dados externos obrigatórios para o uso real, não código.

## Referências obrigatórias

| Documento | Papel |
|---|---|
| [AGENTS](../AGENTS.md) e [CLAUDE](../CLAUDE.md) | Procedimento, mapa do código e contratos protegidos, iguais para os dois agentes. |
| [DESIGN_SYSTEM](DESIGN_SYSTEM.md) | Aplicação visual, componentes, acessibilidade e dashboards. |
| [padrao-visual](../.claude/skills/padrao-visual/SKILL.md) | Modelo de página (Produção › Visão geral e Lançamento) e varredura para adequar outra página. |
| [revisar-docs](../.claude/skills/revisar-docs/SKILL.md) | Auditoria e limpeza da documentação (`npm run auditar:docs`): dono único por assunto, sem duplicata nem link quebrado. |
| [BD_Dashboard_Brand_Guidelines](BD_Dashboard_Brand_Guidelines.md) | Referência fornecida pelo responsável, preservada integralmente. |
| [MARCA](MARCA.md) | Fontes e logos comerciais opcionais, fora do Git. |
| [ARQUITETURA](ARQUITETURA.md) | Implementação atual em arquivo único. |
| [ARQUITETURA-REQUISITOS](ARQUITETURA-REQUISITOS.md) | Requisitos de evolução; não declara tudo implementado. A lista de módulos ali não manda duplicar Produção/OEE ou Iniciativas/Ações. |
| [REGRAS_DE_NEGOCIO](REGRAS_DE_NEGOCIO.md) | Proteção dos cálculos e critérios para mudar regras. |
| [CONTRATO-MOTORES](CONTRATO-MOTORES.md) | Integração do aplicativo e seus módulos internos. |
| [FUNCIONALIDADES](FUNCIONALIDADES.md) | Regra em vigor de cada funcionalidade (ID, módulo, versão, data). |
| [CONSOLIDACAO](CONSOLIDACAO.md) | O que foi incorporado/removido e como foi validado. |
| [PENDENCIAS](../PENDENCIAS.md) | Lista ativa de material, decisões e homologação. |
| [CORTE](CORTE.md) | Homologação, instalação e retorno. |
| [DECISOES-HISTORICAS](DECISOES-HISTORICAS.md) | Decisões anteriores preservadas; caminhos de fontes no corpo são históricos. |

## Documentos por assunto

Cada assunto tem um dono. Doc novo entra aqui no mesmo commit.

| Assunto | Documento |
|---|---|
| Uso e instalação | [PRIMEIRO-USO](PRIMEIRO-USO.md), [MODELO-DE-ACESSO](MODELO-DE-ACESSO.md), [HOMOLOGACAO-REDE](HOMOLOGACAO-REDE.md), [IMAGENS](IMAGENS.md) |
| Produção | [production-module](production-module.md), [proposta-lancamento-modos](proposta-lancamento-modos.md), [PLANO-SIMULADOR](PLANO-SIMULADOR.md) |
| Timeline Operacional | [timeline-operacional](timeline-operacional.md), [critérios de aceite](timeline-operacional-acceptance-criteria.md) |
| Equipamentos e Linha 360° | [ESCOPO-EQUIPAMENTOS](ESCOPO-EQUIPAMENTOS.md), [linha-360-especificacao](linha-360-especificacao.md) (índice de 20 partes) |
| Limpeza e organização (3 níveis) | [LEIAME](checklist-3-niveis/LEIAME.md), [ESPECIFICACAO-PLATAFORMA](checklist-3-niveis/ESPECIFICACAO-PLATAFORMA.md) |
| Plano de entregas em aprovação (janeiro de 2027) | [PLANO-ENTREGAS-2027](PLANO-ENTREGAS-2027.md) |
| Meu espaço e celular | [PLANO-MEU-ESPACO](PLANO-MEU-ESPACO.md), [PLANO-APP-CELULAR](PLANO-APP-CELULAR.md), [CELULAR](../CELULAR/LEIAME.md), [guia por aparelho](../CELULAR/GUIA-APARELHOS.md) |
| Receptor do Drive v9: ações, campos, erros e arquivos | [RECEPTOR-V9](../CELULAR/RECEPTOR-V9.md) |
| Configuração e base limpa | [CONFIGURACOES](CONFIGURACOES.md), [BASE-LIMPA](BASE-LIMPA.md) |
| Qualidade do código | [PLANO-DESEMPENHO](PLANO-DESEMPENHO.md), [PLANO-H01-CODIGO-REPETIDO](PLANO-H01-CODIGO-REPETIDO.md), [scripts de auditoria](../scripts/auditoria/LEIAME.md), [provas da análise comum](../scripts/auditoria/comum/LEIAME.md) |
| Entrega com agentes (papéis, provas, parecer e integração) | [FLUXO-AGENTES](FLUXO-AGENTES.md), com um cartão por pedido: `/testar`, `/revisar`, `/auditar`, `/criar` e `/melhorar` |
| Agentes simulados (pessoas fictícias) | [ROTEIRO-AGENTES](auditoria/ROTEIRO-AGENTES.md), [ROTEIRO-SIMULACAO-CAMPO](auditoria/ROTEIRO-SIMULACAO-CAMPO.md) |
| Licenças de terceiros | [LEIA-ME](licencas/LEIA-ME.md) |

Instrução explícita do responsável prevalece. Marca corporativa vigente no Maxwell tem precedência sobre a adaptação do PPTX; diretriz visual não altera classificação ou fórmula. Requisitos desejados não autorizam inventar regras técnicas.

## Como localizar e editar

Use a busca do editor por `data-vac-source="ID"`. O mapa completo está no CLAUDE.md. Blocos de código são JavaScript ES2022; o React já está incorporado e os componentes usam jsx/jsxs. Não há compilação TypeScript ou JSX necessária para abrir o produto.

- Layout e componentes: modulo/App, modulo/components/*, css/style.
- Paleta: css/brand, compartilhada com os módulos internos e impressão.
- Integração e dados da casca: modulo/core/*. Leia contratos antes de alterar.
- Regra operacional: motor/oee, motor/portal, motor/perdas etc., com fragmentos comum/* reutilizados.
- Bibliotecas: vendor/* e biblioteca/*; não são código de negócio e preservam suas licenças.

Dentro dos textareas, `&` é representado como `&amp;` para preservar literalmente o código; o fechamento de um textarea interno aparece como `&lt;/textarea`. Não é mudança de regra ou dado. O verificador e o navegador decodificam uma vez, da mesma maneira. Não formatar todo o HTML automaticamente. Não editar .test-cache/ como fonte.

Para editar sem lidar manualmente com essas representações, use `node scripts/bloco.mjs css/brand > /tmp/marca.css`, edite o conteúdo e aplique `node scripts/bloco.mjs css/brand /tmp/marca.css`. O utilitário atualiza só aquele bloco no HTML, valida e atualiza os metadados. O arquivo temporário é uma ferramenta de edição, nunca outra fonte mantida no repositório. Não comece o bloco com linha vazia; preserve LF, como definido no .gitattributes.

## Verificação e trabalho entre agentes

```sh
npm ci
npx playwright install chromium
npm run atualizar:metadados
npm run build
npm run test:unit
npm test
npm run test:plataforma
npm run test:celular
npm run test:reprodutibilidade
npm run lint:regras
npm run auditar:docs
```

`npm run lint` (estilo) ainda tem erros antigos em testes e scripts e não é exigido no CI; não acrescente erros novos. No CI, as suítes da plataforma e dos motores rodam juntas em fatias (`--regras --fatia N/M --paralelo K`); local, rode sem argumento. O teste novo ou alterado roda também no trabalho `rapido`, que responde em poucos minutos. Teste que mede tempo de resposta entra em `SOZINHOS` (`scripts/testar-plataforma.mjs`), para não ter vizinho na máquina.

Use Node 22. Playwright é dependência de teste; Python, Vite e TypeScript foram retirados do processo. Exceção única: `scripts/celular-icones.py` (Python com Pillow) só gera os ícones PNG do app Linha quando a logo muda; fica fora do produto, do build e dos testes. npm run build confere a fonte executável, sem gerar outro HTML. Para visualizar por HTTP local durante desenvolvimento, npm run dev e http://127.0.0.1:5173/?demo=1. Produção continua por arquivo, sem servidor.

- Teste novo da plataforma (`testes/plataforma/*.cjs`): registre-o na lista de `scripts/testar-plataforma.mjs` (`*.test.mjs` entra sozinho). `testes/*.js` (`npm test`) tem outra lista, a `SUITE` de `testes/tudo.js`; o celular roda por `test:celular` e também entra no `test:plataforma`. Para persistência use `testes/plataforma/pasta-ficticia.cjs` (pasta OPFS fictícia).
- `entrada.cjs`, `pasta.cjs` e `timeline.cjs` podem falhar sob carga paralela. Rode a suíte isolada antes de concluir que é regressão.

Combine o bloco a editar com o outro agente e use uma branch por entrega. Faça alterações pequenas; Git ainda permite revisar blocos diferentes no mesmo arquivo. Mudança em comum/* exige verificar os nove módulos. Preserve dados, filtros, permissões e rastreabilidade. Nenhuma base real pode ser usada nesta preparação.
