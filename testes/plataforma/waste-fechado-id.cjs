// WASTE-FECHADO-ID (24/12/2026): o fechamento e a reabertura do mês guardam o ID do cadastro ao lado do nome (userId, reabertoPorId; contrato 8).
// A proteção do reabrir (WASTE-REABRE-MES) compara a data e quem fechou: pelo ID quando os dois lados têm, pelo nome no fechamento antigo sem ID.
// O fechamento sem ID continua legível e não é ligado a ninguém pelo nome. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const { caso, fim, prep } = require('./waste-fila-aux.cjs');

(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    const naBase = fn => A.p.evaluate(async fn => { const d = await __ler('perdas-base.json'); eval(fn)(d); d.rev = (d.rev || 0) + 1; const w = await (await fixtureDir.getFileHandle('perdas-base.json')).createWritable(); await w.write(JSON.stringify(d)); await w.close(); }, fn);
    for (const x of [A, B]) await prep(x);
    const p = await A.f.evaluate(() => buildExports().porMes[0].per), eu = await A.f.evaluate(() => ({ id: vacPessoa.eu().id, nome: vacPessoa.nome(vacPessoa.eu().id, '') }));
    assert.ok(eu.id, 'a estação A tem pessoa com ID: ' + JSON.stringify(eu));
    const fecha = (v, data, user, userId) => naBase(`(d => { d.closings = d.closings || []; d.closings.forEach(x => { if (x.per === ${JSON.stringify(p)} && x.status !== 'substituído') x.status = 'substituído'; }); d.closings.push({ per: ${JSON.stringify(p)}, fy: 'FY27', v: ${v}, status: 'fechado', data: ${JSON.stringify(data)}, user: ${JSON.stringify(user)}${userId === undefined ? '' : ', userId: ' + JSON.stringify(userId)}, perda: 0, ganho: 0, liquido: 0, muv: 0, ordens: 0, obs: '', snapshot: [] }); })`);
    const ultimo = d => (d.closings || []).filter(x => x.per === p).sort((a, b) => a.v - b.v).pop();
    const reabre = () => A.f.evaluate(async () => { window.prompt = () => 'motivo de A'; __av.length = 0; await reopenMonth(buildExports().porMes[0].per); return __av.join(' | '); });

    await caso('grava) fechar e reabrir guardam o ID ao lado do nome', async () => {
      await A.f.evaluate(async () => { await syncNow(true); const ag = buildExports(), pa = ag.porMes[0], p = pa.per, oa = ag.porOrdem.filter(o => o.per === p);
        await commit('Mês fechado', opMut('fecharMes', { p, num: NUM_MES(pa, oa), obs: '', pm: { perda: pa.perda, ganho: pa.ganho, liquido: pa.liquido, muv: pa.muv, ordens: pa.ordens } }), p); });
      let c = ultimo(await ler()); assert.equal(c.status, 'fechado'); assert.equal(c.userId, eu.id, 'fechamento sem o ID: ' + JSON.stringify(c)); assert.ok(c.user, 'o nome continua ao lado');
      await reabre(); c = ultimo(await ler()); assert.equal(c.status, 'reaberto'); assert.equal(c.reabertoPorId, eu.id, 'reabertura sem o ID: ' + JSON.stringify(c)); assert.ok(c.reabertoPor);
    });
    await caso('renomeado) o nome de quem fechou mudou no cadastro, o ID é o mesmo: reabre', async () => {
      await fecha(10, '2026-10-10T10:00:00.000Z', 'Nome Antigo', 'P-77'); await A.f.evaluate(() => syncNow(true));
      await naBase(`(d => { for (const x of d.closings) if (x.v === 10) x.user = 'Nome Novo'; })`);
      const av = await reabre(); assert.equal(ultimo(await ler()).status, 'reaberto', 'recusou pelo nome trocado: ' + av);
    });
    await caso('outro-id) mesmo nome e mesma hora, outra pessoa (outro ID): não reabre', async () => {
      await fecha(11, '2026-10-11T10:00:00.000Z', 'Pessoa Homônima', 'P-01'); await A.f.evaluate(() => syncNow(true));
      await naBase(`(d => { for (const x of d.closings) if (x.v === 11) x.userId = 'P-02'; })`);
      const av = await reabre(); assert.equal(ultimo(await ler()).status, 'fechado', 'reabriu o fechamento de outra pessoa'); assert.match(av, /fechado de novo/);
    });
    await caso('sem-id) fechamento antigo sem ID: aparece com o nome, reabre pela data e pelo nome, e não ganha ID de ninguém', async () => {
      await fecha(12, '2026-10-12T10:00:00.000Z', 'Pessoa Antiga'); await A.f.evaluate(() => syncNow(true));
      const linha = await A.f.evaluate(() => { showTab('fechamento'); renderFechamento(); return document.body.innerText; });
      assert.match(linha, /Pessoa Antiga · /, 'o nome do fechamento antigo não aparece na tabela');
      await reabre(); const c = ultimo(await ler()); assert.equal(c.status, 'reaberto'); assert.equal(c.userId, undefined, 'o fechamento antigo foi ligado a alguém: ' + JSON.stringify(c)); assert.equal(c.reabertoPorId, eu.id);
    });
    await caso('sem-id-outro) fechamento antigo sem ID trocado por outro do mesmo horário com outro nome: não reabre', async () => {
      await fecha(13, '2026-10-13T10:00:00.000Z', 'Pessoa Antiga'); await A.f.evaluate(() => syncNow(true));
      await naBase(`(d => { for (const x of d.closings) if (x.v === 13) x.user = 'Outra Pessoa'; })`);
      const av = await reabre(); assert.equal(ultimo(await ler()).status, 'fechado'); assert.match(av, /fechado de novo/);
    });
    await caso('nome-atual) o aviso de "fechado de novo" mostra o nome atual do cadastro, não o gravado', async () => {
      await fecha(14, '2026-10-14T10:00:00.000Z', 'Nome Velho', eu.id); await A.f.evaluate(() => syncNow(true));
      await fecha(15, '2026-10-15T10:00:00.000Z', 'Nome Velho', eu.id);
      const av = await reabre(); assert.match(av, new RegExp('fechado de novo por ' + eu.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), av); assert.doesNotMatch(av, /Nome Velho/);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript em A'); assert.deepEqual(B.erros, [], 'sem erro de JavaScript em B');
  });
  fim('waste-fechado-id');
})().catch(e => { console.error(e); process.exit(1); });
