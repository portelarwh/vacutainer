// Plataforma 1.8.118 · Meu espaço, fase 3: central de relatórios (docs/PLANO-MEU-ESPACO.md). Demonstração, dados fictícios. Prova:
//  1. modelos e seções: status, executivo, entregas, suporte e uma atividade; desmarcar seção tira o bloco;
//  2. período relativo: semana anterior e mês anterior calculados na hora; período vazio mostra "Nada no período.";
//  3. emitir (Outlook, PDF, Excel) guarda no histórico os dados do relatório; editar a atividade depois não muda o que foi emitido;
//  4. preset guarda o período relativo; comparação dos indicadores com um relatório anterior;
//  5. o histórico e os presets ficam fora dos exports e só a própria pessoa vê; a prévia fica numa moldura sem scripts.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', permissions: ['clipboard-read', 'clipboard-write'] }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inic');
    const f = await (await p.locator('iframe[title="Módulo Iniciativas / Ações"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina && vacPagina.pronto(), null, { timeout: 60000 });
    const topo = () => p.evaluate(() => scrollTo(0, 0));

    const r = await f.evaluate(() => {
      vacPessoa.eu = () => ({ id: '9001', nome: vacPessoa.nome('9001', '') });
      const nova = (id, extra) => Store.commit({ k: 'nova', a: { id, titulo: 'Atividade ' + id + ' (fictícia)', descricao: 'Descrição ' + id, status: 'em andamento', prioridade: 'media', responsavel: vacPessoa.nome('9001', ''), responsavelId: '9001', apoios: [], apoiosIds: [], prazo: '2026-12-20', prazoOriginal: '2026-12-20', criadaEm: '2026-11-01T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'pessoal' }, vinculos: [], checklist: [{ id: 'c1', txt: 'Etapa 1', feito: true, peso: 30 }, { id: 'c2', txt: 'Etapa 2', feito: false, peso: 70 }], comentarios: [], evidencias: [], ...extra } }, { silencio: true });
      nova('H-ANT', { status: 'concluída', concluidaEm: '2026-11-18T15:00:00Z', comentarioPublico: 'Entregue antes do prazo (fictício)' });
      nova('H-OUT', { status: 'concluída', concluidaEm: '2026-10-20T15:00:00Z' });
      nova('H-AND', { prazo: '2026-11-28', suporte: { txt: 'Liberar a máquina (fictício)', estado: 'solicitado', impacto: 'alto', de: 'Ana Líder (TESTE)' } });
      const T = d => d.blocos.map(b => b.titulo || b.tipo);
      const s1 = docRel({ modelo: 'status', per: 'semana-1' }), m1 = docRel({ modelo: 'entregas', per: 'mes-1' }), vazio = docRel({ modelo: 'entregas', per: 'semana' });
      return {
        st: T(docRel({ modelo: 'status' })), ex: T(docRel({ modelo: 'executivo' })), en: T(docRel({ modelo: 'entregas' })), su: T(docRel({ modelo: 'suporte' })),
        at: T(docRel({ modelo: 'atividade', acao: 'H-AND' })), semKpi: T(docRel({ modelo: 'status', secoes: ['feito', 'suporte'] })),
        s1: [s1.periodo, s1.blocos.find(b => b.titulo === 'O que foi feito').linhas.map(l => l[0])], m1: [m1.periodo, m1.blocos.find(b => b.titulo === 'O que foi feito').linhas.map(l => l[0])],
        vazio: vazio.blocos.find(b => b.titulo === 'O que foi feito'),
        etapas: docRel({ modelo: 'atividade', acao: 'H-AND' }).blocos.find(b => b.titulo === 'Etapas').linhas
      };
    });
    assert.deepEqual(r.st, ['kpis', 'O que foi feito', 'Em andamento', 'Próximas atividades', 'Precisa de suporte']);
    assert.deepEqual(r.ex, ['kpis', 'Destaques', 'Riscos e atrasos', 'Precisa de suporte']);
    assert.deepEqual(r.en, ['kpis', 'O que foi feito']);
    assert.deepEqual(r.su, ['Precisa de suporte', 'Suporte resolvido no período']);
    assert.deepEqual(r.at, ['kpis', 'Detalhe', 'Etapas', 'Histórico']);
    assert.deepEqual(r.semKpi, ['O que foi feito', 'Precisa de suporte'], 'seção desmarcada sai');
    assert.deepEqual(r.s1, ['16/11/2026 a 22/11/2026', ['Atividade H-ANT (fictícia)']], 'semana anterior');
    assert.deepEqual(r.m1, ['01/10/2026 a 31/10/2026', ['Atividade H-OUT (fictícia)']], 'mês anterior');
    assert.deepEqual(r.vazio, { tipo: 'texto', titulo: 'O que foi feito', texto: 'Nada no período.' }, 'período vazio');
    assert.deepEqual(r.etapas, [['Etapa 1', '30', 'sim'], ['Etapa 2', '70', 'não']]);
    console.log('ok modelos, seções, semana anterior, mês anterior, período vazio e relatório de uma atividade');

    // tela: prévia, emitir, histórico
    // A casca põe o módulo na aba dela (acoes) uma vez, quando sabe que ele está pronto, e só então mostra o quadro. Navegar antes disso, por dentro do quadro ainda
    // oculto, era desfeito (CI de 02/01/2027). Espera o quadro à vista e, depois de navegar, a casca na mesma aba (o endereço dela acompanha o módulo)
    await p.waitForFunction(() => { const q = document.querySelector('iframe[title="Módulo Iniciativas / Ações"]'); return !!q && getComputedStyle(q).visibility === 'visible'; }, null, { timeout: 60000 });
    await f.evaluate(() => { App.euVis = 'rel'; App.euRel = null; ir('eu'); }); await topo();
    await p.waitForFunction(() => /[?&]tab=eu(&|$)/.test(location.hash), null, { timeout: 30000 });
    await f.waitForFunction(() => App.tab === 'eu' && /Status das atividades/.test(document.querySelector('#relPrev')?.srcdoc || ''));
    assert.equal(await f.getAttribute('#relPrev', 'sandbox'), '', 'prévia numa moldura sem scripts');
    await f.selectOption('#relPer', 'semana-1');
    await f.click('[data-relsai="outlook"]');
    await f.waitForFunction(() => (pesDe().relatorios || []).length === 1);
    const [dl] = await Promise.all([p.waitForEvent('download'), f.click('[data-relsai="xlsx"]')]);
    assert.match(dl.suggestedFilename(), /^status-2026-11-22\.xlsx$/);
    await f.waitForFunction(() => (pesDe().relatorios || []).length === 2);
    const h = await f.evaluate(() => pesDe().relatorios.map(x => [x.saida, x.cfg.per, x.per.ini, x.per.fim, x.versaoMolde, x.doc.titulo]));
    assert.deepEqual(h[0].slice(0, 5), ['outlook', 'semana-1', '2026-11-16', '2026-11-22', 1]);
    assert.equal(h[1][0], 'xlsx');
    console.log('ok prévia sem scripts; Outlook e Excel guardam o relatório no histórico com período, configuração e versão do molde');

    // snapshot não muda depois de editar
    await f.evaluate(() => Store.commit({ k: 'campos', ac: 'H-ANT', f: { titulo: 'Título mudado depois (fictício)' } }));
    const snap = await f.evaluate(() => pesDe().relatorios[0].doc.blocos.find(b => b.titulo === 'O que foi feito').linhas.map(l => l[0]));
    assert.deepEqual(snap, ['Atividade H-ANT (fictícia)'], 'o relatório emitido não muda');
    await f.evaluate(() => render()); await f.click('#relHist [data-relver]');
    await f.waitForFunction(() => /Atividade H-ANT \(fictícia\)/.test(document.querySelector('#relPrev')?.srcdoc || ''));
    console.log('ok "Ver" mostra o relatório como saiu, mesmo depois de editar a atividade');

    // revisão do Codex (PR 214): com "Ver", a saída envia o relatório como saiu; nenhuma seção marcada não vira todas; data do resolvido no fuso da planta
    await f.click('[data-relsai="outlook"]');
    await f.waitForFunction(() => (pesDe().relatorios || []).length === 3);
    assert.deepEqual(await f.evaluate(() => pesDe().relatorios[2].doc.blocos.find(b => b.titulo === 'O que foi feito').linhas.map(l => l[0])), ['Atividade H-ANT (fictícia)'], 'reenvio do relatório como saiu, não o de agora');
    const vz = await f.evaluate(async () => { const d = docRel({ modelo: 'status', secoes: [] }); const ok = await emitirRel({ modelo: 'status', secoes: [] }, 'outlook'); return [d.blocos.length, ok]; });
    assert.deepEqual(vz, [0, false], 'nenhuma seção: documento sem blocos e não emite');
    const rs = await f.evaluate(() => { Store.commit({ k: 'campos', ac: 'H-AND', f: { suporte: { txt: 'Resolvido de madrugada (fictício)', estado: 'resolvido', resolvidoEm: '2026-11-23T01:30:00Z' } } }); return docRel({ modelo: 'suporte', per: 'semana-1' }).blocos.find(b => b.titulo === 'Suporte resolvido no período').linhas; });
    assert.deepEqual(rs.map(l => l[3]), ['22/11/2026'], 'resolvido às 22:30 de 22/11 em São Paulo aparece em 22/11');
    console.log('ok "Ver" + saída envia o relatório como saiu; sem seções não emite; data do resolvido no fuso da planta');

    // comparação
    await f.evaluate(() => mudaStatus(Store.data.acoes.find(a => a.id === 'H-AND'), 'concluída'));
    await f.evaluate(() => render()); await f.locator('#relHist [data-relcmp]').last().click();
    const cmp = await f.$$eval('#relCmp tr', L => L.slice(1).map(tr => [...tr.cells].map(c => c.textContent)));
    const ab = cmp.find(x => x[0] === 'Abertas');
    assert.ok(ab && ab[3] === '-1', 'abertas: uma a menos que no relatório: ' + JSON.stringify(cmp));
    console.log('ok comparação dos indicadores com o relatório anterior');

    // preset com período relativo
    await f.evaluate(() => { App.euVerRel = null; App.euCmp = null; render(); }); await topo();
    await f.selectOption('#relMod', 'executivo'); await f.selectOption('#relPer', 'mes-1');
    await f.click('#relPreSalva'); await f.fill('#rpNome', 'Executivo do mês anterior'); await f.locator('button', { hasText: /^Salvar$/ }).last().evaluate(b => b.click());
    await f.waitForFunction(() => (pesDe().presets || []).length === 1);
    assert.deepEqual(await f.evaluate(() => pesDe().presets[0].cfg), { modelo: 'executivo', per: 'mes-1', secoes: null, acao: '', projeto: null }, 'preset guarda o período relativo, não as datas');
    await f.selectOption('#relMod', 'status'); await f.selectOption('#relPre', await f.evaluate(() => pesDe().presets[0].id));
    assert.deepEqual(await f.evaluate(() => [App.euRel.modelo, App.euRel.per]), ['executivo', 'mes-1']);
    console.log('ok preset salva e aplica modelo e período relativo');

    // privacidade
    const priv = await f.evaluate(() => { const ex = JSON.stringify(calcExports(Store.data)); vacPessoa.eu = () => ({ id: '1001', nome: '' }); const o = [(pesDe().relatorios || []).length, (pesDe().presets || []).length]; vacPessoa.eu = () => ({ id: '9001', nome: '' }); return { ex: /Executivo do mês anterior|relatorios|presets/.test(ex), o }; });
    assert.deepEqual(priv, { ex: false, o: [0, 0] }, 'histórico e presets fora dos exports e só da própria pessoa');
    console.log('ok histórico e presets fora dos exports e só da própria pessoa');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
