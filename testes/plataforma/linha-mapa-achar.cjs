// Árvore de equipamentos · Entrega 2 (22/12/2026): achar rápido. Nome no pino, painel Equipamentos, busca e rota #foco=.
// Demonstração: dados fictícios.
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
    // EQ01 (ponto 9) > EQ02 (ponto 7), EQ03 (sem pino); EQ04 sem local; EQ05 desativado (ponto 1);
    // EQ06 (ponto 2) > EQ07 (sem pino) > EQ08 (ponto 10).
    await f.evaluate(async () => {
      const c = JSON.parse(JSON.stringify(vacCad())), eq = (codigo, nome, pai, mais) => ({ codigo, nome, tipo: 'equipamento', ativo: true, pai, ...mais });
      c.equipamentos = [eq('EQ01', 'Elevador fictício'), eq('EQ02', 'Talha fictícia', 'EQ01', { apelidos: 'guincho' }), eq('EQ03', 'Sensor fictício', 'EQ01'),
        eq('EQ04', 'Bomba fictícia'), eq('EQ05', 'Antigo fictício', undefined, { ativo: false }), eq('EQ06', 'Forno fictício'),
        eq('EQ07', 'Porta fictícia', 'EQ06'), eq('EQ08', 'Trinco fictício', 'EQ07')];
      vacDemo.salvar('cad', c);
      for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: [] } }, { silencio: true });
      for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ05', '1'], ['EQ06', '2'], ['EQ08', '10']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] });
      App.sel = '1'; ir('mapa');
    });
    const pino = id => f.locator('#cv [data-pin="' + id + '"]');
    const painel = f.locator('#eqPainel'), item = cod => f.locator('#eqLista [data-eqfoco="' + cod + '"]');
    const fechar = () => f.evaluate(() => { App.eqPainel = false; App.eqQ = ''; App.eqf = 'todos'; App.eqDest = null; App.fluxo = ''; App.sel = '1'; App.zoom = 1; ir('mapa'); });
    const hash = h => f.evaluate(v => { location.hash = v; }, h);
    const rev = () => f.evaluate(() => [Store.data.rev || 0, Store.queue.length, JSON.stringify(Store.data.pontos)]);

    // A · nome no pino (Visão e Configuração), com o caminho do pai
    assert.match(await pino('9').getAttribute('title'), /^Ponto \S+ · EQ01 Elevador fictício/);
    assert.equal(await pino('9').getAttribute('aria-label'), await pino('9').getAttribute('title'));
    await f.evaluate(() => ir('config'));
    assert.match(await pino('9').getAttribute('title'), /^Ponto \S+ · EQ01 Elevador fictício$/);
    assert.match(await pino('7').getAttribute('title'), /^Ponto \S+ · EQ02 Talha fictícia · Elevador fictício$/);
    ok('A o pino diz o ponto, os equipamentos e o caminho do pai');

    // B · #foco= de um filho (nível 2) em 100%
    await fechar();
    assert.equal(await pino('7').count(), 0);
    await hash('foco=EQ02&sobre=1');
    await painel.waitFor();
    assert.deepEqual(await f.evaluate(() => [App.tab, App.sel, App.zoom >= 1.5]), ['mapa', '7', true]);
    assert.equal(await pino('7').isVisible(), true);
    assert.match(await item('EQ02').innerText(), /Ponto \S+/);
    assert.equal(await item('EQ02').getAttribute('aria-current'), 'true');
    const caixa = await pino('7').boundingBox();
    assert.ok(caixa.y > 0 && caixa.y < 1000, 'o pino focado está na tela');
    ok('B #foco= seleciona, aproxima e mostra o painel');

    // C · busca por nome e apelido
    await fechar();
    await f.click('#eqPainelAbre');
    await f.locator('#eqBusca').pressSequentially('talha fict');
    assert.equal(await f.evaluate(() => document.activeElement.id + '|' + document.activeElement.value), 'eqBusca|talha fict');
    assert.equal(await item('EQ02').count(), 1);
    assert.equal(await item('EQ01').count(), 0);
    assert.deepEqual(await f.evaluate(() => [...App.achados]), ['7']);
    assert.equal(await f.evaluate(() => App.zoom), 1);
    assert.equal(await pino('7').count(), 1, 'achado visível em 100%');
    await f.fill('#eqBusca', 'guincho');
    assert.equal(await item('EQ02').count(), 1);
    await f.fill('#eqBusca', '');
    assert.equal(await f.evaluate(() => App.achados.size), 0);
    assert.equal(await pino('7').count(), 0);
    await f.fill('#eqBusca', 'talha');
    await f.click('#eqPainelFecha');
    assert.equal(await painel.count(), 0);
    assert.equal(await f.evaluate(() => App.achados.size), 0);
    ok('C a busca acha por nome e apelido, mostra o pino e limpa ao esvaziar ou fechar');

    // D · inexistente, desativado e sem local: nada gravado
    const antes = await rev();
    for (const [cod, filtro, aviso] of [['EQ99', 'todos', /não encontrado/], ['EQ05', 'todos', /desativado/], ['EQ04', 'semlocal', /sem local/]]) {
      await fechar();
      await hash('foco=' + cod);
      await painel.waitFor();
      assert.equal(await f.locator('#eqPainel [data-eqf="' + filtro + '"]').getAttribute('aria-pressed'), 'true', cod);
      assert.equal(await f.inputValue('#eqBusca'), cod);
      assert.match(await f.locator('#toasts .toast').last().innerText(), aviso);
      assert.equal(await f.evaluate(() => App.sel), '1', cod + ' não seleciona ponto');
    }
    assert.match(await item('EQ04').innerText(), /sem local/);
    assert.equal(await item('EQ04').getAttribute('aria-current'), 'true');
    assert.deepEqual(await rev(), antes);
    ok('D código inexistente, desativado ou sem local: painel aberto e nada gravado');

    // E · rota da pendência
    await fechar();
    await hash('aba=config&semlocal=1');
    await painel.waitFor();
    assert.equal(await f.evaluate(() => App.tab), 'config');
    assert.equal(await f.locator('#eqPainel [data-eqf="semlocal"]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(await f.locator('#eqLista [data-eqfoco]').evaluateAll(L => L.map(b => b.dataset.eqfoco)), ['EQ04']);
    ok('E aba=config&semlocal=1 abre o painel no filtro Sem local');

    // F · filho sem pino de pai com pino
    await f.click('#eqPainel [data-eqf="herdado"]');
    assert.deepEqual(await f.locator('#eqLista [data-eqfoco]').evaluateAll(L => L.map(b => b.dataset.eqfoco)), ['EQ03', 'EQ07']);
    assert.match(await item('EQ03').innerText(), /dentro de Elevador fictício/);
    await fechar();
    await hash('foco=EQ03');
    await painel.waitFor();
    assert.equal(await f.evaluate(() => App.sel), '9');
    ok('F o filho sem pino aparece "dentro de" e o #foco= vai ao ponto do pai');

    // G · caso comum em até 3 cliques
    await fechar();
    let cliques = 0;
    await f.click('#eqPainelAbre'); cliques++;
    await page.keyboard.type('talha'); cliques++;
    await item('EQ02').click(); cliques++;
    assert.deepEqual(await f.evaluate(() => [App.sel, App.zoom >= 1.5]), ['7', true]);
    assert.equal(await pino('7').isVisible(), true);
    assert.match(await pino('7').getAttribute('class'), /\bon\b/);
    assert.equal(await f.inputValue('#eqBusca'), 'talha', 'o clique no resultado não apaga a busca');
    assert.ok(cliques <= 3);
    ok('G achar um equipamento leva ' + cliques + ' passos');

    // I · filtro de fluxo que esconde o ponto é limpo, com aviso
    await fechar();
    await f.evaluate(() => { App.fluxo = P('7').fluxo === 'edta' ? 'sst' : 'edta'; render(); });
    await hash('foco=EQ02');
    await painel.waitFor();
    assert.equal(await f.evaluate(() => App.fluxo), '');
    assert.equal(await pino('7').isVisible(), true);
    assert.match(await f.locator('#toasts .toast').last().innerText(), /[Ff]luxo/);
    ok('I o filtro de fluxo é limpo para mostrar o ponto focado');

    // J · contorno segue o nível do pino
    await fechar();
    await f.evaluate(() => { for (const [id, pol] of [['9', '20,20 70,20 70,70 20,70'], ['7', '24,24 34,24 34,34 24,34']]) Store.commit({ k: 'ponto', it: { id, pol } }); });
    const conts = () => f.locator('#cv .pcont').evaluateAll(L => L.map(e => e.dataset.pcont));
    assert.deepEqual(await conts(), ['9']);
    assert.equal(await f.locator('#cv text.prot').count(), 1);
    await f.evaluate(() => { App.zoom = 1.5; render(); });
    assert.deepEqual(await conts(), ['9', '7']);
    ok('J o contorno do filho só aparece no nível dele');

    // K · neto com pino e filho sem pino: o clique no pai ainda aproxima até o neto
    await fechar();
    await pino('2').click();
    assert.equal(await f.evaluate(() => App.zoom), 3);
    assert.equal(await pino('10').count(), 1);
    ok('K o clique no avô mostra o neto');

    // L · Ctrl+K: um resultado por equipamento
    await fechar();
    const R = await f.evaluate(() => PAGE.busca('guincho').map(r => r.txt));
    assert.equal(R.length, 1); assert.match(R[0], /EQ02/);
    await f.evaluate(() => PAGE.busca('guincho')[0].go());
    assert.deepEqual(await f.evaluate(() => [App.sel, App.eqPainel]), ['7', true]);
    ok('L a busca da página leva ao equipamento');

    // M · só sugestão (pasta antiga): mostra como sugerido, sem gravar
    await fechar();
    await f.evaluate(() => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      c.equipamentos.find(e => e.codigo === 'EQ04').pontoLinha360 = '3';
      vacDemo.salvar('cad', c); delete Store.data.pontos.find(p => p.id === '3').equipamentos; render();
    });
    const antesM = await rev();
    await hash('foco=EQ04');
    await painel.waitFor();
    assert.equal(await f.evaluate(() => App.sel), '3');
    assert.match(await item('EQ04').innerText(), /sugerido/);
    assert.deepEqual(await rev(), antesM);
    ok('M vínculo só sugerido: acha o ponto, marca "sugerido" e não grava');

    // N · o link da casca chega ao módulo
    await fechar();
    await page.evaluate(() => { location.hash = '#/linha?rota=' + encodeURIComponent('foco=EQ02'); });
    await painel.waitFor();
    assert.equal(await f.evaluate(() => App.sel), '7');
    ok('N a rota da casca #foco= chega à Linha 360°');

    // H
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('H sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
