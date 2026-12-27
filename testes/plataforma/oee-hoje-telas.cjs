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
  conf('sem erro de JavaScript', erros, []);
});
