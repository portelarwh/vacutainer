// WASTE-FILA r4/r5/r6 (juiz, 24/12/2026): sem espaço para "não gravadas", nota de relatório com o texto visto, auditoria cortada, "Vincular e gravar?" que
// não trava as outras, erro na conferência e a outra aba que atualiza a lista sozinha. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const { caso, fim, prep, avs, banda, clica, espera, recoloca, naoIDB, meio } = require('./waste-fila-aux.cjs');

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
      // r5: com espaço de novo, a sincronização seguinte guarda a presa em "não gravadas" e só então ela sai da fila
      await A.f.evaluate(() => syncNow(true)); st = await A.f.evaluate(() => __st()); assert.equal(st.q, 0, JSON.stringify(st)); assert.deepEqual(await naoIDB(A), ['ordem 940'], 'a sincronização seguinte perdeu a alteração');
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
      // tira a linha "do futuro" (o relógio do teste é fixo): senão toda operação seguinte conta como de auditoria cortada
      await A.p.evaluate(async () => { const d = await __ler('perdas-base.json'); d.audit = d.audit.filter(l => l.a !== 'Auditoria cortada (teste)'); d.rev++; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); });
      await A.f.evaluate(() => syncNow(true)); await B.f.evaluate(() => syncNow(true));
    });
    /* WASTE-RELOGIO-CORTADA: hora de computador adiantado na linha mais velha da auditoria não quer dizer que ela foi cortada */
    for (const cheia of [false, true]) await caso('relógio / P3) linha mais velha com a hora à frente' + (cheia ? ', auditoria com 3000 linhas' : '') + ': a edição feita sem a pasta grava, não passa por já gravada', async () => {
      const o = cheia ? '948' : '947'; await A.f.evaluate(o => __com(o, 'rel um ' + o), o); await A.f.evaluate(o => __ed(__id('rel um ' + o), { texto: 'rel dois ' + o }), o);
      await A.p.evaluate(async cheia => { const d = await __ler('perdas-base.json'), t = new Date(Date.now() + 864e5).toISOString(); d.audit.unshift(...Array.from({ length: cheia ? 3000 - d.audit.length - 1 : 1 }, (x, i) => ({ t, u: 'Pessoa Fictícia B', a: 'Relógio adiantado (teste)', d: String(i) })));
        d.rev++; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, cheia);
      await A.f.evaluate(async o => { await syncNow(true); __off(); await __ed(__id('rel dois ' + o), { texto: 'rel três ' + o }); __on(); await syncNow(true); }, o);
      const d = await ler(), st = await A.f.evaluate(() => __st()); assert.ok(textos(d).includes('rel três ' + o), 'a edição foi tomada por já gravada: ' + JSON.stringify(st)); assert.equal(st.q, 0); assert.equal(st.nao.length, 0);
      await A.p.evaluate(async () => { const d = await __ler('perdas-base.json'); d.audit = d.audit.filter(l => l.a !== 'Relógio adiantado (teste)'); d.rev++; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); });
      await A.f.evaluate(() => syncNow(true)); await B.f.evaluate(() => syncNow(true));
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
    // r5 (juiz): nomes, cota4, wac, dbg2
    const naBase = fn => A.p.evaluate(async fn => { const d = await __ler('perdas-base.json'); eval(fn)(d); d.rev = (d.rev || 0) + 1; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, fn);
    const restaura = (conf) => A.f.evaluate(async conf => { const v = __av.length; window.confirm = m => /Restaurar os nomes padrão/.test(m) || (conf && /Outra estação mudou os nomes/.test(m)); document.querySelector('#btnResetAlias').click();
      for (let i = 0; i < 100 && __av.length === v && !WF.Q.length; i++) await new Promise(r => setTimeout(r, 100)); await new Promise(r => setTimeout(r, 500)); window.confirm = () => true; }, conf);
    await caso('nomes / P2) "Restaurar nomes padrão" com nomes mudados por outra estação depois do clique: com pasta pergunta (Cancelar não grava); sem pasta vai para "não gravadas"', async () => {
      await A.f.evaluate(() => syncNow(true)); await naBase('(d => { d.config.alias = { ...(d.config.alias || {}), r5teste: "Nome B" }; })');
      await restaura(false);
      assert.equal((await ler()).config.alias.r5teste, 'Nome B', 'apagou o nome mudado por outra estação');
      await restaura(true); assert.equal((await ler()).config.alias.r5teste, undefined, 'OK não restaurou');
      await A.f.evaluate(async () => { await syncNow(true); __off(); }); await restaura(false); assert.equal(await A.f.evaluate(() => WF.Q.length), 1);
      await naBase('(d => { d.config.alias = { ...(d.config.alias || {}), r5teste: "Nome B2" }; })');
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const st = await A.f.evaluate(() => __st());
      assert.equal((await ler()).config.alias.r5teste, 'Nome B2', 'a fila apagou o nome mudado por outra estação'); assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /nomes de cabeçalho/);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    await caso('cota4 / P3) com uma alteração presa por falta de espaço, a gravação comum grava direto; a presa é guardada na sincronização seguinte, sem F5', async () => {
      await A.f.evaluate(async () => { await syncNow(true); __off(); await __com('950', 'presa'); }); await recoloca(A, '2026-08-08');
      await A.f.evaluate(async () => { window.__is = IDB.set; IDB.set = async (k, v) => String(k).startsWith('nao:') ? false : __is.call(IDB, k, v); __on(); try { await syncNow(true); } finally { IDB.set = __is; } __av.length = 0; });
      assert.equal(await A.f.evaluate(() => WF.mem.size), 1);
      await A.f.evaluate(() => __com('951', 'direto'));
      const av = await avs(A); assert.ok(textos(await ler()).includes('direto'), 'não gravou direto: ' + av); assert.doesNotMatch(av, /Não consegui ler a base/);
      await A.f.evaluate(() => syncNow(true));
      const st = await A.f.evaluate(() => __st()); assert.equal(st.q, 0, JSON.stringify(st)); assert.deepEqual(await naoIDB(A), ['ordem 950']);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    await caso('wac / P3) dois garante na mesma trava somam no máximo 3 s; leitura pedida antes de um garante não marca vale', async () => {
      await A.f.evaluate(async () => { await syncNow(true); __off(); await __com('952', 'w1'); __on(); window.__cu = vacFicha.carregarUma; vacFicha.carregarUma = (...a) => new Promise(r => setTimeout(() => r(__cu(...a)), 8000)); });
      const ms = await A.f.evaluate(async () => { const t = performance.now(); await __com('953', 'w2'); return performance.now() - t; });
      assert.ok(textos(await ler()).includes('w1') && textos(await ler()).includes('w2'));
      assert.ok(ms < 5000, 'a gravação esperou ' + Math.round(ms) + ' ms por Iniciativas');
      const v = await A.f.evaluate(async () => { WAc._p = null; vacFicha.carregarUma = (...a) => new Promise(r => setTimeout(() => r(__cu(...a)), a[2] == null ? 1500 : 8000)); WAc.ler(); await WAc.garante(500); const v0 = WAc.vale; await new Promise(r => setTimeout(r, 2000)); vacFicha.carregarUma = __cu; return [v0, WAc.vale]; });
      assert.deepEqual(v, [false, false], 'a leitura de antes do garante marcou vale');
    });
    // r6 (juiz, P2): a dependente de uma descartada nunca é descartada sozinha. O dbg2 da r5 exigia o descarte (errado): a edição do comentário
    // novo descartado vai para "não gravadas", com Baixar e o texto, porque o item nunca chegou à pasta
    await caso('dbg2 / P2) descartado o comentário novo de que uma edição depende: a edição vai para "não gravadas" com o motivo e Baixar; a pergunta diz quantas dependem', async () => {
      await A.f.evaluate(async () => { await syncNow(true); WF.ab = ''; WF.origem = ''; WF.abrindo = null; WF._recusou = ''; localStorage.removeItem('perdas.origem'); __off(); await __com('956', 'pai'); await __ed(__id('pai'), { texto: 'filho' }); });
      await A.f.evaluate(async () => { window.confirm = m => !/Vincular e gravar/.test(m); __on(); await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); window.confirm = () => true; });
      assert.equal(await A.f.evaluate(() => WF.semPasta().length), 2);
      const qid = await A.f.evaluate(() => WF.semPasta()[0].qid); await A.f.evaluate(() => { window.confirm = m => { window.__cm = m; return true; }; });
      await clica(A, 'q' + qid, 'desc'); await espera(() => A.f.evaluate(() => WF.semPasta().length === 1)); await avs(A);
      assert.match(await A.f.evaluate(() => __cm), /1 alteração depende dela/);
      await A.f.evaluate(async () => { window.confirm = () => true; WF._recusou = ''; await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); });
      await espera(() => A.f.evaluate(() => !WF.Q.length)); const av = await avs(A), d = await ler(), st = await A.f.evaluate(() => __st()), b = await banda(A);
      assert.ok(!textos(d).includes('filho') && !textos(d).includes('pai'), JSON.stringify(textos(d).slice(-3))); assert.doesNotMatch(av, /outra estação excluiu/);
      assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /depende de uma alteração que foi descartada/); assert.ok(b.bt.includes('n0:baixar'), JSON.stringify(b));
      await A.f.evaluate(() => { __dl.length = 0; });   /* o arquivo chega depois do clique: não vale o de um caso anterior */
      await clica(A, 'n0', 'baixar'); const dl = await espera(() => A.f.evaluate(() => __dl.at(-1))); assert.equal(dl.o.a ? dl.o.a.v.texto : JSON.stringify(dl.o).includes('filho') && 'filho', 'filho');
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    await caso('descb / P2) descartada uma edição seguida de exclusão do mesmo comentário: a exclusão grava', async () => {
      await A.f.evaluate(async () => { await syncNow(true); await __com('957', 'alvo b'); WF.ab = ''; WF.origem = ''; WF.abrindo = null; WF._recusou = ''; localStorage.removeItem('perdas.origem'); __off(); const id = __id('alvo b'); await __ed(id, { texto: 'editado b' }); await __del(__id('editado b')); });
      await A.f.evaluate(async () => { window.confirm = m => !/Vincular e gravar/.test(m); __on(); await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); window.confirm = () => true; });
      const sp = await A.f.evaluate(() => WF.semPasta().map(o => o.qid + '|' + o.tipo + '|' + o.dep)); assert.equal(sp.length, 2, JSON.stringify(sp));
      await clica(A, 'q' + sp[0].split('|')[0], 'desc'); await espera(() => A.f.evaluate(() => WF.semPasta().length === 1));
      await A.f.evaluate(async () => { WF._recusou = ''; await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); });
      await espera(() => A.f.evaluate(() => !WF.Q.length)); const d = await ler();
      assert.ok(!textos(d).includes('alvo b') && !textos(d).includes('editado b'), 'a exclusão sumiu: ' + JSON.stringify(textos(d).slice(-3))); assert.equal((await A.f.evaluate(() => __st())).nao.length, 0);
    });
    await caso('descc / P2) edição e exclusão em "não gravadas": descartar a edição e "Gravar o meu" na exclusão grava a exclusão', async () => {
      await A.f.evaluate(async () => { await syncNow(true); await __com('958', 'alvo c'); __off(); const id = __id('alvo c'); await __ed(id, { texto: 'de A' }); await __del(id); });
      await B.f.evaluate(async () => { await syncNow(true); const x = B.comments.find(c => c.texto === 'alvo c'); await __ed(x.id, { texto: 'de B' }); });
      await espera(async () => textos(await ler()).includes('de B'), 8000).catch(async () => { throw new Error('B não gravou: ' + JSON.stringify(await B.f.evaluate(() => __st()))); });
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      let st = await A.f.evaluate(() => __st()); assert.equal(st.nao.length, 2, JSON.stringify(st));
      const ie = await A.f.evaluate(() => WF._nv.findIndex(x => x.op.tipo === 'comentario')); await A.f.evaluate(() => { window.confirm = m => { window.__cm = m; return true; }; });
      await clica(A, 'n' + ie, 'desc'); await espera(() => A.f.evaluate(() => WF.nao.length === 1)); assert.match(await A.f.evaluate(() => __cm), /1 alteração depende dela/);
      await A.f.evaluate(() => { window.confirm = () => true; }); assert.equal((await banda(A)).meu, 1, 'a exclusão ficou sem "Gravar o meu"');
      await clica(A, 'n0', 'meu'); await espera(async () => !textos(await ler()).includes('de B'));
      st = await A.f.evaluate(() => __st()); assert.equal(st.nao.length, 0, JSON.stringify(st)); assert.equal(st.q, 0, JSON.stringify(st));
    });
    await caso('lenta / P3) base lenta (3,5 s) não consome o prazo de Iniciativas: as ações abertas saem com número', async () => {
      await A.f.evaluate(async () => { await syncNow(true); __off(); await __com('959', 'l1'); __on(); window.__rr = readRemote; readRemote = async (...a) => { await new Promise(r => setTimeout(r, 3500)); return __rr(...a); }; });
      try { await A.f.evaluate(() => __com('960', 'l2')); } finally { await A.f.evaluate(() => { readRemote = __rr; }); }
      const d = await ler(); assert.ok(textos(d).includes('l1') && textos(d).includes('l2'));
      const ab = d.exports.porOrdem.map(o => o.acoesAbertas); assert.ok(ab.length && ab.every(v => typeof v === 'number'), 'ações abertas null com a base lenta: ' + JSON.stringify(ab.slice(0, 5)));
    });
    await caso('saida / P3) sem espaço nem para a fila: fechar a página pergunta, também com a alteração que não conta como pendente (sem pasta de origem)', async () => {
      const r = await A.f.evaluate(async () => { await syncNow(true); WF.ab = ''; WF.origem = ''; WF.abrindo = null; WF._recusou = ''; localStorage.removeItem('perdas.origem'); __off();
        window.__fe = WF.fila; WF.fila = () => ({ minhas: () => __fe().minhas(), espelhar: async () => false }); window.confirm = m => !/Vincular e gravar/.test(m); try { await __com('961', 'sem fila'); __on(); await syncNow(true); } finally { WF.fila = __fe; window.confirm = () => true; } return [vacPagina.pendente(), ST.pending, WF.Q.length, WF.semGuarda.size]; });
      assert.deepEqual(r.slice(1), [false, 1, 1], 'cenário: ' + JSON.stringify(r)); assert.equal(r[0], true, 'fechar a página não pergunta');
      await A.f.evaluate(async () => { WF._recusou = ''; await connectDir(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); });
      await espera(() => A.f.evaluate(() => !WF.Q.length)); assert.ok(textos(await ler()).includes('sem fila')); assert.equal(await A.f.evaluate(() => vacPagina.pendente()), false);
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
