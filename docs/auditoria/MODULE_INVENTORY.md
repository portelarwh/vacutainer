# Inventário e dependências

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

A fonte da lista de módulos, versões e tamanhos é `dados/manifesto` e o bloco `modulo/core/modules` de `Plataforma.html`. Tamanhos abaixo são dos documentos montados, incluem fragmentos compartilhados e, portanto, não devem ser somados como tamanho de distribuição. HTML distribuído: 8.451.500 bytes. A plataforma exibe 3.2.27. `package.json` identifica o pacote de ferramentas como 1.8.51.

| Motor | Versão | MiB montado | Responsabilidade e fronteira | Exercício representativo |
| --- | --- | ---: | --- | --- |
| `motor/oee` | 3.1.14 | 2,45 | Produção, ordens, plano/turnos/SAP, OEE, scrap, SQDCP, estados e relatórios | `toeereal`, `tgel`, `prod-numeros`, `turno-virada` |
| `motor/perdas` | 3.1.4 | 0,99 | KKBC, custos, competência, MUV, Pareto, metas, comentários e ações antigas | `twaste_target`, `waste-validacao-doc`, `consolidados-auditoria` |
| `motor/gel` | 3.0.2 | 1,57 | FIFO de LP, estoque, validade, balanço, consumo, importação SAP e scrap em kg | `tgel`, `gel-fonte-unica`, `gel-base-vazia-conectar` |
| `motor/paradas` | 3.1.0 | 0,93 | Eventos, importação e deduplicação, causas, criticidade e janelas | `tparadas_confiabilidade`, `paradas-simultaneas`, `paradas-janela` |
| `motor/equip` | 3.7.0 | 0,78 | Ficha, OS, TAGs, manutenção e leitura integrada de ITP, estados e ações | `tequip`, `equip-linha-tempo`, `eq-troca-rapida` |
| `motor/inic` | 3.0.0 | 0,81 | Ações, Planner, OSM, KAS, 5S, Minha área e projetos em uso | `tiniciativas`, `iniciativas-auditoria`, `meu-espaco-f5` |
| `motor/linha` | 3.4.1 | 1,17 | Planta, fotos, postos, checklist, CIL e formulários de campo | `tds`, `linha-fotos`, `limpeza-3-niveis` |
| `motor/projetos` | 3.0.0 | 0,66 | Roteiro de abas e navegação. O motor declara que ainda não grava dados | `contrato`, `abas`, `tconstrucao` comprovam o escopo atual |
| `motor/portal` | 3.0.12 | 1,40 | Administração, cadastro e vigências, contas/perfis, importação, newsletter e diagnóstico de backups | `tpermissoes`, `primeiro-uso`, `newsletter`, `gravacao-auditoria` |

A casca concentra Visão da linha, Pendências, Reunião, Relatórios, Importações, Saúde dos dados e navegação. A pasta `CELULAR` contém Meu Turno, Manutenção e o lançador. O executável móvel e o site gerado são fluxos de entrega próprios. Os consumidores e donos de dados estão no [mapa de fluxo](DATA_FLOW_MAP.md).

## Mapa da montagem

- `modulo/main` → React/ReactDOM → `modulo/App` → `components/*` e `core/{runtime,data,compatibility,scopes,auth,permissoes,modules,text}`. Zod valida estruturas da leitura consolidada em `core/data`.
- `vacFonte` registra os blocos e resolve `@@vac:…@@`. O importmap liga módulos ES por blob. `ModuleFrame` monta `srcDoc` com runtime, CSS e kit comum. Os módulos convergem em `vacPagina`, publicado por `comum/interface`, e nos utilitários de `comum/bases`.
- `biblioteca/xlsx` atende importação/exportação de planilhas. `biblioteca/jspdf` e AutoTable atendem PDF, `biblioteca/jsqr` atende QR. Licenças e origem das bibliotecas estão em [docs/licencas](../licencas/LEIA-ME.md) e no próprio bloco. `ferramenta/verificar` e `ferramenta/comparar` são diagnósticos acessíveis pela casca.
- `package.json` e lockfile montam só ferramentas de manutenção. Playwright executa testes e varredura. ESLint e `@eslint/js` verificam scripts e testes. Poppler confere saídas PDF na regressão. Chromium/Playwright e Node não participam da execução de campo.
- `scripts/verificar.mjs` verifica nomes/imports, monta fragmentos, checa sintaxe e metadados. `atualizar:metadados` atualiza por substituição de temporário após validar o candidato. A cópia de campo é o próprio HTML. O gerador `scripts/celular-site.mjs` tem um destino distinto.

## Duplicações e candidatos a revisão

| Candidato | Evidência e uso atual | Decisão nesta fase |
| --- | --- | --- |
| `renderSysNav_v1` nos motores | Nove definições em `Plataforma.html`, começando em L4249, sem referência adicional no checkout pesquisado. A versão ativa compartilhada tem outro nome em L694 | Candidato a código morto. Confirmar montagem, links antigos e permissão antes de retirar |
| Parser Meta FY27 | Administração, L7345 em diante, e Produção, `Importers.parseMetaFY27` em L11846. O comentário identifica a leitura espelhada, com fluxos de aplicação próprios | Comparar resultados com mesma planilha fictícia e vigências antes de compartilhar parser puro |
| `Linha.html` na raiz | Entrou em 04/12 (`de13b26`/`bf908f2`), 532.768 bytes, com módulos embutidos. A geração normal lê `celular/linha` e produz `index.html` em outra saída. PR aberto #261 trata de ensaio QR em outro caminho | Artefato paralelo a esclarecer com o responsável. Preservar até conferir referências externas e origem do cadastro |
| `scripts/auditoria/` e `docs/checklist-3-niveis/` | Ferramentas e insumos históricos, com uso documental. Scripts de 26/11 referenciam caminhos absolutos da máquina original | Preservar evidência e sementes. Tornar reprodutíveis só os diagnósticos reaproveitados |
| Aliases `Portal.html`, `OEE-Vacutainer.html`, `Linha-360.html` | Chaves no registro de módulos e atalhos da infraestrutura de teste. Contrato de navegação e links existentes | Preservar resolução. A ausência de arquivos físicos com esses nomes é esperada |

Nenhuma dependência declarada no npm foi identificada como removível nesta fase. A lista de bibliotecas incorporadas merece inventário versionado separado do lockfile, que só cobre ferramentas Node.
