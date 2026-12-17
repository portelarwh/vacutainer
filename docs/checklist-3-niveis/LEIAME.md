# Checklist de limpeza e organização · 3 níveis (3º turno)

Estado: vigente · atualizado 2026-12-02

Método TPM (Manutenção Autônoma / CIL) + boas práticas GMP. Níveis cumulativos: **N1 125 min (2h05)**, **N2 240 min (4h00)**, **N3 420 min (7h00)**.

| Arquivo | Para quê |
|---|---|
| `Checklist-3-Niveis.html` | **Abrir no Chrome/Edge.** Visão geral para apresentar + folha de cada nível. Imprime em A4 (inclusive em branco para o papel), salva PDF (janela de impressão › Salvar como PDF), salva/abre `.json` e exporta CSV. Também guarda o preenchimento neste navegador. Funciona sem internet e sem a plataforma. |
| `itens.json` | Fonte única do conteúdo (41 itens, tempos, critérios, Center Line). Edite aqui. |
| `modelo.html` + `montar.mjs` | Gerador: `node docs/checklist-3-niveis/montar.mjs` recria `Checklist-3-Niveis.html` a partir do `itens.json`. |

Modelo sugerido: critérios, tempos e pontos devem ser validados com Manutenção, Processo e Qualidade. Faixas do Center Line ficam em branco de propósito (preencher com o padrão). O Nível 3 deve ser lançado como parada programada (203 CIL).

Na plataforma (Linha 360° › Limpeza e organização), `itens.json` é só a **semente** do catálogo: os 125/240/420 min valem para ela. Atividades descobertas na semana entram pelo botão "+ Novo item" da aba (código `<CAT>-101`…, selo "criado aqui", gravadas na base `linha360-base.json`, não neste arquivo); o previsto de cada nível passa a ser a soma do catálogo ativo. Contrato: `docs/FUNCIONALIDADES.md` › CIL-01.

## Versão 1.1 (02/12/2026)

- **Tema claro e escuro** (botão Tema; segue o sistema na primeira vez). A impressão é sempre clara.
- **59 atividades**: as 41 do modelo + 18 informadas pelo responsável (TULLIP, METRO, SPRAYS, GEL DOSADOR, EQ TRAYLOADER, LABEL PRINTER, GERAL, KALLFASS), cada uma com equipamento, frequência, criticidade, efetividade, duração, pessoas, bloqueio/energias, ferramentas e autorizações. Valores com `~` são estimativas ou padrões a validar.
- **Frequência por período (CIL-03, semente v1.4)**: cada atividade tem `vezes` + `periodo` (dia, semana, mês, a cada N dias). A plataforma distribui as semanais e mensais pelos dias úteis e a folha do dia traz só o que vence (ver docs/FUNCIONALIDADES.md › CIL-03). O nível vira filtro de visão.
- **Plano do dia**: escolhe as atividades pelo vencimento da frequência, criticidade, efetividade, duração, tempo disponível e pessoas; segurança, liberação de linha e registro entram sempre. Marcar "Feito" (ou OK numa folha) grava o histórico.
- **Atividades**: criar, editar e desativar atividades (ficam no navegador e no arquivo exportado).
- **Tempo por equipe**: esforço (pessoas × minutos) ÷ equipe; com 2 pessoas os níveis ficam em 1h38, 3h48 e 6h00.
- `itens.json` agora é a semente v1.1. A aba da plataforma (Linha 360°) ainda usa a semente v1.0 de 41 itens.

## Versão 1.2 (02/12/2026)

- Atividades do **checklist atual do 3º turno** (foto) incorporadas: Silica coater, EDTA coater, Gel machine, Cap placer/Metro e lubrificador de rolhas, Packout, Herma, Evacuator, Kallfass, Label printer e controle de vencimentos. Ao todo 89 atividades.
- Categoria nova **Desafios e verificações de qualidade** (visão, metal, vácuo, draw): entram sempre no plano.
- **Dia fixo da semana** e **gatilho de troca de catálogo/setup** no Plano do dia.
- Tabela **tempo estimado de limpeza por equipamento** na Visão geral. O conteúdo completo cabe nas janelas com **equipe de 3 pessoas** (N1 2h03, N2 3h17, N3 7h23).
- Versão final na plataforma: [ESPECIFICACAO-PLATAFORMA.md](ESPECIFICACAO-PLATAFORMA.md).
