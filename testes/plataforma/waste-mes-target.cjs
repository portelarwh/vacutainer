// Plataforma 3.2.56 · Waste: gráfico "MUV × target por mês" (target empilhado Sustaining + MUV, MUV do mês ao lado, % do target), como o
// acompanhamento MUV × Target do dashboard da controladoria. Dados da demonstração com meses copiados, metas simuladas, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows.length);
    const r = await f.evaluate(() => {
      const m0 = window.metasMuv, v0 = window.vacMetaAreaMes, ln = (linhasOpc()[0] || ['-'])[0];
      const vig = B.rows.filter(x => !x.sup); for (const [per, suf] of [['2026-10', 'A'], ['2026-12', 'B']]) for (const x of vig) B.rows.push({ ...x, id: x.id + suf, per, ordem: x.ordem + suf });
      try {
        window.metasMuv = () => [{ codigo: 'WASTE-MUV-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }, { codigo: 'WASTE-SUS-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }];
        window.vacMetaAreaMes = c => ({ valor: /SUS/.test(c) ? 40 : 100 }); _metaMes.clear(); renderAll();
        const com = { svg: !!document.querySelector('#chMesTgt svg'), meses: [...document.querySelectorAll('#chMesTgt svg text')].filter(t => /\/26$/.test(t.textContent)).map(t => t.textContent), cores: [...document.querySelectorAll('#chMesTgt svg rect')].map(x => x.getAttribute('fill')), txt: document.querySelector('#chMesTgt').textContent.replace(/\s+/g, ' ') };
        window.metasMuv = () => []; window.vacMetaAreaMes = () => null; B.config.meta = ''; _metaMes.clear(); renderAll();
        const sem = document.querySelector('#chMesTgt').textContent.replace(/\s+/g, ' ');
        return { com, sem };
      } finally { window.metasMuv = m0; window.vacMetaAreaMes = v0; _metaMes.clear(); renderAll(); }
    });
    assert.ok(r.com.svg); assert.deepEqual(r.com.meses, ['out/26', 'nov/26', 'dez/26'], 'um grupo de barras por mês do FY');
    assert.ok(r.com.cores.includes('#004593') && r.com.cores.includes('#7fa7d9'), 'target empilhado: Sustaining e MUV');
    assert.ok(r.com.cores.includes('var(--good)'), 'MUV negativo em verde');
    assert.match(r.com.txt, /Valores inteiros/); assert.match(r.sem, /Sem target cadastrado/);
    assert.ok(!/NaN|undefined/.test(r.com.txt + r.sem));
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok MUV × target por mês: target empilhado (Sustaining + MUV), MUV do mês e aviso sem target');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
