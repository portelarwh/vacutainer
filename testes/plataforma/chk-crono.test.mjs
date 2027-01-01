// Entrega 13 · contas do cronômetro do checklist no celular (VAC_CRONO, em celular/checklist-turno). Dados fictícios.
// O tempo sai sempre das horas guardadas: aqui o estado passa por JSON entre um passo e outro, como no celular fechado e aberto de novo.
import test from 'node:test';
import assert from 'node:assert/strict';
import helpers from '../../scripts/html.cjs';

const H = helpers.load(), R = new Function(H.text('celular/turno-regras') + '\nreturn contratoTurno()')();
const bloco = H.text('celular/checklist-turno'), fonte = bloco.slice(0, bloco.indexOf('/* fim CRONO */')), janela = {};
// relógio próprio reprova: a hora entra sempre por parâmetro
new Function('window', 'Date', fonte)(janela, Object.assign(function (x) { if (!arguments.length) throw new Error('new Date()'); return new Date(x); }, { parse: Date.parse, now: () => { throw new Error('Date.now'); } }));
const C = janela.VAC_CRONO, T0 = Date.parse('2026-12-24T01:00:00Z'), S = 1000, M = 60 * S;
const GENTE = ['P1', 'P2'].map(id => ({ id, enviar: false })).concat({ id: 'L1', enviar: true });
const item = (id, x = {}) => ({ id, cat: id.slice(0, 3), o: 'Atividade ' + id, crit: 'c', min: 5, nivel: 1, equip: 'METRO', ...x }), BASE = R.montar({}).baseFora;
const doc = (crono, grupos = { P1: ['MET-01', 'MET-02', 'MET-03'] }, x = {}) => { const ids = ['MET-01', 'MET-02', 'MET-03', 'KAL-01'], donos = Object.entries(grupos), g = ids.map((i, n) => ({ id: 'g' + n, eq: 'METRO', itens: [i], porIds: donos.filter(d => d[1].includes(i)).map(d => d[0]) }));
  const v = R.validarEnvio({ a: 'linha-checklist', v: 1, id: 'chk-crono-1', nome: 'Crono fictício', dia: '2026-12-23', turno: '3', prazo: '2026-12-24T09:00:00Z', modo: 'livre', criadoPorId: 'L1', pessoas: ['P1', 'P2'], baseFora: BASE, lista: ids.map(i => item(i)), cl: [], avulsas: [], grupos: g, crono, ...x }, { agora: new Date(T0).toISOString(), gente: GENTE }); assert.equal(v.ok, true, JSON.stringify(v)); return v.doc; };
let seq = 0;
const SEQ = { por: 'atividade', ordem: 'seq' }, TOT = { por: 'total', ordem: 'seq' }, guarda = c => JSON.parse(JSON.stringify(c));
const responde = (d, c, k, t, v = 'ok', eu = 'P1') => { const med = c.at && c.at.k === k ? C.medida(c.at, t) : null, r = R.aplicar(d, { id: 'ev-' + ++seq, acao: 'responder', porId: eu, aparelho: 'ap-' + eu, seq, em: new Date(t).toISOString(), item: k, v, ...(v === 'nok' ? { obs: 'x', semFoto: 'y' } : {}), ...(med ? { med } : {}) }, { agora: new Date(t).toISOString(), gente: GENTE }); assert.equal(r.resultado.ok, true, JSON.stringify(r.resultado)); return r.doc; };
const vai = (d, c, t, k, eu = 'P1') => { c = guarda(c); C.vai(R, d, eu, c, t, k); return guarda(c); }, segue = (d, c, t, eu = 'P1') => C.segue(R, d, eu, guarda(c), t), pula = (d, c, t) => { c = guarda(c); C.pula(R, d, 'P1', c, t); return c; };
const s = (d, k, eu = 'P1') => ((R.tempos(d).porItem[k] || []).find(x => x.porId === eu) || {}).s;

test('um toque começa; cada resposta leva o tempo dela e a próxima começa na hora em que a anterior acabou', () => {
  let d = doc(SEQ), c = vai(d, C.novo(), T0); assert.equal(c.at.k, 'MET-01'); assert.equal(C.seg(c.at, T0 + 90 * S), 90);
  d = responde(d, c, 'MET-01', T0 + 90 * S); c = segue(d, c, T0 + 100 * S); assert.equal(c.at.k, 'MET-02'); assert.equal(C.seg(c.at, T0 + 100 * S), 10, 'o app fechou 10 s depois do toque e nada se perdeu');
  d = responde(d, c, 'MET-02', T0 + 150 * S); c = segue(d, c, T0 + 150 * S); d = responde(d, c, 'MET-03', T0 + 160 * S); c = segue(d, c, T0 + 160 * S);
  assert.equal(c.at, null, 'acabou o que é meu: para sozinho, não pega o que não é de ninguém'); assert.deepEqual(['MET-01', 'MET-02', 'MET-03'].map(k => s(d, k)), [90, 60, 10]); assert.equal(C.soma(d, 'P1', c, T0 + 9 * M), 160);
});

