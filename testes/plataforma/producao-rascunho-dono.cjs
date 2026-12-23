// PROD-REDESENHO-OUTROS, 2ª devolução do juiz (#385, 23/12/2026): o rascunho é da pessoa e da pasta que preencheram, volta marcado e
// não some nem vira conflito quando a própria pessoa continua digitando depois de Salvar.
//   12 trocar de pessoa (sair e entrar outra) com SQ, observação e hora extra preenchidas: a outra pessoa não vê nem grava o de A; 12d outra pasta
//   13 rascunho que volta tem a marca "Preenchido e não salvo" e Descartar (SQ e hora extra)
//   14 digitar em SQ logo depois de clicar em Salvar (gravação lenta): o digitado fica, e o Salvar seguinte não acusa outra estação
//   15 Concluir turno com SQ não salva: a confirmação diz o que será gravado; Voltar não grava nada
//   16 Concluir turno relê a pasta: a outra estação salvou SQ do turno, nada é gravado nem concluído; o aviso diz que os campos não mexidos ficam com o dela
//   17 F5 com rascunho: a página pergunta antes de sair (beforeunload)
//   18 Concluir turno confirmado grava a SQ preenchida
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
  const fechaModal = p => p.f.evaluate(() => document.querySelectorAll('.overlay').forEach(o => { const b = [...o.querySelectorAll('button')].find(x => /Cancelar|Fechar|Voltar/.test(x.textContent)) || o.querySelector('[data-close]'); if (b) b.click(); }));
  const pessoa = (p, n) => p.f.evaluate(n => { vacAoTrocarUsuario(n); }, n);
  await A.bringToFront();
  const D = await A.f.evaluate(() => curDay().date);
  const turnos = await A.f.evaluate(d => db().productionDays.find(x => !x.deleted && x.date === d && x.lineId === 'line_vac').shifts.filter(p => !p.summary).map(p => ({ shiftId: p.shiftId, psId: p.id, nome: p.snap.name })), D);
  assert.ok(turnos.length >= 2, 'cenário com dois turnos');
  const [t1, t2] = turnos;
  const turnoBase = async psId => (await base()).productionDays.find(x => !x.deleted && x.date === D && x.lineId === 'line_vac').shifts.find(s => s.id === psId);
  const sqDe = async psId => ((await turnoBase(psId)) || {}).sqdcp || {};
  const turno = async (p, shiftId) => { await p.f.evaluate(([d, s]) => { App.opSel = { date: d, shiftId: s }; App.route = 'shift'; renderNow(); }, [D, shiftId]); await p.f.waitForTimeout(400); };
  const caixa = p => p.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); if (!b) return null; const v = s => (b.querySelector(s) || {}).value;
    return { turno: b.dataset.sqTurno, aResp: v('[data-sq-resp="acidente"]'), aQtd: v('[data-sq-qtd="acidente"]'), aRefs: v('[data-sq-refs="acidente"]'), qResp: v('[data-sq-resp="qn"]'), marca: /Preenchido e não salvo/.test(b.textContent), descartar: !!b.querySelector('[data-rasc-desc]') }; });
  const preenche = async (p, k, resp, qtd, refs) => { await p.f.selectOption(`.sq-ocorrencias [data-sq-resp="${k}"]`, resp); if (resp === 'sim') { await p.f.fill(`.sq-ocorrencias [data-sq-qtd="${k}"]`, String(qtd)); if (refs != null) await p.f.fill(`.sq-ocorrencias [data-sq-refs="${k}"]`, refs); } };
  const salvarSQ = async p => { await p.f.click('.sq-ocorrencias [data-sq-salvar]'); await p.f.waitForTimeout(800); await grava(p); };
  const zeraSQ = p => p.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); if (!b) return; b.querySelectorAll('input,textarea,select').forEach(i => { i.value = i.tagName === 'SELECT' ? ([...i.options].find(o => o.defaultSelected) || i.options[0]).value : i.defaultValue; }); });
  /* Lançamento: abre o turno (o quadro do turno pode estar recolhido) */
  const vis = (p, ps) => p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return !!(s && !s.classList.contains('tr-oculto')); }, ps);
  const ab = async (p, ps) => { for (let i = 0; i < 4; i++) { if (await vis(p, ps)) return true; await p.f.click(`[data-trturno="${ps}"]`).catch(() => { }); await p.f.waitForTimeout(300); } return vis(p, ps); };
  const lanc = async p => { await p.f.evaluate(d => { App.sel.date = d; App.route = 'launch'; renderNow(); }, D); await p.f.waitForTimeout(500); };
  const hxDe = async p => { for (const t of [t1, t2]) { await ab(p, t.psId); const id = await p.f.evaluate(id => { const i = document.querySelector(`section.tl[data-tl="${id}"] [data-hxmin]`); return i && !i.disabled ? id : null; }, t.psId); if (id) return id; } return null; };

  // 12 trocar de pessoa com o preenchido na tela
  await turno(A, t1.shiftId); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 5, 'AC-DONO-A'); await fora(A);
  await pessoa(A, ''); await pessoa(A, 'Pessoa Fictícia Z'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
  const c12 = await caixa(A);
  await A.f.click('.sq-ocorrencias [data-sq-salvar]').catch(() => { }); await A.f.waitForTimeout(800); await grava(A);
  const s12 = await sqDe(t1.psId);
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
  const c12v = await caixa(A);
  caso(c12 && c12.aRefs !== 'AC-DONO-A' && c12.aQtd !== '5' && !JSON.stringify(s12).includes('AC-DONO-A') && c12v.aRefs !== 'AC-DONO-A', '12a SQ: depois de sair e entrar outra pessoa, ela não vê nem salva o preenchido de A, e ele não volta para A (' + JSON.stringify({ c12, s12: s12.acidente || null, c12v }) + ')');
  if (await A.f.$('#opNote:not([disabled])')) {
    const n0 = (await turnoBase(t1.psId)).note;
    await A.f.click('#opNote'); await A.keyboard.press('Control+A'); await A.keyboard.type('Nota de A dono');
    await pessoa(A, ''); await pessoa(A, 'Pessoa Fictícia Z'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
    const v12 = await A.f.evaluate(() => (document.querySelector('#opNote') || {}).value);
    await fora(A); await A.f.waitForTimeout(600); await grava(A);
    const n12 = (await turnoBase(t1.psId)).note;
    caso(v12 !== 'Nota de A dono' && n12 !== 'Nota de A dono', '12b observação digitada por A: depois da troca de pessoa não fica na tela nem é gravada pela outra (' + JSON.stringify({ v12, n0, n12 }) + ')');
    await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  } else console.log('aviso: observação do turno indisponível; caso 12b não roda');
  // 12d outra pasta (mesma pessoa, outra base) com SQ preenchida: a outra pasta não recebe; ao voltar, o rascunho não volta
  await turno(A, t1.shiftId); await zeraSQ(A); await preenche(A, 'acidente', 'sim', 6, 'AC-PASTA-A'); await fora(A);
  const r12d = await A.f.evaluate(async () => { const b = Store.S.backend, n0 = b.name, ler = () => { const x = document.querySelector('.sq-ocorrencias'); return x ? { refs: x.querySelector('[data-sq-refs="acidente"]').value, marca: /Preenchido e não salvo/.test(x.textContent) } : null; };
    document.querySelectorAll('.toast').forEach(t => t.remove());
    b.name = 'Outra pasta'; renderNow(); await new Promise(r => setTimeout(r, 300)); const r = { outra: ler(), aviso: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ') };
    b.name = n0; renderNow(); await new Promise(r => setTimeout(r, 300)); r.volta = ler(); return r; });
  caso(r12d.outra && r12d.outra.refs !== 'AC-PASTA-A' && !r12d.outra.marca && /pasta mudou/.test(r12d.aviso) && r12d.volta && r12d.volta.refs !== 'AC-PASTA-A', '12d outra pasta com SQ preenchida: a outra base não recebe o preenchido, há aviso, e ele não volta (' + JSON.stringify(r12d) + ')');
  await lanc(A);
  const hx = await hxDe(A);
  if (hx) {
    await A.f.fill(`[data-hxmin="${hx}"]`, '9'); await fora(A);
    await pessoa(A, ''); await pessoa(A, 'Pessoa Fictícia Z'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400); await ab(A, hx);
    const r12 = await A.f.evaluate(id => { const i = document.querySelector(`[data-hxmin="${id}"]`); return i ? { v: i.value, padrao: i.defaultValue } : null; }, hx);
    caso(r12 && r12.v !== '9', '12c hora extra: os minutos de A não aparecem para a outra pessoa (' + JSON.stringify(r12) + ')');
    await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  } else console.log('aviso: sem hora extra disponível; caso 12c não roda');

  // 13 marca e Descartar no rascunho que volta
  await turno(A, t1.shiftId); await limpaAvisos(A); await zeraSQ(A);
  await preenche(A, 'acidente', 'sim', 2, 'AC-MARCA');
  await A.f.click(`[data-opsh="${t2.shiftId}"]`); await A.f.waitForTimeout(500); await A.f.click(`[data-opsh="${t1.shiftId}"]`); await A.f.waitForTimeout(500);
  const c13 = await caixa(A);
  if (c13 && c13.descartar) { await A.f.click('.sq-ocorrencias [data-rasc-desc]'); await A.f.waitForTimeout(300); }
  const c13d = await caixa(A);
  await A.f.click(`[data-opsh="${t2.shiftId}"]`); await A.f.waitForTimeout(500); await A.f.click(`[data-opsh="${t1.shiftId}"]`); await A.f.waitForTimeout(500);
  const c13v = await caixa(A);
  caso(c13 && c13.aRefs === 'AC-MARCA' && c13.marca && c13.descartar && c13d.aRefs !== 'AC-MARCA' && !c13d.marca && c13v.aRefs !== 'AC-MARCA' && !c13v.marca, '13a SQ: o rascunho volta com "Preenchido e não salvo" e Descartar, que o apaga (' + JSON.stringify({ c13, c13d, c13v }) + ')');
  await lanc(A);
  const hx13 = await hxDe(A);
  if (hx13) {
    await A.f.fill(`[data-hxmin="${hx13}"]`, '8'); await fora(A);
    await A.f.evaluate(() => { App.forcarTela = true; renderNow(); App.forcarTela = false; }); await A.f.waitForTimeout(400); await ab(A, hx13);
    const r13 = await A.f.evaluate(id => { const i = document.querySelector(`[data-hxmin="${id}"]`), s = i && i.closest('section.tl'); return i ? { v: i.value, marca: /Preenchido e não salvo/.test(s ? s.textContent : ''), desc: !!(s && s.querySelector('[data-rasc-desc]')) } : null; }, hx13);
    if (r13 && r13.desc) await A.f.click(`section.tl[data-tl="${hx13}"] [data-rasc-desc]`);
    const r13d = await A.f.evaluate(id => { const i = document.querySelector(`[data-hxmin="${id}"]`); return i ? { v: i.value, padrao: i.defaultValue } : null; }, hx13);
    caso(r13 && r13.v === '8' && r13.marca && r13.desc && r13d.v === r13d.padrao, '13b hora extra: o rascunho volta marcado e Descartar devolve o restante (' + JSON.stringify({ r13, r13d }) + ')');
  } else console.log('aviso: sem hora extra disponível; caso 13b não roda');

  // 14 digitar logo depois de clicar em Salvar (gravação lenta: 1 s na releitura)
  await turno(A, t1.shiftId); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 3, 'AC-S1'); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
  await A.f.evaluate(() => { const o = Store.checkExternal; window.__ce = o; Store.checkExternal = async (...a) => { await new Promise(r => setTimeout(r, 1000)); return o.apply(Store, a); }; });
  await A.f.click('.sq-ocorrencias [data-sq-salvar]'); await A.f.waitForTimeout(150);
  await A.f.click('.sq-ocorrencias [data-sq-refs="acidente"]'); await A.keyboard.press('End'); await A.keyboard.type(', AC-S2');
  await A.f.waitForTimeout(2500); await grava(A); await fora(A); await A.f.waitForTimeout(400);
  await A.f.evaluate(() => { Store.checkExternal = window.__ce; renderNow(); }); await A.f.waitForTimeout(400);
  const c14 = await caixa(A), s14 = await sqDe(t1.psId);
  await limpaAvisos(A); await salvarSQ(A); const av14 = await avisos(A), s14b = await sqDe(t1.psId);
  caso(c14 && c14.aRefs === 'AC-S1, AC-S2' && JSON.stringify(s14.acidente).includes('AC-S1') && !JSON.stringify(s14.acidente).includes('AC-S2') && !/Outra estação/.test(av14) && JSON.stringify(s14b.acidente).includes('AC-S2'), '14 digitado logo depois do Salvar fica no formulário, e o Salvar seguinte grava sem acusar outra estação (' + JSON.stringify({ c14, s14: s14.acidente, av14: av14.slice(0, 200), s14b: s14b.acidente }) + ')');

  // 15 Concluir turno com SQ não salva: a confirmação diz o que será gravado; Voltar não grava
  await turno(A, t2.shiftId); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 1, 'AC-CONC'); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
  await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(800);
  const m15 = await A.f.evaluate(() => [...document.querySelectorAll('.overlay')].map(o => o.textContent).join(' | '));
  await fechaModal(A); await A.f.waitForTimeout(300); await grava(A);
  const s15 = await sqDe(t2.psId);
  caso(/não salv/i.test(m15) && /AC-CONC/.test(m15) && !JSON.stringify(s15).includes('AC-CONC'), '15 Concluir turno com SQ não salva: a confirmação mostra o que será gravado e Voltar não grava (' + JSON.stringify({ m15: m15.slice(0, 400), s15: s15.acidente || null }) + ')');

  // 16 Concluir turno relê a pasta: a outra estação salvou SQ do mesmo turno
  await turno(B, t2.shiftId); await zeraSQ(B); await preenche(B, 'acidente', 'sim', 4, 'AC-R-B'); await B.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao'); await salvarSQ(B);
  const st0 = JSON.stringify(((await turnoBase(t2.psId)) || {}).status || null);
  await limpaAvisos(A); await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(600);
  const ok16 = await A.f.$('.overlay #sdOk:not([disabled])');
  if (ok16) { await ok16.click(); await A.f.waitForTimeout(2000); await grava(A); }
  const av16 = await avisos(A), s16 = await sqDe(t2.psId), st16 = JSON.stringify(((await turnoBase(t2.psId)) || {}).status || null);
  await fechaModal(A);
  caso(!!ok16 && /Outra estação salvou/.test(av16) && JSON.stringify(s16.acidente).includes('AC-R-B') && !JSON.stringify(s16).includes('AC-CONC') && st16 === st0, '16a Concluir turno relê a pasta: a outra estação salvou, nada é gravado nem concluído (' + JSON.stringify({ ok16: !!ok16, av16: av16.slice(0, 300), s16: s16.acidente, st0, st16 }) + ')');
  caso(/não mexeu/.test(av16), '16b o aviso diz que os campos não mexidos ficam com o que a outra estação salvou (' + av16.slice(0, 300) + ')');

  // 17 F5 com rascunho: a página pergunta antes de sair
  await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300); await quieto(A);
  const bu = () => A.f.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  const comRasc = await bu();
  await A.f.evaluate(() => { if (App.rascunhos) App.rascunhos.clear(); }); await zeraSQ(A);
  const semRasc = await bu();
  caso(comRasc === true && semRasc === false, '17 F5 com rascunho pergunta antes de sair; sem rascunho, não (' + JSON.stringify({ comRasc, semRasc }) + ')');

  // 18 Concluir turno confirmado grava a SQ preenchida
  await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300); await limpaAvisos(A);
  await preenche(A, 'acidente', 'sim', 1, 'AC-CONC'); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
  await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(600);
  const ok18 = await A.f.$('.overlay #sdOk:not([disabled])');
  if (ok18) {
    await ok18.click(); await A.f.waitForTimeout(2000); await grava(A);
    const s18 = await sqDe(t2.psId), st18 = JSON.stringify(((await turnoBase(t2.psId)) || {}).status || null), av18 = await avisos(A);
    caso(JSON.stringify(s18.acidente).includes('AC-CONC') && st18 !== st0, '18 Concluir turno confirmado grava a SQ preenchida e conclui (' + JSON.stringify({ s18: s18.acidente, st0, st18, av18: av18.slice(0, 200) }) + ')');
  } else { await fechaModal(A); console.log('aviso: Concluir turno bloqueado no cenário; caso 18 não roda'); }

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
