// Plataforma 1.8.115 · ST-PRIO (decisão do responsável, 28/11/2026, Meu espaço fase 1). Demonstração, dados fictícios. Prova:
//  1. as ações têm as situações Em validação e Suspensa e a prioridade Crítica (formulário, quadro e botões do detalhe);
//  2. as duas situações são abertas; a suspensa com prazo vencido não é atrasada nem pendência de vencida; a em validação vencida é;
//  3. a ordem crítica → alta da Reunião diária está em core.test.mjs (ST-PRIO).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inic');
    const f = await (await p.locator('iframe[title="Módulo Iniciativas / Ações"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina && vacPagina.pronto(), null, { timeout: 60000 });

    const r = await f.evaluate(() => {
      const nova = (id, status, prioridade) => Store.commit({ k: 'nova', a: { id, titulo: 'Ação ' + id + ' (fictícia)', descricao: '', status, prioridade, responsavel: 'J. Lima', responsavelId: '', apoios: [], apoiosIds: [], prazo: '2026-11-20', prazoOriginal: '2026-11-20', criadaEm: '2026-11-10T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [] } }, { silencio: true });
      nova('AC-SUSP', 'suspensa', 'media'); nova('AC-VAL', 'em validação', 'critica');
      const ex = calcExports(Store.data), A = id => ex.acoes.find(a => a.id === id), pend = id => ex.pendencias.filter(x => x.id === id).map(x => x.tipo);
      return { st: STATUS.map(s => s[0]), pr: PRIO.map(s => s[0]), ab: [aberta(A('AC-SUSP')), aberta(A('AC-VAL'))],
        atr: [A('AC-SUSP').atrasada, A('AC-VAL').atrasada], pend: [pend('AC-SUSP'), pend('AC-VAL')], pri: A('AC-VAL').prioridade };
    });
    assert.deepEqual(r.st, ['a fazer', 'em andamento', 'aguardando', 'em validação', 'suspensa', 'concluída', 'cancelada']);
    assert.deepEqual(r.pr, ['critica', 'alta', 'media', 'baixa']);
    assert.deepEqual(r.ab, [true, true], 'em validação e suspensa são abertas');
    assert.deepEqual(r.atr, [false, true], 'suspensa vencida não é atrasada; em validação vencida é');
    assert.deepEqual(r.pend, [[], ['acaoVencida']], 'suspensa fora das pendências de prazo');
    assert.equal(r.pri, 'critica');
    console.log('ok situações Em validação e Suspensa (abertas; suspensa não vence) e prioridade Crítica nos exports');

    // tela: quadro com as colunas novas, pílula crítica e botões do detalhe
    await f.evaluate(() => { App.vis = 'quadro'; App.sel = 'AC-VAL'; ir('acoes'); });
    const cols = await f.$$eval('.quadro .col', L => L.map(x => x.dataset.col));
    assert.deepEqual(cols, ['a fazer', 'em andamento', 'aguardando', 'em validação', 'suspensa', 'concluída']);
    assert.match(await f.locator('[data-ac="AC-VAL"]').first().innerText(), /crítica/);
    assert.equal(await f.locator('#det [data-st="suspensa"]').count(), 1); assert.equal(await f.locator('#det [data-st="em validação"]').count(), 0, 'já está em validação');
    await f.click('#det [data-st="suspensa"]');
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'AC-VAL').status === 'suspensa');
    assert.equal(await f.evaluate(() => atrasada(Store.data.acoes.find(a => a.id === 'AC-VAL'))), false);
    console.log('ok quadro com Em validação e Suspensa; pílula crítica; botão Suspender grava a situação');
    const opts = await f.evaluate(() => { formAcao(null, {}); const o = [...document.querySelectorAll('#aP option')].map(x => x.value); document.querySelector('.modal-bg, .bg')?.remove(); return o; });
    assert.deepEqual(opts, ['critica', 'alta', 'media', 'baixa'], 'formulário com a prioridade crítica');
    console.log('ok formulário da ação com a prioridade Crítica');
    // Administração (revisão do Codex, PR 211): Pendências e ações e Reunião diária com as duas situações novas
    const p2 = await ctx.newPage(); p2.on('pageerror', e => erros.push(e.message)); await p2.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    await p2.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const g = await (await p2.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await g.waitForFunction(() => typeof MOD !== 'undefined' && MOD.data && typeof filaItens === 'function' && typeof reuDados === 'function', null, { timeout: 60000 });
    const adm = await g.evaluate(() => {
      const ac = (id, status) => ({ id, titulo: 'Ação ' + id + ' (fictícia)', status, prioridade: 'media', responsavel: '', apoios: [], apoiosIds: [], prazo: '2026-11-20', atrasada: status !== 'suspensa', origem: { tipo: 'manual' }, vinculos: [], checklist: [0, 0] });
      MOD.data.inic = { ...(MOD.data.inic || {}), ex: { exportsVersion: 1, acoes: [ac('AC-VAL', 'em validação'), ac('AC-SUSP', 'suspensa')], pendencias: [], kpis: [] } };
      const F = filaItens().filter(x => x.mod === 'inic' && x.tipo === 'acao'), r = reuDados('2026-11-26', 'dia');
      return { ids: F.map(x => x.id).sort(), atr: F.filter(x => x.atrasada).map(x => x.id), ac: r.ac && { atr: r.ac.atr, abertas: r.ac.abertas } };
    });
    assert.deepEqual(adm, { ids: ['AC-SUSP', 'AC-VAL'], atr: ['AC-VAL'], ac: { atr: 1, abertas: 2 } }, 'Administração: as duas abertas; só a em validação vencida é atrasada');
    console.log('ok Administração: Pendências e ações e Reunião diária com Em validação e Suspensa (a suspensa não atrasa)');
    await p2.close();
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
