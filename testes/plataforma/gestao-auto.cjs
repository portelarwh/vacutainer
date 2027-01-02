// (Linha 2.30.4) Indicadores/Equipe se atualizam sozinhos em segundo plano, sem apertar "Atualizar agora".
// Base: simulação de gestao-drive.cjs. Gestão do Linha (Linha 2.15.0, 14/12/2026): o celular ADM agrega os backups de todos (raiz do Drive), publica a pasta Gestao
// (um arquivo por dia + indice.json) e todo Linha baixa só os dias novos ou mudados. Receptor v3 simulado em memória (as mesmas
// regras de CELULAR/receptor-drive.gs: token de gravação lê tudo, token de leitura só Gestao). Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const URL_RX = 'https://script.google.com/macros/s/TESTE-GESTAO/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const turno = (id, d, ed) => ({ a: 'meu-turno', v: 1, id, editadoEm: ed, d, t: 'T1', c: 'C1', op: 'Ana', opId: '9001', s: [['06:00', '07:00', 50]], p: [], f: true });
const atend = (id, d, ed, sit) => ({ a: 'manutencao', v: 1, id, editadoEm: ed, eq: 'EQ1', eqn: 'Seladora', ini: d + 'T06:10', fim: d + 'T06:55', dur: 45, sit, tec: 'João', tecId: '9002' });
const rotina = (id, d) => ({ a: 'rotina', v: 1, id, editadoEm: d + 'T15:00:00Z', d, tec: 'João', tecId: '9002', l: [{ eq: 'EQ1', tipo: 'preventiva', min: 60 }], tot: 60 });
const backup = (ap, em, mt, mm, rt) => ({ a: 'linha-plataforma', v: 1, id: 'bk-linha-' + ap, geradoEm: em, mt, mm, rt, backup: { app: 'linha', aparelho: ap } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-drive-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  // receptor v3 em memória: pastas '' (raiz) e 'Gestao'
  const drive = { '': new Map(), Gestao: new Map() }, pedidos = [];   // pedidos: só os do cliente que o teste observa
  // espera a consulta em curso terminar (1 s sem pedido novo), para ela não cair na contagem do passo seguinte
  const quieto = async () => { for (let n = -1; n !== pedidos.length;) { n = pedidos.length; await new Promise(r => setTimeout(r, 1000)); } };
  let fora = false, falhaIdx = false, t = Date.parse('2026-12-14T10:00:00Z');
  const por = (sub, nome, conteudo) => { const p = drive[sub || ''] || (drive[sub] = new Map()); p.set(nome, { c: conteudo, em: new Date(t += 60000).toISOString() }); };
  const rx = o => {
    const grava = o.token === GRAVA, le = grava || o.token === LE, sub = o.sub || '';
    if (o.acao === 'listar' || o.acao === 'ler') {
      if (!le || (!grava && sub !== 'Gestao')) return { ok: false, erro: 'token' };
      const p = drive[sub] || new Map();
      if (o.acao === 'listar') return { ok: true, v: 3, arquivos: [...p].map(([nome, x]) => ({ nome, em: x.em })) };
      const x = p.get(o.nome); return x ? { ok: true, v: 3, nome: o.nome, conteudo: x.c } : { ok: false, erro: 'ausente' };
    }
    if (!grava) return { ok: false, erro: 'token' };
    if (falhaIdx && o.nome === 'indice.json') { falhaIdx = false; return { ok: false, erro: 'cota' }; }
    por(sub, o.nome, o.conteudo); return { ok: true, v: 3, nome: o.nome };
  };
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async ini => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.route(URL_RX, async r => {
        const q = r.request();
        if (q.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 3, pdf: true, sub: true, ler: true }) });
        const o = JSON.parse(q.postData() || '{}');   // fora da contagem: o celular ADM tem relógio real e consulta o índice sozinho (2,5 s depois de abrir e a cada 1 min)
        if (fora) return r.abort('failed');
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rx(o)) });
      });
      await ctx.addInitScript(ini);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return p;
    };

    por('', 'backup-linha-L1-op1-2026-12-14.json', JSON.stringify(backup('op1', '2026-12-14T08:00:00Z', [turno('t1', '2026-12-13', '2026-12-13T14:05:00Z'), turno('t2', '2026-12-14', '2026-12-14T06:00:00Z')], [], [])));
    const adm = await novo(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', token: 'grava-ficticio', auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); });
    const r1 = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r1.ok, true, JSON.stringify(r1));

    // cliente com token de leitura: abre os Indicadores e NÃO aperta nada
    const cli = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo' });
    await cli.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cli.route(URL_RX, async r => {
      const q = r.request();
      if (q.method() === 'GET') return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 3, pdf: true, sub: true, ler: true }) });
      const o = JSON.parse(q.postData() || '{}'); pedidos.push(o);
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rx(o)) });
    });
    await cli.addInitScript(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', leitura: 'le-ficticio' })); });
    const c = await cli.newPage(); c.on('pageerror', e => erros.push(e.message)); c.on('dialog', d => d.accept());
    await c.clock.install({ time: new Date('2026-12-15T09:00:00Z') });
    await c.clock.pauseAt(new Date('2026-12-15T09:00:01Z'));   // o relógio só anda com runFor: em máquina lenta o tempo real não gasta os prazos (o lançador consulta o índice a cada 1 min)
    await c.goto(base); await c.waitForFunction(() => window.VAC_GESTAO);
    await c.clock.runFor(4000);                              // a atualização ao abrir (já existia)
    await c.click('[data-m="ges"]'); await c.locator('#gesDia').waitFor();
    await c.waitForFunction(() => document.getElementById('gesDia') && /14\/12/.test(document.getElementById('gesDia').textContent));
    assert.ok(await c.locator('#gesProx').isDisabled(), 'começa no dia mais novo (14/12)');

    // chega um dia novo no Drive (o ADM publica); o cliente não toca em nada
    por('', 'backup-linha-L1-op1-2026-12-15.json', JSON.stringify(backup('op1', '2026-12-15T08:00:00Z', [turno('t3', '2026-12-15', '2026-12-15T06:00:00Z')], [], [])));
    const r2 = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r2.ok, true, JSON.stringify(r2));
    await quieto(); pedidos.length = 0;
    await c.clock.runFor(30e3);
    assert.ok(await c.locator('#gesProx').isDisabled(), 'em 30 s ainda não conferiu (intervalo de 2 min)');
    assert.equal(pedidos.length, 0, 'sem consulta antes de 2 min' + ': ' + JSON.stringify(pedidos.map(o => [o.acao, o.nome])));
    await c.clock.runFor(100e3);
    await c.waitForFunction(() => !document.getElementById('gesProx').disabled, null, { timeout: 8000 });
    console.log('ok Indicadores conferem o Drive sozinhos após ~2 min e mostram o dia novo, sem apertar nada');
    assert.equal(await c.locator('#gesAtu').isDisabled(), false, 'o botão não fica travado em segundo plano');
    assert.equal((await c.locator('#gesMsg').innerText()).trim(), '', 'nenhuma mensagem é escrita em segundo plano');

    // tela escondida não consulta; ao voltar (≥ 45 s) consulta na hora
    await quieto(); pedidos.length = 0;
    await c.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); });
    await c.clock.runFor(300e3); await quieto();
    assert.equal(pedidos.length, 0, 'tela escondida não consulta o Drive' + ': ' + JSON.stringify(pedidos.map(o => [o.acao, o.nome])));
    await c.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
    await c.clock.runFor(1000); await quieto();
    assert.ok(pedidos.some(o => o.acao === 'ler' && o.nome === 'indice.json'), 'ao voltar ao app consulta o Drive: ' + JSON.stringify(pedidos.map(o => [o.acao, o.nome])));
    console.log('ok tela escondida não consulta; ao voltar ao app consulta na hora');

    // sem internet: nada é pedido. A contagem é lida ainda sem rede: a volta da rede consulta na hora, e é o certo
    pedidos.length = 0; await cli.setOffline(true); await c.clock.runFor(300e3); await quieto();
    assert.equal(pedidos.length, 0, 'sem internet não consulta' + ': ' + JSON.stringify(pedidos.map(o => [o.acao, o.nome])));
    await cli.setOffline(false); await c.clock.runFor(1000); await quieto();
    assert.ok(pedidos.some(o => o.acao === 'ler' && o.nome === 'indice.json'), 'a volta da internet consulta na hora: ' + JSON.stringify(pedidos.map(o => [o.acao, o.nome])));
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    console.log('ok sem internet não consulta; ao voltar consulta na hora; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
