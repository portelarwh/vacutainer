// Fase 1 · hub seguro (Linha 2.19.0, 15/12/2026, pedido do responsável): o celular ADM é o hub. Antes de publicar ele lê a pasta
// Gestao do Drive e junta (a parte mais nova de cada dia vale), para um ADM novo, reinstalado ou um segundo ADM não apagar o que já
// foi publicado. O índice leva quem publicou (ID) e quando; se outro ADM publicou há pouco, o app avisa. Receptor v3 simulado. Dados fictícios.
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

    const T = (d, h) => d + 'T' + h + ':00.000Z';
    const plat = { oee: { valor: 0.71 }, producao: { real: 1080000 } };
    // o ADM 7001 já publicou o dia 13 com a parte da plataforma (que só ele recebeu pelo QR) e a equipe
    por('Gestao', '2026-12-13.json', JSON.stringify({ a: 'linha-gestao-dia', v: 1, dia: '2026-12-13', plataforma: plat, plataformaEm: T('2026-12-14', '09:00'), estado: null, estadoEm: '', equipe: { mt: [turno('t1', '2026-12-13', '2026-12-13T14:05:00Z')], mm: [], rt: [] }, equipeEm: T('2026-12-14', '09:00'), geradoEm: T('2026-12-14', '09:00') }));
    por('Gestao', 'indice.json', JSON.stringify({ a: 'linha-gestao-indice', v: 1, geradoEm: new Date(Date.now() - 30 * 60000).toISOString(), linha: 'Linha Fictícia', por: { id: '7001' }, dias: [{ dia: '2026-12-13', h: 'h-7001', em: T('2026-12-14', '09:00') }] }));
    // backup de um técnico com um atendimento novo no dia 13
    por('', 'backup-linha-L1-tec1-2026-12-13.json', JSON.stringify(backup('tec1', '2026-12-13T18:00:00Z', [], [atend('a2', '2026-12-13', '2026-12-13T09:00:00Z', 'concluida')], [])));

    // ADM 7002 num celular novo (sem nada guardado) atualiza: lê o Drive antes de publicar
    const b = await novo(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-GESTAO/exec', token: 'grava-ficticio', auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7002'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001', '7002'] })); });
    const r = await b.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal(r.ok, true, JSON.stringify(r));
    const d13 = JSON.parse(drive.Gestao.get('2026-12-13.json').c);
    assert.deepEqual(d13.plataforma, plat, 'a parte da plataforma publicada pelo outro ADM continua no Drive');
    assert.deepEqual(d13.equipe.mt.map(x => x.id), ['t1'], 'o turno que já estava publicado continua');
    assert.deepEqual(d13.equipe.mm.map(x => x.id), ['a2'], 'o atendimento novo do backup entra');
    console.log('ok ADM novo lê a Gestao do Drive antes de publicar: nada do outro ADM se perde, o que é novo entra');

    const I = JSON.parse(drive.Gestao.get('indice.json').c);
    assert.equal(I.por && I.por.id, '7002', 'índice diz quem publicou'); assert.ok(Date.parse(I.geradoEm) > 0);
    assert.match(String(r.aviso || ''), /ID 7001/, 'avisa que outro ADM publicou há pouco: ' + JSON.stringify(r));
    console.log('ok índice leva quem publicou (ID) e o app avisa quando outro ADM publicou há pouco');

    const pub = await b.evaluate(() => VAC_GESTAO.publicacao());
    assert.equal(pub && pub.id, '7002'); assert.ok(pub.em);
    await b.click('[data-m="ges"]'); await b.click('#gesCfg'); await b.locator('[aria-modal="true"]').waitFor();
    assert.match(await b.locator('[aria-modal="true"]').innerText(), /Último pacote: ID 7002/, 'folha Drive mostra o último pacote');
    console.log('ok folha Drive mostra "Último pacote: ID · hora"');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
