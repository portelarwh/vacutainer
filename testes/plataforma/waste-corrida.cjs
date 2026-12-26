// Waste, WASTE-CORRIDA: duas estações gravam no mesmo instante. A que perdeu a corrida (a outra leu antes e fechou o arquivo depois) volta sozinha à fila e
// entra uma vez só; nada da outra é coberto; mesmo campo pergunta; Restaurar, importação e base recolocada só avisam. Dados fictícios.
// node testes/plataforma/waste-corrida.cjs [segundos do sorteio] [semente] [rodadas] [só o sorteio]
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { caso, fim, prep } = require('./waste-fila-aux.cjs');
const SEG = +process.argv[2] || 5, SEM = +process.argv[3] || 7, ROD = +process.argv[4] || 1, SO = !!process.argv[5];
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const arma = async x => { await prep(x); await x.f.evaluate(() => {
      // o close() desta estação espera __solta(): a conferência do arquivo já passou, e a outra estação grava nesse meio-tempo
      window.__prende = () => { const P = FileSystemFileHandle.prototype, cw = P.createWritable; let ir; const espera = new Promise(r => { ir = r; }); window.__solta = () => ir(); window.__preso = false;
        P.createWritable = async function (...a) { const w = await cw.apply(this, a); if (this.name !== BASE_FN) return w; P.createWritable = cw; return { write: t => w.write(t), abort: () => w.abort(), close: async () => { window.__preso = true; await espera; return w.close(); } }; }; };
      window.__cfg = v => { const t = cfgTela(B.config), ids = Object.keys(t); return commit('Configuração', opMut('cfg', { tipo: 'config', ids, viu: Object.fromEntries(ids.map(k => [k, { t: t[k], e: t[k] }])), V: { ...t, ...v }, aceito: {} }), 'c'); };
      window.__acao = t => commit('Ação criada', opMut('acao', { ed: false, novoId: uid(), dia: '2026-11-15', v: { ordem: '700', titulo: t, status: 'aberta' } }), t); }); };
    for (const x of [A, B]) await arma(x);
    const ler = () => B.p.evaluate(() => __ler('perdas-base.json')), poe = d => B.p.evaluate(async t => { const w = await (await fixtureDir.getFileHandle('perdas-base.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, JSON.stringify(d));
    const sync = async (...X) => { for (const x of X) await x.f.evaluate(() => syncNow(true)); }, sum = x => x.f.evaluate(() => (document.querySelector('#sumiu') || {}).innerText || ''), orig = await ler();
    const zera = async () => { const d = await ler(); await poe({ ...orig, rev: d.rev + 1, updatedAt: 'z' + d.rev, audit: [{ t: '2026-11-01T10:00:00.000Z', u: 'Outra', uid: '1', a: 'Causas', d: '' }] }); for (const x of [A, B]) await x.f.evaluate(async () => { closeModals(); WF.Q = []; await WF.salvar(); await WF.tiraNao(WF.nao.map(y => y.op.qid)); ST.pending = false; ST.mod = 0; for (const k of ['confirmadas', 'sumiu', 'descartadas']) await IDB.set(k, []); await vacFila('perdas').esquecer((await vacFila('perdas').confirmadas()).map(o => o.qid)); await IDB.set('pending', { p: false }); await syncNow(true); __av.length = 0; }); };
    const c = (n, f) => SO ? null : caso(n, async () => { await zera(); await f(); });
    // B confere o arquivo, A grava e confirma, B fecha por cima
    const cobre = async (deA, deB, argA, argB) => { await B.f.evaluate(([s, a]) => { __prende(); window.__pb = eval('(' + s + ')')(a).catch(e => e.message); }, [deB.toString(), argB]); await B.f.waitForFunction(() => window.__preso); const r = await A.f.evaluate(([s, a]) => eval('(' + s + ')')(a), [deA.toString(), argA]); await B.f.evaluate(async () => { __solta(); await __pb; }); return r; };
    const vezes = (d, t) => d.comments.filter(x => x.texto === t).length, com = t => __com('700', t);

    await c('comentário coberto por outra estação: volta sozinho à fila e entra uma vez; o dela fica; sem aviso de perda', async () => {
      await cobre(com, com, 'de A', 'de B'); assert.equal(vezes(await ler(), 'de A'), 0, 'a corrida não foi reproduzida'); await sync(A); let d = await ler(); assert.deepEqual([vezes(d, 'de A'), vezes(d, 'de B')], [1, 1]); await sync(B, A, B); d = await ler(); assert.deepEqual([vezes(d, 'de A'), vezes(d, 'de B')], [1, 1]);
      assert.equal(d.audit.filter(a => a.d === 'ordem 700').length, 2); assert.equal(await sum(A), ''); assert.match(await A.f.evaluate(() => __av.join(' | ')), /gravou por cima/); });
    await c('coberto e a próxima alteração usa o item coberto: as duas entram, em ordem', async () => {
      await cobre(com, com, 'um', 'de B'); await A.f.evaluate(() => __ed(__id('um'), { texto: 'dois' })); await sync(A, B); const d = await ler(); assert.deepEqual([vezes(d, 'um'), vezes(d, 'dois'), vezes(d, 'de B')], [0, 1, 1]); assert.equal(await sum(A), ''); });
    // outra estação grava por cima, e grava de novo logo depois de A regravar a coberta: a edição do item coberto não pode ser recusada como "o item saiu da base"
    for (const [onde, vz] of [['antes da edição', 1], ['entre a leitura e a conferência da edição', 1], ['antes da edição', 2]]) await c(`coberto ${onde} e coberto de novo ${vz} vez(es) depois de regravar: a edição entra`, async () => {
      if (onde === 'antes da edição') await cobre(com, com, 'um', 'de B'); else { await B.f.evaluate(() => __com('700', 'de B')); await sync(A); await A.f.evaluate(() => __com('700', 'um')); }
      const r = await A.f.evaluate(async ([ja, vz]) => { const h = await (await ST.dir.getDirectoryHandle('00. Bases')).getFileHandle(BASE_FN), base = JSON.parse(await (await h.getFile()).text()); base.comments = base.comments.filter(x => x.texto !== 'um'); let n = 0, lidas = 0;
        const L = ja ? base.audit : base.audit.slice(0, -1); const cobre = async () => { const d = { ...base, rev: base.rev + 10 + ++n, updatedAt: 'x' + n, audit: [...L, { t: new Date().toISOString(), u: 'Outra', uid: '1', a: 'Causas', d: 'c' + n }] }, w = await h.createWritable(); await w.write(JSON.stringify(d)); await w.close(); };
        writeRemote = async (...l) => { const v = await __w(...l); if (n < vz + (ja ? 0 : 1)) await cobre(); return v; }; readRemote = async (...l) => { if (!ja && ++lidas === 2) await cobre(); return __r(...l); };
        try { const id = __id('um'); await __ed(id, { texto: 'dois' }); return 'gravou ' + n; } catch (e) { return e.message; } finally { writeRemote = __w; readRemote = __r; } }, [onde === 'antes da edição', vz]).catch(e => e.message);
      await sync(A, B, A); const d = await ler(); assert.deepEqual([r, vezes(d, 'um'), vezes(d, 'dois'), vezes(d, 'de B')], ['gravou ' + (onde === 'antes da edição' ? vz : vz + 1), 0, 1, 1]); assert.equal(await sum(A), ''); });
    await c('coberto e a página recarregada antes de conferir: entra ao reabrir', async () => {
      await cobre(com, com, 'antes do F5', 'de B'); await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/perdas'; }); A.f = await require('./quadro-pronto.cjs')(A.p, 'Módulo Waste'); await A.f.waitForFunction(() => window.vacPagina && vacPagina.pronto() && ST.mode === 'pasta', null, { timeout: 60000 }); await arma(A); await sync(A); assert.equal(vezes(await ler(), 'antes do F5'), 1); assert.equal(await sum(A), ''); });
    await c('Configuração coberta, campos diferentes: ficam os dois', async () => {
      await cobre(v => __cfg(v), v => __cfg(v), { thPiso: '77' }, { thFinAt: '4321' }); await sync(A, B); const d = await ler(); assert.deepEqual([d.config.thr.piso, d.config.thr.finAt], [77, 4321]); });
    await c('mesmo campo nos dois: fica o da pasta e o meu vai para "Alterações não gravadas"', async () => {
      await cobre(v => __cfg(v), v => __cfg(v), { thPiso: '77' }, { thPiso: '88' }); await sync(A); assert.equal((await ler()).config.thr.piso, 88); assert.equal(await A.f.evaluate(() => WF.nao.length), 1); assert.equal(await sum(A), ''); });
    await c('mesmo comentário editado nos dois: fica o da pasta e o meu pergunta, também se era "Gravar o meu"', async () => {
      await A.f.evaluate(() => __com('700', 'base')); await sync(B); await cobre(t => { const m = opMut('comentario', { ed: true, id: __id('base'), novoId: uid(), ordem: '700', forca: true, v: { texto: t }, viu: {}, viuF: { texto: 'base' } }); return commit('Comentário editado', m, 'ordem 700'); }, t => __ed(__id('base'), { texto: t }), 'meu', 'dela');
      await sync(A); const d = await ler(); assert.deepEqual([vezes(d, 'meu'), vezes(d, 'dela')], [0, 1]); assert.equal(await A.f.evaluate(() => WF.nao.length), 1); });
    await c('Restaurar coberto: não volta sozinho, avisa', async () => {
      const bk = await ler(); await cobre(bk => restoreBase(bk, 'copia-teste'), com, bk, 'de B'); await sync(A); const d = await ler(); assert.equal(d.audit.some(a => a.a === 'Base restaurada de cópia'), false); assert.equal(vezes(d, 'de B'), 1); assert.match(await sum(A), /copia-teste/); });
    await c('importação coberta: não volta sozinha, avisa', async () => {
      const n = (await ler()).imports.length, L = require('./waste-fila-aux.cjs').lista('100999111'); await cobre(t => __imp(t, '2026-10'), com, L, 'de B'); await sync(A); const d = await ler(); assert.equal(d.imports.length, n, 'a importação voltou sozinha'); assert.match(await sum(A), /Importação/); });
    // fechar e reabrir mês não voltam sozinhos: aviso com Refazer, pela janela de sempre e com os números de agora
    const M = '2026-11', imp = o => A.f.evaluate(([l, m]) => __imp(l, m), [require('./waste-fila-aux.cjs').lista(o), M]), doMes = d => d.closings.filter(x => x.per === M);
    const refaz = async () => { await A.f.evaluate(() => { window.__cf = []; window.confirm = t => { __cf.push(t); return true; }; window.prompt = () => 'conferido'; }); await A.f.click('#sumiu [data-refaz]'); await A.f.waitForFunction(() => !document.querySelector('#sumiu')); return A.f.evaluate(() => __cf.join('|')); };
    await c('mês fechado coberto: não volta sozinho; Refazer abre a confirmação com os números de agora', async () => {
      await imp('555000001'); await sync(B); await A.f.evaluate(() => { window.prompt = () => ''; }); const n = doMes(await ler()).length; await cobre(m => closeMonth(m), ([l, m]) => __imp(l, m), M, [require('./waste-fila-aux.cjs').lista('555000002'), M]); await sync(A, A);
      assert.equal(doMes(await ler()).length, n); assert.match(await sum(A), /Mês fechado: nov\/26[\s\S]*Refazer/); assert.equal(await A.f.evaluate(() => WF.Q.length + WF.nao.length), 0); assert.match(await refaz(), /Fechar nov\/26/);
      const d = await ler(), f = doMes(d).at(-1); assert.equal(f.status, 'fechado'); assert.ok(f.snapshot.some(o => o.ordem === '555000002'), 'não usou os números de agora'); assert.equal(doMes(d).length, n + 1); });
    await c('mês reaberto coberto: não volta sozinho; Refazer pede o motivo e reabre', async () => {
      await imp('555000001'); await A.f.evaluate(m => { window.prompt = () => 'x'; return closeMonth(m); }, M); await sync(B); await cobre(m => reopenMonth(m), com, M, 'de B'); await sync(A, A); assert.equal(doMes(await ler()).at(-1).status, 'fechado'); assert.match(await sum(A), /Mês reaberto: nov\/26/); await refaz(); const d = await ler(); assert.equal(doMes(d).at(-1).status, 'reaberto'); assert.equal(vezes(d, 'de B'), 1); });
    await c('outra estação fecha o mês e cobre o meu lançamento: ele não entra no mês fechado, fica para resolver; Gravar o meu grava uma vez', async () => {
      await imp('555000001'); await sync(B); await B.f.evaluate(() => { window.prompt = () => ''; }); await cobre(t => __com('555000001', t), m => closeMonth(m), 'no mês', M); await sync(A, A); let d = await ler(); assert.equal(doMes(d).at(-1).status, 'fechado'); assert.equal(vezes(d, 'no mês'), 0, 'entrou no mês fechado');
      assert.match(await A.f.evaluate(() => WF.nao.map(x => x.motivo).join()), /nov\/26 está fechado/); assert.equal(await A.f.evaluate(() => WF.Q.length), 0); assert.equal(await sum(A), ''); await A.f.click('#naoGrav [data-nga=meu]'); await A.f.waitForFunction(() => !WF.nao.length && !ST.pending); await sync(A); d = await ler(); assert.equal(vezes(d, 'no mês'), 1); });
    await c('mês fechado, comentário de relatório mensal coberto: fica para resolver; o de outro mês volta sozinho', async () => {
      await imp('555000001'); await sync(B); await B.f.evaluate(m => { window.prompt = () => ''; return closeMonth(m); }, M); await sync(A); const nota = k => commit('Comentário de relatório', opMut('notaRelatorio', { notaKey: k, texto: 'nota ' + k, viu: null }), k);
      for (const k of ['mensal:' + M, 'mensal:2020-01']) { await cobre(nota, com, k, 'de B ' + k); await sync(A, B); } const n = (await ler()).config.notas || {}; assert.equal(n['mensal:' + M], undefined); assert.equal(n['mensal:2020-01'].texto, 'nota mensal:2020-01'); assert.equal(await A.f.evaluate(() => WF.nao.length), 1); });
    await c('Restaurar de outra estação cobre a minha: ela decidiu a base inteira, só aviso', async () => {
      const bk = await ler(); await cobre(com, bk => restoreBase(bk, 'copia-B'), 'coberta', bk); await sync(A); assert.equal(vezes(await ler(), 'coberta'), 0); assert.match(await sum(A), /ordem 700/); });
    await c('cópia da base recolocada na pasta: só aviso, nada volta', async () => {
      await A.f.evaluate(() => __com('700', 'primeira')); const bk = await ler(); await A.f.evaluate(() => __com('700', 'segunda')); const d = await ler(); await poe({ ...bk, rev: d.rev + 1, updatedAt: 'copia' }); await sync(A); assert.equal(vezes(await ler(), 'segunda'), 0); assert.match(await sum(A), /já gravada não está mais/); });

    /* sorteio: as duas gravam sem parar. Cada alteração tem de estar na base uma vez só, e a auditoria com uma linha de cada */
    for (let r = 0; r < ROD; r++) await caso(`sorteio de ${SEG} s, semente ${SEM + r}: nenhuma perdida, nenhuma dobrada`, async () => {
      await zera(); const L = await Promise.all([A, B].map((x, i) => x.f.evaluate(async ([seg, s, q]) => { const rnd = () => (s = Math.imul(s ^ s >>> 15, 2246822519) + 0x9E3779B9 | 0, (s >>> 0) / 2 ** 32), feito = { com: [], acao: [], ed: [] }, t0 = performance.now(); let n = 0;
        while (performance.now() - t0 < seg * 1e3) { const t = q + ' ' + n++, z = rnd(); if (z < .6) { await __com('700', t); feito.com.push(t); } else if (z < .8) { await __acao(t); feito.acao.push(t); } else { const m = feito.com.at(-1); if (!m || !__id(m)) { await __com('700', t); feito.com.push(t); continue; } await __ed(__id(m), { texto: t }); feito.com[feito.com.length - 1] = t; feito.ed.push(t); } if (z > .9) await new Promise(w => setTimeout(w, rnd() * 60)); }
        return { ...feito, n }; }, [SEG, (SEM + r) * 977 + i * 131, x.nome])));
      for (let k = 0; k < 4; k++) await sync(A, B); const d = await ler(), qt = (M, t, f) => M.filter(y => y[f] === t).length, mal = [];
      for (const l of L) { for (const t of l.com) if (qt(d.comments, t, 'texto') !== 1) mal.push(`${t}: ${qt(d.comments, t, 'texto')}`); for (const t of l.acao) if (qt(d.actions, t, 'titulo') !== 1) mal.push(`ação ${t}: ${qt(d.actions, t, 'titulo')}`); }
      const O = d.audit.map(a => a.op).filter(Boolean), n = L[0].n + L[1].n, volta = (await Promise.all([A, B].map(x => x.f.evaluate(() => __av.filter(t => /gravou por cima voltaram|gravou por cima voltou/.test(t)).length)))).join('+');
      console.log(`   ${n} alterações (${L[0].n} + ${L[1].n}); avisos de volta à fila: ${volta}; erradas: ${mal.length}`);
      assert.deepEqual(mal, []); assert.equal(new Set(O).size, O.length, 'auditoria dobrada'); assert.equal(O.length, n, 'linhas da auditoria'); for (const x of [A, B]) { assert.equal(await x.f.evaluate(() => WF.Q.length + WF.nao.length), 0); assert.equal(await sum(x), ''); } });
    assert.deepEqual([...A.erros, ...B.erros], []);
  });
  fim('waste-corrida');
})().catch(e => { console.error(e.message); process.exit(1); });
