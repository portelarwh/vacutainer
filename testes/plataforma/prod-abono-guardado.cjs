// ABONO-GUARDADO (01/01/2027) · abono salvo com a pasta fora do ar, página fechada e reaberta, e outra estação gravando no meio. Ao gravar as alterações
// guardadas, o abono não entra por cima da produção que a outra estação lançou nas horas dele, nem do plano que mudou: fica na lista, com o motivo. Sem
// mudança nas horas dele, entra. Antes, entrava sozinho por cima. Duas estações, pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const DIA = '2026-11-15', BT = '[data-ajuste="encerrada"]';
duas(async ({ A, B, erros, arquivo }) => {
  A.removeAllListeners('dialog'); A.on('dialog', d => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => { }));   /* a pessoa fecha mesmo com a alteração pendente */
  const falhas = [], quieto = X => X.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }), grava = async X => { await X.f.evaluate(() => Store.flush().catch(() => { })); await quieto(X); };
  const muda = (X, o) => X.f.evaluate(([dia, o]) => { Store.mutate((d, audit) => {
    const day = d.productionDays.find(x => x.date === dia), pl = d.monthPlans.find(p => p.month === dia.slice(0, 7)), t2 = day.shifts.find(s => s.snap.code === 'T2');
    if (o.monta) { day.shifts.forEach(s => { s.status = 'em lançamento'; s.off = false; delete s.lancamento; }); day.status = 'em lançamento'; day.modoLanc = 'hh'; day.events = day.events.filter(e => e.id === 'DEMO-EV-1'); d.server.segments = []; pl.orders = pl.orders.filter(x => x.id === 'ORD-DEMO');
      Object.assign(pl.orders[0], { start: dia + 'T06:00', startReal: dia + 'T06:00', end: dia + 'T21:00', endReal: null }); for (const m of [1260, 1320]) t2.intervals.find(i => i.start === m).good = null; }
    if (o.fim) pl.orders[0].end = dia + 'T' + o.fim; for (const [m, v] of o.good || []) t2.intervals.find(i => i.start === m).good = v; if (o.nota) day.note = o.nota;
    audit({ action: 'edição', entity: 'prova', entityId: 'p' + Math.random(), field: 'x', before: '', after: '1' }); day._rev = (day._rev || 0) + 1; }); Engine.bumpConfig(); App.sel.date = dia; App.route = 'launch'; renderNow(); }, [DIA, o]);
  const fora = (X, liga) => X.f.evaluate(liga => { const P = FileSystemFileHandle.prototype; if (!window.__cw) { window.__cw = P.createWritable; P.createWritable = async function (...a) { if (window.__fora && /^oee-vacutainer-base/.test(this.name)) throw new DOMException('pasta fora do ar (simulada)', 'NoModificationAllowedError'); return __cw.apply(this, a); }; } window.__fora = liga; }, liga);
  const limpaTela = X => X.f.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.remove()));
  const abonos = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(x => x.date === DIA).events.filter(e => e.abono && !e.deleted).map(e => [e.start, e.end, e.note]);
  const reabre = async () => { await A.reload(); A.f = await quadro(A, 'Módulo Produção'); await A.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta' && Store.S.cadDoc, null, { timeout: 60000 }); await A.waitForTimeout(1000); };
  const caso = async (nome, { antes = {}, abono, outra, entra, motivo }) => { try {
    await limpaTela(A); await A.f.evaluate(() => Store.checkExternal()); await muda(A, { monta: true, ...antes }); await grava(A); await B.f.evaluate(() => Store.checkExternal());
    await A.bringToFront(); await fora(A, true);
    if (abono === 'alerta' || abono === 'reescrito') { await A.f.click(BT); if (abono === 'reescrito') await A.f.fill('#abM', 'Falta de material fictícia'); await A.f.click('#abOk'); } else await A.f.evaluate(([dia, a]) => { const d = curDay(); Actions.saveAbono(d.id, d.shifts.find(s => s.snap.code === 'T2').id, a); }, [DIA, abono]);
    await A.f.waitForFunction(() => curDay().events.some(e => e.abono && !e.deleted)); await A.f.evaluate(() => Store.flush().catch(() => { })); await A.waitForTimeout(600); await A.f.waitForFunction(async () => (await Promise.all((await Store.IDB.chaves('pend:')).map(k => Store.IDB.get(k)))).some(v => v && v.db && v.db.productionDays.some(d => (d.events || []).some(e => e.abono && !e.deleted))), null, { timeout: 15000 }); assert.deepEqual(await abonos(), [], 'com a pasta fora do ar nada chega a ela');
    await B.f.evaluate(() => Store.checkExternal()); await muda(B, outra); await grava(B); await reabre();
    const r = await A.f.evaluate(async () => { let L, p; for (let i = 0; i < 100 && !p; i++) { if (i) await new Promise(r => setTimeout(r, 200)); L = await Store.listaGuardadas(); p = L.find(x => x.db.productionDays.some(d => (d.events || []).some(e => e.abono && !e.deleted))); }   /* a trava da página fechada pode demorar a sair */ if (!p) return { sem: L.length };
      const pl = await Store.planoReaplicar(p), i = pl.itens.find(x => x.entity === 'abono'), res = await Store.reaplicar(p, {}); return { tipo: i && i.tipo, motivo: i && i.motivo, res }; });
    await quieto(A); const ab = await abonos();
    if (entra) { assert.equal(r.tipo, 'auto', JSON.stringify(r)); assert.equal(ab.length, 1); } else { assert.deepEqual(ab, [], 'o abono entrou por cima: ' + JSON.stringify(r)); assert.equal(r.tipo, 'fora', JSON.stringify(r)); assert.match(r.motivo, motivo); assert.equal(r.res.ficaram, 1, 'a alteração continua guardada'); }
    console.log('ok    ' + nome + (r.motivo ? ' · ' + r.motivo : '')); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); }
    await fora(A, false); await limpaTela(A); await A.f.evaluate(async () => { for (const p of await Store.listaGuardadas()) await Store.discardPending(p); }); };
  const MANUAL = { start: 1260, end: 1380, motivo: 'Treinamento fictício' };
  await caso('alerta: a outra estação lançou produção na última hora', { abono: 'alerta', outra: { good: [[1320, 30000]] }, motivo: /há produção de outra estação em 22:00.23:00/ });
  await caso('alerta: a outra estação mudou o fim do plano', { abono: 'alerta', outra: { fim: '22:00' }, motivo: /o plano agora termina às 22:00/ });
  await caso('alerta com o motivo reescrito: a outra estação mudou o fim do plano', { abono: 'reescrito', outra: { fim: '22:00' }, motivo: /o plano agora termina às 22:00/ });
  await caso('alerta com o motivo reescrito, no meio da hora: produção além do que cabe', { antes: { fim: '21:30' }, abono: 'reescrito', outra: { good: [[1260, 60000]] }, motivo: /há produção lançada em 21:00.22:00 além do que cabe/ });
  await caso('alerta com o motivo reescrito, a outra estação mudou outra coisa: o abono entra', { abono: 'reescrito', outra: { nota: 'nota fictícia 2' }, entra: true });
  await caso('alerta no meio da hora: produção além do que cabe até o fim do plano', { antes: { fim: '21:30' }, abono: 'alerta', outra: { good: [[1260, 60000]] }, motivo: /há produção lançada em 21:00.22:00 além do que cabe/ });
  await caso('abono comum com horário: a outra estação lançou produção nas horas dele', { abono: MANUAL, outra: { good: [[1260, 40000]] }, motivo: /há produção de outra estação em 21:00.22:00/ });
  await caso('alerta: a outra estação mudou outra coisa: o abono entra', { abono: 'alerta', outra: { nota: 'nota fictícia' }, entra: true });
  await caso('abono comum com horário, a outra estação lançou zero: o abono entra', { abono: MANUAL, outra: { good: [[1260, 0]] }, entra: true });
  await caso('abono comum com horário, produção que já estava na cópia: o abono entra, como na tela', { antes: { good: [[1260, 20000]] }, abono: MANUAL, outra: { nota: 'outra nota fictícia' }, entra: true });
  try { assert.deepEqual([erros.A, erros.B], [[], []]); } catch (e) { falhas.push('erros'); console.error('FALHA erros: ' + JSON.stringify(erros)); }
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok ABONO-GUARDADO');
}, { relogio: '2026-11-16T12:00:00Z' }).catch(e => { console.error(e); process.exit(1); });
