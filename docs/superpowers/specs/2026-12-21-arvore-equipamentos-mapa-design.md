# Árvore de equipamentos, mapa único e cadastro de campo

Estado: aprovado pelo responsável · 21/12/2026 · pedido do responsável (conversa de 21/12/2026) · Entregas 1 a 4 prontas; Entrega 5a (consulta no celular, EQ-ARV-05a) pronta na plataforma 3.2.213; 5b (cadastro de campo pelo celular ADM, EQ-ARV-05b) pronta na plataforma 3.2.226; 6 (análise por área, EQ-ARV-06) pronta, sem número de versão

## Intenção

O técnico precisa **achar o equipamento rápido** e chegar ao detalhe dele (OS, fotos, local) sem procurar entre telas. Para isso:

- o que se cadastra na Administração como equipamento aparece na Linha 360° e o que se faz no mapa aparece no cadastro, **sem dois registros que possam divergir**;
- a linha vira uma **árvore**: Área Trayloader › Esteira, Elevador, Talha, Pick and place › subitens › componentes;
- o mapa mostra **mais detalhe conforme se aproxima** (macro afastado, subsistemas mais perto, componentes no futuro);
- a ficha do equipamento abre o próprio mapa, onde se arrasta o ponto e se veem todas as fotos dele;
- o levantamento em campo (local e fotos) é feito **pelo celular ADM** e entra na plataforma por importação, e o mapa novo chega aos celulares dos técnicos.

## Decisões do responsável (21/12/2026)

| Decisão | Valor |
|---|---|
| O que se arrasta | o **ponto inteiro**, com opção de **separar** um equipamento num ponto próprio |
| Hierarquia | subsistemas são **equipamentos com pai** (podem receber OS própria); o nível de cima tem o nome da área (ex.: "Área Trayloader"); depois subitens e componentes ("árvore da linha") |
| Autorização | **total** para o campo novo de equipamento pai no cadastro (regra 7 do CLAUDE.md) |
| Nível de cima | a Trayloader **é um equipamento de verdade** (o principal da área) e é o **pai**; o mapa a mostra como "Área Trayloader". Sem "agrupador": nada sai das listas de operação |
| Análise por área | **A · área = máquina principal**: ITP e estados da área = os do pai; paradas da área = as do pai **e** dos filhos, com Pareto por subsistema; gargalo e limitante da linha comparam só as máquinas principais (sem pai). Sem fórmula nova |
| Ordem | 6 entregas: árvore › mapa › fotos › ficha › celular › análise por área |
| Dono da foto | **a pasta define, o mapa corrige** |
| Celular | **módulo novo dentro do Linha** ("Cadastro de campo"), não um HTML novo (mantém a decisão de 07/12/2026) |
| Onde fica a posição | só na Linha 360° (hierarquia só no cadastro) |
| Mapa na ficha | **a Linha 360° abre sobre a ficha** (abordagem A abaixo) |
| Execução | usar agentes para acelerar e validar |

## Objetivos

1. Cadastro de equipamento com **pai** e vista em **árvore** na Administração, com "+ filho".
2. **Um vínculo só** entre equipamento e mapa: o ponto da Linha 360° guarda os equipamentos; o cadastro mostra o local lendo o export.
3. Mapa por **nível de zoom**: cada nível da árvore aparece a partir de um zoom; o pai tem contorno clicável que aproxima nele.
4. Achar rápido: nome ao passar o mouse, **lista lateral** com busca e árvore, filtro "sem local".
5. Botão direito › Adicionar equipamento: **vincular um existente sem local** ou **criar novo** (com o pai sugerido).
6. Fotos ligadas ao equipamento pela pasta, com correção no mapa; galeria na ficha.
7. Ficha do equipamento › **Mapa**: Linha 360° por cima da ficha, focada no equipamento, com arrastar (quem tem permissão) e fotos.
8. Celular ADM: navega a árvore, arrasta o ponto, propõe filhos, tira fotos com marcas e nome automático, envia a proposta; a plataforma importa, aprova e devolve o mapa novo.
9. Análise por área (Entrega 6): ITP/estados do pai, paradas do pai e dos filhos com Pareto por subsistema, OS e ações da área.

