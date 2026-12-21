# Roteiro · simulação de campo (50 pessoas, Linha e plataforma)

Estado: proposta · atualizado 2026-12-21

Objetivo: achar o que a auditoria de código e os testes não acham. São lacunas, dificuldades de uso, bugs que só aparecem com muita gente lançando ao mesmo tempo e jeitos diferentes de lançar. Inclui uma frente própria para os **Indicadores (Gestão) do Linha**.

Complementa, sem repetir: [RELATORIO_CONSULTORIA](../../RELATORIO_CONSULTORIA.md) (motores, persistência, telas), [auditoria do Linha 2.40.1](../../Relatórios%20Atualizações/2026-12-19-auditoria-linha-2.40.1.md) (1 aparelho, cenários S1–S7) e o [roteiro de 26/11](../../Relatórios%20Atualizações/2026-11-26-roteiro-auditoria.md) (formato dos achados).

## 1. O que já existe e o que falta

| Tema | Já coberto | Falta (este roteiro) |
|---|---|---|
| Fórmulas e motores | Consultoria rodadas 1 e 3; skill `auditoria-motores` | Conferir com dados gerados por 50 pessoas, não só pelo cenário da demonstração |
| Concorrência | 2 estações simuladas; 2 abas no celular (S1, S7) | N pessoas e rajada na troca de turno |
| Telas e layout | 70 abas × 4 resoluções (rolagem, corte) | Tarefa completa por perfil: toques, tempo, erro, abandono |
| Linha · Operação e Manutenção | 1 aparelho, 7 cenários, correções da rodada 2 e 3 | 50 pessoas, meios e jeitos diferentes, volume de 30 dias |
| Linha · Indicadores | Testes `gestao-*` (tela, Drive, pacote, ADM) | Número do celular = número da plataforma; utilidade para a gestão |
| Plataforma recebendo do celular | `imp-celular`, `gestao-arquivo` | Volume, duplicidade e conflito no consolidado |

## 2. Elenco simulado (50 pessoas, semente fixa)

| Perfil | Qtd | Comportamentos sorteados |
|---|---|---|
| Técnico de manutenção | 24 | novato (lento, erra campo), experiente apressado (pula campo), sem internet, celular 320 px, troca de aparelho, esquece de fechar, 2 técnicos no mesmo equipamento, foto pesada |
| Operador | 14 | 3 turnos com madrugada, hora extra, domingo, troca de ordem/lote no meio, separador de milhar, turno esquecido, lança atrasado |
| Rotina / CIL | 4 | rotina fora da máquina, checklist pela metade, item reprovado |
| Líder / supervisor | 4 | Indicadores, Equipe, passagem de turno, PDF, reunião diária |
| ADM | 2 | consolida Drive, arquivo para a plataforma, Corrigir (ADM), equipamento provisório, modelos |
| Analista da plataforma | 2 | Importações › 07, Importar do celular, Produção › Lançamento, Equipamentos (OS), Paradas |

Proporção e quantidade configuráveis. Mesma semente = mesma execução (reprodutível).

## 3. Meios × jeitos de lançar

**Meios:** digitação · QR (plataforma ↔ celular) · arquivo JSON · Drive (receptor simulado) · offline → online · PWA + aba do navegador · 2 abas · celular limpo ou trocado · relógio errado ou outro fuso · Voltar do Android no meio · aba fechada no meio (bateria) · câmera negada · memória cheia.

**Jeitos de preencher:** certo · vazio · "1.000" e "2,000" · negativo · texto ou emoji em número · nome no lugar do ID · OSM repetida ou inexistente · equipamento fora do cadastro · data retroativa · virada da meia-noite · atendimento aberto há 3 dias · editar depois de enviar · enviar 2 vezes.

Cada pessoa recebe uma combinação. A matriz garante que todo meio e todo jeito aparece pelo menos 1 vez por fluxo.

## 4. Cenários por fluxo

