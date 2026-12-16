# Linha: marcas coloridas na foto, mapa na OS e na Rotina, camada de atendimentos na Linha 360°

Estado: desenho para aprovação · 16/12/2026 · pedido do responsável (conversa de 16/12/2026)

## Intenção

O técnico tira ou escolhe uma foto no app e marca nela com seta, círculo, retângulo ou número, como nos Formulários da plataforma. **A cor da marca diz o tipo** e é a mesma no app e na plataforma (seta verde = melhoria). Ao abrir uma OS ou ao lançar a Rotina, aparece a planta; ele toca onde está trabalhando, aponta o equipamento e segue. Quando o dado chega à plataforma, a Linha 360° mostra **onde** cada tipo de atendimento acontece e **quantos**.

Por quê: hoje o app sabe *o quê* e *quanto tempo*, mas não *onde*. O responsável quer transformar foto + local em dado de gestão (mapa de calor, contagem), sem digitar nada além do que já se digita.

## Objetivos

1. Uma paleta única, com significado, nos dois lados.
2. Marcar foto no celular com o dedo, sem alterar a foto original.
3. Tocar na planta ao abrir uma OS **e** em cada linha da Rotina (na Rotina, foto continua opcional; o técnico escreve o que fez naquele local).
4. Linha 360° com uma camada nova que conta atendimentos por local e por tipo.
5. Funcionar sem sinal depois da primeira carga (planta e pontos ficam no celular).
6. Android e iPhone.

## Fora do escopo

- Colocar cada marca da foto como ponto próprio no mapa. A unidade é a **OS** (ou a linha da Rotina), no local tocado.
- Mostrar a foto marcada dentro da plataforma. A imagem continua indo só no PDF; à plataforma vão contagens e vetores das marcas.
- Reclassificar marcas antigas dos Formulários (ficam como estão; ver Cores).
- Mudar fórmula, turno, parada, OSM/MES/AM/TPM, ou qualquer export existente além do bloco aditivo descrito aqui.
- Os links de WhatsApp (em espera).

## O que seria um fracasso mesmo funcionando

- A planta da fábrica na página pública do Linha ou no repositório.
- O mapa atrasar o técnico: abrir OS ou Rotina não pode exigir mais cliques do que hoje. O mapa é **opcional** (Pular).
- Ausência de dado virar zero na camada nova.

## Restrições do projeto

- Página do Linha e repositório são públicos: só código. Planta e pontos entram pelo Drive/QR.
- Portal é dono do cadastro; cada motor grava só suas bases. Bloco novo no Equipamentos é **aditivo** (autorizado pelo pedido); `schemaVersion` não muda.
- Pessoa por ID. Não-conformidade de nome não importa aqui.
- Layout não altera números, filtros, metas.
- Sem token em git; segredos só via Actions.
- Cenário de teste exclusivamente fictício: a planta de teste é desenhada para os testes.
- Nomes: o app já chama de **pontos** os "pontos a corrigir" do atendimento, e a Linha 360° chama de **pontos** os locais da planta; e a camada **Ocorrências** da Linha 360° é de paradas. O texto novo usa **local** (posição tocada) e **Atendimentos** (camada nova).

## Abordagens consideradas

| | Como | Custo |
|---|---|---|
| A | Um bloco único (cores, desenho e editor) usado pela plataforma e pelo app | Troca o editor dos Formulários; risco de regressão |
| B | Editor novo só no app, cores copiadas | Duas cópias; as cores podem divergir |
| **C (escolhida)** | **Bloco compartilhado só com cores e desenho das marcas; editor do app novo, para toque; plataforma só troca a paleta** | O editor da plataforma segue; o app ganha um editor próprio |

Motivo: as cores ficam em um lugar só (o ponto principal do pedido) e o editor do app é pensado para dedo, não para mouse.

## Desenho

### Cores (valem nos dois lados)

| Chave | Cor | Significa |
|---|---|---|
| emergencia | `#c93c3c` | Emergência |
| corretiva | `#d9822b` | Corretiva |
| preventiva | `#2f6fd6` | Preventiva |
| melhoria | `#2f9e6e` | Melhoria |
| info-preto | `#111111` | Informativa |
| info-branco | `#ffffff` | Informativa |

As quatro primeiras são as do app (decisão do responsável). Preto e branco são só informativos: **não entram em nenhuma contagem**.

Marca nova guarda `tp` (a chave) e `c` (o hex, para imprimir sem depender da tabela). Marca antiga dos Formulários guarda só `c`: é desenhada como estava e vale como informativa; não é reinterpretada (o vermelho antigo não vira Emergência). Cor padrão da marca nova no app = tipo do atendimento aberto; o técnico troca com um toque.

### Entrega 1 · Editor de foto e paleta única (Linha 2.29.0)

