// CASCA-RELATO (23/12/2026, flutuação do producao-oee-manual no CI da main): ao escolher a pasta, a casca zera os estados dos módulos e
// refaz os quadros. Um relato "pronto, sem pasta" do quadro antigo que chegasse nesse meio ficava valendo para o quadro novo, que tentava
// conectar a pasta antes de abrir ("Contrato indisponível.") e não tentava de novo: a Produção ficava sem a pasta, só no navegador, com a
// página dizendo pronta. Aqui o quadro antigo da estação A manda esse relato sem parar (o mesmo que ele já manda sozinho a cada 1,8 s)
// até ser removido. Esperado: a Produção da A conecta a pasta e mostra os dias. Exclusivamente dados fictícios (prod-estacoes, OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const antesDeConectar = async (p, est) => {
  if (est !== 'A') return;
  const velho = p.frames().find(fr => fr !== p.mainFrame());
  await velho.waitForFunction(() => window.vacPagina && vacPagina.pronto(), null, { timeout: 30000 });
  await velho.evaluate(() => { const mc = new MessageChannel(); mc.port1.onmessage = () => { try { parent.vacAppHost.status('oee', { ready: true, pending: false, connected: false, tabs: vacPagina.abas(), commands: vacPagina.comandos(), info: vacPagina.info() }, window); } catch (e) { return; } mc.port2.postMessage(0); }; mc.port2.postMessage(0); });
};
duas(async ({ A, B, erros }) => {
  const est = p => p.f.evaluate(() => ({ modo: Store.S.mode, dias: ((Store.S.db && Store.S.db.productionDays) || []).filter(d => !d.deleted).length, dia: !!curDay() }));
  const a = await est(A), b = await est(B);
  console.log(JSON.stringify({ a, b }));
  assert.equal(a.modo, 'pasta', 'A: a Produção conectou a pasta, apesar do relato do quadro antigo');
  assert.ok(a.dias > 0 && a.dia, 'A: os dias da pasta aparecem');
  assert.equal(b.modo, 'pasta', 'B: controle, sem relato forçado');
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  console.log('ok casca-relato-quadro-antigo');
}, { antesDeConectar }).catch(e => { console.error(e); process.exit(1); });
