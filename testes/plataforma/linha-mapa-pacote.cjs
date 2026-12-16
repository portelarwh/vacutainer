// Linha 360° 3.7.2 · plataforma 3.2.93 · MAPA-01 (Entrega 2): a Linha 360° gera o pacote `linha-mapa` (pontos da planta em % + equipamentos de cada
// ponto) para o celular ADM, em QR por partes (MT1) ou arquivo. Dados fictícios (demonstração). Prova: o conteúdo do pacote, o botão em
// Configuração, o QR e o arquivo iguais ao pacote, e nenhuma gravação na base.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage(), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha'); await f.evaluate(() => { App.tab = 'config'; render(); }); await f.waitForSelector('tr[data-pt]');

    // M1 · conteúdo do pacote
    const P = await f.evaluate(() => JSON.parse(JSON.stringify(MapaEnv.pacote())));
    assert.equal(P.a, 'linha-mapa'); assert.equal(P.v, 1); assert.match(P.id, /^[a-z0-9]{4,}$/); assert.ok(Date.parse(P.geradoEm));
    assert.ok(Array.isArray(P.vb) && P.vb.length === 2 && P.vb[0] > 0 && P.vb[1] > 0, 'vb com a medida da planta');
    assert.ok(P.pontos.length >= 10, 'pontos da demonstração: ' + P.pontos.length);
    for (const p of P.pontos) {
      assert.equal(typeof p.id, 'string'); assert.equal(typeof p.n, 'string'); assert.equal(typeof p.nome, 'string');
      assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100, 'x,y em %: ' + JSON.stringify(p));
      assert.ok(Array.isArray(p.eqs) && p.eqs.every(c => typeof c === 'string'), 'eqs texto');
    }
    assert.ok(P.pontos.some(p => p.eqs.length), 'algum ponto com equipamento');
    ok('M1 pacote linha-mapa v1: vb, pontos em % com número, nome e equipamentos');

    // M3 · botão abre o QR e o arquivo é o mesmo pacote
    await f.click('#mapaEnv'); await f.waitForSelector('#mapaQr svg');
    assert.match(await f.locator('#mapaSt').innerText(), /Parte 1 de \d+/);
    const baixou = new Promise(r => page.once('download', r)); await f.click('#mapaArq'); const dl = await baixou;
    assert.equal(dl.suggestedFilename(), 'mapa-linha.json');
    const arq = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(arq.a, 'linha-mapa'); assert.deepEqual(arq.pontos.map(p => p.id), P.pontos.map(p => p.id)); assert.deepEqual(arq.vb, P.vb);
    const n0 = await f.evaluate(() => Store.data.rev);
    await f.click('#mapaFecha'); assert.equal(await f.locator('#mapaQr').count(), 0, 'janela fechada');
    assert.equal(await f.evaluate(() => Store.data.rev), n0, 'nada é gravado na base');
    ok('M3 botão Enviar mapa ao celular: QR por partes e arquivo mapa-linha.json iguais ao pacote; nada gravado');

    // M2 · ponto sem coordenada fica de fora (a base da demonstração é de teste: pode gravar)
    const fora = await f.evaluate(async () => { const antes = MapaEnv.pacote().pontos.length, id = pontos()[0].id; await Store.commit({ k: 'ponto', it: { id, x: null, y: null } }); return [antes, MapaEnv.pacote().pontos.length, MapaEnv.pacote().pontos.some(p => p.id === id)]; });
    assert.equal(fora[1], fora[0] - 1, 'ponto sem coordenada fora do pacote: ' + JSON.stringify(fora)); assert.equal(fora[2], false);
    ok('M2 ponto sem coordenada não entra no pacote');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