## Fora do escopo

- Componentes **no mapa** e propostos **pelo celular** (o componente fecha a árvore no cadastro; desenhá-lo no mapa fica para depois).
- OEE completo (disponibilidade × performance × qualidade) por área: não há contagem de produção por área. A área usa ITP, estados, paradas e OS (Entrega 6).
- Fórmula nova de ITP ou união de tempos entre equipamentos (abordagem B, descartada).
- Sincronização com SAP (o pai é interno; SAP continua como está).
- Mudar a classificação de paradas, OSM/MES/AM/TPM.
- Mudar o receptor do Drive (gravar em `Cadastro/` já é aceito pelo v6).
- Migração de bases antigas (base limpa, regra 10).

## O que seria um fracasso mesmo funcionando

- Mapa vira uma nuvem de pinos ilegível quando a árvore cresce.
- Equipamento aparece num lugar no cadastro e noutro no mapa.
- Qualquer número de OEE, ITP, paradas ou Waste muda por causa da árvore.
- Fotos copiadas para dentro das bases JSON.
- Mais cliques que hoje para o caso comum (achar o EQ e ver onde está).
- Um segundo HTML de produto além do Linha.

## Restrições do projeto que valem aqui

- Regra 1: só a Administração (motor/portal) grava `vacutainer-cadastros.json`; só a Linha 360° grava `linha360-base.json`. Cada um lê o outro pelo export.
- Regra 3: gravação com releitura, backup, fila e confirmação (Store e `vacEditarBase` de cada motor).
- Regra 7: campo `pai` autorizado (21/12/2026).
- Regra 10: base limpa, sem caminho de compatibilidade; o que sair do caminho normal entra na lista `PROIBIDO` se for o caso.
- Exports aditivos: `exportsVersion` continua 1.
- Cada versão nova: entrada em `NOVIDADES` (motor/portal) e checklist de homologação (`node scripts/homologacao.mjs nova`).
- Ferramentas: HTML único, `node scripts/bloco.mjs` para editar blocos, testes sem internet.

## Abordagens consideradas

### Onde fica o "onde o equipamento está"

| | Como | Escolha |
|---|---|---|
| **A. Posição só na Linha 360°** | `pontos[].equipamentos` é a verdade; cadastro lê pelo export | **Escolhida**: respeita a regra 1, só um lugar grava |
| B. Posição no cadastro | `pontoLinha360` + x/y no equipamento | Descartada: arrastar no mapa obrigaria a Linha 360° a gravar o cadastro |

### Mapa dentro da ficha

| | Como | Ganha | Perde |
|---|---|---|---|
| **A. Linha 360° abre sobre a ficha** (escolhida) | A casca mostra o quadro da Linha 360° por cima do Equipamentos, focado no equipamento | Um mapa só; arrastar grava pelo dono; tudo que melhora no mapa vale na ficha | Mudança média na casca |
| B. Mapinha no Equipamentos | Desenho só de leitura a partir do export | Simples na ficha | Duas telas de mapa; não arrasta na ficha |
| C. Ficha dentro da Linha 360° | Nova aba Ficha | Mapa e ficha juntos | Ficha duplicada |

## O desenho, por entrega

### Entrega 1 · Árvore no cadastro (motor/portal)

