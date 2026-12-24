// WASTE-FILA (24/12/2026): a alteração feita sem a pasta fica como operação (fila durável) e é reaplicada sobre a base relida, em ordem e com o
// autor de quando foi feita. Choque de verdade vai para "Alterações não gravadas", com saída (Gravar o meu, Baixar, Descartar). Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), fs = require('fs'), path = require('path');
const kkbc = fs.readFileSync(path.join(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8');
const lista = o => kkbc.replaceAll('114562781', o).replaceAll('USD', 'BRL');
const falhas = []; let nCasos = 0;
async function caso(nome, fn) { nCasos++; try { await fn(); console.log('ok', nome); } catch (e) { falhas.push(nome + ': ' + (e && e.message || e)); console.log('FALHOU', nome, e && e.message); } }
async function prep(x) {
  await x.f.waitForFunction(() => ST.mode === 'pasta');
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

(async () => {
  // ---------- 1ª rodada: comentários (casos a, b, c, h; condições 1, 2, 5, 6, 7; troca de pasta)
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) await prep(x);
    const textos = d => d.comments.filter(c => c.ativo !== false).map(c => c.texto);

    await caso('a) duas estações, itens diferentes: os dois ficam; nada baixado; autor é quem fez (condição 7)', async () => {
      await A.f.evaluate(async () => { __off(); await __com('900', 'de A'); });
      assert.deepEqual(await A.f.evaluate(() => [ST.pending, WF.Q.length]), [true, 1]);
      assert.match(await avs(A), /ficou neste computador/);
      await B.f.evaluate(() => __com('901', 'de B'));
      // outra pessoa (B, também do cadastro) entra na sessão de A antes de a pasta voltar: a gravação continua com o autor original
      await A.f.evaluate(async () => { const K = ['vac.user', 'vac.userId', 'vac.sessao'], u = K.map(k => localStorage.getItem(k)); localStorage.setItem('vac.user', 'Pessoa Fictícia B'); localStorage.setItem('vac.userId', '9089'); localStorage.setItem('vac.sessao', JSON.stringify({ id: '9089', ate: Date.now() + 3600000 })); __on(); await syncNow(true); window.__err = ST.err; K.forEach((k, i) => localStorage.setItem(k, u[i])); });
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.ok(textos(d).includes('de A') && textos(d).includes('de B'), JSON.stringify(textos(d)) + ' ' + await A.f.evaluate(() => __err));
      assert.equal(st.q, 0, JSON.stringify(st)); assert.equal(st.p, false); assert.deepEqual(await A.f.evaluate(() => __dl.map(x => x.n)), []);
      const c = d.comments.find(x => x.texto === 'de A'), l = d.audit.filter(x => x.a === 'Comentário' && x.d === 'ordem 900');
      assert.equal(c.user, 'Pessoa Fictícia A'); assert.equal(l.length, 1); assert.equal(l[0].u, 'Pessoa Fictícia A'); assert.equal(d.updatedBy, 'Pessoa Fictícia A');
      assert.match(await avs(A), /alteração feita sem a pasta foi gravada/);
    });

    await caso('b) mesmo campo nas duas: vai para "Alterações não gravadas"; "Gravar o meu" grava a de A', async () => {
      await B.f.evaluate(() => __com('902', 'orig')); await A.f.evaluate(() => syncNow(true));
      const id = await A.f.evaluate(() => __id('orig')); assert.ok(id);
      await A.f.evaluate(async id => { __off(); await __ed(id, { texto: 'A1' }); }, id);
      await B.f.evaluate(id => __ed(id, { texto: 'B1' }), id);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      let d = await ler(), st = await A.f.evaluate(() => __st());
      assert.equal(d.comments.find(c => c.id === id).texto, 'B1'); assert.equal(st.q, 0); assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /mesmo campo \(texto\)/);
      const b = await banda(A); assert.ok(b && b.meu === 1, JSON.stringify(b)); assert.match(await avs(A), /não foi gravada: veja "Alterações não gravadas"/);
      await clica(A, 'n0', 'meu');
      d = await espera(async () => { const d = await ler(); return d.comments.find(c => c.id === id).texto === 'A1' && d; });
      assert.equal(await A.f.evaluate(() => WF.nao.length), 0); assert.equal(await banda(A), null);
      assert.equal(d.audit.filter(x => x.a === 'Comentário editado').at(-1).u, 'Pessoa Fictícia A');
    });

    await caso('b) campos diferentes nas duas: as duas mudanças ficam', async () => {
      const id = await A.f.evaluate(() => __id('A1')); await B.f.evaluate(() => syncNow(true));
      await A.f.evaluate(async id => { __off(); await __ed(id, { texto: 'A2' }); }, id);
      await B.f.evaluate(id => __ed(id, { causa: 'Máquina' }), id);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const x = (await ler()).comments.find(c => c.id === id), st = await A.f.evaluate(() => __st());
      assert.equal(x.texto, 'A2'); assert.equal(x.causa, 'Máquina'); assert.equal(st.nao.length, 0, JSON.stringify(st)); assert.equal(st.q, 0);
    });

    await caso('c) excluído numa, editado na outra: a edição sai com aviso; nada fica preso', async () => {
      const id = await A.f.evaluate(() => __id('A2')); await B.f.evaluate(() => syncNow(true));
      await A.f.evaluate(async id => { __off(); await __ed(id, { texto: 'A3' }); }, id);
      await B.f.evaluate(id => __del(id), id);
      await avs(A); await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const x = (await ler()).comments.find(c => c.id === id), st = await A.f.evaluate(() => __st());
      assert.equal(x.ativo, false); assert.equal(x.texto, 'A2'); assert.equal(st.q, 0); assert.equal(st.nao.length, 0); assert.equal(st.p, false);
      assert.match(await avs(A), /o item já não está na base.*Comentário editado/);
    });

    await caso('h / condição 1) gravou, mas a confirmação falhou: reaplicar não duplica item nem linha da auditoria', async () => {
      await A.f.evaluate(async () => { writeRemote = async () => { await __w(); throw new Error('confirmação falhou'); }; await __com('903', 'uma vez'); writeRemote = __w; });
      assert.deepEqual(await A.f.evaluate(() => [ST.pending, WF.Q.length]), [true, 1]);
      // a fila está no IndexedDB (sobrevive à página fechada)
      const n = await A.f.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('vac-fila'); r.onsuccess = () => { const q = r.result.transaction('ops').objectStore('ops').getAll(); q.onsuccess = () => ok(q.result.filter(x => x.pagina === 'perdas' && x.op.tipo === 'comentario').length); q.onerror = no; }; r.onerror = no; }));
      assert.equal(n, 1);
      await A.f.evaluate(() => syncNow(true));
      const d = await ler();
      assert.equal(d.comments.filter(c => c.texto === 'uma vez').length, 1); assert.equal(d.audit.filter(x => x.d === 'ordem 903').length, 1);
      assert.deepEqual(await A.f.evaluate(() => [ST.pending, WF.Q.length]), [false, 0]);
    });

    await caso('condições 2 e 6) base recolocada com outra criação: a op vai para "não gravadas" e a que depende dela espera junto', async () => {
      await A.f.evaluate(async () => { __off(); await __com('904', 'novo'); await __ed(__id('novo'), { texto: 'novo2' }); });
      assert.equal(await A.f.evaluate(() => WF.Q.length), 2);
      await A.p.evaluate(async () => { const d = await __ler('perdas-base.json'); d.createdAt = '2026-01-01T00:00:00.000Z'; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); });
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      let st = await A.f.evaluate(() => __st());
      assert.equal(st.q, 0); assert.equal(st.nao.length, 2, JSON.stringify(st)); assert.match(st.nao[0], /não é mais a mesma/); assert.match(st.nao[1], /depende/);
      assert.ok(!textos(await ler()).includes('novo'));
      let b = await banda(A); assert.deepEqual(b.bt.filter(x => x.endsWith(':meu')), ['n0:meu'], JSON.stringify(b));
      await clica(A, 'n0', 'meu'); await espera(async () => textos(await ler()).includes('novo'));
      b = await banda(A); assert.deepEqual(b.bt.filter(x => x.endsWith(':meu')), ['n0:meu'], 'a que dependia agora pode ser gravada: ' + JSON.stringify(b));
      await clica(A, 'n0', 'meu'); await espera(async () => textos(await ler()).includes('novo2'));
      assert.equal(await A.f.evaluate(() => WF.nao.length), 0);
    });

    await caso('condição 7) o export do arquivo sai só do que está gravado nele, nunca com a fila aplicada', async () => {
      const o = (await ler()).exports.porOrdem[0].ordem, conta = d => d.comments.filter(c => c.ordem === o && c.ativo !== false).length, doExport = d => d.exports.porOrdem.find(x => x.ordem === o).comentarios;
      await A.f.evaluate(async o => { __off(); await __com(o, 'na fila'); }, o);
      await A.p.evaluate(async () => { const d = await __ler('perdas-base.json'); d.createdAt = '2026-02-02T00:00:00.000Z'; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); });
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      assert.equal((await A.f.evaluate(() => __st())).nao.length, 1);
      await A.f.evaluate(o => __com(o, 'gravado'), o);   // A grava outra coisa com a op ainda em "não gravadas"
      const d = await ler();
      assert.ok(textos(d).includes('gravado') && !textos(d).includes('na fila'), JSON.stringify(textos(d)));
      assert.equal(doExport(d), conta(d), 'exports.porOrdem conta o que está no arquivo');
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });

    await caso('condição 5) operação de versão mais nova fica guardada com aviso; Descartar registra neste navegador', async () => {
      await A.f.evaluate(async () => { WF.Q.push({ qid: 'wfut', v: 2, tipo: 'futuro', a: { em: nowISO() }, label: 'Algo de versão nova', det: '', u: 'Pessoa Fictícia A' }); await WF.salvar(); WF.mostra(); await syncNow(true); });
      assert.deepEqual(await A.f.evaluate(() => [WF.Q.length, ST.pending]), [1, false]);
      let b = await banda(A); assert.match(b.txt, /versão mais nova/); assert.deepEqual(b.bt, ['qwfut:baixar', 'qwfut:desc']);
      await A.f.evaluate(() => __com('906', 'segue')); assert.ok(textos(await ler()).includes('segue'), 'a fila de versão mais nova não trava as outras');
      await clica(A, 'qwfut', 'desc'); await espera(() => A.f.evaluate(() => !WF.Q.length));
      const L = await A.f.evaluate(() => IDB.get('descartadas')); assert.equal(L.at(-1).label, 'Algo de versão nova'); assert.equal(await banda(A), null);
    });

    await caso('f) troca de pasta: a op fica para a pasta de origem e grava quando ela volta', async () => {
      await A.f.evaluate(async () => { __off(); await __com('905', 'da pasta 1'); __on(); });
      await A.f.evaluate(async () => { const r = await navigator.storage.getDirectory(), o = await r.getDirectoryHandle('Outra-Ficticia', { create: true }), b = await o.getDirectoryHandle('00. Bases', { create: true });
        const d = await (await (await (await (await r.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json')).getFile()).text();
        const w = await (await b.getFileHandle('perdas-base.json', { create: true })).createWritable(); await w.write(d); await w.close(); await connectDir(o); });
      const outra = await A.f.evaluate(async () => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Outra-Ficticia')).getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json')).getFile()).text()));
      assert.ok(!textos(outra).includes('da pasta 1'), 'gravou na outra pasta');
      assert.deepEqual(await A.f.evaluate(() => [WF.Q.length, ST.pending]), [1, false]); assert.match(await avs(A), /outra pasta continuam neste navegador/);
      await A.f.evaluate(async () => connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')));
      await espera(async () => textos(await ler()).includes('da pasta 1')); assert.equal(await A.f.evaluate(() => WF.Q.length), 0);
    });

    await caso('j) com fila pendente, Restaurar cópia não roda', async () => {
      await A.f.evaluate(async () => { __off(); await __com('907', 'pendente'); __on(); });
      assert.equal(await A.f.evaluate(() => ST.pending), true);
      await A.f.evaluate(() => syncNow(true)); assert.equal(await A.f.evaluate(() => ST.pending), false);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });

  // ---------- 2ª rodada: importação e mês (casos d, e; condições 3 e 4)
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) await prep(x);
    await caso('d / condições 2, 3 e 4) importação duplicada: não grava; sem "Gravar o meu"; desfazer da fila espera junto; linhas no IndexedDB', async () => {
      await A.f.evaluate(async t => { __off(); await __imp(t, '2026-11'); }, lista('555000001'));
      const info = await A.f.evaluate(() => { const op = WF.Q.find(o => o.tipo === 'importacao'); let ls = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if ((k + localStorage.getItem(k)).includes('555000001')) ls++; } return { n: op && op.a.rows.length, bytes: JSON.stringify(op || {}).length, ls }; });
      assert.ok(info.n > 0, JSON.stringify(info)); assert.equal(info.ls, 0, 'linhas da importação no localStorage'); console.log('  tamanho da operação de importação (kkbc_lista_grupos.txt):', info.bytes, 'bytes,', info.n, 'linhas');
      const impA = await A.f.evaluate(() => WF.Q.find(o => o.tipo === 'importacao').a.impId); await A.f.evaluate(async id => { await undoImport(id); }, impA);
      assert.equal(await A.f.evaluate(() => WF.Q.length), 2);
      await B.f.evaluate(t => __imp(t, '2026-11'), lista('555000001'));
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const st = await A.f.evaluate(() => __st()), d = await ler();
      assert.equal(st.nao.length, 2, JSON.stringify(st)); assert.match(st.nao[0], /prévia desta importação não vale mais/); assert.match(st.nao[1], /depende/);
      assert.ok(!d.imports.some(i => i.id === impA), 'a importação de A não foi gravada'); assert.ok(d.imports.some(i => i.status !== 'cancelado' && i.usuario === 'Pessoa Fictícia B' && i.periodos.includes('2026-11')), 'a de B ficou');
      const b = await banda(A); assert.equal(b.meu, 0, JSON.stringify(b)); assert.match(b.txt, /Refaça pela tela/);
      await clica(A, 'n0', 'baixar'); const dl = await A.f.evaluate(() => __dl.at(-1)); assert.match(dl.n, /NAO-GRAVADO_importacao/); assert.equal(dl.o.a.rows.length, info.n);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => WF.nao.length === 1));
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => WF.nao.length === 0));
      assert.equal((await A.f.evaluate(() => IDB.get('descartadas'))).length, 2);
    });
    await caso('e / condição 3) mês fechado nas duas: a de A vai para "não gravadas", sem "Gravar o meu"', async () => {
      await A.f.evaluate(() => syncNow(true));
      await A.f.evaluate(async () => { __off(); await closeMonth('2026-11'); });
      assert.equal(await A.f.evaluate(() => WF.Q.length), 1);
      await B.f.evaluate(async () => { await syncNow(true); await closeMonth('2026-11'); });
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const st = await A.f.evaluate(() => __st()), d = await ler();
      assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /já foi fechado por Pessoa Fictícia B/);
      assert.equal(d.closings.filter(c => c.per === '2026-11' && c.status === 'fechado').length, 1);
      assert.equal((await banda(A)).meu, 0);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => WF.nao.length === 0));
    });
    await caso('condição 4) sem espaço no navegador: avisa que NÃO guardou e oferece Baixar; nunca "ficou neste computador"', async () => {
      await avs(A);
      await A.f.evaluate(async t => { window.__esp = vacFila('perdas').espelhar; vacFila('perdas').espelhar = async () => false; __off(); await __imp(t, '2026-12'); }, lista('555000002'));
      const a = await avs(A); assert.match(a, /NÃO está guardada/); assert.doesNotMatch(a, /ficou neste computador/);
      const b = await banda(A); assert.match(b.txt, /Não coube neste navegador/); assert.equal(b.bt.length, 1); assert.match(b.bt[0], /:baixar$/);
      await A.f.evaluate(async () => { vacFila('perdas').espelhar = __esp; __on(); await syncNow(true); });
      assert.ok((await ler()).rows.some(r => r.ordem === '555000002')); assert.equal(await banda(A), null);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });

  // ---------- 3ª rodada: duas abas do mesmo computador (caso g)
  await duas('perdas', 'Módulo Waste', async (A1, A2) => {
    for (const x of [A1, A2]) await prep(x);
    await caso('g) duas abas: a 2ª não altera enquanto a 1ª tem fila; depois grava', async () => {
      await A1.f.evaluate(async () => { __off(); await __com('950', 'aba 1'); });
      await A2.p.waitForTimeout(2500);   // o sinal de pendência entre abas é renovado a cada 2 s
      const r = await A2.f.evaluate(async () => { try { await __com('951', 'aba 2'); return 'gravou'; } catch (e) { return e.name; } });
      assert.equal(r, 'VacAbaBloqueada');
      await A1.f.evaluate(async () => { __on(); await syncNow(true); });
      const d = await A1.p.evaluate(() => __ler('perdas-base.json')); assert.ok(d.comments.some(c => c.texto === 'aba 1')); assert.ok(!d.comments.some(c => c.texto === 'aba 2'));
    });
  }, ['A', 'A']);

  if (falhas.length) throw new Error(falhas.length + ' de ' + nCasos + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok waste-fila (' + nCasos + ' casos)');
})().catch(e => { console.error(e); process.exit(1); });
