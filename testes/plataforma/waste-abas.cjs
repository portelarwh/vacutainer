// Plataforma 3.2.54 · Waste: só a aba ativa aparece; botão Importar no card da KKBC; link das metas na Configuração.
// Só disposição: nenhum número muda. Dados fictícios (demonstração); nada é gravado.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length);
    // a casca abre a aba inicial depois que a base carrega e só então tira a classe 'abrindo' do quadro; trocar de aba antes disso é desfeito por ela
    await page.waitForFunction(() => { const q = document.querySelector('iframe[title="Módulo Waste"]'); return q && !q.classList.contains('abrindo'); });

    // 1) só a aba ativa aparece; os blocos do Comparativos saem ao trocar de aba
    const visiveis = () => f.evaluate(() => [...document.querySelectorAll('.tab')].filter(s => s.offsetParent !== null).map(s => s.id));
    const bloco = id => f.evaluate(i => { const e = document.getElementById(i); return !!(e && e.offsetParent !== null) }, id);
    for (const t of ['comp', 'historico', 'painel', 'comp', 'acoes', 'config', 'comp', 'fechamento']) {
      await f.evaluate(x => showTab(x), t);
      assert.deepEqual(await visiveis(), ['t-' + t], 'só t-' + t + ' visível');
    }
    await f.evaluate(() => showTab('comp'));
    for (const id of ['cRank', 'cStrip', 'cMatrix', 'cOrd']) assert.ok(await bloco(id), id + ' visível no Comparativos');
    // estado ruim: uma seção sem .on mas sem hidden não pode aparecer
    await f.evaluate(() => { document.getElementById('t-comp').hidden = false; document.getElementById('t-comp').classList.add('on'); showTab('historico'); });
    for (const id of ['cRank', 'cStrip', 'cMatrix', 'cOrd', 'cOrdCard']) assert.ok(!(await bloco(id)), id + ' some fora do Comparativos');
    assert.equal(await f.evaluate(() => scrollY), 0, 'nova aba abre no topo');
    console.log('ok abas: só a ativa aparece e o Comparativos sai da tela');

    // 2) botão Importar do card espelha o do fim da prévia
    await f.evaluate(() => showTab('importar'));
    const top = () => f.evaluate(() => { const b = document.getElementById('btnImpTop'); return { d: b.disabled, t: b.textContent.trim() } });
    assert.equal((await top()).d, true, 'sem prévia, desabilitado');
    await f.evaluate(() => { document.getElementById('impPrev').innerHTML = '<button class="b p" id="btnDoImp">Importar 12 linhas</button>'; });
    await f.waitForFunction(() => !document.getElementById('btnImpTop').disabled);
    assert.equal((await top()).t, 'Importar 12 linhas');
    await f.evaluate(() => { window.__c = 0; document.getElementById('btnDoImp').onclick = () => window.__c++; });
    await f.click('#btnImpTop');
    assert.equal(await f.evaluate(() => window.__c), 1, 'clica no botão do fim da prévia');
    await f.evaluate(() => { document.getElementById('btnDoImp').disabled = true; });
    await f.waitForFunction(() => document.getElementById('btnImpTop').disabled);
    await f.click('#btnLimparImp');
    assert.equal((await top()).d, true);
    assert.equal((await top()).t, 'Importar');
    const ordem = await f.evaluate(() => [...document.querySelectorAll('#btnInterp,#btnLimparImp,#btnImpTop')].map(b => b.id));
    assert.deepEqual(ordem, ['btnInterp', 'btnLimparImp', 'btnImpTop']);
    console.log('ok importar: botão ao lado de Interpretar/Limpar espelha o do fim da prévia');

    // 3) Configuração: link das metas para a Administração
    await f.evaluate(() => showTab('config'));
    const lk = await f.evaluate(() => { const a = document.getElementById('lnkMetasWaste'); return a && a.offsetParent !== null ? a.textContent : null });
    assert.match(lk, /Metas da área/);
    await f.click('#lnkMetasWaste');
    await page.waitForFunction(() => /#\/portal.*cadastros.*metasArea/.test(decodeURIComponent(location.hash)), null, { timeout: 15000 });
    console.log('ok configuração: link para Administração › Metas da área');

    assert.deepEqual(erros, []);
    console.log('waste-abas: ok');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
