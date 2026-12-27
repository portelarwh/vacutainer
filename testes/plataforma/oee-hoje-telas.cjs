// N-HOJE · devolução de 27/12/2026: a conferência usa o turno inteiro (é o que o fechamento grava), a parada lançada depois do corte aparece com o total e quantos minutos contam,
// o selo conta horas e não intervalos, e a parada do dia sem horário entra na proporção do tempo contado. Contas à mão em cada caso. Dados fictícios; 1 navegador.
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  /* ---------- conferência: 6 h de 800 em 8 h = 4.800 ÷ 8.000 = 60% (o recorte daria 80%) ---------- */
  await alvo('2026-11-15', 15, 10);
  const c = await f.evaluate(async () => { const o = {}, D = '2026-11-15', d = dia(D, [[6, 14, [800, 800, 800, 800, 800, 800], 0, { status: 'pendente de conferência', submitted: { by: 'fictício', at: new Date().toISOString(), alerts: [] } }], [14, 22, null]]); por([d]); await tela('pend');
    const tr = document.querySelector('[data-review]').closest('tr'), sec = tr.closest('section'), lim = e => e.innerText.replace(/\s+/g, ' ');
    o.lista = [/60,00%/.test(lim(tr)), /80,00%/.test(lim(tr)), !!tr.querySelector('.sem.crit'), /faltam?/.test(lim(sec)), /turno inteiro, como será fechado/.test(lim(sec))];
    reviewModal(d.id, d.shifts[0].id); await new Promise(r => setTimeout(r, 200)); const j = [...document.querySelectorAll('.overlay')].pop(), k = [...j.querySelectorAll('.kpi')].map(lim), q = k.find(x => /^OEE/i.test(x));
    o.janela = [/60,00%/.test(q), /turno inteiro, como será fechado/.test(q), /faltam?/.test(k.join(' '))]; o.linhas = j.querySelectorAll('tbody tr').length;
    j.querySelector('[data-close]').click(); Actions.closeShift(d.id, d.shifts[0].id); const n = db().productionDays[0].shifts[0].closing.snapshot; o.gravou = pc(n.oee); return o; });
  conf('Pendências, "Turnos para conferir": 60% do turno inteiro, vermelho, sem selo, com a frase', c.lista, [true, false, true, false, true]);
  conf('janela Conferir: 60%, com a frase e sem selo', [c.janela, c.linhas], [[true, true, false], 8]); conf('o fechamento grava o mesmo número', c.gravou, 60);

  /* ---------- o selo conta horas ---------- */
  await alvo('2026-11-15', 17, 40);
  const h = await f.evaluate(() => { const o = {}, D = '2026-11-15', selo = d => { por([d]); const R = Engine.computeDay(db(), d); return [pc(R.r.oee), R.r.hoje.faltam, R.r.hoje.vencidas]; }, dv = (d, k, i, m, g) => { const L = d.shifts[k].intervals, a = L[i], b = { ...structuredClone(a), id: a.id + 'b', start: m, good: g }; a.end = m; L.splice(i + 1, 0, b); return d; };
    const T = () => dia(D, [[6, 14, 800], [14, 22, [800]]]);
    o.normal = selo(T()); /* 15:00–22:00 = 7 h, 2 já passaram */ o.dividida = selo(dv(T(), 1, 1, 15 * 60 + 30, null)); /* a hora 15–16 em duas partes em branco: continuam 7 */
    o.fracao = selo(dv(T(), 1, 1, 15 * 60 + 30, null).shifts[1].intervals[1].good === null ? (() => { const d = dv(T(), 1, 1, 15 * 60 + 30, null); d.shifts[1].intervals[1].good = 400; return d; })() : null); /* 15:30–22:00 = 6,5 h → 7 */
    const t = T(); t.shifts[1].intervals = [{ ...t.shifts[1].intervals[0], start: 840, end: 1320, good: null, kind: 'total' }]; o.total = selo(t); /* T2 lançado pelo total, em branco: 8 h, não 1 */
    return o; });
  conf('horas que faltam: 7, 2 já passaram', h.normal, [80, 7, 2]); conf('hora dividida conta uma vez', h.dividida, [80, 7, 2]); conf('sobra de 30 min arredonda para cima', h.fracao, [80, 7, 2]); conf('turno pelo total em branco: 8 horas', h.total, [80, 8, 3]);
  conf('sem erro de JavaScript', erros, []);
});
