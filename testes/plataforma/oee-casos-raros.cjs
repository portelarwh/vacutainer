// OEE-CASOS-RAROS (autorização A2, 01/01/2027) · ausência nunca vira zero nem verde. Modo normal (pasta), dados fictícios, resultados escritos à mão.
// Cadastro do gabarito: 1.000 peças/h e meta de OEE 80%. Dia padrão: 10 h (6h às 16h) = 10.000 de capacidade e 8.000 de meta.
//  R1 T1 (5 h) em branco + T2 (5 h) não programado: dia "—" · com outro dia de 8.000: 8.000 ÷ 10.000 = 80% (antes 8.000 ÷ 20.000 = 40%)
//     controles: T1 com 0 digitado = 0% · os dois não programados = 0% · T1 com 4.000 = 4.000 ÷ 10.000 = 40% · só o T2 continua 0%
//  R2 meta de OEE vazia, com PPH: OEE 80% e toda meta "—", sem cor · só um dos dias sem meta: a meta do período também é "—" (a do dia com meta fica 80% e 8.000)
//  R3 6h às 7h toda abonada com 800 digitados: conta igual (8.000 ÷ 9.000 = 88,89%) e um alerta
//  R4 cobertura baixa: lista os dias fechados do período aberto na Produção, não só 7 dias
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = []; let publicados;
require.cache[genPath].exports = async h => { const r = await gen(h), c = r.bases.cad;
  c.catalogos.find(x => x.codigo === '360060').vigencias.forEach(v => { v.pphNominal = 1000; });
  c.metasOee.filter(m => m.familia === 'SST').forEach(m => m.vigencias.forEach(v => { v.pph = 1000; v.oeeMetaPct = 80; })); return r; };
