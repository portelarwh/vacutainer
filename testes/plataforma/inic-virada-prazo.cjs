// MOT-13 · Iniciativas: a ação "a vencer" vira "vencida" na virada do dia, sem nova gravação. Dados fictícios. Prova, com o mesmo export gravado em 27/11:
//  1. no dia do prazo é atenção ("vence em"); no dia seguinte é urgente ("vencida em"), uma vez só por ação, na Administração e na casca;
//  2. antes de dois dias do prazo não aparece; concluída, suspensa e sem prazo não viram pendência de prazo; "sem responsável" continua;
//  3. Visão geral, Pendências e Reunião diária contam o mesmo; export antigo (sem a vencida publicada) continua lido.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' })).newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
    await p.goto(base + '#/inic'); const f = await quadro(p, 'Módulo Iniciativas / Ações'); await f.waitForFunction(() => window.vacPagina?.pronto());
    const ex = await f.evaluate(() => {
      const a = (id, prazo, status, responsavel = 'J. Lima') => ({ id, titulo: 'Ação ' + id + ' (fictícia)', descricao: '', status, prioridade: 'media', responsavel, responsavelId: '', apoios: [], apoiosIds: [], prazo, prazoOriginal: prazo, criadaEm: '2026-11-10T10:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [] });
      return calcExports({ acoes: [a('AC-1', '2026-11-28', 'a fazer'), a('AC-2', '2026-12-10', 'a fazer', ''), a('AC-3', '2026-11-28', 'suspensa'), a('AC-4', '2026-11-28', 'concluída'), a('AC-5', '2026-11-20', 'a fazer'), a('AC-6', null, 'a fazer')], projetos: [], kas: [], importacoes: [] });
    });
    assert.equal(ex.exportsVersion, 1, 'formato do export não muda');
    assert.deepEqual([...new Set(ex.pendencias.flatMap(x => Object.keys(x)))].sort(), ['aPartirDe', 'apoios', 'apoiosIds', 'id', 'link', 'origem', 'prazo', 'responsavel', 'responsavelId', 'sev', 'tipo', 'txt'], 'sem campo novo');
    await p.goto(base + '#/portal'); const g = await quadro(p, 'Módulo Administração'); await g.waitForFunction(() => window.vacPagina?.pronto());
    const antigo = { ...ex, pendencias: ex.pendencias.filter(x => !(x.tipo === 'acaoVencida' && x.aPartirDe)) };
    const ver = async (dia, e) => { await p.clock.setFixedTime(new Date(dia + 'T10:00:00-03:00')); return g.evaluate(e => pendDoModulo(e, 'inic').map(x => [x.id, x.tipo, x.sev].join(' ')).sort(), e); };
    assert.deepEqual(await ver('2026-11-27', ex), ['AC-1 acaoAVencer 2', 'AC-2 semResponsavel 2', 'AC-5 acaoVencida 1']);
    assert.deepEqual(await ver('2026-11-28', ex), ['AC-1 acaoAVencer 2', 'AC-2 semResponsavel 2', 'AC-5 acaoVencida 1'], 'no dia do prazo ainda não venceu');
    assert.deepEqual(await ver('2026-11-29', ex), ['AC-1 acaoVencida 1', 'AC-2 semResponsavel 2', 'AC-5 acaoVencida 1'], 'virou vencida sem nova gravação, sem repetir');
    assert.deepEqual(await ver('2026-12-08', ex), ['AC-1 acaoVencida 1', 'AC-2 acaoAVencer 2', 'AC-2 semResponsavel 2', 'AC-5 acaoVencida 1'], 'dois dias antes do prazo');
    assert.deepEqual(await ver('2026-11-29', antigo), ['AC-1 acaoAVencer 2', 'AC-2 semResponsavel 2', 'AC-5 acaoVencida 1'], 'export antigo continua lido');
    assert.match(await g.evaluate(e => pendDoModulo(e, 'inic').find(x => x.id === 'AC-1').txt, ex), /vencida em 28\/11/);
    assert.deepEqual(await g.evaluate(() => pendDoModulo({ pendencias: [{ tipo: 'acaoAVencer', id: 'X', prazo: '2026-12-10', sev: 2, txt: 'a' }, { tipo: 'acaoVencida', id: 'X', prazo: '2026-11-28', sev: 1, txt: 'v' }] }, 'inic').map(x => x.tipo)), ['acaoAVencer', 'acaoVencida'], 'mesmo id com outro prazo: as duas aparecem');
    console.log('ok Administração: vira vencida na virada do dia, uma vez por ação, com o mesmo export');
    // telas: o mesmo export nas três contagens, no dia 29. Cada tela abre pela casca (Visão da linha › aba), como a pessoa abre: a casca
    // reaplica a aba dela ao módulo quando o período muda (aqui, o relógio que salta de 27 para 29/11), e uma aba aberta só por dentro
    // do módulo (App.show) era desfeita no meio da leitura (falha do CI em 22/12/2026, #367: Reunião diária lida em outra tela)
    await p.clock.setFixedTime(new Date('2026-11-29T10:00:00-03:00'));
    await g.evaluate(e => { MOD.data = { inic: adapt(sysOf('inic'), { exports: e, updatedAt: '2026-11-27T13:00:00Z' }, 0) }; }, ex);
    const tela = async (abaCasca, tab, titulo) => {
      await p.evaluate(a => { location.hash = '#/inicio?tab=' + a; }, abaCasca);
      try { await g.waitForFunction(([tab, titulo]) => App.tab === tab && document.querySelector('main').innerText.includes(titulo), [tab, titulo], { timeout: 30000, polling: 100 }); }
      catch (err) { const [aberta, txt] = await g.evaluate(() => [App.tab, document.querySelector('main').innerText.slice(0, 80).replace(/\s+/g, ' ')]); throw new Error('a tela "' + titulo + '" não abriu em 30 s; aberta: ' + aberta + ' · "' + txt + '"'); }
      return g.evaluate(() => document.querySelector('main').innerText);
    };
    const t = {}, conta = x => ['Ação vencida em 28/11', 'Ação vence em 28/11', 'Ação vencida em 20/11'].map(k => x.split(k).length - 1);
    t.geral = conta(await tela('situacao', 'geral', 'Visão geral da linha'));
    await tela('pendencias', 'fila', 'Pendências e ações'); await g.click('#flSeg button[data-fs="linha"]');   /* o recorte Linha, que a pessoa escolhe na tela */
    await g.waitForFunction(() => document.querySelector('#flSeg button.on')?.dataset.fs === 'linha', null, { timeout: 10000 });
    t.pend = conta(await g.evaluate(() => document.querySelector('main').innerText));
    t.reuniao = +((await tela('reuniao', 'reuniao', 'Reunião diária')).match(/Ações hoje\s+(\d+) · /i) || [])[1];
    Object.assign(t, await g.evaluate(e => {
      const o = {}; o.fila = allPend().filter(x => x.mod === 'inic' && x.tipo === 'acaoVencida').length;
      const c = MOD.data.inic; o.cartao = c.kpis.slice(0, 2).map(k => k.join('|')); o.celular = [MT_APP.pacoteGestao().estado.acoes, MT_APP.pacoteDia({ oee: vacDemo.exports('oee'), inic: c.ex }).acoes.filter(x => x.atrasada).length]; o.gravado = e.acoes.filter(x => x.atrasada).length;
      return o;
    }, ex));
    assert.equal(t.geral[1] + t.pend[1], 0, 'a "vence em" não aparece junto da vencida: ' + JSON.stringify(t));
    assert.ok(t.geral[0] > 0 && t.geral[0] === t.geral[2], 'Visão geral trata a que virou como as demais vencidas: ' + JSON.stringify(t));
    assert.deepEqual([t.pend[0], t.pend[2], t.fila, t.reuniao], [1, 1, 2, 2], 'Pendências e Reunião diária contam as mesmas 2 vencidas: ' + JSON.stringify(t));
    assert.deepEqual([t.gravado, t.cartao, t.celular], [1, ['Ações abertas|5|2 atrasada(s)|bad', 'Vencem em 7 dias|0|abertas com prazo|'], [{ abertas: 5, atrasadas: 2 }, 2]], 'cartão e pacotes do celular no dia da leitura: ' + JSON.stringify(t));
    assert.deepEqual(await g.evaluate(e => { const { acoes, ...s } = e; void acoes; return adapt(sysOf('inic'), { exports: s, updatedAt: '2026-11-27T13:00:00Z' }, 0).kpis.slice(0, 2).map(k => k.slice(0, 3)); }, ex), [['Ações abertas', '5', 'atrasadas: sem dado'], ['Vencem em 7 dias', '—', 'abertas com prazo']], 'sem a lista de ações: sem número, nunca zero');
    console.log('ok telas: Visão geral, Pendências e Reunião diária coerentes no dia seguinte ao prazo');
    assert.deepEqual(erros, []);
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
