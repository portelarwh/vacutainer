// PARADAS-QUEDA (juiz da coordenação, 24/12/2026): A grava a alteração (1) e cai entre escrever e confirmar; B muda para 2; A reabre.
// Antes, A reaplicava a fila: a base voltava para 1, com 2 linhas de auditoria. Agora, na primeira volta do save(), o que já está na base
// sai da fila (vacJaGravadas); nas voltas seguintes não (PARADAS-5VOLTAS segue avisando). Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('paradas', 'Módulo Paradas', async (A, B) => {
    for (const X of [A, B]) await X.f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm && !Store.saving && !Store.queue.length, null, { timeout: 30000 });
    const espera = X => X.f.waitForFunction(() => !Store.saving, null, { timeout: 60000 });
    const base = () => A.f.evaluate(async () => { const b = (await Store.findBase()).obj; return { v: (b.config || {}).zzQueda, n: (b.auditoria || []).filter(a => a.id === 'q-zz-queda').length }; });
    // A grava 1 e cai: a escrita vai para a pasta, a conferência não volta
    await A.f.evaluate(() => { const w = Store.writeJSON.bind(Store), w0 = Store.writeJSON; Store.writeJSON = async (...a) => { const r = await w(...a); if (a[0] === PAGE.baseFile) { Store.writeJSON = w0; throw new DOMException('queda simulada depois de escrever', 'NetworkError'); } return r; };
      clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zzQueda', v: 1, qid: 'q-zz-queda' }); clearTimeout(Store.t); void Store.save(); });
    await espera(A);
    const a1 = await A.f.evaluate(() => ({ fila: Store.queue.length })), b1 = await base();
    // B muda para 2
    await B.f.evaluate(async () => { await Store.reload(); clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zzQueda', v: 2 }); clearTimeout(Store.t); await Store.save(); });
    await espera(B); const b2 = await base();
    // A reabre (a fila durável volta) e grava
    await A.f.evaluate(async () => { await Store.save(); }); await espera(A);
    const b3 = await base(), a3 = await A.f.evaluate(() => ({ fila: Store.queue.length, erro: Store.lastErr || '' }));
    assert.ok(a1.fila === 1 && b1.v === 1 && b1.n === 1, 'cenário: a escrita foi e a fila ficou ' + JSON.stringify({ a1, b1 }));
    assert.ok(b2.v === 2, 'B gravou 2 ' + JSON.stringify(b2));
    assert.deepEqual({ v: b3.v, n: b3.n, fila: a3.fila }, { v: 2, n: 1, fila: 0 }, 'A reabre: a base fica com 2 de B, uma linha de auditoria, e a fila sai ' + JSON.stringify({ b3, a3 }));
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
    console.log('ok Paradas · queda entre escrever e confirmar: A reabre, não volta para 1 nem repete a auditoria');
  });
})().catch(e => { console.error(e); process.exit(1); });
