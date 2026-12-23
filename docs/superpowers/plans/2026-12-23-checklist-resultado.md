# Resultado do checklist na plataforma (entrega 3) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o checklist preenchido pelo turno no celular entra na Limpeza da Linha 360°, uma única vez, e gera ação ou OS só com confirmação.

**Architecture:** um conversor puro no `motor/linha` transforma o documento `linha-checklist` numa execução montada, no formato que a plataforma já usa. A tela de importação mostra a prévia e grava pelo caminho atual (`Store.commit`, `{k:'cil',t:'exec'}`).

**Tech Stack:** JavaScript ES2022 em `Plataforma.html`, Playwright 1.63.0.

**Spec:** `docs/superpowers/specs/2026-12-23-checklist-por-turno-avisos-design.md`, seções 4 e 6. Formato do documento: relatório das regras, `.superpowers/sdd/2026-12-23-checklist-turno/task-1-report.md`.

## Global Constraints

- Editar só `motor/linha` (e o necessário para ler `vacCodigo.celular('turno-regras')`), por `scripts/bloco.mjs`, depois `npm run atualizar:metadados`.
- `schemaVersion` não muda. Campos novos são aditivos. Fórmulas, `cilValidar`, níveis e cumprimento não mudam de resultado.
- Execução montada: `nivel:0`, `parcial:true`, lista congelada, `origemCelular:<id do checklist>`. Conta por atividade; nunca cumpre N1, N2 ou N3.
- Ausência nunca vira OK, NA nem zero. Pessoa pelo ID; nome só para mostrar.
- Gravação com releitura, backup, fila e confirmação do caminho atual. Sem sessão ou sem permissão, só consulta.
- Texto vindo do arquivo é dado: escapar sempre, limitar tamanhos como `cilLerJson`.
- Textos em português, curtos, sem travessão. Sem versão nem Novidades até a junção.

## Decisões

- **Executor:** entre quem respondeu e foi conferido por outra pessoa, quem mais respondeu; empate pelo ID. **Verificador:** quem o conferiu. `concluidaPorId` continua sendo quem concluiu.
- **Status:** `concluido` vira execução concluída, desde que passe em `cilValidar`. `encerrado-falta` e `aguardando-conferencia` entram como abertas, com o aviso do que falta. `aberto` e `cancelado` não entram.
- **Início e fim:** primeira e última resposta vigente, hora local. Tempo real é o intervalo, com a indicação de que veio do celular.
- **Por item:** `porId`, `em`, `confId`, `confEm`, além de `v`, `obs`, `valor`, `peca`, `tempo`. `eraNok:true` quando houve correção ou resolução de NOK.
- **Avulsas:** `avulsas:[{id,texto,tipo,v,valor,obs,porId}]` na execução, fora da lista, do catálogo e das contas.
- **Atrasadas:** guardadas em `atrasadas`, mostradas à parte, sem mudar o resultado.
- **Fotos:** só a referência (`fotos:[fotoId]`) e o aviso "Foto no Drive, pasta Checklist/turno/<id>".

## Review Focus

- O mesmo arquivo importado duas vezes, ou por duas estações ao mesmo tempo: uma execução só.
- Arquivo mais novo do mesmo checklist depois de a execução ter sido editada na plataforma: mostra a diferença e pergunta; nunca sobrescreve em silêncio.
- Item NOK resolvido como OK continua mostrando que foi NOK.
- Pessoa que saiu do cadastro: aparece pelo ID, com "fora do cadastro".
- Vários arquivos de uma vez, com um inválido: os bons entram e o ruim é listado com o motivo.

---

### Task 1: conversor

**Files:** Modify `motor/linha`; Create `testes/plataforma/chk-converter.cjs`; registrar.

**Interfaces:**
- Consumes `contratoTurno()` por `vacCodigo.celular('turno-regras')`.
- Produces `cilDeTurno(doc) → {e, avisos:[texto], faltas:[id]} | {erro}`.
- Produces `cilTurnoCompara(atual, nova) → 'nova'|'igual'|'mais-nova'|'mais-velha'|'editada'`, usando `origemCelular`, `origemRev` e a edição posterior na plataforma.

- [ ] Teste vermelho com documentos gerados pelas próprias regras (montar, responder, conferir, concluir): cada decisão acima, cada linha de Review Focus que caiba aqui, limites de texto, ids estranhos, e que `cilValidar(e)===''` para todo `concluido`. Conferir que os indicadores de N1, N2 e N3 não mudam ao incluir a execução.
- [ ] Implementar; rodar o teste, `limpeza-*`, build, `test:unit`. Commit.

### Task 2: importar e pedidos

**Files:** Modify `motor/linha`; Create `testes/plataforma/chk-importar.cjs`; registrar.

- [ ] Teste vermelho pela tela, com pasta real simulada: em Limpeza, junto da importação atual de execução, aceitar um ou vários arquivos `linha-checklist`; prévia com nome, dia, turno, quem concluiu, OK, NOK, NA, faltas e avisos; Importar grava uma vez; reimportar diz "Já está na plataforma"; mais novo mostra a diferença; editada pergunta antes. A execução aparece no histórico com a origem "Celular", quem fez e quem conferiu por item, e a seção de avulsas e atrasadas.
- [ ] Pedidos: `doc.pedidos:[{item,tipo:'acao'|'os',porId,em}]` viram botões "Criar ação" e "Pedir OS", que abrem os formulários já existentes (o mesmo caminho do NOK de hoje), preenchidos. Nada nasce sem o clique. Depois de criado, o pedido mostra o vínculo e não oferece criar de novo.
- [ ] Implementar; rodar os testes, `limpeza-*`, `base-limpa*`, build, `test:unit`. Commit.

### Task 3: documentação

- [ ] `docs/FUNCIONALIDADES.md`, `CELULAR/LEIAME.md` e `PENDENCIAS.md`; `node scripts/auditar-docs.mjs --so links` com 0 erro. Commit.
