// N-CONF (26/12/2026) · a confiabilidade do OEE considera a perda explicada, com o veredito que o Lançamento já dá (Qualidade do apontamento).
// Resultados escritos à mão, lidos nos dois cartões da Visão geral ("Confiabilidade do OEE" e "Confiabilidade do apontamento"), no modo normal (pasta), dados fictícios.
// Dia de 1.000 min líquidos (06:00 às 22:40) a 1.200 peças/h = 20 por minuto: perda de 200 min = 16.000 boas em 20.000. Cobertura = minutos de parada ÷ perda.
// Mínimo 80%, crítico abaixo de 50% ou abaixo de 80% com divergência acima de 3%. No modo 1 a divergência é zero; no modo 2 (padrão) passa de 3% quando a perda não explicada é menor que a premissa.
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = [];
require.cache[genPath].exports = async h => { const r = await gen(h), c = r.bases.cad;
  c.catalogos.find(x => x.codigo === '360060').vigencias.forEach(v => { v.pphNominal = 1200; });
  c.metasOee.filter(m => m.familia === 'SST').forEach(m => m.vigencias.forEach(v => { v.pph = 1200; v.oeeMetaPct = 80; })); return r; };
const abrir = require('./pasta-ficticia.cjs');
const conf = (nome, obtido, esperado) => { try { assert.deepEqual(obtido, esperado); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(obtido) + ' · esperado ' + JSON.stringify(esperado)); } };
const COR = { Alta: 'k-ok', 'Média': 'k-warn', Baixa: 'k-crit', 'Sem dados': '' }, OK = 'dados completos e conferidos';
const D1 = '2026-11-10', D2 = '2026-11-11', HOJE = '2026-11-15';
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  await f.evaluate(() => {
    const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length > 1), fme = db().downtimeCodes.find(c => c.code === 'FME').id; let n = 0;
    /* turnos: [início min, fim min, perda min (null = em branco), parada min, extras {scrap, aberto, buraco = penúltima hora em branco}] */
    window.dia = (date, turnos) => { const id = 'cf' + (++n), evs = [], d = Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'fechado', scrapMode: 'shift', scrapDay: null });
      d.shifts = turnos.map(([a, b, perda, parada, o = {}], k) => { const L = []; let boas = perda == null ? 0 : (b - a - perda) * 20;
        for (let m = a, i = 0; m < b; m += 60, i++) { const fim = Math.min(m + 60, b), g = Math.min(boas, (fim - m) * 20); boas -= g; L.push({ id: id + 's' + k + 'i' + i, start: m, end: fim, catalogId: null, good: perda == null ? null : g, note: '' }); }
        if (o.buraco) L[L.length - 2].good = null;
        if (parada) evs.push({ id: id + 'e' + k, codeId: fme, start: a, end: a + parada, note: 'fictícia' });
        return { ...structuredClone(modelo.shifts[k]), id: id + 's' + k, status: o.aberto ? 'aberto' : 'fechado', snap: { ...modelo.shifts[k].snap, start: U.hhmm(a), end: U.hhmm(b) }, scrap: perda == null ? null : o.scrap || 0, sqdcp: undefined, intervals: L }; });
      d.events = evs; return d; };
    window.inteiro = (date, perda, parada, o) => dia(date, [[360, 1360, perda, parada, o]]);
    /* dia importado (resumo por turno, sem horas). turnos: [perda min, parada min no turno sem horário, outro catálogo?]; semTurno = minutos de parada sem turno (desconto: código que desconta do planejado) */
    window.importado = (date, turnos, semTurno = 0, desconto) => { const id = 'cf' + (++n), c = db().catalogs.find(x => x.code === '360060'), o = db().catalogs.find(x => x.code !== '360060'), ev = (k, m, x) => ({ id: id + 'e' + k, codeId: fme, start: null, end: null, minutes: m, intervalId: null, note: 'fictícia', ...x });
      const d = Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'fechado', origin: 'importação', scrapMode: 'shift', scrapDay: null, events: [] });
      d.shifts = turnos.map(([perda, parada, outro], k) => { const x = outro ? o : c; if (parada) d.events.push(ev(k, parada, { productionShiftId: id + 's' + k, dayLevel: false }));
        return { ...structuredClone(modelo.shifts[k]), id: id + 's' + k, status: 'fechado', scrap: null, sqdcp: undefined, intervals: [], summary: { segments: [{ catalogId: x.id, familyId: x.familyId, grossMin: 1000, deductMin: 0, good: (1000 - perda) * 20, pph: 1200, oee: 0.8, scrap: 0 }] } }; });
      if (semTurno) d.events.push(ev('d', semTurno, { productionShiftId: null, dayLevel: true, ...(desconto ? { codeId: db().downtimeCodes.find(c => c.code === 'RTB').id } : {}) })); return d; };
    /* modo Dia: a produção é do dia; as horas ficam em branco */
    window.porDia = (date, boas, parada) => { const d = inteiro(date, null, parada); return Object.assign(d, { modoLanc: 'dia', scrapMode: 'day', scrapDay: 0, lancDia: { good: boas, catalogId: db().catalogs.find(c => c.code === '360060').id } }); };
    /* abre a Visão geral e lê os dois cartões; q: {modo, de, ate, turno, min} */
    window.ler = async (dias, q = {}) => { const d = db(), t = x => String(x || '').replace(/\s+/g, ' ').trim(); d.productionDays = dias; d.server = null; Object.assign(d.settings, { perfMode: q.modo || 1, speedLossPremise: 0.05, coverageMin: q.min || 0.8, divergenceMax: 0.03 }); Engine.bumpConfig();
      Object.assign(App.filters, { from: q.de || '2026-11-01', to: q.ate || '2026-11-15', shiftId: q.turno ? d.shifts.find(s => s.code === q.turno).id : '', catalogId: q.cat ? d.catalogs.find(c => q.cat === 'dia' ? c.code === '360060' : c.code !== '360060').id : '', machineId: '', status: '' }); App.prefs.kcOff = []; App.prefs.panel = { ...(App.prefs.panel || {}), view: 'padrao' };
      go('overview'); renderNow(); await new Promise(r => setTimeout(r, 60));
      const k = [...document.querySelectorAll('#main .kpi')].find(x => /^Confiabilidade do OEE/.test(t(x.querySelector('.l').textContent))), c = document.querySelector('#main [data-vgl-rel]'), r = Engine.periodResult(d, filteredDays(), { shiftId: App.filters.shiftId, catalogId: App.filters.catalogId }), e = document.createElement('div'); e.innerHTML = qaPanel(r);
      return { nivel: [t(k.querySelector('.v').textContent), t(c.querySelector('.v').textContent)], txt: [t(k.querySelector('.s:last-of-type').textContent), t(c.querySelector('.s').textContent).replace(/ · ver pendências$/, '')],
        cor: (/k-(ok|warn|crit)/.exec(k.className) || [''])[0], lanc: t(e.querySelector('header .pill').textContent), div: r.cascade.divPct == null ? null : Math.round(r.cascade.divPct * 1e4) / 100 }; };
  });
  const caso = async (nome, monta, q, nivel, txt, lanc) => {
    const r = await f.evaluate(async ({ monta, q }) => ler((0, eval)('(' + monta + ')')(), q), { monta: String(monta), q });
    conf(nome + ': ' + nivel + ' nos dois cartões', r.nivel, [nivel, nivel]); conf(nome + ' · cor', r.cor, COR[nivel]); if (txt != null) conf(nome + ' · motivo', r.txt, [txt, txt]); if (lanc) conf(nome + ' · Qualidade do apontamento', r.lanc, lanc); return r;
  };
  const T = (pc, crit, min = '80,00') => `${pc}% da perda explicada${crit ? ', nível crítico' : ''} (mínimo ${min}%)`;

  /* ---------- gabarito do desenho: perda, explicada, [modo 1], [modo 2 padrão] ---------- */
  const G = [
    [200, 20, ['Baixa', T('10,00', 1), 'crítico'], ['Baixa', T('10,00', 1), 'crítico']],
    [200, 98, ['Baixa', T('49,00', 1), 'crítico'], ['Baixa', T('49,00', 1), 'crítico']],
    [200, 100, ['Média', T('50,00'), 'atenção'], ['Baixa', T('50,00', 1), 'crítico']],
    [200, 158, ['Média', T('79,00'), 'atenção'], ['Baixa', T('79,00', 1), 'crítico']],
    [200, 160, ['Alta', OK, 'adequado'], ['Alta', OK, 'atenção']],   /* modo 2: divergência sozinha não rebaixa */
    [200, 230, ['Alta', OK], ['Alta', OK]],
    [0, 0, ['Alta', OK, 'adequado'], ['Alta', OK, 'adequado']],
    [0.5, 0, ['Alta', OK, 'adequado'], ['Alta', OK, 'adequado']],
    [10, 0, ['Baixa', T('0,00', 1), 'crítico'], ['Baixa', T('0,00', 1), 'crítico']]
  ];
  for (const [perda, exp, m1, m2] of G) for (const [modo, m] of [[1, m1], [2, m2]]) await caso(`perda ${perda}, explicada ${exp}, modo ${modo}`, `() => [inteiro('${D1}', ${perda}, ${exp})]`, { modo }, ...m);

  /* ---------- período e dia único: vale o período; com um dia, coincide com o Lançamento ---------- */
  const AB = `() => [inteiro('${D1}', 200, 20), inteiro('${D2}', 200, 200)]`;
  await caso('período A 10% + B 100% = 55%', AB, {}, 'Média', T('55,00'), 'atenção'); await caso('o mesmo período no modo 2', AB, { modo: 2 }, 'Baixa', T('55,00', 1), 'crítico');
  await caso('só o dia A do período', AB, { de: D1, ate: D1 }, 'Baixa', T('10,00', 1), 'crítico'); await caso('só o dia B do período', AB, { de: D2, ate: D2 }, 'Alta', OK, 'adequado');
  for (const modo of [1, 2]) await caso(`A 10% + 4 dias a 100% = 82%, modo ${modo}`, `() => [inteiro('${D1}', 200, 20), ...[1, 2, 3, 4].map(k => inteiro('2026-11-0' + k, 200, 200))]`, { modo }, 'Alta', OK);

  /* ---------- filtro de turno: T1 100/10, T2 100/100; o dia inteiro dá 110/200 ---------- */
  const TT = `() => [dia('${D1}', [[360, 860, 100, 10], [860, 1360, 100, 100]])]`;
  await caso('dois turnos, sem filtro: 55%', TT, {}, 'Média', T('55,00'), 'atenção'); await caso('filtro T1: 10%', TT, { turno: 'T1' }, 'Baixa', T('10,00', 1), 'crítico'); await caso('filtro T2: 100%', TT, { turno: 'T2' }, 'Alta', OK, 'adequado');

  /* ---------- sem dados: nenhum dia lançado e nenhuma pendência ---------- */
  await caso('hoje criado e em branco', `() => [inteiro('${HOJE}', null, 0)]`, {}, 'Sem dados', 'nenhuma produção lançada', 'sem dados suficientes');
  await caso('hoje: T2 em branco com filtro T2', `() => [dia('${HOJE}', [[360, 860, 100, 100], [860, 1360, null, 0]])]`, { turno: 'T2' }, 'Sem dados', 'nenhuma produção lançada', 'sem dados suficientes');
  await caso('catálogo que não rodou no período', `() => [inteiro('${D1}', 200, 200)]`, { cat: 1 }, 'Sem dados', 'sem dados suficientes', 'sem dados suficientes');
  await caso('dia passado em branco continua Baixa', `() => [inteiro('${D1}', null, 0)]`, {}, 'Baixa', '16 hora(s) sem produção');   /* meta do dia 16.000, arredondada para 1.000 por hora: as 16 horas cheias têm meta e os 40 min finais ficam sem */

  /* ---------- combinações: as regras antigas continuam ---------- */
  await caso('100% explicada + 1 hora em branco', `() => [inteiro('${D1}', 200, 200, { buraco: 1 })]`, {}, 'Baixa', '1 hora(s) sem produção', 'adequado');
  await caso('79% + turno aberto: Média com os dois motivos', `() => [inteiro('${D1}', 200, 158, { aberto: 1 })]`, {}, 'Média', T('79,00') + ' · 1 turno(s) não fechado(s)');
  await caso('100% + turno aberto', `() => [inteiro('${D1}', 200, 200, { aberto: 1 })]`, {}, 'Média', '1 turno(s) não fechado(s)');
  await caso('10% + turno aberto: Baixa', `() => [inteiro('${D1}', 200, 20, { aberto: 1 })]`, {}, 'Baixa', T('10,00', 1) + ' · 1 turno(s) não fechado(s)');

  /* ---------- parada que o filtro não alcança: vale o melhor caso, a perda explicada do recorte mais os minutos de fora (devoluções do caçador e da coordenação) ---------- */
  const E = (n, x, y, crit, min) => `${n} min de parada fora do filtro; perda explicada entre ${x}% e ${y}%${crit == null ? '' : `${crit ? ', nível crítico' : ''} (mínimo ${min || '80,00'}%)`}`, FORA = E(200, '0,00', '100,00'), IT = `() => [importado('${D1}', [[200, 200]])]`, ID = `() => [importado('${D1}', [[200, 0]], 200)]`;
  await caso('importado, parada no turno sem horário, sem filtro', IT, {}, 'Alta', OK, 'adequado'); await caso('o mesmo, filtro T1 (a parada entra)', IT, { turno: 'T1' }, 'Alta', OK, 'adequado');
  await caso('o mesmo, filtro do catálogo do dia', IT, { cat: 'dia' }, 'Alta', FORA); await caso('o mesmo, T1 e catálogo', IT, { turno: 'T1', cat: 'dia' }, 'Alta', FORA);
  await caso('importado, parada sem turno, sem filtro', ID, {}, 'Alta', OK, 'adequado'); await caso('o mesmo, filtro T1', ID, { turno: 'T1' }, 'Alta', FORA); await caso('o mesmo, filtro do catálogo', ID, { cat: 'dia' }, 'Alta', FORA);
  await caso('importado sem parada nenhuma, filtro do catálogo: continua Baixa', `() => [importado('${D1}', [[200, 0]])]`, { cat: 'dia' }, 'Baixa', T('0,00', 1));
  await caso('a parada é do T2, de outro catálogo: não impede julgar o T1', `() => [importado('${D1}', [[200, 0], [200, 200, true]])]`, { cat: 'dia' }, 'Baixa', T('0,00', 1));
  await caso('parada sem turno num dia de outro catálogo: não impede', `() => [importado('${D1}', [[200, 0]]), importado('${D2}', [[200, 0, true]], 200)]`, { cat: 'dia' }, 'Baixa', T('0,00', 1));

  const X = (exp, fora, desc) => `() => [importado('${D1}', [[200, ${exp}]], ${fora}, ${!!desc})]`, T1 = { turno: 'T1' }, M2 = { turno: 'T1', modo: 2 };
  for (const q of [T1, M2]) { const m = ' · modo ' + (q.modo || 1);
    await caso('recorte 0, fora 200' + m, X(0, 200), q, 'Alta', FORA); await caso('recorte 20, fora 1: continua Baixa' + m, X(20, 1), q, 'Baixa', E(1, '10,00', '10,50', 1));
    await caso('recorte 100, fora 20: melhor caso 60%' + m, X(100, 20), q, q.modo ? 'Baixa' : 'Média', E(20, '50,00', '60,00', q.modo ? 1 : 0)); await caso('recorte 160, fora 40: sem aviso' + m, X(160, 40), q, 'Alta', OK);
    await caso('recorte 100, fora 60: melhor caso 80% exato' + m, X(100, 60), q, 'Alta', E(60, '50,00', '80,00')); await caso('recorte 20, nada fora' + m, X(20, 0), q, 'Baixa', T('10,00', 1)); }
  await caso('recorte 20 pelo catálogo, fora 1', `() => [importado('${D1}', [[200, 0]], 1), inteiro('${D2}', 200, 40)]`, { cat: 'dia' }, 'Baixa', E(1, '10,00', '10,25', 1));
  await caso('fora 180 que desconta do planejado: perda cai a 20, toda explicada', X(20, 180, 1), T1, 'Alta', E(180, '10,00', '100,00')); await caso('fora 200 que desconta: não sobra perda', X(0, 200, 1), T1, 'Alta', '200 min de parada fora do filtro; perda explicada a partir de 0,00%');
  await caso('o arredondamento não esconde o recorte abaixo do mínimo', X(160, 10), { turno: 'T1', min: 0.80004 }, 'Alta', E(10, '80,000', '85,000')); await caso('nem o melhor caso abaixo do mínimo', X(158, 2), { turno: 'T1', min: 0.80004 }, 'Média', E(2, '79,000', '80,000', 0, '80,004'));

  /* ---------- modo Dia: a hora em branco não é pendência quando a produção do dia foi lançada ---------- */
  await caso('modo Dia 100% explicado', `() => [porDia('${D1}', 16000, 200)]`, {}, 'Alta', OK, 'adequado'); await caso('modo Dia 10% explicado', `() => [porDia('${D1}', 16000, 20)]`, {}, 'Baixa', T('10,00', 1), 'crítico');
  await caso('modo Dia com zero digitado e dia todo parado', `() => [porDia('${D1}', 0, 1000)]`, {}, 'Alta', OK, 'adequado');
  await caso('modo Dia sem produção continua como antes', `() => [porDia('${D1}', null, 0)]`, {}, 'Baixa', '16 hora(s) sem produção');
  await caso('modo Dia + Hora a hora com 1 hora em branco', `() => [porDia('${D1}', 16000, 200), inteiro('${D2}', 200, 200, { buraco: 1 })]`, {}, 'Baixa', '1 hora(s) sem produção', 'adequado');

  /* ---------- o arredondamento não esconde o motivo: 1.999 ÷ 2.500 = 79,96%; 160 ÷ 200 com mínimo de 80,004% e de 80,0001% ---------- */
  const R = `() => [400, 400, 400, 400, 399].map((e, k) => inteiro('2026-11-0' + (k + 1), 500, e))`, U4 = `() => [inteiro('${D1}', 200, 160)]`;
  await caso('79,96% com 2 casas', R, {}, 'Média', T('79,96'), 'atenção');
  await caso('80% com mínimo de 80,004%', U4, { min: 0.80004 }, 'Média', T('80,000', 0, '80,004'), 'atenção'); await caso('80% com mínimo de 80,0001%', U4, { min: 0.800001 }, 'Média', 'menos de ' + T('80,000', 0, '80,000'), 'atenção');
  for (const [casas, p10, m] of [[1, '10,0', '80,0'], [0, '10', '80']]) {   /* Administração › Parâmetros: casas do percentual */
    await f.evaluate(c => { window.pct0 = window.pct0 || U.pct; U.pct = (v, d) => pct0(v, d == null ? c : d); }, casas);
    await caso(`79,96% com ${casas} casa(s) não vira 80%`, R, {}, 'Média', T('79,96')); await caso(`10% com ${casas} casa(s)`, `() => [inteiro('${D1}', 200, 20)]`, {}, 'Baixa', T(p10, 1, m)); }
  await f.evaluate(() => { U.pct = pct0; });

  /* ---------- a ajuda diz a regra ---------- */
  await f.evaluate(() => document.querySelector('#main [data-help="oeeReliab"]').click()); await p.waitForTimeout(200);
  conf('ajuda do cartão cita a perda explicada e o mínimo', await f.evaluate(() => { const t = document.querySelector('.ipop').innerText; return /Baixa:[^.]*perda explicada em nível crítico\./.test(t) && /Média:[^.]*perda explicada abaixo do mínimo\./.test(t); }), true);
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok confiabilidade-perda');
}).catch(e => { console.error(e); process.exit(1); });
