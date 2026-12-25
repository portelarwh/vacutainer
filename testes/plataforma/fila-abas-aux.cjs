// Apoio de fila-recolhe-aberta e fila-recolhe-sorteio: abas do mesmo computador, com fechar, abrir, F5, trocar a pasta pela casca e pasta que lê e não grava. Dados fictícios.
const duas = require('./duas-estacoes.cjs');
const fila = 'Store.queue', fora = '(Store.outrasFilas||[])';
/* [rota, título, arquivo, fazer(id), itens da fila, retidas, tentar gravar, quantas vezes o id está na base] */
const MOD = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json', t => { Store.commit({ k: 'cfg', key: 'zz' + t, v: t }); return [Store.queue.at(-1).qid, Store.origem]; }, fila, fora, () => Store.save(), (b, id) => (b.auditoria || []).filter(a => a.id === id || a.op === id || a.qid === id).length],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', t => { Store.commit({ k: 'osc', ac: Store.data.os[0].id, f: { descricao: t } }); return [Store.queue.at(-1).qid, Store.origem]; }, fila, fora, () => Store.save(), (b, id) => (b.auditoria || []).filter(a => a.id === id).length],
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', t => { Store.commit({ k: 'campos', ac: Store.data.acoes[0].id, f: { titulo: t } }); return [Store.queue.at(-1).qid, Store.origem]; }, fila, fora, () => Store.save(), (b, id) => (b.auditoria || []).filter(a => a.id === id).length],
  /* Linha 360°: o 9º é o mesmo campo do mesmo ponto, para conferir também o valor que fica (última alteração feita, em qualquer aba) */
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', t => { Store.commit({ k: 'chk', it: { id: 'CK-' + t, titulo: t, ponto: null, posto: null, frequencia: 'turno', ativo: true } }); return [Store.queue.at(-1).qid, Store.origem]; }, fila, fora, () => Store.save(), (b, id) => (b.auditoria || []).filter(a => a.id === id).length,
    { faz: t => { Store.commit({ k: 'ponto', it: { id: '1', nome: 'Nome ' + t } }); const o = Store.queue.at(-1); return [o._seq, Store.origem, o.it.nome, o.em, o.qid]; }, le: b => ((b.pontos || []).find(p => p.id === '1') || {}).nome }],
  ['perdas', 'Módulo Waste', 'perdas-base.json', async t => { await commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: 'com-' + t, ordem: '900', v: { tipo: 'comentário', texto: t } }), 'ordem 900'); return ['com-' + t, WF.origem]; }, 'WF.Q.filter(o=>WF.daqui(o))', 'WF.retidas()', () => syncNow(true), (b, id) => b.comments.filter(c => c.id === id).length + 100 * Math.max(0, b.audit.filter(a => a.op && b.audit.filter(x => x.op === a.op).length > 1).length)],
  ['gel', 'Módulo Gestão de Gel', 'fifo-base.json', async t => { const ch = newCh(), o = FS.pasta; ch.events.push({ id: 'ev-' + t, type: 'obs', at: nowDT(), text: t }); await backend.commit(ch); return ['ev-' + t, o]; }, 'FS.pending', '(FS.outras||[])', () => fsFlush(), (b, id) => b.events.filter(e => e.id === id).length],
];
/* o mesmo campo, alterado em abas diferentes: [alterar(valor), valor na base] */
const CAMPO = {
  paradas: [t => { Store.commit({ k: 'cfg', key: 'zzMesmo', v: t }); }, b => b.config.zzMesmo],
  equip: [t => { Store.commit({ k: 'osc', ac: Store.data.os[0].id, f: { descricao: t } }); }, b => b.os[0].descricao],
  inic: [t => { Store.commit({ k: 'campos', ac: Store.data.acoes[0].id, f: { titulo: t } }); }, b => b.acoes[0].titulo],
  linha: [t => { Store.commit({ k: 'ponto', it: { id: '1', nome: t } }); }, b => ((b.pontos || []).find(p => p.id === '1') || {}).nome],
  /* a edição leva o que a pessoa viu: a 1ª grava, a 2ª (que não viu a 1ª) fica em "não gravadas", com aviso */
  perdas: [async t => { const x = B.comments[0], v = { tipo: x.tipo, texto: t }; await commit('Comentário editado', opMut('comentario', { ed: true, id: x.id, novoId: uid(), ordem: x.ordem, v, viu: { ...x }, viuF: { tipo: x.tipo, texto: x.texto } }), 'ordem ' + x.ordem); }, b => b.comments[0].texto],
  gel: [async t => { const ch = newCh(); ch.config = { zzMesmo: t }; await backend.commit(ch); }, b => b.config.zzMesmo],
};
/* roda na página e no quadro, e continua depois do F5: __fora = '1' na aba, a pasta lê e não grava */
const inicio = () => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = function (...a) { if (sessionStorage.getItem('__fora') === '1') return Promise.reject(new DOMException('pasta fora do ar', 'NotReadableError')); return o.apply(this, a); };
  /* duas-estacoes separa as estações por prefixo; a lista de bancos também sai sem ele, como no navegador */
  const l = IDBFactory.prototype.databases, P = window.__est + '::'; IDBFactory.prototype.databases = async function () { return (await l.call(this)).filter(x => x.name.startsWith(P)).map(x => ({ ...x, name: x.name.slice(P.length) })); };
  if (window === top) window.showDirectoryPicker = async () => { window.__pegou = 1; return (await navigator.storage.getDirectory()).getDirectoryHandle(sessionStorage.getItem('__alvo') || 'Somente-Ficticio'); }; };
