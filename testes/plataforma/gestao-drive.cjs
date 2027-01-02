// Gestão do Linha (Linha 2.15.0, 14/12/2026): o celular ADM agrega os backups de todos (raiz do Drive), publica a pasta Gestao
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
  const drive = { '': new Map(), Gestao: new Map() }, pedidos = [];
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
        const o = JSON.parse(q.postData() || '{}'); pedidos.push(o);
        if (fora) return r.abort('failed');
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rx(o)) });
      });
      await ctx.addInitScript(ini);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return p;
    };

    // backups de dois técnicos e de um operador na raiz; o mesmo atendimento em dois envios (o mais novo vale)
    por('', 'backup-linha-L1-tec1-2026-12-12.json', JSON.stringify(backup('tec1', '2026-12-12T18:00:00Z', [], [atend('a1', '2026-12-12', '2026-12-12T07:00:00Z', 'pendente')], [rotina('r1', '2026-12-12')])));
    por('', 'backup-linha-L1-tec1-2026-12-13.json', JSON.stringify(backup('tec1', '2026-12-13T18:00:00Z', [], [atend('a1', '2026-12-12', '2026-12-13T08:00:00Z', 'concluida'), atend('a2', '2026-12-13', '2026-12-13T09:00:00Z', 'concluida')], [])));
    por('', 'backup-linha-L1-op1-2026-12-14.json', JSON.stringify(backup('op1', '2026-12-14T08:00:00Z', [turno('t1', '2026-12-13', '2026-12-13T14:05:00Z'), turno('t2', '2026-12-14', '2026-12-14T06:00:00Z')], [], [])));
    por('', 'outro-arquivo.json', '{"nada":1}');

    // 1. ADM: agrega, publica 3 dias + índice
    const adm = await novo(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', token: 'grava-ficticio', auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); });
    const r1 = await adm.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal(r1.ok, true, JSON.stringify(r1)); assert.equal(r1.publicados, 3);
    assert.deepEqual([...drive.Gestao.keys()].sort(), ['2026-12-12.json', '2026-12-13.json', '2026-12-14.json', 'indice.json']);
    const d12 = JSON.parse(drive.Gestao.get('2026-12-12.json').c);
    assert.equal(d12.a, 'linha-gestao-dia'); assert.deepEqual(d12.equipe.mm.map(a => [a.id, a.sit]), [['a1', 'concluida']], 'mesmo atendimento em dois envios: uma cópia, a mais nova');
    assert.deepEqual(d12.equipe.rt.map(r => r.id), ['r1']);
    assert.deepEqual(JSON.parse(drive.Gestao.get('2026-12-13.json').c).equipe.mt.map(x => x.id), ['t1']);
    const ind = JSON.parse(drive.Gestao.get('indice.json').c);
    assert.equal(ind.a, 'linha-gestao-indice'); assert.deepEqual(ind.dias.map(d => d.dia), ['2026-12-14', '2026-12-13', '2026-12-12']);
    console.log('ok ADM agrega os backups (1 cópia por registro, a mais nova) e publica 3 dias e o índice em Gestao/');

    // 2. ADM de novo sem nada novo: não relê backup nem republica
    pedidos.length = 0; const r2 = await adm.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal(r2.publicados, 0); assert.equal(pedidos.filter(o => o.acao === 'ler' && !o.sub).length, 0, 'backup já lido não é relido');
    assert.equal(pedidos.filter(o => !o.acao).length, 0, 'nada regravado');
    console.log('ok sem mudança: o ADM não relê backups nem regrava a Gestão');

    // 3. cliente com token de leitura baixa os 3 dias; de novo, não baixa nada
    const cli = await novo(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', leitura: 'le-ficticio' })); });
    const r3 = await cli.evaluate(async () => ({ r: await VAC_GESTAO.atualizar(), dias: await VAC_GESTAO.dias(), origem: VAC_GESTAO.origem() }));
    assert.equal(r3.r.ok, true); assert.equal(r3.r.novos, 3); assert.deepEqual(r3.dias.map(d => d.dia), ['2026-12-14', '2026-12-13', '2026-12-12']); assert.equal(r3.origem, 'drive');
    assert.deepEqual(r3.dias[2].equipe.mm.map(a => a.id), ['a1']);
    pedidos.length = 0; const r4 = await cli.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal(r4.novos, 0); assert.deepEqual(pedidos.map(o => (o.sub ? o.sub + '/' : '') + (o.nome || o.acao)), ['Gestao/atualizacao.json', 'Gestao/equipe/indice.json', 'Gestao/indice.json'], 'só os índices são lidos (4.0.38: o da plataforma; 2.28.0: o da equipe também; o receptor v3 recusa)');
    console.log('ok celular com token de leitura baixa os 3 dias; sem mudança, só lê o índice');

    // 4. três dias sem publicar sobem de uma vez; o cliente baixa só eles
    por('', 'backup-linha-L1-tec1-2026-12-17.json', JSON.stringify(backup('tec1', '2026-12-17T18:00:00Z', [], ['2026-12-15', '2026-12-16', '2026-12-17'].map((d, i) => atend('b' + i, d, d + 'T09:00:00Z', 'concluida')), [])));
    const r5 = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r5.publicados, 3);
    const r6 = await cli.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r6.novos, 3);
    console.log('ok 3 dias parados sobem de uma vez e o cliente baixa só esses 3');
    /* LOTES-CELULAR: data de origem nova, com a mesma lista, não reenvia o dia; lista mudada reenvia só o dela; o dia publicado leva a data de origem */
    { const dias = ['2026-12-12', '2026-12-13'], lota = (h, lote) => adm.evaluate(async ([dias, h, lote]) => { const em = '2026-12-14T' + h + ':00:00Z'; for (const dia of dias) await VAC_GESTAO._gravar({ dia, plataforma: { oee: 70, lotes: { dia, itens: [{ lote: dia === dias[1] ? lote : 'A' }], trocas: [], setups: [], em, h: dia === dias[1] ? lote : 'A' } }, plataformaEm: em }); return (await VAC_GESTAO.atualizar()).publicados; }, [dias, h, lote]);
      assert.equal(await lota('11', 'B'), 2); assert.equal(await lota('12', 'B'), 0, 'mesma lista com data nova não é reenviada'); assert.equal(await lota('13', 'C'), 1, 'só o dia da lista que mudou');
      const desfaz = h => adm.evaluate(async h => { const em = '2026-12-14T' + h + ':00:00Z'; await VAC_GESTAO._gravar({ dia: '2026-12-12', plataforma: { oee: 70, lotes: { dia: '2026-12-12', itens: null, trocas: [], setups: [], em, h: 'n' } }, plataformaEm: em }); return (await VAC_GESTAO.atualizar()).publicados; }, h);
      assert.equal(await desfaz('14'), 1, 'importação desfeita avisa os outros celulares'); assert.equal(await desfaz('15'), 0, 'uma vez só');
      assert.equal(JSON.parse(drive.Gestao.get('2026-12-13.json').c).plataforma.lotes.em, '2026-12-14T13:00:00Z'); await cli.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(await cli.evaluate(async () => (await VAC_GESTAO.dias()).find(d => d.dia === '2026-12-13').plataforma.lotes.itens[0].lote), 'C'); console.log('ok lotes: o Drive só recebe de novo o dia em que a lista mudou'); }

    // 4b. o técnico corrige a data do atendimento a2 (13 → 14): sai do dia 13 e entra no 14, sem cópia
    por('', 'backup-linha-L1-tec1-2026-12-18.json', JSON.stringify(backup('tec1', '2026-12-18T18:00:00Z', [], [atend('a2', '2026-12-14', '2026-12-18T09:00:00Z', 'concluida')], [])));
    const r5b = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r5b.ok, true, JSON.stringify(r5b));
    const mm = d => JSON.parse(drive.Gestao.get(d + '.json').c).equipe.mm.map(a => a.id);
    assert.deepEqual(mm('2026-12-13'), [], 'a2 saiu do dia antigo'); assert.deepEqual(mm('2026-12-14'), ['a2'], 'a2 entrou no dia novo');
    por('', 'backup-linha-L1-tec1-2026-12-18b.json', JSON.stringify(backup('tec1', '2026-12-18T19:00:00Z', [], [atend('b0', '2026-12-16', '2026-12-18T10:00:00Z', 'concluida')], [])));
    await adm.evaluate(() => VAC_GESTAO.atualizar());
    assert.deepEqual(mm('2026-12-15'), [], 'dia que ficou vazio é republicado vazio'); assert.deepEqual(mm('2026-12-16'), ['b0', 'b1']);
    console.log('ok atendimento com data corrigida muda de dia, sem cópia no dia antigo');

    // 4c. falha ao gravar o índice: na próxima rodada o índice é regravado, mesmo sem dado novo
    por('', 'backup-linha-L1-tec1-2026-12-19.json', JSON.stringify(backup('tec1', '2026-12-19T18:00:00Z', [], [atend('c1', '2026-12-19', '2026-12-19T09:00:00Z', 'concluida')], [])));
    falhaIdx = true; const r5c = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r5c.ok, false, 'falha do índice aparece');
    assert.ok(!JSON.parse(drive.Gestao.get('indice.json').c).dias.some(d => d.dia === '2026-12-19'));
    const r5d = await adm.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(r5d.ok, true, JSON.stringify(r5d));
    assert.ok(JSON.parse(drive.Gestao.get('indice.json').c).dias.some(d => d.dia === '2026-12-19'), 'índice regravado na rodada seguinte');
    const r5e = await cli.evaluate(() => VAC_GESTAO.atualizar()); assert.ok(r5e.novos >= 3, JSON.stringify(r5e));
    console.log('ok índice que falhou é regravado na rodada seguinte e o cliente recebe os dias');

    // 5. receptor fora do ar ou token recusado: aviso, e os dias guardados continuam
    fora = true; const r7 = await cli.evaluate(async () => ({ r: await VAC_GESTAO.atualizar(), n: (await VAC_GESTAO.dias()).length }));
    assert.equal(r7.r.ok, false); assert.match(r7.r.erro, /sem conexão/); assert.equal(r7.n, 7); fora = false;
    await cli.evaluate(() => localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', leitura: 'errado' })));
    const r8 = await cli.evaluate(async () => ({ r: await VAC_GESTAO.atualizar(), n: (await VAC_GESTAO.dias()).length }));
    assert.equal(r8.r.ok, false); assert.match(r8.r.erro, /token/); assert.equal(r8.n, 7);
    console.log('ok sem conexão ou token recusado: aviso e nenhum dia apagado');

    // 7. celular só com backup (operador/técnico) que nunca abriu a Gestão: só o índice, uma vez, para saber se há modelos do checklist (23/12/2026); nenhum dia, resumo ou lista
    pedidos.length = 0;
    const so = await novo(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', token: 'grava-ficticio', auto: false, arq: true })); });
    const dela = []; so.on('request', q => { if (q.method() === 'POST') dela.push(JSON.parse(q.postData())); });   // só os pedidos deste celular (os outros continuam abertos)
    await so.waitForTimeout(4000);
    assert.deepEqual(dela.filter(o => o.acao === 'ler' || o.acao === 'listar').map(o => [o.acao, o.sub, o.nome]), [['ler', 'Gestao', 'atualizacao.json'], ['ler', 'Gestao', 'indice.json']], 'quem não usa a Gestão só confere os dois índices: o da plataforma (4.0.38) e o dos modelos');
    console.log('ok celular que não usa a Gestão só confere o índice dos modelos, uma vez');

    // 6. o token de leitura não lê a raiz (os backups)
    assert.ok(!pedidos.some(o => o.token === LE && o.acao && o.sub !== 'Gestao'), 'cliente com token de leitura só pede Gestao');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    console.log('ok sem erro de JavaScript e sem pedido à internet além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
