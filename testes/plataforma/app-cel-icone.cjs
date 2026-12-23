// Linha no celular 0.9 (plataforma 3.2.35, pedido do responsável em 07/12/2026): a logo BD é o logo do app e o ícone ao instalar. Prova, na página
// publicada (scripts/celular-site.mjs): o manifesto lista os ícones PNG (192 e 512 "any", 512 "maskable") e todos existem com o tamanho declarado;
// o iPhone usa o apple-touch-icon de 180 px; o favicon é a própria logo embutida; a logo aparece no cabeçalho do menu, inteira e sem estourar a tela
// de 360 px; o service worker guarda os ícones e o app abre sem internet com a logo. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const png = f => { const b = fs.readFileSync(f); assert.equal(b.slice(1, 4).toString(), 'PNG', f + ' é PNG'); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; };
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-linha-icone-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.webmanifest'), 'utf8'));
  assert.deepEqual(man.icons.map(i => i.purpose + ':' + i.sizes), ['any:192x192', 'any:512x512', 'maskable:512x512']);
  for (const i of man.icons) { assert.equal(i.type, 'image/png'); const d = png(path.join(dir, i.src)), [w] = i.sizes.split('x'); assert.deepEqual(d, { w: +w, h: +w }, i.src + ' no tamanho declarado'); }
  assert.deepEqual(png(path.join(dir, 'icone-apple-180.png')), { w: 180, h: 180 });
  assert.ok(!fs.existsSync(path.join(dir, 'icone.svg')), 'o ícone SVG antigo saiu');
  const idx = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(idx, /<link rel="apple-touch-icon" href="icone-apple-180\.png">/); assert.match(idx, /<link rel="icon" type="image\/png" href="data:image\/png;base64,/);
  assert.ok(fs.statSync('CELULAR/icones/logo-original.jpg').size > 10000, 'a imagem original fica guardada para refazer os ícones');
  console.log('ok página: manifesto com ícones PNG (192, 512 e maskable) nos tamanhos declarados, apple-touch-icon de 180 e favicon embutido');
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u.slice(1));
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const cel = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 780 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); } catch (e) {} });   // sem o popup de instalação (Linha 0.10), que cobre a tela
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push(e.message));
    await m.goto(base); const logo = m.locator('img.logo'); await logo.waitFor();
    assert.equal(await logo.getAttribute('alt'), 'Logo BD');
    assert.ok(await logo.evaluate(i => i.complete && i.naturalWidth === 128), 'a logo carregou (128 px embutida)');
    const bx = await logo.boundingBox(), larg = await m.evaluate(() => document.documentElement.scrollWidth);
    const [lw, lh] = [Math.round(bx.width), Math.round(bx.height)]; assert.ok(lw === lh && lw >= 40 && lw <= 52, 'logo quadrada de 40 a 52 px (Linha 2.46.0, LINHA-INICIO: segue a altura da tela): ' + lw + '×' + lh); assert.ok(larg <= 360, 'nada alarga a tela de 360 px: ' + larg);
    const h1 = await m.locator('header.cab h1').boundingBox(); assert.ok(h1.x >= bx.x + bx.width, 'o título fica ao lado da logo, sem sobrepor');
    console.log('ok menu: a logo BD (40 a 52 px) ao lado do título, inteira, sem alargar a tela de 360 px');
    // com a página aberta uma vez, o service worker guarda os ícones e o app abre sem internet
    await m.evaluate(async () => { await navigator.serviceWorker.ready; });
    await m.reload(); await m.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
    const guard = await m.evaluate(async () => { const k = (await caches.keys()).find(x => /^linha-/.test(x)), c = await caches.open(k); return (await c.keys()).map(r => new URL(r.url).pathname.split('/').pop()); });
    assert.ok(guard.includes('icone-192.png') && guard.includes('icone-512.png'), 'ícones no cache: ' + guard);
    await cel.setOffline(true); await m.reload(); await m.locator('img.logo').waitFor({ timeout: 10000 }); await cel.setOffline(false);
    console.log('ok service worker guarda os ícones; sem internet o app abre com a logo');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
