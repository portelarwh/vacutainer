// Plataforma 3.2.56 · Waste: "MUV × target por linha" também por área (campo Setor do cadastro de Linhas) e com o gráfico Target × MUV
// (Desempenho por Área do dashboard da controladoria). Mesmos números da tabela por linha, só agrupados. Dados da demonstração, em memória.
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
      const m0 = window.metasMuv, v0 = window.vacMetaAreaMes, s0 = window.setorLinha, ln = (linhasOpc()[0] || ['-'])[0];
      window.metasMuv = () => [{ codigo: 'WASTE-MUV-X', ativo: true, linha: ln, periodo: 'mês', unidade: 'R$' }]; window.vacMetaAreaMes = () => ({ valor: 100 }); window.setorLinha = () => 'Área Teste';
      const txt = () => document.querySelector('#chLinhaMeta').textContent.replace(/\s+/g, ' ');
      try {
        localStorage.removeItem('vac.waste.agrupLinha'); _metaMes.clear(); renderPainel();
        const lin = { t: txt(), svg: !!document.querySelector('#chLinhaMeta svg'), ativo: document.querySelector('#chLinhaMeta [data-agrup].on')?.dataset.agrup };
        document.querySelector('#chLinhaMeta [data-agrup="setor"]').click();
        const set = { t: txt(), svg: !!document.querySelector('#chLinhaMeta svg'), ativo: document.querySelector('#chLinhaMeta [data-agrup].on')?.dataset.agrup, guard: localStorage.getItem('vac.waste.agrupLinha') };
        document.querySelector('#chLinhaMeta [data-agrup="linha"]').click();
        return { lin, set, volta: document.querySelector('#chLinhaMeta [data-agrup].on')?.dataset.agrup };
      } finally { window.metasMuv = m0; window.vacMetaAreaMes = v0; window.setorLinha = s0; localStorage.removeItem('vac.waste.agrupLinha'); _metaMes.clear(); renderPainel(); }
    });
    assert.equal(r.lin.ativo, 'linha'); assert.ok(r.lin.svg, 'gráfico Target × MUV'); assert.match(r.lin.t, /LinhaMUVTargetDiferença% do target/);
    assert.equal(r.set.ativo, 'setor'); assert.equal(r.set.guard, 'setor'); assert.ok(r.set.svg);
    assert.match(r.set.t, /Área \(setor\)MUVTargetDiferença% do target/); assert.match(r.set.t, /Área Teste/);
    assert.equal(r.volta, 'linha');
    // mesmo MUV e mesmo target nas duas formas
    const nums = t => (t.match(/R\$ [\d.]+,\d\d/g) || []).slice(0, 4).join('|');
    assert.equal(nums(r.set.t), nums(r.lin.t), 'agrupar não muda os números');
    assert.ok(!/NaN|undefined/.test(r.lin.t + r.set.t));
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok MUV × target por linha ou área (setor), com gráfico Target × MUV; mesmos números nas duas formas');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
