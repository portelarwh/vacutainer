# Pasta IMAGENS: banco de imagens, planta e marca

Estado: vigente · atualizado 2026-12-22

Pedido do responsável em 22/11/2026 (plataforma 1.8.51 e 1.8.52). A pasta `IMAGENS` fica na pasta da linha, ao lado do `Plataforma.html`.
Nada é enviado nem copiado para dentro das bases: a plataforma lê a pasta quando abre, quando você clica em Sincronizar e no botão Atualizar
do banco. Foto nova colocada na pasta aparece sozinha nessas leituras.

```text
Pasta da linha/
├── Plataforma.html
├── IMAGENS/
│   ├── PLANTA_BAIXA.SVG      # planta da linha usada na Linha 360° (vetor; troque o arquivo para atualizar a planta)
│   ├── Marca/                # fontes e logos da BD (docs/MARCA.md); fica fora do banco de imagens
│   ├── Linha/                # fotos da linha: o banco de Configuração › Fotos da Linha 360°
│   │   └── <subpastas>/      # opcionais: viram categorias no filtro "Subpasta"
│   └── <outras pastas>/      # aparecem no "Escolher do banco" dos Formulários
└── 00. Bases/ …
```

## Como funciona

- **Leitura:** `vacImagens` (em comum/bases desde a Entrega 4, 22/12/2026: usado pela Linha 360° e pela galeria da ficha do Equipamentos) lista `IMAGENS/<subpasta>` pela pasta conectada (até 4 níveis de subpasta), com miniaturas de no
  máximo 320 px feitas na hora e guardadas só na sessão. O navegador não lista uma pasta pelo endereço; por isso o banco precisa da pasta da linha
  conectada. Sem ela, o banco mostra o aviso; na demonstração, 8 fotos fictícias.
- **Formatos:** JPG, JPEG, PNG, WebP, GIF, SVG, BMP e AVIF.
- **Quem usa uma foto guarda só o caminho** (`IMAGENS/Linha/x.jpg`). Foto renomeada, movida ou apagada na pasta aparece como "não encontrada"
  (pino vermelho e a lista "No mapa, mas não estão mais na pasta"), sem sumir sem aviso.
- **Galeria da ficha do Equipamentos (Entrega 4):** lê só as fotos que desenha (12 por vez), pelo caminho que o export da Linha 360° dá. Não lista
  `IMAGENS`. Pasta que a Linha 360° não leu aparece "pasta não lida", sem contagem.

## Dono da foto

Cada foto de `IMAGENS/Linha` pode ter um equipamento dono (Linha 360° 3.14.0). Para definir pela pasta, comece o nome dela pelo código do cadastro,
seguido de espaço, `_`, `-` ou nada:

```text
IMAGENS/Linha/
├── EQ31 Elevador/
│   ├── frente.jpg          # dono: EQ31
│   └── detalhes/x.jpg      # dono: EQ31
├── EQ10 Tray/EQ31_Elevador/a.jpg   # vale a pasta mais funda: EQ31
├── Antigo EQ31/b.jpg       # sem dono: o nome não começa pelo código
└── c.jpg                   # sem dono
```

- Maiúscula e minúscula não importam. `EQ3 Bomba` não é `EQ31`, nem o contrário. Código fora do cadastro não é dono.
- O que o mapa corrige (janela da foto › **Trocar**) vence a pasta e fica guardado pelo caminho. Renomear ou mover o arquivo deixa a correção antiga órfã; a tela mostra e deixa remover.
- **Export da Linha** (para a Entrega 4): `fotos: [{arq, eq, origem, x?, y?}]` e `fotosPasta`. `origem` é `pasta`, `mapa` ou vazio.
  Com `fotosPasta:false` a pasta não foi lida: a lista traz só as fotos conhecidas pela base, e `origem` vazio quer dizer **não sei**, não "sem dono".
  Export de versão anterior não tem `fotos` nem `fotosPasta`: leia `fotosPasta` primeiro e trate a ausência como desconhecido.

