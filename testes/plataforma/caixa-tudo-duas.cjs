// Entrega 17 · RECEBER: "Gravar tudo de uma vez" no modo normal, com a mesma pasta fictícia aberta em duas estações (A e B, pessoas diferentes). Dados fictícios.
//  1. as duas mandam gravar o mesmo arquivo ao mesmo tempo: nada dobra, as filas esvaziam e as duas acabam iguais;  2. duas abas da mesma estação: a segunda não entra;
//  3. F5 no meio: a tela avisa que parou, e gravar de novo completa sem dobrar;  4. outra pessoa entra no meio: nada entra com a pessoa errada e o resto fica para conferir;
//  5. pasta fora do ar durante o lote: não diz gravado; quando volta, entra uma vez só;  6. fechar a aba no meio e continuar em outra.
const assert = require('assert/strict');
require('./caixa-tudo-base.cjs')(['A', 'B'], async ({ E, A, bloco, disco, religa, imp, abrir, limpa, conferir, sim, fase, tabela, os, turnos, chk, cap, G, dia }) => {
  const B = E[1], conta = async (pre, d) => { const D = await disco('equip'), O = await disco('oee'), o = await os(pre), t = await turnos(pre), par = O.paradasCel.filter(p => p.id.startsWith('par-' + d.replace(/-/g, ''))); return { turnos: [t.length, new Set(t).size], os: [o.length, new Set(o.map(x => x.origem.ref)).size], rot: (D.rotinas || []).filter(r => r.id.startsWith(pre)).length, rap: (D.rapidos || []).filter(r => r.id.startsWith(pre)).length, par: [par.length, new Set(par.map(p => p.id)).size], ck: await chk(pre + 'chk') }; };
  const CERTO = { turnos: [3, 3], os: [3, 3], rot: 2, rap: 1, par: [3, 3], ck: 1 }, outros = X => X.p.evaluate(async () => { for (const id of ['oee', 'equip', 'linha']) { const W = vacAppHost.paginaAgora(id); if (!W) continue; for (let i = 0; i < 200; i++) { if (id === 'oee' ? W.eval('ParCel.naBase()') : !W.eval('Store.queue.length||Store.saving')) break; await new Promise(r => setTimeout(r, 150)); } } return ['oee', 'equip', 'linha'].map(id => { const W = vacAppHost.paginaAgora(id); return W ? id === 'oee' ? W.eval('ParCel.naBase()&&!Store.S.conflict') : !W.eval('Store.queue.length') : true; }); });
  /* segura a gravação de uma página na pasta até soltar */
  const segura = (X, id, on) => X.p.evaluate(([id, on]) => { const W = vacAppHost.paginaAgora(id), P = W.FileSystemFileHandle.prototype; W.__cw = W.__cw || P.createWritable; P.createWritable = on ? async function (...a) { throw new W.DOMException('pasta fora do ar', 'NotReadableError'); } : W.__cw; }, [id, on]);

  await bloco('1', 'duas estações gravam o mesmo arquivo ao mesmo tempo: nada dobra e nada trava', async () => {
    const T = dia(G.dias[0], 'e17k-'), [a, b] = [await imp(A), await imp(B)]; await limpa(a); await limpa(b); await abrir(a, T); await abrir(b, T); await conferir(a); await conferir(b); const [ra, rb] = await Promise.all([sim(a), sim(b)]);
    assert.deepEqual(await outros(A), [true, true, true]); assert.deepEqual(await outros(B), [true, true, true]); assert.deepEqual(await conta('e17k-', G.dias[0]), CERTO, JSON.stringify([ra, rb]));
    for (const f of [a, b]) { let R; for (let n = 0; n < 2; n++) { R = await conferir(f); if (await f.locator('#icLoteSim').isDisabled()) break; R = await sim(f); } assert.deepEqual([R.oee['Já estavam'] + (R.oee.Gravados || 0), R.equip['Já estavam'] + (R.equip.Gravados || 0), R.linha['Já estavam'] + (R.linha.Gravados || 0)], [6, 6, 1], JSON.stringify(R)); } assert.deepEqual(await conta('e17k-', G.dias[0]), CERTO);
  });

  await bloco('2', 'duas abas da mesma estação: enquanto uma grava, a outra não entra', async () => {
    const f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[1], 'e17l-')); await conferir(f); await f.evaluate(() => { window.__solta = null; navigator.locks.request(ImpLote.trava(), () => new Promise(r => { window.__solta = r; })); }); await f.waitForFunction(() => window.__solta);
    await f.click('#icLoteSim'); await f.waitForTimeout(1200); assert.equal(await f.evaluate(() => ImpLote.fase), 'resumo'); assert.equal((await turnos('e17l-')).length, 0); await f.evaluate(() => __solta()); await f.waitForTimeout(200); await sim(f); assert.deepEqual(await conta('e17l-', G.dias[1]), CERTO);
  });

  await bloco('3', 'F5 no meio: avisa que parou e gravar de novo completa sem dobrar', async () => {
    let f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[2], 'e17m-')); await conferir(f); await segura(A, 'equip', true); await f.click('#icLoteSim'); await f.waitForFunction(() => /Equipamentos/.test(ImpLote.diz), null, { timeout: 60000 }); await f.waitForTimeout(300);
    await A.p.reload(); await religa(A.p); f = await imp(A); await f.waitForSelector('#icLoteParou', { timeout: 20000 }); assert.match(await f.locator('#icLoteParou').innerText(), /não terminou[\s\S]*nada repete/); await cap('08-parou', A);
    await conferir(f); if (await f.locator('#icLoteSim').isEnabled()) await sim(f); await outros(A); assert.deepEqual(await conta('e17m-', G.dias[2]), CERTO); assert.equal(await f.locator('#icLoteParou').count(), 0);
  });

  await bloco('4', 'outra pessoa entra no meio: nada entra com a pessoa errada', async () => {
    const f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[3], 'e17n-')); await conferir(f);
    /* a troca acontece assim que a Produção termina a parte dela; a casca avisa os quadros como faz quando alguém entra */
    const entra = id => A.p.evaluate(id => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', id); localStorage.setItem(x + 'vac.user', 'Pessoa ' + id); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); for (const q of document.querySelectorAll('iframe')) try { q.contentWindow.dispatchEvent(new StorageEvent('storage', { key: 'vac.sessao' })); } catch (e) { } }, id);
    await f.click('#icLoteSim'); await f.waitForFunction(() => /Equipamentos/.test(ImpLote.diz), null, { timeout: 60000, polling: 5 }); await entra('9089'); await A.p.waitForTimeout(5000); const g = await imp(A); await g.waitForFunction(() => !ImpLote.anda(), null, { timeout: 90000 }); await outros(A);
    const quem = async () => [...(await os('e17n-')).map(x => x.criadaPorId), ...((await disco('equip')).rotinas || []).filter(r => r.id.startsWith('e17n-')).map(r => r.gravadaPor === 'Pessoa Fictícia A' ? '9099' : r.gravadaPor === 'Pessoa Fictícia B' ? '9089' : r.gravadaPor), ...((await disco('linha')).cil?.execucoes || []).filter(e => e.origemCelular === 'e17n-chk').map(e => e.importadoPorId)], q0 = await quem(); assert.ok(q0.every(q => q === '9099'), 'só com quem mandou gravar: ' + JSON.stringify(q0)); assert.equal(await chk('e17n-chk'), 0, 'a Linha vinha depois da troca'); assert.equal((await turnos('e17n-')).length, 3);
    /* a outra pessoa confere e termina com o próprio nome; nada dobra */
    await conferir(g); if (await g.locator('#icLoteSim').isEnabled()) await sim(g); await outros(A); assert.deepEqual(await conta('e17n-', G.dias[3]), CERTO); assert.ok((await quem()).includes('9089')); await entra('9099'); await A.p.reload(); await religa(A.p);
  });

  await bloco('5', 'pasta fora do ar: nada é dito gravado; quando volta, entra uma vez só', async () => {
    const f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[4], 'e17o-')); await conferir(f); for (const id of ['oee', 'equip', 'linha']) await segura(A, id, true); const R = await sim(f); assert.deepEqual([R.oee.Gravados, R.equip.Gravados, R.linha.Gravados], [0, 0, 0], JSON.stringify(R)); assert.ok(R.oee['Não entraram'] > 0 && R.equip['Não entraram'] === 6 && R.linha['Não entraram'] === 1, JSON.stringify(R)); assert.equal((await turnos('e17o-')).length, 0); await cap('09-fora-do-ar', A);
    for (const id of ['oee', 'equip', 'linha']) await segura(A, id, false); for (let n = 0; n < 2; n++) { await conferir(f); if (await f.locator('#icLoteSim').isDisabled()) break; await sim(f); } await outros(A); assert.deepEqual(await conta('e17o-', G.dias[4]), CERTO);
  });

  await bloco('6', 'fecha a aba no meio e continua em outra', async () => {
    let f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[5], 'e17p-')); await conferir(f); await segura(A, 'linha', true); await f.click('#icLoteSim'); await f.waitForFunction(() => /Linha/.test(ImpLote.diz), null, { timeout: 90000 }); const url = A.p.url(), ctx = A.p.context(), n = await ctx.newPage(); n.on('dialog', d => d.accept()); n.on('pageerror', e => A.erros.push(e.message)); await n.addInitScript(require('./duas-estacoes.cjs').isola, 'A'); await A.p.close(); await n.goto(url); A.p = n; await religa(n);
    const pede = n.getByRole('button', { name: /reconectar|conectar/i }).first(); await n.waitForTimeout(2500); if (await pede.isVisible().catch(() => false)) await pede.click(); f = await imp(A); await cap('10-outra-aba', A); await f.waitForSelector('#icLoteParou', { timeout: 20000 }); await conferir(f); if (await f.locator('#icLoteSim').isEnabled()) await sim(f); await outros(A); assert.deepEqual(await conta('e17p-', G.dias[5]), CERTO);
  });
});
