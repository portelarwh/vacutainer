# Simulação com pessoas fictícias

Estado: vigente · atualizado 2026-12-21

Gerador e robô do [ROTEIRO-AGENTES](../../docs/auditoria/ROTEIRO-AGENTES.md). Só dados fictícios, sem internet, sem tocar em base real.

| Arquivo | Faz |
|---|---|
| `gerador.cjs` | Cria as pessoas, a agenda e o gabarito. Não abre navegador. |
| `robo.cjs` | Roda tudo e compara o que foi gravado com o gabarito. |
| `celular.cjs` | Usa o app Linha pela tela, como a pessoa. |
| `plataforma.cjs` | Gera o Linha, recebe os envios, grava em Produção e Equipamentos e lê o resultado. |
| `fluxo-equipamentos.cjs` | Fluxo da árvore de equipamentos (Administração › Cadastros), com as mesmas pessoas; `--antes` para a versão anterior. Roda à mão, fora do CI. |

## Usar

```sh
node testes/simulacao/robo.cjs                      # 10 pessoas, semente 20261221
node testes/simulacao/robo.cjs --semente 7 --saida /tmp/r.json
PLATAFORMA_HTML=/tmp/antes.html node testes/simulacao/robo.cjs   # outra versão, para antes × depois
```

- Sai com 1 se algo ficou perdido, duplicado, a mais ou diferente do gabarito.
- `pessoas` vai de 10 em 10. A mesma semente repete a mesma rodada.
- O teste `simulacao-gerador` (em `npm run test:unit`) cobre o gerador e a comparação. O robô roda no CI pelo teste `simulacao-linha` (semente padrão).

## As 10 pessoas

| Perfil | Qtd | Jeitos (a semente decide quem recebe qual) |
|---|---|---|
| Operador | 3 | envio em dobro e hora vazia · texto no lugar de número · esqueceu de fechar o turno |
| Técnico | 5 | certo · mesma máquina e hora de outro · esqueceu o modo de falha · atravessa a meia-noite · sem internet e envio em dobro |
| Rotina | 1 | tenta registrar sem a hora |
| Líder | 1 | só cadastrado; ainda não usa a tela |

Metade usa tela de 412 px e metade de 320 px. Todas em navegador Chromium.

## Outro fluxo com as mesmas pessoas

Crie um arquivo próprio, como o `fluxo-equipamentos.cjs`, sem mudar o gerador:

```js
const { gerar, sorteio } = require('./gerador.cjs'), { cadastroDe, comPessoas } = require('./plataforma.cjs');
const S = gerar({ semente: 20261221, pessoas: 10, cad: cadastroDe(html) });  // S.pessoas: id, nome, perfil, jeito, tela
const pagina = comPessoas(html, S.pessoas);                                 // demonstração com as pessoas no cadastro
const R = sorteio(S.semente);                                               // int(min, max), um(lista), embaralha(lista)
```

O gabarito do fluxo novo sai da agenda dele, nunca da tela.

## Ainda não cobre

- Líder e Indicadores, Checklist, Drive, atendimento rápido, gel, hora extra, editar depois de enviar, relógio errado e duas abas.
- Leitura do QR pela câmera: as partes são juntadas pelo leitor da plataforma.
- Motivo de parada que exige catálogo anterior e seguinte: o celular não pede esses dados e a plataforma recusa o turno. Fica fora do sorteio.
- Tempo real de uso. O robô conta toques e recusas, não segundos.
