// Equipamentos 3.1.0 · EST-EQ (pedido do responsável, 02/12/2026): Quadro de saúde, aba inicial, com ITP, utilização, respostas do período e link para o Paradas.
// Demonstração (dados fictícios). O que prova: abre por padrão; um cartão por equipamento; as cinco respostas; o título do equipamento leva à ficha;
// o link de Paradas leva o equipamento; o período muda a janela; nenhum erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-g', { timeout: 30000 });
    assert.equal((await f.locator('#nav .on').innerText()).trim(), 'Quadro de saúde', 'abre pelo Quadro de saúde');
    assert.ok(await f.locator('.sq-t').count() >= 10, 'um cartão por equipamento');
    const rs = await f.locator('.sq-c .rt').allInnerTexts();
    assert.deepEqual(rs.map(x => x.toLowerCase()), ['gargalo do período', 'equipamento mais limitante', 'máquinas com problema', 'perdendo tempo por espera', 'mais tempo produzindo']);
    const href = decodeURIComponent(await f.locator('.sq-r a[href*="paradas"]').first().getAttribute('href'));
    assert.match(decodeURIComponent(href), /paradas.*janela=EQ\d+/, 'link para o Paradas com o equipamento e o período');
    assert.match(await f.locator('.sq-n dd.g').first().innerText(), /^(\d{1,3},\d%|—)$/, 'ITP em percentual');
    const janela = async v => { await f.selectOption('#sqPer', v); await page.waitForTimeout(300); return f.locator('.sq-av').count(); };
    const vazios = (await janela('hoje')) + (await janela('ontem'));
    assert.ok(vazios >= 1, 'dia sem tempo por estado publicado: aviso claro (ausência, nunca zero)');
    assert.match(await f.locator('.sq-t').first().innerText(), /—|Sem tempo por estado/, 'cartão sem dado mostra traço, não zero');
    await f.selectOption('#sqPer', '7'); await page.waitForTimeout(300);
    await f.locator('.sq-t h3 button').first().click(); await page.waitForTimeout(300);
    assert.equal(await f.locator('.gav').count(), 1, 'o título abre a ficha do equipamento em gaveta (3.3.0)');
    await f.click('.gav [data-eqficha]'); await page.waitForTimeout(300);
    assert.equal((await f.locator('#nav .on').innerText()).trim(), 'Equipamentos', 'Ficha completa leva à aba Equipamentos');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-saude: ok');
  } catch (e) { console.error('FALHA equip-saude:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
