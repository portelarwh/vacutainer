// Plataforma 1.8.117 · Meu espaço, fase 2 (docs/PLANO-MEU-ESPACO.md). Demonstração, dados fictícios. Prova:
//  1. Meu dia: ☀ põe a atividade no dia; sugestões (atrasada, em risco, suporte); concluir na Ações muda o Meu dia, a matriz e o calendário;
//  2. caixa de entrada: guardar, virar atividade pessoal e descartar;
//  3. matriz: automático (urgente = atrasada/≤3 dias; importante = crítica/alta), ajuste U/I e ↺;
//  4. calendário do mês e da semana com prazo, feita e suporte; navegação;
//  5. filtros salvos na aba Ações;
//  6. o bloco pessoal fica fora dos exports e da busca, e só a própria pessoa vê;
//  7. 360 px e 1440 px sem rolagem horizontal da página.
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
    const topo = () => p.evaluate(() => scrollTo(0, 0));   /* as janelas abrem no alto do módulo */

    await f.evaluate(() => {
      vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') });
      const nova = (id, extra) => Store.commit({ k: 'nova', a: { id, titulo: 'Atividade ' + id + ' (fictícia)', descricao: '', status: 'em andamento', prioridade: 'media', responsavel: vacPessoa.nome('9001', ''), responsavelId: '9001', apoios: [], apoiosIds: [], prazo: '2026-12-20', prazoOriginal: '2026-12-20', criadaEm: '2026-11-26T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'pessoal' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], ...extra } }, { silencio: true });
      nova('G-HOJE', { prazo: '2026-12-10', prioridade: 'alta' });
      nova('G-ATR', { prazo: '2026-11-25' });
      nova('G-RISCO', { prazo: '2026-11-28', prioridade: 'critica' });
      nova('G-LONGE', { prazo: '2026-12-15', prioridade: 'baixa' });
      App.euVis = 'painel'; ir('eu');
    });

    // 1. Meu dia
    /* a primeira montagem da página pode voltar para Ações depois do ir('eu') (mesmo caso do minha-area; reprovou na CI do PR 220): reabre até o painel aparecer */
    /* reprovou de novo na CI do PR 221: o painel apareceu e foi redesenhado antes do clique. O clique vai dentro da mesma verificação, quando o
       botão existe, e repete até a atividade entrar no Meu dia */
    await f.waitForFunction(() => { if (meuDiaIds().includes('G-HOJE')) return true; const bt = document.querySelector('[data-eudia="G-HOJE"]'); if (bt) bt.click(); else if (App.tab !== 'eu') { App.euVis = 'painel'; ir('eu'); } return false; }, null, { timeout: 30000, polling: 300 });
    /* idem: a volta para Ações pode vir depois do Meu dia; reprovou na CI da main a3c5b77 */
    await f.waitForFunction(() => { if (document.querySelector('[data-euvis="dia"]')) return true; if (App.tab !== 'eu') { App.euVis = 'painel'; ir('eu'); } return false; }, null, { timeout: 30000, polling: 300 });
    await f.click('[data-euvis="dia"]');
    let tela = await f.locator('#main').innerText();
    assert.match(tela, /Sugestões para hoje/); assert.match(tela, /Atividade G-ATR/); assert.match(tela, /Atividade G-RISCO/);
    assert.match(await f.locator('.sec2', { hasText: 'Meu dia ·' }).first().innerText(), /Atividade G-HOJE/);
    assert.match(await f.locator('[data-euvis="dia"]').innerText(), /Meu dia \(1\)/);
    console.log('ok Meu dia: ☀ põe a atividade no dia; sugestões atrasada e em risco');

    // revisão do Codex (PR 213): a lista do dia anterior não se perde ao marcar a primeira atividade de hoje; concluída às 22:30 é do dia na planta
    const ant = await f.evaluate(() => {
      Store.commit({ k: 'pes', pid: '9001', dia: 'del', data: hoje(), ac: 'G-HOJE' });
      const X = Store.data.pessoal['9001']; X.meuDia = { dia: '2026-11-26', ids: ['G-LONGE'] }; delete X.meuDiaAnt;   /* ontem: G-LONGE no Meu dia */
      Store.commit({ k: 'pes', pid: '9001', dia: 'add', data: hoje(), ac: 'G-HOJE' }); render();
      return { ant: (pesDe().meuDiaAnt || {}).ids, txt: document.querySelector('#main').innerText.includes('1 atividade(s) do dia 26/11/2026 continuam abertas'), dz: diaDe('2026-11-30T01:30:00Z') };
    });
    assert.deepEqual(ant, { ant: ['G-LONGE'], txt: true, dz: '2026-11-29' }, 'lista de ontem guardada até trazer; 22:30 de domingo em São Paulo é domingo');
    await f.click('#euTrazer');
    assert.deepEqual(await f.evaluate(() => [meuDiaIds().slice().sort(), !!pesDe().meuDiaAnt]), [['G-HOJE', 'G-LONGE'], false], 'Trazer para hoje leva as de ontem e limpa o aviso');
    await f.evaluate(() => { Store.commit({ k: 'pes', pid: '9001', dia: 'del', data: hoje(), ac: 'G-LONGE' }); render(); });
    console.log('ok lista do dia anterior guardada até trazer; data da conclusão no fuso da planta');

    // 3. matriz automática e ajuste
    await f.click('[data-euvis="matriz"]');
    const q = () => f.$$eval('.mq', L => L.map(x => [...x.querySelectorAll('.mqi')].map(i => i.dataset.ac).filter(id => /^G-/.test(id)).sort()));
    assert.deepEqual(await q(), [['G-RISCO'], ['G-HOJE'], ['G-ATR'], ['G-LONGE']], 'automático: urgente×importante');
    await f.click('[data-mzi="G-LONGE"]');
    await f.waitForFunction(() => (pesDe().matriz || {})['G-LONGE']);
    assert.deepEqual((await q())[1], ['G-HOJE', 'G-LONGE'], 'I liga importante');
    await f.click('[data-mzx="G-LONGE"]'); await f.waitForFunction(() => !(pesDe().matriz || {})['G-LONGE']);
    console.log('ok matriz urgente × importante: automático, ajuste e volta ao automático');

    // 4. calendário
    await f.click('[data-euvis="cal"]');
    let cal = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('.cal .cd')].map(c => [c.dataset.dia, [...c.querySelectorAll('.ci')].map(i => i.dataset.ac)])));
    assert.ok(cal['2026-11-25'].includes('G-ATR') && cal['2026-11-28'].includes('G-RISCO') && cal['2026-12-01'] && !cal['2026-12-10'], 'mês de novembro com os prazos (a grade vai de segunda a domingo)');
    await f.click('[data-calnav="1"]'); cal = await f.evaluate(() => [...document.querySelectorAll('.cal .cd')].map(c => c.dataset.dia));
    assert.ok(cal.includes('2026-12-31'), 'próximo mês');
    await f.click('[data-calm="semana"]'); await f.click('[data-calnav="0"]');
    cal = await f.evaluate(() => [...document.querySelectorAll('.cal .cd')].map(c => c.dataset.dia));
    assert.deepEqual(cal, ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29'], 'semana de segunda a domingo');
    console.log('ok calendário do mês e da semana, com navegação');

    // 1b. concluir na Ações muda todas as visões
    await f.evaluate(() => { mudaStatus(Store.data.acoes.find(a => a.id === 'G-RISCO'), 'concluída'); render(); });
    cal = await f.evaluate(() => Object.fromEntries([...document.querySelectorAll('.cal .cd')].map(c => [c.dataset.dia, [...c.querySelectorAll('.ci')].map(i => i.textContent)])));
    assert.ok(cal['2026-11-27'].some(t => /^✓ Atividade G-RISCO/.test(t)) && !cal['2026-11-28'].some(t => /G-RISCO/.test(t)), 'calendário: sai do prazo e aparece como feita hoje');
    await f.click('[data-euvis="matriz"]'); assert.ok(!(await q()).flat().includes('G-RISCO'), 'matriz: só abertas');
    await f.click('[data-euvis="dia"]'); assert.doesNotMatch(await f.locator('.sec2', { hasText: 'Sugestões para hoje' }).innerText(), /G-RISCO/);
    console.log('ok concluir uma atividade muda o calendário, a matriz e o Meu dia');

    // 2. caixa de entrada
    await f.click('[data-euvis="caixa"]');
    await f.fill('#cxTxt', 'Pedir orçamento da peça (fictício)'); await f.press('#cxTxt', 'Enter');
    await f.fill('#cxTxt', 'Ideia descartável (fictícia)'); await f.click('#cxAdd');
    await f.waitForFunction(() => (pesDe().caixa || []).length === 2);
    const vazou = await f.evaluate(() => ({ ex: JSON.stringify(calcExports(Store.data)).includes('Pedir orçamento'), busca: PAGE.busca('Pedir orçamento').length }));
    assert.deepEqual(vazou, { ex: false, busca: 0 }, 'caixa de entrada fora dos exports e da busca');
    await f.locator('tr', { hasText: 'Ideia descartável' }).locator('[data-cxdel]').click();
    await f.locator('tr', { hasText: 'Pedir orçamento' }).locator('[data-cxvira]').click();
    await f.waitForFunction(() => !(pesDe().caixa || []).length);
    const vira = await f.evaluate(() => { const a = Store.data.acoes.find(x => x.titulo === 'Pedir orçamento da peça (fictício)'); return a && [a.origem.tipo, a.responsavelId, a.status]; });
    assert.deepEqual(vira, ['pessoal', '9001', 'a fazer']);
    console.log('ok caixa de entrada: guarda, vira atividade pessoal, descarta; fora dos exports e da busca');

    // 6. só a própria pessoa vê
    const outro = await f.evaluate(() => { vacPessoa.eu = () => ({ id: '1001', nome: vacPessoa.nome('1001', '') }); const r = { dia: meuDiaIds().length, cx: (pesDe().caixa || []).length, mz: Object.keys(pesDe().matriz || {}).length }; vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') }); return r; });
    assert.deepEqual(outro, { dia: 0, cx: 0, mz: 0 }, 'outra pessoa não vê o Meu dia nem a caixa');
    console.log('ok bloco pessoal só da própria pessoa');

    // 5. filtros salvos
    await f.evaluate(() => { App.f.origem = 'pessoal'; App.f.q = 'G-'; ir('acoes'); }); await topo();
    await f.click('#fSalvar'); await f.fill('#fsNome', 'Minhas pessoais'); await f.locator('button', { hasText: /^Salvar$/ }).last().evaluate(b => b.click());
    await f.waitForFunction(() => (pesDe().filtros || []).some(x => x.nome === 'Minhas pessoais'));
    await f.evaluate(() => { App.f.origem = ''; App.f.q = ''; App.fSel = ''; render(); });
    const fid = await f.evaluate(() => pesDe().filtros[0].id);
    await f.selectOption('#fSalvos', fid);
    assert.deepEqual(await f.evaluate(() => [App.f.origem, App.f.q]), ['pessoal', 'G-']);
    await f.click('#fApagar'); await f.waitForFunction(() => !(pesDe().filtros || []).length);
    console.log('ok filtros salvos: salvar, aplicar e apagar');

    // 7. larguras
    for (const w of [360, 1440]) {
      await p.setViewportSize({ width: w, height: 900 });
      for (const v of ['painel', 'dia', 'caixa', 'matriz', 'cal']) {
        await f.evaluate(x => { App.euVis = x; App.euCal = { modo: 'mes', ref: '2026-11-27' }; ir('eu'); }, v);
        const larg = await f.evaluate(() => [document.documentElement.scrollWidth, innerWidth, [...document.querySelectorAll('#main .seg')].filter(s => s.scrollWidth > s.clientWidth + 1).length]);
        assert.ok(larg[0] <= larg[1] + 1 && !larg[2], `${w}px · ${v}: sem rolagem horizontal e botões sem vazar (${larg})`);
      }
    }
    console.log('ok 360 px e 1440 px: as cinco visões sem rolagem horizontal');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