## Planta da linha (Linha 360°)

- A planta vem de `IMAGENS/PLANTA_BAIXA.SVG`, lida pela pasta conectada ou pelo caminho ao lado do `Plataforma.html`. Sem o arquivo, vale a
  planta embutida (imagem de 2000 × 1125 px, que perde nitidez a partir de uns 200%).
- Em vetor, o zoom vai a 800% sem perder nitidez; com a planta embutida, até 400%. Ctrl + roda do mouse aproxima no ponto do cursor.
- A proporção do desenho vem do `viewBox` (ou de `width`/`height`) do SVG. Pontos, postos, áreas e fotos ficam em % do desenho: uma planta nova
  com o mesmo enquadramento não desloca nada; com outro enquadramento, reposicione os pontos em Configuração › Editar posições.
- Do CAD: exporte a planta como SVG (DWG/DXF → SVG) e salve com o nome `PLANTA_BAIXA.SVG`. Prefira linhas a texto convertido em curvas pesadas;
  arquivos de até alguns MB abrem bem.

## Fotos na planta (Linha 360° › Configuração › Fotos)

Pedido do responsável (23/11/2026, Linha 1.7.0): as fotos se **montam em Configuração** (botão **Fotos** na barra da planta, com zoom pelos
botões − / + e Ctrl + roda do mouse) e a **Visão da linha › camada Fotos** é **só consulta**: mostra as fotos já colocadas, abre a foto e
localiza na planta, sem arrastar nem tirar do mapa. No botão direito da planta de Configuração, **Colocar foto aqui** marca o local e o
próximo clique numa foto do banco a coloca ali. Passar o mouse num pino de foto mostra a miniatura e o nome.

- Ao lado da planta abre o banco `IMAGENS/Linha`, com o filtro **Todas** ou **Não colocadas**, subpasta e busca pelo nome.
- O banco rola dentro do painel (estilo Explorador do Windows), com miniaturas **P / M / G**; só as miniaturas visíveis são lidas e reduzidas, então 200+ fotos abrem rápido. O filtro por nome busca em todas.
- **Clique na miniatura** para ampliar a foto, inclusive antes de colocá-la na planta. Na janela de uma foto já posicionada, **Localizar na planta** centraliza o mapa.
- **Arraste** uma foto do banco até o local na planta. Para mudar de lugar, arraste o pino da foto. Clique no pino para ver a foto grande, o
  ponto mais perto e quem a colocou; ali também fica **Tirar do mapa** (o arquivo continua na pasta).
  Em Configuração, o pino mostra a miniatura em qualquer zoom e traz um **×** para tirar do mapa; também vale o **×** na miniatura do banco e a tecla **Delete** no pino focado.
- Afastado, as fotos próximas viram um pino com o número de fotos; clique para aproximar. A partir de 200%, cada foto aparece com a miniatura.
- **Modo de exibição** (3.2.12): seletor **Fotos | Pinos** no topo do banco, em Configuração e na Visão da linha. Fotos mostra a miniatura no mapa; Pinos mostra um pino por foto (clique abre a foto) e o agrupamento com número continua. Preferência do navegador (`vac.linha.fotosModo`), não vai para a base nem altera `fotos`.
- **Mira ao posicionar**: ao arrastar do banco ou mover um pino, a foto sai de cena e o cursor vira um pino com a ponta no ponto exato (mais uma mira no mapa); ao soltar volta a foto ou o pino.
- Gravação: bloco aditivo `fotos` em `linha360-base.json` (`{k:'foto'}`), com id = caminho do arquivo, `x`/`y` em %, `em`, `por`, `porId`.
  Nada se apaga: tirar do mapa grava `ativo:false` com quem e quando.

## Formulários A4

"Escolher do banco" lista a pasta `IMAGENS` inteira (menos `Marca`). A foto escolhida é reduzida e copiada para `Formularios/` junto do
formulário, como em "Adicionar fotos": trocar ou apagar a foto do banco depois não muda o formulário.
