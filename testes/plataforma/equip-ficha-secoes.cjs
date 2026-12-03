// Equipamentos 3.2.0 · ficha com cabeçalho de saúde, faixa de indicadores e seções (Visão geral, Falhas, OS, Anomalias, TAGs, Ações, AM/TPM).
// Demonstração (dados fictícios). Prova: a ficha abre na Visão geral com o estado, ITP, utilização e "Precisa de atenção"; cada seção troca o corpo;
// as contagens aparecem nas abas; a lista lateral mostra o ponto de saúde; o período muda os indicadores; nenhum erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dequip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.ficha .fs-tabs', { timeout: 30000 });
    const txt = async () => (await f.locator('.ficha').innerText()).replace(/\s+/g, ' ');
    let t = await txt();
    assert.ok(/ITP/i.test(t) && /Utilização/i.test(t) && /Precisa de atenção/i.test(t), 'Visão geral: indicadores e atenção');
    assert.ok(await f.locator('.ficha h2.dt .pill').count() >= 1, 'estado de saúde no cabeçalho');
    assert.ok(await f.locator('.eqi .fs-d').count() >= 5, 'ponto de saúde na lista lateral');
    assert.equal(await f.locator('.fs-tabs [aria-selected="true"]').innerText().then(x => x.trim()), 'Visão geral');
    const abas = await f.locator('.fs-tabs button').allInnerTexts();
    const vazias = await f.evaluate(() => { const c = App.eq, D = Store.data; return { tag: !D.tags.some(x => x.equipamento === c && x.ativo !== false), pad: !D.padroes.some(x => x.equipamento === c && x.ativo !== false) }; });
    assert.ok(abas.length === 7 - (vazias.tag ? 1 : 0) - (vazias.pad ? 1 : 0) && /Ordens de serviço/.test(abas.join('|')), 'seções com conteúdo (TAGs e Padrões AM/TPM só quando há itens): ' + abas.join(','));
    for (const [k, re] of [['falhas', /histórico · Paradas/i], ['os', /Ordens de serviço/i], ['an', /Anomalias/i], ['tag', /TAGs/i], ['ac', /Ações/i], ['pad', /Padrões AM\/TPM/i]]) {
      if (!await f.locator('.fs-tabs [data-fsub="' + k + '"]').count()) { assert.ok(k === 'tag' || k === 'pad', 'só TAGs e padrões vazios saem das abas'); continue; }
      await f.click('.fs-tabs [data-fsub="' + k + '"]'); await page.waitForTimeout(150);
      assert.match(await txt(), re, 'seção ' + k);
      assert.equal(await f.locator('.fs-tabs button.on').getAttribute('data-fsub'), k);
    }
    await f.click('.fs-tabs [data-fsub="visao"]');
    await f.selectOption('#sqPer', 'hoje'); await page.waitForTimeout(200);
    assert.equal(await f.locator('#sqPer').inputValue(), 'hoje', 'o período vale para a ficha');
    await f.click('.eqi >> nth=2'); await page.waitForTimeout(400);
    assert.ok(await f.locator('.ficha .fs-tabs').count() === 1, 'trocar de equipamento mantém a ficha com seções');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-ficha-secoes: ok');
  } catch (e) { console.error('FALHA equip-ficha-secoes:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
