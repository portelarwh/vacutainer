// Auxiliares comuns dos testes da fila do Waste (waste-fila e waste-fila-r4). Dados fictícios.
const fs = require('fs'), path = require('path');
const kkbc = fs.readFileSync(path.join(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8');
const lista = o => kkbc.replaceAll('114562781', o).replaceAll('USD', 'BRL');
const falhas = []; let nCasos = 0;
async function caso(nome, fn) { nCasos++; try { await fn(); console.log('ok', nome); } catch (e) { falhas.push(nome + ': ' + (e && e.message || e)); console.log('FALHOU', nome, e && e.message); } }
async function prep(x, semPasta) {
  if (!semPasta) await x.f.waitForFunction(() => ST.mode === 'pasta');
  await x.f.evaluate(() => {
    window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.__dl = []; downloadJSON = (o, n) => { __dl.push({ n, o: JSON.parse(JSON.stringify(o)) }); }; window.confirm = () => true;
    window.__r = readRemote; window.__w = writeRemote; window.__s = syncBase;
    // pasta fora do ar: ler e gravar falham; a sincronização de fundo não roda
    window.__off = () => { readRemote = async () => { throw new Error('pasta fora do ar'); }; writeRemote = async () => { throw new Error('pasta fora do ar'); }; syncBase = async () => {}; };
    window.__on = () => { readRemote = __r; writeRemote = __w; syncBase = __s; };
    window.__com = (o, txt) => commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: uid(), ordem: o, v: { tipo: 'comentário', texto: txt } }), 'ordem ' + o);
    window.__ed = (id, v) => { const x = B.comments.find(c => c.id === id); return commit('Comentário editado', opMut('comentario', { ed: true, id, novoId: uid(), ordem: x.ordem, v, viu: { ...x }, viuF: Object.fromEntries(Object.keys(v).map(k => [k, x[k]])) }), 'ordem ' + x.ordem); };
    window.__del = id => commit('Comentário excluído', opMut('comentarioExcluir', { id }), '');
    window.__id = txt => (B.comments.find(c => c.texto === txt && c.ativo !== false) || {}).id;
    window.__imp = async (t, per) => { document.querySelector('#impPer').value = per; document.querySelector('#impTxt').value = t; await interpretPaste(); for (let i = 0; i < 100 && !document.querySelector('#btnDoImp'); i++) await new Promise(r => setTimeout(r, 20)); for (const c of document.querySelectorAll('#impPrev input[type=checkbox]')) c.checked = true; await doImport(); };
    window.__st = () => ({ p: ST.pending, q: WF.Q.length, nao: WF.nao.map(x => x.op.label + ' | ' + x.motivo), av: __av.slice(-6).join(' | ') });
  });
}
const avs = x => x.f.evaluate(() => { const a = __av.join(' | '); __av.length = 0; return a; });
const banda = x => x.f.evaluate(() => { const e = document.getElementById('naoGrav'); return e ? { txt: e.textContent, meu: e.querySelectorAll('[data-nga=meu]').length, bt: [...e.querySelectorAll('[data-ng]')].map(b => b.dataset.ng + ':' + b.dataset.nga) } : null; });
const clica = (x, ng, a) => x.f.evaluate(([ng, a]) => document.querySelector(`#naoGrav [data-ng="${ng}"][data-nga="${a}"]`).click(), [ng, a]);
const espera = async (fn, ms = 15000) => { for (const t0 = Date.now(); ; await new Promise(r => setTimeout(r, 150))) { const v = await fn(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('tempo esgotado'); } };

const recoloca = (x, c) => x.p.evaluate(async c => { const d = await __ler('perdas-base.json'); d.baseId = 'copia-' + (d.createdAt = c); const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, c);
const naoIDB = x => x.f.evaluate(async () => { const L = typeof IDB.lista === 'function' ? await IDB.lista('nao:') : (await IDB.get('nao-gravadas')) || []; return L.map(y => y.op.det).sort(); });
const pasta = n => `(async () => { const r = await navigator.storage.getDirectory(), o = await r.getDirectoryHandle(${JSON.stringify(n)}, { create: true }), b = await o.getDirectoryHandle('00. Bases', { create: true }), um = await (await r.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases');
  for await (const [k, h] of um.entries()) { if (h.kind !== 'file' || !k.endsWith('.json')) continue; const w = await (await b.getFileHandle(k, { create: true })).createWritable(); await w.write(await (await h.getFile()).text()); await w.close(); } return o; })()`;
const lerEm = (x, n) => x.f.evaluate(async n => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json')).getFile()).text()), n);

const meio = async (x, fn, ...a) => x.f.evaluate(async ([fn, a]) => { writeRemote = async (...l) => { await __w(...l); throw new Error('confirmação falhou'); }; try { await eval(fn)(...a); } finally { writeRemote = __w; } }, [fn, a]);   // grava, mas a confirmação falha: a op fica na fila
function fim(nome) { if (falhas.length) throw new Error(falhas.length + ' de ' + nCasos + ' caso(s) falharam:\n- ' + falhas.join('\n- ')); console.log('ok ' + nome + ' (' + nCasos + ' casos)'); }
module.exports = { kkbc, lista, caso, fim, prep, avs, banda, clica, espera, recoloca, naoIDB, pasta, lerEm, meio };
