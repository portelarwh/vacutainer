// Equipamentos 3.5.0 · EQ-PLANTA (matriz E-14): a visualização "Planta · Linha 360°" do seletor mostra cada equipamento com o ponto dele na planta e o valor da camada
// (ITP, Utilização, Estado), lista os sem ponto com o aviso e abre a Linha 360° já na camada escolhida, com o ponto selecionado. Demonstração (dados fictícios).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
    await page.goto(base + '#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-viz', { timeout: 30000 });
    const nQuadro = await f.locator('.sq-t').count();
    await f.click('[data-viz="planta"]'); await page.waitForTimeout(300);
    assert.equal(await f.locator('.sq-viz [aria-selected="true"]').getAttribute('data-viz'), 'planta');
    assert.ok(await f.locator('.sq-resp').count() === 1 && await f.locator('.sq-lg').count() === 1, 'topo e legenda continuam');
    // uma linha por equipamento com ponto; os sem ponto vão para o aviso; juntos somam o quadro
    const nCom = await f.locator('.pl-t tbody tr').count(), semTxt = (await f.locator('.pl-b [role="note"]').allInnerTexts()).join(' ');
    const nSem = +(/Sem ponto na planta \((\d+)\)/.exec(semTxt) || [0, 0])[1];
    assert.ok(nCom > 0 && nCom + nSem === nQuadro, 'com ponto ' + nCom + ' + sem ponto ' + nSem + ' = quadro ' + nQuadro);
    if (nSem) assert.match(semTxt, /Linha 360° › Configuração/);
    // camadas: ITP (padrão), Utilização, Estado; a escolha fica gravada
    assert.equal(await f.locator('[data-cam="itp"]').getAttribute('aria-pressed'), 'true');
    assert.ok(/\d/.test(await f.locator('.pl-t tbody tr').first().innerText()), 'valor do ITP');
    await f.click('[data-cam="util"]'); await page.waitForTimeout(150);
    assert.match(await f.locator('.pl-t thead').innerText(), /Utiliza/i);
    await f.click('[data-cam="est"]'); await page.waitForTimeout(150);
    assert.ok(await f.locator('.pl-t tbody .sq-m').count() >= 1, 'faixa de estados');
    assert.equal(await f.evaluate(() => localStorage.getItem('equip.cam')), 'est', 'camada gravada no navegador');
    // links: camada e ponto
    const href = await f.locator('.pl-t tbody a').first().getAttribute('href');
    assert.match(decodeURIComponent(href), /camada=est&ponto=/, 'link com camada e ponto: ' + href);
    assert.match(decodeURIComponent(await f.locator('.pl-b > .row a.pri').getAttribute('href')), /camada=est/);
    // a gaveta leva ao mapa pelo botão Mapa (Entrega 4: "Ver na planta" saiu da gaveta e da ficha; fica no Quadro e na Planta)
    await f.locator('.pl-t tbody .sq-rn').first().click(); await page.waitForTimeout(250);
    assert.match(await f.locator('.gav .gv-a').innerText(), /Mapa/);
    assert.doesNotMatch(await f.locator('.gav .gv-a').innerText(), /Ver na planta/);
    await page.keyboard.press('Escape');
    // a ficha mantém o "Ver na planta ›" da camada ITP, na linha do período (rodada final da entrega 4, M2)
    await f.evaluate(() => { App.gav = null; App.eq = eqs()[0].codigo; App.fsub = 'visao'; ir('equip'); }); await page.waitForTimeout(250);
    const itp = await f.evaluate(() => [...document.querySelectorAll('.ficha .fs-k a')].filter(a => /Ver na planta/.test(a.textContent)).map(a => decodeURIComponent(a.getAttribute('href'))));
    assert.equal(itp.length, 1, 'ficha com "Ver na planta ›" da camada ITP: ' + JSON.stringify(itp)); assert.match(itp[0], /camada=itp/);
    await f.evaluate(() => { App.tab = 'saude'; App.viz = 'planta'; render(); }); await page.waitForTimeout(250);
    // a Linha 360° abre na camada e no ponto
    await f.click('[data-cam="itp"]'); await page.waitForTimeout(150);
    const h = await f.locator('.pl-t tbody a').first().getAttribute('href');
    await page.goto(h); await page.reload();
    const l = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await l.waitForSelector('[data-cam]', { timeout: 30000 });
    assert.equal(await l.locator('[data-cam][aria-pressed="true"]').first().getAttribute('data-cam'), 'itp', 'Linha 360° na camada ITP');
    const pt = decodeURIComponent(h).split('ponto=')[1];
    assert.equal(await l.evaluate(() => String(App.sel)), pt, 'ponto selecionado na Linha 360°: ' + pt);
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-planta: ok');
  } catch (e) { console.error('FALHA equip-planta:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
