// Linha no celular 0.7 (plataforma 3.2.28): "Enviar fotos dos QR" lê o cadastro por fotos enviadas (várias fotos de uma vez), também onde a câmera ao vivo
// é bloqueada (página sem https: navigator.mediaDevices ausente). Cadastro em várias partes: todas as fotos de uma vez, em qualquer ordem. Demonstração, dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] }));
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');
    const env = await f.evaluate(async () => { const D2 = JSON.parse(JSON.stringify(Cad.D)); D2.rev = (D2.rev || 0) + 1; const r = await MT_APP.enviarQR(D2); Modal.close(true); return r; });
    assert.ok(env.svgs.length >= 1);
    // as "fotos": cada QR num fundo cinza, grande (3000 px, como foto de celular) e girado, em ordem trocada
    const fotos = await page.evaluate(async svgs => { const out = []; for (const s of svgs) { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await img.decode();
        const cv = document.createElement('canvas'); cv.width = 3000; cv.height = 2200; const g = cv.getContext('2d'); g.fillStyle = '#9aa'; g.fillRect(0, 0, 3000, 2200);
        g.translate(1500, 1100); g.rotate(0.08); g.fillStyle = '#fff'; g.fillRect(-800, -800, 1600, 1600); g.drawImage(img, -750, -750, 1500, 1500);
        out.push((await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.9)).then(b => b.arrayBuffer()).then(a => Array.from(new Uint8Array(a))))); } return out; }, env.svgs);
    console.log(`ok plataforma: cadastro em ${fotos.length} QR; fotos simuladas geradas`);

    // celular em página sem https: sem navigator.mediaDevices (o que o Chrome faz fora de contexto seguro)
    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.addInitScript(() => { Object.defineProperty(navigator, 'mediaDevices', { value: undefined, configurable: true }); });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message));
    await m.goto(base + '/Linha.html'); await m.click('#dados'); await m.click('#atu');
    await m.waitForFunction(() => /câmera ao vivo não abre/.test((document.getElementById('st') || {}).textContent || ''), null, { timeout: 10000 });
    console.log('ok sem câmera ao vivo: o app diz o motivo e oferece a foto');
    assert.equal(await m.locator('#fotoArq').getAttribute('multiple') !== null, true, 'aceita várias fotos');
    // foto sem QR: avisa e não grava
    const vazio = await page.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 800; cv.height = 600; const g = cv.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 800, 600);
      return Array.from(new Uint8Array(await new Promise(r => cv.toBlob(r, 'image/jpeg')).then(b => b.arrayBuffer()))); });
    await m.setInputFiles('#fotoArq', { name: 'vazio.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(vazio) });
    await m.waitForFunction(() => /Não achei o QR do cadastro nas fotos/.test(document.getElementById('st').textContent), null, { timeout: 10000 });
    // só a primeira foto: avisa quantas partes faltam e não grava
    await m.setInputFiles('#fotoArq', [{ name: 'qr0.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(fotos[fotos.length - 1]) }]);
    await m.waitForFunction(() => /Partes lidas: 1 de \d+ · falta.* \d+\..*Envie as fotos que faltam/.test(document.getElementById('st').textContent), null, { timeout: 15000 });
    // todas de uma vez, em ordem trocada e com uma foto sem QR no meio
    const todas = fotos.map((b, i) => ({ name: 'qr' + i + '.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b) })).reverse();
    todas.splice(1, 0, { name: 'vazio2.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(vazio) });
    await m.setInputFiles('#fotoArq', todas);
    await m.locator('h1', { hasText: 'Cadastro atualizado' }).waitFor({ timeout: 15000 });
    assert.match(await m.locator('header .sub').innerText(), /Operação e Manutenção/);
    console.log(`ok ${fotos.length} foto(s) do QR em ordem trocada viram o cadastro; foto sem QR é recusada com aviso`);
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
