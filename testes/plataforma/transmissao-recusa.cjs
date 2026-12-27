// Linha no celular · Transmissão entre colegas (CEL-04), 27/12/2026. Um turno ou atendimento fora do formato recusa o arquivo inteiro, com o motivo: antes o item
// sem ID, sem fechamento ou vazio sumia calado e a tela dizia "Dados recebidos". E faltou memória: a tela lista o que foi salvo e o que não foi, e receber de novo
// não duplica. Página publicada (scripts/celular-site.mjs), arquivo aberto pela tela, dados fictícios, sem internet. Casos: T1 pacote válido; T2 cada campo
// obrigatório retirado, um por vez, sozinho e junto de item bom; T3 arquivo vazio; T4 memória cheia em cada lista; T5 repetir depois de liberar espaço; T6 envio sem o que
// o colega recusaria.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-tx-rec-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const srv = http.createServer((q, r) => { const f = path.join(dir, q.url === '/' ? 'index.html' : path.basename(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('Content-Type', f.endsWith('.html') ? 'text/html; charset=utf-8' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHOU ' + n + ': ' + e.message); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const turno = (id, o) => ({ id, data: '2026-12-07', turno: 'T1', operador: 'Ana Fictícia', operadorId: '9001', cat: 'C1', lote: 'L1', op: '', fechado: true, fechadoEm: '2026-12-07T17:05:00.000Z', slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapMaq: {}, gel: { itens: {} }, obs: '', ...o });
    const atend = (id, o) => ({ id, tec: 'Beto Fictício', tecId: '9002', eq: 'MF1', ini: '2026-12-07T08:00', fim: '2026-12-07T08:30', sit: 'concluida', sint: 's', causa: 'c', acao: 'a', obs: '', fotos: [], criadoEm: '2026-12-07T11:00:00.000Z', ...o });
    const rotina = id => ({ id, data: '2026-12-06', tec: 'Beto Fictício', tecId: '9002', fechada: true, atualizadoEm: '2026-12-06T20:00:00.000Z', linhas: [{ id: 'l1', eq: 'MF1', min: 30 }] });
    const pac = o => ({ a: 'linha-dados', v: 1, id: 'tx1', de: '2026-12-06', ate: '2026-12-07', geradoEm: '2026-12-07T17:10:00.000Z', origem: { n: 'Ana Fictícia', id: '9001' }, linha: 'Linha Fictícia', mt: [], mm: [], rt: [], ...o });
    const meu = { 'mt.turnos': [turno('meu', { operador: 'Caio Fictício', operadorId: '9003' })], 'mm.atend': [atend('meuA')], 'mm.rotinas': [], 'mm.cfg': { linha: 'Linha Fictícia', maqs: [{ c: 'MF1', n: 'Máquina fictícia' }], modos: [], pessoas: [], rev: 1 },
      'mt.cfg': { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: 'Turno 1', i: '06:00', f: '14:00' }], cats: [{ c: 'C1', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: [], motivos: [], scrapGel: [], rev: 1 } };
    const celular = async () => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 640 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block', colorScheme: 'dark' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      // __cheio: as chaves em que o navegador recusa gravar (cota cheia)
      await ctx.addInitScript(s => { if (!localStorage.getItem('teste')) { localStorage.setItem('teste', '1'); localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.eu.depois', '1'); localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }
        const por = Storage.prototype.setItem; window.__cheio = []; Storage.prototype.setItem = function (k, v) { if (window.__cheio.includes(k)) throw new DOMException('cheio', 'QuotaExceededError'); return por.call(this, k, v); }; }, meu);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-12-07T18:00:00Z')); await p.goto(base); return p;
    };
    const ler = p => p.evaluate(() => ['mt.turnos', 'mm.atend', 'mm.rotinas'].map(k => localStorage.getItem(k)));
    const ids = async p => (await ler(p)).map(t => JSON.parse(t).map(x => x.id));
    const tela = async p => { if (await p.locator('#txRec').count() === 0) { if (await p.locator('#volta').count()) await p.click('#volta'); if (await p.locator('#txRec').count() === 0) { await p.click('#dados'); await p.click('#tx'); } } await p.click('#txRec'); await p.locator('#arq').waitFor(); };
    // abre o arquivo pela tela e devolve o que ela mostrou
    const abre = async (p, o) => { if (!await p.locator('#arq').count()) await tela(p); await p.evaluate(() => { document.getElementById('st').textContent = ''; window.__h = document.querySelector('h1'); });
      await p.setInputFiles('#arq', { name: 'dados.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(o)) });
      await p.waitForFunction(() => document.querySelector('h1') !== window.__h || /receb|salv|Rotina|inv[aá]lid/i.test((document.getElementById('st') || {}).textContent || ''), null, { timeout: 15000 });
      return { h: await p.locator('h1').first().innerText(), st: await p.locator('#st').count() ? await p.locator('#st').innerText() : '', tudo: await p.locator('#vl').innerText() }; };
    const sem = (x, ...ks) => { const y = JSON.parse(JSON.stringify(x)); for (const k of ks) delete y[k]; return y; }, slot = o => ({ de: '06:00', ate: '07:00', real: 40, par: [], ...o });

    const p = await celular();
    await caso('T1 pacote válido entra igual: turno fechado, atendimento concluído, em andamento e só com a data de criação, rotina', async () => {
      const q = await celular(), r = await abre(q, pac({ mt: [turno('t1')], mm: [atend('a1'), atend('a2', { fim: '', sit: 'pendente' }), sem(atend('a3', { fim: '' }), 'ini')], rt: [rotina('r1')] }));
      assert.equal(r.h, 'Dados recebidos'); assert.match(r.tudo, /Turnos: 1 novo\(s\).*Atendimentos: 3 novo\(s\).*Rotinas: 1 nova\(s\)/s);
      assert.deepEqual(await ids(q), [['meu', 't1'], ['meuA', 'a1', 'a2', 'a3'], ['r1']]); const t = JSON.parse((await ler(q))[0])[1]; assert.equal(t.recebido.de, 'Ana Fictícia'); delete t.recebido; assert.deepEqual(t, turno('t1')); await q.context().close(); });
    const RUINS = [
      ['mt', 'turno sem ID', sem(turno('x'), 'id'), /1 turno\(s\): sem ID/], ['mt', 'turno com ID vazio', turno(''), /1 turno\(s\): sem ID/], ['mt', 'turno com ID em branco', turno('  '), /1 turno\(s\): sem ID/],
      ['mt', 'turno sem fechado', sem(turno('x'), 'fechado'), /1 turno\(s\): sem fechamento/], ['mt', 'turno aberto', turno('x', { fechado: false }), /1 turno\(s\): sem fechamento/],
      ['mt', 'turno sem a data do fechamento', sem(turno('x'), 'fechadoEm'), /1 turno\(s\): sem fechamento/], ['mt', 'turno com fechamento vazio', turno('x', { fechadoEm: '' }), /1 turno\(s\): sem fechamento/],
      ['mt', 'turno nulo', null, /1 turno\(s\): vazio/], ['mt', 'turno {}', {}, /1 turno\(s\): vazio/],
      ...['data', 'turno', 'slots', 'gel'].flatMap(k => [['mt', 'turno sem ' + k, sem(turno('x'), k), /1 turno\(s\): dados incompletos/], ['mt', 'turno com ' + k + ' vazio', turno('x', { [k]: k === 'slots' ? [] : '' }), /1 turno\(s\): dados incompletos/]]),
      ...['de', 'ate', 'par'].map(k => ['mt', 'hora sem ' + k, turno('x', { slots: [sem(slot(), k)] }), /1 turno\(s\): dados incompletos/]),
      ...['obs', 'operador', 'operadorId', 'lote'].map(k => ['mt', 'turno com ' + k + ' que não é texto', turno('x', { [k]: { a: 1 } }), /1 turno\(s\): dados incompletos/]), ['mt', 'turno com fechado em texto', turno('x', { fechado: 'nao' }), /1 turno\(s\): sem fechamento/],
      ['mm', 'atendimento sem ID', sem(atend('x'), 'id'), /1 atendimento\(s\): sem ID/], ['mm', 'atendimento com ID vazio', atend(''), /1 atendimento\(s\): sem ID/], ['mm', 'atendimento nulo', null, /1 atendimento\(s\): vazio/], ['mm', 'atendimento {}', {}, /1 atendimento\(s\): vazio/],
      ['mm', 'atendimento sem data', sem(atend('x'), 'ini', 'criadoEm'), /1 atendimento\(s\): sem data/], ...[['texto', 'abc'], ['objeto', { a: 1 }], ['dia que não existe', '2026-13-45T08:00:00.000Z']].map(([n, v]) => ['mm', 'atendimento sem início e com criação inválida (' + n + ')', atend('x', { ini: '', fim: '', criadoEm: v }), /1 atendimento\(s\): sem data/]), ['mm', 'atendimento com fotos em texto', atend('x', { fotos: 'x' }), /1 atendimento\(s\): dados incompletos/]];
    const antes = await ler(p);
    for (const [k, n, x, rx] of RUINS) await caso('T2 ' + n, async () => { for (const misto of [false, true]) {
      const o = misto ? pac({ mt: [turno('bom')], mm: [atend('bomA')], rt: [rotina('bomR')] }) : pac({}); o[k].push(x); const r = await abre(p, o), q = misto ? 'junto de item bom' : 'sozinho';
      assert.equal(r.h, 'Receber dados', q + ': a tela disse "' + r.h + '"'); assert.match(r.st, rx, q); assert.match(r.st, /formato inválido.*Nada foi recebido/, q); assert.deepEqual(await ler(p), antes, q + ': nada gravado'); } });
    await caso('T2 dois turnos e um atendimento ruins: conta e motivos', async () => { const r = await abre(p, pac({ mt: [null, turno('x', { fechado: false }), turno('bom')], mm: [{}] })); assert.match(r.st, /2 turno\(s\): vazio, sem fechamento; 1 atendimento\(s\): vazio/); assert.deepEqual(await ler(p), antes); });
    await caso('T3 arquivo sem nenhum item é recusado', async () => { const r = await abre(p, pac({})); assert.equal(r.h, 'Receber dados'); assert.match(r.st, /vazio.*Nada foi recebido/); assert.deepEqual(await ler(p), antes); });

    await caso('T6 envio: o que o colega recusaria fica de fora, com aviso de qual, e o resto entra no outro celular', async () => {
      const q = await celular(), semF = sem(turno('velho'), 'fechadoEm'); await q.evaluate(([T, A]) => { localStorage.setItem('mt.turnos', JSON.stringify(T)); localStorage.setItem('mm.atend', JSON.stringify(A)); }, [[semF, turno('bom'), turno('aberto', { fechado: false, fechadoEm: undefined })], [atend('bomA')]]);
      const envia = async () => { await q.evaluate(() => { delete Navigator.prototype.canShare; }); await q.click('#dados'); await q.click('#tx'); await q.click('#txEnv'); await q.locator('#txres').waitFor(); }; await envia();
      assert.match(await q.locator('#txres').innerText(), /^1 turno\(s\) fechado\(s\) e 1 atendimento/); const av = await q.locator('#txfora').innerText(); assert.match(av, /1 item ficou de fora/); assert.match(av, /Turno 1 · 07\/12\/2026 · Ana Fictícia: sem fechamento/); assert.match(av, /reabra o turno e feche de novo/);
      const [d] = await Promise.all([q.waitForEvent('download'), q.click('#txArq')]), o = JSON.parse(fs.readFileSync(await d.path(), 'utf8')); assert.deepEqual([o.mt.map(t => t.id), o.mm.map(a => a.id)], [['bom'], ['bomA']]);
      const c = await celular(), r = await abre(c, o); assert.equal(r.h, 'Dados recebidos'); assert.deepEqual((await ids(c)).slice(0, 2), [['meu', 'bom'], ['meuA', 'bomA']]); await c.context().close();
      // só o que não serve: nada para transmitir, e o aviso continua; tudo certo: sem aviso
      await q.evaluate(T => { localStorage.setItem('mt.turnos', JSON.stringify([T])); localStorage.setItem('mm.atend', '[]'); }, semF); await q.goto(base); await envia(); assert.match(await q.locator('#txres').innerText(), /Nada para transmitir/); assert.equal(await q.locator('#txfora').count(), 1); assert.equal(await q.locator('#txArq').count(), 0);
      await q.evaluate(T => localStorage.setItem('mt.turnos', JSON.stringify([T])), turno('bom')); await q.goto(base); await envia(); assert.equal(await q.locator('#txfora').count(), 0); await q.context().close(); });

    const cheio = pac({ mt: [turno('t1')], mm: [atend('a1'), atend('a2')], rt: [rotina('r1')] }), CH = ['mt.turnos', 'mm.atend', 'mm.rotinas'], TX = ['Turnos', 'Atendimentos', 'Rotinas'], IT = [/Turno 1 · 07\/12\/2026 · Ana Fictícia/, /Máquina fictícia · 07\/12\/2026 · Beto Fictício/, /06\/12\/2026 · Beto Fictício/], NV = [['meu', 't1'], ['meuA', 'a1', 'a2'], ['r1']], VE = [['meu'], ['meuA'], []];
    for (const quais of [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]]) await caso('T4 e T5 memória cheia em ' + quais.map(i => TX[i]).join(' e '), async () => {
      const q = await celular(); await q.evaluate(k => { window.__cheio = k; }, quais.map(i => CH[i])); const r = await abre(q, cheio);
      assert.equal(r.h, quais.length === 3 ? 'Nada foi salvo' : 'Recebido em parte', r.st);
      const nao = await q.locator('#txnao').innerText(), sim = await q.locator('#txsim').count() ? await q.locator('#txsim').innerText() : '';
      for (const i of [0, 1, 2]) { const [dentro, fora] = quais.includes(i) ? [nao, sim] : [sim, nao]; assert.match(dentro, new RegExp(TX[i] + ': ' + (i === 1 ? 2 : 1) + ' nov')); assert.match(dentro, IT[i]); assert.ok(!fora.includes(TX[i]), TX[i] + ' só de um lado'); }
      assert.deepEqual(await ids(q), NV.map((v, i) => quais.includes(i) ? VE[i] : v), 'a tela diz o que está gravado');
      const m = await q.evaluate(() => ({ l: document.documentElement.scrollWidth, b: [...document.querySelectorAll('#vl button')].map(b => Math.round(b.getBoundingClientRect().height)) })); assert.ok(m.l <= 360 && m.b.every(h => h >= 48), 'cabe em 360 px, botões de 48 px ou mais: ' + JSON.stringify(m));
      if (process.env.PRINTS && quais.join() === '1') await q.screenshot({ path: path.join(process.env.PRINTS, 'memoria-cheia-360-escuro.png'), fullPage: true });
      // sem liberar espaço, repetir diz a mesma coisa; com espaço, entra só o que faltava
      await q.click('#txDeNovo'); const r2 = await abre(q, cheio); assert.equal(r2.h, quais.length === 3 ? 'Nada foi salvo' : 'Recebido em parte'); if (quais.length < 3) assert.match(await q.locator('#txsim').innerText(), /já estava/);
      await q.evaluate(() => { window.__cheio = []; }); await q.click('#txDeNovo'); const r3 = await abre(q, cheio); assert.equal(r3.h, 'Dados recebidos'); assert.deepEqual(await ids(q), NV, 'repetir não duplica'); await q.context().close(); });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet'); assert.deepEqual(falhas, [], falhas.length + ' caso(s) falharam');
    console.log('ok transmissão: recusa inteira com o motivo e memória cheia');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
