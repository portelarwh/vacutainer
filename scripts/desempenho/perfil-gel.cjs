const { chromium } = require('playwright'), http = require('http'), fs = require('fs');
const html = fs.readFileSync(process.env.HTML||'Plataforma.html');
const tabs=(process.argv[2]||'op,prod,val').split(',');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('../../testes/plataforma/chromium.cjs')());
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/gel'); await p.waitForTimeout(15000);
  await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:200});
  for (const t of tabs) {
    await p.click(`.module-tabs button[data-tab-id="painel"]`); await p.waitForTimeout(1500);
    await cdp.send('Profiler.start');
    const s=Date.now(); await p.click(`.module-tabs button[data-tab-id="${t}"]`); await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))); const ms=Date.now()-s;
    const {profile}=await cdp.send('Profiler.stop');
    const self=new Map(), byId=new Map(profile.nodes.map(n=>[n.id,n]));
    const dt=profile.timeDeltas; profile.samples.forEach((id,i)=>{const n=byId.get(id);const k=n.callFrame.functionName+':'+n.callFrame.lineNumber;self.set(k,(self.get(k)||0)+(dt[i]||0))});
    console.log('\n== aba',t,ms+'ms');
    [...self.entries()].sort((a,b)=>b[1]-a[1]).slice(0,12).forEach(([k,v])=>console.log((v/1000).toFixed(0).padStart(6)+'ms',k));
  }
  await browser.close(); srv.close();
})();
