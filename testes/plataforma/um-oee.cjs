// N-OEE (26/12/2026) · "duas telas, um número": dia criado e sem lançamento fica fora do OEE em toda tela da Produção, no Excel, no Portal, na casca e no
// pacote do celular. Resultados escritos à mão (1.000 peças/h, meta de OEE 80%; 10 h = 10.000 de capacidade), modo normal (pasta), dados fictícios.
//  G1 dois dias a 8.000 com 60 min de parada + um em branco: OEE 16.000 ÷ 20.000 = 80%; D 1.080 ÷ 1.200 = 90%; meta 16.000; PPH 800
//  G2 dois dias a 8.000 + um com 0 digitado: 16.000 ÷ 30.000 = 53,33% (zero digitado conta)
//  G3 10 h com 8.000 + 5 h com 2.500 + em branco: 10.500 ÷ 15.000 = 70% (a média simples daria 65%)
//  G4 dia 1 com T1 4.000 e T2 em branco, dia 2 com 4.000 + 4.000: total 12.000 ÷ 20.000 = 60%; T1 80%; T2 4.000 ÷ 5.000 = 80%
//  G5 só um dia em branco: sem número · G6 scrap só no T1: OEE 80%, Q 8.000 ÷ 8.100 e selo "parcial" · G7 com abono: 4.800 ÷ 6.000 = 80%
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = [];
/* cadastro fictício do gabarito: 1.000 peças/h e meta de 80% no catálogo 360060 (só neste teste) */
require.cache[genPath].exports = async h => { const r = await gen(h), c = r.bases.cad;
  c.catalogos.find(x => x.codigo === '360060').vigencias.forEach(v => { v.pphNominal = 1000; });
  c.metasOee.filter(m => m.familia === 'SST').forEach(m => m.vigencias.forEach(v => { v.pph = 1000; v.oeeMetaPct = 80; }));
  /* plano próprio de nov/26, o de quando os números do simulador foram anotados: o plano do cenário da demonstração pode mudar sem mexer neste gabarito */
  const it = r.bases.oee.monthPlans[0].versions[0].items; assert.equal(it.length, 1); it[0].qty = 881000; return r; };
