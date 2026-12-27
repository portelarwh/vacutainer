// GEL-SEM-PESO (27/12/2026), achados do caçador: o que conta como resposta sobre o scrap e o que as telas mostram com resposta pela metade.
// Contas à mão: 100.000 tubos do 360060 = 93,6 kg = meta; BOM 99,216 kg; ganho sem scrap 5,616 kg. Só dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), DIA = '2026-10-10', falhas = [];
const perto = (v, e, t) => assert.ok(v != null && Math.abs(v - e) < 1e-6, `${t}: esperado ${e}, veio ${v}`);
const caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + '\n   ' + String(e.message).slice(0, 600)); } };
abrir('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  const pronto = () => f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy && !FS.pending.length, null, { timeout: 30000 }); await pronto();
  await f.evaluate(() => { GelProd.ler = () => Promise.resolve(); GelProd.lidoEm = Date.now() + 1e9; window.__corte = GelProd.corte; window.__base = S.prodlog;
    window.__NADA = { none: true, pesagens: [] }; window.__txt = h => { const d = document.createElement('div'); d.innerHTML = h; document.body.append(d); const t = d.innerText.replace(/\s+/g, ' '); d.remove(); return t; };
    window.__poe = dias => { const T = [], C = []; for (const [d, X] of Object.entries(dias)) X.forEach(([cat, gel], i) => { const cs = [].concat(cat); T.push({ dia: d, turno: 'T' + (i + 1), boa: 100000, cap: 200000, ...(gel ? { gel } : {}) }); cs.forEach(c => C.push({ dia: d, turno: 'T' + (i + 1), catalogo: c, boa: 100000 / cs.length })); });
      GelProd.corte = () => '2026-01-01'; S.prodlog = {}; GelProd.orig = {}; GelProd.oee = { geradoEm: 'x', d: { porDia: [], porDiaTurno: T, porDiaCatalogo: C } }; GelProd.aplicar(); memoClear(); };
    window.__sem = () => { GelProd.corte = window.__corte; GelProd.oee = null; GelProd.orig = {}; S.prodlog = window.__base; memoClear(); }; });

  await caso('A calculadora: média e projeção só dos dias respondidos; sem resposta, "—"', async () => {
    const r = await f.evaluate(() => { const A = '360060', d = n => '2026-11-' + String(n).padStart(2, '0'); __poe({ [d(9)]: [[A]], [d(10)]: [[A, __NADA]], [d(11)]: [[A]], [d(12)]: [[A, __NADA]], [d(13)]: [[A]] });
      calcState(); const c = ui.calc; c.pjBy = {}; c.pjBy[c.fy] = { 'cat-a': { src: 'ano', a: '36.500.000', m: Array(12).fill('') } }; c.hz = { from: d(9), n: '5', u: 'dia', esc: 'dia', base: 'plan' };
      const R = hzCalc(c), g = k => R.days.find(x => x.k === k).P.ganho, M = calcMonthData(c).find(x => x.ym === '2026-11'), o = { hz: __txt(calcHzOut(c)), alvo: pct(11.232 / (g(d(10)) + g(d(12)))), dif: sgn(11.232 - g(d(10)) - g(d(12))), mes: __txt(calcMonthRep(c)), ating: pct(M.real.ganho / M.pToDate.ganho) };
      __poe({ [d(9)]: [[A]], [d(10)]: [[A]] }); c.hz.n = '2'; o.vazio = __txt(calcHzOut(c)); o.vazioTxt = hzText(c); o.vazioMes = __txt(calcMonthRep(c)); __sem(); return o; });
    assert.match(r.hz, /Média por dia \+5,62 kg/); assert.ok(r.hz.includes('Contra a projeção do FY ' + r.alvo), 'contra ' + r.alvo + ': ' + r.hz.slice(0, 420)); assert.match(r.hz, /3 dias sem pesagem/); assert.ok(r.hz.includes(r.dif), 'diferença ' + r.dif);
    assert.ok(r.mes.includes(r.ating + ' 3 dias sem pesagem'), r.ating); assert.match(r.vazio, /Ganho sobre a BOM —.*Média por dia —.*Contra a projeção do FY —/); for (const t of [r.vazio, r.vazioTxt, r.vazioMes]) assert.doesNotMatch(t, /\+0,00/); });

  await caso('B dia só com o total: resposta de um turno não vale pelo dia', async () => {
    const r = await f.evaluate(d => { const ats = shiftAt(d).turns.map(t => t.n), L = equipList()[0], y = { e: L.id, d: L.descs[0].id, cat: 'cat-a', kg: 2 }, i = (turns, x) => { const b = bomDay({ date: d, turns, orders: [{ cat: 'cat-a', t: 200000 }], sT: '0', sB: '0', sP: '0', ...x }, d); return [b.idx, b.saving, b.pes.dias]; }, n = q => Object.fromEntries(q.map(t => [t, { t: 0, none: true }]));
      return { ats, um: i(n(ats.slice(0, 1))), peso: i({ T1: { t: 0, eq: [y] } }, { sT: '', sB: '', sP: '' }), todos: i(n(ats)), dia: i({ _dia: { t: 0, none: true } }) }; }, DIA);
    assert.ok(r.ats.length > 1); assert.deepEqual(r.um, [null, null, 1]); assert.deepEqual(r.peso, [null, null, 1]); perto(r.todos[0], 100, 'todos os turnos'); perto(r.dia[0], 100, 'dia'); });

  const abre = () => f.evaluate(d => { document.activeElement.blur(); ui.tab = 'prod'; ui.rgDate = d; ui.rgDraft = null; ui.rgScrapOpen = { _dia: true, T1: true, T2: true }; render(); }, DIA);
  const dig = (s, v) => f.locator(s).first().fill(v), res = () => f.evaluate(() => document.querySelector('#rgResult').innerText.replace(/\s+/g, ' ').replace(/^.*(?=Índice de uso)/, '').slice(0, 420));
  const limpa = () => f.evaluate(d => { delete S.prodlog[d]; memoClear(); }, DIA), salva = async () => { await f.evaluate(() => { ui.rgOverOk = null; return rgSave(); }); await pronto(); await f.evaluate(async d => { for (let i = 0; i < 200; i++) { const c = await fsReadBase(null); if (JSON.stringify(c.data.prodlog[d]) === JSON.stringify(S.prodlog[d])) { loadData(c.data); return; } await new Promise(r => setTimeout(r, 50)); } throw new Error('não chegou ao arquivo'); }, DIA); await abre(); };

  await caso('B na tela: pede a resposta do dia ou de todos os turnos', async () => { await limpa(); await abre(); await dig('[data-rg="t"]', '200000'); await f.locator('[data-rg="cat"]').first().selectOption('cat-a'); await f.locator('[data-rgnone="T1"]').click();
    let t = await res(); assert.match(t, /— falta pesar.*"Sem scrap neste dia" ou a resposta de todos os turnos.*T2/); await f.locator('[data-rgnone="_dia"]').click(); t = await res(); assert.match(t, /Índice de uso 100,00/); });

  await caso('C "0" na balança é "sem scrap", igual antes e depois de salvar e com os turnos da Produção', async () => {
    await limpa(); await abre(); await dig('[data-rgturn="T1"][data-k="t"]', '100000'); await dig('[data-rgturn="T2"][data-k="t"]', '100000'); await f.locator('[data-rg="cat"]').first().selectOption('cat-a');
    const q = n => `[data-rgeq^="${n}|"]`; await dig(q('T1'), '0'); assert.match(await res(), /Índice de uso 100,00.*1 de 2 turnos sem pesagem/);
    await dig(q('T1'), ''); assert.match(await res(), /— falta pesar/); await dig(q('T1'), '0'); await dig(q('T1'), '0,5'); assert.equal(await f.evaluate(() => !!ui.rgDraft.turns.T1.none), false); await dig(q('T1'), '0'); await dig(q('T2'), '0'); assert.match(await res(), /Índice de uso 100,00/);
    await salva(); assert.match(await res(), /Índice de uso 100,00/);
    const r = await f.evaluate(d => { const reg = JSON.parse(JSON.stringify(S.prodlog[d])), o = { t1: reg.turns.T1.none, chaves: Object.keys(reg.turns.T1).sort() }; S.prodlog = { [d]: reg }; GelProd.orig = {}; GelProd.oee = { geradoEm: 'x', d: { porDia: [], porDiaTurno: [1, 2].map(n => ({ dia: d, turno: 'T' + n, boa: 100000, cap: 200000 })), porDiaCatalogo: [1, 2].map(n => ({ dia: d, turno: 'T' + n, catalogo: '360060', boa: 100000 })) } }; GelProd.aplicar(); memoClear(); o.vista = bomDay(S.prodlog[d], d).idx; __sem();
      __poe({ [d]: [['360060', { pesagens: [] }]] }); const b = bomDay(S.prodlog[d], d); o.semResp = [b.idx, b.pes.sem]; __sem(); loadData; return o; }, DIA);
    assert.equal(r.t1, true); assert.ok(r.chaves.every(k => ['eq', 'none', 'off', 'scat', 't', 'x'].includes(k)), 'nenhum campo novo: ' + r.chaves); perto(r.vista, 100, 'com os turnos da Produção'); assert.deepEqual(r.semResp, [null, 1], 'pesagens vazias sem "sem scrap" não são resposta');
    await limpa(); await abre(); await dig('[data-rgturn="T1"][data-k="t"]', '100000'); await f.locator('[data-rg="cat"]').first().selectOption('cat-a'); await dig(q('T1'), '0'); await f.locator('[data-rgnone="T1"]').click(); assert.match(await res(), /— falta pesar/); assert.equal(await f.locator(q('T1')).first().inputValue(), ''); });

  await caso('D dois catálogos e "sem scrap" só num: turno sem resposta', async () => {
    const r = await f.evaluate(() => { const A = '360060', B = '360061', d = '2026-11-09', i = g => { __poe({ [d]: [[[A, B], g]] }); const b = bomDay(S.prodlog[d], d); return [b.idx, b.pes.sem]; }; const o = { f: i({ none: false, noneCats: [A], pesagens: [] }), t: i({ none: true, noneCats: [A], pesagens: [] }), ab: i({ none: true, noneCats: [A, B], pesagens: [] }), tudo: i(__NADA), so: (__poe({ [d]: [[A, { none: true, noneCats: [A], pesagens: [] }]] }), bomDay(S.prodlog[d], d).pes.sem), campos: JSON.stringify(S.prodlog[d]).includes('noneCats') }; __sem(); return o; });
    assert.deepEqual([r.f, r.t], [[null, 1], [null, 1]]); assert.deepEqual([r.ab[1], r.tudo[1], r.so, r.campos], [0, 0, 0, false]); assert.ok(r.ab[0] != null && r.tudo[0] != null); });

  await caso('E dia respondido e T1 digitado depois: a linha do dia muda na hora, com o aviso', async () => {
    await limpa(); await abre(); await dig('[data-rg="t"]', '200000'); await f.locator('[data-rg="cat"]').first().selectOption('cat-a'); await f.locator('[data-rgnone="_dia"]').click(); await dig('[data-rg="t"]', '');
    await f.locator('[data-rgturn="T1"][data-k="t"]').click(); await p.keyboard.type('100000');
    const t = await f.evaluate(() => { const l = document.querySelector('tr.dayrow'); return { txt: l.innerText.replace(/\s+/g, ' '), bot: !!l.querySelector('[data-rgnone]'), foco: document.activeElement.dataset.rgturn, v: document.activeElement.value }; });
    assert.match(t.txt, /deixou de valer/); assert.doesNotMatch(t.txt, /sem scrap neste dia(?!")/); assert.equal(t.bot, false); assert.deepEqual([t.foco, t.v.replace(/\D/g, '')], ['T1', '100000'], 'quem digita não perde o campo');
    await dig('[data-rgturn="T1"][data-k="t"]', ''); await dig('[data-rg="t"]', '200000'); const v = await f.evaluate(() => { const l = document.querySelector('tr.dayrow'); return [/deixou de valer/.test(l.innerText), (l.querySelector('[data-rgnone]') || {}).textContent]; }); assert.deepEqual(v, [false, 'Sem scrap neste dia'], 'de volta ao total, o botão volta e o aviso sai'); });

  await caso('F cascata usa o mesmo scrap do dia, sem resíduo de arredondamento', async () => {
    const r = await f.evaluate(d => { let ruim = 0, ex = null; for (let i = 1; i <= 400; i++) { const v = (i * 7 + 5) / 1000; S.prodlog = { [d]: { date: d, turns: {}, orders: [{ cat: 'cat-a', t: 61000 + i * 37 }], sT: String(v).replace('.', ','), sB: '', sP: '', resp: 'X' } }; memoClear(); const s = gelData(d, d).T.cas.scr; if (s !== v) { ruim++; ex = ex || [v, s]; } } __sem(); return { ruim, ex }; }, DIA);
    assert.deepEqual(r, { ruim: 0, ex: null }); });

  await caso('G scrap do dia com filtro de turno: "—" e o motivo na tela', async () => {
    const r = await f.evaluate(() => { const d = '2026-10-20'; S.prodlog = { [d]: { date: d, turns: { T1: { t: 100000 }, T2: { t: 100000 } }, orders: [{ cat: 'cat-a', t: 200000 }], sT: '4,68', sB: '', sP: '', resp: 'P' } }; memoClear(); document.activeElement.blur(); const o = {}; for (const [n, fl] of [['t1', { turn: 'T1' }], ['tudo', {}]]) { Object.assign(dbState(), { pre: 'custom', from: d, to: d, grp: 'dia', meas: 'gel', f: fl }); ui.tab = 'painel'; memoClear(); render(); if (n === 't1') o.sit = document.querySelector('#panel .vk-main').textContent; o[n] = [...document.querySelectorAll('#panel .dbk')].map(k => k.textContent.replace(/\s+/g, ' ')).find(t => /índice de uso/i.test(t)); } dbState().f = {}; __sem(); return o; });
    assert.match(r.t1, /—\s*scrap lançado para o dia, sem turno/); assert.doesNotMatch(r.t1 + r.sit, /falta pesar/i); assert.match(r.tudo, /102,50/); assert.doesNotMatch(r.tudo, /sem turno/); });

  await caso('H gráficos do relatório: 11 px no mínimo e saving negativo dentro do gráfico', async () => {
    for (const w of [1366, 1920]) { await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(400);
      const r = await f.evaluate(() => { const P = { pesagens: [{ e: 'EQ03', d: 'L-0009', cat: '360060', kg: 60, nb: 0, mots: [] }] }, D = {}; for (let i = 0; i < 25; i++) D[addDays('2026-11-14', -i)] = [['360060', P]]; __poe(D); ui.gelRep = { pre: 'custom', from: '2026-10-21', to: '2026-11-14', mode: 'det', meas: 'gel' }; openGelReport();
        const o = [...document.querySelectorAll('#ov svg')].filter(s => s.querySelector('text') && s.getClientRects().length).map(s => { const k = s.getScreenCTM().a, c = s.getBoundingClientRect(); return { min: Math.min(...[...s.querySelectorAll('text')].map(t => parseFloat(getComputedStyle(t).fontSize) * k)), fora: [...s.querySelectorAll('text,circle')].filter(x => { const r = x.getBoundingClientRect(); return r.left < c.left - 1 || r.right > c.right + 1 || r.top < c.top - 1 || r.bottom > c.bottom + 1; }).map(x => x.textContent.slice(0, 40)) }; }); closeModal(); __sem(); return o; });
      assert.ok(r.length >= 3); for (const x of r) { assert.ok(x.min >= 10.95, w + ' px: letra de ' + x.min); assert.deepEqual(x.fora, [], w + ' px: fora do gráfico'); } } });
  assert.deepEqual(erros, []); if (falhas.length) throw new Error(falhas.length + ' caso(s) com falha');
}).catch(e => { console.error(String(e.message).slice(0, 1500)); process.exit(1); });
