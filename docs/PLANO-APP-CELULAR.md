# Plano · app da linha no celular (ideias futuras, 27/11/2026)

Estado: proposta (fases 1 a 4 feitas) · atualizado 2026-11-28

Pedido do responsável (27/11/2026): um app só com os módulos Operação e Manutenção, dados indo da plataforma para o celular por QR, base sempre atualizada e mensagem do WhatsApp ajustável. Não é prioridade imediata; o responsável está testando os apps atuais. Este plano organiza as etapas; nenhuma muda os contratos (o app continua sem acesso às bases; só a plataforma grava).

## Situação hoje
- Um app só, o Linha, com os blocos `celular/linha`, `celular/meu-turno` (Operação) e `celular/manutencao` (Manutenção) do `Plataforma.html`. Sem HTML solto em `CELULAR/` (14/12/2026).
- A Administração gera o Linha.html com o cadastro do dia embutido; mudou o cadastro, envia por QR ou arquivo, sem reenviar o app.
- Saída: WhatsApp (`wa.me`, só texto; imagem + texto pelo compartilhar), PDF e volta para a plataforma por QR (webcam) ou `.mt.json`.
- A mensagem do WhatsApp é montada em `txtWA` (Meu Turno), fixa no código.

## Decisões do responsável (27/11/2026)
- Os celulares são **dos operadores** (aparelho pessoal).
- Nomes e IDs das pessoas **podem** ficar no celular (como hoje).
- A TI **aceita** uma página pública **só com o código** (sem nenhum dado da empresa).
- Em aberto: se há iPhone entre os operadores (o app aberto como arquivo no iPhone precisa do Safari; a página publicada resolve isso).

## Fases
1. **Mensagem do WhatsApp editável.** Feito (entregue na versão 1.8.101). Administração › Apps de celular › Modelo da mensagem, com marcadores. Detalhes e teste em [CELULAR/LEIAME](../CELULAR/LEIAME.md).
2. **Um app só com dois módulos.** Feito (plataforma 1.8.102). Lançador (bloco `celular/linha`) com Operação e Manutenção, dados separados por módulo. Detalhes e teste em [CELULAR/LEIAME](../CELULAR/LEIAME.md).
3. **Plataforma → celular por QR.** Feito (plataformas 1.8.103 e 1.8.104): enviar e atualizar o cadastro por QR ou arquivo, e pacote do dia. Detalhes e teste em [CELULAR/LEIAME](../CELULAR/LEIAME.md).
4. **Base sempre atualizada. Feito na plataforma 1.8.105 (Linha no celular 0.4):** `scripts/celular-site.mjs` e o workflow `.github/workflows/app-linha.yml` (publica no GitHub Pages quando o responsável ligar: Source = GitHub Actions e a variável `PUBLICAR_APP_LINHA` = `sim`, ou Run workflow); ver CELULAR/LEIAME, teste `app-cel-site`. Com o aceite da TI: o **código** publicado como página (ex.: GitHub Pages) e instalável no celular (funciona sem internet e se atualiza sozinho); os **dados** nunca vão para a página: entram pelo QR da fase 3 (ou arquivo). Como os aparelhos são pessoais, o app guarda só o necessário (cadastro do dia, turnos do próprio operador) e oferece "Apagar meus dados".

Ordem sugerida: 1 → 2 → 3 → 4. Cada fase em PR próprio, com teste novo e entrada em NOVIDADES.
