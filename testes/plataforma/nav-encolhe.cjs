// NAV-ENCOLHE: com a página um pouco rolada, o dia vazio encolhia o quadro 700 ms depois, a rolagem recuava sozinha e o segundo clique em "Dia anterior", no mesmo ponto
// da tela, caía no "Voltar" da casca e saía do Lançamento. A página não pode rolar sozinha embaixo do ponteiro; voltando ao topo, a folga some.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, erros }) => {
  const f = A.f, est = () => A.evaluate(() => { const q = document.querySelector('.module-frame.active iframe, iframe.active, .frames-area iframe'); return { y: Math.round(scrollY), q: q.clientHeight, pag: document.documentElement.scrollHeight }; });
  await A.setViewportSize({ width: 1440, height: 1000 }); await A.bringToFront(); await A.waitForTimeout(1200);
  await f.evaluate(() => { window.__cont = () => document.documentElement.scrollHeight; });
  const dia = () => f.evaluate(() => App.sel.date), ini = await dia(); await A.evaluate(() => window.scrollTo(0, 70)); await A.waitForTimeout(300); const a = await est(); assert.equal(a.y, 70, 'a página do dia com dados não rola 70 px: ' + JSON.stringify(a));
  const seta = async () => { const c = await f.locator('[data-dnav="-1"]:visible').first().boundingBox(); return [c.x + c.width / 2, c.y + c.height / 2]; }, rota = await f.evaluate(() => App.route);
  const clica = async (pt, n) => { await A.mouse.click(...pt); await A.waitForTimeout(1300); assert.equal(await f.evaluate(() => App.route), rota, n + ': saiu do Lançamento'); const e = await est(); assert.equal(e.y, 70, `${n}: a página rolou sozinha ${JSON.stringify(e)}`); return dia(); };
  const p1 = await seta(), d1 = await clica(p1, '1º clique'); assert.notEqual(d1, ini); await clica(p1, '2º clique no mesmo ponto');   // a seta do dia com dados fica um pouco mais à direita (Produção): o 2º clique pode cair na data, sem efeito
  const p2 = await seta(), dias = [await dia()]; for (let i = 0; i < 3; i++) dias.push(await clica(p2, `dia vazio, clique ${i + 1}`)); assert.equal(new Set(dias).size, 4, 'cada clique muda um dia: ' + dias.join(', '));
  await A.evaluate(() => window.scrollTo(0, 0)); await A.waitForTimeout(1000); const t = await est(); assert.ok(t.q < a.q, 'no topo, a folga some: ' + JSON.stringify([a, t])); assert.ok(t.q <= 361, `no topo, o quadro volta à altura mínima (360 px): ${t.q}`);
  assert.deepEqual(erros, { A: [], B: [] }); console.log('ok nav-encolhe', JSON.stringify([a, t]));
});
