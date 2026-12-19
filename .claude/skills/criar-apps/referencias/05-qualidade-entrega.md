# 05 · Qualidade, verificação e entrega

Nada está pronto sem evidência. "Parece certo" não é evidência. Rode, olhe, e diga o que **não** foi verificado.

## 1. Verificação automática

```bash
node .claude/skills/criar-apps/scripts/verificar-app.mjs <app.html> [--industrial] [--json]
```

Checa: `lang`, viewport sem bloqueio de zoom, JavaScript compila, segredos no código, dependência externa (erro no industrial), espaço fora da escala, fonte < 12 px, altura de controle < alvo, foco visível, botão só com ícone, imagem sem `alt`, campo sem rótulo, `esc()` ausente, `localStorage` sem `try`, catch vazio, `100vh`, `schemaVersion`, tamanho.
Saída 1 se houver **erro**. Aviso = decida e justifique. É uma heurística: passar não prova que está bom, falhar prova que não está.

## 2. Verificação visual (obrigatória, 5 minutos)

Playwright já está no ambiente. Modelo mínimo:

```js
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  for (const [n, w, h] of [['360',360,740],['390',390,844],['1280',1280,800]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } });
    p.on('pageerror', e => console.log('ERRO JS', e.message));
    await p.goto('file:///caminho/app.html#demo');
    console.log(n, 'rolagem lateral:', await p.evaluate(() => document.documentElement.scrollWidth > innerWidth));
    await p.screenshot({ path: `app-${n}.png` });
  }
  await b.close();
})();
```

Olhe cada print e responda: (a) onde bate o olho primeiro? é o número certo? (b) o botão principal é óbvio? (c) o espaço agrupa ou só espalha? (d) algo corta, encosta ou quebra a 360 px? (e) está legível a 1 m do aparelho? O verificador **não vê** estes defeitos reais (achados ao testar o exemplo `apontamento-paradas`); procure-os nos prints: (f) texto longo em número-herói estourando o cartão (use tamanho menor para KPI de texto); (g) aviso/toast cobrindo um botão da folha aberta (feche o aviso ao abrir a folha); (h) buraco na grade quando o nº de cartões não divide as colunas; (i) regra de media query perdendo para regra geral escrita depois (ordem da cascata).
Teste automático que pega (g): para cada botão da folha, `document.elementFromPoint(centro)` tem de estar dentro do botão. Para (f): `elemento.scrollWidth <= elemento.clientWidth`.
Tire print dos **estados** (vazio, erro, foco, folha aberta) e do tema escuro. Para TV: 1920×1080 e leia de longe.

## 3. Checklist de acessibilidade

- [ ] Teclado: Tab percorre na ordem visual; Enter/Esc funcionam; foco sempre visível.
- [ ] Rótulo em todo campo (`<label for>`); erro ligado ao campo (`aria-describedby`) e anunciado (`role="alert"`).
- [ ] Botão de ícone com `aria-label`; imagem com `alt` (vazio se decorativa).
- [ ] Contraste: texto 4,5:1, grande/ícone 3:1 (confira os pares dos dois temas). No molde, `--line` (≈1,4:1) é borda decorativa de cartão; **borda de campo usa `--ink-2`** (≥ 3:1). Botão se identifica pelo texto.
- [ ] Estado nunca só por cor.
- [ ] Zoom do navegador a 200% não quebra; texto respeita o tamanho do sistema (`rem`).
- [ ] `prefers-reduced-motion` respeitado.
- [ ] Alvos conforme `03-design.md` §4.

## 4. Checklist de dados

