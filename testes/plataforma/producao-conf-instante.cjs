// PROD-CONF-MENOR (3) e (4), 25/12/2026. Duas estações na mesma pasta; dados fictícios (OPFS).
// (4) A releitura traz o que a outra estação gravou e a pessoa sai do campo antes de a tela se redesenhar (o quadro seguinte): a confirmação
//     compara com o que a tela ainda mostra; avisa e não grava por cima. Confirmar de novo grava. Vale para hora e observação do dia.
//     Sem ninguém ter mudado o campo, a mesma saída do campo grava direto.
// (3) O status do topo acompanha a base com um campo em edição (tela adiada): situação, revisão, "gravação pendente" e o rodapé.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs'), turnosNaTela = require('./turnos-na-tela.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  let falhas = 0; const caso = (ok, t, x) => { console.log((ok ? 'ok ' : 'VERMELHO ') + t + (ok ? '' : ' · ' + JSON.stringify(x))); if (!ok) falhas++; };
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000, polling: 100 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(700); };
  const dia = await A.f.evaluate(() => curDay().id), noDia = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia);
  const abrirTurno = async (p, t) => { for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } };
  await A.bringToFront(); const t = (await turnosNaTela(A.f))[0]; await abrirTurno(A, t);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const lerHora = async id => (await noDia()).shifts.flatMap(s => s.intervals).find(i => i.id === id).good;
  /* digita no campo de A e sai dele no instante em que a releitura termina, antes do quadro que redesenha a tela */
  const saiNaReleitura = async (sel, txt) => { await A.f.locator(sel).first().click(); await A.keyboard.press('Control+A'); await A.keyboard.type(txt);
    const r = await A.f.evaluate(async sel => { document.querySelectorAll('#toasts .toast').forEach(x => x.remove()); const el = document.querySelector(sel); let r = null;
      Store.on(w => { if (w === 'reloaded' && !r) { r = { adiado: !!App.renderAdiado, telaVelha: Store.S.dbTela !== Store.S.db }; el.blur(); } });
      await Store.checkExternal(); await new Promise(x => setTimeout(x, 600)); return { ...r, avisos: [...document.querySelectorAll('#toasts .toast')].map(x => x.textContent), valor: (document.querySelector(sel) || {}).value }; }, sel);
    await grava(A); return r; };
  const C = [
    ['hora', `input[data-good="${ids[1]}"]`, () => B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 43000), [dia, ids[1]]), () => lerHora(ids[1]), 43000, '24', 24000],
    ['observação do dia', '[data-dayf="note"]', () => B.f.evaluate(d => Actions.setDayField(d, 'note', 'observação da B'), dia), async () => (await noDia()).note, 'observação da B', 'observação da A', 'observação da A'],
  ];
  for (const [nome, sel, deB, le, vB, txt, vA] of C) {
    await reler(B); await deB(); await grava(B);
    const r = await saiNaReleitura(sel, txt), v = await le();
    caso(r.telaVelha && !r.adiado, '4 ' + nome + ': o campo saiu entre a releitura e o redesenho', r);
    caso(v === vB && r.avisos.some(x => /Outra estação gravou/.test(x)) && r.valor === txt, '4 ' + nome + ': avisa, não grava por cima e o digitado fica no campo', { v, r });
    if (v === vB) { await A.f.locator(sel).first().click(); await A.keyboard.press('Enter'); await A.f.waitForTimeout(500); await grava(A); caso(await le() === vA, '4 ' + nome + ': confirmar de novo grava o digitado', await le()); }
  }
  /* a outra estação mudou outra coisa: grava direto, sem aviso */
  await reler(B); await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 41000), [dia, ids[2]]); await grava(B);
  const r0 = await saiNaReleitura(`input[data-good="${ids[1]}"]`, '26'), v0 = await lerHora(ids[1]);
  caso(v0 === 26000 && !r0.avisos.some(x => /Outra estação gravou/.test(x)), '4 outra hora mudou: a saída do campo grava direto', { v0, r0 });

  /* (3) com um campo em edição, a cada mudança do Store o topo mostra a situação do momento */
  await reler(A); await A.f.locator(`input[data-good="${ids[3]}"]`).click(); await A.keyboard.press('Control+A'); await A.keyboard.type('2');
  await reler(B); await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 42000), [dia, ids[2]]); await grava(B);
  const s = await A.f.evaluate(async d => {
    const ruins = [], vistos = new Set(), olha = onde => { const S = Store.S, p = document.getElementById('stPill').textContent, esp = BASE_ST[S.status][1] + (S.mode === 'pasta' ? ` · rev ${S.db.databaseVersion}` : ''), pend = !!document.querySelector('#stBase .pend'), rod = document.getElementById('lcSalvo').textContent; vistos.add(S.status);
      if (p !== esp || pend !== !!S.dirty || rod !== CabDia.salvo()) ruins.push({ onde, p, esp, pend, dirty: S.dirty, rod }); };
    const espera = async (ms, onde) => { for (let i = 0; i < ms / 20; i++) { await new Promise(r => setTimeout(r, 20)); olha(onde); } };
    await Store.checkExternal(); await espera(300, 'releitura'); const adiado = App.renderAdiado;
    Actions.setDayField(d, 'gapJustification', 'justificativa fictícia'); Store.S.focoConfirmado = null;   /* a alteração veio de fora do campo em edição */
    await espera(300, 'alteração'); await Store.flush(); await espera(1200, 'gravação');
    return { ruins, vistos: [...vistos], adiado, aindaAdiado: App.renderAdiado };
  }, dia);
  caso(s.adiado && s.aindaAdiado && !s.ruins.length && s.vistos.includes('salvo'), '3 com um campo em edição, o topo e o rodapé acompanham a base (' + s.vistos.join(', ') + ')', { ...s, ruins: s.ruins.slice(0, 4), n: s.ruins.length });
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)');
  console.log('ok producao-conf-instante');
});
