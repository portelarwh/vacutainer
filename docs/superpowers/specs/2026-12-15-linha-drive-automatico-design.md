# Linha no celular · Drive automático, envio na hora e Equipe (design)

Data: 15/12/2026 · Pedido do responsável (workshop com os técnicos, 15/12/2026).

## Intenção

No workshop, todos tinham a versão 2.25.0, mas parte dos técnicos via "Drive não configurado" ou "backup não configurado". Hoje a configuração chega só pelo QR privado mais um código digitado, e isso confundiu. O responsável quer:

1. **Zero configuração:** abriu o app do `github.io`, está pronto (Android e o único iPhone).
2. **Salvar = vai para o Drive:** o que técnico e operador fazem vai para a pasta deles, sempre a última versão, sem duplicar.
3. **Indicadores e ADM recebem rápido**, sem depender do celular do ADM aberto.
4. **Equipe na Manutenção:** o técnico vê o que os colegas fizeram.
5. O módulo **Gestão passa a se chamar Indicadores**.

## Perfis (alvo)

| Perfil | Grava | Lê |
|---|---|---|
| Técnico / Operador | a própria pasta (`Técnicos/<nome>`, `Operação/<nome>`) | o resumo da equipe (`Gestao/`) |
| Gestor (Indicadores) | nada | o resumo (`Gestao/`) |
| Gestor ADM | tudo | tudo, com correções, equipamento provisório, nova base para todos e o arquivo da plataforma (já existe) |

**Nesta rodada**, todos os celulares recebem a mesma chave de gravação pela página publicada; o Indicadores continua só lendo na tela. A separação real de chaves por perfil entra com os links de WhatsApp (fase futura, em espera).

## Metas, o que não é meta e o que seria falha

- **Metas:** nenhum técnico configura nada; o que foi salvo chega ao Drive em segundos; o Indicadores mostra o dia com no máximo cerca de 15 min de atraso; o atendimento editado substitui o anterior (vale o `editadoEm` mais novo).
- **Não é meta (agora):** links de WhatsApp, chave por perfil, tirar a chave da página (fases seguintes).
- **Seria falha, mesmo funcionando:**
  - a chave entrar no código ou no histórico do Git;
  - apagar ou sobrescrever a configuração de quem já tem (o celular ADM);
  - a plataforma passar a ler atendimento incompleto como concluído;
  - duplicar um atendimento ou turno no resumo.

## Restrições

- O repositório e a página são **públicos**: a chave na página fica visível para quem tiver o endereço. O responsável aceitou isso nesta rodada (divulgação interna). Na fase dos links, **troque `TOKEN` e `TOKEN_LEITURA` no Apps Script**.
- Contratos do `CLAUDE.md`: pacotes `meu-turno`/`manutencao`/`rotina` e `linha-plataforma` não mudam de forma. A pasta `Gestao` e as chaves internas (`ges`, `linha.gestao.*`) mantêm o nome; só o texto da tela muda.
- O receptor é um Google Apps Script que o responsável atualiza à mão: a versão nova (v4) precisa continuar aceitando o app antigo (2.25.0).

## Abordagens consideradas (escolhida: A)

- **A) Segredos do GitHub, colocados na página só na hora de publicar (escolhida).** Settings › Secrets: `LINHA_DRIVE_URL`, `LINHA_DRIVE_TOKEN`, `LINHA_DRIVE_TOKEN_LEITURA`. O workflow `app-linha.yml` passa os segredos para `celular-site.mjs`, que grava a configuração padrão no `index.html` publicado. Nada vai para o Git; para tirar, basta apagar os segredos e publicar.
- B) Arquivo no repositório. Descartada: a chave fica para sempre no histórico público.
- C) Links de WhatsApp com a chave no fim do endereço. Melhor para o futuro, mas não atende "sem nenhum passo" e não resolve o iPhone sem colar o link. Em espera.

Para a junta dos dados:
- **A) O receptor atualiza o resumo do dia a cada gravação (escolhida).** O resumo fica em segundos, sem gatilho de tempo nem celular aberto.
- B) Gatilho a cada 15 min no Apps Script. Mais atraso e mais uma coisa para ligar.
- C) Cada celular do Indicadores junta tudo sozinho. Cada celular leria todas as pastas, o que é lento e consome mais dados.

## Entrega 1 · Configuração automática, backup 30 min e nome Indicadores (Linha 2.27.0)

