# Checklist de homologação

Página de teste por versão. **Não é produto.** Autorizada pelo responsável em 21/12/2026.

## Usar

1. Abra `Homologacao-<versão>.html` no Chrome ou no Edge. Funciona offline, direto da pasta.
2. Em cada item, marque o resultado e escreva o que viu ou o que falta.
   - Teste: OK, Parcial, Falhou ou Não testei.
   - Decisão: escolha uma das opções.
   - Material: Vou enviar, Enviado ou Não se aplica.
   - Desenvolvimento: prioridade Alta, Média, Baixa ou Não fazer.
   - Pedido novo: texto livre, um pedido por linha.
3. As respostas ficam só neste navegador. Recarregar não apaga nada.
4. **Gerar relatório** → **Copiar** (ou **Baixar .md**) → cole na conversa com o Claude.

## Regras

- A página não lê nem grava bases, não acessa a rede e não guarda dados de produção.
- Cada versão tem o seu `.json`, que é a fonte, e o HTML é gerado dele. Não edite o HTML à mão.
- O teste `homologacao` (em `npm run test:unit`) reprova se:
  - o HTML não bater com o `.json`;
  - o `.json` for inválido;
  - a página fizer pedido de rede ou acessar a pasta.

## Gerar para uma versão nova

Rode depois de registrar a entrada em **Administração › Novidades**.

```sh
node scripts/homologacao.mjs nova        # cria homologacao/<versão>.json
# complete "como" (como testar) e "esp" (esperado) de cada item
node scripts/homologacao.mjs             # gera homologacao/Homologacao-<versão>.html
node scripts/homologacao.mjs --verificar # confere se está em dia
```

O esqueleto já vem preenchido:

- cada linha da Novidade vira um item de teste;
- vêm do `PENDENCIAS.md` os itens prontos para conferir e as decisões em aberto;
- há um grupo de pedidos novos.

Grupos e itens podem ser editados no `.json`. Os tipos são: `teste`, `decisao` (com `op`), `material`, `dev` e `pedido`.

As versões antigas continuam na pasta. Cada uma guarda as respostas com a sua própria chave no navegador.

## Roteiro de implantação

Quando a versão tem passos de implantação (receptor, página, Linha nos celulares), o `.json` ganha o bloco opcional `implantacao`. O mesmo comando gera também `Implantacao-<versão>.html`. O checklist e o roteiro têm link um para o outro.

```json
"implantacao": {
 "passos":      [{"id": "RCP", "tit": "Implantar o receptor v6", "como": "..."}],
 "porAparelho": [{"id": "LIN", "tit": "Linha.html 2.42.0 instalado", "como": "..."}]
}
```

- `passos`: feitos uma vez. Caixa de marcar.
- `porAparelho`: um quadro aparelho × passo. Cada célula alterna Falta → Feito → Não se aplica.
- IDs em maiúsculas, sem repetir; todo passo tem título.
- A lista de aparelhos fica no navegador em `vac-implantacao-aparelhos` e vale para todas as versões. As marcações ficam em `vac-implantacao-<versão>`.
- Filtro **Só quem falta**; relatório em Markdown, como o checklist.
- Mesmas regras do checklist: sem bases e sem rede. O teste `homologacao` cobre o roteiro.
