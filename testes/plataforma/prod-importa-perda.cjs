// PROD-IMPORTA-PERDA (25/12/2026): importar a base JSON não tem operação na fila. Escrita recusada porque outra estação gravou + F5: a importação sumia sem
// guardada nem aviso. Confirmada e depois coberta por outra base: sumia sem aviso.
//   1 escrita recusada + F5: fica guardada e é oferecida; a base da outra estação não muda. 2 "Reaplicar" não a dá como já gravada: continua guardada.
//   3 importação normal: grava, sem guardada nem faixa. 4 outra estação grava SOBRE ela: nenhum aviso.
//   5 coberta com a página aberta: a faixa diz. 6 F5 com o aviso pendente e "Entendi". 7 coberta com a página fechada: a faixa diz ao abrir.
//   8 base importada com outro baseId, coberta pela anterior: a faixa também diz.
// Uma estação na pasta fictícia (OPFS); a outra é escrita direta no arquivo. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 700)}`); if (!ok) falhas.push(nome); };
const N = 'oee-vacutainer-base.json';
(async () => {
  await duas('oee', 'Módulo Produção', async A => {
    const naPasta = () => A.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta' && Store.S.status !== 'salvando', null, { timeout: 60000 });
    const abre = async () => { await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/oee'; }); A.f = await quadro(A.p, 'Módulo Produção'); await naPasta(); await A.p.evaluate(async () => { window.fixtureDir = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); }); await A.p.waitForTimeout(1500); };
    const ler = () => A.p.evaluate(async n => JSON.parse(await (await (await fixtureDir.getFileHandle(n)).getFile()).text()), N);
    const poe = d => A.p.evaluate(async ([n, t]) => { const w = await (await fixtureDir.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [N, JSON.stringify(d)]);
    const imp = async (m, troca) => { const d = await ler(); d.auditLog.push({ id: 'au_' + m, ts: '2026-11-15T11:59:00.000Z', user: 'x', action: 'edição', entity: 'zz' }); if (troca) d.baseId = troca; return JSON.stringify(d); };
    const importa = t => A.f.evaluate(async t => { try { await Store.replaceWithImported(t, 'teste'); return 'ok'; } catch (e) { return e.message; } }, t);
    const tem = async m => (await ler()).auditLog.some(a => a.id === 'au_' + m);
    const est = () => A.f.evaluate(async () => ({ n: (await Store.listaGuardadas()).length, imp: (await Store.listaGuardadas()).map(p => p.db.auditLog.map(a => a.id).filter(i => /^au_\d/.test(i)).join()), modal: /Alterações não gravadas encontradas/.test(document.body.innerText), faixa: (document.getElementById('prodPerdidas') || { innerText: '' }).innerText.replace(/\s+/g, ' ') }));
    const limpa = () => A.f.evaluate(async () => { for (const p of await Store.listaGuardadas()) await Store.discardPending(p); await Store.esquecerPerdidas(); });
    const espera = () => A.f.waitForFunction(() => document.getElementById('prodPerdidas'), null, { timeout: 8000 }).catch(() => {});
    await naPasta();
    {
      const t = await imp('1'), base0 = await ler();
      await A.f.evaluate(t => { Store.S.backend.writeSeIgual = () => { window.__rec = 1; return new Promise(() => {}); }; Store.replaceWithImported(t, 'teste').catch(() => {}); }, t); await A.f.waitForFunction(() => window.__rec === 1);
      await poe({ ...base0, databaseVersion: base0.databaseVersion + 1, saveId: 'sv_outra1' }); await abre(); const e = await est();
      caso(e.n === 1 && e.imp[0] === 'au_1' && e.modal && !(await tem('1')), '1 escrita recusada + F5: a importação fica guardada e é oferecida', { e, tem: await tem('1') });
      const p = await A.f.evaluate(async () => { const g = (await Store.listaGuardadas())[0]; if (!g) return null; const x = await Store.planoReaplicar(g); return { nada: x.nada, itens: x.itens.map(i => i.tipo + ' ' + i.onde), n: (await Store.listaGuardadas()).length }; });
      caso(p && !p.nada && p.n === 1 && p.itens.some(x => /fora Importação da base JSON/.test(x)), '2 Reaplicar não dá a importação como já gravada', p);
      await limpa(); await abre();
    }
    { const antes = await ler(), r = await importa(await imp('3')); const e = await est(); caso(r === 'ok' && await tem('3') && e.n === 0 && !e.faixa, '3 importação normal: gravada, sem guardada nem faixa', { r, e });
      const d = await ler(); await poe({ ...d, databaseVersion: d.databaseVersion + 1, saveId: 'sv_sobre', auditLog: d.auditLog.concat({ id: 'au_outra', ts: '2026-11-15T12:00:00.000Z', user: 'B', action: 'edição', entity: 'zz' }) }); await A.f.evaluate(() => Store.checkExternal()); await A.p.waitForTimeout(800);
      const e4 = await est(); caso(!e4.faixa && await tem('3'), '4 outra estação grava sobre ela: nenhum aviso', e4);
      await poe({ ...antes, databaseVersion: d.databaseVersion + 5, saveId: 'sv_cobre' }); await A.f.evaluate(() => Store.checkExternal()); await espera(); const e5 = await est();
      caso(/Importação da base JSON/.test(e5.faixa) && !(await tem('3')), '5 coberta com a página aberta: a faixa diz', e5);
      await abre(); await espera(); const e6 = await est(); await A.f.evaluate(() => { const b = document.querySelector('#prodPerdidas [data-perd-ok]'); if (b) b.click(); }); await A.p.waitForTimeout(500); await abre(); const e6b = await est();
      caso(/Importação da base JSON/.test(e6.faixa) && !e6b.faixa, '6 depois do F5 o aviso continua até "Entendi"', { e6, e6b }); }
    for (const [n, m, troca] of [['7 coberta com a página fechada: a faixa diz ao abrir', '7', ''], ['8 base importada com outro baseId, coberta pela anterior: a faixa diz', '8', 'base_outrazz']]) {
      const antes = await ler(), r = await importa(await imp(m, troca)), ok = await tem(m), v = (await ler()).databaseVersion;
      
      await poe({ ...antes, databaseVersion: v + 1, saveId: 'sv_c' + m }); await abre(); await espera(); const e = await est();
      caso(r === 'ok' && ok && /Importação da base JSON/.test(e.faixa), n, { r, ok, e }); await limpa(); }
    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('PROD-IMPORTA-PERDA: ok');
})().catch(e => { console.error(e); process.exit(1); });
