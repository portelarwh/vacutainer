// CASCA-VERSAO-FIRME (23/12/2026): antes de criar o módulo e antes de conectar a pasta, a casca confere a versão da base (protectFolder).
// O navegador recusa ler um arquivo que mudou entre pegar e ler (NotReadableError). Uma recusa só, nessa hora, deixava o módulo sem abrir
// ou aberto sem a pasta, até alguém clicar em "Tentar conexão novamente" (CI: base-ok-cria, "abre na pasta sem recusa", 2 vezes).
// Prova: a recusa passageira é lida de novo nos dois momentos, na base e no cadastro; a que continua segue como erro, com o botão, e o
// botão conecta. A recusa é simulada só na janela da casca e só nessa conferência. Pasta em OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const { bases } = await generate(), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), falhas = [];
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), url = 'http://127.0.0.1:' + srv.address().port + '/';
  /* de..ate: quais leituras da conferência (1ª = ao criar o módulo; a seguinte = ao conectar) são recusadas */
  const caso = async (nome, { arq, de, ate, fica }) => {
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), erros = [];
    try {
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => { }));
      await p.addInitScript(({ arq, de, ate }) => {
        if (window !== top) return; const g = FileSystemFileHandle.prototype.getFile; window.__conf = { n: 0, rec: 0, de, ate };
        FileSystemFileHandle.prototype.getFile = async function () {
          const c = window.__conf, conf = this.name === arq && /protectFolder/.test(new Error().stack) && ++c.n; const f = await g.call(this);
          if (conf && conf >= c.de && conf <= c.ate) { c.rec++; Object.defineProperty(f, 'text', { value: async () => { throw new DOMException('mudou durante a leitura (teste)', 'NotReadableError'); } }); }
          return f; };
      }, { arq, de, ate });
      await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
      await p.evaluate(async ({ bases, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Versao', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
        for (const [i, f] of Object.entries(files)) { if (!bases[i]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[i])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, files });
      await p.goto(url + '#/portal'); await require('./conectar-pasta.cjs')(p, 'Pasta-Versao');
      const naPasta = async ms => { for (let i = 0; i < ms / 200; i++) { for (const f of p.frames().slice(1)) try { if (await f.evaluate(() => typeof Store !== 'undefined' && Store.mode === 'pasta' && !vacPagina.pendente())) return true; } catch (e) { } await p.waitForTimeout(200); } return false; };
      const tentar = p.getByRole('button', { name: 'Tentar conexão novamente' });
      if (!fica) { assert.ok(await naPasta(12000), 'o módulo conecta sozinho'); assert.equal(await tentar.count(), 0, 'sem pedir nova tentativa'); }
      else { await tentar.waitFor({ timeout: 15000 }); assert.equal(await naPasta(600), false, 'recusa que continua não conecta'); await p.evaluate(() => { window.__conf.ate = 0; }); await tentar.click(); assert.ok(await naPasta(12000), 'o botão conecta quando a leitura volta'); }
      const c = await p.evaluate(() => window.__conf); assert.ok(c.rec >= (fica ? 4 : ate - de + 1), 'a recusa aconteceu: ' + JSON.stringify(c)); assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok', nome);
    } catch (e) { falhas.push(nome); console.log('FALHA', nome + ':', e.message.split('\n')[0]); } finally { await ctx.close(); }
  };
  try {
    await Promise.all([caso('recusa ao criar o módulo: lê de novo e abre', { arq: files.portal, de: 1, ate: 1 }), caso('recusa ao conectar a pasta: lê de novo e conecta', { arq: files.portal, de: 2, ate: 2 })]);
    await Promise.all([caso('recusa do cadastro ao conectar: lê de novo e conecta', { arq: files.cad, de: 2, ate: 4 }), caso('recusa que continua: erro com o botão, e o botão conecta', { arq: files.portal, de: 2, ate: 1e9, fica: true })]);
  } finally { await b.close(); srv.close(); }
  assert.deepEqual(falhas, []);
})().catch(e => { console.error(e.message); process.exit(1); });