const abrir = require('./pasta-ficticia.cjs');
const a6 = v => typeof v === 'number' ? Math.round(v * 1e6) / 1e6 + 0 : v && typeof v === 'object' ? Array.isArray(v) ? v.map(a6) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, a6(x)])) : v;
const conf = (nome, obtido, esperado) => { try { assert.deepEqual(a6(obtido), a6(esperado)); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(obtido) + ' · esperado ' + JSON.stringify(esperado)); } };
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  await f.evaluate(() => {
    const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length > 1), cod = c => db().downtimeCodes.find(x => x.code === c).id, cat = db().catalogs.find(c => c.code === '360060').id; let n = 0;
    /* turnos: [início h, fim h, boa por hora (número, null ou lista), extras] · paradas: [código, início h, fim h, extras] */
    window.dia = (date, turnos, evs = [], ex = {}) => { const id = 'cr' + (++n);
      return Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'em lançamento', scrapMode: 'shift', scrapDay: null, foraTurno: undefined,
        events: evs.map(([c, a, b, x], i) => ({ id: id + 'e' + i, codeId: cod(c), start: a * 60, end: b * 60, minutes: null, productionShiftId: null, note: 'prova', ...x })),
        shifts: turnos.map(([a, b, g, o = {}], k) => ({ ...structuredClone(modelo.shifts[k]), id: id + 's' + k, snap: { ...modelo.shifts[k].snap, start: U.hhmm(a * 60), end: U.hhmm(b * 60) }, initialCatalogId: cat, scrap: null, gelScrap: undefined, summary: null, sqdcp: undefined, off: false, offType: null, status: 'em lançamento',
          intervals: Array.from({ length: b - a }, (_, i) => ({ id: id + 's' + k + 'i' + i, start: (a + i) * 60, end: (a + i + 1) * 60, catalogId: cat, good: Array.isArray(g) ? g[i] : g, note: '', kind: 'padrão' })), ...o })) }, ex); };
    window.por = (dias, de = '2026-11-01', ate = '2026-11-15') => { db().productionDays = dias; Engine.bumpConfig(); Object.assign(App.filters, { from: de, to: ate, shiftId: '', catalogId: '' }); App.prefs.kcOff = []; App.prefs.grpSub = { ...(App.prefs.grpSub || {}), history: 'history' }; };
    window.lido = q => { const d = db(), r = Engine.periodResult(d, d.productionDays, q || {}); return { oee: r.oee, boa: r.good, cap: r.cap, metaOee: r.oeeTarget, meta: r.metaOp, atend: r.attain, gap: r.oeeGap, cor: [r.semOee, r.semAttain] }; };
    window.pub = () => { const e = Exports.build(db(), '2026-11-15'); return e; };
    /* o período da casca, retido enquanto há janela aberta (NAV-04b), pode chegar durante a espera: repõe o do caso e lê no mesmo passo */
    window.tela = async r => { const de = App.filters.from, ate = App.filters.to, sel = { ...App.sel }; go(r); renderNow(); await new Promise(x => setTimeout(x, 80)); Object.assign(App.filters, { from: de, to: ate }); Object.assign(App.sel, sel); renderNow(); return document.querySelector('#main, main, body').innerText; };
    window.turno = c => ({ shiftId: db().shifts.find(x => x.code === c).id });
    window.NP = { off: true, offType: 'np' };
  });
  const S = [6, 16, 800];

  /* ---------- R1 ---------- */
  const r1 = await f.evaluate(async S => { const o = {}, T1 = [6, 11, null], T2 = [11, 16, null, NP], cheio = dia('2026-11-10', [S]);
    por([dia('2026-11-11', [T1, T2])]); o.so = lido().oee; o.t1 = lido(turno('T1')).oee; o.t2 = lido(turno('T2')).oee; o.fora = Engine.foraDoOee(db(), db().productionDays).length; o.foraT2 = Engine.foraDoOee(db(), db().productionDays, turno('T2')).length;
    const e = pub(), x = e.porDia[0]; o.pub = [x.semLancamento, x.oee, x.boa, x.metaOp, x.cap]; o.pubT = e.porDiaTurno.map(t => [t.turno, t.oee, t.semLancamento || false]); o.mes = e.porMes.length;
    const X = Exporter.tables(db().productionDays); o.excel = X.Resumo[1].slice(6).filter(v => typeof v === 'number').length;
    por([cheio, dia('2026-11-11', [T1, T2])]); o.dois = lido().oee; o.mesDois = pub().porMes[0].oee; o.rep = OeeReal.periodo(db().productionDays).rep;
    por([dia('2026-11-15', [T1, T2])]); o.hoje = lido().oee;
    por([dia('2026-11-11', [[6, 11, 0], T2])]); o.zero = lido().oee; por([dia('2026-11-11', [[6, 11, null, NP], T2])]); o.np = lido().oee; por([dia('2026-11-11', [[6, 11, 800], T2])]); o.lanc = lido().oee; return o; }, S);
  conf('R1 dia com T1 em branco e T2 não programado: sem número', r1.so, null); conf('R1 T1 sem número e T2 0%', [r1.t1, r1.t2], [null, 0]); conf('R1 o aviso lista o dia; no recorte do T2, não', [r1.fora, r1.foraT2], [1, 0]);
  conf('R1 resumo publicado: dia sem lançamento', r1.pub, [true, null, null, null, null]); conf('R1 resumo por turno', r1.pubT, [['T1', null, true], ['T2', 0, false]]); conf('R1 mês sem o dia', r1.mes, 0); conf('R1 Excel sem número', r1.excel, 0);
  conf('R1 com outro dia: 80% na tela, no mês e no reportado', [r1.dois, r1.mesDois, r1.rep], [0.8, 0.8, 0.8]); conf('R1 hoje', r1.hoje, null);
  conf('R1 controles: zero digitado 0%, tudo não programado 0%, T1 lançado 40%', [r1.zero, r1.np, r1.lanc], [0, 0, 0.4]);

  /* ---------- R2 ---------- */
  const r2 = await f.evaluate(async S => { const o = {}, guarda = db().targets, sem = de => { db().targets = guarda.flatMap(t => de ? [{ ...t, validTo: '2026-11-10' }, { ...t, id: t.id + 'v', validFrom: '2026-11-11', validTo: null, oee: null, intervalBoard: null }] : [{ ...t, oee: null, intervalBoard: null }]); };
    const col = (T, aba, n, l = 1) => T[aba][l][T[aba][0].indexOf(n)];
    try {
      sem(); const d = dia('2026-11-11', [S]); por([d]); o.r = lido(); const c = Engine.computeDay(db(), d); o.dia = [c.officialDaily, c.r.devMeta]; o.hora = [c.flat[3].metaOp, c.flat[3].metaOrigOp, c.flat[3].devHour, c.flat[3].devCum, c.flat[3].cumMetaAdj, c.flat[3].sem];
      const e = pub(), x = e.porDia[0], t = e.porDiaTurno[0], m = e.porMes[0], k = e.porDiaCatalogo[0]; o.pub = [x.oee, x.oeeMeta, x.metaOp, x.metaDec, t.oeeMeta, t.metaOp, t.metaDec, m.oeeMeta, m.metaOp, m.atendimento, k.metaOp]; o.kpi = e.kpis.slice(0, 2).map(z => [z[1], z[2], z[3]]);
      const X = Exporter.tables([d]); o.excel = ['meta_operacional', 'meta_diaria_oficial', 'atendimento', 'oee_meta'].map(n => X.Resumo[0].includes(n) ? col(X, 'Resumo', n) : 'sem coluna'); o.excelHora = X['Hora a hora'][1].slice(7, 10).concat(X['Hora a hora'][1][11], X['Hora a hora'][1].slice(16, 20)); o.excelTurno = X.Turnos[1].slice(13, 16);
      o.sq = Sqdcp.dados(Sqdcp.catalogo.find(z => z.id === 'boa'), {}, '2026-11-01', '2026-11-14', 'x').metaNativa ?? null;
      App.hist.open.add('2026'); App.hist.open.add('2026-11'); App.hist.open.add('2026-11|2026-11-09'); await tela('history'); o.hist = [...document.querySelectorAll('.tree tbody tr')].map(z => [z.children[3], z.children[4], z.children[6]].map(w => w.innerText.trim()));
      App.sel.date = d.date; App.sel.lineId = 'line_vac'; o.telas = []; for (const v of ['overview', 'weekly', 'monthly', 'panel', 'hourly', 'launch']) { App.week.start = '2026-11-09'; App.month.key = '2026-11'; const tx = (await tela(v)).replace(/\s+/g, ' '); const z = tx.match(/.{0,30}\b[Mm]eta(?: OEE| ponderada| do dia| diária oficial| até agora)?:? 0(?:,0+)?(?:%| |$).{0,20}/); if (z) o.telas.push(v + ': ' + z[0]); }
      sem('2026-11-11'); por([dia('2026-11-10', [S]), dia('2026-11-11', [S])]); o.mix = lido(); o.comMeta = (r => [r.oeeTarget, r.metaOp, r.semOee])(Engine.computeDay(db(), db().productionDays[0]).r); o.mixMes = (z => [z.oeeMeta, z.metaOp, z.atendimento])(pub().porMes[0]);
    } finally { db().targets = guarda; Engine.bumpConfig(); }
    /* dia todo abonado: capacidade 0 e meta 0 de verdade */
    const ab = dia('2026-11-11', [[6, 8, null], [8, 16, 800]], [['RTB', 6, 8, { abono: true }]]); por([ab]); o.abon = (c => [c.flat[0].metaOp, c.r.metaOp, c.officialDaily])(Engine.computeDay(db(), ab)); return o; }, S);
  conf('R2 meta vazia: OEE 80% e metas ausentes, sem cor', r2.r, { oee: 0.8, boa: 8000, cap: 10000, metaOee: null, meta: null, atend: null, gap: null, cor: ['sem', 'sem'] });
  conf('R2 meta diária e diferença', r2.dia, [null, null]); conf('R2 hora a hora', r2.hora, [null, null, null, null, null, 'sem']);
  conf('R2 resumo publicado (dia, turno, mês, catálogo)', r2.pub, [0.8, null, null, null, null, null, null, null, null, null, null]); conf('R2 cartões do resumo', r2.kpi, [['80,00%', 'sem meta', ''], ['—', '8 mil boas', '']]);
  conf('R2 Excel: Resumo', r2.excel, [null, null, null, null]); conf('R2 Excel: Turnos (meta, OEE, meta de OEE)', r2.excelTurno, [null, 0.8, null]); conf('R2 Excel: Hora a hora', r2.excelHora, Array(8).fill(null));
  conf('R2 SQDCP', r2.sq, null); conf('R2 Histórico: meta, atendimento e meta de OEE', r2.hist.length > 2 && r2.hist.every(l => l.every(v => v === '—')) || r2.hist, true); conf('R2 nenhuma tela escreve meta 0', r2.telas, []);
  conf('R2 um dia sem meta: meta do período ausente, sem cor', r2.mix, { oee: 0.8, boa: 16000, cap: 20000, metaOee: null, meta: null, atend: null, gap: null, cor: ['sem', 'sem'] }); conf('R2 o dia com meta não muda', r2.comMeta, [0.8, 8000, 'ok']); conf('R2 mês publicado', r2.mixMes, [null, null, null]);
  conf('R2 hora toda abonada: meta 0 de verdade; o dia, 6.400 arredondado para 7.000', r2.abon, [0, 7000, 7000]);

  /* ---------- R3 ---------- */
  const r3 = await f.evaluate(async S => { const o = {}, al = d => Engine.computeDay(db(), d).msgs.filter(m => m.level === 'alerta' && /toda abonada/.test(m.msg)).map(m => m.msg), AB = [['RTB', 6, 7, { abono: true }]], v = g => [6, 16, [g, 800, 800, 800, 800, 800, 800, 800, 800, 800]];
    const d = dia('2026-11-11', [v(800)], AB); por([d]); o.r = [lido().boa, lido().cap, lido().oee]; o.al = al(d); o.chk = Actions.closingCheck(db(), d, null).msgs.filter(m => /toda abonada/.test(m.msg)).length;
    o.dec = Decide.items().some(x => /11\/11.*alerta/.test(x.txt)); o.pend = /Produção em hora abonada/.test(await tela('pend')); o.badge = Pend.compute().errors.length; por([d], '2026-11-12'); o.pendFora = /Produção em hora abonada/.test(await tela('pend'));
    o.sem = [[v(null), AB], [v(0), AB], [S, [['RTB', 6, 6.5, { abono: true }]]], [S, [['FME', 6, 7]]]].map(([t, e]) => { const x = dia('2026-11-11', [t], e); por([x]); return al(x).length; });
    const c = db().catalogs.find(z => z.code === '360060').id, m = dia('2026-11-11', [[6, 16, null]], [['RTB', 6, 16, { abono: true, dayLevel: true, nivel: 'dia' }]], { modoLanc: 'dia', lancDia: { catalogId: c, good: 800 } }); por([m]); o.dia = al(m).length; return o; }, S);
  conf('R3 a conta não muda: 8.000, 9.000 e 88,89%', r3.r, [8000, 9000, 8000 / 9000]); conf('R3 um alerta, com a hora e a quantidade', r3.al.length === 1 && /06:00/.test(r3.al[0]) && /800/.test(r3.al[0]) || r3.al, true);
  conf('R3 conferência, ação prioritária e Pendências mostram; não é erro; fora do período, não', [r3.chk, r3.dec, r3.pend, r3.badge, r3.pendFora], [1, true, true, 0, false]);
  conf('R3 controles sem alerta: em branco, zero, meia hora, parada comum', r3.sem, [0, 0, 0, 0]); conf('R3 dia lançado pelo total, todo abonado', r3.dia, 1);

  /* ---------- R4 ---------- */
  const r4 = await f.evaluate(async S => { const L = [dia('2026-11-02', [S], [], { status: 'fechado', origin: 'manual' }), dia('2026-11-12', [S], [], { status: 'fechado', origin: 'manual' })], q = async (de, ate) => { por(L, de, ate); const t = await tela('pend'), i = t.indexOf('cobertura baixa'); Object.assign(App.filters, { from: de, to: ate }); return [Pend.compute().coverage.map(c => c.day.date), i < 0 ? '' : t.slice(i, i + 300)]; };
    return [await q('2026-11-01', '2026-11-15'), await q('2026-11-10', '2026-11-15'), await q('2026-11-03', '2026-11-05')]; }, S);
  conf('R4 período de 01/11 a 15/11: os dois dias', r4[0][0], ['2026-11-02', '2026-11-12']); conf('R4 a tela diz o período', /01\/11\/2026.*15\/11\/2026/s.test(r4[0][1]) || r4[0][1], true); conf('R4 período de 10/11 a 15/11: só 12/11', r4[1][0], ['2026-11-12']); conf('R4 período sem dia baixo: nada', r4[2], [[], '']);
  /* ---------- R6 · devolução do caçador: dia sem vigência, hoje misto, T1 abonado, quadro, motivo com a data ---------- */
  const r6 = await f.evaluate(async S => { const o = {}, guarda = db().targets, g0 = guarda.map(t => ({ ...t, validFrom: '2026-01-01', validTo: null, intervalBoard: null })), C = (d, g = 800) => dia(d, [[6, 11, g], [11, 16, g]], [], { status: 'fechado' });
    /* falta a meta só nos dias D: 'oee' = vigência com OEE vazio; 'nada' = nenhuma vigência (capacidade 0) */
    const falta = (D, modo) => { let T = g0; for (const d of D) T = T.flatMap(t => d < t.validFrom || (t.validTo && d > t.validTo) ? [t] : [{ ...t, validTo: U.addDays(d, -1) }, ...(modo === 'oee' ? [{ ...t, id: t.id + d, validFrom: d, validTo: d, oee: null }] : []), { ...t, id: t.id + 'x' + d, validFrom: U.addDays(d, 1) }]); db().targets = T; Engine.bumpConfig(); };
    const hojeD = '2026-11-15', catGuarda = db().catalogs.slice(); window.EXPORTS = {};
    try {
      const mes = ['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13'].map(d => C(d));
      por(mes); falta([], 'oee'); o.ok = foraOeeTxt(db().productionDays, {}); EXPORTS.ok = pub();
      falta(['2026-11-10'], 'nada'); o.nada = lido(); o.nadaMes = (z => [z.oeeMeta, z.metaOp, z.atendimento])(pub().porMes[0]); o.nadaTxt = foraOeeTxt(db().productionDays, {}); EXPORTS.nada = pub();
      falta(['2026-11-10'], 'oee'); EXPORTS.vazia = pub(); falta(['2026-11-09', '2026-11-10', '2026-11-11', '2026-11-12'], 'oee'); o.quatro = foraOeeTxt(db().productionDays, {}).split('. ')[0];
      /* zero digitado sem vigência não produziu nada: não é furo */
      por([C('2026-11-09'), C('2026-11-10', 0)]); falta(['2026-11-10'], 'nada'); o.zeroNada = lido().metaOee;
      /* motivo em cada saída do dia 10/11 */
      const d10 = C('2026-11-10'); por([C('2026-11-09'), d10], '2026-11-09', '2026-11-10'); falta(['2026-11-10'], 'oee'); const M = '1 dia sem meta: 10/11', L = o.semMotivo = [], ver = (n, t) => { if (!String(t).replace(/\s+/g, ' ').includes(M)) L.push(n); }, cx = h => { const e = document.createElement('div'); e.innerHTML = h; return e.textContent; };
      App.sel.date = d10.date; App.sel.lineId = 'line_vac'; App.week.start = '2026-11-09'; App.month.key = '2026-11'; App.opSel = { date: d10.date, shiftId: d10.shifts[0].shiftId };
      for (const v of ['overview', 'weekly', 'monthly', 'history', 'panel', 'launch', 'hourly', 'shift']) ver(v, await tela(v));
      openDayDrawer(d10); ver('janela do dia', document.querySelector('.drawer').textContent); App.drawer.close();
      const base = { date: d10.date, psId: d10.shifts[0].id, week: '2026-11-09', month: '2026-11', view: rpState().view, from: '2026-11-09', to: d10.date }, mod = m => cx(m.kpis.map(k => `${k.l} ${k.v} ${k.s || ''} `).join('') + m.blocks.map(b => b.html).join(' ') + (m.auto || ''));
      for (const t of RP_TYPES.map(z => z[0]).filter(t => !['tables', 'plan'].includes(t))) ver('relatório ' + t, mod(rpModel({ type: t, ...base })));
      for (const m of RpTab.MODELOS.map(z => z[0]).filter(m => !['paradas', 'lotes'].includes(m))) ver('tabela ' + m, mod(rpModel({ type: 'tables', tab: { mod: m, from: '2026-11-09', to: d10.date, wd: [], turno: '', fam: '', cat: '' } })));
      for (const k of ['day', 'shift']) { const R = EnviarRel.preparar(d10, k, d10.shifts[0].id), m = rpModel(R), g = App.rep; R.model = m; App.rep = R; const c = { M: m, sum: m.auto, note: '' }; ver('e-mail ' + k, cx(await EmailDia.html(c, false, EmailDia.lay(k).map(z => ({ ...z, on: true }))))); ver('texto ' + k, EmailDia.texto(c)); App.rep = g; }
      ver('TV dia', cx(TV.dia(d10))); ver('TV hora', cx(TV.hora(d10))); const X = Exporter.tables([d10]); ver('Excel Resumo', JSON.stringify(X.Resumo)); ver('Excel Turnos', JSON.stringify(X.Turnos));
      ver('SQDCP', Sqdcp.dados(Sqdcp.catalogo.find(z => z.id === 'oee'), {}, '2026-11-09', '2026-11-14', 'x').nota);
      /* quadro hora a hora com OEE vazio: a hora não fica verde com o dia em "—" */
      const q = Array.from({ length: 10 }, (_, i) => ({ start: (6 + i) * 60, end: (7 + i) * 60, target: 800 })); db().targets = g0.map(t => ({ ...t, oee: null, intervalBoard: q })); Engine.bumpConfig(); { const c = Engine.computeDay(db(), d10), h = c.flat[2]; o.quadro = [h.metaOp, h.attain, h.sem, c.r.metaOp, c.shifts[0].r.semAttain]; }
      db().targets = g0.map(t => ({ ...t, intervalBoard: q })); Engine.bumpConfig(); { const c = Engine.computeDay(db(), d10), h = c.flat[2]; o.quadroOk = [h.metaOp, h.attain, h.sem]; }
      /* T1 todo abonado em branco + T2 não programado: nada falta lançar; conta como 0% */
      db().targets = g0; const ab = h => dia('2026-11-11', [[6, 11, null], [11, 16, null, NP]], [['RTB', 6, h, { abono: true }]]); por([ab(11)]); o.abTudo = [lido().oee, lido().cap]; por([ab(10)]); o.abParte = lido().oee;
      /* hoje, 9h: T1 (6h às 9h) com meta e 770 por hora; T2 (9h às 16h) de um catálogo sem meta de OEE, 2 horas lançadas. À mão: 5 × 770 ÷ 5.000 = 77%; o dia inteiro daria 3.850 ÷ 10.000 = 38,5% */
      const k2 = { ...structuredClone(db().catalogs.find(c => c.code === '360060')), id: 'cat_x', code: '999999', familyId: 'fam_x', pph: 1000 }; db().catalogs.push(k2); db().targets = g0.concat([{ ...g0[0], id: 'tx', familyId: 'fam_x', catalogId: 'cat_x', oee: null, pph: 1000 }]);
      const h = dia(hojeD, [[6, 9, 770], [9, 16, [770, 770, null, null, null, null, null]]]); h.shifts[1].initialCatalogId = 'cat_x'; h.shifts[1].intervals.forEach(i => { i.catalogId = 'cat_x'; }); por([h]); const e = EXPORTS.hoje = pub(), z = e.porDia[0]; o.hoje = [z.oee, z.hoje && z.hoje.oee, z.hoje && z.hoje.metaOp, 'metaCor' in (z.hoje || {}), vacOeeHoje(e, e.geradoEmPlanta || '2026-11-15T12:30').porDia[0].oee];
      /* R9 · noite de 12/11 (22h às 6h, 700/h) sem meta; 13/11 com todas: 16 h × 800 = 12.800 → 13.000 */
      const cx2 = (d, i) => { d.shifts[i].initialCatalogId = 'cat_x'; d.shifts[i].intervals.forEach(v => { v.catalogId = 'cat_x'; }); return d; }, fe = { status: 'fechado', origin: 'manual' };
      const n12 = cx2(dia('2026-11-12', [[6, 14, 800], [22, 30, 700]], [], fe), 1), n13 = dia('2026-11-13', [[6, 14, 800], [14, 22, 700]], [], fe); por([n12, n13], '2026-11-12', '2026-11-13');
      { const c = Engine.computeDay(db(), n13), P = (D, q) => { const r = Engine.periodResult(db(), D, q || {}); return [r.oeeTarget, r.metaOp, (r.semMetaDias || []).join()]; }; o.noite = [c.vem.agg.good, c.officialDaily, c.r.oeeTarget, c.r.semMetaDias || null]; o.noite12 = [Engine.computeDay(db(), n12).officialDaily, P([n12])[2]]; o.noitePer = [P([n13]), P([n12, n13]), P([n13], turno('T1'))];
        EXPORTS.noite = pub(); o.noitePub = EXPORTS.noite.porDia.map(z => z.semMetaDias || null); App.sel.date = n13.date; App.sel.lineId = 'line_vac'; const X = Exporter.tables([n13]); o.noiteTela = [/1 turno fora da meta: 12\/11/, /(sem|fora da) meta: 13\/11/].map(x => x.test(JSON.stringify(X.Resumo))); for (const v of ['hourly', 'launch']) { const t = await tela(v); o.noiteTela.push(/1 turno fora da meta: 12\/11/.test(t), /(sem|fora da) meta: 13\/11/.test(t)); }
        /* as duas noites sem meta: os dois dias aparecem, sem repetir */ por([n12, cx2(structuredClone(n13), 1)], '2026-11-12', '2026-11-13'); const D = db().productionDays; o.noiteDois = [P(D)[2], Engine.computeDay(db(), D[1]).officialDaily]; }
      /* R10 · importado do RELATÓRIO sem catálogo: as telas que separam por catálogo abrem. 6.000 por turno em 8 h: 12.000 ÷ 16.000 = 75%, meta 80% */
      const fam = db().catalogs.find(c => c.code === '360060').familyId, im = (oee, d = dia('2026-11-13', [[6, 14, 800], [14, 22, 700]], [], { status: 'fechado', origin: 'importação' })) => { d.shifts.forEach(s => { s.intervals = []; s.summary = { source: 'RELATÓRIO', segments: [{ familyId: fam, catalogId: null, pph: 1000, oee, grossMin: 480, deductMin: 0, good: 6000, scrap: 5 }] }; }); return d; };
      o.imp = []; for (const m of [0.8, null]) { por([im(m)], '2026-11-13', '2026-11-13'); App.week.start = '2026-11-09'; App.month.key = '2026-11'; const c = A.byCatalog(db().productionDays).map(x => [x.r.oee, x.r.oeeTarget, x.r.semOee]); for (const v of ['overview', 'weekly', 'monthly', 'panel', 'history']) { const t = (await tela(v)).match(/Não foi possível montar[^\n]*/); if (t) c.push(v + ': ' + t[0]); } o.imp.push(c); }
      o.negativos = []; JSON.stringify(EXPORTS, (k, v) => { if (/meta/i.test(k) && typeof v === 'number' && v < 0) o.negativos.push(k + '=' + v); return v; });
    } finally { db().targets = guarda; db().catalogs.splice(0, db().catalogs.length, ...catGuarda); Engine.bumpConfig(); }
    o.EXPORTS = JSON.parse(JSON.stringify(EXPORTS)); return o; }, S);
  publicados = r6.EXPORTS;
  conf('R6 sem falta de meta, nenhum aviso', r6.ok, ''); conf('R6 dia sem vigência nenhuma, com produção: a meta do período é ausente, sem cor', [r6.nada.boa, r6.nada.cap, r6.nada.metaOee, r6.nada.meta, r6.nada.atend, r6.nada.cor], [40000, 40000, null, null, null, ['sem', 'sem']]); conf('R6 mês publicado', r6.nadaMes, [null, null, null]);
  conf('R6 aviso diz quantos e quais', /^1 dia sem meta: 10\/11\./.test(r6.nadaTxt) || r6.nadaTxt, true); conf('R6 até 3 datas e o resto', r6.quatro, '4 dias sem meta: 09/11, 10/11, 11/11 +1'); conf('R6 zero digitado sem vigência não apaga a meta', r6.zeroNada, 0.8);
  conf('R6 toda saída com meta "—" diz o motivo e o dia', r6.semMotivo, []); conf('R6 quadro com OEE vazio: hora e turno sem meta e sem cor', r6.quadro, [null, null, 'sem', null, 'sem']); conf('R6 quadro com OEE: 800 de 800, verde', r6.quadroOk, [800, 1, 'ok']);
  conf('R6 T1 todo abonado e T2 não programado: 0% em 5.000', r6.abTudo, [0, 5000]); conf('R6 T1 abonado em parte: falta lançar', r6.abParte, null); /* D03 (01/01/2027): turno inteiro sem meta sai da conta da meta; 3 h × 800 = 2.400 → 3.000 do T1 */ conf('R6 hoje com T2 sem meta: 77% até agora, meta só do T1, com metaCor', r6.hoje, [0.385, 0.77, 3000, true, 0.77]); conf('R6 nenhuma meta negativa publicada', r6.negativos, []);
  /* D03 (01/01/2027): a noite inteira sem meta sai da meta dos dois dias. À mão: 12/11 só o T1, 8 h × 800 = 6.400 → 7.000; 13/11, 12.800 → 13.000 */ conf('R9 dia 13: 4.200 da noite; meta diária 13.000; meta de OEE 80%', r6.noite, [4200, 13000, 0.8, null]); conf('R9 dia 12: meta só do T1', r6.noite12, [7000, '']); conf('R9 período de 13, de 12 a 13 e T1 do dia 13', r6.noitePer, [[0.8, 13000, ''], [0.8, 20000, ''], [0.8, 8000, '']]);
  conf('R9 resumo publicado diz o dia', r6.noitePub, [null, null]); conf('R9 Excel, Hora a hora e Lançamento nomeiam 12/11, nunca 13/11', r6.noiteTela, [true, false, true, false, true, false]); conf('R9 as duas noites sem meta', r6.noiteDois, ['', 7000]);
  conf('R10 importado sem catálogo: telas abrem; com meta e sem meta', r6.imp, [[[0.75, 0.8, 'warn']], [[0.75, null, 'sem']]]);

  /* ---------- R7 · Pendências com período longo: 60 dias, 10 à vista, por mês; mostrar mais não refaz a conta ---------- */
  const r7 = await f.evaluate(async S => { const ini = '2026-09-17', L = Array.from({ length: 60 }, (_, i) => dia(U.addDays(ini, i), [S], [['RTB', 6, 7, { abono: true }]], { status: 'fechado', origin: 'manual' })); por(L, ini, '2026-11-15'); await tela('pend');
    const vis = () => [...document.querySelectorAll('[data-pmeses]')].map(c => [...c.querySelectorAll('[data-pit]')].filter(x => x.getClientRects().length).length), o = { antes: vis(), meses: [...document.querySelectorAll('[data-pmeses] h4')].filter(x => x.getClientRects().length).map(x => x.textContent) }, c0 = Pend.compute, e0 = Engine.computeDay; let n = 0; Pend.compute = function () { n++; return c0.apply(this, arguments); };
    try { const b = () => document.querySelector('[data-pmais]'); if (b()) { o.txt = b().textContent; b().click(); o.um = vis()[0]; o.txt2 = b().textContent; b().click(); o.dois = vis()[0]; } } finally { Pend.compute = c0; } o.contas = n;
    let k = 0; Engine.computeDay = function () { k++; return e0.apply(this, arguments); }; try { por(L, ini, '2026-11-15'); k = 0; Pend.compute().count; const so = k; Pend.compute().coverage.length; o.selo = k - so > so; } finally { Engine.computeDay = e0; } return o; }, S);
  conf('R7 10 dias à vista em cada lista', r7.antes, [10, 10]); conf('R7 só o mês mais novo no começo', r7.meses.length === 2 && r7.meses.every(t => /15 dia/.test(t)) || r7.meses, true); conf('R7 mostrar mais: 40, depois 60, sem nova conta', [r7.txt, r7.um, r7.txt2, r7.dois, r7.contas], ['Mostrar mais (50)', 40, 'Mostrar mais (20)', 60, 0]); conf('R7 o selo da barra não percorre o período', r7.selo, true);
  conf('sem erro de JavaScript', erros, []);
})
/* ---------- R5 · Gestão de Gel lê a meta publicada: 80% só com os dois dias com meta; um dia com capacidade e sem meta (ausente ou 0 de resumo antigo) deixa o período sem meta; dia todo abonado (capacidade e meta 0) não conta; dia com produção e sem vigência (capacidade 0, meta ausente) também deixa sem meta ---------- */
.then(() => abrir('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  const r5 = await f.evaluate(() => { const g0 = GelProd.hj, D = [['2026-11-02', 10000, 0.8], ['2026-11-03', 10000, null], ['2026-11-04', 10000, 0], ['2026-11-05', 0, null, 0], ['2026-11-06', 10000, 0.8], ['2026-11-07', 0, null, null]], dia = D.map(x => x[0]);
    GelProd.hj = () => ({ porDia: D.map(([dia, cap, oeeMeta, metaOp]) => ({ dia, cap, oeeMeta, metaOp, metaDec: metaOp, oee: 0.8, boa: 8000 })), porDiaTurno: [] }); try { return [[0, 4], [0, 3], [0, 1], [0, 2], [1], [0, 5], [5]].map(L => { const d = L.map(i => dia[i]); return [GelProd.metaDe(d), oeeCls(0.8, d)]; }); } finally { GelProd.hj = g0; } });
  const proprio = await f.evaluate(() => { const g0 = GelProd.hj, p0 = vacCad.param; GelProd.hj = () => ({ porDia: [{ dia: '2026-11-07', cap: 0, oeeMeta: null, metaOp: null, metaDec: null, boa: 8000 }], porDiaTurno: [] }); vacCad.param = function (k) { return k === 'gel.ritmo' ? { oeeMeta: 70 } : p0.apply(this, arguments); }; try { return [oeeMeta(['2026-11-07']), oeeCls(0.8, ['2026-11-07'])]; } finally { GelProd.hj = g0; vacCad.param = p0; } });
  conf('R5 Gel: a meta própria preenchida continua valendo', proprio, [0.7, 'k-ok']);
  conf('R5 Gel: meta do período e cor', r5, [[0.8, 'k-ok'], [0.8, 'k-ok'], [null, ''], [null, ''], [null, ''], [null, ''], [null, '']]); conf('R5 sem erro de JavaScript', erros, []);
}))
/* ---------- R8 · Administração: o resumo publicado nos casos R6. À mão: 5 dias × 8.000 = 40.000 de boa; 50.000 de capacidade = 80% (no dia sem vigência, a capacidade e o OEE do dia não existem: 32.000 ÷ 40.000) ---------- */
.then(() => abrir('portal', 'Módulo Administração', async (f, p, erros) => { await f.waitForFunction(() => typeof kpisPer === 'function' && Cad.D && MOD.data.oee);
  const r8 = await f.evaluate(async E => { const o = {}, D0 = MOD.data, per = (a, b) => { Object.assign(Per, { sel: 'custom', de: a, ate: b }); return kpisPer('oee').kpis.slice(0, 2).map(k => k.slice(1)); };
    try { for (const k of ['ok', 'nada', 'vazia']) { MOD.data = { ...D0, oee: { ...D0.oee, erro: null, ex: E[k] } }; const x = o[k] = { per: per('2026-11-09', '2026-11-13') };
        News.modo = 'livre'; Object.assign(News, { de: '2026-11-09', ate: '2026-11-13' }); const N = newsDoc(); x.boletim = N.blocos.find(b => b.tipo === 'kpis').itens.slice(0, 2).map(z => z.slice(1)); x.frase = (JSON.stringify(N.blocos).match(/OEE de [^."]*/) || [''])[0];
        Object.assign(Reu, { dia: '2026-11-10', rec: 'dia' }); const m = document.createElement('div'); document.body.append(m); viewReuniao(m); x.reuniao = (m.innerText.match(/\d+ dias? sem meta: [\d/, +]+/g) || []).length; m.remove(); }
      MOD.data = { ...D0, oee: { ...D0.oee, erro: null, ex: E.noite } }; o.noite = [per('2026-11-13', '2026-11-13')[0][1], per('2026-11-12', '2026-11-13')[0][1]];
      const H = E.hoje; MOD.data = { ...D0, oee: { ...D0.oee, erro: null, ex: H } }; o.hoje = per('2026-11-15', '2026-11-15')[0][0];
      /* ficha do dia: o motivo da meta e o desvio do gel na unidade certa (190 de 200 kg = -5%) */
      const dados = () => { vacFicha._S.dados = { oee: { estado: 'pasta', pasta: 'teste', geradoEm: E.vazia.geradoEm, d: E.vazia }, gel: { estado: 'pasta', pasta: 'teste', geradoEm: E.vazia.geradoEm, d: { porDiaGel: [{ dia: '2026-11-10', tubos: 8000, teoKg: 200, baixadoKg: 190, desvio: -0.05 }] } } }; vacFicha._S.idx = null; }, c0 = vacFicha.carregar; vacFicha.carregar = async () => dados();
      dados(); await vacFicha.abrir('dia', '2026-11-10'); await vacFicha._S.carregando; dados(); document.querySelector('#vacFicha [data-vf-modo="res"]').click(); let tx = ''; for (let i = 0; i < 100 && !/Desvio/.test(tx); i++) { await new Promise(q => setTimeout(q, 50)); tx = document.querySelector('#vacFicha').textContent; } o.ficha = [/Meta OEEsem meta em 10\/11/.test(tx), (tx.match(/Desvio([^A-Z]*)/) || [])[1]]; vacFicha.fechar(); vacFicha.carregar = c0;
      /* relatório da Administração (PDF e Outlook saem do mesmo documento) */
      MOD.data = { ...D0, oee: { ...D0.oee, erro: null, ex: E.nada } }; Object.assign(Per, { sel: 'custom', de: '2026-11-09', ate: '2026-11-13' }); o.rel = /1 dia sem meta: 10\/11/.test(JSON.stringify(relDoc())); } finally { MOD.data = D0; } return o; }, publicados);
  conf('R8 com meta: 80% e verde', r8.ok.per, [['80,0%', 'meta 80,0%', 'good'], ['40.000', 'meta 40.000 · 100,0%', 'good']]);
  conf('R8 dia com meta vazia: sem meta, com o dia, sem cor', r8.vazia.per, [['80,0%', '1 dia sem meta: 10/11', ''], ['40.000', '1 dia sem meta: 10/11', '']]);
  conf('R8 dia sem vigência: o mesmo', r8.nada.per, [['80,0%', '1 dia sem meta: 10/11 · 4 de 5 dias lançados com capacidade', ''], ['40.000', '1 dia sem meta: 10/11', '']]);
  for (const k of ['vazia', 'nada']) { conf('R8 boletim ' + k, r8[k].boletim.map(z => [/^1 dia sem meta: 10\/11/.test(z[1]), /meta \d/.test(z[1]), z[2]]), [[true, false, ''], [true, false, '']]); conf('R8 frase do boletim ' + k, /sem meta: 10\/11/.test(r8[k].frase) || r8[k].frase, true); conf('R8 Reunião diária ' + k, r8[k].reuniao >= 1, true); }
  conf('R8 Reunião sem falta de meta', r8.ok.reuniao, 0); conf('R8 hoje com T2 sem meta: 77%', r8.hoje, '77,0%'); conf('R8 ficha do dia: motivo e desvio do gel em %', r8.ficha, [true, '-5,0%']); conf('R9 Administração: 13/11 e o período nomeiam 12/11', r8.noite.map(t => (t.match(/\d+ turnos? fora da meta: [\d/]+/g) || [t]).join()), ['1 turno fora da meta: 12/11', '1 turno fora da meta: 12/11']); conf('R8 relatório da Administração', r8.rel, true); conf('R8 sem erro de JavaScript', erros, []);
})).then(() => { if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok oee-casos-raros'); }).catch(e => { console.error(e); process.exit(1); });
