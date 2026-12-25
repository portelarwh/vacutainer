// FOCO-VIRADA · o dia vira (a casca manda o período novo) com o cursor parado num filtro. Sem nada digitado e sem ninguém mexer, a tela entra no dia novo e o cursor volta ao filtro.
// Com texto digitado, com alguém mexendo ou com o cursor num campo de formulário, espera o foco sair, como antes. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 400)); } };
const MODS = [
  ['equip', 'Módulo Equipamentos', '#eqQ', () => { ir('equip'); }], ['paradas', 'Módulo Paradas', '#fQ', () => { App.go('eventos'); }], ['inic', 'Módulo Iniciativas / Ações', '#fQ', () => { ir('acoes'); }],
  ['linha', 'Módulo Linha 360°', '#eqBusca', () => { App.eqPainel = true; ir('mapa'); }], ['gel', 'Módulo Gestão de Gel', '#q2', () => { ui.tab = 'op'; render({ aba: true }); }], ['oee', 'Módulo Produção', '#ofQ', () => { App.route = 'plan'; renderNow(); }]];
(async () => { for (const [rota, titulo, Q, vai] of MODS) await abrir(rota, titulo, async (f, p, erros) => {
  await p.waitForTimeout(2500); let dia = 16;
  const tela = async () => { await f.evaluate(() => document.activeElement?.blur()); await f.evaluate(vai); await f.locator(Q).waitFor(); await p.waitForTimeout(500); };
  const vira = () => f.evaluate(d => { document.body.querySelectorAll('*').forEach(e => { e.__velho = 1; }); vacPagina.periodo({ from: '2026-11-01', to: '2026-11-' + d, turno: '' }); }, ++dia);
  const virou = Q => f.evaluate(Q => { const e = document.querySelector(Q); return !e || !e.__velho; }, Q), ate = async (Q, ms) => { for (let t = Date.now(); Date.now() - t < ms; await p.waitForTimeout(150)) if (await virou(Q)) return true; return false; };
  const est = () => f.evaluate(Q => [document.activeElement === document.querySelector(Q), document.querySelector(Q).value], Q);
  await caso(rota + ': cursor parado, nada digitado: o dia novo entra e o cursor volta', async () => { await tela(); await f.locator(Q).focus(); await p.waitForTimeout(1500); await vira(); assert.equal(await ate(Q, 2000), false, 'virou com a pessoa acabando de clicar'); assert.equal(await ate(Q, 9000), true, 'o dia não virou'); assert.deepEqual(await est(), [true, '']); await p.keyboard.type('AB'); await p.waitForTimeout(700); assert.deepEqual(await est(), [true, 'AB']); });
  await caso(rota + ': texto digitado no filtro: espera o foco sair, e o texto fica', async () => { await tela(); const c = f.locator(Q); await c.fill(''); await p.waitForTimeout(600); await c.focus(); await p.keyboard.type('EQUI'); await p.waitForTimeout(700); await vira(); assert.equal(await ate(Q, 7500), false, 'virou no meio da digitação'); await p.keyboard.type('P'); await p.waitForTimeout(700); assert.deepEqual(await est(), [true, 'EQUIP']);
    await vira(); await f.evaluate(() => document.activeElement.blur()); assert.equal(await ate(Q, 3000), true, 'não virou depois de sair do campo'); assert.equal((await est())[1], 'EQUIP'); await f.locator(Q).fill(''); await p.waitForTimeout(600); });
  if (rota === 'paradas') await caso('paradas: saiu do filtro na hora em que a tela se atualiza: a próxima visita começa sem nada digitado', async () => { await tela(); const c = f.locator(Q); await c.fill('EQUIP'); await p.waitForTimeout(600); await c.fill(''); await p.waitForTimeout(600);
    await f.evaluate(() => { document.activeElement.blur(); App.go('eventos'); }); await p.waitForTimeout(500); await c.focus(); await vira(); assert.equal(await ate(Q, 9000), true, 'o dia não virou'); });
  if (rota === 'paradas') await caso('paradas: alguém mexendo: espera', async () => { await tela(); await f.locator(Q).focus(); await p.waitForTimeout(1500); await vira(); for (let i = 0; i < 14; i++) { await p.mouse.move(300 + i * 9, 400); await p.waitForTimeout(500); assert.equal(await virou(Q), false, 'virou com a pessoa mexendo'); } assert.equal(await ate(Q, 9000), true); });
  if (rota === 'linha') await caso('linha: campo de formulário sem nada digitado: espera o foco sair', async () => { await f.evaluate(() => { App.tab = 'form'; render(); document.querySelector('#fmNovo').click(); }); await f.locator('#fmTitulo').click(); await vira(); assert.equal(await ate('#fmTitulo', 8000), false, 'virou com o cursor no formulário'); await f.evaluate(() => document.activeElement.blur()); assert.equal(await ate('#fmTitulo', 3000), true); });
  await caso(rota + ': sem erros na página', async () => assert.deepEqual(erros, []));
});
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok foco-virada');
})().catch(e => { console.error('FALHA foco-virada:', e.message); process.exit(1); });