- Campo novo em `CAD_T.equipamentos`: `['pai','Equipamento pai','ref','equipamentos']`. Opções excluem o próprio item e todos os seus descendentes.
- Validação em `cadValidarItem`: `pai` existe e está ativo; **sem ciclo**; equipamento `tipo:'linha'` não tem pai e não é pai de ninguém. Vale também no caminho de criação automática (rota `planta/`).
- Desativar um pai com filhos ativos: pede confirmação e lista os filhos; os filhos ficam ativos e sem pai visível como "pai desativado" (não se reescreve o `pai` gravado; vigência e histórico preservados).
- **Nível** = profundidade (1 = sem pai). Calculado, não gravado.
- Cadastros › Equipamentos ganha seletor **Lista | Árvore** (preferência do navegador). Árvore: abre e fecha nós, mostra código, nome, nº de filhos e o local na planta (lido do export da Linha 360°: "Ponto 7" ou "sem local"); cada nó tem **+ filho** (abre a ficha nova com `pai` preenchido) e **Ver no mapa**.
- Ficha do equipamento (Portal) mostra o caminho (`Área Trayloader › Elevador`) e a lista de filhos com link.
- Componentes (`CAD_T.componentes`) continuam como estão e aparecem na árvore como folhas do equipamento dono, com **+ componente** em cada equipamento (abre a ficha nova de componente com o equipamento preenchido). Pelo celular, componentes ficam para depois.
- Export do cadastro já entrega `equipamentos`; os leitores passam a usar `pai` quando existir.
- Sem `pai` tudo continua como hoje (lista plana = árvore de um nível).

### Entrega 2 · Mapa único e por nível (motor/linha)

**Um vínculo só**
- `pontos[].equipamentos` é a única fonte. O fallback por `pontoLinha360` em `eqDoPonto` sai do caminho normal; o fallback por `chaves` continua só como **sugestão** marcada ("sugerido"), como hoje.
- Um equipamento fica em **no máximo um ponto** (ver Calls do construtor). Vincular a outro ponto tira do anterior, com aviso.
- A criação de equipamento a partir do mapa (`abrirEquipamento` › Portal) continua; na volta (`voltar` com o código criado), a Linha 360° grava o código em `pontos[].equipamentos`. O `pontoLinha360` deixa de ser lido pela Linha 360°; no Portal ele só serve para reabrir a ficha pela rota `planta/` (ver Calls do construtor).
- Pendência `pontoSemEquipamento` continua; nova pendência sev 2 `equipamentoSemLocal` (equipamento ativo de `tipo:'equipamento'` sem ponto), com link para a lista "sem local".

**Nível e zoom**
- Nível do ponto = menor nível entre os equipamentos dele (ponto sem equipamento = nível 1).
- Visível a partir de: nível 1 sempre; nível 2 com zoom ≥ 150%; nível 3 com ≥ 300%; nível 4+ com ≥ 500% (constantes num só lugar).
- Pino menor conforme o nível. O ponto selecionado e os resultados de busca ficam visíveis em qualquer zoom.
- Camadas ITP, Utilização, Estado e Fluxo continuam iguais; só a visibilidade por nível se aplica por cima.

**Contorno do pai**
- O ponto pode ter contorno (`pol`, em % do desenho, mesmo formato das áreas), desenhado em Configuração pelo editor de contorno que já existe (`iniciarContorno`). Bloco aditivo no `{k:'ponto'}`.
- Na Visão da linha, clicar no contorno ou no pino de um pai aproxima até caber o contorno (função nova de enquadrar pela caixa do polígono) e mostra o nível seguinte.
- Afastado, o contorno aparece leve com o nome; não substitui as áreas de processo (Preparação, Montagem, Rotulagem), que continuam como estão.

**Achar rápido**
- Passar o mouse no pino: `Ponto 7 · EQ31 Elevador · EQ32 Talha` e o caminho do pai.
- Painel lateral **Equipamentos** (Visão e Configuração): busca por código ou nome, árvore, filtro **Sem local**; clicar foca e seleciona o ponto (mesmo em zoom que não mostraria o nível).
- Rota nova: `#foco=EQ31` (zoom no ponto do equipamento, seleção, painel aberto nele).

