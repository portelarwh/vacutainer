// Linha 2.18.0 (pedido do responsável, 15/12/2026): no Android, o botão Voltar do celular não fecha o app no meio de um módulo.
// Volta uma tela por vez; na tela inicial do módulo volta ao menu; no menu, o Voltar é o do sistema. Cada módulo tem também
// um botão "Voltar" no topo que faz o mesmo. Dados fictícios; sem internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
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

    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept());
    await m.addInitScript(() => (window.VAC_TUDO = true)); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await m.goto(base + '/Linha.html'); await m.locator('[data-m="op"]').waitFor();
    const voltar = async () => { await m.evaluate(() => history.back()); await m.waitForTimeout(400); };
    const noMenu = async () => { await m.locator('[data-m="op"]').waitFor({ timeout: 8000 }); assert.equal(await m.locator('[data-m]').count(), 5, 'menu com os 5 módulos'); };

    // Operação: Voltar do celular na tela inicial do módulo volta ao menu (não sai do app)
    await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    await voltar(); await noMenu();
    console.log('ok Operação: Voltar do celular na tela inicial do módulo volta ao menu');

    // Operação: uma tela por vez (Histórico → início → menu)
    await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor(); await m.click('#tabs a[href="#historico"]'); await m.waitForFunction(() => /historico/.test(location.hash));
    await voltar(); await m.locator('#lancar').waitFor({ timeout: 8000 }); assert.equal(await m.locator('[data-m]').count(), 0, 'ainda no módulo');
    await voltar(); await noMenu();
    console.log('ok Operação: Histórico → Voltar → início do módulo → Voltar → menu');

    // Manutenção: atendimento → início → menu, e o atendimento continua salvo como rascunho
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.click('#novo'); await m.waitForFunction(() => /^#at\//.test(location.hash));
    await voltar(); await m.locator('#novo').waitFor({ timeout: 8000 });
    await voltar(); await noMenu();
    console.log('ok Manutenção: atendimento → Voltar → início → Voltar → menu');

    // folha sem aria-modal (menu ⋯ do atendimento): o Voltar fecha a folha primeiro, sem sair da tela (revisão final, Linha 2.24.0)
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.click('[data-mais]'); await m.locator('#folhaAt').waitFor();
    await voltar(); assert.equal(await m.locator('#folhaAt').count(), 0, 'Voltar fecha a folha do atendimento'); assert.ok(await m.locator('#novo').isVisible(), 'continua no início da Manutenção');
    await voltar(); await noMenu();
    console.log('ok Manutenção: Voltar fecha a folha ⋯ do atendimento antes de sair da tela');

    // ir ao início pelo próprio módulo não deixa tela velha para trás
    await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor(); await m.click('#tabs a[href="#historico"]'); await m.waitForFunction(() => /historico/.test(location.hash));
    await m.evaluate(() => { location.hash = '#inicio'; }); await m.locator('#lancar').waitFor();
    await voltar(); await noMenu();
    console.log('ok voltar ao início pelo módulo zera o caminho: o próximo Voltar vai ao menu');

    // botão Voltar no topo de cada módulo faz o mesmo
    for (const [mod, sel] of [['op', '#lancar'], ['man', '#novo'], ['ges', '#gesCfg']]) {
      await m.click(`[data-m="${mod}"]`); await m.locator(sel).waitFor();
      const b = m.locator('#vacVoltar'); assert.ok(await b.isVisible(), 'botão Voltar visível em ' + mod);
      const r = await b.boundingBox(); assert.ok(r.y < 80 && r.height >= 44, 'Voltar no topo e com área de toque: ' + JSON.stringify(r));
      if (mod === 'op') { await m.click('#tabs a[href="#historico"]'); await m.waitForFunction(() => /historico/.test(location.hash)); await b.click(); await m.locator('#lancar').waitFor(); }
      await b.click(); await noMenu();
    }
    console.log('ok botão Voltar no topo de Operação, Manutenção e Gestão: uma tela por vez até o menu');

    // Gestão: Voltar do celular volta ao menu
    await m.click('[data-m="ges"]'); await m.locator('#gesCfg').waitFor();
    await m.click('#gesCfg'); await m.locator('[aria-modal="true"]').waitFor(); await voltar();
    assert.equal(await m.locator('[aria-modal="true"]').count(), 0, 'Voltar fecha a folha aberta primeiro'); assert.ok(await m.locator('#gesCfg').isVisible(), 'continua na Gestão');
    await voltar(); await noMenu();
    console.log('ok Gestão: Voltar do celular fecha a folha aberta e, depois, volta ao menu');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
