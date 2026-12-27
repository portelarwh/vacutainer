// N-HOJE (27/12/2026) · cor da Produção boa no dia em andamento: a meta escrita é a operacional (arredondada por hora: 800 → 1.000), a cor usa a meta sem arredondar, como o OEE ao lado.
// 1.000 peças/h e meta 80%: 1 h com 800 = 800 ÷ 800 (100%, verde; escrito 80%); 720 ÷ 800 = 90% (amarelo); 719 ÷ 800 = 89,9% (vermelho). Dia fechado de 16 h com 800/h: 12.800 ÷ 13.000 =
// 98,5% (amarelo, como antes; sem arredondar seria 100%). As mesmas 16 h com o dia aberto: verde. Mês com os dois: (12.800 + 800) ÷ (13.000 + 800) = 98,6% (amarelo; escrito 13.600 ÷ 14.000). Dados fictícios; 1 navegador.
const quadro = require('./quadro-pronto.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  await alvo('2026-11-15', 10, 10);
  await p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao'; localStorage.setItem(k, JSON.stringify({ id: '9099', ate: Date.now() + 48 * 3600000 })); }); await new Promise(r => setTimeout(r, 1500));
  const m = await f.evaluate(async () => {
    const o = {}, h = g => dia('2026-11-15', [[6, 14, [g]], [14, 22, null]]), cheio = (d, st) => dia(d, [[6, 14, 800], [14, 22, 800]], [], { status: st }), c = d => { por([d]); const r = Engine.computeDay(db(), d); return [r.r.semAttain, r.r.metaOp, pc(r.r.attain), r.shifts[0].r.semAttain, r.flat[0].sem]; };
    o.g800 = c(h(800)); o.g720 = c(h(720)); o.g719 = c(h(719)); o.fechado = c(cheio('2026-11-15', 'fechado')); o.ontem = c(cheio('2026-11-14', 'em lançamento')); o.completo = c(cheio('2026-11-15', 'em lançamento'));
    const A = cheio('2026-11-14', 'fechado'), B = h(800); por([A, B]); const r = Engine.periodResult(db(), [A, B]); o.mes = [r.semAttain, r.metaOp, pc(r.attain)]; const s = Engine.periodResult(db(), [B], { catalogId: B.shifts[0].intervals[0].catalogId || Engine.computeDay(db(), B).flat[0].cat }); o.catalogo = [s.semAttain, s.metaOp];
    /* telas: cor e frase do cartão, cabeçalho do turno, operador e coluna do gráfico */
    App.sel.date = '2026-11-15'; App.filters.from = App.filters.to = '2026-11-15'; localStorage.setItem(ResumoDia.CHAVE, '1');
    const cor = (raiz, re) => [...raiz.querySelectorAll('.kpi')].filter(k => re.test(k.textContent)).map(k => { const e = k.querySelector('.sem'); return e ? [/\bok\b/.test(e.className) ? 'ok' : e.className, /abaixo/i.test(e.title)] : null; });
    await tela('launch'); o.lanc = cor(document, /^\s*Produção boa/)[0]; await tela('hourly'); const g = document.querySelector('tr[data-hhgrp]'); o.grupo = g && [/meta até agora 1/.test(g.textContent), (g.querySelector('.sem') || {}).className];
    await tela('overview'); o.visao = cor(document, /^\s*Produção boa/)[0];
    const tv = document.createElement('div'); tv.innerHTML = TV.dia(B); o.tv = [...tv.querySelectorAll('.bk')].slice(0, 3).map(b => (b.querySelector('.sem') || {}).className); return o; });
  conf('800 na 1ª hora: verde, com a meta escrita de 1.000 (80%)', m.g800, ['ok', 1000, 80, 'ok', 'ok']); conf('720: amarelo', m.g720, ['warn', 1000, 72, 'warn', 'warn']); conf('719: vermelho', m.g719, ['crit', 1000, 71.9, 'crit', 'crit']);
  conf('dia fechado hoje: como antes', m.fechado.slice(0, 3), ['warn', 13000, 98.46]); conf('dia passado aberto: como antes', m.ontem.slice(0, 3), ['warn', 13000, 98.46]); conf('hoje com todas as horas, ainda aberto: verde', m.completo.slice(0, 3), ['ok', 13000, 98.46]);
  conf('hora fechada ou passada: pela meta da hora', [m.fechado[4], m.ontem[4]], ['crit', 'crit']);
  conf('mês: só hoje sem arredondar', m.mes, ['warn', 14000, 97.14]); conf('por catálogo', m.catalogo, ['ok', 1000]);
  conf('Lançamento e Visão geral: verde, e a frase diz abaixo da meta', [m.lanc, m.visao], [['ok', true], ['ok', true]]); conf('Hora a hora: cabeçalho do turno', m.grupo, [true, 'sem ok']); conf('TV', m.tv, ['sem ok', 'sem ok', 'sem ok']);

  /* ---------- quem lê o resumo publicado ---------- */
  await f.evaluate(async () => { const L = [dia('2026-11-14', [[6, 14, 800], [14, 22, 800]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]; Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'cor', field: 'dias', before: '', after: '2' }); }); await Store.flush(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  await p.evaluate(() => { location.hash = '#/inicio'; }); await p.locator('.period-presets button', { hasText: 'Hoje' }).first().click();
  const c = p.locator('.executive-metrics .metric').filter({ has: p.locator('.metric-label', { hasText: 'Produção boa' }) }); await c.filter({ hasText: '800' }).waitFor({ timeout: 70000 }).catch(() => {});
  const casca = async () => [/positive/.test(await c.evaluate(e => e.outerHTML)), (await c.innerText()).includes('−200 peças da meta'), await p.locator('.production-panel svg rect').evaluateAll(L => L.map(r => r.getAttribute('fill')).filter(Boolean).slice(0, 1))];
  const ini = await casca(); conf('Início: cartão verde, diferença pela meta escrita', ini.slice(0, 2), [true, true]);
  const verde = await p.evaluate(() => [...document.querySelectorAll('.production-panel svg rect')].some(r => /ok|green|positive/.test(r.getAttribute('fill') || '')) && ![...document.querySelectorAll('.production-panel svg rect')].some(r => /crit|red|negative/.test(r.getAttribute('fill') || ''))); conf('Início: coluna do turno verde (' + ini[2] + ')', verde, true);
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && ((MOD.data.oee || {}).ex || {}).porDia?.some(r => r.hoje), null, { timeout: 60000 });
  const le = () => a.evaluate(() => { const k = (s, t) => { Per.sel = s; if (t) { Per.dia = '2026-11-15'; Per.turno = t; } return kpisPer('oee').kpis[1]; }, ex = MOD.data.oee.ex; return [k('hoje'), k('mes'), k('turno', ex.porDiaTurno.find(x => x.dia === '2026-11-15' && x.hoje).turno), MOD.data.oee.kpis[1]].map(x => x[3]); });
  conf('Administração: hoje, mês, turno e números da Produção', await le(), ['good', 'warn', 'good', 'warn']);
  await alvo('2026-11-16', 7, 0);
  const dep = await a.evaluate(() => { const r = oeeHoje(MOD.data.oee.ex).porDia.find(x => x.dia === '2026-11-15'); Per.sel = 'ontem'; return [r.metaCor === undefined, r.metaOp, kpisPer('oee').kpis[1][3]]; });
  conf('dia seguinte: meta operacional do dia inteiro', dep, [true, 13000, 'bad']); conf('sem erro de JavaScript', erros, []);
});
