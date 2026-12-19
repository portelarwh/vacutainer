// Plataforma 1.8.119 · Meu espaço, fase 4: Projetos (E15, parte 1) em Iniciativas. Demonstração, dados fictícios. Prova:
//  1. criar projeto (dono pelo ID), ligar ações pelo formulário e pela ficha (+ Ação do projeto);
//  2. progresso do projeto: média das ações sem as canceladas e sem as pessoais (método explícito); concluída 100; sem progresso conta 0;
//  3. exports com projetos e o campo projeto da ação (sem atividade pessoal);
//  4. relatório de um projeto (Outlook/PDF/Excel) com as ações e os próximos passos;
//  5. a página Projetos leva a Iniciativas › Projetos.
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
    const topo = () => p.evaluate(() => scrollTo(0, 0)), ok = sel => f.locator(sel).last().evaluate(b => b.click());

    // 1. criar projeto
    await f.evaluate(() => { vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') }); ir('proj'); });
    /* a primeira montagem da página pode voltar para Ações depois do ir('proj') (mesmo caso do meu-espaco-f2; reprovou na CI dos PRs 296 e 335): o teste insiste até o formulário abrir,
       com a checagem e o clique no mesmo passo (se a página voltar para Ações entre uma coisa e outra, tenta de novo em vez de esperar 30 s por um botão que sumiu) */
    await f.waitForFunction(() => { if (document.querySelector('#pjN')) return true; const b = document.querySelector('#pjNovo'); if (b) { b.click(); return false; } if (App.tab !== 'proj') ir('proj'); return false; }, null, { timeout: 30000, polling: 300 }); await topo();
    await f.fill('#pjN', 'Reduzir setup da linha (fictício)'); await f.fill('#pjO', 'Setup de 48 para 30 min (fictício)'); await f.fill('#pjZ', '2027-03-31');
    await ok('.mod-bg [data-ok]');
    await f.waitForFunction(() => (Store.data.projetos || []).length === 1);
    const pj = await f.evaluate(() => Store.data.projetos[0]);
    assert.equal(pj.nome, 'Reduzir setup da linha (fictício)'); assert.equal(pj.donoId, '9001', 'dono pelo ID da sessão');
    console.log('ok projeto criado com o dono pelo ID');

    // ligar ações
    /* mesma causa: a tela pode voltar para Ações logo depois de criar o projeto; checa e clica no mesmo passo e, se o botão não está, reabre a ficha do projeto */
    await f.waitForFunction(id => { const b = document.querySelector('[data-pjac]'); if (b) { b.click(); return true; } App.projSel = id; if (App.tab !== 'proj') ir('proj'); else render(); return false; }, pj.id, { timeout: 30000, polling: 300 });
    await f.fill('#aT', 'Padronizar ferramentas do setup (fictício)');
    assert.equal(await f.inputValue('#aPj'), pj.id, '+ Ação do projeto já vem com o projeto');
    await ok('.mod-bg [data-ok]');
    await f.waitForFunction(id => Store.data.acoes.some(a => a.projeto === id), pj.id);
    const r = await f.evaluate(id => {
      const nova = (aid, extra) => Store.commit({ k: 'nova', a: { id: aid, titulo: 'Ação ' + aid + ' (fictícia)', descricao: '', status: 'em andamento', prioridade: 'media', responsavel: 'J. Lima', responsavelId: '', apoios: [], apoiosIds: [], prazo: '2026-12-20', prazoOriginal: '2026-12-20', criadaEm: '2026-11-20T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], projeto: id, ...extra } }, { silencio: true });
      nova('P-CONC', { status: 'concluída', concluidaEm: '2026-11-25T10:00:00Z' });
      nova('P-60', { progresso: 60, proximosPassos: 'Testar no turno 2 (fictício)' });
      nova('P-CANC', { status: 'cancelada', progresso: 90 });
      nova('P-PES', { origem: { tipo: 'pessoal' }, responsavelId: '9001', progresso: 100 });
      nova('P-ATR', { prazo: '2026-11-20' });
      const ex = calcExports(Store.data), ep = ex.projetos.find(x => x.id === id);
      return { prog: progProj(id), res: resumoProj(id), ep: { progresso: ep.progresso, total: ep.total, atrasadas: ep.atrasadas, dono: ep.donoId }, acProj: ex.acoes.filter(a => a.projeto === id).map(a => a.id).sort() };
    }, pj.id);
    // ações contadas: a criada pela tela (0), P-CONC (100), P-60 (60), P-ATR (0) → 160/4 = 40; canceladas e pessoais fora
    assert.equal(r.prog, 40, 'progresso = média sem canceladas e sem pessoais: ' + JSON.stringify(r.res));
    assert.deepEqual([r.res.total, r.res.concluidas, r.res.abertas, r.res.atrasadas], [4, 1, 3, 1]);
    assert.deepEqual(r.ep, { progresso: 40, total: 4, atrasadas: 1, dono: '9001' });
    assert.ok(!r.acProj.includes('P-PES') && r.acProj.includes('P-CANC') && r.acProj.includes('P-60'), 'exports com o campo projeto; sem a pessoal');
    console.log('ok progresso do projeto 40% (média sem canceladas e sem pessoais); exports com projetos e o campo projeto');

    // ficha
    await f.evaluate(id => { App.projSel = id; ir('proj'); }, pj.id);
    const ficha = await f.locator('#pjDet').innerText();
    assert.match(ficha, /Progresso 40%/); assert.match(ficha, /Média de 4 ação/); assert.match(ficha, /pessoal, fora do progresso/);
    console.log('ok ficha do projeto com o método do progresso e as ações');

    // editar ação: trocar o projeto pelo formulário
    await f.evaluate(() => { formAcao(Store.data.acoes.find(a => a.id === 'P-ATR')); });
    await f.selectOption('#aPj', ''); await ok('.mod-bg [data-ok]');
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'P-ATR').projeto === null);
    assert.equal(await f.evaluate(id => progProj(id), pj.id), 53, 'sem P-ATR: (0+100+60)/3 = 53');
    console.log('ok o formulário da ação liga e desliga o projeto');

    // 4. relatório do projeto
    await f.evaluate(id => { App.projSel = id; ir('proj'); }, pj.id); await topo(); await f.click('[data-pjrel]');
    await f.waitForFunction(() => App.tab === 'eu' && App.euVis === 'rel' && App.euRel.modelo === 'projeto');
    const doc = await f.evaluate(() => docRel(App.euRel));
    assert.match(doc.titulo, /Reduzir setup da linha \(fictício\) · projeto/);
    assert.deepEqual(doc.blocos.map(b => b.titulo || b.tipo), ['kpis', 'Projeto', 'Ações do projeto', 'Decisões', 'Entregas e métricas', 'Próximos passos']);   /* decisões e entregas: fase 5 */
    assert.ok(doc.blocos.find(b => b.titulo === 'Próximos passos').linhas.some(l => /Testar no turno 2/.test(l[1])));
    console.log('ok relatório do projeto com ações e próximos passos');

    // revisão do Codex (PR 215): perfil sem "lançar" não cria nem edita projeto (botões travados e gravação recusada)
    const trava = await f.evaluate(async () => {
      const v0 = window.vacPode; window.vacPode = (m, fn) => fn !== 'lancar';
      App.projSel = Store.data.projetos[0].id; ir('proj'); await new Promise(r => setTimeout(r, 50));
      const r = { novo: document.querySelector('#pjNovo').disabled, ed: document.querySelector('[data-pjed]').disabled, ac: document.querySelector('[data-pjac]').disabled, n: Store.data.projetos.length };
      formProj(); document.querySelector('#pjN').value = 'Projeto proibido (fictício)'; document.querySelector('.mod-bg [data-ok]').click(); await new Promise(r => setTimeout(r, 50));
      r.depois = Store.data.projetos.length; document.querySelector('.mod-bg')?.remove(); window.vacPode = v0; render(); return r;
    });
    assert.deepEqual(trava, { novo: true, ed: true, ac: true, n: 1, depois: 1 }, 'sem lançar: botões travados e projeto não gravado');
    console.log('ok perfil sem "lançar": botões do projeto travados e gravação recusada');

    // 5. página Projetos
    await p.evaluate(() => { location.hash = '#/projetos'; });
    const g = await (await p.locator('iframe[title="Módulo Projetos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await g.waitForSelector('#pjAbrir', { timeout: 60000 });
    assert.match(await g.getAttribute('#pjAbrir', 'href'), /inic.*aba(=|%3D)proj/);
    console.log('ok a página Projetos leva a Iniciativas › Projetos');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
