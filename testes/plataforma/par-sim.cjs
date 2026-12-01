// Plataforma 3.1.5 · PAR-SIM (relato do responsável, 01/12/2026): na exportação de Códigos de parada, relatório e pareto não preenchidos saíam
// como NÃO, mas a Produção sempre os tratou como SIM (relatorio !== false, pareto !== false); e, na importação, NÃO sobre o campo vazio não mudava
// nada, e código novo com pareto NÃO entrava com pareto SIM. Prova: (1) exportar mostra SIM para não preenchido; (2) importar NÃO sobre não
// preenchido grava false; (3) código novo com NÃO grava false; (4) ida e volta sem mudança continua sem nada a gravar; (5) a lista e a ficha
// mostram SIM para não preenchido. Demonstração, cadastro fictício.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept().catch(() => {}));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof ParLote === 'object', null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const D = JSON.parse(JSON.stringify(Cad.D)), fme = D.paradas.find(x => x.codigo === 'FME'); delete fme.relatorio; delete fme.pareto;
      const C = ParLote.colunas(D), rowOf = it => C.map(k => ParLote.celula(k, it[k]));
      const exp = { relatorio: ParLote.celula('relatorio', undefined), pareto: ParLote.celula('pareto', undefined), afetaQ: ParLote.celula('afetaQ', undefined) };
      const ida = ParLote.plano(D, [C].concat(D.paradas.map(rowOf)), 'ida.xlsx');
      const lin = rowOf(fme); lin[C.indexOf('pareto')] = 'NÃO'; lin[C.indexOf('relatorio')] = 'NÃO';
      const novo = C.map(k => ({ codigo: 'ZZN', nome: 'Código novo fictício', numero: '099', pareto: 'NÃO', relatorio: 'NÃO', afetaD: 'SIM' }[k] ?? ''));
      const P = ParLote.plano(D, [C, lin, novo], 'muda.xlsx'), lf = P.L.find(x => x.cod === 'FME'), ln = P.L.find(x => x.cod === 'ZZN');
      /* revisão do Codex (PR 225): célula EM BRANCO em pareto/relatório não é NÃO: no código novo vale o padrão SIM e no existente não muda nada */
      const branco = C.map(k => ({ codigo: 'ZZB', nome: 'Código novo em branco (fictício)', numero: '098', afetaD: 'SIM' }[k] ?? ''));
      const rtb = D.paradas.find(x => x.codigo === 'RTB'); rtb.pareto = false;
      const linB = rowOf(fme); linB[C.indexOf('pareto')] = ''; linB[C.indexOf('relatorio')] = '';
      const linR = rowOf(rtb); linR[C.indexOf('pareto')] = '';
      const PB = ParLote.plano(D, [C, branco, linB, linR], 'branco.xlsx'), nb = PB.L.find(x => x.cod === 'ZZB');
      return { exp, idaMuda: ida.L.filter(x => !x.igual).map(x => x.cod), fmeMud: lf.mud, novoItem: ln.item, novoErros: ln.erros,
        branco: { pareto: nb.item.pareto, relatorio: nb.item.relatorio, fmeMuda: Object.keys(PB.L.find(x => x.cod === 'FME').mud), rtbMuda: Object.keys(PB.L.find(x => x.cod === 'RTB').mud) } };
    });
    assert.deepEqual(r.exp, { relatorio: 'SIM', pareto: 'SIM', afetaQ: 'NÃO' }, 'exportar: não preenchido = SIM em relatório e pareto (os outros continuam NÃO)');
    assert.deepEqual(r.idaMuda, [], 'ida e volta sem mudança: nada a gravar');
    assert.equal(r.fmeMud.pareto && r.fmeMud.pareto.depois, false, 'NÃO sobre pareto não preenchido grava false: ' + JSON.stringify(r.fmeMud));
    assert.equal(r.fmeMud.relatorio && r.fmeMud.relatorio.depois, false, 'NÃO sobre relatório não preenchido grava false');
    assert.ok(r.novoItem.pareto === false && r.novoItem.relatorio === false && r.novoItem.afetaD === true, 'código novo guarda pareto/relatório NÃO: ' + JSON.stringify(r.novoItem));
    assert.ok(r.branco.pareto !== false && r.branco.relatorio !== false, 'código novo com pareto/relatório EM BRANCO fica no padrão SIM: ' + JSON.stringify(r.branco));
    assert.ok(!r.branco.fmeMuda.includes('pareto') && !r.branco.fmeMuda.includes('relatorio') && !r.branco.rtbMuda.includes('pareto'), 'célula em branco não muda pareto/relatório de código existente: ' + JSON.stringify(r.branco));
    console.log('ok exportar mostra SIM para não preenchido; importar NÃO grava false (existente e novo); em branco = padrão/sem mudança; ida e volta sem mudança');
    // lista e ficha
    await f.evaluate(() => { const it = Cad.D.paradas.find(x => x.codigo === 'FME'); delete it.pareto; delete it.relatorio; location.hash = '#cadastros/paradas'; });
    await f.waitForSelector('#cadNovo');
    await f.evaluate(() => Ficha.abrir('paradas', 'FME')); await f.waitForSelector('#fBox [data-p="pareto"]');
    const ck = await f.evaluate(() => ({ pareto: document.querySelector('#fBox [data-p="pareto"]').checked, relatorio: document.querySelector('#fBox [data-p="relatorio"]').checked, afetaQ: document.querySelector('#fBox [data-p="afetaQ"]')?.checked ?? (document.querySelector('#fBox [data-p="__tipo"]') ? false : null) }));   /* 3.1.8 · PAR-MATRIZ: afeta D/P/Q vêm do Tipo de perda (sem caixa solta na ficha) */
    assert.deepEqual(ck, { pareto: true, relatorio: true, afetaQ: false }, 'ficha: pareto e relatório não preenchidos aparecem marcados');
    console.log('ok ficha mostra pareto e relatório marcados quando não preenchidos');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
