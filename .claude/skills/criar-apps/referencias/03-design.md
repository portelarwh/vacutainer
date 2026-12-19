# 03 · Design, espaçamento e layout

Fonte única dos valores: o bloco `#tokens` de `molde/molde-app.html`. Aqui está o **porquê** e o **como usar**. Se o repositório tem Design System, ele vence (no Vacutainer: `docs/DESIGN_SYSTEM.md`; esta escala é a mesma dele).

## 1. Escolha do tema pela cena de uso (não por gosto)

| Cena | Tema | Motivo |
|---|---|---|
| Fábrica iluminada, tablet/celular | **claro neutro** | legível sob luz forte; cor fica livre para estado |
| Sala escura, turno noturno, sala de controle | escuro | menos ofuscamento |
| TV de Andon a 3–5 m | alto contraste, fundo liso, **sem logo, gradiente ou animação** | legibilidade à distância |
| Uso pessoal à noite | escuro | conforto |
| Impressão/A4 | branco, preto, uma cor | custo e legibilidade |

Ofereça os dois temas quando o custo é baixo (o molde já tem). Nunca "escuro porque é bonito".

## 2. Espaçamento

**Escala única: 4 · 8 · 12 · 16 · 24 · 32 px** (`--sp-4` … `--sp-32`). Acima de 32 só medida estrutural (barra, cabeçalho). Valor entre degraus vai para o mais próximo; no empate, o menor.

| Onde | Valor |
|---|---|
| Margem lateral da página | 16 (celular) · 24–32 (desktop) |
| Padding interno de cartão | 16 |
| Entre itens de lista | 8 |
| Entre cartões numa grade | 12 |
| Entre rótulo e campo | 8 |
| Entre campos de formulário | 16 |
| Entre seções | 32 (acima do título), 12 (abaixo) |
| Entre alvos de toque | pessoal 12 · industrial **16** |

**Proximidade:** o que é do mesmo grupo fica perto (4–8); grupos diferentes ficam longe (24–32). Mais espaço **acima** de um título do que abaixo, para ele colar no que descreve. Se tudo tem o mesmo espaço, nada parece agrupado.

**Ritmo:** poucas medidas repetidas passam mais ordem que muitas medidas perfeitas.

**Densidade:** industrial para operador = folgada (alvo grande, pouco por tela). Analítico para engenharia = densa (tabela, filtros), mas em rolagem **dentro do cartão**, não comprimindo a página.

## 3. Tipografia

| Uso | Tamanho | Peso |
|---|---|---|
| Número-herói (KPI) | `clamp(2.25rem, 9vw, 3rem)`; TV: comece em 72 px e valide a 3–5 m | 700, `tabular-nums` |
| Título da página | 22 px | 700 |
| Título de seção | 18 px | 600–700 |
| Corpo e campo | **16 px** (menos que isso o iOS dá zoom ao focar) | 400–500 |
| Tabela, rótulo, apoio | 14 px | 500 |
| Nota, rótulo de KPI em maiúsculas | **12 px (piso)** | 700 + `letter-spacing:.04em` |

Regras: caixa de frase (não TÍTULO EM MAIÚSCULA); maiúsculas só em rótulos curtos; `line-height` 1,4–1,5; texto corrido 45–75 caracteres por linha; **números sempre `tabular-nums`**; fonte de sistema (`system-ui`) por padrão: zero download, funciona offline. Fonte de marca só se o cliente fornecer e a licença permitir.

## 4. Alvo de toque

| | Piso | Crítico (ação principal) | Espaço entre alvos |
|---|---|---|---|
| Pessoal | 48 px | 56 px | 12 px |
| **Industrial / luva** | **56 px** | **72 px** | **16 px** |

Por quê: WCAG 2.2 exige 24×24 CSS px (AA) e recomenda mais; Apple usa 44; Material 48. Para luva não há norma; fornecedores citam 15–25 mm físicos. O valor 56/72 é **recomendação desta skill**, não norma: **valide com a luva e o aparelho reais** antes de fixar. Área de toque pode ser maior que o desenho (padding conta).

Polegar: ação principal na metade de baixo da tela, em barra fixa (o molde faz). Ações destrutivas longe da principal.

## 5. Cor

