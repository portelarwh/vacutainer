// Plataforma 3.2.11 (Linha 360° 3.3.0) · CIL-01: desafios de qualidade (categoria QUA), validades e autoclave da Limpeza e organização.
// Demonstração, dados fictícios (nada é gravado em pasta). O que este teste prova:
//  1. desafio (visão, metal, vácuo, draw) na execução: Aprovado / Reprovado / NA, valor medido, peça-desafio (texto livre, em branco),
//     tempo gasto (aviso acima de 10 min) e verificador pelo ID, diferente do executor (vazio = o verificador GMP da execução);
//  2. reprovado: observação obrigatória, aviso de parar a linha e o atalho de anomalia/OS em Equipamentos (caminho existente);
//  3. validades (componente, início, validade, local): vencida e "vence em breve"; troca baixa a anterior (nada se apaga);
//     autoclave (data, ciclo, carga, indicador, executor, validade); operações {k:'cil',t:'val'|'auto'} idempotentes;
//  4. exports aditivos (exportsVersion 1): desafios reprovados, validades vencidas e autoclave; pendências sev 2 (validade vencida,
//     autoclave vencida, desafio reprovado sem anomalia/OS); sem parada 203 lançada nem OEE recalculado;
//  5. folha A4 da execução com os campos do desafio; folha A4, CSV e JSON das validades e autoclave; CSV da execução com as colunas
//     novas; permissão lançar; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T23:40:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova');

    // 1) execução do Nível 1 com os desafios
    await f.click('[data-cilniv="1"]'); await f.click('#cilNova'); await f.waitForSelector('#cilItens');
    assert.equal(await f.locator('[data-cilq]').count(), 4, 'quatro desafios no Nível 1 (visão, metal, vácuo, draw)');
    assert.deepEqual(await f.$$eval('[data-cilav="QUA-01"]', L => L.map(b => b.textContent)), ['Aprovado', 'Reprovado', 'NA']);
    assert.equal(await f.getAttribute('[data-cilqp="QUA-01"]', 'value'), '', 'peça-desafio em branco (ainda não definida)');
    const ids = await f.evaluate(() => cilDoNivel(cilItens(), 1).map(i => i.id));
    for (const i of ids) await f.click(`[data-cilav="${i}"][data-v="${i === 'QUA-02' ? 'nok' : 'ok'}"]`);
    // reprovado: aviso de parar a linha e anomalia/OS pelo caminho existente
    assert.equal(await f.locator('[data-cilq="QUA-02"] .cil-parar').count(), 1, 'aviso de parar a linha');
    let hd = await f.getAttribute('[data-cilnovaos="QUA-02"]', 'href'); for (let k = 0; k < 4; k++) hd = decodeURIComponent(hd);
    assert.match(hd, /novaOS=.*"tipo":"anomalia".*"ref":"cil\|CIL-[^|]+\|QUA-02"/, 'reprovado abre anomalia/OS em Equipamentos');
    await f.fill('#cilIni', '2026-12-02T23:40'); await f.dispatchEvent('#cilIni', 'change');
    await f.fill('#cilFim', '2026-12-03T02:00'); await f.dispatchEvent('#cilFim', 'change');
    await f.fill('#cilExec', '1001'); await f.dispatchEvent('#cilExec', 'change'); await f.fill('#cilVer', '9001'); await f.dispatchEvent('#cilVer', 'change');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), 'Item NOK precisa da observação (anomalia encontrada): QUA-02');
    await f.fill('[data-cilobs="QUA-02"]', 'Amostra-desafio de metal não rejeitada (teste)');
    // verificador do desafio igual ao executor não conclui; nome sem cadastro fica sem ID
    await f.fill('[data-cilqver="QUA-01"]', '1001'); await f.dispatchEvent('[data-cilqver="QUA-01"]', 'change');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), 'Desafio QUA-01: o verificador precisa ser outra pessoa (não o executor)');
    await f.fill('[data-cilqver="QUA-01"]', 'Pessoa que não existe (teste)'); await f.dispatchEvent('[data-cilqver="QUA-01"]', 'change');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), 'Desafio QUA-01: escolha o verificador pelo ID do cadastro');
    await f.fill('[data-cilqver="QUA-01"]', '9001'); await f.dispatchEvent('[data-cilqver="QUA-01"]', 'change');
    await f.fill('[data-cilqv="QUA-03"]', '-0,82 bar'); await f.fill('[data-cilqt="QUA-03"]', '12'); await f.dispatchEvent('[data-cilqt="QUA-03"]', 'change');
    assert.equal(await f.locator('[data-cilq="QUA-03"] .pill.warn').textContent(), 'acima de 10 min', 'tempo máximo de 10 min por desafio (aviso)');
    await f.fill('[data-cilqt="QUA-02"]', 'abc'); await f.dispatchEvent('[data-cilqt="QUA-02"]', 'change');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), 'Desafio QUA-02: tempo gasto em minutos (0 a 600)');
    await f.fill('[data-cilqt="QUA-02"]', '8'); await f.dispatchEvent('[data-cilqt="QUA-02"]', 'change');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), '');
    await f.click('#cilConcluir'); await page.waitForTimeout(200);
    const e1 = await f.evaluate(() => { const e = Store.data.cil.execucoes[0]; return { st: e.status, dia: e.dia, turno: e.turno, q1: e.itens['QUA-01'], q2: e.itens['QUA-02'], q3: e.itens['QUA-03'], eq: e.equipe, tEq: e.tempoEquipeMin, r: cilResumo(e).desafios }; });
    assert.deepEqual([e1.st, e1.dia, e1.turno], ['concluida', '2026-12-02', 'T3']);
    assert.deepEqual(e1.q1, { v: 'ok', obs: '', valor: '', peca: '', tempo: '', verId: '9001', ver: e1.q1.ver, reg: { porId: '9001', por: e1.q1.ver, em: e1.q1.reg.em } }); assert.ok(e1.q1.ver && Date.parse(e1.q1.reg.em), 'CIL-TROCA: quem gravou o desafio aqui e quando');
    assert.deepEqual([e1.q2.v, e1.q2.obs, e1.q2.tempo], ['nok', 'Amostra-desafio de metal não rejeitada (teste)', '8']);
    assert.deepEqual([e1.q3.valor, e1.q3.tempo], ['-0,82 bar', '12']); assert.deepEqual(e1.r, { total: 4, aprovados: 3, reprovados: 1 });
    assert.deepEqual([e1.eq, e1.tEq], [3, 125], 'execução guarda a equipe e o tempo previsto com ela');
    console.log('ok desafios: Aprovado/Reprovado/NA, valor, peça-desafio em branco, tempo (aviso > 10 min), verificador pelo ID ≠ executor; reprovado pede observação, avisa parar a linha e abre anomalia/OS');

    // 2) exports e pendências: desafio reprovado sem OS
    let ex = await f.evaluate(() => { const e = calcExports(Store.data); return { v: e.exportsVersion, d: e.cil.desafios, p: e.pendencias.filter(p => /^cil/.test(p.tipo)).map(p => [p.sev, p.tipo]), n1: e.cil.niveis[0], parada: JSON.stringify(e).includes('"203 CIL"') }; });
    assert.equal(ex.v, 1); assert.deepEqual([ex.d.aprovados, ex.d.reprovados, ex.d.semOS.map(x => x.item)], [3, 1, ['QUA-02']]);
    assert.deepEqual(ex.p, [[2, 'cilVencido'], [2, 'cilVencido'], [2, 'cilDesafioReprovado']]);
    assert.deepEqual([ex.n1.tempoEquipeMin, ex.n1.janelaMin, ex.n1.janelaMax, ex.n1.vencido], [125, 120, 180, false]);
    // informar a OS da anomalia tira a pendência (reabrir não é preciso: a OS entra pela operação da execução)
    await f.evaluate(() => { const e = Store.data.cil.execucoes[0]; applyOp(Store.data, { k: 'cil', t: 'exec', it: { id: e.id, itens: { 'QUA-02': { ...e.itens['QUA-02'], os: 'OS-T-0200' } } } }); });
    assert.deepEqual(await f.evaluate(() => calcExports(Store.data).pendencias.filter(p => p.tipo === 'cilDesafioReprovado').length), 0);
    console.log('ok exports: desafios aprovados/reprovados e pendência sev 2 enquanto o reprovado não tem anomalia/OS');

    // 3) validades e autoclave pela tela
    await f.click('[data-cilsub="val"]'); await f.waitForSelector('#cilValForm');
    const novaVal = async (c, l, i, v) => { await f.fill('#cilVaComp', c); await f.fill('#cilVaLocal', l); await f.fill('#cilVaIni', i); await f.fill('#cilVaVal', v); await f.click('#cilValSalvar'); await page.waitForTimeout(120); };
    await novaVal('Seringa do Gel dosador', 'Gel dosador', '2026-11-25', '2026-12-01');
    await novaVal('Reservatório da lavagem de bicos', 'Sprays', '2026-12-01', '2026-12-04');
    await novaVal('Loom do EDTA coater', 'EDTA coater', '2026-12-01', '2026-12-31');
    await f.fill('#cilVaComp', 'x'); await f.click('#cilValSalvar');
    assert.equal(await f.evaluate(() => cilVals().length), 3, 'sem componente/validade não grava');
    const st = await f.evaluate(() => cilVals().map(v => [v.componente, cilValSt(v)[2]]));
    assert.deepEqual(st, [['Seringa do Gel dosador', 'Vencida'], ['Reservatório da lavagem de bicos', 'Vence em breve'], ['Loom do EDTA coater', 'No prazo']]);
    ex = await f.evaluate(() => { const e = calcExports(Store.data); return { v: e.cil.validades, p: e.pendencias.filter(p => p.tipo === 'cilValidadeVencida').map(p => [p.sev, p.txt]) }; });
    assert.deepEqual([ex.v.ativas, ex.v.vencidas, ex.v.vencendo], [3, 1, 1]);
    assert.deepEqual(ex.p, [[2, 'Limpeza e organização · validade vencida: Seringa do Gel dosador (Gel dosador) em 01/12/2026']]);
    // troca: a vencida é baixada e a nova entra (nada se apaga)
    const idSer = await f.evaluate(() => cilVals().find(v => v.componente === 'Seringa do Gel dosador').id);
    await f.click(`[data-cilvaltr="${idSer}"]`); await f.waitForSelector('#cilValTrocaCanc');
    assert.equal(await f.inputValue('#cilVaComp'), 'Seringa do Gel dosador');
    await f.fill('#cilVaVal', '2026-12-09'); await f.click('#cilValSalvar'); await page.waitForTimeout(150);
    const tr = await f.evaluate(id => { const L = cilVals(), a = L.find(v => v.id === id), n = L.find(v => v.componente === 'Seringa do Gel dosador' && v.id !== id); return { n: L.length, ant: [a.ativo, a.substituidaPor === n.id, !!a.baixadaEm, !!a.baixadaPorId], nova: [n.ativo, n.inicio, n.validade], venc: calcExports(Store.data).cil.validades.vencidas }; }, idSer);
    assert.deepEqual(tr, { n: 4, ant: [false, true, true, true], nova: [true, '2026-12-02', '2026-12-09'], venc: 0 });
    // autoclave
    await f.fill('#cilAuData', '2026-12-01'); await f.fill('#cilAuCiclo', 'C-0457'); await f.fill('#cilAuCarga', 'Bicos, reservatórios e mangueira da bomba do Silica coater');
    await f.selectOption('#cilAuInd', 'aprovado'); await f.fill('#cilAuVal', '2026-12-01'); await f.fill('#cilAuExec', '1001'); await f.click('#cilAutoSalvar'); await page.waitForTimeout(150);
    await f.fill('#cilAuCiclo', ''); await f.click('#cilAutoSalvar'); await page.waitForTimeout(100);
    const au = await f.evaluate(() => { const e = calcExports(Store.data); return { L: cilAutos().map(a => [a.ciclo, a.indicador, a.executorId, a.validade]), r: e.cil.autoclave, p: e.pendencias.filter(p => p.tipo === 'cilAutoclaveVencida').length }; });
    assert.deepEqual(au.L, [['C-0457', 'aprovado', '1001', '2026-12-01']], 'ciclo sem número não grava');
    assert.deepEqual([au.r.ciclos, au.r.vencida, au.r.ultimo.ciclo, au.p], [1, true, 'C-0457', 1], 'peças autoclavadas vencidas: pendência sev 2');
    // idempotência das operações val/auto
    const idem = await f.evaluate(() => { const D = completar(vazio()), a = { k: 'cil', t: 'val', it: { id: 'va-1', componente: 'X', validade: '2026-12-01', ativo: true } }, b = { k: 'cil', t: 'auto', it: { id: 'au-1', data: '2026-12-01', ciclo: '1', carga: 'c', indicador: 'aprovado', executorId: '1001' } }, c = { k: 'cil', t: 'val', it: { id: 'va-1', ativo: false } };
      for (const o of [a, b, c]) applyOp(D, o); const x = JSON.stringify(D.cil); for (const o of [a, b, c, c, b]) applyOp(D, o); return { igual: x === JSON.stringify(D.cil), v: D.cil.validades.length, at: D.cil.validades[0].ativo, comp: D.cil.validades[0].componente, val: validarBase(D) }; });
    assert.deepEqual(idem, { igual: true, v: 1, at: false, comp: 'X', val: [] });
    console.log('ok validades (vencida, vence em breve, troca baixa a anterior) e autoclave; operações val/auto idempotentes; pendências sev 2 no export');

    // 4) folhas A4, CSV e JSON
    const A4 = await f.evaluate(() => {
      const med = h => { const box = document.createElement('div'); box.innerHTML = h; document.body.appendChild(box); const P = [...box.querySelectorAll('.fm-pg')];
        const r = { n: P.length, rod: P.map(p => p.querySelector('.fm-rod span:last-child').textContent), cortado: P.some(p => { const c = p.querySelector('.fm-corpo'); return c.scrollHeight > c.clientHeight + 2; }), txt: box.textContent, qua: box.querySelectorAll('.cil-qua').length }; box.remove(); return r; };
      return { val: med(cilValFolhas()), exe: med(cilFolhas(Store.data.cil.execucoes[0])), branco: med(cilFolhas({ nivel: 1, itens: {}, cl: {} })) };
    });
    for (const k of ['val', 'exe', 'branco']) { assert.equal(A4[k].cortado, false, k + ' sem corte'); assert.deepEqual(A4[k].rod, A4[k].rod.map((_, i) => `Página ${i + 1} de ${A4[k].n}`)); }
    assert.ok(/Seringa do Gel dosador/.test(A4.val.txt) && /C-0457/.test(A4.val.txt) && /Baixada/.test(A4.val.txt), 'folha das validades e da autoclave');
    assert.equal(A4.exe.qua, 4); assert.ok(/Desafio reprovado: parar a linha/.test(A4.exe.txt) && /-0,82 bar/.test(A4.exe.txt) && /Reprovado/.test(A4.exe.txt));
    assert.equal(A4.branco.qua, 4, 'folha em branco com os campos do desafio para caneta');
    const [dv] = await Promise.all([page.waitForEvent('download'), f.click('#cilValCsv')]);
    const cv = fs.readFileSync(await dv.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n');
    assert.equal(cv.length, 1 + 4 + 1); assert.match(cv[0], /^Tipo;Código;Componente \/ ciclo/); assert.ok(cv.some(l => /^Autoclave;.*;C-0457;/.test(l)));
    const [dj] = await Promise.all([page.waitForEvent('download'), f.click('#cilValJson')]);
    const jv = JSON.parse(fs.readFileSync(await dj.path(), 'utf8'));
    assert.equal(jv.schema, 'vac-linha360-cil-validades'); assert.equal(jv.validades.length, 4); assert.equal(jv.autoclave.length, 1); assert.equal(jv.resumo.autoclave.vencida, true);
    await f.evaluate(() => { App.cil.sub = 'exec'; App.cil.e = clone(Store.data.cil.execucoes[0]); render(); }); await f.waitForSelector('#cilCsv');
    const [de] = await Promise.all([page.waitForEvent('download'), f.click('#cilCsv')]);
    const ce = fs.readFileSync(await de.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n');
    assert.match(ce[0], /;Equipamento;Pessoas;Peça-desafio;Tempo gasto no desafio \(min\);Verificador do desafio \(ID\);Verificador do desafio;Origem$/);
    const cel = l => [...l.matchAll(/(?:^|;)("(?:[^"]|"")*"|[^;]*)/g)].map(m => m[1].replace(/^"|"$/g, '').replace(/""/g, '"')), q2 = cel(ce.find(l => /;QUA-02;/.test(l)));
    assert.deepEqual([q2[4], q2[12], q2[19], q2[23], q2[24]], ['Desafio', 'Reprovado', 'OS-T-0200', '8', '9001'], 'CSV: desafio reprovado, OS, tempo e verificador (o GMP da execução)');
    assert.equal(ce.length, 1 + 42 + 3);
    const [dx] = await Promise.all([page.waitForEvent('download'), f.click('#cilJson')]);
    const jx = JSON.parse(fs.readFileSync(await dx.path(), 'utf8')), lido = await f.evaluate(t => { const r = cilLerJson(t); return r.e ? [r.e.itens['QUA-03'].valor, r.e.itens['QUA-01'].verId, r.e.equipe] : r; }, JSON.stringify(jx));
    assert.deepEqual(lido, ['-0,82 bar', '9001', 3], 'JSON da execução leva e lê os campos do desafio');
    await f.evaluate(() => { App.cil.e = null; render(); });
    console.log(`ok folhas A4 (execução com desafios, em branco e validades/autoclave, sem corte), CSV e JSON das validades e da execução`);

    // 5) permissão lançar
    const pm = await f.evaluate(() => { const orig = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'lancar';
      try { const n = [cilVals().length, cilAutos().length]; const r = [cilValGravar({ componente: 'Sem permissão', validade: '2026-12-30' }), cilAutoGravar({ data: '2026-12-02', ciclo: '9', carga: 'x', indicador: 'aprovado', executorId: '1001' })];
        const M = VAC_PODE_MAPA.linha.lancar; return { r, n: cilVals().length === n[0] && cilAutos().length === n[1], mapa: ['#cilValSalvar', '#cilAutoSalvar', '[data-cilvaltr]', '[data-cilvalbx]'].every(s => M.includes(s)) }; } finally { window.vacPodeAqui = orig; } });
    assert.deepEqual(pm, { r: [false, false], n: true, mapa: true });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok permissão lançar nas validades e na autoclave; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
