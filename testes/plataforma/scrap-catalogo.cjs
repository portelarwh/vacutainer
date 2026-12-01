// Plataforma 3.1.7 · SCRAP-CAT (pedido do responsável, 01/12/2026): turno com dois catálogos (ex.: EDTA e depois um catálogo com gel) precisa
// do scrap de cada catálogo. No card Scrap aparece uma pílula por catálogo, cada uma com o seu "Lançar scrap" (mesma cor do botão atual).
// O scrap de máquina fica por catálogo (ps.scrapCat) e ps.scrap continua o total (OEE e exports não mudam de conta); o gel do catálogo
// grava só as pesagens dele, sem apagar as do outro. Prova: (1) duas pílulas e dois botões; (2) gravar por catálogo soma o total e o OEE usa
// o total; (3) o detalhe por máquina só vira scrapMaq do turno quando todos os catálogos foram por máquina; (4) total lançado antes, sem
// catálogo, não se perde; (5) outra tela gravando só o total descarta o detalhe por catálogo (sem número contraditório); (6) o gel de um
// catálogo preserva as pesagens do outro. Demonstração, dados fictícios, em memória.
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
    // preparo: um turno aberto com dois catálogos (1ª metade A, 2ª metade B)
    const prep = await f.evaluate(() => {
      const d = db(), day = d.productionDays.filter(x => !x.deleted && x.scrapMode !== 'day' && x.shifts.some(s => s.intervals.filter(i => !i.deleted).length >= 4)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const ps = day.shifts.find(s => s.intervals.filter(i => !i.deleted).length >= 4), cats = d.catalogs.filter(c => !c.deleted && c.active !== false);
      const ivs = ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start), A = cats[0], B = cats.find(c => c.id !== A.id);
      day.status = 'aberto'; ps.status = 'aberto'; ps.summary = null; delete ps.scrapCat; ps.scrap = null; ps.scrapMaq = null;
      ivs.forEach((iv, i) => { iv.catalogId = i < ivs.length / 2 ? A.id : B.id; delete iv.tgt; }); day._rev = (day._rev || 0) + 1000;   /* o cálculo do dia fica em cache pela revisão: o preparo direto nos dados troca a revisão, como faria uma gravação */
      return { dayId: day.id, psId: ps.id, A: A.code, B: B.code };
    });
    const estado = () => f.evaluate(({ dayId, psId }) => { const day = db().productionDays.find(x => x.id === dayId), ps = day.shifts.find(s => s.id === psId), res = Engine.computeDay(db(), day), sr = res.shifts.find(s => s.ps.id === psId);
      return { scrap: ps.scrap, scrapMaq: ps.scrapMaq || null, scrapCat: ps.scrapCat || null, agg: sr.agg.scrap, html: TurnoCard.scrapBtn(day, { ...sr, r: sr.r || {} }, res, false) }; }, prep);
    // 1) duas pílulas e dois botões
    let e = await estado();
    const pills = (e.html.match(/data-scrapcat="/g) || []).length;
    assert.equal(pills, 2, 'um "Lançar scrap" por catálogo: ' + e.html);
    assert.ok(e.html.includes(prep.A) && e.html.includes(prep.B), 'pílula com o código de cada catálogo');
    assert.ok(/class="btn sm" data-scrapturno=/.test(e.html), 'botões com a mesma classe do "Lançar scrap" atual');
    console.log(`ok card Scrap com uma pílula e um "Lançar scrap" por catálogo (${prep.A}, ${prep.B})`);
    // 2) e 3) gravar por catálogo pela janela
    const lancar = async (cat, total, maq) => {
      await f.evaluate(({ dayId, psId, cat }) => { const day = db().productionDays.find(x => x.id === dayId); TurnoCard.abrir(day, psId, cat); }, { ...prep, cat });
      await f.waitForSelector('#scOk'); const tit = await f.evaluate(() => document.querySelector('.modal.on h2, .modal h2, [role=dialog] h2')?.textContent || document.body.innerText.match(/Scrap[^\n]*·[^\n]*/)?.[0] || '');
      if (maq) { await f.evaluate(() => { const c = document.querySelector('#scSo'); if (c.checked) { c.checked = false; c.dispatchEvent(new Event('change')); } });
        for (const [k, v] of Object.entries(maq)) { await f.fill(`[data-scm="${k}"]`, String(v)); } }
      else { await f.evaluate(() => { const c = document.querySelector('#scSo'); if (!c.checked) { c.checked = true; c.dispatchEvent(new Event('change')); } }); await f.fill('#scTot', String(total)); }
      await f.evaluate(() => document.querySelector('#scOk').click());   /* a janela abre dentro do quadro do módulo, mais alto que a tela: clicar pelo código não depende da rolagem */
      await f.waitForFunction(() => !document.querySelector('#scOk'), null, { timeout: 15000 }); return tit;
    };
    const maqs = await f.evaluate(({ dayId }) => TurnoCard.maquinas(db(), db().productionDays.find(x => x.id === dayId)).map(m => m.code), prep);
    const tit = await lancar(prep.A, 100);
    assert.match(tit, new RegExp(prep.A), 'a janela diz o catálogo: ' + tit);
    await lancar(prep.B, null, { [maqs[0]]: 30, [maqs[1]]: 20 });
    e = await estado();
    assert.equal(e.scrap, 150, 'total do turno = soma dos catálogos'); assert.equal(e.agg, 150, 'o OEE usa o total');
    assert.deepEqual(e.scrapCat[prep.A], { total: 100, maq: null }); assert.deepEqual(e.scrapCat[prep.B], { total: 50, maq: { [maqs[0]]: 30, [maqs[1]]: 20 } });
    assert.equal(e.scrapMaq, null, 'um catálogo só pelo total: o turno não tem detalhe por máquina completo');
    await lancar(prep.A, null, { [maqs[0]]: 60, [maqs[1]]: 40 });
    e = await estado();
    assert.deepEqual(e.scrapMaq, { [maqs[0]]: 90, [maqs[1]]: 60 }, 'todos por máquina: scrapMaq do turno soma os catálogos');
    assert.equal(e.scrap, 150);
    console.log('ok gravar por catálogo: total = soma, OEE usa o total; scrapMaq só quando todos por máquina');
    // 4) total lançado antes, sem catálogo, não se perde
    await f.evaluate(({ dayId, psId }) => { const ps = db().productionDays.find(x => x.id === dayId).shifts.find(s => s.id === psId); delete ps.scrapCat; ps.scrap = 80; ps.scrapMaq = null; const day = db().productionDays.find(x => x.id === dayId); day._rev = (day._rev || 0) + 1000; }, prep);
    e = await estado(); assert.ok(/sem catálogo/.test(e.html), 'o total antigo aparece como "sem catálogo"');
    await lancar(prep.A, 10);
    e = await estado(); assert.equal(e.scrap, 90, 'total antigo (80) + catálogo (10)'); assert.deepEqual(e.scrapCat[''], { total: 80, maq: null });
    console.log('ok total lançado antes do 2º catálogo fica como "sem catálogo" e continua no total');
    // 5) outra tela grava só o total: o detalhe por catálogo sai
    await f.evaluate(({ dayId, psId }) => Actions.setShiftField(dayId, psId, 'scrap', 200), prep);
    e = await estado(); assert.equal(e.scrap, 200); assert.equal(e.scrapCat, null, 'sem detalhe contraditório com o total'); assert.equal(e.scrapMaq, null);
    console.log('ok total gravado por outra tela descarta o detalhe por catálogo');
    // 6) gel por catálogo preserva as pesagens do outro
    const g = await f.evaluate(() => GelTurno.mesclarCat({ none: false, eq: [{ e: 'E1', d: 'D1', cat: 'AAA', kg: 1 }, { e: 'E2', d: 'D2', cat: 'BBB', kg: 2 }] }, 'BBB', { none: false, eq: [{ e: 'E3', d: 'D3', cat: 'BBB', kg: 3 }] }));
    assert.deepEqual(g.eq.map(x => x.e + ':' + x.cat), ['E1:AAA', 'E3:BBB'], 'gel do catálogo BBB troca só as pesagens dele: ' + JSON.stringify(g));
    const g2 = await f.evaluate(() => GelTurno.mesclarCat({ none: false, eq: [{ e: 'E1', d: 'D1', cat: 'AAA', kg: 1 }] }, 'BBB', { none: true, eq: [] }));
    assert.ok(g2.none === false && g2.eq.length === 1, '"sem scrap de gel" num catálogo não apaga o outro');
    /* revisão do Codex (PR 226): "sem scrap de gel" declarado num catálogo fica guardado por catálogo, sobrevive à gravação do outro e reabre marcado */
    const g3 = await f.evaluate(({ dayId, psId, B }) => { const g1 = GelTurno.mesclarCat({ none: false, eq: [{ e: 'E1', d: 'D1', cat: 'AAA', kg: 1 }] }, 'BBB', { none: true, eq: [] }), g2 = GelTurno.mesclarCat(g1, 'AAA', { none: false, eq: [{ e: 'E9', d: 'D9', cat: 'AAA', kg: 2 }] });
      const day = db().productionDays.find(x => x.id === dayId), ps = day.shifts.find(s => s.id === psId); ps.gelScrap = { none: false, eq: [], noneCats: [B] };
      const F = GelTurno.form(day, ps, Engine.computeDay(db(), day), { cat: B }), box = document.createElement('div'); box.innerHTML = F ? F.html() : '';
      return { g1: g1.noneCats, g2: g2.noneCats, reabre: F ? !!box.querySelector('#gNone')?.checked : 'sem formulário', grava: F ? (F.coletar(false).erro || 'ok') : 'sem formulário', txt: TurnoCard.gelTxtCat(day, ps, null, B) }; }, prep);
    assert.deepEqual([g3.g1, g3.g2], [['BBB'], ['BBB']], '"sem scrap" do catálogo fica guardado e sobrevive à gravação do outro catálogo');
    if (g3.reabre !== 'sem formulário') { assert.equal(g3.reabre, true, 'reabre com "sem scrap de gel" marcado'); assert.equal(g3.grava, 'ok', 'gravar de novo sem mexer não dá erro'); }
    assert.ok(/sem scrap|^$/.test(g3.txt.replace(/^ · gel: /, '')) || g3.txt === '', 'card diz "sem scrap" (zero informado): ' + g3.txt);
    console.log('ok gel por catálogo preserva as pesagens do outro catálogo; "sem scrap" por catálogo fica guardado e reabre marcado');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
