// Plataforma 3.2.94 · MAPA-02 (Entrega 3): conta do Linha 360° para a camada Atendimentos (sem tela). Agrupamento por proximidade, contagem OS × Itens marcados,
// filtro de tipo, período, "sem dados" ≠ zero e cor validada da marca. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#cv'); await page.waitForTimeout(800);
    const Z = { emergencia: 0, corretiva: 0, preventiva: 0, melhoria: 0 };
    const it = (id, o) => ({ id, dia: '2026-11-09', origem: 'os', tipo: 'emergencia', local: { x: 30, y: 40, ponto: 'p1' }, equipamento: 'EQ01', itens: { ...Z }, min: 10, ...o });
    const LISTA = [
      it('a', { itens: { ...Z, emergencia: 2, melhoria: 1 } }),                       // local A
      it('b', { tipo: 'corretiva', local: { x: 32, y: 41, ponto: 'p1' } }),           // a 2% de A: mesma bolha
      it('c', { tipo: 'melhoria', local: { x: 70, y: 70, ponto: 'p9' }, itens: { ...Z, melhoria: 4 } }),
      it('d', { origem: 'rotina', tipo: 'preventiva', local: { x: 70.5, y: 70.5, ponto: 'p9' } }),   // perto de C; rotina não tem itens
      it('e', { local: null }),                                                       // sem local
      it('f', { dia: '2026-10-01' })                                                  // fora do período
    ];
    const set = (ex) => f.evaluate(x => { Ext.equip = x; App.f.per = '7'; App.at = { tipos: { emergencia: true, corretiva: true, preventiva: true, melhoria: true }, modo: 'os', sel: null }; }, ex);

    // C1 · sem dado ≠ zero
    await set(null); assert.equal(await f.evaluate(() => AtMapa.dados()), null, 'Equipamentos não lido: null');
    await set({ os: [] }); assert.equal(await f.evaluate(() => AtMapa.dados()), null, 'export antigo sem o campo: null');
    await set({ atendimentosMapa: [] }); assert.deepEqual(await f.evaluate(() => { const d = AtMapa.dados(); return { n: d.itens.length, sem: d.semLocal, total: d.total }; }), { n: 0, sem: 0, total: 0 }, 'zero real é diferente de sem dados');
    ok('C1 sem export ou sem o campo = sem dados (null); lista vazia = zero de verdade');

    // C2 · período e sem local
    await set({ atendimentosMapa: LISTA });
    const d = await f.evaluate(() => { const x = AtMapa.dados(); return { ids: x.itens.map(i => i.id), sem: x.semLocal, total: x.total }; });
    assert.deepEqual(d.ids, ['a', 'b', 'c', 'd', 'e']); assert.equal(d.sem, 1); assert.equal(d.total, 5);
    ok('C2 período filtra (f fora); item sem local conta em "sem local" e no total');

    // C3 · agrupamento e contagem
    const bo = await f.evaluate(() => AtMapa.bolhas(AtMapa.dados().itens, 'os').map(b => ({ n: b.n, ponto: b.ponto, ids: b.lista.map(i => i.id), por: b.porTipo, dom: b.dom })));
    assert.equal(bo.length, 2, 'a+b juntos; c+d juntos'); assert.deepEqual(bo.map(b => b.n), [2, 2]);
    const ab = bo.find(b => b.ids.includes('a')); assert.deepEqual(ab.ids.sort(), ['a', 'b']); assert.deepEqual(ab.por, { emergencia: 1, corretiva: 1, preventiva: 0, melhoria: 0 });
    const bi = await f.evaluate(() => AtMapa.bolhas(AtMapa.dados().itens, 'itens').map(b => ({ n: b.n, ids: b.lista.map(i => i.id).sort(), por: b.porTipo })));
    const abi = bi.find(b => b.ids.includes('a')); assert.equal(abi.n, 3, 'a: 2 emergência + 1 melhoria'); assert.deepEqual(abi.por, { emergencia: 2, corretiva: 0, preventiva: 0, melhoria: 1 });
    assert.equal(bi.length, 2); assert.equal(bi.find(b => b.ids.includes('c')).n, 4, 'rotina d soma 0 itens'); assert.ok(!bi.some(b => b.n === 0));
    const longe = await f.evaluate(() => AtMapa.bolhas([{ id: 'p', tipo: 'corretiva', local: { x: 10, y: 10 }, itens: { corretiva: 1 } }, { id: 'q', tipo: 'corretiva', local: { x: 30, y: 10 }, itens: { corretiva: 1 } }], 'os').length);
    assert.equal(longe, 2, 'a 20% de distância: bolhas separadas');
    ok('C3 próximos viram uma bolha; contar OS = 1 por atendimento; Itens marcados = soma das marcas (rotina soma 0 e não vira bolha vazia)');

    // C4 · chips de tipo
    await f.evaluate(() => { App.at.tipos.emergencia = false; });
    const sem = await f.evaluate(() => { const x = AtMapa.dados(); return { ids: x.itens.map(i => i.id), b: AtMapa.bolhas(x.itens, 'os').map(b => b.n) }; });
    assert.deepEqual(sem.ids, ['b', 'c', 'd']); assert.deepEqual(sem.b.sort(), [1, 2]);   // a e e (emergência) saem; e era o sem-local
    ok('C4 chip de tipo desligado tira o tipo da conta e da bolha');

    // C5 · tamanho e cor
    const t = await f.evaluate(() => ({ r1: AtMapa.raio(1), r4: AtMapa.raio(4), r100: AtMapa.raio(100), r9999: AtMapa.raio(9999), c: ['emergencia', 'corretiva', 'preventiva', 'melhoria'].map(AtMapa.cor) }));
    assert.ok(t.r1 >= 14 && t.r1 < t.r4 && t.r4 < t.r100 && t.r100 <= 46 && t.r9999 === 46, JSON.stringify(t)); assert.deepEqual(t.c, ['#c93c3c', '#d9822b', '#2f6fd6', '#2f9e6e']);
    ok('C5 raio cresce com a raiz da contagem, mínimo 14 e teto 46; cores = paleta do app');

    // C6 · cor da marca validada ao desenhar (pendência da Entrega 1)
    const sv = await f.evaluate(() => [vacMarcas.svg({ marcas: [{ id: 'a', t: 'seta', tp: 'corretiva', c: 'red" onload="x', x1: 1, y1: 1, x2: 5, y2: 5 }] }, 1), vacMarcas.svg({ marcas: [{ id: 'b', t: 'seta', tp: 'melhoria', c: '#2f6fd6', x1: 1, y1: 1, x2: 5, y2: 5 }] }, 1)]);
    const s0 = typeof sv[0] === 'string' ? sv[0] : JSON.stringify(sv[0]), s1 = typeof sv[1] === 'string' ? sv[1] : JSON.stringify(sv[1]);
    assert.ok(!/onload/.test(s0), 'cor maliciosa não entra'); assert.ok(/#d9822b/i.test(s0), 'cai na cor do tipo'); assert.ok(/#2f6fd6/i.test(s1), 'cor válida mantida');
    ok('C6 cor da marca fora do formato #hex cai na cor do tipo');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
