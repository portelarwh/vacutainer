# Linha · módulo Gestão e agregador pelo Drive · projeto

Data: 14/12/2026 · aprovado pelo responsável na conversa (fluxo e tela inicial).

## Para que serve
O gestor abre o Linha no celular e vê, sem ninguém mandar nada na hora, como foram os últimos dias da fábrica: produção, OEE, scrap, waste, paradas, manutenção e ações. A plataforma não tem acesso à rede de fora; o celular do responsável (ADM) faz a ponte até o Google Drive.

## Fluxo (decidido pelo responsável)
1. **Plataforma → celular ADM (QR ou arquivo).** Botão novo em Administração › Apps de celular: "Enviar a gestão". Pacote `linha-gestao` v1 com o resumo dos **últimos 7 dias** (fecha buracos de dias sem leitura).
2. **Celulares de operadores e técnicos → Drive.** Já existe: `backup-linha-<linha>-<aparelho>-<data>.json` (pacote `linha-plataforma`, turnos fechados, atendimentos completos e rotinas dos últimos 7 dias), automático a cada 6 h. A plataforma continua importando esses arquivos (sem mudança).
3. **Celular ADM agrega.** Lê do Drive todos os `backup-linha-*.json` mudados desde a última leitura e junta os registros por ID (o mais novo vence). Junta com o resumo da plataforma.
4. **Celular ADM → Drive (pasta `Gestao/`).** Um arquivo por dia com tudo daquele dia (`Gestao/AAAA-MM-DD.json`) e o índice (`Gestao/indice.json`: dia, geradoEm, hash). Envia todos os dias mudados desde o último envio (3 dias parados = sobem os 3).
5. **Todos os celulares leem `Gestao/`.** Ao abrir, a cada 1 h com internet e no botão "Atualizar agora". Baixam só os dias novos ou mudados pelo índice e guardam 90 dias no aparelho. Sem sinal, mostram o que têm com "dados até dd/mm".

## Tela inicial (aprovada)
Cabeçalho "GESTÃO · <linha> · dados até dd/mm" e "Atualizado hh:mm (Drive)". Cartões do dia escolhido (padrão: o último dia com dados), com meta e tendência de 7 dias:
- OEE (meta, verde/vermelho), Produção boa × meta, Scrap % × meta, Waste (R$), Paradas (min e principal motivo), OS abertas (e urgentes), Ações abertas (e atrasadas), Plano do mês (% e ritmo).
- Navegação ◀ dia ▶. Toque no cartão abre o detalhe (por turno quando houver).
- Sem dado: "—", nunca zero. Verde/vermelho só com meta; sem meta, sem cor.

## Equipe (chamada do agente, a confirmar)
Pergunta do responsável: operadores e técnicos devem ver o que os outros lançam? **Proposta: sim, só leitura**, na Gestão, aba "Equipe": turnos dos operadores (produção, paradas, scrap por turno) e atendimentos e rotinas dos técnicos do dia. Motivo: passagem de turno e técnico sabendo o que já foi feito no equipamento. Nada é editável; quem mostra usa o nome do cadastro pelo ID.

## Acesso
- Receptor do Drive versão 3 (`CELULAR/receptor-drive.gs`): além de gravar, `listar` (nome e data de modificação de uma pasta) e `ler` (conteúdo de um arquivo), só dentro da pasta configurada.
- Dois tokens: `TOKEN` (grava; hoje) e `TOKEN_LEITURA` (novo; só lista e lê a pasta `Gestao/`). Os celulares comuns recebem só o de leitura. O celular ADM tem o de gravação e lê também a raiz (os backups).
- O token de leitura chega pelo cadastro (QR privado da Administração, como o de gravação hoje).

## Regras
- Ausência nunca vira zero; registro sem ID não é ligado a pessoa pelo nome.
- A Gestão não recalcula OEE nem faz média de taxas: mostra o que a plataforma publicou. Somas de campo (ex.: produção por turno dos celulares) só aparecem como "apontado no celular", separadas do oficial.
- Dia já recebido só é trocado por versão mais nova (geradoEm maior).
- Sem receptor configurado, a Gestão funciona com o pacote recebido por QR/arquivo.

## Não faz parte
- Escrever na plataforma a partir da Gestão.
- Login no Linha.
- Ler a pasta de rede da fábrica (o celular só alcança o Drive).

## Abordagens consideradas
1. **Escolhida:** arquivo por dia + índice, via receptor Apps Script com token de leitura. Baixa pouco, fecha buracos, reaproveita o receptor.
2. Um arquivo único com 90 dias: simples, mas baixa MB a cada hora.
3. Link público do Drive: sem token, mas o Drive bloqueia leitura direta do navegador (CORS) e expõe os dados.

## Para o construtor
- Bloco novo `celular/gestao`, 3º botão do lançador; `MT_APP.gerarLinha` e `scripts/celular-site.mjs` passam a incluir o módulo.
- Pacote `linha-gestao` montado em motor/portal a partir dos exports (oee, perdas, paradas, equip, inic, gel) sem cálculo novo.
- Testes com receptor simulado (como `bk-celular`), sem internet.
- Versões: plataforma 3.2.78, Linha 2.15.0; Novidades; LEIAME.
