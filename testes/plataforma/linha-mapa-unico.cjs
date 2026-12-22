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

    // I a L · criar a partir do mapa volta com o código e o pai sugerido (aba nova: a parte H trocou o Store.save)
    const nova = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    nova.on('pageerror', e => erros.push(e.message)); nova.on('dialog', d => d.accept());
    await nova.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await nova.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const quadro = require('./quadro-pronto.cjs');
    const l = await quadro(nova, 'Módulo Linha 360°');
    await l.waitForSelector('#ficha');
    await l.evaluate(() => vacIrPortal('cadastros'));
    const adm = await quadro(nova, 'Módulo Administração');
    await adm.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D);
    await adm.evaluate(() => vacIrLinha('aba=config'));
    await l.waitForFunction(() => App.tab === 'config');
    // EQ01 no ponto 9, com contorno: é o pai sugerido de quem for criado dentro dele
    await l.evaluate(async () => { await vincularEq('EQ01', '9'); Store.commit({ k: 'ponto', it: { id: '9', equipamentos: ['EQ01'], pol: '40,40 60,40 60,60 40,60' } }); });
    assert.deepEqual(await l.evaluate(() => [paiNoContorno(50, 50), paiNoContorno(10, 10)]), ['EQ01', null]);
    ok('I o pai sugerido é o do contorno onde se clicou');
    const codigos = () => adm.evaluate(() => Cad.D.equipamentos.map(e => e.codigo));
    const criar = async xy => {
      await l.evaluate(() => ir('config'));
      const ponto = await l.evaluate(c => { criarLocal('equipamento', c, null); return App.sel; }, xy);
      await adm.waitForFunction(() => Ficha.aberta());
      return ponto;
    };
    // endereços com que a Administração devolve para o mapa
    await l.evaluate(() => { window.__voltas = []; addEventListener('hashchange', e => window.__voltas.push(new URL(e.newURL).hash), true); });
    const fechar = async () => {
      await l.evaluate(() => { window.__voltas.length = 0; });
      await adm.evaluate(() => Modal.close());
      await l.waitForFunction(() => window.__voltas.some(h => h.includes('aba=config&ponto=')));
      return l.evaluate(() => window.__voltas.join(' '));
    };
    const daficha = () => adm.evaluate(() => ({ novo: Ficha.novo, cod: Ficha.cod, pai: Ficha.W.pai || null, ponto: Ficha.W.pontoLinha360 }));
    const novaFicha = () => adm.evaluate(() => { const real = window.__validar || (window.__validar = cadValidarItem); let n = 0; window.cadValidarItem = (...a) => n++ ? real(...a) : ['ficha']; });

    // J · criação direta: fechar a ficha volta ao mapa já vinculado
    const antesJ = await codigos();
    const pj = await criar([50, 50]);
    const fj = await daficha();
    assert.equal(fj.novo, false); assert.equal(fj.pai, 'EQ01'); assert.ok(!antesJ.includes(fj.cod));
    assert.ok((await fechar()).includes('&eq=' + fj.cod));
    await l.waitForFunction(([c, id]) => pontoDoEq(c) === id, [fj.cod, pj]);
    assert.equal(await l.evaluate(() => App.sel), pj);
    ok('J equipamento criado no mapa nasce com o pai sugerido e volta vinculado ao ponto');

    // J2 · o endereço da volta pode ficar no histórico da casca: aplicado de novo, não refaz o vínculo. O endereço é aplicado direto, e não por
    // history.back(): a casca às vezes troca essa entrada por "?tab=config" (conforme quando o módulo informa a aba) e o teste falhava no CI.
    // Aplicado com um redesenho adiado ainda pendente (menu aberto), que não pode engolir a volta.
    await l.evaluate(c => vincularEq(c, '7'), fj.cod);
    await l.evaluate(() => vacIrPortal('cadastros'));
    await nova.waitForFunction(() => !location.hash.includes('linha'));
    await l.evaluate(() => {
      window.__voltas.length = 0;
      const m = document.createElement('div'); m.id = 'cfMenu'; document.querySelector('#main').appendChild(m); telaRedesenhar();
    });
    assert.ok(await l.evaluate(() => App.tRedesenho), 'há um redesenho pendente');
    await nova.evaluate(([id, c]) => { location.hash = '#/linha?rota=' + encodeURIComponent('#aba=config&ponto=' + id + '&eq=' + c); }, [pj, fj.cod]);
    await l.waitForFunction(() => window.__voltas.some(h => h.includes('eq=')) && !/eq=/.test(location.hash));
    await l.waitForTimeout(1000);
    assert.equal(await l.evaluate(() => !!document.querySelector('#cfMenu')), false, 'a volta redesenhou a tela');
    assert.equal(await l.evaluate(c => pontoDoEq(c), fj.cod), '7', 'o endereço da volta aplicado de novo não move o equipamento de volta');
    await l.evaluate(async ([c, id]) => {
      await desvincularEq(c, '7');
      document.querySelectorAll('#toasts .toast').forEach(t => t.remove());
      history.replaceState(history.state, '', '#aba=config&ponto=' + id + '&eq=' + c); rota();
    }, [fj.cod, pj]);
    assert.equal(await l.evaluate(c => pontoDoEq(c), fj.cod), null, 'desvinculado continua desvinculado');
    assert.deepEqual((await l.locator('#toasts .toast').allInnerTexts()).filter(t => /vinculado|saiu do/.test(t)), []);
    ok('J2 o vínculo da volta vale uma vez: reaplicar o endereço não grava nem avisa');

    // K · pela ficha nova: salvar vincula
    await novaFicha();
    const pk = await criar([50, 50]);
    const fk = await daficha();
    assert.equal(fk.novo, true); assert.equal(fk.pai, 'EQ01');
    await adm.click('#fSalvar');
    const codK = await adm.evaluate(() => Ficha.cod);
    await l.waitForFunction(([c, id]) => pontoDoEq(c) === id, [codK, pk]);
    assert.equal(await adm.evaluate(c => cadItem('equipamentos', c).pai, codK), 'EQ01');
    ok('K criado pela ficha: pai gravado e vínculo feito na volta');

    // L · fechar sem salvar não grava vínculo; pai inexistente ou inativo fica de fora
    await l.evaluate(() => Store.commit({ k: 'vinculo', cod: 'EQ99', ponto: '9', base: [] }));
    await l.evaluate(() => desvincularEq('EQ01', '9'));
    await novaFicha();
    const antesL = await codigos();
    const pl = await criar([50, 50]);
    assert.equal((await daficha()).pai, null);
    assert.ok(!(await fechar()).includes('eq='));
    assert.deepEqual(await codigos(), antesL);
    assert.equal(await l.evaluate(id => (P(id).equipamentos || []).length, pl), 0);
    // a Administração também recusa um pai que não está ativo no cadastro, mesmo que venha no pedido
    await novaFicha();
    await l.evaluate(() => {
      localStorage.setItem('linha.criarEquipamento', JSON.stringify({ ponto: 'ptficticio01', usuario: localStorage.getItem('vac.userId'), em: Date.now(), voltar: 'aba=config', pai: 'EQ99' }));
      vacIrPortal('cadastros/equipamentos/planta/ptficticio01/Ficticio');
    });
    await adm.waitForFunction(() => Ficha.aberta() && Ficha.W.pontoLinha360 === 'ptficticio01');
    assert.equal((await daficha()).pai, null);
    await fechar();
    // pai inativo vindo no pedido também fica de fora
    await novaFicha();
    await adm.evaluate(() => Cad.D.equipamentos.push({ codigo: 'EQ96', nome: 'Fictício inativo', tipo: 'equipamento', ativo: false }));
    await l.evaluate(() => {
      localStorage.setItem('linha.criarEquipamento', JSON.stringify({ ponto: 'ptficticio02', usuario: localStorage.getItem('vac.userId'), em: Date.now(), voltar: 'aba=config', pai: 'EQ96' }));
      vacIrPortal('cadastros/equipamentos/planta/ptficticio02/Ficticio');
    });
    await adm.waitForFunction(() => Ficha.aberta() && Ficha.W.pontoLinha360 === 'ptficticio02');
    assert.equal((await daficha()).pai, null);
    await fechar();
    // contorno de um ponto só com sugestão (sem vínculo gravado) não sugere pai
    const sug = await l.evaluate(() => {
      const p = Store.data.pontos.find(q => q.id === '9'), antes = p.equipamentos;
      delete p.equipamentos;
      const r = { sugeridos: eqDoPonto(P('9')).lista.length, pai: paiNoContorno(50, 50) };
      p.equipamentos = antes; return r;
    });
    assert.ok(sug.sugeridos > 0); assert.equal(sug.pai, null);
    ok('L fechar sem salvar não grava vínculo nem leva &eq; pai inexistente, inativo ou só sugerido não entra');

    // M · correções da tarefa anterior
    const m1 = await l.evaluate(async () => {
      for (const p of Store.data.pontos) delete p.equipamentos;
      const c = JSON.parse(JSON.stringify(vacCad()));
      c.equipamentos.push({ codigo: 'EQ98', nome: 'Fictício repetido', tipo: 'equipamento', ativo: true }, { codigo: 'EQ97', nome: 'Fictício novato', tipo: 'equipamento', ativo: true });
      vacDemo.salvar('cad', c);
      for (const id of ['7', '9']) Store.commit({ k: 'ponto', it: { id, chaves: ['fictício repetido'] } });
      const sug9 = eqDoPonto(P('9')).lista.includes('EQ98'), dono = sugestoes().get('EQ98');
      await vincularEq('EQ97', '9');
      return { sug9, dono, lista: P('9').equipamentos };
    });
    assert.equal(m1.sug9, true); assert.equal(m1.dono, '7');
    assert.ok(m1.lista.includes('EQ97') && !m1.lista.includes('EQ98'), JSON.stringify(m1.lista));
    ok('M1 vincular só leva as sugestões que são daquele ponto');
    const m4 = await l.evaluate(async () => {
      const real = window.vacPodeAqui, n = Store.queue.length;
      window.vacPodeAqui = () => false;
      await vincularEq('EQ98', '7'); await desvincularEq('EQ97', '9');
      window.vacPodeAqui = real;
      return { fila: Store.queue.length - n, a: pontoDoEq('EQ98'), b: pontoDoEq('EQ97') };
    });
    assert.deepEqual(m4, { fila: 0, a: null, b: '9' });
    assert.ok((await l.locator('#toasts .toast').allInnerTexts()).some(t => t.includes('Sem permissão')));
    ok('M4 sem permissão, vincular e desvincular não gravam');
    assert.equal(await l.evaluate(() => refOp({ k: 'vinculo', cod: null, ponto: '7' })), '7');
    await l.evaluate(async () => {
      document.querySelectorAll('#toasts .toast').forEach(t => t.remove());
      Store.test = false; Store.dir = {}; Store.perm = true; Store.save = async () => { };
      await vincularEq('EQ98', '7');
    });
    assert.ok((await l.locator('#toasts .toast').allInnerTexts()).some(t => t.includes('Ainda não gravado.')));
    ok('M6 auditoria do ponto sem equipamento aponta o ponto; desistência da espera avisa "Ainda não gravado."');

    // F
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
