// NAV-SETA: no Lançamento, clicar várias vezes no mesmo ponto das setas "Dia anterior" e "Próximo dia" anda um dia por clique, passando por dia com
// dados e dia vazio e por todos os dias da semana. Mouse de verdade, em seis larguras; até 560 px, setas de 44 × 44 no mesmo lugar nos dois dias. Dados fictícios (demonstração).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const soma = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
/* a seta já desenhada e parada: duas leituras iguais seguidas */
const parada = async s => { let a = ''; for (let i = 0; i < 100; i++) { const c = await s.boundingBox().catch(() => null), t = JSON.stringify(c); if (c && t === a) return c; a = t; await new Promise(r => setTimeout(r, 100)); } throw new Error('a seta não parou'); };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), falhas = [];
  try {
    for (const w of [1920, 1440, 1024, 700, 390, 360]) {
      const p = await b.newPage({ viewport: { width: w, height: 1000 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
      await p.clock.setFixedTime(new Date('2026-11-19T10:00:00')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await p.locator('.avatar').first().waitFor();
      await p.evaluate(() => { location.hash = '#/oee?tab=launch'; });
      const f = await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await f.waitForFunction(() => window.vacPagina?.pronto()); await f.waitForSelector('#cabDia #dMais');
      for (const n of [-1, 1]) {
        const ini = n < 0 ? '2026-11-23' : '2026-11-15', cheio = []; await f.evaluate(d => { App.sel.date = d; render(); }, ini);
        const seta = f.locator(`[data-dnav="${n}"]:visible`).first(), c = await parada(seta), x = c.x + c.width / 2, y = c.y + c.height / 2;
        for (let i = 1; i <= 8; i++) {
          await p.mouse.click(x, y); await f.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          const r = await f.evaluate(() => [App.sel.date, !!document.querySelector('#cabDia')]); cheio.push(r[1]);
          if (r[0] !== soma(ini, n * i)) { falhas.push(`${w} px, seta ${n}: clique ${i} parou em ${r[0]}`); break; }
        }
        if (cheio.length === 8) assert.ok(cheio.includes(true) && cheio.includes(false), 'o caminho passa por dia com dados e dia vazio');
      }
      if (w <= 560) for (const n of [-1, 1]) { const medida = async d => { await f.evaluate(d => { App.sel.date = d; render(); }, d); const c = await parada(f.locator(`[data-dnav="${n}"]:visible`).first()); return [c.x, c.y, c.width, c.height].map(Math.round); };
        const cheio = await medida('2026-11-19'), vazio = await medida('2026-11-22'); if (cheio[2] < 44 || cheio[3] < 44 || String(cheio) !== String(vazio)) falhas.push(`${w} px, seta ${n}: dia cheio ${cheio}, vazio ${vazio}`); }
      assert.ok(await f.evaluate(() => document.documentElement.scrollWidth <= innerWidth), w + ' px: sem rolagem para o lado'); assert.deepEqual(erros, []); await p.close();
    }
    assert.deepEqual(falhas, []);
    console.log('ok setas do dia: um dia por clique no mesmo ponto, dia cheio ou vazio, em 6 larguras; 44 × 44 no celular');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
