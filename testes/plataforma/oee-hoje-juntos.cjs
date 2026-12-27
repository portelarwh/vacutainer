// N-HOJE junto com as entregas da 4.0.11 (27/12/2026): "Produção encerrada antes" (FIM-ANTES), abono depois do corte, hora toda abonada, confiabilidade, gráfico do mês em fileiras, 7 dias da
// Reunião e OEE na primeira tela (TELA-PILOTO). 1.000 peças/h, meta 80%, 800 por hora: 80%. Horas que faltam contadas à mão. Dados fictícios; 1 navegador.
const quadro = require('./quadro-pronto.cjs'), { assenta } = require('./oee-hoje-aux.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  await alvo('2026-11-15', 13, 30);
  await sessao(p);
  const m = await f.evaluate(() => {
    const o = {}, pl = db().monthPlans.find(x => x.month === '2026-11'), od = pl.orders.find(x => x.id === 'ORD-DEMO'); db().server.segments = [];
    pl.orders = [{ ...od, start: '2026-11-15T06:00', startReal: '2026-11-15T06:00', end: '2026-11-15T11:00', endReal: null }];
    const h5 = [800, 800, 800, 800, 800], AB = (a, b) => ['RTB', a, b, { abono: true, note: 'Produção encerrada antes' }], d = (evs, g = h5) => dia('2026-11-15', [[6, 14, g], [14, 22, null]], evs);
    /* o plano acaba às 11:00 e a última hora lançada também: as horas do fim do plano estão todas fora do recorte */
    const x = d([]); por([x]); const res = Engine.computeDay(db(), x), int = Engine.computeDay(db(), x, { inteiro: true }), F = FimAntes.caso(x, res, x.shifts[0].id), G = FimAntes.avalia(x, int, x.shifts[0].id).F;
    o.antes = med(x); o.caso = F && [U.hhmm(F.fim), U.hhmm(F.s1), F.falta]; o.igual = JSON.stringify([F.fim, F.s1, F.falta]) === JSON.stringify([G.fim, G.s1, G.falta]); o.botao = /data-ajuste="encerrada"/.test(FimAntes.botoes({ res }, x.shifts[0].id));
    try { FimAntes.confere(db(), x.id, F); o.confere = 'ok'; } catch (e) { o.confere = e.message; }
    const med2 = (evs, g) => { const y = d(evs, g); por([y]); const r = Engine.computeDay(db(), y), P = Engine.periodResult(db(), [y], {}); return [...med(y), r.shifts[0].agg.goodMissing, oeeReliability([y], P).holes]; };
    o.abonado = med2([AB(11, 14)]); o.parcial = med2([AB(12.5, 14)]); o.meio = med2([AB(7, 8)], [800, null, 800]); o.pulada = med2([], [800, null, 800]); o.aFrente = med2([AB(13, 14)]);
    const z = d([AB(11, 14)]); por([z]); o.jaTem = !!FimAntes.caso(z, Engine.computeDay(db(), z), z.shifts[0].id); return o; });
  /* [OEE, OEE do dia inteiro, até, faltam, já passaram] · 11 = 3 h do T1 + 8 h do T2; às 13:30 passaram 11–12 e 12–13 */
  conf('antes do abono', m.antes, [80, 25, '11:00', 11, 2]); conf('Produção encerrada antes: oferecida pelo dia inteiro', [m.caso, m.igual, m.botao, m.confere], [['11:00', '14:00', true], true, true, 'ok']);
  conf('depois do abono de 11 às 14: OEE igual, as 3 horas saem de "faltam"', m.abonado, [80, 30.77, '11:00', 8, 0, 0, 0]);
  conf('abono das 12:30 às 14: a hora em parte abonada ainda falta', m.parcial, [80, pcDe(4000, 14500), '11:00', 10, 2, 2, 0]);
  conf('hora toda abonada antes do corte não é falta nem perda', m.meio, [80, pcDe(1600, 15000), '09:00', 13, 4, 5, 0]); conf('a mesma hora sem abono conta como falta', m.pulada, [53.33, 10, '09:00', 13, 4, 6, 1]);
  conf('abono só depois do corte: OEE de agora igual', m.aFrente, [80, pcDe(4000, 15000), '11:00', 10, 2, 2, 0]); conf('com o abono, o botão sai', m.jaTem, false);

  /* ---------- mês com 14 dias fechados (12.800 de 13.000: amarelo) e hoje em andamento (verde) ---------- */
  await alvo('2026-11-15', 10, 10);
  await f.evaluate(async () => { const L = Array.from({ length: 14 }, (_, i) => dia('2026-11-' + String(i + 1).padStart(2, '0'), [[6, 14, 800], [14, 22, 800]], [], { status: 'fechado' })).concat(dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])); Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'j', field: 'dias', before: '', after: '15' }); }); await Store.flush(); App.filters.from = App.filters.to = '2026-11-15'; go('overview'); renderNow(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const tam = async (w, h) => { await p.setViewportSize({ width: w, height: h }); await assenta(p); await assenta(f); };
  const SELO = 'faltam 15 horas (3 já passaram sem lançamento)', 
    /* a casca ajusta a altura do quadro até 1,5 s depois do redesenho: mede quando a posição para (1 s igual), não no meio do ajuste */
    cabe = async (loc, h) => { let b = null, k = '', n = 0; for (let i = 0; i < 150 && n < 10; i++) { b = await loc.boundingBox({ timeout: 5000 }).catch(() => null); const z = b ? [b.y, b.height].join() : ''; n = z && z === k ? n + 1 : 0; k = z; await new Promise(r => setTimeout(r, 100)); } return n >= 10 && b.y >= 0 && b.y + b.height <= h; };
  for (const [w, h] of [[1366, 768], [1093, 614]]) { await tam(w, h); await f.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.remove()); scrollTo(0, 0); }); await assenta(f); const s = f.locator('.selo-hoje').first(); conf(`Visão geral da Produção em ${w}×${h}: o selo do OEE cabe na primeira tela`, [await cabe(s, h), (await s.innerText()).includes(SELO)], [true, true]); }
  await tam(1366, 768); await p.evaluate(() => { location.hash = '#/inicio'; }); await p.locator('.period-presets button', { hasText: 'Hoje' }).first().click();
  const c = p.locator('.executive-metrics .metric').filter({ hasText: 'OEE publicado' }); await c.filter({ hasText: SELO }).waitFor({ timeout: 70000 }).catch(() => {}); conf('Início em 1366×768: OEE e selo na primeira tela', [await cabe(c, 768), (await c.innerText()).includes(SELO)], [true, true]);
  await p.locator('.period-presets button', { hasText: 'Mês' }).first().click(); await p.waitForFunction(() => document.querySelectorAll('.production-panel svg g[aria-label]').length === 15, null, { timeout: 60000 }).catch(() => {}); await assenta(p);
  const mes = await p.evaluate(() => { const g = [...document.querySelectorAll('.production-panel svg g[aria-label]')].map(e => [e.getAttribute('aria-label').slice(0, 5), e.getAttribute('aria-label').match(/meta (\d+(?:\.\d+)*)/)?.[1], e.querySelector('rect:last-of-type, rect') && [...e.querySelectorAll('rect')].map(r => r.getAttribute('fill')).filter(x => x && x !== 'transparent')[0]]); return [g.length, g[13], g[14]]; });
  conf('gráfico do mês: ontem amarelo pela meta escrita, hoje verde, com a meta até agora escrita', [mes[0], mes[1][1], mes[2][1], mes[1][2] !== mes[2][2]], [15, '13.000', '1.000', true]);
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && ((MOD.data.oee || {}).ex || {}).porDia?.some(r => r.dia === '2026-11-15' && r.hoje), null, { timeout: 60000 });
  for (const w of [1366, 360]) { await tam(w, w === 360 ? 740 : 768); const r = await a.evaluate(() => { Reu.dia = todayISO(); Reu.rec = 'dia'; App.show('reuniao'); App.render(); const L = [...document.querySelectorAll('.reu-7 li')], h = L[6]; return [L.length, /80,0%/.test(h.textContent), h.textContent.includes('faltam 15 horas (3 já passaram sem lançamento)'), L.slice(0, 6).some(x => /faltam/.test(x.textContent)), L.some(x => x.scrollWidth > x.clientWidth + 1), document.documentElement.scrollWidth <= innerWidth + 1]; }); conf(`7 dias da Reunião em ${w} px: só hoje com selo, sem estourar`, r, [7, true, true, false, false, true]); }
  /* PDF da Reunião aberto como texto: o selo sai inteiro, não só as duas primeiras linhas do cartão */
  const pdf = await a.evaluate(async () => { const o = URL.createObjectURL; let B = null; URL.createObjectURL = x => { if (x && /pdf/.test(x.type)) B = x; return o.call(URL, x); }; try { document.querySelector('#rRel').click(); for (let i = 0; i < 400 && !document.querySelector('[data-r="pdf"]'); i++) await new Promise(r => setTimeout(r, 50)); document.querySelector('[data-r="pdf"]').click(); for (let i = 0; i < 400 && !B; i++) await new Promise(r => setTimeout(r, 100)); } finally { URL.createObjectURL = o; }
    const t = B ? new TextDecoder('latin1').decode(await B.arrayBuffer()) : ''; return ['07:00 de', 'faltam 15 horas', 'passaram sem', 'amento\\)'].map(x => t.includes(x)); });
  conf('PDF da Reunião: selo inteiro', pdf, [true, true, true, true]);
  conf('sem erro de JavaScript', erros, []);
});
function pcDe(a, b) { return Math.round(a / b * 1e4) / 100; }
