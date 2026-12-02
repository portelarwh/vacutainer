// Plataforma 3.1.1 · EQ-FICHA (relato do responsável, 30/11/2026): na aba Equipamentos, clicar num equipamento mais abaixo na lista (ou no
// celular, com a ficha abaixo da lista) trocava a ficha fora da área visível e parecia não abrir. Prova: depois do clique, a ficha é a do
// equipamento clicado e o topo dela está na tela, em 1440 px e em 390 px; clicar com a ficha já à vista não rola a página. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message)); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dequip');
      const fr = p.locator('iframe[title="Módulo Equipamentos"]'), f = await (await fr.elementHandle({ timeout: 60000 })).contentFrame();
      await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await f.waitForSelector('[data-eq]');
      // com a ficha à vista (1º da lista em tela larga), o clique não rola
      if (w > 1000) { const y0 = await p.evaluate(() => scrollY); await f.click('[data-eq]:nth-of-type(2)'); await f.waitForTimeout(400); assert.equal(await p.evaluate(() => scrollY), y0, 'ficha já à vista: sem rolagem'); }
      const alvo = await f.$$eval('[data-eq]', L => L[L.length - 1].dataset.eq);
      /* CI do PR 225: a lista pode ser redesenhada (dados do Paradas chegando) no instante da rolagem; o item é procurado de novo, até 3 vezes */
      for (let t = 0; ; t++) { try { await f.locator(`[data-eq="${alvo}"]`).scrollIntoViewIfNeeded({ timeout: 10000 }); break; } catch (e) { if (t >= 3 || !/not attached|not stable/.test(e.message)) throw e; await f.waitForTimeout(500); } }
      await f.click(`[data-eq="${alvo}"]`); await f.waitForTimeout(600);
      const r = await f.evaluate(() => ({ eq: App.eq, top: document.querySelector('.ficha').getBoundingClientRect().top, titulo: document.querySelector('.ficha h2, .ficha h3').textContent }));
      const topo = (await (await fr.elementHandle()).boundingBox()).y + r.top;
      const barra = await p.evaluate(() => { const tb = document.querySelector('.topbar'); return tb && /sticky|fixed/.test(getComputedStyle(tb).position) ? tb.getBoundingClientRect().bottom : 0; });   /* revisão do Codex (PR 221): abaixo da barra fixa do topo */
      assert.ok(r.eq === alvo && r.titulo.includes(alvo), `${w}px: ficha do equipamento clicado (${alvo}): ` + JSON.stringify(r));
      assert.ok(topo >= barra && topo < h * 0.6, `${w}px: topo da ficha na tela, abaixo da barra do topo (${Math.round(topo)} px; barra até ${Math.round(barra)} px; tela ${h})`);
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
      console.log(`ok ${w} px: clique em ${alvo} mostra a ficha dele na tela (topo a ${Math.round(topo)} px)`);
      await ctx.close();
    }
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
