// O runner em fatias (CI paralelo) cobre exatamente a lista completa, sem repetir nem perder passo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
const listar = (...a) => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--listar', ...a], { encoding: 'utf8' }).split('\n').filter(Boolean);
const M = 4;

test('a união das fatias é a lista completa, sem repetição', () => {
  const todos = listar();
  assert.ok(todos.length > 250);
  assert.equal(new Set(todos).size, todos.length, 'nome repetido na lista');
  const partes = []; for (let n = 1; n <= M; n++) partes.push(...listar('--fatia', n + '/' + M));
  assert.equal(partes.length, todos.length);
  assert.deepEqual([...partes].sort(), [...todos].sort());
});

test('cada fatia mantém a ordem relativa da lista completa', () => {
  const todos = listar();
  for (let n = 1; n <= M; n++) {
    const idx = listar('--fatia', n + '/' + M).map(x => todos.indexOf(x));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  }
});

test('fatia inválida é recusada', () => {
  assert.throws(() => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--fatia', '5/4', '--listar'], { stdio: 'pipe' }));
});

test('todo passo da lista tem o arquivo do teste no repositório', () => {
  // 23/12/2026: uma junção trouxe nomes de outra entrega para a lista, e só o CI acusou (MODULE_NOT_FOUND)
  const tem = n => ['testes/plataforma/' + n + '.cjs', 'testes/' + n + '.js', 'testes/' + n + '.cjs'].some(f => existsSync(f));
  assert.deepEqual(listar().filter(n => n !== 'unitarios (.test.mjs)' && !tem(n)), []);
});
