// Plataforma 3.2.7 (Linha 360° 3.2.0; semente v1.3 desde a 3.2.9) · CIL-01: itens novos no catálogo da Limpeza e organização em 3 níveis.
// Demonstração, dados fictícios (nada é gravado em pasta). O que este teste prova:
//  1. "+ Novo item" cria o item (categoria, atividade, como fazer, critério, responsável, tempo, nível mínimo, GMP) com o código
//     <CAT>-101, -102… e o selo "criado aqui"; a soma por nível passa a ser a do catálogo ativo (375/595/1130 só com a semente v1.3;
//     antes 125/240/420 com a semente de 41 itens);
//  2. a sequência nunca reaproveita número, também depois de desativar; nada colide com os 91 itens semeados;
//  3. a operação {k:'cil', t:'novo'} é idempotente (pela chave) e duas estações que criam ao mesmo tempo ficam com códigos
//     diferentes quando a fila é reaplicada sobre a base mais nova (edição pela chave acha o item certo);
//  4. edição e desativação ficam no histórico (de → para, quem pelo ID, quando); item nunca é apagado;
//  5. execução concluída guarda o catálogo avaliado: mudar ou desativar o item depois não muda itens nem previsto dela;
//  6. folha A4 (itens longos sem corte), CSV, JSON e exports levam os itens novos;
//  7. permissão "configurar" (sem ela nada grava); sem erro de JavaScript.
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
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });   /* só navega com a página pronta: no CI lento o ir('cil') antes disso era perdido */
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNovoItem');
    assert.deepEqual(await f.evaluate(() => [1, 2, 3].map(n => cilPrevisto(n))), [375, 595, 1130], 'semente sem itens novos: 375/595/1130');
    assert.equal(fonte.itens.length, 91);

    // 1) criar pela tela
    await f.click('#cilNovoItem'); await f.waitForSelector('#cilItemForm');
    await f.selectOption('#cilNfCat', 'LIM'); await f.fill('#cilNfO', 'Limpar a calha de saída do coater (descoberto na semana)');
    await f.fill('#cilNfComo', 'Retirar o pó acumulado da calha com pano seco da cor da área.'); await f.fill('#cilNfCrit', 'Calha sem pó visível.');
    await f.fill('#cilNfResp', 'Operador'); await f.fill('#cilNfMin', '7'); await f.selectOption('#cilNfNiv', '2'); await f.check('#cilNfGmp');
    await f.click('#cilItemSalvar'); await f.waitForSelector('#cilCat');
    const c1 = await f.evaluate(() => { const i = cilItens(null, true).find(x => x.id === 'LIM-101'), h = Store.data.cil.historico.slice(-1)[0];
      return { i: i && [i.cat, i.o, i.min, i.nivel, i.gmp, i.criado, i.ativo, i.resp], som: [1, 2, 3].map(n => cilPrevisto(n)), form: !!document.querySelector('#cilItemForm'),
        selo: !!document.querySelector('tr[data-cilit="LIM-101"] .cil-selo'), seloSemente: !!document.querySelector('tr[data-cilit="LIM-01"] .cil-selo'),
        h: [h.tipo, h.alvo, !!h.porId && h.porId === vacPessoa.eu().id, !!h.em, h.mudou.o[0], h.mudou.o[1], h.mudou.min[1]], ordem: cilItens().map(x => x.id).indexOf('LIM-101') === cilItens().map(x => x.id).indexOf('HER-01') + 1 }; });
    assert.deepEqual(c1.i, ['LIM', 'Limpar a calha de saída do coater (descoberto na semana)', 7, 2, true, true, true, 'Operador']);
    assert.deepEqual(c1.som, [375, 602, 1137], 'soma por nível = catálogo ativo (N2 e N3 ganham 7 min)');
    assert.deepEqual([c1.form, c1.selo, c1.seloSemente, c1.ordem], [false, true, false, true], 'selo só no item criado; item na sua categoria');
    assert.deepEqual(c1.h, ['novo', 'LIM-101', true, true, '', 'Limpar a calha de saída do coater (descoberto na semana)', 7], 'criação no histórico (quem pelo ID)');
    console.log('ok + Novo item: LIM-101 criado (N2, 7 min, GMP), selo "criado aqui", histórico; N1 375, N2 602, N3 1137 min somados');

    // validação: atividade vazia, tempo inválido, categoria inexistente não gravam
    const inval = await f.evaluate(() => { const n = cilItens(null, true).length, b = { cat: 'LIM', o: 'Item', como: '', crit: '', resp: '', min: 5, nivel: 1, gmp: false };
      const r = [cilCriarItem({ ...b, o: '' }), cilCriarItem({ ...b, min: -1 }), cilCriarItem({ ...b, min: 2.5 }), cilCriarItem({ ...b, nivel: 4 }), cilCriarItem({ ...b, cat: 'XYZ' })];
      return { r, n: cilItens(null, true).length === n }; });
    assert.deepEqual(inval, { r: [false, false, false, false, false], n: true });

    // 2) sequência sem reuso, também depois de desativar; nada colide com a semente
    const sq = await f.evaluate(() => { const b = { como: 'x', crit: 'y', resp: 'Operador', gmp: false };
      const k2 = cilCriarItem({ ...b, cat: 'LIM', o: 'Segundo item da semana', min: 4, nivel: 3 }), k3 = cilCriarItem({ ...b, cat: 'SEG', o: 'Conferir trava extra', min: 3, nivel: 1 });
      const id2 = cilItens(null, true).find(i => i.chave === k2).id, id3 = cilItens(null, true).find(i => i.chave === k3).id;
      const ed = cilEditarItem(id2, { ...cilItens(null, true).find(i => i.id === id2), ativo: false });
      const k4 = cilCriarItem({ ...b, cat: 'LIM', o: 'Terceiro item da semana', min: 2, nivel: 1 }), id4 = cilItens(null, true).find(i => i.chave === k4).id;
      const todos = cilItens(null, true), ids = todos.map(i => i.id), h = Store.data.cil.historico.find(x => x.alvo === id2 && x.tipo === 'item');
      return { id2, id3, id4, ed, unicos: new Set(ids).size === ids.length, n: todos.length, ativos: cilItens().length, seq: Store.data.cil.seq, ainda: !!todos.find(i => i.id === id2 && i.ativo === false),
        som: [1, 2, 3].map(n => cilPrevisto(n)), h: h && h.mudou.ativo }; });
    assert.deepEqual([sq.id2, sq.id3, sq.id4, sq.ed], ['LIM-102', 'SEG-101', 'LIM-103', 1], 'LIM-102 desativado não volta: o próximo é LIM-103');
    assert.ok(sq.unicos && sq.ainda, 'códigos únicos; desativado continua guardado');
    assert.deepEqual([sq.n, sq.ativos, sq.seq], [95, 94, { LIM: 103, SEG: 101 }]);
    assert.deepEqual(sq.h, [true, false], 'desativação no histórico (de → para)');
    assert.deepEqual(sq.som, [375 + 3 + 2, 602 + 3 + 2, 1137 + 3 + 2], 'desativado sai da soma; ativos entram');
    console.log('ok sequência sem reuso: LIM-102 desativado, próximo LIM-103; SEG-101; desativado fica guardado e sai da soma');

    // 3) idempotência e mesclagem entre duas estações
    const mg = await f.evaluate(() => {
      const mk = (chave, o) => ({ k: 'cil', t: 'novo', it: { chave, cat: 'INS', o, como: '', crit: '', resp: '', min: 5, nivel: 1, gmp: false, ativo: true, criado: true }, h: { id: 'h-' + chave, tipo: 'novo', mudou: { o: ['', o] } } });
      const D0 = completar(vazio()), A = clone(D0), B = clone(D0), opA = mk('ca', 'Item da estação A'), opB = mk('cb', 'Item da estação B');
      applyOp(A, clone(opA)); applyOp(B, clone(opB));
      const local = [A.cil.itens[0].id, B.cil.itens[0].id];
      // B edita o próprio item antes de gravar (código provisório INS-101), pela chave
      const edB = { k: 'cil', t: 'item', it: { id: B.cil.itens[0].id, chave: 'cb', min: 9 }, h: { id: 'h-edb', tipo: 'item', alvo: B.cil.itens[0].id, mudou: { min: [5, 9] } } };
      // gravação: A grava primeiro; a fila de B é reaplicada sobre a base que A gravou
      const D1 = clone(D0); applyOp(D1, clone(opA)); const D2 = clone(D1); for (const o of [opB, edB]) applyOp(D2, clone(o));
      const a = JSON.stringify(D2.cil); for (const o of [opA, opB, edB, opB, opA]) applyOp(D2, clone(o)); const b = JSON.stringify(D2.cil);
      const L = cilItens(D2, true).filter(i => i.criado).map(i => [i.id, i.o, i.min]);
      return { local, L, igual: a === b, hist: D2.cil.historico.map(h => [h.id, h.alvo]), val: validarBase(D2) };
    });
    assert.deepEqual(mg.local, ['INS-101', 'INS-101'], 'cada estação, sozinha, daria INS-101');
    assert.deepEqual(mg.L, [['INS-101', 'Item da estação A', 5], ['INS-102', 'Item da estação B', 9]], 'reaplicada sobre a base mais nova: INS-102 para B; a edição pela chave acha o item de B');
    assert.equal(mg.igual, true, 'reaplicar as operações não duplica nem muda nada');
    assert.deepEqual(mg.hist, [['h-ca', 'INS-101'], ['h-cb', 'INS-102'], ['h-edb', 'INS-102']]); assert.deepEqual(mg.val, []);
    console.log('ok operação {k:"cil",t:"novo"} idempotente pela chave; duas estações: INS-101 e INS-102 sem colisão; edição pela chave');

    // 4) execução concluída guarda o catálogo avaliado
    const ex = await f.evaluate(() => {
      const e = cilNova(3); e.inicio = '2026-12-02T23:10'; e.fim = '2026-12-03T05:40'; e.turno = 'T3'; e.dia = '2026-12-02'; e.executorId = '1001'; e.verificadorId = '9001';
      for (const i of cilDoNivel(cilItens(), 3)) e.itens[i.id] = { v: 'ok' }; App.cil.e = e; const ok = cilSalvar('concluida'); App.cil.e = null;
      const g = Store.data.cil.execucoes.find(x => x.id === e.id), antes = cilResumo(g), ids = g.catalogo.map(i => i.id);
      // depois: LIM-101 muda de tempo e é desativado; um item da semente muda de tempo; outro item é criado
      cilEditarItem('LIM-101', { ...cilItens(null, true).find(i => i.id === 'LIM-101'), min: 30, o: 'Nome novo', ativo: false });
      cilEditarItem('LIM-101', { ...cilItens(null, true).find(i => i.id === 'LIM-101'), ativo: true }); cilEditarItem('LIM-101', { ...cilItens(null, true).find(i => i.id === 'LIM-101'), ativo: false });
      applyOp(Store.data, { k: 'cil', t: 'item', it: { id: 'LIM-01', min: 99 } });
      cilCriarItem({ cat: 'REG', o: 'Item criado depois da execução', como: '', crit: '', resp: '', min: 11, nivel: 1, gmp: false });
      const g2 = Store.data.cil.execucoes.find(x => x.id === e.id), depois = cilResumo(g2), x = calcExports(Store.data).cil;
      applyOp(Store.data, { k: 'cil', t: 'item', it: { id: 'LIM-01', min: 10 } });
      return { ok, id: e.id, prevG: g.previstoMin, antes: [antes.total, antes.previsto, antes.ok], depois: [depois.total, depois.previsto, depois.ok], ids, l101: g2.catalogo.find(i => i.id === 'LIM-101'),
        tem101: ids.includes('LIM-101'), tem102: ids.includes('LIM-102'), cat: x.catalogo, prev3: x.niveis[2].previstoMin, atual3: cilPrevisto(3) };
    });
    assert.equal(ex.ok, true); assert.equal(ex.prevG, 1130 + 12, 'previsto gravado: 1130 + LIM-101 (7) + SEG-101 (3) + LIM-103 (2)');
    assert.deepEqual(ex.antes, [94, 1142, 94]); assert.deepEqual(ex.depois, ex.antes, 'mudar o catálogo depois não muda a execução concluída');
    assert.ok(ex.tem101 && !ex.tem102, 'catálogo avaliado: com LIM-101, sem LIM-102 (desativado antes)');
    assert.deepEqual(ex.l101, { id: 'LIM-101', cat: 'LIM', o: 'Limpar a calha de saída do coater (descoberto na semana)', como: 'Retirar o pó acumulado da calha com pano seco da cor da área.', crit: 'Calha sem pó visível.', resp: 'Operador', min: 7, nivel: 2, gmp: true, equip: 'GERAL', pessoas: 1, criado: true });
    assert.deepEqual(ex.cat, { ativos: 94, criados: 5, criadosAtivos: 3, desativados: 2 }); assert.equal(ex.prev3, 1130 + 3 + 2 + 11 + 99 - 10, 'exports: previsto atual = catálogo ativo');
    console.log(`ok execução concluída guarda o catálogo avaliado (94 itens, 1142 min); editar/desativar LIM-101 e mudar LIM-01 depois não muda nada nela`);

    // 5) folha A4 (com item longo), CSV e JSON
    const longo = await f.evaluate(() => cilCriarItem({ cat: 'GMP', o: 'Item longo '.repeat(18).trim(), como: 'Texto longo de como fazer, com muitos passos. '.repeat(13).slice(0, 600), crit: 'Critério longo de aceite. '.repeat(12).slice(0, 300), resp: 'Operador + Qualidade', min: 6, nivel: 1, gmp: true }));
    assert.ok(longo);
    const A4 = await f.evaluate(async id => {
      const box = document.createElement('div'); box.innerHTML = cilFolhas({ nivel: 3, itens: {}, cl: {} }); document.body.appendChild(box);
      const P = [...box.querySelectorAll('.fm-pg')], cods = [...box.querySelectorAll('.cil-fl li .cil-cod')].map(x => x.textContent);
      const cortado = P.some(p => { const c = p.querySelector('.fm-corpo'); return c.scrollHeight > c.clientHeight + 2; }), selo = box.querySelectorAll('.cil-fl .cil-novo').length;
      const pn = P.map(p => p.querySelector('.fm-rod span:last-child').textContent); box.remove();
      const pre = document.createElement('div'); pre.innerHTML = cilFolhas(Store.data.cil.execucoes.find(x => x.id === id)); document.body.appendChild(pre);
      const cp = [...pre.querySelectorAll('.cil-fl li .cil-cod')].map(x => x.textContent), cortP = [...pre.querySelectorAll('.fm-pg .fm-corpo')].some(c => c.scrollHeight > c.clientHeight + 2); pre.remove();
      return { n: P.length, cods, cortado, selo, pn, cp, cortP, esperado: cilItens().map(i => i.id) };
    }, ex.id);
    assert.deepEqual(A4.cods, A4.esperado, 'folha em branco N3 com todos os itens ativos, na ordem do catálogo'); assert.equal(A4.cods.length, 95);
    assert.ok(A4.cods.includes('GMP-101') && A4.cods.includes('REG-101') && !A4.cods.includes('LIM-101'));
    assert.equal(A4.cortado, false, 'item longo não corta a página'); assert.equal(A4.selo, 4, 'selo "criado aqui" nos 4 itens criados ativos');
    assert.deepEqual(A4.pn, A4.pn.map((_, i) => `Página ${i + 1} de ${A4.n}`));
    assert.equal(A4.cp.length, 94); assert.ok(A4.cp.includes('LIM-101') && !A4.cp.includes('GMP-101'), 'folha preenchida: itens avaliados, não o catálogo de hoje'); assert.equal(A4.cortP, false);
    await f.evaluate(id => { App.cil.e = clone(Store.data.cil.execucoes.find(x => x.id === id)); render(); }, ex.id); await f.waitForSelector('#cilCsv');
    assert.equal(await f.locator('[data-cili]').count(), 94); assert.equal(await f.locator('[data-cili="LIM-101"] .cil-selo').count(), 1);
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilCsv')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^\uFEFF/, '').split('\r\n');
    assert.equal(csv.length, 1 + 94 + 9, '94 itens avaliados + 9 parâmetros do Center Line do Nível 3'); assert.match(csv[0], /;Origem$/);
    assert.ok(csv.some(l => /;LIM-101;/.test(l) && /;criado aqui$/.test(l)) && csv.some(l => /;LIM-01;/.test(l) && /;semente$/.test(l)));
    const [dj] = await Promise.all([page.waitForEvent('download'), f.click('#cilJson')]);
    const js = JSON.parse(fs.readFileSync(await dj.path(), 'utf8')), lido = await f.evaluate(t => { const r = cilLerJson(t); return r.e ? { n: r.e.catalogo.length, p: r.e.previstoMin, l: r.e.catalogo.find(i => i.id === 'LIM-101').min, prev: cilResumo(r.e).previsto } : r; }, JSON.stringify(js));
    assert.ok(js.execucao.catalogo.some(i => i.id === 'LIM-101' && i.criado)); assert.deepEqual(lido, { n: 94, p: 1142, l: 7, prev: 1142 });
    assert.ok(await f.evaluate(() => !!cilLerJson(JSON.stringify({ schema: CIL_SCHEMA, execucao: { id: 'CIL-X-1', nivel: 1, dia: '2026-12-01', catalogo: [{ id: 'X', cat: 'NAO', nivel: 1 }] } })).erro), 'catálogo inválido no JSON é recusado');
    await f.evaluate(() => { App.cil.e = null; render(); });
    console.log(`ok folha A4 (N3 em ${A4.n} páginas, 95 itens, item longo sem corte, selo nos criados), CSV (coluna Origem) e JSON com o catálogo avaliado`);

    // 6) edição pela tela (formulário) e permissão configurar
    await f.evaluate(() => { document.querySelector('#cilCat').open = true; App.cil.catAberto = true; });
    await f.click('[data-cilited="SEG-101"]'); await f.waitForSelector('#cilItemForm');
    assert.equal(await f.isDisabled('#cilNfCat'), true, 'categoria (e o código) não muda na edição');
    await f.fill('#cilNfMin', '4'); await f.click('#cilItemSalvar');
    assert.deepEqual(await f.evaluate(() => { const h = Store.data.cil.historico.slice(-1)[0]; return [cilItens().find(i => i.id === 'SEG-101').min, h.alvo, h.mudou.min]; }), [4, 'SEG-101', [3, 4]]);
    const pm = await f.evaluate(() => { const M = VAC_PODE_MAPA.linha, orig = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar';
      try { const n = cilItens(null, true).length, h = Store.data.cil.historico.length; render();
        const r = [cilCriarItem({ cat: 'LIM', o: 'Sem permissão', como: '', crit: '', resp: '', min: 1, nivel: 1, gmp: false }), cilEditarItem('SEG-101', { ...cilItens().find(i => i.id === 'SEG-101'), min: 50 })];
        return { r, n: cilItens(null, true).length === n && Store.data.cil.historico.length === h, botao: !!document.querySelector('#cilNovoItem'), editar: document.querySelectorAll('[data-cilited]').length,
          mapa: ['#cilNovoItem', '#cilItemSalvar', '[data-cilited]'].every(s => M.configurar.includes(s)) };
      } finally { window.vacPodeAqui = orig; render(); } });
    assert.deepEqual(pm, { r: [false, false], n: true, botao: false, editar: 0, mapa: true });
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok edição pela tela (categoria fixa, histórico de → para) e permissão configurar (sem ela, nada grava nem aparece); sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
