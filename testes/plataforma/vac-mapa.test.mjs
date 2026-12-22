import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
function api() {
  const bases = html.text('comum/bases');
  const arv = bases.match(/function vacArvore\([\s\S]*?\n}\n/);
  const mapa = bases.match(/const vacMapa = Object\.freeze\(\{[\s\S]*?\n}\);\n/);
  assert.ok(arv, 'vacArvore ausente de comum/bases');
  assert.ok(mapa, 'vacMapa is not defined em comum/bases');
  return vm.runInNewContext(arv[0] + mapa[0] + ';({vacArvore, vacMapa})', {});
}
// Objetos do contexto vm têm outro protótipo: copiar antes de comparar.
const j = v => JSON.parse(JSON.stringify(v));
const Q = '40,40 60,40 60,60 40,60';

test('minZoom por nível', () => {
  const {vacMapa: m} = api();
  assert.deepEqual(j(m.ZOOM), {2: 1.5, 3: 3, 4: 5});
  assert.equal(m.minZoom(1, 8), 1);
  assert.equal(m.minZoom(2, 8), 1.5);
  assert.equal(m.minZoom(3, 8), 3);
  assert.equal(m.minZoom(4, 8), 5);
  assert.equal(m.minZoom(6, 4), 4);
  assert.ok(Object.isFrozen(m) && Object.isFrozen(m.ZOOM));
});

test('visivel no limite do zoom', () => {
  const {vacMapa: m} = api();
  assert.equal(m.visivel(2, 1.5, 8), true);
  assert.equal(m.visivel(2, 1.49, 8), false);
  assert.equal(m.visivel(4, 4, 4), true);
});

test('nivelPonto é o menor nível conhecido', () => {
  const {vacArvore, vacMapa: m} = api();
  const arv = vacArvore([{codigo: 'A'}, {codigo: 'B', pai: 'A'}]);
  assert.equal(m.nivelPonto(['B'], arv), 2);
  assert.equal(m.nivelPonto(['A', 'B'], arv), 1);
  assert.equal(m.nivelPonto([], arv), 1);
  assert.equal(m.nivelPonto(['X'], arv), 1);
  assert.equal(m.nivelPonto(['X', 'B'], arv), 2);
});

test('vertices lê x,y em %', () => {
  const {vacMapa: m} = api();
  assert.deepEqual(j(m.vertices('1,2 3.5,4')), [[1, 2], [3.5, 4]]);
  assert.deepEqual(j(m.vertices('')), []);
  assert.deepEqual(j(m.vertices(undefined)), []);
});

test('dentro do contorno', () => {
  const {vacMapa: m} = api();
  assert.equal(m.dentro(50, 50, Q), true);
  assert.equal(m.dentro(10, 10, Q), false);
  assert.equal(m.dentro(1, 1, '1,1 2,2'), false);
});

test('caixa do contorno', () => {
  const {vacMapa: m} = api();
  assert.deepEqual(j(m.caixa('40,40 60,40 60,60')), {x0: 40, y0: 40, x1: 60, y1: 60});
  assert.equal(m.caixa(''), null);
});

test('enquadrar', () => {
  const {vacMapa: m} = api();
  assert.deepEqual(j(m.enquadrar({x0: 40, y0: 40, x1: 60, y1: 60}, 8)), {z: 100 / 24, x: 50, y: 50});
  assert.equal(m.enquadrar({x0: 0, y0: 0, x1: 100, y1: 100}, 8).z, 1);
  assert.deepEqual(j(m.enquadrar({x0: 50, y0: 50, x1: 50, y1: 50}, 8)), {z: 8, x: 50, y: 50});
});

test('minZoom e visivel não dependem de this; enquadrar sem caixa é null', () => {
  const {vacMapa: m} = api();
  const {minZoom, visivel} = m;
  assert.equal(minZoom(2, 8), 1.5);
  assert.equal(visivel(3, 3, 8), true);
  assert.equal(m.enquadrar(null, 8), null);
});

test('dentro e caixa não dependem de this', () => {
  const {vacMapa: m} = api();
  const {dentro, caixa} = m;
  assert.equal(dentro(50, 50, Q), true);
  assert.deepEqual(j(caixa(Q)), {x0: 40, y0: 40, x1: 60, y1: 60});
});

test('donoPasta: pasta mais funda que começa por código', () => {
  const {vacMapa: m} = api(), C = ['EQ3', 'EQ31', 'EQ10'];
  assert.equal(m.donoPasta('EQ31 Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31_Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31-Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31', C), 'EQ31');
  assert.equal(m.donoPasta('eq31 elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ3 Bomba', C), 'EQ3');
  assert.equal(m.donoPasta('EQ31x', C), '');
  assert.equal(m.donoPasta('Antigo EQ31', C), '');
  assert.equal(m.donoPasta('EQ99 Fora', C), '');
  assert.equal(m.donoPasta('EQ10 Tray/EQ31 Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ10 Tray/Detalhes', C), 'EQ10');
  assert.equal(m.donoPasta('', C), '');
  assert.equal(m.donoPasta('EQ10 Tray', new Set(['EQ10'])), 'EQ10');
  assert.equal(m.donoPasta('EQ1-A x', ['EQ1', 'EQ1-A']), 'EQ1-A');
  assert.equal(m.donoPasta('  EQ31 Elevador', C), 'EQ31');
  assert.equal(m.donoPasta('EQ10 Tray/ EQ31 ', C), 'EQ31');
  assert.equal(m.donoPasta('EQ31 Elevador', ['EQ31 ']), 'EQ31 ');
  assert.equal(m.donoPasta('Fotos', ['', '   ']), '');
  assert.equal(m.donoPasta(' _x', ['', '   ']), '');
});
