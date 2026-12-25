// Linha 360° · o redesenho que a pessoa não pediu (a base foi relida, a pasta conectou) não leva o que ela está fazendo (24/12/2026):
//  A · Plano do dia: Tempo e Pessoas, digitados e ainda não confirmados, ficam e valem ao sair do campo; o critério na tabela do catálogo não perde o foco
//  B · a rolagem de dentro da árvore do formulário A4 e das tabelas largas fica
//  C · arrasto de um ponto, de um posto ou de uma foto da planta: a tela espera soltar e o movimento é gravado
// Pasta fictícia (OPFS), dados fictícios. SO=regex roda só alguns casos.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { if (process.env.SO && !new RegExp(process.env.SO).test(n)) return; try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\n+/g, ' ').slice(0, 500)); } };
(async () => { await abrir('linha', 'Módulo Linha 360°', async (f, p, erros) => {
  await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store.saving); await p.waitForTimeout(1200);
  await f.evaluate(() => { window.__quieto = async () => { do { await new Promise(r => setTimeout(r, 50)); } while (Store.saving || Store._lendoN); }; window.__marca = () => { window.__velho = document.querySelector('#main').firstElementChild; }; });
  const marca = () => f.evaluate(() => __marca()), trocou = () => f.waitForFunction(() => !__velho.isConnected, null, { timeout: 15000 });
  /* outra estação grava (muda = o que ela muda na base) */
  const outra = (muda, arg) => f.evaluate(async ([muda, arg]) => { const b = await Store.ler(); if (muda) (0, eval)('(' + muda + ')')(b, arg); b.rev++; b.revId = 'outra-' + b.rev; await Store.escrever(b); vacAoVoltar(); await __quieto(); }, [muda ? muda.toString() : '', arg]);
  const FORMAS = { 'a base é relida': () => outra(), 'a pasta conecta': () => f.evaluate(async () => { await vacPagina.conectar(await parent.vacAppHost.safeFolder('linha')); }) };
  const plano = () => f.evaluate(() => { document.activeElement.blur(); App.tab = 'cil'; App.cil = App.cil || {}; render(); App.cil.sub = 'plano'; App.cil.plano = null; render(); });
  for (const [nome, fn] of Object.entries(FORMAS)) {
    for (const [campo, sel, v, le] of [['Tempo', '#cilPlTempo', '95', 'tempo'], ['Pessoas', '#cilPlPes', '4', 'pessoas']]) await caso(`A · Plano do dia, ${nome} com ${campo} digitado: fica, com o foco, e vale ao sair do campo`, async () => {
      await plano(); const c = f.locator(sel); await c.click(); await c.press('Control+a'); await p.keyboard.type(v); await marca(); await FORMAS[nome](); await trocou(); await p.waitForTimeout(300);
      assert.deepEqual(await f.evaluate(s => { const e = document.querySelector(s); return [e.value, e === document.activeElement]; }, sel), [v, true]); await c.press('Tab'); await p.waitForTimeout(200);
      assert.equal(await f.evaluate(k => String(App.cil.plano[k]), le), v); assert.equal(await c.inputValue(), v); });
    await caso(`A · catálogo da limpeza, ${nome} com o critério em digitação na tabela: texto, foco e cursor ficam`, async () => { await f.evaluate(() => { document.activeElement.blur(); App.tab = 'cil'; render(); App.cil.sub = 'catalogo'; App.cil.catAberto = true; render(); }); const s = 'tr[data-cilit="LIM-01"] [data-c=crit]', c = f.locator(s); await c.click(); await c.fill('Sem residuo visivel'); await c.evaluate(e => e.setSelectionRange(3, 3)); await marca(); await FORMAS[nome](); await trocou(); await p.waitForTimeout(300);
      assert.deepEqual(await f.evaluate(s => { const e = document.querySelector(s); return [e.value, e === document.activeElement, e.selectionStart]; }, s), ['Sem residuo visivel', true, 3]); await p.keyboard.type('!'); assert.equal(await c.inputValue(), 'Sem! residuo visivel'); await f.evaluate(() => { cilRascFim('cat'); render(); }); });
  }
  await caso('sem erro na página', async () => assert.deepEqual(erros, []));
});
  if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok linha-redesenho');
})().catch(e => { console.error(e.message); process.exit(1); });
