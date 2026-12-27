// N-HOJE (27/12/2026) · o que sai da Produção (relatórios, texto, e-mail, Excel e CSV) não se corrige depois: o OEE do dia em andamento leva "até HH:MM de DD/MM/AAAA" e as horas que
// faltam. Dia fechado: nada. As colunas do Excel e do CSV não mudam. Dados fictícios; 1 navegador.
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  await alvo('2026-11-15', 10, 10);
  const DATA = 'até 07:00 de 15/11/2026 · faltam 15 horas (3 já passaram sem lançamento)', T1 = 'até 07:00 de 15/11/2026 · faltam 7 horas (3 já passaram sem lançamento)';
  const le = st => f.evaluate(async ({ st, DATA, T1 }) => {
    const L = [dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [], { status: st })]; por(L); const d = L[1], o = {}, ps = d.shifts[0].id, tx = h => { const e = document.createElement('div'); e.innerHTML = h; return e.textContent; };
    const oee = M => (M.kpis.find(k => /^OEE($| do período)/.test(k.l)) || {}), ve = (R, t) => { const M = rpModel(R), k = oee(M); return [tx(k.v), tx(k.s || '').includes(t), M.auto.includes(t)]; };
    o.dia = ve({ type: 'day', date: d.date }, DATA); o.semana = ve({ type: 'week', week: d.date }, DATA); o.mes = ve({ type: 'month', month: '2026-11', view: rpState().view }, DATA); o.turno = ve({ type: 'shift', date: d.date, psId: ps }, T1);
    o.tabela = ve({ type: 'tables', tab: { mod: 'dia', from: '2026-11-14', to: '2026-11-15', wd: [], turno: '', fam: '', cat: '' } }, DATA);
    for (const [n, tipo] of [['emailDia', 'day'], ['emailTurno', 'shift']]) { const R = EnviarRel.preparar(d, tipo, ps), M = rpModel(R); R.model = M; const guarda = App.rep; App.rep = R; try { const c = { M, sum: M.auto, note: '' }, h = await EmailDia.html(c, false, EmailDia.lay(tipo)); o[n] = [EmailDia.texto(c).includes(tipo === 'day' ? DATA : T1), tx(typeof h === 'string' ? h : h.html || '').includes(tipo === 'day' ? DATA : T1)]; } finally { App.rep = guarda; } }
    const X = Exporter.tables(L), c = (a, n) => X[a][0].indexOf(n), S = X.Resumo.slice(1).map(l => l[c('Resumo', 'status')]); o.excel = [X.Resumo[0].length, X.Resumo.every(l => l.length === X.Resumo[0].length), X.Turnos[0].length, X.Turnos.every(l => l.length === X.Turnos[0].length), S[0], S[1], X.Resumo[2][c('Resumo', 'oee')], X.Turnos.filter(l => l[0] === d.date).map(l => l[c('Turnos', 'status')])];
    o.tela = seloHoje(Engine.computeDay(db(), d).r).includes(' de 15/11/2026'); return o; }, { st, DATA, T1 });
  const a = await le('em lançamento'), z = await le('fechado');
  conf('relatório do dia', a.dia, ['80,00%', true, true]); conf('relatório da semana', a.semana, ['75,29%', true, true]); conf('relatório do mês', a.mes, ['75,29%', true, true]); conf('passagem de turno', a.turno, ['80,00%', true, true]); conf('tabela do relatório', a.tabela, ['75,29%', true, true]);
  conf('e-mail e texto do dia', a.emailDia, [true, true]); conf('e-mail e texto do turno', a.emailTurno, [true, true]);
  conf('Excel e CSV: na situação, sem mudar colunas', a.excel, [28, true, 23, true, 'fechado', 'em lançamento · ' + DATA, 0.8, ['em lançamento · ' + T1, 'em lançamento']]);
  conf('na tela, o selo continua sem a data', a.tela, false);
  conf('dia fechado: nada muda', [z.dia, z.semana, z.turno, z.emailDia, z.emailTurno, z.excel[5]], [['5,00%', false, false], ['40,00%', false, false], ['10,00%', false, false], [false, false], [false, false], 'fechado']);
  conf('sem erro de JavaScript', erros, []);
});
