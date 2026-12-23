// Pacote A · A1 (contrato 1: ausência ou erro nunca vira zero). Equipamentos sem o resumo de Iniciativas (base ausente, com erro ou de versão
// anterior): "Ações" diz "sem dado" no cartão do Quadro de saúde, na gaveta e na ficha, e a gaveta diz o motivo; com o resumo lido e nenhuma ação,
// mostra 0 e "Nenhuma ação aberta.". Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await ctx.newPage(), erros = [], externos = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-g', { timeout: 30000 });
    const t = s => s.replace(/\s+/g, ' ').trim();
    /* lê as três vistas do mesmo equipamento: cartão do Quadro, gaveta e ficha */
    const vistas = async () => {
      const cod = await f.evaluate(() => { App.tab = 'saude'; App.viz = 'quadro'; App.gav = null; render(); return document.querySelector('.sq-t [data-eqgav]').dataset.eqgav; });
      const cartoes = (await f.locator('.sq-t .sq-r a[href*="inic"]').allInnerTexts()).map(t);
      await f.evaluate(c => { App.gav = c; render(); }, cod); await f.waitForSelector('.gav');
      const gav = t(await f.locator('.gav .gv-2 > div:nth-child(2)').innerText());
      await f.evaluate(c => { App.gav = null; App.tab = 'equip'; App.eq = c; App.fsub = 'visao'; render(); }, cod); await f.waitForSelector('.fs-n');
      const ficha = t(await f.locator('.fs-n > div', { has: f.locator('dt', { hasText: /^Ações$/ }) }).locator('dd').innerText());
      return { cartoes, gav, ficha };
    };
    // 1 · sem o resumo de Iniciativas (arquivo ausente)
    await f.evaluate(() => { window.__ini = Ext.ini; Ext.ini = null; Ext.iniErr = 'iniciativas-base.json não está na pasta'; });
    let v = await vistas();
    assert.ok(v.cartoes.length >= 10, 'um link de Ações por cartão: ' + v.cartoes.length);
    assert.ok(v.cartoes.every(x => x === 'Ações sem dado'), 'cartão: "Ações sem dado", não 0: ' + [...new Set(v.cartoes)].join(' | '));
    assert.match(v.gav, /^Ações · sem dado /, 'gaveta: título sem 0: ' + v.gav);
    assert.match(v.gav, /iniciativas-base\.json não está na pasta/, 'gaveta: diz o motivo');
    assert.doesNotMatch(v.gav, /Nenhuma ação aberta/, 'gaveta: não afirma que não há ação');
    assert.equal(v.ficha, 'sem dado', 'ficha: Ações sem dado, não 0');
    console.log('ok sem o resumo de Iniciativas: "sem dado" no cartão, na gaveta (com o motivo) e na ficha');
    // 2 · resumo lido e nenhuma ação: 0 de verdade
    await f.evaluate(() => { Ext.ini = { ...window.__ini, acoes: [] }; Ext.iniErr = ''; });
    v = await vistas();
    assert.ok(v.cartoes.every(x => x === 'Ações 0'), 'cartão: "Ações 0" com o resumo lido: ' + [...new Set(v.cartoes)].join(' | '));
    assert.match(v.gav, /^Ações · 0 Nenhuma ação aberta\./, 'gaveta: 0 e "Nenhuma ação aberta.": ' + v.gav);
    assert.equal(v.ficha, '0', 'ficha: 0');
    console.log('ok resumo lido sem ações: 0 no cartão, na gaveta e na ficha');
    // 3 · com o resumo da demonstração: o número que já existia
    await f.evaluate(() => { Ext.ini = window.__ini; });
    v = await vistas();
    assert.ok(v.cartoes.every(x => /^Ações \d+( \(\d+ atrasadas?\))?$/.test(x)), 'cartão: número com o resumo: ' + [...new Set(v.cartoes)].join(' | '));
    assert.match(v.ficha, /^\d+( \(\d+ atras\.\))?$/, 'ficha: número com o resumo: ' + v.ficha);
    console.log('ok resumo da demonstração: o número de sempre');
    // 4 · Linha 360°: a camada Ações abertas da planta e o resumo da área dizem "sem dados" sem o resumo de Iniciativas (os cartões já diziam)
    await page.evaluate(() => { location.hash = '#/linha'; });
    const l = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await l.waitForFunction(() => typeof App !== 'undefined' && typeof Ext !== 'undefined' && Ext.inic && window.vacPagina?.pronto(), null, { timeout: 60000 });
    const planta = () => l.evaluate(async () => { App.camada = 'ac'; App.zona = 'preparo'; App.zonas = true; ir('mapa'); await new Promise(r => setTimeout(r, 300));
      const t = [...document.querySelectorAll('#cv [data-pin]')].map(b => b.getAttribute('title')), z = [...document.querySelectorAll('.l3-leg[role=status] span')].map(s => s.textContent);
      return { pinos: t, area: z.find(x => /ação|Ações/.test(x)), zona: document.querySelector('#cv polygon[data-zona="preparo"]')?.getAttribute('aria-label') || '' }; });
    await l.evaluate(() => { window.__inic = Ext.inic; Ext.inic = null; });
    let m = await planta();
    assert.ok(m.pinos.length >= 10 && m.pinos.every(x => /Ações abertas: sem dados/.test(x)), 'pinos: "Ações abertas: sem dados", não 0: ' + m.pinos.slice(0, 3).join(' | '));
    assert.equal(m.area, 'Ações: sem dados', 'resumo da área: sem dados');
    assert.match(m.zona, /: sem dados$/, 'área na planta: sem dados: ' + m.zona);
    await l.evaluate(() => { Ext.inic = { ...window.__inic, acoes: [] }; });
    m = await planta();
    assert.ok(m.pinos.every(x => /Ações abertas: 0 /.test(x)), 'pinos: 0 com o resumo lido e nenhuma ação: ' + m.pinos.slice(0, 3).join(' | '));
    assert.equal(m.area, '0 ação(ões)', 'resumo da área: 0 com o resumo lido');
    await l.evaluate(() => { Ext.inic = window.__inic; });
    console.log('ok Linha 360°: camada Ações abertas e resumo da área com "sem dados" sem o resumo; 0 com o resumo lido');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
    console.log('equip-acoes-sem-dado: ok');
  } catch (e) { console.error('FALHA equip-acoes-sem-dado:', e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
