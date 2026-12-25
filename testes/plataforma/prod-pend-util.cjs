// Ajudantes dos testes da pendência da Produção (prod-pend-pasta, prod-pend-juiz, prod-pend-propriedade). O que está guardado é lido direto do
// IndexedDB da página (todas as chaves de pendência: 'pending', 'pending.outras' e 'pend:<id>'), sem depender do formato do código: o mesmo
// teste vale antes e depois da troca do armazém (PROD-PEND-PASTA, 3.2.230). Dados fictícios.
const TIT = 'Módulo Produção';
// gravação recusada (falhaBase), close() que grava e lança erro (closeErro) e escrita lenta (lento, em ms) na base da Produção
const gancho = () => {
  const T = window.top, P = FileSystemFileHandle.prototype; if (P.__gancho) return; P.__gancho = true; const o = P.createWritable;
  if (!T.__g) T.__g = { falhaBase: false };
  P.createWritable = async function (...a) {
    if (T.__g.falhaBase && this.name === 'oee-vacutainer-base.json') throw new DOMException('gravação recusada (simulada)', 'NoModificationAllowedError');
    const w = await o.apply(this, a);
    if (this.name === 'oee-vacutainer-base.json') { const c = w.close.bind(w);
      w.close = async () => { if (T.__g.lento) await new Promise(r => setTimeout(r, T.__g.lento)); await c(); if (T.__g.closeErro) { T.__g.closeErro = false; throw new DOMException('conexão caiu depois de gravar (simulada)', 'NetworkError'); } }; }
    return w;
  };
};
const util = () => {
  const dorme = ms => new Promise(r => setTimeout(r, ms));
  const ehPend = k => typeof k === 'string' && (k === 'pending' || k === 'pending.outras' || k.startsWith('pend:'));
  const kv = (modo, f) => new Promise(res => { const r = indexedDB.open('oee-vacutainer-app'); r.onerror = () => res(null);
    r.onsuccess = () => { const d = r.result; try { const tx = d.transaction('kv', modo), st = tx.objectStore('kv'), out = f(st); tx.oncomplete = () => { d.close(); res(out && out.ks ? out.ks.result.map((k, i) => [k, out.vs.result[i]]) : null); }; tx.onerror = () => { d.close(); res(null); }; } catch (e) { d.close(); res(null); } }; });
  const todos = async () => ((await kv('readonly', st => ({ ks: st.getAllKeys(), vs: st.getAll() }))) || []).filter(([k]) => ehPend(k));
  // cada pendência guardada (uma por item de 'pending.outras'), com a chave de onde veio
  const pends = async () => { const o = []; for (const [k, v] of await todos()) { if (!v) continue; if (k === 'pending.outras') { for (const [c, x] of Object.entries(v)) if (x && x.db) o.push({ k: k + '/' + c, v: x }); } else if (v.db) o.push({ k, v }); } return o; };
  const tem = (v, m) => JSON.stringify(v).includes(m);
  window.__Y = {
    dorme, todos, pends,
    falha: v => { top.__g.falhaBase = v; },
    edita: async m => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: m, field: 'x', before: '', after: '1' }); }); await Store.flush().catch(() => { }); await dorme(300); },
    editaJa: m => Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: m, field: 'x', before: '', after: '1' }); }),
    /* a edição m está na base com o valor gravado (juiz de 24/12: não basta o texto aparecer) */
    naBase: async (d, m) => { try { const b = JSON.parse(await __lerTexto(await d.getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json')); return (b.auditLog || []).some(a => a && a.entityId === m && a.after === '1'); } catch (e) { return false; } },
    lerBase: async d => { try { return await __lerTexto(await d.getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json'); } catch (e) { return ''; } },
    guardado: async m => (await pends()).some(p => tem(p.v, m)),
    copias: async m => (await pends()).filter(p => tem(p.v, m)).length,
    naTela: m => !!(Store.S.db && tem(Store.S.db.auditLog || [], m)),
    guardaTudo: async () => (await todos()).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]),
    repoe: async L => { await kv('readwrite', st => { for (const [k, v] of L) st.put(v, k); }); },
    limpa: async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); const ks = (await todos()).map(x => x[0]); await kv('readwrite', st => { for (const k of ks) st.delete(k); }); },
    // pendência de uma aba que fechou, no formato que a versão anterior gravava ('pending'): quem abre lê e oferece
    morta: async (mode, marca, at = '2026-11-15T15:00:00.000Z') => { const db = JSON.parse(Store.serialize(Store.S.db)); db.auditLog = (db.auditLog || []).concat([{ id: 'a-' + marca, ts: at, user: 'Pessoa Fictícia A', action: 'edição', entity: 'prova', entityId: marca, field: 'x', before: '', after: '1', dbVersion: Store.S.baseVersion + 1 }]);
      const p = { db, baseVersion: Store.S.baseVersion, at, mode, baseId: Store.S.db.baseId, rev: 1 }; if (mode === 'pasta') Object.assign(p, { pastaId: Store.S.backend.pastaId || '', pasta: Store.S.backend.dir.name }); await kv('readwrite', st => { st.put(p, 'pending'); }); },
    /* navegador cheio (juiz de 24/12): toda gravação no armazém do navegador falha, pendência ou não (set e troca com gravação); apagar continua valendo */
    cota: liga => { const I = Store.IDB; if (liga) { if (!I.__set0) { I.__set0 = I.set; I.__troca0 = I.troca; } const cheio = () => { throw new DOMException('cota simulada', 'QuotaExceededError'); };
      I.set = async () => cheio(); I.troca = async (puts, dels) => { if ((puts || []).length) cheio(); return I.__troca0.call(I, puts, dels); }; } else if (I.__set0) { I.set = I.__set0; I.troca = I.__troca0; delete I.__set0; delete I.__troca0; } },
    janela: () => [...document.querySelectorAll('.overlay')].find(o => /Alterações não gravadas/.test(o.textContent)),
    conecta: async d => { await connectFolder(d, false); await dorme(600); },
    nota: async m => { const d = curDay(), p = d.shifts[0]; Actions.setShiftField(d.id, p.id, 'note', m); await Store.flush().catch(() => { }); await dorme(300); },
    fechaX: async () => { const j = __Y.janela(); if (!j) return false; j.querySelector('[data-close]').click(); await dorme(400); return true; },
    aplica: async () => { const j = __Y.janela(), b = j && j.querySelector('#pApply'); if (!b) return false; b.click(); await dorme(1500); return true; },
    toasts: () => [...document.querySelectorAll('.toast')].map(x => x.textContent).join(' | '),
    vezes: async (d, m) => { try { const b = await __lerArquivo(await d.getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json'); return (b.auditLog || []).filter(a => a.entityId === m).length; } catch (e) { return -1; } }
  };
};
const okAuto = () => { if (!window.__ok) window.__ok = setInterval(() => { const b = document.querySelector('#cOk'); if (b) b.click(); }, 50); };
// instala os ajudantes numa aba (página e quadro da Produção)
async function prepara(X) { await X.p.evaluate(gancho); await X.f.evaluate(gancho); await X.f.evaluate(util); await X.f.evaluate(okAuto); }
// F5 da aba: recarrega a página, acha o quadro da Produção pronto e reinstala os ajudantes. Volta o que a página mostra (sem quadro, o texto)
async function recarrega(X, url) {
  if (url) await X.p.goto(url); else await X.p.reload();
  const h = await X.p.locator('iframe[title="' + TIT + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame();
  await X.f.waitForFunction(() => window.vacPagina?.pronto() && typeof Store !== 'undefined' && Store.S && Store.S.db, null, { timeout: 60000 });
  await X.p.waitForTimeout(800); await prepara(X);
}
module.exports = { TIT, gancho, util, okAuto, prepara, recarrega };