test('pausa e retomada, com o celular desligado no meio; a resposta dada na pausa não conta a pausa', () => {
  let d = doc(SEQ), c = vai(d, C.novo(), T0); C.pausa(c, T0 + 60 * S, 'Refeição'); c = guarda(c); assert.equal(C.seg(c.at, T0 + 50 * M), 60); C.pausa(c, T0 + 2 * M); assert.equal(c.at.pausas.length, 1, 'pausar duas vezes é uma pausa');
  C.retoma(c, T0 + 31 * M); assert.equal(C.seg(c.at, T0 + 32 * M), 120); const m = C.medida(c.at, T0 + 32 * M); assert.deepEqual([m.s, m.pausas], [120, [{ de: '2026-12-24T01:01:00.000Z', ate: '2026-12-24T01:31:00.000Z', motivo: 'Refeição' }]]);
  C.pausa(c, T0 + 32 * M); d = responde(d, c, 'MET-01', T0 + 40 * M); assert.equal(s(d, 'MET-01'), 120); c = segue(d, c, T0 + 40 * M); assert.equal(c.at.k, 'MET-02'); assert.ok(C.aberta(c.at), 'continua pausado'); assert.equal(C.seg(c.at, T0 + 99 * M), 0);
  C.retoma(c, T0 + 41 * M); for (let i = 0; i < 30; i++) { C.pausa(c, T0 + (42 + 2 * i) * M); C.retoma(c, T0 + (43 + 2 * i) * M); } const z = C.medida(c.at, T0 + 102 * M); assert.equal(z.s, 31 * 60, 'muitas pausas: a conta não muda'); assert.ok(z.pausas.length <= 20); assert.ok(R.lerMedida(z));
});

test('pulada guarda o tempo, vai para o fim e volta; N/A também mede', () => {
  let d = doc(SEQ), c = vai(d, C.novo(), T0); c = pula(d, c, T0 + 30 * S); assert.equal(c.at.k, 'MET-02'); assert.deepEqual(C.fila(R, d, 'P1', c), { F: ['MET-03'], P: ['MET-01'] });
  d = responde(d, c, 'MET-02', T0 + 40 * S, 'na'); c = segue(d, c, T0 + 40 * S); d = responde(d, c, 'MET-03', T0 + 50 * S); c = segue(d, c, T0 + 50 * S); assert.equal(c.at, null, 'só puladas: não começa sozinho'); assert.equal(C.soma(d, 'P1', c, T0 + M), 50);
  c = vai(d, c, T0 + 10 * M, 'MET-01'); d = responde(d, c, 'MET-01', T0 + 10 * M + 15 * S); assert.equal(s(d, 'MET-01'), 45, '30 s antes de pular e 15 s depois'); assert.equal(s(d, 'MET-02'), 10); assert.equal(R.tempos(d).pessoas[0].previstoMin, 10, 'N/A fica fora do previsto');
});

test('volta a um item já feito soma ao que ele tinha; sair sem responder não conta duas vezes', () => {
  let d = doc({ por: 'atividade', ordem: 'livre' }), c = vai(d, C.novo(), T0, 'MET-02'); d = responde(d, c, 'MET-02', T0 + 60 * S); c = segue(d, c, T0 + 60 * S); assert.equal(c.at.k, 'MET-01');
  c = vai(d, c, T0 + 70 * S, 'MET-02'); assert.equal(C.seg(c.at, T0 + 75 * S), 65); assert.equal(C.soma(d, 'P1', c, T0 + 75 * S), 75); c = vai(d, c, T0 + 80 * S, 'MET-01'); assert.equal(C.seg(c.at, T0 + 80 * S), 10, 'retoma de onde parou'); assert.equal(C.soma(d, 'P1', c, T0 + 80 * S), 80);
  c = vai(d, c, T0 + 90 * S, 'MET-02'); d = responde(d, c, 'MET-02', T0 + 100 * S); assert.equal(s(d, 'MET-02'), 80);
});

