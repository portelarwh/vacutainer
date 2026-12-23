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
  /* conteúdo que encolhe muito (3000 para 700 px): a tela não fica quase vazia, e a posição guardada para o Voltar existe de verdade */
  await A.setViewportSize({ width: 1440, height: 900 }); await A.evaluate(() => { const o = window.vacAppHost.resize; window.__tam = h => o('oee', h); window.vacAppHost.resize = () => { }; });   /* só as alturas do teste valem */
  const tam = h => A.evaluate(h => window.__tam(h), h);
  await tam(3000); await A.waitForTimeout(200); await A.evaluate(() => window.scrollTo(0, 600)); await A.waitForTimeout(200); await tam(700); await A.waitForTimeout(1200);
  const g = await A.evaluate(() => { const r = document.querySelector('.frames-area iframe').getBoundingClientRect(); return { h: Math.round(r.height), vazio: Math.round(innerHeight - r.top - 700) }; }); assert.ok(g.h <= 702 && g.vazio <= 300, 'tela quase vazia: ' + JSON.stringify(g));
  await tam(1400); await A.waitForTimeout(200); await A.evaluate(() => window.scrollTo(0, 200)); await A.waitForTimeout(200); const y0 = await A.evaluate(() => scrollY); await tam(760); await A.waitForTimeout(1200); assert.equal(await A.evaluate(() => scrollY), y0, 'recuo pequeno: a rolagem fica');
  /* a folga some ao sair da página: a posição guardada (F5, Voltar) é a que existe sem ela */
  const nat = await A.evaluate(() => { const q = document.querySelector('.frames-area iframe'); return Math.max(0, document.documentElement.scrollHeight - (q.clientHeight - 760) - innerHeight); }); assert.ok(nat < y0 - 20, 'o caso não tem folga: ' + nat);
  const vacY = await A.evaluate(() => { dispatchEvent(new Event('pagehide')); return history.state.vacY; }); assert.ok(Math.abs(vacY - nat) <= 2, `guardou ${vacY}, que não existe sem a folga (${nat})`);
  await A.evaluate(() => { location.hash = '#/perdas'; }); await A.waitForTimeout(1500); await A.goBack(); await A.waitForTimeout(2500); const v = await A.evaluate(() => Math.round(scrollY)); assert.ok(Math.abs(v - nat) <= 2, `o Voltar insistiu em ${v} (existe ${nat})`);
  assert.deepEqual(erros, { A: [], B: [] }); console.log('ok nav-encolhe', JSON.stringify([a, t]));
});
