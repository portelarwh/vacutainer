# Mapa de fluxo, comunicação e integridade

Estado: histórico · atualizado 2026-12-22 · auditoria da revisão 3.2.27 (base `08afedb`, 11/12/2026)

## Fronteiras

```mermaid
flowchart TD
  SAP["Arquivos SAP, MES, Forms e PCP"] --> DONO["Importador do módulo dono"]
  DONO --> PRE["Prévia, reconciliação, confirmação"]
  PRE --> FILA["Fila local e releitura da base"]
  ADM["Administração"] --> CAD["Cadastro v2 com vigências"]
  CAD --> PROD["Produção: ProdCad em memória"]
  CAD --> OUTROS["Demais módulos autorizados"]
  FILA --> BASE["00. Bases: JSON por domínio"]
  BASE --> EXP["Exports versionados"]
  EXP --> CASCA["Casca: consultas, ficha, pendências, relatórios"]
  EXP --> OUTROS
  FILA --> BACKUP["00. Backups: cópias, logs e históricos"]
  ADM --> MOVEL["Móvel: arquivo/QR com cadastro ou pacote do dia"]
  MOVEL --> OP["Apontamento local e entregas pelo fluxo do app"]
```

A casca valida formato antes de conectar, passa o handle nativo ao motor pelo contrato `vacPagina` e lê exports compatíveis. Navegação contextual é por IDs e parâmetros, preservando o código textual da ordem. O escopo local é derivado da pasta, com IndexedDB e Web Locks no navegador. Acesso à pasta, fallback de raiz e leituras devem seguir as regras do [contrato](../CONTRATO-MOTORES.md).

| Dono e arquivos | Dados e consumidor |
| --- | --- |
| Administração: `vacutainer-cadastros.json`, `portal-base.json` | Único gravador do cadastro. Pessoas por ID, perfis, equipamentos, metas, câmbio, vigências e parâmetros consumidos pelos motores. Exceção de cadastro inicial tem transação própria. |
| Produção: `oee-vacutainer-base.json`, `ordens-base.json` | Dias, turnos, ordens e histórico operacional. RELATÓRIO, lotes, MB51/COOIS e plano PCP alimentam contextos distintos. Exports alimentam Gel, casca, newsletter e timeline de Equipamentos/Linha. |
| Waste: `perdas-base.json` | KKBC, versões de importação, exclusões lógicas, custos e resumo em BRL. A casca e consumidores de resumos leem `semCambio`. As ações antigas entram no fluxo de importação pontual de Iniciativas. |
| Gel: `fifo-base.json` | LPs, movimentos de estoque, consumo, scrap e planejamento específico. Produção fornece resultados e scrap no próprio domínio. A ordem e o lote relacionam informações de Gel, Waste e Produção. Não equiparar descarte sem turno com descarte por turno. |
| Paradas: `paradas-base.json` | Eventos próprios do domínio. Equipamentos abre a janela de data/equipamento/evento. Iniciativas recebe a criação contextual de ação. Apontamentos de tempo em Produção e eventos de Paradas têm origem e critérios próprios. |
| Equipamentos: `equipamentos-base.json` | Fichas, OS, estados de manutenção e TAGs. Combina estados da Produção, paradas e ações para exibir o quadro e a timeline. |
| Iniciativas: `iniciativas-base.json` | Ações, atribuição por ID, projetos da área, decisões e entregas. Consolidados, Planner e saúde dos equipamentos consomem referências de ações. |
| Linha 360°: `linha360-base.json`, anexos/fotos conforme [IMAGENS](../IMAGENS.md) | Planta e registros próprios, com vínculos a equipamentos, ocorrências e ações. Acessos por entidade visual preservam a referência original. |
| Projetos: nome reservado `projetos-base.json` | O motor atual anuncia que não grava dados. Projetos operacionais em uso estão no módulo Iniciativas. |
| Móvel | `localStorage` por app e IndexedDB para fotos. Recebe cadastro e pacote do dia por QR/arquivo. Sem acesso direto às bases da rede. |

Referências de conferência no HTML: `comum/bases` L535+, `vacPagina` L3010+, `modulo/core/data` L60918+, registro de arquivos L61202, proteção por pasta L60840+ e runtime L61213+. A janela de equipamentos é documentada em [CONTRATO-MOTORES](../FUNCIONALIDADES.md#eq-linha-tempo--linha-do-tempo-das-máquinas--equipamentos-370-produção-3114-paradas-310-plataforma-3222-03122026).

## Garantias observadas e condicionais

- Gravação por domínio: releitura, fila, classificação de erro de acesso, backup conforme política e verificação da revisão escrita. Em Gel, veja `fsReadBase`, `fsWriteBase`, `fsFlush` L28227–28285. As travas de origem do navegador não dão exclusão mútua entre computadores. Uma releitura bem-sucedida também não equivale a compare-and-swap no SMB.
- Backup e recuperação: backup por domínio, cópia pré-restauração nos fluxos cobertos, registros segmentados por perfil, fila e retenção. Backup integral precisa incluir bases, históricos JSONL, imagens/anexos referenciados, pastas auxiliares pertinentes e versão do HTML. Logs de sucesso individuais não comprovam um conjunto coerente entre domínios.
- Erro, ausência e formato: `NotFoundError` é tratado separadamente de permissão/IO, e arquivo inicial de 0 bytes tem regra explícita. JSON inválido, versão incompatível e exports inválidos exigem resposta distinta. Ausência de produção/câmbio não pode virar zero.
- Histórico: preservar cópia imutável e versão do executável. [Base limpa](../BASE-LIMPA.md) e contrato 10 restringem a escrita corrente. O [migrador pontual #155](https://github.com/portelarwh/vacutainer/pull/155) foi fechado sem merge. É uma referência histórica. Um aceite atual exige ensaio sobre cópia autorizada e conciliação posterior, fora do fluxo normal.
- Acesso: sessão e perfis afetam ações do aplicativo. ACLs da rede e do sistema de arquivos são a fronteira da operação. Ações e backups locais não substituem trilha independente quando o controle exigido for contra adulteração fora do navegador.

## Aceite de integridade

Executar o [roteiro SMB](../HOMOLOGACAO-REDE.md) em duas estações com dados fictícios antes de validar gravação concorrente. Acrescentar restauração em pasta nova de um conjunto completo, com hashes/contagens, anexos, referências por ID e verificação de que a origem permaneceu intacta. Separar claramente perda física, conflito de revisão, pendência local, divergência de cálculo e versão incompatível.
