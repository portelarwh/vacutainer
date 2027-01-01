// PROD-REDESENHO-OUTROS, devolução do juiz (#385, 23/12/2026): o que foi preenchido e não gravado pertence a um registro (dia, turno, linha,
// ordem, lote) e só volta para ele. Antes, a chave da tela não tinha o turno nem a data do "Lançar meu turno" e o rascunho era reposto pela
// posição do campo: trocar de turno ou de data levava o preenchido para o outro registro, e o Salvar ou o Concluir gravava nele.
//   1 SQ preenchida no dia D, troca a data: aviso de não salvo; o dia D2 mostra o dele e salvar nele não leva o acidente; ao voltar, o rascunho volta
//   2 SQ "Sim, 2" no 2º turno, clica no 1º (gravado "Não houve") e em Concluir turno: o 1º continua "Não houve"
//   3 gravação recusada da observação (e do scrap) no 1º turno, clica no 2º e Enter: nada vai para o 2º
//   4 "Turno atual" com rascunho de SQ: o turno sugerido mostra o dele
//   5 SQ com duas estações: Salvar avisa com o registro da outra e não mistura; Salvar de novo grava o seu
//   6 ordem (quantidade real) e lote (observação): a outra estação gravou outro valor, Tab avisa e não substitui; confirmar de novo grava
//   7 Concluir turno com o foco na observação: grava a observação no turno certo
//   9 trocar de linha com rascunho de SQ · 10 Fechar turno com o foco na observação do turno
//   11 hora extra incluída: o campo mostra o novo restante
//   8 Lançamento: SQ de um turno aberto, outro turno aberto antes dele na tela: o rascunho fica no seu turno
// Exclusivamente dados fictícios (pasta OPFS, prod-estacoes).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  const base = () => arquivo('oee-vacutainer-base.json');
  const avisos = p => p.f.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '));
  const limpaAvisos = p => p.f.evaluate(() => document.querySelectorAll('.toast').forEach(t => t.remove()));
  const fora = p => p.f.click('body', { position: { x: 5, y: 5 } });
  await A.bringToFront();
  const D = await A.f.evaluate(() => curDay().date);
  /* um segundo dia com turnos, na base: o anterior lançado mais próximo */
  const D2_ = await A.f.evaluate(d => { const L = db().productionDays.filter(x => !x.deleted && x.lineId === 'line_vac' && x.date < d && x.shifts.length > 1 && !x.shifts.some(p => p.summary)).map(x => x.date).sort(); return L.pop() || null; }, D);
  let D2v = D2_;
  if (!D2v) { D2v = await A.f.evaluate(d => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 1); const y = x.toISOString().slice(0, 10); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); return y; }, D); await grava(A); await reler(B); }
  const turnos = await A.f.evaluate(d => db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac').shifts.filter(p => !p.summary).map(p => ({ shiftId: p.shiftId, psId: p.id, nome: p.snap.name })), D);
  const D2 = D2v; assert.ok(D2 && turnos.length >= 2, 'cenário com dois dias e dois turnos (' + JSON.stringify({ D, D2, n: turnos.length }) + ')');
  const [t1, t2] = turnos;
  const sqDe = async (data, shiftId) => { const d = (await base()).productionDays.find(x => !x.deleted && x.date === data && x.lineId === 'line_vac'); const p = d && d.shifts.find(s => s.shiftId === shiftId); return (p && p.sqdcp) || {}; };
  const turno = async (p, data, shiftId) => { await p.f.evaluate(([d, s]) => { App.opSel = { date: d, shiftId: s }; App.route = 'shift'; renderNow(); }, [data, shiftId]); await p.f.waitForTimeout(400); };
  const caixa = p => p.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); if (!b) return null; const v = s => (b.querySelector(s) || {}).value;
    return { dia: b.dataset.sqDay, turno: b.dataset.sqTurno, aResp: v('[data-sq-resp="acidente"]'), aQtd: v('[data-sq-qtd="acidente"]'), aRefs: v('[data-sq-refs="acidente"]'), qResp: v('[data-sq-resp="qn"]') }; });
  const preenche = async (p, k, resp, qtd, refs) => { await p.f.selectOption(`.sq-ocorrencias [data-sq-resp="${k}"]`, resp); if (resp === 'sim') { await p.f.fill(`.sq-ocorrencias [data-sq-qtd="${k}"]`, String(qtd)); if (refs != null) await p.f.fill(`.sq-ocorrencias [data-sq-refs="${k}"]`, refs); } };
  const salvarSQ = async p => { await p.f.click('.sq-ocorrencias [data-sq-salvar]'); await p.f.waitForTimeout(800); await grava(p); };

  // 1 SQ preenchida no dia D (1º turno), troca a data para D2 pelo campo Data
  await turno(A, D, t1.shiftId); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 5, 'AC-FICT-9');
  await A.f.fill('#opDate', D2); await A.f.dispatchEvent('#opDate', 'change'); await A.f.waitForTimeout(600);
  const c1 = await caixa(A), av1 = await avisos(A), sq2a = await sqDe(D2, A.f && (await A.f.evaluate(() => App.opSel.shiftId)));
  caso(c1 && c1.aRefs !== 'AC-FICT-9' && c1.aQtd !== '5' && /não foi salv/i.test(av1), '1a trocar a data com SQ preenchida: o outro dia mostra o dele e há aviso de não salvo (' + JSON.stringify({ c1, av1: av1.slice(0, 160) }) + ')');
  await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao'); if (c1 && !c1.aResp) await A.f.selectOption('.sq-ocorrencias [data-sq-resp="acidente"]', 'nao'); await salvarSQ(A);
  const sh2 = await A.f.evaluate(() => App.opSel.shiftId), sq2 = await sqDe(D2, sh2);
  caso(!JSON.stringify(sq2.acidente || {}).includes('AC-FICT-9') && !(sq2.acidente && sq2.acidente.resposta === 'sim' && +sq2.acidente.quantidade === 5), '1b salvar no outro dia não leva o acidente (' + JSON.stringify({ antes: sq2a.acidente || null, depois: sq2.acidente || null }) + ')');
  await A.f.fill('#opDate', D); await A.f.dispatchEvent('#opDate', 'change'); await A.f.waitForTimeout(400); await A.f.evaluate(s => { App.opSel.shiftId = s; renderNow(); }, t1.shiftId); await A.f.waitForTimeout(400);
  const c1c = await caixa(A);
  caso(c1c && c1c.aResp === 'sim' && c1c.aQtd === '5' && c1c.aRefs === 'AC-FICT-9', '1c ao voltar ao dia e turno de origem, o rascunho volta (' + JSON.stringify(c1c) + ')');
  // grava "Não houve" nos dois do 1º turno de D (limpa o rascunho)
  await preenche(A, 'acidente', 'nao'); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao'); await salvarSQ(A);

  // 2 "Sim, 2" no 2º turno, clica no 1º e em Concluir turno
  await turno(A, D, t2.shiftId); await limpaAvisos(A); await preenche(A, 'acidente', 'sim', 2, 'AC-FICT-2');
  await A.f.click(`[data-opsh="${t1.shiftId}"]`); await A.f.waitForTimeout(600);
  const c2 = await caixa(A);
  await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(1200);
  await A.f.evaluate(() => document.querySelectorAll('.overlay [data-close], .overlay .btn:not(.primary)').forEach(b => { if (/Cancelar|Fechar|Voltar/.test(b.textContent)) b.click(); }));
  await grava(A); const sq1 = await sqDe(D, t1.shiftId);
  caso(c2 && c2.turno === t1.psId && c2.aResp === 'nao' && sq1.acidente && sq1.acidente.resposta === 'nao', '2 SQ do 2º turno não passa para o 1º no clique do turno nem no Concluir turno (' + JSON.stringify({ c2, acidente1: sq1.acidente }) + ')');
  // devolve o rascunho do 2º turno ao gravado
  await turno(A, D, t2.shiftId); await A.f.evaluate(() => { const s = document.querySelector('.sq-ocorrencias [data-sq-resp="acidente"]'); s.value = s.querySelector('option[selected]') ? s.querySelector('option[selected]').value : ''; s.dispatchEvent(new Event('change', { bubbles: true })); });
  await A.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); b.querySelectorAll('input,textarea').forEach(i => { i.value = i.defaultValue; }); renderNow(); });

  // 3 gravação recusada (observação e scrap do turno) no 1º turno, clica no 2º e Enter
  for (const [sel, campo, meu, dela] of [['#opNote', 'note', 'Nota de A no 1º', 'Nota de B no 1º'], ['#opScrap', 'scrap', '777', 333]]) {
    await turno(A, D, t1.shiftId); await turno(B, D, t1.shiftId); await limpaAvisos(A);
    if (!(await A.f.$(sel + ':not([disabled])'))) { console.log('aviso: ' + sel + ' indisponível no turno; caso 3 de ' + campo + ' não roda'); continue; }
    await A.f.click(sel); await A.keyboard.press('Control+A'); await A.keyboard.type(String(meu));
    await B.f.evaluate(([d, p, c, v]) => Actions.setShiftField(d, p, c, v), [await B.f.evaluate(dd => db().productionDays.find(x => !x.deleted && x.date === dd && x.lineId === 'line_vac').id, D), t1.psId, campo, dela]); await grava(B); await reler(A);
    await A.keyboard.press('Tab'); await A.f.waitForTimeout(600);
    const recusou = /Outra estação gravou/.test(await avisos(A));
    await A.f.click(`[data-opsh="${t2.shiftId}"]`); await A.f.waitForTimeout(600);
    const v2 = await A.f.evaluate(s => (document.querySelector(s) || {}).value, sel);
    await A.f.click(sel).catch(() => { }); await A.keyboard.press('Enter'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
    const d = (await base()).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac'), p2 = d.shifts.find(s => s.id === t2.psId), p1 = d.shifts.find(s => s.id === t1.psId);
    caso(recusou && v2 !== String(meu) && String(p2[campo] == null ? '' : p2[campo]).indexOf(String(meu)) < 0 && String(p1[campo]) === String(dela), '3 ' + campo + ': gravação recusada no 1º turno, clica no 2º e Enter: nada vai para o 2º e o 1º fica com o da outra (' + JSON.stringify({ recusou, v2, no2: p2[campo], no1: p1[campo] }) + ')');
  }

  // 4 "Turno atual" com rascunho de SQ
  const sug = await A.f.evaluate(() => suggestShift());
  const outro = sug.date === D ? (turnos.find(t => t.shiftId !== sug.shiftId) || t1) : t1;
  await turno(A, D, outro.shiftId); await limpaAvisos(A); await preenche(A, 'acidente', 'sim', 4, 'AC-FICT-4');
  await A.f.click('#opNow'); await A.f.waitForTimeout(600);
  const c4 = await caixa(A), sel4 = await A.f.evaluate(() => App.opSel);
  const mudou = sel4.date !== D || sel4.shiftId !== outro.shiftId;
  caso(!mudou || (c4 == null || (c4.aRefs !== 'AC-FICT-4' && c4.aQtd !== '4')), '4 "Turno atual" com rascunho de SQ: o turno sugerido mostra o dele (' + JSON.stringify({ mudou, sel4, c4 }) + ')');
  await turno(A, D, outro.shiftId); await A.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); b.querySelectorAll('input,textarea,select').forEach(i => { i.value = i.tagName === 'SELECT' ? ([...i.options].find(o => o.defaultSelected) || i.options[0]).value : i.defaultValue; }); renderNow(); });

  // 5 SQ com duas estações no mesmo turno
  await turno(A, D, t1.shiftId); await turno(B, D, t1.shiftId); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 3, 'AC-FICT-A');
  await preenche(B, 'acidente', 'sim', 2, 'AC-FICT-B'); await salvarSQ(B);
  await reler(A); await fora(A); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
  await A.f.click('.sq-ocorrencias [data-sq-salvar]'); await A.f.waitForTimeout(1200); await grava(A);
  const av5 = await avisos(A), s5 = await sqDe(D, t1.shiftId), c5 = await caixa(A);
  caso(/Outra estação/.test(av5) && /AC-FICT-B/.test(av5) && JSON.stringify(s5.acidente).includes('AC-FICT-B') && !JSON.stringify(s5.acidente).includes('AC-FICT-A') && c5.aQtd === '3' && c5.aRefs === 'AC-FICT-A', '5a SQ: a outra estação salvou o mesmo turno; Salvar avisa com o dela, nada é gravado nem misturado e o seu fica (' + JSON.stringify({ av5: av5.slice(0, 200), gravado: s5.acidente, c5 }) + ')');
  await limpaAvisos(A); await salvarSQ(A);
  const s5b = await sqDe(D, t1.shiftId);
  caso(JSON.stringify(s5b.acidente).includes('AC-FICT-A') && +s5b.acidente.quantidade === 3, '5b Salvar de novo grava o de A (' + JSON.stringify(s5b.acidente) + ')');

  // 6 ordem (quantidade real) e lote (observação) com a outra estação gravando o mesmo campo
  const mes = D.slice(0, 7);
  await A.f.evaluate(m => { App.planMonth = m; App.route = 'plan'; renderNow(); }, mes); await A.f.waitForTimeout(400);
  if (!(await A.f.$('[data-ord][data-f="qtyReal"]'))) {
    await B.f.evaluate(m => { const c = db().catalogs.find(x => x.active !== false); Actions.savePlan(m, PLAN_LINE, [{ catalogId: c.id, qty: 10000 }], 'teste', [{ order: '9000001', lot: 'LT-FICT-01', catalogId: c.id, code: c.code, qty: 10000 }]); }, mes);
    await grava(B); await reler(A); await A.f.evaluate(m => { App.planMonth = m; App.route = 'plan'; renderNow(); }, mes); await A.f.waitForTimeout(400);
  }
  const ordId = await A.f.$eval('[data-ord][data-f="qtyReal"]', e => e.dataset.ord);
  const qReal = async () => { for (const p of (await base()).monthPlans || []) for (const o of p.orders || []) if (o.id === ordId) return o.qtyReal; };
  await limpaAvisos(A); await A.f.click(`[data-ord="${ordId}"][data-f="qtyReal"]`); await A.keyboard.press('Control+A'); await A.keyboard.type('12');
  await B.f.evaluate(([m, id]) => Actions.setPlanOrder(m, PLAN_LINE, id, { qtyReal: 9000 }), [mes, ordId]); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
  const q6 = await qReal(), av6 = await avisos(A);
  caso(q6 === 9000 && /Outra estação gravou/.test(av6), '6a ordem: a outra gravou 9 mil, Tab avisa e não substitui (' + JSON.stringify({ q6, av6: av6.slice(0, 200) }) + ')');
  await A.f.click(`[data-ord="${ordId}"][data-f="qtyReal"]`); await A.keyboard.press('Enter'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
  const q6b = await qReal();
  caso(q6b === 12000, '6b confirmar de novo grava 12 mil (' + q6b + ')');
  await A.f.evaluate(() => { App.route = 'lots'; renderNow(); }); await A.f.waitForTimeout(500);
  const ln = await A.f.$('[data-lnote]');
  if (ln) {
    const lote = await ln.evaluate(e => e.dataset.lnote), nota = async () => ((((await base()).server || {}).lotNotes || {})[lote] || {}).text;
    await limpaAvisos(A); await A.f.click(`[data-lnote="${lote}"]`);   /* pelo seletor: a tela pode se redesenhar entre achar o campo e clicar */ await A.keyboard.press('Control+A'); await A.keyboard.type('Nota A');
    await B.f.evaluate(l => Srv.setLotNote(l, 'Nota B'), lote); await grava(B); await reler(A);
    await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
    const n6 = await nota(), av6c = await avisos(A);
    caso(n6 === 'Nota B' && /Outra estação gravou/.test(av6c), '6c lote: a outra gravou "Nota B", Tab avisa e não substitui (' + JSON.stringify({ n6, av6c: av6c.slice(0, 200) }) + ')');
    await A.f.click(`[data-lnote="${lote}"]`); await A.keyboard.press('Enter'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
    caso((await nota()) === 'Nota A', '6d confirmar de novo grava "Nota A" (' + (await nota()) + ')');
  } else console.log('aviso: a fixture não tem lote do servidor; casos 6c e 6d não rodam aqui');

  // 7 Concluir turno com o foco na observação
  await turno(A, D, t2.shiftId); await limpaAvisos(A);
  await A.f.click('#opNote'); await A.keyboard.press('Control+A'); await A.keyboard.type('Nota ao concluir');
  await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(1200);
  await A.f.evaluate(() => document.querySelectorAll('.overlay').forEach(o => { const b = [...o.querySelectorAll('button')].find(x => /Cancelar|Fechar|Voltar/.test(x.textContent)); if (b) b.click(); }));
  await grava(A);
  const d7 = (await base()).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac');
  caso(d7.shifts.find(s => s.id === t2.psId).note === 'Nota ao concluir' && d7.shifts.find(s => s.id === t1.psId).note !== 'Nota ao concluir', '7 Concluir turno com o foco na observação: grava no turno certo (' + JSON.stringify(d7.shifts.map(s => s.note)) + ')');

  // 8 Lançamento: SQ de um turno; outro turno aberto antes dele muda a posição dos campos na tela
  await A.f.evaluate(d => { App.sel.date = d; App.route = 'launch'; renderNow(); }, D); await A.f.waitForTimeout(600);
  const vis = ps => A.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return !!(s && !s.classList.contains('tr-oculto') && s.querySelector('.sq-ocorrencias')); }, ps);
  const ab = async (ps, quer = true) => { for (let i = 0; i < 4; i++) { if ((await vis(ps)) === quer) return quer; await A.f.click(`[data-trturno="${ps}"]`).catch(() => { }); await A.f.waitForTimeout(300); } return vis(ps); };
  await ab(t1.psId, false);
  const so2 = await ab(t2.psId);
  if (so2) {
    const bx = `section.tl[data-tl="${t2.psId}"] .sq-ocorrencias`;
    await A.f.selectOption(`${bx} [data-sq-resp="acidente"]`, 'sim'); await A.f.fill(`${bx} [data-sq-qtd="acidente"]`, '6'); await A.f.fill(`${bx} [data-sq-refs="acidente"]`, 'AC-FICT-6');
    await ab(t1.psId); await A.f.evaluate(() => { App.forcarTela = true; renderNow(); App.forcarTela = false; }); await A.f.waitForTimeout(500);
    const r8 = await A.f.evaluate(([p1, p2]) => { const v = (p, s) => { const b = document.querySelector(`section.tl[data-tl="${p}"] .sq-ocorrencias`); return b ? (b.querySelector(s) || {}).value : null; };
      return { refs1: v(p1, '[data-sq-refs="acidente"]'), refs2: v(p2, '[data-sq-refs="acidente"]'), qtd2: v(p2, '[data-sq-qtd="acidente"]') }; }, [t1.psId, t2.psId]);
    caso(r8.refs1 !== 'AC-FICT-6' && r8.refs2 === 'AC-FICT-6' && r8.qtd2 === '6', '8 Lançamento: o rascunho de SQ fica no seu turno quando outro turno abre antes dele (' + JSON.stringify(r8) + ')');
  } else console.log('aviso: o formulário de SQ do turno não abriu no Lançamento; caso 8 não roda');

  // 9 Lançamento: trocar de linha com rascunho de SQ (o cenário tem uma linha: a outra é simulada pela seleção, sem dia lançado)
  if (so2) {
    const bx = `section.tl[data-tl="${t2.psId}"] .sq-ocorrencias`;
    const r9 = await A.f.evaluate(async ([bx, p2]) => { document.querySelectorAll('.toast').forEach(t => t.remove());
      const l0 = App.sel.lineId; App.sel.lineId = 'linha-ficticia-2'; renderNow(); await new Promise(r => setTimeout(r, 300));
      const r = { outra: [...document.querySelectorAll('[data-sq-refs]')].map(e => e.value), aviso: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ') };
      App.sel.lineId = l0; renderNow(); await new Promise(r => setTimeout(r, 300));
      const b = document.querySelector(bx); r.volta = b ? b.querySelector('[data-sq-refs="acidente"]').value : null; return r; }, [bx, t2.psId]);
    caso(!r9.outra.includes('AC-FICT-6') && /não foi salv/.test(r9.aviso) && r9.volta === 'AC-FICT-6', '9 trocar de linha com rascunho de SQ: a outra linha não recebe, há aviso, e ao voltar o rascunho volta (' + JSON.stringify(r9) + ')');
  }
  // 10 Fechar turno (Lançamento) com o foco na observação do turno: a observação vai para o turno certo
  await A.f.evaluate(d => { App.sel.date = d; App.route = 'launch'; renderNow(); }, D); await A.f.waitForTimeout(500);
  await ab(t1.psId);
  const nf = `[data-psf="${t1.psId}|note"]`;
  if ((await A.f.$(nf + ':not([disabled])')) && (await A.f.$(`[data-closeps="${t1.psId}"]`))) {
    await limpaAvisos(A); await A.f.click(nf); await A.keyboard.press('Control+A'); await A.keyboard.type('Nota ao fechar');
    await A.f.click(`[data-closeps="${t1.psId}"]`); await A.f.waitForTimeout(1200);
    await A.f.evaluate(() => document.querySelectorAll('.overlay').forEach(o => { const b = [...o.querySelectorAll('button')].find(x => /Cancelar|Fechar|Voltar/.test(x.textContent)) || o.querySelector('[data-close]'); if (b) b.click(); }));
    await grava(A);
    const d10 = (await base()).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac');
    caso(d10.shifts.find(x => x.id === t1.psId).note === 'Nota ao fechar' && d10.shifts.filter(x => x.id !== t1.psId).every(x => x.note !== 'Nota ao fechar'), '10 Fechar turno com o foco na observação: grava no turno certo (' + JSON.stringify(d10.shifts.map(x => x.note)) + ')');
  } else console.log('aviso: observação ou botão Fechar turno indisponível; caso 10 não roda');

  // 11 hora extra incluída: o campo mostra o novo restante, não o que foi digitado (o salvo não volta como rascunho)
  { await A.f.evaluate(d => { App.sel.date = d; App.route = 'launch'; renderNow(); }, D); await A.f.waitForTimeout(500);
    let hx = null; for (const t of [t1, t2]) { await ab(t.psId); hx = await A.f.evaluate(id => { const i = document.querySelector(`section.tl[data-tl="${id}"] [data-hxmin]`); return i && !i.disabled ? id : null; }, t.psId); if (hx) break; }
    if (hx) {
      const btn = await A.f.evaluate(id => { const b = document.querySelector(`[data-hx^="${id}|"]`); return b ? b.dataset.hx : null; }, hx);
      await A.f.fill(`[data-hxmin="${hx}"]`, '7'); await A.f.click(`[data-hx="${btn}"]`); await A.f.waitForTimeout(800); await grava(A); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300); await ab(hx);
      const r11 = await A.f.evaluate(id => { const i = document.querySelector(`[data-hxmin="${id}"]`); return { extra: db().productionDays.flatMap(d => d.shifts).find(p => p.id === id).intervals.filter(x => x.kind === 'extra').length, aviso: [...document.querySelectorAll('.toast')].map(t => t.textContent).join('|').slice(0, 150), v: i && i.value, padrao: i && i.defaultValue, rasc: App.rascunhos ? [...App.rascunhos.keys()].filter(k => k.startsWith('hx|')) : [] }; }, hx);
      caso(r11.extra > 0 && (r11.v == null || r11.v === r11.padrao) && !r11.rasc.length, '11 hora extra incluída: o campo mostra o novo restante e não fica rascunho (' + JSON.stringify(r11) + ')');
    } else console.log('aviso: sem hora extra disponível nos turnos; caso 11 não roda'); }

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
