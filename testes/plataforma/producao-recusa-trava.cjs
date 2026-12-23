// PROD-FILA-RECUSA, 2ª devolução do juiz do #398 (23/12/2026). Cada ponto é um caso, vermelho em bd4eb0b:
//   1 (P1) alteração feita enquanto a recusada é guardada (fila só com a recusada): a tela diz "salvo" só com ela no arquivo
//   3 (P2) alterações salvas que voltam à fila (outra estação gravou por cima) trazem o Concluir e o registro editado: a hora excluída
//      é recusada (sem conflito) e o Concluir do mesmo turno não passa
//   2 (P2) parada recusada, escrita ainda falhando: o aviso aparece logo, sem "seguiram normalmente" (P5); o Concluir clicado depois fica
//      bloqueado com o motivo e o aviso; quando a pasta volta, o turno não foi concluído e a frase aparece; a recusa do 1º turno não trava
//      o Concluir do 2º; Fechar o dia fica bloqueado; depois de Conferi, o Concluir do 1º turno passa
//   4 (P2) duas gravações de recusadas ao mesmo tempo (duas abas) não apagam uma a outra: 20 + 20 = 40; Conferi não apaga a que chegou junto
// Ressalvas do juiz no e76ca21 (vermelhas em e76ca21):
//   5 (A) fechar o último turno aberto fecha o dia: vale a trava do dia (recusada de outro turno, sem Conferi)
//   6 (B) "as outras seguiram" é de cada dono (pessoa e pasta): gravar na pasta 2 não vale para o aviso da pasta 1
// Exclusivamente dados fictícios (prod-estacoes, pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const so = process.argv[2] || '';
duas(async ({ A, B, erros, arquivo }) => {
  const TITULO = 'Alterações suas que a base não aceitou';
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const volta = async () => { await A.f.evaluate(() => { window.__recusa = false; }); for (let i = 0; i < 3; i++) { await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1200); } };
  const estado = () => A.f.evaluate(() => ({ conflito: !!Store.S.conflict, status: Store.S.status, erro: Store.S.error, ops: Store.S.ops.length, dirty: Store.S.dirty }));
  const aviso = (p = A) => p.f.evaluate(t => { const o = [...document.querySelectorAll('.overlay')].find(x => x.querySelector(`[aria-label="${t}"]`)); return o ? o.innerText.replace(/\s+/g, ' ') : ''; }, TITULO);
  const conferi = async () => { await A.f.evaluate(() => { const b = document.querySelector('#rcOk'); if (b) b.click(); }); await A.f.waitForTimeout(500); };
  const dia = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => x.id === t.d);
  const falhas = [];
  const caso = (ok, msg) => { if (!ok) falhas.push(msg); console.log((ok ? 'ok ' : 'VERMELHO ') + msg); };
  const quer = n => !so || so.split(',').includes(n);

  const t = await A.f.evaluate(() => {
    const d = curDay(), livre = (p, i) => !i.deleted && !d.events.some(e => !e.deleted && (e.intervalId === i.id || (e.start != null && e.start < i.end && e.end > i.start)));
    const abertos = d.shifts.filter(s => !s.summary && !s.deleted && s.status !== 'fechado' && (s.intervals || []).filter(i => livre(s, i)).length >= 1 && !Actions.closingCheck(db(), d, s.id).blocking);
    const p1 = abertos.find(s => s.intervals.filter(i => livre(s, i)).length >= 4), p2 = abertos.find(s => s !== p1);
    if (!p1 || !p2) throw new Error('o dia fictício precisa de dois turnos abertos que possam ser concluídos, o 1º com quatro horas livres');
    const L = p1.intervals.filter(i => livre(p1, i)).sort((a, b) => a.start - b.start);
    const code = db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && U.between(d.date, c.validFrom, c.validTo));
    if (!code) throw new Error('sem código de parada simples no cadastro fictício');
    return { d: d.id, p1: p1.id, p2: p2.id, x: L[0].id, y: L[1].id, k: { id: L[2].id, s: L[2].start }, z: L[3].id, code: code.id };
  });
  await A.f.evaluate(() => { const P = FileSystemFileHandle.prototype; P.__cw = P.createWritable;
    P.createWritable = async function (...a) { if (window.__recusa) throw new Error('A pasta recusou a gravação (falha fictícia do teste).'); return P.__cw.apply(this, a); }; });
  const offline = async (fns, args) => A.f.evaluate(async ([fns, t]) => { window.__recusa = true; const r = [];
    for (const f of fns) { try { await new Function('t', 'return ' + f)(t); r.push('ok'); } catch (e) { r.push(e.message); } }
    await Store.flush().catch(() => { }); await new Promise(z => setTimeout(z, 1200)); return r; }, [fns, args]);
  const tenta = f => A.f.evaluate(([f, t]) => { try { new Function('t', 'return ' + f)(t); return 'ok'; } catch (e) { return e.message; } }, [f, t]);

  if (quer('1')) {   /* P1 · a hora X é excluída por B; enquanto a recusada é guardada, A lança 7777 na hora Y */
    let r = await offline([`Actions.setIv(t.d, t.x, 'good', 123)`], t);
    assert.deepEqual(r, ['ok'], '1: a hora entra na fila de A: ' + r);
    await reler(B); await B.f.evaluate(t => { Actions.setIv(t.d, t.x, 'good', 0); Actions.deleteInterval(t.d, t.x); }, t); await grava(B);
    await A.f.evaluate(t => { const g = Recusadas.guardar; Recusadas.guardar = async function (l) { Recusadas.guardar = g; await new Promise(z => setTimeout(z, 50)); Actions.setIv(t.d, t.y, 'good', 7777); return g.call(this, l); }; }, t);
    await volta(); await quieto(A);
    const e = await estado(), d = await dia(), y = d.shifts.find(s => s.id === t.p1).intervals.find(i => i.id === t.y);
    console.log('1: ' + JSON.stringify(e) + ' · Y no arquivo: ' + (y && y.good));
    caso(y && y.good === 7777, '1 o 7777 lançado durante a espera está no arquivo');
    caso(!e.conflito && e.ops === 0 && !e.dirty && e.status === 'salvo', '1 "salvo" com tudo gravado: ' + JSON.stringify(e));
    await conferi();
  }

  if (quer('3')) {   /* P3 · A grava Z e Concluir; outra estação grava por cima, a partir do arquivo de antes, sem a hora Z */
    const antes = JSON.stringify(await arquivo('oee-vacutainer-base.json'));
    await A.f.evaluate(t => { Actions.setIv(t.d, t.z, 'good', 456); Actions.submitShift(t.d, t.p1, ''); }, t); await grava(A);
    const v = (await arquivo('oee-vacutainer-base.json')).databaseVersion;
    caso((await dia()).shifts.find(s => s.id === t.p1).status === 'pendente de conferência', '3 (preparo) o Concluir de A foi gravado');
    await A.f.evaluate(async ([txt, t, v]) => { const b = JSON.parse(txt), d = b.productionDays.find(x => x.id === t.d);
      for (const p of d.shifts) p.intervals = p.intervals.filter(i => i.id !== t.z);
      b.auditLog.push({ id: 'au_Bpor_cima', ts: new Date().toISOString(), user: 'Estação B', action: 'exclusão lógica', entity: 'intervalo', entityId: t.z, before: null, after: null, dbVersion: v });
      b.databaseVersion = v; b.saveId = 'svB_por_cima'; b.lastModifiedBy = 'Estação B';
      const dir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases');
      const w = await FileSystemFileHandle.prototype.__cw.call(await dir.getFileHandle('oee-vacutainer-base.json')); await w.write(JSON.stringify(b)); await w.close(); }, [antes, t, v]);
    await reler(A); await quieto(A).catch(() => { }); await A.f.waitForTimeout(1500);
    const e = await estado(), d = await dia(), av = await aviso();
    console.log('3: ' + JSON.stringify(e) + ' · p1 ' + d.shifts.find(s => s.id === t.p1).status + ' · aviso: ' + av.slice(0, 400));
    caso(!e.conflito, '3 sem conflito: a hora excluída é recusada: ' + JSON.stringify(e));
    caso(d.shifts.find(s => s.id === t.p1).status !== 'pendente de conferência', '3 o Concluir não passa sem a hora');
    caso(/Intervalo/.test(av) && /456/.test(av) && /não foi feito|não aceit/.test(av), '3 o aviso diz a hora e o Concluir');
    await conferi();
    await A.f.evaluate(async () => { if (Store.S.conflict) await Store.resolveReload(); });   /* só no código antigo: sai do conflito para os casos seguintes */
  }

  if (quer('2')) {   /* P2 e P5 · parada K recusada (B lança a mesma), escrita ainda falhando */
    if (quer('1') || quer('3')) { await A.f.evaluate(t => Actions.setDayField(t.d, 'gapJustification', 'Horas excluídas no teste (fictício)'), t); await grava(A); }   /* as horas excluídas em 1 e 3 abrem lacuna: justificada, o Concluir não é travado por ela */
    let r = await offline([`Actions.saveEvent(t.d, { codeId: t.code, start: t.k.s, end: t.k.s + 5 })`, `Actions.setShiftField(t.d, t.p2, 'note', 'Nota de A na fila')`], t);
    assert.deepEqual(r, ['ok', 'ok'], '2: a parada e a nota entram na fila de A: ' + r);
    await reler(B); await B.f.evaluate(t => Actions.saveEvent(t.d, { codeId: t.code, start: t.k.s, end: t.k.s + 5 }), t); await grava(B);
    await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1500);   /* reaplica e a escrita ainda falha */
    let e = await estado(), av = await aviso();
    console.log('2 antes de gravar: ' + JSON.stringify(e) + ' · aviso: ' + av.slice(0, 300));
    caso(/Parada/.test(av) && e.status !== 'salvo', '2 o aviso aparece logo depois de guardar, sem esperar a gravação');
    caso(!/seguiram normalmente/.test(av), '2 (P5) sem "As outras alterações seguiram normalmente" antes de gravar');
    const c1 = await tenta(`Actions.submitShift(t.d, t.p1, '')`);
    await A.f.waitForTimeout(500);
    console.log('2 Concluir 1º turno: ' + c1);
    caso(/não aceit/.test(c1) && /Conferi/.test(c1), '2 o Concluir do 1º turno fica bloqueado e diz o motivo: ' + c1);
    caso(!!(await aviso()), '2 o bloqueio leva ao aviso');
    await volta(); await quieto(A).catch(() => { });
    e = await estado(); let d = await dia(); av = await aviso();
    console.log('2 depois: ' + JSON.stringify(e) + ' · p1 ' + d.shifts.find(s => s.id === t.p1).status + ' · aviso: ' + av.slice(0, 300));
    caso(d.shifts.find(s => s.id === t.p1).status !== 'pendente de conferência' && d.shifts.find(s => s.id === t.p2).note === 'Nota de A na fila', '2 a nota gravou e o 1º turno não foi concluído');
    caso(/seguiram normalmente/.test(av), '2 (P5) depois de gravar, a frase aparece');
    const c2 = await tenta(`Actions.submitShift(t.d, t.p2, '')`); await quieto(A).catch(() => { });
    caso(c2 === 'ok' && (await dia()).shifts.find(s => s.id === t.p2).status === 'pendente de conferência', '2 a recusa do 1º turno não trava o Concluir do 2º: ' + c2);
    const c3 = await tenta(`Actions.closeDay(t.d)`);
    caso(/não aceit/.test(c3), '2 Fechar o dia fica bloqueado: ' + c3);
    await conferi();
    const c4 = await tenta(`Actions.submitShift(t.d, t.p1, '')`); await quieto(A).catch(() => { });
    caso(c4 === 'ok' && (await dia()).shifts.find(s => s.id === t.p1).status === 'pendente de conferência', '2 depois de Conferi, o Concluir do 1º turno passa: ' + c4);
  }

  if (quer('4')) {   /* P4 · duas abas: guardar 20 + 20 ao mesmo tempo; Conferi junto com uma gravação nova */
    const n = await A.f.evaluate(async () => {
      const dono = donoRasc(), item = (k, i) => ({ id: 'rc_' + k + i, dono, por: 'A', porId: '9099', at: new Date().toISOString(), motivo: 'teste', onde: 'Registro ' + k + i, valor: '', dia: null, turno: null });
      await IDB.set('recusadas', []);
      await Promise.all([Recusadas.guardar(Array.from({ length: 20 }, (_, i) => item('a', i))), Recusadas.guardar(Array.from({ length: 20 }, (_, i) => item('b', i)))]);
      const n1 = (await IDB.get('recusadas') || []).length;
      const fica = (await IDB.get('recusadas') || []).filter(x => x.id.startsWith('rc_a')).map(x => x.id);
      if (typeof Recusadas.conferiu !== 'function') return { n1, resto: -1, c: false, sem: 'Recusadas.conferiu' };
      await Promise.all([Recusadas.conferiu(fica), Recusadas.guardar([item('c', 0)])]);
      const resto = (await IDB.get('recusadas') || []).map(x => x.id);
      return { n1, resto: resto.length, c: resto.includes('rc_c0') };
    }).catch(e => ({ erro: e.message }));
    console.log('4: ' + JSON.stringify(n));
    caso(n.n1 === 40, '4 20 + 20 ao mesmo tempo ficam 40: ' + JSON.stringify(n));
    caso(n.resto === 21 && n.c, '4 Conferi junto com uma gravação nova não apaga a nova: ' + JSON.stringify(n));
    await A.f.evaluate(() => { const x = [...document.querySelectorAll('.overlay [data-close]')].pop(); if (x) x.click(); });
  }

  if (quer('6')) {   /* B do juiz do e76ca21 · "as outras seguiram" é de cada dono (pessoa e pasta): gravar na pasta 2 não vale para o aviso da pasta 1 */
    const r6 = await A.f.evaluate(async t => {
      await IDB.set('recusadas', []); Recusadas.mem = [];
      await Recusadas.guardar([{ id: 'rc_p1', dono: donoRasc(), por: 'A', porId: '9099', at: new Date().toISOString(), motivo: 'teste', onde: 'Registro da pasta 1', valor: '', dia: null, turno: null }]);
      const be = Store.S.backend, pid = be.pastaId; be.pastaId = 'outra-pasta-ficticia';   /* a mesma pasta física com outra identidade: a "pasta 2" */
      try { Actions.setShiftField(t.d, t.p2, 'note', 'Gravado na pasta 2'); await Store.flush(); await new Promise(z => setTimeout(z, 800)); }
      finally { be.pastaId = pid; }
      await Recusadas.confere(true); await new Promise(z => setTimeout(z, 300));
      const o = [...document.querySelectorAll('.overlay')].find(x => x.querySelector('[aria-label="Alterações suas que a base não aceitou"]'));
      return o ? o.innerText.replace(/\s+/g, ' ') : '';
    }, t);
    console.log('6: ' + r6.slice(0, 300));
    caso(/Registro da pasta 1/.test(r6) && !/seguiram normalmente/.test(r6), '6 gravar na pasta 2 não põe "as outras seguiram" no aviso da pasta 1');
    await conferi();
  }

  if (quer('5')) {   /* A do juiz do e76ca21 · o último turno aberto fecha o dia: vale a trava do dia (recusada do 1º turno, já fechado) */
    await A.f.evaluate(async t => {
      await IDB.set('recusadas', []); Recusadas.mem = [];
      Store.mutate((db, audit) => { const d = db.productionDays.find(x => x.id === t.d); d.shifts.forEach(s => { if (!s.deleted && s.id !== t.p2) s.status = 'fechado'; }); audit({ action: 'teste', entity: 'dia', entityId: d.id, before: null, after: 'turnos fechados (preparo fictício)' }); });
      await Store.flush();
      await Recusadas.guardar([{ id: 'rc_t1', dono: donoRasc(), por: 'A', porId: '9099', at: new Date().toISOString(), motivo: 'teste', onde: 'Registro do 1º turno', valor: '', dia: t.d, turno: t.p1 }]);
    }, t); await quieto(A);
    const f1 = await tenta(`Actions.closeShift(t.d, t.p2)`); await quieto(A).catch(() => { });
    console.log('5 fechar o último turno: ' + f1);
    caso(/não aceit/.test(f1) && /dia/.test(f1) && (await dia()).status !== 'fechado', '5 fechar o último turno aberto fica bloqueado pela recusada de outro turno e diz que fecharia o dia: ' + f1);
    await A.f.evaluate(() => Recusadas.conferiu(['rc_t1']));
    const f2 = await tenta(`Actions.closeShift(t.d, t.p2)`); await quieto(A).catch(() => { });
    caso(f2 === 'ok' && (await dia()).status === 'fechado', '5 depois de Conferi, fecha e o dia fecha: ' + f2);
  }

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s)');
  console.log('ok producao-recusa-trava');
}).catch(e => { console.error(e); process.exit(1); });
