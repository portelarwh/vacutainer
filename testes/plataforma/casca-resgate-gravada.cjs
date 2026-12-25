// RESGATE-JA-GRAVADA · a pendência da Produção que ficou no escopo provisório e já entrou na base (mesmos IDs de auditoria, nenhuma restauração depois, registro igual) não aparece no
// aviso de resgate da casca. Qualquer dúvida, aparece. A cópia no navegador não é apagada. Dados fictícios.
const assert = require('assert/strict'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 400).replace(/\s+/g, ' ')); } };
require('./pasta-ficticia.cjs')('oee', 'Módulo Produção', async (f0, p, erros) => {
  const url = p.url().split('#')[0]; let n = 0; await p.goto(url + '?n=' + ++n + '#/inicio');
  const base0 = await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle('oee-vacutainer-base.json')).getFile()).text()); });
  const v = (+base0.databaseVersion || 0) + 1, dia = base0.productionDays.find(d => !d.deleted), linha = (id, x) => ({ id, ts: '2026-11-15T12:00:00.000Z', user: 'Fictícia', action: 'edição', entity: 'dia', entityId: dia.id, field: 'note', before: null, after: 'RESGATE-X', dbVersion: v, ...x });
  const com = (...L) => { const b = structuredClone(base0); b.databaseVersion = v; b.auditLog = (b.auditLog || []).concat(L); b.productionDays.find(d => d.id === dia.id).note = 'RESGATE-X'; return b; };
  const pend = (db, x) => ({ id: 'pend-ficticia', aba: 'a.1', db, baseVersion: v - 1, at: '2026-11-15T12:00:00.000Z', mode: 'pasta', baseId: base0.baseId, ids: ['au-r1'], n: 1, ...x });
  const lista = async (base, pends) => { await p.goto('about:blank'); await p.goto(url + '?n=' + ++n + '#/ajuda-nada'); await p.evaluate(async ([base, pends]) => {
    const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), w = await (await d.getFileHandle('oee-vacutainer-base.json')).createWritable(); await w.write(JSON.stringify(base)); await w.close();
    const nome = 'vac.app.real-inicial.oee-vacutainer-app'; await new Promise((ok, no) => { const r = indexedDB.open(nome); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onerror = () => no(r.error); r.onsuccess = () => { const t = r.result.transaction('kv', 'readwrite'), s = t.objectStore('kv'); s.clear(); pends.forEach((x, i) => s.put(x, 'pend:' + i)); t.oncomplete = () => { r.result.close(); ok(); }; }; }); }, [base, pends]);
    await p.goto('about:blank'); await p.goto(url + '?n=' + ++n + '#/inicio'); await p.locator('.folder-info strong').filter({ hasText: 'Ficticio' }).waitFor({ timeout: 60000 }); await p.waitForTimeout(2500);
    const r = await p.locator('[data-resgate]').evaluateAll(L => L.map(x => x.dataset.resgate)); assert.equal(await p.evaluate(() => new Promise(ok => { const r = indexedDB.open('vac.app.real-inicial.oee-vacutainer-app'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').count(); q.onsuccess = () => { r.result.close(); ok(q.result); }; }; })), pends.length, 'a cópia saiu do navegador'); return r; };
  const A = linha('au-r1'), igual = com(A);
  await caso('já está na base: não aparece', async () => assert.deepEqual(await lista(igual, [pend(igual)]), []));
  await caso('pendência antiga, sem a lista de IDs, já na base: não aparece', async () => assert.deepEqual(await lista(igual, [pend(igual, { ids: undefined })]), []));
  await caso('não está na base: aparece', async () => assert.deepEqual(await lista(base0, [pend(igual)]), ['oee']));
  await caso('uma parte não está na base: aparece', async () => assert.deepEqual(await lista(igual, [pend(com(A, linha('au-r2')))]), ['oee']));
  await caso('a base foi restaurada depois: aparece', async () => { const b = com(A, linha('au-r9', { action: 'restauração de backup', entity: 'base' })); assert.deepEqual(await lista(b, [pend(igual)]), ['oee']); });
  await caso('o registro na base está diferente: aparece', async () => { const b = structuredClone(igual); b.productionDays.find(d => d.id === dia.id).note = 'outro'; assert.deepEqual(await lista(b, [pend(igual)]), ['oee']); });
  await caso('é de outra base: aparece', async () => assert.deepEqual(await lista(igual, [pend(igual, { baseId: 'outra' })]), ['oee']));
  await caso('sem linha de auditoria que prove: aparece', async () => assert.deepEqual(await lista(base0, [pend(base0, { ids: [] })]), ['oee']));
  await caso('duas guardadas, uma já na base: só a outra aparece', async () => assert.equal((await lista(igual, [pend(igual), pend(com(linha('au-r5')), { ids: ['au-r5'] })])).length, 1));
  await caso('sem erros na página', async () => assert.deepEqual(erros, []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok casca-resgate-gravada');
}).catch(e => { console.error('FALHA casca-resgate-gravada:', e.message); process.exit(1); });
