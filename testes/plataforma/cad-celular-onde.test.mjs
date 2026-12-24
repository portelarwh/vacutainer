// Árvore de equipamentos · Entrega 5a · devolução 1 do juiz (24/12/2026): "onde está" do Cadastro no celular igual ao da Linha 360°.
// Roda o MapaEnv.pacote, o ondeEq e o ondeTxt de verdade do motor/linha (stubs só para o cadastro e os pontos), passa o pacote pelo mapaLimpo
// de verdade do celular/linha e compara com cadArv/cadIdx/cadLocal/cadOndeTxt do celular/cadastro (parte pura entre os marcadores cad-mapa-puro).
//  P2 filho de desativado: p = ancestral ativo mais próximo; x = o pai gravado não vai no pacote (desativado, ausente ou ciclo):
//     1 o celular avisa "O pai não está no cadastro enviado"; 2 a Linha 360° acha o lugar por esse pai, e o celular avisa em vez de herdar.
// Exclusivamente dados fictícios; sem rede.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import helpers from '../../scripts/html.cjs';

const html = helpers.current();
const bases = html.text('comum/bases'), lin = html.text('motor/linha'), cel = html.text('celular/linha'), cad = html.text('celular/cadastro');
const pega = (txt, re, nome) => { const m = txt.match(re); assert.ok(m, nome + ' sem ' + re); return m[0]; };
const j = v => JSON.parse(JSON.stringify(v));
const BASES = [/const vacMapa = Object\.freeze\(\{[\s\S]*?\n}\);\n/, /function vacArvore\([\s\S]*?\n}\n/, /function vacApelidos\(e\)\{[^\n]*\n/].map(re => pega(bases, re, 'comum/bases')).join('');
/* Linha 360°: pacote, onde está e texto, as funções do motor/linha */
const LINHA360 = [/^const norm=[^\n]*\n/m, /^const numeroPonto=[^\n]*\n/m, /^const lerVertices=[^\n]*\n/m, /^function eqsTodos\(\)\{[^\n]*\n/m, /^const eqs=\(\)=>[^\n]*\n/m,
  /^let arvCache=null,nomeCache=null;[^\n]*\n/m, /^const arvEq=[^\n]*\n/m, /^const eqNome=[^\n]*\n/m, /^function eqDoPonto\(p\)\{[\s\S]*?\n(?=function mapaEq)/m, /^const pontoDoEq=[^\n]*\n/m,
  /^function localDoEq\([\s\S]*?\n(?=const semLocal)/m, /^const semLocal=[^\n]*\n/m, /^function sugestoes\(\)\{[^\n]*\n/m, /^function ondeEq\([^\n]*\n/m, /^const ondeTxt=[^\n]*\n/m,
  /^const nivelDoPonto=[^\n]*\n/m, /^const MapaEnv=\{[\s\S]*?\n\};\n/m].map(re => pega(lin, re, 'motor/linha')).join('');
function plataforma(equip, pts) {
  const ctx = {cad: {equipamentos: equip}, pts};
  vm.runInNewContext(BASES + 'const vacCad=()=>cad,pontos=()=>pts,P=id=>pts.find(p=>p.id===id),Planta={w:1000,h:500},Store={data:{}},CadProp={naFila:()=>false};' + LINHA360
    + ';globalThis.R={pacote:MapaEnv.pacote(),onde:Object.fromEntries(eqs().filter(e=>e.tipo!=="linha"&&e.codigo!=="LINHA").map(e=>[e.codigo,ondeTxt(ondeEq(e.codigo))]))}', ctx);
  return j(ctx.R);
}
/* celular: o mapaLimpo do lançador e a parte pura do Cadastro */
const LIMPA = pega(cel, /function mapaLimpo\(o\)\{[\s\S]*?\n(?=\/\* contorno do ponto)/, 'celular/linha') + pega(cel, /function mapaPol\(t\)\{[^\n]*\n[^\n]*\n/, 'celular/linha');
const mapaLimpo = o => j(vm.runInNewContext(LIMPA + ';mapaLimpo(o)', {o}));
function celular() {
  const i = cad.indexOf('/*cad-mapa-puro:inicio*/'), k = cad.indexOf('/*cad-mapa-puro:fim*/');
  assert.ok(i >= 0 && k > i, 'parte pura (marcadores cad-mapa-puro) ausente de celular/cadastro');
  return vm.runInNewContext(cad.slice(i, k) + ';({cadArv, cadIdx: typeof cadIdx === "function" ? cadIdx : null, cadLocal: typeof cadLocal === "function" ? cadLocal : null, cadOndeTxt: typeof cadOndeTxt === "function" ? cadOndeTxt : null})', {});
}
/* o que o celular mostra para cada código da árvore enviada */
function noCelular(m) {
  const c = celular();
  assert.ok(c.cadIdx && c.cadLocal && c.cadOndeTxt, 'celular/cadastro sem cadIdx, cadLocal e cadOndeTxt na parte pura');
  const arv = c.cadArv(m), idx = c.cadIdx(m), R = {};
  for (const cod of arv.ordem()) { const o = c.cadLocal(cod, arv, idx); R[cod] = {txt: c.cadOndeTxt(o, arv), semPai: !!o.semPai, pai: arv.pai(cod), aviso: arv.aviso(cod)}; }
  return R;
}
const eq = (codigo, pai, ativo = true, extra = {}) => ({codigo, nome: 'Fictício ' + codigo, tipo: 'equipamento', ativo, ...(pai ? {pai} : {}), ...extra});
const pt = (id, equipamentos, extra = {}) => ({id, numero: id, nome: 'Ponto fictício ' + id, x: 10 * +id, y: 20, ...(equipamentos ? {equipamentos} : {}), ...extra});

/* P2 · TL (ponto 1) > ZI1 desativado > ZI2 > ZI3: a Linha 360° diz "dentro de Tray Loader". Os outros ramos: só o desativado tem ponto (ZJ, ZL, ZN),
   desativado sem ponto e sem ancestral ativo (ZK), pai que não existe (ZM), ciclo (ZC) e filho da linha (ZP, raiz sem aviso, como antes) */
const P2 = {
  equip: [eq('TL', null, true, {nome: 'Tray Loader fictício'}), eq('ZI1', 'TL', false), eq('ZI2', 'ZI1'), eq('ZI3', 'ZI2'),
    eq('TB'), eq('ZJ1', 'TB', false), eq('ZJ2', 'ZJ1'), eq('ZJ3', 'ZJ2'),
    eq('ZK1', null, false), eq('ZK2', 'ZK1'), eq('ZL1', null, false), eq('ZL2', 'ZL1'),
    eq('ZM2', 'NAO-EXISTE'), eq('ZC1', 'ZC2'), eq('ZC2', 'ZC1'), eq('ZP', 'LINHA'), {codigo: 'LINHA', nome: 'Linha fictícia', tipo: 'linha', ativo: true},
    eq('TA'), eq('ZN1', 'TA', false), eq('ZN2', 'ZN1')],
  pts: [pt('1', ['TL']), pt('2', ['ZJ1']), pt('3', ['ZL1']), pt('4', ['TA']), pt('5', ['ZN1'])]};

test('P2 pacote: p é o ancestral ativo mais próximo; x marca o pai que não foi (v continua 1)', () => {
  const {pacote: A} = plataforma(P2.equip, P2.pts), no = c => A.arv.find(e => e.c === c);
  assert.equal(A.v, 1); assert.equal('aprovadas' in A, false, 'sem proposta aprovada (Entrega 5b), sem a chave');
  assert.deepEqual(no('ZI2'), {c: 'ZI2', n: 'Fictício ZI2', p: 'TL'}, 'pai desativado: o avô ativo; o lugar (dentro de TL) é o mesmo, sem aviso');
  assert.deepEqual(no('ZI3'), {c: 'ZI3', n: 'Fictício ZI3', p: 'ZI2'});
  assert.deepEqual(no('ZJ2'), {c: 'ZJ2', n: 'Fictício ZJ2', p: 'TB', x: 2}, 'só o desativado tem ponto: x 2');
  assert.deepEqual(no('ZJ3'), {c: 'ZJ3', n: 'Fictício ZJ3', p: 'ZJ2'});
  assert.deepEqual(no('ZK2'), {c: 'ZK2', n: 'Fictício ZK2', x: 1}, 'sem ancestral ativo: x 1, na raiz');
  assert.deepEqual(no('ZL2'), {c: 'ZL2', n: 'Fictício ZL2', x: 2});
  assert.deepEqual(no('ZM2'), {c: 'ZM2', n: 'Fictício ZM2', x: 1}, 'pai que não existe');
  assert.deepEqual([no('ZC1'), no('ZC2')], [{c: 'ZC1', n: 'Fictício ZC1', x: 1}, {c: 'ZC2', n: 'Fictício ZC2', x: 1}], 'ciclo');
  assert.deepEqual(no('ZP'), {c: 'ZP', n: 'Fictício ZP'}, 'filho da linha: raiz, sem aviso (como antes)');
  assert.deepEqual(no('ZN2'), {c: 'ZN2', n: 'Fictício ZN2', p: 'TA', x: 2}, 'o desativado com ponto está mais perto que o avô com ponto');
  assert.equal(no('ZI1'), undefined, 'o desativado continua fora');
});

test('P2 mapaLimpo guarda x só quando é 1 ou 2', () => {
  const m = mapaLimpo({a: 'linha-mapa', v: 1, id: 'x1', geradoEm: '2026-12-24T10:00:00Z', vb: [1000, 500], pontos: [{id: '1', n: '1', x: 1, y: 1, eqs: []}],
    arv: [{c: 'A', x: 1}, {c: 'B', x: 2, p: 'A'}, {c: 'C', x: 3}, {c: 'D', x: '2'}, {c: 'E', x: true}, {c: 'F'}]});
  assert.deepEqual(m.arv, [{c: 'A', n: '', x: 1}, {c: 'B', n: '', p: 'A', x: 2}, {c: 'C', n: ''}, {c: 'D', n: ''}, {c: 'E', n: ''}, {c: 'F', n: ''}]);
});

test('P2 celular: o mesmo onde está da Linha 360°; quando o lugar vem do pai que não foi, avisa em vez de herdar', () => {
  const {pacote, onde} = plataforma(P2.equip, P2.pts), R = noCelular(mapaLimpo(pacote));
  assert.equal(onde.ZI2, 'dentro de Tray Loader fictício', 'Linha 360°');
  assert.deepEqual(R.ZI2, {txt: 'dentro de Tray Loader fictício', semPai: false, pai: 'TL', aviso: null}, 'celular: igual, sem aviso');
  assert.equal(R.ZI3.txt, 'dentro de Tray Loader fictício');
  const AVISO = 'O pai não está no cadastro enviado.', RAIZ = AVISO + ' Aparece na raiz.';
  assert.deepEqual(R.ZJ2, {txt: 'sem local', semPai: true, pai: 'TB', aviso: AVISO}, 'só o desativado tem ponto: aviso, sem herdar o TB');
  assert.deepEqual(R.ZJ3, {txt: 'sem local', semPai: true, pai: 'ZJ2', aviso: null}, 'o neto também não herda');
  for (const c of ['ZK2', 'ZM2', 'ZC1', 'ZC2']) assert.deepEqual(R[c], {txt: 'sem local', semPai: true, pai: null, aviso: RAIZ}, c);
  assert.deepEqual(R.ZL2, {txt: 'sem local', semPai: true, pai: null, aviso: RAIZ});
  assert.deepEqual(R.ZN2, {txt: 'sem local', semPai: true, pai: 'TA', aviso: AVISO}, 'não mostra o ponto do TA, que não é o da Linha 360°');
  assert.deepEqual(R.ZP, {txt: 'sem local', semPai: false, pai: null, aviso: null});
  /* paridade geral: texto igual, menos onde a Linha 360° acha o lugar por um código que não foi (o celular diz sem local e avisa) */
  const fora = new Set(P2.equip.filter(e => e.ativo === false).map(e => e.codigo));
  for (const [c, t] of Object.entries(onde)) {
    if (R[c].semPai && t.startsWith('dentro de ') && fora.has(t.slice(10))) continue;
    assert.equal(R[c].txt, t, c + ': igual à Linha 360°');
  }
});

/* P3-1 · vínculo sugerido: SG2 é sugerido no ponto 3 (pontoLinha360), mas o pai SG1 está gravado no ponto 1: a Linha 360° diz "dentro de SG1";
   SG3 só tem a sugestão: "Ponto 3 · sugerido"; SG4 não tem nada */
const P31 = {
  equip: [eq('SG1', null, true, {nome: 'Seladora fictícia'}), eq('SG2', 'SG1', true, {pontoLinha360: '3'}), eq('SG3', null, true, {pontoLinha360: '3'}), eq('SG4')],
  pts: [pt('1', ['SG1']), pt('3')]};

test('P3-1 pacote e mapaLimpo: o ponto só com sugestão leva sug 1', () => {
  const {pacote: A} = plataforma(P31.equip, P31.pts), p = id => A.pontos.find(q => q.id === id);
  assert.deepEqual(p('3').eqs, ['SG2', 'SG3']); assert.equal(p('3').sug, 1, 'sugestão: sug 1');
  assert.equal('sug' in p('1'), false, 'vínculo gravado: sem a chave');
  const m = mapaLimpo({...A, pontos: [...A.pontos, {...p('1'), id: '7', sug: true}, {...p('1'), id: '8', sug: '1'}]});
  assert.deepEqual(m.pontos.map(q => q.sug), [undefined, 1, undefined, undefined], 'mapaLimpo: só sug 1');
});

test('P3-1 celular: dentro do pai gravado e o sugerido marcado como sugerido, como na Linha 360°', () => {
  const {pacote, onde} = plataforma(P31.equip, P31.pts), R = noCelular(mapaLimpo(pacote));
  assert.deepEqual(onde, {SG1: 'Ponto 1', SG2: 'dentro de Seladora fictícia', SG3: 'Ponto 3 · sugerido', SG4: 'sem local'}, 'Linha 360°');
  assert.deepEqual(Object.fromEntries(Object.entries(R).map(([c, r]) => [c, r.txt])), onde, 'celular igual');
});

/* P3-2 · mais de 30 equipamentos num ponto: do 31º em diante o celular dizia "sem local". O mapaLimpo não corta a localização; a tela é que mostra 30 */
test('P3-2 ponto com 35 equipamentos: todos no ponto, como na Linha 360°', () => {
  const Q = Array.from({length: 35}, (_, i) => 'Q' + String(i + 1).padStart(2, '0'));
  const {pacote, onde} = plataforma([...Q.map(c => eq(c)), eq('Q99', 'Q35')], [pt('4', Q)]), m = mapaLimpo(pacote), R = noCelular(m);
  assert.equal(m.pontos[0].eqs.length, 35, 'mapaLimpo guarda os 35');
  assert.equal(onde.Q35, 'Ponto 4'); assert.equal(onde.Q99, 'dentro de Fictício Q35');
  assert.deepEqual(Object.fromEntries(Object.entries(R).map(([c, r]) => [c, r.txt])), onde, 'celular igual, inclusive o 31º em diante e o filho dele');
});
