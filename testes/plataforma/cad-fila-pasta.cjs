// CAD-FILA-PASTA: a alteração pendente do cadastro guarda a pasta de origem. Ligar o módulo a outra pasta não a grava lá nem a mostra; ela volta com a pasta dela.
// Alteração sem origem (guardada por versão anterior) pergunta "Vincular e gravar?"; Cancelar não grava nada, com a faixa que diz a saída. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 900)); } };
(async () => {
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fq && Cad.status === 'salvo');
    await f.evaluate(async () => { Cad.podeEditar = () => true; Cad.podeEditarAssunto = () => true; Cad.nivelAssunto = () => 'editar'; window.__perg = []; window.__resp = true; window.confirm = m => { __perg.push(m); return __resp; };
      const r = await navigator.storage.getDirectory(); window.__d1 = Store.dir.raiz || Store.dir; const o2 = await r.getDirectoryHandle('Outra-Ficticia', { create: true }); await o2.getDirectoryHandle('00. Bases', { create: true }); window.__d2 = o2;
      const arq = async (d, n, c) => (await d.getDirectoryHandle('00. Bases')).getFileHandle(n, c);
      for (const n of [CAD_FILE, 'portal-base.json']) { const w = await (await arq(__d2, n, { create: true })).createWritable(); await w.write(await (await (await arq(__d1, n)).getFile()).text()); await w.close(); }
      window.__setor = async d => JSON.parse(await (await (await arq(d, CAD_FILE)).getFile()).text()).parametros.setor;
      window.__par = v => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { setor: { antes: Cad.D.parametros.setor ?? null, depois: v } }, motivo: 'teste' });
      window.__liga = async d => { await Store.connect(d); await App.onConnect(); };
      const o = Store.writeFile; window.__fora = false; Store.writeFile = async function (d, n) { if (__fora && n === CAD_FILE) throw new DOMException('pasta fora do ar', 'NotReadableError'); return o.apply(this, arguments); }; });
    const ate = async (fn, m) => { for (let i = 0; i < 100; i++) { if (await f.evaluate(fn)) return; await p.waitForTimeout(150); } throw new Error(m + ' ' + JSON.stringify(await f.evaluate(() => [Cad.status, Cad.fila.length, Cad.gravando, Cad.D.parametros.setor]))); };
    const salvo = () => ate(() => Cad.status === 'salvo' && !Cad.fila.length && !Cad.gravando, 'não gravou'), pendente = () => ate(() => Cad.status === 'pendente' && Cad.fila.length > 0 && !Cad.gravando, 'não ficou pendente');
    const est = () => f.evaluate(async () => ({ p1: await __setor(__d1), p2: await __setor(__d2), tela: Cad.D.parametros.setor, fila: Cad.fila.length, perg: __perg.length }));
    const ini = (await est()).p1;
    await caso('pendente da pasta 1, módulo ligado à pasta 2: não grava nem aparece na 2', async () => { await f.evaluate(() => { __fora = true; __par('Só da pasta 1'); }); await pendente(); await f.evaluate(() => { __fora = false; }); await f.evaluate(() => __liga(__d2)); await p.waitForTimeout(3000); const e = await est(); assert.deepEqual(e, { p1: ini, p2: ini, tela: ini, fila: 0, perg: 0 }); });
    await caso('na pasta 2 a alteração nova grava só nela, sem pergunta', async () => { await f.evaluate(() => { __par('Da pasta 2'); }); await salvo(); const e = await est(); assert.deepEqual([e.p1, e.p2, e.perg], [ini, 'Da pasta 2', 0]); });
    await caso('de volta à pasta 1, a pendente dela é gravada, sem pergunta', async () => { await f.evaluate(() => __liga(__d1)); await salvo(); const e = await est(); assert.deepEqual([e.p1, e.p2, e.tela, e.perg], ['Só da pasta 1', 'Da pasta 2', 'Só da pasta 1', 0]); });
    const antiga = v => f.evaluate(async v => { __fora = true; __par(v); await new Promise(r => setTimeout(r, 300)); while (Cad.gravando) await new Promise(r => setTimeout(r, 50)); __fora = false; Cad.fila.forEach(o => { delete o._pasta; delete o._abertura; }); }, v);
    await caso('alteração sem origem, Cancelar: nada grava, a faixa diz a saída e a casca sabe', async () => { await antiga('Antiga'); await f.evaluate(() => { __resp = false; return Cad.gravar(); }); await f.evaluate(() => Cad.gravar()); let e = await est(); assert.deepEqual([e.p1, e.fila, e.perg], ['Só da pasta 1', 1, 1]);
      await f.evaluate(() => { __par('Nova junto'); }); await p.waitForTimeout(1500); e = await est(); assert.deepEqual([e.p1, e.fila, e.perg], ['Só da pasta 1', 2, 1]); const t = await f.evaluate(() => document.querySelector('#vacSemVinculo')?.innerText || ''); assert.match(t, /2 alterações aguardando/); assert.match(t, /Trocar pasta/); assert.equal(await f.evaluate(() => vacPagina.semVinculo()), true); assert.equal(await f.evaluate(() => vacPagina.pendente()), true); });
    await caso('escolher a mesma pasta de novo pergunta outra vez; OK grava as duas na ordem', async () => { await f.evaluate(async () => { __resp = true; const r = await navigator.storage.getDirectory(), c = await r.resolve(__d1); let d = r; for (const n of c) d = await d.getDirectoryHandle(n); await __liga(d); }); await salvo(); const e = await est(); assert.deepEqual([e.p1, e.perg], ['Nova junto', 2]); assert.equal(await f.evaluate(() => !!document.querySelector('#vacSemVinculo')), false); });
    await caso('sem erros na página', async () => { assert.deepEqual(erros, []); });
  });
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok cad-fila-pasta');
})().catch(e => { console.error('FALHA cad-fila-pasta:', e.message); process.exit(1); });
