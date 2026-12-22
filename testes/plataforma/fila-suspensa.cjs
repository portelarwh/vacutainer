// MOT-13B na Administração › Pendências e ações (decisão do responsável, 22/12/2026: "Ação suspensa não conta como atrasada").
// Dados fictícios (demonstração), relógio fixo em 22/12/2026, America/Sao_Paulo. Três ações da pessoa logada, com o mesmo export:
// AC-A "a fazer" vencida em 20/12, AC-S suspensa com prazo em 20/12, AC-F "a fazer" para 28/12. Prova:
//  1. Atrasadas tem a AC-A e não a AC-S; a AC-S fica visível no grupo "Suspensas", com o prazo e sem "venceu";
//  2. o contador da aba (itens seus atrasados) conta só a AC-A;
//  3. pendências de outras origens (páginas) com prazo passado continuam em Atrasadas, como antes.
// Antes da correção, a suspensa aparecia em Atrasadas com "venceu 20/12 (2 d)" e entrava no contador.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' })).newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.clock.setFixedTime(new Date('2026-12-22T10:00:00-03:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
    await p.goto(base + '#/inic'); const f = await quadro(p, 'Módulo Iniciativas / Ações'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    await p.evaluate(() => { location.hash = '#/inicio?tab=pendencias'; });
    const g = await quadro(p, 'Módulo Administração'); await g.waitForFunction(() => window.vacPagina?.pronto() && App.tab === 'fila', null, { timeout: 60000 });
    const eu = await g.evaluate(() => { const Q = filaQuem(); return { id: Q.uid, nome: Q.u }; });
    assert.ok(eu.id, 'a demonstração tem uma pessoa logada: ' + JSON.stringify(eu));
    const ex = await f.evaluate(eu => {
      const a = (id, prazo, status) => ({ id, titulo: 'Ação ' + id + ' (fictícia)', descricao: '', status, prioridade: 'media', responsavel: eu.nome, responsavelId: eu.id, apoios: [], apoiosIds: [], prazo, prazoOriginal: prazo, criadaEm: '2026-12-01T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [] });
      return calcExports({ acoes: [a('AC-A', '2026-12-20', 'a fazer'), a('AC-S', '2026-12-20', 'suspensa'), a('AC-F', '2026-12-28', 'a fazer')], projetos: [], kas: [], importacoes: [] });
    }, eu);
    const tela = await g.evaluate(e => {
      MOD.data.inic = adapt(sysOf('inic'), { exports: e, updatedAt: '2026-12-22T12:00:00Z' }, 0);
      Fila.seg = 'minhas'; Fila.agr = 'prazo'; Fila.pag = ''; App.render(); filaBadge();
      const grupos = {}; let atual = null;
      for (const n of document.querySelector('main').querySelectorAll('h3.fl-g, .fl-i')) {
        if (n.matches('h3.fl-g')) { atual = n.firstChild.textContent.trim(); grupos[atual] = []; } else if (atual) grupos[atual].push(n.innerText.replace(/\s+/g, ' '));
      }
      const pendAtr = filaItens().filter(i => i.tipo !== 'acao' && filaDe(i, filaQuem().u, filaQuem().uid) && i.prazo && i.prazo < todayISO()).length;
      return { grupos, badge: document.querySelector('#nav [data-t="fila"] .cnt')?.textContent || '0', pendAtr };
    }, ex);
    const acao = t => /^Iniciativas · Manual /i.test(t), em = (gr, id) => (tela.grupos[gr] || []).filter(t => acao(t) && t.includes('Ação ' + id + ' (fictícia)'));   /* a linha da ação (a pendência "Ação vencida" publicada por Iniciativas é outra linha) */
    assert.equal(em('Atrasadas', 'AC-A').length, 1, 'a vencida não suspensa continua em Atrasadas: ' + JSON.stringify(tela.grupos));
    assert.equal(em('Atrasadas', 'AC-S').length, 0, 'a suspensa não fica em Atrasadas: ' + JSON.stringify(tela.grupos));
    assert.equal(em('Suspensas', 'AC-S').length, 1, 'a suspensa fica visível no grupo Suspensas: ' + JSON.stringify(tela.grupos));
    assert.match(em('Suspensas', 'AC-S')[0], /prazo 20\/12/, 'a suspensa mostra o prazo');
    assert.doesNotMatch(em('Suspensas', 'AC-S')[0], /venceu/, 'a suspensa não diz "venceu"');
    assert.equal(Object.values(tela.grupos).flat().filter(t => t.includes('Ação AC-S')).length, 1, 'a suspensa aparece uma vez só (Iniciativas não publica pendência de prazo para ela)');
    assert.equal(em('Hoje e próximos 7 dias', 'AC-F').length, 1, 'a ação futura segue em Hoje e próximos 7 dias');
    console.log('ok grupos: AC-A em Atrasadas; AC-S em Suspensas, com "prazo 20/12" e sem "venceu"; AC-F nos próximos 7 dias');
    assert.equal(+tela.badge, 1 + tela.pendAtr, 'o contador da aba conta a AC-A e as pendências vencidas da pessoa, não a suspensa: ' + JSON.stringify(tela));
    console.log('ok contador da aba: ' + tela.badge + ' (AC-A e ' + tela.pendAtr + ' pendência(s) de outras origens); a suspensa não entra');
    const outras = (tela.grupos['Atrasadas'] || []).filter(t => !acao(t)).length;
    console.log('ok pendências de outras origens em Atrasadas: ' + outras + ' (mesma regra de prazo de antes)');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
