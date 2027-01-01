// CENARIO-PLANO (01/01/2027) · o cenário fictício tem um dia de produção, que anda com a data. Refeito no dia 1º, o plano de um dia só dava 2.600% no resumo publicado.
// Prova, com o próprio gerador (scripts/cenario-demo.cjs › COMPLEMENTO) em vários dias do mês: o plano é do mês inteiro, a produção fica entre 85% e 110% do esperado,
// o plano não fica menor que o realizado, e refazer de novo no mesmo dia não muda nada. Também: o cenário guardado no arquivo já está assim.
const { chromium } = require('playwright'), assert = require('assert/strict'), H = require('../../scripts/html.cjs'), { server } = require('../../scripts/servidor-testes.cjs'), { COMPLEMENTO } = require('../../scripts/cenario-demo.cjs');
const plausivel = (pm, rot) => { assert.ok(pm && pm.ritmo >= 0.85 && pm.ritmo <= 1.1, rot + ': ritmo ' + (pm && pm.ritmo)); assert.ok(pm.atual >= pm.realizado && pm.realizado > 0, rot + ': plano menor que o realizado'); };
(async () => {
  const cen = JSON.parse(H.current().text('dados/cenario')); plausivel(cen.bases.oee.exports.planoMes, 'cenário guardado'); console.log('ok cenário guardado: ritmo ' + cen.bases.oee.exports.planoMes.ritmo);
  const srv = server(); await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(require('./chromium.cjs')()), pagina = encodeURI(H.registry().find(m => m.id === 'oee').file);
  try {
    // aberta dias depois, sem refazer o cenário (antes: 7% no dia 15 e 4% no dia 28): o plano anda com a data
    for (const dia of ['2027-01-01', '2027-01-04', '2027-01-15', '2027-01-17', '2027-01-28', '2027-01-31', '2027-02-10', '2027-03-01']) {
      const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(); await p.clock.setFixedTime(new Date(dia + 'T18:20:00Z'));
      await p.goto(`http://127.0.0.1:${srv.address().port}/__modulos__/${pagina}?demo=cenario-plano`); await p.waitForFunction(() => window.vacPagina?.pronto());
      const pm = await p.evaluate(() => Exports.build(db()).planoMes); plausivel(pm, 'aberta em ' + dia); console.log(`ok aberta em ${dia}: ritmo ${pm.ritmo}`); await ctx.close();
    }
    for (const dia of ['2027-01-01', '2027-01-02', '2027-01-15', '2027-01-31', '2027-02-28', '2026-11-01']) {
      const ctx = await b.newContext({ timezoneId: 'America/Sao_Paulo' }), p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); await p.clock.setFixedTime(new Date(dia + 'T18:20:00Z'));
      await p.goto(`http://127.0.0.1:${srv.address().port}/__modulos__/${pagina}?demo=cenario-plano`); await p.waitForFunction(() => window.vacPagina?.pronto());
      const plano = () => p.evaluate(() => Exports.build(db()).planoMes), faz = () => p.evaluate(COMPLEMENTO, ['oee', 'cenario-plano', 0]);
      await faz(); const um = await plano(); await faz(); const dois = await plano(); plausivel(um, dia); assert.deepEqual(dois, um, dia + ': refazer muda'); assert.ok(um.diasDisponiveis >= 24, dia + ': mês inteiro'); assert.deepEqual(erros, []);
      console.log(`ok ${dia}: plano ${um.atual}, realizado ${um.realizado}, ${um.diasDecorridos} de ${um.diasDisponiveis} dias, ritmo ${um.ritmo}`); await ctx.close();
    }
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error('FALHA cenario-plano:', e.message); process.exit(1); });
