// Regras puras do painel de paradas do operador (contratoPainel, bloco celular/painel): marcar, trocar, voltar, desfazer, corrigir, turno na virada do dia, relógio mexido, esquecida e resposta do receptor.
process.env.TZ = 'America/Sao_Paulo';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const H = createRequire(import.meta.url)('../../scripts/html.cjs');
const T = H.current().text('celular/painel').split('/* PAINEL_CONTRATO */');
assert.equal(T.length, 3, 'trecho PAINEL_CONTRATO uma vez');
const R = new Function(T[1] + '\nreturn contratoPainel()')();
const t = s => Date.parse(s + '-03:00'), MIN = 6e4, H1 = 36e5;
const J = (c, i, f, dias = []) => ({ c, n: c + 'º turno', i, f, de: '2026-01-01', ate: '', dias }), C = { jornadas: [J('1', '06:00', '14:00'), J('2', '14:00', '22:00'), J('3', '22:00', '06:00')] };
let n = 0;
const marca = (L, botao, agora, x = {}) => { const T = R.turno(C, agora, '2'); return R.marcar(L, { botao, maq: 'MET', n: 'Metro', porId: 'P1', aparelho: 'cel-1', cod: '', dia: T.dia, turno: T.t, agora, sorte: 'abcdef' + (n++), ...x }); };
const T0 = t('2026-12-23T14:05:00');

