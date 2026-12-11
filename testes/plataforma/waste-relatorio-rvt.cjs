// Plataforma 3.2.32 · RVT-RELATORIO (auditoria dos motores, 07/12/2026): o "Desv. real × teórico" do relatório mensal
// (resumoPeriodo e a tabela por tipo de ordem) é o mesmo número do painel: Σ (custo real − custo teórico) sem a linha de entrega.
// Antes somava o desvio com a linha de entrega e o desvio do SAP (painel 30, relatório 35). Dados fictícios, em memória.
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
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows.length);
    const r = await f.evaluate(() => {
      B.rows.forEach(x => x.sup = true); B.config.sign = 'sap';
      B.imports.push({ id: 'qq', tipo: 'KKBC_ORD', status: 'importado', data: '2026-11-27T10:00:00Z', periodos: ['2026-11'] });
      B.rows.push({ id: 'q1', imp: 'qq', ordem: '700000001', per: '2026-11', prod: 'PROD1', cat: 'PROD1', comp: 'C1', cT: 100, cR: 130, dSap: 25, dEstr: 0, dEmp: 0, moeda: 'BRL', qT: 10, qR: 10 },
        { id: 'q2', imp: 'qq', ordem: '700000001', per: '2026-11', prod: 'PROD1', cat: 'PROD1', comp: 'PROD1', dSap: 10, moeda: 'BRL' });   /* linha de entrega com desvio do SAP */
      _cv.k = null; localStorage.setItem('perdas.moeda', 'BRL');
      const R = resumoPeriodo('2026-11', '2026-11'), o = R.ords[0], T = porTipoOrdem('2026-11', '2026-11');
      openOrder(o.ordem);
      const detalhe = [...document.querySelectorAll('#mOrd .kpi')].find(e=>e.querySelector('.l')?.textContent==='Desv. real × teórico');
      const doc = docMensal('2026-11');
      const pareto = doc.blocos.find(b=>b.titulo==='Componentes (Pareto)').bruto[0][6];
      const legado = buildExports().porOrdem.find(x=>x.ordem===o.ordem).desvio;
      return { painel: o.rvt, relatorio: R.liq, porTipo: T.tot.liq, custo: T.tot.cR - T.tot.cT, detalhe: detalhe?.querySelector('.v')?.textContent, formatado: fmtC(30), pareto, legado };
    });
    assert.deepEqual(r, { painel: 30, relatorio: 30, porTipo: 30, custo: 30, detalhe:r.formatado, formatado:r.formatado, pareto:30, legado:35 }, JSON.stringify(r));
    const cambio = await f.evaluate(() => {
      const per = '2019-02', proximo = '2019-03', ordem = '700000002';
      const lin = (id,ordem,per,comp,cR,moeda) => ({id,imp:'qq',ordem,per,comp,cT:0,cR,dEmp:cR,dEstr:0,moeda});
      B.rows.push(lin('brl',ordem,per,'BRL1',100,'BRL'),lin('usd',ordem,per,'USD1',20,'USD'),
        lin('brl2',ordem,proximo,'BRL2',100,'BRL'),lin('brl3','700000003',per,'BRL3',55,'BRL'));
      B.config.ver='ordem+per';_cv.k=null;
      B.closings.push({per,status:'fechado',muv:55,v:1,snapshot:[]});
      renderFechamento();
      const linha = [...document.querySelectorAll('#fechBox tr')].find(row=>row.textContent.includes('fev/19'));
      const ex=buildExports(), mes=ex.porMes.find(m=>m.per===per), mensal=docMensal(per), tipo=docPorTipo(per,per);
      const resumo = mensal.blocos.find(b=>b.tipo==='kpis').itens.find(k=>k[0]==='MUV')[1];
      const porTipo=tipo.blocos.find(b=>b.tipo==='tabela').bruto.at(-1)[6];
      return {mensal:resumo,porTipo,alertaNoTipo:tipo.blocos.some(b=>b.titulo==='Atenção: moeda sem cotação'),
        mes:mes.muv,marco:ex.porOrdem.find(o=>o.ordem===ordem&&o.per===proximo).muv,
        componente:ex.porComponenteMes.find(x=>x.componente==='BRL3').muv,fechamento:linha?.textContent};
    });
    assert.match(cambio.mensal,/^R\$\s55,00$/, 'a ordem com linha em USD sai inteira da soma (só BRL soma); sobra a BRL3');
    assert.equal(cambio.porTipo,55);
    assert.equal(cambio.alertaNoTipo,false, 'USD gravado não vira "sem cotação": simplesmente não soma');
    assert.equal(cambio.mes,55);
    assert.equal(cambio.marco,100);
    assert.equal(cambio.componente,55);
    assert.match(cambio.fechamento,/55/);
    assert.doesNotMatch(cambio.fechamento,/fechado com alterações/);
    assert.ok(!erros.length, erros.join(' | '));
    console.log('ok relatório mensal = painel = custo real − custo teórico (30), sem a linha de entrega nem o desvio do SAP da entrega');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
