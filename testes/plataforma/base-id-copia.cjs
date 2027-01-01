// TROCA-BASE-ID, achados do caçador (26/12/2026): a cópia deste navegador, a fila da versão anterior e a base de versão anterior. Pasta OPFS, sem ?demo=1.
//   1 a leitura falha ao abrir, a pessoa altera sobre a cópia, a base é trocada e a leitura volta: a alteração não entra na outra base.
//   2 alteração guardada pela versão anterior (sem _base): não entra sozinha na base nova da mesma pasta; a tela dá a saída.
//   3 cópia de versão anterior e pasta sem a base: a base nova não recebe nada da cópia; o Gel diz que não a usou.
//   4 Paradas, Equipamentos, Iniciativas e Linha 360°: base sumiu e a cópia é de versão anterior: Recriar cria a base vazia, com confirmação; pasta nova também.
//   5 Waste e Gel: backup da versão atual sem identidade é restaurado e a base continua com a dela; o de versão anterior é recusado.
//   6 navegador sem espaço e base trocada: a faixa não diz que ficou guardada e pede para baixar (Gel, Cadastro e as quatro da fila comum).
//   7 Gel sem base na pasta: evento lançado só no navegador (sem barril nem importação) continua depois do F5 e entra na base que nascer.
// Uso: node testes/plataforma/base-id-copia.cjs [1,2,3,4,5,6,7] [paradas,equip,…]
const { M } = require('./base-id.cjs'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), falhas = [];
const [casos, so] = [2, 3].map(i => (process.argv[i] || '').split(',').filter(Boolean)), COMUM = ['paradas', 'equip', 'inic', 'linha'];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
/* leitura negada, escrita que cai (por nome de arquivo) e leitura da fila demorada, ligadas na casca (top) */
const nega = () => { const P = FileSystemFileHandle.prototype, g = P.getFile, c = P.createWritable; const T = k => { try { return top.sessionStorage.getItem('teste.' + k); } catch (e) { return null; } };
  /* fila: a leitura da fila guardada demora ao abrir (a consulta das travas), como na máquina cheia */ const q = LockManager.prototype.query; LockManager.prototype.query = async function () { if (window !== top && T('fila')) await new Promise(r => setTimeout(r, 1400)); return q.call(this); };
  P.getFile = async function (...a) { if (window !== top && T('nega') === this.name) throw new DOMException('leitura negada (teste)', 'NotAllowedError'); return g.apply(this, a); };
  P.createWritable = async function (...a) { if (window !== top && T('cai') === this.name) throw new DOMException('a rede caiu (teste)', 'NetworkError'); return c.apply(this, a); }; };
const outraBase = (d, id) => { const y = structuredClone(d); for (const k of ['auditoria', 'auditLog', 'audit', 'events']) if (Array.isArray(y[k])) y[k] = []; for (const k of ['rev', 'databaseVersion']) if (k in y) y[k] = (y[k] || 0) + 3; y.baseId = id;
  if ('revId' in y) y.revId = 'r' + id; if ('saveId' in y) y.saveId = 's' + id; if ('revBy' in y) y.revBy = 'Outra pessoa'; for (const k of ['createdAt', 'criadoEm']) if (k in y) y[k] = '2026-12-01T00:00:00.000Z'; return y; };
