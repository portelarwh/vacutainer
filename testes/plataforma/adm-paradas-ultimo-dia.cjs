// PAR-DIA-ATE (b), 25/12/2026: no período, o último dia publicado pelo Paradas aparece como parcial quando o resumo saiu antes do fim desse dia.
// Só texto: minutos, ocorrências, quebras e a cor não mudam, e o pacote dos Indicadores não ganha campo. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof paradasPeriodo === 'function' && MOD.data);
    const ver = (geradoEm, de, ate, cobAte = '2026-11-19') => f.evaluate(([geradoEm, de, ate, cobAte]) => {
      const ev = d => ({ dia: d, turno: 'T1', classe: 'quebra', minutos: 10, ocorrencias: 1, equipamento: 'EQ03', descricao: 'X' }), ex = { geradoEm, eventos: ['2026-11-17', '2026-11-18', '2026-11-19'].map(ev), eventosCobertura: { de: '2026-11-01', ate: cobAte } };
      const s = MOD.data.paradas, r0 = Per.range, sel = Per.sel; MOD.data.paradas = { ex }; Per.range = () => [de, ate]; Per.sel = 'mes';
      try { const k = kpisPer('paradas'), p = paradasPeriodo(ex, de, ate); return { kpis: k.kpis, nota: k.nota, n: p.eventos.length, quebras: p.quebras, mttr: p.mttr, campos: JSON.stringify(MT_APP.pacoteGestao ? Object.keys(MT_APP.pacoteGestao(2).dias[0].paradas || {}) : []) }; } finally { MOD.data.paradas = s; Per.range = r0; Per.sel = sel; }
    }, [geradoEm, de, ate, cobAte]);
    const cedo = await ver('2026-11-19T09:30:00', '2026-11-17', '2026-11-19'), tarde = await ver('2026-11-20T09:30:00', '2026-11-17', '2026-11-19');
    assert.match(cedo.nota, /19\/11\/2026/); assert.match(cedo.nota, /parcial: resumo do Paradas das 09:30/); assert.match(cedo.kpis[0][2], /último dia parcial/);
    assert.equal(tarde.nota, ''); assert.doesNotMatch(tarde.kpis[0][2], /parcial/);
    assert.deepEqual([cedo.n, cedo.quebras, cedo.mttr, cedo.kpis[0][1], cedo.kpis[1]], [tarde.n, tarde.quebras, tarde.mttr, tarde.kpis[0][1], tarde.kpis[1]], 'nenhum número nem cor muda'); assert.equal(cedo.campos, '["min","quebras","top"]');
    // o período termina antes do último dia: o dia final do período já estava completo
    assert.equal((await ver('2026-11-19T09:30:00', '2026-11-16', '2026-11-17')).nota, '');
    // cobertura parcial do período continua com o texto de sempre, e os dois avisos convivem
    const dois = await ver('2026-11-19T09:30:00', '2026-11-17', '2026-11-25'); assert.match(dois.nota, /o Paradas publica os eventos de/); assert.match(dois.nota, /parcial: resumo/); assert.match(dois.kpis[0][2], /cobertura parcial/);
    assert.deepEqual(erros, []); console.log('ok último dia parcial marcado no texto do período');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
