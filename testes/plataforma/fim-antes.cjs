// FIM-ANTES (aprovado pelo responsável, 26/12/2026): o alerta do Lançamento oferece "Produção encerrada antes" quando o plano acaba antes do
// turno. Modo normal, pasta OPFS, clique real. Prova que o gravado (evento, auditoria e resultado do dia) é igual ao do botão do Abono, que
// nada é gravado antes de salvar e os casos em que o botão não aparece. Valores esperados escritos à mão. Dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  if (process.env.CPU_LENTA) for (const p of [A, B]) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.CPU_LENTA });   /* repetição local com a máquina lenta */
  const f = A.f, BT = '[data-ajuste="encerrada"]';
  const grava = async () => { await f.evaluate(() => Store.flush().catch(() => { })); await f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); };
  /* 2º Turno 14:30–23:00; o plano (ORD-DEMO) passa a terminar às 21:00; as duas últimas horas ficam em branco; sem caixas do servidor */
  const montar = (o = {}) => f.evaluate(o => {
    document.querySelectorAll('.overlay [data-close]').forEach(b => b.click());
    Store.mutate(d => {
      const day = d.productionDays.find(x => x.date === '2026-11-15'), pl = d.monthPlans.find(p => p.month === '2026-11'), od = window.__od = window.__od || pl.orders.find(x => x.id === 'ORD-DEMO');
      window.__seg = window.__seg || JSON.parse(JSON.stringify(d.server.segments)); window.__iv = window.__iv || JSON.parse(JSON.stringify(day.shifts.map(s => s.intervals)));
      day.shifts.forEach((s, i) => { s.intervals = JSON.parse(JSON.stringify(window.__iv[i])); s.status = 'em lançamento'; s.off = false; delete s.lancamento; });
      day.status = 'em lançamento'; day.modoLanc = 'hh'; day.events = day.events.filter(e => e.id === 'DEMO-EV-1');
      d.server.segments = o.caixas ? JSON.parse(JSON.stringify(window.__seg)) : [];
      pl.orders = [{ ...od }]; Object.assign(pl.orders[0], { start: '2026-11-15T06:00', startReal: '2026-11-15T06:00', end: '2026-11-15T21:00', endReal: null }, o.ordem || {}); if (o.outra) pl.orders.push({ ...od, id: 'ORD-2', order: '100234568', startReal: null, ...o.outra });
      if (o.semOrdem) pl.orders = [];
      const t2 = day.shifts.find(s => s.snap.code === 'T2'), iv = m => t2.intervals.find(i => i.start === m);
      iv(1260).good = null; iv(1320).good = null; for (const [m, v] of o.good || []) iv(m).good = v;
      const ev = (e, i) => ({ id: 'ev-t' + i, codeId: 'dc_fme', start: null, end: null, minutes: null, note: '', impact: { a: true }, ...e, ...(e.iv ? { intervalId: iv(e.iv).id } : {}), ...(e.t2 ? { productionShiftId: t2.id } : {}) });
      (o.ev || []).forEach((e, i) => day.events.push(ev(e, i)));
      if (o.off) { t2.off = true; t2.offType = 'prog'; t2.offReason = 'teste'; } if (o.fechado) t2.status = 'fechado'; if (o.diaFechado) day.status = 'fechado'; if (o.modo) day.modoLanc = o.modo;
      if (o.total) t2.lancamento = { modo: 'total', total: 300000 }; if (o.extra) t2.intervals.push({ id: 'iv-extra', start: 1380, end: 1410, good: null, kind: 'extra' });
      day._rev = (day._rev || 0) + 1;
    }); Engine.bumpConfig(); App.sel.date = '2026-11-15'; renderNow();
  }, o);
  const quantos = () => f.locator(BT).count();
  /* a tela se refaz no quadro seguinte ao da gravação */
  const saiu = async nome => { await f.waitForFunction(s => !document.querySelector(s), BT, { timeout: 5000 }).catch(() => { throw new Error(nome + ': o botão continua na tela'); }); };
  const abonos = d => d.productionDays.find(x => x.date === '2026-11-15').events.filter(e => e.abono);
  const limpo = e => { const { id, createdAt, updatedAt, revision, deleted, _rev, ...r } = e; return r; };
  const resultado = () => f.evaluate(() => { const r = Engine.computeDay(db(), curDay()).r; return JSON.stringify([r.grossMin, r.deductMin, r.netMin, r.aMin, r.pMin, r.cap, r.metaOp, r.good, r.oee, r.D, r.P, r.coverage]); });
  /* dbVersion é o contador de gravações da base: muda a cada Salvar */
  const auditoria = d => { const { id, ts, entityId, dbVersion, ...r } = d.auditLog.filter(a => a.entity === 'abono' && a.action === 'criação').pop(); return r; };

  // 1. pelo alerta, com clique
  await montar(); await grava();
  assert.equal(await quantos(), 1, 'o alerta das horas sem produção oferece "Produção encerrada antes"');
  const li = f.locator('ul.msgs li', { has: f.locator(BT) });
  assert.match(await li.innerText(), /2º Turno: 2 intervalo\(s\) sem produção informada[\s\S]*2º Turno: o plano termina às 21:00, antes do fim do turno \(23:00\)/);
  const antes = await resultado(), net0 = await f.evaluate(() => Engine.computeDay(db(), curDay()).r.netMin);
  await f.click(BT); await f.waitForSelector('#abOk');
  const tela = () => f.evaluate(() => ({ s: document.querySelector('#abS').value, e: document.querySelector('#abE').value, m: document.querySelector('#abM').value, t: document.querySelector('#abPl').textContent }));
  let t = await tela(); assert.deepEqual([t.s, t.e, t.m], ['21:00', '23:00', 'Produção encerrada antes']); assert.match(t.t, /Vai abonar 21:00.23:00 \(120 min\)\. O plano termina às 21:00/);
  await A.setViewportSize({ width: 360, height: 740 }); assert.ok(await f.evaluate(() => { const r = document.querySelector('#abPl').getBoundingClientRect(), b = document.querySelector('.overlay footer').getBoundingClientRect(); return r.height > 0 && r.bottom <= b.top; }), 'em 360 px, as horas a abonar aparecem sem rolar'); await A.setViewportSize({ width: 1440, height: 1000 });
  await f.fill('#abS', '21:30'); assert.match((await tela()).t, /Vai abonar 21:30.23:00 \(90 min\)/, 'as horas acompanham a correção'); await f.fill('#abS', '21:00');
  assert.equal(abonos(await f.evaluate(() => db())).length, 0, 'abrir a janela não grava');
  await f.click('.overlay [data-close]'); assert.equal(await resultado(), antes, 'cancelar não muda nada'); assert.equal(abonos(await arquivo('oee-vacutainer-base.json')).length, 0);
  await f.click(BT); await f.click('#abOk'); await f.waitForFunction(() => curDay().events.some(e => e.abono)); await grava();
  const d1 = await arquivo('oee-vacutainer-base.json'), e1 = limpo(abonos(d1)[0]), a1 = auditoria(d1), r1 = await resultado();
  assert.deepEqual([e1.start, e1.end, e1.note, e1.abono], [1260, 1380, 'Produção encerrada antes', true]);
  assert.equal(await f.evaluate(() => Engine.computeDay(db(), curDay()).r.netMin), net0 - 120, 'saem 120 min do tempo planejado');
  await saiu('com o abono lançado');
  console.log('ok pelo alerta: 21:00–23:00, 120 min, só depois de salvar');

  // 2. pelo botão do Abono, no mesmo dia: o gravado é igual
  await montar(); await grava();
  await f.evaluate(() => { const t2 = curDay().shifts.find(s => s.snap.code === 'T2'); if (!document.querySelector(`[data-trturno="${t2.id}"]`).classList.contains('on')) document.querySelector(`[data-trturno="${t2.id}"]`).click(); });
  await f.locator('section.tl:not(.tr-oculto) [data-abonoadd]').click(); await f.click('#abEnd'); assert.equal(await f.locator('#abPl').count(), 0, 'pelo Abono, a janela é a de antes');
  await f.fill('#abS', '21:00'); await f.click('#abOk'); await f.waitForFunction(() => curDay().events.some(e => e.abono)); await grava();
  const d2 = await arquivo('oee-vacutainer-base.json');
  assert.deepEqual(limpo(abonos(d2)[0]), e1, 'evento gravado igual ao do Abono'); assert.deepEqual(auditoria(d2), a1, 'auditoria igual'); assert.equal(await resultado(), r1, 'resultado do dia igual');
  console.log('ok evento, auditoria e resultado iguais aos do botão do Abono');

  // 3. zeros digitados depois do fim: o alerta de cobertura oferece
  await montar({ good: [[1260, 0], [1320, 0]] });
  assert.match(await f.locator('ul.msgs li', { has: f.locator(BT) }).innerText(), /cobertura[\s\S]*Produção encerrada antes · 2º Turno/i);
  await f.click(BT); assert.equal((await tela()).s, '21:00'); await f.click('.overlay [data-close]');
  // a mesma oferta na janela Fechar turno
  await montar(); await f.evaluate(() => closeFlow(curDay(), curDay().shifts.find(s => s.snap.code === 'T2').id)); await f.click('.overlay ' + BT); await f.waitForSelector('#abPl'); assert.equal((await tela()).s, '21:00');
  // hora cortada pelo fim do plano, com produção antes dele
  await montar({ ordem: { end: '2026-11-15T21:30' }, good: [[1260, 25000]] }); await f.click(BT); assert.match((await tela()).t, /21:30.23:00 \(90 min\)/);
  // fim real apontado vale mais que o previsto
  await montar({ ordem: { end: '2026-11-15T23:00', endReal: '2026-11-15T21:00' } }); assert.equal(await quantos(), 1, 'fim real apontado');
  console.log('ok cobertura com zero, Fechar turno, hora cortada e fim real');

  // 4. o botão não aparece
  const fora = {
    'plano até o fim do turno': { ordem: { end: '2026-11-15T23:00' } }, 'outra ordem cobre o resto': { outra: { start: '2026-11-15T21:00', end: '2026-11-16T03:00' } },
    'plano sem ordem': { semOrdem: true }, 'ordem sem hora de fim': { ordem: { end: '2026-11-15' } }, 'ordem sem fim': { ordem: { end: null } }, 'outra ordem sem datas': { outra: { start: null, end: null } },
    'plano acaba no 1º turno e o 2º produziu': { ordem: { end: '2026-11-15T14:00' } }, 'plano acaba na hora em que o turno começa': { ordem: { end: '2026-11-15T14:30' } }, 'produção depois do fim': { good: [[1320, 1000]] }, 'caixa do servidor depois do fim': { caixas: true },
    'parada depois do fim': { ev: [{ start: 1290, end: 1320 }] }, 'parada em minutos na hora depois do fim': { ev: [{ iv: 1320, minutes: 20 }] }, 'parada do turno sem hora': { ev: [{ t2: true, minutes: 20 }] },
    'encerrada antes já lançada em minutos': { ev: [{ t2: true, minutes: 120, abono: true, note: 'Produção encerrada antes' }] }, 'hora extra depois do turno': { extra: true },
    'turno fechado': { fechado: true }, 'dia fechado': { diaFechado: true }, 'turno sem produção': { off: true }, 'modo Dia': { modo: 'dia' }, 'turno pelo total': { total: true }
  };
  for (const [nome, o] of Object.entries(fora)) { await montar(o); assert.equal(await quantos(), 0, 'sem o botão: ' + nome); }
  await montar({ outra: { start: '2026-11-16T06:00', end: '2026-11-16T14:00' } }); assert.equal(await quantos(), 1, 'ordem do dia seguinte não atrapalha');
  await montar({ ev: [{ t2: true, minutes: 30, abono: true, note: 'Almoço' }] }); assert.equal(await quantos(), 1, 'outro abono em minutos não atrapalha');
  // hoje, no fuso do cadastro (−03): às 20:59 não; às 21:00, com o plano encerrado, sim
  await A.clock.setFixedTime(new Date('2026-11-15T23:59:00Z')); await montar(); assert.equal(await quantos(), 0, 'hoje, antes do fim do plano');
  await A.clock.setFixedTime(new Date('2026-11-16T00:00:00Z')); await montar(); assert.equal(await quantos(), 1, 'hoje, com o plano encerrado');
  await A.clock.setFixedTime(new Date('2026-11-16T12:00:00Z'));
  // turno que cruza a meia-noite: o 2º Turno passa a 22:00–30:00 (06:00 do dia seguinte) e o plano termina às 02:00 do dia 16
  const noite = fim => f.evaluate(fim => { Store.mutate(d => { const day = d.productionDays.find(x => x.date === '2026-11-15'), t2 = day.shifts.find(s => s.snap.code === 'T2'), m = t2.intervals[0]; t2.snap.start = '22:00'; t2.snap.end = '30:00';
    t2.intervals = [0, 1, 2, 3, 4, 5, 6, 7].map(i => ({ ...m, id: 'iv-n' + i, start: 1320 + i * 60, end: 1380 + i * 60, good: i < 4 ? 50000 : null })); d.monthPlans.find(p => p.month === '2026-11').orders[0].end = fim; day._rev++; }); Engine.bumpConfig(); renderNow(); }, fim);
  const snap = await f.evaluate(() => { const s = curDay().shifts.find(x => x.snap.code === 'T2').snap; return [s.start, s.end]; });
  await montar(); await noite('2026-11-16T02:00'); assert.equal(await quantos(), 1, 'plano termina depois da meia-noite'); await f.click(BT); t = await tela(); assert.deepEqual([t.s, t.e], ['02:00', '06:00']); assert.match(t.t, /\(240 min\)/);
  await f.click('#abOk'); await f.waitForFunction(() => curDay().events.some(e => e.abono)); assert.deepEqual(await f.evaluate(() => { const e = curDay().events.find(x => x.abono); return [e.start, e.end]; }), [1560, 1800]);
  await f.evaluate(s => Store.mutate(d => { const t2 = d.productionDays.find(x => x.date === '2026-11-15').shifts.find(x => x.snap.code === 'T2'); [t2.snap.start, t2.snap.end] = s; }), snap);
  // sem permissão de lançar e sem sessão
  await montar(); await f.evaluate(() => { window.__pode = vacPodeAqui; vacPodeAqui = fn => fn !== 'lancar' && window.__pode(fn); renderNow(); }); assert.equal(await quantos(), 0, 'perfil sem lançar');
  await f.evaluate(() => { vacPodeAqui = window.__pode; renderNow(); }); assert.equal(await quantos(), 1);
  await f.evaluate(() => { localStorage.removeItem('vac.sessao'); renderNow(); }); assert.equal(await quantos(), 0, 'sem sessão');
  console.log('ok fora: ' + Object.keys(fora).join(', ') + ', hoje antes do fim, sem permissão e sem sessão');
  await f.evaluate(() => localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })));

  // 5. hora cortada pelo fim do plano: PPH 72.000; com o plano até 21:05 cabem 72.000 × 5 ÷ 60 = 6.000 peças em 21:00–22:00
  assert.equal(await f.evaluate(() => Engine.computeDay(db(), curDay()).flat.find(x => x.iv.start === 1260).pph), 72000, 'PPH da base fictícia');
  for (const [good, n] of [[60000, 0], [6001, 0], [6000, 1], [5999, 1]]) { await montar({ ordem: { end: '2026-11-15T21:05' }, good: [[1260, good]] }); assert.equal(await quantos(), n, `plano até 21:05 e ${good} peças em 21:00–22:00`); }
  console.log('ok hora cortada: 6.000 cabem até 21:05; 6.001 e 60.000 não');

  // 6. ordens que não são deste turno
  const antiga = (mes, o) => f.evaluate(([mes, o]) => { Store.mutate(d => { d.monthPlans = d.monthPlans.filter(p => p.id !== 'pv'); if (!mes) return; const p = d.monthPlans.find(x => x.month === '2026-11'), v = { ...p.orders[0], id: 'velha', order: '9', startReal: null, end: null, endReal: null, ...o };
    if (mes === '2026-11') p.orders.push(v); else d.monthPlans.push({ ...JSON.parse(JSON.stringify(p)), id: 'pv', month: mes, orders: [v] }); }); Engine.bumpConfig(); renderNow(); }, [mes, o]);
  await montar(); await antiga('2026-06', { start: '2026-06-10T06:00' }); assert.equal(await quantos(), 1, 'ordem de junho, sem fim, não tira o botão');
  await antiga('2026-06', { start: null }); assert.equal(await quantos(), 1, 'ordem de outro mês sem datas não tira o botão');
  await montar(); await antiga('2026-11', { start: '2026-11-03T06:00' }); assert.equal(await quantos(), 1, 'ordem do dia 3, sem fim, já sucedida');
  await montar(); await antiga('2026-11', { start: '2026-11-15T10:00' }); assert.equal(await quantos(), 0, 'ordem deste dia sem fim: plano incompleto');
  await montar(); await antiga(null); console.log('ok ordem de outro mês ou já sucedida não tira o botão');

  // 7. outra estação muda o turno ou o plano com a janela aberta: nada é gravado, a janela diz o que mudou
  const g = B.f, noArq = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => x.date === '2026-11-15');
  const mudancas = {
    produção: ['produção lançada em 22:00.23:00', d => { d.productionDays.find(x => x.date === '2026-11-15').shifts[1].intervals.find(i => i.start === 1320).good = 50000; }],
    plano: ['o plano agora vai até o fim do turno', d => { d.monthPlans.find(p => p.month === '2026-11').orders[0].end = '2026-11-15T23:00'; }],
    'plano dentro do turno': ['o plano agora termina às 22:00', d => { d.monthPlans.find(p => p.month === '2026-11').orders[0].end = '2026-11-15T22:00'; }],
    'turno fechado': ['o turno foi fechado', d => { d.productionDays.find(x => x.date === '2026-11-15').shifts[1].status = 'fechado'; }]
  };
  const toasts = () => f.evaluate(() => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | ')), semToast = () => f.evaluate(() => document.querySelectorAll('.toast').forEach(x => x.remove()));
  const outra = async fn => { await g.evaluate(async src => { await Store.checkExternal(); const fn = eval(src); Store.mutate(d => { fn(d); const y = d.productionDays.find(x => x.date === '2026-11-15'); y._rev = (y._rev || 0) + 1; y.revision = (y.revision || 0) + 1; }); await Store.flush(); }, '(' + fn + ')'); await g.waitForFunction(() => !Store.S.dirty && !Store.S.saving); };
  for (const [nome, [txt, fn]] of Object.entries(mudancas)) {
    await montar(); await grava(); await f.click(BT); await f.waitForSelector('#abOk'); await outra(fn); await semToast();
    await f.click('#abOk'); await f.waitForFunction(() => { const e = document.querySelector('#abErr'); return !e || e.textContent; }, null, { timeout: 30000 });
    const erro = await f.evaluate(() => (document.querySelector('#abErr') || {}).textContent || '');
    assert.match(erro, new RegExp('não foi gravado.*' + txt), nome); assert.doesNotMatch(await toasts(), /Abono salvo/, nome); await grava();
    assert.equal((await noArq()).events.filter(e => e.abono && !e.deleted).length, 0, nome + ': nada gravado');
  }
  // a outra estação grava entre a conferência e a escrita: a reaplicação confere de novo
  await montar(); await grava(); await f.click(BT); await f.waitForSelector('#abOk'); await semToast();
  /* A confere sem mudança; logo depois de lançar o abono na memória, a leitura da base em A espera B gravar. Vale para qualquer leitura (clique,
     foco, intervalo, conferência de 2,5 s): nenhuma delas adianta ou gasta a espera */
  await f.evaluate(() => { const P = FileSystemFileHandle.prototype, gf = P.getFile, o = Actions.saveAbono, solta = new Promise(r => { window.__solta = r; }); window.__volta = () => { P.getFile = gf; Actions.saveAbono = o; window.__solta(); };
    Actions.saveAbono = (...a) => { const r = o(...a); P.getFile = async function () { if (this.name === 'oee-vacutainer-base.json') await solta; return gf.call(this); }; window.__gravou = true; return r; }; });
  if (process.env.LEITURA) await f.evaluate(() => { Store.checkExternal(); window.dispatchEvent(new Event('focus')); });   /* força a leitura automática antes do clique */
  await f.click('#abOk'); await f.waitForFunction(() => window.__gravou, null, { timeout: 30000 }); await outra(mudancas.produção[1]); await f.evaluate(() => window.__volta());
  await f.waitForFunction(() => document.querySelector('#rcOk') && !document.querySelector('#abOk'), null, { timeout: 30000 }); await grava();
  assert.match(await f.locator('.overlay', { has: f.locator('#rcOk') }).innerText(), /O abono não entrou na base: há produção lançada em 22:00.23:00/, 'corrida: o aviso diz o motivo');
  assert.doesNotMatch(await toasts(), /Abono salvo/, 'corrida: não diz que salvou'); { const d = await noArq(); assert.equal(d.events.filter(e => e.abono && !e.deleted).length, 0, 'corrida: nada gravado'); assert.equal(d.shifts[1].intervals.find(i => i.start === 1320).good, 50000, 'corrida: a produção da outra estação fica'); }
  await f.click('#rcOk'); await f.waitForFunction(() => !document.querySelector('#rcOk'));   /* o aviso da recusa, conferido */
  console.log('ok outra estação: produção, plano, turno fechado e corrida na gravação');

  // 8. "salvo" só com a gravação confirmada no arquivo; a falha é simulada só na base da Produção
  const falha = m => f.evaluate(m => { const P = FileSystemFileHandle.prototype; window.__gf = window.__gf || P.getFile; window.__cw = window.__cw || P.createWritable; const alvo = h => h.name === 'oee-vacutainer-base.json';
    P.getFile = async function () { if (m === 'ler' && alvo(this)) throw new DOMException('falha simulada', 'NotReadableError'); if (m === 'lento' && alvo(this)) await window.__libera; return window.__gf.call(this); };
    P.createWritable = async function (...a) { if (m === 'escrever' && this.name.startsWith('oee-vacutainer-base')) throw new DOMException('falha simulada', 'NoModificationAllowedError'); return window.__cw.apply(this, a); };
    if (m === 'gravação presa') P.createWritable = async function (...a) { if (this.name.startsWith('oee-vacutainer-base')) await window.__libera; return window.__cw.apply(this, a); };
    if (m === 'lento' || m === 'gravação presa') window.__libera = new Promise(r => { window.__solta = r; }); }, m);
  const nArq = async () => (await noArq()).events.filter(e => e.abono && !e.deleted).length, GUARDADO = /Abono guardado neste navegador, ainda não confirmado na base/;
  const avisou = async nome => { await f.waitForFunction(() => /Abono/.test([...document.querySelectorAll('.toast')].map(x => x.textContent).join()), null, { timeout: 30000 }).catch(() => { throw new Error(nome + ': sem aviso'); }); return toasts(); };
    const tarde = nome => f.waitForFunction(() => /Abono confirmado na base\./.test([...document.querySelectorAll('.toast')].map(x => x.textContent).join()), null, { timeout: 15000 }).catch(() => { throw new Error(nome + ': confirmado tarde, sem aviso'); });
  const comum = async () => { await f.evaluate(() => abonoModal(curDay(), curDay().shifts.find(s => s.snap.code === 'T2').id)); await f.fill('#abS', '21:00'); await f.fill('#abE', '23:00'); }, pelo = { alerta: () => f.click(BT), Abono: comum };
  for (const [de, abre] of Object.entries(pelo)) {
    for (const m of ['ler', 'escrever']) {
      const nome = `${de}, falha ao ${m}`; await montar(); await grava(); await abre(); await semToast(); await falha(m); await f.click('#abOk'); const t = await avisou(nome);
      assert.match(t, GUARDADO, nome); assert.doesNotMatch(t, /Abono salvo/, nome); assert.equal(await nArq(), 0, nome + ': nada no arquivo'); assert.equal(await f.locator('#abOk').count(), 0, nome + ': a janela fecha');
      await falha(''); await grava(); assert.equal(await nArq(), 1, nome + ': entra quando a base volta'); await tarde(nome);
    }
    await montar(); await grava(); await abre(); await semToast(); await f.click('#abOk'); assert.match(await avisou(de), /Abono salvo\./); assert.equal(await nArq(), 1, de + ': com o aviso, já está no arquivo');
  }
  console.log('ok aviso: salvo só no arquivo; guardado com falha de leitura ou de escrita, pelo alerta e pelo Abono');
  // com a pasta fora, a outra estação lança 22:00–23:00: na volta o abono não entra e a tela diz por quê
  await montar(); await grava(); await f.click(BT); await semToast(); await falha('ler'); await f.click('#abOk'); assert.match(await avisou('recusa'), GUARDADO); await outra(mudancas.produção[1]); await falha(''); await grava();
  const rec = f.locator('.overlay', { hasText: 'Alterações suas que a base não aceitou' }); await rec.waitFor({ timeout: 10000 });
  assert.match(await rec.innerText(), /Abono 21:00.23:00 de 15\/11\/2026[\s\S]*O abono não entrou na base: há produção lançada em 22:00.23:00/); assert.doesNotMatch(await toasts(), /Abono (salvo|confirmado)/); assert.equal(await nArq(), 0); if (process.env.PRINT) await A.screenshot({ path: process.env.PRINT + '/recusa.png' }); await f.click('#rcOk'); await rec.waitFor({ state: 'detached' });
  console.log('ok recusa na volta da pasta: diz que o abono não entrou e o motivo');

  // o botão ainda na tela (antes do redesenho) não abre a janela de novo nem grava o segundo abono
  await montar(); await grava(); await f.click(BT); await semToast(); await f.evaluate(() => { const o = window.requestAnimationFrame, L = []; window.requestAnimationFrame = fn => { L.push(fn); return 0; }; window.__quadro = () => { window.requestAnimationFrame = o; L.forEach(fn => o(fn)); }; });
  await f.click('#abOk'); assert.match(await avisou('segundo clique'), /Abono salvo\./); assert.equal(await quantos(), 1, 'a tela ainda não se refez'); await semToast(); await f.evaluate(s => document.querySelector(s).click(), BT);
  assert.equal(await f.locator('#abOk').count(), 0, 'segundo clique não abre'); assert.match(await toasts(), /O plano ou o lançamento deste turno mudou/); await f.evaluate(() => { Store.checkExternal(); window.__quadro(); }); await saiu('depois do redesenho'); await grava(); assert.equal(await nArq(), 1, 'um abono só');
  console.log('ok segundo clique antes do redesenho: um abono só');

  // 9. leitura lenta: durante a espera nada fecha a janela
  await montar(); await grava(); await f.click(BT); await semToast(); await falha('lento'); await f.click('#abOk');
  assert.match(await f.locator('#abEsp').innerText(), /Conferindo o turno na base e gravando\. Aguarde\./); assert.equal(await f.locator('.overlay [data-close]:not([disabled])').count(), 0, 'Cancelar e ✕ travados');
  await A.keyboard.press('Escape'); await f.evaluate(() => { const o = document.querySelector('.overlay'); o.click(); o.querySelectorAll('[data-close]').forEach(b => b.dispatchEvent(new MouseEvent('click', { bubbles: true }))); });
  assert.equal(await f.locator('#abOk').count(), 1, 'Esc, clique fora, Cancelar e ✕ esperam'); assert.equal(await toasts(), '');
  if (process.env.PRINT) { await A.setViewportSize({ width: 360, height: 740 }); await f.waitForTimeout(1200); await A.screenshot({ path: process.env.PRINT + '/espera-360.png' }); await A.setViewportSize({ width: 1366, height: 768 }); await A.screenshot({ path: process.env.PRINT + '/espera-1366.png' }); await A.setViewportSize({ width: 1440, height: 1000 }); }
  await falha(''); await f.evaluate(() => window.__solta()); assert.match(await avisou('lento'), /Abono salvo\./); assert.equal(await nArq(), 1); assert.equal(await f.locator('#abOk').count(), 0);
  // a leitura nunca responde: em 10 s destrava, diz que nada foi gravado e mantém o preenchido; a resposta tardia não grava
  await montar(); await grava(); await f.click(BT); await f.fill('#abS', '21:30'); await semToast(); await falha('lento'); await f.click('#abOk');
  await f.waitForFunction(() => document.querySelector('#abErr').textContent, null, { timeout: 20000 });
  assert.match(await f.locator('#abErr').innerText(), /não deu para conferir o turno\. O abono não foi gravado/); assert.equal((await tela()).s, '21:30', 'mantém o digitado'); assert.equal(await f.locator('.overlay button[disabled]').count(), 0, 'botões soltos'); assert.equal(await f.locator('#abEsp').innerText(), '');
  await falha(''); await f.evaluate(() => window.__solta()); await f.waitForTimeout(2500); await grava(); assert.equal(await f.evaluate(() => curDay().events.some(e => e.abono)), false, 'resposta tardia não grava'); assert.equal(await nArq(), 0); assert.equal(await toasts(), '');
  await f.click('#abOk'); assert.match(await avisou('nova tentativa'), /Abono salvo\./); assert.equal(await nArq(), 1);
  // a pasta trava durante a escrita: a janela fecha e diz "guardado"; quando responde, grava uma vez
  for (const [de, abre] of Object.entries(pelo)) {
    await montar(); await grava(); await abre(); await semToast(); await falha('gravação presa'); await f.click('#abOk');
    await f.waitForFunction(() => document.querySelector('.toast'), null, { timeout: 20000 }).catch(() => { throw new Error(de + ', gravação presa: sem aviso'); }); assert.match(await toasts(), GUARDADO); assert.equal(await f.locator('#abOk').count(), 0, de + ': janela solta'); assert.equal(await nArq(), 0);
    await falha(''); await f.evaluate(() => window.__solta()); await grava(); assert.equal(await nArq(), 1, de + ': grava quando a pasta responde'); await tarde(de);
  }
  console.log('ok pasta que não responde: 10 s na leitura e na escrita, sem janela presa nem gravação tardia');
  // recusada na conferência, a janela volta a fechar
  await montar(); await grava(); await f.click(BT); await outra(mudancas.produção[1]); await f.click('#abOk'); await f.waitForFunction(() => document.querySelector('#abErr').textContent); await A.keyboard.press('Escape'); assert.equal(await f.locator('#abOk').count(), 0, 'depois da recusa, Esc fecha');
  console.log('ok leitura lenta: Cancelar, ✕, Esc e clique fora esperam, com o texto');

  // 10. hora cortada: velocidade de outro catálogo, troca de catálogo, setup, depois da meia-noite e caixas do servidor
  const cortada = async (fn, arg) => { await f.evaluate(([src, arg]) => { const fn = eval(src); Store.mutate(d => { const day = d.productionDays.find(x => x.date === '2026-11-15'); fn(d, day, day.shifts.find(s => s.snap.code === 'T2'), arg); day._rev = (day._rev || 0) + 1; }); Engine.bumpConfig(); renderNow(); }, ['(' + fn + ')', arg]); return quantos(); };
  const T = [], conta = async (nome, bom, n, fn, o = { ordem: { end: '2026-11-15T21:05' } }) => { await montar(o); assert.equal(await cortada(fn, bom), n, `${nome}: ${bom} peças`); T.push(nome); };
  /* 360056 tem PPH 90.000: até 21:05 cabem 90.000 × 5 ÷ 60 = 7.500 */
  const outroCat = (d, day, t2, bom) => { const v = t2.intervals.find(i => i.start === 1260); v.catalogId = 'cat_360056_2025-01-07'; v.good = bom; };
  await conta('outra velocidade', 7500, 1, outroCat); await conta('outra velocidade', 7501, 0, outroCat);
  /* troca às 21:20, plano até 21:30: no trecho de 90.000, 10 min = 15.000 */
  const troca = (d, day, t2, bom) => { const v = t2.intervals.find(i => i.start === 1260), k = t2.intervals.indexOf(v); t2.intervals.splice(k + 1, 0, { ...v, id: 'iv-troca', start: 1280, catalogId: 'cat_360056_2025-01-07', good: bom }); v.end = 1280; v.good = 24000; }, ate2130 = { ordem: { end: '2026-11-15T21:30' } };
  await conta('troca de catálogo na hora', 15000, 1, troca, ate2130); await conta('troca de catálogo na hora', 15001, 0, troca, ate2130);
  /* setup de 21:00 a 21:03: sobram 2 min até 21:05 = 2.400 */
  const setup = (d, day, t2, bom) => { const v = t2.intervals.find(i => i.start === 1260); v.good = bom; day.events.push({ id: 'ev-setup', codeId: 'dc_fme', start: 1260, end: 1263, minutes: null, note: 'Setup', impact: { a: true } }); };
  await conta('setup antes do fim', 2400, 1, setup); await conta('setup antes do fim', 2401, 0, setup);
  /* depois da meia-noite: plano até 02:05, produção em 02:00–03:00 */
  for (const [bom, n] of [[6000, 1], [6001, 0]]) { await montar(); await noite('2026-11-16T02:05'); assert.equal(await cortada((d, day, t2, bom) => { t2.intervals.find(i => i.start === 1560).good = bom; }, bom), n, `02:00–03:00: ${bom} peças`); }
  /* caixas do servidor às 01:50 e 02:04 (antes do fim) ou 02:06 (depois) */
  const caixas = (d, day, t2, min) => { const b = ServerData.dayStartMin(day.date), L = [1550, min].map(m => b + m), iso = m => new Date(m * 60000).toISOString().slice(0, 19); d.server.segments = [{ ...window.__seg[0], id: 'sg-t', lineId: day.lineId, b0: 1, b1: 2, n: 2, t0: iso(L[0]), t1: iso(L[1]), ...ServerData.enc(L) }]; };
  await montar(); await noite('2026-11-16T02:05'); assert.equal(await cortada(caixas, 1564), 1, 'caixa às 02:04'); await f.click(BT); assert.match((await tela()).t, /A última caixa do servidor é das 02:04/); assert.equal((await tela()).s, '02:05'); await f.click('.overlay [data-close]');
  await montar(); await noite('2026-11-16T02:05'); assert.equal(await cortada(caixas, 1566), 0, 'caixa às 02:06');
  console.log('ok hora cortada: ' + [...new Set(T)].join(', ') + ', depois da meia-noite e caixas do servidor');

  // 11. hora toda abonada não é "sem produção informada"; a abonada em parte e a sem meta continuam. Número esperado à mão
  await f.evaluate(s => Store.mutate(d => { const t2 = d.productionDays.find(x => x.date === '2026-11-15').shifts.find(x => x.snap.code === 'T2'); [t2.snap.start, t2.snap.end] = s; }), snap);   /* desfaz o turno da noite */
  const abono = (start, end) => f.evaluate(([start, end]) => { const day = curDay(), t2 = day.shifts.find(s => s.snap.code === 'T2'); Actions.saveAbono(day.id, t2.id, { codeId: db().downtimeCodes.find(c => c.deductsPlanned && c.active !== false).id, motivo: 'Almoço', start, end, minutes: null }); renderNow(); }, [start, end]);
  const conta11 = async (nome, n) => {
    const r = await f.evaluate(() => { const day = curDay(), t2 = day.shifts.find(s => s.snap.code === 'T2'), re = L => L.map(m => (/2º Turno: (\d+) intervalo\(s\) sem produção informada/.exec(m) || [])[1]).filter(Boolean).map(Number);
      const tela = re([...document.querySelectorAll('#main ul.msgs li')].map(x => x.textContent)); closeFlow(day, t2.id); const fechar = re([...document.querySelectorAll('.overlay ul.msgs li')].map(x => x.textContent)); document.querySelectorAll('.overlay [data-close]').forEach(b => b.click());
      closeFlow(day, null); const dia = re([...document.querySelectorAll('.overlay ul.msgs li')].map(x => x.textContent)); document.querySelectorAll('.overlay [data-close]').forEach(b => b.click());
      return { tela: [...new Set(tela)], fechar, dia, conta: Engine.computeDay(db(), day).shifts.find(s => s.ps.id === t2.id).agg.goodMissing }; });
    const q = n ? [n] : []; assert.deepEqual(r, { tela: q, fechar: q, dia: q, conta: n }, nome);
    await grava(); assert.equal((await arquivo('oee-vacutainer-base.json')).exports.porDia.find(x => x.dia === '2026-11-15').ausentes, n || undefined, nome + ': ausentes no resumo publicado');
  };
  await montar(); await conta11('sem abono: 21–22 e 22–23', 2);
  await montar(); await f.click(BT); await semToast(); await f.click('#abOk'); await avisou('conta'); await f.evaluate(() => renderNow()); await conta11('abono do alerta, 21–23', 0);
  await montar(); await abono(1260, 1380); await conta11('Abono comum, 21–23', 0);
  await montar(); await abono(1290, 1380); await conta11('abono de 21:30 a 23: 21–22 só em parte', 1);
  await montar(); await abono(1320, 1380); await conta11('abono de 22 a 23', 1);
  await montar({ good: [[1260, 0]] }); await conta11('zero digitado é lançamento', 1);
  /* Lançar meu turno › Concluir turno: "N hora(s) sem produção serão consideradas zero" */
  const concluir = async () => { await f.evaluate(() => { window.__rota = App.route; App.opSel = { date: curDay().date, shiftId: curDay().shifts.find(s => s.snap.code === 'T2').shiftId }; App.route = 'shift'; renderNow(); });
    for (const k of ['acidente', 'qn']) await f.selectOption(`.sq-ocorrencias [data-sq-resp="${k}"]`, 'nao'); await f.click('#opDone'); const t = await f.locator('.overlay .mb').last().innerText(); await f.evaluate(() => { document.querySelectorAll('.overlay [data-close]').forEach(b => b.click()); App.route = window.__rota; renderNow(); }); return t; };
  await montar(); assert.match(await concluir(), /2 hora\(s\) sem produção/); await montar(); await abono(1290, 1380); assert.match(await concluir(), /1 hora\(s\) sem produção/);
  await montar(); await abono(1260, 1380); assert.doesNotMatch(await concluir(), /sem produção informada|hora\(s\) sem produção/, 'Concluir turno');
  await montar(); await f.evaluate(() => { window.__mt = db().targets; db().targets = []; Engine.bumpConfig(); renderNow(); }); await conta11('sem meta vigente continua contando', 2); await f.evaluate(() => { db().targets = window.__mt; Engine.bumpConfig(); renderNow(); });
  console.log('ok hora toda abonada não conta como sem produção: tela, Concluir, Fechar turno, Fechar dia e resumo publicado');
  assert.deepEqual(erros.A, [], 'sem erro de JavaScript');
}, { relogio: '2026-11-16T12:00:00Z' }).catch(e => { console.error(e); process.exit(1); });
