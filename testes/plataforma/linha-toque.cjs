// Linha 2.40.9 · toque e orientação. Dados fictícios, sem rede externa. Prova:
//  1. Histórico abaixo de 360 px mostra a semana (7 dias de 64 px de altura), com ‹ › por semana e "Ver o mês inteiro" (e volta);
//     a 360 px continua o mês, sem a troca;
//  2. sem turno fechado no período, a tela diz o que fazer e "Ir para Meu turno" leva ao lançamento;
//  3. campos de 56 px no Operação e na Manutenção; números do calendário alinhados (tabular).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');
    await ctx.close();
    const celular = async w => {
      const c = await browser.newContext({ viewport: { width: w, height: 740 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); });
      const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.waitForSelector('[data-m]'); return { c, p };
    };
    const txt = (p, s) => p.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim());
    const alt = async (p, s) => Math.round((await p.locator(s).first().boundingBox()).height);
    const hist = async p => { await p.click('#tabs a[href="#historico"]'); await p.waitForSelector('.mcd[data-mdia]'); };

    // 1) semana a 320 px
    let { c, p } = await celular(320);
    await p.click('[data-m="op"]'); await p.waitForSelector('#tabs'); await hist(p);
    assert.equal(await p.locator('.mc.sem').count(), 1, 'semana a 320 px');
    assert.equal(await p.locator('.mcd[data-mdia]').count(), 7, '7 dias');
    assert.equal(await txt(p, '.card.mes b'), '13 a 19 de dezembro');
    const cel = await p.$$eval('.mcd[data-mdia]', L => L.map(e => Math.round(e.getBoundingClientRect().height)));
    assert.ok(cel.every(h => h >= 64), 'dias com 64 px de altura: ' + cel);
    assert.equal(await p.isDisabled('#mProx'), true, 'semana de hoje: › desligado');
    assert.equal(await p.getAttribute('#mAnt', 'aria-label'), 'Semana anterior');
    await p.click('#mAnt'); await p.waitForFunction(() => /6 a 12 de dezembro/.test(document.querySelector('.card.mes b').textContent));
    assert.equal(await p.isDisabled('#mProx'), false); await p.click('#mProx'); await p.waitForFunction(() => /13 a 19/.test(document.querySelector('.card.mes b').textContent));
    await p.click('#mAnt'); await p.click('#mAnt'); await p.waitForFunction(() => /29\/11 a 05\/12/.test(document.querySelector('.card.mes b').textContent));
    await p.click('#mProx'); await p.click('#mProx');
    assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('.mcd[data-mdia]')).fontVariantNumeric), 'tabular-nums', 'números alinhados');
    // 2) vazio que orienta
    assert.match(await txt(p, '#mVazio'), /Nenhum turno fechado nesta semana\.\s*Feche o turno em Meu turno e ele aparece aqui\./);
    // mês inteiro e volta
    assert.equal(await txt(p, '#mVer'), 'Ver o mês inteiro'); await p.click('#mVer');
    await p.waitForFunction(() => !document.querySelector('.mc.sem'));
    assert.equal(await txt(p, '.card.mes b'), 'Dezembro de 2026'); assert.equal(await p.locator('.mcd[data-mdia]').count(), 31);
    assert.match(await txt(p, '#mVazio'), /neste mês/); assert.equal(await p.getAttribute('#mAnt', 'aria-label'), 'Mês anterior');
    assert.equal(await txt(p, '#mVer'), 'Ver só a semana'); await p.click('#mVer'); await p.waitForSelector('.mc.sem');
    assert.equal(await txt(p, '.card.mes b'), '13 a 19 de dezembro', 'volta à semana de hoje');
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
    await p.click('#mIr'); await p.waitForFunction(() => location.hash === '#turno');
    console.log('ok 320 px: semana com 7 dias de 64 px, ‹ › por semana, mês inteiro e volta; vazio leva ao Meu turno');
    await c.close();

    // 1) 360 px continua o mês
    ({ c, p } = await celular(360));
    await p.click('[data-m="op"]'); await p.waitForSelector('#tabs'); await hist(p);
    assert.equal(await p.locator('.mc.sem').count(), 0, 'mês a 360 px'); assert.equal(await p.locator('#mVer').count(), 0, 'sem troca a 360 px');
    assert.equal(await p.locator('.mcd[data-mdia]').count(), 31);
    // 3) campos de 56 px
    assert.ok(await alt(p, '#hde') >= 56, 'data De com 56 px: ' + await alt(p, '#hde'));
    await p.click('#tabs a[href="#gel"]'); await p.waitForSelector('#gp');
    for (const s of ['#ggt', '#gp', '#gj', '#gc']) assert.ok(await alt(p, s) >= 56, s + ' com 56 px: ' + await alt(p, s));
    await p.click('#vacHome'); await p.click('[data-m="man"]'); await p.waitForSelector('#novo');
    const hm = await p.evaluate(() => { const i = document.createElement('input'); i.className = 'in'; document.querySelector('main').appendChild(i); const h = i.getBoundingClientRect().height; i.remove(); return Math.round(h); });
    assert.ok(hm >= 56, 'campo da Manutenção com 56 px: ' + hm);
    console.log('ok 360 px: mês como antes; campos de 56 px no Operação e na Manutenção');
    await c.close();
    assert.deepEqual(externos, [], 'nenhum pedido externo'); assert.deepEqual(erros, [], 'sem erro de página');
    console.log('linha-toque: tudo certo');
  } catch (e) { console.error(e); process.exitCode = 1; } finally { if (browser) await browser.close(); srv.close(); }
})();
