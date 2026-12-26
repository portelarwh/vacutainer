// Ficha do Equipamentos (25/12/2026): o F5 volta ao equipamento que estava aberto, e não ao primeiro da lista; código que saiu do cadastro volta ao primeiro. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
duas('equip', 'Módulo Equipamentos', async A => {
  const { p } = A, quadro = async () => { const f = await (await p.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 }); return f; };
  const abre = f => f.evaluate(() => ir('equip')), on = f => f.locator('.eqi.on').getAttribute('data-eq');
  let f = await quadro(); await abre(f); await f.waitForSelector('.eqi.on'); const cods = await f.locator('.eqi').evaluateAll(l => l.map(x => x.dataset.eq)); assert.ok(cods.length > 2, 'poucos equipamentos'); assert.equal(await on(f), cods[0], 'primeira vez: o primeiro da lista');
  const alvo = cods[2]; await f.locator(`.eqi[data-eq="${alvo}"]`).click(); await f.waitForFunction(c => document.querySelector('.eqi.on')?.dataset.eq === c && !document.querySelector('.ficha.trocando'), alvo); await p.waitForTimeout(500);
  await p.reload(); f = await quadro(); await abre(f); await f.waitForSelector('.eqi.on'); assert.equal(await on(f), alvo, 'depois do F5'); console.log('ok F5 na ficha: mesmo equipamento');
  await f.evaluate(() => { App.eq = 'NAO-EXISTE'; render(); }); await p.reload(); f = await quadro(); await abre(f); await f.waitForSelector('.eqi.on'); assert.ok(cods.includes(await on(f)), 'código fora do cadastro não é guardado'); assert.deepEqual(A.erros, []); console.log('ok equip-ficha-f5');
}, ['A']).catch(e => { console.error(e); process.exitCode = 1; });
