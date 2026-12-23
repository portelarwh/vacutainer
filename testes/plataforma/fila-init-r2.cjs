// FILA-INIT r2 (juiz da coordenação no #401, 23/12/2026), em Iniciativas, Equipamentos, Paradas e Linha 360°:
// 1. alteração guardada de uma aba fechada + permissão da pasta por confirmar + gravar algo enquanto a fila é lida: o espelho da nova apagava
//    a guardada do IndexedDB, e um F5 a perdia sem aviso;
// 2. a fila voltava fora da ordem (a nova vinha da reserva antes das guardadas) e o valor antigo vencia;
// 3. a alteração feita na abertura, antes de a pasta ser identificada, perguntava "Vincular e gravar?"; Cancelar perguntava de novo a cada gravação.
// r3: depois de Cancelar, escolher a mesma pasta falhava e nada gravava até o F5; handle cru × objeto de vacRaiz fazia perguntar; edição durante a comparação saía da fila.
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MOD = [['inic', 'Módulo Iniciativas / Ações'], ['equip', 'Módulo Equipamentos'], ['paradas', 'Módulo Paradas'], ['linha', 'Módulo Linha 360°']];
const so = process.argv[2];
const poeOrfa = (f, m, qid, seq, pasta) => f.evaluate(async ([m, qid, seq, pasta]) => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').put({ k: m + '|' + qid, pagina: m, qid, aba: 'aba-fechada', seq, op: { k: '__orfa_teste', qid, id: qid, _seq: seq, _pasta: pasta === null ? (Store.origem || '') : pasta } }); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); }, [m, qid, seq, pasta]);
const naFilaDuravel = (f, m) => f.evaluate(async m => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const L = await new Promise((ok, no) => { const r = d.transaction('ops').objectStore('ops').getAll(IDBKeyRange.bound(m + '|', m + '|\uffff')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); d.close(); return L.map(x => x.qid); }, m);
// limpa a fila deste navegador entre os casos (cada caso começa sem alteração pendente)
const limpa = (f, m) => f.evaluate(async m => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').delete(IDBKeyRange.bound(m + '|', m + '|\uffff')); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close();
  for (const k of Object.keys(localStorage)) if (k.startsWith('vac.reserva.' + m + '|')) localStorage.removeItem(k); Store.queue = []; clearTimeout(Store.t); }, m);
// recarrega e grava logo no início da leitura da fila (a leitura espera ~0,4 s por causa da alteração da aba fechada)
const quadro = {};
const recarregaEGrava = async (p, tit, antes = '') => {
  await p.reload(); const h = await p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); const f = await h.contentFrame();
  await f.waitForFunction(() => typeof Store !== 'undefined' && Store.fila && Store.fila.aba, null, { timeout: 60000, polling: 5 });
  const qid = await f.evaluate(antes => { window.__nconf = 0; window.confirm = () => { window.__nconf++; return !window.__cancela; }; if (antes) eval(antes); Store.commit({ k: '__durante_teste' }, { silencio: true }); return Store.queue.at(-1).qid; }, antes);
  await f.waitForFunction(() => window.vacPagina?.pronto() && !Store.saving, null, { timeout: 60000 }); await p.waitForTimeout(1500); quadro.atual = f; return { f, qid };
};
(async () => {
  const falhas = [];
  for (const [mod, tit] of MOD) {
    if (so && so !== mod) continue;
    await duas(mod, tit, async (A) => {
      const { p } = A; A.cur = A.f; const caso = async (nome, fn) => { try { await fn(); console.log('ok ' + mod + ': ' + nome); } catch (e) { falhas.push(mod + ': ' + nome + ': ' + e.message.slice(0, 400)); } };
      await A.f.waitForFunction(() => typeof Store !== 'undefined' && Store.fila && Store.dir && Store.origem, null, { timeout: 60000 });
      await caso('permissão por confirmar: a alteração guardada da aba fechada continua na fila durável depois de gravar durante a leitura', async () => {
        await poeOrfa(A.f, mod, 'qorfa-r2a', 1, null);
        // e uma reserva (localStorage) de outra aba fechada, feita depois da alteração guardada: a reserva é lida antes e vinha primeiro
        await A.f.evaluate(m => localStorage.setItem('vac.reserva.' + m + '|qres-r2a', JSON.stringify({ pagina: m, aba: 'aba-fechada-2', op: { k: '__reserva_nova', qid: 'qres-r2a', id: 'qres-r2a', _seq: 2, _pasta: Store.origem } })), mod);
        await p.addInitScript(() => { const q = FileSystemHandle.prototype.queryPermission; FileSystemHandle.prototype.queryPermission = async function (...a) { return window.__permOk ? q.apply(this, a) : 'prompt'; }; });
        const { f, qid } = await recarregaEGrava(p, tit);
        assert.equal(await f.evaluate(() => Store.perm), false, 'a permissão não ficou por confirmar');
        const ordem = await f.evaluate(() => Store.queue.map(o => o.k)), L = await naFilaDuravel(f, mod);
        assert.deepEqual(ordem, ['__orfa_teste', '__reserva_nova', '__durante_teste'], 'fila fora da ordem em que as alterações foram feitas');
        assert.ok(L.includes('qorfa-r2a'), 'a alteração guardada saiu da fila durável (um F5 a perderia): ' + JSON.stringify(L));
        assert.ok(L.includes(qid), 'a alteração feita durante a leitura não está na fila durável');
        await limpa(f, mod);
      });
      await caso('alteração feita na abertura vai para a pasta sem perguntar "Vincular e gravar?"', async () => {
        await p.addInitScript(() => { window.__permOk = true; });
        const { f, qid } = await recarregaEGrava(p, tit);
        assert.equal(await f.evaluate(() => window.__nconf), 0, 'perguntou "Vincular e gravar?"');
        assert.equal(await f.evaluate(id => Store.queue.some(o => o.qid === id), qid), false, 'a alteração feita na abertura não foi gravada');
        await limpa(f, mod);
      });
      await caso('Cancelar em "Vincular e gravar?" não pergunta de novo a cada gravação; nada é descartado', async () => {
        await poeOrfa(quadro.atual || A.f, mod, 'qorfa-r2c', Date.now() * 1000, '');
        const { f } = await recarregaEGrava(p, tit, 'window.__cancela = true');
        assert.equal(await f.evaluate(() => window.__nconf), 1, 'não perguntou uma vez');
        for (let i = 0; i < 2; i++) { await f.evaluate(() => Store.save()); await f.waitForFunction(() => !Store.saving, null, { timeout: 20000 }); }
        assert.equal(await f.evaluate(() => window.__nconf), 1, 'perguntou de novo depois de Cancelar');
        assert.ok(await f.evaluate(() => Store.queue.concat(Store.outrasFilas || []).some(o => o.qid === 'qorfa-r2c')), 'a alteração sem origem saiu da fila');
      });
      // FILA-INIT r3 (juiz da coordenação, 23/12/2026)
      await caso('depois de Cancelar, escolher a mesma pasta lê a base e grava o resto; a sem origem continua guardada', async () => {
        const f = quadro.atual;
        const r = await f.evaluate(async () => { let erro = ''; try { await Store.usar(Store.dir.raiz || Store.dir); } catch (e) { erro = e.message; } return { erro, readErr: Store.readErr || '', nconf: window.__nconf }; });
        assert.equal(r.erro, '', 'escolher a pasta falhou: ' + r.erro);
        assert.equal(r.readErr, '', 'a base não foi lida');
        assert.equal(r.nconf, 2, 'escolher a pasta de novo é ação da pessoa: devia perguntar outra vez');
        const qid = await f.evaluate(() => { clearTimeout(Store.t); Store.commit({ k: '__depois_teste' }, { silencio: true }); return Store.queue.at(-1).qid; });
        await f.evaluate(() => Store.save()); await f.waitForFunction(() => !Store.saving, null, { timeout: 20000 });
        assert.equal(await f.evaluate(id => Store.queue.some(o => o.qid === id), qid), false, 'a alteração nova não foi gravada');
        assert.equal(await f.evaluate(() => window.__nconf), 2, 'perguntou de novo ao gravar');
        assert.ok(await f.evaluate(() => Store.queue.concat(Store.outrasFilas || []).some(o => o.qid === 'qorfa-r2c')), 'a alteração sem origem saiu da fila');
        assert.ok((await naFilaDuravel(f, mod)).includes('qorfa-r2c'), 'a alteração sem origem saiu da fila durável');
        await limpa(f, mod); await f.evaluate(() => { Store.outrasFilas = []; });
      });
      await caso('handle cru × objeto da pasta: a alteração da abertura não pergunta; edição durante a comparação não sai da fila', async () => {
        const f = quadro.atual;
        const r = await f.evaluate(async () => {
          window.__nconf = 0; window.__cancela = false;
          const cru = Store.dir.raiz || Store.dir, emb = vacRaiz(cru), op = (k, x) => Object.assign({ k, qid: k, id: k, _seq: Date.now() * 1000 }, x || {});
          // a casca passa o handle cru; a abertura guardou o objeto de vacRaiz
          const s1 = { queue: [op('__ab1', { _pasta: '', _abertura: vacAbertura })], outrasFilas: [], _pastaAbertura: emb, origem: Store.origem };
          let e1 = ''; try { await vacVincularFila(s1, cru); } catch (e) { e1 = e.message; }
          // uma edição entra na fila enquanto a pasta é comparada
          // outro handle da mesma pasta (objeto diferente), como o que a abertura guarda
          const raizO = await navigator.storage.getDirectory(); let outro = raizO; for (const n of await raizO.resolve(cru)) outro = await outro.getDirectoryHandle(n);
          const s2 = { queue: [op('__ab2', { _pasta: '', _abertura: vacAbertura })], outrasFilas: [], _pastaAbertura: outro, origem: Store.origem };
          const ise = FileSystemHandle.prototype.isSameEntry; FileSystemHandle.prototype.isSameEntry = async function (h) { s2.queue.push(op('__meio', { _pasta: Store.origem })); await new Promise(r => setTimeout(r, 50)); return ise.call(this, h); };
          let e2 = ''; try { await vacVincularFila(s2, emb); } catch (e) { e2 = e.message; } finally { FileSystemHandle.prototype.isSameEntry = ise; }
          return { e1, e2, nconf: window.__nconf, p1: s1.queue.map(o => o.k + ':' + !!o._pasta), q2: s2.queue.map(o => o.k) };
        });
        assert.equal(r.nconf, 0, 'perguntou "Vincular e gravar?": ' + JSON.stringify(r));
        assert.deepEqual(r.p1, ['__ab1:true'], 'a alteração da abertura não foi vinculada: ' + JSON.stringify(r));
        assert.deepEqual(r.q2, ['__ab2', '__meio'], 'a edição feita durante a comparação saiu da fila: ' + JSON.stringify(r));
      });
      assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  if (falhas.length) { console.error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('ok fila-init-r2');
})().catch(e => { console.error(e); process.exit(1); });