- **Neutro por padrão.** Fundo, superfície, tinta e linha cobrem 90% da tela.
- **Marca** (uma cor) só em: cabeçalho, ação primária, aba ativa, link. Cerca de 5–10% da área.
- **Semáforo** só para resultado × meta: verde (na meta), amarelo (atenção), vermelho (age agora). Máximo **3** cores de estado. Sem azul/roxo extras na área de KPI.
- **Nunca só cor:** sempre ícone + texto ("▲ Atenção", "✓ Na meta"). Daltonismo vermelho-verde é comum.
- **Contraste:** texto normal ≥ 4,5:1; texto grande e ícone essencial ≥ 3:1. Laranja/amarelo **não** servem como cor de texto sobre branco; use o tom escuro (`--warn`) no texto e o claro (`--warn-bg`) no fundo.
- Tema escuro: não inverta; reafine cada token. Cores de estado mais claras, fundo de estado escuro.
- Cores por categoria (ex.: SQDCP) são **identidade**, não resultado: ficam no cabeçalho/detalhe; o resultado continua no semáforo. Se o cliente tem paleta, use a dele.

## 6. Forma, borda, sombra

Raio 8 (campo, selo) ou 12 (cartão, botão). Borda de 1 px resolve quase tudo; sombra só quando algo **flutua** (folha, toast) e sempre com deslocamento e desfoque suave. Sem sombra dura, sem sombra colorida decorativa.

## 7. Layouts de referência

**A · Consulta (o que está acontecendo?)** — celular/tablet
```
┌──────────────────────────────┐
│ Título da página      [Salvo]│  22px · estado de sincronização à direita
│ subtítulo cinza              │  14px
├──────────────────────────────┤
│ [Hoje] [Histórico] [Ajustes] │  abas 48–56px
│ ┌────────────┐ ┌───────────┐ │
│ │ PRODUZIDO  │ │ REFUGO    │ │  KPI: rótulo 12px · número 36–48px
│ │ 95 un      │ │ 2 un      │ │  + meta + selo (ícone+texto)
│ │ Meta 100   │ │           │ │
│ │ ▲ Atenção  │ │           │ │
│ └────────────┘ └───────────┘ │
│ Registros de hoje            │  h2 18px, 32px acima
│ ┌──────────────────────────┐ │
│ │ Produzido 20:01   20 [x] │ │  item 56px
│ └──────────────────────────┘ │
├──────────────────────────────┤
│ [ + Novo registro         ]  │  barra fixa · 56–72px · 1 primário
└──────────────────────────────┘
```

**B · Lançamento (registrar rápido)** — folha que sobe de baixo
```
Novo registro
Tipo        [Produzido][Refugo][Retrabalho]   segmentado, 56–72px, já marcado o último usado
Quantidade  [      40        ]                inputmode=numeric, 16px+, foco automático
            erro: "Informe um número inteiro, 0 ou maior."   (texto, junto ao campo)
Observação  [ opcional ]
[ Cancelar ]  [ Salvar ]                      Salvar = primário; Enter envia; Esc cancela
```
Regras: 1 tarefa por tela; campo obrigatório primeiro; padrão inteligente; erro **ao lado do campo** e dito em linguagem de operador; salvar volta para onde estava; excluir = Desfazer, não pergunta.

**C · Andon / TV (3–5 m)**
```
┌─────────────────────────────────────────────────┐
│ LINHA 3 · Turno B                       14:32   │  fundo liso, sem logo
│                                                 │
│   OEE            PRODUZIDO       PARADA ATUAL   │  3–5 KPIs no máximo
│   78 %           1.240 / 1.500   Troca de bico  │  número ≥ 72px · rótulo ≥ 24px
│   ▼ abaixo       ▲ 83%           há 12 min      │  cor + ícone + texto
│                                                 │
│   Maiores perdas da hora (Pareto, 3 barras)     │
└─────────────────────────────────────────────────┘
```
Sem rolagem. Sem animação. Atualiza sozinho e mostra "atualizado há N s"; se a fonte parar, o painel **diz** que está desatualizado em vez de mostrar o último valor como se fosse atual.

## 8. Componentes (usar nesta ordem de preferência)

