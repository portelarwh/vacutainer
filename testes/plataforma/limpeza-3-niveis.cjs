// Plataforma 3.2.6 (Linha 360° 3.1.0) · CIL-01: Limpeza e organização em 3 níveis (TPM/CIL + GMP), aba "cil" da Linha 360°.
// Demonstração, dados fictícios (nada é gravado em pasta). O que este teste prova:
//  1. o catálogo semeado de docs/checklist-3-niveis/itens.json é cumulativo; com a semente v1.3 (plataforma 3.2.9) soma 375 / 595 / 1130 min
//     de durações (42 / 65 / 91 atividades; antes 125/240/420 com 41 itens: a semente nova traz as atividades do chão de fábrica e da foto);
//  2. a operação {k:'cil'} é idempotente (reaplicada sobre a base, não duplica nem muda o resultado; itens da execução mesclam por item);
//  3. a execução do 3º turno que passa da meia-noite fica na data de INÍCIO do turno (turnos do cadastro, vacTurnosEm);
//  4. concluir exige todos os itens avaliados, observação no NOK, início/fim, executor e verificador GMP pelo ID e verificador ≠ executor;
//  5. Center Line fora da faixa só com mín./máx. numéricos; edição do catálogo registrada (de → para, quem e quando; a auditoria da base registra cada operação ao gravar);
//  6. exports aditivos (resumo por nível, pendência sev 2 com o gatilho vencido; sem o bloco "cil" nada muda) e a folha A4
//     (em branco e preenchida, cabeçalho e "Página x de N" em todas, impressão pelo mecanismo dos Formulários); JSON e CSV;
//  7. tela: escolher o nível, OK/NOK/NA, NOK com o atalho de OS em Equipamentos; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const fonte = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../docs/checklist-3-niveis/itens.json'), 'utf8'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    assert.ok(await f.evaluate(() => ABAS.some(a => a[0] === 'cil')), 'aba Limpeza e organização publicada');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova');

    // 1) catálogo semeado, cumulativo
    const cat = await f.evaluate(() => ({ som: [1, 2, 3].map(n => cilPrevisto(n)), n: [1, 2, 3].map(n => cilDoNivel(cilItens(), n).length), ids: cilItens().map(i => i.id), cl: cilCL().map(c => [c.id, c.nominal, c.min, c.max]), base: 'cil' in Store.data }));
    assert.deepEqual(cat.som, [375, 595, 1130]); assert.deepEqual(cat.n, [42, 65, 91]);
    const ord = Object.fromEntries(fonte.categorias.map(c => [c.id, c.ordem]));
    assert.deepEqual(cat.ids, fonte.itens.map((i, k) => [i, k]).sort((a, b) => ord[a[0].cat] - ord[b[0].cat] || a[1] - b[1]).map(x => x[0].id), 'mesmos itens do itens.json, por categoria e na ordem do arquivo');
    assert.ok(cat.cl.length === 9 && cat.cl.every(c => c[1] === '' && c[2] === '' && c[3] === ''), 'Center Line sem faixa inventada');
    assert.equal(cat.base, false, 'abrir a aba não cria o bloco "cil" na base');
    const ex0 = await f.evaluate(() => { const e = calcExports(Store.data); return { cil: 'cil' in e, p: e.pendencias.filter(p => p.tipo === 'cilVencido').length }; });
    assert.deepEqual(ex0, { cil: false, p: 0 }, 'sem o bloco, exports e pendências não mudam');
    console.log('ok catálogo cumulativo (semente v1.3): N1 375 min somados (42 atividades), N2 595 (65), N3 1130 (91); Center Line em branco; base intacta até a 1ª operação');

    // 2) idempotência da operação
    const id = await f.evaluate(() => {
      const D = completar(vazio()), op = { k: 'cil', t: 'exec', it: { id: 'CIL-T-1', nivel: 1, dia: '2026-12-01', itens: { 'SEG-01': { v: 'ok' } } } };
      const op2 = { k: 'cil', t: 'exec', it: { id: 'CIL-T-1', itens: { 'SEG-02': { v: 'nok', obs: 'x' } } } }, op3 = { k: 'cil', t: 'item', it: { id: 'LIM-01', min: 12 }, h: { id: 'ch-1', alvo: 'LIM-01', mudou: { min: [10, 12] } } };
      for (const o of [op, op2, op3]) applyOp(D, o); const a = JSON.stringify(D.cil);
      for (const o of [op, op2, op3, op3, op2]) applyOp(D, o); const b = JSON.stringify(D.cil);
      return { igual: a === b, n: D.cil.execucoes.length, itens: Object.keys(D.cil.execucoes[0].itens).sort(), hist: D.cil.historico.length, min: cilItens(D).find(i => i.id === 'LIM-01').min, sv: D.schemaVersion, val: validarBase(D) };
    });
    assert.deepEqual(id, { igual: true, n: 1, itens: ['SEG-01', 'SEG-02'], hist: 1, min: 12, sv: 1, val: [] });
    console.log('ok operação {k:"cil"} idempotente: reaplicada não duplica; itens da execução mesclam por item; schemaVersion continua 1');

    // 3) 3º turno atrelado à data de início
    const tu = await f.evaluate(() => ({ t3: turnoEm('2026-12-03T02:30'), t3b: turnoEm('2026-12-02T23:30'), t1: turnoEm('2026-12-03T07:00'), dia: cilDiaDoTurno('2026-12-03T02:30', 'T3'), fora: cilDiaDoTurno('2026-12-03T07:00', 'T3') }));
    assert.deepEqual(tu, { t3: { dia: '2026-12-02', turno: 'T3' }, t3b: { dia: '2026-12-02', turno: 'T3' }, t1: { dia: '2026-12-03', turno: 'T1' }, dia: '2026-12-02', fora: '2026-12-03' });
    console.log('ok 3º turno que passa da meia-noite: 02:30 de 03/12 pertence ao dia 02/12 (início do turno)');

    // 4) tela: nova execução do Nível 1, validações
    await f.click('[data-cilniv="1"]'); await f.click('#cilNova'); await f.waitForSelector('#cilItens');
    assert.equal(await f.locator('[data-cili]').count(), 42);
    await f.fill('#cilIni', '2026-12-03T02:30'); await f.dispatchEvent('#cilIni', 'change');
    assert.deepEqual(await f.evaluate(() => [App.cil.e.dia, App.cil.e.turno]), ['2026-12-02', 'T3'], 'início às 02:30 → 3º turno de 02/12');
    await f.click('#cilConcluir'); assert.equal(await f.evaluate(() => App.cil.e && App.cil.e.status), 'aberta', 'sem avaliar não conclui');
    const ids = await f.evaluate(() => cilDoNivel(cilItens(), 1).map(i => i.id));
    for (const [k, i] of ids.entries()) await f.click(`[data-cilav="${i}"][data-v="${k === 3 ? 'nok' : k === 5 ? 'na' : 'ok'}"]`);
    const href = await f.getAttribute(`[data-cilnovaos="${ids[3]}"]`, 'href');
    let hd = href; for (let k = 0; k < 4; k++) hd = decodeURIComponent(hd);
    assert.match(hd, /novaOS=.*"tipo":"anomalia"/, 'NOK abre a OS de anomalia em Equipamentos (#novaOS)');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), `Item NOK precisa da observação (anomalia encontrada): ${ids[3]}`);
    await f.fill(`[data-cilobs="${ids[3]}"]`, 'Intertravamento da porta 2 não responde (teste)'); await f.fill(`[data-cilos="${ids[3]}"]`, 'OS-T-0100');
    await f.fill('#cilFim', '2026-12-03T04:40'); await f.dispatchEvent('#cilFim', 'change');
    await f.fill('#cilExec', '1001'); await f.dispatchEvent('#cilExec', 'change'); await f.fill('#cilVer', '1001'); await f.dispatchEvent('#cilVer', 'change');
    await f.click('#cilConcluir'); assert.equal(await f.evaluate(() => App.cil.e && App.cil.e.status), 'aberta', 'verificador igual ao executor não conclui');
    assert.equal(await f.evaluate(() => cilValidar(App.cil.e)), 'O verificador GMP precisa ser outra pessoa (não o executor)');
    await f.fill('#cilVer', 'Nome que não existe (teste)'); await f.dispatchEvent('#cilVer', 'change');
    assert.deepEqual(await f.evaluate(() => [App.cil.e.verificadorId, cilValidar(App.cil.e)]), ['', 'Verificador GMP: escolha a pessoa pelo ID do cadastro'], 'nome não cadastrado fica sem ID (contrato 8)');
    await f.fill('#cilVer', '9001'); await f.dispatchEvent('#cilVer', 'change');
    console.log('ok concluir exige itens avaliados, observação no NOK, executor e verificador pelo ID e verificador diferente do executor');

    // 5) Center Line: fora da faixa só com mín./máx. numéricos
    await f.fill('[data-cilv="CLP-01"]', '7,9');
    assert.equal(await f.locator('[data-cilst="CLP-01"]').textContent(), 'sem faixa');
    const cf = await f.evaluate(() => [cilFora({ min: '5', max: '7' }, '7,9'), cilFora({ min: '5', max: '7' }, '6'), cilFora({ min: '', max: '7' }, '9'), cilFora({ min: 'a', max: '7' }, '9')]);
    assert.deepEqual(cf, [true, false, false, false]);
    // catálogo: faixa preenchida pela Manutenção e tempo editado, auditados
    const salvo = await f.evaluate(() => cilSalvar()); assert.equal(salvo, true);
    await f.click('#cilVolta'); await f.waitForSelector('#cilCat'); await f.evaluate(() => { document.querySelector('#cilCat').open = true; });
    await f.fill('tr[data-cilcl="CLP-01"] [data-c=min]', '5,5'); await f.fill('tr[data-cilcl="CLP-01"] [data-c=max]', '7'); await f.fill('tr[data-cilcl="CLP-01"] [data-c=nominal]', '6,2');
    await f.fill('tr[data-cilit="LIM-02"] [data-c=min]', '12'); await f.click('#cilCatSalvar');
    const au = await f.evaluate(() => ({ h: Store.data.cil.historico.map(h => [h.alvo, Object.keys(h.mudou).sort().join(',')]), min: cilItens().find(i => i.id === 'LIM-02').min, prev: cilPrevisto(1)}));
    assert.deepEqual(au.h, [['LIM-02', 'min'], ['CLP-01', 'max,min,nominal']]); assert.equal(au.min, 12); assert.equal(au.prev, 375 + 12 - (fonte.itens.find(i => i.id === 'LIM-02').min));
    await f.fill('tr[data-cilit="LIM-02"] [data-c=min]', String(fonte.itens.find(i => i.id === 'LIM-02').min)); await f.click('#cilCatSalvar');
    assert.equal(await f.evaluate(() => cilPrevisto(1)), 375, 'tempo voltou ao do itens.json');
    await f.click('[data-cilab]'); await f.waitForSelector('#cilItens');
    await f.fill('[data-cilv="CLP-01"]', '7,9');
    assert.equal(await f.locator('[data-cilst="CLP-01"]').textContent(), 'fora da faixa');
    await f.fill('[data-cilv="CLP-02"]', '300');
    await f.click('#cilConcluir'); await page.waitForTimeout(200);
    const e1 = await f.evaluate(() => { const e = Store.data.cil.execucoes[0]; return { st: e.status, dia: e.dia, turno: e.turno, ex: e.executorId, ver: e.verificadorId, ok: Object.values(e.itens).filter(x => x.v === 'ok').length, nok: e.itens[cilDoNivel(cilItens(), 1)[3].id], fora: e.cl['CLP-01'], real: cilReal(e), aberto: !!App.cil.e }; });
    assert.deepEqual(e1, { st: 'concluida', dia: '2026-12-02', turno: 'T3', ex: '1001', ver: '9001', ok: 40, nok: { v: 'nok', obs: 'Intertravamento da porta 2 não responde (teste)', os: 'OS-T-0100' }, fora: { valor: '7,9', nominal: '6,2', min: '5,5', max: '7', un: 'bar', fora: true }, real: 130, aberto: false });
    console.log('ok Center Line fora da faixa (7,9 bar com 5,5–7); catálogo e faixas editados com histórico de → para; execução do 3º turno concluída em 02/12');

    // 6) exports e pendências
    const ex = await f.evaluate(() => { const e = calcExports(Store.data); return { v: e.exportsVersion, cil: e.cil, p: e.pendencias.filter(p => p.tipo === 'cilVencido').map(p => [p.sev, p.nivel]) }; });
    assert.equal(ex.v, 1, 'exportsVersion compatível');
    assert.deepEqual(ex.cil.niveis.map(n => [n.nivel, n.ultima && n.ultima.dia, n.tempoRealMin, n.pctOk, n.nok, n.clFora, n.vencido]), [[1, '2026-12-02', 130, 97.6, 1, 1, false], [2, null, null, null, null, null, true], [3, null, null, null, null, null, true]]);
    assert.equal(ex.cil.codigoParada, '203 CIL'); assert.deepEqual(ex.p, [[2, 2], [2, 3]], 'sev 2 para N2 e N3 sem execução');
    const venc = await f.evaluate(() => { const D = clone(Store.data); D.cil.execucoes[0].dia = '2026-11-29'; return calcExports(D).pendencias.filter(p => p.tipo === 'cilVencido').map(p => p.nivel); });
    assert.deepEqual(venc, [1, 2, 3], 'N1 vencido sem execução hoje nem ontem');
    console.log('ok exports: resumo por nível (última, tempo real, % OK, NOK) e pendência sev 2 com o gatilho vencido; exportsVersion 1');

    // 7) folha A4: em branco e preenchida; impressão pelo mecanismo dos Formulários
    const A4 = await f.evaluate(async () => {
      const box = document.createElement('div'); box.innerHTML = cilFolhas({ nivel: 3, itens: {}, cl: {} }); document.body.appendChild(box);
      const P = [...box.querySelectorAll('.fm-pg')], r = P[0].getBoundingClientRect(), mm = [Math.round(r.width / 96 * 25.4), Math.round(r.height / 96 * 25.4)];
      const cab = P.every(p => p.querySelector('.fm-tt .fm-cod') && /Limpeza e organização · Nível 3/.test(p.querySelector('.fm-tt h1').textContent));
      const pn = P.map(p => p.querySelector('.fm-pn').textContent), rod = P.map(p => p.querySelector('.fm-rod span:last-child').textContent), itens = box.querySelectorAll('.cil-fl li').length;
      const cortado = P.some(p => { const c = p.querySelector('.fm-corpo'); return c.scrollHeight > c.clientHeight + 2; }), marcadas = box.querySelectorAll('.fm-av.on').length; box.remove();
      const pre = document.createElement('div'); pre.innerHTML = cilFolhas(Store.data.cil.execucoes[0]); document.body.appendChild(pre);
      const R = { ok: pre.querySelectorAll('.cil-fl .fm-av.on.ok').length, nok: pre.querySelectorAll('.cil-fl .fm-av.on.nc').length, fora: pre.querySelectorAll('.cil-clt tr.fora').length, lib: pre.querySelectorAll('.fm-cks .fm-av.on.ok').length, dados: pre.querySelector('.fm-dados').textContent }; pre.remove();
      let n = -1, cls = false; window.print = () => { n = document.querySelectorAll('#fmPrint .fm-pg').length; cls = document.body.classList.contains('fm-imprimindo'); };
      cilImprimir({ nivel: 1, itens: {}, cl: {} }); await new Promise(r => setTimeout(r, 400));
      return { n: P.length, mm, cab, pn, rod, itens, cortado, marcadas, R, imp: { n, cls } };
    });
    assert.ok(A4.n >= 3, 'nível 3 em várias páginas: ' + A4.n); assert.deepEqual(A4.mm, [210, 297]); assert.ok(A4.cab, 'cabeçalho repetido em todas');
    assert.deepEqual(A4.pn, A4.pn.map((_, i) => `Página ${i + 1} / ${A4.n}`)); assert.deepEqual(A4.rod, A4.rod.map((_, i) => `Página ${i + 1} de ${A4.n}`));
    assert.equal(A4.itens, 91); assert.equal(A4.cortado, false, 'nenhum corpo de página transborda'); assert.equal(A4.marcadas, 0, 'em branco: nada marcado');
    assert.deepEqual([A4.R.ok, A4.R.nok, A4.R.fora, A4.R.lib], [40, 1, 1, 1]); assert.match(A4.R.dados, /02\/12\/2026/);
    assert.ok(A4.imp.n >= 1 && A4.imp.cls, 'Imprimir / PDF leva só as folhas');
    console.log(`ok folha A4 (210 × 297 mm): em branco (N3, ${A4.n} páginas, 91 itens) e preenchida; cabeçalho e "Página x de N" em todas; impressão pelo mecanismo dos Formulários`);

    // 8) JSON (salvar e abrir) e CSV
    const js = await f.evaluate(() => { const e = Store.data.cil.execucoes[0], txt = JSON.stringify({ schema: CIL_SCHEMA, versao: 1, execucao: e });
      const r = cilLerJson(txt), ruim = [cilLerJson('{'), cilLerJson('{"schema":"x"}'), cilLerJson(JSON.stringify({ schema: CIL_SCHEMA, execucao: { ...e, nivel: 4 } })), cilLerJson(JSON.stringify({ schema: CIL_SCHEMA, execucao: { ...e, itens: { a: { v: 'talvez' } } } }))].map(x => !!x.erro);
      return { id: r.e && r.e.id, dia: r.e && r.e.dia, n: r.e && Object.keys(r.e.itens).length, ruim }; });
    assert.deepEqual(js, { id: await f.evaluate(() => Store.data.cil.execucoes[0].id), dia: '2026-12-02', n: 42, ruim: [true, true, true, true] });
    await f.click('[data-cilab]'); await f.waitForSelector('#cilCsv');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilCsv')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n');
    assert.equal(csv.length, 1 + 42 + 3, '42 itens + 3 parâmetros do Center Line do Nível 1'); assert.match(csv[0], /^Execução;Nível;Data \(início do turno\)/);
    const [dj] = await Promise.all([page.waitForEvent('download'), f.click('#cilJson')]);
    assert.equal(JSON.parse(fs.readFileSync(await dj.path(), 'utf8')).schema, 'vac-linha360-cil-execucao');
    console.log('ok JSON da execução (salvar e abrir, com validação) e CSV');

    // 9) permissões: sem lançar, nada grava
    const pm = await f.evaluate(() => { const M = VAC_PODE_MAPA.linha, orig = window.vacPodeAqui; window.vacPodeAqui = () => false;
      try { const n = Store.data.cil.execucoes.length; App.cil.e = cilNova(2); const r = [cilSalvar(), cilSalvarCatalogo()]; return { mapa: ['#cilNova', '#cilConcluir', '[data-cilav]'].every(s => M.lancar.includes(s)) && M.configurar.includes('#cilCatSalvar') && M.fechar.includes('#cilReabrir'), r, n: Store.data.cil.execucoes.length === n }; }
      finally { window.vacPodeAqui = orig; App.cil.e = null; render(); } });
    assert.deepEqual(pm, { mapa: true, r: [false, false], n: true });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok permissões (lançar, fechar, configurar) e sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
