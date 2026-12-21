// Plataforma 1.8.120 · Meu espaço, fase 5 (docs/PLANO-MEU-ESPACO.md). Demonstração, dados fictícios. Prova:
//  1. decisões do projeto: registrar na ficha e sair no relatório do projeto;
//  2. entregas com métrica: diferença = depois − antes; totais por unidade; métrica sem unidade não soma; número inválido recusado;
//  3. diário de trabalho e nota privada: só a pessoa vê; fora dos relatórios, da busca e dos exports.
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
    await f.waitForFunction(() => window.vacPagina && vacPagina.pronto() && location.hash.startsWith('#aba='), null, { timeout: 60000 });   // '#aba=' só aparece depois que a casca abre a aba inicial; antes disso ela desfaz o ir('proj')
    const topo = () => p.evaluate(() => scrollTo(0, 0)), ok = () => f.locator('.mod-bg [data-ok]').last().evaluate(b => b.click());

    await f.evaluate(() => {
      vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') });
      Store.commit({ k: 'proj', it: { id: 'PJ-T1', nome: 'Reduzir setup (fictício)', objetivo: '', dono: '', donoId: '9001', prazo: null, status: 'ativo' } });
      Store.commit({ k: 'proj', it: { id: 'PJ-T2', nome: 'Reduzir scrap (fictício)', objetivo: '', dono: '', donoId: '9001', prazo: null, status: 'ativo' } });
      Store.commit({ k: 'nova', a: { id: 'N-1', titulo: 'Ação com nota (fictícia)', descricao: '', status: 'em andamento', prioridade: 'media', responsavel: vacPessoa.nome('9001', ''), responsavelId: '9001', apoios: [], apoiosIds: [], prazo: '2026-12-20', criadaEm: '2026-11-20T10:00:00Z', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], projeto: 'PJ-T1' } }, { silencio: true });
      App.projSel = 'PJ-T1'; ir('proj');
    }); await topo();

    // 1. decisão
    /* a primeira montagem da página pode voltar para Ações depois do ir('proj') (mesmo caso do meu-espaco-f2/f4): insiste até o projeto aparecer */
    await f.waitForFunction(() => { if (document.querySelector('#pjDec')) return true; App.projSel = 'PJ-T1'; if (App.tab !== 'proj') ir('proj'); else render(); return false; }, null, { timeout: 30000, polling: 300 });
    await f.fill('#pjDec', 'Trocar o fornecedor da ferramenta (fictício)'); await f.press('#pjDec', 'Enter');
    await f.waitForFunction(() => (Store.data.projetos.find(p => p.id === 'PJ-T1').decisoes || []).length === 1);
    const dec = await f.evaluate(() => Store.data.projetos.find(p => p.id === 'PJ-T1').decisoes[0]);
    assert.equal(dec.porId, '9001', 'decisão guarda quem decidiu pelo ID');
    console.log('ok decisão registrada no projeto, com quem pelo ID');
    // revisão do Codex (PR 216): perfil sem "lançar" não registra decisão nem pelo Enter, nem entrega
    const sem = await f.evaluate(async () => {
      const v0 = window.vacPode; window.vacPode = (m, fn) => fn !== 'lancar'; render(); await new Promise(r => setTimeout(r, 50));
      const inp = document.querySelector('#pjDec'), r = { campo: inp.disabled };
      inp.disabled = false; inp.value = 'Decisão proibida (fictícia)'; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      formEntrega(Store.data.projetos.find(p => p.id === 'PJ-T1')); document.querySelector('#enT').value = 'Entrega proibida'; document.querySelector('.mod-bg [data-ok]').click(); await new Promise(r => setTimeout(r, 50));
      const pj = Store.data.projetos.find(p => p.id === 'PJ-T1'); r.dec = (pj.decisoes || []).length; r.ent = (pj.entregas || []).length;
      document.querySelector('.mod-bg')?.remove(); window.vacPode = v0; render(); return r;
    });
    assert.deepEqual(sem, { campo: true, dec: 1, ent: 0 }, 'sem lançar: campo travado e nada gravado, nem pelo Enter');
    console.log('ok perfil sem "lançar" não registra decisão (nem pelo Enter) nem entrega');

    // 2. entregas
    const ent = async (titulo, u, b, d) => { await topo(); await f.click('#pjEnt'); await f.fill('#enT', titulo); await f.fill('#enU', u); await f.fill('#enB', b); await f.fill('#enD', d); await ok(); };
    await ent('Setup da Tullip (fictício)', 'min', '48', '30');
    await ent('Setup da Kallfass (fictício)', 'min', '40', '35,5');
    await ent('Treinamento (fictício)', '', '2', '10');
    await topo(); await f.click('#pjEnt'); await f.fill('#enT', 'Número errado (fictício)'); await f.fill('#enB', 'quarenta'); await ok();
    assert.equal(await f.evaluate(() => Store.data.projetos.find(p => p.id === 'PJ-T1').entregas.length), 3, 'número inválido recusado');
    await f.evaluate(() => document.querySelector('.mod-bg')?.remove());
    await f.evaluate(() => { App.projSel = 'PJ-T2'; render(); }); await ent('Scrap da linha (fictício)', '%', '3,2', '2,7');
    await f.evaluate(() => { App.pjVis = 'port'; render(); });
    const tot = await f.$$eval('#pfTot tr', L => L.slice(1).map(tr => [...tr.cells].map(c => c.textContent)));
    assert.deepEqual(tot, [['min', '2', '-22,5'], ['%', '1', '-0,5']], 'totais por unidade; a entrega sem unidade fica fora');
    assert.match(await f.locator('#main').innerText(), /1 entrega\(s\) sem unidade: listadas, mas fora dos totais/);
    console.log('ok portfólio: diferença depois − antes, totais por unidade, sem unidade não soma, número inválido recusado');

    // relatório do projeto com decisões e entregas
    const doc = await f.evaluate(() => docRel({ modelo: 'projeto', projeto: 'PJ-T1' }));
    assert.ok(doc.blocos.find(b => b.titulo === 'Decisões').linhas.some(l => /Trocar o fornecedor/.test(l[1])));
    assert.deepEqual(doc.blocos.find(b => b.titulo === 'Entregas e métricas').linhas[0].slice(0, 6), ['Setup da Tullip (fictício)', '—', 'min', '48', '30', '-18']);
    console.log('ok relatório do projeto com decisões e entregas');

    // 3. diário e nota privada
    await f.evaluate(() => { App.pjVis = 'lista'; App.euVis = 'diario'; ir('eu'); }); await topo();
    await f.fill('#diTxt', 'Conversa difícil com o fornecedor (fictício, privado)'); await f.selectOption('#diAc', 'N-1'); await f.click('#diAdd');
    await f.waitForFunction(() => (pesDe().diario || []).length === 1);
    await f.evaluate(() => { App.sel = 'N-1'; App.f.fechadas = true; ir('acoes'); });
    await f.fill('#notaTxt', 'Nota só minha (fictícia, privada)'); await f.click('#notaGrava');
    await f.waitForFunction(() => ((pesDe().notas || {})['N-1'] || {}).txt === 'Nota só minha (fictícia, privada)');
    const vaza = await f.evaluate(() => {
      const docs = ['status', 'executivo', 'entregas', 'suporte'].map(m => JSON.stringify(docRel({ modelo: m }))).concat([JSON.stringify(docRel({ modelo: 'atividade', acao: 'N-1' })), JSON.stringify(docRel({ modelo: 'projeto', projeto: 'PJ-T1' }))]).join(' ');
      const ex = JSON.stringify(calcExports(Store.data)), busca = PAGE.busca('privad').length;
      vacPessoa.eu = () => ({ id: '1001', nome: '' }); const outro = [(pesDe().diario || []).length, Object.keys(pesDe().notas || {}).length]; vacPessoa.eu = () => ({ id: '9001', nome: '' });
      return { rel: /privad/.test(docs), ex: /privad/.test(ex), busca, outro };
    });
    assert.deepEqual(vaza, { rel: false, ex: false, busca: 0, outro: [0, 0] }, 'diário e nota privada fora dos relatórios, dos exports e da busca; outra pessoa não vê');
    console.log('ok diário e nota privada só da pessoa, fora dos relatórios, da busca e dos exports');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