const abrir = require('./pasta-ficticia.cjs');
const conf = (nome, obtido, esperado) => { try { assert.deepEqual(obtido, esperado); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(obtido) + ' · esperado ' + JSON.stringify(esperado)); } };
const perto = (nome, obtido, esperado) => conf(nome, obtido == null ? obtido : Math.round(obtido * 1e6) / 1e6, esperado == null ? esperado : Math.round(esperado * 1e6) / 1e6);
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  await f.evaluate(() => {
    const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length > 1), fme = db().downtimeCodes.find(c => c.code === 'FME').id, rtb = db().downtimeCodes.find(c => c.code === 'RTB').id; let n = 0;
    /* turnos: [início h, fim h, boa por hora (número, null ou lista), scrap, extras] */
    window.dia = (date, turnos, evs = [], ex = {}) => { const id = 'uo' + (++n), d = Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'em lançamento', scrapMode: 'shift', scrapDay: null, events: evs.map(([cod, a, b, extra], i) => ({ id: id + 'e' + i, codeId: cod === 'FME' ? fme : rtb, start: a * 60, end: b * 60, note: 'fictícia', ...extra })) });
      d.shifts = turnos.map(([a, b, g, sc = null, o = {}], k) => ({ ...structuredClone(modelo.shifts[k]), id: id + 's' + k, snap: { ...modelo.shifts[k].snap, start: U.hhmm(a * 60), end: U.hhmm(b * 60) }, scrap: sc, sqdcp: undefined, intervals: Array.from({ length: b - a }, (_, i) => ({ id: id + 's' + k + 'i' + i, start: (a + i) * 60, end: (a + i + 1) * 60, catalogId: null, good: Array.isArray(g) ? g[i] : g, note: '', kind: 'padrão' })), ...o }));
      return Object.assign(d, ex); };
    window.por = dias => { const d = db(); d.productionDays = dias; Engine.bumpConfig(); App.filters.from = '2026-11-01'; App.filters.to = '2026-11-15'; App.prefs.kcOff = []; App.prefs.grpSub = { ...(App.prefs.grpSub || {}), history: 'history', stops: 'stops' }; };
    window.lido = q => { const d = db(), r = Engine.periodResult(d, d.productionDays, q || {}); return { oee: r.oee, D: r.D, Q: r.Q, boa: r.good, meta: r.metaOp, atend: r.attain, pph: r.pphReal, scrap: r.scrapAusente ? null : r.scrap, parcial: !!r.scrapParcial }; };
    window.pub = () => { const e = Exports.build(db(), '2026-11-15'); return { mes: e.porMes.find(x => x.mes === '2026-11') || null, ex: { porDia: e.porDia, porDiaTurno: e.porDiaTurno, porMes: e.porMes } }; };
    window.tela = async rota => { if (App.prefs.grpSub && (rota === 'history' || rota === 'stops')) App.prefs.grpSub[rota] = rota; go(rota); renderNow(); await new Promise(r => setTimeout(r, 60)); return Object.fromEntries([...document.querySelectorAll('.kpi')].map(k => [(k.querySelector('.l') || {}).textContent.replace(/i$/, '').trim(), (k.querySelector('.v') || {}).textContent.trim()])); };
    /* números de medida de uma aba do Excel: as primeiras colunas são identificação (data, semana, turno, situação) */
    window.numeros = (T, aba) => { const de = aba === 'Resumo' ? 6 : 5; return T[aba].slice(1).map(l => l.slice(de).filter(v => typeof v === 'number').length); };
    window.num = v => { const m = String(v == null ? '' : v).match(/-?[\d.]+(,\d+)?/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : null; };
  });

  /* ---------- G1 · tela contra tela, gravado na pasta ---------- */
  await f.evaluate(async () => { const S = [6, 16, 800], P = [['FME', 7, 8]], L = [dia('2026-11-10', [S], P), dia('2026-11-11', [S], P), dia('2026-11-12', [[6, 16, null]])];
    Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'um-oee', field: 'dias', before: '', after: '3' }); }); await Store.flush(); por(L); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const g1 = await f.evaluate(async () => { const o = {}, d = db(), dias = d.productionDays;
    o.r = lido(); o.rep = OeeReal.periodo(dias).rep; o.real = OeeReal.periodo(dias).real;
    const v = await tela('overview'); o.vg = [num(v['OEE realizado']), num(v['OEE reportado']), num(v['OEE real']), num(v['Disponibilidade']), num(v['Atendimento ao plano'])]; o.vgAviso = /sem lançamento fora do OEE[^\n]*12\/11/.test(document.body.innerText);
    Object.assign(App.prefs, { panel: { view: 'mine', pre: 'mtd', cmp: false, grp: 'auto' } }); const pn = await tela('panel'); o.painel = [num(pn['OEE do período']), num(pn['Disponibilidade'])]; o.painelReal = Object.entries(pn).filter(([k]) => /OEE re/.test(k)).map(([, v]) => num(v));
    App.month.key = '2026-11'; const m = await tela('monthly'); o.mensal = [num(m['OEE']), num(m['Disponibilidade']), num(m['PPH médio']), num(m['Dias produtivos'])]; o.pior = num(m['Pior dia']); o.realizados = num(m['Dias realizados']);
    App.week.start = '2026-11-09'; const w = await tela('weekly'); o.semanal = [num(w['OEE']), num(w['Dias produtivos'])];
    App.hist.open.add('2026'); App.hist.open.add('2026-11'); App.hist.open.add('2026-11|2026-11-09'); await tela('history'); const linhas = [...document.querySelectorAll('.tree tbody tr')].map(t => [...t.children].map(c => c.innerText.trim())); o.hist = linhas.slice(0, 3).map(c => num(c[5])); o.histVazio = (linhas.find(c => /12\/11/.test(c[0])) || []).slice(2, 8).filter((_, i) => [0, 3, 5].includes(i)); o.histTxt = num((document.body.innerText.match(/OEE ([\d,]+)% \(meta/) || [])[1]);
    const t = TV.day(); const caixa = html => { const e = document.createElement('div'); e.innerHTML = html; return Object.fromEntries([...e.querySelectorAll('.bk')].map(b => [(b.querySelector('.l') || {}).textContent, (b.querySelector('.v') || {}).textContent])); };
    const tv = caixa(TV.dia(t)); o.tvDia = [t.date, tv['OEE'], tv['Produção boa'], tv['Atendimento']]; const combo = Charts.combo, cap = []; Charts.combo = a => { cap.push(a); return ''; }; try { TV.semana(); } finally { Charts.combo = combo; } o.tvSemana = cap[0].bars[0].values;
    const S = Sqdcp, c = id => S.dados(S.catalogo.find(x => x.id === id), {}, '2026-11-01', '2026-11-14', 'x'); o.sqdcp = [c('oee').valor, c('boa').valor, c('atendimento').valor]; o.sqNota = c('oee').nota;
    const X = Exporter.tables(dias), col = (a, n) => X[a][0].indexOf(n); o.excel = { cab: X.Resumo[0], resumo: numeros(X, 'Resumo').map(n => n > 0), turnos: numeros(X, 'Turnos').map(n => n > 0), soma: X.Resumo.slice(1).reduce((s, l) => s + (+l[col('Resumo', 'capacidade_planejada')] || 0), 0) };
    o.pub = pub(); return o; });
  perto('G1 cálculo: OEE 80%', g1.r.oee, 0.8); perto('G1 D 90%', g1.r.D, 0.9); perto('G1 PPH 800', g1.r.pph, 800); conf('G1 boa, meta e atendimento', [g1.r.boa, g1.r.meta, g1.r.atend], [16000, 16000, 1]);
  perto('G1 OEE reportado', g1.rep, 0.8); perto('G1 OEE real', g1.real, 0.8);
  conf('G1 Visão geral: realizado, reportado, real, D e atendimento', g1.vg, [80, 80, 80, 90, 100]); conf('G1 Visão geral avisa o dia 12/11 sem lançamento', g1.vgAviso, true);
  conf('G1 Painel: OEE e D', g1.painel, [80, 90]); conf('G1 Painel: OEE reportado e real', [...new Set(g1.painelReal)], [80]);
  conf('G1 Mensal: OEE, D, PPH (mil/h) e dias produtivos', g1.mensal, [80, 90, 0.8, 2]); conf('G1 Mensal: pior dia não é o em branco', g1.pior, 80); conf('G1 projeção: 2 dias realizados', g1.realizados, 2); conf('G1 Semanal', g1.semanal, [80, 2]);
  conf('G1 Histórico: ano, mês e semana', g1.hist, [80, 80, 80]); conf('G1 Histórico: total', g1.histTxt, 80); conf('G1 Histórico: dia em branco sem número (produção, OEE, D)', g1.histVazio, ['—', '—', '—']);
  conf('G1 TV: dia em branco', g1.tvDia, ['2026-11-12', '—', '—', '—']); conf('G1 TV: semana', g1.tvSemana.map(v => Math.round(v * 1e6) / 1e6), [0.8]);
  conf('G1 SQDCP: OEE, boa e atendimento', g1.sqdcp.map(v => Math.round(v * 1e6) / 1e6), [80, 16000, 100]); conf('G1 SQDCP diz o que ficou fora', /1 dia\(s\) sem lançamento/.test(g1.sqNota) && /^2 dia/.test(g1.sqNota), true);
  conf('G1 Excel: só o dia em branco sai sem número, no Resumo e em Turnos', [g1.excel.resumo, g1.excel.turnos], [[true, true, false], [true, true, false]]); conf('G1 Excel: somar a capacidade dá 20.000', g1.excel.soma, 20000);
  conf('G1 resumo publicado', [g1.pub.mes.oee, g1.pub.mes.dias, g1.pub.mes.D, 'scrapParcial' in g1.pub.mes], [0.8, 2, 0.9, false]);
  const casca = async () => { await p.evaluate(() => { location.hash = '#/inicio'; }); await p.locator('.executive-metrics .metric-value').filter({ hasText: '16.000' }).waitFor({ timeout: 60000 }); const met = l => p.locator('.executive-metrics .metric').filter({ has: p.locator('.metric-label', { hasText: l }) }).innerText(); return [await met('OEE publicado'), await met('Produção boa')]; };
  const [cO, cP] = await casca(); conf('G1 casca: OEE publicado 80%', /\b80%/.test(cO), true); conf('G1 casca: meta 16.000', /Meta operacional 16\.000/.test(cP), true);
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await require('./quadro-pronto.cjs')(p, 'Módulo Administração');
  await a.waitForFunction(() => window.vacPagina?.pronto() && MOD.data.oee && MOD.data.oee.ex && (MOD.data.oee.ex.porDia || []).some(r => r.dia === '2026-11-12'), null, { timeout: 60000 });
  const po = await a.evaluate(() => { const ex = MOD.data.oee.ex; Per.sel = 'mes'; const k = kpisPer('oee').kpis, G = MT_APP.pacoteGestao(), D = MT_APP.pacoteDia(), g = d => G.dias.find(x => x.dia === d); return { per: oeePer(ex, '2026-11-01', '2026-11-15').oee, kpi: k[0][1], ges: ['2026-11-10', '2026-11-12'].map(d => [g(d).oee, g(d).boa]), dia: [D.resumo.dia, D.resumo.oee] }; });
  perto('G1 Portal: OEE do período', po.per, 0.8); conf('G1 Portal: cartão', /^80(,0)?%$/.test(po.kpi), true); conf('G1 celular: Gestão (dia lançado e dia em branco null)', po.ges, [[0.8, 8000], [null, null]]); conf('G1 celular: pacote do dia usa o último dia lançado', po.dia, ['2026-11-11', 0.8]);

  /* ---------- G2 a G7 · cálculo, resumo publicado e Portal com o mesmo número ---------- */
  const caso = async (nome, monta, oee, extra) => {
    const r = await f.evaluate(monta => { (0, eval)('(' + monta + ')')(); return { r: lido(), rep: OeeReal.periodo(db().productionDays).rep, pub: pub(), t: ['T1', 'T2'].map(c => { const s = db().shifts.find(x => x.code === c); return lido({ shiftId: s.id }); }), cat: lido({ catalogId: db().catalogs.find(c => c.code === '360060').id }) }; }, String(monta));
    r.portal = await a.evaluate(ex => { const x = oeePer(ex, '2026-11-01', '2026-11-15'); return x ? x.oee : null; }, r.pub.ex);
    perto(nome + ' · cálculo', r.r.oee, oee); perto(nome + ' · reportado', r.rep, oee); conf(nome + ' · resumo do mês', r.pub.mes ? r.pub.mes.oee : null, oee == null ? null : Math.round(oee * 1e4) / 1e4); perto(nome + ' · Portal', r.portal, oee);
    if (extra) await extra(r); return r;
  };
  await caso('G2 zero digitado conta: 53,33%', () => por([dia('2026-11-10', [[6, 16, 800]]), dia('2026-11-11', [[6, 16, 800]]), dia('2026-11-12', [[6, 16, 0]])]), 16000 / 30000);
  await caso('G3 dias de tamanho diferente: 70%', () => por([dia('2026-11-10', [[6, 16, 800]]), dia('2026-11-11', [[6, 11, 500]]), dia('2026-11-12', [[6, 16, null]])]), 0.7);
  await caso('G4 turno em branco num dia lançado: total 60%', () => por([dia('2026-11-10', [[6, 11, 800], [11, 16, null]]), dia('2026-11-11', [[6, 11, 800], [11, 16, 800]])]), 0.6, async r => {
    perto('G4 T1 80%', r.t[0].oee, 0.8); perto('G4 T2 80% (o turno em branco sai do recorte)', r.t[1].oee, 0.8); perto('G4 por catálogo = total do dia', r.cat.oee, 0.6);
    const x = await f.evaluate(() => { const T = Exporter.tables(db().productionDays); return { n: numeros(T, 'Turnos').map(n => n > 0), r: numeros(T, 'Resumo').map(n => n > 0) }; });
    conf('G4 Excel: só o turno em branco sai sem número', x, { n: [true, false, true, true], r: [true, true] }); });
  await caso('G5 só dia em branco: sem número', () => por([dia('2026-11-12', [[6, 16, null]])]), null, async r => {
    conf('G5 boa, D, PPH, meta e atendimento', [r.r.boa, r.r.D, r.r.pph, r.r.meta, r.r.atend], [null, null, null, null, null]);
    const x = await f.evaluate(async () => { const v = await tela('overview'), m = await tela('monthly'), pn = await tela('panel'), T = Exporter.tables(db().productionDays); return { vg: ['OEE realizado', 'OEE reportado', 'Produção boa', 'Disponibilidade'].map(k => v[k]), mes: ['OEE', 'Produção boa', 'Disponibilidade', 'PPH médio', 'Capacidade'].map(k => m[k]), pn: ['OEE do período', 'Produção boa', 'Perda de produção'].map(k => pn[k]), num: ['Resumo', 'Turnos'].map(a => numeros(T, a)) }; });
    conf('G5 Visão geral', x.vg.map(num), [null, null, null, null]); conf('G5 Mensal', x.mes.map(num), [null, null, null, null, null]); conf('G5 Painel', x.pn.map(num), [null, null, null]); conf('G5 Excel sem número', x.num, [[0], [0]]); });
  await caso('G6 scrap só no T1: OEE 80%', () => por([dia('2026-11-10', [[6, 11, 800, 100], [11, 16, 800, null]])]), 0.8, async r => {
    perto('G6 Q 98,77%', r.r.Q, 8000 / 8100); conf('G6 scrap 100 e parcial', [r.r.scrap, r.r.parcial], [100, true]); conf('G6 resumo publicado marca scrapParcial', [r.pub.mes.scrapParcial, r.pub.ex.porDia[0].scrapParcial, r.pub.ex.porDiaTurno.map(t => t.scrapParcial)], [true, true, [undefined, undefined]]);
    const t = await f.evaluate(async () => { const o = {}; for (const v of ['overview', 'monthly', 'panel']) { await tela(v); o[v] = /parcial · falta em 1 turno/.test(document.body.innerText); } return o; }); conf('G6 selo "parcial" nas telas', t, { overview: true, monthly: true, panel: true });
    conf('G6 selo no Portal', await a.evaluate(ex => { const g = MOD.data.oee.ex; try { MOD.data.oee.ex = { ...g, ...ex }; Per.sel = 'mes'; return /parcial/.test(JSON.stringify(kpisPer('oee').kpis.find(k => k[0] === 'Scrap'))); } finally { MOD.data.oee.ex = g; } }, r.pub.ex), true); });
  await caso('G6b sem scrap informado: OEE 80%', () => por([dia('2026-11-10', [[6, 11, 800], [11, 16, 800]])]), 0.8, r => { conf('G6b Q e scrap ausentes, também por catálogo', [r.r.Q, r.r.scrap, r.cat.Q, r.cat.scrap, r.r.parcial], [null, null, null, null, false]); });
  await caso('G6c T2 "sem produção" programado: OEE 80%', () => por([dia('2026-11-10', [[6, 11, 800, 100], [11, 16, null, null, { off: true, offType: 'prog' }]])]), 0.8, r => { perto('G6c Q 97,56%', r.r.Q, 4000 / 4100); conf('G6c sem selo', r.r.parcial, false); });
  await caso('G7 abono: 80%', () => por([dia('2026-11-10', [[6, 16, [800, 800, 800, 800, 800, 800, null, null, null, null]]], [['RTB', 12, 16, { abono: true }]]), dia('2026-11-12', [[6, 16, null]], [['RTB', 6, 16, { abono: true }]])]), 0.8);
  /* D2: dia só com parada fica fora, com aviso visível, e a tela explica por que Paradas apontadas não fecha com o Pareto */
  await caso('D2 dia só com parada fica fora: 80%', () => por([dia('2026-11-10', [[6, 16, 800]]), dia('2026-11-12', [[6, 16, null]], [['FME', 6, 16]])]), 0.8, async () => {
    const t = await f.evaluate(async () => { const o = {}; for (const v of ['overview', 'monthly', 'stops', 'panel']) { await tela(v); const x = document.body.innerText; o[v] = [/12\/11[^\n]*digite 0 se não produziu/.test(x), /600 min[^\n]*fora do OEE/.test(x)]; } return o; });
    conf('D2 aviso e explicação do Pareto nas telas', t, { overview: [true, true], monthly: [true, true], stops: [true, true], panel: [true, true] }); });
  /* devolução do caçador (26/12/2026) · sem scrap informado a Qualidade é "—", mas o simulador continua usando a performance da família (OEE ÷ D), como antes */
  /* volume fixo no plano de novembro: o da demonstração anda com a data desde a 4.0.26 e mudaria as horas conferidas abaixo */
  const sim = await f.evaluate(async () => {
    const ler = async L => { por(L); SimS.ef = null; const e = SimPlano.eficiencia(db(), '2026-10-31', PLAN_LINE), p = SimPlano.perfFam(db(), '2026-10-31', PLAN_LINE); return { P: e.P.SST, oee: e.oee.SST, perf: p.SST }; }, S = [6, 16, 800];
    const o = { sem: await ler([dia('2026-10-20', [S]), dia('2026-10-21', [S])]), par: await ler([dia('2026-10-20', [S], [['FME', 7, 8]]), dia('2026-10-21', [S], [['FME', 7, 8]])]), vazio: await ler([dia('2026-10-20', [S]), dia('2026-10-22', [[6, 16, null]])]) };
    por([dia('2026-10-20', [S]), dia('2026-10-21', [S])]); SimS.aberta = false; await tela('plan'); const b = document.querySelector('#simAbre'); if (b) { b.click(); await new Promise(r => setTimeout(r, 500)); }
    o.nov = ([...document.querySelectorAll('.sim-mes')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => /Nov\/26/.test(x)) || ''); document.querySelectorAll('.modal [data-close]').forEach(x => x.click()); return o; });
  /* DEC-SIM-SCRAP (autorizado pelo responsável, 01/01/2027, A13): dia lançado por dia (modo Dia) sem scrap usa a performance real. À mão: 9.600 ÷ (20 h × 1.000) = 48%, igual ao mesmo
     volume lançado por hora. Antes ficava sem performance e a simulação usava 100%: 148%, faltam 288,5 h. O exemplo da pendência dizia 60% (246%, 875,8 h), mas 60% é
     boa ÷ meta (4.800 ÷ 8.000), não a performance */
  const md = await f.evaluate(async () => { const M = date => dia(date, [[6, 16, null]], [], { modoLanc: 'dia', scrapMode: 'day', scrapDay: null, lancDia: { catalogId: db().catalogs.find(c => c.code === '360060').id, good: 4800 } }), L = [M('2026-10-20'), M('2026-10-21')];
    por(L); SimS.ef = null; const o = { good: Engine.periodResult(db(), L, {}).good, P: SimPlano.eficiencia(db(), '2026-10-31', PLAN_LINE).P.SST ?? null, perf: SimPlano.perfFam(db(), '2026-10-31', PLAN_LINE).SST ?? null }; SimS.aberta = false; await tela('plan'); const b = document.querySelector('#simAbre'); if (b) { b.click(); await new Promise(r => setTimeout(r, 500)); }
    o.nov = ([...document.querySelectorAll('.sim-mes')].map(x => x.innerText.replace(/\s+/g, ' ')).find(x => /Nov\/26/.test(x)) || ''); document.querySelectorAll('.modal [data-close]').forEach(x => x.click()); return o; });
  conf('Simulador no modo Dia sem scrap: performance real de 48% (A13)', [md.good, md.P && +md.P.toFixed(6), md.perf && +md.perf.toFixed(6), /307% faltam 1\.242,9 h/.test(md.nov) || md.nov], [9600, 0.48, 0.48, true]);
  conf('Simulador: o mesmo volume por hora dá a mesma performance', await f.evaluate(() => { por([dia('2026-10-20', [[6, 16, 480]]), dia('2026-10-21', [[6, 16, 480]])]); return +SimPlano.eficiencia(db(), '2026-10-31', PLAN_LINE).P.SST.toFixed(6); }), 0.48);
  const sc = await f.evaluate(async () => { const o = [], ler = async v => { App.month.key = '2026-11'; App.week.start = '2026-11-09'; await tela(v); const k = [...document.querySelectorAll('.kpi')].find(k => /^Scrap/.test((k.querySelector('.l') || {}).textContent || '')); return k ? k.querySelector('.v').textContent.trim() : null; };
    for (const s of [null, 50]) { por([dia('2026-11-10', [[6, 16, 800, s]])]); for (const v of ['weekly', 'monthly']) o.push(await ler(v)); } return o; });
  conf('Semanal e Mensal: scrap não informado é só "—"', sc, ['—', '—', '50un', '50un']);
  const r6 = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v == null ? null : Math.round(v * 1e6) / 1e6]));
  conf('Simulador sem scrap informado: P 80%', r6(sim.sem), { P: 0.8, oee: 0.8, perf: 0.8 }); conf('Simulador com 60 min de parada: P 0,8 ÷ 0,9', r6(sim.par), { P: 0.888889, oee: 0.8, perf: 0.888889 });
  conf('Simulador ignora o dia em branco', r6(sim.vazio), { P: 0.8, oee: 0.8, perf: 0.8 }); conf('Simulador na tela: nov/26 como em ac6b4b9', /185% faltam 508,8 h/.test(sim.nov) || sim.nov, true);
  /* sem scrap informado, o texto do e-mail e do WhatsApp não diz "0 un" */
  const txt = await f.evaluate(() => { const L = dia('2026-11-10', [[6, 16, 800]]); por([L]); rpState(); App.rep = { ...App.rep, type: 'day', date: L.date, psId: '' }; const a = EmailDia.texto({ note: '' }), b = EnviarRel.perdasTexto(EnviarRel.perdas(L)); return [a, b].map(x => String(x).split('\n').find(l => /Scrap/.test(l) && !/^\*/.test(l))); });
  conf('Scrap não informado no texto do dia', /Scrap: —/.test(txt[0]) && !/0 un/.test(txt[0]) || txt[0], true); conf('Scrap não informado em Scrap e perdas', /Scrap de tubos: — ·/.test(txt[1]) || txt[1], true);
  /* casca: o scrap do dia só com scrap não soma no Início (Produção e Administração já davam 50); o cartão avisa o dia fora */
  const gravar = async com => { await f.evaluate(async com => { const L = [dia('2026-11-13', [[6, 16, 800, 50]])]; if (com) L.push(dia('2026-11-14', [[6, 16, null, 400]])); Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'x', field: 'dias', before: '', after: String(L.length) }); }); await Store.flush(); }, com); await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); };
  const cartao = async () => { const m = p.locator('.executive-metrics .metric').filter({ hasText: 'Scrap informado' }); await p.locator('.executive-metrics .metric-value').filter({ hasText: '8.000' }).waitFor({ timeout: 60000 }); return [num(await m.locator('.metric-value').innerText()), (await m.locator('.metric-note').innerText()).trim()]; };
  await gravar(false); await p.evaluate(() => { location.hash = '#/inicio'; }); conf('Início sem dia fora: texto igual ao de antes', await cartao(), [50, 'Quantidade publicada pela Produção']);
  await p.evaluate(() => { location.hash = '#/oee'; }); await gravar(true); await p.evaluate(() => { location.hash = '#/inicio'; }); /* a casca relê as bases a cada 60 s */ await p.waitForFunction(() => /Fora 1 dia/.test(document.body.innerText) || [...document.querySelectorAll('.executive-metrics .metric-value')].some(x => /^450/.test(x.textContent.trim())), null, { timeout: 90000 }).catch(() => {});
  conf('Início: scrap 50 e aviso do dia fora', await cartao(), [50, 'Fora 1 dia sem produção lançada (14/11)']);
  const tam = p.viewportSize(); await p.setViewportSize({ width: 360, height: 740 }); await p.waitForTimeout(400);
  conf('Início em 360 px: aviso inteiro no cartão', await p.evaluate(() => { const m = [...document.querySelectorAll('.executive-metrics .metric')].find(x => /Scrap informado/.test(x.innerText)), n = m.querySelector('.metric-note'), a = m.getBoundingClientRect(), b = n.getBoundingClientRect(); m.scrollIntoView(); return [n.scrollWidth <= n.clientWidth, b.left >= a.left && b.right <= a.right && b.bottom <= a.bottom, a.right <= 360, getComputedStyle(n).textOverflow]; }), [true, true, true, 'clip']);
  if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO });
  await p.setViewportSize(tam);
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok um-oee: duas telas, um número');
}).catch(e => { console.error(e); process.exit(1); });
function num(v) { const m = String(v == null ? '' : v).match(/-?[\d.]+(,\d+)?/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : null; }
