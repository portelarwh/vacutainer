// Ajuda dos testes da Produção em modo normal: abre o Lançamento de um dia e só devolve com a página pronta para o clique de uma pessoa.
// vacPagina.pronto() só diz que há uma base em memória (pode ser a vazia, de antes da pasta). Aqui espera a pasta e o cadastro lidos, põe a pessoa do jeito que a casca
// põe (vacAoTrocarUsuario, que redesenha) e espera a tela ser dela. Trocar só Store.S.user deixava a tela da pessoa anterior: o redesenho seguinte (período da casca,
// leitura do gel) fechava o diálogo recém-aberto, como o produto faz quando a pessoa muda.
const quieta = async f => {
  await f.waitForFunction(() => vacPagina.conectado() && !!Store.S.cadDoc && !Store.S.saving && !Store.S.dirty && Store.S.dbTela === Store.S.db && App.telaDono === donoRasc() && !GelDia.lendo, null, { timeout: 60000 });
  await f.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));   /* o desenho já pedido sai no quadro seguinte */
};
module.exports = async (f, dia, nome = 'Pessoa Fictícia de Verificação') => {
  await f.waitForFunction(d => vacPagina.conectado() && !!Store.S.cadDoc && db().productionDays.some(x => x.date === d), dia, { timeout: 60000 });
  await f.evaluate(([d, n]) => { vacAoTrocarUsuario(Store.S.user || n); const day = db().productionDays.find(x => x.date === d); App.sel.dayId = day.id; App.sel.date = d; go('launch'); }, [dia, nome]);
  /* diálogo de primeiro uso: fecha pelo botão dele */
  await f.waitForFunction(d => { const o = document.querySelector('.overlay [data-close]'); if (o) { o.click(); return false; } return App.route === 'launch' && curDay()?.date === d && !!document.querySelector('#main [data-modolanc]'); }, dia, { timeout: 60000 });
  await quieta(f);
};
module.exports.quieta = quieta;
