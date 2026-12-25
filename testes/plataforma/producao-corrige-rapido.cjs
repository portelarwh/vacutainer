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
  /* devolução do juiz (P2): só conta como visto o campo que ESTA aba gravou. B cria o objeto ou a lista que a tela de A ainda não tem; A grava
     outro campo dentro dele e depois mexe no de B, que na tela aparece vazio: avisa. Observação de lote, produção do dia e total do turno. */
  const emB = async f => { await B.f.evaluate(() => Store.checkExternal()); await B.f.waitForFunction(() => Store.S.dbTela === Store.S.db); await B.f.evaluate(f[0], f[1]); await grava(B); await A.f.evaluate(() => Store.checkExternal()); };
  const acao = (f, x) => A.f.evaluate(f, x).then(() => 'gravou', e => String(e.message).split('\n')[0]);
  await lento(false); await A.f.evaluate(() => { App.route = 'lots'; renderNow(); }); await A.f.waitForTimeout(600);
  const lotes = await A.f.evaluate(() => [...document.querySelectorAll('[data-lnote]')].map(e => e.dataset.lnote)), LN = l => `[data-lnote="${l}"]`, nota = async l => ((((await arquivo('oee-vacutainer-base.json')).server || {}).lotNotes || {})[l] || {}).text;
  assert.ok(lotes.length, 'um lote na página Lotes'); lotes[1] = 'LFIC99'; /* o outro lote: só há um na tela, A o anota pela ação da página */ assert.ok(!Object.keys((await arquivo('oee-vacutainer-base.json')).server?.lotNotes || {}).length, 'base sem observação de lote');
  await lento(true); await emB([l => { Srv.setLotNote(l, 'Nota de B'); }, lotes[0]]); const n0 = await acao(l => { Srv.setLotNote(l, 'Nota de A'); }, lotes[1]); await digita(LN(lotes[0]), 'Por cima', 'Tab'); const a4 = await avisos(); await grava(A);
  const n4 = [await nota(lotes[0]), await nota(lotes[1])]; const a5 = await acao(l => { Srv.setLotNote(l, 'Nota de A 2'); }, lotes[1]); await grava(A); const n5 = await nota(lotes[1]); await lento(false);
  caso(n0 === 'gravou' && n4.join() === 'Nota de B,Nota de A' && a4.length === 1 && /Nota de B/.test(a4[0]), 'lote que B anotou e a tela não mostrava: avisa e não grava por cima', { n4, a4 }); caso(a5 === 'gravou' && n5 === 'Nota de A 2', 'o lote que A anotou: corrigir logo grava, sem aviso', { a5, n5 });
  const dd = async () => (await noDia()).lancDia || {}, cat = await A.f.evaluate(() => (curDay().shifts.find(p => p.initialCatalogId) || {}).initialCatalogId || null);
  assert.ok((await dd()).good == null, 'dia sem produção do dia lançada');
  await lento(true); await emB([d => { Actions.setLancDia(d, 'good', 47000); }, dia]); const l0 = await acao(([d, c]) => { Actions.setLancDia(d, 'catalogId', c); }, [dia, cat]), l1 = await acao(d => { Actions.setLancDia(d, 'good', 30000); }, dia); await grava(A); const l2 = (await dd()).good;
  await A.f.evaluate(() => renderNow()); await emB([([d, id]) => { Actions.setIv(d, id, 'good', 38000); }, [dia, ids[4]]]);
  const l3 = [await acao(d => { Actions.setLancDia(d, 'good', 30000); }, dia), await acao(d => { Actions.setLancDia(d, 'good', 31000); }, dia)]; await grava(A); const l4 = (await dd()).good; await lento(false);
  caso(l0 === 'gravou' && /gravou 47/.test(l1) && l2 === 47000, 'produção do dia que B criou: A gravou o catálogo; a produção avisa', { l0, l1, l2 }); caso(l3.join() === 'gravou,gravou' && l4 === 31000, 'produção do dia, já vista: gravar e corrigir logo grava', { l3, l4 });
  /* a lista do turno: um dia novo, vazio, com o horário do cadastro */
  const T = await A.f.evaluate(() => { const x = new Date(curDay().date + 'T12:00:00Z'), vis = s => db().productionDays.some(z => !z.deleted && z.date === s && z.lineId === 'line_vac'); let y; do { x.setUTCDate(x.getUTCDate() - 1); y = x.toISOString().slice(0, 10); } while ([0, 6].includes(x.getUTCDay()) || vis(y));
    Actions.createDay(y, 'line_vac', pontoOee('line_vac')); const D = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), p = D.shifts.find(p => !p.summary), F = TotalTurno.faixa(D, p); return { d: D.id, ps: p.id, a: F.a, b: F.b }; });
  await grava(A); const tot = ([T, v]) => { Actions.lancarTotal(T.d, T.ps, [{ start: T.a, end: T.b, good: v }]); }, somaT = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === T.d).shifts.find(p => p.id === T.ps).intervals.filter(i => !i.deleted).reduce((x, i) => x + (i.good || 0), 0);
  await lento(true); await emB([tot, [T, 47000]]); const t0 = await acao(([d, p]) => { Actions.setShiftField(d, p, 'note', 'nota de A'); }, [T.d, T.ps]), t1 = await acao(tot, [T, 30000]); await grava(A); const t2 = await somaT(); await A.f.evaluate(() => { if (App.digitadoTela) App.digitadoTela.clear(); renderNow(); });
  await emB([([d, id]) => { Actions.setIv(d, id, 'good', 39000); }, [dia, ids[4]]]); const t3 = [await acao(tot, [T, 52000]), await acao(tot, [T, 53000])]; await grava(A); const t4 = await somaT(); await lento(false);
  caso(t0 === 'gravou' && /gravou 47/.test(t1) && t2 === 47000, 'total do turno que B lançou: A gravou a observação; o total avisa', { t0, t1, t2 }); caso(t3.join() === 'gravou,gravou' && t4 === 53000, 'total do turno: corrigir logo grava, sem aviso falso', { t3, t4 });
  /* P3: o aviso de scrap do turno sai em peças, não em mil */
  const sp = T.ps; await lento(true); await emB([([d, p]) => { Actions.setShiftField(d, p, 'scrap', 62); }, [T.d, sp]]); const s1 = await acao(([d, p]) => { Actions.setShiftField(d, p, 'scrap', 91); }, [T.d, sp]); await lento(false);
  caso(/gravou 62 peças .*mostrava (vazio|\d+ peças).*gravar 91 peças/.test(s1), 'scrap do turno: o aviso sai em peças', s1);
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript'); assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)'); console.log('ok producao-corrige-rapido');
}).catch(e => { console.error(e.message.slice(0, 1500)); process.exit(1); });
