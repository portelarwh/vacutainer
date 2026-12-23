// Linha 2.40.5 · auditoria 19/12/2026, visuais B1, B3, B4, B5, B6 e B8. Dados fictícios, sem rede externa. Prova:
//  B1. o menu do Linha segue o tema (Escuro escolhido, Automático com o celular escuro; Claro fica claro);
//  B3. dentro do Linha só há um Voltar (o da barra do Linha); o Início do Operação não repete Histórico e Gel da barra de baixo;
//  B4. calendário do Histórico a 320 px com dias de pelo menos 36 px de largura (7 colunas) e 50 px de altura;
//  B5. Manutenção a 360 px: as barras dos 3 passos ficam na mesma altura, mesmo com rótulo em 2 linhas;
//  B6. botão de tema com ícone desenhado (svg) e título;
//  B8. "Receber por QR" no Indicadores não apaga o módulo lembrado.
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
    const celular = async (w, h, opt = {}) => {
      const c = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 1, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', colorScheme: opt.escuro ? 'dark' : 'light' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      if (opt.ls) await c.addInitScript(s => { try { if (!sessionStorage.getItem('semeado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); sessionStorage.setItem('semeado', '1'); } } catch (e) { /* quadro sem armazenamento */ } }, opt.ls);
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); });
      const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.waitForSelector('[data-m]'); return { c, p };
    };
    const fundo = p => p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const escuro = cor => { const [r, g, b] = cor.match(/\d+/g).map(Number); return (r + g + b) / 3 < 80; };

    // B1
    for (const [nome, opt, esperado] of [['Escuro escolhido', { ls: { 'mt.tema': '"escuro"' } }, true], ['Automático com celular escuro', { escuro: true }, true],
      ['Claro escolhido com celular escuro', { escuro: true, ls: { 'mt.tema': '"claro"' } }, false], ['Automático com celular claro', {}, false]]) {
      const { c, p } = await celular(360, 740, opt);
      assert.equal(escuro(await fundo(p)), esperado, 'B1 ' + nome + ': ' + await fundo(p));
      const card = await p.evaluate(() => getComputedStyle(document.querySelector('[data-m="op"]')).backgroundColor);
      assert.equal(escuro(card), esperado, 'B1 cartão ' + nome); await c.close();
    }
    console.log('ok B1 menu do Linha segue o tema (escuro e claro)');

    // B3, B4, B6 · Operação a 320 px
    let { c, p } = await celular(320, 740);
    await p.click('[data-m="op"]'); await p.waitForSelector('#lancar');
    assert.equal(await p.locator('#hist, #gel').count(), 0, 'B3 Início sem Histórico e Gel repetidos');
    assert.equal(await p.locator('#tabs a[href="#historico"]').count(), 1, 'Histórico continua na barra de baixo');
    assert.equal(await p.locator('#tema svg').count(), 1, 'B6 ícone desenhado'); assert.equal(await p.getAttribute('#tema', 'title'), 'Tema');
    await p.click('#lancar'); await p.waitForSelector('#lote', { state: 'attached' });
    assert.equal(await p.locator('header.top a[aria-label="Voltar"]').count(), 0, 'B3 um Voltar só (o da barra do Linha)');
    assert.equal(await p.locator('#vacVoltar').count(), 1);
    await p.click('#vacVoltar'); await p.waitForSelector('#lancar');
    await p.click('#tabs a[href="#historico"]'); await p.waitForSelector('.mcd[data-mdia]');
    const cel = await p.$$eval('.mcd[data-mdia]', L => L.map(e => { const r = e.getBoundingClientRect(); return [r.width, r.height]; }));
    assert.ok(cel.every(([w, h]) => w >= 36 && h >= 50), 'B4 dias com 36×50 px ou mais: ' + JSON.stringify(cel.slice(0, 2)));
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'sem rolagem lateral');
    console.log('ok B3/B4/B6 Operação: um Voltar, sem atalhos repetidos, calendário largo, ícone de tema');
    await c.close();

    // B5 · Manutenção a 360 px
    ({ c, p } = await celular(360, 740));
    await p.click('[data-m="man"]'); await p.getByText('Atendimento na máquina').first().click(); await p.waitForSelector('#steps');
    const topos = await p.$$eval('#steps i', L => L.map(e => Math.round(e.getBoundingClientRect().top)));
    assert.equal(new Set(topos).size, 1, 'B5 barras dos passos alinhadas: ' + topos);
    assert.equal(await p.locator('header.top a[aria-label="Voltar"]').count(), 0, 'B3 Manutenção também com um Voltar só');
    assert.equal(await p.locator('#tema svg').count(), 1, 'B6 Manutenção');
    console.log('ok B5 passos da Manutenção alinhados a 360 px');
    await c.close();

    // B8 · Receber por QR no Indicadores mantém o módulo lembrado
    ({ c, p } = await celular(360, 740, { ls: { 'linha.modulo.lembrar': '1' } }));
    await p.click('[data-m="ges"]'); await p.waitForSelector('#gesQr');
    assert.equal(await p.evaluate(() => localStorage.getItem('linha.modulo')), 'ges');
    await p.click('#gesQr'); await p.waitForFunction(() => !document.querySelector('#gesQr'));
    await p.waitForTimeout(500);
    assert.equal(await p.evaluate(() => localStorage.getItem('linha.modulo')), 'ges', 'B8 módulo lembrado continua');
    console.log('ok B8 Receber por QR não apaga o módulo lembrado');
    await c.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    console.log('ok sem erro de JavaScript e sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
