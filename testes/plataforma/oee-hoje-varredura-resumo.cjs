// N-HOJE · varredura de quem lê o resumo publicado pela Produção (Início, Administração, Reunião, TV, relatório, boletim, Gel e ficha do dia) no cenário difícil:
// 20:10 de 15/11/2026, T1 (06–14) em branco e pendente de conferência, T2 (14–22) com 700 às 14–15 e parada das 16 às 18, depois do corte.
// À mão: dia = 700 ÷ (8.000 + 1.000) = 7,78% (dia inteiro 4,38%); T2 = 700 ÷ 1.000 = 70%. Todo número de recorte vai com o selo. Dados fictícios; 1 navegador.
const quadro = require('./quadro-pronto.cjs'), linhas = [];
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  const SELO = 'até 15:00 · faltam 7 horas (5 já passaram sem lançamento)', DATA = SELO.replace('15:00', '15:00 de 15/11/2026');
  const reg = (tela, recorte, texto, num, selo) => { const t = String(texto).replace(/\s+/g, ' '), tem = [new RegExp('(^|[^\\d,])(' + num + ')%').test(t), t.includes(selo)]; linhas.push([tela, recorte, tem[1] ? 'sim' : 'NÃO', tem[0] ? num.split('|')[0] + '%' : 'OUTRO']); conf(tela, tem, [true, true]); };
  await alvo('2026-11-15', 20, 10);
  await p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao'; localStorage.setItem(k, JSON.stringify({ id: '9099', ate: Date.now() + 48 * 3600000 })); }); await new Promise(r => setTimeout(r, 1500));
  await f.evaluate(async () => { const L = [dia('2026-11-15', [[6, 14, null, null, { status: 'pendente de conferência' }], [14, 22, [700]]], [['FME', 16, 18]])];
    Store.mutate((d, audit) => { d.productionDays = L; audit({ action: 'edição', entity: 'prova', entityId: 'varredura', field: 'dias', before: '', after: '1' }); }); await Store.flush(); });
  await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });

  await p.evaluate(() => { location.hash = '#/inicio'; }); await p.locator('.period-presets button', { hasText: 'Hoje' }).first().click();
  const c = p.locator('.executive-metrics .metric').filter({ has: p.locator('.metric-label', { hasText: 'OEE publicado' }) }); await c.filter({ hasText: '7,8%' }).waitFor({ timeout: 70000 }).catch(() => {});
  reg('Início · OEE publicado, hoje', 'recorte', await c.innerText(), '7,8', SELO);

  await p.evaluate(() => { location.hash = '#/portal'; }); const a = await quadro(p, 'Módulo Administração');
  await a.waitForFunction(() => window.vacPagina?.pronto() && ((MOD.data.oee || {}).ex || {}).porDia?.some(r => r.hoje), null, { timeout: 60000 });
  const adm = await a.evaluate(() => { const o = {}, tx = h => { const e = document.createElement('div'); e.innerHTML = h.replace(/</g, ' <'); return e.textContent; }, L = MOD.data.oee.ex.porDiaTurno.filter(x => x.dia === todayISO());
    Per.sel = 'hoje'; o.hoje = kpisPer('oee').kpis[0].join(' '); o.cartao = tx(card(sysOf('oee'))); Per.sel = 'turno'; Per.dia = todayISO(); Per.turno = L.find(x => x.hoje).turno; o.t2 = kpisPer('oee').kpis[0].join(' '); Per.turno = L.find(x => !x.hoje).turno; o.t1 = kpisPer('oee').kpis[0].join(' ');
    Per.sel = 'hoje'; o.tv = tvSlides().map(s => tx(s.html)).find(t => /OEE/.test(t) && /7,8/.test(t)) || ''; o.rel = JSON.stringify(relDoc()); News.modo = 'mesAtual'; o.news = JSON.stringify(newsDoc()); o.resumo = JSON.stringify(PAGE.exports(Store.B).resumo.oee[0]);
    Reu.dia = todayISO(); Reu.rec = 'dia'; const m = document.createElement('main'); document.body.appendChild(m); viewReuniao(m); o.reu = tx(m.querySelector('.kpi').innerHTML); o.reu7 = tx(m.querySelector('.reu-7 li[data-dia="2026-11-15"]').innerHTML); m.remove(); return o; });
  reg('Administração · Indicadores, hoje', 'recorte', adm.hoje, '7,8', SELO); reg('Administração · cartão da Produção', 'recorte', adm.cartao, '7,8', SELO); reg('Administração · Indicadores, 2º turno', 'recorte', adm.t2, '70,0', 'até 15:00 · faltam 7 horas');
  conf('Administração · 1º turno em branco: sem OEE e sem selo', [/\d%/.test(adm.t1.replace(/meta.*/, '')), /faltam/.test(adm.t1)], [false, false]); linhas.push(['Administração · Indicadores, 1º turno', 'sem lançamento', 'não se aplica', '—']);
  reg('Administração · TV', 'recorte', adm.tv, '7,8', SELO); reg('Administração · relatório da linha', 'recorte', adm.rel, '7,8', DATA); reg('Administração · boletim', 'recorte', adm.news, '7,8', DATA); reg('Administração · resumo gravado', 'recorte', adm.resumo, '7,78', DATA);
  reg('Reunião diária · OEE', 'recorte', adm.reu, '7,8', SELO); reg('Reunião diária · últimos 7 dias', 'recorte', adm.reu7, '7,8', SELO);

  await p.evaluate(() => { location.hash = '#/gel'; }); const g = await quadro(p, 'Módulo Gestão de Gel'); await g.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
  const gel = await g.evaluate(async () => { await GelProd.ler(); render(); const t = todayISO(), tn = GelProd.oee.d.porDiaTurno.find(x => x.dia === t && x.hoje).turno, k = f => { const x = { G: dbData(t, t, f, 'dia', 'gel'), f, o: { grp: 'dia' } }; x.T = x.G.T; const v = DBK.oee.c(x); return `${v.v} ${v.s} ${v.col}`; };
    return { painel: (tabKpis('painel', (c, l, v, s) => `<i>${l}|${v}|${s}|${c}</i>`).match(/<i>OEE · hoje[^]*?<\/i>/) || [''])[0], meta: Math.round(1e4 * GelProd.metaDe([t])) / 1e4, t2: oeeProd([t], tn), sem: k({}), com: k({ turn: tn }), ...(await (async () => { const o = {}, G = gelReport({ pre: 'custom', from: t, to: t, mode: 'comp', meas: 'gel' }), e = document.createElement('div'); e.innerHTML = gelReportHtml(G).replace(/</g, ' <'); const T = [...e.querySelectorAll('table')], linha = (re, k) => { const q = T.find(x => re.test(x.querySelector('tr').textContent)); return q ? [...q.querySelectorAll('tbody tr')].map(r => r.textContent).find(r => k.test(r)) || '' : 'sem tabela'; };
      o.relTurno = linha(/Turno.*Tubos\/h/, /70/); o.relDia = linha(/OP · lote.*OEE/, /7,/); await needLib('xlsx'); const U = XLSX.utils, A = U.book_append_sheet, W = {}; U.book_append_sheet = (wb, ws, n) => { W[n] = U.sheet_to_json(ws, { header: 1 }).map(r => r.map(c => typeof c === 'number' && c < 1 ? (100 * c).toFixed(2).replace('.', ',') + '%' : c).join(' ')); return A(wb, ws, n); }; const w = XLSX.write; XLSX.write = () => { throw 0; }; await gelXlsx(G).catch(() => {}); XLSX.write = w; U.book_append_sheet = A; o.xDia = (W['Por dia'] || []).slice(1).join(' '); o.xTurno = (W['Por turno'] || []).find(r => /70,00%/.test(r)) || ''; o.xRes = (W.Resumo || []).find(r => /^OEE/.test(r)) || ''; await needLib('pdf'); const pdf = pdfGelReport(G).doc.output(); o.pdf = (pdf.match(/POR DIA[^]{0,400}/) || [''])[0]; o.pdfTem = /OEE at. 15:00 de 15/.test(o.pdf); return o; })()) }; });
  reg('Gel · OEE · hoje', 'recorte', gel.painel, '7,78', SELO); conf('Gel: vermelho, meta 80%, turno 70%', [/k-crit/.test(gel.painel), gel.meta, gel.t2], [true, 0.8, 0.7]);
  reg('Gel · Painel e relatório, cartão OEE', 'recorte', gel.sem, '7,78', SELO); reg('Gel · cartão OEE com filtro de turno', 'recorte (dia)', gel.com, '7,78', SELO); conf('Gel: com filtro de turno o cartão diz de que é o número', /OEE do dia, todos os turnos e catálogos/.test(gel.com), true); conf('Gel: sem filtro não diz', /todos os turnos/.test(gel.sem), false);
  reg('Gel · relatório, Por turno (2º)', 'recorte', gel.relTurno, '70,00|70', 'até 15:00 de 15/11/2026 · faltam 7 horas'); reg('Gel · relatório, Por dia', 'recorte', gel.relDia, '7,78', DATA);
  reg('Gel · Excel, Resumo', 'recorte', gel.xRes, '7,78', DATA); reg('Gel · Excel, Por dia', 'recorte', gel.xDia, '7,78', DATA); reg('Gel · Excel, Por turno (2º)', 'recorte', gel.xTurno, '70,00', 'até 15:00 de 15/11/2026 · faltam 7 horas');
  conf('Gel · PDF, seção Por dia com o selo', gel.pdfTem, true);
  const ficha = await g.evaluate(async () => { vacFicha.abrir('dia', '2026-11-15'); await new Promise(r => setTimeout(r, 1500)); const e = document.querySelector('.vf-frase'); return (e ? e.closest('[role=dialog],dialog,.vf,body') : document.body).textContent; });
  reg('Ficha do dia', 'recorte', ficha, '7,8', SELO);
  conf('sem erro de JavaScript', erros, []);
  if (process.env.VARREDURA) require('node:fs').writeFileSync(process.env.VARREDURA, JSON.stringify(linhas));
});