const com = (id, fn, opc) => duas(M[id].rota || id, M[id].titulo, async A => {
  const m = M[id], N = m.arq; await A.p.setViewportSize({ width: 1366, height: 768 }); await A.p.addInitScript(nega); A.dial = []; A.p.on('dialog', d => A.dial.push(d.message()));
  const T = { m, N, A, ler: () => A.p.evaluate(n => __ler(n), N).catch(() => null), por: (d, n = N) => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, [n, JSON.stringify(d)]),
    tira: () => A.p.evaluate(n => fixtureDir.removeEntry(n), N), liga: (k, v) => A.p.evaluate(([k, v]) => sessionStorage.setItem(`teste.${k}`, v), [k, v ? N : '']),
    ev: (f, x) => A.f.evaluate(([f, x]) => (0, eval)('(' + f + ')')(x), [String(f), x]), w: ms => A.p.waitForTimeout(ms),
    ate: (f, ms = 30000) => A.f.waitForFunction(f => { try { return (0, eval)('(' + f + ')')(); } catch (e) { return false; } }, String(f), { timeout: ms }).then(() => 1, () => 0),
    f5: async (cru) => { await A.p.reload(); await A.p.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), dir = window.fixtureDir = await root.getDirectoryHandle('00. Bases'); window.showDirectoryPicker = async () => root;
        window.__ler = async n => { for (let i = 0; ; i++) try { return JSON.parse(await (await (await dir.getFileHandle(n)).getFile()).text()); } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 50)); } }; });
      if (cru) { A.f = await (await A.p.locator(`iframe[title="${m.titulo}"]`).elementHandle({ timeout: 60000 })).contentFrame(); await T.w(5000); } else { A.f = await quadro(A.p, m.titulo); await A.f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); } },
    faz: async t => { const q = await T.ev(m.faz, t); await T.w(1000); await T.ate(m.calmo); return typeof q === 'string' ? q : JSON.stringify(t); }, grava: async () => { await T.ev(m.grava).catch(() => { }); await T.w(1200); await T.ate(m.calmo); await T.ev(m.desenha).catch(() => { }); await T.w(500); },
    tem: async t => JSON.stringify(await T.ler()).includes(t), saida: () => A.f.locator(m.saida).first().isVisible(), tela: () => A.f.evaluate(() => document.body.innerText.replace(/\s+/g, ' ')) };
  if (!await T.ate(m.pronto, 60000)) throw new Error(id + ' não ficou pronto'); await T.w(1000); await T.f5(); await T.ate(m.pronto, 60000); await T.w(1000); return fn(T);   /* o F5 liga o nega() */
}, ['A'], opc);
const C = {
  1: [COMUM, id => com(id, async T => {
    const X = await T.ler(); await T.liga('nega', 1); await T.f5(); await T.w(1500);
    const t = await T.faz('zzcopia'), f0 = await T.ev(T.m.fila); await T.por(outraBase(X, 'base-y')); await T.liga('nega', 0); await T.ev(() => Store.reload()); await T.grava();
    const e = { f0, entrou: await T.tem(t), fila: await T.ev(T.m.fila), saida: await T.saida(), id: (await T.ler()).baseId };
    caso(f0 > 0 && !e.entrou && e.fila === f0 && e.saida && e.id === 'base-y', `${id} · 1 alterada sobre a cópia, com a leitura falhando: não entra na base trocada e a tela dá a saída`, e);
    /* a base que a cópia era volta: grava sozinha */
    const o = structuredClone(X); await T.por(o); await T.grava(); const v = { entrou: await T.tem(t), fila: await T.ev(T.m.fila), id: (await T.ler()).baseId }; caso(v.entrou && !v.fila && v.id === X.baseId, `${id} · 1 a base da cópia volta: a alteração grava nela`, v);
  })],
  2: [[...COMUM, 'gel', 'cad', 'ordens'], id => com(id, async T => {
    if (id === 'ordens') await T.faz('z0'); const X = await T.ler(); await T.liga('cai', 1); if (id === 'ordens') await T.ev(() => { window.__cai = 1; }); const t = await T.faz(id === 'ordens' ? 'a1' : 'zzvelha'), f0 = await T.ev(T.m.fila);
    /* a 4.0.3 não gravava _base na fila (nem p.bases nas Ordens) */
    const n = await T.ev(async id => { if (id === 'ordens') { await ordPendMuda(m => { for (const p of Object.values(m)) delete p.bases; }); return 1; }
      await new Promise(r => setTimeout(r, 800)); const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
      const n = await new Promise((ok, no) => { let n = 0; const t = d.transaction('ops', 'readwrite'), s = t.objectStore('ops'), q = s.getAll(); q.onsuccess = () => { for (const r of q.result) { delete r.op._base; s.put(r); n++; } }; t.oncomplete = () => ok(n); t.onerror = () => no(t.error); }); d.close(); return n; }, id);
    await T.por(outraBase(X, 'base-nova')); await T.liga('cai', 0); await T.f5(); if (!await T.ate(T.m.pronto)) throw new Error(id + ' não voltou: ' + await T.ev(T.m.motivo)); await T.w(1500); await T.grava();
    const e = { n, f0, entrou: await T.tem(t), fila: await T.ev(T.m.fila), saida: await T.saida(), id: (await T.ler()).baseId };
    caso(n > 0 && f0 > 0 && !e.entrou && e.fila > 0 && e.saida && e.id === 'base-nova', `${id} · 2 alteração guardada pela versão anterior: não entra sozinha na base nova e a tela dá a saída`, e);
  })],
  3: [['gel', 'perdas', 'portal', 'ordens', ...COMUM], id => com(id, async T => {
    if (id === 'ordens') await T.ev(() => { window.__cai = 0; }); const t = await T.faz(id === 'ordens' ? 'a1' : 'zzantiga'); await T.w(1500); const tinha = await T.tem(t);
    /* a cópia deste navegador passa a ser a da versão anterior: mesmo conteúdo, sem baseId, com o formato de antes */
    const n = await T.ev(async id => { const velha = o => { if (!o || typeof o !== 'object' || !('baseId' in o)) return 0; delete o.baseId; delete o.schemaVersion; return 1; };
      if (id === 'gel') { await new Promise(r => setTimeout(r, 600)); const d = JSON.parse(await idb.get('data')), n = velha(d); await idb.set('data', JSON.stringify(d)); return n; }
      if (/paradas|equip|inic|linha/.test(id)) { const d = LS.get(id + '.cache', null), n = velha(d); LS.set(id + '.cache', d); return n; }
      const I = id === 'portal' ? Store.idb : IDB, k = id === 'ordens' ? 'ordens' : 'base', d = await I.get(k), n = velha(d); await I.set(k, d); return n; }, id);
    await T.tira(); T.A.dial.length = 0; await T.f5(1); await T.w(3000); const dito = await T.tela();
    if (id === 'ordens') await T.ev(async () => { App.route = 'ordens'; await Ord.carregar(); render(); }); const semNada = !await T.ev(T.m.faz, id === 'ordens' ? 'b2' : 'zznova').then(() => 0, () => 1); await T.w(2500); await T.ev(T.m.grava).catch(() => { }); await T.w(2500); const d = await T.ler();
    caso(tinha && n > 0 && !JSON.stringify(d).includes(t), `${id} · 3 cópia de versão anterior: nada dela entra na base nova`, { tinha, n, semNada, criou: !!d, dial: T.A.dial.map(x => x.slice(0, 200)) });
    if (id === 'gel') caso(d && d.baseId && d.schemaVersion === 2 && !d.lps.length && !d.imports.length && /cópia.{0,60}versão anterior/i.test(dito), 'gel · 3 a base nasce vazia e a tela diz que a cópia de versão anterior não foi usada', { v: d && d.schemaVersion, lps: d && d.lps.length, imp: d && d.imports.length, dito: dito.slice(0, 500) });
  })],
  4: [COMUM, id => com(id, async T => {
    const t = await T.faz('zzantiga'); const orig = await T.ler();
    /* fila e cópia da versão anterior; o arquivo antigo saiu da pasta, como a mensagem pede */
    await T.liga('cai', 1); const p = await T.faz('zzpend'); await T.liga('cai', 0);
    const velha = async () => { await T.ev(async id => { clearTimeout(Store.t); Store.save = async () => { }; for (const o of Store.queue) { delete o._base; } await Store.cache(); const k = id + '.cache', c = LS.get(k, null); delete c.baseId; c.schemaVersion = 1; LS.set(k, c); }, id); };
    /* o arquivo antigo ainda na pasta: a tela diz que é só consulta e como sair */
    { const v = structuredClone(orig); v.schemaVersion = 1; delete v.baseId; await T.por(v); await T.f5(1); await T.w(2500); const fx = T.A.f.locator('#vacSumiu'), dito = await fx.isVisible() ? await fx.innerText() : ''; caso(/versão anterior/.test(dito) && /tire o arquivo antigo/.test(dito) && !/Recriar a base$/m.test(dito.split('\n').slice(1).join('\n')), `${id} · 4 arquivo de versão anterior na pasta: a plataforma mostra que é só consulta e como começar outra`, { dito }); }
    await velha(); await T.tira(); T.A.dial.length = 0; await T.f5(1); await T.w(2500);
    /* o que a pessoa vê e toca, dentro da plataforma: o topo do módulo fica oculto na casca */
    const ve = n => T.A.f.locator('button:visible', { hasText: n }).first(), outra = await ve('Escolher outra pasta').count(), tem = await ve('Recriar a base').count(), diz = tem ? await T.A.f.locator('#vacSumiu').innerText() : '';
    caso(/cria a base vazia/.test(diz) && !/com a cópia deste navegador/.test(diz), `${id} · 4 a faixa diz que Recriar cria a base vazia, sem prometer a cópia antiga`, { diz });
    if (outra) { await T.A.p.evaluate(() => { window.__pk = 0; const o = window.showDirectoryPicker; window.showDirectoryPicker = async () => { window.__pk++; window.showDirectoryPicker = o; throw new DOMException('cancelou', 'AbortError'); }; }); await ve('Escolher outra pasta').click({ timeout: 10000 }); await T.w(1500);
      const forcar = T.A.p.locator('button:visible', { hasText: 'Trocar mesmo assim' }); if (await forcar.count()) { await forcar.click(); await T.w(1000); } }
    const escolheu = outra ? await T.A.p.evaluate(() => window.__pk) : 0;
    caso(outra && escolheu === 1, `${id} · 4 Escolher outra pasta, visível na plataforma, abre a escolha de pasta da plataforma`, { outra, escolheu });
    if (tem) await ve('Recriar a base').click({ timeout: 10000 }); await T.w(3500); await T.ate(T.m.calmo);
    const d = await T.ler(), e = { tem, criou: !!d, id: d && d.baseId, v: d && d.schemaVersion, antigo: JSON.stringify(d).includes(t), pend: JSON.stringify(d).includes(p), fila: await T.ev(T.m.fila), saida: await T.saida(), dial: T.A.dial.map(x => x.slice(0, 400)) };
    caso(e.criou && e.id && e.id !== orig.baseId && e.v === 2 && !e.antigo && !e.pend && e.fila > 0 && e.saida && T.A.dial.some(x => /versão anterior/.test(x) && /vazia/.test(x)), `${id} · 4 base sumiu e a cópia é de versão anterior: Recriar cria a base vazia, com confirmação, e a pendente espera a escolha`, e);
    /* pasta nova, com a cópia de versão anterior */
    if (d) await T.por(orig); await T.liga('fila', 1); await T.f5(); if (!await T.ate(T.m.pronto)) throw new Error(id + ' não abriu depois do F5: ' + await T.ev(T.m.motivo));
    /* a casca liga a pasta antes de a fila guardada ser lida: só com ela lida dá para esvaziá-la. Antes, na máquina cheia, a pendente voltava e a pasta nova era recusada (01/01/2027) */
    if (!await T.ate(() => !Store._lendoFila)) throw new Error(id + ' não leu a fila guardada'); await T.liga('fila', 0);
    const limpa = await T.ev(async () => { const n = Store.queue.length; window.confirm = () => true; Store.queue = []; await Store.cache(); return [n, (await Store.fila.guardadas()).size]; }); if (limpa[0] !== 1 || limpa[1]) throw new Error(id + ' fila não esvaziada: ' + limpa);
    await velha(); await T.f5(); await T.ev(async () => { const r = await navigator.storage.getDirectory(), n = await r.getDirectoryHandle('Pasta-Nova', { create: true }); await n.getDirectoryHandle('00. Bases', { create: true }); await Store.usar(n); });
    await T.w(3000); await T.ate(T.m.calmo); const z = await T.ev(t => Store.commit({ k: 'teste-base-id', tag: t, det: t, r: t }), 'zzoutra').then(() => 1, e2 => e2.message); await T.w(2500);
    const n2 = await T.A.p.evaluate(async n => { try { const r = await navigator.storage.getDirectory(); return JSON.parse(await (await (await (await (await r.getDirectoryHandle('Pasta-Nova')).getDirectoryHandle('00. Bases')).getFileHandle(n)).getFile()).text()); } catch (e) { return null; } }, T.N);
    caso(n2 && n2.baseId && n2.baseId !== orig.baseId && n2.schemaVersion === 2 && !JSON.stringify(n2).includes(t), `${id} · 4 pasta nova: a base nasce vazia, com identidade própria, e grava`, { n2: n2 && [n2.baseId, n2.schemaVersion, n2.rev], z, motivo: await T.ev(T.m.motivo), dial: T.A.dial.slice(-3).map(x => x.slice(0, 200)) });
  })],
  5: [['perdas', 'gel'], id => com(id, async T => {
    await T.faz('zzdobackup'); await T.w(1500); const X = await T.ler(), bk = structuredClone(X); delete bk.baseId; delete bk.exports; const restaura = d => T.ev(id === 'perdas' ? async d => { window.confirm = () => true; try { return String(await restoreBase(d, 'copia.json')); } catch (e) { return 'ERRO ' + e.message; } } : async d => { try { await restoreData(d, await restConferir(d)); return 'true'; } catch (e) { return 'ERRO ' + e.message; } }, d);
    const mu = d => { if (id === 'perdas') d.config = { ...d.config, zzmarca: 'zzrestaurada' }; else d.plan = { ...d.plan, '2020-01-02': { zz: 'zzrestaurada' } }; return d; };
    const v1 = mu(structuredClone(bk)); v1.schemaVersion = 1; const r1 = await restaura(v1); await T.w(1500); const depois1 = await T.tem('zzrestaurada');
    const r2 = await restaura(mu(structuredClone(bk))); await T.w(2500); await T.grava(); const d = await T.ler();
    caso(/ERRO/.test(r1) && /versão anterior/.test(r1) && !depois1, `${id} · 5 backup de versão anterior continua recusado`, { r1, depois1 });
    caso(r2 === 'true' && JSON.stringify(d).includes('zzrestaurada') && d.baseId === X.baseId, `${id} · 5 backup da versão atual sem identidade: restaurado, e a base continua com a dela`, { r2, entrou: JSON.stringify(d).includes('zzrestaurada'), id: d.baseId, era: X.baseId });
  })],
  6: [['gel', 'cad', ...COMUM], id => com(id, async T => {
    const X = await T.ler(); await T.ev(() => { const P = IDBObjectStore.prototype, cheio = () => { throw new DOMException('cheio', 'QuotaExceededError'); }; P.put = cheio; P.add = cheio; Storage.prototype.setItem = cheio; try { Object.getPrototypeOf(localStorage).setItem = cheio; } catch (e) { } try { localStorage.setItem = cheio; } catch (e) { } window.__T = []; const o = window.toast; window.toast = function (t) { __T.push(String(t)); return o.apply(this, arguments); }; });
    await T.por(outraBase(X, 'base-y')); const t = await T.faz('zzcheio'); await T.grava(); const fx = await T.ev(() => (document.getElementById('vacTroca') || {}).innerText || ''), av = await T.ev(() => __T);
    const e = { entrou: await T.tem(t), fila: await T.ev(T.m.fila), fx, av }; caso(!e.entrou && e.fila > 0 && /não (est[áã]o?|ficou|ficaram) guardada/i.test(fx) && /[Bb]aixe/.test(fx) && !/continuam? neste navegador|ficou guardada neste/.test(fx) && !av.some(x => /ficou guardada neste|Continuam? guardadas? neste/.test(x)), `${id} · 6 navegador sem espaço: a faixa diz que não ficou guardada e pede para baixar`, e);
  })],
  7: [['gel'], () => duas('gel', M.gel.titulo, async A => {
    const p = A.p; await p.addInitScript(() => { window.confirm = () => top.sessionStorage.getItem('teste.cria') === '1'; });
    const abre = async () => { await p.reload(); A.f = await quadro(p, M.gel.titulo); await A.f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await p.waitForTimeout(3000); };
    const ler = () => p.evaluate(async () => { try { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle('fifo-base.json')).getFile()).text()); } catch (e) { return null; } });
    await abre(); const semBase = !await ler(); await A.f.evaluate(([f, t]) => (0, eval)('(' + f + ')')(t), [String(M.gel.faz), 'zzsembase']); await p.waitForTimeout(1500);
    await abre(); const naTela = await A.f.evaluate(() => S.events.some(e => e.text === 'zzsembase')), semBase2 = !await ler();
    await p.evaluate(() => sessionStorage.setItem('teste.cria', '1')); await abre(); const d = await ler();
    caso(semBase && semBase2 && naTela && d && d.baseId && d.events.some(e => e.text === 'zzsembase'), 'gel · 7 evento lançado sem base: continua depois do F5 e entra na base que nascer', { semBase, semBase2, naTela, d: d && [d.baseId, d.events.length] });
  }, ['A'], { bases: b => { delete b.gel; } })],
};
(async () => { for (const [n, [ids, f]] of Object.entries(C)) if (!casos.length || casos.includes(n)) for (const id of ids) if (!so.length || so.includes(id)) try { await f(id); } catch (e) { caso(false, `${id} · ${n} não terminou`, e.message.slice(0, 400)); }
  console.log(falhas.length ? `\n${falhas.length} VERMELHO(S)` : '\nbase-id-copia: tudo verde'); if (falhas.length) process.exitCode = 1; })();
