// NAV-04-B (22/12/2026): quando só o período da casca muda (virada do dia ou outro período escolhido), o módulo recebe o período e fica
// na aba em que está. Antes, a casca o reposicionava na aba dela e desfazia a aba aberta por um atalho interno (contrariava o NAV-04).
// Dados fictícios (demonstração), America/Sao_Paulo, CPU 4× mais lenta. Prova:
//  1. Administração: o dia vira com Cadastros aberto; Configuração, aberta pela barra lateral, continua (antes: a casca voltava para
//     Cadastros);
//  2. Produção: aba aberta por dentro do módulo; o dia vira, o período novo da casca chega à Produção e a aba fica;
//  3. trocar a aba da casca continua reposicionando o módulo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
const espera = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await (await ctx.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.clock.setFixedTime(new Date('2026-12-22T23:58:00-03:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';

    // 1. Administração (página Administração, período Mês da casca): o dia vira com Cadastros aberto; a pessoa abre Configuração pela
    //    barra lateral (atalho interno do módulo) e ela continua aberta
    await p.goto(base + '#/portal');
    const g = await quadro(p, 'Módulo Administração'); await g.waitForFunction(() => window.vacPagina?.pronto() && App.tab === 'cad', null, { timeout: 60000 });
    await espera(3000);
    await p.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
    await g.click('.cadside [data-sec="config"]');
    await g.waitForFunction(() => App.tab === 'config', null, { timeout: 10000 });
    await espera(6000);   /* o módulo informa a aba nova (a cada 1,8 s); a casca redesenha com o período do dia novo */
    const t1 = await g.evaluate(() => [App.tab, document.querySelector('main').innerText.slice(0, 40).replace(/\s+/g, ' ')]);
    assert.equal(t1[0], 'config', 'depois da virada do dia, a Configuração aberta pela barra lateral continua (antes a casca voltava para Cadastros): aberta ' + JSON.stringify(t1));
    console.log('ok Administração: Configuração, aberta por dentro do módulo, continua depois da virada do dia');
    // 3. a aba da casca continua mandando
    await p.evaluate(() => { location.hash = '#/inicio?tab=reuniao'; });
    await g.waitForFunction(() => App.tab === 'reuniao', null, { timeout: 20000 });
    console.log('ok trocar a aba da casca reposiciona o módulo');

    // 2. Produção (período Mês da casca): o dia vira; o módulo abre outra aba sozinho; o período novo chega e a aba fica
    await p.clock.setFixedTime(new Date('2026-12-22T23:58:00-03:00'));
    await p.goto(base + '#/oee?tab=overview'); await p.reload();
    const f = await quadro(p, 'Módulo Produção'); await f.waitForFunction(() => window.vacPagina?.pronto() && App.route === 'overview', null, { timeout: 60000 });
    await espera(3000);
    const antes = await f.evaluate(() => [App.filters.from, App.filters.to]);
    assert.equal(antes[1], '2026-12-22', 'período da casca até hoje: ' + JSON.stringify(antes));
    await p.clock.setFixedTime(new Date('2026-12-23T00:00:30-03:00'));
    await f.evaluate(() => { App.route = 'reports'; renderNow(); });   /* atalho interno: o módulo abre outra aba sozinho */
    await f.waitForFunction(() => App.filters.to === '2026-12-23', null, { timeout: 20000 });
    await espera(4000);
    const depois = await f.evaluate(() => [App.route, App.filters.from, App.filters.to]);
    assert.equal(depois[0], 'reports', 'o período novo não reposiciona a aba aberta pelo módulo: ' + JSON.stringify(depois));
    assert.deepEqual(depois.slice(1), [antes[0], '2026-12-23'], 'a Produção recebeu o período do dia novo: ' + JSON.stringify({ antes, depois }));
    console.log('ok Produção: o período do dia novo chega e a aba aberta pelo módulo continua');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
