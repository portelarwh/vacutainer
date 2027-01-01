// Controles do CI: PR só de documentação (CI-SO-DOCS), "não verificado" reprova no CI (CI-NAO-VERIFICADO) e Linha publicado só com os testes verdes do mesmo commit (LINHA-CI-VERDE).
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decidir } from '../../scripts/ci-mudou.mjs';
const z = (...l) => l.join('\0') + '\0';

test('só documentação: apenas em PR e apenas com .md', () => {
  const docs = (ev, ...l) => decidir(ev, l.length ? z(...l) : '').docs;
  assert.equal(docs('pull_request', 'M', 'docs/A.md', 'A', 'PENDENCIAS.md'), true);
  assert.equal(docs('pull_request', 'M', 'docs/A.md', 'M', 'Plataforma.html'), false);
  assert.equal(docs('pull_request', 'M', 'docs/checklist-3-niveis/itens.json'), false);
  assert.equal(docs('pull_request', 'D', 'scripts/html.cjs'), false, 'código apagado não é documentação');
  assert.equal(docs('pull_request', 'R100', 'scripts/html.cjs', 'docs/html.md'), false, 'código renomeado para .md não é documentação');
  assert.equal(docs('pull_request'), false, 'sem a diferença, roda tudo');
  assert.equal(docs('push', 'M', 'docs/A.md'), false, 'na main roda sempre tudo: o Linha depende disso');
});
test('testes novos e alterados: novo, mudado e renomeado entram; apagado não', () => {
  assert.deepEqual(decidir('pull_request', z('A', 'testes/plataforma/novo.cjs', 'M', 'testes/tlogin.js', 'D', 'testes/plataforma/velho.cjs', 'R090', 'testes/plataforma/a.cjs', 'testes/plataforma/b.cjs', 'M', 'testes/celular/meu-turno.cjs', 'A', 'testes/plataforma/x;y.cjs', 'A', 'testes/plataforma/u.test.mjs')).testes,
    ['testes/plataforma/novo.cjs', 'testes/tlogin.js', 'testes/plataforma/b.cjs', 'testes/celular/meu-turno.cjs']);
});
test('"não verificado" reprova no CI e, local, é só aviso', () => {
  mkdirSync('.test-cache', { recursive: true }); const arq = '.test-cache/nv-' + process.pid + '.js';
  writeFileSync(arq, "console.log('NÃO VERIFICADO caso de prova'); // assert");
  const roda = CI => spawnSync(process.execPath, ['testes/tudo.js', '../' + arq], { encoding: 'utf8', env: { ...process.env, CI, TEST_SHARD: '' } });
  try {
    const local = roda(''), ci = roda('true');
    assert.equal(local.status, 0, local.stdout); assert.match(local.stdout, /1 passou com item não verificado/);
    assert.equal(ci.status, 1, ci.stdout); assert.match(ci.stdout, /FALHOU no CI: 1 suíte/);
  } finally { rmSync(arq, { force: true }); }
});
test('o Linha só sai com a execução verde da main, e sempre o commit verde mais novo', () => {
  const wf = readFileSync('.github/workflows/app-linha.yml', 'utf8'), gatilho = wf.slice(wf.indexOf('\non:'), wf.indexOf('\npermissions:'));
  assert.match(gatilho, /workflow_run:\n\s+workflows: \[Testes\]\n\s+types: \[completed\]\n\s+branches: \[main\]/); assert.doesNotMatch(gatilho, /\bpush:/);
  for (const c of ["workflow_run.conclusion == 'success'", "workflow_run.event == 'push'", "workflow_run.head_branch == 'main'", 'ref: ${{ steps.verde.outputs.sha }}']) assert.ok(wf.includes(c), c);
  assert.match(readFileSync('.github/workflows/testes.yml', 'utf8'), /^name: Testes$/m);
  // a escolha do commit, com o comando do próprio workflow e um gh fictício
  const passo = /id: verde[\s\S]*?run: \|\n([\s\S]*?)\n {6}- uses/.exec(wf)[1].replace(/^ {10}/gm, ''), dir = mkdtempSync(path.join(os.tmpdir(), 'linha-verde-'));
  const escolhe = (lista, numero, commit) => {
    writeFileSync(path.join(dir, 'gh'), '#!/bin/sh\ncat "$RUNNER_TEMP/lista.json"\n', { mode: 0o755 }); writeFileSync(path.join(dir, 'lista.json'), JSON.stringify({ workflow_runs: lista.map(([run_number, head_sha]) => ({ run_number, head_sha })) })); writeFileSync(path.join(dir, 'saida'), '');
    const r = spawnSync('bash', ['-eo', 'pipefail', '-c', passo], { encoding: 'utf8', env: { ...process.env, PATH: dir + ':' + process.env.PATH, RUNNER_TEMP: dir, GITHUB_OUTPUT: path.join(dir, 'saida'), GITHUB_REPOSITORY: 'x/y', NUMERO: String(numero), COMMIT: commit } });
    return r.status === 0 ? readFileSync(path.join(dir, 'saida'), 'utf8').trim() : 'erro';
  };
  try {
    assert.equal(escolhe([[7, 'g'], [5, 'e']], 7, 'g'), 'sha=g');
    assert.equal(escolhe([[7, 'g'], [5, 'e']], 5, 'e'), 'sha=g', 'a execução antiga que termina depois não volta a página');
    assert.equal(escolhe([[5, 'e']], 7, 'g'), 'sha=g', 'a lista ainda não mostra a execução que acabou');
    assert.equal(escolhe([[5, 'e']], 0, ''), 'sha=e', 'à mão');
    assert.equal(escolhe([], 0, ''), 'erro', 'nenhum verde: nada é publicado');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
