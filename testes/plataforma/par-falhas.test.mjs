// Regras do painel de paradas (contratoPainel) nos casos da revisão da entrega 11: parada de mais de um dia, relógio adiantado, recusada que foi apagada, folha antiga, apagar que o Drive não aceitou e cópia do backup.
process.env.TZ = 'America/Sao_Paulo';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const R = new Function(createRequire(import.meta.url)('../../scripts/html.cjs').current().text('celular/painel').split('/* PAINEL_CONTRATO */')[1] + '\nreturn contratoPainel()')();
const t = s => Date.parse(s + '-03:00'), MIN = 6e4, H1 = 36e5, DIA = 864e5;
const J = (c, i, f) => ({ c, n: c + 'º turno', i, f, de: '2026-01-01', ate: '', dias: [] }), C = { jornadas: [J('1', '06:00', '14:00'), J('2', '14:00', '22:00'), J('3', '22:00', '06:00')] };
let n = 0;
const marca = (L, botao, agora, x = {}) => { const T = R.turno(C, agora, '2'); return R.marcar(L, { botao, maq: 'MET', n: 'Metro', porId: 'P1', aparelho: 'cel-1', cod: '', dia: T.dia, turno: T.t, agora, sorte: 'abcdef' + (n++), ...x }); };
const uma = (i, f) => { const { L } = marca([], 'parada', t(i)); return f ? R.voltar(L, 'P1', t(f)).L : L; }, T0 = t('2026-12-23T14:05:00');

