// Importação guardada da base JSON, devolução do juiz de 25/12/2026.
//   PROD-IMPORTA-ATRASADA: "Gravar agora" com a tela atrasada (outra estação gravou e esta página ainda não releu) lê a pasta no clique, mostra
//     quem gravou, quando e o quê, e pergunta. 1 pergunta e nada entra antes do OK; 2 cancelar: continua guardada; 3 outra gravação com a
//     pergunta aberta: nada entra; 4 confirmar importa e o que a outra gravou fica na cópia e na auditoria; 5 base igual: não pergunta.
//   PROD-IMPORTA-INCERTA: escrita que deu certo com a releitura falhando. 6 diz "foi escrita, mas não confirmada" e pede para reler;
//     7 F5 sem a base na pasta: continua guardada; 8 F5 com outra base importada por cima: continua guardada; 9 F5 com a importação na base:
//     confirmada, a guardada sai e a tela diz; 10 sem F5, a releitura da página confirma; 11 sem espaço no navegador: a faixa também não mente.
// Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + JSON.stringify(info).slice(0, 900)}`); if (!ok) falhas.push(nome); };
(async () => {
  await duas('oee', 'Módulo Produção', async A => {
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
    const cheio = () => A.f.evaluate(() => { const P = IDBObjectStore.prototype, put = window.__put = P.put; P.put = function (v, k) { if (String(k).startsWith('pend:')) throw new DOMException('cheio (teste)', 'QuotaExceededError'); return put.apply(this, arguments); }; });
    const parada = () => A.f.evaluate(() => { Store.checkExternal = async () => null; });   /* a releitura automática não chega nesta janela */
    const falhaEscrita = v => A.f.evaluate(v => { const be = Store.S.backend; if (v) { window.__w = be.writeSeIgual; be.writeSeIgual = async () => { throw new Error('rede fora (teste)'); }; } else be.writeSeIgual = __w; }, v);
    const falhaReler = v => A.f.evaluate(v => { const be = Store.S.backend; if (v) { window.__w = be.writeSeIgual; window.__r = be.read; be.writeSeIgual = async (...a) => { const r = await __w.apply(be, a); be.read = async () => { throw new Error('rede fora (teste)'); }; return r; }; } else { be.writeSeIgual = __w; be.read = __r; } }, v);
    const abreGuardada = async () => { await A.f.evaluate(() => { document.querySelectorAll('.overlay').forEach(e => e.remove()); verGuardadas(); }); await A.f.locator('[data-gv]').first().click({ timeout: 10000 }); };
    const topo = () => A.f.evaluate(() => { const o = [...document.querySelectorAll('.overlay')].pop(); return o ? o.innerText.replace(/\s+/g, ' ') : ''; });
    const gravar = async () => { await avisos(); await A.f.locator('#pApply').click({ timeout: 10000 }); await A.p.waitForTimeout(1500); return topo(); };
    const depoisDoF5 = async () => { await A.p.reload(); await A.p.evaluate(() => { location.hash = '#/oee'; }); A.f = await quadro(A.p, 'Módulo Produção'); };
    await naPasta(); await A.p.waitForTimeout(1500); await util(); await parada();

    /* A */
    await falhaEscrita(true); const a0 = await pelaTela(await arquivo('i1')); await falhaEscrita(false);
    caso(/não foi gravada na pasta/.test(a0) && (await guardadas()).includes('au_i1'), '0 a escrita falhou: guardada', a0);
    await A.f.evaluate(() => __outra('x1'));
    { await abreGuardada(); const q = await gravar(); caso(/Outra/.test(q) && /15\/11\/2026/.test(q) && /mudou/i.test(q) && !(await tem('i1')) && await tem('x1'), '1 tela atrasada: mostra quem gravou e quando, e pergunta', { q, entrou: await tem('i1') });
      const c = A.f.locator('.overlay button', { hasText: 'Cancelar' }).last(); if (await c.count()) await c.click(); await A.p.waitForTimeout(500); const av = await avisos();
      caso(!(await tem('i1')) && (await guardadas()).includes('au_i1') && /continua guardada/.test(av), '2 cancelar: nada entra e continua guardada', { av, g: await guardadas() }); }
    if ((await guardadas()).includes('au_i1')) { await abreGuardada(); const q = await gravar(); await A.f.evaluate(() => __outra('x2')); await avisos(); await A.f.locator('#cOk').click({ timeout: 5000 }).catch(() => {}); await A.p.waitForTimeout(2500); const av = await avisos();
      caso(/Outra/.test(q) && !(await tem('i1')) && await tem('x2') && (await guardadas()).includes('au_i1') && /outra estação/i.test(av), '3 outra gravação com a pergunta aberta: nada entra, continua guardada', { av, g: await guardadas() });
      await abreGuardada(); await gravar(); await A.f.locator('#cOk').click({ timeout: 5000 }).catch(() => {}); await A.p.waitForTimeout(3000); const a2 = await avisos();
      caso(/Base importada/.test(a2) && await tem('i1') && await tem('x1') && await tem('x2') && await copias('au_x2') >= 1 && !(await guardadas()).includes('au_i1'), '4 confirmar: importa, com cópia do que a outra gravou', { a2, c: await copias('au_x2') }); }
    else { caso(false, '3 e 4: a guardada não existe mais', {}); }
    { await falhaEscrita(true); await pelaTela(await arquivo('i5')); await falhaEscrita(false); await abreGuardada(); const q = await gravar(); await A.p.waitForTimeout(2500); const av = await avisos();
      caso(!/mudou/i.test(q) && /Base importada/.test(av) && await tem('i5'), '5 a base não mudou: importa sem perguntar', { q, av }); await limpa(); }

    /* B */
    const verdade = t => /foi escrita/.test(t) && /não (foi )?confirmada/.test(t) && /[Rr]eleia a base/.test(t) && !/não foi gravada|não foi trocada/.test(t);
    { await falhaReler(true); const av = await pelaTela(await arquivo('i6')); caso(verdade(av) && await tem('i6') && (await guardadas()).some(x => x.includes('au_i6')), '6 escrita certa e releitura com falha: a tela diz a verdade', { av, naPasta: await tem('i6'), g: await guardadas() });
      const base = await ler(); await A.f.evaluate(async () => { await (await __dir(1)).removeEntry('oee-vacutainer-base.json'); }); await depoisDoF5(); await A.p.waitForTimeout(6000);
      const g = await A.f.evaluate(async () => (await Store.listaGuardadas()).map(p => p.db.auditLog.map(a => a.id).filter(i => /^au_i/.test(i)).join())); caso(g.some(x => x.includes('au_i6')), '7 F5 sem a base na pasta: continua guardada', g);
      await util(); const por = JSON.parse(JSON.stringify(base)); por.databaseVersion++; por.saveId = 'sv_porcima'; por.auditLog.push({ id: 'au_por', ts: '2026-11-15T13:00:00.000Z', user: 'Outra', action: 'importação', entity: 'base' }); await A.f.evaluate(d => __poe(1, d), por);
      await abre(); const g8 = await guardadas(); caso(g8.some(x => x.includes('au_i6')), '8 F5 com outra base importada por cima: continua guardada', g8);
      await A.f.evaluate(d => __poe(1, d), Object.assign({}, base, { databaseVersion: base.databaseVersion + 5, saveId: 'sv_i6' })); await depoisDoF5(); const diz = await A.f.waitForFunction(() => /importação[^.]*confirmada/i.test(document.body.innerText), null, { timeout: 15000 }).then(() => true, () => false); await naPasta(); await A.p.waitForTimeout(800); await util(); await parada();
      caso(diz && !(await guardadas()).some(x => x.includes('au_i6')), '9 F5 com a importação na base: confirmada, a guardada sai e a tela diz', { diz, g: await guardadas() }); await limpa(); }
    { await abre(); await falhaReler(true); await pelaTela(await arquivo('i10')); const antes = await guardadas(); await falhaReler(false); await avisos(); await A.f.evaluate(() => Store.checkExternal()); await A.p.waitForTimeout(800); const av = await avisos();
      caso(antes.some(x => x.includes('au_i10')) && /confirmada/.test(av) && !(await guardadas()).some(x => x.includes('au_i10')) && await A.f.evaluate(() => Store.S.db.auditLog.some(a => a.id === 'au_i10')), '10 a releitura da página confirma e a guardada sai', { antes, av }); await limpa(); }
    { await cheio(); await falhaReler(true); const av = await pelaTela(await arquivo('i11')), b = await banner(); await falhaReler(false); caso(verdade(av) && !/não foi gravada na pasta/.test(b) && /não (foi )?confirmada/.test(b), '11 sem espaço: o aviso e a faixa dizem a verdade', { av, b });
      await A.f.evaluate(() => Store.checkExternal()); await A.p.waitForTimeout(800); caso(!/importação/i.test(await banner()), '12 sem espaço: confirmada na releitura, a faixa sai', await banner()); await A.f.evaluate(() => { IDBObjectStore.prototype.put = __put; }); }
    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('PROD-IMPORTA-GUARDADA: ok');
})().catch(e => { console.error(e); process.exit(1); });
