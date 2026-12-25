// PROD-IMPORTA-DIRETO (25/12/2026, devolução do juiz do PROD-IMPORTA-PERDA): a importação da base JSON é gravada direto na pasta em que começou.
//   1 pasta trocada durante a cópia de segurança: nada vai para a pasta nova nem para a de origem; a importação fica guardada para a origem.
//   2 de volta à origem, "Gravar agora" importa com cópia, e 3 a importação assim recuperada, se coberta depois, aparece na faixa.
//   4 outra estação grava a cada tentativa: a tela não diz "Base importada.", diz que está guardada e por quê, e nada do que a outra gravou sai.
//   5 idem com o navegador sem espaço: a faixa oferece Baixar (o arquivo traz a importação) e ninguém diz "guardada"; 6 "Tentar gravar de novo" grava e a faixa sai.
//   7 outra estação grava entre a cópia e a escrita: o registro dela está numa cópia de 00. Backups/OEE e na auditoria da base nova.
// Dados fictícios.
const assert = require('assert/strict'), fs = require('fs'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
(async () => {
  await duas('oee', 'Módulo Produção', async A => {
    const baixou = []; A.p.on('download', async d => { const f = await d.path().catch(() => null); baixou.push({ n: d.suggestedFilename(), t: f ? fs.readFileSync(f, 'utf8') : '' }); });
    const util = () => A.f.evaluate(() => {
      window.__av = []; if (!window.__t0) { window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; }
      window.__raiz = async q => (await navigator.storage.getDirectory()).getDirectoryHandle(q === 1 ? 'Somente-Ficticio' : 'Somente-Ficticio-p2', { create: true });
      window.__dir = async q => (await __raiz(q)).getDirectoryHandle('00. Bases', { create: true });
      window.__le = async q => JSON.parse(await (await (await (await __dir(q)).getFileHandle('oee-vacutainer-base.json')).getFile()).text());
      window.__poe = async (q, d) => { const w = await (await (await __dir(q)).getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(JSON.stringify(d)); await w.close(); };
      window.__outra = async m => { const d = await __le(1); d.databaseVersion++; d.saveId = 'sv_' + m; d.lastModifiedBy = 'Outra'; d.auditLog.push({ id: 'au_' + m, ts: '2026-11-15T12:00:00.000Z', user: 'Outra', action: 'edição', entity: 'zz' }); await __poe(1, d); };
    });
    const naPasta = () => A.f.waitForFunction(() => window.vacPagina?.pronto() && Store.S.mode === 'pasta' && Store.S.status !== 'salvando', null, { timeout: 60000 });
    const abre = async () => { await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/oee'; }); A.f = await quadro(A.p, 'Módulo Produção'); await naPasta(); await A.p.waitForTimeout(1500); await util(); };
    const ler = q => A.f.evaluate(q => __le(q), q || 1), tem = async (m, q) => (await ler(q)).auditLog.some(a => a.id === 'au_' + m);
    const arquivo = async m => { const d = await ler(); d.auditLog.push({ id: 'au_' + m, ts: '2026-11-15T11:59:00.000Z', user: 'x', action: 'edição', entity: 'zz' }); return JSON.stringify(d); };
    const guardadas = () => A.f.evaluate(async () => (await Store.listaGuardadas()).map(p => p.db.auditLog.map(a => a.id).filter(i => /^au_i/.test(i)).join()));
    const limpa = () => A.f.evaluate(async () => { for (const p of await Store.listaGuardadas()) await Store.discardPending(p); await Store.esquecerPerdidas(); document.querySelectorAll('.overlay').forEach(e => e.remove()); });
    const avisos = () => A.f.evaluate(() => __av.splice(0).join(' | ')), banner = () => A.f.evaluate(() => document.getElementById('banner').innerText.replace(/\s+/g, ' '));
    const copias = m => A.f.evaluate(async m => { const b = await (await (await __raiz(1)).getDirectoryHandle('00. Backups')).getDirectoryHandle('OEE'); let n = 0; for await (const [, h] of b.entries()) if (h.kind === 'file' && (await (await h.getFile()).text()).includes(m)) n++; return n; }, m);
    /* importa pela tela: botão, arquivo, motivo e confirmar */
    const pelaTela = async t => {
      await A.f.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.remove()); App.cfgSec = 'base'; go('config'); }); await A.f.locator('#bImport').waitFor({ timeout: 15000 });
      const [fc] = await Promise.all([A.p.waitForEvent('filechooser', { timeout: 15000 }), A.f.locator('#bImport').click()]); await fc.setFiles({ name: 'imp.json', mimeType: 'application/json', buffer: Buffer.from(t) });
      const m = A.f.locator('.overlay .modal').last(); await m.waitFor({ timeout: 15000 }).catch(() => {}); if (!(await m.count())) return "a janela de importar não abriu"; await m.locator('select').first().selectOption({ index: 1 }).catch(() => {}); const ta = m.locator('textarea, input[type=text]'); if (await ta.count()) await ta.first().fill('teste').catch(() => {});
      await m.locator('footer .btn.primary, footer .btn.danger').last().click(); await A.f.waitForFunction(() => __av.length > 0, null, { timeout: 60000 }); await A.p.waitForTimeout(700); return avisos(); };
    /* outra estação grava logo antes de cada escrita da base por esta página */
    const semprePorCima = () => A.f.evaluate(() => { const be = Store.S.backend, w = be.writeSeIgual.bind(be); window.__n = 0; window.__wOrig = w; be.writeSeIgual = async (...a) => { await __outra('b' + (++__n)); return w(...a); }; });
    const cheio = () => A.f.evaluate(() => { const P = IDBObjectStore.prototype, put = window.__put = P.put; P.put = function (v, k) { if (String(k).startsWith('pend:')) throw new DOMException('cheio (teste)', 'QuotaExceededError'); return put.apply(this, arguments); }; });
    await naPasta(); await util();
    await A.f.evaluate(async () => { const d = await __le(1); d.baseId = 'base-p2'; d.saveId = 'sv-p2'; await __poe(2, d); const c = await (await (await __dir(1)).getFileHandle('vacutainer-cadastros.json')).getFile(), w = await (await (await __dir(2)).getFileHandle('vacutainer-cadastros.json', { create: true })).createWritable(); await w.write(await c.text()); await w.close(); });

    { const r = await A.f.evaluate(async t => { const be = Store.S.backend, b = be.backup; be.backup = async (...a) => { be.backup = b; const r = await b.apply(be, a); await connectFolder(await __raiz(2), false); return r; };
        let e = 'ok'; try { await Store.replaceWithImported(t, 'teste'); } catch (x) { e = x.message; } await new Promise(r => setTimeout(r, 2000)); return { e, pasta: Store.S.backend.dir.name, baseId: Store.S.db.baseId, tela: Store.S.db.auditLog.some(a => a.id === 'au_i1'), dirty: Store.S.dirty }; }, await arquivo('i1'));
      const g = await guardadas(); caso(r.e !== 'ok' && /mudou/.test(r.e) && /guardada/.test(r.e) && !r.tela && !r.dirty && r.baseId === 'base-p2' && !(await tem('i1', 2)) && !(await tem('i1', 1)) && g.includes('au_i1'), '1 pasta trocada durante a cópia: nada na pasta nova, guardada para a de origem', { r, g, p2: await tem('i1', 2), p1: await tem('i1', 1) }); }
    { await A.f.evaluate(() => document.querySelectorAll('.overlay').forEach(e => e.remove())); await A.f.evaluate(async () => { await connectFolder(await __raiz(1), false); }); await A.p.waitForTimeout(800); const b = A.f.locator('#pApply'), ha = await b.count(); await avisos(); if (ha) { await b.click(); await A.p.waitForTimeout(3000); }
      const av = await avisos(), d = await ler(); caso(ha && /Base importada/.test(av) && await tem('i1') && !(await guardadas()).includes('au_i1') && d.auditLog.at(-1).action === 'importação', '2 de volta à origem: "Gravar agora" importa', { ha, av, ult: d.auditLog.at(-1) });
      await A.f.evaluate(async () => { const d = await __le(1); d.auditLog = d.auditLog.filter(a => a.id !== 'au_i1' && a.action !== 'importação'); d.databaseVersion++; d.saveId = 'sv_cobre'; await __poe(1, d); await Store.checkExternal(); }); await A.p.waitForTimeout(800);
      const fx = await A.f.evaluate(() => (document.getElementById('prodPerdidas') || { innerText: '' }).innerText); caso(/Importação da base JSON/.test(fx), '3 a importação recuperada também é vigiada: coberta, a faixa diz', fx); await limpa(); }
    { await semprePorCima(); const av = await pelaTela(await arquivo('i4')), g = await guardadas(), d = await ler(), n = await A.f.evaluate(() => { Store.S.backend.writeSeIgual = __wOrig; return __n; });
      const todos = [...Array(n)].every((_, i) => d.auditLog.some(a => a.id === 'au_b' + (i + 1))); caso(n > 0 && !/Base importada\./.test(av) && /outra estação/i.test(av) && /guardada neste navegador/.test(av) && g.includes('au_i4') && !(await tem('i4')) && todos, '4 outra estação grava a cada tentativa: diz que está guardada e por quê', { av, g, n, todos });
      await abre(); caso((await guardadas()).includes('au_i4'), '4b depois do F5 continua guardada', await guardadas()); await limpa(); }
    { await cheio(); await semprePorCima(); baixou.length = 0; const av = await pelaTela(await arquivo('i5')), b = await banner(), bt = A.f.locator('#banner button', { hasText: 'Baixar' }), nb = await bt.count(); if (nb) { await bt.first().click(); await A.p.waitForTimeout(800); }
      caso(!/Base importada\./.test(av) && /NÃO ficou guardada/.test(av) && !/continuam guardadas|está guardada|ficam guardadas/.test(av + b) && nb && baixou.some(x => x.t.includes('au_i5')), '5 sem espaço e recusada: a faixa oferece Baixar com a importação, sem dizer que está guardada', { av, b, nb, bx: baixou.map(x => x.n) });
      await A.f.evaluate(() => { Store.S.backend.writeSeIgual = __wOrig; __av.length = 0; }); const dn = A.f.locator('[data-act=impDeNovo]'), h = await dn.count(); if (h) { await dn.click(); await A.f.locator('.overlay #cOk').click({ timeout: 10000 }); /* a outra gravou depois da última tentativa: a tela pergunta (PROD-IMPORTA-ATRASADA) */ await A.p.waitForTimeout(3000); } const av2 = await avisos(), b2 = await banner();
      caso(h && /Base importada/.test(av2) && await tem('i5') && !/importação/.test(b2), '6 "Tentar gravar de novo": grava e a faixa sai', { h, av2, b2 }); await A.f.evaluate(() => { IDBObjectStore.prototype.put = __put; }); await limpa(); }
    { const t = await arquivo('i7'); await A.f.evaluate(() => { const be = Store.S.backend, b = be.backup; be.backup = async (...a) => { be.backup = b; const r = await b.apply(be, a); await __outra('meio'); return r; }; }); const av = await pelaTela(t);
      caso(/Base importada\./.test(av) && await tem('i7') && await copias('au_meio') >= 1 && await tem('meio'), '7 outra estação grava durante a cópia: o registro dela está numa cópia', { av, c: await copias('au_meio'), aud: await tem('meio') }); }
    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('PROD-IMPORTA-DIRETO: ok');
})().catch(e => { console.error(e); process.exit(1); });
