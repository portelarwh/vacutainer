// Casca (22/12/2026): escolher de novo a pasta já conectada (ou já lembrada) numa página de módulo faz o módulo aparecer de novo.
// Antes, a casca zerava os quadros e, como a sessão (escopo da pasta) não mudava, não voltava a abrir o módulo: a página ficava sem quadro.
// Casos: 1 primeira conexão; 2 escolher de novo a mesma pasta na mesma página; 3 página recarregada (pasta lembrada) e escolhida de novo;
// 4 com uma alteração pendente na fila: "Trocar mesmo assim" com a mesma pasta; o módulo reaberto oferece "Gravar agora" e a alteração chega ao arquivo (nada se perde).
// Exclusivamente dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const PASTA = 'Pasta-Mesma', TITULO = 'Módulo Produção';
(async () => {
  const cache = await generate();
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 1000 } });
  const erros = [];
  try {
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

    // 1 primeira conexão
    await p.goto(base + '#/oee'); await seletor();
    await require('./conectar-pasta.cjs')(p, PASTA); await sessao();
    let f = await quadroNovo();
    console.log('ok primeira conexão: o módulo aparece');

    // 2 escolher de novo a mesma pasta, na mesma página
    await marcaVelho(f); await escolherDeNovo();
    f = await quadroNovo();
    console.log('ok mesma pasta escolhida de novo na mesma página: o módulo aparece');

    // 2b botão pressionado enquanto a página relê as bases (foco da janela): soltar ainda é um clique e a escolha abre (antes, a releitura
    //    desabilitava "Trocar pasta" entre o pressionar e o soltar e o navegador não emitia o clique)
    { const t0 = Date.now(); while (!(await semPendencia())) { if (Date.now() - t0 > 30000) throw new Error('o módulo continuou com pendência'); await p.waitForTimeout(100); } }
    await p.evaluate(() => { window.__leituras = 0; window.__escolhas = 0; const g = FileSystemFileHandle.prototype.getFile; if (!g.__lento) { const lento = async function () { window.__leituras++; await new Promise(r => setTimeout(r, 200)); return g.apply(this, arguments); }; lento.__lento = true; FileSystemFileHandle.prototype.getFile = lento; } const pk = window.showDirectoryPicker; window.showDirectoryPicker = async (...a) => { window.__escolhas++; return pk(...a); }; });
    await marcaVelho(f);
    const bx = await p.locator('.heading-actions [data-act="connect"]').boundingBox();
    await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.mouse.down();
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.waitForFunction(() => window.__leituras > 0, null, { timeout: 10000 });   /* a releitura do foco começou */
    await p.waitForTimeout(40); await p.mouse.up();
    await p.waitForFunction(() => window.__escolhas > 0, null, { timeout: 5000 }).catch(() => {});
    assert.equal(await p.evaluate(() => window.__escolhas), 1, 'soltar o botão durante a releitura ainda abre a escolha da pasta');
    f = await quadroNovo();
    console.log('ok botão pressionado durante a releitura das bases: o clique não se perde');

    // 3 página recarregada: a pasta volta sozinha (lembrada) e é escolhida de novo
    await p.reload(); await seletor();
    f = await quadroNovo();
    await marcaVelho(f); await escolherDeNovo();
    f = await quadroNovo();
    console.log('ok pasta lembrada escolhida de novo depois de recarregar: o módulo aparece');

    // 4 alteração pendente na fila: a gravação falha; "Trocar mesmo assim" com a mesma pasta; a alteração chega ao arquivo
    await f.evaluate(() => { localStorage.setItem('vac.userId', '9099'); localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); });
    const bloquear = async on => { for (const alvo of [p, f]) await alvo.evaluate(on => { const P = FileSystemFileHandle.prototype; if (on) { if (!P.__cw) P.__cw = P.createWritable; P.createWritable = async function () { throw new DOMException('pasta sem resposta (simulada)', 'NoModificationAllowedError'); }; } else if (P.__cw) { P.createWritable = P.__cw; delete P.__cw; } }, on).catch(() => {}); };
    await bloquear(true);
    await f.evaluate(() => Store.mutate((db, audit) => { db.settings.testeMesmaPasta = 'x1'; audit({ action: 'edição', entity: 'config', entityId: 'testeMesmaPasta', field: 'testeMesmaPasta', before: null, after: 'x1' }); }));
    await f.waitForFunction(() => window.vacPagina.pendente(), null, { timeout: 20000 });
    /* a gravação falhou e a alteração ficou guardada neste navegador (o que o diálogo da casca promete devolver) */
    { const t0 = Date.now(); let ok = false; while (Date.now() - t0 < 20000 && !(ok = await f.evaluate(async () => Store.S.status === 'erro' && (await Store.IDB.chaves('pend:')).length > 0))) await p.waitForTimeout(250); assert.ok(ok, 'a alteração ficou guardada no navegador depois da falha'); }
    assert.notEqual((await arquivo()).settings.testeMesmaPasta, 'x1', 'a gravação bloqueada não chegou ao arquivo');
    await marcaVelho(f); await escolherDeNovo({ comPendencia: true });
    const trocar = p.getByRole('button', { name: 'Trocar mesmo assim' });
    await trocar.waitFor({ timeout: 20000 });
    await bloquear(false);
    await trocar.click();
    f = await quadroNovo();
    /* o módulo reaberto acha a alteração guardada neste navegador e oferece gravá-la (o que já fazia ao reabrir a pasta) */
    await f.locator('#pApply').click({ timeout: 30000 });
    const t0 = Date.now(); let v;
    while (Date.now() - t0 < 30000) { v = (await arquivo()).settings.testeMesmaPasta; if (v === 'x1') break; await p.waitForTimeout(500); }
    assert.equal(v, 'x1', 'a alteração pendente chega ao arquivo depois de escolher de novo a mesma pasta');
    console.log('ok alteração pendente: escolher de novo a mesma pasta não perde a alteração');

    // 5 trocar para outra pasta durante uma leitura lenta da atual: a leitura atrasada da pasta anterior não volta para a tela
    await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Outra', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const b = JSON.parse(JSON.stringify(bases[id])); if (id === 'oee') { b.settings = b.settings || {}; b.settings.marcaPasta = 'outra'; } const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(b)); await w.close(); }
      window.__outra = root; }, { bases: cache.bases, files });
    { const t0 = Date.now(); while (!(await semPendencia())) { if (Date.now() - t0 > 30000) throw new Error('o módulo continuou com pendência'); await p.waitForTimeout(100); } }
    await p.evaluate(() => { window.__leituras = 0; const g = FileSystemFileHandle.prototype.getFile; const lento = async function () { window.__leituras++; await new Promise(r => setTimeout(r, 1500)); return g.apply(this, arguments); }; FileSystemFileHandle.prototype.getFile = lento; window.__getFile = g; window.showDirectoryPicker = async () => window.__outra; });
    await marcaVelho(f);
    await p.evaluate(() => window.dispatchEvent(new Event('focus')));
    await p.waitForFunction(() => window.__leituras > 0, null, { timeout: 10000 });
    await p.locator('.heading-actions [data-act="connect"]').click();
    await p.evaluate(() => { FileSystemFileHandle.prototype.getFile = window.__getFile; });
    f = await quadroNovo();
    await p.waitForTimeout(4000);   /* a leitura lenta da pasta anterior termina nesse intervalo */
    assert.match(await p.locator('.folder-info').innerText(), /Pasta-Outra/, 'a casca mostra a pasta escolhida');
    assert.equal(await f.evaluate(() => Store.S.db.settings.marcaPasta), 'outra', 'o módulo lê a pasta escolhida');
    console.log('ok trocar de pasta durante uma leitura lenta: fica só a pasta escolhida');

    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok casca-mesma-pasta: sem erro de JavaScript');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
