// GEL-SEM-PESO (27/12/2026): o ganho sobre a BOM é o mesmo no total, somado por dia, somado por catálogo e na cascata, também quando o scrap pesado
// é de um catálogo que não rodou nos turnos com resposta. Ausência de ganho não vira 0 na previsão de fechamento.
// Caso do T1 (360060, com 4,68 kg de scrap do 360061) e T2 (360061, sem pesagem): 360060 = 99,216 − 93,6 = +5,616; 360061 = −4,68; dia = +0,936 e índice 105.
// Sorteio com semente fixa, dados fictícios só em memória. O registro da Produção guarda o scrap do dia com 3 casas: entre o painel (pesagens) e o relatório (registro) cabe essa folga.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const perto = (v, e, t, f = 1e-6) => assert.ok(v != null && Math.abs(v - e) < f, `${t}: esperado ${e}, veio ${v}`);
const falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + '\n   ' + String(e.message).slice(0, 700)); } };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const p = await (await b.newContext({ timezoneId: 'UTC', viewport: { width: 1366, height: 768 } })).newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T15:00:00Z')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel');
    const q = p.locator('iframe[title="Módulo Gestão de Gel"]'); await q.waitFor({ state: 'attached', timeout: 60000 }); const f = await (await q.elementHandle()).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto?.() && typeof GelProd !== 'undefined' && GelProd.oee, null, { timeout: 60000 });
    await f.evaluate(() => {
      GelProd.ler = () => Promise.resolve(); GelProd.lidoEm = Date.now() + 1e9; priceAt = () => 50; priceUsdAt = () => 10;
      window.__poe = (T, C, own) => { for (const k of Object.keys(S.prodlog)) delete S.prodlog[k]; GelProd.orig = {}; GelProd.oee = { geradoEm: '2026-11-27T15:00:00', d: { porDia: [], porDiaTurno: T, porDiaCatalogo: C } }; GelProd.aplicar(); Object.assign(S.prodlog, own || {}); memoClear(); };
      const so = (L, k) => { const V = L.map(x => x[k]).filter(v => v != null); return V.length ? V.reduce((a, v) => a + v, 0) : null; };
      window.__somas = (a, z) => { const G = dbData(a, z, {}, 'dia', 'gel'), R = gelData(a, z), H = (() => { const o = Object.assign({}, calcState() || ui.calc, { hz: { from: a, n: String(daysBetween(a, z) + 1), u: 'dia', esc: 'dia', base: 'plan' } }); return hzCalc(o); })(), cat = c => dbData(a, z, { cat: c }, 'dia', 'gel').T.ganho;
        return { painel: { total: G.T.ganho, dias: so(G.B.map(x => x.s), 'ganho'), grafico: so(G.B, 'gK'), catalogos: so(G.catG, 'ganho'), turnos: so(G.turnG, 'ganho') }, reais: { total: G.T.ganhoR, grafico: so(G.B, 'gR') || 0, catalogos: so(G.catG, 'gR') || 0 },
          relatorio: { total: R.T.saving, dias: so(R.days, 'saving'), cascata: R.T.iTub ? R.T.cas.net : null, partes: R.T.iTub ? R.T.cas.tol + R.T.cas.dose - R.T.cas.scr : null, catalogos: R.T.iTub ? so(Object.values(R.byCat), 'net') : null },
          filtro: so(['cat-a', 'cat-b'].map(c => ({ v: cat(c) })), 'v'), calc: H.T.ganho, det: G.catG.map(x => [x.k, x.idx, x.ganho]), idx: G.T.idx }; };
    });

    await caso('scrap do catálogo que não rodou no turno pesado: 5,616 − 4,68 = 0,936 em todos', async () => {
      const r = await f.evaluate(() => { const d = '2026-11-26', t = (turno, gel) => ({ dia: d, turno, boa: 100000, cap: 2e5, oee: .5, oeeMeta: .8, extraMin: 0, semProducao: null, ...(gel ? { gel } : {}) });
        __poe([t('T1', { pesagens: [{ e: 'EQ03', d: 'L-0009', cat: '360061', kg: 4.685, nb: 0, mots: [] }] }), t('T2')], [{ dia: d, turno: 'T1', catalogo: '360060', boa: 100000 }, { dia: d, turno: 'T2', catalogo: '360061', boa: 100000 }]);
        const s = __somas(d, d); Object.assign(dbState(), { pre: 'custom', from: d, to: d, grp: 'dia', meas: 'gel', f: {}, view: 'mine' }); ui.tab = 'painel'; render(); const g = ui._dbcsv.gcat.rows;
        const G = gelReport({ pre: 'custom', from: d, to: d, mode: 'det', catOpen: true }), e = document.createElement('div'); e.innerHTML = gelReportHtml(G); const linha = [...e.querySelectorAll('tbody tr')].map(x => x.textContent.replace(/\s+/g, ' ')).find(x => x.includes('360061') && x.includes('falta pesar'));
        dbState().f = { cat: 'cat-b' }; render(); const k = [...document.querySelectorAll('#panel .dbk')].map(x => x.innerText.replace(/\s+/g, ' ')).filter(x => /Índice de uso|Ganho sobre/i.test(x)); dbState().f = {}; return { s, g, linha, k }; });
      for (const [n, v] of Object.entries({ ...r.s.painel, ...Object.fromEntries(Object.entries(r.s.relatorio).map(([a, v]) => ['relatório ' + a, v])), calculadora: r.s.calc, filtros: r.s.filtro })) perto(v, .936, n);
      perto(r.s.idx, 105, 'índice do dia'); const D = Object.fromEntries(r.s.det.map(([k, i, g]) => [k, [i, g]])); perto(D['cat-a'][0], 100, 'índice do 360060'); perto(D['cat-a'][1], 5.616, '360060'); assert.equal(D['cat-b'][0], null); perto(D['cat-b'][1], -4.68, '360061');
      assert.deepEqual(r.g.map(x => [x[0], x[5], x[6]]), [['360060', '100,00', '5,62'], ['360061', '', '-4,68']]); assert.match(r.linha, /-4,68 kg.*-4,68 kg/);
      assert.match(r.k[0], /— falta pesar/); assert.match(r.k[1], /-4,68 kg falta pesar/);
    });

    await caso('sorteio de 80 períodos mistos: total = dias = gráfico = catálogos = turnos = cascata', async () => {
      const R = await f.evaluate(() => { const out = [], A = '360060', B = '360061';
        for (let s = 1; s <= 80; s++) { let x = s * 7919; const rnd = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648, tub = () => 1000 * Math.floor(20 + rnd() * 200), T = [], C = [], own = {};
          for (let n = 18; n <= 27; n++) { const dia = '2026-11-' + n, tipo = rnd();
            if (tipo < .75) for (const turno of ['T1', 'T2', 'T3']) { if (rnd() < .1) continue; const c = rnd() < .5 ? A : B, boa = tub(), resp = rnd() < .5;
              const gel = !resp ? null : rnd() < .25 ? { none: true, pesagens: [] } : { pesagens: [...Array(1 + Math.floor(rnd() * 2))].map(() => ({ e: 'EQ03', d: rnd() < .04 ? 'NAO-EXISTE' : 'L-0009', cat: rnd() < .5 ? A : B, kg: 1 + Math.round(rnd() * 8000) / 1000, nb: 0, mots: [] })) };
              T.push({ dia, turno, boa, cap: 3e5, oee: .5, oeeMeta: .8, extraMin: 0, semProducao: null, ...(gel ? { gel } : {}) });
              if (rnd() < .25) { const p = Math.round(boa * .3); C.push({ dia, turno, catalogo: A, boa: p }, { dia, turno, catalogo: B, boa: boa - p }); } else C.push({ dia, turno, catalogo: c, boa }); }
            else if (tipo < .9) own[dia] = { date: dia, turns: rnd() < .3 ? { T1: { t: 0, none: true } } : {}, orders: [{ cat: 'cat-a', t: tub() }, { cat: 'cat-b', t: tub() }], sT: rnd() < .5 ? '2,5' : '', sB: '', sP: '', resp: 'X' }; }
          __poe(T, C, own); const cruz = Object.entries(S.prodlog).some(([k, r]) => Object.values(dbDay(k, {}).catG).some(q => q.scr > 0 && !(q.iTub > 0))); out.push({ s, cruz, hoje: !!S.prodlog['2026-11-27'], ...__somas('2026-11-18', '2026-11-27') }); }
        return out; });
      assert.ok(R.filter(r => r.cruz).length >= 30, 'períodos com scrap cruzado: ' + R.filter(r => r.cruz).length); assert.ok(R.filter(r => r.painel.total != null).length >= 75);
      const ruim = []; for (const r of R) for (const g of ['painel', 'reais', 'relatorio']) for (const [k, v] of Object.entries(r[g])) if (r[g].total == null ? v != null : v == null || Math.abs(v - r[g].total) > 1e-6) ruim.push([r.s, g, k, v, r[g].total]);
      for (const r of R) if (r.painel.total != null && (Math.abs(r.painel.total - r.relatorio.total) > .015 || (r.hoje && Math.abs(r.calc - r.painel.total) > 1e-6)))   /* hoje sem produção: a calculadora projeta o dia */
         ruim.push([r.s, 'painel × relatório × calculadora', r.painel.total, r.relatorio.total, r.calc]);
      assert.deepEqual(ruim.slice(0, 5), [], ruim.length + ' somas que não batem'); console.log('   ' + R.filter(r => r.cruz).length + ' períodos com scrap cruzado');
    });

    await caso('previsão de fechamento: catálogo sem ganho medido fica "—" e fora da soma, com aviso', async () => {
      const r = await f.evaluate(() => { const t = (dia, gel) => ({ dia, turno: 'T1', boa: 100000, cap: 2e5, oee: .5, oeeMeta: .8, extraMin: 0, semProducao: null, ...(gel ? { gel } : {}) }), c = (dia, catalogo) => ({ dia, turno: 'T1', catalogo, boa: 100000 });
        projFY = () => ({ 'cat-a': { ano: 200000 }, 'cat-b': { ano: 100000 } }); projTubes = () => ({});
        __poe([t('2026-11-24', { none: true, pesagens: [] }), t('2026-11-25'), t('2026-11-26')], [c('2026-11-24', '360060'), c('2026-11-25', '360060'), c('2026-11-26', '360061')]);
        const x = () => { const X = dbCtx(Object.assign({}, dbState(), { pre: 'custom', from: '2026-11-24', to: '2026-11-26', f: {} })); X.csv = {}; const h = DBB.fecha.r(X), e = document.createElement('div'); e.innerHTML = h.h; document.body.append(e); const o = { txt: e.innerText.replace(/\s+/g, ' '), csv: X.csv.fecha.rows.map(l => [l[0], l[3], l[6]]) }; e.remove(); return o; };
        const um = x(); __poe([t('2026-11-24', { none: true, pesagens: [] }), t('2026-11-26', { none: true, pesagens: [] })], [c('2026-11-24', '360060'), c('2026-11-26', '360061')]); return { um, dois: x() }; });
      assert.deepEqual(r.um.csv, [['360060', '5,62', '5,62'], ['360061', '', '']]); assert.match(r.um.txt, /Fechamento previsto 5,62 kg.*2 dias sem ganho medido \(falta pesar\) ficaram fora · sem 360061 na soma/);
      assert.deepEqual(r.dois.csv, [['360060', '5,62', '5,62'], ['360061', '5,62', '5,62']]); assert.match(r.dois.txt, /Fechamento previsto 11,23 kg/); assert.doesNotMatch(r.dois.txt, /falta pesar|fora/);
    });
    assert.deepEqual(erros, []); if (falhas.length) throw new Error(falhas.length + ' caso(s) com falha');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
