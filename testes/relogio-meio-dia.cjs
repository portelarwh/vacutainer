// TESTE-MEIA-NOITE (24/12/2026): suítes que montam "hoje" e "ontem" na preparação e conferem depois rodam com o relógio
// do navegador começando ao meio-dia do dia real. O tempo corre normalmente e a meia-noite não cai no meio do teste
// (provado com o relógio em 23:59:56: o tperiodo falhava no período personalizado e no relatório de 1 turno).
module.exports = browser => {
  const meioDia = new Date(); meioDia.setHours(12, 0, 0, 0); const desvio = meioDia.getTime() - Date.now();
  const novo = browser.newContext.bind(browser);
  browser.newContext = async opts => { const ctx = await novo(opts); await ctx.clock.install({ time: new Date(Date.now() + desvio) }); return ctx; };
  browser.newPage = async opts => (await browser.newContext(opts)).newPage();
  return browser;
};
