// PROD-ABRE (22/12/2026): recusa passageira (NotReadableError) ao ler oee-vacutainer-base.json na abertura da Produção.
// Antes: Store.connect lançava; sem cópia no navegador, a Produção abria em modo local com a base VAZIA e editável ("Os dados estão
// só neste navegador"), com a pasta conectada na casca, e não voltava sozinha.
// Casos: A uma recusa na abertura: lê de novo e abre na pasta com os dados; B recusa que continua (sem cópia): fica aguardando a pasta,
// sem editar, com aviso, e volta sozinha quando a leitura passa; C o mesmo com a cópia do navegador; D a base não é criada nem
// regravada por causa da recusa; E alteração feita só neste navegador (modo local) é oferecida para exportar ou descartar ao ler a
// pasta (antes era ignorada e a próxima edição na pasta a sobrescrevia), sem "Gravar agora". Exclusivamente dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const PASTA = 'Pasta-Abre', TITULO = 'Módulo Produção';
(async () => {
  const cache = await generate();
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 1000 } });
  const erros = [];
  try {
    await ctx.addInitScript(() => {
      if (window === top) return;
      /* cada quadro que abre recebe as N recusas (a casca pode abrir e descartar um quadro antes do que fica na tela) */
      let resta = 0; try { resta = +sessionStorage.getItem('__falhasOee') || 0; } catch (e) { }
      /* vigia: com a pasta conectada (dirHandle guardado), o quadro nunca pode passar pela base vazia só no navegador; o escopo provisório da casca, sem pasta, fica fora */
      const vigia = setInterval(() => { try { if (Store.S.mode === 'local' && Store.S.status !== 'iniciando') IDB.get('dirHandle').then(h => { if (h) top.__viuLocal = (top.__viuLocal || 0) + 1; }, () => { }); } catch (e) { } }, 20); setTimeout(() => clearInterval(vigia), 120000);
      const g = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = function () {
        try { if (this.name === 'oee-vacutainer-base.json' && resta > 0) { resta--; top.__recusadas = (top.__recusadas || 0) + 1;  return Promise.reject(new DOMException('O arquivo mudou entre pegar e ler (teste).', 'NotReadableError')); } } catch (e) { }
        return g.apply(this, arguments);
      };
    });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));
    await p.goto(base);
    await p.evaluate(async ({ bases, files, PASTA }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA, { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } }, { bases: cache.bases, files, PASTA });
    const seletor = () => p.evaluate(async PASTA => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA); window.showDirectoryPicker = async () => root; }, PASTA);
    const sessao = () => p.evaluate(() => { const pre = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(pre + 'vac.userId', '9099'); localStorage.setItem(pre + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(pre + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    /* quadro do módulo pronto e novo (o anterior leva a marca __velho) */
    const quadroNovo = async (ms = 45000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const h = await p.$('iframe[title="' + TITULO + '"]:not(.abrindo)');
        const fr = h && await h.contentFrame();
        if (fr && await fr.evaluate(() => !window.__velho && !!(window.vacPagina && window.vacPagina.pronto())).catch(() => false)) return fr;
        await p.waitForTimeout(250);
      }
      const n = JSON.stringify(await p.evaluate(() => ({ quadros: [...document.querySelectorAll('iframe')].map(i => { let w; try { w = { velho: !!i.contentWindow.__velho, pronto: !!(i.contentWindow.vacPagina && i.contentWindow.vacPagina.pronto()) }; } catch (e) { w = e.message; } return [i.title, i.className, w]; }), dialogos: [...document.querySelectorAll('[role=dialog],dialog[open]')].map(d => d.innerText.slice(0, 200)), pasta: (document.querySelector('.folder-info') || {}).innerText })));
      throw new Error('o módulo não apareceu em ' + ms + ' ms (' + n + ') · erros de JavaScript: ' + JSON.stringify(erros).slice(0, 800));
    };
    const marcaVelho = fr => fr.evaluate(() => { window.__velho = 1; });
    /* um clique só, com o módulo sem pendência (com pendência, a casca mostra o aviso de troca, o que o caso 4 quer) */
    const semPendencia = () => p.evaluate(t => [...document.querySelectorAll('iframe[title="' + t + '"]')].every(i => { try { return !i.contentWindow.vacPagina.pendente(); } catch (e) { return false; } }), TITULO);
    const escolherDeNovo = async ({ comPendencia = false } = {}) => {
      if (!comPendencia) { const t0 = Date.now(); while (!(await semPendencia())) { if (Date.now() - t0 > 30000) throw new Error('o módulo continuou com pendência por 30 s'); await p.waitForTimeout(100); } }
      await p.locator('.heading-actions [data-act="connect"]').click();
    };
    const arquivo = () => p.evaluate(async ({ PASTA, n }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle(n)).getFile()).text()); }, { PASTA, n: files.oee });



    /* apaga a cópia do navegador ('cache') da Produção sem nenhum quadro aberto (o quadro aberto a regravaria) */
    const semCopia = async () => {
      await p.goto(base + '#/'); await p.waitForTimeout(800);
      const n = await p.evaluate(async () => { let n = 0; for (const d of await indexedDB.databases()) { if (!/oee-vacutainer-app/.test(d.name)) continue;
        const db = await new Promise((r, j) => { const q = indexedDB.open(d.name); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
        if (db.objectStoreNames.contains('kv')) { const ks = await new Promise(r => { const q = db.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => r(q.result); });
          for (const k of ks) if (/(^|\.)cache$|(^|\.)pending$/.test(String(k))) { await new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = r; }); n++; } }
        db.close(); } return n; });
      return n;
    };
    const abrirCom = async falhas => { await p.evaluate(n => { sessionStorage.setItem('__falhasOee', String(n)); window.__recusadas = 0; }, falhas); await p.goto(base + '#/oee'); await p.reload(); return quadroNovo(); };
    const estado = fr => fr.evaluate(() => ({ modo: Store.S.mode, dias: (Store.S.db && Store.S.db.productionDays || []).length, status: Store.S.status, texto: document.body.innerText }));

    // 0 primeira conexão (sem recusa): o arquivo tem dias de produção
    await p.goto(base + '#/oee'); await seletor();
    await require('./conectar-pasta.cjs')(p, PASTA); await sessao();
    let f = await quadroNovo();
    const dias0 = (await arquivo()).productionDays.length;
    assert.ok(dias0 > 0, 'a base fictícia tem dias de produção');
    const tamanho0 = JSON.stringify(await arquivo()).length;

    // A uma recusa na abertura (pasta lembrada, página recarregada, sem cópia do navegador): lê de novo e abre na pasta
    console.log('cópias apagadas', await semCopia());
    f = await abrirCom(1);
    await f.waitForFunction(() => Store.S.mode === 'pasta' || Store.S.mode === 'local' || Store.S.mode === 'aguardando', null, { timeout: 30000 });
    let e = await estado(f);
    assert.ok(await p.evaluate(() => window.__recusadas) >= 1, 'a recusa aconteceu no quadro');
    assert.equal(e.modo, 'pasta', 'uma recusa passageira não deixa a Produção fora da pasta: ' + e.modo + ' · ' + e.status);
    assert.equal(e.dias, dias0, 'os dias da base aparecem');
    assert.doesNotMatch(e.texto, /só neste navegador/, 'sem o aviso de dados só no navegador');
    assert.equal(await p.evaluate(() => window.__viuLocal || 0), 0, 'nenhum quadro passou pela base vazia só no navegador');
    console.log('ok A uma recusa na abertura: lê de novo e abre na pasta com os dados');

    // B recusa que continua (sem cópia do navegador): aguardando a pasta, sem editar, com aviso; volta sozinha quando a leitura passa
    console.log('cópias apagadas', await semCopia());
    f = await abrirCom(8);
    await f.waitForFunction(() => Store.S.mode === 'local' || Store.S.mode === 'aguardando', null, { timeout: 30000 }).catch(() => {});
    e = await estado(f);
    assert.notEqual(e.modo, 'local', 'com a pasta conectada, nunca a base vazia editável só no navegador');
    assert.equal(await p.evaluate(() => window.__viuLocal || 0), 0, 'nenhum quadro passou pela base vazia só no navegador');
    assert.equal(e.modo, 'aguardando', 'fica aguardando a pasta: ' + e.modo);
    assert.match(e.texto, /não deixou ler a base da Produção/, 'aviso claro de que a base não pôde ser lida');
    const editar = await f.evaluate(() => { try { Store.mutate(d => { d.settings.testeAbre = 'x'; }); return 'editou'; } catch (er) { return er.message; } });
    assert.notEqual(editar, 'editou', 'sem edição enquanto não lê a base');
    await f.waitForFunction(() => Store.S.mode === 'pasta', null, { timeout: 60000 });
    e = await estado(f);
    assert.equal(e.dias, dias0, 'voltou sozinha com os dias da base');
    console.log('ok B recusa que continua: aguardando a pasta, sem editar, com aviso; volta sozinha');

    // C o mesmo com a cópia do navegador (cache): aguardando e volta sozinha
    await f.waitForFunction(() => IDB.get('cache').then(c => !!(c && c.db)), null, { timeout: 20000 }).catch(() => {});
    f = await abrirCom(8);
    await f.waitForFunction(() => Store.S.mode === 'aguardando' || Store.S.mode === 'local', null, { timeout: 30000 }).catch(() => {});
    e = await estado(f);
    assert.equal(e.modo, 'aguardando', 'com cópia: aguardando a pasta: ' + e.modo);
    await f.waitForFunction(() => Store.S.mode === 'pasta', null, { timeout: 60000 });
    console.log('ok C com a cópia do navegador: aguardando e volta sozinha');

    // D a recusa nunca cria nem regrava a base
    assert.equal((await arquivo()).productionDays.length, dias0, 'o arquivo continua com os dias');
    assert.equal(JSON.stringify(await arquivo()).length, tamanho0, 'o arquivo não foi regravado');
    console.log('ok D a recusa não cria nem regrava a base');

    // E alteração feita só neste navegador: ao ler a pasta, aparece para exportar ou descartar; nada é gravado na pasta
    await f.evaluate(() => IDB.set('pending', { db: Object.assign(JSON.parse(Store.serialize(Model.emptyBase('Pessoa Fictícia'))), { marcaTeste: 'local' }), baseVersion: 0, at: U.nowIso(), mode: 'local', baseId: 'base-local-teste' }));
    f = await abrirCom(0);
    await f.waitForFunction(() => /Alterações não gravadas encontradas/.test(document.body.innerText), null, { timeout: 30000 });
    assert.ok(await f.$('[data-vac-pend-local]'), 'explica que foram feitas só neste navegador');
    assert.ok(await f.$('#pDl'), 'oferece exportar');
    assert.equal(await f.$('#pApply'), null, 'não oferece gravar por cima da base da pasta');
    assert.equal((await f.evaluate(async () => IDB.get((await IDB.chaves('pend:'))[0]))).mode, 'local', 'a alteração continua guardada até a pessoa decidir');
    assert.equal(JSON.stringify(await arquivo()).length, tamanho0, 'o arquivo da pasta não foi tocado');
    console.log('ok E alteração só deste navegador: oferecida para exportar ou descartar, sem gravar na pasta');

    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok producao-abre: sem erro de JavaScript');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
