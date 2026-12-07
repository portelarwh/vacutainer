// Perfil de CPU da primeira visita (fria) a um módulo: tempo próprio e inclusivo por função. Uso: MOD=gel HTML=/tmp/grande.html node perfil-visita.cjs
const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
const html = fs.readFileSync(process.env.HTML || 'Plataforma.html'), mod = process.env.MOD || 'gel';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('../../testes/plataforma/chromium.cjs')());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inicio'); await p.waitForTimeout(5000);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); await cdp.send('Profiler.start');
  await p.evaluate(h => { location.hash = h; }, '#/' + mod); await p.waitForSelector('.module-tabs button[data-tab-id]', { timeout: 60000 }); await p.waitForTimeout(5000);
  const { profile } = await cdp.send('Profiler.stop');
  const byId = new Map(profile.nodes.map(n => [n.id, n])), self = new Map(), incl = new Map(), dt = profile.timeDeltas, par = new Map();
  profile.nodes.forEach(n => (n.children || []).forEach(c => par.set(c, n.id)));
  const nm = n => n.callFrame.functionName + ':' + n.callFrame.lineNumber + ':' + (n.callFrame.url.slice(-20) || '');
  profile.samples.forEach((id, i) => { const t = dt[i] || 0; self.set(nm(byId.get(id)), (self.get(nm(byId.get(id))) || 0) + t); const seen = new Set(); for (let x = id; x != null; x = par.get(x)) { const k = nm(byId.get(x)); if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + t); } } });
  console.log('== próprio'); [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, v]) => console.log((v / 1000).toFixed(0).padStart(6) + 'ms', k));
  console.log('== inclusivo'); [...incl.entries()].filter(([k]) => !/^(\(root\)|\(program\)|\(idle\)):/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([k, v]) => console.log((v / 1000).toFixed(0).padStart(6) + 'ms', k));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
