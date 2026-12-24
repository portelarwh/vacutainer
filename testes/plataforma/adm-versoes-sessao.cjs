// ADM-VERSOES-SESSAO (23/12/2026): ao abrir com a pasta, a Administração confere as versões das páginas e grava o histórico sozinha.
// Sem ninguém na sessão (ou com perfil que só consulta) essa gravação era recusada: ficava uma alteração pendente que ninguém fez, com o aviso
// "Não consegui gravar na pasta", e a troca de pasta era bloqueada. Era uma corrida no CI (base-ok-cria, "abre na pasta sem recusa").
// Prova: sem sessão, nada fica pendente, nada é avisado e o arquivo não muda; quem entra depois não herda pendência e, na conferência
// seguinte, o histórico é gravado no nome dele. Pasta em OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const { bases } = await generate(), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), url = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
  try {
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => { if (window === top) return; window.__av = []; /* o observador vai para o document do módulo (__avLiga, como no abre-recusa): o script de início às vezes não roda de novo nele */ const varre = () => { for (const t of document.querySelectorAll('#toast,.toast,#toasts>*')) { const s = t.innerText.trim(); if (s && !__av.includes(s)) __av.push(s); } }; window.__avLiga = () => { if (window.__avDoc !== document) { window.__avDoc = document; new MutationObserver(varre).observe(document, { subtree: true, childList: true, characterData: true }); } varre(); }; __avLiga(); });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => { }));
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
    await p.evaluate(async ({ bases, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Versoes', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
      for (const [i, f] of Object.entries(files)) { if (!bases[i]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(bases[i])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, files });
    const ler = () => p.evaluate(async a => (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Versoes')).getDirectoryHandle('00. Bases')).getFileHandle(a)).getFile()).text(), files.portal);
    const antes = await ler(); await p.goto(url + '#/portal'); await require('./conectar-pasta.cjs')(p, 'Pasta-Versoes');
    let f = null; for (let i = 0; i < 160 && !f; i++) { for (const q of p.frames().slice(1)) try { if (await q.evaluate(() => typeof Store !== 'undefined' && Store.mode === 'pasta' && !!Vers.dados && !Vers._p)) { await q.evaluate(() => window.__avLiga()); f = q; } } catch (e) { } if (!f) await p.waitForTimeout(250); }
    assert.ok(f, 'a Administração conectou e conferiu as versões');
    let s = await f.evaluate(() => ({ pend: Store.pending, pp: vacPagina.pendente(), err: Store.err, av: __av.filter(t => /não consegui gravar/i.test(t)) }));
    assert.deepEqual(s, { pend: false, pp: false, err: '', av: [] }, 'sem sessão: nada pendente e nenhum aviso de gravação'); assert.equal(await ler(), antes, 'sem sessão: o arquivo não muda');
    console.log('ok sem sessão: confere as versões sem gravar, sem pendência e sem aviso');
    await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', '9099'); localStorage.setItem(x + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await p.waitForFunction(() => vacAppHost.canWrite('portal'), null, { timeout: 15000 });
    await f.evaluate(() => Vers.scan()); s = await f.evaluate(() => ({ pend: Store.pending, err: Store.err })); const d = JSON.parse(await ler()), a = d.audit.filter(x => x.a === 'Versões das páginas').at(-1);
    assert.deepEqual(s, { pend: false, err: '' }, 'com sessão: gravou'); assert.ok(d.config.versoes.log.length > 0, 'com sessão: o histórico das versões está na pasta'); assert.equal(String(a?.uid), '9099', 'com sessão: gravado por quem está na sessão');
    console.log('ok com sessão: a conferência seguinte grava o histórico das versões'); assert.deepEqual(erros, []);
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message); process.exit(1); });
