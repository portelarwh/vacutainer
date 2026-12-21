// ANX-05 (consultoria QA, 21/12/2026): a OS da plataforma diz onde estão as fotos do atendimento do celular, nas duas situações
// (OS nova e apontamento em OS existente): "N foto(s) · PDF <arquivo> em Técnicos/<ID> <nome>". `arq` é campo aditivo do pacote; pacote antigo sem `arq`
// mostra só "N foto(s) (no PDF)". Nome da pessoa pelo ID do cadastro (contrato 8). Dados fictícios (demonstração), sem internet.
// PLATAFORMA_HTML opcional: testa outra versão do arquivo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = t => console.log('ok ' + t);
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });
    const ARQ = '2026-11-10_OS-T-0091_TULLIP.pdf', ARQ2 = '2026-11-10_CHAMADO-N1_TULLIP.pdf';
    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'apA1', apId: 'apA1', eq: 'EQ03', eqn: 'Tullip', mf: '', mfn: '', parou: false, ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Mola quebrada', causa: 'Fadiga', acao: 'Troca da mola', pecas: [], sit: 'concluida', tec: 'Nome antigo', tecId: '1001', obs: '', osId: 'OS-T-0091', fotos: [{ etq: 'Antes', leg: 'mola solta' }, { etq: 'Depois', leg: '' }], arq: ARQ, ...o });
    const txtOS = async id => { await f.evaluate(i => { App.osSel = null; render(); App.osSel = i; render(); }, id); await f.waitForSelector('#apNovo'); return f.locator('.sec2', { hasText: 'Apontamentos' }).innerText(); };

    // 1 · OS existente (com arq): nome do PDF e pasta com o nome ATUAL da pessoa pelo ID
    await f.evaluate(P => EqImp.aplicar(P), pac());
    let t = await txtOS('OS-T-0091');
    assert.match(t, /2 fotos · PDF 2026-11-10_OS-T-0091_TULLIP\.pdf em Técnicos\/1001 Ana Líder TESTE/, t); ok('OS existente: "2 fotos · PDF <arquivo> em Técnicos/<ID> <nome atual>"');

    // 2 · OS nova (sem osId): o apontamento inicial leva as fotos e o PDF
    const idN = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apN1', apId: 'apN1', osId: '', arq: ARQ2, fotos: [{ etq: 'Antes', leg: '' }] }));
    assert.match(idN, /^OS-/); const ap = await f.evaluate(i => Store.data.os.find(o => o.id === i).apontamentos, idN);
    assert.equal(ap.length, 1); assert.deepEqual(ap[0].fotos, [{ etq: 'Antes', leg: '' }]); assert.equal(ap[0].arq, ARQ2); assert.ok(!ap[0].cel, 'sem cel: o export de atendimentos não conta duas vezes');
    t = await txtOS(idN); assert.match(t, /1 foto · PDF 2026-11-10_CHAMADO-N1_TULLIP\.pdf em Técnicos\/1001 Ana Líder TESTE/, t); assert.ok(!/1 fotos/.test(t)); ok('OS nova: apontamento inicial com as fotos, o PDF e a pasta');

    // 3 · pacote antigo, sem arq: só "N foto(s) (no PDF)", nas duas situações
    await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apO1', apId: 'apO1', arq: undefined, fotos: [{ etq: 'A', leg: '' }, { etq: 'B', leg: '' }, { etq: 'C', leg: '' }] }));
    t = await txtOS('OS-T-0091'); assert.match(t, /3 fotos \(no PDF\)/, t);
    const idO = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apO2', apId: 'apO2', osId: '', arq: undefined, fotos: [{ etq: 'A', leg: '' }, { etq: 'B', leg: '' }] }));
    t = await txtOS(idO); assert.match(t, /2 fotos \(no PDF\)/, t); assert.ok(!/em Técnicos/.test(t.split('2 fotos')[1] || ''), 'sem arq não inventa pasta'); ok('pacote antigo sem arq: "N foto(s) (no PDF)"');

    // 3b · revisão: o mesmo atendimento já importado sem arq e reenviado com arq (celular atualizado) não fica "divergente"
    const rv = await f.evaluate(([A, B]) => ({ igual: EqImp.revisao(A).conteudo === EqImp.revisao(B).conteudo }), [pac({ arq: undefined }), pac({ arq: ARQ })]);
    assert.ok(rv.igual, 'arq não entra no conteúdo comparado da revisão'); ok('reenvio com arq não muda a revisão do atendimento');

    // 4 · sem fotos: a OS nova continua igual (sem apontamento extra, sem menção)
    const idS = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apS1', apId: 'apS1', osId: '', fotos: [], arq: undefined, acao: '' }));
    assert.equal(await f.evaluate(i => Store.data.os.find(o => o.id === i).apontamentos.length, idS), 0, 'sem ação e sem foto: nenhum apontamento'); ok('sem fotos: OS nova igual à de antes');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('os-fotos-pdf: ok');
  } catch (e) { console.error('FALHA os-fotos-pdf:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
