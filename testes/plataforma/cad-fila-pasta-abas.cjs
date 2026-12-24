// CAD-FILA-PASTA, duas abas do mesmo computador em pastas diferentes: a pendente de uma nunca entra na pasta da outra, nem com a dona aberta, nem depois que ela fecha. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 600)); } };
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B) => {
    for (const X of [A, B]) { await X.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fq); await X.f.evaluate(async () => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; window.__perg = 0; window.confirm = () => { __perg++; return true; };
      const r = await navigator.storage.getDirectory(), arq = async (d, n, c) => (await d.getDirectoryHandle('00. Bases')).getFileHandle(n, c); window.__d1 = Store.dir.raiz || Store.dir; window.__d2 = await r.getDirectoryHandle('Outra-Ficticia', { create: true }); await __d2.getDirectoryHandle('00. Bases', { create: true });
      for (const n of [CAD_FILE, 'portal-base.json']) { const w = await (await arq(__d2, n, { create: true })).createWritable(); await w.write(await (await (await arq(__d1, n)).getFile()).text()); await w.close(); }
      window.__setor = async d => JSON.parse(await (await (await arq(d, CAD_FILE)).getFile()).text()).parametros.setor; window.__liga = async d => { await Store.connect(d); await App.onConnect(); };
      window.__par = v => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { setor: { antes: Cad.D.parametros.setor ?? null, depois: v } }, motivo: 'teste' });
      const o = Store.writeFile; window.__fora = false; Store.writeFile = async function (d, n) { if (__fora && n === CAD_FILE) throw new DOMException('pasta fora do ar', 'NotReadableError'); return o.apply(this, arguments); }; }); }
    const ate = async (X, fn, m) => { for (let i = 0; i < 120; i++) { if (await X.f.evaluate(fn)) return; await X.p.waitForTimeout(150); } throw new Error(m + ' ' + JSON.stringify(await X.f.evaluate(() => [Cad.status, Cad.fila.length, Cad._v?.outrasFilas.length]))); };
    const salvo = X => ate(X, () => Cad.status === 'salvo' && !Cad.fila.length && !Cad.gravando, 'não gravou'), pastas = () => B.f.evaluate(async () => [await __setor(__d1), await __setor(__d2)]);
    await B.f.evaluate(() => __liga(__d2)); await A.f.evaluate(() => { __fora = true; __par('Da aba 1'); }); await ate(A, () => Cad.status === 'pendente' && Cad.fila.length === 1 && !Cad.gravando, 'sem pendente'); const [p1] = await pastas();
    await caso('as duas abertas: cada aba grava só na pasta dela', async () => { await B.f.evaluate(() => { __par('Da aba 2'); }); await salvo(B); await B.f.evaluate(() => Cad.recolher().then(() => Cad.gravar())); assert.deepEqual(await pastas(), [p1, 'Da aba 2']); assert.equal(await A.f.evaluate(() => Cad.fila.length), 1); });
    await caso('a dona fecha e a outra recolhe: não entra na pasta 2, não aparece, e grava na 1 quando ela é ligada, sem pergunta', async () => { await A.p.close(); await B.f.evaluate(async () => { await Cad.recolher(); await Cad.vincular(); await Cad.gravar(); }); await salvo(B); assert.deepEqual(await pastas(), [p1, 'Da aba 2']); assert.deepEqual(await B.f.evaluate(() => [Cad._v.outrasFilas.length, Cad.D.parametros.setor, __perg]), [1, 'Da aba 2', 0]); await B.f.evaluate(() => __liga(__d1)); await salvo(B); assert.deepEqual(await pastas(), ['Da aba 1', 'Da aba 2']); assert.equal(await B.f.evaluate(() => __perg), 0); });
    await caso('sem erros na página', async () => { assert.deepEqual(B.erros, []); });
  }, ['A', 'A']);
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok cad-fila-pasta-abas');
})().catch(e => { console.error('FALHA cad-fila-pasta-abas:', e.message); process.exit(1); });