test('tempo total: o que foi pulado passa para a próxima e a soma bate com o relógio', () => {
  let d = doc(TOT), c = vai(d, C.novo(), T0); c = pula(d, c, T0 + 30 * S); d = responde(d, c, 'MET-02', T0 + 40 * S); c = segue(d, c, T0 + 40 * S); d = responde(d, c, 'MET-03', T0 + 60 * S); c = segue(d, c, T0 + 60 * S); assert.equal(R.tempos(d).s, 60);
  c = vai(d, c, T0 + 5 * M, 'MET-02'); c = vai(d, c, T0 + 5 * M + 10 * S, 'MET-01'); d = responde(d, c, 'MET-01', T0 + 5 * M + 20 * S); assert.equal(R.tempos(d).s, 80); c = segue(d, c, T0 + 6 * M); assert.equal(C.soma(d, 'P1', c, T0 + 6 * M), 80);
});

test('equipe: cada pessoa no seu cronômetro; quem não escolheu grupo pega o que está sem dono; o respondido por outro sai da fila', () => {
  let d = doc(SEQ, { P1: ['MET-01', 'MET-02'] }); let a = vai(d, C.novo(), T0), b = { ...C.novo(), auto: true }; b = vai(d, b, T0 + 5 * S, undefined, 'P2'); assert.equal(a.at.k, 'MET-01'); assert.equal(b.at.k, 'MET-03');
  d = responde(d, a, 'MET-01', T0 + 20 * S); d = responde(d, b, 'MET-03', T0 + 30 * S, 'ok', 'P2'); d = responde(d, b, 'MET-02', T0 + 31 * S, 'ok', 'P2'); a = segue(d, a, T0 + 31 * S); b = segue(d, b, T0 + 31 * S, 'P2'); assert.equal(a.at, null, 'a minha última já foi respondida por outra pessoa'); assert.equal(b.at.k, 'KAL-01');
  assert.deepEqual([s(d, 'MET-01'), s(d, 'MET-03', 'P2'), s(d, 'MET-02', 'P2')], [20, 25, undefined], 'fora do cronômetro fica sem tempo');
});

test('começou sem escolher grupo: a ordem é a da lista, mesmo com o primeiro grupo já no nome da pessoa', () => {
  const d = doc(SEQ, { P1: ['MET-01', 'KAL-01'] }), c = { ...C.novo(), auto: true }; C.vai(R, d, 'P1', c, T0); assert.equal(c.at.k, 'MET-01'); assert.deepEqual(C.fila(R, d, 'P1', c).F, ['MET-02', 'MET-03', 'KAL-01'], 'o fechamento fica depois da limpeza sem dono');
  assert.deepEqual(C.fila(R, d, 'P1', C.novo()).F, ['MET-01', 'KAL-01'], 'quem escolheu grupo só recebe o que é dele');
});

test('relógio: acerto com a tela acesa mantém o tempo; voltou com o app fechado deixa a atividade sem tempo, nunca errada', () => {
  let d = doc(SEQ), c = vai(d, C.novo(), T0); c.visto = new Date(T0 + 60 * S).toISOString(); const j = guarda(c); C.salta(j, 3 * 60 * M); assert.equal(C.seg(j.at, T0 + 60 * S + 180 * M), 60); C.salta(j, -180 * M); assert.deepEqual(j, c);
  assert.equal(C.voltou(guarda(c), T0 + 59 * S), false, 'um segundo de diferença não é relógio mudado'); assert.equal(C.voltou(c, T0 - 60 * M), true); assert.equal(C.seg(c.at, T0), null); assert.equal(C.medida(c.at, T0), null);
  d = responde(d, c, 'MET-01', T0); assert.equal(s(d, 'MET-01'), undefined); c = segue(d, c, T0); assert.equal(C.seg(c.at, T0 + 5 * S), 5, 'a próxima conta normal'); assert.equal(C.medida({ ...c.at, de: new Date(T0 - 48 * 60 * M).toISOString() }, T0), null, 'mais de um dia não vira medida');
});

test('atividade tirada do checklist no meio: segue para a próxima', () => {
  let d = doc(SEQ), c = vai(d, C.novo(), T0); const r = R.aplicar(d, { id: 'ev-' + ++seq, acao: 'editar', porId: 'L1', aparelho: 'x', seq, base: d.rev, tirar: ['MET-01'] }, { agora: new Date(T0).toISOString(), gente: GENTE }); assert.equal(r.resultado.ok, true); c = segue(r.doc, c, T0 + 20 * S); assert.equal(c.at.k, 'MET-02'); assert.equal(C.seg(c.at, T0 + 20 * S), 0);
});
