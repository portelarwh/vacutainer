// Perfil de CPU (função por função) da troca de aba de qualquer módulo. Uso: MOD=gel|perdas|equip HTML=/tmp/grande.html node perfil-aba.cjs aba1,aba2
// A primeira aba da lista de abas do módulo é a "outra" aba de onde se parte (a que vem antes de cada medição).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
const html = fs.readFileSync(process.env.HTML || 'Plataforma.html');
const mod = process.env.MOD || 'gel', tabs = (process.argv[2] || '').split(',').filter(Boolean);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('../../testes/plataforma/chromium.cjs')());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/' + mod); await p.waitForSelector('.module-tabs button[data-tab-id]', { timeout: 60000 }); await p.waitForTimeout(8000);
  const todas = await p.$$eval('.module-tabs button[data-tab-id]', b => b.map(x => x.dataset.tabId)), base = todas[0];
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
  for (const t of (tabs.length ? tabs : todas)) {
    await p.click(`.module-tabs button[data-tab-id="${base}"]`); await p.waitForTimeout(1500);
    await cdp.send('Profiler.start');
    const s = Date.now(); await p.click(`.module-tabs button[data-tab-id="${t}"]`); await p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const ms = Date.now() - s;
    const { profile } = await cdp.send('Profiler.stop');
    const self = new Map(), incl = new Map(), byId = new Map(profile.nodes.map(n => [n.id, n])), dt = profile.timeDeltas, par = new Map();
    profile.nodes.forEach(n => (n.children || []).forEach(c => par.set(c, n.id)));
    const nm = n => n.callFrame.functionName + ':' + n.callFrame.lineNumber;
    profile.samples.forEach((id, i) => { const k = nm(byId.get(id)), t = dt[i] || 0; self.set(k, (self.get(k) || 0) + t); const seen = new Set(); for (let x = id; x != null; x = par.get(x)) { const kk = nm(byId.get(x)); if (!seen.has(kk)) { seen.add(kk); incl.set(kk, (incl.get(kk) || 0) + t); } } });
    console.log('\n== ' + mod + '/' + t, ms + 'ms');
    [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).forEach(([k, v]) => console.log((v / 1000).toFixed(0).padStart(6) + 'ms próprio', k));
    if (process.env.INCL) [...incl.entries()].filter(([k]) => !/^\((root|program|idle)\)/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, +process.env.INCL).forEach(([k, v]) => console.log((v / 1000).toFixed(0).padStart(6) + 'ms inclusivo', k));
  }
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
