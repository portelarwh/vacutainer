// Árvore de equipamentos · Entrega 2 (22/12/2026): um vínculo só por equipamento (pontos[].equipamentos), sugestões gravadas num clique,
// export com posição e nível, e pendência de equipamento sem local. Demonstração: dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha');
    // Cadastro e base fictícios: nenhum ponto gravado; EQ31 sugerido pelo pontoLinha360, EQ32 filho dele, EQ33 solto.
    await f.evaluate(() => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      c.equipamentos = c.equipamentos.filter(e => !['EQ31', 'EQ32', 'EQ33'].includes(e.codigo)).concat(
        { codigo: 'EQ31', nome: 'Fictício trinta e um', tipo: 'equipamento', ativo: true, pontoLinha360: '5' },
        { codigo: 'EQ32', nome: 'Fictício filho', tipo: 'equipamento', ativo: true, pai: 'EQ31' },
        { codigo: 'EQ33', nome: 'Fictício solto', tipo: 'equipamento', ativo: true });
      vacDemo.salvar('cad', c);
      for (const p of Store.data.pontos) delete p.equipamentos;
      ir('config');
    });

    // A · sugestão não é vínculo
    const a = await f.evaluate(() => ({ sug: eqDoPonto(P('5')), ponto: pontoDoEq('EQ31'), exp: calcExports(Store.data).pontos.find(p => p.id === '5') }));
    assert.equal(a.sug.sugerido, true); assert.ok(a.sug.lista.includes('EQ31')); assert.equal(a.ponto, null);
    assert.equal(a.exp.sugerido, true); assert.ok(a.exp.equipamentos.includes('EQ31'));
    ok('A sugestão pelo pontoLinha360 aparece como "sugerido" e não conta como vínculo');

    // B · gravar os sugeridos num clique
    assert.match(await f.locator('#cfGravarSug').innerText(), /Gravar vínculos sugeridos \([1-9]\d*\)/);
    await f.click('#cfGravarSug');
    const b = await f.evaluate(() => {
      const cods = Store.data.pontos.flatMap(p => p.equipamentos || []);
      return { ponto: pontoDoEq('EQ31'), lista: Store.data.pontos.find(p => p.id === '5').equipamentos, dup: cods.length - new Set(cods).size };
    });
    assert.equal(b.ponto, '5'); assert.ok(b.lista.includes('EQ31')); assert.equal(b.dup, 0);
    assert.equal(await f.locator('#cfGravarSug').count(), 0, 'o botão some');
    ok('B "Gravar vínculos sugeridos" grava uma vez, sem repetir código, e o botão some');

    // C · um ponto por equipamento (função e tabela)
    const onde = cod => f.evaluate(c => pontos().filter(p => eqDoPonto(p).lista.includes(c)).map(p => p.id), cod);
    await f.evaluate(() => vincularEq('EQ01', '9'));
    assert.deepEqual(await onde('EQ01'), ['9']);
    await f.evaluate(() => vincularEq('EQ01', '7'));
    assert.deepEqual(await onde('EQ01'), ['7']);
    const toasts = () => f.locator('#toasts .toast').allInnerTexts();
    assert.ok((await toasts()).some(t => t.includes('EQ01 saiu do Ponto 9 e foi para o Ponto 7.')), 'aviso da mudança: ' + (await toasts()).join(' | '));
    await f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
    await f.locator('tr[data-pt="9"] summary').click();
    await f.check('tr[data-pt="9"] [data-eq][value=EQ01]');
    await f.click('[data-ptgravar]');
    assert.deepEqual(await onde('EQ01'), ['9']);
    assert.ok((await toasts()).some(t => t.includes('EQ01 saiu do Ponto 7 e foi para o Ponto 9.')), 'aviso pela tabela: ' + (await toasts()).join(' | '));
    await f.locator('tr[data-pt="9"] summary').click();
    await f.uncheck('tr[data-pt="9"] [data-eq][value=EQ01]');
    await f.click('[data-ptgravar]');
    assert.equal(await f.evaluate(() => pontoDoEq('EQ01')), null, 'desmarcar na tabela desvincula');
    await f.evaluate(() => vincularEq('EQ01', '9'));
    await f.evaluate(() => desvincularEq('EQ01', '7'));
    assert.equal(await f.evaluate(() => pontoDoEq('EQ01')), '9', 'desvincular de outro ponto não mexe');
    await f.evaluate(() => desvincularEq('EQ01', '9'));
    assert.equal(await f.evaluate(() => pontoDoEq('EQ01')), null);
    ok('C vincular a outro ponto move e avisa, pela função e pela tabela; desvincular só do ponto indicado');

    // C2 · vincular num ponto só sugerido mantém as sugestões dele
    const c2 = await f.evaluate(async () => {
      for (const p of Store.data.pontos) delete p.equipamentos;
      render(); await vincularEq('EQ33', '5');
      return Store.data.pontos.find(p => p.id === '5').equipamentos;
    });
    assert.ok(c2.includes('EQ31') && c2.includes('EQ33'), JSON.stringify(c2));
    ok('C2 vincular num ponto com sugestões não perde as sugestões dele');

    // D · export aditivo
    const d = await f.evaluate(() => { Store.data.pontos.find(p => p.id === '5').pol = '1,1 2,1 2,2'; return calcExports(Store.data); });
    assert.equal(d.exportsVersion, 1);
    for (const k of ['x', 'y', 'nivel']) assert.equal(typeof d.pontos[0][k], 'number', k);
    assert.equal(d.pontos.find(p => p.id === '5').pol, '1,1 2,1 2,2'); assert.equal('pol' in d.pontos.find(p => p.id === '9'), false);
    assert.equal('sugerido' in d.pontos.find(p => p.id === '5'), false);
    assert.ok(Array.isArray(d.semLocal));
    ok('D export com x, y, nivel, pol e semLocal; exportsVersion 1');

    // E · pendência: filho de pai com ponto herda o local
    const e = await f.evaluate(() => ({ exp: calcExports(Store.data), filho: localDoEq('EQ32'), sem: semLocal() }));
    assert.deepEqual(e.filho, { ponto: '5', herdado: 'EQ31' });
    assert.ok(e.sem.includes('EQ33') === false && !e.sem.includes('EQ32') && !e.sem.includes('EQ31'));
    await f.evaluate(() => desvincularEq('EQ33', '5'));
    const e2 = await f.evaluate(() => calcExports(Store.data));
    assert.ok(e2.semLocal.includes('EQ33') && !e2.semLocal.includes('EQ32'));
    const pend = e2.pendencias.find(p => p.tipo === 'equipamentoSemLocal');
    assert.deepEqual(pend, { sev: 2, tipo: 'equipamentoSemLocal', txt: e2.semLocal.length + ' equipamento(s) sem local no mapa.', link: 'aba=config&semlocal=1' });
    assert.ok(e2.kpis.some(k => k[0] === 'Sem local' && k[1] === String(e2.semLocal.length)));
    ok('E pendência equipamentoSemLocal (sev 2) e kpi; filho de pai com ponto fica de fora');

    // G · duas pessoas ao mesmo tempo: a fila reaplicada sobre a base relida deixa o equipamento em um ponto só
    const g = await f.evaluate(() => {
      const com = D => D.pontos.filter(p => (p.equipamentos || []).includes('EQ40')).map(p => p.id);
      const D = vazio();
      applyOp(D, { k: 'vinculo', cod: 'EQ40', ponto: '7' }); applyOp(D, { k: 'vinculo', cod: 'EQ40', ponto: '9' }); applyOp(D, { k: 'vinculo', cod: 'EQ40', ponto: '9' });
      const dois = com(D), lista9 = D.pontos.find(p => p.id === '9').equipamentos, vazio7 = D.pontos.find(p => p.id === '7').equipamentos;
      applyOp(D, { k: 'vinculo', cod: 'EQ40', ponto: null, de: '7' }); const outro = com(D);
      applyOp(D, { k: 'vinculo', cod: 'EQ40', ponto: '7', seLivre: true }); const livre = com(D);
      applyOp(D, { k: 'vinculo', cod: 'EQ41', ponto: '10', base: ['EQ40', 'EQ42'] });
      return { dois, lista9, vazio7, outro, livre, base: D.pontos.find(p => p.id === '10').equipamentos, v: D.schemaVersion };
    });
    assert.deepEqual(g, { dois: ['9'], lista9: ['EQ40'], vazio7: [], outro: ['9'], livre: ['9'], base: ['EQ42', 'EQ41'], v: 1 });
    ok('G op vinculo idempotente: um ponto por equipamento ao reaplicar a fila');

    // H · só diz "Gravado" depois que a gravação confirma (Store.save simulado)
    await f.evaluate(() => {
      document.querySelectorAll('#toasts .toast').forEach(t => t.remove());
      Store.test = false; Store.dir = {}; Store.perm = true;
      Store.save = async function () { await new Promise(r => { window.__solta = r; }); this.queue = []; };
      window.__p = vincularEq('EQ33', '9');
    });
    await f.waitForFunction(() => window.__solta);
    const antes = await toasts();
    assert.ok(antes.some(t => /aguardando gravação/i.test(t)) && !antes.some(t => /Gravado/.test(t)), antes.join(' | '));
    await f.evaluate(async () => { window.__solta(); await window.__p; });
    assert.ok((await toasts()).some(t => /Gravado/.test(t)), (await toasts()).join(' | '));
    ok('H aviso diz "aguardando gravação" até a base confirmar');

    // F
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
