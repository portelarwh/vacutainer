// GEL-FILTRO-CATALOGO (entrega 22): com o filtro de um catálogo que não rodou no dia, o scrap pesado dele naquele dia entra no total, no gráfico e no custo.
// A soma dos filtros por catálogo é o total sem filtro. Contas à mão, só o 360060 rodou (100.000 tubos) e o T1 pesou 4,68 kg do 360061:
//   360060 = 99,216 − 93,6 = +5,616 kg; 360061 = −4,68 kg, sem índice (não há tubo dele); sem filtro = +0,936 kg. Antes o filtro do 360061 saía "sem dados". Só dados fictícios. MOSTRA=1 imprime.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const perto = (v, e, t) => e == null ? assert.equal(v, null, t) : assert.ok(v != null && Math.abs(v - e) < 1e-6, `${t}: esperado ${e}, veio ${v}`);
const falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + '\n   ' + String(e.message).slice(0, 500)); } };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const p = await (await b.newContext({ timezoneId: 'UTC', viewport: { width: 1366, height: 768 } })).newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T15:00:00Z')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel');
    const q = p.locator('iframe[title="Módulo Gestão de Gel"]'); await q.waitFor({ state: 'attached', timeout: 60000 }); const f = await (await q.elementHandle()).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto?.() && typeof GelProd !== 'undefined' && GelProd.oee, null, { timeout: 60000 });
    await f.evaluate(() => { GelProd.ler = () => Promise.resolve(); GelProd.lidoEm = Date.now() + 1e9; priceAt = () => 50; priceUsdAt = () => 10;
      window.__p = (cat, liq) => ({ e: 'EQ03', d: 'L-0009', cat, kg: liq + .005, nb: 0, mots: [] });
      /* dias: { data: [[catálogo, tubos, pesagens | 'nada' | null], …] }, um item por turno */
      window.__poe = D => { const T = [], C = []; for (const [dia, L] of Object.entries(D)) L.forEach(([cat, boa, g], i) => { const turno = 'T' + (i + 1); T.push({ dia, turno, boa, cap: 2e5, ...(g ? { gel: g === 'nada' ? { none: true, pesagens: [] } : { pesagens: g } } : {}) }); if (boa) C.push({ dia, turno, catalogo: cat, boa }); });
        for (const k of Object.keys(S.prodlog)) delete S.prodlog[k]; GelProd.orig = {}; GelProd.oee = { geradoEm: 'x', d: { porDia: [], porDiaTurno: T, porDiaCatalogo: C } }; GelProd.aplicar(); memoClear(); };
      window.__f = (a, z, fl) => { const G = dbData(a, z, fl, 'dia', 'gel'), t = G.T, s = L => L.length ? L.reduce((x, y) => x + (y.ganho || 0), 0) : null; return { idx: t.idx, ganho: t.ganho, ganhoR: t.iReal ? t.ganhoR : 0, custo: t.costR, scrap: t.scrGel, tubos: t.tubes, real: t.realCov, cat: s(G.catG), turno: s(G.turnG), graf: G.B.reduce((x, y) => x + (y.gK || 0), 0), pes: t.pes }; };
      window.__tela = (a, z, fl) => { Object.assign(dbState(), { pre: 'custom', from: a, to: z, grp: 'dia', meas: 'gel', f: fl, view: 'mine' }); ui.tab = 'painel'; render(); const r = { k: [...document.querySelectorAll('#panel .dbk')].map(x => x.innerText.replace(/\s+/g, ' ')), csv: ui._dbcsv.gcat ? ui._dbcsv.gcat.rows : null }; dbState().f = {}; return r; }; });
    const D = '2026-11-26';
    const med = async (dias, fl, a = D, z = D) => { const r = await f.evaluate(([dias, l, a, z]) => { for (const L of Object.values(dias)) for (const t of L) if (Array.isArray(t[2])) t[2] = t[2].map(([c, k]) => __p(c, k)); __poe(dias); return l.map(y => __f(a, z, y)); }, [JSON.parse(JSON.stringify(dias)), fl, a, z]); if (process.env.MOSTRA) r.forEach((x, i) => console.log(JSON.stringify({ filtro: fl[i], idx: x.idx, ganho: x.ganho, custo: x.custo, scrap: x.scrap, catalogos: x.cat, turnos: x.turno, grafico: x.graf }))); return r; };
    const A = '360060', B = '360061', F = [{}, { cat: 'cat-a' }, { cat: 'cat-b' }];

    await caso('scrap de catálogo que não rodou no dia: +5,616 − 4,68 = +0,936, no total, no catálogo, no turno, no gráfico e no custo', async () => {
      const [t, a, c] = await med({ [D]: [[A, 1e5, [[B, 4.68]]]] }, F); perto(t.ganho, .936, 'sem filtro'); perto(a.ganho, 5.616, '360060'); perto(c.ganho, -4.68, '360061'); perto(c.idx, null, '360061 sem índice'); for (const k of ['cat', 'turno', 'graf']) perto(c[k], -4.68, k);
      perto(a.ganhoR + c.ganhoR, t.ganhoR, 'ganho em R$'); perto(a.custo + c.custo, t.custo, 'custo'); perto(c.custo, 4.68 * 50, 'custo do 360061'); perto(a.real + c.real, t.real, 'consumo'); assert.equal(c.tubos, 0); });
    await caso('na tela: índice "—" e ganho −4,68 kg, em vez de sem dados', async () => { const r = await f.evaluate(d => __tela(d, d, { cat: 'cat-b' }), D); const k = r.k.filter(x => /Índice de uso|Ganho sobre/i.test(x)); assert.match(k[0], /—/); assert.doesNotMatch(k[0], /100|0,00/); assert.match(k[1], /-4,68 kg/); assert.deepEqual(r.csv.map(x => [x[0], x[5], x[6]]), [['360061', '', '-4,68']]); });
    await caso('com filtro de turno: conta no turno em que foi pesado e só nele', async () => { const r = await med({ [D]: [[A, 1e5, [[B, 4.68]]], [A, 1e5, 'nada']] }, [{ cat: 'cat-b', turn: 'T1' }, { cat: 'cat-b', turn: 'T2' }, { turn: 'T1' }, { cat: 'cat-a', turn: 'T1' }]); perto(r[0].ganho, -4.68, 'T1'); perto(r[1].ganho, null, 'T2'); perto(r[0].ganho + r[3].ganho, r[2].ganho, 'T1 dos dois catálogos'); });
    await caso('ausência continua ausência: catálogo sem scrap e sem tubo, ou dia sem produção, fica em "—"', async () => { let r = await med({ [D]: [[A, 1e5, 'nada']] }, F); perto(r[2].ganho, null, 'sem scrap'); assert.equal(r[2].custo, 0); r = await med({ [D]: [[A, 0, [[B, 4.68]]]] }, F); perto(r[0].ganho, null, 'sem produção, sem filtro'); perto(r[2].ganho, null, 'sem produção'); });
    await caso('mês incompleto, 60 sorteios: a soma dos filtros é o total (ganho, R$, custo, consumo e scrap)', async () => {
      const r = await f.evaluate(() => { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, out = []; for (let n = 0; n < 60; n++) { const D = {}; for (let d = 1; d <= 6; d++) { if (rnd() < .2) continue; const so = rnd() < .5; D['2026-11-' + String(d + 1).padStart(2, '0')] = [0, 1].map(() => [so || rnd() < .5 ? '360060' : '360061', rnd() < .1 ? 0 : 5e4 + Math.round(rnd() * 5e4), rnd() < .3 ? null : rnd() < .2 ? 'nada' : [__p(rnd() < .5 ? '360060' : '360061', Math.round(rnd() * 5000) / 1000)]]); }
        __poe(D); const [t, a, b] = [{}, { cat: 'cat-a' }, { cat: 'cat-b' }].map(x => __f('2026-11-01', '2026-11-27', x)); for (const k of ['ganho', 'ganhoR', 'custo', 'real', 'scrap', 'graf']) { const dif = (a[k] || 0) + (b[k] || 0) - (t[k] || 0); if (Math.abs(dif) > 1e-6) out.push([n, k, dif]); } } return out; }); assert.deepEqual(r.slice(0, 6), [], r.length + ' diferença(s)'); });
    assert.deepEqual(erros, []); if (falhas.length) throw new Error(falhas.length + ' caso(s) com falha: ' + falhas.join(' | ')); console.log('Filtro por catálogo na Gestão de Gel: aprovado');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
