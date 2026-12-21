import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
function api() {
  const m = html.text('comum/bases').match(/function vacArvore\([\s\S]*?\n}\n/);
  assert.ok(m, 'vacArvore ausente de comum/bases');
  return vm.runInNewContext(m[0] + ';vacArvore', {});
}
// Arrays vindos do contexto vm têm outro Array.prototype: copiar antes de comparar.
const l = a => [...a];

const L = [{codigo: 'EQ10', nome: 'Trayloader'}, {codigo: 'EQ31', nome: 'Elevador', pai: 'EQ10'}, {codigo: 'EQ40', nome: 'Motor', pai: 'EQ31'},
  {codigo: 'EQ32', nome: 'Talha', pai: 'EQ10', ativo: false}, {codigo: 'EQ50', pai: 'EQ99'}, {codigo: 'EQ60', pai: 'EQ61'},
  {codigo: 'EQ61', pai: 'EQ60'}, {codigo: 'EQ70', pai: 'EQ32'}, {codigo: 'LINHA', tipo: 'linha'}];

test('raízes, filhos e caminho', () => {
  const a = api()(L);
  assert.deepEqual(l(a.raizes()), ['EQ10', 'EQ50', 'EQ60', 'EQ61', 'LINHA']);
  assert.deepEqual(l(a.filhos('EQ10')), ['EQ31', 'EQ32']);
  assert.deepEqual(l(a.caminho('EQ40')), ['EQ10', 'EQ31', 'EQ40']);
  assert.equal(a.nivel('EQ40'), 3);
  assert.equal(a.nivel('EQ10'), 1);
  assert.equal(a.nivel('NAOEXISTE'), 0);
});

test('descendentes em profundidade', () => {
  assert.deepEqual(l(api()(L).descendentes('EQ10')), ['EQ31', 'EQ40', 'EQ32', 'EQ70']);
});

test('avisos sem travar', () => {
  const a = api()(L);
  assert.equal(a.aviso('EQ50'), 'pai não encontrado');
  assert.equal(a.aviso('EQ60'), 'ciclo no cadastro');
  assert.equal(a.aviso('EQ61'), 'ciclo no cadastro');
  assert.equal(a.pai('EQ60'), null);
  assert.equal(a.aviso('EQ70'), 'pai desativado');
  assert.equal(a.pai('EQ70'), 'EQ32');
  assert.equal(a.aviso('EQ31'), null);
});

test('lista vazia e sem pai = lista plana', () => {
  const arvore = api();
  assert.deepEqual(l(arvore([]).raizes()), []);
  const a = arvore([{codigo: 'A'}, {codigo: 'B'}]);
  assert.deepEqual(l(a.raizes()), ['A', 'B']);
  assert.deepEqual(l(a.filhos('A')), []);
});

test('casos extremos', () => {
  const arvore = api();
  const c = arvore([{codigo: 'EQ60', pai: 'EQ61'}, {codigo: 'EQ61', pai: 'EQ60'}, {codigo: 'EQ62', pai: 'EQ60'}]);
  assert.equal(c.pai('EQ62'), 'EQ60');
  assert.equal(c.aviso('EQ62'), null);
  assert.deepEqual(l(c.caminho('EQ62')), ['EQ60', 'EQ62']);

  const a = arvore([{codigo: 'LINHA', tipo: 'linha', pai: 'EQ10'}, {codigo: 'EQ10'}, {codigo: 'EQ20', pai: 'LINHA'}]);
  assert.equal(a.pai('LINHA'), null);
  assert.ok(a.raizes().includes('LINHA') && a.raizes().includes('EQ20'));
  assert.equal(a.aviso('EQ20'), 'pai não encontrado');
  assert.deepEqual(l(a.filhos('LINHA')), []);

  const n = arvore([{codigo: 10}, {codigo: 11, pai: 10}, {codigo: 'A', pai: 'A'}]);
  assert.deepEqual(l(n.filhos('10')), ['11']);
  assert.deepEqual(l(n.caminho('11')), ['10', '11']);
  assert.equal(n.pai('A'), null);
  assert.equal(n.aviso('A'), 'ciclo no cadastro');
});

test('código LINHA conta como linha, mesmo sem o tipo', () => {
  const a = api()([{codigo: 'LINHA', pai: 'EQ10'}, {codigo: 'EQ10'}, {codigo: 'EQ20', pai: 'LINHA'}]);
  assert.equal(a.pai('LINHA'), null);
  assert.equal(a.pai('EQ20'), null);
  assert.equal(a.aviso('EQ20'), 'pai não encontrado');
});
