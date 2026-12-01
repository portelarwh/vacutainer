// Plataforma 3.1.8 · PAR-MATRIZ (proposta aprovada pelo responsável, 01/12/2026): os campos do código de parada conversam. Família pela centena
// do nº (categoria automática) → tipo de perda só dos que a família aceita → pilar/classe/desconta/afeta gravados pelo tipo → regras dependentes
// travadas com o motivo. Pausas operacionais (refeição, ginástica) = U na família 4 com subcategoria Pausa. Prova: (1) a regra pura (9xx não
// aceita D; 8xx sempre exige peça; P/Q apontados pela liderança; U na família 4 só como Pausa); (2) a ficha só oferece os tipos da família e
// grava os campos coerentes; (3) a importação recusa a combinação errada e mostra os ajustes automáticos na prévia; (4) a lista avisa o que
// está fora da matriz; (5) a Produção usa a marcação "logística" do código para a linha bloqueada. Demonstração, cadastro fictício.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => (d.type() === 'prompt' ? d.accept('Pausa nova (fictícia)') : d.accept()).catch(() => {}));
    await page.clock.setFixedTime(new Date('2026-12-01T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof ParMatriz === 'object', null, { timeout: 60000 });
    // 1) regra pura
    const r1 = await f.evaluate(() => { const N = it => ParMatriz.normalizar(JSON.parse(JSON.stringify(it)));
      const q9 = N({ numero: '911', afetaD: true }), b8 = N({ numero: '801', afetaD: false, afetaP: false }), p9 = N({ numero: '952', classe: 'emPecas', ondeAponta: 'Máquina', duracaoManual: true });
      const u4 = N({ numero: '406', descontaPlanejado: true, subcategoria: 'Pessoas' }), u4p = N({ numero: '406', descontaPlanejado: true, subcategoria: 'Pausa' }), u1 = N({ numero: '101', descontaPlanejado: true, pareto: true });
      return { q9: ParMatriz.erros(q9), b8: [b8.afetaD, b8.exigeTrocaPeca, b8.categoria, b8.planejada], p9: [p9.afetaQ, p9.ondeAponta, p9.duracaoManual, p9.pareto], u4: ParMatriz.erros(u4), u4p: ParMatriz.erros(u4p), u1: [u1.planejada, u1.pareto, u1.afetaD, u1.pilar] }; });
    assert.ok(r1.q9.some(e => /não aceita/.test(e)), '9xx não aceita parada D: ' + JSON.stringify(r1.q9));
    assert.deepEqual(r1.b8, [true, true, 'Quebra (troca ou conserto de peça)', false], '8xx: afeta D, exige peça, categoria da família, não planejada');
    assert.deepEqual(r1.p9, [true, 'Liderança', false, false], 'refugo: Q, apontado pela liderança, sem duração, fora do Pareto');
    assert.ok(r1.u4.some(e => /Pausa/.test(e)) && r1.u4p.length === 0, 'U na família 4 só com subcategoria Pausa');
    assert.deepEqual(r1.u1, [true, false, false, 'U'], 'U: planejada, fora do Pareto, não afeta D');
    /* revisão do Codex (PR 227): P/D não muda a conta da Produção (que escolhe D antes de P): a matriz não liga afeta D/P sozinha; só garante um */
    const pd = await f.evaluate(() => { const N = it => ParMatriz.normalizar(JSON.parse(JSON.stringify(it)));
      const soP = N({ numero: '705', classe: 'porDuracao', afetaP: true, afetaD: false }), nada = N({ numero: '706', classe: 'porDuracao' }), daD = ParMatriz.setTipo({ numero: '702', afetaD: true }, 'PD');
      return { soP: [soP.afetaD, soP.afetaP, soP.classe], nada: [nada.afetaD, nada.afetaP], daD: [daD.afetaD, daD.afetaP, daD.classe], texto: ParMatriz.texto(soP) }; });
    assert.deepEqual(pd.soP, [false, true, 'porDuracao'], 'P/D só com afeta P continua só P (a Produção conta igual): ' + JSON.stringify(pd));
    assert.deepEqual(pd.nada, [true, false], 'P/D sem nenhum: liga afeta D');
    assert.deepEqual(pd.daD, [true, false, 'porDuracao'], 'D → P/D mantém afeta D');
    assert.match(pd.texto, /Produção/, 'o painel diz como conta na Produção');
    console.log('ok regra: família × tipo × regras (9xx sem D, 8xx exige peça, P/Q pela liderança, U na 4 só Pausa); P/D não muda a conta da Produção');
    // 2) ficha: código novo 405 → só D e U; escolher U põe Pausa e grava fora do OEE
    await f.evaluate(() => { location.hash = '#cadastros/paradas'; }); await f.waitForSelector('#cadNovo');
    await f.click('#cadNovo'); await f.waitForSelector('#fBox [data-p="numero"]');
    const campo = async (p, v) => { await f.fill(`#fBox [data-p="${p}"]`, v); await f.dispatchEvent(`#fBox [data-p="${p}"]`, 'change'); };
    await campo('codigo', 'GIX'); await campo('nome', 'Ginástica laboral (fictício)'); await campo('numero', '405');
    const ops = await f.$$eval('#fBox [data-p="__tipo"] option', L => L.map(o => o.value));
    assert.deepEqual(ops, ['D', 'U'], 'família 4 oferece só D e U: ' + JSON.stringify(ops));
    assert.match(await f.inputValue('#fBox label:has-text("Família") input'), /^4 · Organização/, 'família mostrada pelo nº');
    await f.selectOption('#fBox [data-p="__tipo"]', 'U'); await f.waitForTimeout(200);
    /* revisão do Codex (PR 227): "+ nova" pergunta uma vez só (no change) e guarda o nome */
    let prompts = 0; page.on('dialog', d => { if (d.type() === 'prompt') prompts++; });
    await f.selectOption('#fBox [data-p="subcategoria"]', '__nova'); await f.waitForTimeout(300);
    assert.equal(prompts, 1, '"+ nova" pergunta uma vez só: ' + prompts);
    assert.equal(await f.evaluate(() => Ficha.W.subcategoria), 'Pausa nova (fictícia)', 'guarda a subcategoria digitada');
    await f.evaluate(() => { Ficha.W.subcategoria = 'Pausa'; Ficha.draw(); });
    const w = await f.evaluate(() => ({ sub: Ficha.W.subcategoria, d: Ficha.W.descontaPlanejado, pl: Ficha.W.planejada, pa: Ficha.W.pareto, conta: document.querySelector('.pm-conta')?.innerText || '' }));
    assert.deepEqual([w.sub, w.d, w.pl, w.pa], ['Pausa', true, true, false], 'U na família 4: Pausa, desconta, planejada, fora do Pareto');
    assert.match(w.conta, /fora do OEE/i, 'painel "Como este código conta": ' + w.conta);
    await f.click('#fSalvar'); await f.waitForFunction(() => Cad.D.paradas.some(x => x.codigo === 'GIX'), null, { timeout: 15000 });
    const gix = await f.evaluate(() => JSON.parse(JSON.stringify(Cad.D.paradas.find(x => x.codigo === 'GIX'))));
    assert.ok(gix.descontaPlanejado && gix.pilar === 'U' && gix.categoria === 'Organização, pessoas e materiais' && gix.afetaD === false, 'gravado coerente: ' + JSON.stringify(gix));
    console.log('ok ficha: nº 405 → família 4 → só D e U; U grava Pausa, fora do OEE, categoria automática');
    // ficha: 9xx só P e Q
    await f.evaluate(() => { Ficha.dirty = false; Ficha.abrir('paradas', null, { novo: true }); }); await f.waitForFunction(() => Ficha.novo && !document.querySelector('#fBox [data-p="numero"]').value); await campo('numero', '958');   /* depois de gravar a ficha continua aberta sobre o botão + Novo */
    assert.deepEqual(await f.$$eval('#fBox [data-p="__tipo"] option', L => L.map(o => o.value)), ['P', 'Q'], 'família 9 oferece só P e Q');
    await f.evaluate(() => { Ficha.dirty = false; Modal.close && Modal.close(); });
    console.log('ok ficha: nº 9xx oferece só velocidade (P) e refugo (Q)');
    // 3) importação: combinação errada vira erro; ajuste automático aparece na prévia
    const r3 = await f.evaluate(() => { const D = JSON.parse(JSON.stringify(Cad.D)), C = ParLote.colunas(D), row = o => C.map(k => o[k] ?? '');
      const P = ParLote.plano(D, [C, row({ codigo: 'ZQD', nome: 'Velocidade como parada (fictício)', numero: '919', afetaD: 'SIM' }), row({ ...Object.fromEntries(C.map(k => [k, ParLote.celula(k, D.paradas.find(x => x.codigo === 'GIX')[k])])), afetaD: 'SIM', descontaPlanejado: 'NÃO' })], 'teste.xlsx');
      const z = P.L.find(x => x.cod === 'ZQD'), g = P.L.find(x => x.cod === 'GIX'); return { zErros: z.erros, gErros: g.erros, gMud: g.mud }; });
    assert.ok(r3.zErros.some(e => /não aceita/.test(e)), 'importação recusa 9xx como parada D: ' + JSON.stringify(r3.zErros));
    assert.ok(!r3.gErros.length && (r3.gMud.afetaD || r3.gMud.descontaPlanejado), 'GIX vira D na família 4 (aceito) e a prévia mostra as mudanças: ' + JSON.stringify(r3));
    console.log('ok importação: combinação fora da matriz vira erro; a prévia mostra os ajustes');
    // 4) lista: aviso de coerência
    await f.evaluate(() => { location.hash = '#cadastros/paradas'; Cad.D.paradas.push({ codigo: 'ZZE', nome: 'Velocidade errada (fictício)', numero: '917', afetaD: true, ativo: true }); App.render(); });
    await f.waitForFunction(() => [...document.querySelectorAll('details.note.w')].some(d => /Coerência do catálogo/.test(d.textContent)), null, { timeout: 15000 }).catch(() => {});
    const av = await f.evaluate(() => { const d = [...document.querySelectorAll('details.note.w')].find(x => /Coerência do catálogo/.test(x.textContent)); if (d) d.open = true; return d ? d.textContent : 'NADA: ' + [...document.querySelectorAll('details')].map(x => x.textContent.slice(0, 60)).join(' | ') + ' || ' + (document.querySelector('#cadNovo') ? 'lista' : 'sem lista'); });
    assert.match(av, /Coerência do catálogo/); assert.match(av, /ZZE/);
    console.log('ok lista: aviso "Coerência do catálogo" com os códigos fora da matriz');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    // 5) Produção: marcação "logística" deixa a linha bloqueada
    await page.evaluate(() => { location.hash = '#/oee?tab=launch'; });
    const o = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame(); await o.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const est = await o.evaluate(() => { const estadoDoCodigo2 = Timeline.estadoDoCodigo; return [estadoDoCodigo2({ code: 'FES', category: 'Organização, pessoas e materiais', logistics: true }), estadoDoCodigo2({ code: 'FOP', category: 'Organização, pessoas e materiais' }), estadoDoCodigo2({ code: 'FMA', category: '' })]; });
    assert.deepEqual(est, ['bloq', 'parada', 'bloq'], 'logística pela marcação do código (FMA continua de reserva)');
    console.log('ok Produção: "linha bloqueada" pela marcação logística do código');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
