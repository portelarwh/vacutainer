// GEL-QUADRO-DIA (A11) e GEL-DIA-PRODUCAO (A10), entrega 22: o quadro do gel no dia da Produção usa o critério da Gestão de Gel (só turnos com resposta),
// e o dia lançado pelo total responde "Sem scrap de gel neste dia". O gabarito compara o que a Produção mostra com o que a Gestão de Gel calcula do mesmo export.
// Contas à mão, catálogo 360060: 100.000 tubos = 93,6 kg de gel = meta; BOM 99,216 kg; purga de 4,685 kg menos 5 g da folha = 4,68 kg.
//   Só o T1 pesado: (93,6 + 4,68) ÷ 93,6 = 105,00 e 99,216 − 98,28 = +0,936 kg. Antes a Produção dividia pelo dia inteiro: 102,50 e +6,552 kg.
// Só dados fictícios em memória. MOSTRA=1 imprime os valores medidos.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const falhas = [], caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + '\n   ' + String(e.message).slice(0, 600)); } };
const perto = (v, e, t) => e == null ? assert.equal(v, null, t) : assert.ok(v != null && Math.abs(v - e) < 1e-6, `${t}: esperado ${e}, veio ${v}`);
const A = '360060', NADA = { none: true, eq: [] }, PESO = { none: false, eq: [{ e: 'EQ03', d: 'L-0009', cat: A, kg: 4.685, nb: 0, mots: [] }] }, PEND = { none: false, eq: [{ e: 'EQ03', d: 'LOCAL-QUE-NAO-EXISTE', local: 'Local apagado', cat: A, kg: 2, nb: 0, mots: [] }] };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const p = await (await b.newContext({ timezoneId: 'UTC', viewport: { width: 1366, height: 900 } })).newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-27T15:00:00Z')); await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
    const abre = async (rota, t, fn) => { await p.evaluate(r => { location.hash = '#/' + r; }, rota); const q = p.locator(`iframe[title="${t}"]`); await q.waitFor({ state: 'attached', timeout: 60000 }); const f = await (await q.elementHandle()).contentFrame(); await f.waitForFunction(fn, null, { timeout: 60000 }); return f; };
    const o = await abre('oee', 'Módulo Produção', () => window.vacPagina?.pronto?.() && typeof Engine !== 'undefined' && db() && db().productionDays.length);
    const g = await abre('gel', 'Módulo Gestão de Gel', () => window.vacPagina?.pronto?.() && typeof GelProd !== 'undefined' && GelProd.oee);
    await o.evaluate(() => {
      const molde = JSON.stringify(db().productionDays.find(d => !d.deleted && (d.shifts || []).length > 1)); let n = 0;
      window.__dia = (date, T, mais = {}) => { const d = JSON.parse(molde), k = 'e22' + (++n); Object.assign(d, { id: k, date, status: 'em lançamento', events: [], _rev: k }, mais);
        d.shifts = d.shifts.slice(0, 2); d.shifts.forEach((s, i) => { const t = T[i] || {}; s.id = k + 's' + i; s.status = 'em lançamento'; s.initialCatalogId = t.cat ? db().catalogs.find(c => c.code === t.cat).id : null; if (t.gel) s.gelScrap = t.gel; else delete s.gelScrap;
          s.intervals = s.intervals.slice(0, 5).map((v, j) => ({ ...v, id: k + 'v' + i + j, good: t.q == null ? null : t.q / 5 }));
          if (t.vira) { const v = s.intervals[4]; s.intervals[4] = { ...v, start: 1440, end: 1500 }; } });
        db().productionDays.push(d); return d; };
      window.__mede = d => { const res = Engine.computeDay(db(), d), x = GelDia.calc(d, res), e = document.createElement('div'); e.innerHTML = GelDia.card(d, res); document.body.append(e);
        const r = x && { idx: x.idx, ganho: x.saving, teo: x.teo && x.teo.teo, tubos: x.tubos, meta: x.meta }; const card = e.innerText.replace(/\s+/g, ' '); e.remove(); const L = GelDia.linhas(d, res), ex = Exports.build(db(), '2026-11-27');
        return { ...r, card, texto: GelDia.texto(d, res), linhas: L && Object.fromEntries(L.rows.map(l => [l[0], [l[1], l[2]]])), ex: { porDia: ex.porDia.filter(z => z.dia === d.date), porDiaTurno: ex.porDiaTurno.filter(z => z.dia === d.date), porDiaCatalogo: ex.porDiaCatalogo.filter(z => z.dia === d.date) } }; };
      window.__tira = () => { db().productionDays = db().productionDays.filter(d => !String(d.id).startsWith('e22')); };
    });
    await g.evaluate(() => { GelProd.ler = () => Promise.resolve(); GelProd.lidoEm = Date.now() + 1e9;
      window.__gel = (date, ex) => { for (const k of Object.keys(S.prodlog)) delete S.prodlog[k]; GelProd.orig = {}; GelProd.oee = { geradoEm: '2026-11-27T15:00:00', d: ex }; GelProd.aplicar(); memoClear(); const r = S.prodlog[date], b = r && bomDay(r, date), e = (gelExports().porDiaGel || []).find(x => x.dia === date), T = dbData(date, date, {}, 'dia', 'gel').T;
        ui.tab = 'prod'; ui.rgDate = date; ui.rgDraft = null; render(); const q = s => { const z = document.querySelector(s); return z ? z.innerText.replace(/\s+/g, ' ') : ''; }, a = document.querySelector('tr.dayrow a.btn');
        return r && { idx: b.idx, ganho: b.saving, teo: prodCalc(date, r).teo, tubos: recTubes(r), exp: e && [e.indice, e.savingKg, e.turnos, e.turnosSemPesagem], painel: [T.idx, T.ganho], res: q('#rgResult'), linha: q('tr.dayrow'), link: a && a.getAttribute('href'), turnos: [...document.querySelectorAll('tr.srow:not(.dayrow)')].map(z => z.innerText.replace(/\s+/g, ' ')) }; }; });
    const roda = async (date, T, mais, antes) => { await o.evaluate(() => __tira()); const r = await o.evaluate(([d, T, m, a]) => { if (a) __dia(a, [{}, {}]); return __mede(__dia(d, T, m)); }, [date, T, mais || {}, antes]); r.gel = await g.evaluate(([d, e]) => __gel(d, e), [date, r.ex]); if (process.env.MOSTRA) console.log(JSON.stringify({ T: T.map(t => [t.cat, t.q, t.gel && (t.gel.none ? 'sem scrap' : 'peso')]), modo: mais && mais.modoLanc, producao: [r.idx, r.ganho, r.teo], gel: r.gel && [r.gel.idx, r.gel.ganho, r.gel.teo], export: r.gel && r.gel.exp })); return r; };
    const D = '2026-11-25', t = (q, gel, cat = A) => ({ cat, q, gel });
    const igual = (r, idx, ganho, n) => { perto(r.idx, idx, n + ': índice na Produção'); perto(r.ganho, ganho, n + ': ganho na Produção'); perto(r.gel.idx, idx, n + ': índice no Gel'); perto(r.gel.ganho, ganho, n + ': ganho no Gel'); perto(r.teo, r.gel.teo, n + ': teórico do dia'); };

    await caso('A11 por hora, só o T1 pesado: 105,00 e +0,936 kg nos dois, com "1 de 2 turnos sem pesagem"', async () => { const r = await roda(D, [t(1e5, PESO), t(1e5)]); igual(r, 105, .936, 'T1 pesado');
      assert.match(r.card, /105,00.*meta 100 · BOM 106 · 1 de 2 turnos sem pesagem/i); assert.match(r.texto, /índice 105,00 \(meta 100\); ganho s\/ BOM \+0,936 kg; 1 de 2 turnos sem pesagem/); assert.deepEqual(r.linhas['Índice de uso'], ['105,00', 'meta 100 · 1 de 2 turnos sem pesagem']); assert.deepEqual(r.linhas['Ganho sobre a BOM'], ['+0,936 kg', 'permitido 99,216 kg nos turnos com resposta']); });
    await caso('A11 "sem scrap" em um turno: 100,00 e +5,616 kg', async () => igual(await roda(D, [t(1e5), t(1e5, NADA)]), 100, 5.616, 'T2 sem scrap'));
    await caso('A11 todos respondidos: o número de antes não muda (102,50 e +6,552 kg) e nada é avisado', async () => { const r = await roda(D, [t(1e5, PESO), t(1e5, NADA)]); igual(r, 102.5, 6.552, 'dia completo'); assert.doesNotMatch(r.card + r.texto + JSON.stringify(r.linhas), /sem pesagem|com resposta/); assert.match(r.card, /meta 100 · BOM 106Baixado/); });
    await caso('A11 sem nenhuma resposta: "—", nunca zero', async () => { const r = await roda(D, [t(1e5), t(1e5)]); igual(r, null, null, 'sem peso'); assert.match(r.card, /Índice de uso\s*—\s*falta o scrap pesado dos turnos/i); assert.deepEqual(r.linhas['Ganho sobre a BOM'][0], '—'); });
    await caso('A11 registro vazio (sem peso e sem "sem scrap") não é resposta', async () => igual(await roda(D, [t(1e5, { none: false, eq: [] }), t(1e5)]), null, null, 'registro vazio'));
    await caso('A11 pesagem pendente tira o dia inteiro', async () => { const r = await roda(D, [t(1e5, PESO), t(1e5, PEND)]); igual(r, null, null, 'pendente'); assert.match(r.card, /pesagem pendente em algum turno \(1\): sem índice parcial/); });
    await caso('A11 scrap pesado em turno sem tubos conta no ganho', async () => igual(await roda(D, [t(1e5, NADA), t(null, PESO)]), 105, .936, 'T2 parado'));
    await caso('A11 turno de catálogo sem gel: a resposta dele não responde pelo turno do catálogo com gel', async () => { const r = await roda(D, [t(1e5, PESO), t(1e5, null, '360051')]), s = await roda(D, [t(1e5), t(1e5, NADA, '360051')]); igual(r, 105, .936, 'T1 pesado'); igual(s, null, null, 'T2 sem gel respondido'); });
    await caso('A11 virada do turno: as horas depois de 00:00 contam no dia do turno, como na Gestão de Gel', async () => { const r = await roda(D, [t(1e5, NADA), { ...t(1e5, PESO), vira: true }], {}, '2026-11-26'); igual(r, 102.5, 6.552, 'virada'); assert.equal(r.tubos, r.gel.tubos); const s = await roda(D, [t(1e5), { ...t(1e5, PESO), vira: true }], {}, '2026-11-26'); igual(s, 105, .936, 'virada com T1 sem peso'); });

    const total = (gel, q = 2e5) => ({ modoLanc: 'dia', lancDia: { good: q, catalogId: null, ...(gel ? { gel } : {}) } }), R = { none: true, em: '2026-11-25T20:00:00Z', por: 'Pessoa Fictícia' };
    await o.evaluate(() => { const d0 = window.__dia; window.__dia = (date, T, m) => { const d = d0(date, T, m); if (d.lancDia && !d.lancDia.catalogId) d.lancDia.catalogId = db().catalogs.find(c => c.code === '360060').id; return d; }; });
    await caso('A10 dia pelo total sem resposta: teórico sai, índice e ganho ficam "—" nos dois', async () => { const r = await roda(D, [t(null), t(null)], total()); igual(r, null, null, 'total sem resposta'); assert.ok(r.teo > 187.2); assert.match(r.card, /Índice de uso\s*—\s*falta responder "Sem scrap de gel neste dia"/i); assert.ok(!r.ex.porDiaCatalogo[0].gel, 'export sem resposta: sem o campo'); assert.match(r.gel.res, /falta pesar.*marque "Sem scrap de gel neste dia" na Produção/); assert.match(r.gel.linha, /responde-se na Produção/); });
    await caso('A10 "sem scrap" no dia pelo total: 100,00 e +11,232 kg na Produção, no Gel, no painel e no export do Gel', async () => { const r = await roda(D, [t(null), t(null)], total(R)); igual(r, 100, 11.232, 'total respondido'); assert.deepEqual(r.ex.porDiaCatalogo[0].gel, R); assert.deepEqual(r.gel.exp, [100, 11.232, 0, 0]); perto(r.gel.painel[0], 100, 'painel'); perto(r.gel.painel[1], 11.232, 'painel');
      assert.match(r.gel.linha, /sem scrap.*lançado na Produção/i); assert.match(r.gel.link, /dia=2026-11-25/); assert.doesNotMatch(r.gel.link, /turno=/); assert.deepEqual(r.linhas['Scrap de gel pesado · total'][0], '0,000 kg'); });
    await caso('A10 a resposta do dia só vale no modo Dia e cai com peso guardado em turno', async () => {
      const r = await roda(D, [t(1e5), t(1e5)], { ...total(R), modoLanc: 'hh' }); igual(r, null, null, 'por hora'); assert.ok(r.ex.porDiaCatalogo.every(x => !x.gel));
      const s = await roda(D, [t(1e5, PESO), t(1e5)], total(R)); igual(s, null, null, 'peso guardado'); assert.ok(!s.ex.porDiaCatalogo.find(x => x.lancadoPorDia).gel); });
    await caso('A10 produção do dia em branco ou catálogo sem gel: nada aparece nem é publicado', async () => { const r = await roda(D, [t(null), t(null)], total(R, null)); assert.equal(r.idx ?? null, null); assert.ok(!r.card); assert.equal(r.ex.porDiaCatalogo.length, 0); });
    await caso('A10 antes da data de corte o campo explica onde responder; dia fechado também', async () => { const r = await o.evaluate(t => { if (!GelDia.diaEstado) return null; const e = (d, m) => { const x = __dia(d, [{}, {}], { ...t, ...m }); return GelDia.diaEstado(x).motivo; }; return [e('2026-10-01'), e('2026-11-25', { status: 'fechado' }), e('2026-11-25')]; }, total()); assert.ok(r, 'sem o campo'); assert.match(r[0], /^Antes de .* o scrap de gel é registrado na Gestão de Gel/); assert.match(r[1], /Dia fechado/); assert.equal(r[2], ''); });
    assert.deepEqual(erros, []);
    if (falhas.length) throw new Error(falhas.length + ' caso(s) com falha: ' + falhas.join(' | '));
    console.log('Critério do gel no dia da Produção e resposta do dia pelo total: aprovado');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e.stack || e); process.exit(1); });
