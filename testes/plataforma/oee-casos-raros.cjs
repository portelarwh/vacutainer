// OEE-CASOS-RAROS (autorização A2, 01/01/2027) · ausência nunca vira zero nem verde. Modo normal (pasta), dados fictícios, resultados escritos à mão.
// Cadastro do gabarito: 1.000 peças/h e meta de OEE 80%. Dia padrão: 10 h (6h às 16h) = 10.000 de capacidade e 8.000 de meta.
//  R1 T1 (5 h) em branco + T2 (5 h) não programado: dia "—" · com outro dia de 8.000: 8.000 ÷ 10.000 = 80% (antes 8.000 ÷ 20.000 = 40%)
//     controles: T1 com 0 digitado = 0% · os dois não programados = 0% · T1 com 4.000 = 4.000 ÷ 10.000 = 40% · só o T2 continua 0%
//  R2 meta de OEE vazia, com PPH: OEE 80% e toda meta "—", sem cor · só um dos dias sem meta: a meta do período também é "—" (a do dia com meta fica 80% e 8.000)
//  R3 6h às 7h toda abonada com 800 digitados: conta igual (8.000 ÷ 9.000 = 88,89%) e um alerta
//  R4 cobertura baixa: lista os dias fechados do período aberto na Produção, não só 7 dias
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = [];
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
    window.tela = async r => { go(r); renderNow(); await new Promise(x => setTimeout(x, 80)); return document.querySelector('#main, main, body').innerText; };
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
  const r4 = await f.evaluate(async S => { const L = [dia('2026-11-02', [S], [], { status: 'fechado', origin: 'manual' }), dia('2026-11-12', [S], [], { status: 'fechado', origin: 'manual' })], q = async (de, ate) => { por(L, de, ate); const t = await tela('pend'), i = t.indexOf('cobertura baixa'); return [Pend.compute().coverage.map(c => c.day.date), i < 0 ? '' : t.slice(i, i + 300)]; };
    return [await q('2026-11-01', '2026-11-15'), await q('2026-11-10', '2026-11-15'), await q('2026-11-03', '2026-11-05')]; }, S);
  conf('R4 período de 01/11 a 15/11: os dois dias', r4[0][0], ['2026-11-02', '2026-11-12']); conf('R4 a tela diz o período', /01\/11\/2026.*15\/11\/2026/s.test(r4[0][1]) || r4[0][1], true); conf('R4 período de 10/11 a 15/11: só 12/11', r4[1][0], ['2026-11-12']); conf('R4 período sem dia baixo: nada', r4[2], [[], '']);
  conf('sem erro de JavaScript', erros, []);
})
/* ---------- R5 · Gestão de Gel lê a meta publicada: 80% só com os dois dias com meta; um dia com capacidade e sem meta (ausente ou 0 de resumo antigo) deixa o período sem meta; dia sem capacidade não conta ---------- */
.then(() => abrir('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  const r5 = await f.evaluate(() => { const g0 = GelProd.hj, D = [['2026-11-02', 10000, 0.8], ['2026-11-03', 10000, null], ['2026-11-04', 10000, 0], ['2026-11-05', 0, null], ['2026-11-06', 10000, 0.8]], dia = D.map(x => x[0]);
    GelProd.hj = () => ({ porDia: D.map(([dia, cap, oeeMeta]) => ({ dia, cap, oeeMeta, oee: 0.8, boa: 8000 })), porDiaTurno: [] }); try { return [[0, 4], [0, 3], [0, 1], [0, 2], [1]].map(L => { const d = L.map(i => dia[i]); return [GelProd.metaDe(d), oeeCls(0.8, d)]; }); } finally { GelProd.hj = g0; } });
  conf('R5 Gel: meta do período e cor', r5, [[0.8, 'k-ok'], [0.8, 'k-ok'], [null, ''], [null, ''], [null, '']]); conf('R5 sem erro de JavaScript', erros, []);
})).then(() => { if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok oee-casos-raros'); }).catch(e => { console.error(e); process.exit(1); });
