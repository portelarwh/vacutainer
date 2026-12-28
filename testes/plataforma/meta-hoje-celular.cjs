// META-HOJE-CELULAR (28/12/2026) · o pacote do dia leva ao celular a meta do turno que ainda não lançou nada, a mesma do Hora a hora da Produção nesse dia e turno.
// Dias criados como na tela (prepararDia: pausas, abono de sábado, turnos vigentes), com turnos sorteados em branco, lançados, sem produção, fechados e sem meta ("não programado" conta como parada: a Produção mantém a meta dele e o celular também); dia útil, sábado e
// de madrugada, com o turno da noite de ontem aberto. Resumo de ontem não vira meta de hoje. Só dados fictícios.
const quadro = require('./quadro-pronto.cjs'), celular = require('./celular-indicadores-aux.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  const R = celular.sorteio(35), pick = L => L[Math.floor(R() * L.length)], EST = ['branco', 'branco', 'lançado', 'sem produção', 'não programado', 'fechado em branco', 'sem meta'], CEN = [];
  const HORAS = [['2026-11-18', 5, 50], ['2026-11-19', 1, 30], ['2026-11-20', 10, 10], ['2026-11-21', 5, 40], ['2026-11-21', 13, 0], ['2026-11-24', 2, 15]];   /* qua, qui de madrugada, sex, sábado (2), ter de madrugada */
  for (const h of HORAS) { CEN.push([h, ['branco', 'branco', 'branco']]); for (let i = 0; i < 4; i++) CEN.push([h, [pick(EST), pick(EST), pick(EST)]]); }
  CEN.push([HORAS[0], ['branco', 'branco', 'branco'], 'dia fechado']);
  const casos = [];
  for (const [[data, h, mi], est, extra] of CEN) {
    await alvo(data, h, mi);
    casos.push({ data, h, mi, est, extra, ...await f.evaluate(async ({ data, est, extra }) => {
      const D = db(); D.productionDays = []; const ontem = U.addDays(data, -1), cat = D.catalogs.find(c => c.code === '360060').id;
      for (const x of [ontem, data]) { const d = Actions.prepararDia(D, x, 'line_vac', pontoOee('line_vac')); d.status = 'em lançamento'; d.shifts.forEach(s => { s.initialCatalogId = cat; }); if (x === ontem && d.shifts[0]) d.shifts[0].intervals.forEach(i => { i.good = 500; }); D.productionDays.push(d); }
      const d = D.productionDays[1]; d.shifts.forEach((s, i) => { const e = est[i % est.length]; s._e = e;
        if (e === 'lançado') s.intervals[0].good = 700; if (e === 'sem produção' || e === 'não programado') Object.assign(s, { off: true, offType: e === 'não programado' ? 'np' : 'prog', offReason: 'fictício' });
        if (e === 'fechado em branco') s.status = 'fechado'; if (e === 'sem meta') s.intervals.forEach(iv => { iv.catalogId = 'cat_sem_meta'; }); });
      D.catalogs = D.catalogs.filter(c => c.id !== 'cat_sem_meta').concat([{ ...structuredClone(D.catalogs.find(c => c.id === cat)), id: 'cat_sem_meta', code: '999999', familyId: 'fam_sem_meta' }]);
      if (extra === 'dia fechado') d.status = 'fechado'; Engine.bumpConfig();
      const ex = JSON.parse(JSON.stringify(Exports.build(D)));
      App.sel.date = data; go('hourly'); renderNow(); await assenta();
      const tela = Object.fromEntries([...document.querySelectorAll('#main [data-hhgrp]')].map(r => [r.dataset.hhgrp, Math.round(+((r.textContent.match(/meta(?: até agora)? ([\d.,]+) · produção/) || [])[1] || 'NaN').replace(/\./g, '').replace(',', '.') * DISP())]));   /* a tela escreve em milhares */
      return { ex, tela, turnos: d.shifts.map(s => [s.snap.code, s._e]) }; }, { data, est, extra }) });
  }
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && typeof MT_APP !== 'undefined' && MOD.data.oee, null, { timeout: 60000 });
  const pacote = (ex, semCampo) => a.evaluate(async ({ ex, semCampo }) => { const D0 = MOD.data; if (semCampo) ex.porDiaTurno.forEach(r => delete r.metaPrevista); try { MOD.data = { ...D0, oee: { ...D0.oee, ex } }; const P = MT_APP.pacoteDia(); return { P, qr: (await MT_APP.partes(P)).length }; } finally { MOD.data = D0; } }, { ex, semCampo });
  await celular(p.context().browser(), '2026-11-20T10:00:00-03:00', async (m, casa, errosCel) => {
    let seg = 0;
    const abre = async (P, quando = P.dia) => { await m.clock.setFixedTime(new Date(quando + 'T10:00:00-03:00')); await m.evaluate(x => { localStorage.removeItem('linha.dia'); return VAC_LINHA_QR.aplicar(x); }, { ...P, geradoEm: new Date(Date.parse('2026-11-20T12:00:00Z') + 1000 * ++seg).toISOString() }); await casa(); await m.click('#dia'); const t = await m.locator('#vl').innerText(), l = (t.match(/Meta de hoje por turno: (.*)/) || [])[1]; return { t, metas: l ? Object.fromEntries(l.split(' · ').map(x => x.trim().split(/\s+/))) : null }; };
    let brancos = 0, sabado = 0, noite = 0;
    for (const c of casos) {
      await alvo(c.data, c.h, c.mi); const { P, qr } = await pacote(c.ex), v = await pacote(structuredClone(c.ex), true), cel = await abre(P), nome = `${c.data} ${c.h}h${String(c.mi).padStart(2, '0')} [${c.turnos.map(x => x.join(' ')).join(', ')}]${c.extra ? ' ' + c.extra : ''}`;
      const esp = Object.fromEntries(c.turnos.map(([t, e]) => [t, e === 'lançado' && c.extra == null ? P.metasHoje.find(x => x.turno === t).metaOp.toLocaleString('pt-BR') : (e === 'branco' || e === 'não programado') && !c.extra ? c.tela[t].toLocaleString('pt-BR') : '—']));
      conf(nome, cel.metas, esp); if (/NaN|undefined|null/.test(cel.t)) conf(nome + ' · texto', cel.t, ''); if (qr > v.qr + 1) conf(nome + ' · QR', qr, v.qr);
      for (const [t, e] of c.turnos) if (e === 'branco' && !c.extra) { if (!(c.tela[t] > 0)) conf(nome + ' · a Produção mostra a meta do ' + t, c.tela[t], 'número'); brancos++; if (c.data === '2026-11-21') sabado++; if (c.h < 6 && t === c.turnos[c.turnos.length - 1][0]) noite++; }
      if (c === casos[0]) { console.log('      QR do dia: ' + v.qr + ' → ' + qr + ' parte(s); no celular: ' + JSON.stringify(cel.metas)); conf('resumo publicado antes desta versão: abre, sem a meta', (await abre(v.P)).metas, Object.fromEntries(c.turnos.map(([t]) => [t, '—']))); }
    }
    conf('cenários com turno em branco, sábado e turno da noite', [brancos >= 30, sabado >= 5, noite >= 5], [true, true, true]); console.log('      ' + brancos + ' turnos em branco comparados');
    /* a Produção não foi aberta hoje: o resumo é de ontem e a meta de ontem não aparece como de hoje */
    await alvo('2026-11-19', 5, 50); const velho = await pacote(casos[0].ex); conf('resumo de ontem: nenhuma meta de hoje no pacote', [velho.P.dia, velho.P.metasHoje], ['2026-11-19', []]); conf('resumo de ontem: o celular não mostra a linha', (await abre(velho.P)).metas, null);
    /* pacote de ontem aberto hoje: o rótulo diz o dia do pacote */
    { const { P } = await (await alvo(casos[0].data, 5, 50), pacote(casos[0].ex)), rot = t => (t.match(/Meta de .*? por turno/) || [])[0]; conf('no dia do pacote: Meta de hoje', rot((await abre(P)).t), 'Meta de hoje por turno'); const o = await abre(P, '2026-11-19'); conf('pacote de 18/11 aberto em 19/11: Meta de 18/11', rot(o.t), 'Meta de 18/11 por turno'); }
    conf('celular sem erro', errosCel, []);
  });
  conf('sem erro de página', erros, []);
});
