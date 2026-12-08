# Manutenção (celular): fotos da atividade e relatório PDF

Estado: proposta · 2026-12-07 · aguarda aprovação
Layout: [img/manutencao-fotos-layout.png](img/manutencao-fotos-layout.png)

## Intenção

O técnico registra o serviço com fotos, sem sinal, e manda um relatório PDF (também parcial) por WhatsApp. O atendimento pode ser novo ou apontamento numa OS existente.

## Metas

- Foto a um toque, com luva, em qualquer ponto do atendimento.
- Rascunho (texto e fotos) sobrevive a fechar o app e a ficar sem sinal.
- Relatório PDF a qualquer momento, com faixa PARCIAL enquanto em andamento.
- Evitar OS duplicada: sugerir a OS aberta do equipamento.

## Fora do escopo (anti-metas)

- Foto no QR. O QR leva só texto; o PDF leva as fotos.
- Câmera própria dentro do app (usa o seletor nativo `capture`).
- Obrigar foto ou qualquer campo para gerar o PDF.
- Mudar o fluxo atual de criação de OS por chamado novo.

## Divisão em PRs

| PR | Onde | Entrega |
|---|---|---|
| **A (esta)** | `CELULAR/manutencao.html` (bloco `celular/manutencao`) | Fotos, rascunho, PDF, "Continuar na OS" com lista local |
| **B (depois)** | Plataforma › Equipamentos | Envio das "Minhas OS" ao celular; importação do apontamento. Bloco aditivo dentro da OS. **Exige autorização explícita** (regra 7 do CLAUDE.md) |

Contrato entre as duas: `osId` e `apId` (ID do apontamento, único; reimportar o mesmo `apId` não duplica).

## Abordagens consideradas

- **PDF:** (1) jsPDF embutido no app de Manutenção, gera arquivo e compartilha pelo menu do celular, cerca de 300 KB a mais; (2) diálogo de impressão, como a Operação, sem arquivo para compartilhar. **Escolhida: 1.**
- **Apontamento na OS (PR B):** (1) bloco aditivo dentro da OS, sem mudar a estrutura existente; (2) mudar a estrutura da OS. **Escolhida: 1.**
- **Ordem:** (1) PR A sozinha, funcionando sem lista de OS; (2) A e B juntas. **Escolhida: 1.**
- **Câmera:** (1) seletor nativo (`capture`), (2) câmera própria com `getUserMedia`. **Escolhida: 1**, por confiabilidade.

## Desenho (PR A)

**Tela do atendimento**
- Faixa de miniaturas "Fotos da atividade" logo abaixo do cartão de vínculo. Contador e tamanho (`3 · 1,8 MB`).
- Barra fixa embaixo: **📷 Foto** (câmera traseira), **🖼** (galeria, `multiple`), **📄 Relatório**. Alvos de 56 px ou mais.
- Selo "Salvo neste celular".
- Cartão de vínculo no topo: "Vinculado à OS 1234 · Bomba 02" ou nada.
- Item da lista de atendimentos ganha 📷 para fotografar sem abrir o formulário.

**Foto**
- Etiquetas: Antes, Peça, Depois, Outro. Automática pela ordem (1ª Antes; as seguintes Durante/Outro; ao marcar Concluído, a última vira Depois). Troca em 1 toque.
- Legenda opcional. Ampliar, Trocar, Remover (com Desfazer por 5 s, sem janela de confirmação).
- Depois de cada foto da câmera, oferece "+ Outra foto".
- Reduzir com a função `reduzir()` já existente (1280 px, JPEG 70%, sem EXIF/GPS). Meta de 10 fotos em até 5 MB.

**Rascunho**
- Texto no `LS` atual (`mm.*`). Fotos no IndexedDB (store próprio da Manutenção, chave `fotoId`), como a Operação faz com a foto do quadro.
- `navigator.storage.persist()` na primeira foto. Aviso antes de a memória encher.
- Cada atendimento guarda `fotos: [{id, etq, leg, w, h}]`.

**Vínculo com OS**
- Ao escolher o equipamento, se a lista local de OS tiver OS aberta nele: folha "Já existe OS aberta" com **Continuar na OS** e **É um chamado novo**.
- "Minhas OS" lista equipamento, sintoma e data; o ID aparece pequeno. Mostra a data da lista.
- Sem lista, o técnico digita o número da OS ou segue como chamado novo (fluxo atual).
- Campos novos no atendimento: `osId` (texto) e `apId` (= `id` do atendimento).

**Relatório PDF**
- Prévia com: OS ou chamado, equipamento, técnico, horários, situação, atividade, peças, fotos com legenda. Faixa PARCIAL se `sit` for pendente ou sem `fim`. **Editar** leva ao campo.
- **Compartilhar PDF** (`navigator.share` com arquivo) e **Baixar PDF**. Nome: `OS-<osId>_<equipamento>_<data>.pdf` ou `Chamado-<id curto>_…`.
- Nada bloqueia o PDF. Campo vazio sai como "—".
- jsPDF embutido no bloco `celular/manutencao`, com licença preservada (`biblioteca/*`).

**Envio por QR e arquivo (pacote `manutencao`, v1)**
- Acrescenta `osId`, `apId` e `fotos: [{etq, leg}]` (só texto). Campos ausentes continuam válidos para a plataforma atual.
- Na tela Enviar, depois do QR: "Enviar o PDF também?" com o mesmo botão de compartilhar.

## Restrições do projeto

- Linha segue sendo o único HTML de celular. Ao mudar `CELULAR/manutencao.html`: `node scripts/bloco.mjs celular/manutencao CELULAR/manutencao.html`. Teste `man-celular` confere.
- Nada de fórmula, base, OS/MES/TPM, vigência ou export alterado.
- Versão do app e entrada em Administração › Novidades (teste `novidades`).
- Teste novo em `testes/plataforma/` para fotos, rascunho, PDF e vínculo. `npm run test:celular` verde.

## A decidir pelo construtor

- Tamanho exato das miniaturas e redução em telas pequenas.
- Texto das mensagens de erro (câmera negada, memória cheia, `share` sem suporte).
- Se o PDF usa fonte embutida ou a padrão do jsPDF (padrão, se os acentos saírem corretos).
