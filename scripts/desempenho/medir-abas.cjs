const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
const html = fs.readFileSync(process.env.HTML||'Plataforma.html');
const mods = (process.argv[2]||'gel,perdas,equip').split(',');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('../../testes/plataforma/chromium.cjs')());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
  const errs=[]; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => {
    window.__lt = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); } catch {}
  });
  const t0 = Date.now();
  await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inicio'); await p.waitForTimeout(4000);
  console.log('abertura inicial ok', Date.now()-t0,'ms; erros:', errs.length);
  for (const mod of mods) {
    // primeira visita (frio)
    const t1 = Date.now();
    await p.evaluate(h => { window.__lt.length = 0; location.hash = h; }, '#/' + mod);
    await p.waitForSelector(`iframe[title^="Módulo"]`, {timeout: 20000}).catch(()=>{});
    await p.waitForTimeout(2500);
    const lt0 = await p.evaluate(() => window.__lt.slice());
    console.log(`\n### ${mod}: visita fria → long tasks`, JSON.stringify(lt0), 'total bloqueado', lt0.reduce((s,x)=>s+x[1],0),'ms');
    const tabs = await p.$$eval('.module-tabs button[data-tab-id]', b => b.map(x => [x.dataset.tabId, x.textContent.trim()]));
    console.log('abas:', tabs.map(t=>t.join(':')).join(' | '));
    for (const [id, label] of tabs) {
      await p.evaluate(() => { window.__lt.length = 0; });
      const t = await p.evaluate(async id => {
        const b = document.querySelector(`.module-tabs button[data-tab-id="${id}"]`);
        const s = performance.now(); b.click();
        // mede até o main thread ficar livre por 2 frames sucessivos curtos
        await new Promise(r => setTimeout(r, 0));
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        return performance.now() - s;
      }, id);
      await p.waitForTimeout(1200);
      const lt = await p.evaluate(() => window.__lt.slice());
      const tot = lt.reduce((s,x)=>s+x[1],0), mx = Math.max(0,...lt.map(x=>x[1]));
      console.log(`${mod}/${id.padEnd(14)} ${label.padEnd(28)} clique→2 frames: ${String(Math.round(t)).padStart(5)}ms  longtasks:${lt.length} soma:${tot}ms maior:${mx}ms`);
    }
    await p.evaluate(() => { location.hash = '#/inicio'; }); await p.waitForTimeout(800);
  }
  console.log('erros JS:', errs.slice(0,5));
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