**Botão direito › Adicionar equipamento** (Configuração)
- Abre uma escolha com duas abas:
  - **Vincular existente sem local**: lista os equipamentos sem ponto, com busca; se o clique foi dentro do contorno de um pai, os filhos dele vêm primeiro. Escolher cria o ponto ali com o equipamento.
  - **Criar novo**: o fluxo atual para a Administração, com o `pai` sugerido (o pai do contorno clicado).
- Clicando num ponto existente: **Adicionar equipamento a este ponto** (mesma escolha) e, para cada equipamento do ponto, **Separar EQxx num ponto próprio** (cria ponto ao lado, tira do original, entra em modo mover).

**Export (aditivo)**
- `pontos[]` ganha `x`, `y`, `pol` (se houver) e `nivel`.
- Novo `semLocal: [códigos]`.

### Entrega 3 · Fotos ligadas ao equipamento (motor/linha)

- **Pasta define:** para cada arquivo de `IMAGENS/Linha`, o dono é a pasta mais funda do caminho (até 4 níveis, `vacImagens` já devolve `pasta`) cujo nome começa por um código do cadastro seguido de espaço, `_`, `-` ou fim (`EQ31 Elevador`, `EQ31_Elevador`, `EQ31`). Sem pasta assim, a foto fica sem dono.
- **Mapa corrige:** a foto no mapa (`{k:'foto'}`) ganha `eq` opcional, que vale sobre a pasta. Na janela da foto: **Equipamento: EQ31 (pela pasta) › trocar**. Ao colocar uma foto no mapa sem dono, sugere o equipamento do ponto mais próximo.
- Filtro novo no banco de fotos: **Equipamento** (inclui "sem dono").
- Export aditivo: `fotos: [{arq, eq, origem:'pasta'|'mapa', x?, y?}]` (só caminho, nunca a imagem).

### Entrega 4 · Ficha do equipamento › Mapa (casca + motor/equip + motor/linha)

- Na ficha e na gaveta do Equipamentos, **Ver na planta** vira **Mapa** e abre a Linha 360° **por cima** do Equipamentos, sem sair da ficha.
- Casca (modulo/App, ModuleFrame): modo sobreposto que **reaproveita o quadro da Linha 360°** já existente (não cria um segundo quadro, porque o mapa de quadros é por módulo), mostrando-o por cima com o Equipamentos visível por baixo; **Fechar** (e Esc) volta à ficha no mesmo ponto.
- A Linha 360° recebe `#foco=EQ31&sobre=1`: modo foco com
  - zoom no ponto e seleção;
  - **Mover ponto** (arrastar) para quem tem permissão `configurar`; sem permissão, só consulta;
  - faixa de **fotos do equipamento** (próprias e, com uma chave, as dos filhos), clicar amplia, **Localizar na planta**;
  - equipamento sem local: aviso e **Colocar no mapa** (clique no mapa cria o ponto com ele).
- O Equipamentos também mostra na ficha uma **galeria** (lida do export de fotos da Linha 360°) e o caminho na árvore.
- Gravação continua sendo da Linha 360° (Store e Web Locks dela).

### Entrega 5 · Celular · Cadastro de campo (celular/*, motor/portal, motor/linha)

**Pacote para o celular**
- `linha-mapa` v1 ganha, aditivo: `arv: [{c, n, p}]` (código, nome, pai) e, por ponto, `pol` e `niv`. O app antigo ignora o que não conhece.

