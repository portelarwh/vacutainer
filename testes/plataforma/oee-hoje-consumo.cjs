// N-HOJE (27/12/2026) · quem mostra o resumo da Produção (Início da plataforma, Administração, Gel e ficha do dia) mostra o mesmo OEE de hoje e o mesmo selo da Produção; no dia
// seguinte, com o mesmo arquivo, todos mostram o dia inteiro. O que sai do sistema leva "até HH:MM de DD/MM/AAAA". Pacotes do celular e tempo programado (Paradas) não mudam.
// Gabaritos: hoje 800 ÷ 1.000 = 80% (dia inteiro 800 ÷ 16.000 = 5%); mês (12.000 + 800) ÷ (16.000 + 1.000) = 75,3% (dia inteiro 40%). Dados fictícios; 1 navegador.
const quadro = require('./quadro-pronto.cjs');
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros, sessao }) => {
  const SELO = 'até 07:00 · faltam 15 horas (3 já passaram sem lançamento)', T1 = 'até 07:00 · faltam 7 horas (3 já passaram sem lançamento)', DATA = 'até 07:00 de 15/11/2026 · faltam 15 horas (3 já passaram sem lançamento)';
  await alvo('2026-11-15', 10, 10);
  /* a sessão fictícia vence em 1 h; o relógio do teste anda mais do que isso */
  await sessao(p);
  await f.evaluate(async () => { const L = [dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])];
    Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'oee-hoje', field: 'dias', before: '', after: '2' }); }); await Store.flush(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });

  /* ---------- Início da plataforma ---------- */
  const casca = async (per, espera) => { await p.evaluate(() => { location.hash = '#/inicio'; }); await p.locator('.period-presets button', { hasText: per }).first().click();
    const c = p.locator('.executive-metrics .metric').filter({ has: p.locator('.metric-label', { hasText: 'OEE publicado' }) }); await c.filter({ hasText: espera }).waitFor({ timeout: 70000 }).catch(() => {}); return (await c.innerText()).replace(/\s+/g, ' '); };
  const tem = (t, n, s) => [new RegExp('(^|[^\\d,])' + n + '%').test(t), t.includes(s)];
  conf('Início, hoje: 80% e o selo', tem(await casca('Hoje', '80%'), '80', SELO), [true, true]); conf('Início, mês: 75,3% e o selo', tem(await casca('Mês', '75,3%'), '75,3', SELO), [true, true]);
  conf('Início: meta de peças até agora', /Meta operacional até agora/.test(await p.locator('.executive-metrics').innerText()), true);

  /* ---------- Administração ---------- */
  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração');
  await a.waitForFunction(() => window.vacPagina?.pronto() && ((MOD.data.oee || {}).ex || {}).porDia?.some(r => r.hoje) && MOD.data.oee.ex.porDia.length === 2, null, { timeout: 60000 });
  const adm = await a.evaluate(async () => { const o = {}, tx = h => { const e = document.createElement('div'); e.innerHTML = h; return e.textContent; }, k = (s, t) => { Per.sel = s; if (t) { Per.dia = todayISO(); Per.turno = t; } return kpisPer('oee').kpis; };
    o.hoje = k('hoje'); o.mes = k('mes'); o.turno = k('turno', MOD.data.oee.ex.porDiaTurno.find(x => x.dia === todayISO() && x.hoje).turno); Per.sel = 'hoje'; o.cartao = tx(card(sysOf('oee'))); o.agora = MOD.data.oee.kpis[0]; o.pct = MOD.data.oee.oeePct;
    o.tv = tvSlides().map(s => tx(s.html)).join(' '); o.rel = JSON.stringify(relDoc()); News.modo = 'mesAtual'; o.news = JSON.stringify(newsDoc()); o.resumo = PAGE.exports(Store.B).resumo.oee;
    Reu.dia = todayISO(); Reu.rec = 'dia'; const m = document.createElement('main'); m.id = 'provaReu'; document.body.appendChild(m); viewReuniao(m); o.reu = [...m.querySelectorAll('.kpi')].slice(0, 2).map(x => x.textContent); o.reu7 = m.querySelector('.reu-7 li[data-dia="2026-11-15"]').textContent; o.ontem7 = m.querySelector('.reu-7 li[data-dia="2026-11-14"]').textContent; m.remove();
    /* pacotes do celular: iguais com e sem o campo novo */
    const pac = () => [MT_APP.pacoteDia(), MT_APP.pacoteGestao()].map(({ id, geradoEm, ...x }) => x), com = JSON.stringify(pac()), ex = MOD.data.oee.ex; MOD.data.oee.ex = JSON.parse(JSON.stringify(ex, (c, v) => c === 'hoje' && v && v.partes || c === 'kpisHoje' ? undefined : v)); o.pacote = com === JSON.stringify(pac()) && !/partes/.test(com); MOD.data.oee.ex = ex;
    o.tempo = ex.tempoProgramadoTurnos.filter(x => x.dia === todayISO()).map(x => x.minutosProgramados); return o; });
  conf('Administração, hoje', adm.hoje.slice(0, 2).map(x => x.slice(1, 3)), [['80,0%', 'meta 80,0% · ' + SELO], ['800', 'meta até agora 1.000 · 80,0%']]); conf('Administração, mês', adm.mes[0].slice(1, 3), ['75,3%', 'meta 80,0% · ' + SELO]);
  conf('Administração, turno', adm.turno[0].slice(1, 3), ['80,0%', 'meta 80,0% · ' + T1]); conf('Administração, cartão', [adm.cartao.includes('80,0%'), adm.cartao.includes(SELO)], [true, true]);
  conf('Administração, números de agora', [adm.agora[1], adm.agora[2].includes(SELO), adm.pct], ['75,29%', true, 0.7529]); conf('Administração, TV', [adm.tv.includes('80,0%'), adm.tv.includes(SELO)], [true, true]);
  conf('relatório da linha: com a data', [adm.rel.includes('80,0%'), adm.rel.includes(DATA)], [true, true]); conf('boletim: OEE, frase e linha do dia com a data', [adm.news.includes('75,3%'), (adm.news.match(new RegExp(DATA.replace(/[()]/g, '\\$&'), 'g')) || []).length >= 3], [true, true]);
  conf('resumo gravado pela Administração: a data vai no valor', adm.resumo[0].valor, '75,29% · ' + DATA);
  conf('Reunião: OEE, produzido e 7 dias', [adm.reu[0].includes('80%') || adm.reu[0].includes('80,0%'), adm.reu[0].includes(SELO), /meta até agora 1\.000/.test(adm.reu[1]), adm.reu7.includes(SELO), /75/.test(adm.ontem7) && !/faltam/.test(adm.ontem7)], [true, true, true, true, true]);
  conf('pacotes do celular iguais com e sem o campo', adm.pacote, true); conf('tempo programado (Paradas) do dia inteiro', adm.tempo, [480, 480]);
  /* fotografia da Reunião: grava com a data */
  const foto = await a.evaluate(async () => { Reu.dia = todayISO(); Reu.rec = 'dia'; let R = {}; const g = reuGravar; try { reuGravar = async (l, fn) => { fn(R); }; } catch (e) { return 'não testável: ' + e.message; } const m = document.createElement('main'); document.body.appendChild(m); viewReuniao(m); const b = m.querySelector('#rFoto'), outro = document.querySelector('#rFoto'); (outro || b).click(); for (let i = 0; i < 400 && !R.foto; i++) await new Promise(r => setTimeout(r, 50)); reuGravar = g; m.remove(); return R.foto ? R.foto.k[0][1] : null; });
  conf('fotografia da Reunião: com a data', foto, '80,0% (' + DATA + ')');

  /* ---------- Gel ---------- */
  await p.evaluate(() => { location.hash = '#/gel'; }); const g = await quadro(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
  const gel = await g.evaluate(async () => { await GelProd.ler(); render(); const t = todayISO(), tn = GelProd.oee.d.porDiaTurno.find(x => x.dia === t && x.hoje).turno, k = (l, v, s) => `<i>${l}|${v}|${s}</i>`, sem = [...Array(7)].map((_, i) => addDays('2026-11-09', i)); return { dia: [oeeProd([t]), oeeSelo([t])], turno: [oeeProd([t], tn), oeeSelo([t], tn)], semana: [Math.round(1e4 * oeeProd(sem)) / 1e4, oeeSelo(sem)], sai: oeeSelo([t], null, true), ontem: oeeSelo(['2026-11-14']), painel: tabKpis('painel', (c, l, v, s) => `<i>${l}|${v}|${s}</i>`) }; });
  conf('Gel: dia, turno e semana', [gel.dia, gel.turno, gel.semana], [[0.8, ' · ' + SELO], [0.8, ' · ' + T1], [0.7529, ' · ' + SELO]]); conf('Gel: dia fechado sem selo; texto que sai, com a data', [gel.ontem, gel.sai], ['', ' · ' + DATA]);
  conf('Gel: cartão de hoje', [/OEE · hoje\|80[^|]*%\|/.test(gel.painel), gel.painel.includes(SELO)], [true, true]);
  /* gráfico "OEE por turno": a linha do turno em andamento dá o mesmo OEE do cartão (800 ÷ 1.000), não 800 ÷ 8 h na velocidade máxima; e a semana soma as horas desse recorte */
  const linhaTurno = () => g.evaluate(() => { const t = GelProd.oee.d.porDiaTurno.find(x => x.dia === '2026-11-15' && x.boa > 0).turno, x = { G: dbData('2026-11-14', '2026-11-15', {}, 'dia', 'gel'), f: {}, o: { grp: 'dia' }, csv: {} }; DBB.oee.r(x); const c = x.csv.oee, n = v => v === '' ? null : +String(v).replace(/\./g, '').replace(',', '.'), k = c.head.findIndex(h => h.includes(t) || h.includes(turnLbl(t))), h = c.rows[c.rows.length - 1]; return [k > 1, n(h[1]), n(h[k])]; });
  conf('Gel: linha por turno de hoje igual ao cartão', await linhaTurno(), [true, 80, 80]);
  conf('Gel: PDF com o selo inteiro na seção por turno', await g.evaluate(async () => { await needLib('pdf'); const t = pdfGelReport(gelReport({ pre: 'custom', from: '2026-11-14', to: '2026-11-15', mode: 'res', meas: 'gel' })).doc.output(); return [/OEE até 07:00 de 15\/11\/2026 - faltam 7 horas \\\(3 já passaram sem lançamento\\\)/.test(t), /OEE [\d,]+% - até/.test(t)]; }), [true, false]);
  /* ---------- ficha do dia ---------- */
  const ficha = async q => q.evaluate(async () => { if (document.querySelector('.vf-frase')) { vacFicha.fechar(); for (let i = 0; i < 400 && document.querySelector('.vf-frase'); i++) await new Promise(r => setTimeout(r, 50)); } vacFicha.abrir('dia', '2026-11-15'); for (let i = 0; i < 400 && !/OEE/.test((document.querySelector('.vf-frase') || {}).textContent || ''); i++) await new Promise(r => setTimeout(r, 50)); const e = document.querySelector('.vf-frase'); const t = (e ? e.closest('[role=dialog],dialog,.vf,body') : document.body).textContent; return [/OEE de 80/.test(t), t.includes('até 07:00 · faltam 15 horas (3 já passaram sem lançamento)'), /OEE de 5(,0)?%/.test(t), /faltam/.test(t)]; });
  conf('ficha do dia: 80% e o selo', await ficha(g), [true, true, false, true]);
  await g.evaluate(() => { try { vacFicha.fechar(); } catch (e) { } });

  /* ---------- o mesmo arquivo lido no dia seguinte: dia inteiro em todos ---------- */
  await alvo('2026-11-16', 7, 0);
  const am = await a.evaluate(() => { Per.sel = 'ontem'; const o = kpisPer('oee').kpis[0], n = MOD.data.oee.kpis[0], r = reuDados('2026-11-15', 'dia').oee; Per.sel = 'mes'; return [o[1], /faltam/.test(o[2]), kpisPer('oee').kpis[0][1], n[1], /faltam/.test(n[2]), r.oee, r.metaOp, !!r.hoje]; });
  conf('Administração, dia seguinte', am, ['5,0%', false, '40,0%', '40,00%', false, 0.05, 13000, false]);
  conf('Gel, dia seguinte (tela aberta)', await g.evaluate(() => [oeeProd(['2026-11-15']), oeeSelo(['2026-11-15'])]), [0.05, '']); /* era 0,1: o T2 em branco sumia da conta do Gel; 800 ÷ 16.000 = 5%, como a ficha e a Administração */ conf('ficha, dia seguinte', await ficha(g), [false, false, true, false]);
  conf('Início, dia seguinte', tem(await casca('Ontem', ' 5%'), '5', 'faltam'), [true, false]); conf('Início, mês no dia seguinte', tem(await casca('Mês', '40%'), '40', 'faltam'), [true, false]);
  conf('sem erro de JavaScript', erros, []);
});
