// Waste: outra estação grava enquanto a pessoa digita. O redesenho da aba não apaga o texto nem tira o foco; salvar grava o que estava na tela. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 300)); } }, ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) await x.f.waitForFunction(() => ST.mode === 'pasta');
    let n = 0;
    const outra = async () => {
      await B.f.evaluate(async n => { await syncNow(true); await commit('Configuração', b => { b.config.zz = n; }, 'zz'); }, ++n);
      await A.f.evaluate(() => syncNow(true)); assert.equal(await A.f.evaluate(() => B.config.zz), n, 'não leu a outra estação');
    };
    const aba = async t => { await A.f.evaluate(t => showTab(t), t); await A.p.waitForTimeout(80); };
    const abas = { painel: ['fProd', 'fComp', 'fBusca', 'tBusca'], importar: ['impOrd', 'impTxt'], relatorios: ['rOrd'], config: ['cfgUser', 'cfgGrupos', 'thFinAt', 'thPctCrit', 'thPiso', 'cfgMeta', 'cfgAlias', 'cfgTipos', 'cfgCausas'] };
    for (const [t, L] of Object.entries(abas)) for (const id of L) await caso(`${t} › ${id}: texto e foco ficam`, async () => {
      if (id === 'cfgUser') await A.f.evaluate(() => { window.__ses = ['vac.userId', 'vac.sessao'].map(k => [k, localStorage.getItem(k)]); __ses.forEach(([k]) => localStorage.removeItem(k)); });   // SESSAO-NOME: "Seu nome" só se digita sem sessão
      await aba(t); const e = A.f.locator('#' + id); assert.ok(await e.isVisible() && await e.isEnabled(), 'campo não aparece');
      await e.focus(); await A.p.keyboard.press('Control+End'); await A.p.keyboard.type('7'); await outra(); await A.p.keyboard.type('8'); await A.p.waitForTimeout(450); await outra(); await A.p.keyboard.type('9');
      const r = await A.f.evaluate(id => { const e = document.getElementById(id); return [e.value.slice(-3), document.activeElement === e]; }, id); assert.deepEqual(r, ['789', true]);
      await A.p.waitForTimeout(450); if (t === 'painel') { await e.fill(''); await A.p.waitForTimeout(450); } await A.f.evaluate(() => document.activeElement.blur());
      if (id === 'cfgUser') await A.f.evaluate(() => { __ses.forEach(([k, v]) => localStorage.setItem(k, v)); showTab('config'); });
    });
    await caso('salvar grava o que estava na tela e o campo volta a seguir a base', async () => {
      await aba('config'); await A.f.fill('#cfgTipos', 'tipo novo'); await A.f.fill('#thPiso', '777'); await outra();
      await A.f.evaluate(() => document.querySelector('#btnSaveTipos').click()); await A.f.waitForFunction(() => !ST.gravando);
      let d = await ler(); assert.equal(d.config.tipos, 'tipo novo'); assert.notEqual(d.config.thr.piso, 777); assert.equal(await A.f.inputValue('#thPiso'), '777', 'salvar um bloco apagou o outro');
      await A.f.evaluate(() => document.querySelector('#btnSaveCfg').click()); await A.f.waitForFunction(() => !ST.gravando);
      d = await ler(); assert.equal(d.config.thr.piso, 777); assert.equal(d.config.zz, n); await A.f.evaluate(() => document.activeElement.blur());
      await B.f.evaluate(async () => { await syncNow(true); await commit('Configuração', b => { b.config.tipos = 'da outra'; b.config.thr.piso = 888; }); });
      await A.f.evaluate(() => syncNow(true)); assert.deepEqual([await A.f.inputValue('#cfgTipos'), await A.f.inputValue('#thPiso')], ['da outra', '888']);
    });
    await caso('trocar de aba descarta o que não foi salvo, como antes', async () => {
      await aba('config'); await A.f.fill('#cfgTipos', 'rascunho'); await aba('painel'); await aba('config'); assert.equal(await A.f.inputValue('#cfgTipos'), 'da outra');
    });
    assert.deepEqual([A.erros, B.erros], [[], []], 'erro de JavaScript');
    if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exitCode = 1; } else console.log('ok waste-digitacao');
  });
})().catch(e => { console.error(e); process.exit(1); });
