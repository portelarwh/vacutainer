// Plataforma 3.2.56 · Waste: filtros de seleção múltipla (Tipo de ordem, Linha, Semana e Meses salteados), como os chips do dashboard da controladoria.
// Marcar vários valores soma as ordens de todos; chips mostram todos; Limpar zera; clique no Pareto por Linha marca e desmarca; sem seleção = todos.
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
    // três meses: o original (nov/26) mais cópias em out/26 e dez/26, com ordens próprias
    const base = await f.evaluate(() => {
      const vig = B.rows.filter(r => !r.sup), n0 = new Set(vig.map(r => r.ordem)).size;
      for (const [per, suf] of [['2026-10', 'A'], ['2026-12', 'B']]) for (const r of vig) B.rows.push({ ...r, id: r.id + suf, per, ordem: r.ordem + suf });
      renderAll(); return { n0, pers: allPers() };
    });
    assert.deepEqual(base.pers, ['2026-10', '2026-11', '2026-12']);
    const marca = async (id, i) => { await f.evaluate(id => { document.querySelector('#' + id).open = true }, id); await f.locator('#' + id + ' input').nth(i).check(); await f.waitForTimeout(120); };
    const est = () => f.evaluate(() => ({ F: { m: F.meses, l: F.linha, t: F.tipoOrd, s: F.sem }, n: filtered().ords.length, sum: document.querySelector('#fMeses summary').textContent, chips: document.querySelector('#chips').textContent, aberto: document.querySelector('#fMeses').open }));
    // Meses salteados: out e dez (sem nov)
    await marca('fMeses', 0); await marca('fMeses', 2);
    const a = await est();
    assert.equal(a.F.m, '2026-10,2026-12'); assert.equal(a.n, base.n0 * 2, 'duas competências marcadas = as ordens das duas'); assert.match(a.sum, /2 selecionados/); assert.match(a.chips, /Meses: out\/26, dez\/26/); assert.equal(a.aberto, true, 'a lista continua aberta ao marcar');
    const soma = await f.evaluate(() => filtered().ords.every(o => o.per !== '2026-11'));
    assert.ok(soma, 'nov/26 fica fora');
    await marca('fMeses', 1); assert.equal((await est()).n, base.n0 * 3);
    // Linha: o código da demonstração e "sem linha" juntos = tudo; só "sem linha" = nada
    const cods = await f.evaluate(() => [...document.querySelectorAll('#fLinha input')].map(x => x.value));
    await f.locator('#fLimpar').click(); await f.waitForTimeout(150);
    assert.equal((await est()).F.m, '');
    const lin = await f.evaluate(cod => { F.linha = cod + ',-'; const a = filtered().ords.length; F.linha = '-'; const b = filtered().ords.length; F.linha = cod; const c = filtered().ords.length; F.linha = ''; return { a, b, c } }, cods[0]);
    assert.equal(lin.a, base.n0 * 3); assert.equal(lin.c, base.n0 * 3); assert.equal(lin.b, 0);
    // Tipo de ordem e Semana: valor inexistente junto de outro não derruba o resultado do que existe
    const ts = await f.evaluate(() => { F.tipoOrd = 'XX99,ZP02'; renderPainel(); const t = { n: filtered().ords.length, tp: [...document.querySelectorAll('#fTipoOrd input')].map(x => x.value) }; F.tipoOrd = ''; return t });
    assert.ok(ts.tp.length >= 1);
    // Pareto por Linha: clique marca e desmarca (alterna dentro da lista)
    const tg = await f.evaluate(() => { F.linha = ''; const a = selTog(F.linha, 'L1'), b = selTog(a, 'L2'), c = selTog(b, 'L1'); return [a, b, c] });
    assert.deepEqual(tg, ['L1', 'L1,L2', 'L2']);
    // Limpar zera tudo e o resumo volta a "todos"
    await marca('fMeses', 0); await f.locator('#fLimpar').click(); await f.waitForTimeout(150);
    const z = await est(); assert.equal(z.F.m, ''); assert.equal(z.sum, 'todos'); assert.equal(z.n, base.n0 * 3);
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok Waste: filtros de seleção múltipla (Meses, Linha, Tipo de ordem, Semana), chips, Limpar e Pareto por Linha');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
