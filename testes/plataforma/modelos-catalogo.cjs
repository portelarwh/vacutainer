// Checklist e formulários · fase 1 · Task 1: catálogo com categorias criadas e pergunta da semente totalmente editável.
// Demonstração, dados fictícios. O que este teste prova:
//  1. {k:'cil',t:'cat'} cria categoria (idempotente; id da semente não cria outra; id inválido é ignorado) e ela vira opção do catálogo;
//  2. item novo numa categoria criada recebe <CAT>-101; ordem do catálogo e relatórios usam as categorias dinâmicas;
//  3. pergunta da semente edita texto, como fazer, responsável, tempo, nível, GMP, frequência e equipamento; código e categoria não mudam;
//  4. execução concluída guarda o catálogo avaliado: editar/desativar depois não muda nada nela;
//  5. o formulário Editar libera os campos de texto da semente e mantém a categoria travada; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNovoItem');

    // 1) categorias
    const c1 = await f.evaluate(() => {
      const ids0 = cilCats().map(c => c.id), sem0 = Store.data.cil && Store.data.cil.categorias;
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'ZZ', nome: '9 · Zona extra' } });
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'ZZ', nome: '9 · Zona extra' } });          // idempotente
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'LIM', nome: 'Outra' } });                    // semente: não cria outra
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'x', nome: 'inválida' } });                  // id inválido
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'ABCDE', nome: 'longa demais' } });
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'WW', nome: '  ' } });                        // sem nome
      const L = cilCats();
      return { ids0, sem0, ids: L.map(c => c.id), zz: L.find(c => c.id === 'ZZ'), nome: cilCatNome('ZZ'), lim: cilCatNome('LIM'), ord: cilOrd(), n: (Store.data.cil.categorias || []).length };
    });
    assert.deepEqual(c1.ids0, ['SEG', 'LIM', 'INS', 'LUB', 'CL', 'QUA', 'GMP', 'REG']); assert.equal(c1.sem0, undefined, 'sem operação, o bloco categorias não existe');
    assert.deepEqual(c1.ids, [...c1.ids0, 'ZZ']); assert.equal(c1.n, 1); assert.equal(c1.zz.ordem, 9); assert.equal(c1.zz.ativo, true);
    assert.equal(c1.nome, '9 · Zona extra'); assert.match(c1.lim, /Limpeza/); assert.equal(c1.ord.ZZ, 9); assert.equal(c1.ord.SEG, 1);
    console.log('ok categoria criada (idempotente; semente e id inválido não criam)');

    // 2) item novo numa categoria criada
    const c2 = await f.evaluate(() => {
      const k = cilCriarItem({ cat: 'ZZ', o: 'Conferir a zona extra', como: 'Olhar', crit: 'Limpa', resp: 'Operador', min: 4, nivel: 1, gmp: false });
      const i = cilItens(null, true).find(x => x.chave === k), todos = cilItens(null, true), ult = todos[todos.length - 1];
      return { k: !!k, id: i && i.id, ult: ult.id, val: cilItemValidar({ cat: 'ZZ', o: 'abc', min: 1, nivel: 1 }), valRuim: cilItemValidar({ cat: 'NAO', o: 'abc', min: 1, nivel: 1 }),
        sec: cilPaginas({ nivel: 3, itens: {}, cl: {} }).flat().filter(b => b.k === 'sec').map(b => b.t) };
    });
    assert.equal(c2.id, 'ZZ-101'); assert.equal(c2.ult, 'ZZ-101', 'a categoria nova vem depois das da semente'); assert.equal(c2.val, ''); assert.equal(c2.valRuim, 'Escolha a categoria');
    assert.ok(c2.sec.some(t => /Zona extra/.test(t)), 'folha A4 traz a seção da categoria criada: ' + c2.sec);
    console.log('ok item novo ZZ-101 na categoria criada, no catálogo e na folha');

    // 3) pergunta da semente: edita tudo, menos código e categoria
    const c3 = await f.evaluate(() => {
      const a = cilItens(null, true).find(i => i.id === 'LIM-01');
      const r = cilEditarItem('LIM-01', { ...a, o: 'Atividade reescrita', como: 'Novo modo', resp: 'Manutenção', min: a.min + 2, nivel: 2, gmp: true, vezes: 2, periodo: 'semana', crit: 'Novo critério', equip: 'SILICA', cat: 'SEG', id: 'XXX-01' });
      const b = cilItens(null, true).find(i => i.id === 'LIM-01'), h = Store.data.cil.historico.slice(-1)[0];
      return { r, o: b.o, como: b.como, resp: b.resp, min: b.min - a.min, nivel: b.nivel, gmp: b.gmp, vezes: b.vezes, periodo: b.periodo, crit: b.crit, equip: b.equip, cat: b.cat, id: b.id, n: cilItens(null, true).filter(i => i.id === 'LIM-01' || i.id === 'XXX-01').length, hk: Object.keys(h.mudou).sort() };
    });
    assert.ok(c3.r > 0); assert.equal(c3.o, 'Atividade reescrita'); assert.equal(c3.como, 'Novo modo'); assert.equal(c3.resp, 'Manutenção'); assert.equal(c3.min, 2); assert.equal(c3.nivel, 2);
    assert.equal(c3.gmp, true); assert.equal(c3.vezes, 2); assert.equal(c3.periodo, 'semana'); assert.equal(c3.crit, 'Novo critério'); assert.equal(c3.equip, 'SILICA');
    assert.equal(c3.cat, 'LIM', 'categoria não muda'); assert.equal(c3.id, 'LIM-01'); assert.equal(c3.n, 1); assert.ok(c3.hk.includes('o') && c3.hk.includes('resp') && !c3.hk.includes('cat'));
    console.log('ok pergunta da semente editada em todos os campos (código e categoria fixos, de → para no histórico)');

    // 4) execução concluída guarda o catálogo avaliado
    const c4 = await f.evaluate(() => {
      const itens = cilItens(), ex = { id: 'EX-T1', nivel: 1, dia: '2026-12-02', turno: '3', status: 'concluida', inicio: '2026-12-02T08:00', fim: '2026-12-02T09:00', equipe: 3, itens: {}, cl: {}, catalogo: itens.filter(i => +i.nivel <= 1).map(i => ({ ...i })) };
      for (const i of ex.catalogo) ex.itens[i.id] = { v: 'ok' };
      Store.data.cil.execucoes.push(ex);
      const antes = JSON.stringify(cilResumo(ex)), id = ex.catalogo[0].id, o0 = ex.catalogo[0].o;
      cilEditarItem(id, { ...cilItens(null, true).find(i => i.id === id), o: 'Texto mudado depois', min: 55 });
      cilEditarItem(id, { ...cilItens(null, true).find(i => i.id === id), ativo: false });
      const g = Store.data.cil.execucoes.find(x => x.id === 'EX-T1');
      return { igual: antes === JSON.stringify(cilResumo(g)), o: g.catalogo[0].o === o0 };
    }).catch(e => ({ erro: String(e) }));
    assert.ok(!c4.erro, c4.erro);
    assert.equal(c4.igual, true, 'resumo da execução concluída não muda'); assert.equal(c4.o, true, 'catálogo instantâneo mantém o texto original');
    console.log('ok execução concluída mantém o catálogo avaliado');

    // 5) formulário Editar: texto da semente liberado, categoria travada
    const c5 = await f.evaluate(() => {
      const box = document.createElement('div'); box.innerHTML = cilFormHtml({ id: 'LIM-02' }); document.body.appendChild(box);
      const dis = s => box.querySelector(s).disabled, r = { o: dis('#cilNfO'), como: dis('#cilNfComo'), resp: dis('#cilNfResp'), cat: dis('#cilNfCat'), opcoes: [...box.querySelectorAll('#cilNfCat option')].map(x => x.value) };
      box.remove(); return r;
    });
    assert.equal(c5.o, false); assert.equal(c5.como, false); assert.equal(c5.resp, false); assert.equal(c5.cat, true); assert.ok(c5.opcoes.includes('ZZ'), 'categoria criada vira opção');
    console.log('ok formulário Editar: atividade, como fazer e responsável liberados; categoria travada; categoria criada é opção');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
