// CONFERE-GRAVANDO (28/12/2026) · Concluir turno e Segurança e qualidade com uma gravação presa na pasta. A conferência espera a gravação em curso, dentro dos mesmos 10 s; "Turno concluído"
// e "✓ Salvo" só com a gravação confirmada na pasta; guardado aqui e ainda não na pasta é dito assim. Se outra estação concluiu antes, a tela diz quem foi e nada é regravado.
// Antes: a conferência voltava sem ler, a tela dizia "Turno concluído" na hora e a base seguia em lançamento. A pasta fica presa e é solta pelo teste. Modo normal, OPFS, dados fictícios; 2 estações.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const f = A.f, g = B.f, falhas = [], BASE = 'oee-vacutainer-base.json';
  for (const x of [f, g]) await x.evaluate(BASE => {
    const P = FileSystemFileHandle.prototype, gf = P.getFile, cw = P.createWritable; window.__t = [];
    P.getFile = async function () { if (this.name === BASE && window.__porta) { window.__presa = true; await window.__porta; } return gf.call(this); };
    P.createWritable = async function (...a) { if (this.name.startsWith('oee-vacutainer-base') && window.__portaW) { window.__presa = true; await window.__portaW; } return cw.apply(this, a); };
    new MutationObserver(m => m.forEach(x => x.addedNodes.forEach(n => window.__t.push(n.textContent)))).observe(document.querySelector('#toasts'), { childList: true });
  }, BASE);
  const prende = (n = '__porta') => f.evaluate(n => { window.__presa = false; window[n] = new Promise(r => { window.__abre = r; }); }, n), solta = () => f.evaluate(() => { const a = window.__abre; window.__porta = window.__portaW = window.__abre = null; if (a) a(); });
  const presa = () => f.waitForFunction(() => window.__presa), ditos = (x = f) => x.evaluate(() => window.__t.join(' | ')), disse = (re, x = f) => x.waitForFunction(s => new RegExp(s).test(window.__t.join(' | ')), re.source, { timeout: 25000 }).catch(async () => { throw new Error('não disse ' + re + '; disse: ' + await ditos(x)); });
  const quieto = x => x.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 40000 });
  const D = await f.evaluate(() => curDay().date), T = await f.evaluate(d => { const p = db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac').shifts.find(p => !p.summary); return { s: p.shiftId, id: p.id }; }, D);
  const noArq = async () => (await arquivo(BASE)).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac').shifts.find(p => p.id === T.id);
  /* turno de volta a "em lançamento", direto no arquivo, com a versão adiante; as duas estações releem */
  const zera = async () => { await solta(); await quieto(f); await quieto(g); await A.evaluate(async ([D, BASE]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'), h = await d.getFileHandle(BASE), b = JSON.parse(await (await h.getFile()).text());
    for (const x of b.productionDays) if (x.date === D) { x.status = 'em lançamento'; for (const p of x.shifts) { p.status = 'em lançamento'; delete p.submitted; delete p.sqdcp; p.note = ''; } } b.databaseVersion++; b.saveId = 'z' + b.databaseVersion; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, [D, BASE]);
    for (const x of [f, g]) await x.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); App.rascunhos = null; await Store.checkExternal(); window.__t = []; }); };
  const abre = async (x = f) => { await x.evaluate(([d, s]) => { App.opSel = { date: d, shiftId: s }; App.route = 'shift'; renderNow(); }, [D, T.s]); await x.locator('.sq-ocorrencias [data-sq-salvar]').waitFor(); };
  const preenche = async (r, x = f) => { await x.selectOption('.sq-ocorrencias [data-sq-resp="acidente"]', 'sim'); await x.fill('.sq-ocorrencias [data-sq-qtd="acidente"]', '2'); await x.fill('.sq-ocorrencias [data-sq-refs="acidente"]', r); await x.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao'); };
  const conclui = async (x = f) => { await x.click('#opDone'); await x.locator('#sdOk:enabled').click(); }, refs = () => f.inputValue('.sq-ocorrencias [data-sq-refs="acidente"]');
  const obs = async t => { await f.fill('#opNote', t); await f.locator('#opNote').blur(); await presa(); await f.waitForFunction(() => Store.S.saving); };
  const caso = async (n, fn) => { try { await A.bringToFront(); await zera(); await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700)); } };

  for (const [n, porta] of [['lendo', '__porta'], ['escrevendo', '__portaW']]) await caso('Concluir com a gravação anterior presa ' + n + ': avisa em 10 s, não diz concluído; com a pasta de volta, concluir de novo grava', async () => {
    await abre(); await preenche('GR-1'); await prende(porta); await obs('obs ' + n); await conclui();
    await disse(/não respondeu em 10 segundos.*O turno não foi concluído/); assert.doesNotMatch(await ditos(), /Turno concluído|registradas/); assert.equal(await refs(), 'GR-1'); assert.ok(!(await noArq()).submitted);
    await solta(); await quieto(f); assert.equal((await noArq()).note, 'obs ' + n); assert.ok(!(await noArq()).submitted, 'concluiu sozinho'); await conclui(); await disse(/Turno concluído/); const p = await noArq(); assert.ok(p.submitted, 'diz concluído sem estar na pasta'); assert.deepEqual(p.sqdcp.acidente.numeros, ['GR-1']); });
  await caso('Segurança e qualidade com a gravação anterior presa: sem "Salvo" até a pasta confirmar', async () => {
    await abre(); await preenche('GR-2'); await prende(); await obs('obs SQ'); await f.click('[data-sq-salvar]'); await f.evaluate(() => { renderNow(); }); assert.doesNotMatch(await ditos() + await f.locator('[data-sq-ult]').innerText(), /✓ Salvo|registradas\./);
    await solta(); await disse(/registradas/); assert.deepEqual((await noArq()).sqdcp.acidente.numeros, ['GR-2'], 'diz registradas sem estar na pasta'); await f.waitForFunction(() => /✓ Salvo/.test(document.querySelector('[data-sq-ult]').textContent)); });
  await caso('a outra estação concluiu durante a gravação presa: diz quem foi, sem conflito e sem regravar', async () => {
    await abre(); await preenche('GR-A'); await prende(); await obs('obs A'); await abre(g); await preenche('GR-B', g); await conclui(g); await disse(/Turno concluído/, g); await quieto(g); await conclui(); await solta();
    await disse(/já foi concluído por Pessoa Fictícia B/); assert.doesNotMatch(await ditos(), /Turno concluído/); assert.equal(await f.evaluate(() => !!Store.S.conflict), false); const p = await noArq(); assert.equal(p.submitted.by, 'Pessoa Fictícia B'); assert.deepEqual(p.sqdcp.acidente.numeros, ['GR-B']); });
  await caso('a pasta lê e não grava: diz que está guardado neste navegador e ainda não na base; depois grava', async () => {
    await abre(); await preenche('GR-3'); await prende('__portaW'); await f.click('[data-sq-salvar]'); await presa(); await f.evaluate(() => renderNow()); assert.match(await f.locator('[data-sq-ult]').innerText(), /^Ainda não gravado na base/);
    await disse(/Segurança e qualidade guardadas neste navegador, ainda não gravadas na base/); assert.doesNotMatch(await ditos(), /registradas/); assert.match(await f.locator('[data-sq-ult]').innerText(), /^Ainda não gravado na base/); await solta(); await quieto(f); assert.deepEqual((await noArq()).sqdcp.acidente.numeros, ['GR-3']);
    await prende('__portaW'); await conclui(); await presa(); await f.locator('.banner.pend', { hasText: 'Conclusão do turno ainda não gravada na base' }).waitFor(); await disse(/Conclusão do turno guardada neste navegador, ainda não gravada na base/); assert.doesNotMatch(await ditos(), /Turno concluído/); assert.ok(!(await noArq()).submitted);
    await solta(); await quieto(f); assert.ok((await noArq()).submitted); await f.locator('.banner.pend', { hasText: 'Turno enviado para conferência' }).waitFor(); });
  assert.deepEqual([erros.A, erros.B], [[], []]);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok prod-confere-gravando');
}).catch(e => { console.error(e); process.exit(1); });
