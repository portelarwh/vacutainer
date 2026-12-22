// P0 (juiz da coordenação, 22/12/2026, achado no Gel): campo marcado inteiro pelo Tab; a tela é refeita (a outra estação grava ou a
// própria gravação termina) e o foco volta: digitar tem de substituir o valor todo, nunca somar dígitos (2 sobre 1 virar 21 ou 281).
// Casos na hora do Lançamento: outra estação grava um valor mais longo ou mais curto no campo marcado; a própria gravação termina
// com a próxima hora marcada pelo Enter.
// 4 e 5 abaixo do limite (1 → 18 e vazio → 18); 6 e 7 o primeiro dígito igual ao gravado (1-2 sobre 1). Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(700); };
  const abrirTurno = async (p, t) => { for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return; await p.f.click(`[data-trturno="${t}"]`).catch(() => { }); await p.f.waitForTimeout(400); } };
  await A.bringToFront();
  const t = await A.f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  await abrirTurno(A, t); await abrirTurno(B, t);
  const dia = await A.f.evaluate(() => curDay().id);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const val = async id => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia).shifts.flatMap(s => s.intervals).find(i => i.id === id).good;
  const poe = (id, v) => B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, id, v]);
  const fail = [];
  const caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  const noAlvo = id => A.f.evaluate(id => { const e = document.activeElement; return !!(e && e.dataset && e.dataset.good === id); }, id);
  const tabAte = async id => { for (let i = 0; i < 8 && !(await noAlvo(id)); i++) { await A.keyboard.press('Tab'); await A.f.waitForTimeout(120); } };
  const tabPara = async (antes, id) => { await A.f.locator(`input[data-good="${antes}"]`).click(); await tabAte(id); await A.f.waitForTimeout(200);
    return A.f.evaluate(id => { const e = document.activeElement; return { no: e && e.dataset.good === id, tudo: e && e.selectionStart === 0 && e.selectionEnd === e.value.length }; }, id); };

  // 1 outra estação grava um valor mais longo no campo marcado pelo Tab; a tela é refeita; digitar 2 tem de gravar 2
  const h1 = ids[4];
  await poe(h1, 1000); await grava(B); await reler(A); await abrirTurno(A, t);
  let m = await tabPara(ids[3], h1);
  await poe(h1, 180000); await grava(B); await reler(A);
  const depois = await A.f.evaluate(() => { const e = document.activeElement; return { v: e && e.value, s: e && e.selectionStart, f: e && e.selectionEnd, good: e && e.dataset.good }; });
  await A.keyboard.type('2'); const digitado1 = await A.f.locator(`input[data-good="${h1}"]`).inputValue(); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  const avisos1 = await A.f.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent).join(' | ').slice(0, 160));
  console.log('  caso 1: o campo ficou "' + digitado1 + '" depois de digitar 2; avisos: ' + avisos1);
  caso(m.no && m.tudo && (await val(h1)) === 2000, '1 Tab marca "1", outra estação grava 180, a tela é refeita, digitar 2 grava 2 (' + (await val(h1)) + ', foco ' + JSON.stringify(depois) + ')');

  // 2 a própria gravação de outro campo termina com o próximo campo marcado pelo Tab: digitar 7 grava 7
  const h2 = ids[6], h2a = ids[5];
  await reler(A); await abrirTurno(A, t);
  await A.f.locator(`input[data-good="${h2a}"]`).click(); await A.keyboard.press('Control+A'); await A.keyboard.type('31'); await A.keyboard.press('Enter');   /* Enter grava e passa para a próxima hora, marcada inteira */
  await quieto(A); await A.f.waitForTimeout(500);
  const no2 = await A.f.evaluate(() => { const e = document.activeElement; return { good: e && e.dataset.good, tudo: e && e.selectionStart === 0 && e.selectionEnd === e.value.length }; });
  await A.keyboard.type('7'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  caso((await val(h2a)) === 31000 && (await val(h2)) === 7000, '2 a própria gravação termina com o campo marcado: digitar 7 grava 7 (' + (await val(h2a)) + ', ' + (await val(h2)) + ', foco ' + JSON.stringify(no2) + ')');

  // 3 outra estação grava um valor mais curto no campo marcado (180 → 9): digitar 4 grava 4
  const h3 = ids[7];
  await poe(h3, 180000); await grava(B); await reler(A); await abrirTurno(A, t);
  m = await tabPara(ids[6], h3);
  await poe(h3, 9000); await grava(B); await reler(A);
  await A.keyboard.type('4'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  caso(m.no && (await val(h3)) === 4000, '3 Tab marca "180", outra estação grava 9, digitar 4 grava 4 (' + (await val(h3)) + ')');
  // 4 abaixo do limite de plausibilidade (o caso que grava errado): Tab marca "1", outra estação grava 18, digitar 2 grava 2 (antes 28)
  const h4 = ids[1];
  await poe(h4, 1000); await grava(B); await reler(A); await abrirTurno(A, t);
  m = await tabPara(ids[0], h4);
  await poe(h4, 18000); await grava(B); await reler(A);
  await A.keyboard.type('2'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  caso(m.no && (await val(h4)) === 2000, '4 Tab marca "1", outra estação grava 18, digitar 2 grava 2, não 28 (' + (await val(h4)) + ')');

  // 5 campo vazio com o foco: outra estação grava 18, digitar 2 grava 2 (não 218)
  const h5 = ids[2];
  await poe(h5, null); await grava(B); await reler(A); await abrirTurno(A, t);
  m = await tabPara(ids[1], h5);
  await poe(h5, 18000); await grava(B); await reler(A);
  await A.keyboard.type('2'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  caso(m.no && (await val(h5)) === 2000, '5 campo vazio com o foco, outra estação grava 18, digitar 2 grava 2, não 218 (' + (await val(h5)) + ')');
  // 6 primeiro dígito igual ao gravado (1-2 sobre 1; 123 mil passaria do limite da hora): Tab marca "1", digita 1, outra estação grava OUTRA hora
  //   (a tela é refeita), digita 2: grava 12 (no Gel, 1-2-3 virou 231)
  const h6 = ids[3];
  await poe(h6, 1000); await grava(B); await reler(A); await abrirTurno(A, t);
  m = await tabPara(ids[2], h6);
  await A.keyboard.type('1');
  await poe(ids[5], 77000); await grava(B); await reler(A);
  await A.keyboard.type('2'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  caso(m.no && (await val(h6)) === 12000, '6 Tab marca "1", digita 1, a tela é refeita, digita 2: grava 12 (' + (await val(h6)) + ')');

  // 7 o mesmo com a outra estação gravando 8 NESTE campo depois do 1 digitado: os dígitos nunca se misturam com os dela (82 ou 18)
  const h7 = ids[2];
  await poe(h7, 1000); await grava(B); await reler(A); await abrirTurno(A, t);
  m = await tabPara(ids[1], h7);
  await A.keyboard.type('1');
  await poe(h7, 8000); await grava(B); await reler(A);
  await A.keyboard.type('2'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  const v7 = await val(h7), cls7 = await A.f.locator(`input[data-good="${h7}"]`).evaluate(e => e.value + (e.classList.contains('nao-gravado') ? ' (não gravado)' : ''));
  caso(m.no && [8000, 2000, 12000].includes(v7), '7 Tab marca "1", digita 1, outra estação grava 8 no mesmo campo, digita 2: nada de dígitos misturados com os da outra estação, nem 82 nem 18 (' + v7 + ', campo ' + cls7 + ')');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
  console.log('ok producao-tab-marcado');
});