test('parada de mais de 24 h: a volta digitada cai no dia mais perto do fim que estava, e não no primeiro dia', () => {
  const i = t('2026-12-18T21:00'), era = t('2026-12-21T06:30'); assert.equal((R.horaFim(i, '06:10', era, era) - i) / H1, 57 + 1 / 6);
  assert.equal(R.horaFim(i, '23:50', era, era), t('2026-12-20T23:50')); assert.equal(R.horaFim(t('2026-12-23T22:00'), '22:30', t('2026-12-24T06:00'), t('2026-12-24T07:00')), t('2026-12-23T22:30'));
});
test('volta digitada antes do início não vira 24 h: dá erro; a que passou da meia-noite continua valendo', () => {
  const L = uma('2026-12-22T14:05', '2026-12-22T14:25'), x = L[0], ag = t('2026-12-23T15:00'), c = R.corrigir(L, x.r.id, { ini: R.ini(x), fim: R.horaFim(R.ini(x), '14:00', R.fim(x), ag) }, ag); assert.match(c.erro || '', /antes do início/);
  assert.equal(R.horaFim(R.ini(x), '03:00', R.fim(x), ag), t('2026-12-23T03:00'), 'fechou sem querer às 14:25 e voltou às 03:00');
  assert.match(R.corrigir(uma('2026-12-23T14:05', '2026-12-23T14:25'), 'par-20261223-abcdef' + (n - 1), { ini: T0, fim: R.horaFim(T0, '14:40', t('2026-12-23T14:25'), t('2026-12-23T14:30')) }, t('2026-12-23T14:30')).erro, /não chegou/);
});
test('relógio 12 h adiantado e já acertado: 14:04 é a de hoje, nunca a de amanhã', () => {
  const ag = t('2026-12-23T14:30'); for (const h of ['14:05', '14:04', '14:00']) assert.equal(R.horaIni(t('2026-12-24T02:05'), h, ag), t('2026-12-23T' + h));
  assert.equal(R.horaFim(t('2026-12-23T14:04'), '14:14', t('2026-12-24T02:15'), ag), t('2026-12-23T14:14'));
});
test('recusada que nunca entrou no Drive: apagar tira do celular, e a que já ficou presa sai sozinha', () => {
  const L = uma('2026-12-26T14:05').map(x => ({ ...x, saiu: true, est: 'recusado', erro: 'invalido', campo: 'id' })); assert.deepEqual(R.apagar(L, L[0].r.id, t('2026-12-23T14:30')), []);
  const presa = [{ ...L[0], r: { ...L[0].r, apagado: true } }]; assert.deepEqual(R.poda(presa, T0), []); assert.equal(R.poda(L, T0 + 90 * DIA).length, 1, 'recusada que a pessoa não apagou continua');
});
test('o Drive não aceitou apagar: a parada volta a aparecer, com o aviso', () => {
  const L = uma('2026-12-23T14:05', '2026-12-23T14:10').map(x => ({ ...x, saiu: true, est: 'ok', conf: x.r.editadoEm })), M = R.apagar(L, L[0].r.id, T0 + H1), r = M[0].r; assert.equal(r.apagado, true);
  const [x] = R.responde(M, [r], [{ id: r.id, ok: false, erro: 'outra-pessoa' }], T0 + H1); assert.deepEqual([x.est, x.r.apagado, x.erro], ['recusado', undefined, 'outra-pessoa']);
});
test('folha aberta antes da mudança: salvar não reabre a parada já fechada nem revive a apagada', () => {
  const A = uma('2026-12-23T14:05'), era = { ...A[0].r }, L = R.voltar(A, 'P1', T0 + 5 * MIN).L, c = R.corrigir(L, era.id, { ini: T0 - MIN, fim: null, era }, T0 + H1); assert.equal(c.mudou, true); assert.match(c.erro, /mudou/);
  assert.ok(R.corrigir(L, era.id, { ini: T0 - MIN, fim: T0 + 5 * MIN, era: { ...L[0].r } }, T0 + H1).x, 'com a versão de agora, salva'); const ok = R.anotar(L, era.id, { motivo: 'Setup' }, T0 + H1); assert.ok(R.corrigir(ok, era.id, { ini: T0 - MIN, fim: T0 + 5 * MIN, era: { ...L[0].r } }, T0 + H1).x, 'motivo mudado em outra aba não impede acertar a hora');
  const ap = [{ ...L[0], r: { ...L[0].r, apagado: true } }]; assert.match(R.corrigir(ap, era.id, { ini: T0, fim: T0 + MIN }, T0 + H1).erro, /não está mais/);
});
test('relógio que pulou com a parada aberta: pede para conferir a hora, mesmo já acertada antes', () => {
  const L = R.pulou(uma('2026-12-23T13:35')); assert.equal(L[0].rel, true); assert.equal(L[0].est, 'fila'); const v = R.voltar(L, 'P1', t('2026-12-23T14:07')); assert.ok(R.confira(v.x, C));
  const c = R.corrigir(v.L, v.x.r.id, { ini: t('2026-12-23T14:05'), fim: t('2026-12-23T14:07') }, t('2026-12-23T14:10')); assert.equal(R.confira(c.x, C), false); assert.ok(R.confira({ ...c.x, rel: true }, C)); const f = uma('2026-12-23T13:00', '2026-12-23T13:10'); assert.equal(R.pulou(f), f, 'fechada antes do pulo não muda');
  // o erro do relógio medido no começo e no fim é diferente: pulou no meio, mesmo com o app fechado
  const a = uma('2026-12-23T13:35'), m = R.mediu(a, [a[0].r.id], -30); assert.deepEqual([m[0].rz, m[0].rel], [-30, undefined]); const z = R.voltar(m, 'P1', t('2026-12-23T14:07')).L; assert.equal(R.mediu(z, [z[0].r.id], 0)[0].rel, true); assert.equal(R.mediu(z, [z[0].r.id], -29)[0].rel, undefined);
});
test('cópia do backup: junta pelo ID, não repete, não troca a mais nova e não revive a apagada', () => {
  const A = uma('2026-12-23T14:05', '2026-12-23T14:10'), ag = T0 + H1, id = A[0].r.id; assert.deepEqual(R.juntar([], A, {}, ag).map(x => [x.r.id, x.est, x.saiu]), [[id, 'fila', true]]); assert.equal(R.juntar(A, A, {}, ag).length, 1);
  const novo = R.anotar(A, id, { motivo: 'Setup' }, ag); assert.equal(R.juntar(novo, A, {}, ag)[0].r.motivo, 'Setup'); assert.equal(R.juntar(A, novo, {}, ag)[0].r.motivo, 'Setup');
  assert.deepEqual(R.juntar([], A, { [id]: 1 }, ag), [], 'apagada aqui antes de sair'); const ap = [{ ...A[0], r: { ...A[0].r, apagado: true } }]; assert.equal(R.juntar(ap, novo, {}, ag)[0].r.apagado, true);
  const velha = A.map(x => ({ ...x, est: 'ok', conf: x.r.editadoEm })); assert.deepEqual(R.juntar([], velha, {}, ag + 30 * DIA), [], 'já no Drive e antiga não volta'); assert.equal(R.juntar([], A, {}, ag + 30 * DIA).length, 1, 'a que nunca foi enviada volta');
  assert.deepEqual(R.juntar([], [null, {}, { r: { id: 'x' } }], {}, ag), []);
});
test('cópia conferida no Drive: vale o que já está lá; só a hora acertada na folha passa por cima', () => {
  const A = uma('2026-12-23T14:05'), id = A[0].r.id, ag = T0 + H1, de = (x = {}) => ({ ...A[0].r, editadoEm: new Date(T0 + 10 * MIN).toISOString(), fimEm: new Date(T0 + 10 * MIN).toISOString(), recebidoEm: 'x', r: 3, outras: [], relogioMin: 9, ...x }), N = () => R.juntar([], A, {}, ag); assert.ok(N()[0].ver);
  let [x] = R.confere(N(), [id], [de()], ag); assert.deepEqual([x.est, x.ver, x.r.fimEm, x.r.recebidoEm, x.r.r, x.r.outras, x.r.relogioMin, x.nao], ['ok', undefined, de().fimEm, undefined, undefined, undefined, undefined, undefined]);
  const V = R.voltar(N(), 'P1', ag).L; [x] = R.confere(V, [id], [de()], ag); assert.deepEqual([x.est, x.r.fimEm, x.nao], ['ok', de().fimEm, V[0].r.fimEm]); const c = R.corrigir([x], id, { ini: T0, fim: ag - MIN }, ag); assert.deepEqual([c.x.nao, c.x.est, c.x.r.aparelho], [undefined, 'fila', ''], 'vai com o código deste celular');
  const M = R.corrigir(V, id, { ini: T0, fim: ag - MIN }, ag).L; [x] = R.confere(M, [id], [de()], ag); assert.deepEqual([x.est, x.r.fimEm, x.ver], ['fila', new Date(ag - MIN).toISOString(), undefined], 'acertada na folha');
  const S = R.anotar(V, id, { motivo: 'Setup' }, ag); [x] = R.confere(S, [id], [de({ fimEm: undefined, obs: 'do Drive' })], ag); assert.deepEqual([x.est, x.r.fimEm, x.r.motivo, x.r.obs], ['fila', V[0].r.fimEm, 'Setup', 'do Drive'], 'aberta no Drive: a volta e o motivo daqui entram'); assert.ok(x.r.editadoEm > de().editadoEm);
  for (const L of [N(), V, M]) assert.deepEqual(R.confere(L, [id], [de({ apagado: true })], ag), [], 'apagada no Drive sai'); for (const L of [N(), V]) { const [y] = R.confere(L, [id], [], ag); assert.deepEqual([y.ver, y.est, y.r], [undefined, 'fila', L[0].r], 'não está no Drive: vai'); } const [z] = R.confere(V, [id], [de({ ...A[0].r })], ag); assert.deepEqual([z.est, z.r.fimEm], ['fila', V[0].r.fimEm], 'o Drive não mudou desde a cópia');
  assert.equal(R.confere(N(), [], [de()], ag)[0].ver, N()[0].ver);
});
