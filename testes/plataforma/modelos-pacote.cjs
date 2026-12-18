// Checklist e formulários · fase 1 · Task 3: a Linha 360° gera o pacote oficial `linha-modelos` (catálogo completo e resolvido da Limpeza em 3 níveis +
// Center Line + categorias + modelos de formulário) para o celular ADM, em QR por partes (MT1) ou arquivo modelos-linha.json. Dados fictícios.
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
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });

    // P1 · base limpa
    const P0 = await f.evaluate(() => JSON.parse(JSON.stringify(ModelosEnv.pacote())));
    assert.equal(P0.a, 'linha-modelos'); assert.equal(P0.v, 1); assert.match(P0.id, /^[a-z0-9]{4,}$/); assert.ok(Date.parse(P0.geradoEm)); assert.equal(P0.rev, 0); assert.equal(P0.semente, '1.4'); assert.deepEqual(P0.aprovadas, []);
    const n = await f.evaluate(() => cilItens(null, true).length); assert.equal(P0.cil.itens.length, n); assert.equal(n, 91);
    for (const i of P0.cil.itens) for (const k of ['id', 'cat', 'o', 'como', 'crit', 'resp', 'min', 'nivel', 'gmp', 'vezes', 'periodo', 'ativo']) assert.ok(k in i, `item ${i.id} sem ${k}`);
    assert.equal(P0.cil.itens.find(i => i.id === 'LIM-01').ativo, true); assert.ok(P0.cil.categorias.length >= 8 && P0.cil.categorias.every(c => c.id && c.nome && c.ordem != null));
    assert.ok(P0.cil.centerline.length >= 9 && P0.cil.centerline.every(c => c.id && c.parametro)); assert.deepEqual(P0.form.modelos, []);
    ok('P1 pacote linha-modelos v1 na base limpa: 91 perguntas, categorias, Center Line, sem modelos; rev 0');

    // P2 · categoria criada, pergunta desativada e modelo de formulário entram; nada é gravado só por gerar
    const antes = await f.evaluate(() => JSON.stringify(Store.data.cil || null) + (Store.data.rev));
    await f.evaluate(() => {
      applyOp(Store.data, { k: 'cil', t: 'cat', it: { id: 'ZZ', nome: '9 · Zona extra' } }); applyOp(Store.data, { k: 'cil', t: 'item', it: { id: 'LIM-02', ativo: false } });
      applyOp(Store.data, { k: 'form', t: 'modelo', it: { id: 'MOD-1', nome: 'Limpeza do coater', tipo: 'limpeza', freq: 'dia', tarefas: [{ id: 't1', txt: 'Limpar' }], ativo: true } });
      Store.data.cil.rev = 1; Store.data.cil.propostas = ['prop-1'];   // o que a Task 4 grava ao aprovar
    });
    const depoisOps = await f.evaluate(() => JSON.stringify(Store.data.cil) + Store.data.rev);
    const P1 = await f.evaluate(() => JSON.parse(JSON.stringify(ModelosEnv.pacote())));
    assert.equal(await f.evaluate(() => JSON.stringify(Store.data.cil) + Store.data.rev), depoisOps, 'gerar o pacote não grava nada');
    assert.ok(P1.cil.categorias.some(c => c.id === 'ZZ')); assert.equal(P1.cil.itens.find(i => i.id === 'LIM-02').ativo, false, 'desativada vem com ativo:false'); assert.equal(P1.cil.itens.length, 91);
    assert.equal(P1.form.modelos.length, 1); assert.equal(P1.form.modelos[0].id, 'MOD-1'); assert.equal(P1.rev, 1); assert.deepEqual(P1.aprovadas, ['prop-1']);
    assert.notEqual(antes, depoisOps);
    ok('P2 categoria criada, pergunta desativada (ativo:false), modelo de formulário, rev e aprovadas no pacote');

    // P3 · partes MT1 remontam (também embaralhadas) no mesmo pacote
    const R = await f.evaluate(async () => {
      const P = ModelosEnv.pacote(), partes = await ModelosEnv.partes(P);
      const emb = partes.slice().reverse(), m = emb.map(s => /^MT1:([^:]+):(\d+)\/(\d+):(.*)$/s.exec(s)), N = +m[0][3], ids = new Set(m.map(x => x[1]));
      const b64 = m.slice().sort((a, b) => a[2] - b[2]).map(x => x[4]).join(''), bin = atob(b64.slice(1)), u8 = Uint8Array.from(bin, c => c.charCodeAt(0));
      const ds = new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw')), txt = await new Response(ds).text();
      return { N, n: partes.length, um: ids.size === 1 && ids.has(P.id), tipo: b64[0], igual: txt === JSON.stringify(P) };
    });
    assert.equal(R.N, R.n); assert.equal(R.um, true); assert.equal(R.tipo, 'Z'); assert.equal(R.igual, true, 'as partes remontam o pacote');
    console.log('   partes de QR do catálogo atual:', R.n);
    ok('P3 QR em partes MT1 (' + R.n + '), fora de ordem, remonta o pacote');

    // P4 · botão em Configuração: QR e arquivo iguais ao pacote
    await f.evaluate(() => { App.tab = 'config'; render(); }); await f.waitForSelector('#modelosEnv');
    await f.click('#modelosEnv'); await f.waitForSelector('#modelosQr svg');
    assert.match(await f.locator('#modelosSt').innerText(), /Parte 1 de \d+/);
    const baixou = new Promise(r => page.once('download', r)); await f.click('#modelosArq'); const dl = await baixou;
    assert.equal(dl.suggestedFilename(), 'modelos-linha.json');
    const arq = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(arq.a, 'linha-modelos'); assert.equal(arq.cil.itens.length, 91); assert.equal(arq.rev, 1); assert.deepEqual(arq.aprovadas, ['prop-1']);
    const rev0 = await f.evaluate(() => Store.data.rev); await f.click('#modelosFecha'); assert.equal(await f.locator('#modelosQr').count(), 0);
    assert.equal(await f.evaluate(() => Store.data.rev), rev0, 'nada é gravado na base');
    ok('P4 botão Enviar modelos ao celular: QR e arquivo modelos-linha.json iguais ao pacote; nada gravado');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
