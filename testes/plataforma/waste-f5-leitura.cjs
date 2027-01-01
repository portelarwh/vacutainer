// WASTE-F5-LEITURA (01/01/2027) · Waste: a pessoa confirma um comentário, a pasta demora a responder à leitura que vem antes da escrita e a página é recarregada. Antes, o comentário
// se perdia sem aviso: a alteração só ia para a fila do navegador depois da leitura. Agora entra uma vez só. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), mod = abas.MOD.find(m => m[0] === 'perdas');
abas(mod, 1, async (T, [A]) => {
  await A.p.addInitScript(() => { const P = FileSystemFileHandle.prototype, g = P.getFile; P.getFile = async function () { if (this.name === 'perdas-base.json') while (sessionStorage.getItem('__presa') === '1' || sessionStorage.getItem('A::__presa') === '1') { window.__esperou = true; await new Promise(r => setTimeout(r, 30)); } return g.call(this); }; });
  await T.f5(A); const porta = v => A.p.evaluate(v => sessionStorage.setItem('__presa', v ? '1' : ''), v), t = 'f5leitura';
  await porta(true); await A.f.evaluate(() => { window.__esperou = false; }); T.faz(A, t).catch(() => { }); await A.f.waitForFunction(() => window.__esperou, null, { timeout: 15000 }); await A.p.waitForTimeout(500);
  await A.p.reload(); await A.p.waitForTimeout(800); await porta(false); await T.quadro(A); await T.vazia([A]);
  assert.equal(T.vezes(await T.ler(T.P1), 'com-' + t), 1, 'o comentário confirmado antes do F5 não está na base uma vez');
  /* recusada não fica na fila: o item já não está na base */
  const r = await A.f.evaluate(async () => { let erro = ''; try { await commit('Comentário editado', opMut('comentario', { ed: true, id: 'nao-existe', novoId: uid(), ordem: '900', v: { tipo: 'comentário', texto: 'x' }, viu: { id: 'nao-existe' }, viuF: { tipo: 'comentário', texto: 'y' } }), 'ordem 900'); } catch (e) { erro = String(e && e.message || e); } const L = await WF.fila().minhas(); return { erro: !!erro, fila: WF.Q.length, guardadas: (L || []).length, res: WF.res }; });
  assert.deepEqual(r, { erro: true, fila: 0, guardadas: 0, res: null }, 'a alteração recusada ficou na fila: ' + JSON.stringify(r));
  assert.deepEqual(A.erros, []); console.log('ok waste-f5-leitura');
}, ['A']).catch(e => { console.error(e.message.slice(0, 600)); process.exit(1); });
