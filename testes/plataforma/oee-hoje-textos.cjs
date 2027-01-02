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
  conf('Excel e CSV: na situação, sem mudar colunas', a.excel, [28, true, 24, true, 'fechado', 'em lançamento · ' + DATA, 0.8, ['em lançamento · ' + T1, 'em lançamento']]);   /* Turnos: 23 colunas e, no fim, turno_codigo (entrega 24) */
  conf('na tela, o selo continua sem a data', a.tela, false);
  conf('dia fechado: nada muda', [z.dia, z.semana, z.turno, z.emailDia, z.emailTurno, z.excel[5]], [['5,00%', false, false], ['40,00%', false, false], ['10,00%', false, false], [false, false], [false, false], 'fechado']);
  /* ---------- Excel do relatório: número continua número, que soma; o selo e "N contam no OEE" vão na última coluna. Ontem 60 min; hoje 120 min depois do corte (07:00) ---------- */
  const xl = await f.evaluate(async () => { const D = '2026-11-15', L = [dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [['FME', 8, 9]], { status: 'fechado' }), dia(D, [[6, 14, [800]], [14, 22, null]], [['FME', 7, 9]])]; por(L); const X = await Libs.loadXLSX(), U0 = X.utils, A = U0.book_append_sheet, W = X.write, o = {};
    const le = async R => { const M = rpModel(R), doc = document.createElement('div'), F = {}; M.blocks.forEach((b, i) => { const s = document.createElement('section'); s.dataset.rpb = i; s.innerHTML = b.html; doc.appendChild(s); }); document.body.appendChild(doc);
      U0.book_append_sheet = (wb, ws, n) => { F[n] = U0.sheet_to_json(ws, { header: 1 }); return A(wb, ws, n); }; X.write = () => { throw new Error('parou'); }; try { await rpXlsx({ M, sum: M.auto, note: '', doc }); } catch (e) { if (e.message !== 'parou') throw e; } finally { U0.book_append_sheet = A; X.write = W; doc.remove(); } return F; };
    const T = Object.values(await le({ type: 'tables', tab: { mod: 'dia', from: '2026-11-14', to: D, wd: [], turno: '', fam: '', cat: '' } }))[1], c = T[0].indexOf('Paradas (min)'), q = T[0].indexOf('OEE'), u = T[0].length - 1; o.tabela = [T.slice(1).map(l => l[c]), T.slice(1).map(l => l[q]), T[0][u], T[2][u], T.every(l => l.length <= T[0].length)];
    const F = await le({ type: 'day', date: D, psId: L[1].shifts[0].id }), K = Object.values(F).find(t => t[0] && t[0][0] === 'Turno' && t[0].includes('Paradas (min)')); o.turnos = K && [K[1][K[0].indexOf('Paradas (min)')], K[1][K[0].indexOf('OEE')], K[0][K[0].length - 1], K[1][K[0].length - 1]]; return o; });
  const S = 'até 07:00 de 15/11/2026 · faltam 15 horas (3 já passaram sem lançamento)';
  conf('Excel das Tabelas: paradas e OEE são números, o total soma', xl.tabela, [[60, 120, 180], [0.75, 0.8, 0.7529], 'Situação do OEE', S + ' · paradas: 0 contam no OEE até 07:00', true]);
  conf('Excel do relatório do dia, por turno', xl.turnos, [120, 0.8, 'Situação do OEE', S.replace('15 horas', '7 horas') + ' · paradas: 0 no OEE']);
  conf('sem erro de JavaScript', erros, []);
});
