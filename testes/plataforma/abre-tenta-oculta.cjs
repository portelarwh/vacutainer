// ABRE-TENTA-OCULTA (25/12/2026): a tentativa automática de 3 s para enquanto a página está oculta (outra aba na frente, janela minimizada) e volta na hora em que
// a página reaparece. Trocar de aba várias vezes durante uma tentativa não empilha outra. OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const { bases } = await generate(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), url = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
  try {
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => { }));
    /* conf.n = conferências da base pela casca; lenta = quanto cada uma demora */
    await p.addInitScript(arq => { if (window !== top) return; const g = FileSystemFileHandle.prototype.getFile; window.__conf = { n: 0, falha: true, lenta: 0 }; window.__oculta = false;
      Object.defineProperty(document, 'hidden', { get: () => __oculta }); Object.defineProperty(document, 'visibilityState', { get: () => __oculta ? 'hidden' : 'visible' });
      window.__esconde = v => { __oculta = v; document.dispatchEvent(new Event('visibilitychange')); };
      FileSystemFileHandle.prototype.getFile = async function () { const c = window.__conf, conf = this.name === arq && /protectFolder/.test(new Error().stack) && ++c.n && c.falha; const f = await g.call(this);
        if (conf) Object.defineProperty(f, 'text', { value: async () => { if (c.lenta) await new Promise(r => setTimeout(r, c.lenta)); throw new DOMException('arquivo em uso (teste)', 'NotReadableError'); } }); return f; }; }, files.paradas);
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
    await p.evaluate(async ({ bases, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Tenta', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
      for (const [i, f] of Object.entries(files)) { if (!bases[i]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[i])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, files });
    await p.goto(url + '#/inicio'); await require('./conectar-pasta.cjs')(p, 'Pasta-Tenta'); await p.evaluate(() => { location.hash = '#/paradas'; });
    const tentar = p.locator('section.module-frame:not([hidden])').getByRole('button', { name: 'Tentar conexão novamente' }); await tentar.waitFor({ timeout: 30000 });
    const n = () => p.evaluate(() => __conf.n);
    const n0 = await n(); await p.waitForTimeout(4500); assert.ok(await n() > n0, 'visível: tenta sozinha');
    await p.evaluate(() => __esconde(true)); await p.waitForTimeout(1500); const n1 = await n(); await p.waitForTimeout(8000); assert.equal(await n(), n1, 'oculta: nenhuma leitura a mais'); assert.equal(await tentar.count(), 1, 'o aviso continua');
    await p.evaluate(() => __esconde(false)); await p.waitForTimeout(1200); const n2 = await n(); assert.ok(n2 > n1, 'ao voltar, tenta na hora'); await p.waitForTimeout(4500); assert.ok(await n() > n2, 'e segue a cada 3 s');
    /* vai e volta durante uma tentativa lenta: a mesma tentativa, sem empilhar */
    await p.evaluate(() => { __esconde(true); __conf.lenta = 5000; }); await p.waitForTimeout(1500); const n3 = await n(); await p.evaluate(async () => { for (let i = 0; i < 6; i++) { __esconde(i % 2 === 1); await new Promise(r => setTimeout(r, 150)); } __esconde(false); }); await p.waitForTimeout(2000); const v = await n() - n3;
    assert.ok(v >= 1 && v <= 2, 'uma tentativa só: ' + v);
    await p.evaluate(() => { __conf.falha = false; }); await tentar.waitFor({ state: 'detached', timeout: 20000 }); assert.deepEqual(erros, []); console.log('ok a tentativa automática para com a página oculta e volta com ela');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