**Módulo `cad` no Linha** (5º botão, `NOMES`, `menu()`, `MT_APP.gerarLinha` e `scripts/celular-site.mjs`)
- Todos os celulares: consulta da árvore e do mapa (achar o equipamento, ver onde está).
- Só o celular ADM (`GD.adm()`): editar.
  1. Escolhe o nó (ex.: Área Trayloader); o mapa abre focado nele.
  2. **Arrasta o ponto** (novo no celular: segurar e arrastar o pino; arrastar fora do pino continua movendo o mapa) ou toca para pôr um ponto novo.
  3. **+ Filho**: nome e pai; ganha id provisório (`N1`, `N2`…) até a aprovação.
  4. **Fotos**: várias por nó, com marcas (`vacMarcas`), reduzidas como na Manutenção (1280 px). Nome automático `<COD>_<Nome>_<AAAAMMDD>_<nn>.jpg` (filho novo usa o id provisório). As marcas vão gravadas na imagem enviada; a lista de marcas vai também no JSON.
  5. Rascunho no aparelho, sobrevive sem sinal.
  6. **Enviar ao Drive**: `Cadastro/<AAAAMMDD>-<IDadm>-<n>/` com `proposta.json` (`a:'linha-cadastro-proposta'`, `v:1`, `id`, `baseMapa` = id do mapa que o celular tinha, `porId`, `mudancas: {posicoes, novos, fotos}`) e as fotos (`b64`, receptor v6, até 25 MB por arquivo). Plano B sem sinal: compartilhar os arquivos.

**Na plataforma**
- Importações › Importação via celular aceita a `linha-cadastro-proposta` + as fotos (seleção de vários arquivos ou da pasta baixada). Vai para a caixa (`vacCelCaixa`, tipo novo).
- **Aprovação em dois passos, cada dono grava o seu:**
  1. Administração: cria os equipamentos novos (código `EqMes.proximo`, `pai` resolvido) pela fila do cadastro e guarda a tabela id provisório › código no item da caixa.
  2. Linha 360° › Propostas na caixa: aplica posições e pontos novos, copia as fotos para `IMAGENS/Linha/<COD Nome>/` (escrita na pasta com `Store.sub(...,true)`, como os Formulários; nunca sobrescreve: nome repetido ganha sufixo) e registra a proposta como aprovada. Conflito (o ponto foi movido na plataforma depois de `baseMapa`) pede escolha, como em `ModProp`.
- Aprovar de novo a mesma proposta não duplica.
- **Volta:** Linha 360° › Enviar mapa ao celular leva `aprovadas` (ids); o celular ADM limpa o rascunho e publica `Gestao/mapa.json`; os técnicos baixam como hoje.

### Entrega 6 · Análise por área (motor/equip, motor/paradas, motor/oee só leitura, relatórios)

**Regra (abordagem A, decidida em 21/12/2026):**
- Área = um equipamento **pai** e todos os seus descendentes. Equipamento sem filhos não é área.
- **ITP, utilização e estados da área = os do pai**, exatamente como já calculados (`estadosEquipamento`). Nada é somado nem recalculado.
- **Paradas da área** = eventos apontados no pai **e** em qualquer descendente; Pareto por **subsistema** (filho direto que contém o equipamento apontado; o próprio pai aparece como "Trayloader (própria)") e por motivo. Minutos somados como minutos-máquina, sempre rotulados assim (não são tempo de linha).
- **OS e ações da área** = as do pai e dos descendentes.
- **Gargalo, limitante e "perdendo por espera"** da linha passam a comparar só equipamentos **sem pai** (com a árvore vazia, nada muda).
- Filho com tempo por estado aparece no detalhe da área com o ITP dele, só como informação.

**Onde aparece:**
- Filtro **Área** (lista dos pais) no Paradas, no Equipamentos (Quadro, Linha do tempo, Falhas) e na Linha do tempo da Produção: filtra para a subárvore.
- **Quadro de saúde**: o pai vira uma peça de área (ITP do pai + "n subsistemas", paradas da área) que abre nos filhos.
- **Ficha do pai**: seção "Área" com Pareto por subsistema, OS e ações da área.
- **Relatórios**: assunto "Paradas por área" no relatório de paradas e na Newsletter (opção).
- Export do Equipamentos (aditivo): `areas: [{pai, filhos:[códigos], paradasMin, paradasN, porSubsistema:[{cod, min, n}]}]` por período pedido.

