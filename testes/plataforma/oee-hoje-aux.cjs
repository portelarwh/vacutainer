// Montagem comum dos testes do N-HOJE (oee-hoje*.cjs): pasta fictícia com 1.000 peças/h e meta 80% no 360060, dias montados à mão e relógio da planta.
const genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath);
require.cache[genPath].exports = async html => { const r = await gen(html), c = r.bases.cad;
  c.catalogos.find(x => x.codigo === '360060').vigencias.forEach(v => { v.pphNominal = 1000; });
  c.metasOee.filter(m => m.familia === 'SST').forEach(m => m.vigencias.forEach(v => { v.pph = 1000; v.oeeMetaPct = 80; })); return r; };
const abrir = require('./pasta-ficticia.cjs');
module.exports = (rota, titulo, fn) => abrir(rota, titulo, async (f, p, erros) => {
  const falhas = [], conf = (n, o, e) => { const ok = JSON.stringify(o) === JSON.stringify(e); console.log((ok ? 'ok    ' : 'FALHA ') + n + (ok ? '' : ' → ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e))); if (!ok) falhas.push(n); };
  await f.evaluate(prepara);
  /* põe o relógio da PLANTA (vacAgora) na data e hora pedidas */
  const alvo = async (data, h, m, parado) => { for (let off = -14; off <= 14; off++) { await p.clock.setFixedTime(new Date(Date.parse(data + 'T00:00:00Z') + (h * 60 + m + off * 60) * 60000)); await new Promise(r => setTimeout(r, 5)); const k = await f.evaluate(() => [U.today(), U.agora().getHours()]); if (k[0] === data && k[1] === h) { if (!parado) await f.evaluate(() => Engine.bumpConfig()); return; } } throw new Error('relógio'); };
  await fn(f, p, { conf, alvo, erros, falhas });
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok N-HOJE');
}).catch(e => { console.error(e); process.exit(1); });
module.exports.num = v => { const m = String(v == null ? '' : v).match(/-?[\d.]+(,\d+)?/); return m ? +m[0].replace(/\./g, '').replace(',', '.') : null; };
function prepara() {
  const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length > 1), cod = Object.fromEntries(['FME', 'RTB'].map(c => [c, db().downtimeCodes.find(x => x.code === c).id])); let n = 0;
  const base = structuredClone(modelo);
  window.dia = (date, turnos, evs = [], ex = {}) => { const id = 'nh' + (++n), d = Object.assign(structuredClone(base), { id, date, _rev: 1, deleted: false, closing: null, status: 'em lançamento', scrapMode: 'shift', scrapDay: null, events: evs.map(([c, a, b, extra], i) => ({ id: id + 'e' + i, codeId: cod[c], start: a == null ? null : a * 60, end: b == null ? null : b * 60, note: 'fictícia', ...extra })) });
    d.shifts = turnos.map(([a, b, g, sc = null, o = {}], k) => { const m = base.shifts[k % base.shifts.length]; return { ...structuredClone(m), id: id + 's' + k, status: 'em lançamento', closing: null, snap: { ...m.snap, start: U.hhmm(a * 60), end: b > 24 ? b + ':00' : U.hhmm(b * 60) }, scrap: sc, scrapCat: undefined, scrapMaq: undefined, gelScrap: undefined, sqdcp: undefined, intervals: Array.from({ length: b - a }, (_, i) => ({ id: id + 's' + k + 'i' + i, start: (a + i) * 60, end: (a + i + 1) * 60, catalogId: null, good: Array.isArray(g) ? (g[i] ?? null) : g, note: '', kind: 'padrão' })), ...o }; }); return Object.assign(d, ex); };
  window.por = L => { db().productionDays = L; Engine.bumpConfig(); App.filters.from = '2026-11-01'; App.filters.to = U.today(); };
  window.pc = v => v == null ? null : Math.round(v * 1e4) / 100;
  window.medL = (L, q) => { const r = Engine.periodResult(db(), L, q || {}), i = Engine.periodResult(db(), L, { ...(q || {}), inteiro: true }), h = r.hoje; return [pc(r.oee), pc(i.oee), h && h.ateMin != null ? U.hhmm(h.ateMin % 1440) : null, h ? h.faltam : null, h ? h.vencidas : null]; };
  window.med = (d, q) => medL([d], q);
  window.tela = async rota => { go(rota); renderNow(); await new Promise(r => setTimeout(r, 90)); return Object.fromEntries([...document.querySelectorAll('.kpi')].map(k => [((k.querySelector('.l') || {}).textContent || '').replace(/i$/, '').trim(), ((k.querySelector('.v') || {}).textContent || '').trim()])); };
}
module.exports.prepara = prepara;
