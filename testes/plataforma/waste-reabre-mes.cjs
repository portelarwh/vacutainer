// WASTE-REABRE-MES (24/12/2026): reabrir o mês e restaurar a ordem valem para o fechamento e a exclusão que a pessoa viu. Feita sem a pasta,
// a reabertura de A não reabre o fechamento que B fez depois, nem a restauração de A desfaz a exclusão nova de B. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const { caso, fim, prep, banda, clica, espera } = require('./waste-fila-aux.cjs');

(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    const naBase = fn => A.p.evaluate(async fn => { const d = await __ler('perdas-base.json'); eval(fn)(d); d.rev = (d.rev || 0) + 1; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, fn);
    for (const x of [A, B]) await prep(x);
    const p = await A.f.evaluate(() => buildExports().porMes[0].per), ordem = await A.f.evaluate(() => buildExports().porOrdem[0].ordem);
    const fecha = (v, data, user) => naBase(`(d => { d.closings = d.closings || []; d.closings.forEach(x => { if (x.per === ${JSON.stringify(p)} && x.status !== 'substituído') x.status = 'substituído'; }); d.closings.push({ per: ${JSON.stringify(p)}, fy: 'FY27', v: ${v}, status: 'fechado', data: ${JSON.stringify(data)}, user: ${JSON.stringify(user)}, perda: 0, ganho: 0, liquido: 0, muv: 0, ordens: 0, obs: '', snapshot: [] }); })`);
    const fechados = d => (d.closings || []).filter(x => x.per === p && x.status === 'fechado').map(x => x.v + '|' + x.user);
    const reabre = x => x.f.evaluate(async () => { window.prompt = () => 'motivo de A'; await reopenMonth(buildExports().porMes[0].per); });

    await caso('reabre / P2) A reabre sem a pasta; B reabre e fecha de novo; A volta: o fechamento de B continua, a de A vai para "não gravadas" sem "Gravar o meu"', async () => {
      await fecha(1, '2026-10-01T10:00:00.000Z', 'Pessoa Fictícia B'); await A.f.evaluate(() => syncNow(true));
      await A.f.evaluate(() => __off()); await reabre(A); assert.equal(await A.f.evaluate(() => WF.Q.length), 1);
      await fecha(2, '2026-10-02T10:00:00.000Z', 'Pessoa Fictícia B');
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const d = await ler(), st = await A.f.evaluate(() => __st()), b = await banda(A);
      assert.deepEqual(fechados(d), ['2|Pessoa Fictícia B'], 'a reabertura de A reabriu o fechamento de B');
      assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /fechado de novo/); assert.equal(b.meu, 0);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    await caso('reabre-direto / P2) com a pasta: A viu um fechamento e B fechou de novo antes do clique: nada é reaberto e o aviso diz por quê', async () => {
      await A.f.evaluate(() => syncNow(true)); await fecha(3, '2026-10-03T10:00:00.000Z', 'Pessoa Fictícia B');
      await A.f.evaluate(() => { __av.length = 0; }); await reabre(A);
      assert.deepEqual(fechados(await ler()), ['3|Pessoa Fictícia B']); assert.match(await A.f.evaluate(() => __av.join(' | ')), /fechado de novo/);
    });
    await caso('reabre-ok) sem ninguém no meio, a reabertura feita sem a pasta grava', async () => {
      await A.f.evaluate(() => syncNow(true)); await A.f.evaluate(() => __off()); await reabre(A);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      assert.deepEqual(fechados(await ler()), []); assert.equal((await A.f.evaluate(() => __st())).nao.length, 0);
    });
    await caso('restaura / P2) A restaura sem a pasta; B restaura e exclui de novo; A volta: a exclusão nova de B continua', async () => {
      await A.f.evaluate(async o => { await syncNow(true); await commit('Ordem excluída', opMut('excluirOrdem', { ordem: o, motivo: 'teste', novoId: uid() }), 'ordem ' + o); }, ordem);
      await A.f.evaluate(async o => { __off(); await commit('Ordem restaurada', (typeof opRestaura === 'function' ? opRestaura(o, 'motivo de A') : opMut('restaurarOrdem', { ordem: o, motivo: 'motivo de A' })), 'ordem ' + o); }, ordem);
      await naBase(`(d => { for (const e of d.exclusoes) if (e.ordem === ${JSON.stringify(ordem)} && e.ativo !== false) { e.ativo = false; e.restauradoEm = '2026-10-05T10:00:00.000Z'; e.restauradoPor = 'Pessoa Fictícia B'; e.motivoRestauro = 'b'; }
        d.exclusoes.push({ id: 'exB', ordem: ${JSON.stringify(ordem)}, em: '2026-10-06T10:00:00.000Z', por: 'Pessoa Fictícia B', motivo: 'de novo', ativo: true }); })`);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.deepEqual(d.exclusoes.filter(e => e.ordem === ordem && e.ativo !== false).map(e => e.id), ['exB'], 'a restauração de A desfez a exclusão de B');
      assert.equal(st.nao.length, 1, JSON.stringify(st)); assert.match(st.nao[0], /excluída de novo/);
      await clica(A, 'n0', 'desc'); await espera(() => A.f.evaluate(() => !WF.nao.length));
    });
    await caso('restaura-ok) sem ninguém no meio, a restauração feita sem a pasta grava', async () => {
      await A.f.evaluate(async o => { await syncNow(true); __off(); await commit('Ordem restaurada', (typeof opRestaura === 'function' ? opRestaura(o, 'motivo de A') : opMut('restaurarOrdem', { ordem: o, motivo: 'motivo de A' })), 'ordem ' + o); __on(); await syncNow(true); }, ordem);
      assert.deepEqual((await ler()).exclusoes.filter(e => e.ordem === ordem && e.ativo !== false), []);
    });
    await caso('renum / P3) A fecha e reabre sem a pasta; B fecha e reabre no meio: o fechamento de A é renumerado e a reabertura dela grava', async () => {
      await A.p.clock.setFixedTime(new Date('2026-11-15T13:00:00Z'));   /* relógio fixo: a reabertura de reabre-ok tem o mesmo horário e pareceria já gravada */
      await A.f.evaluate(() => syncNow(true));
      await A.f.evaluate(async () => { __off(); const ag = buildExports(), pa = ag.porMes[0], p = pa.per, oa = ag.porOrdem.filter(o => o.per === p);
        await commit('Mês fechado', opMut('fecharMes', { p, num: NUM_MES(pa, oa), obs: '', pm: { perda: pa.perda, ganho: pa.ganho, liquido: pa.liquido, muv: pa.muv, ordens: pa.ordens } }), p); });
      await reabre(A); assert.equal(await A.f.evaluate(() => WF.Q.length), 2);
      await naBase(`(d => { const P = ${JSON.stringify(p)}; d.closings.push({ per: P, fy: 'FY27', v: d.closings.filter(x => x.per === P).length + 1, status: 'reaberto', data: '2026-10-07T10:00:00.000Z', user: 'Pessoa Fictícia B', perda: 0, ganho: 0, liquido: 0, muv: 0, ordens: 0, obs: '', snapshot: [] }); })`);
      await A.f.evaluate(async () => { __on(); await syncNow(true); });
      const d = await ler(), st = await A.f.evaluate(() => __st());
      assert.equal(st.nao.length, 0, 'a reabertura de A foi recusada pelo próprio fechamento: ' + JSON.stringify(st)); assert.deepEqual(fechados(d), []);
    });
    await caso('janela / P3) com a janela Restaurar aberta, B restaura e exclui de novo e A sincroniza: o clique não desfaz a exclusão nova', async () => {
      await A.f.evaluate(async o => { await syncNow(true); await commit('Ordem excluída', opMut('excluirOrdem', { ordem: o, motivo: 'teste', novoId: uid() }), 'ordem ' + o); restaurarOrdem(o); }, ordem);
      await naBase(`(d => { for (const e of d.exclusoes) if (e.ordem === ${JSON.stringify(ordem)} && e.ativo !== false) { e.ativo = false; e.restauradoEm = '2026-10-08T10:00:00.000Z'; e.restauradoPor = 'Pessoa Fictícia B'; e.motivoRestauro = 'b'; }
        d.exclusoes.push({ id: 'exB2', ordem: ${JSON.stringify(ordem)}, em: '2026-10-09T10:00:00.000Z', por: 'Pessoa Fictícia B', motivo: 'de novo', ativo: true }); })`);
      await A.f.evaluate(async () => { await syncNow(true); __av.length = 0; $('#jfTxt').value = 'motivo de A'; const u = $('#jfUser'); if (u) u.value = 'Pessoa Fictícia A'; $('#jfOk').click(); });
      await espera(async () => (await ler()).rev && !(await A.f.evaluate(() => ST.gravando > 0)) && (await A.f.evaluate(() => __av.length > 0)));
      assert.deepEqual((await ler()).exclusoes.filter(e => e.ordem === ordem && e.ativo !== false).map(e => e.id), ['exB2'], 'o clique desfez a exclusão nova de B');
      assert.match(await A.f.evaluate(() => __av.join(' | ')), /excluída de novo/);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });
  fim('waste-reabre-mes');
})().catch(e => { console.error(e); process.exit(1); });
