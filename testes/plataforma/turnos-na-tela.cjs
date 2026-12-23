// Auxiliar dos testes da Produção: os turnos desenhados no Lançamento ([data-trturno]). Espera o primeiro aparecer (até ms) antes de ler;
// ler sem esperar dava turno "undefined" e o clique esperava um seletor impossível (producao-duas-estacoes no CI do #389, 23/12/2026).
// Se nenhum aparece, falha com a aba, o período, a sessão, o modo e o texto da tela: aí pode ser defeito do produto.
module.exports = async function turnosNaTela(f, ms = 30000) {
  const t0 = Date.now();
  for (;;) {
    const ids = await f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)).catch(() => []);
    if (ids.length) return ids;
    if (Date.now() - t0 > ms) {
      const e = await f.evaluate(() => ({ aba: (typeof App !== 'undefined' && App.route) || '', periodo: typeof App !== 'undefined' && App.sel ? App.sel.date : '', sessao: localStorage.getItem('vac.userId') || '',
        modo: typeof Store !== 'undefined' ? Store.S.mode : '', texto: document.body.innerText.replace(/\s+/g, ' ').slice(0, 600) })).catch(x => ({ erro: x.message }));
      throw new Error('nenhum turno ([data-trturno]) desenhado em ' + ms + ' ms: ' + JSON.stringify(e));
    }
    await f.waitForTimeout(150);
  }
};
