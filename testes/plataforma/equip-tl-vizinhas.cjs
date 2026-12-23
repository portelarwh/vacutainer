// 3.2.189 (devolução do juiz do #397) · Equipamentos › Linha do tempo: com duas paradas próximas, o clique no CENTRO da parada A marca a A e o
// da B marca a B; o painel e o "Abrir no Paradas" levam à parada certa. A área extra de clique (alvo de 24 px, A3) fica por baixo da barra
// visível e para na metade do vão entre as duas. Turno 06h–23h; A, vão, B = 5/8/5, 10/5/3, 15/3/5 e 5/3/5 min; 1440, 1366 e 390 px.
// Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const CASOS = [[5, 8, 5], [10, 5, 3], [15, 3, 5], [5, 3, 5]], DIA = '2026-11-09';
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(), erros = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForSelector('.sq-g', { timeout: 30000 });
    const falhas = []; let n = 0;
    for (const w of [1440, 1366, 390]) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const [a, gap, b] of CASOS) {
        const cod = await f.evaluate(({ a, gap, b, DIA }) => {
          const eq = eqs()[0].codigo, hm = m => DIA + 'T' + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), A = 600, B = A + a + gap, t = (estado, i, fm, ev) => ({ dia: DIA, equipamento: eq, estado, ini: hm(i), fim: hm(fm), min: fm - i, ...(ev ? { evento: ev, codigo: 'C1' } : {}) });
          if (!window.__oee) window.__oee = Ext.oee.estadosEquipamento;
          Ext.oee.estadosEquipamento = { ...window.__oee, trechosDias: 1, turnos: [{ dia: DIA, turno: '1º Turno', ini: hm(360), fim: hm(1380) }],
            trechos: [t('prod', 360, A), t('parada', A, A + a, 'EV-A'), t('prod', A + a, B), t('parada', B, B + b, 'EV-B'), t('prod', B + b, 1380)] };
          App.tab = 'saude'; App.viz = 'tempo'; App.gav = null; App.tlSel = ''; App.tlDia = DIA; render(); return { eq, A: hm(A), B: hm(B) };
        }, { a, gap, b, DIA });
        for (const [alvo, ini, ev] of [['A', cod.A, 'EV-A'], ['B', cod.B, 'EV-B']]) {
          await f.evaluate(() => { App.tlSel = ''; render(); });
          const bt = f.locator(`button.tl-s[data-tls="${cod.eq}|${ini}"]`); await bt.scrollIntoViewIfNeeded(); let q = await bt.boundingBox();
          for (let k = 0; k < 20; k++) { await page.waitForTimeout(50); const q2 = await bt.boundingBox(); if (q2 && q && q2.x === q.x && q2.y === q.y) break; q = q2; }   /* rolagem terminada: a caixa medida é a do clique */
          await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2); n++;
          const r = await f.evaluate(() => ({ sel: App.tlSel, href: document.querySelector('.tl-pn a[href*="paradas"]')?.getAttribute('href') || '' }));
          const nome = `${w} px, ${a}/${gap}/${b} min, centro de ${alvo}`;
          if (r.sel !== cod.eq + '|' + ini) falhas.push(nome + ': marcou ' + r.sel);
          else if (!new RegExp('(\||%7C|%257C)' + ev + '$').test(r.href)) falhas.push(nome + ': Abrir no Paradas leva a ' + decodeURIComponent(r.href));
        }
      }
    }
    assert.deepEqual(falhas, [], 'parada errada:\n' + falhas.join('\n'));
    assert.deepEqual(erros, []);
    console.log('ok Linha do tempo: o centro de cada parada marca ela mesma e o Abrir no Paradas leva a ela (' + n + ' cliques, 4 casos, 3 larguras)');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
