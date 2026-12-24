// Entrega 5b, juiz 5 (ii), junção com a 3.2.223: os botões do Cadastro que encolhem a lista entram na trava do toque repetido do Linha
// (VAC_AVISO.TIRA, celular/linha). Dentro do Linha gerado (celular-site --arquivo), celular ADM, com dedo. Dados fictícios, sem internet. Prova:
//  T0 Tirar da lista, Apagar (fotos que a plataforma não guardou), Descartar proposta enviada e Descartar a proposta (aviso de conflito) estão em TIRA;
//  T1 dois toques rápidos em Tirar da lista: sai uma foto só; T2 em Descartar proposta enviada: sai uma proposta só; T3 em Apagar: some um aviso só.
//  Com um toque de cada vez (pausa de 600 ms), cada toque vale.
const assert = require('assert/strict'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-CAD-TOQUE/exec', GRAVA = 'grava-ficticio', R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: 'le-ficticio', PASTA_ID: 'x' });
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ10', n: 'Área fictícia de inspeção' }, { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }];
const MAPA = { a: 'linha-mapa', v: 1, id: 'mt0', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [{ id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1 }] };
const ID = k => '20261223-7001-' + k + '-tq' + String(k).padStart(2, '0');
const enviada = k => { const id = ID(k), f = { nome: 'N1_Equipamento-ficticio_20261223_01.jpg', eq: 'N1' };
  return { id, em: '2026-12-23T09:00:00.000Z', nomes: [f.nome], fim: 'drive',
    prop: { a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mt0', geradoEm: '2026-12-23T08:00:00.000Z', porId: '7001', mudancas: { posicoes: [], novos: [{ prov: 'N1', nome: 'Equipamento fictício', pai: 'EQ10' }], fotos: [f] } } }; };

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-toque-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html';
    const abre = async (ls = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.clock.setFixedTime(new Date('2026-12-23T14:00:00-03:00'));
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); const j = q.method() === 'GET' ? R.get() : R.post(JSON.parse(q.postData())); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(([m, ls, u]) => { if (localStorage.getItem('teste.ini')) return; localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.eu.depois', '1');
        localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.mapa', JSON.stringify(m));
        localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));   /* o celular ADM tem o Drive configurado (GD.adm) */
        localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] }));
        for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [MAPA, ls, { url: URL_RX, grava: GRAVA }]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois');
      await cad(p); return { ctx, p }; };
    const cad = async p => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois');
      await p.click('[data-m="cad"]'); await p.locator('#cadCab').waitFor({ timeout: 8000 }); await p.evaluate(() => window.VAC_CAD_RASC.pronto); };
    /* dois toques no centro do botão, com a pausa dada entre eles */
    const dois = async (p, sel, pausa) => { const l = p.locator(sel).first(); await l.evaluate(e => e.scrollIntoView({ block: 'center', behavior: 'instant' })); await p.waitForTimeout(150);
      const r = await l.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.touchscreen.tap(x, y); await p.waitForTimeout(pausa); await p.touchscreen.tap(x, y); await p.waitForTimeout(700); };

    // T0
    { const { ctx, p } = await abre();
      const tira = await p.evaluate(() => window.VAC_AVISO && window.VAC_AVISO.TIRA); assert.ok(tira, 'VAC_AVISO.TIRA no Linha');
      const fora = await p.evaluate(T => ['data-tirafoto', 'data-ffapaga', 'data-desc', 'data-cdesc'].filter(a => { const b = document.createElement('button'); b.setAttribute(a, 'x'); return !b.matches(T); }), tira);
      assert.deepEqual(fora, [], 'botões do Cadastro que encolhem a lista fora de TIRA');
      await ctx.close(); ok('T0 Tirar da lista, Apagar, Descartar proposta enviada e Descartar a proposta (conflito) estão na trava do toque repetido'); }

    // T1 Tirar da lista (3 fotos perdidas: listadas sem o arquivo no IndexedDB)
    for (const [pausa, sai] of [[80, 1], [600, 2]]) { const { ctx, p } = await abre();
      const nomes = await p.evaluate(() => { const R = window.VAC_CAD_RASC; return [1, 2, 3].map(k => { const nome = 'EQ10_Area-ficticia-de-inspecao_20261223_0' + k + '.jpg';
        R.foto({ nome, eq: 'EQ10', w: 320, h: 240, bytes: 100, sha256: 'a'.repeat(64), marcas: [], em: '2026-12-23T13:00:00.000Z' }); return nome; }); });
      await p.evaluate(() => { location.hash = '#x'; location.hash = '#inicio'; }); await p.locator('[data-tirafoto]').nth(2).waitFor();
      await dois(p, '[data-tirafoto]', pausa);
      const fica = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho')).mudancas.fotos.map(f => f.nome));
      assert.equal(fica.length, 3 - sai, 'pausa ' + pausa + ' ms: fotos que ficam ' + JSON.stringify(fica)); assert.ok(!fica.includes(nomes[0]));
      await ctx.close(); }
    ok('T1 Tirar da lista: dois toques rápidos tiram uma foto só; com 600 ms entre eles, duas');

    // T2 Descartar proposta enviada (3 enviadas)
    for (const [pausa, sai] of [[80, 1], [600, 2]]) { const { ctx, p } = await abre({ 'linha.cad.enviadas': [1, 2, 3].map(enviada), 'linha.cad.envios': '3' });
      await p.locator('[data-desc]').nth(2).waitFor();
      await dois(p, '[data-desc]', pausa);
      const fica = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').map(x => x.id));
      assert.equal(fica.length, 3 - sai, 'pausa ' + pausa + ' ms: enviadas que ficam ' + JSON.stringify(fica));
      await ctx.close(); }
    ok('T2 Descartar proposta enviada: dois toques rápidos descartam uma só; com 600 ms entre eles, duas');

    // T3 Apagar (3 avisos de fotos que a plataforma não guardou, com os arquivos no IndexedDB)
    for (const [pausa, sai] of [[80, 1], [600, 2]]) { const FF = [4, 5, 6].map(k => ({ id: ID(k), nomes: ['EQ11_Camera-ficticia_20261223_0' + k + '.jpg'], em: '2026-12-23T10:00:00.000Z' }));
      const { ctx, p } = await abre();   /* os arquivos no IndexedDB antes do registro: o aviso de foto que não está no celular sai sozinho */
      await p.evaluate(async FF => { for (const y of FF) for (const n of y.nomes) await window.VAC_CAD_RASC.idb.poe(y.id, n, new Blob([new Uint8Array([255, 216, 255, 224, 1, 2, 3])], { type: 'image/jpeg' }));
        localStorage.setItem('linha.cad.fotosFora', JSON.stringify(FF)); }, FF);
      await p.reload(); await cad(p); await p.locator('[data-ffapaga]').nth(2).waitFor();
      await dois(p, '[data-ffapaga]', pausa);
      const fica = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.fotosFora') || '[]').map(x => x.id));
      assert.equal(fica.length, 3 - sai, 'pausa ' + pausa + ' ms: avisos que ficam ' + JSON.stringify(fica));
      await ctx.close(); }
    ok('T3 Apagar (fotos que a plataforma não guardou): dois toques rápidos apagam um aviso só; com 600 ms entre eles, dois');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
