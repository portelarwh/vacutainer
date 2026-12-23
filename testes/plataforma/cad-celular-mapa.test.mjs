// Árvore de equipamentos · Entrega 5a · Task 5 (23/12/2026): o mapa do Cadastro no celular usa CADMAPA, uma cópia mínima do vacMapa
// (comum/bases), que não vai ao celular. Este teste extrai os dois do HTML único e roda os dois sobre a mesma tabela: a cópia não pode divergir.
// Nível 4 ou mais: o menor entre 500 % e o zoom máximo do celular (6).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
function apis() {
  const mapa = html.text('comum/bases').match(/const vacMapa = Object\.freeze\(\{[\s\S]*?\n}\);\n/);
  const cad = html.text('celular/cadastro');
  const copia = cad.match(/const CADMAPA=Object\.freeze\(\{[\s\S]*?\n \}\);/), zmax = cad.match(/const ZMAX=(\d+(?:\.\d+)?);/);
  assert.ok(mapa, 'vacMapa ausente de comum/bases');
  assert.ok(copia, 'CADMAPA ausente de celular/cadastro');
  assert.ok(zmax, 'ZMAX ausente de celular/cadastro');
  return {vacMapa: vm.runInNewContext(mapa[0] + ';vacMapa', {}), CADMAPA: vm.runInNewContext(copia[0] + ';CADMAPA', {}), ZMAX: Number(zmax[1])};
}
// Objetos do contexto vm têm outro protótipo: copiar antes de comparar.
const j = v => JSON.parse(JSON.stringify(v));
const NIVEIS = [1, 2, 3, 4, 5, 6], ZMAXES = [4, 6, 8], ZOOMS = [1, 1.49, 1.5, 2, 2.99, 3, 4, 4.99, 5, 6];
const CONTORNOS = {quadrado: '40,40 60,40 60,60 40,60', triangulo: '10,10 30,10 20,40', degenerado: '50,50 50,50 50,50', reta: '1,1 2,2', vazio: '', nada: undefined,
  sujo: ' 5,5   95,5 95,95 x,1 5,95 ', fino: '0,10 100,10 100,12 0,12'};
const PONTOS = [[50, 50], [40, 40], [60, 60], [15, 15], [20, 39], [5, 5], [99, 11], [50, 11.5], [0, 0]];

test('zoom do celular é 6 e os limites por nível são os da plataforma', () => {
  const {vacMapa, CADMAPA, ZMAX} = apis();
  assert.equal(ZMAX, 6);
  assert.deepEqual(j(CADMAPA.ZOOM), j(vacMapa.ZOOM));
  assert.ok(Object.isFrozen(CADMAPA) && Object.isFrozen(CADMAPA.ZOOM));
  assert.deepEqual(Object.keys(CADMAPA).sort(), ['ZOOM', 'caixa', 'dentro', 'enquadrar', 'minZoom', 'vertices', 'visivel']);
  assert.equal(CADMAPA.minZoom(4, ZMAX), 5, 'nível 4: 500 %');
  assert.equal(CADMAPA.minZoom(6, 4), 4, 'nível 4+ nunca passa do zoom máximo');
});

test('minZoom e visivel: mesma tabela (níveis 1 a 6, zMax 4, 6 e 8)', () => {
  const {vacMapa, CADMAPA} = apis(), a = [], b = [];
  for (const z of ZMAXES) for (const n of NIVEIS) {
    a.push(['min', n, z, vacMapa.minZoom(n, z)]); b.push(['min', n, z, CADMAPA.minZoom(n, z)]);
    for (const k of ZOOMS) { a.push(['vis', n, k, z, vacMapa.visivel(n, k, z)]); b.push(['vis', n, k, z, CADMAPA.visivel(n, k, z)]); }
  }
  assert.deepEqual(b, a);
  assert.equal(CADMAPA.visivel(2, 1.49, 6), false); assert.equal(CADMAPA.visivel(2, 1.5, 6), true); assert.equal(CADMAPA.visivel(3, 3, 6), true);
});

test('vertices, caixa, enquadrar e dentro: mesmos contornos (quadrado, triângulo, degenerado, vazio)', () => {
  const {vacMapa, CADMAPA} = apis();
  for (const [nome, pol] of Object.entries(CONTORNOS)) {
    assert.deepEqual(j(CADMAPA.vertices(pol)), j(vacMapa.vertices(pol)), nome + ': vertices');
    assert.deepEqual(j(CADMAPA.caixa(pol)), j(vacMapa.caixa(pol)), nome + ': caixa');
    for (const z of ZMAXES) assert.deepEqual(j(CADMAPA.enquadrar(CADMAPA.caixa(pol), z)), j(vacMapa.enquadrar(vacMapa.caixa(pol), z)), nome + ': enquadrar zMax ' + z);
    for (const [x, y] of PONTOS) assert.equal(CADMAPA.dentro(x, y, pol), vacMapa.dentro(x, y, pol), nome + ': dentro ' + x + ',' + y);
  }
  assert.deepEqual(j(CADMAPA.enquadrar({x0: 40, y0: 40, x1: 60, y1: 60}, 6)), {z: 100 / 24, x: 50, y: 50});
  assert.deepEqual(j(CADMAPA.enquadrar({x0: 50, y0: 50, x1: 50, y1: 50}, 6)), {z: 6, x: 50, y: 50}, 'contorno degenerado aproxima até o máximo do celular');
  assert.equal(CADMAPA.enquadrar(null, 6), null);
});

test('as funções não dependem de this (como no vacMapa)', () => {
  const {CADMAPA} = apis(), {minZoom, visivel, caixa, enquadrar, dentro} = CADMAPA;
  assert.equal(minZoom(2, 6), 1.5); assert.equal(visivel(3, 3, 6), true);
  assert.deepEqual(j(caixa(CONTORNOS.quadrado)), {x0: 40, y0: 40, x1: 60, y1: 60});
  assert.equal(enquadrar(null, 6), null); assert.equal(dentro(50, 50, CONTORNOS.quadrado), true);
});
