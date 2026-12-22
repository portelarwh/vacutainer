// FUSO-FONTES e CTRP-05 (22/12/2026), casca.
// (1) A demonstração abre igual com o aparelho em Brasília, Los Angeles e Tóquio: o cenário da casca anda no dia da planta (fuso do cadastro), como o
//     dos módulos. Antes, em Tóquio depois da meia-noite local, a casca ficava um dia à frente e a Visão da linha mostrava OEE "—" (0 de 69 reportes).
//     "Publicação das fontes" mostra a hora da planta, não a do aparelho.
// (2) O foco da janela relê as bases no máximo a cada 1,5 s, como os módulos; foco dentro da janela vira uma releitura única no fim dela (gravação feita
//     noutro lugar não fica escondida até o intervalo de 1 min); o botão Atualizar relê na hora.
// Pasta fictícia em OPFS e dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(require('./chromium.cjs')());
  try {
    // 1) mesmo instante, três fusos do aparelho: 27/11 13:00 em Brasília, 08:00 em Los Angeles e 28/11 01:00 em Tóquio
    const vis = {};
    for (const tz of ['America/Sao_Paulo', 'America/Los_Angeles', 'Asia/Tokyo']) {
      const ctx = await b.newContext({ timezoneId: tz, viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message));
      await p.clock.setFixedTime(new Date('2026-11-27T16:00:00Z'));
      await p.goto(base + '?demo=1'); await p.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
      await p.waitForFunction(() => /Publicação das fontes: Produção \d/.test(document.body.innerText), null, { timeout: 30000 });
      const t = (await p.locator('body').innerText()).replace(/\s+/g, ' ');
      vis[tz] = { oee: (t.match(/OEE publicado (\S+)/) || [])[1], reportes: (t.match(/(\d+ de \d+) reportes/) || [])[1], pub: (t.match(/Publicação das fontes: ([^·]+·[^C]+?) Conferir/) || [])[1] };
      assert.deepEqual(erros, [], tz + ': sem erro de JavaScript');
      await ctx.close();
    }
    const sp = vis['America/Sao_Paulo'];
    assert.ok(sp.oee && sp.oee !== '—' && sp.reportes, 'Brasília abre com OEE publicado: ' + JSON.stringify(sp));
    for (const tz of ['America/Los_Angeles', 'Asia/Tokyo']) assert.deepEqual(vis[tz], sp, `${tz}: a Visão da linha é a mesma de Brasília (dia e hora da planta): ` + JSON.stringify(vis));
    console.log(`ok demonstração igual em Brasília, Los Angeles e Tóquio: OEE ${sp.oee}, ${sp.reportes} reportes, publicação ${sp.pub.trim()}`);

    // 2) foco: no máximo uma releitura a cada 1,5 s; Atualizar relê na hora
    const cache = await generate();
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
    await p.addInitScript(() => {
      if (window.top !== window) return;   /* conta só as leituras da casca */
      window.__lidasT = []; const orig = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = async function () { if (this.name === 'paradas-base.json' && !window.__gravando) window.__lidasT.push(Date.now()); return orig.call(this); };
    });
    await p.goto(base);
    await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Foco-Ficticia', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: cache.bases, files });
    await p.goto(base + '#/oee');
    await require('./conectar-pasta.cjs')(p, 'Pasta-Foco-Ficticia');
    await p.waitForTimeout(2500);   /* passa a janela de 1,5 s do último foco */
    const lidas = () => p.evaluate(() => window.__lidasT.length), foco = () => p.evaluate(() => window.dispatchEvent(new Event('focus')));
    let n0 = await lidas();
    await foco(); await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 10000 });   /* fora da janela: relê na hora */
    const n1 = await lidas();
    /* outra pessoa grava a base dentro da janela de 1,5 s e o foco volta várias vezes */
    const gravou = await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Foco-Ficticia')).getDirectoryHandle('00. Bases');
      window.__gravando = true; try { const h = await d.getFileHandle('paradas-base.json'), o = JSON.parse(await (await h.getFile()).text()), w = await h.createWritable(); await w.write(JSON.stringify(o, null, 1)); await w.close(); return Date.now(); } finally { window.__gravando = false; } });   /* a leitura do próprio teste não conta */
    for (let i = 0; i < 5; i++) { await foco(); await p.waitForTimeout(100); }
    assert.equal((await lidas()) - n1, 0, 'focos dentro da janela não releem na hora');
    await p.waitForTimeout(1800);
    const depois = await p.evaluate(() => window.__lidasT.slice());
    assert.equal(depois.length - n1, 1, `focos dentro da janela viram uma releitura única no fim dela (releu ${depois.length - n1})`);
    assert.ok(depois[depois.length - 1] > gravou, 'a releitura do fim da janela vem depois da gravação: a casca não fica com o dado velho até o intervalo de 1 min');
    console.log('ok foco: fora da janela relê na hora; 5 focos dentro de 1,5 s viram 1 releitura no fim da janela, depois da gravação feita noutro lugar');
    await p.waitForTimeout(2000); await foco(); await p.waitForFunction(n => window.__lidasT.length > n, depois.length, { timeout: 10000 });
    n0 = await lidas();
    await p.locator('.heading-actions').getByRole('button', { name: 'Atualizar' }).click();
    await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 1000 });
    console.log('ok Atualizar relê na hora, mesmo logo depois de um foco');
    await ctx.close();
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
