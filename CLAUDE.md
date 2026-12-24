# Vacutainer · produto e código únicos

Leia primeiro [AGENTS.md](AGENTS.md) e [COMECE-AQUI](docs/COMECE-AQUI.md). As mesmas regras se aplicam a Codex, Claude e demais agentes.

## Fonte e uso

**Plataforma.html é a única fonte e o único executável do aplicativo.** Abra-o em Chrome/Edge. O código completo está em blocos nomeados dentro dele; não se busca página antiga, biblioteca, API ou servidor. Fontes e logos comerciais opcionais continuam na pasta externa Marca/, conforme [MARCA](docs/MARCA.md); sem eles há fallback local.

O arquivo não é gerado de outro HTML ou de uma árvore TypeScript. JavaScript ES2022, React 19.1.0 e Zod 3.24.2 estão incorporados. `npm run build` verifica o arquivo pronto, não o reconstrói de fontes antigas. Sem node_modules, o produto continua abrindo. Node 22 e Playwright 1.63.0 são necessários somente para verificar/testar.

## Mapa dentro do arquivo

| ID data-vac-source | Responsabilidade |
|---|---|
| modulo/App | Layout, consultas, navegação e relatório comum. |
| modulo/components/* | Componentes compartilhados, abas e módulo interno. |
| modulo/core/* | Leitura de exports, permissões, isolamento por pasta e integração. |
| css/brand; css/style | Identidade BD e layout da plataforma. |
| comum/visual; css/kit; comum/interface | Estilos, cabeçalho, componentes e contrato vacPagina compartilhados. |
| comum/bases | Persistência, filas, adaptação do cenário e utilitários comuns; contrato da proposta de cadastro do celular (`vacCadProp`, `linha-cadastro-proposta` v1). |
| comum/marcas | Paleta única das marcas na foto (4 tipos que contam, preto e branco informativos) e desenho (`vacMarcas`, `VAC_MARCAS`); usado pelo Linha 360° e entregue ao Linha no celular (marcador `/*MARCAS*/`). |
| motor/portal | Administração e cadastro geral; base portal-base.json. Na plataforma 1.3.0 as telas de acompanhamento dele aparecem como abas da casca: Visão geral, Pendências e ações e Reunião diária na Visão da linha; Relatórios e Importação nas páginas Relatórios e formulários e Importações. Administração mostra só cadastros e configuração. Importações › 07 também recebe a proposta de cadastro do celular ADM (`vacCelCaixa` tipo `cd`, fotos em `vacCelArq`) e faz o passo 1 (`CadPasso1`: cria os equipamentos pela fila do cadastro, campo aditivo `propostaCel`; ver docs/FUNCIONALIDADES.md › EQ-ARV-05b). |
| motor/oee | Produção, OEE, SAP, turnos, scrap, gel, SQDCP e Timeline Operacional (aba Linha do tempo: `Timeline`, `TLV`, `Cfg.tags`; bloco aditivo `db.timeline`; ver docs/timeline-operacional.md); bases oee-vacutainer-base.json e ordens-base.json. |
| motor/perdas; motor/gel; motor/paradas | Waste/MUV, estoque e consumo de gel, paradas. |
| motor/equip; motor/inic; motor/linha | Equipamentos/OS, Iniciativas/Ações, Linha 360° (com os Formulários A4, aba `form`, bloco aditivo `formularios`; ver docs/FUNCIONALIDADES.md › FORM-01; planta de `IMAGENS/PLANTA_BAIXA.SVG`, banco de imagens `vacImagens` (em comum/bases desde a Entrega 4, também usado pela galeria da ficha do Equipamentos) e fotos na planta, bloco aditivo `fotos`; ver docs/IMAGENS.md; Limpeza e organização em 3 níveis CIL + GMP, aba `cil`, bloco aditivo `cil`, semente v1.4 de docs/checklist-3-niveis/itens.json, com Plano do dia por cota de período (CIL-03: vezes + período, só o que vence, Agenda), tempo pela equipe, desafios de qualidade, validades e autoclave; ver docs/FUNCIONALIDADES.md › CIL-01). Modelos para o celular (MOD-01, 18/12/2026): aprova as propostas do celular ADM (`ModProp`, bloco aditivo `cil.rev`, `cil.categorias`, `cil.propostas`, lista `modelosForm`; categorias e Center Line novos, pergunta da semente editável menos código e categoria) e gera o pacote oficial `linha-modelos` (`ModelosEnv`, `modelos-linha.json` ou QR). Propostas de cadastro do celular ADM (EQ-ARV-05b): passo 2 em Configuração › Propostas de cadastro (`CadProp`, bloco aditivo `cadPropostas`, com `fora`); o mapa ao celular leva `aprovadas`, `fora` e `fotosFora` (aditivos), e o celular ADM guarda as fotos de `fotosFora` com aviso. |
| motor/projetos | Escopo ainda em construção. |
| biblioteca/*; vendor/* | SheetJS, jsPDF, AutoTable, React/ReactDOM e Zod incorporados; preservar licenças. |
| ferramenta/* | Verificar pasta e comparar importação, acessíveis em Saúde dos dados. |
| celular/*; biblioteca/jsqr | App Linha do celular (descrito abaixo do mapa) e leitor de QR. Checklist do turno: `celular/turno-regras` (regras puras, iguais no celular, no `motor/linha` e no receptor v7; depois de mudar, `node scripts/receptor-regras.mjs`) e `celular/checklist-turno` (telas, incluído em `celular/checklist`); ver docs/FUNCIONALIDADES.md › CHK-TURNO e CHK-RESULTADO. |
| modulo/main; modulo/design/marca; comum/cabecalho-css; comum/formularios-css; recurso/* | Partida da casca, marca, CSS do cabeçalho e dos formulários e recursos incorporados (marca, manifesto, cenário, motores, bibliotecas). |
| dados/manifesto; dados/cenario | Versões/hashes do código e cenário exclusivamente fictício. |

Fora do HTML único, o **único outro HTML do produto é o Linha** (`Linha.html` e a página publicada), **exclusivo para uso no celular** (decisão do responsável, 07/12/2026): Operação, Manutenção e Gestão são módulos dele, não apps separados para distribuir; independente da plataforma e sem acesso às bases. O código do Linha fica só no `Plataforma.html`, sem HTML solto (14/12/2026): lançador `celular/linha`, Operação ("Meu Turno") `celular/meu-turno`, Manutenção `celular/manutencao` e Gestão `celular/gestao` (só leitura, 14/12/2026; dados da plataforma por QR e do Drive pelo receptor v3; ver CELULAR/LEIAME.md › Gestão), Checklist e formulários `celular/checklist` (4º botão, 18/12/2026: consulta para todos os celulares e edição só do celular ADM; o ADM envia uma proposta que a Linha 360° aprova; oficial em `Gestao/modelos.json`, propostas em `Checklist/`, receptor v6; ver CELULAR/LEIAME.md › Checklist e formulários e docs/FUNCIONALIDADES.md › MOD-01; checklist do turno em equipe, 23/12/2026, com o receptor v7 em `Checklist/turno/`) e Cadastro `celular/cadastro` (5º botão, 23/12/2026: consulta da árvore de equipamentos, busca, onde está e mapa por nível, em todos os celulares; desligável por perfil em Administração › Perfis e permissões › No celular; 24/12/2026: no celular ADM, pinos, filhos propostos e fotos marcadas, enviados como proposta pelo Drive (receptor v8, pasta `Cadastro/`) ou por arquivos; ver CELULAR/LEIAME.md › Cadastro e docs/FUNCIONALIDADES.md › EQ-ARV-05a e EQ-ARV-05b). Para editar: `node scripts/bloco.mjs <bloco> > arquivo` e de volta com `node scripts/bloco.mjs <bloco> arquivo`. A Administração (Gerar Linha.html, com cadastro) e `npm run celular:site` (sem cadastro) montam o mesmo app desses blocos; Operação e Manutenção nunca são distribuídas separadas. Docs em [CELULAR](CELULAR/LEIAME.md); testes `npm run test:celular`, `mt-celular`, `man-celular`. A leitura do QR dos apps usa `vacQR` (comum/interface) com `biblioteca/jsqr` (Apache 2.0).

Outra exceção, que **não é produto**: o checklist de homologação em [homologacao/](homologacao/LEIAME.md) (autorizado pelo responsável, 21/12/2026). É uma página de teste por versão, gerada por `node scripts/homologacao.mjs` a partir de `homologacao/<versão>.json`. Ela não lê nem grava bases, não acessa a rede e guarda as respostas só no navegador. Ao fim, gera um relatório técnico que o responsável devolve. Não editar o HTML à mão: o teste `homologacao` exige que ele bata com o `.json`.

## Contratos que não podem mudar incidentalmente

1. Portal é o único dono de vacutainer-cadastros.json. Cada motor só grava suas bases; outros leem exports com versão compatível. Ausência ou erro nunca vira zero. Casca não recalcula OEE nem faz média simples de taxas.
2. Vigências gravadas são imutáveis; desativação seguida de nova vigência. Leitura pela data do fato. Códigos e ordens como texto; normalizações SAP existentes permanecem.
3. Gravação exige releitura, backup, aplicação da fila e confirmação. Erro não é arquivo ausente. Preservar filas duráveis, reservas por pasta, Web Locks, auditoria e recuperação.
4. Sessão vacLogin e travas vacTravas são mantidas. Sem sessão, consulta; senha/autocadastro usa somente a transação restrita de conta própria. Exceção única do primeiro uso (26/11/2026): numa pasta sem `vacutainer-cadastros.json` (ou com o arquivo de 0 bytes, que conta como ausente: E02, 26/11/2026), a Administração grava, sem sessão, só esse arquivo (rev 1, vazio, com um único usuário ADMIN e os perfis padrão), validado por `filaBootstrap`/`validarDocumentoInicial`; com o cadastro criado, nada disso vale. Roteiro em [PRIMEIRO-USO](docs/PRIMEIRO-USO.md). Base mais nova que o motor impede escrita.
5. Sev 1 é urgente e sev 2 atenção, inclusive no Portal e relatórios. Rastreabilidade por ordem/lote/equipamento segue relações existentes, sem presumir unicidade global.
6. Layout não altera números, unidades, filtros, IDs, eventos, metas ou períodos. SQDCP permanece uma A4 paisagem e verde/vermelho conforme resultado versus meta.
7. Não modificar fórmulas, interpretação de madrugada/turnos, classificação de paradas, OSM/MES/AM/TPM/Projetos ou estruturas de base sem autorização explícita.
8. Pessoa = ID do cadastro (`usuarios[].codigo`); o nome é informativo e pode mudar no Portal. Quem grava guarda o ID ao lado do nome (`responsavelId`, `apoiosIds`, `responsibleId`, `userId`), quem mostra usa o nome atual e quem compara usa o ID, pelo `vacPessoa` (comum/bases). Registro sem ID não é ligado a ninguém pelo nome. Nome digitado ambíguo ou não cadastrado fica para confirmação, sem associação automática à fila. O campo Sem responsável mantém esses itens visíveis.
9. Backup diário: o resultado vai para `vacBackupRegistro` (comum/bases), em `00. Backups/<módulo>/registro-backup-<id>.log` e no navegador. Cada perfil escreve seu arquivo; Web Locks e fila serializam as abas. Sem Web Locks há arquivo por instância. O Portal lê todos os logs `registro-backup-<id>.log`, sem sobrescrevê-los. Falha sem acesso à pasta fica marcada como só local. Só um sucesso posterior à falha comprova recuperação; empate de horário mantém o aviso. Os chamadores aguardam o registro, que trata a indisponibilidade do log sem ocultar a falha do backup. Retenção opcional (`parametros.backupDias`, Administração › Parâmetros, mínimo 7 dias): depois de um backup que deu certo, `vacBackupRegistro` apaga da pasta do próprio módulo os `.json` mais velhos que o prazo, mantendo os 10 mais recentes; sem prazo, nada é apagado; `.log` nunca.
10. Base limpa (24/11/2026): o caminho normal não traz compatibilidade com base, cadastro ou export de versão anterior; versão diferente bloqueia a gravação. Base sem `schemaVersion` ou com versão menor abre só para consulta com "Base de versão anterior. Comece uma base nova nesta pasta."; export de outro motor em versão anterior não é usado ("Dados de <página> em versão anterior"); base nova já nasce com `schemaVersion`. O bloqueio já vale para o cadastro (`vacutainer-cadastros.json`, versão 2), Administração (`portal-base.json`), Produção (`oee-vacutainer-base.json`, versão 2: não guarda linhas, equipamentos, famílias, catálogos, turnos, metas nem códigos de parada, que o `ProdCad` monta em memória a partir do cadastro), Paradas, Equipamentos, Iniciativas, Linha 360°, Ordens da Produção (`ordens-base.json`), Waste (`perdas-base.json`) e Gestão de Gel (`fifo-base.json`); nesses três a base de versão anterior não é lida nem gravada, e a cópia de versão anterior é recusada na restauração (teste `base-limpa-motores`). O projeto começa de base limpa (decisão do responsável, 25/11/2026): não há migração de dados. Bases gravadas antes disso (a main não gravava `schemaVersion` no Waste nem no Gel) só abrem para consulta; use uma pasta nova. Exceção prevista (D02, Plano Mestre 6.3), não incorporada: um migrador pontual de uso único, fora do caminho normal, ficou como PR de reserva (#155, com o carimbo M1b do Waste e do Gel) para o caso de se querer aproveitar dados antigos. Lista do que saiu: [BASE-LIMPA](docs/BASE-LIMPA.md); o teste `base-limpa.test.mjs` (lista `PROIBIDO`) impede a volta ao caminho normal.

## Comandos na raiz

```sh
npm ci
npx playwright install chromium
npm run build
npm run test:unit
npm test
npm run test:plataforma
npm run test:reprodutibilidade
```

`node scripts/cenario-demo.cjs --gravar` refaz o cenário da demonstração (dados/cenario) com o formato e os exports do código atual; rodar depois de mudar exports ou formato de base. Os testes rodam sem internet: pedido externo reprova (testes/http-local.cjs).

A cada versão nova da plataforma, acrescente a entrada em **Administração › Novidades** (`NOVIDADES` em motor/portal; frases curtas: novo, melhoria ou correção); o teste `novidades` exige que a versão da plataforma seja a primeira. Se a entrega precisa de teste ou validação do responsável, gere também o checklist de homologação da versão: `node scripts/homologacao.mjs nova`, complete "como testar" e "esperado" e depois rode `node scripts/homologacao.mjs` (ver [homologacao/LEIAME.md](homologacao/LEIAME.md)).

`npm run atualizar:metadados` valida e atualiza hashes após mudanças no código incorporado. `npm run dev` serve o próprio arquivo apenas para desenvolvimento. Não recriar build.py, aplicar_kit21.py ou um empacotador que dependa de páginas separadas. A regressão preserva as suítes operacionais de `testes/tudo.js` e os testes de integração da plataforma; testes de geradores removidos foram substituídos pela validação do HTML canônico.

Aparência de página: skill [padrao-visual](.claude/skills/padrao-visual/SKILL.md), com `node scripts/varredura-visual.mjs --modulo "<Módulo>" --aba <id>`; só visual, sem fórmula.

Resultados e exclusões: [CONSOLIDACAO](docs/CONSOLIDACAO.md). Pendências únicas: [PENDENCIAS](PENDENCIAS.md). O histórico anterior foi retirado da árvore ativa, sem apagar o histórico Git.