- [ ] Fechar e reabrir: dados continuam. Aba anônima/cota cheia: avisa, não quebra.
- [ ] Base com `schemaVersion` diferente: abre só para consulta, com mensagem.
- [ ] Exportar JSON → apagar → importar/restaurar: tudo volta (**teste de restauração**).
- [ ] Duplo toque em Salvar não duplica (`cliente_id`/desabilitar enquanto grava).
- [ ] Offline: gravar, recarregar, voltar a rede, subir sem duplicar. **No Playwright, `context.setOffline` não derruba rota simulada com `page.route`** (a rota responde mesmo assim): simule a queda dentro da rota (`route.abort('internetdisconnected')`) e simule também "servidor recebeu, mas a resposta falhou" para provar que reenviar não duplica. Veja `exemplos/apontamento-paradas/e2e.cjs`.
- [ ] **Base corrompida** (grave lixo na chave do `localStorage` e recarregue): o app mostra erro, **preserva a chave original** (ou copia para `<chave>.corrompida`) e oferece restaurar backup. Nunca `catch{ removeItem }`: erro não é base vazia.
- [ ] **Estado vazio sem número falso**: sem amostra, estatística mostra `—`, não `0`, `0.00s` nem `100%` (média, mínimo, estabilidade, capacidade). Mínimo verde e máximo vermelho sem dado também enganam.
- [ ] Texto malicioso (`<img onerror=...>`) vira texto na tela.
- [ ] Número inválido, vazio, negativo, vírgula decimal, valor enorme: tratados.
- [ ] Data/hora: virada de dia, de turno e de horário de verão conferidas.

## 5. Testes de código

- Funções puras de regra (fórmula, turno, vigência, classificação) em arquivo de teste com casos reais e **casos de borda** (zero, ausente, madrugada, divisão por zero). Rode com `node --test`.
- Teste o que quebra caro: cálculo, gravação, importação, permissão. Não teste cor de botão.
- Bug corrigido ganha teste que falha sem a correção.
- Se o repositório já tem suíte (no Vacutainer: `npm test`, `npm run test:plataforma`), rode e **não degrade**.

## 6. Entrega

- [ ] **Versão** do app e do formato de dados no arquivo (visível em Ajustes).
- [ ] **Novidades/changelog** em frases curtas: novo · melhoria · correção. Siga o padrão do repositório (Vacutainer: Administração › Novidades; a versão nova é a primeira).
- [ ] **Manual de 1 página** na pasta do app: o que faz, como usar nas 3 tarefas principais, onde ficam os dados, como exportar/restaurar, o que fazer se travar.
- [ ] **Dados de demonstração** fictícios e marcados. Nunca dado real de pessoa/produção em exemplo.
- [ ] **Backup e restauração** documentados e testados.
- [ ] Segredos fora do repositório; só chave pública no HTML.
- [ ] Diga o que **não foi verificado** (aparelho real, luva, rede ruim, leitor, impressora).

## 7. Revisão por outro agente (Claude ⇄ Codex)

Vale o mesmo roteiro nos dois. Para revisar um app existente com esta skill: rode §1 e §2, depois leia o código na ordem de `02-arquitetura-dados.md` (APP → utilitários → Store → regras → telas → ações). Ache primeiro o que **perde dado, mostra número errado ou trava o operador**; depois o que é feio.

Em projeto com vários arquivos (`index.html` + `styles.css` + `app.js`), o verificador segue `<link>` e `<script src>` locais (ignora bibliotecas de terceiros).. Lição do teste real (app de cronoanálise em JS puro): o que o verificador não pega e a revisão manual pegou foi **catch que apaga a base** e **estatística zerada tratada como resultado**.

Prioridade dos achados:
1. Perde ou corrompe dado; segredo exposto; RLS ausente.
2. Número ou estado errado na tela (ausência virando zero, fórmula, turno).
3. Operador não consegue fazer a tarefa (alvo pequeno, passo demais, erro mudo).
4. Acessibilidade e responsivo.
5. Estética, ritmo, microtexto.

## 8. Como esta skill deve evoluir

Uma skill é código: teste e mantenha.
- Teste: dê a um agente "sem contexto" três pedidos (um pessoal simples, um industrial de apontamento, um de revisão) e veja se segue os passos, usa o molde e roda o verificador. Onde falhar, acrescente a regra **mínima** que corrige.
- Mantenha `SKILL.md` curto e estável (a recomendação oficial é < 500 linhas; detalhe vai para `referencias/`). Descrição diz **quando usar**, não o fluxo.
- Um fato, um dono: valores de design vivem em `molde/molde-app.html#tokens`; as referências explicam, não duplicam número que o código já tem.
- Registre decisões de campo (alvo de luva validado, cor aprovada) em quem for dono do dado no repositório, não aqui.

Fonte: [boas práticas de skills (Anthropic)](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices); li o resumo de busca, não a página inteira.
