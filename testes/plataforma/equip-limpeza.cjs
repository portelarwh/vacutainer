// Equipamentos 3.6.0 · EQ-LIMPEZA (matriz A-03, A-04, A-06 em parte, A-07): lista de equipamentos e linhas de OS acessíveis por teclado (botão real, nome acessível, foco visível),
// ficha só com as seções que têm conteúdo (TAGs e Padrões AM/TPM vazios saem das abas e viram uma linha), um botão de OS por tela e Pareto de falhas em barras no período da página.
// Demonstração (dados fictícios); o relógio é fixo.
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
    await f.waitForSelector('.sq-viz', { timeout: 30000 });
    const aba = async t => {
      await page.locator('.module-tabs button[data-tab-id="' + t + '"]').click();
      await f.waitForSelector(t === 'equip' ? '#eqOS' : '#btNovaOS', {state:'attached'});
    };

    // A-06: um botão de OS. Na ficha (aba Equipamentos) só o da ficha; na aba Ordens de serviço, o da página.
    await aba('equip');
    const oculto = async () => { const sem = () => page.getByRole('button', { name: /Nova OS/ }).count().then(n => n === 0); for (let i = 0; i < 30; i++) { if (await sem()) break; await page.waitForTimeout(250); } return (await f.locator('#btNovaOS').count()) === 0 && await sem(); };
    assert.equal(await oculto(), true, 'na ficha, só o botão de OS da própria ficha');
    assert.equal(await f.locator('#eqOS').count(), 1);
    // A-03: a lista de equipamentos é feita de botões, com nome acessível e marca do selecionado
    const n = await f.locator('.lista .eqi').count();
    assert.ok(n >= 5 && await f.locator('.lista button.eqi').count() === n, 'cada equipamento é um botão');
    assert.ok(/\(EQ\d+\)/.test(await f.locator('.lista .eqi').first().getAttribute('aria-label')), 'nome acessível com código e saúde');
    assert.equal(await f.locator('.lista .eqi[aria-current="true"]').count(), 1, 'um selecionado');
    const segundo = f.locator('.lista .eqi').nth(1), cod2 = await segundo.getAttribute('data-eq');
    await segundo.focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(300);
    assert.equal(await f.locator('.lista .eqi[aria-current="true"]').getAttribute('data-eq'), cod2, 'Enter no botão troca de equipamento (teclado)');
    // A-04: abas só com conteúdo; TAGs e padrões vazios viram uma linha na visão geral
    const abas = (await f.locator('.fs-tabs[aria-label="Seções da ficha"] button').allInnerTexts()).map(t => t.replace(/\s+\d+$/, '').trim());
    for (const [rot, tem] of [['TAGs', 'tag'], ['Padrões AM/TPM', 'pad']]) {
      const vazio = await f.evaluate(([c, k]) => { const D = Store.data; return (k === 'tag' ? D.tags : D.padroes).filter(x => x.equipamento === c && x.ativo !== false).length === 0; }, [cod2, tem]);
      assert.equal(abas.includes(rot), !vazio, rot + ': a aba só aparece quando há itens (' + abas.join(',') + ')');
    }
    await f.click('[data-fsub="visao"]'); await page.waitForTimeout(150);
    // A-07: Falhas com Pareto em barras, no período da página
    await f.click('[data-fsub="falhas"]'); await page.waitForTimeout(200);
    const per = (await f.locator('.fs-k .small.muted').first().innerText()).replace(/\s+/g, ' ');
    const txt = (await f.locator('#main').innerText()).replace(/\s+/g, ' ');
    assert.ok(!/últimos (7|30|90) d(\b|$)/.test(txt.replace(/Componentes que mais quebram[^.]*/, '')), 'sem as janelas fixas 7/30/90 d');
    if (await f.locator('[data-eq-pareto]').count()) {
      assert.ok(await f.locator('[data-eq-pareto] .gv-b i').count() >= 1, 'Pareto com barras');
      assert.match((await f.locator('h4:has-text("Pareto por código")').innerText()), /\d{2}\/\d{2}\/\d{4}/, 'o Pareto diz o período: ' + per);
    }
    // A-03: linhas de OS com botão real
    await aba('os');
    await f.waitForSelector('#btNovaOS', { state: 'attached' }); await page.waitForTimeout(1500);
    assert.ok(await page.getByRole('button', { name: /Nova OS/ }).count() >= 1, 'na aba Ordens de serviço, + Nova OS da página');
    const nOS = await f.locator('tr[data-os]').count();
    assert.ok(nOS >= 1 && await f.locator('tr[data-os] button.lk').count() === nOS, 'cada OS tem botão com o número');
    assert.match(await f.locator('tr[data-os] button.lk').first().getAttribute('aria-label'), /^Abrir a OS /);
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-limpeza: ok');
  } catch (e) { console.error('FALHA equip-limpeza:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
