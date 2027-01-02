// DECISAO-DUPLA (4.0.37) · duas estações decidem a mesma coisa na mesma ação (funcionou?, situação, prazo, responsável). A segunda não cobre a primeira em silêncio:
//  grava só se o valor ainda é o que a pessoa viu; senão mostra a da outra, com quem e quando, e a pessoa escolhe ficar ou trocar. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + String(e.message).replace(/\s+/g, ' ').slice(0, 700)); } };
const acao = (id, x = {}) => ({ id, titulo: 'Ação ' + id, descricao: '', status: 'concluída', prioridade: 'media', responsavel: 'Pessoa Fictícia A', responsavelId: '9099', apoios: [], prazo: '2026-10-10', prazoOriginal: '2026-10-10', criadaEm: '2026-09-01T12:00:00.000Z', concluidaEm: '2026-10-09T12:00:00.000Z', origem: { tipo: 'manual' }, vinculos: [], checklist: [], comentarios: [], evidencias: [], ...x });
const aberta = id => acao(id, { status: 'em andamento', concluidaEm: null, prazo: '2026-11-20', prazoOriginal: '2026-11-20' });
const bases = B => { B.inic.acoes.push(...['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8'].map(i => acao('AC-' + i)), ...['S1', 'S2', 'P1', 'R1'].map(i => aberta('AC-' + i))); };
const ARQ = 'iniciativas-base.json';
duas('inic', 'Módulo Iniciativas / Ações', async (A, B) => {
  for (const x of [A, B]) { x.p.setDefaultTimeout(15000); await x.f.waitForFunction(() => vacPagina.conectado() && !Store.saving && !Store.queue.length); await x.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; App.tab = 'acoes'; App.ef30Todas = true; render(); }); }
  const a = A.f, b = B.f, le = () => A.p.evaluate(q => __ler(q), ARQ);
  const quieta = f => f.waitForFunction(() => !Store.saving && !Store.queue.length);
  const na = async id => { const d = await le(), x = d.acoes.find(y => y.id === id); return { x, ev: d.eventos.filter(e => e.acao === id) }; };
  // espera a pasta ter o valor: a fila vazia não basta, porque o clique relê a base antes de entrar nela
  const naBase = async (id, v, k = 'eficacia') => { for (let i = 0; i < 150; i++) { if (((await na(id)).x[k] || '') === v) return; await A.p.waitForTimeout(100); } throw new Error(id + ': a base não recebeu ' + k + ' = ' + v); };
  const aviso = (f, id) => f.evaluate(i => [...document.querySelectorAll(`[data-recusa-ac="${i}"]`)].map(e => e.innerText.replace(/\s+/g, ' ')), id);
  const clica = (f, id, v) => f.click(`[data-efac="${id}"][data-ef30="${v}"]`);
  // segura a gravação de B depois do clique: B já conferiu a base e ainda não gravou quando A grava
  const segura = f => f.evaluate(() => { const s = Store.save; window.__solta = () => { Store.save = s; return Store.save(); }; Store.save = async () => { }; });
  const solta = async f => { await f.evaluate(() => __solta()); await quieta(f); };
  const atual = f => f.evaluate(async () => { await Store.reload(); render(); });
  const abreAcao = (f, id) => f.evaluate(i => { App.sel = i; render(); }, id);

  await caso('as duas respondem juntas: fica a primeira e a segunda é avisada, com quem e quando', async () => {
    await segura(b); await clica(b, 'AC-D1', 'sem'); await b.waitForFunction(() => Store.queue.length === 1); await clica(a, 'AC-D1', 'eficaz'); await naBase('AC-D1', 'eficaz'); await solta(b);
    const r = await na('AC-D1'); assert.equal(r.x.eficacia, 'eficaz'); assert.deepEqual(r.ev.map(e => [e.para, e.porId]), [['eficaz', '9099']]);
    await b.waitForSelector('[data-recusa-ac="AC-D1"]'); const [t] = await aviso(b, 'AC-D1'); assert.match(t, /não foi guardada/); assert.match(t, /Pessoa Fictícia A/); assert.match(t, /15\/11/); assert.deepEqual(await aviso(a, 'AC-D1'), []); assert.ok((await b.evaluate(() => __av)).some(x => /não foi guardada/.test(x)));
    assert.equal(await b.evaluate(() => Store.data.acoes.find(x => x.id === 'AC-D1').eficacia), 'eficaz', 'a tela de B mostra o que está na base');
  });
  await caso('o aviso não se perde com a página fechada (fica neste navegador) e não sai da fila nem da base', async () => {
    assert.equal(await b.evaluate(() => (LS.get('inic.recusas', []) || []).length), 1); await atual(b); assert.equal((await aviso(b, 'AC-D1')).length, 1); assert.equal(await b.evaluate(async () => (await Store.fila.minhas() || []).length), 0);
  });
  await caso('Trocar: a pessoa decide ver e trocar; grava, com as duas no histórico', async () => {
    await b.click('[data-recusa-ac="AC-D1"] [data-rtroca]'); await naBase('AC-D1', 'sem'); await quieta(b); const r = await na('AC-D1'); assert.equal(r.x.eficacia, 'sem'); assert.deepEqual(r.ev.map(e => [e.de, e.para, e.porId]), [['', 'eficaz', '9099'], ['eficaz', 'sem', '9089']]); assert.deepEqual(await aviso(b, 'AC-D1'), []);
  });
  await caso('sem corrida forçada: os dois cliques ao mesmo tempo dão uma resposta só e um aviso só', async () => {
    await atual(a); await atual(b); await Promise.all([clica(a, 'AC-D2', 'eficaz'), clica(b, 'AC-D2', 'sem')]); for (let i = 0; i < 100 && !(await na('AC-D2')).x.eficacia; i++) await A.p.waitForTimeout(100); await A.p.waitForTimeout(1500);
    for (const f of [a, b]) { await quieta(f); await atual(f); await quieta(f); } const r = await na('AC-D2'); assert.equal(r.ev.length, 1); const n = [await aviso(a, 'AC-D2'), await aviso(b, 'AC-D2')].map(x => x.length), jaVista = (await Promise.all([a, b].map(f => f.evaluate(() => __av.some(x => /Já respondida/.test(x)))))).filter(Boolean).length;
    assert.equal(n[0] + n[1] + jaVista, 1, JSON.stringify([n, jaVista])); assert.ok(n[r.x.eficacia === 'eficaz' ? 0 : 1] === 0, 'quem ficou gravado não é avisado');
  });
  await caso('B sem a permissão da pasta responde; A já respondeu; B reconecta: a de A fica, B é avisado e pode ficar com ela', async () => {
    await atual(b); await b.evaluate(() => { Store.perm = false; }); await clica(a, 'AC-D3', 'eficaz'); await naBase('AC-D3', 'eficaz'); await quieta(a); await clica(b, 'AC-D3', 'sem'); await b.waitForFunction(() => Store.queue.length === 1); await b.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); }); await quieta(b);
    assert.equal((await na('AC-D3')).x.eficacia, 'eficaz'); await b.waitForSelector('[data-recusa-ac="AC-D3"]'); await b.click('[data-recusa-ac="AC-D3"] [data-rfica]'); assert.deepEqual(await aviso(b, 'AC-D3'), []); await quieta(b); const r = await na('AC-D3'); assert.equal(r.x.eficacia, 'eficaz'); assert.equal(r.ev.length, 1);
  });
  await caso('as duas deram a mesma resposta: uma vez só no histórico, sem pedir decisão', async () => {
    await atual(b); await segura(b); await clica(b, 'AC-D4', 'eficaz'); await b.waitForFunction(() => Store.queue.length === 1); await clica(a, 'AC-D4', 'eficaz'); await naBase('AC-D4', 'eficaz'); await quieta(a); await solta(b); const r = await na('AC-D4'); assert.equal(r.x.eficacia, 'eficaz'); assert.equal(r.ev.length, 1); assert.deepEqual(await aviso(b, 'AC-D4'), []);
  });
  await caso('lista Eficácia do detalhe: mesma regra', async () => {
    await atual(b); await abreAcao(b, 'AC-D5'); await segura(b); await b.selectOption('#efSel', 'sem'); await clica(a, 'AC-D5', 'eficaz'); await naBase('AC-D5', 'eficaz'); await quieta(a); await solta(b); assert.equal((await na('AC-D5')).x.eficacia, 'eficaz'); await b.waitForSelector('[data-recusa-ac="AC-D5"]');
  });
  await caso('lista Eficácia: a mesma pessoa muda de ideia duas vezes seguidas, sem aviso falso', async () => {
    await abreAcao(b, 'AC-D6'); await segura(b); for (const v of ['eficaz', 'acompanhamento', 'sem']) await b.selectOption('#efSel', v); await solta(b); const r = await na('AC-D6'); assert.equal(r.x.eficacia, 'sem'); assert.equal(r.ev.length, 3); assert.deepEqual(await aviso(b, 'AC-D6'), []);
  });
  await caso('reaberta pela outra antes de a resposta chegar: a resposta não entra na ação aberta e não há Trocar', async () => {
    await atual(a); await atual(b); await segura(b); await clica(b, 'AC-D7', 'eficaz'); await b.waitForFunction(() => Store.queue.length === 1); await a.evaluate(() => mudaStatus(Store.data.acoes.find(x => x.id === 'AC-D7'), 'em andamento')); await quieta(a); await solta(b);
    const r = await na('AC-D7'); assert.equal(r.x.status, 'em andamento'); assert.ok(!r.x.eficacia); await b.waitForSelector('[data-recusa-ac="AC-D7"]'); assert.match((await aviso(b, 'AC-D7'))[0], /reaberta/); assert.equal(await b.locator('[data-recusa-ac="AC-D7"] [data-rtroca]').count(), 0);
  });
  await caso('gravada e coberta por outra estação: quem perdeu é avisado, e não cobre de volta', async () => {
    await atual(a); await clica(a, 'AC-D8', 'eficaz'); await naBase('AC-D8', 'eficaz'); await quieta(a); const id = (await na('AC-D8')).ev[0].id;
    await A.p.evaluate(async ([q, id]) => { const d = await __ler(q); d.acoes.find(x => x.id === 'AC-D8').eficacia = 'sem'; d.eventos = d.eventos.filter(e => e.id !== id).concat({ id: 'ev-fict', em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia B', porId: '9089', acao: 'AC-D8', tipo: 'eficácia', de: '', para: 'sem' }); d.auditoria = d.auditoria.filter(e => e.id !== id); d.rev++; d.revId = 'r-fict'; const w = await (await fixtureDir.getFileHandle(q, { create: true })).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, [ARQ, id]);
    await atual(a); await a.waitForSelector('[data-recusa-ac="AC-D8"]'); await quieta(a); assert.equal((await na('AC-D8')).x.eficacia, 'sem'); assert.match((await aviso(a, 'AC-D8'))[0], /Pessoa Fictícia B/);
  });
  // [nome, ação, o que B faz, o que A faz, campo, valor de A, valor de B]
  const H = 'Store.data.acoes.find(x=>x.id===id)';
  for (const [n, id, fb, fa, k, va, vb] of [
    ['situação: A conclui, B cancela', 'AC-S1', `mudaStatus(${H},'cancelada')`, `mudaStatus(${H},'concluída')`, 'status', 'concluída', 'cancelada'],
    ['situação: A cancela, B conclui', 'AC-S2', `mudaStatus(${H},'concluída')`, `mudaStatus(${H},'cancelada')`, 'status', 'cancelada', 'concluída'],
    ['prazo: as duas adiam', 'AC-P1', `adiar(${H});document.querySelector('#pzD').value='2026-12-20';document.querySelector('#pzM').value='peça';document.querySelector('.mod [data-ok]').click()`, `adiar(${H});document.querySelector('#pzD').value='2026-12-10';document.querySelector('#pzM').value='férias';document.querySelector('.mod [data-ok]').click()`, 'prazo', '2026-12-10', '2026-12-20'],
    ['responsável: as duas transferem', 'AC-R1', `transferir(${H});document.querySelector('#trR').value='9089';document.querySelector('.mod [data-ok]').click()`, `transferir(${H});document.querySelector('#trR').value='';document.querySelector('.mod [data-ok]').click()`, 'responsavelId', '', '9089']])
    await caso(n + ': fica a primeira, a segunda decide', async () => {
      await atual(a); await atual(b); await segura(b); await b.evaluate(([f, id]) => new Function('id', f)(id), [fb, id]); await a.evaluate(([f, id]) => new Function('id', f)(id), [fa, id]); await quieta(a); await solta(b);
      let r = await na(id); assert.equal(r.x[k] || '', va); assert.equal(r.ev.length, 1); await b.waitForSelector(`[data-recusa-ac="${id}"]`); await b.click(`[data-recusa-ac="${id}"] [data-rtroca]`); await naBase(id, vb, k); await quieta(b); r = await na(id); assert.equal(r.x[k], vb); assert.equal(r.ev.length, 2); if (k === 'status') assert.equal(!!r.x.concluidaEm, vb === 'concluída');
    });
  await caso('campos diferentes na mesma ação continuam os dois, sem aviso', async () => {
    await atual(a); await atual(b); await segura(b); await b.evaluate(() => mudaStatus(Store.data.acoes.find(x => x.id === 'AC-P1'), 'aguardando')); await a.evaluate(() => Store.commit({ k: 'campos', ac: 'AC-P1', f: { titulo: 'Título de A' }, ev: { tipo: 'edição', para: '' } })); await quieta(a); await solta(b); const r = await na('AC-P1'); assert.deepEqual([r.x.status, r.x.titulo], ['aguardando', 'Título de A']); assert.deepEqual(await aviso(b, 'AC-P1'), []);
  });
  await caso('sem permissão de lançar: vê o aviso, sem Trocar', async () => {
    const n = await b.evaluate(() => { const v = vacPodeAqui; vacPodeAqui = f => f !== 'lancar' && v(f); render(); const r = [document.querySelectorAll('[data-recusa-ac]').length, document.querySelectorAll('[data-rtroca]').length]; vacPodeAqui = v; render(); return r; }); assert.ok(n[0] > 0); assert.equal(n[1], 0);
  });
  assert.deepEqual([...A.erros, ...B.erros], []); if (falhas.length) throw new Error(falhas.length + ' falha(s)'); console.log('ok acao-decisao-dupla');
}, ['A', 'B'], { bases }).catch(e => { console.error(e); process.exit(1); });
