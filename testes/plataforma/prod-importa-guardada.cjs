// Importação guardada da base JSON, devolução do juiz de 25/12/2026.
//   PROD-IMPORTA-ATRASADA: "Gravar agora" com a tela atrasada (outra estação gravou e esta página ainda não releu) lê a pasta no clique, mostra
//     quem gravou, quando e o quê, e pergunta. 1 pergunta e nada entra antes do OK; 2 cancelar: continua guardada; 3 outra gravação com a
//     pergunta aberta: nada entra; 4 confirmar importa e o que a outra gravou fica na cópia e na auditoria; 5 base igual: não pergunta.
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

    assert.deepEqual(A.erros, [], 'erros de página');
  }, ['A']);
  if (falhas.length) { console.error(falhas.length + ' caso(s) vermelho(s)'); process.exit(1); }
  console.log('PROD-IMPORTA-GUARDADA: ok');
})().catch(e => { console.error(e); process.exit(1); });
