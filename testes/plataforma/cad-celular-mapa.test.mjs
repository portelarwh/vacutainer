// Árvore de equipamentos · Entrega 5a · Task 5 (23/12/2026): o mapa do Cadastro no celular usa CADMAPA, uma cópia mínima do vacMapa
// (comum/bases), que não vai ao celular. Este teste extrai os dois do HTML único e roda os dois sobre a mesma tabela: a cópia não pode divergir.
// Nível 4 ou mais: o menor entre 500 % e o zoom máximo do celular (6).
// Fix round 1: confere também o foco ("Ver no mapa") e o toque no contorno: enquadrarPonto/nivelFilhos/focar da Linha 360° (motor/linha), rodados
// com stubs, contra cadEnquadra/nivelFilhos/cadArv do celular, com as mesmas entradas (o cadastro para a plataforma, o pacote para o celular).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
const bases = html.text('comum/bases');
const MAPA_SRC = bases.match(/const vacMapa = Object\.freeze\(\{[\s\S]*?\n}\);\n/), ARV_SRC = bases.match(/function vacArvore\([\s\S]*?\n}\n/);
/* a parte pura do mapa do celular fica entre os marcadores (não depende do desenho do bloco) */
function celular() {
  const cad = html.text('celular/cadastro'), i = cad.indexOf('/*cad-mapa-puro:inicio*/'), k = cad.indexOf('/*cad-mapa-puro:fim*/');
  assert.ok(i >= 0 && k > i, 'parte pura do mapa (marcadores cad-mapa-puro) ausente de celular/cadastro');
  return vm.runInNewContext(cad.slice(i, k) + ';({CADMAPA, ZMAX, cadArv, nivelFilhos, cadEnquadra})', {});
}
function apis() {
  assert.ok(MAPA_SRC, 'vacMapa ausente de comum/bases');
  const c = celular();
  return {vacMapa: vm.runInNewContext(MAPA_SRC[0] + ';vacMapa', {}), CADMAPA: c.CADMAPA, ZMAX: c.ZMAX};
}
/* Linha 360°: as funções de verdade do motor/linha, com stubs para o cadastro (eqs, arvEq, pontos, eqDoPonto, P) e o estado (App, zMax) */
function plataforma(equip, pts, id, zoom = 1) {
  const lin = html.text('motor/linha'), pega = re => { const m = lin.match(re); assert.ok(m, 'motor/linha sem ' + re); return m[0]; };
  const src = [pega(/function focar\(x,y,z\)\{[^\n]*\n/), pega(/const nivelDoPonto=[^\n]*\n/), pega(/function nivelFilhos\(p\)\{[\s\S]*?:0\}\n/), pega(/function enquadrarPonto\(id\)\{[\s\S]*?\)\)\)\}\n/)].join('');
  const ctx = {App: {zoom, fluxo: ''}, zMax: () => 6, render() {}, P: x => pts.find(p => p.id === x), eqDoPonto: p => ({lista: p.equipamentos || []}), eqs: () => equip, pontos: () => pts};
  vm.runInNewContext(MAPA_SRC[0] + ARV_SRC[0] + ';const arvEq=()=>vacArvore(eqs());' + src + ';enquadrarPonto(' + JSON.stringify(id) + ')', ctx);
  return {z: ctx.App.zoom, x: ctx.App.centro[0], y: ctx.App.centro[1]};
}
/* o pacote linha-mapa que o celular recebe, montado como o MapaEnv.pacote (niv = nivelPonto; aqui todos ativos, então p é o pai; x e sug: cad-celular-onde.test.mjs) */
function pacote(equip, pts) {
  const vacMapa = vm.runInNewContext(MAPA_SRC[0] + ';vacMapa', {}), arv = vm.runInNewContext(ARV_SRC[0] + ';vacArvore', {})(equip), tem = new Set(equip.map(e => e.codigo));
  return {arv: equip.map(e => ({c: e.codigo, n: e.nome, ...(arv.pai(e.codigo) && tem.has(arv.pai(e.codigo)) ? {p: arv.pai(e.codigo)} : {})})),
    pontos: pts.map(p => ({id: p.id, n: p.id, nome: '', x: p.x, y: p.y, eqs: p.equipamentos, niv: vacMapa.nivelPonto(p.equipamentos, arv), ...(vacMapa.vertices(p.pol).length >= 3 ? {pol: p.pol} : {})}))};   /* pol só com 3 ou mais vértices, como o MapaEnv.pacote (lerVertices) */
}
const eq = (codigo, pai) => ({codigo, nome: 'Fictício ' + codigo, ativo: true, ...(pai ? {pai} : {})});
/* os mapas dos testes de navegador: K1–K8 (5 pontos) e K9 (filhos de nível 3 e 4 sob contornos grandes) */
const CASOS = {
  k: {equip: [eq('EQ01'), eq('EQ02', 'EQ01'), eq('EQ03', 'EQ02'), eq('EQ04', 'EQ02'), eq('EQ05', 'EQ01'), eq('EQ10'), eq('EQ11', 'EQ10'), eq('EQ12')],
    pts: [{id: '9', x: 20, y: 30, equipamentos: ['EQ01'], pol: '5,10 45,10 45,60 5,60'}, {id: '8', x: 30, y: 40, equipamentos: ['EQ02'], pol: '25,35 40,35 40,48 25,48'},
      {id: '7', x: 35, y: 45, equipamentos: ['EQ03', 'XX9']}, {id: '5', x: 38, y: 38, equipamentos: ['EQ04']}, {id: '6', x: 75, y: 50, equipamentos: ['EQ10'], pol: '60,30 95,30 95,80 60,80'}]},
  k9: {equip: [eq('EQ01'), eq('EQ02', 'EQ01'), eq('EQ03', 'EQ02'), eq('EQ04', 'EQ03'), eq('EQ06', 'EQ02'), eq('EQ07', 'EQ06'), eq('EQ08', 'EQ03')],
    pts: [{id: '1', x: 7, y: 14, equipamentos: ['EQ01'], pol: '5,10 45,10 45,60 5,60'}, {id: '2', x: 32, y: 42, equipamentos: ['EQ03'], pol: '30,40 70,40 70,90 30,90'},
      {id: '3', x: 66, y: 86, equipamentos: ['EQ04']}]},
  sujo: {equip: [eq('A'), eq('B', 'A'), eq('C', 'B')],
    pts: [{id: 'a', x: 50, y: 50, equipamentos: ['A'], pol: '50,50 50,50 50,50'}, {id: 'b', x: 10, y: 90, equipamentos: ['B'], pol: '1,1 2,2'}, {id: 'c', x: 0, y: 0, equipamentos: ['C', 'A']}, {id: 'v', x: 99, y: 1, equipamentos: []}]}};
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

