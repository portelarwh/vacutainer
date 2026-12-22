// LER-FIRME (22/12/2026): o navegador recusa ler um arquivo que mudou entre pegar e ler (NotReadableError). A casca lia as bases
// no mesmo instante em que um módulo gravava e o chip ficava em "Erro a conferir" sem erro na base (CI da main: base-vazia, 17 e 18/12/2026).
// Prova: (1) a leitura recusada 2 vezes é repetida e a casca abre sem erro; (2) recusa que continua segue como erro (não some o problema real).
// O NotReadableError é simulado só na janela da casca (os módulos não mudam). Pasta fictícia em OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const cache = await generate(), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')());
  /* recusas: quantas leituras de paradas-base.json a casca recebe como NotReadableError (Infinity = sempre) */
  const abrir = async recusas => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
    await p.addInitScript(n => {
      if (window.top !== window) return;   /* só a casca */
      window.__nre = { lidas: 0, recusadas: 0 }; const orig = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = async function () {
        const f = await orig.call(this);
        if (this.name !== 'paradas-base.json') return f;
        window.__nre.lidas++;
        if (window.__nre.recusadas >= n) return f;
        window.__nre.recusadas++;
        Object.defineProperty(f, 'text', { value: async () => { throw new DOMException('The requested file could not be read, typically due to permission problems that have occurred after a reference to a file was acquired.', 'NotReadableError'); } });
        return f;
      };
    }, recusas === Infinity ? 1e9 : recusas);
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Leitura-Ficticia', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: cache.bases, files });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#/oee');
    await require('./conectar-pasta.cjs')(p, 'Pasta-Leitura-Ficticia');
    await p.waitForFunction(() => window.__nre.lidas > 0, null, { timeout: 30000 });
    await p.waitForTimeout(1500);
    const casca = (await p.locator('body').innerText()).replace(/\s+/g, ' ');
    return { ctx, p, erros, casca, nre: await p.evaluate(() => window.__nre) };
  };
  try {
    { const { ctx, erros, casca, nre } = await abrir(2);
      assert.doesNotMatch(casca, /Erro a conferir/, 'leitura recusada por um instante não vira "Erro a conferir"');
      assert.equal(nre.recusadas, 2, 'as duas primeiras leituras foram recusadas: ' + JSON.stringify(nre));
      assert.ok(nre.lidas >= 3, 'a casca leu de novo depois das recusas: ' + JSON.stringify(nre));
      assert.doesNotMatch(casca, /could not be read/, 'sem a mensagem do navegador na tela');
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
      console.log(`ok arquivo que muda durante a leitura: a casca lê de novo (${nre.lidas} leituras, ${nre.recusadas} recusadas) e abre sem "Erro a conferir"`);
      await ctx.close(); }
    { const { ctx, erros, casca, nre } = await abrir(Infinity);
      assert.ok(nre.recusadas >= 4, 'tentou 4 vezes antes de desistir: ' + JSON.stringify(nre));
      assert.match(casca, /Erro a conferir/, 'recusa que continua é erro, como antes');
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
      console.log(`ok recusa que continua segue como erro ("Erro a conferir"; ${nre.recusadas} tentativas)`);
      await ctx.close(); }
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
