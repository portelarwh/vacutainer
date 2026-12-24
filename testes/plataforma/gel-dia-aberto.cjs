// GEL-DIA-ABERTO (23/12/2026): na Produção do dia do Gel, um registro só aberto, sem nada digitado, passa a mostrar o que outra estação gravou
// no mesmo dia; o que a pessoa está digitando continua (GEL-DIGITA). Duas estações na mesma pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async (A, B) => {
    for (const x of [A, B]) await x.f.waitForFunction(() => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy);
    const calmo = x => x.f.evaluate(async () => { for (let i = 0; i < 100; i++) { if (!FS.busy) { await fsRefresh(); if (!FS.busy && !FS.pending.length) return true; } await new Promise(r => setTimeout(r, 50)); } return false; });
    // um dia sem o resumo da Produção (o formulário fica livre) e sem registro
    const dia = await A.f.evaluate(() => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); return d; });
    await A.f.waitForSelector('[data-rg="resp"]');
    const grava = (x, d, resp, t) => x.f.evaluate(async ([d, resp, t]) => { const ch = newCh(); ch.prodlog = [{ date: d, turns: {}, orders: [{ cat: '', t }], sT: '', sB: '', sP: '', resp, obs: 'obs ' + resp, material: '', savedAt: nowDT() }]; ch.prodVisto = { [d]: S.prodlog[d] || null }; await backend.commit(ch); }, [d, resp, t]);
    // 1) só aberto em A; B grava o mesmo dia: A passa a mostrar o registro de B
    await grava(B, dia, 'Pessoa B', 1234); await calmo(B); await calmo(A);
    await A.f.evaluate(() => render());
    const r1 = await A.f.evaluate(() => ({ resp: (document.querySelector('[data-rg="resp"]') || {}).value, draft: ui.rgDraft && { resp: ui.rgDraft.resp, exists: ui.rgDraft.exists, t: (ui.rgDraft.orders || []).map(o => o.t) }, base: !!S.prodlog[ui.rgDate] }));
    assert.ok(r1.base, 'A não leu o registro de B: ' + JSON.stringify(r1));
    assert.equal(r1.resp, 'Pessoa B', 'o registro só aberto em A não mostra o que B gravou: ' + JSON.stringify(r1));
    assert.deepEqual(r1.draft.t, [1234], 'tubos de B: ' + JSON.stringify(r1));
    // 2) A digita; B grava de novo: o que A digitou continua (GEL-DIGITA)
    await A.f.evaluate(() => { const e = document.querySelector('[data-rg="resp"]'); e.value = 'Pessoa A digitando'; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); });
    await grava(B, dia, 'Pessoa B2', 999); await calmo(B); await calmo(A); await A.f.evaluate(() => render());
    const r2 = await A.f.evaluate(() => (document.querySelector('[data-rg="resp"]') || {}).value);
    assert.equal(r2, 'Pessoa A digitando', 'o que A digitou sumiu');
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });
  console.log('ok gel-dia-aberto');
})().catch(e => { console.error(e); process.exit(1); });
