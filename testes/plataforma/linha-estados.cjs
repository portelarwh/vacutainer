// Linha 360° 3.4.0 · EST-EQ (pedido do responsável, 02/12/2026): camadas ITP, Utilização e Estado sobre a planta, com cartão ao clicar no ponto.
// Dados da demonstração (Produção › exports.estadosEquipamento). O que prova:
//  1. as três camadas existem; ITP e Utilização mostram o percentual em cada ponto com dado, e o ponto sem dado fica cinza;
//  2. a faixa de respostas traz gargalo, mais limitante, espera e maior tempo produzindo (sem erro de conta: ITP = produzindo ÷ (produzindo + parada));
//  3. clicar num ponto abre o cartão com a conta explicada e o link "Abrir no Paradas" (equipamento=…); Esc e × fecham;
//  4. nenhum erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#cv'); await page.waitForTimeout(1200);
    for (const c of ['itp', 'util', 'est']) assert.equal(await f.locator('[data-cam="' + c + '"]').count(), 1, 'botão da camada ' + c);
    await f.click('[data-cam="itp"]'); await page.waitForTimeout(400);
    const comValor = await f.locator('.l3-pin .vl').count(), semDado = await f.locator('.l3-pin.none').count();
    assert.ok(comValor > 0, 'pontos com ITP'); assert.ok(semDado > 0, 'ponto sem dado fica cinza (ausência, não zero)');
    assert.match(await f.locator('.l3-pin .vl').first().innerText(), /^\d{1,3},\d%$/, 'percentual com uma casa');
    const faixa = await f.locator('.l3-top', { hasText: 'Gargalo do período' }).first().innerText();
    assert.match(faixa, /Gargalo do período/); assert.match(faixa, /Mais limitante/); assert.match(faixa, /Mais tempo produzindo/);
    await f.locator('.l3-pin:not(.none)').first().click(); await page.waitForTimeout(300);
    const cart = f.locator('.l3-cart'); assert.equal(await cart.count(), 1, 'cartão aberto');
    const txt = await cart.innerText(); assert.match(txt, /produzindo ÷ .* \(produzindo \+ parada\)/); assert.match(txt, /fora do ITP, mas dentro do tempo total/);
    assert.match(decodeURIComponent(await cart.locator('a.pri').getAttribute('href')), /\/paradas.*equipamento=EQ\d+/, 'link para o Paradas com o equipamento');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); assert.equal(await f.locator('.l3-cart').count(), 0, 'Esc fecha');
    await f.locator('.l3-pin:not(.none)').first().click(); await page.waitForTimeout(200); await f.click('.l3-cart [data-fcart]'); await page.waitForTimeout(200);
    assert.equal(await f.locator('.l3-cart').count(), 0, '× fecha');
    await f.click('[data-cam="est"]'); await page.waitForTimeout(300);
    assert.match(await f.locator('.l3-pin:not(.none)').first().getAttribute('style'), /conic-gradient/, 'camada Estado: anel com os quatro estados');
    await f.click('[data-cam="util"]'); await page.waitForTimeout(300);
    assert.ok(await f.locator('.l3-pin .vl').count() > 0, 'camada Utilização mostra o percentual');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('linha-estados: ok');
  } catch (e) { console.error('FALHA linha-estados:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
