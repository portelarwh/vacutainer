# Simulador do Linha e roteiro de implantação · projeto

Data: 21/12/2026 · Plataforma alvo: 3.2.130 · Linha: 2.42.0 (sem mudança).

## Por quê

O responsável quer testar o app Linha no computador, sem pegar o celular a cada versão. Quer ver o Linha num celular desenhado na tela (Android, iPhone ou tablet), navegar e usar dados de demonstração. Hoje, para testar, precisa gerar o `Linha.html`, mandar para o celular e passar QR de um lado para o outro.

O roteiro de implantação resolve outra dor: na troca de versão, saber quais aparelhos já foram atualizados, e quais ficaram para trás, no receptor, na página e em cada celular.

## Metas

1. **Simulador** dentro da Administração › Cadastros › Apps de celular, ao lado de "Gerar Linha.html". Só aparece para quem pode gerar o Linha, com as mesmas regras do botão atual.
   - Mostra o Linha **desta plataforma**, montado pela mesma função de "Gerar Linha.html" (`MT_APP.gerarLinha(D)`), dentro de uma moldura de aparelho: Android (360×800), iPhone (390×844) e Tablet (800×1280), com botão para girar. Se não couber na tela, a moldura é reduzida.
   - Opção **"Linha.html da pasta"**, quando há pasta conectada e o arquivo existe: mostra a versão que está com os celulares, só para comparar.
   - O celular simulado guarda tudo num **espaço só dele**: não lê nem grava os dados do navegador da plataforma nem de um Linha aberto em outra aba. Botão **Zerar** apaga esse espaço.
   - **Perfil do celular** (Operador, Técnico, ADM), conforme a lógica que o Linha já tem para o celular ADM.
   - **Gerar dados de demonstração**: preenche o celular simulado com dados fictícios, de modo que todas as telas tenham o que mostrar:
     - turnos (abertos e fechados), atendimentos em várias situações e rotina do dia;
     - OS abertas e o dia (ordens, plano e ações);
     - modelos de checklist.
   - **Transmissão sem QR**, nos dois sentidos:
     - **Celular → plataforma:** o pacote que o Linha poria no QR ("Enviar para a plataforma", `VAC_LINHA_ENV.partesQR`) vai direto para a caixa da Importação via celular (`ImpCel`), marcado como **fictício**. A caixa mostra os itens com o selo "Simulador · fictício" e **recusa a gravação** nas bases (botões desabilitados e recusa também na função de gravar, não só na tela).
     - **Plataforma → celular:** "Enviar o dia ao celular" e o mapa entregam o pacote ao celular simulado pelo mesmo caminho que a leitura do QR usa (`QR.aplicar`).
     - **Mostrar o QR que o celular geraria**, para conferir o QR real.
2. **Roteiro de implantação** por versão, em `homologacao/`, gerado pelo mesmo `scripts/homologacao.mjs` a partir do mesmo `<versão>.json`, com um bloco novo e opcional `implantacao`:
   - **Passos gerais** da versão, com caixas de marcar, cada um com "como fazer". Ex.: implantar receptor v6, republicar a página do Linha, gerar Linha.html.
   - **Passos por aparelho**: o responsável digita a lista de aparelhos uma vez, e ela vale para as versões seguintes no mesmo navegador. Para cada aparelho e cada passo: feito, falta ou não se aplica.
   - Barra de progresso; filtro "quem falta"; relatório em Markdown para copiar, como o checklist.
   - O link para o roteiro sai no topo do checklist da versão e vice-versa.
   - Sem bases e sem rede, como o checklist; o teste `homologacao` cobre também o roteiro.
3. Versão 3.2.130 com entrada em Novidades e checklist de homologação da versão (que inclui o roteiro da 3.2.130).

## Não metas

- Calculadora de OEE (adiada pelo responsável em 21/12/2026).
- Mudar o código do Linha (`celular/*`). Se for inevitável, parar e perguntar.
- Gravar nas bases a partir do simulador. Isso inclui o pedido "Ligado e gravando", que foi descartado.
- Câmera e microfone de verdade no simulador. O Linha pede permissão normalmente; se o navegador negar, a tela mostra o aviso que o Linha já tem.
- Sincronizar o roteiro entre computadores.

## Anti-metas (seria fracasso mesmo funcionando)

- Dado fictício do simulador entrando numa base real, por qualquer caminho: caixa da importação, fila, backup ou exports.
- O simulador apagando ou alterando os dados de um Linha real aberto no mesmo navegador, ou dados da plataforma.
- O simulador mostrar um Linha diferente do que "Gerar Linha.html" entrega.
- A Administração ficar mais lenta para abrir: o simulador só monta o Linha quando o usuário abre a seção.

