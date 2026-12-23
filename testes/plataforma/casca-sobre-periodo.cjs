// Entrega 4 · Task 4 (22/12/2026), junto com PROD-ABRE (religou): com o Mapa aberto por cima do Equipamentos, o Voltar do navegador e o
// Fechar não mudam o período escolhido na casca (De, Até e turno), nem a aba do Equipamentos, nem o endereço; a casca não reentrega a rota
// ao Equipamentos ao fechar. Também com a virada do dia com o Mapa aberto (NAV-04-B). Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos';
const ok = m => console.log('ok ' + m);
const espera = ms => new Promise(r => setTimeout(r, ms));

// virada do dia (NAV-04-B, main 5948577) com o Mapa aberto: às 23:57 de 22/12 abre o Mapa; o relógio passa da meia-noite com a
// sobreposição aberta; depois Voltar e, no outro ciclo, Fechar. O período escolhido (preset e, no Personalizado, De, Até e turno) e a aba
// do Equipamentos continuam; nenhuma rota reentregue ao Equipamentos nem à Linha 360° por cima; o dia novo chega ao Equipamentos só como
// período (vacPagina.periodo), sem tirá-lo da ficha.
async function virada(browser, base) {
  for (const [modo, pers] of [['Voltar', false], ['Fechar', true]]) {
    const erros = [], externos = [], ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-22T23:57:00-03:00'));
    await page.goto(base + '/?demo=1#/inicio');
    const grupo = page.getByRole('group', { name: 'Períodos de consulta' });
    await grupo.waitFor();
    if (pers) {
      await grupo.getByRole('button', { name: 'Personalizado', exact: true }).click();
      await page.getByLabel('De', { exact: true }).fill('2026-12-15'); await page.getByLabel('Até', { exact: true }).fill('2026-12-22');
      const t = await page.evaluate(() => { const s = document.querySelector('select[aria-label="Turno"]'), o = [...s.options].find(x => x.value); return o ? o.value : ''; });
      if (t) await page.locator('select[aria-label="Turno"]').selectOption(t);
    }
    const periodo = () => page.evaluate(() => ({ preset: document.querySelector('[aria-label="Períodos de consulta"] [aria-pressed="true"]')?.textContent, de: document.querySelector('input[aria-label="De"]')?.value,
      ate: document.querySelector('input[aria-label="Até"]')?.value, turno: document.querySelector('select[aria-label="Turno"]')?.value }));
    const p0 = await periodo();
    await page.evaluate(() => { location.hash = '#/equip?tab=equip'; });
    const fe = await quadro(page, EQUIP);
    await fe.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function' && App.tab === 'equip' && window.vacPagina?.pronto?.(), null, { timeout: 60000 });
    const cod = await fe.evaluate(() => { const c = eqs()[0].codigo; App.eq = c; App.fsub = 'visao'; render(); return c; });
    await fe.locator('.ficha [data-mapa-de="ficha"]').waitFor();
    await espera(2500);
    await fe.evaluate(() => { window.__rotas = []; window.__pers = []; const v = window.vacPagina, ir = v.ir, pe = v.periodo;
      v.ir = function (aba, hash) { window.__rotas.push([aba, hash]); return ir.apply(this, arguments); };
      v.periodo = function (c) { window.__pers.push(c && c.to); return pe.apply(this, arguments); }; });
    const estado = async () => ({ hash: await page.evaluate(() => location.hash), ...(await fe.evaluate(() => ({ tab: App.tab, eq: App.eq, fsub: App.fsub, rotas: window.__rotas.length }))) });
    const e0 = await estado();
    await fe.locator('.ficha [data-mapa-de="ficha"]').focus(); await page.keyboard.press('Enter');
    const fl = await (await page.locator('.module-sobre iframe[title="' + LINHA + '"]:not(.abrindo)').elementHandle({ timeout: 60000 })).contentFrame();
    await fl.waitForFunction(c => typeof App !== 'undefined' && App.sobre === c, cod, { timeout: 20000 });
    await espera(800);
    await fl.evaluate(() => { window.__rotasL = 0; const v = window.vacPagina, ir = v.ir; v.ir = function () { window.__rotasL++; return ir.apply(this, arguments); }; });
    // o dia vira com a sobreposição aberta
    await page.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));   /* a casca relê o relógio em até 1,5 s */
    await espera(4000);
    assert.equal(await page.evaluate(() => !!document.querySelector('.module-sobre') && !!window.vacAppHost.sobre()), true, modo + ': a sobreposição continua aberta na virada');
    assert.deepEqual(await fl.evaluate(() => [App.sobre, window.__rotasL]), [cod, 0], modo + ': a Linha 360° por cima continua no equipamento, sem rota reentregue');
    if (modo === 'Voltar') await page.evaluate(() => history.back()); else await page.locator('.module-sobre .sobre-fechar').click();
    await page.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 10000 });
    // a casca redesenha (menu Mais, como no nav04b-virada-modulos) até o dia novo chegar ao Equipamentos, se o período o inclui
    const mais = page.locator('.engine-commands button[aria-haspopup="menu"]');
    for (let i = 0; i < 20 && !pers && !(await fe.evaluate(() => window.__pers.includes('2026-12-23'))); i++) { if (i > 3 && await mais.count()) { await mais.first().click(); await espera(300); await page.keyboard.press('Escape'); } await espera(300); }
    await espera(2500);
    const e1 = await estado();
    assert.deepEqual(e1, e0, modo + ' depois da virada: mesma aba, mesmo equipamento, mesmo endereço e nenhuma rota reentregue ao Equipamentos');
    const pers1 = await fe.evaluate(() => window.__pers);
    if (pers) assert.ok(!pers1.some(t => t && t !== '2026-12-22'), 'Personalizado: nenhum período novo mandado ao Equipamentos: ' + JSON.stringify(pers1));
    else assert.ok(pers1.includes('2026-12-23'), 'o dia novo chega ao Equipamentos como período: ' + JSON.stringify(pers1));
    await page.evaluate(() => { location.hash = '#/inicio'; });
    await page.waitForFunction(() => /^#\/inicio/.test(location.hash) && !!document.querySelector('[aria-label="Períodos de consulta"]'), null, { timeout: 10000 });
    const p1 = await periodo();
    if (pers) assert.deepEqual(p1, p0, 'Personalizado: De, Até e turno continuam'); else assert.equal(p1.preset, p0.preset, 'o período escolhido (' + p0.preset + ') continua');
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    ok('virada do dia com o Mapa aberto, depois ' + modo + ': ' + (pers ? 'Personalizado (De, Até e turno) igual' : 'período "' + p0.preset + '" continua e o dia novo chega como período') + '; aba e endereço do Equipamentos iguais; nenhuma rota reentregue');
    await ctx.close();
  }
}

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
    await ctx.close();
    await virada(browser, base);
    console.log('casca-sobre-periodo: ok');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA casca-sobre-periodo:', e); process.exit(1); });
