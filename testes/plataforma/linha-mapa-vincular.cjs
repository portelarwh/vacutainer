// Árvore de equipamentos · Entrega 2 (22/12/2026): botão direito vincula equipamento sem local ou cria um novo, e separa um equipamento
// num ponto próprio. Ponto padrão (id numérico) também abre o cadastro. Demonstração: dados fictícios.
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
    const quadro = require('./quadro-pronto.cjs');
    const f = await quadro(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha');
    // EQ01 (ponto 9, com contorno) > EQ03 (sem pino próprio); EQ06 (ponto 2, sem contorno) > EQ07 (sem pino próprio);
    // EQ02 e EQ04 juntos no ponto 7; EQ30 e EQ31 sem local; ponto 1 vazio.
    await f.evaluate(() => {
      const c = JSON.parse(JSON.stringify(vacCad())), eq = (codigo, nome, pai) => ({ codigo, nome, tipo: 'equipamento', ativo: true, pai });
      c.equipamentos = [eq('EQ01', 'Elevador fictício'), eq('EQ02', 'Talha fictícia'), eq('EQ03', 'Sensor fictício', 'EQ01'),
        eq('EQ04', 'Bomba fictícia'), eq('EQ30', 'Prensa fictícia'), eq('EQ31', 'Serra fictícia'),
        eq('EQ06', 'Forno fictício'), eq('EQ07', 'Porta fictícia', 'EQ06')];
      vacDemo.salvar('cad', c);
      for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: [] } }, { silencio: true });
      for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ04', '7'], ['EQ06', '2']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] });
      const q = P('9');
      Store.commit({ k: 'ponto', it: { id: '9', pol: [[-8, -8], [8, -8], [8, 8], [-8, 8]].map(d => (q.x + d[0]) + ',' + (q.y + d[1])).join(' ') } });
      ir('config');
    });
    const menu = f.locator('#cfMenu'), escolha = f.locator('#eqEscolha'), aba = k => f.locator('#eqEscolha [data-esc="' + k + '"]');
    const opcoes = () => f.locator('#eqEscolha [data-escod]').evaluateAll(L => L.map(b => b.dataset.escod));
    const rotulos = () => menu.locator('button').allInnerTexts();
    // botão direito direto na planta (sem pino no meio), em % do desenho
    const fundo = (x, y) => f.evaluate(([px, py]) => {
      const cv = document.querySelector('#cv'); cv.scrollIntoView({ block: 'center' });
      const r = cv.getBoundingClientRect();
      cv.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + r.width * px / 100, clientY: r.top + r.height * py / 100 }));
    }, [x, y]);
    const noPino = id => f.locator('#cv [data-pin="' + id + '"]').click({ button: 'right' });
    const acao = nome => menu.getByRole('button', { name: nome, exact: true }).click();
    const foco = () => f.evaluate(() => document.activeElement.id || document.activeElement.dataset.pin || document.activeElement.dataset.esc || document.activeElement.tagName);

    // H0 · com a casca rolada e o ponto na parte de baixo da tela, o menu (alto) começa abaixo das barras fixas dela
    for (const y of [0, 300]) {
      await page.evaluate(v => scrollTo(0, v), y);
      await f.evaluate(() => { const b = document.querySelector('#cv [data-pin="2"]'), r = b.getBoundingClientRect(); b.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: r.left + 4, clientY: r.top + 4 })); });
      const barra = await page.evaluate(() => Math.round(document.querySelector('.module-toolbar').getBoundingClientRect().bottom)), m = await menu.boundingBox();
      assert.ok(m.y >= barra, `menu em ${Math.round(m.y)}, altura ${Math.round(m.height)}, sob a barra da casca (${barra}) com a rolagem em ${y}`);
      await page.keyboard.press('Escape');
    }
    await page.evaluate(() => scrollTo(0, 0));
    ok('H0 o menu do botão direito não abre sob as barras fixas da casca');

    // H1 · fundo: vincular um existente sem local
    const antes = await f.evaluate(() => pontos().length);
    await fundo(30, 90); await acao('Adicionar equipamento');
    await escolha.waitFor();
    assert.equal(await escolha.getAttribute('role'), 'dialog'); assert.ok(await escolha.getAttribute('aria-label'));
    assert.equal(await aba('vincular').innerText(), 'Vincular existente sem local');
    assert.equal(await aba('criar').innerText(), 'Criar novo');
    assert.equal(await aba('vincular').getAttribute('aria-selected'), 'true');
    assert.equal(await f.evaluate(() => pontos().length), antes, 'abrir a escolha não cria nada');
    assert.deepEqual(await opcoes(), ['EQ30', 'EQ31', 'EQ03', 'EQ07'], 'sem local primeiro; depois os que só herdam o local do pai');
    await aba('vincular').focus(); await page.keyboard.press('ArrowRight');
    assert.equal(await foco(), 'escT-criar'); assert.equal(await aba('criar').getAttribute('aria-selected'), 'true');
    await page.keyboard.press('ArrowLeft'); assert.equal(await foco(), 'escT-vincular');
    await page.keyboard.press('Escape');
    assert.equal(await escolha.count(), 0); assert.equal(await foco(), 'cv', 'o foco volta para a planta');
    await fundo(30, 90); await acao('Adicionar equipamento');
    await f.getByRole('searchbox', { name: 'Buscar equipamento sem local' }).fill('serra');
    assert.deepEqual(await opcoes(), ['EQ31']);
    await f.getByRole('searchbox', { name: 'Buscar equipamento sem local' }).fill('30');
    assert.deepEqual(await opcoes(), ['EQ30']);
    await f.locator('#eqEscolha [data-escod="EQ30"]').focus(); await page.keyboard.press('Enter');
    const h1 = await f.evaluate(() => { const p = P(App.sel); return { eqs: p.equipamentos, x: p.x, y: p.y, n: pontos().length, sem: semLocal().includes('EQ30') }; });
    assert.deepEqual([h1.eqs, h1.n, h1.sem], [['EQ30'], antes + 1, false]);
    assert.ok(Math.abs(h1.x - 30) < 1 && Math.abs(h1.y - 90) < 1, JSON.stringify(h1));
    assert.equal(await escolha.count(), 0);
    ok('H1 botão direito vincula um equipamento sem local num ponto novo; teclado, Escape e foco');

    // H2 · dentro do contorno do pai, os filhos dele vêm primeiro
    const [qx, qy] = await f.evaluate(() => [P('9').x, P('9').y]);
    await fundo(qx - 6, qy + 6); await acao('Adicionar equipamento');
    assert.deepEqual(await opcoes(), ['EQ03', 'EQ31', 'EQ07']);
    await page.keyboard.press('Escape');
    ok('H2 dentro do contorno o primeiro da lista é um filho do pai');

    // I1 · no pino do pai sem contorno, o filho sem pino próprio vem primeiro
    const detalhe = cod => f.locator('#eqEscolha [data-escod="' + cod + '"] small').innerText();
    const n2 = await f.evaluate(() => 'Ponto ' + numeroPonto(P('2')));
    await noPino('2'); await acao('Adicionar equipamento a este ponto');
    assert.deepEqual(await opcoes(), ['EQ07', 'EQ31', 'EQ03']);
    assert.equal(await detalhe('EQ07'), 'dentro de EQ06 · ' + n2);
    await f.click('#eqEscolha [data-escod="EQ07"]');
    assert.deepEqual(await f.evaluate(() => [pontoDoEq('EQ07'), localDoEq('EQ07').herdado]), ['2', null]);
    await fundo(30, 80); await acao('Adicionar equipamento');
    assert.equal(await detalhe('EQ03'), 'dentro de EQ01 · ' + await f.evaluate(() => 'Ponto ' + numeroPonto(P('9'))));
    const ni = await f.evaluate(() => pontos().length);
    await f.click('#eqEscolha [data-escod="EQ03"]');
    assert.deepEqual(await f.evaluate(() => [P(App.sel).equipamentos, pontos().length]), [['EQ03'], ni + 1]);
    await f.evaluate(() => desvincularEq('EQ03', App.sel));
    ok('I1 filho que só herda o local é oferecido, primeiro no pino do pai, e ganha pino próprio');

    // m1 · permissão perdida com a escolha aberta: nada é gravado
    const gravado = () => f.evaluate(() => [pontos().length, JSON.stringify(Store.data.pontos)]);
    for (const clique of [() => f.click('#eqEscolha [data-escod="EQ31"]'), async () => { await aba('criar').click(); await f.click('#eqEscolha [data-esccriar]'); }]) {
      await f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
      await fundo(30, 80); await acao('Adicionar equipamento');
      const antesP = await gravado();
      await f.evaluate(() => { window.__pode = window.vacPodeAqui; window.vacPodeAqui = () => false; });
      await clique();
      assert.deepEqual(await gravado(), antesP);
      assert.ok((await f.locator('#toasts .toast').count()) > 0, 'avisa que não há permissão');
      await f.evaluate(() => { window.vacPodeAqui = window.__pode; });
    }
    ok('m1 sem permissão, a escolha já aberta não grava nada e avisa');

    // no ponto: um só "adicionar", e "Separar" só com 2 ou mais
    await noPino('9');
    assert.ok(!(await rotulos()).some(t => t.startsWith('Separar ')), 'com um equipamento não há o que separar');
    await page.keyboard.press('Escape');
    await noPino('7');
    const r7 = await rotulos();
    assert.ok(r7.includes('Adicionar equipamento a este ponto') && !r7.includes('Adicionar equipamento'), r7.join(' | '));
    assert.ok(r7.includes('Separar EQ02 num ponto próprio') && r7.includes('Separar EQ04 num ponto próprio'), r7.join(' | '));
    await acao('Adicionar equipamento a este ponto');
    await escolha.waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await foco(), '7', 'o foco volta para o pino');
    await noPino('7'); await acao('Adicionar equipamento a este ponto');
    const n7 = await f.evaluate(() => pontos().length);
    await f.click('#eqEscolha [data-escod="EQ31"]');
    assert.deepEqual(await f.evaluate(() => [P('7').equipamentos, pontos().length]), [['EQ02', 'EQ04', 'EQ31'], n7]);
    ok('no ponto, vincular usa o próprio ponto, sem criar outro');

    // H3 · separar
    const de = await f.evaluate(() => ({ x: P('7').x, y: P('7').y, fluxo: P('7').fluxo }));
    await noPino('7'); await acao('Separar EQ02 num ponto próprio');
    const h3 = await f.evaluate(() => { const p = P(App.sel); return { id: p.id, eqs: p.equipamentos, x: p.x, y: p.y, fluxo: p.fluxo, tipo: p.tipo, velho: P('7').equipamentos, edit: App.edit, onde: pontos().filter(q => (q.equipamentos || []).includes('EQ02')).length }; });
    assert.notEqual(h3.id, '7');
    assert.deepEqual([h3.eqs, h3.velho, h3.onde, h3.edit, h3.fluxo, h3.tipo], [['EQ02'], ['EQ04', 'EQ31'], 1, true, de.fluxo, 'equipamento']);
    assert.ok(Math.abs(h3.x - Math.min(100, de.x + 2)) < .01 && Math.abs(h3.y - Math.min(100, de.y + 2)) < .01, JSON.stringify([h3, de]));
    assert.equal(await f.locator('#cv [data-pin="' + h3.id + '"].edit.on').count(), 1);
    await f.evaluate(() => { App.edit = false; render(); });
    ok('H3 separar leva o equipamento para um ponto ao lado, já em modo mover');

    // "Criar novo" num ponto que já tem equipamento: o novo nasce num ponto ao lado
    const n9 = await f.evaluate(() => pontos().length);
    // H4 · criar novo dentro do contorno leva o pai sugerido
    await fundo(qx - 6, qy + 6); await acao('Adicionar equipamento');
    await aba('criar').click();
    await escolha.getByRole('button', { name: 'Criar novo equipamento', exact: true }).click();
    assert.equal(await f.evaluate(() => pontos().length), n9 + 1);
    const adm = await quadro(page, 'Módulo Administração');
    const ficha = () => adm.evaluate(() => ({ ponto: Ficha.W.pontoLinha360, pai: Ficha.W.pai || null }));
    await adm.waitForFunction(() => Ficha.aberta());
    const pedido = await ficha();
    assert.equal(pedido.pai, 'EQ01');
    ok('H4 criar novo pede o cadastro com o pai do contorno');
    const voltaMapa = async () => { await adm.evaluate(() => Modal.close()); await f.waitForFunction(() => App.tab === 'config' && /#\/linha/.test(parent.location.hash)); };
    await voltaMapa();
    await f.waitForFunction(id => (P(id).equipamentos || []).length === 1, pedido.ponto);
    const cod = await f.evaluate(id => P(id).equipamentos[0], pedido.ponto);
    await f.evaluate(() => ir('config'));
    await noPino(pedido.ponto); await acao('Adicionar equipamento a este ponto');
    await aba('criar').click();
    assert.match(await escolha.innerText(), /num ponto ao lado/);
    await escolha.getByRole('button', { name: 'Criar novo equipamento', exact: true }).click();
    await adm.waitForFunction(id => Ficha.aberta() && Ficha.W.pontoLinha360 !== id, pedido.ponto);
    await voltaMapa();
    assert.deepEqual(await f.evaluate(id => P(id).equipamentos, pedido.ponto), [cod]);
    ok('criar novo num ponto ocupado usa um ponto ao lado e não mexe no original');

    // Ponto padrão (id numérico) vazio: o cadastro criado dali abre a ficha, não "não está no cadastro"
    await f.evaluate(() => ir('config'));
    await noPino('1'); await acao('Adicionar equipamento a este ponto');
    await aba('criar').click();
    assert.match(await escolha.innerText(), /volta vinculado a este ponto/);
    await escolha.getByRole('button', { name: 'Criar novo equipamento', exact: true }).click();
    await adm.waitForFunction(() => Ficha.aberta() && Ficha.W.pontoLinha360 === '1');
    const c1 = await adm.evaluate(() => Ficha.cod);
    await voltaMapa();
    await f.waitForFunction(c => pontoDoEq(c) === '1', c1);
    ok('ponto padrão abre o cadastro e volta vinculado');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