## Restrições

- Contratos do CLAUDE.md:
  - fórmulas, bases e Linha intocados;
  - pessoa = ID; nos dados de demonstração, pessoas e IDs são fictícios e marcados como tal;
  - cenário fictício;
  - testes sem internet.
- Arquivo único: tudo no `Plataforma.html`, em blocos, com `npm run atualizar:metadados` e `npm run build`.
- Novidades 3.2.130 em primeiro lugar; versão em modulo/App e package.json/lock.

## Abordagens consideradas

| Abordagem | Troca | Decisão |
|---|---|---|
| **Seção na Administração › Apps de celular** | Fica junto de Gerar Linha.html e dos QR; tela de ADM | **Escolhida pelo responsável** |
| Página própria no menu lateral | Mais visível, mas espalha a mesma função | Descartada |
| HTML separado (como o checklist) | Não usa o cadastro de hoje nem entrega à caixa de importação | Descartada |

Transmissão: o responsável escolheu "ligado, sem gravar", em vez de "fechado" ou "ligado e gravando".

Roteiro: o responsável escolheu HTML por versão em `homologacao/` (a plataforma não sabe quais celulares existem).

## Cadastro do celular simulado (decisão do responsável, 21/12/2026)

Duas opções na tela:
- **Cadastro de hoje:** o Linha idêntico ao de "Gerar Linha.html" (`MT_APP.gerarLinha(D)` com o cadastro real), vazio, sem dados de demonstração. É nele que vale o teste "igual ao Gerar Linha.html".
- **Demonstração:** o Linha montado pela mesma função com o cadastro fictício da plataforma (o cenário de `dados/cenario`), já preenchido com os dados de demonstração. Pessoas, máquinas e IDs são todos fictícios.

Trocar de opção zera o celular simulado, depois de confirmar, para não misturar os dois cadastros.

## Decisões tomadas na revisão (chamadas do Claude, a conferir)

- **Caixa separada para o fictício:** o envio do simulador vai para uma caixa própria (ex.: `vac.celCaixa.demo`), que só a tela Importação via celular mostra, com o selo "Simulador · fictício".
  - Ela nunca entra na caixa real (`vac.celCaixa`), nos contadores de pendentes, no arquivo exportado nem nos caminhos de gravação da Produção (`CelImp`), de Equipamentos (`EqImp`) ou da Linha 360° (propostas).
  - **Zerar** limpa essa caixa também.
  - Motivo: com a caixa separada, o dado fictício não tem nenhum caminho até uma base. Um selo na caixa real exigiria bloquear os três caminhos de gravação.
- **Envios de outras páginas:** o simulador recebe direto os envios da Administração (o dia e o cadastro). Mapa, modelos e OS, que saem da Linha 360° e de Equipamentos, chegam pelo botão "Abrir arquivo no celular simulado" com o arquivo que essas telas já exportam.
  - Motivo: não mexe em `motor/linha` nem em `motor/equip`.
- **Roteiro:**
  - o bloco `implantacao` entra no `.json` da versão em que a implantação está pendente. Hoje é a 3.2.129: receptor v6, Linha 2.42.0 e a página. O checklist da 3.2.129 é regerado com esse bloco;
  - a 3.2.130 só traz o roteiro se tiver passos;
  - a lista de aparelhos é uma só para todas as versões (chave própria no navegador);
  - as marcações são por versão; "quem falta" olha só a versão aberta.

## O que fica para quem constrói

- Como isolar o espaço do celular simulado, desde que cumpra as anti-metas e o teste prove o isolamento. Os dados do Linha ficam no `localStorage` e no IndexedDB (fotos). Exemplos: um quadro com armazenamento próprio, ou um prefixo injetado antes dos scripts do Linha.
- Como gerar os dados de demonstração: pelos pacotes que o Linha já aceita (`QR.aplicar`) ou escrevendo as chaves que o Linha lê. Preferir os pacotes onde existirem.
- Formato exato do selo e do bloqueio "fictício" na caixa da importação. O bloqueio tem de estar na gravação, não só no botão.
- Leitura do `Linha.html` da pasta (pasta conectada) e o que mostrar quando ele não existe.
- Estrutura do bloco `implantacao` no `.json` e chave do navegador para a lista de aparelhos.
- Testes: um teste de plataforma para o simulador, que prove:
  - que o Linha montado é igual ao de "Gerar Linha.html";
  - o isolamento: o simulador não toca em chaves fora do seu espaço;
  - o envio fictício recusado na gravação;
  - o dia chegando ao celular simulado.
  O teste `homologacao` também deve cobrir o roteiro.
