// Plataforma 3.2.19 (Waste 3.1.0) · VAL-DOC: documento "Validação Dashboard Waste" (03/12/2026).
// Real vs Teórico = Real − Teórico (indicador principal); MUV = Estrutura + Empregado; Efeito quantidade = Desv. empregado;
// Efeito preço = Real vs Teórico − MUV; Desvio quantidade = Qtd real − Qtd teórica; quatro validações ± 0,01 com alerta.
// Dados fictícios (demonstração + linhas injetadas na memória; nada é gravado).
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
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame(); await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length);

    // 1) fórmulas do documento, linha a linha (exemplos do documento)
    const fo = await f.evaluate(() => {
      const r = { cT: 21992.52, cR: 31000.12, dEstr: -185.63, dEmp: 0, qT: 1360800, qR: 1300000 };
      return { rvt: rvtOf(r), muv: muvOf(r), preco: precoDoc(r), sp: split({ ...r, dEmp: -1397.46 }) };
    });
    assert.ok(Math.abs(fo.rvt - 9007.6) < 1e-6, 'Real vs Teórico 31.000,12 − 21.992,52 = 9.007,60');
    assert.ok(Math.abs(fo.muv - (-185.63)) < 1e-6, 'MUV = estrutura + empregado');
    assert.ok(Math.abs(fo.preco - 9193.23) < 1e-6, 'Efeito preço Tampa Lilás: 9.007,60 − (−185,63) = 9.193,23');
    assert.ok(Math.abs(fo.sp.eq - (-1397.46)) < 1e-6, 'Efeito quantidade = Desv. empregado');
    console.log('ok fórmulas: Real vs Teórico, MUV, Efeito quantidade e Efeito preço batem com os exemplos do documento');

    // 2) quatro validações: linhas coerentes não divergem; divergência > 0,01 dispara alerta; ≤ 0,01 não
    const v = await f.evaluate(() => {
      const base = { ordem: 'T-VAL-1', per: '2026-11', prod: 'X', cat: 'X', comp: 'C1', un: 'UN', cT: 100, cR: 150, dSap: 50, dEstr: 10, dEmp: 20, qT: 1000, qR: 940, dQtd: -60 };
      const sup = () => B.rows.forEach(r => { if (r.ordem !== 'T-VAL-1' && r.ordem !== 'T-VAL-2') r.sup = true });
      const antes = B.rows.length;
      B.rows.push({ ...base, imp: 'imp-teste' }, { ...base, ordem: 'T-VAL-2', comp: 'C2', dSap: 50.005, dQtd: -60.4 });
      const ids = new Set(B.imports.map(i => i.id)); if (!ids.has('imp-teste')) B.imports.push({ id: 'imp-teste', tipo: 'KKBC_ORD', status: 'ok' });
      const R = validacaoDoc();
      const por = R.V.map(x => ({ id: x.id, div: x.div.filter(d => /T-VAL/.test(d.ordem)).map(d => d.ordem + ':' + d.comp) }));
      return { por, n: R.n, antes };
    });
    assert.deepEqual(v.por[0].div, [], 'V1 sem divergência');
    assert.deepEqual(v.por[1].div, [], 'V2: diferença de 0,005 está dentro de ± 0,01');
    assert.deepEqual(v.por[2].div, [], 'V3 sem divergência');
    assert.deepEqual(v.por[3].div, ['T-VAL-2:C2'], 'V4: −60,4 contra −60 estoura a tolerância; a linha coerente não');
    console.log('ok validações: tolerância ± 0,01 respeitada; só a linha com desvio de quantidade errado diverge (V4)');

    // 3) tela: indicador principal, decomposição, alerta e tendência dupla
    await f.evaluate(() => { renderPainel(); });
    const t = await f.evaluate(() => ({
      sit: document.querySelector('#vkSit').textContent.replace(/\s+/g, ' '),
      dec: document.querySelector('#vkDec').textContent.replace(/\s+/g, ' '),
      kpi: document.querySelector('#kpis').textContent.replace(/\s+/g, ' '),
      val: document.querySelector('#vkValid').textContent.replace(/\s+/g, ' '),
      trend: !!document.querySelector('#chTrendR svg, #chTrendR .bars, #chTrendR *'),
      th: [...document.querySelectorAll('#tblMain th')].map(x => x.textContent.replace(/[▲▼]/g, '').trim())
    }));
    assert.match(await f.evaluate(() => document.querySelector('#vkSit .vk-big').className.trim()), /^vk-big( bad| good)?$/, 'Real vs Teórico: cor só pelo sinal (negativo verde, positivo vermelho), nunca contra a meta');
    assert.equal(await f.evaluate(() => /Desvio Real vs Teórico/.test([...document.querySelectorAll('#kpis .kpi')].find(k => /Desvio Real vs Teórico/.test(k.querySelector('.l').textContent)).querySelector('.l').textContent) && /^v( bad| good)?$/.test([...document.querySelectorAll('#kpis .kpi')].find(k => /Desvio Real vs Teórico/.test(k.querySelector('.l').textContent)).querySelector('.v').className.trim())), true, 'KPI do Real vs Teórico: cor só pelo sinal');
    assert.match(t.sit, /Desvio Real vs Teórico do período/); assert.match(t.sit, /MUV · desperdício \(vs meta\)/);
    assert.match(t.dec, /Efeito quantidade/); assert.match(t.dec, /Efeito preço/); assert.match(t.dec, /Desvio de estrutura/);
    assert.match(t.kpi, /Desvio Real vs Teórico/); assert.match(t.kpi, /Efeito quantidade/); assert.match(t.kpi, /Efeito preço/);
    assert.match(t.val, /divergência/i, 'alerta no dashboard quando passa de R$ 0,01');
    assert.ok(t.trend, 'tendência do Real vs Teórico ao lado da do MUV');
    for (const c of ['Tipo de ordem', 'Custo teórico total', 'Custo real total', 'Desv. estrutura', 'Desv. empregado', 'Desv. real × teórico', 'Efeito preço', 'Qtd teórica total (UMB)', 'Qtd real total (UMB)', 'Desv. qtd (UMB)']) assert.ok(t.th.includes(c), 'coluna ' + c);
    console.log('ok tela: Real vs Teórico no topo, decomposição, KPIs, alerta de divergência, tendência dupla e colunas da controladoria');

    // 4) o Real vs Teórico dos KPIs fecha com custo real − custo teórico dos componentes
    const fecha = await f.evaluate(() => { const { ords } = filtered(); return { rvt: sum(ords, o => o.rvt), c: sum(ords, o => o.cRc) - sum(ords, o => o.cTc) } });
    assert.ok(Math.abs(fecha.rvt - fecha.c) < 0.01, 'Real vs Teórico = Custo real − Custo teórico');
    console.log('ok o Desvio Real vs Teórico fecha com Custo real − Custo teórico');

    // 5) Pareto por |Real vs Teórico|: ordem decrescente do valor absoluto
    const pz = await f.evaluate(() => { const { rows, ords } = filtered(); const a = pvItens(ords, rows.filter(r => !isDelivery(r)), 'comp', 'rvt', 'all'); return a.map(x => Math.abs(x.v)) });
    assert.ok(pz.length > 0 && pz.every((x, i) => i === 0 || pz[i - 1] >= x), 'Pareto ordenado por |valor|');
    console.log('ok Pareto de componentes por |Real vs Teórico|');
    // 6) WASTE-FIX (3.2.29): V1 e V3 são a fórmula do painel; o selo verde só vale para o que cruza com o SAP (V2 e V4)
    const selo = await f.evaluate(() => {
      const v0 = window.validacaoDoc, mk = (o2, o4) => ({ n: 5, div: 0, sem: 0, V: [[1, 5], [2, o2], [3, 5], [4, o4]].map(([id, ok]) => ({ id, nome: 'V' + id, div: [], sem: 0, ok })) });
      try { window.validacaoDoc = () => mk(5, 5); const a = validacaoHtml(false).replace(/<[^>]+>/g, ''), d = validacaoHtml(true).replace(/<[^>]+>/g, '');
        window.validacaoDoc = () => mk(0, 0); const b = validacaoHtml(false).replace(/<[^>]+>/g, ''); return { a, b, d }; } finally { window.validacaoDoc = v0; }
    });
    assert.match(selo.a, /✓ Conferência com o SAP sem divergência/); assert.ok(!/Validações oficiais sem divergência/.test(selo.a));
    assert.match(selo.b, /Sem conferência com o SAP/, 'sem V2 e V4 conferidas não há selo verde');
    assert.match(selo.d, /V1 V1 \(fórmula do painel, sem coluna do SAP para cruzar\): aplicada em 5 linha/); assert.match(selo.d, /V2 V2 \(cruza com a coluna do SAP\): sem divergência/);
    const qual = await f.evaluate(() => qualityIssues().map(x => x.tit));
    assert.ok(!qual.includes('Desvio do SAP diferente do calculado'), 'a divergência do SAP só conta uma vez (V2)');
    console.log('ok selo: V1/V3 são fórmula do painel; só V2/V4 dão o selo de conferência com o SAP');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('ok waste-validacao-doc: sem erro de JavaScript');
  } catch (e) { console.log('FALHA ' + (e.stack || e)); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
