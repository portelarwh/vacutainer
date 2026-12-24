// ABRE-TENTA-AVISO (24/12/2026): a base do módulo está na pasta e não pôde ser lida; a plataforma tenta de novo sozinha a cada 3 s. Enquanto tenta, o aviso
// e o botão "Tentar conexão novamente" ficam na tela, com o foco. Quando a leitura volta, o módulo conecta e o aviso sai. Vale para os módulos todos
// (casca, ModuleFrame): na criação do quadro e na conexão da pasta. A recusa é simulada só na conferência da casca. OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const { bases } = await generate(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), falhas = [];
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), url = 'http://127.0.0.1:' + srv.address().port + '/';
  /* de = primeira conferência recusada: 1 = ao criar o módulo; 2 = ao conectar */
  const caso = async (nome, id, titulo, de) => {
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), erros = [];
    try {
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => { }));
      await p.addInitScript(({ arq, de }) => { if (window !== top) return; const g = FileSystemFileHandle.prototype.getFile; window.__conf = { n: 0, de, ate: 1e9 };
        FileSystemFileHandle.prototype.getFile = async function () { const c = window.__conf, conf = this.name === arq && /protectFolder/.test(new Error().stack) && ++c.n; const f = await g.call(this);
          if (conf && conf >= c.de && conf <= c.ate) Object.defineProperty(f, 'text', { value: async () => { throw new DOMException('arquivo em uso (teste)', 'NotReadableError'); } }); return f; }; }, { arq: files[id], de });
      await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
      await p.evaluate(async ({ bases, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Tenta', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
        for (const [i, f] of Object.entries(files)) { if (!bases[i]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[i])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, files });
      await p.goto(url + '#/inicio'); await require('./conectar-pasta.cjs')(p, 'Pasta-Tenta'); await p.evaluate(id => { location.hash = '#/' + id; }, id);
      const sec = p.locator('section.module-frame:not([hidden])'), tentar = sec.getByRole('button', { name: 'Tentar conexão novamente' }); await tentar.waitFor({ timeout: 30000 });
      await tentar.focus(); await p.waitForTimeout(300); if (!await tentar.evaluate(e => e === document.activeElement)) await tentar.focus();
      /* olha a cada quadro da tela, por três tentativas automáticas (~10 s) */
      const v = await p.evaluate(async () => { const n0 = __conf.n, B = document.activeElement, r = { sumiu: 0, foco: 0, quadros: 0 }, fim = performance.now() + 11000; while (performance.now() < fim) { await new Promise(requestAnimationFrame); r.quadros++; if (!B.isConnected || !/arquivo em uso|a cada 3 s/.test(B.parentElement.textContent)) r.sumiu++; if (document.activeElement !== B) r.foco++; } return { ...r, texto: B.textContent.trim(), tentativas: __conf.n - n0 }; });
      assert.equal(v.texto, 'Tentar conexão novamente'); assert.ok(v.tentativas >= 6, 'continua tentando sozinha: ' + JSON.stringify(v)); assert.deepEqual([v.sumiu, v.foco], [0, 0], 'o aviso ou o foco saiu durante a tentativa: ' + JSON.stringify(v));
      await p.evaluate(() => { __conf.ate = 0; }); await tentar.waitFor({ state: 'detached', timeout: 12000 });
      await p.waitForFunction(t => { const f = document.querySelector('iframe[title="' + t + '"]'); return f && f.contentWindow.vacPagina?.conectado(); }, titulo, { timeout: 20000 }); await p.waitForTimeout(3500); assert.equal(await tentar.count(), 0, 'o aviso não volta'); assert.deepEqual(erros, []); console.log('ok', nome);
    } catch (e) { falhas.push(nome); console.log('FALHA', nome + ':', e.message.replace(/\n+/g, ' ').slice(0, 400)); } finally { await ctx.close(); }
  };
  try { await Promise.all([caso('Paradas, ao criar o módulo', 'paradas', 'Módulo Paradas', 1), caso('Equipamentos, ao conectar a pasta', 'equip', 'Módulo Equipamentos', 2), caso('Iniciativas, ao conectar a pasta', 'inic', 'Módulo Iniciativas / Ações', 2)]); } finally { await b.close(); srv.close(); }
  assert.deepEqual(falhas, []); console.log('ok abre-tenta-aviso');
})().catch(e => { console.error(e.message); process.exit(1); });
