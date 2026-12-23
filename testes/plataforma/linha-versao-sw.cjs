// Linha no celular, página publicada, com o service worker ATIVO (o linha-inicio usa serviceWorkers:'block'): "Verificar agora" só diz
// "em dia" quando o site respondeu agora. Site fora do ar, 503, 404, sem resposta em 8 s e site que cai depois de detectar versão nova:
// mensagem "O site não respondeu", a última verificação boa fica como estava e o ponto da pílula com "Atualizar agora" continua.
// O service worker não guarda versao.json. Dados fictícios; nada sai do 127.0.0.1.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const { execFileSync } = require('child_process');
const raiz = path.resolve(__dirname, '../..');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-versao-sw-'));
  execFileSync(process.execPath, [path.join(raiz, 'scripts/celular-site.mjs'), dir], { stdio: 'ignore' });
  const versao = JSON.parse(fs.readFileSync(path.join(dir, 'versao.json'), 'utf8')).versao;
  let modo = { tipo: 'ok', v: versao }; const pedidosVersao = [];
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/site/versao.json') { pedidosVersao.push(q.url);
      if (modo.tipo === 'fora') return q.socket.destroy();
      if (modo.tipo === 'mudo') return;                         // nunca responde
      if (modo.tipo !== 'ok') { r.statusCode = modo.tipo; return r.end('erro'); }
      r.setHeader('Content-Type', 'application/json'); r.setHeader('Cache-Control', 'no-cache'); return r.end(JSON.stringify({ versao: modo.v, geradoEm: '2026-12-23T10:00:00Z' })); }
    const f = path.join(dir, u.replace(/^\/site\/?/, '') || 'index.html');
    if (!u.startsWith('/site/') || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.setHeader('Cache-Control', 'no-cache'); r.end(fs.readFileSync(f));
  });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 600)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/site/';
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), erros = [], externos = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message));
    await m.addInitScript(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.verif', JSON.stringify({ em: new Date().toISOString(), ok: true, remota: '0.0.0', nova: '' })); });
    await m.goto(base); await m.waitForSelector('#ver');
    await m.evaluate(() => navigator.serviceWorker.ready); await m.reload(); await m.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 }); await m.waitForSelector('#ver');
    const ult = () => m.evaluate(() => JSON.parse(localStorage.getItem('linha.verif') || 'null'));
    const verificar = async () => {
      if (!(await m.$('#verChk'))) { await m.click('#ver'); await m.locator('#verChk').waitFor(); }
      await m.evaluate(() => { const e = document.getElementById('verMsg'); if (e) e.textContent = ''; });
      await m.click('#verChk'); await m.waitForFunction(() => { const e = document.getElementById('verMsg'); return e && e.textContent.trim(); }, null, { timeout: 15000 });
      return m.locator('#verMsg').innerText();
    };
    const fecha = async () => { if (await m.$('#verFecha')) await m.click('#verFecha'); };

    await caso('site no ar e na mesma versão: em dia', async () => {
      modo = { tipo: 'ok', v: versao }; assert.equal(await verificar(), 'Você já está na versão mais nova.'); await fecha();
    });
    for (const [rot, tipo] of [['fora do ar (conexão cai)', 'fora'], ['503', 503], ['404', 404]]) {
      await caso('site ' + rot + ' com o aparelho online: "O site não respondeu", sem marcar em dia agora', async () => {
        const a = await ult(); await m.waitForTimeout(20); modo = { tipo };
        assert.match(await verificar(), /O site não respondeu/); const d = await ult();
        assert.equal(d.em, a.em, 'a última verificação boa mudou para agora: ' + JSON.stringify([a, d])); assert.ok(d.falhaEm > a.em, 'a falha fica registrada');
        await fecha();
      });
    }
    await caso('site cai depois de detectar versão nova: o ponto e o "Atualizar agora" continuam', async () => {
      modo = { tipo: 'ok', v: '9.9.9' }; assert.equal(await verificar(), 'Há versão nova: 9.9.9.'); await fecha();
      assert.ok(await m.$('#ver.nova'), 'ponto na pílula');
      for (const tipo of [503, 'fora']) {
        modo = { tipo }; assert.match(await verificar(), /O site não respondeu/);
        assert.ok(await m.$('#verAtu'), '"Atualizar agora" sumiu com o site ' + tipo); await fecha();
        assert.ok(await m.$('#ver.nova'), 'o ponto da pílula sumiu com o site ' + tipo);
      }
    });
    await caso('o service worker não guarda versao.json (nenhuma entrada por verificação)', async () => {
      const k = await m.evaluate(async () => { const out = []; for (const n of await caches.keys()) for (const q of await (await caches.open(n)).keys()) out.push(q.url); return out; });
      assert.deepEqual(k.filter(u => /versao\.json/.test(u)), [], 'cache: ' + k.join(', '));
    });
    await caso('site que não responde em 8 s: "O site não respondeu"', async () => {
      modo = { tipo: 'mudo' }; const t0 = Date.now(); assert.match(await verificar(), /O site não respondeu/); const dt = Date.now() - t0;
      assert.ok(dt >= 7000 && dt < 12000, 'tempo ' + dt + ' ms'); await fecha();
    });
    await caso('ao fechar a folha, o foco volta à pílula (Fechar e Esc)', async () => {
      await m.click('#ver'); await m.locator('#verFecha').waitFor(); await m.click('#verFecha');
      assert.equal(await m.evaluate(() => document.activeElement && document.activeElement.id), 'ver');
      await m.click('#ver'); await m.locator('#verFecha').waitFor(); await m.keyboard.press('Escape');
      assert.equal(await m.$('#bkm'), null, 'Esc fecha'); assert.equal(await m.evaluate(() => document.activeElement && document.activeElement.id), 'ver');
    });
    await caso('o site no ar de novo: volta a dizer a verdade', async () => {
      modo = { tipo: 'ok', v: versao }; assert.equal(await verificar(), 'Você já está na versão mais nova.'); await fecha();
      assert.equal(await m.$('#ver.nova'), null);
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok linha-versao-sw');
  } finally { if (browser) await browser.close(); srv.closeAllConnections(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
