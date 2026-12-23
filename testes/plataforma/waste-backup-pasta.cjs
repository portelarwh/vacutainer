// Waste, Configuração › Backups (WASTE-BK-PASTA): a lista e o "Restaurar" ficam presos à pasta em que a leitura começou.
// 1) A lista da pasta anterior que chega depois da troca de pasta não aparece: aparece a da pasta conectada.
// 2) Lista desenhada, pasta trocada, clique em Restaurar: nada é restaurado do arquivo da pasta anterior; a lista é lida de novo.
// Pastas fictícias no próprio quadro (demonstração); nada é gravado.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [], externos = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Waste');
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length && typeof renderBackups === 'function' && document.getElementById('bkList'));
    await f.evaluate(() => {
      const nf = () => { const e = new Error('não existe'); e.name = 'NotFoundError'; throw e; }, base = PAGE.baseFile.replace(/\.json$/i, '');
      // pasta fictícia: "00. Backups/Perdas" com um backup cujo nome diz de que pasta ele é; a listagem pode ser segurada até o teste soltar
      window.__pasta = (nome, segura) => { const arq = base + '_2026-12-20_pasta-' + nome + '.json';
        const sub = { entries: async function* () { if (segura) await segura.p; yield [arq, { kind: 'file', name: arq, getFile: async () => ({ lastModified: Date.parse('2026-12-20T10:00:00Z'), size: 2048, text: async () => JSON.stringify({ schema: 'perdas-base', pasta: nome }) }) }]; }, getDirectoryHandle: async () => nf() };
        const bk = { entries: async function* () {}, getDirectoryHandle: async n => n === PAGE.backupDir.split('/')[1] ? sub : nf() };
        return { nome, getDirectoryHandle: async n => n === PAGE.backupDir.split('/')[0] ? bk : nf(), getFileHandle: async () => nf() }; };
      window.__S0 = { mode: ST.mode, dir: ST.dir }; window.__rest = []; window.__restOrig = restoreBase; restoreBase = async (d, n) => { __rest.push(n); return false; };
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
    });
    const lista = () => f.evaluate(() => document.getElementById('bkList').innerText);

    await caso('a lista da pasta anterior que chega depois da troca não aparece: aparece a da pasta conectada', async () => {
      const r = await f.evaluate(async () => {
        const seg = {}; seg.p = new Promise(r => { seg.solta = r; });
        ST.mode = 'pasta'; ST.dir = __pasta('A', seg); const p = renderBackups(); await new Promise(r => setTimeout(r, 30));
        ST.dir = __pasta('B'); seg.solta(); await p; await new Promise(r => setTimeout(r, 50));
        const txt = document.getElementById('bkList').innerText; Object.assign(ST, __S0); return txt; });
      assert.match(r, /pasta-B/, 'a lista da pasta conectada: ' + r); assert.doesNotMatch(r, /pasta-A/, 'a lista da pasta anterior apareceu');
    });
    await caso('pasta trocada depois da lista desenhada: Restaurar não usa o arquivo da pasta anterior e a lista é lida de novo', async () => {
      const r = await f.evaluate(async () => {
        ST.mode = 'pasta'; ST.dir = __pasta('A'); await renderBackups(); const antes = document.getElementById('bkList').innerText;
        ST.dir = __pasta('B'); __rest.length = 0; __av.length = 0;
        document.querySelector('[data-bkr]').click(); await new Promise(r => setTimeout(r, 150));
        const depois = document.getElementById('bkList').innerText; Object.assign(ST, __S0); return { antes, depois, rest: [...__rest], av: __av.join(' | ') }; });
      assert.match(r.antes, /pasta-A/); assert.deepEqual(r.rest, [], 'restaurou da pasta anterior: ' + r.rest);
      assert.match(r.av, /pasta conectada mudou/); assert.match(r.depois, /pasta-B/, 'a lista foi lida de novo: ' + r.depois);
    });
    await caso('sem troca de pasta, Restaurar usa o arquivo da lista', async () => {
      const r = await f.evaluate(async () => { ST.mode = 'pasta'; ST.dir = __pasta('C'); await renderBackups(); __rest.length = 0;
        document.querySelector('[data-bkr]').click(); await new Promise(r => setTimeout(r, 150)); Object.assign(ST, __S0); return [...__rest]; });
      assert.equal(r.length, 1); assert.match(r[0], /pasta-C/);
    });
    await caso('a mesma pasta reconectada (outro objeto) não é recusada: Restaurar usa o arquivo da lista', async () => {
      const r = await f.evaluate(async () => { const a = __pasta('D'); a.isSameEntry = async o => o === a || o.__de === a; ST.mode = 'pasta'; ST.dir = a; await renderBackups(); __rest.length = 0; __av.length = 0;
        const b = __pasta('D'); b.__de = a; b.isSameEntry = async o => o === b || o === a; ST.dir = b;
        document.querySelector('[data-bkr]').click(); await new Promise(r => setTimeout(r, 150)); Object.assign(ST, __S0); return { rest: [...__rest], av: __av.join(' | ') }; });
      assert.equal(r.rest.length, 1, 'recusou a mesma pasta: ' + r.av); assert.doesNotMatch(r.av, /pasta conectada mudou/);
    });
    await caso('Baixar com a pasta trocada: "Nada foi baixado"', async () => {
      const r = await f.evaluate(async () => { ST.mode = 'pasta'; ST.dir = __pasta('E'); await renderBackups(); ST.dir = __pasta('F'); __av.length = 0;
        document.querySelector('[data-bkd]').click(); await new Promise(r => setTimeout(r, 150)); Object.assign(ST, __S0); return __av.join(' | '); });
      assert.match(r, /pasta conectada mudou[\s\S]*Nada foi baixado/);
    });
    await caso('falha ao ler a pasta de backups não diz "Nenhum backup ainda"', async () => {
      const r = await f.evaluate(async () => { const p = __pasta('G'); p.getDirectoryHandle = async () => { const e = new Error('acesso negado'); e.name = 'NotAllowedError'; throw e; };
        ST.mode = 'pasta'; ST.dir = p; await renderBackups(); const t = document.getElementById('bkList').innerText; Object.assign(ST, __S0); return t; });
      assert.doesNotMatch(r, /Nenhum backup ainda/); assert.match(r, /Não consegui ler a lista de backups[\s\S]*acesso negado/);
    });
    await f.evaluate(() => { Object.assign(ST, __S0); restoreBase = __restOrig; });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-backup-pasta');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
