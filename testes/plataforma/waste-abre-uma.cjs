// WASTE-ABRE-4X (23/12/2026): na 1ª visita ao Waste, a Visão geral é desenhada UMA vez (antes, 5: registro da demonstração, init, duas
// esperas do kit vacLayout e a casca ao posicionar a aba). O desenho único é completo: o texto é o mesmo de um redesenho forçado.
// Voltar ao Waste de outro módulo e clicar de novo na aba continuam redesenhando. A contagem usa uma cópia do HTML em memória com um
// contador no início de renderPainel e renderAll (o produto não muda). Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
let html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
for (const [a, n] of [['function renderPainel(){', 'painel'], ['function renderAll(){', 'all']]) {
  const ini = html.indexOf('data-vac-source="motor/perdas"'), i = html.indexOf(a, ini);
  assert.ok(ini > 0 && i > ini && i < html.indexOf('</textarea>', ini), 'achei ' + a + ' no motor/perdas');
  html = html.slice(0, i) + a + `(window.__N=window.__N||{})[${JSON.stringify(n)}]=(window.__N[${JSON.stringify(n)}]||0)+1;` + html.slice(i + a.length);
}
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 600)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
    browser = await chromium.launch(require('./chromium.cjs')());
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage(), erros = [], externos = [];
    await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base + '?demo=1#/inicio'); await p.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await p.evaluate(() => { localStorage.removeItem('perdas.tab'); Object.keys(localStorage).filter(k => /perdas\.tab$/.test(k)).forEach(k => localStorage.removeItem(k)); location.hash = '#/perdas'; });
    const f = await require('./quadro-pronto.cjs')(p, 'Módulo Waste'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    await p.waitForTimeout(4000);   // a casca posiciona a aba e o kit chega
    const N = () => f.evaluate(() => ({ ...(window.__N || {}) })), painel = () => f.evaluate(() => document.getElementById('t-painel').innerText);

    await caso('1ª visita: a Visão geral é desenhada uma vez (renderAll uma vez)', async () => {
      assert.equal(await f.evaluate(() => curTab()), 'painel'); assert.deepEqual(await N(), { painel: 1, all: 1 });
    });
    await caso('o desenho único é completo: igual a um redesenho forçado', async () => {
      const t0 = await painel(); assert.ok(t0.length > 500, 'Visão geral vazia'); await f.evaluate(() => renderAll()); assert.equal(await painel(), t0);
    });
    await caso('clicar de novo na aba Visão geral redesenha', async () => {
      const n0 = (await N()).painel; await f.evaluate(() => showTab('painel')); assert.equal((await N()).painel, n0 + 1);
    });
    await caso('voltar ao Waste de outro módulo redesenha a aba (como antes)', async () => {
      const n0 = (await N()).painel; await p.evaluate(() => { location.hash = '#/inic'; }); await require('./quadro-pronto.cjs')(p, 'Módulo Iniciativas / Ações');
      await p.evaluate(() => { location.hash = '#/perdas'; }); await p.waitForTimeout(1500); assert.ok((await N()).painel > n0, 'não redesenhou: ' + JSON.stringify(await N()));
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-abre-uma');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
