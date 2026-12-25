// WASTE-F5-GRAVANDO (25/12/2026): F5 no meio da gravação do Waste. A alteração ficou na fila; a página que volta grava logo que conecta, uma vez, sem esperar a
// sincronização de 60 s. Um caso com a escrita lenta e outro com a pasta que falha uma vez na volta. Dados fictícios.
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [];
(async () => {
  await abas(abas.MOD.find(m => m[0] === 'perdas'), 1, async (T, [A]) => {
    await A.p.addInitScript(() => { const c = FileSystemWritableFileStream.prototype.close, o = FileSystemFileHandle.prototype.createWritable; FileSystemWritableFileStream.prototype.close = async function () { if (this.__base && sessionStorage.getItem('__lento')) await new Promise(r => { const t = performance.now(), v = () => performance.now() - t > 20000 ? r() : requestAnimationFrame(v); v(); }); return c.apply(this, arguments); };
      FileSystemFileHandle.prototype.createWritable = async function () { const n = +sessionStorage.getItem('__falha'); if (n && this.name === 'perdas-base.json') { sessionStorage.setItem('__falha', n - 1); throw new DOMException('pasta fora do ar', 'NotReadableError'); } const w = await o.apply(this, arguments); w.__base = this.name === 'perdas-base.json'; return w; }; });
    await T.f5(A);
    for (const [i, falha] of [0, 1].entries()) { const nome = falha ? 'a primeira tentativa na volta falha: tenta de novo em seguida' : 'grava logo que conecta', t = 'f5-' + i;
      try {
        await A.p.evaluate(() => sessionStorage.setItem('__lento', '1')); A.f.evaluate(MODfaz => { window.__c = commit('Comentário', opMut('comentario', { ed: false, id: null, novoId: 'com-' + MODfaz, ordem: '900', v: { tipo: 'comentário', texto: MODfaz } }), 'ordem 900').catch(() => {}); }, t).catch(() => {});
        await T.ate(() => A.f.evaluate(() => WF.Q.length === 1), 'não entrou na fila'); await A.p.waitForTimeout(400); assert.equal(T.vezes(await T.ler(T.P1), 'com-' + t), 0, 'preparo: já gravou');
        await A.p.evaluate(n => { sessionStorage.removeItem('__lento'); sessionStorage.setItem('__falha', n); }, falha); await T.f5(A); const t0 = Date.now();
        await T.ate(async () => T.vezes(await T.ler(T.P1), 'com-' + t) === 1, 'não gravou em 15 s', 15000); console.log('ok F5 no meio da gravação: ' + nome + ' (' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
        await T.ate(async () => !(await T.est(A))[0], 'a fila não esvaziou', 8000);
      } catch (e) { falhas.push(nome); console.error('FALHA F5 no meio da gravação: ' + nome + ': ' + e.message.slice(0, 300) + ' ' + await A.f.evaluate(() => JSON.stringify([ST.mode, ST.pending, ST.err, WF.Q.length, vacFila('perdas').vivas()])).catch(() => '')); await T.vazia([A]).catch(() => {}); } }
  });
  if (falhas.length) { console.error('FALHA waste-f5-gravando: ' + falhas.length); process.exit(1); } console.log('ok waste-f5-gravando');
})();
