// PROD-CLIQUE-REDESENHO (01/01/2027): na Produção, o redesenho que a pessoa não pediu (cadastro lido, base de outra estação, o próprio número que acabou de ser gravado) espera o botão do
// mouse soltar. Antes o botão apertado era trocado por outro e o navegador não emitia o clique: nada acontecia. Pasta OPFS, dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
duas('oee', 'Módulo Produção', async A => {
  const f = A.f, p = A.p; await f.waitForFunction(() => Store.S.cadDoc && !Store.S.saving && !Store.S.dirty, null, { timeout: 60000 });
  for (let i = 0, livre = 0; i < 40 && livre < 3; i++) { if (await f.locator('.overlay').count()) { livre = 0; await p.keyboard.press('Escape'); await f.evaluate(() => document.querySelector('.overlay [data-close]')?.click()); } else livre++; await p.waitForTimeout(300); }   /* diálogo de primeiro uso */
  await f.evaluate(async () => { const r = Store.S.backend.dir.raiz || Store.S.backend.dir; let d = r; for (const n of ['00. Backups', 'OEE']) d = await d.getDirectoryHandle(n, { create: true });
    const w = await (await d.getFileHandle('oee-vacutainer-base_2026-11-14_teste.json', { create: true })).createWritable(); await w.write(Store.snapshotText()); await w.close(); App.cfgSec = 'base'; App.route = 'config'; renderNow(); });
  const BRS = '[data-brs$="_teste.json"]', muda = (n, fn) => p.evaluate(async ([n, fn]) => { const h = await fixtureDir.getFileHandle(n), j = JSON.parse(await (await h.getFile()).text()); (0, eval)('(' + fn + ')')(j); const w = await h.createWritable(); await w.write(JSON.stringify(j)); await w.close(); }, [n, String(fn)]);
  /* o botão no lugar, desenhado, e o mouse em cima dele */
  const aperta = async sel => { const l = f.locator(sel).first(); await l.scrollIntoViewIfNeeded(); await l.click({ trial: true }); const q = await l.boundingBox(); await l.evaluate(b => { window.__b = b; }); await p.mouse.move(q.x + q.width / 2, q.y + q.height / 2); await p.mouse.down(); };
  const CHEGA = { 'cadastro novo': ['vacutainer-cadastros.json', j => { j.rev++; j.revId = 'r-teste-' + j.rev; }, () => Store.S.cadDoc.rev], 'base gravada por outra estação': ['oee-vacutainer-base.json', j => { j.databaseVersion++; j.saveId = 's-teste'; }, () => Store.S.baseVersion] };
  for (const [nome, [arq, fn, rev]] of Object.entries(CHEGA)) await caso(nome + ' com o botão Restaurar apertado: o clique vale e a tela se atualiza ao soltar', async () => {
    await f.locator(BRS).waitFor({ timeout: 20000 }); const r0 = await f.evaluate(rev); await muda(arq, fn); await aperta(BRS);
    await f.evaluate(() => Store.checkExternal()); await f.waitForFunction(([rev, r0]) => (0, eval)('(' + rev + ')')() !== r0, [String(rev), r0], { timeout: 20000 }); await p.waitForTimeout(300); await p.mouse.up();
    await f.locator('#rsOk').waitFor({ timeout: 15000 }); await f.waitForFunction(() => !__b.isConnected, null, { timeout: 5000 });   /* soltou: a tela foi redesenhada */
    assert.equal(await f.locator('#rsOk').count(), 1, 'um clique só'); await p.keyboard.press('Escape'); await f.locator('#rsOk').waitFor({ state: 'detached' }); });
  await caso('número digitado e, sem sair do campo, clique de 150 ms noutro turno: o número grava e o turno abre', async () => {
    await f.evaluate(() => { App.route = 'launch'; renderNow(); }); await f.locator('[data-modolanc="hh"]').click(); await f.locator('[data-trturno]').first().click(); await f.locator('input[data-good]:enabled:visible').first().waitFor({ timeout: 20000 });
    const g = f.locator('input[data-good]:enabled:visible').first(), id = await g.getAttribute('data-good'), outro = await f.evaluate(() => [...document.querySelectorAll('section.tl.tr-oculto')].map(s => s.dataset.tl).find(t => document.querySelector(`[data-trturno="${t}"]`))); assert.ok(outro, 'outro turno na tela');
    await g.click(); await p.keyboard.press('Control+A'); await p.keyboard.type('37'); await aperta(`[data-trturno="${outro}"]`); await p.waitForTimeout(150); await p.mouse.up();
    await f.waitForFunction(t => !document.querySelector(`section.tl[data-tl="${t}"]`).classList.contains('tr-oculto'), outro, { timeout: 5000 });
    assert.equal(await f.evaluate(id => Store.S.db.productionDays.flatMap(d => d.shifts.flatMap(s => s.intervals)).find(i => i.id === id).good, id), 37000); });
  await caso('o navegador não avisa que o botão soltou: a tela se atualiza em até 10 s', async () => {
    await f.evaluate(() => { App.cfgSec = 'base'; App.route = 'config'; renderNow(); }); await f.locator(BRS).waitFor({ timeout: 20000 }); await muda(...CHEGA['cadastro novo'].slice(0, 2)); await aperta(BRS);
    await f.evaluate(() => Store.checkExternal()); await p.waitForTimeout(1500); assert.equal(await f.evaluate(() => __b.isConnected), true, 'não esperou'); await f.waitForFunction(() => !__b.isConnected, null, { timeout: 12000 }); await p.mouse.up(); });
  await caso('sem erros na página', async () => assert.deepEqual(A.erros, []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok producao-clique-redesenho');
}, ['A']).catch(e => { console.error('FALHA producao-clique-redesenho:', e.message); process.exit(1); });
