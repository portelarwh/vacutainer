// Administração 3.0.11 · NEWS-01 (pedido do responsável, 03/12/2026): Newsletter da linha (diária, semanal, mensal ou livre) em Relatórios, com PDF, Excel, texto e Outlook.
// Demonstração (dados fictícios). O que prova: o cartão aparece em Relatórios com o período e o comparativo; "Montar newsletter" abre o relatório com Resumo,
// "O processo em números" (OEE em % e a soma da produção), Equipamentos e as ações de PDF, Excel, texto e Outlook; trocar o período muda o relatório; nenhum erro de JavaScript.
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
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/relatorios');
    await page.locator('.page-tabs button[data-tab-id="todos"]').click();
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#nwAbrir', { timeout: 30000 });
    assert.match(await f.locator('#nwModo').inputValue(), /semana|dia|mes|livre/, 'período escolhido');
    const abrir = async () => { await f.click('#nwAbrir'); await f.waitForSelector('#repPrev', { timeout: 10000 }); return f.locator('#repPrev').innerText(); };
    await f.selectOption('#nwModo', 'mesAtual'); await page.waitForTimeout(300);   /* mês até hoje: inclui o dia da demonstração */
    const sem = await abrir();
    assert.match(sem, /resumo/i); assert.match(sem, /o processo em números/i); assert.match(sem, /OEE/);
    assert.match(sem, /produção boa \(soma\)/i); assert.match(sem, /equipamentos/i); assert.match(sem, /ITP e utilização por equipamento/i); assert.match(sem, /\d,\d%/, 'OEE em %');
    for (const r of ['pdf', 'xlsx', 'txt']) assert.equal(await f.locator('[data-r="' + r + '"]').count(), 1, 'ação ' + r);
    assert.ok(await f.locator('[data-r="mail"]').count() >= 1, 'ação Outlook');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    /* e-mail do Outlook no formato de newsletter: resumo em marcadores e cartões de indicador por seção */
    const mail = await f.evaluate(async () => vacEmail.html(await vacEmail.deDoc(newsDoc(), { img: false })));
    assert.match(mail, /Resumo/); assert.match(mail, /&bull;/, 'resumo em marcadores'); assert.match(mail, /font-size:22px/, 'cartões de indicador'); assert.match(mail, /Produção boa \(soma\)/); assert.match(mail, /Gargalo/);
    /* escolher os assuntos: só Equipamentos → sem OEE/produção, sem paradas; nenhum assunto → aviso */
    for (const k of ['proc', 'par', 'waste', 'atr']) await f.uncheck('[data-nws="' + k + '"]');
    const so = await abrir();
    assert.match(so, /ITP e utilização por equipamento/i); assert.doesNotMatch(so, /produção boa \(soma\)/i); assert.doesNotMatch(so, /principais paradas/i); assert.doesNotMatch(so, /OS e ações/i);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    await f.uncheck('[data-nws="eq"]'); await f.click('#nwAbrir'); await page.waitForTimeout(300);
    assert.equal(await f.locator('#coreModal.on').count(), 0, 'sem assunto marcado não abre o relatório');
    for (const k of ['proc', 'eq', 'par', 'waste', 'atr']) await f.check('[data-nws="' + k + '"]');
    /* modelos prontos: aplicam período e assuntos; mexer em uma caixa volta para Personalizado */
    await f.selectOption('#nwMod', 'exe'); await page.waitForTimeout(300);
    assert.equal(await f.locator('#nwModo').inputValue(), 'semana'); assert.equal(await f.locator('[data-nws]:checked').count(), 1); assert.ok(await f.locator('[data-nws="proc"]').isChecked());
    await f.selectOption('#nwMod', 'dia'); await page.waitForTimeout(300);
    assert.equal(await f.locator('#nwModo').inputValue(), 'dia'); assert.equal(await f.locator('[data-nws]:checked').count(), 3); assert.ok(!(await f.locator('[data-nws="eq"]').isChecked()));
    await f.check('[data-nws="eq"]'); assert.equal(await f.locator('#nwMod').inputValue(), '', 'ajuste manual = Personalizado');
    await f.selectOption('#nwMod', 'ger'); await page.waitForTimeout(300); assert.equal(await f.locator('[data-nws]:checked').count(), 5);
    await f.selectOption('#nwModo', 'semana'); await page.waitForTimeout(300);
    const mes = await abrir(); assert.notEqual(mes, sem, 'trocar o período muda o relatório'); assert.match(mes, /Nenhum dia lançado/, 'semana sem dado: aviso claro, nunca zero');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('newsletter: ok');
  } catch (e) { console.error('FALHA newsletter:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
