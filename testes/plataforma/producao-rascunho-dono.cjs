// PROD-REDESENHO-OUTROS, 2ª devolução do juiz (#385, 23/12/2026): o rascunho é da pessoa e da pasta que preencheram, volta marcado e
// não some nem vira conflito quando a própria pessoa continua digitando depois de Salvar.
//   12 trocar de pessoa (sair e entrar outra) com SQ, observação e hora extra preenchidas: a outra pessoa não vê nem grava o de A; 12d outra pasta
//   13 rascunho que volta tem a marca "Preenchido e não salvo" e Descartar (SQ e hora extra)
//   14 digitar em SQ logo depois de clicar em Salvar (gravação lenta): o digitado fica, e o Salvar seguinte não acusa outra estação
//   15 Concluir turno com SQ não salva: a confirmação diz o que será gravado; Voltar não grava nada
//   16 Concluir turno relê a pasta: a outra estação salvou SQ do turno, nada é gravado nem concluído; o aviso diz que os campos não mexidos ficam com o dela
//   17 F5 com rascunho: a página pergunta antes de sair (beforeunload)
//   18 Concluir turno confirmado grava a SQ preenchida
// 3ª devolução do juiz (23/12/2026), com a pasta lenta de verdade (cada leitura do arquivo espera 0,4, 1 ou 2 s):
//   19 Concluir turno com o diálogo aberto e troca de pessoa (pela tela e por outra aba): quem entrou não confirma o de quem saiu
//   20 Salvar SQ e o comentário do relatório e trocar de pessoa 300 ms depois: nada sai em nome de quem entrou
//   21 comentário do relatório digitado 150 ms depois do Salvar: fica no campo, marcado, e o Salvar seguinte grava sem acusar outra estação
//   22 homônimo (mesmo nome, outro ID): não vê o rascunho · 23 pasta pela entrada (isSameEntry), não pelo nome
//   24 voltar à mão ao valor salvo tira a marca · 25 troca de pessoa com comentário não salvo no relatório: aviso de descarte
//   26 Concluir turno que a outra estação já concluiu: avisa e não regrava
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
  /* trocar de pessoa como a casca: ID do cadastro, nome e sessão; sem nome = saiu (sem ID) */
  const IDS = { 'Pessoa Fictícia A': '9099', 'Pessoa Fictícia Z': '9098', 'Pessoa Fictícia Y': '9097' };
  /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
  /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
  const pessoa = (p, n, id) => p.f.evaluate(([n, id]) => { if (id) { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000, nome: n })); } else localStorage.removeItem('vac.userId');
    if (n) localStorage.setItem('vac.user', n); else localStorage.removeItem('vac.user'); vacAoTrocarUsuario(n); }, [n, id === undefined ? (IDS[n] || '') : id]);
  /* troca vinda de outra aba: o navegador avisa pelo evento storage, sem chamar vacAoTrocarUsuario */
  const pessoaOutraAba = (p, n, id) => p.f.evaluate(([n, id]) => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000, nome: n })); localStorage.setItem('vac.user', n);
    window.dispatchEvent(new StorageEvent('storage', { key: 'vac.userId', newValue: id })); window.dispatchEvent(new StorageEvent('storage', { key: 'vac.user', newValue: n })); }, [n, id]);
  /* pasta lenta: cada leitura de arquivo (getFile) espera ms, na página e no módulo */
  const lenta = async (p, ms) => { const f = ms => { const P = FileSystemFileHandle.prototype; if (!P.__gf) { const g = P.getFile; P.__gf = g; P.getFile = async function () { if (window.__lento) await new Promise(r => setTimeout(r, window.__lento)); return g.call(this); }; } window.__lento = ms; };
    await p.evaluate(f, ms); await p.f.evaluate(f, ms); };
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
    const id0 = b.pastaId; b.name = 'Outra pasta'; if (id0 != null) b.pastaId = 'Outra pasta'; renderNow(); await new Promise(r => setTimeout(r, 300)); const r = { outra: ler(), aviso: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | ') };
    b.name = n0; if (id0 != null) b.pastaId = id0; renderNow(); await new Promise(r => setTimeout(r, 300)); r.volta = ler(); return r; });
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

  // ---------- 3ª devolução do juiz ----------
  /* gravação que pode não terminar (o erro do caso): registra o estado e segue para medir o arquivo */
  const gravaT = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); try { await p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 8000 }); } catch (e) { console.log('aviso: a gravação não terminou (' + await p.f.evaluate(() => Store.S.status + ' · ' + (Store.S.error || '')) + ')'); } };
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300); await fechaModal(A);
  /* Pessoa Fictícia Y (9097) no cadastro fictício, com o mesmo perfil de teste: quem entra PODE gravar (o erro aparece de verdade) */
  await A.f.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'), fh = await d.getFileHandle('vacutainer-cadastros.json');
    const c = JSON.parse(await (await fh.getFile()).text()), u = c.usuarios.find(x => x.codigo === '9099');
    if (!c.usuarios.some(x => x.codigo === '9097')) c.usuarios.push({ ...u, codigo: '9097', nome: 'Pessoa Fictícia Y' });
    const w = await fh.createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
  await reler(A); await reler(B);
  /* dias fictícios novos, anteriores ao do cenário, para ter turnos abertos que os casos podem concluir */
  await A.f.evaluate(d => { for (let k = 3; k <= 6; k++) { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - k); const y = x.toISOString().slice(0, 10);
    if (!db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) Actions.createDay(y, 'line_vac', pontoOee('line_vac')); } }, D);
  await gravaT(A); await reler(B);
  const abertos = await A.f.evaluate(ex => { const o = []; for (const d of db().productionDays.filter(x => !x.deleted && x.lineId === 'line_vac' && x.status !== 'fechado').sort((a, b) => b.date.localeCompare(a.date)))
    for (const ps of d.shifts) if (!ps.summary && !ps.deleted && !ps.submitted && !/fechado|pendente/.test(ps.status || '') && !ex.includes(ps.id)) o.push({ date: d.date, shiftId: ps.shiftId, psId: ps.id }); return o; }, [t1.psId, t2.psId]);
  console.log('turnos abertos no cenário: ' + abertos.length);
  const psBase = async psId => { for (const d of (await base()).productionDays) { const s = (d.shifts || []).find(x => x.id === psId); if (s) return s; } return null; };
  const turnoEm = async (p, t) => { await p.f.evaluate(t => { App.opSel = { date: t.date, shiftId: t.shiftId }; App.route = 'shift'; renderNow(); }, t); await p.f.waitForTimeout(500); };
  const temDlg = p => p.f.evaluate(() => !!document.querySelector('.overlay #sdOk'));

  // 19 Concluir turno com o diálogo aberto e troca de pessoa
  const v19 = [['tela', 400], ['tela', 1000], ['tela', 2000], ['outra aba', 1000]];
  for (let i = 0; i < v19.length && i < abertos.length; i++) {
    const [como, ms] = v19[i], t = abertos[i], ref = 'AC-19-' + i;
    await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await turnoEm(A, t); await limpaAvisos(A);
    await preenche(A, 'acidente', 'sim', 5, ref); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
    await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(700);
    const abriu = await temDlg(A);
    await lenta(A, ms);
    if (como === 'tela') await pessoa(A, 'Pessoa Fictícia Y'); else await pessoaOutraAba(A, 'Pessoa Fictícia Y', '9097');
    await A.f.waitForTimeout(600);
    const ficou = await temDlg(A);
    if (ficou) { await A.f.click('.overlay #sdOk'); }
    await A.f.waitForTimeout(ms * 3 + 1500); await lenta(A, 0); await gravaT(A);
    const s = await psBase(t.psId), av = await avisos(A);
    caso(abriu && !ficou && !JSON.stringify(s.sqdcp || {}).includes(ref) && !s.submitted, `19 Concluir com o diálogo aberto e troca de pessoa (${como}, pasta ${ms} ms): o diálogo fecha e nada é gravado nem enviado (` + JSON.stringify({ abriu, ficou, sq: (s.sqdcp || {}).acidente || null, por: (s.sqdcp || {}).por, env: s.submitted || null, av: av.slice(0, 200) }) + ')');
  }
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);

  // 20 Salvar e trocar de pessoa 300 ms depois (pasta lenta): nada em nome de quem entrou
  const t20 = abertos[4] || { ...t1, date: D };
  for (const ms of [400, 1000, 2000]) {
    const ref = 'AC-20-' + ms;
    await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await turnoEm(A, t20); await limpaAvisos(A); await zeraSQ(A);
    await preenche(A, 'acidente', 'sim', 2, ref); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
    await lenta(A, ms); await A.f.click('.sq-ocorrencias [data-sq-salvar]'); await A.f.waitForTimeout(300);
    await pessoa(A, 'Pessoa Fictícia Y'); await A.f.waitForTimeout(ms * 3 + 1500); await lenta(A, 0); await gravaT(A);
    const s = (await psBase(t20.psId)).sqdcp || {}, av = await avisos(A);
    caso(!JSON.stringify(s).includes(ref) && /mudou/.test(av), `20a SQ: Salvar e trocar de pessoa 300 ms depois (pasta ${ms} ms): nada é salvo em nome de quem entrou, com aviso (` + JSON.stringify({ ac: s.acidente || null, por: s.por, av: av.slice(0, 200) }) + ')');
  }
  const notaBase = async txt => ((await base()).reportNotes || []).filter(n => !n.deleted && String(n.text || '').includes(txt));
  const relatorio = async () => { await A.f.evaluate(() => { App.route = 'reports'; renderNow(); }); await A.f.waitForTimeout(800); };
  for (const ms of [400, 1000, 2000]) {
    const txt = 'Comentário A-20-' + ms;
    await pessoa(A, 'Pessoa Fictícia A'); await relatorio(); await limpaAvisos(A);
    await A.f.fill('#rpNote', txt); await A.f.dispatchEvent('#rpNote', 'input');
    await lenta(A, ms); await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(300);
    await pessoa(A, 'Pessoa Fictícia Y'); await A.f.waitForTimeout(ms * 3 + 1500); await lenta(A, 0); await gravaT(A);
    const n = await notaBase(txt), av = await avisos(A);
    caso(!n.length && /mudou/.test(av), `20b comentário do relatório: Salvar e trocar de pessoa 300 ms depois (pasta ${ms} ms): nada é salvo em nome de quem entrou (` + JSON.stringify({ n, av: av.slice(0, 200) }) + ')');
  }

  // 21 comentário digitado 150 ms depois do Salvar (pasta lenta)
  for (const ms of [400, 1000, 2000]) {
    const txt = 'Texto um ' + ms;
    await pessoa(A, 'Pessoa Fictícia A'); await relatorio(); await limpaAvisos(A);
    await A.f.fill('#rpNote', txt); await A.f.dispatchEvent('#rpNote', 'input');
    await lenta(A, ms); await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(150);
    await A.f.click('#rpNote'); await A.keyboard.press('End'); await A.keyboard.type(' e dois');
    await A.f.waitForTimeout(ms * 3 + 1500); await lenta(A, 0); await gravaT(A);
    const tela = await A.f.evaluate(() => ({ v: (document.querySelector('#rpNote') || {}).value, marca: !!document.querySelector('#rpRasc') && !document.querySelector('#rpRasc').hidden }));
    const n1 = (await notaBase(txt)).map(n => n.text);
    await limpaAvisos(A); await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(800); await gravaT(A);
    const n2 = (await notaBase(txt)).map(n => n.text), av = await avisos(A);
    caso(tela.v === txt + ' e dois' && tela.marca && n1.includes(txt) && n2.includes(txt + ' e dois') && !/Outra estação/.test(av), `21 comentário digitado 150 ms depois do Salvar (pasta ${ms} ms): fica no campo marcado, e o Salvar seguinte grava sem acusar outra estação (` + JSON.stringify({ tela, n1, n2, av: av.slice(0, 200) }) + ')');
  }

  // 21c a tela se refaz logo depois do espaço, no meio da digitação: no fim do Salvar, ou por um redesenho que a pessoa não pediu
  for (const salva of [true, false]) {
    const txt = 'Texto espaço ' + salva;
    await pessoa(A, 'Pessoa Fictícia A'); await relatorio(); await limpaAvisos(A); await A.f.fill('#rpNote', txt);
    if (salva) { await lenta(A, 1500); await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(150); } else { await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(800); await gravaT(A); }
    await A.f.click('#rpNote'); await A.keyboard.press('End'); await A.f.evaluate(() => { window.__campo = document.querySelector('#rpNote'); }); await A.keyboard.press('Space');
    if (salva) { await A.f.waitForFunction(() => !__campo.isConnected, null, { timeout: 30000 }); await A.f.waitForTimeout(3000); await lenta(A, 0); await gravaT(A); } else await A.f.evaluate(() => renderNow());
    const meio = await A.f.evaluate(() => [document.querySelector('#rpNote').value, __campo.isConnected, document.querySelector('#rpRasc').hidden]);
    await A.keyboard.type('e dois'); const v = await A.f.evaluate(() => document.querySelector('#rpNote').value);
    caso(meio[0] === txt + ' ' && !meio[1] && meio[2] && v === txt + ' e dois', `21c espaço digitado, tela refeita (${salva ? 'fim do Salvar' : 'redesenho não pedido'}) e o resto digitado: nenhuma tecla se perde (` + JSON.stringify({ meio, v }) + ')');
  }

  // 21b tecla no instante entre o fim do Salvar e a tela refeita (o próximo quadro): o ponto de partida já é o comentário que a própria pessoa salvou
  {
    const txt = 'Texto do quadro';
    await pessoa(A, 'Pessoa Fictícia A'); await relatorio(); await limpaAvisos(A);
    await A.f.fill('#rpNote', txt); await A.f.dispatchEvent('#rpNote', 'input');
    const tecla = await A.f.evaluate(() => new Promise(ok => { const orig = Actions.saveReportNote; Actions.saveReportNote = function () { Actions.saveReportNote = orig; const r = orig.apply(this, arguments);
      queueMicrotask(() => { const c = document.querySelector('#rpNote'), semRasc = Object.keys(App.rpRasc.nota).length === 0; c.value += ' e mais'; c.dispatchEvent(new Event('input', { bubbles: true })); ok(semRasc); }); return r; };
      document.querySelector('#rpNoteSave').click(); }));
    await A.f.waitForTimeout(600); await gravaT(A);
    const tela = await A.f.evaluate(() => ({ v: document.querySelector('#rpNote').value, marca: !document.querySelector('#rpRasc').hidden }));
    await limpaAvisos(A); await A.f.click('#rpNoteSave'); await A.f.waitForTimeout(800); await gravaT(A);
    const n = (await notaBase(txt)).map(x => x.text), av = await avisos(A);
    caso(tecla && tela.v === txt + ' e mais' && tela.marca && n.includes(txt + ' e mais') && !/Outra estação/.test(av), '21b comentário digitado logo que o Salvar terminou, antes de a tela se refazer: o Salvar seguinte grava sem acusar outra estação (' + JSON.stringify({ tecla, tela, n, av: av.slice(0, 200) }) + ')');
  }

  // 22 homônimo: mesmo nome, outro ID
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await turno(A, t1.shiftId); await zeraSQ(A);
  await preenche(A, 'acidente', 'sim', 3, 'AC-HOMO'); await fora(A);
  await pessoa(A, 'Pessoa Fictícia A', '9096'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
  const c22 = await caixa(A);
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  caso(c22 && c22.aRefs !== 'AC-HOMO', '22 homônimo (mesmo nome, outro ID): não vê o preenchido de A (' + JSON.stringify(c22) + ')');

  // 23 pasta pela entrada, não pelo nome
  const r23 = await A.f.evaluate(async () => { if (typeof idDaPasta !== 'function') return { semFuncao: true };
    const root = await navigator.storage.getDirectory(), d1 = await root.getDirectoryHandle('Pasta-Duas-Estacoes'), d2 = await root.getDirectoryHandle('Pasta-Duas-Estacoes');
    const x = await (await root.getDirectoryHandle('Outra-Raiz-Ficticia', { create: true })).getDirectoryHandle('Pasta-Duas-Estacoes', { create: true });
    return { a: await idDaPasta(d1), b: await idDaPasta(d2), c: await idDaPasta(x), atual: Store.S.backend && Store.S.backend.pastaId }; });
  caso(!r23.semFuncao && r23.a === r23.b && r23.c !== r23.a && r23.atual != null, '23 pasta pela entrada: o mesmo diretório tem o mesmo dono; outro com o mesmo nome, não (' + JSON.stringify(r23) + ')');

  // 24 voltar à mão ao valor salvo tira a marca
  await turno(A, t1.shiftId); await zeraSQ(A); await preenche(A, 'acidente', 'sim', 2, 'AC-VOLTA'); await fora(A);
  await A.f.evaluate(() => { App.forcarTela = true; renderNow(); App.forcarTela = false; }); await A.f.waitForTimeout(400);
  const c24a = await caixa(A);
  await A.f.evaluate(() => { const b = document.querySelector('.sq-ocorrencias'); b.querySelectorAll('input,textarea,select').forEach(i => { i.value = i.tagName === 'SELECT' ? ([...i.options].find(o => o.defaultSelected) || i.options[0]).value : i.defaultValue; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); }); });
  await A.f.waitForTimeout(200);
  const c24 = await caixa(A), bu24 = await A.f.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
  caso(c24a && c24a.marca && c24 && !c24.marca && !c24.descartar && bu24 === false, '24 voltar à mão ao valor salvo tira a marca e o F5 não pergunta (' + JSON.stringify({ c24a, c24, bu24 }) + ')');

  // 25 troca de pessoa com comentário não salvo no relatório: aviso de descarte
  await relatorio(); await limpaAvisos(A);
  await A.f.fill('#rpNote', 'Rascunho A-25'); await A.f.dispatchEvent('#rpNote', 'input'); await fora(A);
  await pessoa(A, 'Pessoa Fictícia Y'); await A.f.waitForTimeout(500);
  const v25 = await A.f.evaluate(() => (document.querySelector('#rpNote') || {}).value), av25 = await avisos(A);
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(300);
  caso(v25 !== 'Rascunho A-25' && /descartad/.test(av25) && /relatório/.test(av25), '25 troca de pessoa com comentário não salvo no relatório: avisa que foi descartado (' + JSON.stringify({ v25, av25: av25.slice(0, 200) }) + ')');

  // 26 Concluir turno que a outra estação já concluiu
  const t26 = abertos[5];
  if (t26) {
    await turnoEm(A, t26); await limpaAvisos(A); await zeraSQ(A);
    await A.f.selectOption('.sq-ocorrencias [data-sq-resp="acidente"]', 'nao'); await A.f.selectOption('.sq-ocorrencias [data-sq-resp="qn"]', 'nao');
    await reler(B); await B.f.evaluate(t => Actions.submitShift(t.dia || db().productionDays.find(d => d.shifts.some(s => s.id === t.psId)).id, t.psId), t26); await grava(B);
    await A.f.click('#opDone').catch(() => { }); await A.f.waitForTimeout(600);
    const ok26 = await A.f.$('.overlay #sdOk:not([disabled])');
    if (ok26) { await ok26.click(); await A.f.waitForTimeout(2000); await gravaT(A); }
    const s26 = await psBase(t26.psId), av26 = await avisos(A); await fechaModal(A);
    caso(/já foi concluído por Pessoa Fictícia B/.test(av26) && s26.submitted && s26.submitted.by === 'Pessoa Fictícia B', '26 Concluir turno que a outra estação já concluiu: avisa e não regrava (' + JSON.stringify({ ok26: !!ok26, env: s26.submitted, av26: av26.slice(0, 200) }) + ')');
  } else console.log('aviso: turnos abertos insuficientes; caso 26 não roda');

  // 27 (4ª devolução) renomear a pessoa no Portal com o preenchido na tela: mesmo ID, mesmo dono; o preenchido fica
  await limpaAvisos(A); await turno(A, t1.shiftId); await zeraSQ(A); await preenche(A, 'acidente', 'sim', 4, 'AC-RENOME'); await fora(A);
  await pessoa(A, 'Pessoa Fictícia A Renomeada', '9099'); await A.f.evaluate(() => renderNow()); await A.f.waitForTimeout(400);
  const c27 = await caixa(A), av27 = await avisos(A);
  caso(c27 && c27.aRefs === 'AC-RENOME' && c27.aQtd === '4' && !/pessoa ou a pasta mudou/.test(av27), '27 renomear a pessoa (mesmo ID) com o preenchido na tela: o preenchido fica, sem aviso de troca (' + JSON.stringify({ c27, av27 }) + ')');
  await pessoa(A, 'Pessoa Fictícia A'); await zeraSQ(A); await A.f.evaluate(() => { if (App.rascunhos) App.rascunhos.clear(); renderNow(); }); await A.f.waitForTimeout(300);


  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}, { pessoas: [['9098', 'Pessoa Fictícia Z'], ['9096', 'Pessoa Fictícia A']] }).catch(e => { console.error(e); process.exit(1); });
