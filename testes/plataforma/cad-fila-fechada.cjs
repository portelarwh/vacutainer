// ADM-FILA-FECHADA · duas abas da Administração no mesmo computador. A que fecha com alteração por gravar, muito depois de a outra abrir, tem a fila recolhida pela outra, sem F5.
// Aba aberta, mesmo com o sinal de vida atrasado (segundo plano), nunca perde a fila para a outra. Caminho real: nada aqui chama Cad.recolher() à mão. Dados fictícios.
process.env.FIXTURE_ADM_EDITA = '1';   // CAD-FILA-PERM: a gravação confere o perfil de quem fez; a pessoa do teste edita de verdade os assuntos da Administração
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
(async () => {
  await duas('portal', 'Módulo Administração', async (A, B, C) => {
    for (const X of [A, B, C]) { await X.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fq); await X.f.evaluate(() => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar';
      window.__arq = async () => JSON.parse(await (await (await (await Store.dir.getDirectoryHandle('00. Bases').catch(() => Store.dir)).getFileHandle(CAD_FILE)).getFile()).text());
      window.__par = (k, v) => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { [k]: { antes: Cad.D.parametros[k] ?? null, depois: v } }, motivo: 'teste' });
      const o = Store.writeFile; window.__fora = false; Store.writeFile = async function (d, n) { if (__fora && n === CAD_FILE) throw new DOMException('pasta fora do ar', 'NotReadableError'); return o.apply(this, arguments); }; }); }
    const ate = async (X, fn, m, a) => { for (let i = 0; i < 200; i++) { if (await X.f.evaluate(fn, a)) return; await X.p.waitForTimeout(150); } throw new Error(m + ' ' + JSON.stringify(await X.f.evaluate(() => [Cad.status, Cad.fila.length, Cad.D.parametros.setor]))); };
    const prende = async (X, v) => { await X.f.evaluate(v => { __fora = true; __par('setor', v); }, v); await ate(X, () => Cad.status === 'pendente' && Cad.fila.length === 1 && !Cad.gravando, 'sem pendente'); };
    const setor = X => X.f.evaluate(async () => (await __arq()).parametros.setor);
    await caso('aba viva com o sinal atrasado (segundo plano): a outra não toma a alteração dela', async () => { await prende(A, 'Da aba 1');
      /* sinal de vida velho de 60 s, como o navegador deixa numa aba em segundo plano */
      await A.f.evaluate(() => { const s = localStorage.setItem.bind(localStorage), k = 'vac.aba.portal-cad.' + Cad.fq.aba, v = () => JSON.stringify({ t: Date.now() - 60000, pend: false }); s(k, v()); window.__velho = setInterval(() => s(k, v()), 50); });
      /* passa dos 21 s em que a outra olhava uma única vez */ await B.p.waitForTimeout(24000); assert.deepEqual([await A.f.evaluate(() => Cad.fila.length), await B.f.evaluate(() => Cad.fila.length), await C.f.evaluate(() => Cad.fila.length)], [1, 0, 0]);
      assert.equal(await A.f.evaluate(() => new Promise((ok, no) => { const r = indexedDB.open('vac-fila'); r.onerror = () => no(r.error); r.onsuccess = () => { const q = r.result.transaction('ops').objectStore('ops').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.filter(x => x.pagina === 'portal-cad').map(x => x.aba === Cad.fq.aba).join()); }; }; })), 'true'); assert.notEqual(await setor(B), 'Da aba 1'); });
    await caso('a dona fecha: uma das outras recolhe, a faixa conta, e grava uma vez só', async () => {
      await B.f.evaluate(() => { __fora = true; }); await C.f.evaluate(() => { __fora = true; }); await A.p.close();
      let dona; for (let i = 0; i < 200 && !dona; i++) { for (const X of [B, C]) if (await X.f.evaluate(() => Cad.fila.length === 1 && Cad.status === 'pendente')) dona = X; await B.p.waitForTimeout(150); } assert.ok(dona, 'ninguém recolheu');
      await dona.p.waitForTimeout(1500); assert.equal((await B.f.evaluate(() => Cad.fila.length)) + (await C.f.evaluate(() => Cad.fila.length)), 1, 'as duas recolheram');
      assert.equal(await dona.f.evaluate(() => Cad.D.parametros.setor), 'Da aba 1'); assert.match(await dona.f.evaluate(() => document.querySelector('#stBase').textContent), /1/);
      const n = await B.f.evaluate(async () => (await __arq()).auditoria.length); await B.f.evaluate(() => { __fora = false; Cad.gravar(); }); await C.f.evaluate(() => { __fora = false; Cad.gravar(); });
      await ate(dona, () => Cad.status === 'salvo' && !Cad.fila.length && !Cad.gravando, 'não gravou'); assert.equal(await setor(dona), 'Da aba 1'); assert.equal(await B.f.evaluate(async () => (await __arq()).auditoria.length), n + 1); });
    await caso('recolhe no meio de uma gravação: espera, não perde nem repete', async () => { /* quem recolheu antes pode ter sido a outra: relê o cadastro, senão o valor de partida é velho e o conflito é legítimo */ for (const X of [B, C]) { await X.f.evaluate(() => Cad.ler()); await ate(X, () => Cad.status === 'salvo' && Cad.D.parametros.setor === 'Da aba 1', 'não releu'); } await prende(B, 'Da aba 2');
      await C.f.evaluate(() => { const o = Store.writeFile; window.__solta = null; window.__preso = new Promise(r => { __solta = r; }); Store.writeFile = async function (d, n) { if (n === CAD_FILE) { window.__gravando = 1; await __preso; } return o.apply(this, arguments); }; __par('observacaoFicticia', 'Da aba 3'); });
      await C.f.waitForFunction(() => window.__gravando); await B.p.close(); await C.p.waitForTimeout(3000); assert.equal(await C.f.evaluate(() => Cad.fila.length), 1, 'entrou no meio da gravação'); await C.f.evaluate(() => __solta());
      await ate(C, async () => Cad.status === 'salvo' && !Cad.fila.length && !Cad.gravando && (await __arq()).parametros.setor === 'Da aba 2', 'não gravou a da aba 2');
      const d = await C.f.evaluate(async () => { const a = await __arq(); return [a.parametros.setor, a.parametros.observacaoFicticia, a.auditoria.filter(x => x.motivo === 'teste').length]; }); assert.deepEqual(d, ['Da aba 2', 'Da aba 3', 3]);
      assert.deepEqual(await C.f.evaluate(async () => [(await vacFila.contar())['portal-cad'] || 0, Cad.fq.erro]), [0, '']); });
    await caso('sem erros na página', async () => { assert.deepEqual(C.erros, []); });
  }, ['A', 'A', 'A']);
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok cad-fila-fechada');
})().catch(e => { console.error('FALHA cad-fila-fechada:', e.message); process.exit(1); });
