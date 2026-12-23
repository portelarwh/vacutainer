// Pacote A · A2: Formulários A4 (aba "form" da Linha 360°, em Relatórios e formulários) em 360x640 com a fonte DejaVu (mais larga): o filtro
// "Mostrar" (#fmFiltro) cabe na barra, sem rolagem lateral na página nem na área; o mesmo em 390x844 e 1366x768. Só leiaute: o filtro continua
// filtrando. Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
/* na janela, não no documento: sob carga o script roda no documento em branco do quadro, que é trocado em seguida */
const DEJAVU = () => window.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = "*{font-family:'DejaVu Sans'!important}"; document.head.appendChild(s); });
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    for (const [width, height] of [[360, 640], [390, 844], [1366, 768]]) {
      const ctx = await browser.newContext({ viewport: { width, height } }); await ctx.addInitScript(DEJAVU);
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message));
      await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
      await page.goto(base + '/?demo=1#/relatorios?tab=formularios');
      const fr = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
      await fr.waitForSelector('#fmFiltro', { timeout: 60000 });
      const m = await fr.evaluate(() => { const s = document.querySelector('#fmFiltro'), bar = s.closest('.fm-bar'), card = bar.closest('.card'), d = document.documentElement, r = s.getBoundingClientRect(), rb = bar.getBoundingClientRect();
        return { fonte: getComputedStyle(s).fontFamily, dsw: d.scrollWidth, dcw: d.clientWidth, csw: card.scrollWidth, ccw: card.clientWidth, bsw: bar.scrollWidth, bcw: bar.clientWidth, sl: Math.round(r.left), sr: Math.round(r.right), bl: Math.round(rb.left), br: Math.round(rb.right), sw: Math.round(r.width), h: Math.round(r.height) }; });
      const rotulo = width + 'x' + height + ' com DejaVu';
      assert.match(m.fonte, /DejaVu/, rotulo + ': fonte DejaVu');
      assert.ok(m.dsw <= m.dcw, rotulo + ': página sem rolagem lateral: ' + JSON.stringify(m));
      assert.ok(m.csw <= m.ccw, rotulo + ': área sem rolagem lateral: ' + JSON.stringify(m));
      assert.ok(m.bsw <= m.bcw, rotulo + ': barra do filtro sem rolagem lateral: ' + JSON.stringify(m));
      assert.ok(m.sl >= m.bl && m.sr <= m.br, rotulo + ': o filtro fica dentro da barra: ' + JSON.stringify(m));
      assert.ok(m.h >= 24, rotulo + ': filtro com altura de alvo: ' + m.h);
      // comportamento igual: o filtro continua filtrando
      for (const v of ['todos', 'confirmar', 'abertos']) { await fr.selectOption('#fmFiltro', v); await fr.waitForFunction(x => document.querySelector('#fmFiltro')?.value === x, v); assert.equal(await fr.$eval('#fmFiltro', s => s.value), v, rotulo + ': filtro ' + v); }
      console.log('ok ' + rotulo + ': #fmFiltro cabe (' + m.sw + ' px na barra de ' + (m.br - m.bl) + ' px), sem rolagem lateral na página, na área e na barra');
      await ctx.close();
    }
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
    console.log('form-360: ok');
  } catch (e) { console.error('FALHA form-360:', e); process.exitCode = 1; } finally { if (browser) await browser.close(); srv.close(); }
})();
