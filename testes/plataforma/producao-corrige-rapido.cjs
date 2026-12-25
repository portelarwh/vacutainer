// PROD-CONF-MENOR (4), correção de 25/12/2026: a pessoa digita e corrige o mesmo campo antes de a tela se redesenhar (máquina lenta). O valor que
// ela mesma acabou de gravar não é "outra estação gravou". Aqui o redesenho é atrasado de propósito e a base da tela fica velha de dois jeitos:
// um valor recusado (a base volta ao que era) e a releitura de outra hora mudada por B. Vale para digitar (Enter, Tab), colar em várias horas e a
// observação do dia. Se B muda mesmo o campo depois, o aviso continua, com o último valor que a pessoa viu. Duas estações, dados fictícios (OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs'), turnosNaTela = require('./turnos-na-tela.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  let falhas = 0; const caso = (ok, t, x) => { console.log((ok ? 'ok ' : 'VERMELHO ') + t + (ok ? '' : ' · ' + JSON.stringify(x))); if (!ok) falhas++; };
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000, polling: 100 }), grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const dia = await A.f.evaluate(() => curDay().id), noDia = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia), hora = async id => (await noDia()).shifts.flatMap(s => s.intervals).find(i => i.id === id).good;
  await A.bringToFront(); const t = (await turnosNaTela(A.f))[0];
  for (let i = 0; i < 3 && !(await A.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t)); i++) { await A.f.click(`[data-trturno="${t}"]`); await A.f.waitForTimeout(300); }
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t), H = i => `input[data-good="${ids[i]}"]`, OBS = '[data-dayf="note"]';
  await A.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.__raf = window.requestAnimationFrame; window.__caf = window.cancelAnimationFrame; });
  const lento = v => A.f.evaluate(v => { window.requestAnimationFrame = v ? f => setTimeout(() => f(performance.now()), 6000) : __raf; window.cancelAnimationFrame = v ? clearTimeout : __caf; if (!v) renderNow(); __av.length = 0; }, v);
  const digita = async (s, v, tecla) => { await A.f.locator(s).first().click(); await A.keyboard.press('Control+A'); await A.keyboard.type(v); await A.keyboard.press(tecla); };
  const cola = (s, txt) => A.f.evaluate(([s, txt]) => { const d = new DataTransfer(); d.setData('text/plain', txt); const e = document.querySelector(s); e.focus(); e.dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }, [s, txt]);
  const velha = () => A.f.evaluate(() => Store.S.dbTela !== Store.S.db), avisos = () => A.f.evaluate(() => __av.splice(0).filter(x => /Outra estação gravou/.test(x)));
  /* a tela fica com a base velha: valor recusado, ou B grava outra hora e A relê */
  const recusa = () => A.f.evaluate(([d, id]) => { try { Actions.setIv(d, id, 'good', -5); } catch (e) { return; } throw new Error('aceitou negativo'); }, [dia, ids[1]]);
  const releitura = async n => { await B.f.evaluate(() => Store.checkExternal()); await B.f.waitForFunction(() => Store.S.dbTela === Store.S.db); await B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, ids[4], 40000 + n * 1000]); await grava(B); await A.f.evaluate(() => Store.checkExternal()); };
  let n = 0;
  for (const [como, prepara] of [['depois de um valor recusado', recusa], ['depois da releitura', () => releitura(++n)]]) {
    for (const tecla of ['Enter', 'Tab']) { await lento(true); await prepara(); await digita(H(1), '52', tecla); await digita(H(1), '0', tecla); const av = await avisos(); await grava(A); const v = await hora(ids[1]); await lento(false);
      caso(!av.length && v === 0, `hora, ${tecla}, ${como}: 52 e logo 0 grava 0, sem aviso falso`, { av, v }); }
    await lento(true); await prepara(); await cola(H(1), '51\n52'); await cola(H(1), '41\n42'); await digita(H(2), '43', 'Enter'); const av = await avisos(); await grava(A); const v = [await hora(ids[1]), await hora(ids[2])]; await lento(false);
    caso(!av.length && v.join() === '41000,43000', `colar em várias, ${como}: colar de novo e corrigir uma`, { av, v });
    await lento(true); await prepara(); await digita(OBS, 'primeira', 'Tab'); await digita(OBS, 'segunda', 'Tab'); const a2 = await avisos(); await grava(A); const o = (await noDia()).note; await lento(false);
    caso(!a2.length && o === 'segunda', `observação do dia, ${como}: corrigir logo grava`, { a2, o });
  }
  /* B muda mesmo o campo depois do valor da pessoa: avisa, com o último valor que ela viu */
  await lento(true); await releitura(++n); await digita(H(1), '52', 'Enter'); await grava(A); const tv = await velha();
  await B.f.evaluate(() => Store.checkExternal()); await B.f.waitForFunction(() => Store.S.dbTela === Store.S.db); await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 47000), [dia, ids[1]]); await grava(B); await A.f.evaluate(() => Store.checkExternal());
  await digita(H(1), '30', 'Enter'); const a3 = await avisos(); await grava(A); const v3 = await hora(ids[1]); await lento(false);
  caso(tv && v3 === 47000 && a3.some(x => /gravou 47.*tela mostrava 52/.test(x)), 'B mudou o mesmo campo depois: avisa e não grava por cima', { tv, v3, a3 });
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript'); assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)'); console.log('ok producao-corrige-rapido');
}).catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
