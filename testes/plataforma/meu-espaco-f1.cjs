// Plataforma 1.8.116 · Meu espaço, fase 1 (docs/PLANO-MEU-ESPACO.md). Demonstração, dados fictícios. Prova:
//  1. progresso por peso: pesos 20/65/15 com as duas primeiras feitas → 85%; todos os pesos 0 → 0%; sem peso → etapas iguais; concluída → 100%;
//     o peso digitado no detalhe grava no item do checklist;
//  2. saúde: no prazo, em risco (até 3 dias), atrasada e suspensa; "sem atualização há 7 dias" (a suspensa não entra);
//  3. suporte com situação e impacto: resolvido sai do painel e do relatório, mas fica na ação e no histórico; reabrir mantém o histórico;
//  4. próximos passos e comentário para o relatório vão no relatório de status.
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
      vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') });
      const ck = (pesos, feitos) => pesos.map((p, i) => ({ id: 'c' + i, txt: 'Etapa ' + i, feito: feitos.includes(i), ...(p === undefined ? {} : { peso: p }) }));
      const nova = (id, extra) => Store.commit({ k: 'nova', a: { id, titulo: 'Atividade ' + id + ' (fictícia)', descricao: '', status: 'em andamento', prioridade: 'media', responsavel: vacPessoa.nome('9001', ''), responsavelId: '9001', apoios: [], apoiosIds: [], prazo: '2026-12-20', prazoOriginal: '2026-12-20', criadaEm: '2026-11-26T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'pessoal' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], ...extra } }, { silencio: true });
      nova('F-P1', { checklist: ck([20, 65, 15], [0, 1]) });
      nova('F-P2', { checklist: ck([0, 0], [0]) });
      nova('F-P3', { checklist: ck([undefined, undefined, undefined, undefined], [0]) });
      nova('F-RISCO', { prazo: '2026-11-29' });
      nova('F-ATR', { prazo: '2026-11-20' });
      nova('F-SUSP', { status: 'suspensa', prazo: '2026-11-20', criadaEm: '2026-11-01T10:00:00Z' });
      nova('F-VELHA', { criadaEm: '2026-11-10T10:00:00Z', proximosPassos: 'Ligar para o fornecedor (fictício)', comentarioPublico: 'Aguardando orçamento (fictício)' });
      const A = id => Store.data.acoes.find(a => a.id === id), s = id => (saudeA(A(id)) || [])[0];
      return { prog: ['F-P1', 'F-P2', 'F-P3'].map(id => progDeA(A(id))), conc: progDeA({ ...A('F-P1'), status: 'concluída' }),
        saude: ['F-P1', 'F-RISCO', 'F-ATR', 'F-SUSP'].map(s), velha: [parada7(A('F-VELHA')), parada7(A('F-SUSP')), parada7(A('F-P1'))] };
    });
    assert.deepEqual(r.prog, [85, 0, 25], 'pesos 20/65/15 → 85%; pesos zero → 0%; sem peso → etapas iguais (1 de 4)');
    assert.equal(r.conc, 100, 'concluída → 100%');
    assert.deepEqual(r.saude, ['noprazo', 'risco', 'atrasada', 'suspensa']);
    assert.deepEqual(r.velha, [true, false, false], 'sem atualização há 7 dias; a suspensa não entra');
    console.log('ok progresso por peso (85%, 0%, 25%, concluída 100%); saúde no prazo, em risco, atrasada, suspensa; sem atualização há 7 dias');

    // peso digitado no detalhe
    await f.evaluate(() => { App.sel = 'F-P3'; App.f.fechadas = true; ir('acoes'); });
    await f.fill('#det [data-ckpeso="c0"]', '70'); await f.locator('#det [data-ckpeso="c0"]').dispatchEvent('change');
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'F-P3').checklist[0].peso === 70);
    assert.equal(await f.evaluate(() => progDeA(Store.data.acoes.find(a => a.id === 'F-P3'))), 100, 'só a etapa com peso conta: 70 de 70');
    console.log('ok peso digitado no detalhe grava no checklist e muda o progresso');

    // Minha área: KPI, pílulas e suporte com situação
    await f.evaluate(() => ir('eu')); await p.evaluate(() => scrollTo(0, 0));   /* a janela abre no alto do módulo */
    let tela = await f.locator('#main').innerText();
    assert.match(tela, /Sem atualização\s*1/); assert.match(tela, /Em risco/); assert.match(tela, /sem atualização há 17 d/);
    await f.click('[data-eusup="F-P1"]'); await f.fill('#sTxt', 'Liberar a máquina para o teste (fictício)'); await f.selectOption('#sEst', 'atendimento'); await f.selectOption('#sImp', 'alto');
    await f.locator('button', { hasText: /^Gravar$/ }).last().evaluate(b => b.click());
    await f.waitForFunction(() => (Store.data.acoes.find(a => a.id === 'F-P1').suporte || {}).estado === 'atendimento');
    let doc = await f.evaluate(() => docEu());
    const sup = doc.blocos.find(b => b.titulo === 'Precisa de suporte'), and = doc.blocos.find(b => b.titulo === 'Em andamento');
    assert.deepEqual(sup.linhas.find(l => /F-P1/.test(l[0])).slice(2, 4), ['Em atendimento', 'Alto']);
    assert.ok(and.linhas.some(l => /F-VELHA/.test(l[0]) && /Ligar para o fornecedor/.test(l[4]) && /Aguardando orçamento/.test(l[4])), 'próximos passos e comentário no relatório');
    const fz = await f.evaluate(() => { Store.commit({ k: 'campos', ac: 'F-RISCO', f: { status: 'a fazer', proximosPassos: 'Começar pela medição (fictício)', comentarioPublico: 'Depende do turno 3 (fictício)' } }); return docEu().blocos.find(b => b.titulo === 'Próximas atividades').linhas.find(l => /F-RISCO/.test(l[0])); });
    assert.ok(fz && /Começar pela medição/.test(fz[3]) && /Depende do turno 3/.test(fz[3]), 'a fazer também leva próximos passos e comentário (revisão do Codex)');
    await f.evaluate(() => Store.commit({ k: 'campos', ac: 'F-RISCO', f: { status: 'em andamento', proximosPassos: '', comentarioPublico: '' } }));
    console.log('ok suporte em atendimento, impacto alto, no relatório; próximos passos e comentário no relatório');

    await p.evaluate(() => scrollTo(0, 0)); await f.click('[data-eusup="F-P1"]'); await f.locator('#sLimpa').evaluate(b => b.click());
    await f.waitForFunction(() => (Store.data.acoes.find(a => a.id === 'F-P1').suporte || {}).estado === 'resolvido');
    doc = await f.evaluate(() => docEu());
    const sup2 = doc.blocos.find(b => b.titulo === 'Precisa de suporte');
    assert.ok(!(sup2.linhas || []).some(l => /F-P1/.test(l[0])), 'resolvido sai do relatório');
    const hist = await f.evaluate(() => { const a = Store.data.acoes.find(x => x.id === 'F-P1'); mudaStatus(a, 'concluída'); mudaStatus(Store.data.acoes.find(x => x.id === 'F-P1'), 'em andamento');
      return { txt: Store.data.acoes.find(x => x.id === 'F-P1').suporte.txt, ev: Store.data.eventos.filter(e => e.acao === 'F-P1').map(e => e.tipo + ':' + (e.para || '')) }; });
    assert.equal(hist.txt, 'Liberar a máquina para o teste (fictício)', 'o pedido resolvido fica na ação');
    assert.ok(hist.ev.some(e => /^suporte:Em atendimento/.test(e)) && hist.ev.some(e => /^suporte:Resolvido/.test(e)) && hist.ev.includes('status:concluída') && hist.ev.includes('status:em andamento'), 'histórico mantido ao reabrir: ' + hist.ev.join(' | '));
    console.log('ok suporte resolvido sai do relatório e fica na ação e no histórico; reabrir mantém o histórico');

    // formulário: próximos passos e comentário
    await p.evaluate(() => scrollTo(0, 0)); await f.evaluate(() => { formAcao(Store.data.acoes.find(a => a.id === 'F-RISCO')); });
    await f.fill('#aNx', 'Conferir com a qualidade (fictício)'); await f.fill('#aCp', 'Em dia (fictício)');
    await f.locator('button', { hasText: /^Gravar$/ }).last().evaluate(b => b.click());
    await f.waitForFunction(() => Store.data.acoes.find(a => a.id === 'F-RISCO').proximosPassos === 'Conferir com a qualidade (fictício)');
    assert.equal(await f.evaluate(() => Store.data.acoes.find(a => a.id === 'F-RISCO').comentarioPublico), 'Em dia (fictício)');
    console.log('ok formulário grava próximos passos e comentário para o relatório');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
