// FILA-INIT (23/12/2026, achado do juiz do #399): ao abrir, Store.init lê a fila guardada (com uma alteração pendente de uma aba fechada, a
// leitura espera ~0,4 s) e depois fazia this.queue=[…], descartando o que foi gravado nesse meio. "Ação criada" e a ação sumia da base e
// da fila. Vale para os motores com o mesmo padrão: Iniciativas, Equipamentos, Paradas e Linha 360°. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MOD = [['inic', 'Módulo Iniciativas / Ações'], ['equip', 'Módulo Equipamentos'], ['paradas', 'Módulo Paradas'], ['linha', 'Módulo Linha 360°']];
(async () => {
  const falhas = [];
  for (const [mod, tit] of MOD) {
    await duas(mod, tit, async (A) => {
      const { p } = A; let f = A.f;
      try {
        await f.waitForFunction(() => typeof Store !== 'undefined' && Store.fila && Store.dir, null, { timeout: 60000 });
        // uma alteração pendente de uma aba que fechou (órfã): a leitura da fila na abertura passa a esperar
        await f.evaluate(async m => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
          await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').put({ k: m + '|qorfa1', pagina: m, qid: 'qorfa1', aba: 'aba-fechada', seq: 1, op: { k: '__orfa_teste', qid: 'qorfa1', id: 'qorfa1', _pasta: Store.origem || '' } }); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); }, mod);
        await p.reload();
        const h = await p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); f = await h.contentFrame();
        await f.waitForFunction(() => typeof Store !== 'undefined' && Store.fila && Store.fila.aba, null, { timeout: 60000, polling: 5 });
        const r = await f.evaluate(() => { if (!Store.dir && !Store.fila) return 'cedo'; Store.commit({ k: '__durante_teste' }, { silencio: true }); return Store.queue.at(-1).qid; });
        await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm !== undefined, null, { timeout: 60000 }); await p.waitForTimeout(1200);
        const q = await f.evaluate(() => (Store.queue || []).map(o => o.k));
        const salvo = await f.evaluate(async id => { try { const c = await Store.fila.confirmadas(); return c.some(o => o.qid === id); } catch (e) { return false; } }, r);
        assert.ok(q.includes('__durante_teste') || salvo, `${mod}: o que foi gravado durante a abertura sumiu da fila (fila: ${JSON.stringify(q)})`);
        console.log('ok ' + mod + ': gravado durante a abertura continua na fila');
      } catch (e) { falhas.push(e.message.slice(0, 500)); }
    }, ['A']);
  }
  if (falhas.length) { console.error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('ok fila-init');
})().catch(e => { console.error(e); process.exit(1); });
