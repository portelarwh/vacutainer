// PARADAS-5VOLTAS (juiz da coordenação, 23/12/2026): em Paradas, quando as 5 tentativas terminam sem a gravação confirmada (a conferência
// sempre acha outra revisão), a pendência ficava sem mensagem. Os outros motores avisam "a gravação não foi confirmada depois de 5 tentativas".
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('paradas', 'Módulo Paradas', async (A) => {
    const f = A.f;
    await f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm && !Store.saving && !Store.queue.length, null, { timeout: 30000 });
    // depois de cada escrita da base, a conferência lê outra revisão (como se outra estação gravasse sempre junto)
    await f.evaluate(() => { const o = Store.findBase.bind(Store), w = Store.writeJSON.bind(Store), fb0 = Store.findBase, wj0 = Store.writeJSON; let escreveu = false; window.__desfaz = () => { Store.findBase = fb0; Store.writeJSON = wj0; };
      Store.writeJSON = async (...a) => { const r = await w(...a); if (a[0] === PAGE.baseFile) escreveu = true; return r; };
      Store.findBase = async (...a) => { const r = await o(...a); if (escreveu && r) { escreveu = false; return { ...r, obj: { ...r.obj, revId: 'r-outra-estacao' } }; } return r; };
      window.__toasts = []; const t = window.toast; window.toast = (m, e) => { window.__toasts.push(String(m)); return t && t(m, e); };
      clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zz5Voltas', v: 1 }); clearTimeout(Store.t); void Store.save(); });
    await f.waitForFunction(() => !Store.saving, null, { timeout: 60000 });
    const r = await f.evaluate(() => ({ q: Store.queue.length, err: Store.lastErr || '', topo: (document.querySelector('#stBase') || {}).textContent || '' }));
    assert.ok(r.q >= 1, 'a alteração saiu da fila sem confirmação');
    assert.ok(/não foi confirmada depois de 5 tentativas/.test(r.err), 'a pendência ficou sem mensagem: ' + JSON.stringify(r));
    assert.ok(/gravação pendente|erro/i.test(r.topo), 'o topo não mostra a pendência: ' + r.topo);
    // rodada 3: dentro da plataforma o topo do módulo fica oculto; o motivo aparece na faixa fixa
    await f.waitForTimeout(300); const faixa = await f.evaluate(() => (document.querySelector('#vacSemVinculo') || {}).textContent || '');
    assert.ok(/não foi confirmada depois de 5 tentativas/.test(faixa), 'a faixa fixa não mostra o motivo: ' + faixa);
    // rodada 4 (juiz): o texto termina com "Clique em Atualizar."; o botão Atualizar da plataforma grava a alteração pendente quando a conferência volta a bater
    assert.match(r.err + ' ' + faixa, /Clique em Atualizar\./, 'o aviso não diz o que fazer');
    await f.evaluate(() => window.__desfaz());
    await A.p.evaluate(() => { const b = [...document.querySelectorAll('.heading-actions button')].find(x => /^\s*Atualizar\s*$/.test(x.textContent)); if (!b) throw new Error('sem o botão Atualizar'); b.click(); });
    await f.waitForFunction(() => !Store.saving && !Store.queue.length && !Store.lastErr, null, { timeout: 30000 });
    assert.equal(await f.evaluate(() => !!document.querySelector('#vacSemVinculo')), false, 'a faixa não saiu depois de Atualizar');
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
  }, ['A']);
  console.log('ok paradas-5voltas');
})().catch(e => { console.error(e); process.exit(1); });
