// FILA-ABA-VIVA · duas abas do mesmo módulo no mesmo computador. A 1ª fica em segundo plano, com o sinal de vida atrasado pelo navegador e uma alteração por gravar; a 2ª abre.
// A 2ª não pode tomar a fila da 1ª: as duas gravariam a mesma alteração e, com a pasta fora do ar numa delas, a antiga voltaria por cima da mais nova. Dona fechada: a fila é recolhida. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], so = process.argv[2];
const MOD = [
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', t => Store.commit({ k: 'campos', ac: Store.data.acoes[0].id, f: { titulo: t } }), b => b.acoes[0].titulo],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', t => Store.commit({ k: 'osc', ac: Store.data.os[0].id, f: { descricao: t } }), b => b.os[0].descricao],
  ['paradas', 'Módulo Paradas', 'paradas-base.json', t => Store.commit({ k: 'cfg', key: 'zzCampo', v: t }), b => (b.config || {}).zzCampo],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', t => Store.commit({ k: 'chk', it: { id: 'CK-VIVA', titulo: t, ponto: null, posto: null, frequencia: 'turno', ativo: true } }), b => (b.checklists || []).concat(b.itens || []).find(x => x.id === 'CK-VIVA')?.titulo ?? (JSON.stringify(b).match(/"id":"CK-VIVA","titulo":"([^"]*)"/) || [])[1]],
  ['perdas', 'Módulo Waste', 'perdas-base.json', t => { const x = B.comments.find(c => c.id === 'COM-VIVA'); const v = { tipo: 'comentário', texto: t }; return x ? commit('Comentário editado', opMut('comentario', { ed: true, id: x.id, novoId: uid(), ordem: x.ordem, v, viu: { ...x }, viuF: Object.fromEntries(Object.keys(v).map(k => [k, x[k]])) }), 'ordem 900') : commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: 'COM-VIVA', ordem: '900', v }), 'ordem 900'); }, b => (b.comments || []).find(c => c.id === 'COM-VIVA')?.texto],
];
/* pasta que lê e não grava: vale para a página e o quadro, e continua depois do F5 */
const trava = () => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = function (...a) { if (sessionStorage.getItem('__fora') === '1') return Promise.reject(new DOMException('pasta fora do ar', 'NotReadableError')); return o.apply(this, a); }; };
(async () => {
  for (const [mod, tit, arq, faz, valor] of MOD) { if (so && so !== mod) continue;
    const caso = async (n, f) => { try { await f(); console.log('ok ' + mod + ': ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + mod + ': ' + n + ': ' + e.message.slice(0, 500).replace(/\s+/g, ' ')); } };
    await duas(mod, tit, async (A, B) => {
      const quadro = async (X, solta) => { const h = await X.p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame(); await X.f.waitForFunction(s => window.vacPagina?.pronto() && (s || vacPagina.conectado()), solta, { timeout: 60000 }); };
      const fora = (X, v) => X.p.evaluate(v => sessionStorage.setItem('__fora', v ? '1' : ''), v), ler = () => B.p.evaluate(async a => { const r = await navigator.storage.getDirectory(), d = await (await r.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle(a)).getFile()).text()); }, arq);
      const est = X => X.f.evaluate(() => PAGE.id === 'perdas' ? { q: WF.Q.length + (WF.Q.length ? 0 : +!!ST.pending), g: false, e: window.__e } : { q: Store.queue.length, g: !!Store.saving });
      const grava = X => X.f.evaluate(() => { PAGE.id === 'perdas' ? syncNow(true).catch(e => { window.__e = e.message; }) : Store.save(); }), espera = async (f, m, ms = 20000) => { for (const t = Date.now(); ; await new Promise(r => setTimeout(r, 150))) { const v = await f(); if (v) return v; if (Date.now() - t > ms) throw new Error(m); } };
      const limpo = async X => { await fora(X, false); for (let i = 0; i < 6; i++) { await grava(X); try { await espera(async () => { const e = await est(X); return !e.q && !e.g; }, 'fila não esvaziou', 5000); return; } catch (e) { if (i === 5) throw new Error('fila não esvaziou: ' + JSON.stringify(await est(X))); } } };
      const uso = (b, id) => (b.auditoria || b.audit || []).filter(a => (a.id || a.op) === id || a.op === id).length;
      for (const X of [A, B]) { await X.p.addInitScript(trava); await X.p.reload(); await quadro(X); }
      const ultimo = X => X.f.evaluate(() => (PAGE.id === 'perdas' ? WF.Q : Store.queue).at(-1)?.qid);
      let id1; await A.f.evaluate(faz, 'V0'); await limpo(A); assert.equal(valor(await ler()), 'V0', 'preparo');
      await caso('a 2ª abre com a 1ª em segundo plano: não toma a fila, e a alteração mais nova da 1ª é a que fica', async () => {
        await fora(A, true); await A.f.evaluate(faz, 'V1'); id1 = await ultimo(A); assert.ok(id1); await A.p.waitForTimeout(1500); assert.equal((await est(A)).q, 1);
        await A.f.evaluate(pg => { const s = localStorage.setItem.bind(localStorage), k = 'vac.aba.' + pg + '.' + vacFila(pg).aba, v = () => { s(k, JSON.stringify({ t: Date.now() - 60000, pend: vacFila(pg).pend })); }; v(); window.__velho = setInterval(v, 40); }, mod);
        /* Waste guarda a base inteira pendente: a 2ª não conecta enquanto a dona vive ("grave ou feche aquela aba") */ const w = mod === 'perdas'; await fora(B, true); await B.p.reload(); await quadro(B, w); await B.p.waitForTimeout(1500); const tomou = w ? await B.f.evaluate(() => WF.Q.length) : (await est(B)).q;
        await limpo(A); if (w) { await fora(B, false); await B.p.reload(); await quadro(B); await B.p.waitForTimeout(2500); assert.equal(valor(await ler()), 'V1'); } await A.f.evaluate(faz, 'V2'); await limpo(A); assert.equal(valor(await ler()), 'V2'); await limpo(B); await B.p.waitForTimeout(1500);
        const b = await ler(); assert.deepEqual({ tomou, fica: valor(b), vezes: uso(b, id1) }, { tomou: 0, fica: 'V2', vezes: 1 }); });
      await caso('F5 na 1ª: a alteração volta para ela, uma vez só', async () => { await fora(A, true); await A.f.evaluate(faz, 'V3'); const id = await ultimo(A); await A.p.waitForTimeout(1200); await A.p.reload(); await quadro(A); await A.p.waitForTimeout(1000);
        assert.deepEqual([(await est(A)).q, (await est(B)).q], [1, 0]); await limpo(A); const b = await ler(); assert.deepEqual([valor(b), uso(b, id)], ['V3', 1]); });
      await caso('a 1ª fecha e a 2ª abre de novo: a alteração é recolhida e gravada uma vez', async () => { await fora(A, true); await A.f.evaluate(faz, 'V4'); const id = await ultimo(A); await A.p.waitForTimeout(1200); await A.p.close({ runBeforeUnload: false });
        await fora(B, true); await B.p.reload(); await quadro(B); await B.p.waitForTimeout(1000); assert.equal((await est(B)).q, 1, 'não recolheu'); await limpo(B); const b = await ler(); assert.deepEqual([valor(b), uso(b, id)], ['V4', 1]); });
    }, ['A', 'A']).catch(e => { falhas.push(mod); console.error('FALHA ' + mod + ': ' + e.message.slice(0, 500)); });
  }
  if (falhas.length) { console.error('FALHA fila-aba-viva: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok fila-aba-viva');
})();
