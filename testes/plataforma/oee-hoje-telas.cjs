// N-HOJE · devolução de 27/12/2026: a conferência usa o turno inteiro (é o que o fechamento grava), a parada lançada depois do corte aparece com o total e quantos minutos contam,
// o selo conta horas e não intervalos, e a parada do dia sem horário entra na proporção do tempo contado. Contas à mão em cada caso. Dados fictícios; 1 navegador.
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  /* ---------- conferência: 6 h de 800 em 8 h = 4.800 ÷ 8.000 = 60% (o recorte daria 80%) ---------- */
  await alvo('2026-11-15', 15, 10);
  const c = await f.evaluate(async () => { const o = {}, D = '2026-11-15', d = dia(D, [[6, 14, [800, 800, 800, 800, 800, 800], 0, { status: 'pendente de conferência', submitted: { by: 'fictício', at: new Date().toISOString(), alerts: [] } }], [14, 22, null]]); por([d]); await tela('pend');
    const tr = document.querySelector('[data-review]').closest('tr'), sec = tr.closest('section'), lim = e => e.innerText.replace(/\s+/g, ' ');
    o.lista = [/60,00%/.test(lim(tr)), /80,00%/.test(lim(tr)), !!tr.querySelector('.sem.crit'), /faltam?/.test(lim(sec)), /turno inteiro, como será fechado/.test(lim(sec))];
    reviewModal(d.id, d.shifts[0].id); await new Promise(r => setTimeout(r, 200)); const j = [...document.querySelectorAll('.overlay')].pop(), k = [...j.querySelectorAll('.kpi')].map(lim), q = k.find(x => /^OEE/i.test(x));
    o.janela = [/60,00%/.test(q), /turno inteiro, como será fechado/.test(q), /faltam?/.test(k.join(' '))]; o.linhas = j.querySelectorAll('tbody tr').length;
    j.querySelector('[data-close]').click(); Actions.closeShift(d.id, d.shifts[0].id); const n = db().productionDays[0].shifts[0].closing.snapshot; o.gravou = pc(n.oee); return o; });
  conf('Pendências, "Turnos para conferir": 60% do turno inteiro, vermelho, sem selo, com a frase', c.lista, [true, false, true, false, true]);
  conf('janela Conferir: 60%, com a frase e sem selo', [c.janela, c.linhas], [[true, true, false], 8]); conf('o fechamento grava o mesmo número', c.gravou, 60);

  /* ---------- parada depois do corte: 07:00–09:00 (120 min), última hora lançada 06–07 ---------- */
  await alvo('2026-11-15', 10, 10);
  const q = await f.evaluate(async () => { const o = {}, D = '2026-11-15', d = dia(D, [[6, 14, [800]], [14, 22, null]], [['FME', 7, 9]]); por([d]); App.sel.date = D; App.opSel = { date: D, shiftId: d.shifts[0].shiftId }; const lim = e => (e ? e.innerText : 'nada').replace(/\s+/g, ' '), kp = (r, re) => lim([...r.querySelectorAll('.kpi')].find(k => re.test(k.innerText))), M = document.querySelector('#main');
    await tela('shift'); o.operador = kp(M, /^Paradas/i); TurnoResumo.escolher(d, d.shifts[0].id); await tela('launch'); await new Promise(r => setTimeout(r, 200)); o.cartao = lim(M.querySelector('.tr-c')); o.detalhe = lim([...M.querySelectorAll('.tl-s')].find(x => /Paradas/i.test(x.innerText) && /evento/.test(x.innerText)));
    const S = rpModel({ type: 'shift', date: D, psId: d.shifts[0].id }), k = S.kpis.find(x => x.l === 'Paradas'); o.rel = [k.v, k.s.replace(/<[^>]+>/g, '')]; o.auto = S.auto.split('\n').find(x => /^Paradas/.test(x)); const y = rpModel({ type: 'day', date: D }).kpis.find(x => x.l === 'Paradas apontadas'); o.relDia = [y.v, y.s.replace(/<[^>]+>/g, '')];
    openDayDrawer(d); o.gaveta = kp(document.querySelector('.drawer'), /^Paradas/i); App.drawer.close(); const X = Exporter.tables([d]), c = X.Turnos[0].indexOf('status'); o.excel = X.Turnos[1][c];
    const g = App.rep, R = EnviarRel.preparar(d, 'shift', d.shifts[0].id); R.model = rpModel(R); App.rep = R; const m = { M: R.model, sum: '', note: '' }; o.texto = EmailDia.texto(m).split('\n').find(x => /Paradas/.test(x)); o.email = /120 min[^]{0,300}0 contam no OEE até 07:00/.test((await EmailDia.html(m, false, EmailDia.lay('shift'))).replace(/<[^>]+>/g, ' ')); App.rep = g;
    d.shifts[0].status = 'fechado'; d.status = 'fechado'; Engine.bumpConfig(); await tela('shift'); o.fechado = kp(M, /^Paradas/i); return o; });
  const FR = '0 contam no OEE até 07:00', tem = t => [/120 ?min/.test(t), t.includes(FR)];
  conf('operador: total lançado e quanto conta', tem(q.operador), [true, true]); conf('Lançamento, cartão do turno', tem(q.cartao), [true, true]); conf('Lançamento, detalhe do turno', tem(q.detalhe), [true, true]);
  conf('relatório de turno: cartão e resumo', [q.rel[0], q.rel[1].includes(FR), tem(q.auto)], ['120', true, [true, true]]); conf('relatório do dia', [q.relDia[0], q.relDia[1].includes(FR)], ['120', true]); conf('janela do dia', tem(q.gaveta), [true, true]);
  conf('Excel: na situação do turno', q.excel.includes('120 min de parada · ' + FR), true); conf('e-mail e texto do turno', [q.email, tem(q.texto)], [true, [true, true]]); conf('turno fechado: sem a frase', [/120 ?min/.test(q.fechado), /contam/.test(q.fechado)], [true, false]);

  /* ---------- o selo conta horas ---------- */
  await alvo('2026-11-15', 17, 40);
  const h = await f.evaluate(() => { const o = {}, D = '2026-11-15', selo = d => { por([d]); const R = Engine.computeDay(db(), d); return [pc(R.r.oee), R.r.hoje.faltam, R.r.hoje.vencidas]; }, dv = (d, k, i, m, g) => { const L = d.shifts[k].intervals, a = L[i], b = { ...structuredClone(a), id: a.id + 'b', start: m, good: g }; a.end = m; L.splice(i + 1, 0, b); return d; };
    const T = () => dia(D, [[6, 14, 800], [14, 22, [800]]]);
    o.normal = selo(T()); /* 15:00–22:00 = 7 h, 2 já passaram */ o.dividida = selo(dv(T(), 1, 1, 15 * 60 + 30, null)); /* a hora 15–16 em duas partes em branco: continuam 7 */
    o.fracao = selo(dv(T(), 1, 1, 15 * 60 + 30, null).shifts[1].intervals[1].good === null ? (() => { const d = dv(T(), 1, 1, 15 * 60 + 30, null); d.shifts[1].intervals[1].good = 400; return d; })() : null); /* 15:30–22:00 = 6,5 h → 7 */
    const t = T(); t.shifts[1].intervals = [{ ...t.shifts[1].intervals[0], start: 840, end: 1320, good: null, kind: 'total' }]; o.total = selo(t); /* T2 lançado pelo total, em branco: 8 h, não 1 */
    return o; });
  conf('horas que faltam: 7, 2 já passaram', h.normal, [80, 7, 2]); conf('hora dividida conta uma vez', h.dividida, [80, 7, 2]); conf('sobra de 30 min arredonda para cima', h.fracao, [80, 7, 2]); conf('turno pelo total em branco: 8 horas', h.total, [80, 8, 3]);

  /* ---------- parada do dia sem horário: 160 min em 16 h; com 2 h contadas, 160 × 2/16 = 20 min ---------- */
  await alvo('2026-11-15', 15, 10);
  const m = await f.evaluate(() => { const D = '2026-11-15', um = (c, ex) => { const d = dia(D, [[6, 14, [800, 700], 0], [14, 22, null]], [[c, null, null, { minutes: 160, manual: true, dayLevel: true, ...ex }]]); por([d]); const r = Engine.computeDay(db(), d).r, i = Engine.computeDay(db(), d, { inteiro: true }).r; return [Math.round(r.aMin * 100) / 100, pc(r.D), pc(r.oee), Math.round(r.netMin), Math.round((r.aMin + r.pMin + r.hoje.paradaMin) * 100) / 100, i.aMin]; }; return [um('FME', {}), um('RTB', { abono: true })]; });
  conf('parada do dia sem horário: 20 min contam, D 100/120, OEE 1.500 ÷ 2.000; o total lançado continua 160', m[0], [20, 83.33, 75, 120, 160, 160]); conf('abono do dia sem horário: 1.500 ÷ (2.000 × 100/120) = 90%', m[1], [0, 100, 90, 100, 0, 0]);
  /* ---------- virada da hora: o painel que a pessoa abriu continua aberto, o que ela fechou continua fechado, e o digitado não some ---------- */
  await alvo('2026-11-15', 10, 50);
  await f.evaluate(async () => { const D = '2026-11-15'; por([dia(D, [[6, 14, [800, 800]], [14, 22, null]], [['FME', 8, 9]])]); App.sel.date = D; App.prefs.lcGraf = 'aberto'; TurnoResumo.escolher(db().productionDays[0], db().productionDays[0].shifts[0].id); await tela('launch'); });
  await new Promise(r => setTimeout(r, 16500));   /* o relógio de 15 s registra a hora atual */
  const v0 = await f.evaluate(() => { const L = [...document.querySelectorAll('#main details')]; window.__abre = L.filter(d => !d.open).slice(0, 4); __abre.forEach(d => { d.open = true; }); const fe = document.querySelector('#main details[data-lcgraf][open]'); if (fe) fe.open = false; window.__el = document.querySelector('#main').firstElementChild; const T = r => [...document.querySelectorAll('#main details')].map(d => d.querySelector('summary').textContent.replace(/\d+/g, '').slice(0, 30) + (d.open ? ' +' : ' -')); window.__T = T; return [__abre.length, !!fe, T()]; });
  await alvo('2026-11-15', 11, 1, true); await f.waitForFunction(() => !__el.isConnected, null, { timeout: 40000 }); await f.waitForFunction(() => __T().length > 0, null, { timeout: 20000 }).catch(() => {});   /* no meio do redesenho a tela fica vazia por um instante */ await new Promise(r => setTimeout(r, 500));
  conf('virada da hora: há painéis para conferir', [v0[0] > 1, v0[1]], [true, true]); conf('virada da hora: cada painel como a pessoa deixou', await f.evaluate(() => __T()), v0[2]);
  /* a etiqueta "pendente de conferência" do cartão do turno cabe no celular */
  await p.setViewportSize({ width: 360, height: 900 });
  await f.evaluate(async () => { por([dia('2026-11-15', [[6, 14, null, null, { status: 'pendente de conferência' }], [14, 22, [700]]])]); App.sel.date = '2026-11-15'; await tela('launch'); }); await new Promise(r => setTimeout(r, 500));
  conf('Lançamento em 360 px não rola de lado', await f.evaluate(() => [document.querySelectorAll('.tr-st.pe').length > 0, document.documentElement.scrollWidth <= innerWidth]), [true, true]);
  conf('sem erro de JavaScript', erros, []);
});
