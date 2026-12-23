// PROD-CONF (22/12/2026): duas estações lançam a produção hora a hora por clique, ao mesmo tempo, na mesma pasta (A nos intervalos pares,
// B nos ímpares, 8 lançamentos cada, 2 por intervalo). Antes, uma estação lia antes e gravava depois da conferência da outra: lançamentos sumiam do arquivo
// com as duas telas em "salvo". Agora: nenhum lançamento some (valor final de cada intervalo e cadeia antes → depois da auditoria sem
// quebra), as duas terminam sem pendência nem conflito, e a produção boa do turno calculada pelo motor é a soma dos intervalos e é a mesma
// nas duas estações. A gravação é atrasada 400 ms (rede lenta) para a corrida acontecer sempre. Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const turnosNaTela = require('./turnos-na-tela.cjs');   /* espera o primeiro turno desenhado antes de ler */
const N = +(process.env.N || 8);
duas(async ({ A, B, erros, arquivo }) => {
  const abrirTurno = async p => { const t = (await turnosNaTela(p.f))[0];
    for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return t; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } return t; };
  /* rede lenta: a gravação da base começa 400 ms depois da leitura, para a corrida entre as estações acontecer de forma confiável */
  for (const p of [A, B]) await p.f.evaluate(() => { const orig = FileSystemFileHandle.prototype.createWritable;
    FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === 'oee-vacutainer-base.json') await new Promise(r => setTimeout(r, 400)); return orig.apply(this, a); }; });
  /* diagnóstico: avisos de erro na tela e chamadas de gravação de cada estação */
  for (const p of [A, B]) await p.f.evaluate(() => { window.__avisos = []; new MutationObserver(() => { for (const t of document.querySelectorAll('.toast.err')) if (!t.__visto) { t.__visto = 1; window.__avisos.push(t.textContent); } }).observe(document.body, { childList: true, subtree: true });
    window.__mut = 0; const m = Store.mutate; Store.mutate = function () { window.__mut++; window.__tr && window.__tr.push('mut rev' + (Store.S.rev + 1)); return m.apply(this, arguments); };
 });
  if (process.env.TRACE) for (const p of [A, B]) await p.f.evaluate(() => { window.__tr = []; const be = Store.S.backend, r = be.read.bind(be), w = be.write.bind(be), T = x => window.__tr.push(x);
    const resumo = t => { try { const d = JSON.parse(t); return 'v' + d.databaseVersion + ' ' + String(d.saveId).slice(-4) + ' n' + d.auditLog.length; } catch (e) { return '?'; } };
    be.read = async () => { const x = await r(); T('read ' + (x ? resumo(x.text) : 'null') + ' | S v' + Store.S.baseVersion + ' rev' + Store.S.rev + ' ops' + Store.S.ops.length + ' conf' + Store.S.confirmadas.length); return x; };
    be.write = async t => { T('write ' + resumo(t)); return w(t); };
    Store.on(w2 => { if (['status', 'voltaram', 'base-anterior', 'saved', 'merged', 'conflict'].includes(w2)) T(w2 + ':' + Store.S.status + (Store.S.error ? '(' + Store.S.error.slice(0, 30) + ')' : '')); }); });
  const turno = await abrirTurno(A); await abrirTurno(B);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), turno);
  assert.ok(ids.length >= 4, 'intervalos do turno: ' + ids.length);
  const meu = { A: ids.filter((_, i) => i % 2 === 0), B: ids.filter((_, i) => i % 2 === 1) }, feitos = { A: [], B: [] };
  const lancar = async (est, p) => {
    for (let k = 0; k < N; k++) {
      const id = meu[est][k % meu[est].length], v = 20 + k * 2 + (est === 'A' ? 0 : 1), sel = `input[data-good="${id}"]`;
      if (!(await p.f.locator(sel).isVisible())) await abrirTurno(p);
      await p.f.waitForSelector(sel + ':not([disabled])', { timeout: 20000 });
      await p.f.fill(sel, String(v)); await p.f.press(sel, 'Enter'); feitos[est].push({ id, v: v * 1000 });   /* a tela lê milhares */
      await p.f.waitForTimeout(600 + Math.floor(Math.random() * 700));
    }
  };
  await Promise.all([lancar('A', A), lancar('B', B)]);
  const estado = p => p.f.evaluate(() => ({ status: Store.S.status, dirty: Store.S.dirty, saving: Store.S.saving, conflito: !!Store.S.conflict }));
  const quietas = async () => { for (let i = 0; i < 60; i++) { const a = await estado(A), b = await estado(B); if (!a.dirty && !b.dirty && !a.saving && !b.saving) return; await A.waitForTimeout(500); } };
  /* espera a reconferência de 2,5 s depois de cada gravação e simula a releitura periódica (foco ou intervalo) nas duas estações */
  await quietas(); await A.waitForTimeout(3500); await quietas();
  for (let r = 0; r < 2; r++) for (const p of [A, B]) { await p.f.evaluate(() => Store.checkExternal()); await quietas(); }
  await A.waitForTimeout(3500); await quietas();
  const f = await arquivo('oee-vacutainer-base.json'), ivs = {}, aud = f.auditLog || [];
  for (const d of f.productionDays) for (const ps of d.shifts || []) for (const iv of ps.intervals || []) ivs[iv.id] = iv.good;
  const esperado = {}; for (const est of ['A', 'B']) for (const x of feitos[est]) esperado[x.id] = x.v;
  const perdidos = Object.entries(esperado).filter(([id, v]) => ivs[id] !== v).map(([id, v]) => ({ id: id.slice(-6), esperado: v, arquivo: ivs[id] }));
  if (perdidos.length) {   /* diagnóstico: estado das duas estações e a trilha de cada intervalo perdido */
    const est = { A: await estado(A), B: await estado(B) }, diag = { A: await A.f.evaluate(() => ({ mut: window.__mut, avisos: window.__avisos })), B: await B.f.evaluate(() => ({ mut: window.__mut, avisos: window.__avisos })) }, trilha = perdidos.map(x => aud.filter(a => a.entityId && a.entityId.endsWith(x.id)).map(a => `${a.user.slice(-1)} ${a.before}→${a.after} v${a.dbVersion}`).join(' | '));
    assert.fail('valor final de cada intervalo no arquivo · perdidos ' + JSON.stringify(perdidos) + ' · estados ' + JSON.stringify(est) + ' · diag ' + JSON.stringify(diag) + ' · TRACE A ' + JSON.stringify(await A.f.evaluate(() => window.__tr)) + ' · TRACE B ' + JSON.stringify(await B.f.evaluate(() => window.__tr)) + ' · versão ' + f.databaseVersion + ' · trilha ' + JSON.stringify(trilha) + ' · lançados ' + JSON.stringify(feitos));
  }
  for (const est of ['A', 'B']) {
    const quebras = [];
    for (const id of meu[est]) {
      const E = aud.filter(x => x.entityId === id && x.field === 'good' && x.user === 'Pessoa Fictícia ' + est);
      for (let i = 1; i < E.length; i++) if (E[i].before !== E[i - 1].after) quebras.push({ id: id.slice(-6), de: E[i - 1].after, para: E[i].before });
      const ult = feitos[est].filter(x => x.id === id).pop(); if (ult && (!E.length || E[E.length - 1].after !== ult.v)) quebras.push({ id: id.slice(-6), ultimo: ult.v, auditado: E.length ? E[E.length - 1].after : null });
    }
    assert.deepEqual(quebras, [], `estação ${est}: nenhum lançamento some da auditoria (cadeia antes → depois)`);
  }
  for (const [n, p] of [['A', A], ['B', B]]) { const e = await estado(p); assert.ok(['salvo', 'conectado'].includes(e.status) && !e.conflito && !e.dirty, 'estação ' + n + ' sem pendência nem conflito (salvo ou relida a versão da outra): ' + JSON.stringify(e)); }
  /* produção boa do turno: soma manual dos intervalos do arquivo = cálculo do motor, igual nas duas estações depois de reler */
  const soma = (() => { for (const d of f.productionDays) { const ps = (d.shifts || []).find(s => s.id === turno); if (ps) return ps.intervals.filter(i => !i.deleted).reduce((t, i) => t + (+i.good || 0), 0); } return null; })();
  const doMotor = p => p.f.evaluate(async t => { await Store.checkExternal(); const r = Engine.computeDay(db(), curDay()), s = r.shifts.find(x => x.ps.id === t); return { good: s.r.good, oee: s.r.oee }; }, turno);
  const mA = await doMotor(A), mB = await doMotor(B);
  assert.equal(mA.good, soma, 'produção boa do turno = soma dos intervalos'); assert.deepEqual(mB, mA, 'o mesmo turno nas duas estações');
  console.log(`ok duas estações, ${N} lançamentos cada: nenhum some, cadeia da auditoria sem quebra, as duas sem pendência; produção do turno ${mA.good} = soma dos intervalos, igual em A e B`);
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
