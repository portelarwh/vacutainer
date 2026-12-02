// Plataforma 3.2.2 · DESC-WASTE (decisão do responsável, 01/12/2026): o Waste (SAP) é o oficial; a Produção só confere. Prova: (1) Tipos de
// descarte com material SAP e fator (fator > 0); (2) Plano do mês mostra, por material, o apontado do mês (× fator) ao lado do Waste do SAP
// (real − estrutura) e a diferença; (3) sem o Waste lido, a coluna do SAP fica "—" (não zero); (4) tipo sem material fica à parte; (5) nada é
// gravado no Waste nem na base. Demonstração, dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    let cad = null;
    for (let i = 0; i < 60 && !cad; i++) { for (const fr of p.frames()) { try { cad = await fr.evaluate(() => typeof CAD_T !== 'undefined' && CAD_T.descartes && Cad.D ? (() => { const eq = (Cad.D.equipamentos[0] || {}).codigo, base = { codigo: eq + '-D09', equipamento: eq, nome: 'Rótulos', unidade: 'un', ativo: true };
      return { campos: CAD_T.descartes.campos.map(c => c[0]), ok: cadValidarItem('descartes', { ...base, material: null, fator: 0.001 }, Cad.D, { novo: true }), ruim: cadValidarItem('descartes', { ...base, fator: -1 }, Cad.D, { novo: true }) }; })() : null); } catch (e) { } if (cad) break; } if (!cad) await p.waitForTimeout(500); }
    assert.ok(cad, 'Administração carregada');
    assert.ok(cad.campos.includes('material') && cad.campos.includes('fator'), JSON.stringify(cad.campos)); assert.deepEqual(cad.ok, []); assert.ok(cad.ruim.some(e => /fator/.test(e)), JSON.stringify(cad.ruim));
    console.log('ok Tipos de descarte: material SAP e fator (maior que zero; vazio = 1)');
    await p.evaluate(() => { location.hash = '#/oee?tab=plan'; });
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && typeof DescWaste !== 'undefined', null, { timeout: 60000 });
    const prep = await f.evaluate(() => {
      const d = db(), day = d.productionDays.find(x => !x.deleted), ps = day.shifts[0], M = day.date.slice(0, 7), C = simCad(), mat = String((C.materiais || [])[0].codigo), eq = 'EQ01';
      Store.S.cadDoc = { ...C, descartes: [{ codigo: 'EQ01-D01', equipamento: eq, nome: 'Rótulos (fictício)', unidade: 'un', material: mat, fator: 0.5, ativo: true }, { codigo: 'EQ01-D02', equipamento: eq, nome: 'Tampas (fictício)', unidade: 'un', ativo: true }] };
      ps.scrapDesc = { X: { 'EQ01-D01': 40, 'EQ01-D02': 7 } };
      DescWaste.w = null; DescWaste.lidoEm = Date.now(); DescWaste.motivo = 'teste'; App.planMonth = M; render();
      return { M, mat, wasteAntes: JSON.stringify(vacFicha.dados('perdas') || null) };
    });
    await f.waitForSelector('#descWaste'); await f.evaluate(() => { document.querySelector('#descWaste details').open = true; });
    let t = await f.evaluate(() => [...document.querySelectorAll('#descWasteT tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim())));
    assert.equal(t.length, 1); assert.equal(t[0][0], prep.mat); assert.equal(t[0][2], '20'); assert.equal(t[0][3], '—', 'sem Waste lido: SAP vazio, não zero'); assert.equal(t[0][4], '—');
    assert.match(await f.locator('#descWaste').innerText(), /Tampas \(fictício\) \(EQ01-D02\) 7/);
    console.log('ok sem o Waste lido: apontado do mês × fator (40 × 0,5 = 20), SAP "—" e o tipo sem material à parte');
    await f.evaluate(({ M, mat }) => { DescWaste.w = { geradoEm: '2026-11-27T10:00:00Z', d: { porComponenteMes: [{ per: M, componente: mat, descricao: 'Material fictício', un: 'UN', qtdMeta: 100, qtdReal: 130 }] } }; render(); }, prep);
    await f.waitForFunction(() => /Waste lido/.test(document.querySelector('#descWaste').textContent), null, { timeout: 15000 });
    await f.evaluate(() => { document.querySelector('#descWaste details').open = true; });
    t = await f.evaluate(() => [...document.querySelectorAll('#descWasteT tbody tr')].map(r => [...r.cells].map(c => c.innerText.trim())));
    assert.deepEqual(t[0].slice(1), ['Material fictício', '20', '30', '-10', 'UN'], JSON.stringify(t));
    console.log('ok com o Waste lido: SAP = real − estrutura (30), diferença apontado − SAP (−10)');
    // revisão do Codex (PR 231): cópia guardada (pasta sem acesso) aparece como cópia, com o motivo; e o Waste é relido depois de 1 minuto
    await f.evaluate(() => { DescWaste.w = { ...DescWaste.w, estado: 'cache' }; DescWaste.motivo = 'pasta sem acesso (fictício)'; render(); });
    await f.waitForFunction(() => /Cópia do Waste/.test(document.querySelector('#descWaste').textContent), null, { timeout: 15000 });
    assert.match(await f.locator('#descWaste').textContent(), /pasta sem acesso \(fictício\)/);
    const rel = await f.evaluate(async () => { let n = 0; const o = DescWaste.ler; DescWaste.ler = function () { n++; return Promise.resolve(); }; DescWaste.lidoEm = Date.now() - 61000; DescWaste.secao(App.planMonth); DescWaste.ler = o; return n; });
    assert.equal(rel, 1, 'relê o Waste depois de 1 minuto mesmo com dados já lidos');
    console.log('ok cópia guardada aparece como cópia (com o motivo) e o Waste é relido a cada minuto');
    const depois = await f.evaluate(() => JSON.stringify(vacFicha.dados('perdas') || null));
    assert.equal(depois, prep.wasteAntes, 'nada muda no Waste');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok nada gravado no Waste; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