## Testes (por entrega)

- 1: `pai` válido, ciclo recusado, linha sem pai, árvore e "+ filho", desativar pai com filhos.
- 2: vínculo único (vincular move), separar, visibilidade por zoom e nível, contorno enquadra, hover, busca, `#foco=`, menu com vincular/criar, export aditivo, pendência `equipamentoSemLocal`.
- 3: dono pela pasta (vários nomes), correção pelo mapa vence, filtro, export de fotos.
- 4: sobreposição abre e fecha sem perder a ficha, arrastar grava na Linha 360°, sem permissão não arrasta, galeria.
- 6: paradas do filho entram na área do pai e no Pareto do subsistema certo; ITP da área = ITP do pai; gargalo ignora filhos; árvore vazia = números de hoje idênticos (teste de regressão com o cenário); filtro Área nas três páginas.
- 5: pacote `arv` aditivo (app antigo ignora), arrastar no celular, nome das fotos, envio para `Cadastro/`, importação, aprovação em dois passos, idempotência, conflito, `aprovadas` limpa o rascunho.
- Em todas: suites existentes (`npm test`, `test:plataforma`, `test:celular`), `base-limpa`, `novidades`, homologação da versão.

## Calls do construtor (decisões minhas, para conferir)

- Componentes: "+ componente" na árvore agora, pelo celular depois (minha recomendação; a pergunta ficou sem resposta explícita).
- Nome do campo `pai` e limites de zoom (150 / 300 / 500%).
- Um equipamento em no máximo um ponto.
- `pontoLinha360` deixa de ser lido pela Linha 360°; no Portal fica só como atalho da rota `planta/` (base limpa: sem migração).
- Pai desativado não reescreve os filhos.
- Marcas gravadas na foto enviada pelo celular (e também no JSON).
- Fotos importadas vão para `IMAGENS/Linha/<COD Nome>/` copiadas pela Linha 360°.
- Aprovação do celular em dois passos (Administração e Linha 360°), para cada um gravar só a sua base.

### Respostas à revisão do construtor (minhas, para conferir)

- **Vínculos já feitos pelo `pontoLinha360`:** a Linha 360° continua lendo esse campo só como **sugestão** (como as `chaves`) e mostra em Configuração o botão **Gravar vínculos sugeridos**, que grava `pontos[].equipamentos` uma vez. Nada se perde em pasta que já tenha vínculos; não é compatibilidade de versão (regra 10 não se aplica).
- **Filho sem pino próprio:** herda o local do pai ("dentro de Área Trayloader"). Não entra na pendência `equipamentoSemLocal`, que vale só para quem não tem pino nem ancestral com pino. O filtro do painel mostra à parte "sem pino próprio". `#foco=` de um filho sem pino foca o ponto do pai.
- **Id provisório › código entre os dois passos da aprovação:** o equipamento criado a partir de uma proposta guarda no cadastro `origem: {proposta, prov}` (aditivo, gravado pela Administração). A Linha 360° resolve pelo export do cadastro, então os dois passos podem ser feitos em computadores ou por pessoas diferentes.
- **Foto principal do cadastro:** continua sendo a capa (campo `foto`, primeira na galeria). "Pasta define" lê só `IMAGENS/Linha` (o banco do mapa).
- **Zoom:** limites relativos ao máximo da planta: nível 2 ≥ 150%, nível 3 ≥ 300%, nível 4+ ≥ o menor entre 500% e o zoom máximo (400% na planta embutida, 800% no SVG).

## O que fica para quem constrói

- Visual exato do painel, da árvore e do modo sobreposto (seguir a skill padrao-visual).
- Como a casca implementa a sobreposição sem quebrar `frames` por id.
- Estrutura interna do rascunho no celular e do item da caixa.
- Divisão em PRs por entrega e versões (plataforma e Linha).
