// Linha 360° · defeitos menores (25/12/2026), na tela, com pasta fictícia: VIRA-LIMITE (verificação nova na troca de turno). Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
duas('linha', 'Módulo Linha 360°', async A => {
  const { f, p } = A; await f.waitForFunction(() => Store.perm && Store.baseFound); await p.waitForTimeout(3000);
  await caso('VIRA-LIMITE: a verificação nova digitada fica quando o turno e o dia viram', async () => {
    await f.evaluate(() => ir('checklists')); const s = '#fChk [name="titulo"]'; await f.locator(s).click(); await p.keyboard.type('Conferir pressão'); await f.locator('#fChk [name="posto"]').focus(); await f.selectOption('#fChk [name="posto"]', { index: 1 }); await f.evaluate(() => document.activeElement.blur());
    const t = await f.locator('#ckTurno').inputValue(), posto = await f.locator('#fChk [name="posto"]').inputValue();
    await p.clock.setFixedTime(new Date('2026-11-17T02:00:00Z')); await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await f.evaluate(() => { document.querySelector('#fChk').__velho = 1; vacPagina.periodo({ from: '2026-11-01', to: '2026-11-17', turno: '' }, ''); }); await f.waitForFunction(() => !document.querySelector('#fChk').__velho);
    assert.notEqual(await f.locator('#ckTurno').inputValue(), t, 'o turno não virou'); assert.equal(await f.locator(s).inputValue(), 'Conferir pressão'); assert.equal(await f.locator('#fChk [name="posto"]').inputValue(), posto); });
  assert.deepEqual(A.erros, []);
  if (falhas.length) process.exitCode = 1; else console.log('ok linha-menores');
}, ['A']).catch(e => { console.error(e); process.exitCode = 1; });
