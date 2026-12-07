// Plataforma 3.2.30 · VISAO-V1 (pedido do responsável, 07/12/2026): a plataforma abre na visão V1, enxuta; só o perfil ADMIN vê a completa
// e pode conferir a V1 pelo botão do rodapé do menu. Só filtro de menu e de abas. Dados fictícios (demonstração); nada é gravado.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const V1 = {
  oee: ['overview', 'launch', 'pend', 'stops', 'history', 'plan', 'sqdcp'],
  paradas: ['geral', 'eventos', 'fila', 'valid', 'pareto', 'acoes'],
  equip: ['saude', 'equip', 'os'],
  inic: ['acoes', 'eu'],
  perdas: ['painel', 'comp'],
  linha: []   /* só "Limpeza e organização": com uma aba, a casca não mostra a faixa de abas */
};
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const url = 'http://127.0.0.1:' + srv.address().port + '/?demo=1', erros = [];
    const abrir = async (usuario, visao) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
      await ctx.addInitScript(([u, v]) => { localStorage.setItem('vac.platform.demo.user', u); if (v) localStorage.setItem('vac.visao', v); else localStorage.removeItem('vac.visao'); }, [usuario, visao]);
      const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
      await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
      await page.goto(url); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
      return page;
    };
    const menu = p => p.$$eval('nav[aria-label="Navegação principal"] .nav-item', els => els.map(e => e.textContent.replace(/\d+$/, '').trim()));
    const abasCasca = p => p.$$eval('.page-tabs .module-tabs button', els => els.map(e => e.dataset.tabId));
    /* abas do módulo (fora da faixa da casca): espera o módulo publicar as abas; com uma aba só, a casca não mostra a faixa */
    const abasMod = async (p, id, n) => { await p.evaluate(m => { location.hash = '#/' + m; }, id);
      const ler = () => [...document.querySelectorAll('.module-tabs button')].filter(e => !e.closest('.page-tabs')).map(e => e.dataset.tabId);
      await p.waitForFunction(([m, k, f]) => location.hash.startsWith('#/' + m) && !!document.querySelector('iframe[title^="Módulo"]') && eval(f)().length === k, [id, n, '(' + ler.toString() + ')'], { timeout: 90000 }).catch(() => {});
      await p.waitForTimeout(n ? 300 : 3000); return p.evaluate(ler); };

    // 1) Liderança (perfil sem edição do cadastro): V1
    const lid = await abrir('1001');
    const m = await menu(lid);
    for (const n of ['Visão da linha', 'Produção', 'Waste', 'Paradas', 'Linha 360°', 'Equipamentos', 'Iniciativas / Ações', 'Importações', 'Relatórios e formulários']) assert.ok(m.includes(n), 'no menu: ' + n + ' · ' + m);
    for (const n of ['Gestão de Gel', 'Projetos', 'Saúde dos dados', 'Administração']) assert.ok(!m.includes(n), 'fora da V1: ' + n + ' · ' + m);
    assert.deepEqual(await abasCasca(lid), ['resultado', 'pendencias', 'reuniao'], 'Visão da linha na V1');
    assert.match(await lid.textContent('.sidebar-foot'), /V1/);
    assert.equal(await lid.locator('.visao-toggle').count(), 0, 'só o ADMIN alterna a visão');
    console.log('ok V1: menu sem Gel, Projetos, Saúde dos dados e Administração; Visão da linha com 3 abas');
    for (const [id, ab] of Object.entries(V1)) assert.deepEqual(await abasMod(lid, id, ab.length), ab, 'abas da V1 em ' + id);
    const fl = await (await lid.locator('iframe[title^="Módulo Linha"]').elementHandle()).contentFrame();
    await fl.waitForFunction(() => /Limpeza e organização/.test(document.body.innerText), null, { timeout: 60000 });
    console.log('ok V1: abas de Produção, Paradas, Equipamentos, Ações, Waste e Linha 360°');
    await lid.evaluate(() => { location.hash = '#/oee?tab=setup'; });
    await lid.waitForFunction(() => /tab=overview/.test(location.hash), null, { timeout: 30000 });
    await lid.evaluate(() => { location.hash = '#/gel'; });
    await lid.waitForFunction(() => /^#\/inicio/.test(location.hash) || location.hash === '' || location.hash === '#/', null, { timeout: 30000 });
    await lid.evaluate(() => { location.hash = '#/relatorios'; }); await lid.waitForTimeout(500);
    assert.deepEqual(await abasCasca(lid), ['todos', 'formularios'], 'Relatórios na V1');
    console.log('ok V1: endereço de aba ou página fora da visão volta para o que está visível');
    await lid.context().close();

    // 2) ADMIN: visão completa; "Ver como V1" mostra a V1 e fica guardado no navegador
    const adm = await abrir('9001');
    const ma = await menu(adm);
    for (const n of ['Gestão de Gel', 'Projetos', 'Saúde dos dados', 'Administração']) assert.ok(ma.includes(n), 'ADMIN vê ' + n);
    assert.equal((await abasCasca(adm)).length, 4, 'ADMIN: Visão da linha com as 4 abas');
    assert.equal((await abasMod(adm, 'oee', 12)).length, 12, 'ADMIN: Produção com as 12 abas');
    await adm.click('.visao-toggle');
    await adm.waitForFunction(() => ![...document.querySelectorAll('nav[aria-label="Navegação principal"] .nav-item')].some(e => /Gestão de Gel/.test(e.textContent)));
    assert.equal(await adm.evaluate(() => localStorage.getItem('vac.visao')), 'V1');
    assert.deepEqual(await abasMod(adm, 'oee', V1.oee.length), V1.oee, 'ADMIN em "Ver como V1"');
    assert.ok((await menu(adm)).includes('Administração'), 'ADMIN edita o cadastro: Administração continua no menu na V1');
    await adm.click('.visao-toggle');
    await adm.waitForFunction(() => [...document.querySelectorAll('nav[aria-label="Navegação principal"] .nav-item')].some(e => /Gestão de Gel/.test(e.textContent)));
    assert.equal(await adm.evaluate(() => localStorage.getItem('vac.visao')), null);
    console.log('ok ADMIN: visão completa, alterna para a V1 e volta');
    await adm.context().close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('ok visao-v1');
  } catch (e) { console.log('FALHA ' + (e.stack || e)); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
