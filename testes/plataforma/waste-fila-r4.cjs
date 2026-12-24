// WASTE-FILA r4 (juiz, 24/12/2026): sem espaço para "não gravadas", nota de relatório com o texto visto, auditoria cortada, "Vincular e gravar?" que
// não trava as outras, erro na conferência e a outra aba que atualiza a lista sozinha. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const { caso, fim, prep, banda, clica, espera, recoloca, naoIDB, meio } = require('./waste-fila-aux.cjs');

(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json')), textos = d => d.comments.filter(c => c.ativo !== false).map(c => c.texto);
    for (const x of [A, B]) await prep(x);
    // r4 (juiz): cota, nota, cortada, vincula, erro2
    const relNota = (x, k, txt) => x.f.evaluate(async ([k, txt]) => { const o = k.slice(6); await Report.open(docOrdem(o), { notaKey: k }); const t = document.querySelector('#repCm'); t.value = txt; t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true })); }, [k, txt]);
    const fecha = x => x.f.evaluate(() => document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on')));
    await caso('cota / P2-1) sem espaço para "não gravadas": a alteração fica na fila e na faixa, com Baixar; sai da fila só o que foi guardado (também no erro inesperado)', async () => {
      await A.f.evaluate(async () => { __off(); await __com('940', 'cota'); }); await recoloca(A, '2026-06-06');
      const semEspaco = fn => A.f.evaluate(async fn => { window.__is = IDB.set; IDB.set = async (k, v) => String(k).startsWith('nao:') ? false : __is.call(IDB, k, v); try { await eval(fn)(); } finally { IDB.set = __is; } }, fn);
      await semEspaco('(async () => { __on(); await syncNow(true); })');
      let st = await A.f.evaluate(() => __st()), b = await banda(A);
      assert.equal(st.q, 1, 'saiu da fila sem estar guardada: ' + JSON.stringify(st)); assert.equal(st.nao.length, 1, JSON.stringify(st));
      assert.ok(b && b.bt.includes('n0:baixar') && b.bt.includes('n0:desc') && !b.bt.includes('n0:meu'), JSON.stringify(b)); assert.match(b.txt, /Não coube neste navegador/);
      assert.deepEqual(await naoIDB(A), [], 'nada guardado');
      await A.f.evaluate(() => syncNow(true)); st = await A.f.evaluate(() => __st()); assert.equal(st.q, 1, 'a sincronização seguinte perdeu a alteração: ' + JSON.stringify(st));
      await clica(A, 'n0', 'desc'); await espera(async () => { const s = await A.f.evaluate(() => __st()); return s.q === 0 && !s.nao.length; });
      // erro inesperado sem espaço: fica na fila e na faixa; a seguinte grava
      await A.f.evaluate(async () => { await syncNow(true); __off(); await __com('941', 'c1'); await __com('942', 'c2'); window.__oc = OPS.comentario; OPS.comentario = (b, a) => { if (a.v && a.v.texto === 'c1') throw new Error('falha simulada'); return __oc(b, a); }; });
      try { await semEspaco('(async () => { __on(); await syncNow(true); })'); } finally { await A.f.evaluate(() => { OPS.comentario = __oc; }); }
      st = await A.f.evaluate(() => __st()); const d = await ler();
      assert.ok(textos(d).includes('c2') && !textos(d).includes('c1'), JSON.stringify(textos(d).slice(-4))); assert.equal(st.q, 1, JSON.stringify(st)); assert.match(st.nao[0] || '', /erro inesperado/);
      await clica(A, 'n0', 'desc'); await espera(async () => { const s = await A.f.evaluate(() => __st()); return s.q === 0 && !s.nao.length; });
    });
    await caso('nota / P2-2) nota de relatório: A sem pasta muda, B grava outra, A volta: vai para "não gravadas" e fica a de B; "Gravar o meu" grava a de A', async () => {
      const k = 'ordem:' + await A.f.evaluate(() => buildExports().porOrdem[0].ordem);
      await A.f.evaluate(async () => { await syncNow(true); __off(); }); await relNota(A, k, 'nota de A'); await espera(() => A.f.evaluate(() => WF.Q.length === 1)); await fecha(A);
      await B.f.evaluate(() => syncNow(true)); await relNota(B, k, 'nota de B'); await espera(async () => ((await ler()).config.notas || {})[k]?.texto === 'nota de B'); await fecha(B);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.equal(d.config.notas[k].texto, 'nota de B', 'a de A ficou por cima, calada'); assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /comentário de relatório/);
      assert.equal((await banda(A)).meu, 1); await clica(A, 'n0', 'meu');
      await espera(async () => (await ler()).config.notas[k].texto === 'nota de A'); assert.equal(await A.f.evaluate(() => WF.nao.length), 0);
    });
    await caso('cortada / P2-2) nota já gravada e auditoria cortada depois do clique: não entra de novo nem vira conflito', async () => {
      await meio(A, '(() => commit("Comentário de relatório", opMut("notaRelatorio", { notaKey: "r4c", texto: "cortada A", viu: null }), "r4c"))');
      assert.equal(await A.f.evaluate(() => WF.Q.length), 1);
      await A.p.evaluate(async () => { const d = await __ler('perdas-base.json'), i = d.audit.findIndex(l => l.d === 'r4c'); d.audit = d.audit.slice(i + 1); d.audit.unshift({ t: new Date(Date.now() + 60000).toISOString(), u: 'Pessoa Fictícia B', a: 'Auditoria cortada (teste)', d: '' });
        const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); });
      await A.f.evaluate(() => syncNow(true));
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.equal(d.config.notas.r4c.texto, 'cortada A'); assert.equal(d.audit.filter(l => l.d === 'r4c').length, 0, 'entrou de novo'); assert.equal(st.q, 0, JSON.stringify(st)); assert.equal(st.nao.length, 0, JSON.stringify(st));
    });
    await caso('vincula / P3) Cancelar "Vincular e gravar?" não trava: a alteração da pasta atual grava; a retida tem Baixar e Descartar', async () => {
      await A.f.evaluate(async () => { WF.ab = ''; WF.origem = ''; WF.abrindo = null; localStorage.removeItem('perdas.origem'); __off(); await __com('945', 'retida'); });
      await A.f.evaluate(async () => { window.confirm = m => !/Vincular e gravar/.test(m); __on(); await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); await __com('946', 'segue'); });
      const d = await ler(); assert.ok(textos(d).includes('segue'), 'a alteração da pasta atual não gravou'); assert.ok(!textos(d).includes('retida'), 'gravou a retida');
      const qid = await A.f.evaluate(() => WF.semPasta()[0].qid), b = await banda(A);
      assert.ok(b && b.bt.includes('q' + qid + ':baixar') && b.bt.includes('q' + qid + ':desc'), JSON.stringify(b));
      await clica(A, 'q' + qid, 'baixar'); const dl = await espera(() => A.f.evaluate(() => __dl.at(-1))); assert.equal(dl.o.qid, qid);
      await clica(A, 'q' + qid, 'desc'); await espera(() => A.f.evaluate(() => !WF.semPasta().length)); assert.equal(await banda(A), null);
      await A.f.evaluate(() => { window.confirm = () => true; });
    });
    await caso('erro2 / P3) erro dentro da conferência (jaFeito) também isola a operação; as seguintes gravam', async () => {
      await A.f.evaluate(async () => { __off(); await __com('947', 'j1'); await __com('948', 'j2');
        window.__jf = WF.jaFeito; WF.jaFeito = function (b, op) { if (op.a.v && op.a.v.texto === 'j1') throw new Error('falha simulada na conferência'); return __jf.call(this, b, op); };
        __on(); try { await syncNow(true); } catch (e) { window.__e = String(e); } finally { WF.jaFeito = __jf; } });
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.ok(textos(d).includes('j2') && !textos(d).includes('j1'), JSON.stringify(textos(d).slice(-4)));
      assert.equal(st.q, 0, JSON.stringify(st)); assert.equal(st.nao.length, 1); assert.match(st.nao[0], /erro inesperado/); assert.equal((await banda(A)).meu, 0);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });
  await duas('perdas', 'Módulo Waste', async (T1, T2) => {
    for (const x of [T1, T2]) await prep(x);
    await caso('abas / P3) a outra aba atualiza a lista sozinha', async () => {
      await T1.f.evaluate(async () => { __off(); await __com('962', 't1b'); }); await recoloca(T1, '2026-07-07'); await T1.f.evaluate(async () => { __on(); await syncNow(true); });
      await espera(() => T2.f.evaluate(() => WF.nao.some(x => x.op.det === 'ordem 962')));
      await espera(async () => /962/.test(((await banda(T2)) || {}).txt || ''));
      const i = await T1.f.evaluate(() => WF._nv.findIndex(x => x.op.det === 'ordem 962')); await clica(T1, 'n' + i, 'desc');
      await espera(() => T2.f.evaluate(() => !WF.nao.some(x => x.op.det === 'ordem 962')));
    });
  }, ['A', 'A']);
  fim('waste-fila-r4');
})().catch(e => { console.error(e); process.exit(1); });
