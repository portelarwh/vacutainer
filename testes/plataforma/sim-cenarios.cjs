// Plataforma 3.2.1 · SIM-CEN (pedido do responsável, 01/12/2026): cenários salvos da simulação do plano. Prova: (1) salvar grava na base da
// Produção (bloco aditivo simCenarios) só as entradas, com nome, quem (ID ao lado do nome) e o resumo, e com auditoria; (2) abrir devolve as
// entradas (demanda de cada mês, eficiência manual e paradas simuladas) e recalcula; (3) comparar mostra a tela e cada cenário nos mesmos 6
// meses, sem mexer na tela; (4) excluir marca como excluído; (5) o plano do mês e o calendário não mudam. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=plan');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && typeof SimPlano !== 'undefined' && (simCad().catalogos || []).length, null, { timeout: 60000 });
    const antes = await f.evaluate(() => JSON.stringify(db().monthPlans || []) + JSON.stringify(db().calendar || []));
    await f.evaluate(() => { App.planMonth = '2026-12'; render(); });
    await f.click('#simAbre'); await f.waitForSelector('#simRes');
    assert.equal(await f.locator('#simCmpBtn').isDisabled(), true, 'sem cenário salvo, Comparar fica desabilitado');
    // entradas: demanda de dez, eficiência manual e uma parada simulada
    await f.selectOption('#simAdd', '360060'); await f.waitForSelector('[data-simq]'); await f.locator('[data-simq]').last().fill('5400000'); await f.locator('[data-simq]').last().dispatchEvent('change');
    await f.waitForFunction(() => SimS.hz);
    await f.locator('[data-simperf="SST"]').fill('70'); await f.locator('[data-simperf="SST"]').dispatchEvent('change'); await f.waitForFunction(() => SimS.efModo === 'manual' && SimS.hz);
    await f.fill('#simParMot', 'Preventiva (fictícia)'); await f.fill('#simParData', '2026-12-02'); await f.fill('#simParQtd', '1'); await f.selectOption('#simParUn', 'd'); await f.click('#simParAdd'); await f.waitForSelector('.sim-par');
    // 1) salvar
    p.once('dialog', d => d.accept('Base com preventiva (fictício)'));
    await f.click('#simCenSalvar'); await f.waitForFunction(() => (db().simCenarios || []).length === 1);
    const c1 = await f.evaluate(() => { const c = db().simCenarios[0], au = (db().audit || db().auditoria || []).filter(a => a.entity === 'cenário da simulação'); return { nome: c.nome, base: c.base, por: c.por, temId: 'porId' in c, itens: c.entradas.porMes['2026-12'].itens, ef: c.entradas.efModo, sst: c.entradas.perfMan.SST, par: c.entradas.paradas.length, resumo: c.resumo.length, temRes: !!c.entradas.res, au: au.length }; });
    assert.deepEqual([c1.nome, c1.base, c1.ef, c1.sst, c1.par, c1.resumo, c1.temRes, c1.temId], ['Base com preventiva (fictício)', '2026-12', 'manual', 0.7, 1, 6, false, true], JSON.stringify(c1));
    assert.deepEqual(c1.itens, [{ code: '360060', qty: 5400000, on: true }]);
    // revisão do Codex (PR 230): os 6 meses da faixa ficam no cenário, também os não abertos
    assert.equal(await f.evaluate(() => Object.keys(db().simCenarios[0].entradas.porMes).length), 6, 'demanda dos 6 meses no cenário');
    // revisão do Codex (PR 230): sem permissão, salvar e excluir são barrados também no clique
    const perm = await f.evaluate(() => { const o = window.vacPodeAqui, pr = window.prompt; window.prompt = () => 'sem permissão'; const n = db().simCenarios.length; let sem, com; try { window.vacPodeAqui = () => false; simCenLigar(document, () => {}); document.querySelector('#simCenSalvar').onclick(); sem = db().simCenarios.length; window.vacPodeAqui = () => true; document.querySelector('#simCenSalvar').onclick(); com = db().simCenarios.length; } finally { window.vacPodeAqui = o; window.prompt = pr; } const x = db().simCenarios.pop(); return { mapa: VAC_PODE_MAPA.oee.lancar.includes('#simCenSalvar') && VAC_PODE_MAPA.oee.excluir.includes('#simCenDel'), igual: sem === n && com === n + 1 && x.nome === 'sem permissão' }; });
    assert.deepEqual(perm, { mapa: true, igual: true }, 'permissão: lançar para salvar, excluir para excluir');
    console.log('ok salvar: grava na base da Produção só as entradas, com nome, quem e o resumo dos 6 meses');
    // 2) mexer na tela e abrir o cenário de volta
    /* valor e change no mesmo elemento: entre fill e dispatchEvent a tabela podia ser redesenhada e o change ia com o valor antigo */
    await f.locator('[data-simq]').last().evaluate(e => { e.value = '100000'; e.dispatchEvent(new Event('change', { bubbles: true })); }); await f.waitForFunction(() => SimS.hz && SimS.inp.itens[0].qty === 100000);
    await f.click('[data-simpardel="0"]'); await f.waitForFunction(() => !SimS.paradas.length);
    // 3) comparar (a tela não muda)
    await f.click('#simCmpBtn'); await f.waitForSelector('#simCmpT tbody tr');
    const cmp = await f.evaluate(() => ({ linhas: [...document.querySelectorAll('#simCmpT tbody tr')].map(r => r.cells[0].innerText), cols: document.querySelectorAll('#simCmpT thead th').length, qty: SimS.inp.itens[0].qty, par: SimS.paradas.length, o: SimS.cmpRes.map(r => r.occ[0].o) }));
    assert.deepEqual([cmp.linhas, cmp.cols, cmp.qty, cmp.par], [['Na tela (atual)', 'Base com preventiva (fictício)'], 7, 100000, 0], JSON.stringify(cmp));
    assert.ok(cmp.o[1] > cmp.o[0], 'o cenário (mais volume, parada) ocupa mais que a tela: ' + JSON.stringify(cmp.o));
    console.log('ok comparar: tela e cenário nos mesmos 6 meses; a tela continua como estava');
    const id = await f.evaluate(() => db().simCenarios[0].id);
    await f.selectOption('#simCen', id); await f.waitForFunction(() => SimS.cenId && SimS.inp.itens[0].qty === 5400000); await f.waitForFunction(() => /salvo por/.test(document.querySelector('.sim-cen').innerText), null, { timeout: 15000 });   /* a tela é redesenhada no próximo quadro (requestAnimationFrame) */
    const ab = await f.evaluate(() => ({ par: SimS.paradas.length, ef: SimS.efModo, sst: SimS.perfMan.SST, txt: document.querySelector('.sim-cen').innerText }));
    assert.deepEqual([ab.par, ab.ef, ab.sst], [1, 'manual', 0.7], JSON.stringify(ab)); assert.match(ab.txt, /salvo por/);
    console.log('ok abrir: demanda, eficiência manual e parada simulada voltam e o resultado é recalculado');
    // 4) excluir
    p.once('dialog', d => d.accept());
    await f.click('#simCenDel'); await f.waitForFunction(() => db().simCenarios[0].deleted === true && !SimS.cenId);
    await f.waitForFunction(() => document.querySelectorAll('#simCen option').length === 1, null, { timeout: 15000 });   /* excluído sai da lista (tela redesenhada no próximo quadro) */
    console.log('ok excluir: marca como excluído e sai da lista');
    const depois = await f.evaluate(() => JSON.stringify(db().monthPlans || []) + JSON.stringify(db().calendar || []));
    assert.equal(depois, antes, 'plano do mês e calendário não mudam');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok plano e calendário sem mudança; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
