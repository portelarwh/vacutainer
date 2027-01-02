// N-HOJE (27/12/2026) · no dia em andamento o OEE conta só até a última hora lançada, com o selo "faltam N horas". Encerrado o dia, conta tudo.
// Gabaritos à mão: 1.000 peças/h, meta 80%, T1 06–14 h e T2 14–22 h (16 h = 16.000). Dados fictícios; 1 navegador.
const oeeHoje = require('./oee-hoje-aux.cjs');
oeeHoje('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  await sessao(p);   /* lançar e digitar exigem a pessoa (entrega 24, exigeLancar) */
  await alvo('2026-11-15', 10, 10);
  /* resultado: [OEE % com o corte, OEE % do dia inteiro, até, faltam, já passaram] */
  const so = async (nome, monta, esp) => conf(nome, await f.evaluate(m => { const d = (0, eval)('(' + m + ')')(); por([].concat(d)); return med([].concat(d).pop()); }, String(monta)), esp);
  const N = null;
  await so('80% e não 5%: 1 h lançada, 15 em branco (3 já passaram)', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]), [80, 5, '07:00', 15, 3]);
  await so('zero digitado é lançamento: 800 ÷ 2.000', () => dia('2026-11-15', [[6, 14, [800, 0]], [14, 22, null]]), [40, 5, '08:00', 14, 2]);
  await so('hora pulada no meio é perda: 1.600 ÷ 3.000', () => dia('2026-11-15', [[6, 14, [800, null, 800]], [14, 22, null]]), [53.33, 10, '09:00', 13, 1]);
  await so('hora adiantada vale o digitado: 1.600 ÷ 8.000', () => dia('2026-11-15', [[6, 14, [800, null, null, null, null, null, null, 800]], [14, 22, null]]), [20, 10, '14:00', 8, 0]);
  await so('só parada: fora do OEE, sem selo', () => dia('2026-11-15', [[6, 14, null], [14, 22, null]], [['FME', 6, 8]]), [N, N, N, N, N]);
  await so('só scrap: fora do OEE, sem selo', () => dia('2026-11-15', [[6, 14, null, 100], [14, 22, null]]), [N, N, N, N, N]);
  await so('T1 em branco, T2 com 1 h: 800 ÷ 9.000', () => dia('2026-11-15', [[6, 14, null], [14, 22, [800]]]), [8.89, 5, '15:00', 7, 0]);
  await so('T2 sem produção não programado conta inteiro: 800 ÷ 9.000', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null, null, { off: true, offType: 'np' }]]), [8.89, 5, '07:00', 7, 3]);
  await so('T2 sem produção programado fica fora', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null, null, { off: true, offType: 'prog' }]]), [80, 10, '07:00', 7, 3]);
  await so('T1 fechado com o dia aberto conta inteiro: 800 ÷ 8.000', () => dia('2026-11-15', [[6, 14, [800], null, { status: 'fechado' }], [14, 22, null]]), [10, 5, '07:00', 8, 0]);
  await so('pendente de conferência não é encerrado', () => dia('2026-11-15', [[6, 14, [800], null, { status: 'pendente de conferência' }], [14, 22, null]]), [80, 5, '07:00', 15, 3]);
  await so('dia fechado: tudo', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [], { status: 'fechado' }), [5, 5, N, N, N]);
  await so('fechado e reaberto hoje: volta o corte', () => dia('2026-11-15', [[6, 14, [800], null, { status: 'reaberto' }], [14, 22, null, null, { status: 'reaberto' }]], [], { status: 'reaberto' }), [80, 5, '07:00', 15, 3]);
  await so('ontem sem fechar: tudo', () => dia('2026-11-14', [[6, 14, [800]], [14, 22, null]]), [5, 5, N, N, N]);
  await so('todas as horas lançadas: igual ao inteiro', () => dia('2026-11-15', [[6, 14, 800], [14, 22, 800]]), [80, 80, '22:00', 0, 0]);
  await so('turno pelo total: 6.400 ÷ 8.000', () => dia('2026-11-15', [[6, 14, null, null, { lancamento: { modo: 'total' }, intervals: [{ id: 'tt1', start: 360, end: 840, catalogId: null, good: 6400, note: '', kind: 'total' }] }], [14, 22, null]]), [80, 40, '14:00', 8, 0]);
  await so('modo Dia: não há hora, sem corte', () => dia('2026-11-15', [[6, 14, null], [14, 22, null]], [], { modoLanc: 'dia', scrapMode: 'day', lancDia: { catalogId: db().catalogs.find(c => c.code === '360060').id, good: 800 } }), [5, 5, N, N, N]);
  await so('dia importado (resumo por turno): sem corte', () => { const c = db().catalogs.find(c => c.code === '360060'), s = g => ({ intervals: [], summary: { segments: [{ catalogId: c.id, familyId: c.familyId, grossMin: 480, deductMin: 0, good: g, pph: 1000, oee: 0.8, scrap: null }] } }); return dia('2026-11-15', [[6, 14, null, null, s(800)], [14, 22, null, null, s(0)]], [], { origin: 'importação' }); }, [5, 5, N, N, N]);
  conf('abono sem horário no T1 (60 min em 8 h = 7,5 min na hora): 800 ÷ 875', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [['RTB', null, null, { minutes: 60, abono: true, manual: true }]]); d.events[0].productionShiftId = d.shifts[0].id; por([d]); return med(d).slice(0, 2); }), [91.43, 5.33]);
  conf('parada que atravessa o corte (06:30–07:30, corte 07:00): 30 min', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [['FME', 6.5, 7.5]]); por([d]); const r = Engine.computeDay(db(), d).r; return [r.aMin, r.D, r.hoje && r.hoje.paradaMin]; }), [30, 0.5, 30]);
  conf('parada depois do corte, scrap inteiro, meta e identidade D×P×Q', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800, 400], 100], [14, 22, null]], [['FME', 7, 7.5], ['FME', 8, 10]]); por([d]); const r = Engine.computeDay(db(), d).r, q = v => Math.round(v * 1e4) / 1e4; return [q(r.oee), q(r.D), q(r.Q), r.aMin, r.metaOp, r.metaDec, r.cap, r.scrap, q(r.D * r.P * r.Q), r.cascade.ok]; }), [0.6, 0.75, 0.9231, 30, 2000, 1600, 2000, 100, 0.6, true]);
  conf('recorte por turno: T1 80%, T2 em branco "—" e com a meta do turno', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); const R = Engine.computeDay(db(), d), T = R.shifts.map(s => med(d, { shiftId: s.ps.shiftId })[0]); return [...T, R.shifts[1].r.cap, R.r.cap, R.officialDaily === Engine.computeDay(db(), d, { inteiro: true }).officialDaily]; }), [80, null, 8000, 1000, true]);
  conf('por catálogo = total do dia', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); return med(d, { catalogId: db().catalogs.find(c => c.code === '360060').id }).slice(0, 4); }), [80, 5, '07:00', 15]);
  conf('mês: dois dias de 8.000 ÷ 10.000 e hoje 800 ÷ 1.000 = 16.800 ÷ 21.000', await f.evaluate(() => { const L = [dia('2026-11-13', [[6, 11, 800], [11, 16, 800]]), dia('2026-11-14', [[6, 11, 800], [11, 16, 800]]), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]; por(L); return medL(L); }), [80, 46.67, '07:00', 15, 3]);

  /* ---------- servidor: caixas fora do turno, da base, com o ForaTurno verdadeiro ---------- */
  const ft = await f.evaluate(() => { const out = {};
    const mk = (st, g) => { const x = dia('2026-11-15', [[6, 14, g || [800], 0], [14, 22, null, 0]], [], { status: st }); return x; };
    const it = { data: '2026-11-15', t0: 180, t1: 341, caixas: 2, pecas: 2700, goodMin: 162, cats: ['360060'], porCat: { 360060: 2700 }, planMin: 162, alvo: { date: '2026-11-15', code: mk('x').shifts[0].snap.code, name: 'T1' }, rotulo: 'madrugada', regra: '' };
    const apl = ForaTurno.aplicar;
    ForaTurno.aplicar = (b, day, SR, D) => { const ft = { recebe: [it], janela: [], semAlvo: [], realDia: { ...D }, realTurnos: new Map(SR.map(s => [s.ps.id, { ...s.agg }])), pecas: 2700 }; SR[0].agg.good += 2700; SR[0].agg.goodMin += 162; D.good += 2700; D.goodMin += 162; SR[0].foraTurno = 2700; return ft; };
    try { let x = mk('em lançamento'); por([x]); let r = Engine.computeDay(db(), x), o = OeeReal.dia(db(), x, r); out.curso = [pc(r.r.oee), r.r.good, pc(r.shifts[0].r.oee), pc(o.rep), pc(o.real), o.fora, r.r.cascade.ok, vacHojeTxt(r.r.hoje)];
      x = mk('fechado'); por([x]); r = Engine.computeDay(db(), x); out.fim = [pc(r.r.oee), r.r.good];
      x = mk('em lançamento', [null]); por([x]); r = Engine.computeDay(db(), x); out.semHora = [pc(r.r.oee), r.r.good, r.r.cap]; } finally { ForaTurno.aplicar = apl; }
    return out; });
  conf('fora do turno com o dia andando: à parte do OEE, inteira na produção', ft.curso, [80, 3500, 80, 80, 80, 2700, true, 'até 07:00 · faltam 15 horas (3 já passaram sem lançamento) · 2.700 peças fora de turno entram ao encerrar o dia']);
  conf('fora do turno com o dia fechado: 3.500 ÷ 16.000', ft.fim, [21.88, 3500]); conf('só fora do turno, nenhuma hora: OEE "—" e as peças contam', ft.semHora, [null, 2700, 0]);
  /* servidor de verdade: caixas da base na janela do 3º turno não produtivo */
  const sv = await f.evaluate(() => { const d = db(), srv = d.server, fd = d.settings.foraTurnoDesde; const v = dia('2026-11-14', [[6, 14, 800], [14, 22, 800]], [], { status: 'fechado' }), x = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]), iso = m => new Date(ServerData.dayStartMin('2026-11-15') * 60000 + m * 60000).toISOString().slice(0, 19);
    d.settings.foraTurnoDesde = '2026-11-01'; d.server = { ...(srv || {}), rev: ((srv || {}).rev || 0) + 1, lotClass: { LTH: { kind: 'normal' } }, segments: [{ id: 'sgh', lot: 'LTH', cat: '360060', b0: 1, b1: 3, n: 3, t0: iso(200), t1: iso(202), base: ServerData.tm(iso(200)), m: '0,1,1', lineId: x.lineId }] };
    try { por([v, x]); const a = Engine.computeDay(db(), x), i = Engine.computeDay(db(), x, { inteiro: true }), n = a.foraTurno ? a.foraTurno.pecas : 0; x.status = 'fechado'; por([v, x]); const z = Engine.computeDay(db(), x); return { n: n > 0, curso: pc(a.r.oee), boa: a.r.good === 800 + n, igual: pc(i.r.oee) === pc((800 + n) / 16000) && pc(z.r.oee) === pc((800 + n) / 16000) }; } finally { d.server = srv; d.settings.foraTurnoDesde = fd; Engine.bumpConfig(); } });
  conf('servidor real: 80% andando, (800 + fora) ÷ 16.000 no encerrado', sv, { n: true, curso: 80, boa: true, igual: true });

  /* ---------- quem precisa do dia inteiro ---------- */
  conf('scrap de 5.000 com 1 h lançada: aceito (limite 3 × 8.000); 25.000: recusado', await f.evaluate(async () => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); const o = [];
    for (const v of [5000, 25000]) { try { Actions.setShiftField(d.id, d.shifts[0].id, 'scrap', v); o.push(db().productionDays.find(x => x.id === d.id).shifts[0].scrap === v); } catch (e) { o.push(/3x a capacidade/.test(e.message)); } } return o; }), [true, true]);
  conf('conferência do fechamento e retrato: dia inteiro (10% do turno)', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); const k = Actions.closingCheck(db(), d, null), t = k.res.shifts[0].r.oee; return [pc(k.res.r.oee), pc(t), k.msgs.some(m => /OEE 5,00%/.test(m.msg)), k.msgs.some(m => /7 intervalo\(s\) sem produção/.test(m.msg))]; }), [5, 10, true, true]);
  const proj = await f.evaluate(async () => { const L = [dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]; por(L); App.month.key = '2026-11'; const m = await tela('monthly'); return [m['OEE'], m['OEE projetado']]; });
  conf('projeção do mês igual à de antes (27,91%); OEE do mês 12.800 ÷ 17.000', proj, ['75,29%', '27,91%']);

  /* ---------- telas: o número e o selo ---------- */
  const T = await f.evaluate(async () => { const L = [dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])], o = {}, selo = el => /até 07:00 · faltam 15 horas \(3 já passaram sem lançamento\)/.test((el || document.body).innerText), cart = r => { const k = [...document.querySelectorAll('.kpi')].find(k => (k.querySelector('.l') || {}).textContent.replace(/i$/, '').trim() === r); return k ? [k.querySelector('.v').textContent.trim(), selo(k)] : null; };
    por(L); App.filters.from = App.filters.to = '2026-11-15'; App.sel.date = '2026-11-15';
    await tela('overview'); o.visao = cart('OEE realizado'); o.situacao = selo(document.querySelector('.vgl-oee') || document.body);
    localStorage.setItem(ResumoDia.CHAVE, '1'); await tela('launch'); o.lanc = cart('OEE realizado'); localStorage.setItem(ResumoDia.CHAVE, '0'); await tela('launch'); o.resumo = selo(document.querySelector('#lcResLinha'));
    App.week.start = '2026-11-09'; await tela('weekly'); o.semanal = cart('OEE'); App.month.key = '2026-11'; await tela('monthly'); o.mensal = cart('OEE');
    App.prefs.panel = { view: 'mine', pre: 'mtd', cmp: false, grp: 'auto' }; await tela('panel'); o.painel = cart('OEE do período');
    App.filters.from = '2026-11-01'; await tela('history'); o.historico = [/OEE 75,29%/.test(document.body.innerText), selo(document.querySelector('#main'))];
    openDayDrawer(L[1]); o.gaveta = [/80,00%/.test(document.querySelector('.drawer').innerText), selo(document.querySelector('.drawer'))]; App.drawer.close();
    const e = document.createElement('div'); e.innerHTML = TV.dia(TV.day()); document.body.appendChild(e); const b = [...e.querySelectorAll('.bk')]; o.tv = [b[1].querySelector('.v').textContent, selo(b[1]), /meta até agora 1/.test(b[0].innerText) || b[0].innerText]; e.innerHTML = TV.semana(); o.tvSemana = selo(e); e.remove();
    const S = Sqdcp, x = S.dados(S.catalogo.find(z => z.id === 'oee'), {}, '2026-11-15', '2026-11-15', 'x'); o.sqdcp = [x.valor, x.metaNativa, /faltam 15 horas \(3 já passaram/.test(x.nota)];
    o.hora = Engine.computeDay(db(), L[1]).shifts[0].r.metaOp; const rel = oeeReliability([L[1]], Engine.periodResult(db(), [L[1]], {})); o.conf = rel.holes; return o; });
  const s8 = ['80,00%', true];
  conf('Visão geral', T.visao, s8); conf('Visão geral: cartão da situação', T.situacao, true); conf('Lançamento', T.lanc, s8); conf('Lançamento: resumo recolhido', T.resumo, true);
  conf('Semanal', T.semanal, ['75,29%', true]); conf('Mensal', T.mensal, ['75,29%', true]); conf('Painel', T.painel, ['75,29%', true]); conf('Histórico', T.historico, [true, true]); conf('Gaveta do dia', T.gaveta, [true, true]);
  conf('TV do dia', T.tv, ['80,00%', true, true]); conf('TV da semana', T.tvSemana, true); conf('SQDCP de hoje', T.sqdcp, [80, 80, true]); conf('meta do T1 até agora', T.hora, 1000); conf('confiabilidade: hora que ainda não veio não é falta', T.conf, 0);
  conf('confiabilidade: hora pulada antes do corte é falta (mesmo recorte)', await f.evaluate(() => { const d = dia('2026-11-15', [[6, 14, [800, null, 800]], [14, 22, null]]); por([d]); return oeeReliability([d], Engine.periodResult(db(), [d], {})).holes; }), 1);
  conf('operador: OEE, selo e meta até agora no mesmo recorte', await f.evaluate(async () => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); App.opSel = { date: d.date, shiftId: d.shifts[0].shiftId }; go('shift'); renderNow(); await assenta(); const k = [...document.querySelectorAll('.kpi')].find(k => /^OEE/.test((k.querySelector('.l') || {}).textContent || '')), m = [...document.querySelectorAll('.kpi')].find(k => /^Atendimento/.test((k.querySelector('.l') || {}).textContent || '')); const o = [k && k.querySelector('.v').textContent.trim(), !!k && /faltam 7 horas \(3 já passaram sem lançamento\)/.test(k.innerText), m && m.querySelector('.v').textContent.trim()]; return o; }), ['80,00%', true, '80%']);
  conf('dia passado e dia fechado: nenhum selo nas telas', await f.evaluate(async () => { por([dia('2026-11-13', [[6, 14, [800]], [14, 22, null]]), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [], { status: 'fechado' })]); const o = []; for (const v of ['overview', 'monthly', 'panel', 'history']) { await tela(v); o.push(/faltam? \d+ hora/.test(document.querySelector('#main').innerText)); } return o; }), [false, false, false, false]);

  /* ---------- noite, virada e relógio ---------- */
  await alvo('2026-11-16', 2, 10); const noite = () => dia('2026-11-15', [[6, 14, 800], [22, 30, [800, 800, 800, 800]]]);
  await so('02:10, turno 22–06 h andando: ontem ainda é hoje (9.600 ÷ 12.000)', noite, [80, 60, '02:00', 4, 0]);
  conf('02:10, com o dia seguinte criado: a madrugada conta nele, só até 02:00 (1.600 ÷ 2.000)', await f.evaluate(() => { const a = dia('2026-11-15', [[6, 14, 800], [22, 30, [800, 800, 800, 800]]]), b = dia('2026-11-16', [[6, 14, null]]); por([a, b]); return [med(a), med(b), medL([a, b])[0]]; }), [[80, 80, '00:00', 0, 0], [80, 11.43, '02:00', 12, 0], 80]);
  await alvo('2026-11-16', 6, 1); await so('06:01, o turno da noite acabou: tudo (9.600 ÷ 16.000)', noite, [60, 60, N, N, N]);
  await alvo('2026-11-16', 10, 10); await so('relógio um dia adiantado: dia inteiro', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]), [5, 5, N, N, N]);
  await alvo('2026-11-14', 10, 10); await so('relógio um dia atrasado: dia inteiro', () => dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]), [5, 5, N, N, N]);
  conf('relógio ilegível: dia inteiro', await f.evaluate(async () => { const h = U.today, o = []; try { for (const v of ['', null, 'NaN-NaN-NaN', undefined]) { U.today = () => v; await 0; const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); Engine.bumpConfig(); const r = Engine.computeDay(db(), d); o.push(pc(r.r.oee), !!r.hoje); } } finally { U.today = h; } return o; }), [5, false, 5, false, 5, false, 5, false]);
  /* a pior ordem: o relógio de 15 s da página acaba de passar com "nada em andamento" em 16/11; a tela é desenhada às 23:59 e a virada vem antes da passagem seguinte */
  await alvo('2026-11-16', 0, 1, true); await f.evaluate(async () => { const e = Engine.estadoHoje; let n = 0; await assenta(); Engine.estadoHoje = (...a) => { n++; return e(...a); }; for (let i = 0; i < 1200 && !n; i++) await new Promise(r => setTimeout(r, 50)); Engine.estadoHoje = e; });
  await alvo('2026-11-15', 23, 59); await f.evaluate(async () => { por([dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]); App.month.key = '2026-11'; window.__a = (await tela('monthly'))['OEE']; });
  await alvo('2026-11-16', 0, 1, true); const virou = await f.waitForFunction(() => { const k = [...document.querySelectorAll('.kpi')].find(k => (k.querySelector('.l') || {}).textContent.replace(/i$/, '').trim() === 'OEE'); return k && k.querySelector('.v').textContent.trim() === '5,00%'; }, null, { timeout: 60000 }).then(() => true, () => false);
  conf('tela aberta na virada: 80% e, sozinha, 5%', [await f.evaluate(() => window.__a), virou], ['80,00%', true]);
  /* virada com alguém digitando uma hora: o número digitado continua na tela */
  await alvo('2026-11-15', 23, 59); await f.evaluate(async () => { const d = dia('2026-11-15', [[6, 14, [800]], [14, 22, null]]); por([d]); App.sel.date = d.date; TurnoResumo.escolher(d, d.shifts[0].id); await tela('launch'); const c = document.querySelectorAll('[data-good]')[1]; window.__c = c; c.focus(); c.value = '750'; c.dispatchEvent(new Event('input', { bubbles: true })); });
  await alvo('2026-11-16', 0, 1, true); await f.waitForFunction(() => !__c.isConnected, null, { timeout: 90000 }); await f.evaluate(() => assenta());   /* com o campo em edição o redesenho espera até 15 s */
  conf('virada durante a digitação: o digitado não se perde', await f.evaluate(() => [...document.querySelectorAll('[data-good]')].map(c => c.value).filter(v => v === '750').length), 1);
  conf('sem erro de JavaScript', erros, []);
});
