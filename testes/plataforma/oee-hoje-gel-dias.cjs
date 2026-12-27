// N-HOJE (27/12/2026) · Gestão de Gel: o OEE de cada dia é o da Produção, também nos dias passados e fechados. Antes o Gel somava os turnos, e o turno em branco (sem capacidade no
// resumo) ficava fora da conta: 800/h num turno e o outro em branco davam 80% no Gel e 40% na Produção. 45 dias sorteados (sorteio fixo). Dados fictícios; 1 navegador.
const quadro = require('./quadro-pronto.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  await alvo('2026-11-15', 20, 10); await sessao(p);
  const S = await f.evaluate(() => { let s = 412; const rnd = () => (s = (s * 48271) % 2147483647) / 2147483647, L = [], T = { fechado: 0, aberto: 0, branco: 0, fechadoBranco: 0 };
    for (let i = 1; i <= 45; i++) { const data = U.addDays('2026-11-15', -i), fe = rnd() < 0.6, turno = () => rnd() < 0.3 ? null : Array.from({ length: 8 }, () => rnd() < 0.15 ? null : Math.round(rnd() * 1000)), a = i === 1 ? null : turno(), b = i === 1 ? 800 : turno();
      const x = dia(data, [[6, 14, a, a && rnd() < 0.5 ? 50 : null], [14, 22, b]], rnd() < 0.4 ? [['FME', 8, 9]] : [], { status: fe ? 'fechado' : 'em lançamento' }); L.push(x); T[fe ? 'fechado' : 'aberto']++; if (!a !== !b) { T.branco++; if (fe) T.fechadoBranco++; } }
    por(L); const q = v => v == null ? null : Math.round(v * 1e4) / 1e4; return { ex: JSON.parse(JSON.stringify(Exports.build(db()))), T, P: L.map(x => { const r = Engine.computeDay(db(), x).r; return [x.date, q(r.oee), q(r.oeeTarget)]; }) }; });
  conf('o sorteio tem dias fechados, abertos e com um turno em branco', [S.P.length, S.T.fechado > 10, S.T.aberto > 10, S.T.branco > 8, S.T.fechadoBranco > 3], [45, true, true, true, true]);
  await p.evaluate(() => { location.hash = '#/gel'; }); const g = await quadro(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
  const com = (ex, fn, arg) => g.evaluate(({ ex, fn, arg }) => { const o = GelProd.oee; GelProd.oee = { d: ex, geradoEm: ex.geradoEm }; try { return (0, eval)('(' + fn + ')')(arg); } finally { GelProd.oee = o; GelProd._hj = null; } }, { ex, fn: String(fn), arg });
  const G = await com(S.ex, P => P.map(([d]) => { const v = oeeProd([d]); return [d, v == null ? null : Math.round(v * 1e4) / 1e4]; }), S.P);
  const dif = S.P.map((x, i) => [x[0], x[1], G[i][1]]).filter(x => (x[1] == null) !== (x[2] == null) || Math.abs(x[1] - x[2]) > 0.00011);
  conf('45 dias: Gel = Produção', dif, []); conf('ontem, 1º turno em branco e 2º a 80%: 6.400 ÷ 16.000 = 40%', [S.P[0][1], G[0][1]], [0.4, 0.4]);
  /* meta com turnos de metas diferentes, à mão: dia 1 de 16.000 (T1 em branco, sem capacidade no resumo) com meta 85%; dia 2 de 8.000 com 70%. Período: (13.600 + 5.600) ÷ 24.000 = 80%.
     Somando os turnos: dia 1 = 80% (só o T2) e período = (6.400 + 5.600) ÷ 16.000 = 75% */
  const M = { porDia: [{ dia: '2026-11-10', cap: 16000, oeeMeta: 0.85, boa: 6400, oee: 0.4 }, { dia: '2026-11-11', cap: 8000, oeeMeta: 0.7, boa: 5600, oee: 0.7 }],
    porDiaTurno: [{ dia: '2026-11-10', turno: 'T1', cap: null, oeeMeta: 0.9, boa: null, oee: null, semLancamento: true }, { dia: '2026-11-10', turno: 'T2', cap: 8000, oeeMeta: 0.8, boa: 6400, oee: 0.8 }, { dia: '2026-11-11', turno: 'T1', cap: 8000, oeeMeta: 0.7, boa: 5600, oee: 0.7 }] };
  conf('meta: dia 85%, período 80%, só o T2 80%', await com(M, () => [['2026-11-10'], ['2026-11-10', '2026-11-11']].map(d => GelProd.metaDe(d)).concat(GelProd.metaDe(['2026-11-10'], 'T2')).map(v => Math.round(v * 1e4) / 1e4)), [0.85, 0.8, 0.8]);
  conf('sem erro de JavaScript', erros, []);
});