- **Bloco compartilhado** `comum/marcas`: tabela de cores, ferramentas (seta, círculo, retângulo, número) e o desenho em SVG (hoje `fmSvgMarcas` da Linha 360°, sem mudar o visual). Entra na página do Linha pelo mesmo caminho que o `vacQR`/`jsqr` já usam; na Linha 360° substitui `FM_CORES` e o desenho atual.
- **Editor do app** (Manutenção): botão **Marcar** em cada foto abre tela cheia. Ferramentas e 6 cores (4 tipos com nome + 2 informativas). Arrastar com o dedo desenha; toque seleciona; cada marca ganha número e texto curto opcional ("o que é"); desfazer; apagar a selecionada. Marcas = vetores em % da foto, guardados em `foto.marcas`; a imagem não é alterada e dá para reeditar.
- **Pacote `manutencao` v1** (aditivo): `fotos:[{etq,leg,marcas:[{t,tp,c,x1,y1,x2,y2,txt}]}]`. Quem lê sem conhecer o campo ignora.
- **PDF do atendimento** desenha as marcas sobre a foto (sem isso elas se perderiam no relatório).
- **Plataforma** (Formulários A4): o seletor de cores passa às 6 da tabela; marcas antigas continuam.
- **Os 3 pontos menores da Entrega 2 do Drive:**
  1. nome de técnico/operador mudou → o arquivo do item vai para a pasta nova e o da antiga é apagado (manda "apagado" do antigo e depois o novo; sem mudar o receptor);
  2. envio que falha sempre não segura os seguintes: o item com falha é pulado, volta na próxima rodada e há limite de falhas seguidas por rodada;
  3. `linha.gestao.eqrev` é limpo quando o IndexedDB dos dias está vazio.
- Sem mudança no receptor. Versão: Linha 2.29.0 · plataforma 3.2.92.

### Entrega 2 · Mapa na OS e na Rotina (Linha 2.30.0 · plataforma 3.2.93)

- **Planta:** o arquivo `planta_baixa.svg` fica no Drive em `Gestao/` (já legível pelo token de leitura; o receptor atual não muda). O celular baixa uma vez, guarda no IndexedDB e confere a data do arquivo (`listar` já devolve `em`) a cada rodada de 15 min. Sem planta: o botão mostra "Mapa ainda não baixado" e não bloqueia nada. Mesmo enquadramento do `PLANTA_BAIXA.SVG` da plataforma (posições em % do desenho).
- **Pontos da planta:** a **Linha 360°** gera o pacote `linha-mapa` v1 (`{a,v,id,geradoEm,vb,pontos:[{id,n,x,y,eqs:[código]}]}`), no molde do `linha-os` do Equipamentos (QR ou arquivo). O celular ADM carrega e publica em `Gestao/mapa.json`; os demais leem com o leitor existente. Nenhum motor lê a base do outro (contrato 1).
- **Tela do mapa** (tela cheia, zoom por pinça, arrastar): pontos como bolinhas numeradas; um toque em qualquer lugar põe o marcador; mostra o ponto mais próximo e a lista dos equipamentos dele **como sugestão** que preenche o equipamento do atendimento (o técnico confirma ou muda). Botões: **Confirmar**, **Pular**, **Mesmo local de antes**.
- **Quando abre:** ao criar atendimento novo e, na Rotina, ao adicionar uma linha. Nunca reabre sozinho em atendimento já salvo; o local aparece como botão 📍 editável.
- **Dados:** atendimento ganha `local:{x,y,ponto,mapaRev}`; linha da Rotina ganha `local` e `txt` (o que fez ali, curto). Pacotes `manutencao` e `rotina`: campos aditivos.
- **Receptor:** o item enviado já leva o pacote; nada a mudar.

### Entrega 3 · Camada Atendimentos na Linha 360° (plataforma 3.2.94)

- **Importação:** Equipamentos › Importar do celular guarda `local` e o resumo das marcas no apontamento (`cel`, bloco aditivo já existente para o celular). A linha da Rotina segue o mesmo caminho que a Rotina já tem hoje (o plano confirma o destino).
- **Export aditivo do Equipamentos** (`exportsVersion` continua 1): `atendimentosMapa: [{id, dia, origem:'os'|'rotina', tipo, local:{x,y,ponto}, equipamento, itens:{emergencia,corretiva,preventiva,melhoria}, min}]`. Sem local = fica de fora e é contado em "Sem local no mapa". Sem export = "sem dados", nunca zero.
- **Camada** `Atendimentos` na Visão da linha (ao lado de Tempo parado, Ocorrências, Quebras): uma bola por local agrupado; **tamanho cresce com a contagem** (raiz quadrada, com teto) e **cor fixa pelo tipo**; o número aparece dentro; bolas próximas se misturam e mostram a zona quente. Chips de tipo filtram (cada cor liga e desliga). Clique abre a lista do local por tipo e período. Botão **Contar: OS | Itens marcados** (OS conta 1 por atendimento; Itens soma as marcas dos 4 tipos). Respeita o período da página. Preto e branco não contam.
- **Linha 360° › Equipamentos:** `Ext.equip` ganha a leitura do bloco novo; nada do que existe muda.

## Ordem, tamanho e testes

Três entregas, cada uma com seu plano e PR:

1. Editor + paleta + 3 pontos (testes: marcação por toque, pacote com marcas, PDF, paleta única nos dois lados, `formularios` sem regressão, os 3 pontos menores).
2. Mapa (testes: planta fictícia, toque, ponto mais próximo, Pular, sem planta, sem sinal, Rotina com local e texto).
3. Plataforma (testes: importação, export, camada, contagem OS × Itens, sem local, sem dado).

## Fica para quem constrói

- Como o bloco `comum/marcas` entra em cada página (precedente: `vacQR`).
- Medir o `planta_baixa.svg` real: se passar de uns 3 MB, gerar no celular ADM uma versão leve (canvas → WebP) e publicar ao lado; decidir no plano da Entrega 2 com o arquivo em mãos.
- Pinça e arrasto no iPhone (Safari) na tela do mapa.
- Tamanho do QR do `linha-mapa` (se passar do limite, só arquivo).
- Confirmar o destino atual da Rotina na plataforma.