- **Página publicada:** `celular-site.mjs` aceita `LINHA_DRIVE_URL/TOKEN/TOKEN_LEITURA` do ambiente e injeta `window.VAC_LINHA_PADRAO={url,token,leitura}` no `index.html`. Sem os três, nada é injetado (a página é a de hoje). `Linha.html` gerado pela Administração e `--arquivo` não recebem a configuração padrão.
- **No app:** ao abrir, se `linha.backup` não tiver `url`+`token`, copia de `VAC_LINHA_PADRAO` (marcando `origem:'pagina'`) e liga o backup automático e o "Salvar na pasta do Drive". O que o celular já tem nunca é trocado. O token de leitura da Gestão também é preenchido se faltar. Configuração salva fica no celular mesmo depois que a página deixar de trazer o padrão.
- **Nome do aparelho:** se vazio, é preenchido com o nome da pessoa (o técnico ou operador da última gravação); se ainda não houver, usa `celular-<4 letras>`, como hoje.
- **Texto da tela:** "Gestão" vira **Indicadores** no lançador, no topo do módulo, nas folhas (ex.: "Drive dos Indicadores"), nos avisos e no LEIAME. IDs, chaves e a pasta `Gestao` não mudam.
- **Backup a cada 30 min (decisão do responsável, 15/12/2026):** o backup automático passa de 6 h para 30 min (ao abrir, ao voltar para o app, ao voltar o sinal e no tique de 10 min). Arquivo pequeno, em segundo plano; com o app fechado o navegador não roda nada.
- **Workflow:** `app-linha.yml` repassa os 3 segredos no passo que roda `celular-site.mjs` (nas duas tarefas). Os segredos nunca são impressos.
- **Testes:** com variáveis fictícias, o `index.html` montado traz o padrão e o app sem configuração fica pronto; com configuração local, nada muda; sem variáveis, a página fica igual à de hoje; os textos "Indicadores" aparecem.

## Entrega 2 · Envio na hora, resumo no Drive e Equipe (Linha 2.28.0, receptor v4)

- **Envio na hora:** cada gravação de atendimento (Manutenção), rotina ou turno (Operação) agenda, 3 s depois da última mudança, o envio de **um arquivo por item** para a pasta da pessoa: `item-mm-<id>.json`, `item-rt-<id>.json`, `item-mt-<id>.json`, com o pacote do módulo (mesma forma do "Enviar para a plataforma") mais `completo: true/false`. Nome fixo pelo ID: a edição substitui o arquivo, sem duplicar. Atendimento **incompleto e turno aberto também vão**, marcados `completo:false` ("em andamento"). Sem sinal: fica numa fila e sai quando voltar. O arquivo `ordem-*.json` atual é substituído pelo `item-mm-*.json`; o backup de 6 h e os PDFs continuam como rede de segurança.
- **Receptor v4** (`CELULAR/receptor-drive.gs`):
  - novo campo `item: {k, id, dia, editadoEm}` no POST;
  - com ele, depois de gravar o arquivo e dentro da mesma trava, atualiza `Gestao/equipe/<dia>.json` (lista por `k`, troca pelo `id` só se `editadoEm` for mais novo ou igual) e `Gestao/equipe/indice.json` (`id → dia`, para tirar o item do dia antigo quando a data muda, e a hora de cada dia);
  - `TOKEN_LEITURA` passa a ler também `Gestao/equipe`;
  - POST sem `item` continua como na v3 (app 2.25.0 segue funcionando).
- **Leitura (Indicadores, Equipe e ADM):** ao abrir, a cada **15 min** com o app aberto e em Atualizar, baixam o `indice.json` e só os dias que mudaram. A equipe do dia vem desse resumo. O ADM continua publicando números da plataforma (QR), ajustes e o arquivo para a plataforma, e passa a juntar a equipe a partir do resumo em vez dos backups (os backups ficam como recuperação).
- **Arquivo do ADM para a plataforma:** só itens `completo:true` (como hoje); os em andamento ficam de fora e aparecem contados.
- **Botão 👥 Equipe na Manutenção (tela inicial):** abre a tela do dia (◀ dia ▶, hoje por padrão) com atendimentos (em andamento primeiro), rotinas e turnos da Operação dos colegas. Os do próprio técnico ficam de fora pelo ID. Toque abre a ficha só leitura (a mesma da passagem de turno). Sem dados: diz quando foi a última atualização. O cartão "Passagem de turno" continua.
- **Tempo de ponta a ponta:** T0 (Salvar) → ~5–15 s no Drive e no resumo → até 15 min no Indicadores e na Equipe (na hora, com Atualizar).
- **Testes:** receptor (unidade: grava o item, junta no dia, troca de dia, `editadoEm` antigo não sobrescreve, leitura liberada em `Gestao/equipe`, v3 sem `item` igual); app (salvar envia uma vez por conteúdo, edição substitui, fila sem sinal, incompleto marcado); Indicadores e Equipe mostram o item do colega em até 1 atualização; arquivo do ADM só com completos.

## Passos do responsável

1. Entrega 1: criar os 3 segredos no GitHub (Settings › Secrets and variables › Actions) com os valores que estão no Apps Script. Depois do merge, a página publica sozinha.
2. Entrega 2: substituir o código do Apps Script pelo `receptor-drive.gs` v4 e **atualizar a implantação existente** (mesmo link).

## Decisões do construtor (marcadas como sugestão)

- Atraso de 3 s antes de enviar e leitura a cada 15 min.
- Nomes `item-<k>-<id>.json` e `Gestao/equipe/`.
- Nome do aparelho preenchido pelo nome da pessoa.
- Atendimento incompleto e turno aberto enviados como "em andamento".
