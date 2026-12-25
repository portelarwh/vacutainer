// PROD-RESTAURA-VIGIA e PROD-CRIA-JANELA (25/12/2026, devolução do juiz).
//   1 Restaurar confirmado e depois coberto pela base de antes: a faixa diz (página aberta) e 2 também ao reabrir. 3 restauração normal: sem faixa, e os
//     dados enviados às outras páginas (exports) são os da base restaurada, com o cadastro. 4 a auditoria que outra estação gravou depois da última leitura
//     desta página continua na base restaurada.
//   5 criar a base em pasta vazia: outra estação cria a dela logo antes da escrita: a dela fica, e a página abre a dela. 6 sem ninguém no meio: cria.
// Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
const N = 'oee-vacutainer-base.json';
(async () => {
  await duas('oee', 'Módulo Produção', async A => {
    const naPasta = () => A.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta' && Store.S.status !== 'salvando' && Store.S.cadastroEstado === 'ok', null, { timeout: 60000 });
    const util = () => A.f.evaluate(N => {
      window.__raiz = q => navigator.storage.getDirectory().then(o => o.getDirectoryHandle(q, { create: true })); window.__dir = async q => (await __raiz(q)).getDirectoryHandle('00. Bases', { create: true });
      window.__le = async (q = 'Somente-Ficticio') => JSON.parse(await (await (await (await __dir(q)).getFileHandle(N)).getFile()).text());
      window.__poe = async (d, q = 'Somente-Ficticio') => { const w = await (await (await __dir(q)).getFileHandle(N, { create: true })).createWritable(); await w.write(JSON.stringify(d)); await w.close(); };
    }, N);
    const abre = async () => { await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/oee'; }); A.f = await quadro(A.p, 'Módulo Produção'); await naPasta(); await A.p.waitForTimeout(1500); await util(); };
    const faixa = async () => { await A.p.waitForTimeout(900); return A.f.evaluate(() => (document.getElementById('prodPerdidas') || { innerText: '' }).innerText.replace(/\s+/g, ' ')); };
    const restaura = () => A.f.evaluate(async () => { const n = await Store.manualBackup('t'); await Store.restoreBackup(n, 'teste'); return n; });
    await naPasta(); await util();
    { await restaura(); await A.p.waitForTimeout(3000); const f = await faixa(), r = await A.f.evaluate(async () => { const b = await __le(); Engine.bumpConfig(); const x = JSON.parse(JSON.stringify(Exports.build(Store.S.db))); const s = o => JSON.stringify(Object.fromEntries(Object.entries(o || {}).filter(([k]) => !/gerado/i.test(k)))); return { igual: s(b.exports) === s(x), tam: [s(b.exports).length, s(x).length] }; });
      caso(!f && r.igual, '3 restauração normal: sem faixa, exports da base restaurada com o cadastro', { f, r }); }
    { await A.f.evaluate(async () => { const n = await Store.manualBackup('t'); const d = await __le(); d.databaseVersion++; d.saveId = 'sv_o4'; d.auditLog.push({ id: 'au_o4', ts: '2026-11-15T12:00:00.000Z', user: 'Outra', action: 'edição', entity: 'zz' }); await __poe(d); await Store.restoreBackup(n, 'teste'); });
      caso((await A.f.evaluate(() => __le())).auditLog.some(a => a.id === 'au_o4'), '4 a auditoria que outra estação gravou depois da última leitura desta página continua', 0); }
    { await A.f.evaluate(async () => { window.__antes = await __le(); }); await restaura(); await A.f.evaluate(async () => { const v = (await __le()).databaseVersion; await __poe({ ...__antes, databaseVersion: v + 1, saveId: 'sv_c1' }); await Store.checkExternal(); });
      const f = await faixa(); caso(/Restauração de backup/.test(f), '1 restauração confirmada e coberta, página aberta: a faixa diz', f); await abre(); const f2 = await faixa(); caso(/Restauração de backup/.test(f2), '2 e ao reabrir', f2); await A.f.evaluate(() => Store.esquecerPerdidas()); }
    { const r = await A.f.evaluate(async N => { const q = 'Vazia-1', dir = await __dir(q), dele = await __le(); dele.baseId = 'base-dela'; dele.databaseVersion = 7; dele.saveId = 'sv-dela'; dele.auditLog = [{ id: 'au_dela', ts: '2026-11-15T12:00:00.000Z', user: 'Outra', action: 'criação', entity: 'base' }];
        const P = FileSystemFileHandle.prototype, cw = P.createWritable; let uma = true; P.createWritable = async function (...a) { if (uma && this.name === N) { uma = false; const w = await cw.call(this); await w.write(JSON.stringify(dele)); await w.close(); } return cw.apply(this, a); };
        let e = ''; try { await Store.connect(FolderBackend(await __raiz(q)), { criar: true }); } catch (x) { e = x.message; } finally { P.createWritable = cw; } const b = await __le(q); return { e, arq: b.baseId, v: b.databaseVersion, tela: Store.S.db.baseId, modo: Store.S.mode }; }, N);
      caso(r.arq === 'base-dela' && r.v === 7 && r.tela === 'base-dela', '5 a base que outra estação criou logo antes da escrita fica, e a página abre a dela', r); }
    { const r = await A.f.evaluate(async () => { const c = await Store.connect(FolderBackend(await __raiz('Vazia-2')), { criar: true }), b = await __le('Vazia-2'); return { c: c === 'created' || !!(c && c.created), v: b.databaseVersion, tela: Store.S.db.baseId === b.baseId, st: Store.S.status }; }); caso(r.c && r.v === 1 && r.tela, '6 pasta vazia sem ninguém no meio: cria', r); }
    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('PROD-RESTAURA-VIGIA: ok');
})().catch(e => { console.error(e); process.exit(1); });
