// EQ-ARV-06 · regra pura da análise por área (vacArea, comum/bases). Dados fictícios.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current(), src = html.text('comum/bases');
function api() {
  const a = src.match(/function vacArvore\([\s\S]*?\n}\n/), b = src.match(/const vacArea = [\s\S]*?\n}\);\n/);
  assert.ok(a && b, 'vacArvore ou vacArea ausente de comum/bases');
  return vm.runInNewContext(a[0] + b[0] + ';vacArea', {});
}
const j = x => JSON.parse(JSON.stringify(x)), A = api();
const L = [{codigo: 'EQ10', nome: 'Trayloader'}, {codigo: 'EQ31', nome: 'Elevador', pai: 'EQ10'}, {codigo: 'EQ40', nome: 'Motor', pai: 'EQ31'},
  {codigo: 'EQ32', nome: 'Talha', pai: 'EQ10'}, {codigo: 'EQ20', nome: 'Lavadora'}, {codigo: 'LINHA', tipo: 'linha'}];
const ev = (equipamento, minutos, codigo = 'FME', ocorrencias) => ({equipamento, minutos, codigo, ocorrencias});

test('área é só quem tem filhos; a lista segue a árvore', () => {
  const a = A.de(L);
  assert.deepEqual(j(a.lista.map(x => [x.codigo, x.nivel, x.rotulo])), [['EQ10', 1, 'Trayloader'], ['EQ31', 2, 'Trayloader › Elevador']]);
  assert.deepEqual(j([...a.codigos('EQ10')].sort()), ['EQ10', 'EQ31', 'EQ32', 'EQ40']);
  assert.equal(a.ehArea('EQ20'), false);
  assert.deepEqual(j([...a.codigos('EQ20')]), ['EQ20']);
});

test('subsistema = filho direto que contém o apontado; o pai é a própria máquina; fora da área = null', () => {
  const a = A.de(L);
  assert.equal(a.sub('EQ10', 'EQ40'), 'EQ31');
  assert.equal(a.sub('EQ10', 'EQ10'), 'EQ10');
  assert.equal(a.sub('EQ31', 'EQ40'), 'EQ40');
  assert.equal(a.sub('EQ10', 'EQ20'), null);
  assert.equal(a.sub('EQ10', 'NAOEXISTE'), null);
  assert.equal(a.nomeSub('EQ10', 'EQ10'), 'Trayloader (própria)');
  assert.equal(a.nomeSub('EQ10', 'EQ31'), 'Elevador');
});

test('paradas da área: pai e descendentes, por subsistema e por motivo', () => {
  const r = A.de(L).paradas([ev('EQ10', 5), ev('EQ40', 7, 'SNS', 2), ev('EQ31', 1), ev('EQ32', 4, 'SNS'), ev('EQ20', 99), ev('LINHA', 50)], 'EQ10');
  assert.deepEqual([r.min, r.n], [17, 5]);
  assert.deepEqual(j(r.porSubsistema), [{cod: 'EQ31', min: 8, n: 3}, {cod: 'EQ10', min: 5, n: 1}, {cod: 'EQ32', min: 4, n: 1}]);
  assert.deepEqual(j(r.porMotivo), [{cod: 'SNS', min: 11, n: 3}, {cod: 'FME', min: 6, n: 2}]);
});

test('ausência nunca vira zero: sem a lista, null; parada sem minutos não soma e é contada', () => {
  const a = A.de(L);
  assert.equal(a.paradas(null, 'EQ10'), null);
  assert.equal(a.paradas(undefined, 'EQ10'), null);
  assert.deepEqual(j(a.paradas([], 'EQ10')), {min: 0, n: 0, semMin: 0, porSubsistema: [], porMotivo: []});
  const r = a.paradas([ev('EQ10', null), ev('EQ31', 3)], 'EQ10');
  assert.deepEqual([r.min, r.n, r.semMin], [3, 2, 1]);
  assert.equal(r.porSubsistema.find(x => x.cod === 'EQ10').min, null);
  assert.equal(a.paradas([ev('EQ10', undefined)], 'EQ10').min, null);
});

test('principal: só quem não tem pai; código fora do cadastro continua comparado', () => {
  const a = A.de(L);
  assert.deepEqual(['EQ10', 'EQ20', 'EQ31', 'EQ40', 'NAOEXISTE'].map(a.principal), [true, true, false, false, true]);
});

