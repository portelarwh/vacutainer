// PARADAS-AUD-UMA (01/01/2027) · Paradas: A grava (1) e, antes de A conferir, B muda o mesmo campo para 2 a partir da base de A. Antes, A não via a própria revisão, aplicava de novo:
// a base voltava para 1 e a auditoria de A saía repetida. Agora fica 2, com uma linha de cada. Duas estações, pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('paradas', 'Módulo Paradas', async (A, B) => {
    for (const X of [A, B]) await X.f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm && !Store.saving && !Store.queue.length, null, { timeout: 30000 });
    await A.f.evaluate(() => { const w = Store.writeJSON; Store.writeJSON = async function (...a) { const r = await w.apply(Store, a); if (a[0] === PAGE.baseFile && !window.__ja) { window.__ja = true; window.__escreveu = true; await new Promise(r => { window.__segue = r; }); } return r; };
      clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zzUma', v: 1, qid: 'q-zz-a' }); clearTimeout(Store.t); void Store.save(); });
    await A.f.waitForFunction(() => window.__escreveu, null, { timeout: 30000 });
    /* a trava de gravação é por navegador: aqui B é outro computador */
    await B.f.evaluate(async () => { const b = await Store.findBase(), D = JSON.parse(JSON.stringify(b.obj)); applyOp(D, { k: 'cfg', key: 'zzUma', v: 2 }); D.auditoria.push({ em: new Date().toISOString(), por: 'Pessoa Fictícia B', acao: 'cfg', c: 'zzUma', txt: '', id: 'q-zz-b' }); D.rev++; D.revId = 'r-da-b'; await Store.writeJSON(PAGE.baseFile, D, Store.baseDir || Store.dir); });
    await A.f.evaluate(() => window.__segue()); await A.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 60000 });
    const r = await A.f.evaluate(async () => { const b = (await Store.findBase()).obj, n = id => b.auditoria.filter(a => a.id === id).length; return { v: b.config.zzUma, a: n('q-zz-a'), b: n('q-zz-b'), erro: Store.lastErr || '' }; });
    assert.deepEqual(r, { v: 2, a: 1, b: 1, erro: '' }); assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript'); console.log('ok paradas-auditoria-uma');
  });
})().catch(e => { console.error(e.message.slice(0, 500)); process.exit(1); });
