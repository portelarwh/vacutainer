// Plataforma 3.2.60 · Waste › Visão geral: cabeçalho de filtros em linha do tempo (Competência com atalhos e Moeda; depois Ano fiscal, Meses, Competência de/até, Semana;
// depois os demais filtros), "Atual" e "Última" viraram um só botão (Atual: mês corrente; sem dados dele, a última competência importada), Excel/CSV no cabeçalho da página.
// Pareto como o dashboard da controladoria: Top N pelos maiores impactos, do mais desfavorável (vermelho, esquerda) ao mais favorável (verde, direita), rótulos sem sobreposição.
// Só disposição: ids, filtros e valores não mudam. Dados fictícios (demonstração).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2027-03-15T13:00:00Z'));   // mês corrente sem dados importados
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows.length);
    const t = await f.evaluate(() => {
      const ordem = ['fFy', 'fMeses', 'fDe', 'fAte', 'fSem'].map(id => document.getElementById(id)), caixa = document.querySelector('.fl-tempo');
      const pos = ordem.map(e => [...caixa.querySelectorAll('select,details')].indexOf(e));
      const outros = [...document.querySelector('.fl-outros').querySelectorAll('[id]')].map(e => e.id);
      return { pos, tempoDentro: ordem.every(e => caixa.contains(e)), outros, atalhos: [...document.querySelectorAll('[data-cq]')].map(b => b.dataset.cq + ':' + b.textContent), moeda: !!document.querySelector('.fl-comp #moedaSeg'),
        exp: !!document.querySelector('.vk-hd-acoes #btnExpXlsx') && !!document.querySelector('.vk-hd-acoes #btnExpCsv'), ultima: [...document.querySelectorAll('.filters button')].some(b => b.textContent.trim() === 'Última') };
    });
    assert.ok(t.pos.every((p, i) => i === 0 || p > t.pos[i - 1]), 'Ano fiscal, Meses, de, até, Semana nessa ordem'); assert.ok(t.tempoDentro);
    for (const id of ['fLinha', 'fProd', 'fTipoItem', 'fTipoOrd', 'fComp', 'fNivel', 'fSt', 'fBusca', 'fLimpar']) assert.ok(t.outros.includes(id), 'filtro ' + id + ' segue na tela');
    assert.deepEqual(t.atalhos, ['atual:Atual', 'ant:Anterior', 'tri:Últimas 3', 'fy:Ano fiscal atual', 'tudo:Todas'], 'Atual e Última são um botão só'); assert.ok(!t.ultima); assert.ok(t.moeda && t.exp);
    // Atual sem dados do mês corrente (mar/27): mostra a última importada
    const at = await f.evaluate(() => { const ps = allPers(); setComp('atual'); return { de: F.de, ate: F.ate, last: ps[ps.length - 1] } });
    assert.ok(at.last && at.de === at.last && at.ate === at.last, 'Atual sem dados do mês corrente cai na última competência importada');
    await f.evaluate(() => setComp('tudo'));
    // Pareto: vermelho à esquerda, verde à direita; sem rótulo sobreposto (o texto fica dentro do svg)
    const pv = await f.evaluate(() => { const b = [...document.querySelectorAll('#pv-comp-rvt .pv-bar')]; const sv = document.querySelector('#pv-comp-rvt svg'), vb = sv.viewBox.baseVal;
      const vals = b.map(r => /var\(--crit/.test(r.getAttribute('fill')) ? 1 : -1); const txt = [...sv.querySelectorAll('text[transform]')].map(e => { const r = e.getBBox(), m = e.transform.baseVal.consolidate().matrix; return m.f + r.y + r.height; });
      return { vals, dentro: Math.max(...txt) <= vb.height + 2 } });
    assert.ok(pv.vals.length > 1 && pv.vals.every((v, i) => i === 0 || pv.vals[i - 1] >= v), 'desfavoráveis (vermelho) à esquerda, favoráveis (verde) à direita: ' + pv.vals); assert.ok(pv.dentro, 'rótulos dentro da altura do gráfico');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok Waste: filtros em linha do tempo, Atual = Última, Excel/CSV no cabeçalho e Pareto vermelho→verde sem rótulo sobreposto');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
