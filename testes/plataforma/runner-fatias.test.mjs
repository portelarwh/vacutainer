// O runner em fatias (CI paralelo) cobre exatamente a lista completa, sem repetir nem perder passo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const listar = (...a) => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--listar', ...a], { encoding: 'utf8' }).split('\n').filter(Boolean);
const M = 4, POR_MODULO = ['fila-recolhe-aberta', 'fila-recolhe-sorteio'], semModulo = n => POR_MODULO.includes(n.split(' ')[0]) ? n.split(' ')[0] : n;   // "arquivo módulo": um passo por módulo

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
  assert.deepEqual(listar().filter(n => n !== 'unitarios (.test.mjs)' && !tem(semModulo(n))), []);
});

// arquivos .cjs de testes/plataforma que não são teste: apoio carregado por outros testes; gravar-gel-anterior só gera um arquivo de dados, à mão
const AUXILIARES = ['avisos-base', 'base-integral', 'cad-fila-aux', 'cad-passo2-ajuda', 'chk-doc', 'chk-fila-base', 'chk-telas-base', 'chromium', 'conectar-pasta', 'duas-estacoes', 'prod-pend-util', 'engine-browser', 'fila-abas-aux',
  'generate-fixtures', 'gravar-gel-anterior', 'linha-modulo', 'pasta-ficticia', 'prod-estacoes', 'prodcad-fixture', 'quadro-pronto', 'receptor-v6-pedidos',
  'turnos-na-tela', 'waste-fila-aux'];
test('todo teste .cjs está na lista: fora dela, o CI nunca o roda', () => {
  const lista = new Set(listar().map(semModulo)), arquivos = readdirSync('testes/plataforma').filter(f => f.endsWith('.cjs')).map(f => f.slice(0, -4));
  assert.deepEqual(arquivos.filter(n => !lista.has(n) && !AUXILIARES.includes(n)), [], 'ponha o teste na lista de scripts/testar-plataforma.mjs');
  assert.deepEqual(AUXILIARES.filter(n => lista.has(n) || !arquivos.includes(n)), [], 'auxiliar que virou teste ou saiu do repositório');
});
test('suíte dividida por módulo: um passo para cada módulo da própria suíte', () => {
  const L = listar(), mods = createRequire(import.meta.url)('./fila-abas-aux.cjs').MOD.map(m => m[0]);
  for (const f of POR_MODULO) assert.deepEqual(L.filter(n => semModulo(n) === f), mods.map(m => f + ' ' + m));
});