1. **KPI**: rótulo curto (12 px caixa alta) · valor + unidade · meta/comparação · selo de estado.
2. **Lista de itens** em vez de tabela no celular; tabela só para comparar colunas.
3. **Selo** (`.tag`, informativo, não clicável, sem altura de alvo) é diferente de **chip** (`.chip`, controle, com `--alvo`). Não deixe um selo parecer botão nem o contrário. **Abas** (2–4) para trocar de visão; **segmentado** para escolher 1 entre poucos; **chip** para filtro.
4. **Folha de baixo** para lançar; **modal** só para o que exige decisão imediata e protegida (ação irreversível sem Desfazer).
5. **Toast** com Desfazer para confirmar; erro que exige ação fica **na tela**, não some.
6. **Zona de risco** separada para excluir/reabrir/zerar, com borda de alerta e texto claro.
7. **Filtros**: período com atalhos (Hoje · Ontem · 7 dias · 30 dias), "Limpar filtros" sempre visível, resumo do recorte em uma linha.
8. **Gráfico** dentro de cartão, com título que responde uma pergunta ("Onde perdemos mais hoje?"), unidade, base zero, meta tracejada, legenda e "Ver dados em tabela". Linha = tendência; barra = comparação; **Pareto = priorizar perdas**. Cor do semáforo só quando há meta.

## 9. Estados (todo componente de dado tem os quatro)

| Estado | Mostrar |
|---|---|
| Carregando | esqueleto no formato final (não spinner solto) |
| Vazio | o que é + o que fazer ("Nada hoje. Toque em Novo registro.") |
| Erro | o que falhou + o que o usuário faz + nada foi perdido |
| Desatualizado / versão | aviso visível, consulta liberada, gravação bloqueada se for o caso |

Mais: `:hover` só como reforço (celular não tem), `:active` visível, `:disabled` com **motivo**, `:focus-visible` sempre.

## 10. Movimento

Um momento autoral, não efeito em tudo. 150–250 ms, `cubic-bezier(.22,1,.36,1)`. Anime `transform` e `opacity`. Desligue tudo em `prefers-reduced-motion`. Industrial: animação só para dar feedback do toque; nada correndo na tela.

## 11. Ícones e texto

Ícone = SVG de uma família só (traço 2 px, 24×24, `currentColor`), com texto ao lado ou `aria-label`. Sem emoji como ícone. Texto: verbo no botão ("Salvar parada", não "OK"); erro diz problema + saída; linguagem do operador, sem sigla que ele não usa.

## 12. Responsivo

Teste: **360, 390, 768, 1280**, e 1920 para TV. Sem rolagem lateral da página. `100dvh`, `env(safe-area-inset-*)`. Grade com `repeat(auto-fit, minmax(150px, 1fr))`. Comece pelo celular e acrescente colunas.

## 13. Evitar (visual)

- Cartões iguais com ícone + título + texto como estrutura da página.
- Cartão dentro de cartão. Barra colorida num só lado de um cartão arredondado.
- Texto em gradiente. Vidro/blur decorativo. Sombra de bloco duro.
- Fundo com granulado, brilho e animação ao lado de números que o operador precisa ler.
- Número de seção (01 / 02 / 03) sem sequência real. "Kicker" acima de título.
- Emoji como ícone. Mais de 2 pesos e 2 tamanhos de destaque na mesma tela.
- Letra cinza clara sobre fundo claro; placeholder como rótulo.
- Esconder a ação principal num menu "⋮". Rolar para achar o botão salvar.
- Dashboards com 15 gráficos. Comece com a pergunta do usuário; o gráfico responde.

## Fontes

- Alvo de toque: [WCAG 2.2 · 2.5.8](https://www.w3.org/WAI/WCAG22/understanding/target-size-minimum.html), [Shopify (48 px, 8 px de espaço)](https://shopify.dev/docs/storefronts/themes/best-practices/performance/increase-tap-target-size).
- Luva: [CDTech (vendor)](https://www.cdtech-display.com/knowledges/how-to-optimize-ui-button-size-for-gloved-users-in-industrial-hmis/), [estudo militar dos EUA sobre espaçamento com luva](https://apps.dtic.mil/sti/pdfs/ADA256894.pdf). Sem norma; vendors divergem.
- Cor e Andon: [FlowFuse](https://flowfuse.com/blog/2025/04/design-and-scale-oee-dashboard), [Teeptrak](https://teeptrak.com/en/real-time-oee-dashboard-what-to-display-and-what-to-avoid-5/).
- Padrões de qualidade visual e itens a evitar: skills `impeccable` e `padrao-visual`, e `docs/DESIGN_SYSTEM.md` do Vacutainer.
- Li trechos de busca, não as páginas inteiras. Valores de luva e de TV são ponto de partida a validar em campo.
