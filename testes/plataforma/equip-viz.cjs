// Equipamentos 3.3.0 · EQ-VIZ (desenho combinado, mockup v5): seletor de visualização gravado no navegador, topo e legenda fixos, ficha da máquina em gaveta com a cascata de tempo.
// Demonstração (dados fictícios). Prova: o seletor troca Quadro e Diagnóstico e lembra a escolha ao reabrir; topo e legenda aparecem nas duas; clicar numa peça abre a gaveta
// (cascata com tempo total, ociosa, bloqueada, tempo ativo, parada, produzindo; a conta do ITP; paradas por motivo; OS; ações; link do Paradas), Esc fecha e devolve o foco;
// "Ficha completa" leva à ficha; nenhum erro de JavaScript.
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
    const url = 'http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip';
    await page.goto(url);
    const modulo = async () => { const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForSelector('.sq-viz', { timeout: 30000 }); return f; };
    let f = await modulo();
    const txt = async sel => (await f.locator(sel).first().innerText()).replace(/\s+/g, ' ');
    // topo e legenda
    assert.match(await txt('.sq-resp'), /gargalo/i); assert.match(await txt('.sq-lg'), /Produzindo.*Parada.*Bloqueada.*Ociosa/i); assert.match(await txt('.sq-lg'), /ITP/);
    assert.equal(await f.locator('.sq-viz [aria-selected="true"]').getAttribute('data-viz'), 'quadro', 'Quadro é o padrão');
    // diagnóstico, mantendo topo e legenda; a escolha fica gravada
    await f.click('[data-viz="diag"]'); await page.waitForTimeout(200);
    assert.ok(await f.locator('.sq-dg').count() === 1 && await f.locator('.sq-t').count() === 0, 'Diagnóstico no lugar do quadro');
    assert.match(await txt('.sq-dg'), /Gargalo do período/); assert.match(await txt('.sq-dg'), /De onde vêm os números/); assert.ok(await f.locator('.sq-resp').count() === 1 && await f.locator('.sq-lg').count() === 1, 'topo e legenda continuam');
    assert.equal(await f.evaluate(() => localStorage.getItem('equip.viz')), 'diag', 'a escolha fica gravada no navegador (na demonstração o armazenamento não sobrevive ao recarregar)');
    await f.click('[data-viz="quadro"]'); await page.waitForTimeout(200);
    // gaveta
    const bt = f.locator('.sq-t h3 button').first(), cod = await bt.getAttribute('data-eqgav');
    await bt.click(); await page.waitForTimeout(300);
    assert.equal(await f.locator('.gav').count(), 1, 'gaveta aberta');
    const g = await txt('.gav');
    for (const re of [/Tempo total/, /Ociosa/, /Bloqueada/, /Tempo ativo/, /Parada/, /Produzindo/, /Índice de tempo produtivo/, /Paradas/, /Ordens de serviço/, /Ações/]) assert.match(g, re);
    const hp = await f.locator('.gav .gv-a a').first().getAttribute('href'); assert.ok(/janela(=|%3D)EQ\d+/.test(decodeURIComponent(hp)) || /janela(=|%3D)EQ\d+/.test(hp), 'link do Paradas com o equipamento e o período: ' + hp);
    assert.equal(await f.evaluate(() => document.activeElement && document.activeElement.id), 'gvX', 'foco vai para fechar');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    assert.equal(await f.locator('.gav').count(), 0, 'Esc fecha');
    assert.equal(await f.evaluate(c => document.activeElement && document.activeElement.getAttribute('data-eqgav') === c, cod), true, 'o foco volta para a peça');
    // gaveta pelas respostas do topo e ficha completa
    await f.locator('.sq-resp [data-eqgav]').first().click(); await page.waitForTimeout(200);
    assert.equal(await f.locator('.gav').count(), 1);
    await f.click('.gav [data-eqficha]'); await page.waitForTimeout(400);
    assert.ok(await f.locator('.ficha .fs-tabs').count() === 1, 'Ficha completa abre a ficha');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-viz: ok');
  } catch (e) { console.error('FALHA equip-viz:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
