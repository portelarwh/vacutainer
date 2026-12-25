// ORD-AUD-MES e ORD-PASTA-FIXA (25/12/2026, devolução do juiz do ORD-PEND-VELHA). Ordens da Produção.
//   1 jun e jul numa importação só, pendentes; outra estação mudou jun: jul entra com a sua linha de auditoria (Ord.comp em jun) e 2 "Manter a da base" em jun
//     não apaga a linha de jul (Ord.comp em jul). 3 pendência guardada por versão anterior, com uma linha só: idem.
//   4 a escrita não passa: não aparece "a versão dela foi guardada e trocada pela sua" e a pendência não leva a linha de troca; 5 quando troca mesmo, aparece.
//   6 pasta trocada durante a cópia: a cópia e a base não vão para a pasta nova; fica pendente para a de origem. 7 trocada logo depois da escrita: a de origem
//     fica gravada, sem pendência, e a tela é da nova.
// Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
const N = 'ordens-base.json';
(async () => {
  await duas('oee', 'Módulo Produção', async (A, B) => {
    for (const X of [A, B]) { await X.f.waitForFunction(() => Store.S.mode === 'pasta'); await X.f.evaluate(() => { window.__av = []; const t0 = toast; toast = (...a) => { __av.push(String(a[0])); return t0(...a); }; window.__raiz = q => navigator.storage.getDirectory().then(o => o.getDirectoryHandle(q, { create: true })); }); }
    const comp = (marca, h, por) => ({ planta: 'PF01', marca, mb51: { arquivo: marca + '.xlsx', em: `2026-11-15T12:${h}:00.000Z`, por } });
    const ler = () => B.p.evaluate(n => __ler(n), N), marca = async c => ((await ler()).competencias[c] || {}).marca, linhas = async det => (await ler()).auditoria.filter(a => a.det === det).map(a => a.comp).sort().join();
    const relê = X => X.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); });
    const avisos = X => X.f.evaluate(() => __av.splice(0).join(' | '));
    /* importa vários meses de uma vez, como a tela: uma chamada de Ord.aud e Ord.gravar com a lista */
    const grava = (X, L, oc, det, motivo = 'importação', acao = 'MB51 importado (várias competências)') => X.f.evaluate(async ([L, oc, det, motivo, acao]) => { for (const [c, v] of Object.entries(L)) Ord.B.competencias[c] = v; Ord.comp = oc; Ord.aud(acao + ' ' + det, det); try { await Ord.gravar(Object.keys(L), motivo); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [L, oc, det, motivo, acao]);
    const cai = X => X.f.evaluate(N => { const P = FileSystemFileHandle.prototype, cw = window.__cw = window.__cw || P.createWritable; P.createWritable = async function (...a) { if (this.name === N) throw new DOMException('a rede caiu (teste)', 'NetworkError'); return cw.apply(this, a); }; }, N);
    const sara = X => X.f.evaluate(() => { FileSystemFileHandle.prototype.createWritable = __cw; });
    const tenta = (X, f, ...a) => X.f.evaluate(async ([f, a]) => { try { await Ord[f](...a); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [f, a]);
    const duvida = X => X.f.evaluate(() => Ord.duvida.map(x => x.c).join());
    const pendente = async (y, oc, m, ini) => { await relê(A); await cai(A); const r = await grava(A, { [y + '-06']: comp(m + 'jun', '01', 'A'), [y + '-07']: comp(m + 'jul', '01', 'A') }, y + '-' + oc, m); await sara(A); if (ini) await ini(); await relê(B); await grava(B, { [y + '-06']: comp(m + 'B', '02', 'B') }, y + '-06', m + 'B'); await relê(A); return r; };
    await relê(A); await grava(A, { '2019-01': comp('ini', '00', 'A') }, '2019-01', 'ini'); await relê(B); await avisos(A); await avisos(B);

    { const r0 = await pendente('2020', '06', 'zz1'), d = await duvida(A), r = await tenta(A, 'reenviar'), l = await linhas('zz1');
      caso(/^erro/.test(r0) && d === '2020-06' && r === 'ok' && await marca('2020-07') === 'zz1jul' && await marca('2020-06') === 'zz1B' && l === '2020-07', '1 o mês que entra leva a sua linha de auditoria; o que espera, não', { r0, d, r, l, m: await marca('2020-07') });
      await tenta(A, 'duvManterBase', '2020-06'); caso(await linhas('zz1') === '2020-07' && !(await duvida(A)), '1b depois de "Manter a da base", igual', await linhas('zz1')); }
    { await pendente('2021', '06', 'zz2'); const d = await duvida(A); await tenta(A, 'duvManterBase', '2021-06'); const r = await tenta(A, 'reenviar'), l = await linhas('zz2'); caso(d === '2021-06' && r === 'ok' && await marca('2021-07') === 'zz2jul' && l === '2021-07', '2 "Manter a da base" num mês não apaga a linha do outro', { d, r, l }); }
    { await pendente('2022', '06', 'zz3', async () => { await A.f.evaluate(async () => { const m = await Store.IDB.get('ordens.pends'), k = Ord.chavePasta(); m[k].aud = m[k].aud.filter(a => a.comp === '2022-06').slice(0, 1); await Store.IDB.set('ordens.pends', m); Ord.pend = null; Ord.audPend = []; Ord.carregado = false; }); });
      const r = await tenta(A, 'reenviar'), l = await linhas('zz3'); await tenta(A, 'duvManterBase', '2022-06'); caso(r === 'ok' && await marca('2022-07') === 'zz3jul' && l === '2022-07', '3 pendência de versão anterior, com uma linha só: o mês que entra leva a linha', { r, l }); }
    { await relê(A); await relê(B); await grava(B, { '2023-01': comp('zz4B', '03', 'B') }, '2023-01', 'zz4B'); await avisos(A);
      await A.f.evaluate(() => { const b = Store.S.backend; window.__w = b.writeSiblingSeLido; b.writeSiblingSeLido = async () => 'mudou'; });
      const r = await grava(A, { '2023-01': comp('zz4A', '04', 'A') }, '2023-01', 'zz4A'), av = await avisos(A), p = await A.f.evaluate(async () => JSON.stringify(((await Store.IDB.get('ordens.pends'))[Ord.chavePasta()] || {}).aud) + JSON.stringify(Ord.audPend)); await A.f.evaluate(() => { Store.S.backend.writeSiblingSeLido = __w; });
      caso(/^erro/.test(r) && !/trocada pela sua/.test(av) && !/trocada/.test(p) && await marca('2023-01') === 'zz4B', '4 nada foi trocado: não diz que trocou, nem deixa a linha de troca', { r, av, p });
      const r2 = await grava(A, { '2023-01': comp('zz4A2', '05', 'A') }, '2023-01', 'zz4A2'), av2 = await avisos(A), b = await ler(); caso(r2 === 'ok' && /foi guardada em .* e trocada pela sua/.test(av2) && await marca('2023-01') === 'zz4A2' && b.auditoria.filter(a => a.comp === '2023-01' && /^Versão de outra estação trocada/.test(a.acao)).length === 1, '5 quando troca, diz uma vez e a linha entra', { r2, av2 }); }
    { await A.f.evaluate(async () => { const o = await __raiz('Somente-Ficticio'), p = await __raiz('Somente-Ficticio-p2'), a = await o.getDirectoryHandle('00. Bases'), b = await p.getDirectoryHandle('00. Bases', { create: true }); for (const n of ['vacutainer-cadastros.json', 'oee-vacutainer-base.json']) { let t = await (await (await a.getFileHandle(n)).getFile()).text(); if (n[0] === 'o') { const d = JSON.parse(t); d.baseId = 'base-p2'; d.saveId = 'sv-p2'; t = JSON.stringify(d); } const w = await (await b.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } });
      const nova = () => A.f.evaluate(async N => { const p = await __raiz('Somente-Ficticio-p2'); let base = '', copia = 0; try { base = await (await (await (await p.getDirectoryHandle('00. Bases')).getFileHandle(N)).getFile()).text(); } catch (e) { } try { for await (const [, h] of (await (await p.getDirectoryHandle('00. Backups')).getDirectoryHandle('Ordens')).entries()) if (h.kind === 'file' && /json$/.test(h.name)) copia++; } catch (e) { } return { base: base.length, copia, tela: Store.S.db.baseId }; }, N);
      const volta = () => A.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(e => e.remove()); await connectFolder(await __raiz('Somente-Ficticio'), false); Ord.carregado = false; await Ord.carregar(true); return Ord.pend ? Ord.pend.comps.join() : ''; });
      await relê(A); await A.f.evaluate(() => { const b = Store.S.backend, l = b.readSiblingStrict; let n = 0; b.readSiblingStrict = async (...a) => { const r = await l.apply(b, a); if (++n === 1) { b.readSiblingStrict = l; await connectFolder(await __raiz('Somente-Ficticio-p2'), false); } return r; }; });
      const r = await grava(A, { '2019-01': comp('zz6', '06', 'A') }, '2019-01', 'zz6', 'substituição'), n = await nova(), p = await volta(); caso(/pasta mudou/.test(r) && !n.base && !n.copia && n.tela === 'base-p2' && p === '2019-01' && await marca('2019-01') === 'ini', '6 pasta trocada durante a leitura e a cópia: nada na pasta nova, pendente para a de origem', { r, n, p, m: await marca('2019-01') });
      await tenta(A, 'reenviar');
      await A.f.evaluate(() => { const b = Store.S.backend, w = b.writeSiblingSeLido; b.writeSiblingSeLido = async (...a) => { b.writeSiblingSeLido = w; const r = await w.apply(b, a); await connectFolder(await __raiz('Somente-Ficticio-p2'), false); return r; }; });
      const r7 = await grava(A, { '2019-02': comp('zz7', '07', 'A') }, '2019-02', 'zz7'), n7 = await nova(), tela = await A.f.evaluate(async () => { await Ord.carregar(); return Object.keys(Ord.B.competencias).length + '|' + (Ord.pend ? 1 : 0); }), p7 = await volta(); caso(r7 === 'ok' && !n7.base && tela === '0|0' && !p7 && await marca('2019-02') === 'zz7', '7 trocada logo depois da escrita: gravada na de origem, sem pendência, e a tela é da nova', { r7, n7, tela, p7 }); }
    for (const X of [A, B]) assert.deepEqual(X.erros, [], 'erros de página em ' + X.nome);
  }, ['A', 'B']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('ORD-AUD-MES: ok');
})().catch(e => { console.error(e); process.exit(1); });
