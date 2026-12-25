// Juntar abas no celular (Operação e Manutenção): ID repetido e registro sem ID não somem nem ficam em dobro (JUNTAR-ID-REPETIDO, JUNTAR-SEM-ID, 25/12/2026).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const H = createRequire(import.meta.url)('../../scripts/html.cjs').current();
const trecho = (bloco, a, b) => { const t = H.text(bloco), i = t.indexOf(a), j = t.indexOf(b, i); assert.ok(i >= 0 && j > i, bloco + ': ' + a); return t.slice(i, j); };
const op = new Function("const ehObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);" + trecho('celular/meu-turno', 'const estavel=', 'const semEnvio') + ';return (b,l,o,p,c)=>juntar3(b,l,o,p,c,[])')();
const man = new Function(trecho('celular/manutencao', 'const ehObjM=', 'const BASEM=') + ';return juntar3M')();
const R = (id, dono, x = {}) => ({ ...(id == null ? {} : { id }), operadorId: dono, tecId: dono, obs: '', ...x }), lim = x => [x.id || '-', x.operadorId, x.n || '', x.obs, x.cat || ''].join('.');
const junta = (f, b, l, o, lado = 'l') => { const c = []; return { r: f(b, l, o, lado, c).map(lim).sort(), conf: c.length }; };
for (const [nome, f] of [['Operação', op], ['Manutenção', man]]) {
  const e = (b, l, o, r, conf = 0) => assert.deepEqual(junta(f, b, l, o), { r: [...r].sort(), conf });
  test(nome + ': ID repetido de donos diferentes', () => {
    const b = [R('t1', 'A'), R('t1', 'B'), R('t3', 'A')];
    e(b, [b[0], b[1], R('t3', 'A', { obs: 'l' })], [b[0], b[1], R('t3', 'A', { cat: 'o' })], ['t1.A...', 't1.B...', 't3.A..l.o']);
    e(b, [R('t1', 'A', { obs: 'l' }), b[1], b[2]], [b[0], R('t1', 'B', { obs: 'o' }), b[2]], ['t1.A..l.', 't1.B..o.', 't3.A...']);
    e([], [R('t1', 'A', { obs: 'l' })], [R('t1', 'B', { obs: 'o' }), R('t1', 'C')], ['t1.A..l.', 't1.B..o.', 't1.C...']);
    e(b, [b[0], b[2]], [R('t1', 'A', { obs: 'o' }), b[1], b[2]], ['t1.A..o.', 't3.A...']);
  });
  test(nome + ': ID repetido do mesmo dono casa pelo conteúdo; mudado nas duas, pergunta', () => {
    const p = x => R('t1', 'A', { n: 1, ...x }), q = x => R('t1', 'A', { n: 2, ...x });
    e([p(), q()], [p({ obs: 'l' }), q()], [p(), q({ obs: 'o' })], ['t1.A.1.l.', 't1.A.2.o.']);
    assert.equal(junta(f, [p(), q()], [p({ obs: 'l' }), q()], [p({ obs: 'o' }), q()]).conf, 1); assert.deepEqual(junta(f, [p(), q()], [p({ obs: 'l' }), q()], [p({ obs: 'o' }), q()], 'o').r, ['t1.A.1.o.', 't1.A.2..']);
  });
  test(nome + ': sem base, o registro idêntico nas duas entra uma vez só; diferente com o mesmo ID fica', () => {
    const X = R('t1', 'A', { n: 1 }), X2 = R('t1', 'A', { n: 2 }), X3 = R('t1', 'A', { n: 3 });
    e([], [X], [X, X2], ['t1.A.1..', 't1.A.2..']); e(undefined, [X, X2], [X], ['t1.A.1..', 't1.A.2..']); e([], [X2, X3], [X, X2], ['t1.A.1..', 't1.A.2..', 't1.A.3..']); e([R('t9', 'A')], [R('t9', 'A'), X], [R('t9', 'A'), X, X2], ['t9.A...', 't1.A.1..', 't1.A.2..']);
  });
  test(nome + ': sem repetição, o de sempre', () => {
    const b = [R('t1', 'A'), R('t2', 'A')]; e(b, [R('t1', 'B'), b[1]], [R('t1', 'A', { obs: 'o' }), b[1], R('t3', 'A')], ['t1.B..o.', 't2.A...', 't3.A...']);
  });
}
test('Manutenção: registros sem ID, sozinhos ou no meio dos que têm', () => {
  const e = (b, l, o, r) => assert.deepEqual(junta(man, b, l, o), { r: [...r].sort(), conf: 0 });
  e([], [R(null, 'A', { obs: 'l' })], [R(null, 'A', { obs: 'o' })], ['-.A..l.', '-.A..o.']);
  e([R('t1', 'A'), R(null, 'A', { n: 1 })], [R('t1', 'A', { obs: 'l' }), R(null, 'A', { n: 1 }), R(null, 'A', { obs: 'l2' })], [R('t1', 'A'), R(null, 'A', { n: 1, obs: 'o' }), R('t9', 'A', { obs: 'o' })], ['t1.A..l.', 't9.A..o.', '-.A.1.o.', '-.A..l2.']);
});
