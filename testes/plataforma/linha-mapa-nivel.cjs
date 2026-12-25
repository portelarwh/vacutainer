// Árvore de equipamentos · Entrega 2 (22/12/2026): o zoom mostra os níveis mais fundos da árvore e o ponto do equipamento pai tem contorno.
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
    // Cadastro fictício sem nenhum "pai"; EQ01 no ponto 9, EQ02 no 7 e EQ03 no 10.
    await f.evaluate(async () => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      for (const e of c.equipamentos) delete e.pai;
      c.equipamentos = c.equipamentos.filter(e => !['EQ01', 'EQ02', 'EQ03'].includes(e.codigo)).concat(
        ['EQ01', 'EQ02', 'EQ03'].map((codigo, i) => ({ codigo, nome: 'Fictício ' + (i + 1), tipo: 'equipamento', ativo: true })));
      vacDemo.salvar('cad', c);
      // a demonstração já traz vínculos gravados: esvazia só os pontos que o teste usa; os outros seguem com os seus
      for (const id of ['9', '7', '10']) Store.commit({ k: 'ponto', it: { id, equipamentos: [] } }, { silencio: true });
      for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ03', '10']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] });
      ir('mapa');
    });
    const zoom = z => f.evaluate(v => { App.zoom = v; render(); }, z);
    const pino = id => f.locator('#cv [data-pin="' + id + '"]');
    const camadas = ['min', 'itp', 'util', 'est', 'fluxo'];
    const ler = () => f.evaluate(L => Object.fromEntries(L.map(k => {
      App.camada = k; App.cart = null; App.zoom = 1; render();
      return [k, Object.fromEntries([...document.querySelectorAll('#cv [data-pin]')].map(b => [b.dataset.pin,
        [b.querySelector('.vl')?.textContent || '', b.title, b.style.background]]))];
    })), camadas);

    // A · sem árvore, todos os pinos como antes
    await zoom(1);
    assert.equal(await f.locator('#cv [data-pin]').count(), await f.evaluate(() => pontos().length));
    assert.equal(await f.locator('#cv .l3-pin.lv2, #cv .l3-pin.lv3').count(), 0);
    await f.evaluate(() => { App.fluxo = 'edta'; render(); });
    assert.equal(await f.locator('#cv [data-pin]').count(), await f.evaluate(() => pontos().filter(p => p.fluxo === 'edta').length));
    await f.evaluate(() => { App.fluxo = ''; render(); });
    const antes = await ler();
    assert.ok(Object.values(antes.itp).some(v => v[0]), 'há valores de ITP na demonstração');
    await f.evaluate(() => { App.camada = 'min'; render(); });
    ok('A sem "pai" no cadastro, em 100% aparecem todos os pontos do fluxo');

    const comPai = pais => f.evaluate(P => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      for (const e of c.equipamentos) if (P[e.codigo]) e.pai = P[e.codigo];
      vacDemo.salvar('cad', c); App.sel = '1'; render();
    }, pais);

    // B · filho (nível 2) só a partir de 150%
    await comPai({ EQ02: 'EQ01' });
    await zoom(1);
    assert.equal(await pino('7').count(), 0, 'filho escondido em 100%');
    assert.equal(await pino('9').count(), 1);
    await zoom(1.5);
    assert.equal(await pino('7').count(), 1);
    assert.match(await pino('7').getAttribute('class'), /\blv2\b/);
    assert.equal(Math.round((await pino('7').boundingBox()).height), 28);
    assert.doesNotMatch(await pino('9').getAttribute('class'), /\blv[23]\b/);
    assert.equal(Math.round((await pino('9').boundingBox()).height), 34);
    ok('B o filho aparece a partir de 150%, menor (28 px)');

    // C · neto (nível 3) só a partir de 300%
    await comPai({ EQ03: 'EQ02' });
    await zoom(2.5);
    assert.equal(await pino('10').count(), 0);
    await zoom(3);
    assert.match(await pino('10').getAttribute('class'), /\blv3\b/);
    assert.equal(Math.round((await pino('10').boundingBox()).height), 22);
    ok('C o neto aparece a partir de 300% (22 px)');

    // D · o selecionado aparece em qualquer zoom; em Configuração aparecem todos
    await f.evaluate(() => { App.sel = '7'; App.zoom = 1; render(); });
    assert.match(await pino('7').getAttribute('class'), /\blv2\b.*\bon\b/);
    await f.evaluate(() => { App.sel = '1'; ir('config'); });
    assert.equal(await f.locator('#cv [data-pin]').count(), await f.evaluate(() => pontos().length));
    ok('D ponto selecionado visível em 100%; Configuração mostra todos');

    // E · desenhar o contorno do pai
    const zonas = await f.locator('#cv .zona').count();
    await pino('9').click();
    await f.locator('#cfMenu button', { hasText: /^Desenhar contorno do equipamento$/ }).click();
    assert.equal(await f.evaluate(() => App.desenho.alvo), 'ponto');
    assert.equal(await f.locator('#cv .zona').count(), zonas, 'as áreas continuam desenhadas');
    const cantos = await f.evaluate(() => { const p = P('9'); return [[-6, -6], [6, -6], [6, 6], [-6, 6]].map(d => [p.x + d[0], p.y + d[1]]); });
    for (const [i, [x, y]] of cantos.entries()) {
      const t = await f.locator('#cv').boundingBox();
      await f.locator('#cv').click({ position: { x: t.width * x / 100, y: t.height * y / 100 } });
      await f.waitForFunction(n => App.desenho.pts.length === n, i + 1);
    }
    assert.match(await f.locator('#cfDesFim').innerText(), /4 pontos/);
    await f.click('#cfDesFim');
    const salvo = await f.evaluate(() => ({ p: Store.data.pontos.find(q => q.id === '9'), areaPol: Store.data.areas.length }));
    assert.equal(await f.evaluate(s => vacMapa.vertices(s).length, salvo.p.pol), 4);
    assert.deepEqual(salvo.p.equipamentos, ['EQ01'], 'o vínculo não muda');
    assert.equal(await f.locator('#cv [data-pcont="9"]').count(), 1);
    await pino('9').click();
    assert.equal(await f.locator('#cfMenu button', { hasText: /^Desenhar contorno do equipamento$/ }).count(), 0);
    assert.equal(await f.locator('#cfMenu button', { hasText: /^Redesenhar contorno do equipamento$/ }).count(), 1);
    const rotulos = await f.locator('#cfMenu button').allInnerTexts();
    assert.equal(rotulos.length, new Set(rotulos).size, 'menu sem rótulos repetidos: ' + rotulos.join(' | '));
    await f.press('#cfMenu button >> nth=0', 'Escape');
    await f.evaluate(() => ir('mapa'));
    await zoom(1);
    const cont = f.locator('#cv [data-pcont="9"]');
    assert.equal(await cont.getAttribute('class'), 'pcont');
    assert.equal(await f.locator('#cv text.prot').textContent(), 'Fictício 1');
    ok('E contorno desenhado pelo menu do ponto, gravado em pol e mostrado na Visão com o nome do equipamento');

    // F · clicar no contorno ou no pino do pai enquadra e mostra o filho
    assert.equal(await pino('7').count(), 0);
    // bem dentro do contorno, sem cair na borda nem no pino do pai, que fica no centro
    const cb = await cont.boundingBox();
    await cont.click({ position: { x: cb.width / 4, y: cb.height / 4 } });
    const depois = await f.evaluate(() => ({ z: App.zoom, sel: App.sel, esp: vacMapa.enquadrar(vacMapa.caixa(P('9').pol), zMax()).z }));
    assert.ok(depois.z > 1); assert.equal(depois.z, +depois.esp.toFixed(2)); assert.equal(depois.sel, '9');
    assert.equal(await pino('7').count(), 1);
    await zoom(1); await pino('9').click();
    assert.equal(await f.evaluate(() => App.zoom), depois.z, 'o pino do pai enquadra o mesmo contorno');
    // sem contorno: aproxima até o zoom do nível seguinte, centrado no ponto
    await f.evaluate(() => { App.sel = '7'; App.zoom = 1.5; render(); });
    await pino('7').click();
    assert.equal(await f.evaluate(() => App.zoom), 3);
    assert.equal(await pino('10').count(), 1);
    // ponto sem filhos: clique como antes, sem mexer no zoom
    await zoom(1); await pino('1').click();
    assert.deepEqual(await f.evaluate(() => [App.zoom, App.sel]), [1, '1']);
    ok('F contorno e pino do pai selecionam e aproximam; os outros pinos só selecionam');

    // F2 · contorno grande: o clique aproxima pelo menos até o nível seguinte aparecer
    const contorno = (id, pol) => f.evaluate(([i, v]) => Store.commit({ k: 'ponto', it: { id: i, pol: v } }), [id, pol]);
    const clicarCont = id => f.locator('#cv [data-pcont="' + id + '"]').click({ position: { x: 6, y: 6 } });
    await contorno('9', '5,5 75,5 75,75 5,75');
    await zoom(1);
    await clicarCont('9');
    assert.equal(await f.evaluate(() => App.zoom), 1.5);
    assert.equal(await pino('7').count(), 1, 'filho visível com contorno de 70% da planta');
    await contorno('7', '30,30 40,30 40,60 30,60');
    await f.evaluate(() => { App.sel = '1'; App.zoom = 1.5; render(); });
    assert.equal(await pino('10').count(), 0);
    await pino('7').click();
    assert.equal(await f.evaluate(() => App.zoom), 3);
    assert.equal(await pino('10').count(), 1, 'neto visível com contorno de nível 2 de 30% de altura');
    ok('F2 o clique no pai mostra o nível seguinte mesmo com contorno grande');

    // F3 · já mais perto que o alvo: o clique não afasta
    await zoom(4);
    await clicarCont('9');
    assert.deepEqual(await f.evaluate(() => [App.zoom, App.sel]), [4, '9']);
    ok('F3 clicar no contorno com zoom maior que o do enquadramento mantém o zoom');

    // F4 · contornos aninhados: o do filho (ponto 7, desenhado antes do 9) fica por cima
    await contorno('9', '20,20 70,20 70,70 20,70');
    await contorno('7', '24,24 34,24 34,34 24,34');
    await f.evaluate(() => { App.sel = '1'; App.zoom = 1.5; render(); });
    assert.deepEqual(await f.locator('#cv .pcont').evaluateAll(L => L.map(e => e.dataset.pcont)), ['9', '7']);
    await f.locator('#cv [data-pcont="7"]').click({ position: { x: 6, y: 6 }, timeout: 5000 });
    const alvo7 = await f.evaluate(() => +Math.max(vacMapa.enquadrar(vacMapa.caixa(P('7').pol), zMax()).z, vacMapa.minZoom(3, zMax())).toFixed(2));
    assert.deepEqual(await f.evaluate(() => [App.sel, App.zoom]), ['7', alvo7]);
    ok('F4 o contorno do filho dentro do contorno do pai é clicável e enquadra o filho');

    // F5 · filho sem pino próprio: não há o que mostrar, o clique só seleciona
    await f.evaluate(() => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      c.equipamentos.push({ codigo: 'EQ88', nome: 'Fictício sozinho', tipo: 'equipamento', ativo: true },
        { codigo: 'EQ89', nome: 'Fictício sem pino', tipo: 'equipamento', ativo: true, pai: 'EQ88' });
      vacDemo.salvar('cad', c);
      window.__ponto1 = [...P('1').equipamentos];
      Store.commit({ k: 'vinculo', cod: 'EQ88', ponto: '1', base: [] });
      App.sel = '9'; App.zoom = 1; render();
    });
    await pino('1').click();
    assert.deepEqual(await f.evaluate(() => [App.zoom, App.sel]), [1, '1']);
    ok('F5 pai cujos filhos não têm pino próprio não aproxima');
    // desfaz o vínculo de teste do ponto 1, que mudaria os valores das camadas
    await f.evaluate(() => { Store.data.pontos.find(p => p.id === '1').equipamentos = window.__ponto1; render(); });

    // G · os valores das camadas não mudam: só escondem pinos. As marcas de gargalo e limitante podem mudar de ponto (EQ-ARV-06: só os sem pai disputam; teste linha-area)
    const agora = await ler(), semMarca = v => JSON.parse(JSON.stringify(v).replace(/ · (gargalo|mais limitante|limitante)(?= )/g, ''));
    for (const k of camadas) {
      assert.ok(Object.keys(agora[k]).length >= Object.keys(antes[k]).length - 2, k);
      for (const [id, v] of Object.entries(agora[k])) assert.deepEqual(semMarca(v), semMarca(antes[k][id]), k + ' ponto ' + id);
    }
    ok('G valores das camadas iguais nos pinos visíveis');

    // H
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('H sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
