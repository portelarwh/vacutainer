// Plataforma 1.8.114 · ATV-PES (pedido do responsável, 28/11/2026): Iniciativas › Minha área. Demonstração, dados fictícios. Prova:
//  1. sem login, a área pede para entrar; com o ID, mostra as ações da pessoa (responsável ou apoio) e as atividades pessoais dela;
//  2. a atividade pessoal só aparece para a própria pessoa (filtro por pessoa) e não entra nos exports da linha;
//  3. progresso e "Preciso de suporte" ficam na ação; o relatório de status da semana tem o feito, o em andamento, o próximo e o suporte,
//     sai no molde do Outlook e na impressão;
//  4. o líder (ADMIN/LIDER) vê o resumo da equipe da mesma área, sem o título da atividade pessoal dos outros.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')); const quadro = require('./quadro-pronto.cjs');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inic');
    /* espera a casca posicionar a aba inicial (iframe sem 'abrindo'): antes disso a troca para a Minha área podia ser desfeita depois de conferida (falha do CI em 22/12/2026, #364) */
    const f = await quadro(p, 'Módulo Iniciativas / Ações');
    await f.waitForFunction(() => window.vacPagina && vacPagina.pronto(), null, { timeout: 60000 });
    const entrar = id => f.evaluate(i => { window.__eu0 = window.__eu0 || vacPessoa.eu; vacPessoa.eu = () => ({ id: i, nome: i ? vacPessoa.nome(i, '') : '' }); ir('eu'); }, id);   /* a demonstração fixa a pessoa; aqui ela troca */

    await entrar('');   /* a primeira montagem da página pode voltar para Ações depois do ir('eu'): reabre até a Minha área aparecer */
    await f.waitForFunction(() => { if (App.tab !== 'eu') ir('eu'); return /Entre com o seu ID/.test(document.querySelector('#main').innerText); }, null, { timeout: 30000, polling: 200 });
    console.log('ok sem login: a Minha área pede ID e senha');

    const r = await f.evaluate(() => {
      const nova = (id, titulo, resp, extra = {}) => Store.commit({ k: 'nova', a: { id, titulo, descricao: '', status: 'em andamento', prioridade: 'media', responsavel: vacPessoa.nome(resp, ''), responsavelId: resp, apoios: [], apoiosIds: [], prazo: '2026-11-30', prazoOriginal: '2026-11-30', criadaEm: '2026-11-20T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'pessoal' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], ...extra } }, { silencio: true });
      nova('AC-EU-1', 'Preparar apresentação do mês (fictícia)', '9001');
      nova('AC-EU-2', 'Ligar para fornecedor (fictícia)', '9001', { status: 'concluída', concluidaEm: '2026-11-25T15:00:00Z' });
      nova('AC-OUTRO', 'Tarefa pessoal da Ana (fictícia)', '1001');
      Store.commit({ k: 'campos', ac: 'AC-OUTRO', f: { suporte: { txt: 'Liberar a linha para teste', de: 'Pessoa de demonstração', ate: '2026-11-29' } } }, { silencio: true });
      vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') }); ir('eu');
      return { ex: calcExports(Store.data).acoes ? calcExports(Store.data).acoes.filter(a => /^AC-EU|AC-OUTRO/.test(a.id)).length : JSON.stringify(calcExports(Store.data)).includes('AC-EU-1') ? 1 : 0 };
    });
    assert.equal(r.ex, 0, 'atividade pessoal fora dos exports da linha');
    await f.waitForFunction(() => { if (App.tab !== 'eu') ir('eu'); return /Minha área · /.test(document.querySelector('#main').innerText); }, null, { timeout: 30000, polling: 200 });   /* como acima: a página pode voltar para Ações depois do ir('eu'); espera a Minha área aparecer antes de ler */
    let tela = await f.locator('#main').innerText();
    assert.match(tela, /Minha área · Pessoa de demonstração/); assert.match(tela, /Preparar apresentação do mês/); assert.doesNotMatch(tela, /Tarefa pessoal da Ana/, 'a pessoal da Ana não aparece para outra pessoa');
    console.log('ok Minha área com o ID 9001: as atividades dela; a pessoal de outra pessoa não aparece; fora dos exports');

    // na aba Ações, a pessoal dos outros também não aparece
    const acoes = await f.evaluate(() => filtradas().map(a => a.id));
    assert.ok(acoes.includes('AC-EU-1') && !acoes.includes('AC-OUTRO'), 'Ações: só a própria atividade pessoal');

    // progresso e suporte
    await f.selectOption('[data-euprog="AC-EU-1"]', '60'); await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'AC-EU-1').progresso === 60);
    await f.click('[data-eusup="AC-EU-1"]'); await f.fill('#sTxt', 'Aprovação da gerência para os números'); await f.fill('#sDe', 'Ana Líder (TESTE)'); await f.fill('#sAte', '2026-11-28');
    await f.locator('button', { hasText: /^Gravar$/ }).last().evaluate(b => b.click());
    await f.waitForFunction(() => (Store.data.acoes.find(a => a.id === 'AC-EU-1').suporte || {}).txt === 'Aprovação da gerência para os números');
    tela = await f.locator('#main').innerText();
    assert.match(tela, /Precisam de suporte\s*1/); assert.match(tela, /Concluídas na semana\s*1/);
    assert.equal((tela.match(/Preparar apresentação do mês/g) || []).length, 1, 'cada atividade aparece uma vez no painel');
    console.log('ok progresso 60% e "Preciso de suporte" gravados na ação; seções do painel');

    // relatório
    await f.fill('#euCom', 'Semana focada no fechamento do mês (fictício).'); await f.locator('#euCom').dispatchEvent('input');
    const rel = await f.evaluate(async () => { const d = docEu(); const h = vacEmail.html(await vacEmail.deDoc(d, { img: false })); return { tit: d.titulo, per: d.periodo, blocos: d.blocos.map(b => b.titulo || b.tipo), h: h.length, tem: ['Preparar apresentação', 'Ligar para fornecedor', 'Aprovação da gerência', 'fechamento do mês'].map(x => h.includes(x)) }; });
    assert.match(rel.tit, /Status das atividades · Pessoa de demonstração/); assert.equal(rel.per, '23/11/2026 a 27/11/2026', 'semana: segunda a hoje');
    assert.deepEqual(rel.blocos, ['kpis', 'O que foi feito', 'Em andamento', 'Próximas atividades', 'Precisa de suporte']);   /* o comentário vai no topo do molde */
    assert.deepEqual(rel.tem, [true, true, true, true], 'o e-mail tem o feito, o em andamento, o suporte e o comentário');
    console.log('ok relatório da semana ' + rel.per + ': ' + rel.blocos.slice(1).join(', ') + '; molde do Outlook');
    const [pop] = await Promise.all([ctx.waitForEvent('page'), f.click('#euPrint')]); await pop.waitForLoadState();
    assert.match(await pop.content(), /Status das atividades/); await pop.close();
    console.log('ok Imprimir / PDF abre o relatório para imprimir');

    // líder: resumo da equipe da mesma área
    const eq = await f.locator('.sec2', { hasText: 'Minha equipe' }).innerText();
    assert.match(eq, /Ana Líder \(TESTE\)/); assert.match(eq, /Ana Líder \(TESTE\): atividade pessoal → Liberar a linha para teste/); assert.doesNotMatch(eq, /Tarefa pessoal da Ana/, 'sem o título da atividade pessoal dela');
    console.log('ok líder vê a equipe da área (contagens e pedidos de suporte), sem o título da atividade pessoal dos outros');

    // revisão do Codex (PR 210): a pessoal de outra pessoa também não aparece na busca, no detalhe nem nas contagens
    const vaz = await f.evaluate(() => { const b = PAGE.busca('Tarefa pessoal da Ana').length; App.sel = 'AC-OUTRO'; ir('acoes'); const det = !!document.querySelector('#det'), txt = document.querySelector('#main').innerText.includes('Tarefa pessoal da Ana'); App.sel = null; return { b, det, txt, nav: navHtml().includes('AC-OUTRO') }; });
    assert.deepEqual(vaz, { b: 0, det: false, txt: false, nav: false }, 'busca, detalhe e menu sem a pessoal da Ana');
    console.log('ok a pessoal de outra pessoa fica fora da busca e não abre o detalhe nem por seleção');
    // homônimo: o nome da sessão não identifica a pessoa, o ID da sessão sim
    await f.evaluate(() => { window.__dt = vacPessoa.deTexto; vacPessoa.deTexto = t => ({ nome: t, id: '' }); ir('eu'); });   /* dois cadastros com o mesmo nome: o nome não resolve o ID */
    await p.evaluate(() => scrollTo(0, 0)); await f.click('#euNova');   /* a janela abre no alto do módulo */ await f.fill('#aT', 'Atividade de homônimo (fictícia)');
    assert.equal(await f.inputValue('#aR'), 'Pessoa de demonstração');
    await f.locator('button', { hasText: /^Criar ação$/ }).last().evaluate(b => b.click());   /* a janela pode passar da altura da tela; a página principal rola */
    const nv = await f.evaluate(() => { const a = Store.data.acoes.find(x => x.titulo === 'Atividade de homônimo (fictícia)'); return a && { id: a.responsavelId, tipo: a.origem.tipo, meu: ehMeu(a, '9001') }; });
    await f.evaluate(() => { vacPessoa.deTexto = window.__dt; });
    assert.deepEqual(nv, { id: '9001', tipo: 'pessoal', meu: true }, 'a atividade pessoal nova guarda o ID da sessão');
    console.log('ok atividade pessoal nova guarda o ID da sessão mesmo com nome que não identifica a pessoa');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