test('foco e contorno: zoom e centro iguais aos da Linha 360° (enquadrarPonto, a partir de k = 1 e de outros zooms)', () => {
  const c = celular();
  for (const [nome, {equip, pts}] of Object.entries(CASOS)) {
    const P = pacote(equip, pts), arv = c.cadArv(P), vm3 = vm.runInNewContext(MAPA_SRC[0] + ';vacMapa', {});
    /* contorno com menos de 3 vértices não vai no pacote: a paridade é com a Linha 360° sem esse contorno (o que o celular de fato recebe) */
    const enviados = pts.map(p => vm3.vertices(p.pol).length >= 3 ? p : (({pol, ...r}) => r)(p));
    for (const p of pts) for (const k of [1, 2, 5.5]) {
      const cel = c.cadEnquadra(P.pontos.find(q => q.id === p.id), k, P.pontos, arv);
      assert.deepEqual(j(cel), plataforma(equip, enviados, p.id, k), nome + ' ponto ' + p.id + ' de k ' + k);
    }
  }
  /* N2 (Task 6): o sujo 'b' tem contorno de 2 vértices. O pacote não leva o pol, e o celular enquadra o pino; a Linha 360° enquadra a caixa
     desses 2 vértices, que ela também não desenha (contornoHtml pede 3). Diferença só em dado sujo, registrada aqui para não passar calada. */
  const S = pacote(CASOS.sujo.equip, CASOS.sujo.pts), sb = S.pontos.find(q => q.id === 'b');
  assert.equal('pol' in sb, false, 'contorno de 2 vértices não vai no pacote');
  assert.deepEqual(j(c.cadEnquadra(sb, 1, S.pontos, c.cadArv(S))), {z: 3, x: 10, y: 90}, 'celular: enquadra o pino');
  assert.deepEqual(plataforma(CASOS.sujo.equip, CASOS.sujo.pts, 'b', 1), {z: 6, x: 1.5, y: 1.5}, 'Linha 360°: enquadra a caixa dos 2 vértices. Se enquadrarPonto passar a pedir 3 vértices (lerVertices(...).length>=3), troque esta linha por paridade: o esperado vira {z: 3, x: 10, y: 90}');
  const P = pacote(CASOS.k9.equip, CASOS.k9.pts), arv = c.cadArv(P), z = id => c.cadEnquadra(P.pontos.find(q => q.id === id), 1, P.pontos, arv).z;
  assert.equal(z('1'), 3, 'área (nível 1) com filhos de nível 3 com pino: aproxima até o nível 3');
  assert.equal(z('2'), 5, 'nível 3 com filho de nível 4 com pino: aproxima até o nível 4 (500 %)');
  assert.equal(c.nivelFilhos(P.pontos[0], P.pontos, arv), 3); assert.equal(c.nivelFilhos(P.pontos[2], P.pontos, arv), 0);
  const K = pacote(CASOS.k.equip, CASOS.k.pts), ak = c.cadArv(K);
  assert.equal(c.cadEnquadra(K.pontos[0], 1, K.pontos, ak).z, 1.67, 'contorno do EQ01 (K3): max(1, 1,67, minZoom(2)) = 1,67');
  assert.equal(c.cadEnquadra(K.pontos[2], 1, K.pontos, ak).z, 5, 'EQ03 (nível 3, sem contorno, sem filhos): minZoom(4) = 5');
  assert.equal(c.nivelFilhos(K.pontos[0], K.pontos, null), 0, 'sem árvore: aproximar não mostra nada novo');
});