| ID | Fluxo | Verificar |
|---|---|---|
| SIM-OS | Atendimento / OS (Manutenção) | OS duplicada, perdida ou trocada de técnico; tempo e duração; OSM; fotos e PDF; pendência; provisório validado na plataforma |
| SIM-OP | Ordem de produção / turno (Operação) | hora a hora, ordem e lote, paradas, scrap, gel, madrugada, turno esquecido, importação na Produção sem duplicar |
| SIM-ROT | Rotina e Limpeza (CIL) | cota do período, vencido, reprovado, rotina fora da máquina, selo "ficou de ontem" |
| SIM-ADM | Consolidação | `editadoEm` mais novo vence: relógio adiantado faz dado errado prevalecer? correção ADM preserva o original? |
| SIM-PLT | Plataforma | consolidado → Importações › 07 → páginas donas; nada vira zero; nada duplica; pessoa ligada pelo ID |
| SIM-VOL | Volume | 50 pessoas × 30 dias: tamanho dos pacotes, QR cabe?, tempo de consolidar, receptor com 60 dias, IndexedDB com 90 dias, tempo de abrir Indicadores |
| SIM-RAJ | Rajada | 50 envios no mesmo minuto da troca de turno: perde, duplica ou troca a ordem? |

## 5. Frente própria · Indicadores (Gestão) do Linha

**A. Número certo**
- Pacote do QR (7 dias + retrato de hoje) = telas da plataforma: OEE, produção boa × meta, scrap, paradas por turno, Waste do mês, OS, ações, plano.
- Ausência fica ausente, nunca zero. Sem média simples de taxas. Madrugada no dia certo.
- Idade dos dados visível ("gerado", "Atualizado", faixa âmbar > 2 dias).

**B. Dados vindos dos celulares**
- Atendimentos abertos e atrasados, Equipe, Passagem de turno, Histórico 7/30/90, busca.
- Contagens batem com o que as 50 pessoas lançaram (gabarito do simulador).
- Depois de importar na plataforma, celular e plataforma mostram o mesmo número.

**C. Serve para a gestão?** Para cada pergunta: responde em até 3 toques? Se não, é lacuna.

| Pergunta do líder | Onde deveria estar |
|---|---|
| O que mais parou ontem e em qual máquina? | Indicadores |
| Quais OS estão atrasadas e de quem? | Atendimentos abertos |
| Quem não lançou o turno? | Equipe / Operação |
| Tempo médio de atendimento (MTTR) e backlog? | Indicadores |
| Rotinas e CIL cumpridos hoje? | Indicadores / Checklist |
| Meta do dia vai fechar? | Indicadores |

## 6. Medidas por persona (uso)

Toques até concluir · tempo · erro e retrabalho · abandono · mensagem que confunde · alvo menor que 44 px · texto cortado · tela que obriga rolar para achar o botão principal.

## 7. Como executar

- Playwright + Chromium, Pixel 7 e 320 px, relógio fixo, fuso America/Sao_Paulo. Sem internet (`testes/http-local.cjs`).
- Receptor do Drive simulado em memória, como em `receptor-drive.test.mjs`.
- Gerador de personas com semente fixa e gabarito (o que cada pessoa lançou). O resultado esperado sai do gabarito, não da tela.
- Dados só fictícios. Cada bug corrigido ganha teste que falha antes e passa depois.
- Não executado aqui: aparelho físico, Drive real, iPhone. Vai para a homologação do responsável.

## 8. Formato dos achados

Formato da seção 4 do roteiro de 26/11, com 2 colunas a mais:

| Campo extra | Valores |
|---|---|
| Tipo | Bug · Lacuna · Melhoria · Dificuldade de uso |
| Persona e meio | ex.: "técnico novato · offline → Drive" |

Gravidade Crítica só com prova (número errado ou dado perdido).

## 9. Entregas

1. `Relatórios Atualizações/<data>-simulacao-campo.md` e `.csv` (uma linha por achado).
2. Lista separada de perguntas ao responsável (o que muda regra ou fórmula não é alterado: contrato 7).
3. Testes dos bugs corrigidos.
4. Checklist HTML de homologação, se houver correção.

## 10. O que não faz

Não muda fórmula, turno, classificação de parada nem estrutura de base sem decisão do responsável. Não usa dado real. Não substitui o teste no chão de fábrica.