test('árvore vazia: nenhuma área e todos principais', () => {
  for (const X of [undefined, null, [], [{codigo: 'EQ1'}, {codigo: 'EQ2', pai: ''}, {codigo: 'EQ3', pai: null}]]) {
    const a = A.de(X);
    assert.equal(a.lista.length, 0);
    assert.ok(['EQ1', 'EQ2', 'EQ3'].every(a.principal));
  }
});

test('ciclo, pai ausente e pai desativado não travam: o item é principal', () => {
  const a = A.de([{codigo: 'A', pai: 'B'}, {codigo: 'B', pai: 'A'}, {codigo: 'C', pai: 'C'}, {codigo: 'D', pai: 'X9'}, {codigo: 'E', ativo: false}, {codigo: 'F', pai: 'E'},
    {codigo: 'LINHA', tipo: 'linha'}, {codigo: 'G', pai: 'LINHA'}, {codigo: 'H'}, {codigo: 'I', pai: 'H', ativo: false}, {codigo: 'J', pai: 'I'}]);
  for (const c of 'ABCDFGHJ') assert.equal(a.principal(c), true, c);
  assert.deepEqual(j(a.lista.map(x => x.codigo)), ['H'], 'pai desativado não forma área; filho desativado continua na área (histórico)');
  assert.deepEqual(j([...a.codigos('H')]), ['H', 'I']);
});

test('a mesma lista usa a mesma leitura; lista nova, leitura nova', () => {
  assert.equal(A.de(L), A.de(L));
  assert.notEqual(A.de(L), A.de(L.slice()));
});

/* conferência independente: sobe pelo campo pai, sem vacArvore, em 60 cadastros sorteados com 3 níveis */
test('60 cenários sorteados de 3 níveis batem com a conta feita à parte', () => {
  let s = 20261225;
  const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 2147483648 * n));
  let areasVistas = 0, n3 = 0;
  for (let k = 0; k < 60; k++) {
    const E = [];
    for (let r = 0; r < 3 + rnd(4); r++) {
      const p = 'R' + r; E.push({codigo: p, nome: p});
      for (let f = 0; f < rnd(4); f++) { const c = p + 'F' + f; E.push({codigo: c, nome: c, pai: p}); for (let g = 0; g < rnd(3); g++) { E.push({codigo: c + 'N' + g, nome: c + 'N' + g, pai: c}); n3++; } }
    }
    E.sort(() => rnd(2) ? 1 : -1);
    const V = Array.from({length: 40 + rnd(80)}, () => ev(rnd(12) ? E[rnd(E.length)].codigo : 'LINHA', rnd(90), 'C' + rnd(6), 1 + rnd(3)));
    const a = A.de(E), pai = Object.fromEntries(E.map(e => [e.codigo, e.pai]));
    const comFilho = E.filter(e => E.some(x => x.pai === e.codigo)).map(e => e.codigo).sort();
    assert.deepEqual(j(a.lista.map(x => x.codigo)).sort(), comFilho);
    for (const e of E) assert.equal(a.principal(e.codigo), e.pai === undefined);
    for (const area of comFilho) {
      areasVistas++;
      const S = {}, M = {}; let min = 0, n = 0;
      for (const v of V) {
        let c = v.equipamento, filho = c;
        while (c && c !== area) { filho = c; c = pai[c]; }
        if (c !== area) continue;
        min += v.minutos; n += v.ocorrencias;
        for (const [o, q] of [[S, v.equipamento === area ? area : filho], [M, v.codigo]]) { o[q] = o[q] || {min: 0, n: 0}; o[q].min += v.minutos; o[q].n += v.ocorrencias; }
      }
      const r = a.paradas(V, area), obj = X => Object.fromEntries(j(X).map(x => [x.cod, {min: x.min, n: x.n}]));
      assert.deepEqual([r.min, r.n], [min, n]);
      assert.deepEqual(obj(r.porSubsistema), S);
      assert.deepEqual(obj(r.porMotivo), M);
      for (const X of [r.porSubsistema, r.porMotivo]) assert.ok(X.every((x, i) => !i || X[i - 1].min >= x.min), 'do maior ao menor');
    }
  }
  assert.ok(areasVistas > 100 && n3 > 60, `sorteio pobre: ${areasVistas} áreas, ${n3} de 3º nível`);
});
