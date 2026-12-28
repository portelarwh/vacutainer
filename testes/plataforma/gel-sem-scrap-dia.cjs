// GEL-SEM-PESO (27/12/2026): dia do Gel lançado só pelo total, sem turnos, responde com "Sem scrap neste dia" (campo `none` em turns._dia, o mesmo do turno).
//  - o botão só existe sem turnos com tubos; peso digitado depois desmarca; com turnos, a resposta do dia não vale por eles.
// Contas à mão: 200.000 tubos de 0,936 g = 187,2 kg de gel = meta (índice 100); BOM 0,99216 g = 198,432 kg; ganho 11,232 kg.
// Gravação e releitura na pasta fictícia (OPFS), dados fictícios. 10/10/2026 é antes da data de corte e sem dados da Produção: o registro é do Gel.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), DIA = '2026-10-10';
const perto = (v, e, t) => assert.ok(v != null && Math.abs(v - e) < 1e-6, `${t}: esperado ${e}, veio ${v}`);
abrir('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  const pronto = () => f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy && !FS.pending.length && !document.querySelector('.overlay:not([hidden]) .alert'));
  await pronto();
  const abre = () => f.evaluate(d => { document.activeElement.blur(); ui.tab = 'prod'; ui.rgDate = d; ui.rgDraft = null; ui.rgScrapOpen = { _dia: true, T1: true }; render(); }, DIA);
  const digita = (sel, v) => f.locator(sel).first().fill(v);
  const tela = () => f.evaluate(() => ({ res: document.querySelector('#rgResult').innerText.replace(/\s+/g, ' '), st: document.querySelector('[data-rgeqs="_dia"]').textContent, bot: (document.querySelector('[data-rgnone="_dia"]') || {}).textContent || null, linha: document.querySelector('tr.dayrow').innerText.replace(/\s+/g, ' ') }));
  /* salva, relê o arquivo da pasta e refaz o estado só com o que está nele */
  const salva = async () => { await f.evaluate(() => { ui.rgOverOk = null; return rgSave(); }); await pronto(); };
  const recarrega = async () => {
    await f.evaluate(async d => { for (let i = 0; i < 200; i++) { const c = await fsReadBase(null); if (JSON.stringify(c.data.prodlog[d]) === JSON.stringify(S.prodlog[d])) { loadData(c.data); return; } await new Promise(r => setTimeout(r, 50)); } throw new Error('o registro do dia não chegou ao arquivo'); }, DIA);
    await abre(); };
  const base = () => f.evaluate(d => { const r = S.prodlog[d], b = bomDay(r, d); memoClear(); const G = gelData(d, d); return { dia: (r.turns || {})._dia || null, sT: r.sT, idx: b.idx, ganho: b.saving, pes: b.pes, turnos: G.byTurn.map(x => x.tn), nScr: G.T.nScr, vs: S.baseId && snapshotData().schemaVersion }; }, DIA);

  await abre(); await digita('[data-rg="t"]', '200000'); await f.locator('[data-rg="cat"]').first().selectOption('cat-a');
  await salva(); await recarrega();
  let t = await tela(), b = await base();
  assert.match(t.res, /Índice de uso — falta pesar/); assert.match(t.res, /Sem scrap neste dia/); assert.doesNotMatch(t.res, /neste turno/); assert.deepEqual([b.idx, b.ganho, b.pes.dias, b.pes.n], [null, null, 1, 0]);
  console.log('ok dia só pelo total, sem pesagem: "—, falta pesar"');

  assert.equal(t.bot, 'Sem scrap neste dia'); await f.locator('[data-rgnone="_dia"]').click();
  t = await tela(); assert.match(t.res, /Índice de uso 100,00/); assert.equal(t.st, 'sem scrap neste dia'); assert.match(t.bot, /Sem scrap neste dia/); assert.doesNotMatch(t.linha, /neste turno/);
  await salva(); await recarrega(); t = await tela(); b = await base();
  perto(b.idx, 100, 'índice'); perto(b.ganho, 11.232, 'ganho'); assert.equal(b.dia.none, true); assert.equal(b.vs, 2); assert.match(t.bot, /Sem scrap neste dia/);
  assert.deepEqual([b.pes, b.turnos, b.nScr], [{ n: 0, sem: 0, dias: 0, pend: 0 }, [], 1], 'nem turno a mais, nem dia sem resposta');
  const x = await f.evaluate(d => { const L = gelExports().porDiaGel, r = S.prodlog[d]; const n = addDays(todayISO(), -40); S.prodlog = { ...S.prodlog, [n]: { ...r, date: n } }; memoClear(); const e = GelProd.corte && gelExports().porDiaGel.find(z => z.dia === n); delete S.prodlog[n]; memoClear(); return { antes: L.length, e }; }, DIA);
  assert.deepEqual([x.e.indice, x.e.savingKg, x.e.turnos, x.e.turnosSemPesagem, x.e.scrapKg], [100, 11.232, 0, 0, { T: 0, B: 0, P: 0 }], 'export');
  console.log('ok "Sem scrap neste dia": 100,00 e +11,232 kg, na tela, na base relida e no export, sem contar turno');

  await f.locator('[data-rgnone="_dia"]').click(); t = await tela(); assert.match(t.res, /Índice de uso — falta pesar/); assert.equal(t.bot, 'Sem scrap neste dia');
  await salva(); await recarrega(); b = await base(); assert.deepEqual([b.idx, b.dia, b.sT, b.nScr], [null, null, '', 0]);
  console.log('ok desmarcar volta a "falta pesar", também depois de reler');

  await f.locator('[data-rgnone="_dia"]').click();
  const purga = await f.evaluate(() => { const l = equipList().flatMap(e => e.descs.map(d => ({ e, d }))).find(z => z.d.comp === 'purga' || z.d.cat === 'P'); return l && ['_dia', l.e.id, l.d.id].join('|'); });
  await digita(`[data-rgeq="${purga}"]`, '4,685'); b = await f.evaluate(d => { const r = ui.rgDraft; return { none: !!r.turns._dia.none, sP: r.sP, idx: bomDay(r, d).idx }; }, DIA);
  assert.deepEqual([b.none, b.sP], [false, '4,68']); perto(b.idx, 102.5, 'índice com o peso');   /* 4,68 ÷ 187,2 = 2,5% */
  console.log('ok peso digitado depois desmarca (102,50)');

  await abre(); await f.locator('[data-rgnone="_dia"]').click(); await digita('[data-rg="t"]', ''); await digita('[data-rgturn="T1"][data-k="t"]', '100000'); await digita('[data-rgturn="T2"][data-k="t"]', '100000');
  await f.evaluate(() => { document.activeElement.blur(); rgSyncFromDom(); render(); }); t = await tela();
  assert.equal(t.bot, null, 'com turnos o botão some'); assert.match(t.res, /— falta pesar.*2 de 2 turnos sem pesagem/); assert.match(t.linha, /deixou de valer.*responda em cada turno/i);
  await salva(); await recarrega(); b = await base(); assert.deepEqual([b.dia, b.sT, b.idx, b.pes.sem], [null, '', null, 2]);
  /* base que já traga as duas coisas (cópia restaurada, por exemplo): a resposta do dia também não vale pelos turnos */
  const g = await f.evaluate(d => { const r = { ...S.prodlog[d], turns: { ...S.prodlog[d].turns, _dia: { t: 0, none: true } }, sT: '0', sB: '0', sP: '0' }; const a = bomDay(r, d), y = bomDay({ ...r, turns: { ...r.turns, T1: { t: 100000, none: true } } }, d); return [a.idx, a.pes.sem, y.idx, y.pes.sem]; }, DIA);
  assert.deepEqual(g, [null, 2, 100, 1]);
  /* a Produção passou a publicar turnos nesse dia (antes do corte): a vista não herda a resposta; a base continua como estava */
  const v = await f.evaluate(d => { const own = { date: d, turns: { _dia: { t: 0, x: null, off: false, none: true } }, orders: [{ cat: 'cat-a', t: 200000 }], sT: '0', sB: '0', sP: '0', resp: 'Pessoa Fictícia' }, o0 = GelProd.oee, l0 = S.prodlog;
    const com = T => { S.prodlog = { [d]: own }; GelProd.orig = {}; GelProd.oee = { geradoEm: '2026-11-15T10:00:00', d: { porDia: [], porDiaTurno: T, porDiaCatalogo: (T.length ? T : [{ turno: null }]).map(t => ({ dia: d, turno: t.turno, catalogo: '360060', boa: 200000 / (T.length || 1) })) } }; GelProd.aplicar(); memoClear();
      const b = bomDay(S.prodlog[d], d); document.activeElement.blur(); ui.rgDate = d; ui.rgDraft = null; render(); return { idx: b.idx, sem: b.pes.sem, scr: dbDay(d, {}).hasScr, base: GelProd.base(S.prodlog)[d] === own, dia: document.querySelector('tr.dayrow').innerText.replace(/\s+/g, ' '), bot: !!document.querySelector('[data-rgnone="_dia"]'), exp: GelProd.semVista(() => bomDay(S.prodlog[d], d).idx) }; };
    const r = [com([]), com([1, 2].map(n => ({ dia: d, turno: 'T' + n, boa: 100000, cap: 200000 })))]; GelProd.oee = o0; GelProd.orig = {}; S.prodlog = l0; memoClear(); return r; }, DIA);
  assert.deepEqual([v[0].idx, v[0].exp, v[0].base, v[0].bot], [100, 100, true, false]); assert.match(v[0].dia, /sem scrap de gel neste dia/);
  assert.deepEqual([v[1].idx, v[1].sem, v[1].scr, v[1].exp, v[1].base, v[1].bot], [null, 2, false, null, true, false]); assert.match(v[1].dia, /deixou de valer/);
  console.log('ok com turnos depois, digitados ou da Produção, a resposta do dia não vale por eles e a tela avisa');
  assert.deepEqual(erros, []);
}).catch(e => { console.error(String(e.stack).slice(0, 2500)); process.exit(1); });