test('um toque abre, outro volta: duração = volta menos início, sem outro registro', () => {
  const a = marca([], 'parada', T0, { cod: '101' }), r = a.L[0].r;
  assert.match(r.id, /^par-20261223-[a-z0-9]{6,20}$/);
  assert.deepEqual([r.v, r.tipo, r.dia, r.turno, r.porId, r.maq, r.botao, r.cod, r.fimEm], [1, 'parada', '2026-12-23', '2', 'P1', 'MET', 'parada', '101', undefined]);
  assert.ok(!('cod' in marca([], 'outro', T0).L[0].r), 'botão sem tipo não leva cod');
  const v = R.voltar(a.L, 'P1', T0 + 12 * MIN + 500);
  assert.equal(v.L.length, 1); assert.equal(R.fim(v.L[0]) - R.ini(v.L[0]), 12 * MIN + 500); assert.equal(R.aberta(v.L, 'P1'), null);
  assert.ok(R.voltar(v.L, 'P1', T0).igual, 'voltar sem parada aberta não muda nada');
});
test('o mesmo botão outra vez não abre segunda parada; outro botão fecha e abre no mesmo instante', () => {
  const a = marca([], 'parada', T0); assert.ok(marca(a.L, 'parada', T0 + MIN).igual);
  const b = marca(a.L, 'manutencao', T0 + 5 * MIN);
  assert.equal(b.L.length, 2); assert.equal(b.L[0].r.fimEm, b.L[1].r.inicioEm); assert.equal(R.aberta(b.L, 'P1').r.botao, 'manutencao');
});
test('desfazer: some a nova e a anterior segue com o início dela; a que já saiu vai como apagada', () => {
  const a = marca([], 'parada', T0), b = marca(a.L, 'outro', T0 + 5 * MIN), d = R.desfazer(b.L, b.desfaz, T0 + 5 * MIN + 3000);
  assert.equal(d.length, 1); assert.equal(R.aberta(d, 'P1').r.inicioEm, a.L[0].r.inicioEm); assert.ok(Date.parse(d[0].r.editadoEm) > Date.parse(b.L[0].r.editadoEm));
  const saiu = b.L.map(x => ({ ...x, saiu: true })), e = R.desfazer(saiu, b.desfaz, T0 + 5 * MIN + 3000);
  assert.equal(e.length, 2); assert.equal(e[1].r.apagado, true); assert.equal(R.aberta(e, 'P1').r.botao, 'parada');
  const v = R.voltar(a.L, 'P1', T0 + 9 * MIN); assert.equal(R.aberta(R.desfazer(v.L, v.desfaz, T0 + 9 * MIN + 1000), 'P1').r.id, a.L[0].r.id, 'desfazer a volta reabre');
  assert.deepEqual(R.desfazer(a.L, a.desfaz, T0 + 1000), [], 'a primeira do turno some sem deixar rastro');
});
test('relógio que volta: nunca negativa, editadoEm sempre sobe, e pede para conferir a hora', () => {
  const a = marca([], 'parada', T0), v = R.voltar(a.L, 'P1', T0 - 2 * H1);
  assert.equal(R.fim(v.L[0]) - R.ini(v.L[0]), 0); assert.ok(R.confira(v.L[0], C)); assert.ok(v.L[0].r.editadoEm > a.L[0].r.editadoEm);
  const b = marca(a.L, 'insumo', T0 - 2 * H1); assert.ok(b.L[1].r.inicioEm >= b.L[0].r.fimEm, 'a nova não cruza a anterior');
  assert.equal(R.passou(T0, T0 - H1), null); assert.equal(R.crono(null), 'Confira a hora'); assert.equal(R.passou(T0, T0 - 500), 0);
  const c = R.corrigir(v.L, v.L[0].r.id, { ini: T0 - 3 * H1, fim: T0 - 2 * H1 - MIN }, T0 - 2 * H1); assert.ok(c.L && !c.x.rel && c.x.r.corrigida);
});
test('relógio dias adiantado, nunca aceito: acertar a hora devolve o registro à data certa, que o Drive aceita', () => {
  const a = marca([], 'parada', T0 + 5 * 864e5), c = R.corrigir(a.L, a.L[0].r.id, { ini: T0 - MIN, fim: T0 }, T0 + 1000, i => R.turno(C, i, '2'), 'zzzzzz1');
  assert.equal(c.x.r.id, 'par-20261223-zzzzzz1'); assert.equal(c.x.r.dia, '2026-12-23'); for (const k of ['criadoEm', 'editadoEm', 'inicioEm', 'fimEm']) assert.ok(Date.parse(c.x.r[k]) <= T0 + 1000, k);
});
test('cronômetro: minutos, horas e dias', () => {
  assert.deepEqual([0, 59, 754, 3600, 4499, 90061].map(R.crono), ['00:00', '00:59', '12:34', '1:00:00', '1:14:59', '25 h 01']);
  assert.deepEqual([null, 40, 754, 5580].map(R.tempo), ['—', '40 s', '12 min', '1 h 33']);
});
test('turno: madrugada é do dia em que começou, sábado sem jornada usa o turno da pessoa, cadastro vazio não inventa', () => {
  const q = R.turno(C, t('2026-12-24T02:00:00'), '1'); assert.deepEqual([q.t, q.dia, q.fim], ['3', '2026-12-23', t('2026-12-24T06:00:00')]);
  assert.deepEqual([R.turno(C, t('2026-12-23T22:00:00')).t, R.turno(C, t('2026-12-23T21:59:59')).t], ['3', '2']);
  const S = { jornadas: [J('2', '14:00', '22:00', [1, 2, 3, 4, 5])] }, x = R.turno(S, t('2026-12-26T15:00:00'), '2'); assert.deepEqual([x.t, x.dia, x.fim], ['2', '2026-12-26', null]);
  assert.equal(R.turno({}, T0, '').t, 'FORA');
  assert.equal(R.turno({ turnos: [J('9', '06:00', '18:00')] }, T0).t, '9', 'cadastro só com turnos');
});
test('parada que atravessa a meia-noite conta inteira e é do turno em que começou', () => {
  const i = t('2026-12-23T23:50:00'), a = marca([], 'parada', i), v = R.voltar(a.L, 'P1', t('2026-12-24T00:20:00'));
  assert.equal(R.fim(v.L[0]) - R.ini(v.L[0]), 30 * MIN); assert.deepEqual([v.L[0].r.dia, v.L[0].r.turno], ['2026-12-23', '3']);
  assert.equal(R.quando(i, t('2026-12-24T00:20:00')), 'ontem 23:50');
});
test('hora digitada escolhe o dia certo nas duas pontas da meia-noite', () => {
  const i = t('2026-12-24T00:03:00'); assert.equal(R.horaIni(i, '23:55'), t('2026-12-23T23:55:00')); assert.equal(R.horaFim(t('2026-12-23T23:55:00'), '00:10', i), t('2026-12-24T00:10:00'));
  assert.equal(R.horaFim(T0 + 20000, '14:05', null), T0 + 20000, 'mesmo minuto do início não vira 24 h');
  assert.equal(R.horaFim(T0, '14:17', T0 + 12 * MIN + 30000), T0 + 12 * MIN + 30000, 'sem mudar a hora, os segundos ficam');
});
test('corrigir: recusa futuro, volta antes do início e cruzamento; encosta na vizinha até 1 min; recalcula o turno', () => {
  const a = marca([], 'parada', T0), v = R.voltar(a.L, 'P1', T0 + 10 * MIN), b = marca(v.L, 'outro', T0 + 20 * MIN), w = R.voltar(b.L, 'P1', T0 + 30 * MIN).L, id = w[1].r.id, ag = T0 + H1, f = (ini, fim) => R.corrigir(w, id, { ini, fim }, ag, i => R.turno(C, i, '2'));
  assert.match(f(T0 + 20 * MIN, ag + MIN).erro, /ainda não chegou/); assert.match(f(T0 + 20 * MIN, T0 + 19 * MIN).erro, /antes do início/); assert.match(f(T0 + 5 * MIN, T0 + 30 * MIN).erro, /Cruza com PARADA das 14:05/);
  const e = f(T0 + 10 * MIN - 30000, T0 + 30 * MIN); assert.equal(e.x.r.inicioEm, w[0].r.fimEm, 'encosta'); assert.equal(e.x.r.corrigida, true);
  const m = R.corrigir(v.L, v.L[0].r.id, { ini: t('2026-12-23T13:50:00'), fim: T0 }, ag, i => R.turno(C, i, '2')); assert.deepEqual([m.x.r.turno, m.x.r.id], ['1', v.L[0].r.id], 'turno muda, id não');
  const aberta = R.corrigir(v.L, v.L[0].r.id, { ini: T0 - MIN, fim: null }, ag).x; assert.ok(!('fimEm' in aberta.r));
});
test('esquecida: avisa 10 min antes do fim do turno; "ainda parada" só volta a perguntar no fim do turno seguinte', () => {
  const x = marca([], 'parada', T0).L[0], e = (s, D) => R.esquecida(x, C, t(s), D);
  assert.equal(e('2026-12-23T21:49:00'), null); const a = e('2026-12-23T21:50:00'); assert.equal(a.passou, false); assert.equal(e('2026-12-23T22:30:00').passou, true); assert.equal(e('2026-12-23T22:30:00').k, a.k);
  const D = { [a.k]: 1 }; assert.equal(e('2026-12-23T23:00:00', D), null); const b = e('2026-12-24T05:55:00', D); assert.ok(b && b.k !== a.k); assert.equal(R.esquecida({ ...x, r: { ...x.r, fimEm: x.r.inicioEm } }, C, T0 + 9e7), null);
  assert.ok(R.esquecida(x, {}, T0 + 8 * H1), 'sem turno no celular, 8 h');
});
test('resposta do receptor: só sai da fila o que foi enviado como está agora', () => {
  const x = marca([], 'parada', T0).L[0], L = [{ ...x, saiu: true }], env = [x.r], id = x.r.id, um = (r, LL = L) => R.responde(LL, env, [{ id, ...r }], T0 + MIN)[0];
  assert.deepEqual([um({ ok: true }).est, um({ ok: true }).conf], ['ok', x.r.editadoEm]); assert.equal(um({ ok: true, repetido: true }).est, 'ok');
  const meio = R.voltar(L, 'P1', T0 + 30000).L; assert.equal(um({ ok: true }, meio).est, 'fila', 'voltou no meio do envio: a volta ainda vai');
  const c = um({ ok: false, erro: 'conflito' }); assert.equal(c.est, 'fila'); assert.ok(c.r.editadoEm > x.r.editadoEm);
  assert.equal(um({ ok: false, erro: 'ocupado', tentar: true }).est, 'fila'); assert.equal(um({ ok: false, erro: 'token' }).est, 'fila');
  const r = um({ ok: false, erro: 'invalido', campo: 'inicioEm' }); assert.deepEqual([r.est, r.campo], ['recusado', 'inicioEm']);
  assert.equal(R.anotar([r], id, { motivo: 'Setup' }, T0 + 2 * MIN)[0].est, 'fila', 'mexer na recusada tenta de novo');
  assert.equal(R.responde(L, env, null, T0)[0].est, 'fila');
});
test('poda: só some o que o Drive tem, 7 dias depois; aberta e não enviada ficam', () => {
  const v = R.voltar(marca([], 'parada', T0).L, 'P1', T0 + MIN).L, d = T0 + 8 * 864e5;
  assert.equal(R.poda(v, d).length, 1); assert.equal(R.poda(v.map(x => ({ ...x, est: 'ok' })), d).length, 0); assert.equal(R.poda(v.map(x => ({ ...x, est: 'ok' })), T0 + 864e5).length, 1); assert.equal(R.poda(marca([], 'parada', T0).L.map(x => ({ ...x, est: 'ok' })), d).length, 1);
});
test('minhas: só da pessoa; a aberta de outro turno continua no topo do turno de agora', () => {
  const a = marca([], 'parada', T0).L, o = marca(a, 'outro', T0 + MIN, { porId: 'P2' }).L, m = R.minhas(o, 'P1', R.turno(C, T0 + 10 * H1), T0 + 10 * H1);
  assert.equal(m.turno.length, 1); assert.equal(R.minhas(R.voltar(o, 'P1', T0 + MIN).L, 'P1', R.turno(C, T0 + 10 * H1), T0 + 10 * H1).antes.length, 1);
  assert.equal(R.aberta(o, 'P2').r.porId, 'P2'); assert.equal(R.aberta(o, 'P1').r.porId, 'P1', 'parada de outra pessoa não fecha a minha');
});
test('outra versão vale no Drive, ou data do celular muito errada: o registro fica no celular com a ressalva, e salvar de novo manda como a mais nova', () => {
  const v = R.voltar(marca([], 'parada', T0).L, 'P1', T0 + MIN).L, r = v[0].r, um = x => R.responde(v, [r], [{ id: r.id, ok: true, ...x }], T0 + 2 * MIN);
  const a = um({ antigo: true, vale: { porId: 'P1', editadoEm: '2026-12-23T17:30:00.000Z', recebidoEm: '2026-12-23T17:31:00.000Z' } }); assert.equal(a[0].est, 'ok'); assert.equal(a[0].vale.editadoEm, '2026-12-23T17:30:00.000Z'); assert.deepEqual(a[0].r, r, 'nada do registro se perde');
  assert.equal(R.poda(a, T0 + 60 * 864e5).length, 1, 'e não sai sozinho'); const s = R.corrigir(a, r.id, { ini: R.ini(a[0]), fim: R.fim(a[0]) }, T0 + H1).x; assert.deepEqual([s.est, 'vale' in s], ['fila', false]); assert.ok(s.r.editadoEm > r.editadoEm);
  const d = um({ aviso: 'fora-da-janela' }); assert.deepEqual([d[0].est, d[0].aviso], ['ok', 'fora-da-janela']); assert.ok(!('vale' in um({ ok: true })[0]));
});
test('data do celular meses atrasada: acertar manda a parada com o dia certo, como registro novo, e apaga a errada', () => {
  const errado = t('2026-03-02T14:05:00'), v = R.voltar(marca([], 'parada', errado).L, 'P1', errado + 10 * MIN).L, L = R.responde(v, [v[0].r], [{ id: v[0].r.id, ok: true, aviso: 'fora-da-janela' }], T0), ag = T0 + H1, d = R.foraDaData(L[0], ag);
  assert.equal(R.ini(L[0]) - d, T0); const c = R.corrigir(L, L[0].r.id, { ini: R.ini(L[0]) - d, fim: R.fim(L[0]) - d }, ag, i => R.turno(C, i, '2'), 'novaaa1');
  assert.deepEqual([c.L.length, c.L[0].r.apagado, c.L[0].est, c.x.r.id, c.x.r.dia, c.x.r.turno, c.x.est, c.x.saiu], [2, true, 'fila', 'par-20261223-novaaa1', '2026-12-23', '2', 'fila', false]); assert.equal(R.fim(c.x) - R.ini(c.x), 10 * MIN);
  assert.equal(R.foraDaData(marca([], 'parada', T0).L[0], T0 + H1), 0); assert.equal(R.foraDaData(marca([], 'parada', T0 + 3 * 864e5).L[0], T0), 3 * 864e5);
});
