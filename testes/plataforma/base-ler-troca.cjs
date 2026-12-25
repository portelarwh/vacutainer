// BASE-LER-TROCA (25/12/2026): outra estação troca o arquivo da própria base no instante em que Administração, Produção, Waste ou Gel o lê (um NotFoundError no getFile() ou no text()).
// O erro entra em cada leitura, uma por vez, na releitura periódica e em toda a gravação (antes, na conferência e depois de escrever): nenhum aviso de base sumida, nada de "não gravou",
// nenhuma cópia baixada, e a alteração entra uma vez. Base ausente de verdade continua com aviso e sem gravar. Pasta e dados fictícios. Uso: node base-ler-troca.cjs [portal|oee|perdas|gel]
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), so = process.argv[2], falhas = [];
const M = {
  portal: { titulo: 'Módulo Administração', arq: 'portal-base.json', pronto: () => Store.mode === 'pasta' && Store.dir && Cad.base && !Store.pending, periodica: () => { Store.mod = 0; return Store.sync(true); },
    grava: v => Store.commit(v, b => { b.config.avisoDias = (b.config.avisoDias || 0) + 1; }), estado: () => [Store.err || '', !!Store.pending], n: (b, v) => b.audit.filter(x => x.a === v).length },
  oee: { titulo: 'Módulo Produção', arq: 'oee-vacutainer-base.json', pronto: () => Store.S.mode === 'pasta' && Store.S.db && !Store.S.dirty && !Store.S.saving, periodica: () => Store.checkExternal(),
    grava: async v => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: v, field: 'x', before: '', after: '1' }); }); await Store.flush().catch(() => {}); }, estado: () => [Store.S.status === 'erro' ? Store.S.error : '', !!Store.S.dirty], n: (b, v) => b.auditLog.filter(x => x.entityId === v).length },
  perdas: { titulo: 'Módulo Waste', arq: 'perdas-base.json', pronto: () => ST.mode === 'pasta' && !ST.pending, periodica: () => { ST.mod = 0; return syncNow(true); },
    grava: v => commit('Comentário', b => { b.comments.push({ id: uid(), ordem: '900', tipo: 'comentário', texto: v, user: user(), data: nowISO(), ativo: true }); }, v), estado: () => [ST.err || '', !!ST.pending], n: (b, v) => b.audit.filter(x => x.d === v).length },
  gel: { titulo: 'Módulo Gestão de Gel', arq: 'fifo-base.json', pronto: () => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy && !FS.pending.length, periodica: () => { FS.mod = 0; return fsRefresh(); },
    grava: async v => { /* com a cópia do dia por fazer */ FS.bkDay = null; FS.bk = null; await (await fsSub(PAGE.backupDir)).removeEntry(bkNome('diario')).catch(() => {}); const l = [...S.lps.values()].find(l => !l.inUse), ch = newCh(); ch.events.push({ id: 'EV-' + v, type: 'obs', at: nowDT(), lp: l.lp, text: v, resp: 'Fictícia', blocking: false }); await backend.commit(ch); }, estado: () => [FS.err || (FS.bk && FS.bk.err) || '', FS.pending.length > 0], n: (b, v) => b.events.filter(x => x.id === 'EV-' + v).length },
};
(async () => {
  for (const [id, m] of Object.entries(M)) { if (so && so !== id) continue; await abrir(id, m.titulo, async (f, p, erros) => {
    const caso = async (n, fn) => { n = m.titulo + ', ' + n; try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700)); } };
    await f.waitForFunction(m.pronto, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    await f.evaluate(([arq, per, gr, est]) => {
      window.confirm = () => true; window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.__dl = 0; for (const W of [window, parent]) { const c = W.HTMLAnchorElement.prototype.click; W.HTMLAnchorElement.prototype.click = function () { if (this.download) { __dl++; return; } return c.call(this); }; }
      Object.assign(window, { __per: (0, eval)('(' + per + ')'), __gr: (0, eval)('(' + gr + ')'), __est: (0, eval)('(' + est + ')') });
      /* alvo: qual leitura do módulo falha (1 = a primeira); a casca, que lê a mesma base ao lado, não conta */
      window.__inj = { que: '', alvo: 0, n: 0 }; const nome = new WeakMap(), bate = que => { if (__inj.que !== que || !/about:srcdoc/.test(new Error().stack)) return false; return ++__inj.n === __inj.alvo; }, troca = () => Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError'));
      for (const W of [window, parent]) {
        const H = W.FileSystemFileHandle.prototype, g = H.getFile, B = W.Blob.prototype, x = B.text, s = B.slice;
        H.getFile = function () { return this.name === arq && bate('getFile') ? troca() : g.call(this); };
        B.slice = function (...a) { const r = s.apply(this, a); if (this.name === arq) nome.set(r, arq); return r; };
        B.text = function () { return (this.name === arq || nome.get(this) === arq) && bate('text') ? troca() : x.call(this); };
      }
      window.__roda = async (que, alvo, fn, v) => { __av.length = 0; __dl = 0; Object.assign(__inj, { que, alvo, n: 0 }); try { await fn(v); } catch (e) { __av.push('ERRO ' + (e.message || e)); } const usou = __inj.n >= alvo; __inj.que = ''; const [err, pend] = __est(); return { usou, err, pend, av: __av.filter(a => /n[ãa]o consegui|sumiu|não est[áa]|nada foi|gravad|alterada por|ERRO|troca/i.test(a)).join(' | '), dl: __dl }; };
    }, [m.arq, String(m.periodica), String(m.grava), String(m.estado)]);
    const le = () => p.evaluate(n => __lerArquivo(fixtureDir, n), m.arq), calmo = () => f.waitForFunction(m.pronto, null, { timeout: 40000 });
    let v = 0;
    for (const [nome, fn] of [['releitura periódica', '__per'], ['gravação', '__gr']]) for (const que of ['getFile', 'text']) await caso(`${nome}: um NotFoundError em cada ${que}()`, async () => {
      const ruins = []; let k = 1;
      for (; k < 20; k++) { const marca = 'blt-' + ++v, r = await f.evaluate(([que, k, fn, marca]) => __roda(que, k, window[fn], marca), [que, k, fn, marca]); if (!r.usou) break; if (r.err || r.pend || r.av || r.dl) ruins.push({ k, ...r });
        await f.evaluate(() => __per()); await calmo(); if (fn === '__gr') assert.equal(m.n(await le(), marca), 1, `leitura ${k}: a alteração não entrou uma vez`); }
      assert.ok(k > 1, 'nenhuma leitura recebeu o erro'); assert.deepEqual(ruins, []);
    });
    await caso('base ausente de verdade: avisa, não grava nem recria; de volta, a alteração entra', async () => {
      const t = await p.evaluate(async n => { const t = await __lerTexto(fixtureDir, n); await fixtureDir.removeEntry(n); return t; }, m.arq);
      const a = await f.evaluate(() => __roda('', 1, __per)); if (id !== 'gel') assert.ok(a.err, 'sem aviso na releitura');   /* o Gel só avisa ao gravar */
      await f.evaluate(() => __roda('', 1, __gr, 'blt-ausente')); await f.waitForFunction(() => { const [e, p] = __est(); return e && p; }, null, { timeout: 15000 }); assert.equal(await p.evaluate(n => fixtureDir.getFileHandle(n).then(() => 'existe', e => e.name), m.arq), 'NotFoundError', 'recriou');
      await p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, [m.arq, t]);
      await f.evaluate(async () => { await __per(); if (typeof fsFlush === 'function') await fsFlush(); }); await calmo(); assert.equal(m.n(await le(), 'blt-ausente'), 1); assert.equal((await f.evaluate(() => __est()))[0], '');
    });
    await caso('sem erro na página', async () => assert.deepEqual(erros, []));
  }); }
  if (falhas.length) process.exitCode = 1; else console.log('ok base-ler-troca');
})().catch(e => { console.error(e); process.exit(1); });
