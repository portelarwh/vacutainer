# Checklist de limpeza e organização · 3 níveis (3º turno)

Método TPM (Manutenção Autônoma / CIL) + boas práticas GMP. Níveis cumulativos: **N1 125 min (2h05)**, **N2 240 min (4h00)**, **N3 420 min (7h00)**.

| Arquivo | Para quê |
|---|---|
| `Checklist-3-Niveis.html` | **Abrir no Chrome/Edge.** Visão geral para apresentar + folha de cada nível. Imprime em A4 (inclusive em branco para o papel), salva PDF (janela de impressão › Salvar como PDF), salva/abre `.json` e exporta CSV. Também guarda o preenchimento neste navegador. Funciona sem internet e sem a plataforma. |
| `itens.json` | Fonte única do conteúdo (41 itens, tempos, critérios, Center Line). Edite aqui. |
| `modelo.html` + `montar.mjs` | Gerador: `node docs/checklist-3-niveis/montar.mjs` recria `Checklist-3-Niveis.html` a partir do `itens.json`. |

Modelo sugerido: critérios, tempos e pontos devem ser validados com Manutenção, Processo e Qualidade. Faixas do Center Line ficam em branco de propósito (preencher com o padrão). O Nível 3 deve ser lançado como parada programada (203 CIL).

Na plataforma (Linha 360° › Limpeza e organização), `itens.json` é só a **semente** do catálogo: os 125/240/420 min valem para ela. Atividades descobertas na semana entram pelo botão "+ Novo item" da aba (código `<CAT>-101`…, selo "criado aqui", gravadas na base `linha360-base.json`, não neste arquivo); o previsto de cada nível passa a ser a soma do catálogo ativo. Contrato: `docs/CONTRATO-MOTORES.md` › CIL-01.
