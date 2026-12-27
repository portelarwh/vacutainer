// AVISO-PRAZO (27/12/2026) · o aviso da casca some sozinho em 7 s. Se o prazo de um aviso vencia no instante em que outro era pedido, ele apagava o NOVO antes de aparecer: quem entrava no
// lugar de outra pessoa não via "O texto que outra pessoa não salvou foi descartado". Era a falha solta do troca-pessoa (o "Pasta conectada" vence perto da troca). Aqui essa ordem é
// forçada: os prazos de 7 s ficam retidos e o vencido roda logo depois do pedido do aviso novo. Modo normal, pasta e pessoas fictícias, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const FILES = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const AVISO = 'O texto que outra pessoa não salvou foi descartado.';
(async () => {
  const { bases } = await require('./generate-fixtures.cjs')(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  bases.cad.usuarios.push({ ...bases.cad.usuarios.find(u => u.codigo === '9099'), codigo: '9089', nome: 'Pessoa Fictícia B' });
  let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const p = await b.newPage(), erros = [], url = 'http://127.0.0.1:' + srv.address().port + '/'; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    await p.addInitScript(() => { if (window.top !== window) return; const st = window.setTimeout.bind(window), ct = window.clearTimeout.bind(window), presos = window.__presos = new Map(); let n = 1e9; window.__forcou = 0;
      window.clearTimeout = i => { presos.delete(i); ct(i); };
      window.setTimeout = (f, ms, ...a) => { if (ms === 7000) { presos.set(++n, f); return n; }   /* o prazo do aviso: só vence quando o teste manda */
        if (typeof f === 'function' && /trocouPessoa/.test(String(f))) return st(() => { f(); for (const [i, v] of [...presos]) { presos.delete(i); __forcou++; v(); } }, ms);   /* o pedido do aviso novo e, em seguida, o prazo vencido do anterior */
        return st(f, ms, ...a); }; });
    await p.goto(url);
    await p.evaluate(async ({ bases, FILES }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, f] of Object.entries(FILES)) { if (!bases[id]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, FILES });
    await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    /* a outra pessoa entra em outra aba deste navegador: a sessão muda e a casca percebe sozinha */
    const entra = id => p.evaluate(i => { const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', i); localStorage.setItem(k + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id: i, ate: Date.now() + 36e5 })); }, id);
    const digita = async () => { let f; for (let i = 0; ; i++) try { f = await require('./quadro-pronto.cjs')(p, 'Módulo Gestão de Gel'); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 }); break; } catch (e) { if (i > 5) throw e; await p.waitForTimeout(300); }
      await f.evaluate(() => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); }); await f.locator('[data-rg="obs"]:enabled').first().fill('texto fictício'); assert.equal(await f.evaluate(() => vacPagina.temDigitado()), true); };
    const troca = async (id, n) => { await entra(id); await p.waitForFunction(n => __forcou >= n, n, { timeout: 20000 }); await p.waitForTimeout(500); return p.evaluate(() => document.querySelector('.toast')?.innerText.trim() || ''); };

    await entra('9099'); await p.evaluate(() => { location.hash = '#/gel'; }); await digita(); assert.match(await p.locator('.toast').innerText(), /^Pasta conectada/); assert.equal(await p.evaluate(() => __presos.size), 1);
    assert.equal(await troca('9089', 1), AVISO, 'o prazo do aviso anterior não apaga o novo'); console.log('ok o aviso novo aparece mesmo com o prazo do anterior vencendo na mesma hora');
    await digita(); assert.equal(await troca('9099', 2), AVISO, 'o mesmo texto pedido de novo também é um aviso novo'); console.log('ok o mesmo aviso pedido de novo não some com o prazo do primeiro');
    assert.equal(await p.evaluate(() => __presos.size), 1, 'o aviso novo tem o seu prazo'); await p.evaluate(() => { for (const [i, v] of [...__presos]) { __presos.delete(i); v(); } }); await p.locator('.toast').waitFor({ state: 'detached', timeout: 5000 }); console.log('ok vencido o próprio prazo, o aviso some');
    assert.deepEqual(erros, []); console.log('casca-aviso-prazo: ok');
  } catch (e) { console.error('FALHA casca-aviso-prazo:', e.stack || e); process.exitCode = 1; }
  finally { if (b) await b.close(); srv.close(); }
})();
