// LINK-NA-PARTIDA · o endereço muda dentro do módulo e a casca o posiciona antes de o módulo ler a mudança (o aviso hashchange chega depois).
// Antes: a Administração trocava o endereço por #cadastros e a ficha pedida nunca abria (v3-abono-vig, CI da 3.2.220). O instante é forçado aqui, na própria chamada da casca.
// Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), falhas = [];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const u = 'http://127.0.0.1:' + srv.address().port + '/?demo=1'; browser = await chromium.launch(require('./chromium.cjs')());
    /* quando: 'antes' = logo antes de a casca posicionar (o aviso ainda não chegou); 'depois' = logo depois; '' = sem link */
    const abre = async (quando, link, faz) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
      await p.addInitScript(([quando, link]) => { if (parent === window) return; const t = setInterval(() => { try { if (typeof vacPagina === 'undefined' || typeof Cad === 'undefined' || !Cad.D || !(Cad.D.metasOee || []).length) return; clearInterval(t);
        const o = vacPagina.ir, vai = () => { location.hash = link.replace('META', encodeURIComponent(Cad.D.metasOee[0].codigo)); };
        vacPagina.ir = function (...a) { const e = a[0] && !window.__foi; if (e) window.__foi = 1; if (e && quando === 'antes') vai(); const r = o.apply(this, a); if (e && quando === 'depois') vai(); return r; }; } catch (e) { } }, 1); }, [quando, link]);
      try { await p.goto(u + '#/portal?tab=cadastros'); const f = await (await p.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForFunction(() => window.__foi, null, { timeout: 60000 }); await faz(f, p); assert.deepEqual(erros, []); } finally { await ctx.close(); }
    };
    const caso = async (n, ...a) => { try { await abre(...a); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 300)); } };
    const ficha = async (f, p) => { await f.waitForSelector('#fvDe', { timeout: 10000 }); await p.waitForTimeout(2500); assert.ok(await f.isVisible('#fvDe'), 'a ficha fechou sozinha'); assert.equal(await f.evaluate(() => Ficha.t + '|' + (Ficha.cod === String(Cad.D.metasOee[0].codigo))), 'metasOee|true'); };
    await caso('link pedido logo antes de a casca posicionar: a ficha abre e fica', 'antes', '#cadastros/metasOee/META', ficha);
    await caso('link pedido logo depois de a casca posicionar: a ficha abre e fica', 'depois', '#cadastros/metasOee/META', ficha);
    await caso('link para outra aba logo antes de a casca posicionar: abre Configurações e fica', 'antes', '#config', async (f, p) => { await f.waitForFunction(() => App.tab === 'config', null, { timeout: 10000 }); await p.waitForTimeout(2500); assert.equal(await f.evaluate(() => App.tab), 'config'); });
    await caso('sem link, a casca manda: outra aba pedida por ela não é desfeita pelo endereço anterior', '', '', async (f, p) => {
      await f.evaluate(() => { location.hash = '#cadastros/metasOee'; }); await f.waitForFunction(() => Cad.ui.sec === 'metasOee');
      await p.evaluate(() => { location.hash = '#/portal?tab=config'; }); await f.waitForFunction(() => App.tab === 'config', null, { timeout: 10000 }); await p.waitForTimeout(2500); assert.equal(await f.evaluate(() => App.tab), 'config'); });
  } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.error('FALHA casca-link-na-partida: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('casca-link-na-partida: ok');
})().catch(e => { console.error(e); process.exit(1); });
