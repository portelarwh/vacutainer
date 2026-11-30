// Plataforma 3.1.0 · SETUP (pedido do responsável, 30/11/2026): aba Setup na Produção. Demonstração, dados fictícios, em memória.
// Prova: a aba aparece; a troca lançada (TRC com catálogo anterior e seguinte) entra com o padrão da Administração e a diferença; a troca medida
// pelo servidor sem parada pode ser registrada como TRC/TRL no dia certo e passa a "lançada"; Registrar troca abre a parada com o tipo TRC.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && App.views.setup, null, { timeout: 60000 });
    assert.ok(await f.evaluate(() => ROUTES.some(r => r[0] === 'setup' && r[1] === 'Setup')), 'aba Setup na Produção');
    // 1. troca lançada com o padrão
    const dia = await f.evaluate(() => {
      const d = db(), day = d.productionDays.filter(x => !x.deleted && x.status !== 'fechado' && x.shifts.some(s => s.intervals.length)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const cat = k => (d.catalogs.find(c => c.code === k) || {}).id, code = d.downtimeCodes.find(c => c.code === 'TRC');
      const livre = i => !day.events.some(e => !e.deleted && (e.intervalId === i.id || (e.start != null && U.overlap(e.start, e.end, i.start, i.start + 45) > 0)));
      const iv = day.shifts.flatMap(s => s.intervals).filter(i => !i.deleted && i.end - i.start >= 45).find(livre);
      if (!code) return { semTRC: true };
      Actions.saveEvent(day.id, { codeId: code.id, start: iv.start, end: iv.start + 45, prevCatalogId: cat('360056'), nextCatalogId: cat('360060'), note: 'Troca fictícia' });
      SetupV.de = U.addDays(day.date, -30); SetupV.ate = day.date; go('setup'); return { date: day.date };
    });
    assert.ok(!dia.semTRC, 'o cadastro fictício tem TRC');
    await f.waitForSelector('#suLanc');
    const linha = await f.evaluate(() => [...document.querySelectorAll('#suLanc tbody tr')].map(tr => [...tr.cells].map(c => c.textContent.trim())).find(r => /360056 → 360060/.test(r[3])));
    assert.ok(linha && linha[5] === '45 min' && linha[6] === '270 min' && linha[7] === '-225 min', 'troca lançada com real, padrão e diferença: ' + JSON.stringify(linha));
    console.log('ok troca lançada: EDTA → SST com 45 min, padrão 270 min (Administração), diferença -225 min');
    // indicadores do estudo
    const st = await f.evaluate(() => setupStats([10, 20, 30, 100].map(min => ({ min, padrao: 20 }))));
    assert.deepEqual([st.n, st.media, st.mediana, st.min, st.max, st.total, st.desvio], [4, 40, 25, 10, 100, 160, 20], 'média, mediana, menor, maior, total e desvio do padrão');
    assert.ok(await f.locator('#suKCat').count() && await f.locator('#suKLot').count(), 'cartões de troca de catálogo e de lote');
    assert.match(await f.locator('#suKCat').innerText(), /Mediana[\s\S]*Menor tempo[\s\S]*Maior tempo/i);
    await f.click('#suPares tbody tr[data-supar^="catalogo|360056|360060"]'); await f.waitForSelector('#suOcorr');
    assert.match(await f.locator('#suOcorr').innerText(), /45 min/, 'ocorrências do par 360056 → 360060');
    console.log('ok estudo: cartões (média, mediana, menor, maior) por tipo; par de → para com as ocorrências');
    // 2. troca do servidor registrada como parada
    const s = await f.evaluate(() => {
      /* a demonstração tem um só trecho de lote do servidor: divide em dois lotes (fictícios) com um intervalo de pelo menos 25 min, só em memória */
      const d = db(), segs = d.server.segments, s0 = segs[0], mins = ServerData.dec(s0), k = Math.floor(mins.length / 2); let j = k; while (j < mins.length && mins[j] - mins[k - 1] < 25) j++;
      const A = { ...s0, id: s0.id + '_a', t1: ServerData.fromMin(mins[k - 1]), n: k, ...ServerData.enc(mins.slice(0, k)) }, B = { ...s0, id: s0.id + '_b', lot: '9999001', cat: '360051', resumed: false, t0: ServerData.fromMin(mins[j]), n: mins.length - j, ...ServerData.enc(mins.slice(j)) };
      segs.splice(0, 1, A, B);
      const meses = [...new Set(((db().server || {}).segments || []).map(x => x.t0.slice(0, 7)))].sort();
      for (const M of meses) { const a = M + '-01', b = U.monthEnd(a), X = setupDados(a, b), c = X.srv.find(r => !r.lancada && !r.longa && r.alvo && r.alvo.day.status !== 'fechado'); if (c) { SetupV.de = a; SetupV.ate = b; render(); return { M, id: c.id, tipo: c.tipo, n: X.srv.length }; } }
      return { meses };
    });
    assert.ok(s.id, 'a demonstração tem troca do servidor sem parada: ' + JSON.stringify(s));
    await f.waitForSelector(`[data-sureg="${s.id}"]`); await f.click(`[data-sureg="${s.id}"]`);
    await f.waitForTimeout(800); const toastTxt = await f.evaluate(() => [...document.querySelectorAll('.toast, .toasts *')].map(x => x.textContent).join(' | '));
    await f.waitForFunction(id => (setupDados(SetupV.de, SetupV.ate).srv.find(r => r.id === id) || {}).lancada === true, s.id, { timeout: 15000 }).catch(e => { throw new Error('não marcou lançada; aviso: ' + toastTxt + ' · ' + JSON.stringify(s)); });
    const ev = await f.evaluate(id => { const r = setupDados(SetupV.de, SetupV.ate).lanc.find(x => /Setup \(servidor\)/.test(x.nota)); return r ? { tipo: r.tipo, de: r.de, para: r.para } : null; }, s.id);
    assert.ok(ev && ev.tipo === s.tipo, 'parada gravada com o tipo da troca do servidor: ' + JSON.stringify(ev));
    console.log(`ok troca do servidor (${s.tipo}) registrada como parada no dia certo e marcada como lançada`);
    // 3. Registrar troca abre a parada com TRC
    await f.evaluate(d => { SetupV.de = d; SetupV.ate = d; render(); }, dia.date); await f.fill('#suD', dia.date); await f.click('#suNova');
    await f.waitForSelector('#eCode'); await f.waitForTimeout(200);
    assert.equal(await f.evaluate(() => (db().downtimeCodes.find(c => c.id === document.querySelector('#eCode').value) || {}).code), 'TRC', 'janela de parada já com TRC');
    console.log('ok Registrar troca abre a janela de parada do dia com o tipo TRC');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
