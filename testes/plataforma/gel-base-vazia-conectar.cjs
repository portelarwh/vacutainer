// Plataforma 3.1.2 · GEL-VAZIA (relato do responsável, 01/12/2026): com 00. Bases/fifo-base.json de 0 bytes (ou sem o arquivo), o Gel não fica
// num ciclo "Base não encontrada" → "Base encontrada" → "Base carregada" (falso) → de novo. Como o Waste: ao conectar pela plataforma, pergunta
// "Criar a base nesta pasta?" e cria; recusando, não se diz conectado e o arquivo fica como está. Escolher a pasta de novo com o arquivo vazio
// oferece "Criar base". O backup diário não copia o arquivo vazio (o do dia fica para a base de verdade). O Waste, lendo o Gel, trata 0 bytes
// como "não encontrei". Pasta fictícia em OPFS, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const cache = await generate(), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')());
  /* gel: '' (0 bytes) ou null (sem o arquivo); aceitar: resposta ao "Criar a base nesta pasta?" */
  const abrir = async ({ gel, aceitar, alvo = 'gel' }) => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [], dialogos = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => { dialogos.push(d.message()); (aceitar ? d.accept() : d.dismiss()).catch(() => {}); });   /* diálogo que chega com o contexto fechando não derruba o processo */
    await p.clock.setFixedTime(new Date('2026-12-01T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    await p.evaluate(async ({ bases, files, gel }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Gel-Ficticia', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id] || (id === 'gel' && gel === null)) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(id === 'gel' ? gel : JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: cache.bases, files, gel });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#/oee');
    await require('./conectar-pasta.cjs')(p, 'Pasta-Gel-Ficticia');
    await p.evaluate(() => { const pr = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(pr + 'vac.userId', '9099'); localStorage.setItem(pr + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(pr + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await p.evaluate(r => { location.hash = '#/' + r; }, alvo);
    let f = null;
    for (let i = 0; i < 120 && !f; i++) { for (const fr of p.frames()) { try { if (await fr.evaluate(id => typeof PAGE !== 'undefined' && PAGE.id === id, alvo)) { f = fr; break; } } catch (e) { } } if (!f) await p.waitForTimeout(500); }
    if (!f) throw new Error('janela da página ' + alvo + ' não apareceu');
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const arquivo = () => p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Gel-Ficticia')).getDirectoryHandle('00. Bases'); try { const fl = await (await d.getFileHandle('fifo-base.json')).getFile(); return { size: fl.size, txt: await fl.text() }; } catch (e) { return null; } });
    const backups = () => p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Gel-Ficticia'); try { const d = await (await r.getDirectoryHandle('00. Backups')).getDirectoryHandle('Gel'); const out = []; for await (const [n, h] of d.entries()) if (h.kind === 'file') out.push({ n, size: (await h.getFile()).size }); return out; } catch (e) { return []; } });
    return { ctx, p, f, erros, dialogos, arquivo, backups };
  };
  const baseValida = a => { assert.ok(a && a.size > 0, 'fifo-base.json gravado'); const d = JSON.parse(a.txt); assert.equal(d.schemaVersion, 2, 'base nova com schemaVersion'); assert.ok(d.baseId, 'base nova com identidade'); return d; };
  try {
    // 1) conectar pela plataforma, base com 0 bytes, aceita criar: o Gel cria a base e fica na pasta
    for (const [nome, gel] of [['0 bytes', ''], ['sem o arquivo', null]]) {
      const { ctx, f, erros, dialogos, arquivo, backups } = await abrir({ gel, aceitar: true });
      await f.waitForFunction(() => FS.on === true && S.mode === 'file', null, { timeout: 60000 });
      assert.ok(dialogos.some(m => /fifo-base\.json/.test(m) && /Criar/.test(m)), nome + ': pergunta se cria a base (como o Waste): ' + JSON.stringify(dialogos));
      baseValida(await arquivo());
      /* o backup do dia é gravado depois de conectar (sem esperar): conferir quando ele termina (FS.bkDay), não no meio da escrita (CI do PR 222) */
      await f.waitForFunction(() => !!FS.bkDay, null, { timeout: 60000 });
      const bks = await backups(), diario = bks.filter(x => /^fifo-base_.*\.json$/.test(x.n));
      assert.ok(!bks.some(x => x.size === 0), nome + ': nenhum backup vazio (o arquivo de 0 bytes não é copiado): ' + JSON.stringify(bks));
      assert.ok(diario.length && diario.every(x => x.size > 0), nome + ': o backup do dia tem a base criada: ' + JSON.stringify(bks));
      assert.deepEqual(erros, [], nome + ': sem erro de JavaScript');
      console.log(`ok conectar (${nome}, aceita): o Gel pergunta, cria a base e fica na pasta`);
      await ctx.close();
    }
    // 2) recusa criar: o Gel não se diz conectado e o arquivo de 0 bytes fica como está
    { const { ctx, p, f, dialogos, arquivo } = await abrir({ gel: '', aceitar: false });
      for (let i = 0; i < 60 && !dialogos.length; i++) await f.waitForTimeout(500);
      assert.ok(dialogos.length, 'perguntou se cria a base');
      await f.waitForTimeout(1500);
      assert.equal(await f.evaluate(() => FS.on), false, 'recusou: continua sem a pasta');
      assert.equal(await f.evaluate(() => window.vacPagina.conectado()), false, 'recusou: a página não informa "conectado" à plataforma');
      assert.equal((await arquivo()).size, 0, 'recusou: o arquivo de 0 bytes fica como está');
      assert.doesNotMatch((await p.locator('body').innerText()).replace(/\s+/g, ' '), /Base carregada/, 'recusou: sem aviso falso de base carregada');
      console.log('ok conectar (0 bytes, recusa): não se diz conectado e não grava nada');
      // 3) escolher a pasta de novo (Configuração › Pasta da rede) com o arquivo vazio: "Criar a base na pasta", não "Base encontrada"
      await f.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Gel-Ficticia'); fsChooseBase(root); });
      await f.locator('#fsNew').waitFor({ timeout: 15000 });
      assert.equal(await f.locator('#fsUseB').count(), 0, 'arquivo vazio não aparece como "Base encontrada"');
      await f.locator('#fsNew').click();
      await f.waitForFunction(() => FS.on === true && S.mode === 'file', null, { timeout: 30000 });
      baseValida(await arquivo());
      console.log('ok escolher a pasta de novo (0 bytes): oferece "Criar base" e cria');
      await ctx.close(); }
    // 4) "Usar a base da pasta" que não carrega não mostra "Base carregada"
    { const { ctx, f } = await abrir({ gel: '', aceitar: false });
      const r = await f.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Gel-Ficticia'); const t = []; const ot = window.toast; window.toast = (m, ...a) => { t.push(String(m)); return ot && ot(m, ...a); };
        /* o arquivo some entre a escolha e o clique: o modal era "Base encontrada" */
        const d = await root.getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle('fifo-base.json')).createWritable(); await w.write('{"rev":1}'); await w.close();
        await fsChooseBase(root); await new Promise(r => setTimeout(r, 300)); await d.removeEntry('fifo-base.json');
        document.querySelector('#fsUseB')?.click(); await new Promise(r => setTimeout(r, 1500)); return { t, on: FS.on }; });
      assert.ok(!r.t.some(m => /Base carregada/.test(m)), '"Base carregada" só quando a base foi carregada: ' + JSON.stringify(r.t));
      assert.equal(r.on, false);
      console.log('ok "Usar a base da pasta" sem base: sem aviso falso de base carregada');
      await ctx.close(); }
    // 5) o Waste, lendo o Gel, não diz "Unexpected end of JSON input" para fifo-base.json de 0 bytes. EXPORT-LEITURA-FIRME r2 (24/12/2026, juiz P3):
    //    export de outra página com 0 byte é falha de leitura (relê; sem leitura anterior, sem dado), uma regra só em todas as páginas
    { const { ctx, f } = await abrir({ gel: '', aceitar: false, alvo: 'perdas' });
      await f.waitForFunction(() => typeof ST !== 'undefined' && ST.dir, null, { timeout: 60000 });
      // outra leitura do Gel (da conexão ou da sincronização) pode começar depois desta; só a mais nova grava: espera o resultado, não a chamada
      await f.evaluate(() => loadGel(true)); await f.waitForFunction(() => !!GEL.err, null, { timeout: 30000 }); const err = await f.evaluate(() => GEL.err);
      assert.match(err, /Não consegui ler fifo-base\.json .*0 byte/, 'Waste: 0 bytes do Gel = falha de leitura, sem dado: ' + err); assert.doesNotMatch(err, /Unexpected end/);
      assert.equal(await f.evaluate(() => GEL.src), null, 'sem leitura anterior, sem dado');
      console.log('ok Waste lendo o Gel: 0 bytes é falha de leitura, sem dado');
      await ctx.close(); }
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
