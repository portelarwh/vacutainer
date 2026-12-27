// GEL-SEM-PESO (critério aprovado em 26/12/2026): sem pesagem do scrap o Gel não mostra "100, na meta"; mostra "—, falta pesar".
//  - índice, ganho e "contra a meta" usam só os turnos com resposta (pesagem ou "Sem scrap neste turno"), com o aviso "X de Y turnos sem pesagem";
//  - pesagem pendente em algum turno tira o dia inteiro; scrap digitado para o dia, sem turno, responde pelo dia todo (regras que já existiam);
//  - export: índice e ganho nulos sem resposta; - gráficos: letra de 11 px ou mais em 1366, sem rótulo cortado.
// Contas feitas à mão. Catálogos da demonstração: 0,936 g/tubo, meta 0,936 g, BOM 0,99216 g (6%). Turno de 100.000 tubos: gel e meta 93,6 kg, BOM 99,216 kg.
// Purga de 4,685 kg menos a folha de 5 g = 4,68 kg de gel = 5% da meta do turno. Dados fictícios, só em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const perto = (v, e, t) => assert.ok(v != null && Math.abs(v - e) < 1e-6, `${t}: esperado ${e}, veio ${v}`);
const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.log('FALHA ' + nome + '\n   ' + String(e.message).split('\n').slice(0, 12).join('\n   ')); } };
/* tudo que o dia ou o período não pode dizer quando ninguém pesou */
const DITO = /\bna meta\b|abaixo da meta|\+16,85|5,62 kg/, SEM = new RegExp('100,00(?!%)|' + DITO.source);   /* no relatório, 100,00 é também a linha da meta do gráfico */
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, timezoneId: 'UTC' }), page = await ctx.newPage(), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T15:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel');
    const q = page.locator('iframe[title="Módulo Gestão de Gel"]'); await q.waitFor({ state: 'attached', timeout: 60000 });
    const f = await (await q.elementHandle()).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto?.() && typeof GelProd !== 'undefined' && GelProd.oee, null, { timeout: 60000 });
    await f.evaluate(() => {
      const PES = { pesagens: [{ e: 'EQ03', d: 'L-0009', cat: '360060', kg: 4.685, nb: 0, mots: [] }] }, NADA = { none: true, pesagens: [] };
      const PEND = { pesagens: [{ e: 'EQ03', d: 'LOCAL-QUE-NAO-EXISTE', local: 'Local fora do cadastro', cat: '360060', kg: 3, nb: 0, mots: [] }] };
      const A = '360060', B = '360061', sem = undefined;
      const dias = {
        '2026-11-22': [['T1', A, PES], ['T2', A, NADA]],                        // tudo respondido
        '2026-11-23': [['T1', A, sem], ['T2', A, sem], ['T3', A, sem]],          // ninguém pesou
        '2026-11-24': [['T1', A, PES], ['T2', A, sem], ['T3', A, sem]],          // 1 de 3 pesou
        '2026-11-25': [['T1', A, NADA], ['T2', A, NADA], ['T3', A, NADA]],       // sem scrap nos três
        '2026-11-26': [['T1', A, PES], ['T2', B, sem]],                          // dois catálogos, um turno pesado
        '2026-11-27': [['T1', A, PES], ['T2', A, PEND]]                          // pesagem pendente no T2
      };
      const T = [], C = [];
      for (const [dia, L] of Object.entries(dias)) for (const [turno, catalogo, gel] of L) {
        T.push({ dia, turno, boa: 100000, cap: 200000, oee: .5, oeeMeta: .8, extraMin: 0, semProducao: null, ...(gel ? { gel } : {}) });
        C.push({ dia, turno, catalogo, boa: 100000 });
      }
      GelProd.ler = () => Promise.resolve(); GelProd.lidoEm = Date.now() + 1e9;
      GelProd.oee = { geradoEm: '2026-11-27T15:00:00', d: { porDiaTurno: T, porDiaCatalogo: C, porDia: [] } };
      for (const k of Object.keys(S.prodlog)) delete S.prodlog[k];
      GelProd.aplicar();
      /* registro do próprio Gel, com o scrap digitado para o dia, sem turno: 4,68 kg em 200.000 tubos */
      S.prodlog['2026-11-10'] = { date: '2026-11-10', turns: { T1: { t: 100000 }, T2: { t: 100000 } }, orders: [{ cat: 'cat-a', t: 200000 }], sT: '4,68', sB: '', sP: '', resp: 'Pessoa Fictícia' };
      memoClear();
      window.__csv = null; offerFile = async (n, d) => { window.__csv = String(d); };
      window.__painel = (de, ate, filtro) => { const o = dbState(); Object.assign(o, { pre: 'custom', from: de, to: ate, grp: 'dia', meas: 'gel', f: filtro || {}, view: 'mine' }); ui.tab = 'painel'; memoClear(); render();
        const L = Object.fromEntries([...document.querySelectorAll('#panel .dbk')].map(k => [k.querySelector('.l').textContent, k.innerText.split('\n').slice(1).join(' | ')]));
        return { kpi: L, sit: document.querySelector('#panel .vk-main').innerText.replace(/\s+/g, ' '), diag: document.querySelector('#panel .vk-dg').innerText.replace(/\s+/g, ' '), csv: Object.fromEntries(Object.entries(ui._dbcsv).filter(([k]) => ['idx', 'ganho', 'gcat', 'gturn', 'tab'].includes(k)).map(([k, v]) => [k, v.rows])), dicas: [...document.querySelectorAll('#panel [data-dbb^="idx|"]')].map(x => x.dataset.tip) }; };
    });
    const dia = k => f.evaluate(k => { const b = bomDay(S.prodlog[k], k), d = document.createElement('div'); d.innerHTML = rgBomHtml(prodCalc(k, S.prodlog[k])); document.body.append(d); const txt = d.innerText.replace(/\s+/g, ' '); d.remove(); return { idx: b.idx, ganho: b.saving, vs: b.vsMeta, txt }; }, k);

    await caso('tudo respondido: o índice não muda (102,50; ganho 6,552 kg)', async () => {
      const x = await dia('2026-11-22'); perto(x.idx, 102.5, 'índice'); perto(x.ganho, 6.552, 'ganho'); perto(x.vs, -4.68, 'contra a meta'); assert.match(x.txt, /102,50/); assert.doesNotMatch(x.txt, /sem pesagem|falta pesar/);
    });
    await caso('"Sem scrap neste turno" nos três: 100 na meta, ganho 16,848 kg', async () => {
      const x = await dia('2026-11-25'); perto(x.idx, 100, 'índice'); perto(x.ganho, 16.848, 'ganho'); assert.match(x.txt, /100,00.*na meta/); assert.doesNotMatch(x.txt, /falta pesar/);
    });
    await caso('scrap digitado para o dia, sem turno, responde pelo dia (102,50)', async () => {
      const x = await dia('2026-11-10'); perto(x.idx, 102.5, 'índice'); perto(x.ganho, 6.552, 'ganho'); assert.doesNotMatch(x.txt, /falta pesar|sem pesagem/);
    });
    await caso('Dia: ninguém pesou mostra "—, falta pesar"', async () => {
      const x = await dia('2026-11-23'); assert.deepEqual([x.idx, x.ganho, x.vs], [null, null, null]); assert.match(x.txt, /—.*falta pesar.*3 de 3 turnos sem pesagem/); assert.doesNotMatch(x.txt, SEM);
    });
    await caso('Dia: 1 de 3 turnos pesado usa só o turno pesado (105,00; ganho 0,936 kg)', async () => {
      const x = await dia('2026-11-24'); perto(x.idx, 105, 'índice'); perto(x.ganho, .936, 'ganho'); perto(x.vs, -4.68, 'contra a meta'); assert.match(x.txt, /105,00/); assert.match(x.txt, /2 de 3 turnos sem pesagem/);
    });
    await caso('Dia: pesagem pendente tira o dia do índice', async () => {
      const x = await dia('2026-11-27'); assert.deepEqual([x.idx, x.ganho, x.vs], [null, null, null]); assert.match(x.txt, /pesagem pendente/); assert.doesNotMatch(x.txt, SEM);
    });
    /* semana de 23 a 27: respondem T1 do dia 24, os três do dia 25 e T1 do dia 26. Meta 5 × 93,6 = 468; real 468 + 2 × 4,68 = 477,36 → 102,00; BOM 496,08; ganho 18,72.
       Turnos com tubos: 3 + 3 + 3 + 2 + 2 = 13; sem resposta: 3 + 2 + 0 + 1 + 1 = 7 */
    const AV = '7 de 13 turnos sem pesagem';
    const P = await f.evaluate(() => __painel('2026-11-23', '2026-11-27'));
    await caso('Painel do período: 102,00, ganho 18,72 kg e o aviso', async () => {
      assert.match(P.kpi['Índice de uso do gel'], /^102,00/); assert.ok(P.kpi['Índice de uso do gel'].includes(AV), P.kpi['Índice de uso do gel']); assert.ok(/1 dia com pesagem pendente/.test(P.kpi['Índice de uso do gel']), P.kpi['Índice de uso do gel']);
      assert.match(P.kpi['Ganho sobre a BOM'], /^\+18,72 kg/); assert.match(P.sit, /102,00/); assert.ok(P.sit.includes(AV), P.sit); assert.match(P.sit, /\+18,72 kg/);
      assert.match(P.diag, /105,00.*24\/11|24\/11.*105,00/);
    });
    await caso('Painel por dia (CSV e dica do gráfico)', async () => {
      assert.deepEqual(P.csv.idx, [['23/11', '', '', ''], ['24/11', '105,00', '0,94', '-4,68'], ['25/11', '100,00', '16,85', '0,00'], ['26/11', '105,00', '0,94', '-4,68'], ['27/11', '', '', '']]);
      assert.deepEqual(P.csv.ganho.map(r => r[1]), ['', '0,94', '16,85', '0,94', '']); assert.deepEqual(P.csv.tab.map(r => r.slice(6, 8)), [['—', '—'], ['105,00', '0,94'], ['100,00', '16,85'], ['105,00', '0,94'], ['—', '—']]);
      assert.match(P.dicas[0], /falta pesar/); assert.doesNotMatch(P.dicas[0], /sem produção|0,00/); assert.match(P.dicas[1], /2 de 3 turnos sem pesagem/);
    });
    await caso('Painel por catálogo e por turno: catálogo sem turno pesado fica "—"', async () => {
      const cat = Object.fromEntries(P.csv.gcat.map(r => [r[0], [r[5], r[6]]])), tur = Object.fromEntries(P.csv.gturn.map(r => [r[0], [r[5], r[6]]]));
      /* 360060 responde nos 5 turnos; 360061 rodou só no T2 do dia 26, sem pesagem. T1: 24, 25 e 26 → (280,8 + 9,36) ÷ 280,8 = 103,33; T2 e T3: só o dia 25 */
      assert.deepEqual(cat, { 360060: ['102,00', '18,72'], 360061: ['', ''] }); assert.deepEqual(tur, { T1: ['103,33', '7,49'], T2: ['100,00', '5,62'], T3: ['100,00', '5,62'] });
    });
    await caso('Painel com filtro de turno e de catálogo', async () => {
      const t2 = await f.evaluate(() => __painel('2026-11-26', '2026-11-26', { turn: 'T2' })), b = await f.evaluate(() => __painel('2026-11-26', '2026-11-26', { cat: 'cat-b' })), a = await f.evaluate(() => __painel('2026-11-26', '2026-11-26', { cat: 'cat-a' })), t1 = await f.evaluate(() => __painel('2026-11-26', '2026-11-26', { turn: 'T1' }));
      for (const x of [t2, b]) { assert.match(x.kpi['Índice de uso do gel'], /^— \| falta pesar · 1 de 1 turno sem pesagem/); assert.match(x.kpi['Ganho sobre a BOM'], /^—/); }
      for (const x of [a, t1]) { assert.match(x.kpi['Índice de uso do gel'], /^105,00/); assert.doesNotMatch(x.kpi['Índice de uso do gel'], /sem pesagem/); }
    });
    await caso('Painel de um dia sem pesagem: nada diz "na meta"', async () => {
      const x = await f.evaluate(() => __painel('2026-11-23', '2026-11-23')); assert.match(x.kpi['Índice de uso do gel'], /^— \| falta pesar · 3 de 3 turnos sem pesagem/); assert.match(x.sit, /Falta pesar/); assert.doesNotMatch(x.sit + JSON.stringify(x.kpi), SEM); assert.match(x.diag, /falta pesar/i);
      const m = await f.evaluate(() => { dbDayModal('2026-11-23'); const t = $('#ov').innerText.replace(/\s+/g, ' '); closeModal(); return t; }); assert.match(m, /Índice de uso — falta pesar/);
    });
    await caso('Relatório (tela, e-mail, CSV, PDF) e tendência das semanas', async () => {
      const r = await f.evaluate(async () => {
        await needLib('pdf'); const txt = h => { const d = document.createElement('div'); d.innerHTML = h; document.body.append(d); const t = d.innerText.replace(/\s+/g, ' '); d.remove(); return t; };
        const faz = async (de, ate) => { const G = gelReport({ pre: 'custom', from: de, to: ate, mode: 'det', catOpen: true });
          const { doc } = pdfGelReport(G); const pdf = doc.output(); return { idx: G.T.idx, ganho: G.T.saving, cas: G.T.cas.net, sem: G.weeks.slice(-1)[0].idx, tela: txt(gelReportHtml(G)), dest: G.highlights.map(h => txt(h)), mail: gelEmail(G), pdf: [...pdf.matchAll(/\(((?:[^()\\]|\\.)*)\) Tj/g)].map(m => m[1]).join(' ') }; };
        return { s: await faz('2026-11-23', '2026-11-27'), n: await faz('2026-11-23', '2026-11-23') };
      });
      perto(r.s.idx, 102, 'índice'); perto(r.s.ganho, 18.72, 'ganho'); perto(r.s.cas, 18.72, 'cascata'); perto(r.s.sem, 102, 'semana'); assert.ok(r.s.tela.includes(AV)); assert.ok(r.s.dest.some(h => h.includes(AV)), r.s.dest.join('\n')); assert.match(r.s.pdf, /7 de 13 turnos sem pesagem/); assert.match(r.s.pdf, /102,00/);
      assert.equal(r.n.idx, null); assert.equal(r.n.ganho, null); assert.match(r.n.tela, /Índice de uso — falta pesar/); assert.doesNotMatch(r.n.tela, DITO); assert.match(r.n.pdf, /falta pesar/); assert.doesNotMatch(r.n.pdf, DITO); assert.equal(r.n.mail.status, 'Falta pesar o scrap'); assert.doesNotMatch(JSON.stringify([r.n.mail.resumo, r.n.mail.kpis]), SEM);
    });
    await caso('Produção (Período), indicadores do topo e TV', async () => {
      const r = await f.evaluate(() => { ui.tab = 'prod'; ui.rgDays = '7'; ui.rgDraft = null; memoClear(); render(); const s = [...document.querySelectorAll('#panel .stat')].map(x => x.innerText.replace(/\s+/g, ' ')), topo = document.querySelector('#kpis').innerText.replace(/\s+/g, ' '), tv = document.createElement('div'); tv.innerHTML = ldBody('lkpi'); document.body.append(tv); const t = tv.innerText.replace(/\s+/g, ' '); tv.remove(); return { s: s.filter(x => /^(Índice de uso|Ganho sobre a BOM)/.test(x)), topo, t, hoje: tabKpis('painel', (c, l, v, q) => '').replace(/<[^>]+>/g, ' ') }; });
      /* sete dias até 27/11: entra o domingo 22 (2 turnos, 187,2 + 4,68): meta 655,2; real 669,24 → 102,14; ganho 25,272; 7 de 15 */
      assert.ok(r.s.some(x => /^Índice de uso 102,14/.test(x) && x.includes('7 de 15 turnos sem pesagem')), JSON.stringify(r.s)); assert.ok(r.s.some(x => /^Ganho sobre a BOM \+25,27 kg/.test(x)), JSON.stringify(r.s));
      assert.match(r.topo, /102,00/); assert.ok(r.topo.toLowerCase().includes(AV), r.topo); assert.match(r.t, /102,00/); assert.ok(r.t.includes(AV), r.t); assert.match(r.hoje, /—\s+falta pesar/); assert.doesNotMatch(r.hoje, /100,00/);
    });
    await caso('Calculadora: ganho real do mês e do período só com o que foi pesado', async () => {
      const r = await f.evaluate(() => { calcState(); const o = ui.calc, h = Object.assign({}, o, { hz: { from: '2026-11-23', n: '5', u: 'dia', esc: 'dia', base: 'plan' } }), H = hzCalc(h), m = calcMonthData(o).find(x => x.ym === '2026-11').real; return { m, d: H.days.filter(x => x.src === 'real').map(x => [x.k.slice(8), x.T.idx, x.T.ganho, Math.round(x.T.real * 1000) / 1000]), de: H.a }; });
      /* novembro: 22 a 27 e o dia 10: ganho 25,272 + 6,552 */
      perto(r.m.ganho, 31.824, 'ganho do mês'); assert.equal(r.d[0][1], null); assert.equal(r.d[0][2], null); assert.equal(r.d[0][3], 280.8, 'o consumo não muda'); perto(r.d[1][1], 105, 'dia 24'); perto(r.d[1][2], .936, 'ganho do dia 24');
    });
    await caso('Export: nulo sem resposta, nunca 0 nem 100; o consumo não muda', async () => {
      const L = await f.evaluate(() => Object.fromEntries(gelExports().porDiaGel.map(x => [x.dia, x])));
      assert.deepEqual(['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27'].map(k => [L[k].indice, L[k].savingKg]), [[102.5, 6.552], [null, null], [105, .936], [100, 16.848], [105, .936], [null, null]]);
      assert.deepEqual([L['2026-11-23'].turnos, L['2026-11-23'].turnosSemPesagem, L['2026-11-24'].turnosSemPesagem, L['2026-11-25'].turnosSemPesagem], [3, 3, 2, 0]); assert.equal(L['2026-11-23'].gelBonsKg, 280.8); assert.deepEqual(L['2026-11-23'].scrapKg, { T: null, B: null, P: null });
    });
    await caso('1366 px: letra dos gráficos do Gel com 11 px ou mais, sem rótulo cortado', async () => {
      const R = await f.evaluate(() => {
        const mede = onde => [...document.querySelectorAll('#panel svg, #ov svg')].filter(s => s.querySelector('text') && s.getClientRects().length && !s.classList.contains('drumsvg')).map(s => { const k = s.getScreenCTM().a, c = s.getBoundingClientRect(), T = [...s.querySelectorAll('text')].filter(t => t.textContent.trim());
          const x = T.filter(t => t.getAttribute('text-anchor') === 'middle' && !/blb/.test(t.getAttribute('class') || '')).map(t => t.getBoundingClientRect()).sort((a, b) => a.left - b.left);
          return { onde, g: s.getAttribute('aria-label') || s.closest('.card, .grid2 > div')?.querySelector('h3')?.textContent || s.getAttribute('class'), min: +Math.min(...T.map(t => parseFloat(getComputedStyle(t).fontSize) * k)).toFixed(2), cortado: T.filter(t => { const r = t.getBoundingClientRect(); return r.left < c.left - 1 || r.right > c.right + 1; }).map(t => t.textContent), junto: x.some((r, i) => i && x[i - 1].right > r.left + 1 && Math.abs(x[i - 1].top - r.top) < 2) }; });
        const out = []; ui.prefs.collapse = {}; for (const [de, g] of [['2026-11-21', 'dia'], ['2026-10-29', 'dia']]) { __painel(de, '2026-11-27'); out.push(...mede('painel ' + de)); }
        for (const t of ['val', 'cons', 'adh', 'prod']) { ui.tab = t; memoClear(); render(); out.push(...mede(t)); }
        ui.gelRep = { pre: "custom", from: "2026-11-23", to: "2026-11-27", mode: "det", meas: "gel" }; openGelReport(); return out.concat(mede('relatório'));
      });
      assert.ok(R.filter(x => x.onde.startsWith('painel')).length >= 14 && R.some(x => x.onde === 'relatório'), JSON.stringify(R.map(x => x.onde))); console.log('   ' + R.length + ' gráficos, menor letra ' + Math.min(...R.map(x => x.min)) + ' px');
      assert.deepEqual(R.filter(x => x.min < 11 || x.cortado.length || x.junto), []);
    });
    assert.deepEqual(erros, [], 'sem erro de página');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) com falha');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
