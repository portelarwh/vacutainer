// PROD-FILA-RECUSA (3.2.192, 23/12/2026; devolução do juiz do #394). A pasta recusa as gravações de A; A segue lançando (fila); a outra
// estação (B) grava algo que torna uma das alterações de A inválida; a pasta volta. Antes: a fila inteira ficava em "Conflito de versão";
// na 1ª versão (c84edce) a recusada se perdia na recarga, o cadastro ausente descartava uma parada válida, a fila só com a recusada
// prendia em conflito e a hora excluída virava mensagem técnica. Cada cenário é um caso:
//   4 hora excluída por B: a observação grava; o aviso nomeia a hora, o dia, o valor e o motivo, sem mensagem técnica, e não some sozinho
//   2 cadastro não lido: a parada válida continua na fila (nada é descartado) e grava quando o cadastro volta
//   e parada recusada seguida de Concluir turno: o turno não é concluído em silêncio
//   3 só a recusada na fila: sem conflito, fila vazia e nada preso
//   1 o aviso fica guardado neste navegador até Conferi, e só para quem fez (outra pessoa não vê; A volta e vê)
// Exclusivamente dados fictícios (prod-estacoes, pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const TITULO = 'Alterações suas que a base não aceitou';
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const volta = async () => { await A.f.evaluate(() => { window.__recusa = false; }); for (let i = 0; i < 3; i++) { await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1200); } };
  const estado = () => A.f.evaluate(() => ({ conflito: !!Store.S.conflict, status: Store.S.status, erro: Store.S.error, ops: Store.S.ops.length, dirty: Store.S.dirty }));
  const aviso = (p = A) => p.f.evaluate(t => { const o = [...document.querySelectorAll('.overlay')].find(x => x.querySelector(`[aria-label="${t}"]`)); return o ? o.innerText.replace(/\s+/g, ' ') : ''; }, TITULO);
  const conferi = () => A.f.evaluate(() => { const b = document.querySelector('#rcOk'); if (b) b.click(); });
  const dia = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => x.id === t.d);
  const IDS = { 'Pessoa Fictícia A': '9099', 'Pessoa Fictícia Z': '9098' };
  /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
  const pessoa = (p, n) => p.f.evaluate(([n, id]) => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = id; localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000, nome: n })); localStorage.setItem('vac.user', n); vacAoTrocarUsuario(n); }, [n, IDS[n]]);
  const falhas = [];
  const caso = (ok, msg) => { if (!ok) falhas.push(msg); console.log((ok ? 'ok ' : 'VERMELHO ') + msg); };

  const t = await A.f.evaluate(() => {
    const d = curDay(), abertos = d.shifts.filter(s => !s.summary && !s.deleted && s.status !== 'fechado' && (s.intervals || []).filter(i => !i.deleted).length >= 4);
    if (abertos.length < 2) throw new Error('o dia fictício precisa de dois turnos abertos com quatro horas');
    const [p1, p2] = abertos, livres = p1.intervals.filter(i => !i.deleted && !d.events.some(e => !e.deleted && (e.intervalId === i.id || (e.start != null && e.start < i.end && e.end > i.start)))).sort((a, b) => a.start - b.start);
    if (livres.length < 3) throw new Error('o 1º turno precisa de três horas sem parada');
    const code = db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && U.between(d.date, c.validFrom, c.validTo));
    if (!code) throw new Error('sem código de parada simples no cadastro fictício');
    const i2 = p2.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start)[0];
    return { d: d.id, data: d.date, p1: p1.id, p2: p2.id, del: livres[0].id, j: { id: livres[1].id, s: livres[1].start }, k: { id: livres[2].id, s: livres[2].start }, code: code.id, i2: i2.id, v2: (Number(i2.good) || 0) + 700, g2: i2.good ?? null };
  });
  await A.f.evaluate(() => { const P = FileSystemFileHandle.prototype; P.__cw = P.createWritable; P.__gf2 = P.getFile;
    P.createWritable = async function (...a) { if (window.__recusa) throw new Error('A pasta recusou a gravação (falha fictícia do teste).'); return P.__cw.apply(this, a); };
    P.getFile = async function () { if (window.__semCad && this.name === 'vacutainer-cadastros.json') throw new Error('Cadastro ilegível agora (falha fictícia do teste).');
      const f = await P.__gf2.call(this); if (this.name === 'vacutainer-cadastros.json') f.text = async () => { const t = await Blob.prototype.text.call(f); if (window.__semCad) throw new Error('Cadastro ilegível agora (falha fictícia do teste).'); return t; };   /* também a leitura já começada */
      return f; }; });
  const offline = async (fns, args) => A.f.evaluate(async ([fns, t]) => { window.__recusa = true; const r = [];
    for (const f of fns) { try { await new Function('t', 'return ' + f)(t); r.push('ok'); } catch (e) { r.push(e.message); } }
    await Store.flush().catch(() => { }); await new Promise(z => setTimeout(z, 1200)); return r; }, [fns, args]);

  /* 4 · hora excluída por B */
  let r = await offline([`Actions.setIv(t.d, t.del, 'good', 123)`, `Actions.setShiftField(t.d, t.p1, 'note', 'Observação de A na fila')`], t);
  assert.deepEqual(r, ['ok', 'ok'], '4: as duas alterações entram na fila de A: ' + r);
  await reler(B); await B.f.evaluate(t => { Actions.setIv(t.d, t.del, 'good', 0); Actions.deleteInterval(t.d, t.del); }, t); await grava(B);   /* B zera e exclui a hora */
  await volta();
  let e = await estado(), d = await dia(), av = await aviso();
  console.log('4: ' + JSON.stringify(e) + ' · aviso: ' + av.slice(0, 400));
  caso(!e.conflito && e.ops === 0 && !e.dirty, '4 sem conflito e fila vazia: ' + JSON.stringify(e));
  caso(d.shifts.find(s => s.id === t.p1).note === 'Observação de A na fila', '4 a observação de A gravou');
  caso(/Intervalo \d\d:\d\d.\d\d:\d\d de \d\d\/\d\d\/\d{4}/.test(av) && /123/.test(av) && /excluído por outra estação/.test(av), '4 o aviso nomeia a hora, o dia, o valor e o motivo');
  caso(!/Cannot read|undefined|TypeError/.test(av), '4 sem mensagem técnica');
  await A.f.waitForTimeout(8000);
  caso(!!(await aviso()), '4 o aviso não some sozinho (8 s depois)');
  await conferi();

  /* 2 · cadastro não lido na reaplicação: a parada válida não é descartada */
  r = await offline([`Actions.saveEvent(t.d, { codeId: t.code, start: t.j.s, end: t.j.s + 5 })`], t);
  assert.deepEqual(r, ['ok'], '2: a parada entra na fila de A: ' + r);
  /* o cadastro some antes de B gravar: se sumisse depois, a nova tentativa automática da fila (máquina lenta) já teria reaplicado a parada com o
     cadastro bom, e gravá-la estaria certo. O estado é o que o app deixa quando o cadastro não é achado (sem documento e com a marca "ausente") */
  await A.f.evaluate(() => { window.__semCad = true; Store.S.cadDoc = null; Store.S._cadStamp = 'ausente|'; Store.aplicarCadastro(); });
  await reler(B); await B.f.evaluate(t => Actions.setShiftField(t.d, t.p2, 'note', 'B gravou'), t); await grava(B);
  await volta();
  e = await estado(); d = await dia();
  const temParada = d => d.events.some(x => !x.deleted && x.codeId === t.code && x.start === t.j.s);
  console.log('2 sem cadastro: ' + JSON.stringify(e));
  caso(!e.conflito && e.ops >= 1 && e.dirty, '2 a parada continua na fila, sem conflito: ' + JSON.stringify(e));
  caso(!temParada(d) && /cadastro/i.test(e.erro || ''), '2 nada gravado ainda e o motivo é o cadastro: ' + e.erro);
  caso(!(await aviso()), '2 nada é dado como não aceito');
  /* volta pela leitura do próprio app, que monta de novo os tipos de parada (pôr só o documento deixava a tela sem eles e o caso "e" falhava) */
  assert.ok(await A.f.evaluate(async () => { window.__semCad = false; await Store.readCadastro(); return !!Store.S.cadDoc && db().downtimeCodes.length > 0; }), '2: a releitura do cadastro devolve os tipos de parada');
  await volta(); e = await estado(); d = await dia();
  caso(temParada(d) && e.ops === 0 && !e.dirty, '2 com o cadastro de volta, a parada grava: ' + JSON.stringify(e));

  /* e · parada recusada seguida de Concluir turno */
  r = await offline([`Actions.saveEvent(t.d, { codeId: t.code, start: t.k.s, end: t.k.s + 5 })`, `Actions.submitShift(t.d, t.p1, '')`], t);
  assert.deepEqual(r, ['ok', 'ok'], 'e: a parada e o Concluir entram na fila de A: ' + r);
  await reler(B); await B.f.evaluate(t => Actions.saveEvent(t.d, { codeId: t.code, start: t.k.s, end: t.k.s + 5 }), t); await grava(B);
  await volta();
  e = await estado(); d = await dia(); av = await aviso();
  console.log('e: ' + JSON.stringify(e) + ' · ' + d.shifts.find(s => s.id === t.p1).status + ' · aviso: ' + av.slice(0, 500));
  caso(!e.conflito && e.ops === 0 && !e.dirty, 'e sem conflito e fila vazia: ' + JSON.stringify(e));
  caso(d.shifts.find(s => s.id === t.p1).status !== 'pendente de conferência', 'e o turno não foi concluído sem a parada');
  caso(/Parada/.test(av) && /alteração anterior do mesmo dia não foi aceita/.test(av), 'e o aviso diz a parada e por que o Concluir não foi feito');
  await conferi();

  /* 3 e 1 · só a recusada na fila (turno fechado por B); o aviso é guardado e é de A */
  r = await offline([`Actions.setIv(t.d, t.i2, 'good', t.v2)`], t);
  assert.deepEqual(r, ['ok'], '3: a hora entra na fila de A: ' + r);
  await reler(B); await B.f.evaluate(t => Actions.closeShift(t.d, t.p2), t); await grava(B);
  await volta();
  e = await estado(); d = await dia(); av = await aviso();
  const p2 = d.shifts.find(s => s.id === t.p2);
  console.log('3: ' + JSON.stringify(e) + ' · aviso: ' + av.slice(0, 400));
  caso(!e.conflito && e.ops === 0 && !e.dirty && e.status !== 'conflito', '3 sem conflito, fila vazia e nada preso: ' + JSON.stringify(e));
  caso(p2.status === 'fechado' && (p2.intervals.find(i => i.id === t.i2).good ?? null) === t.g2, '3 o turno de B fica fechado e a hora não muda');
  caso(/fechado/.test(av) && new RegExp(String(t.v2)).test(av), '3 o aviso diz o valor e o motivo');
  const guardado = await A.f.evaluate(async () => (await IDB.get('recusadas') || []).map(x => x.dono));
  caso(guardado.length === 1 && /^id:9099\|/.test(guardado[0]), '1 a recusada fica guardada neste navegador, presa à pessoa (ID) e à pasta: ' + guardado);
  await A.f.evaluate(() => { const x = [...document.querySelectorAll('.overlay [data-close]')].pop(); if (x) x.click(); });   /* fechar sem Conferi */
  await pessoa(A, 'Pessoa Fictícia Z'); await A.f.waitForTimeout(1500);
  caso(!(await aviso()), '1 outra pessoa não vê o aviso de A');
  await pessoa(A, 'Pessoa Fictícia A'); await A.f.waitForTimeout(1500);
  av = await aviso();
  caso(/fechado/.test(av), '1 A volta e o aviso aparece de novo (até Conferi)');
  await conferi(); await A.f.waitForTimeout(500);
  const resto = await A.f.evaluate(async () => { Recusadas.visto = null; await Recusadas.confere(); return (await IDB.get('recusadas') || []).length; });
  caso(resto === 0 && !(await aviso()), '1 depois de Conferi, nada fica guardado nem é mostrado');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s)');
  console.log('ok producao-fila-recusa');
}, { pessoas: [['9098', 'Pessoa Fictícia Z']] }).catch(e => { console.error(e); process.exit(1); });