module.exports = async function abas(mod, n, fn, nomes = Array(n).fill('A')) {
  const [rota, tit, arq, faz, Q, R, grava, vezes] = mod;
  await duas(rota, tit, async (...X) => {
    const url = X[0].p.url(), P1 = 'Somente-Ficticio', P2 = 'Pasta Dois', ate = async (f, m, ms = 40000) => { for (const t = Date.now(); ; await new Promise(r => setTimeout(r, 200))) { let v = null; try { v = await f(); } catch (e) { if (Date.now() - t > ms) throw e; } if (v) return v; if (Date.now() - t > ms) throw new Error(m); } };
    const T = {
      P1, P2, ate, vezes, X,
      /* a sessão é por pasta: entra na que acabou de conectar. O Waste não conecta enquanto outra aba tem alteração por gravar (de propósito): ali espera até 6 s */
      quadro: async x => { await x.p.waitForFunction(() => window.vacAppHost && vacAppHost.scope, null, { timeout: 60000 }); await x.p.evaluate(() => { const c = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(c + 'vac.userId', '9099'); localStorage.setItem(c + 'vac.user', 'Pessoa Fictícia A'); localStorage.setItem(c + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
        const h = await x.p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); x.f = await h.contentFrame(); await x.f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); const c = x.f.waitForFunction(() => vacPagina.conectado(), null, { timeout: rota === 'perdas' ? 6000 : 60000 }); await (rota === 'perdas' ? c.catch(() => {}) : c); x.aberta = true; },
      fora: (x, v) => x.p.evaluate(v => sessionStorage.setItem('__fora', v ? '1' : ''), v),
      faz: (x, t) => x.f.evaluate(faz, t),
      campo: (x, t) => x.f.evaluate(CAMPO[rota][0], t), valor: CAMPO[rota][1],
      /* o relógio do Playwright é um só para todas as abas; o método original, sem a hora dos arquivos de duas-estacoes (que não roda numa aba já fechada) */
      hora: s => { const c = X[0].p.clock; return Object.getPrototypeOf(c).setFixedTime.call(c, new Date(Date.parse('2026-11-15T12:00:00Z') + s * 1000)); },
      est: x => x.f.evaluate(([q, r]) => [eval(q).length, eval(r).length], [Q, R]),
      grava: x => x.f.evaluate(grava).catch(() => {}),
      fecha: async x => { x.aberta = false; const n = x.erros.length; await x.p.goto('about:blank'); x.erros.length = n; },   /* sai da página: solta o sinal e a trava; o preparo do teste não roda em about:blank */
      abre: async x => { await x.p.goto(url); await T.quadro(x); },
      f5: async x => { x.aberta = false; await x.p.reload(); await T.quadro(x); },
      faixa: x => x.f.evaluate(() => (document.querySelector('#vacOutraPasta') || document.querySelector('#gOutra') || {}).innerText || ''),
      /* pela casca: Trocar pasta; com pendência, "Trocar mesmo assim" */
      troca: async (x, nome) => { await x.p.evaluate(n => { sessionStorage.setItem('__alvo', n); window.__pegou = 0; }, nome); const mesmo = x.p.getByRole('button', { name: 'Trocar mesmo assim' }), info = x.p.locator('.folder-info strong').filter({ hasText: nome });
        await x.p.locator('.heading-actions').locator('[data-act="connect"]').click();
        await ate(async () => { if (await mesmo.isVisible().catch(() => false)) await mesmo.click({ timeout: 2000 }); return await x.p.evaluate(() => window.__pegou > 0) && !(await mesmo.isVisible()) && info.isVisible(); }, 'não trocou para ' + nome); await x.p.waitForTimeout(500); await T.quadro(x); },
      ligaDentro: (x, nome) => x.f.evaluate(async n => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); if (PAGE.id === 'perdas') await connectDir(h); else if (PAGE.id === 'gel') await fsUse(h); else await Store.usar(h); }, nome),
      ler: nome => ate(() => X.find(x => x.aberta).p.evaluate(async ([n, a]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle(a)).getFile()).text()); }, [nome, arq]), 'não leu ' + arq, 8000),
      vazia: async L => { for (const x of L) await T.fora(x, false); await ate(async () => { for (const x of L) await T.grava(x); return (await Promise.all(L.map(x => T.est(x)))).every(e => !e[0]); }, 'fila não esvaziou', 60000).catch(async e => { throw new Error(e.message + ' ' + (await Promise.all(L.map(x => x.f.evaluate(() => JSON.stringify(PAGE.id === 'perdas' ? [ST.mode, ST.pending, ST.err, WF.origem, WF.Q.map(o => [o.qid, o.pasta]), WF.nao.map(o => o.motivo)] : PAGE.id === 'gel' ? [S.mode, FS.err, FS.busy, FS.pending.length] : [Store.origem, Store.perm, Store.saving, Store.lastErr, Store.readErr, Store.queue.map(o => [o.k, o._pasta, o._anc && o._anc.rev])]))))).join(' ')); }); },
    };
    /* pasta 2: cópia da 1 */
    await X[0].p.evaluate(async ([a, b]) => { const r = await navigator.storage.getDirectory(), um = await (await r.getDirectoryHandle(a)).getDirectoryHandle('00. Bases'), dois = await (await r.getDirectoryHandle(b, { create: true })).getDirectoryHandle('00. Bases', { create: true });
      for await (const [k, h] of um.entries()) { if (h.kind !== 'file') continue; const w = await (await dois.getFileHandle(k, { create: true })).createWritable(); await w.write(await (await h.getFile()).text()); await w.close(); } }, [P1, P2]);
    for (const x of X) { await x.p.addInitScript(inicio); await T.f5(x); }
    await fn(T, X);
  }, nomes);
};
module.exports.MOD = MOD;
