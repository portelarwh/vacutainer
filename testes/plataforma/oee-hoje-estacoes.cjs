// N-HOJE (27/12/2026) · o OEE de hoje com mais de uma tela aberta: (1) operador digitando quando o turno acaba, em "Turno atual"; (2) duas abas do mesmo computador;
// (3) outra estação com o relógio atrasado. Gabaritos escritos à mão, 1.000 peças/h, meta 80%. Dados fictícios (pasta OPFS); 1 navegador por vez.
const quadro = require('./quadro-pronto.cjs'), aux = require('./oee-hoje-aux.cjs'), duas = require('./prod-estacoes.cjs');
const SELO = 'até 07:00 · faltam 15 horas (3 já passaram sem lançamento)';
/* o que a página diz do dia: OEE e selo na Visão geral, pelo cartão */
const ler = f => f.evaluate(async () => { App.filters.from = App.filters.to = '2026-11-15'; go('overview'); renderNow(); await assenta(); const k = [...document.querySelectorAll('.kpi,.vgl-oee')].find(x => /^OEE do período/i.test(x.textContent.trim())) || document.querySelector('.kpi'), t = k.textContent.replace(/\s+/g, ' '); return [(t.match(/[\d,]+%/) || [])[0], (t.match(/até \d\d:\d\d · faltam? \d+ horas?( \([^)]*\))?/) || [''])[0]]; });
const relogio = async (p, f, data, h, m) => { for (let off = -14; off <= 14; off++) { await p.clock.setFixedTime(new Date(Date.parse(data + 'T00:00:00Z') + (h * 60 + m + off * 60) * 60000)); const k = await f.evaluate(() => [U.today(), U.agora().getHours()]); if (k[0] === data && k[1] === h) return; } throw new Error('relógio'); };
/* a sessão também no armazenamento do módulo (nesta montagem o prefixo pode ser outro) */
const sessao = async (p, f, id) => { await aux.sessao(p, id); await f.evaluate(id => localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.parse('2026-12-20T00:00:00Z') })), id); };
aux('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, falhas }) => {
  await sessao(p, f, '9099');
  /* ---------- 1 · troca de turno com o número sendo digitado ---------- */
  await alvo('2026-11-12', 13, 59);   /* quinta-feira: domingo não tem turno na configuração, e "Turno atual" iria para o sábado */
  await f.evaluate(async () => { por([dia('2026-11-12', [[6, 14, [800, 800, 800, 800, 800, 800, 800]], [14, 22, null]])]); App.opSel = suggestShift(); go('shift'); renderNow(); await assenta(); window.xT = document.querySelectorAll('[data-good]')[7]; window.idT = xT.dataset.good; xT.focus(); xT.value = '0,75'; xT.dispatchEvent(new Event('input', { bubbles: true })); });
  await alvo('2026-11-12', 14, 0, true); await f.waitForFunction(() => !xT.isConnected, null, { timeout: 90000 }); await aux.assenta(f);   /* 14:00 vira a hora; com o campo em edição o redesenho espera até 15 s */
  await alvo('2026-11-12', 14, 30, true); await f.evaluate(async () => { renderNow(); await assenta(); });   /* 14:30 acaba o turno da configuração */
  conf('troca de turno: a tela se redesenha e o campo continua com o foco e com o que foi digitado', await f.evaluate(() => { const a = document.activeElement; return [a.dataset.good === window.idT, a.value]; }), [true, '0,75']);
  await p.keyboard.press('Enter'); await f.waitForFunction(() => db().productionDays[0].shifts[0].intervals[7].good != null, null, { timeout: 30000 }).catch(() => {});   /* a tela lê milheiros: 0,75 = 750 peças */
  const g = await f.evaluate(() => db().productionDays[0].shifts.map(s => s.intervals.map(i => i.good)));
  conf('troca de turno: o número fica na última hora do 1º turno e o 2º continua em branco', [g[0][7], g[1].every(x => x == null)], [750, true]);
  /* (7 × 800 + 750) ÷ 8.000 = 79,38% */
  conf('troca de turno: o OEE conta até as 14h', await f.evaluate(() => med(db().productionDays[0]).slice(0, 4)), [79.38, 39.69, '14:00', 8]);

  /* ---------- 2 · duas abas do mesmo computador ---------- */
  await alvo('2026-11-15', 10, 10);
  await f.evaluate(async () => { const L = [dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]; Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'oee-hoje', field: 'dias', before: '', after: '1' }); }); await Store.flush(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const p2 = await p.context().newPage(), e2 = []; p2.on('pageerror', e => e2.push(e.message)); p2.on('dialog', d => d.dismiss()); await p2.clock.setFixedTime(new Date(await p.evaluate(() => Date.now())));
  await p2.goto(p.url().split('#')[0] + '#/oee'); await p2.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); window.showDirectoryPicker = async () => root; });
  if (!(await p2.evaluate(() => !!(window.vacAppHost && vacAppHost.dir)))) await require('./conectar-pasta.cjs')(p2, 'Somente-Ficticio').catch(() => {});
  await aux.lenta(p2); const f2 = await quadro(p2, 'Módulo Produção'); await aux.conectada(f2); await f2.evaluate('window.assenta = ' + aux.quieto + '; 0'); await f2.waitForFunction(() => window.vacPagina?.pronto() && db().productionDays.length === 1, null, { timeout: 60000 });
  conf('duas abas: o mesmo OEE e o mesmo selo', [await ler(f), await ler(f2)], [['80,00%', SELO], ['80,00%', SELO]]);
  /* a 1ª aba lança a hora seguinte; a 2ª relê a base */
  await f.evaluate(async () => { Store.mutate((d, audit) => { d.productionDays[0].shifts[0].intervals[1].good = 600; d.productionDays[0]._rev = 2; audit({ action: 'edição', entity: 'intervalo', entityId: d.productionDays[0].shifts[0].intervals[1].id, field: 'good', before: null, after: 600 }); }); await Store.flush(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); await p2.bringToFront(); await f2.evaluate(() => Store.checkExternal());
  await f2.waitForFunction(() => db().productionDays[0].shifts[0].intervals[1].good === 600, null, { timeout: 30000 }).catch(() => {});
  const S2 = 'até 08:00 · faltam 14 horas (2 já passaram sem lançamento)';   /* 1.400 ÷ 2.000 */
  conf('duas abas: lançada a 2ª hora numa, a outra acompanha', [await ler(f), await ler(f2)], [['70,00%', S2], ['70,00%', S2]]); conf('sem erro de JavaScript', [...erros, ...e2], []);
}).then(() => duas(async ({ A, B, erros }) => {
  /* ---------- 3 · estação B com o relógio atrasado ---------- */
  const falhas = [], conf = (n, o, e) => { const ok = JSON.stringify(o) === JSON.stringify(e); console.log((ok ? 'ok    ' : 'FALHA ') + n + (ok ? '' : ' → ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e))); if (!ok) falhas.push(n); };
  await sessao(A, A.f, '9099'); await sessao(B, B.f, '9089'); for (const x of [A, B]) await aux.conectada(x.f); await A.f.evaluate(aux.prepara); for (const x of [A, B]) { await x.f.evaluate('window.assenta = ' + aux.quieto + '; 0'); await aux.lenta(x); } await relogio(A, A.f, '2026-11-15', 10, 20); 
  /* o relógio do Playwright é um só para as duas páginas: o atraso da B entra pelo relógio da planta dela */
  const atraso = min => B.f.evaluate(min => { window.agora0 = window.agora0 || vacAgora; vacAgora = () => { const d = agora0(); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes() - min); }; Engine.bumpConfig(); return U.today() + ' ' + U.hhmm(U.agora().getHours() * 60 + U.agora().getMinutes()); }, min);
  conf('relógio da B', await atraso(15), '2026-11-15 10:05');
  await A.f.evaluate(async () => { const L = [dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]; Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'oee-hoje', field: 'dias', before: '', after: '1' }); }); await Store.flush(); });
  await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); await B.f.evaluate(() => Store.checkExternal()); await B.f.waitForFunction(() => db().productionDays.some(d => d.id === 'nh1'), null, { timeout: 30000 });
  conf('15 minutos atrasado: a Produção das duas mostra o mesmo', [await ler(A.f), await ler(B.f)], [['80,00%', SELO], ['80,00%', SELO]]);
  const resumo = async p => { const ex = await A.f.evaluate(() => Exports.build(db())); return p.f.evaluate(ex => { const x = vacOeeHoje(ex, vacAgoraTxt()).porDia.find(r => r.dia === '2026-11-15'); return [Math.round(x.oee * 1e4) / 100, vacHojeTxt(x.hoje)]; }, ex); };
/* resumo gravado às 10:20: vale para relógio até 30 min atrasado, no mesmo dia da planta; acima disso, o dia inteiro */
  conf('resumo: a A e a B, 15 minutos atrasada, iguais à Produção, com o selo', [await resumo(A), await resumo(B)], [[80, SELO], [80, SELO]]);
  await atraso(31); conf('31 minutos atrasada: o dia inteiro, sem selo', await resumo(B), [5, '']);
  await atraso(0); conf('quando o relógio da B alcança: 80% e o selo', await resumo(B), [80, SELO]);
  await atraso(1440); conf('um dia atrasado: vale o dia inteiro, nunca o número melhor', await ler(B.f), ['5,00%', '']);
  conf('sem erro de JavaScript', [...erros.A, ...erros.B], []);
  if (falhas.length) process.exitCode = 1; else console.log('ok N-HOJE · estações');
})).catch(e => { console.error(e); process.exit(1); });
