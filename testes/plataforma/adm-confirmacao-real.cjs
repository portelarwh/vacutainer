// Plataforma 3.2.133 · Administração: "gravada" só aparece quando a alteração está na base da pasta. Dados fictícios. Cliques reais na Reunião diária. Prova:
//  1. decisão e ação de um item que só existia na pendência, com outra estação gravando no intervalo: avisa que não gravou, o texto continua na tela e a cópia _NAO-GRAVADO tem o item;
//  2. gravação que falhou na pasta (ficou neste computador): não diz "gravada" na Reunião, em Módulos nem em Links; diz que ficou neste computador;
//  3. gravação normal continua confirmando, e nada disso deixa erro solto nem reunião vazia na base.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => Store.mode === 'pasta' && Vers.dados && !Vers._p, null, { timeout: 30000 });
    await f.evaluate(async () => {
      window.confirm = () => true; Cad.podeEditar = () => true;
      const h = () => parent.fixtureDir.getFileHandle('portal-base.json'), copia = o => JSON.parse(JSON.stringify(o)), t0 = window.toast;
      window.__arq = async () => JSON.parse(await (await (await h()).getFile()).text()); const esc = async o => { const w = await (await h()).createWritable(); await w.write(JSON.stringify(o)); await w.close(); };
      const a = await __arq(); delete a.reunioes; window.__av = []; window.toast = (...x) => { __av.push(String(x[0])); return t0(...x); }; window.__soltos = []; addEventListener('unhandledrejection', ev => setTimeout(() => { if (!ev.defaultPrevented) __soltos.push(String(ev.reason && ev.reason.message)); }));
      window.__copias = []; window.downloadBlob = b => { b.text().then(t => __copias.push(t)); };
      const k = () => reuChave(Reu.dia, Reu.rec), item = () => ({ id: 'pX', txt: 'Item fictício', decisao: '', por: 'teste', em: '2026-11-15T10:00:00Z' });
      const ler = Store.readRemote, gravar = Store.writeRemote;
      // onde: 'pendencia' (o item só existe na alteração não gravada) ou 'base'
      window.__prepara = async (onde, modo) => {
        Store.readRemote = ler; Store.writeRemote = gravar; Reu.dia = '2026-11-14'; Reu.rec = 'dia'; const b = copia(a), comItem = copia(a); comItem.reunioes = { [k()]: { itens: [item()], foto: null } };
        await esc(onde === 'base' ? comItem : b); Store.B = Store.fix(copia(comItem)); Store.mod = null; Store.pending = onde === 'pendencia'; Store.pendFrom = a.rev; await Store.idb.set('base', Store.B); await Store.idb.set('pending', { p: Store.pending, from: a.rev });
        if (modo === 'intervalo') { let n = 0; Store.readRemote = async function (...x) { const v = await ler.apply(this, x); if (++n === 1) await esc({ ...b, rev: a.rev + 1, zzExterno: 'E' }); return v; }; }
        if (modo === 'falha') Store.writeRemote = async () => { throw new Error('pasta fora'); };
        App.show('reuniao'); await new Promise(r => setTimeout(r, 1800));   /* a casca acompanha a aba em até cerca de 1 s e redesenha uma vez; no uso real ela já está na Reunião */
        __av.length = __soltos.length = __copias.length = 0;
      };
      window.__fim = async () => { await new Promise(r => setTimeout(r, 1000)); const c = await __arq(), x = Object.values(c.reunioes || {}).flatMap(r => r.itens)[0]; return { gravada: __av.some(t => /^(Decisão|Ação) gravada|salvos\.|salvas\./.test(t)), av: __av.slice(), soltos: __soltos.slice(), reunioes: Object.keys(c.reunioes || {}).length, memoria: Object.keys(Store.B.reunioes || {}).length, dec: x && x.decisao, acoes: x && (x.acoes || []).length, externo: c.zzExterno, copias: __copias.map(t => t.includes('Item fictício') && t.includes('Decisão digitada')), copiaItem: __copias.map(t => t.includes('Item fictício')) }; };
    });
    const decide = async (onde, modo) => { await f.evaluate(([o, m]) => __prepara(o, m), [onde, modo]); await f.fill('.reu-dec', 'Decisão digitada'); await f.click('[data-dec]'); return { ...await f.evaluate(() => __fim()), tela: await f.locator('.reu-dec').first().inputValue().catch(() => null) }; };
    const acao = async (onde, modo) => { await f.evaluate(([o, m]) => __prepara(o, m), [onde, modo]); await f.fill('.reu-aq', 'Ação digitada'); await f.click('[data-nac]'); return { ...await f.evaluate(() => __fim()), tela: await f.locator('.reu-aq').first().inputValue().catch(() => null) }; };

    let r = await decide('pendencia', 'intervalo');
    assert.deepEqual([r.gravada, r.externo, r.reunioes, r.memoria, r.soltos.length, r.tela], [false, 'E', 0, 0, 0, 'Decisão digitada'], 'decisão de item que sumiu: ' + JSON.stringify(r));
    assert.match(r.av.at(-1), /não foi gravad/i, 'diz que não gravou'); assert.deepEqual(r.copias, [true], 'a cópia tem o item e a decisão');
    r = await acao('pendencia', 'intervalo');
    assert.deepEqual([r.gravada, r.externo, r.reunioes, r.memoria, r.soltos.length, r.tela], [false, 'E', 0, 0, 0, 'Ação digitada'], 'ação de item que sumiu: ' + JSON.stringify(r)); assert.match(r.av.at(-1), /não foi gravad/i);
    console.log('ok item que só existia na pendência: avisa que não gravou, o texto fica na tela e a cópia tem o item');

    for (const [nome, fn] of [['decisão', decide], ['ação', acao]]) {
      r = await fn('base', 'falha');
      assert.equal(r.gravada, false, nome + ' que ficou neste computador não diz gravada: ' + JSON.stringify(r.av)); assert.ok(r.av.some(t => /ficou neste computador/.test(t)), nome); assert.deepEqual(r.soltos, []);
    }
    for (const bt of ['#mSave', '#mLinksOk']) {
      await f.evaluate(() => __prepara('base', 'falha')); await f.evaluate(async b => { App.show('config'); __av.length = 0; document.querySelector(b).click(); }, bt); r = await f.evaluate(() => __fim());
      assert.equal(r.gravada, false, bt + ' que ficou neste computador não diz salvo: ' + JSON.stringify(r.av)); assert.ok(r.av.some(t => /ficou neste computador/.test(t)), bt);
    }
    await f.evaluate(() => __prepara('base', 'falha'));
    r = await f.evaluate(async () => { Logo.gravarPasta = async () => false; App.show('config'); __av.length = 0; const cv = document.createElement('canvas'); cv.width = cv.height = 8; const bl = await new Promise(r => cv.toBlob(r)), dt = new DataTransfer(); dt.items.add(new File([bl], 'logo.png', { type: 'image/png' })); const i = document.querySelector('#cLogo'); i.files = dt.files; i.dispatchEvent(new Event('change')); await __fim(); return __av.slice(); });
    assert.ok(!r.some(t => /na base/.test(t) && /Logo salva/.test(t)) && r.some(t => /só neste computador/.test(t)), 'logo que não chegou à base: ' + JSON.stringify(r));
    console.log('ok gravação que ficou neste computador não é confirmada como gravada');

    r = await decide('base', ''); assert.deepEqual([r.gravada, r.dec, r.soltos.length], [true, 'Decisão digitada', 0], JSON.stringify(r));
    r = await acao('base', ''); assert.deepEqual([r.gravada, r.acoes, r.soltos.length], [true, 1, 0], JSON.stringify(r));
    assert.deepEqual(erros, []);
    console.log('ok gravação normal continua confirmando');
  });
})().catch(e => { console.error(e); process.exit(1); });
