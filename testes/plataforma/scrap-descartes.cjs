// Plataforma 3.1.9 · SCRAP-CARD e SCRAP-DESC (pedido do responsável, 01/12/2026). Card Scrap do turno (Lançamento): no topo o total de peças
// jogadas fora no turno (todos os catálogos), a % e o gel do turno; a pílula do catálogo é a do card Catálogo (cor + código); sem o botão
// "Scrap gel". Administração › Equipamentos › Tipos de descarte (EQ01 · Tubos, EQ01 · Rótulos…): a Produção lança em "Outros descartes" no
// popup do catálogo; é material, não conjunto: não muda o scrap do turno nem o Q do OEE. Demonstração, dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept().catch(() => {}));
    await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    // 1) cadastro na Administração (mesmo código da página: CAD_T, validação e assunto Equipamentos)
    await p.evaluate(() => { location.hash = '#/portal'; }); await p.waitForTimeout(1500);
    let cad = null;
    for (const fr of p.frames()) { try { cad = await fr.evaluate(() => typeof CAD_T !== 'undefined' && CAD_T.descartes ? {
      nome: CAD_T.descartes.nome, ord: CAD_ORD.includes('descartes'), assunto: ADM_ASSUNTOS.find(a => a.id === 'equipamentos').itens.includes('descartes'),
      semEq: cadValidarItem('descartes', { codigo: 'X-D01', nome: 'Tubos', unidade: 'un', ativo: true }, Cad.D, { novo: true }),
      semUn: cadValidarItem('descartes', { codigo: 'X-D01', equipamento: (Cad.D.equipamentos[0] || {}).codigo, nome: 'Tubos', unidade: 'cx', ativo: true }, Cad.D, { novo: true }),
      ok: cadValidarItem('descartes', { codigo: 'X-D01', equipamento: (Cad.D.equipamentos[0] || {}).codigo, nome: 'Tubos', unidade: 'un', ativo: true }, Cad.D, { novo: true }),
      prox: proxDesc('EQ01') } : null); } catch (e) { } if (cad) break; }
    assert.ok(cad, 'Administração com CAD_T.descartes');
    assert.equal(cad.nome, 'Tipos de descarte'); assert.ok(cad.ord && cad.assunto, 'na lista de cadastros e no assunto Equipamentos');
    assert.ok(cad.semEq.join(' ').includes('informe o equipamento'), JSON.stringify(cad.semEq)); assert.ok(cad.semUn.join(' ').includes('unidade'), JSON.stringify(cad.semUn));
    assert.deepEqual(cad.ok, []); assert.equal(cad.prox, 'EQ01-D01');
    console.log('ok Administração › Equipamentos › Tipos de descarte: equipamento, descarte e unidade (un ou kg) obrigatórios; código <EQ>-Dnn');
    await p.evaluate(() => { location.hash = '#/oee?tab=launch'; }); await p.waitForTimeout(800);
    // 2) preparo: turno aberto com dois catálogos e tipos de descarte (fictícios) para as máquinas da linha
    const prep = await f.evaluate(() => {
      const d = db(), day = d.productionDays.filter(x => !x.deleted && x.scrapMode !== 'day' && x.shifts.some(s => s.intervals.filter(i => !i.deleted).length >= 4)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const ps = day.shifts.find(s => s.intervals.filter(i => !i.deleted).length >= 4), cats = d.catalogs.filter(c => !c.deleted && c.active !== false);
      const ivs = ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start), A = cats[0], B = cats.find(c => c.id !== A.id);
      day.status = 'aberto'; ps.status = 'aberto'; ps.summary = null; delete ps.scrapCat; delete ps.scrapDesc; ps.scrap = null; ps.scrapMaq = null;
      ivs.forEach((iv, i) => { iv.catalogId = i < ivs.length / 2 ? A.id : B.id; delete iv.tgt; }); day._rev = (day._rev || 0) + 1000;
      const eq = TurnoCard.maquinas(d, day)[0].code, C = simCad();
      Store.S.cadDoc = { ...C, descartes: [{ codigo: eq + '-D01', equipamento: eq, nome: 'Tubos (fictício)', unidade: 'un', ativo: true }, { codigo: eq + '-D02', equipamento: eq, nome: 'Rótulos (fictício)', unidade: 'kg', ativo: true }, { codigo: 'OUTRA-D01', equipamento: 'NAO-E-DA-LINHA', nome: 'Fora da linha', unidade: 'un', ativo: true }] };
      TurnoResumo.escolher(day, ps.id); render();
      return { dayId: day.id, psId: ps.id, A: A.code, B: B.code, eq, corA: A.color || '' };
    });
    await f.waitForTimeout(500);
    const card = () => f.evaluate(({ psId }) => { const c = document.querySelector(`section.tl[data-tl="${psId}"] .tl-s-scrap`); return c ? { txt: c.innerText, pills: [...c.querySelectorAll('.catpill')].map(x => x.textContent), gelBtn: !!c.querySelector('[data-gelscrap]'), botoes: c.querySelectorAll('[data-scrapcat]').length } : null; }, prep);
    let c = await card();
    assert.ok(c, 'card Scrap no turno'); assert.ok(!c.gelBtn, 'sem o botão "Scrap gel"'); assert.equal(c.botoes, 2, 'um botão por catálogo');
    assert.ok(c.pills.some(x => x.startsWith(prep.A)) && c.pills.some(x => x.startsWith(prep.B)), 'pílula do card Catálogo (catpill) com o código: ' + JSON.stringify(c.pills));
    console.log('ok card Scrap: pílula do catálogo igual à do card Catálogo, um botão por catálogo e sem o "Scrap gel"');
    // 3) popup do catálogo A: máquina + outros descartes; gravar
    const abrir = cat => f.evaluate(({ dayId, psId, cat }) => { TurnoCard.abrir(db().productionDays.find(x => x.id === dayId), psId, cat); }, { ...prep, cat });
    await abrir(prep.A); await f.waitForSelector('#scOk');
    const lin = await f.evaluate(() => [...document.querySelectorAll('[data-scd]')].map(i => i.dataset.scd + ':' + i.dataset.un));
    assert.deepEqual(lin, [prep.eq + '-D01:un', prep.eq + '-D02:kg'], 'só os tipos das máquinas da linha: ' + JSON.stringify(lin));
    await f.evaluate(() => { const c = document.querySelector('#scSo'); if (!c.checked) { c.checked = true; c.dispatchEvent(new Event('change')); } });
    await f.fill('#scTot', '120'); await f.fill(`[data-scd="${prep.eq}-D01"]`, '45'); await f.fill(`[data-scd="${prep.eq}-D02"]`, 'abc');
    await f.evaluate(() => document.querySelector('#scOk').click()); await f.waitForTimeout(400);
    let st = await f.evaluate(({ dayId, psId }) => { const ps = db().productionDays.find(x => x.id === dayId).shifts.find(s => s.id === psId); return { scrap: ps.scrap, desc: ps.scrapDesc || null, aberto: !!document.querySelector('#scOk') }; }, prep);
    assert.ok(st.aberto && st.scrap == null && !st.desc, 'kg inválido: nada é gravado e a janela fica aberta ' + JSON.stringify(st));
    await f.fill(`[data-scd="${prep.eq}-D02"]`, '0,35');
    await f.evaluate(() => document.querySelector('#scOk').click()); await f.waitForFunction(() => !document.querySelector('#scOk'), null, { timeout: 15000 });
    st = await f.evaluate(({ dayId, psId }) => { const day = db().productionDays.find(x => x.id === dayId), ps = day.shifts.find(s => s.id === psId), res = Engine.computeDay(db(), day), sr = res.shifts.find(s => s.ps.id === psId); return { scrap: ps.scrap, agg: sr.agg.scrap, desc: ps.scrapDesc || null }; }, prep);
    assert.equal(st.scrap, 120); assert.equal(st.agg, 120, 'o Q do OEE usa só as peças (conjuntos)');
    assert.deepEqual(st.desc, { [prep.A]: { [prep.eq + '-D01']: 45, [prep.eq + '-D02']: 0.35 } }, 'outros descartes por catálogo e tipo');
    console.log('ok popup do catálogo: outros descartes (un e kg) gravados por catálogo; não mudam o scrap do turno nem o Q do OEE');
    // 4) card mostra o total do turno e os descartes do catálogo; o outro catálogo soma no total
    await abrir(prep.B); await f.waitForSelector('#scOk'); await f.fill('#scTot', '30').catch(async () => { await f.evaluate(() => { const c = document.querySelector('#scSo'); c.checked = true; c.dispatchEvent(new Event('change')); }); await f.fill('#scTot', '30'); });
    await f.evaluate(() => document.querySelector('#scOk').click()); await f.waitForFunction(() => !document.querySelector('#scOk'), null, { timeout: 15000 }); await f.waitForTimeout(300);
    c = await card();
    assert.match(c.txt, /150\s*peças jogadas fora/, 'topo: total de peças do turno (todos os catálogos): ' + c.txt);
    assert.match(c.txt, /de scrap · total do turno/); assert.match(c.txt, /Tubos \(fictício\) 45 un/); assert.match(c.txt, /Rótulos \(fictício\) 0,350 kg/);
    console.log('ok card: total de peças jogadas fora no turno (150), a % e os outros descartes do catálogo');
    // 5) o exports do turno leva os outros descartes (scrapDesc) e o scrap do turno continua só as peças
    const ex = await f.evaluate(({ dayId, psId }) => { const day = db().productionDays.find(x => x.id === dayId), ps = day.shifts.find(s => s.id === psId); const t = Exports.build(db()).porDiaTurno.find(x => x.dia === day.date && x.turno === (ps.snap.code || ps.snap.name)); return t ? { scrap: t.scrap, desc: t.scrapDesc } : null; }, prep);
    assert.ok(ex && ex.scrap === 150 && ex.desc && ex.desc[prep.A][prep.eq + '-D02'] === 0.35, 'exports porDiaTurno[].scrapDesc: ' + JSON.stringify(ex));
    console.log('ok exports: porDiaTurno[].scrapDesc com os outros descartes; scrap do turno só as peças');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
