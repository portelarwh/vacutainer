// Entrega 4 · Task 4 (22/12/2026), junto com PROD-ABRE (religou): com o Mapa aberto por cima do Equipamentos, o Voltar do navegador e o
// Fechar não mudam o período escolhido na casca (De, Até e turno), nem a aba do Equipamentos, nem o endereço; a casca não reentrega a rota
// ao Equipamentos ao fechar. Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos';
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.goto(base + '/?demo=1#/inicio');
    // período escolhido na casca: Personalizado, 03/11 a 09/11, um turno
    const grupo = page.getByRole('group', { name: 'Períodos de consulta' });
    await grupo.getByRole('button', { name: 'Personalizado', exact: true }).click();
    await page.getByLabel('De', { exact: true }).fill('2026-11-03'); await page.getByLabel('Até', { exact: true }).fill('2026-11-09');
    const turno = await page.evaluate(() => { const s = document.querySelector('select[aria-label="Turno"]'), o = [...s.options].find(x => x.value); return o ? o.value : ''; });
    if (turno) await page.locator('select[aria-label="Turno"]').selectOption(turno);
    const periodo = () => page.evaluate(() => ({ preset: document.querySelector('[aria-label="Períodos de consulta"] [aria-pressed="true"]')?.textContent, de: document.querySelector('input[aria-label="De"]')?.value,
      ate: document.querySelector('input[aria-label="Até"]')?.value, turno: document.querySelector('select[aria-label="Turno"]')?.value, faixa: document.querySelector('.filter-range')?.textContent }));
    const p0 = await periodo();
    assert.deepEqual([p0.preset, p0.de, p0.ate, p0.turno], ['Personalizado', '2026-11-03', '2026-11-09', turno], 'período escolhido: ' + JSON.stringify(p0));
    // Equipamentos na ficha (aba da casca), com o contexto da casca anotado a cada rota entregue
    await page.evaluate(() => { location.hash = '#/equip?tab=equip'; });
    const fe = await quadro(page, EQUIP);
    await fe.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function' && App.tab === 'equip', null, { timeout: 60000 });
    const cod = await fe.evaluate(() => { const c = eqs()[0].codigo; App.eq = c; App.fsub = 'visao'; render(); return c; });
    await fe.locator('.ficha [data-mapa-de="ficha"]').waitFor();
    await page.waitForTimeout(2500);   /* entregas da abertura do módulo */
    await fe.evaluate(() => { window.__rotas = []; const v = window.vacPagina, ir = v.ir; v.ir = function (aba, hash, contexto, opcoes) { window.__rotas.push({ aba, hash, contexto, opcoes }); return ir.apply(this, arguments); }; });
    const estado = async () => ({ hash: await page.evaluate(() => location.hash), ...(await fe.evaluate(() => ({ tab: App.tab, eq: App.eq, fsub: App.fsub, rotas: window.__rotas.length }))) });
    const e0 = await estado();
    assert.match(e0.hash, /^#\/equip\?tab=equip\b/);
    for (const modo of ['Voltar', 'Fechar', 'Voltar (2ª vez)']) {
      await fe.locator('.ficha [data-mapa-de="ficha"]').focus(); await page.keyboard.press('Enter');
      const fl = await (await page.locator('.module-sobre iframe[title="' + LINHA + '"]:not(.abrindo)').elementHandle({ timeout: 60000 })).contentFrame();
      await fl.waitForFunction(c => typeof App !== 'undefined' && App.sobre === c, cod, { timeout: 20000 });
      await page.waitForTimeout(400);
      if (modo.startsWith('Voltar')) await page.evaluate(() => history.back()); else await page.locator('.module-sobre .sobre-fechar').click();
      await page.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 10000 });
      await page.waitForTimeout(2500);   /* uma reentrega atrasada apareceria aqui */
      const e1 = await estado();
      assert.deepEqual(e1, e0, modo + ': mesma aba, mesmo equipamento, mesmo endereço e nenhuma rota reentregue ao Equipamentos');
      ok(modo + ' com o Mapa aberto: a aba e o endereço do Equipamentos continuam; nenhuma rota reentregue');
    }
    // o período da casca continua o escolhido (volta à Visão da linha por um endereço novo, não pelo histórico)
    await page.evaluate(() => { location.hash = '#/inicio'; });
    await page.waitForFunction(() => /^#\/inicio/.test(location.hash) && !!document.querySelector('.filter-range'), null, { timeout: 10000 });
    assert.deepEqual(await periodo(), p0, 'o período da casca continua o escolhido');
    ok('o período da casca (Personalizado, De, Até e turno) continua o escolhido depois de Voltar e Fechar com o Mapa aberto');
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    console.log('casca-sobre-periodo: ok');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA casca-sobre-periodo:', e); process.exit(1); });
