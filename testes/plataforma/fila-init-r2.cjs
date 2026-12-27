// FILA-INIT r2 (juiz da coordenação no #401, 23/12/2026), em Iniciativas, Equipamentos, Paradas e Linha 360°:
// 1. alteração guardada de uma aba fechada + permissão da pasta por confirmar + gravar algo enquanto a fila é lida: o espelho da nova apagava
//    a guardada do IndexedDB, e um F5 a perdia sem aviso;
// 2. a fila voltava fora da ordem (a nova vinha da reserva antes das guardadas) e o valor antigo vencia;
// 3. a alteração feita na abertura, antes de a pasta ser identificada, perguntava "Vincular e gravar?"; Cancelar perguntava de novo a cada gravação.
// r3: handle cru × objeto de vacRaiz fazia perguntar; edição durante a comparação saía da fila.
// r4: depois de Cancelar, nada grava até a pessoa decidir; aviso e contagem ficam; ao confirmar, as duas do mesmo campo gravam e vale a mais nova.
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MOD = [['inic', 'Módulo Iniciativas / Ações'], ['equip', 'Módulo Equipamentos'], ['paradas', 'Módulo Paradas'], ['linha', 'Módulo Linha 360°']];
const so = process.argv[2];
// a mesma coisa, com dois valores, em cada módulo: ini(t) monta a alteração; vale(base) confere que ficou a NOVO
const OP = {
  paradas: { arq: 'paradas-base.json', ini: t => ({ k: 'cfg', key: 'zzMesmoCampo', v: t }), tem: (b, t) => (b.config || {}).zzMesmoCampo === t, vale: b => (b.config || {}).zzMesmoCampo === 'NOVO', mostra: b => JSON.stringify((b.config || {}).zzMesmoCampo) },
  equip: { arq: 'equipamentos-base.json', ini: t => ({ k: 'os', it: { ...Store.data.os[0], id: 'OS-MESMO-' + t } }), tem: (b, t) => b.os.some(o => o.id === 'OS-MESMO-' + t), vale: b => b.os.some(o => o.id === 'OS-MESMO-VELHO') && b.os.some(o => o.id === 'OS-MESMO-NOVO'), mostra: b => JSON.stringify(b.os.filter(o => /^OS-MESMO/.test(o.id)).map(o => o.id)) },
  inic: { arq: 'iniciativas-base.json', ini: t => ({ k: 'nova', a: { ...Store.data.acoes[0], id: 'AC-MESMO-' + t, titulo: 'Valor ' + t } }), tem: (b, t) => b.acoes.some(a => a.id === 'AC-MESMO-' + t), vale: b => b.acoes.some(a => a.id === 'AC-MESMO-VELHO') && b.acoes.some(a => a.id === 'AC-MESMO-NOVO'), mostra: b => JSON.stringify(b.acoes.filter(a => /^AC-MESMO/.test(a.id)).map(a => a.id)) },
  linha: { arq: 'linha360-base.json', ini: t => ({ k: 'chk', it: { id: 'CK-MESMO-CAMPO', titulo: 'Valor ' + t, ponto: null, posto: null, frequencia: 'turno', ativo: true } }), tem: (b, t) => JSON.stringify(b).includes('"Valor ' + t + '"'), vale: b => JSON.stringify(b).includes('"Valor NOVO"') && !JSON.stringify(b).includes('"Valor VELHO"'), mostra: b => (JSON.stringify(b).match(/"Valor (VELHO|NOVO)"/g) || []).join(',') },
};
const poeOrfa = (f, m, qid, seq, pasta) => f.evaluate(async ([m, qid, seq, pasta]) => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').put({ k: m + '|' + qid, pagina: m, qid, aba: 'aba-fechada', seq, op: { k: '__orfa_teste', qid, id: qid, _seq: seq, _pasta: pasta === null ? (Store.origem || '') : pasta } }); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); }, [m, qid, seq, pasta]);
const naFilaDuravel = (f, m) => f.evaluate(async m => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const L = await new Promise((ok, no) => { const r = d.transaction('ops').objectStore('ops').getAll(IDBKeyRange.bound(m + '|', m + '|\uffff')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); d.close(); return L.map(x => x.qid); }, m);
// limpa a fila deste navegador entre os casos (cada caso começa sem alteração pendente)
const limpa = (f, m) => f.evaluate(async m => { const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').delete(IDBKeyRange.bound(m + '|', m + '|\uffff')); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close();
  for (const k of Object.keys(localStorage)) if (k.startsWith('vac.reserva.' + m + '|')) localStorage.removeItem(k); Store.queue = []; clearTimeout(Store.t); }, m);
// recarrega e grava logo no início da leitura da fila (a leitura espera ~0,4 s por causa da alteração da aba fechada)
// lê a base direto da pasta fictícia (o __ler do duas-estacoes some com o recarregar)
const lerArq = (p, n) => p.evaluate(async n => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); d = await d.getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle(n)).getFile()).text()); }, n);
const quadro = {};
const recarregaEGrava = async (p, tit, antes = '') => {
  /* a resposta à pergunta é posta antes de o módulo abrir: trocada depois, com a máquina lenta a pergunta já tinha saído (aceita pelo navegador do teste) e o caso falhava */
  if (!p.__resp) { p.__resp = true; await p.addInitScript(() => { window.__nconf = 0; window.__cancela = sessionStorage.getItem('__cancela') === '1'; window.confirm = () => { window.__nconf++; return !window.__cancela; }; }); }
  await p.evaluate(v => sessionStorage.setItem('__cancela', v), antes ? '1' : ''); await p.reload(); const h = await p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); const f = await h.contentFrame();
  await f.waitForFunction(() => typeof Store !== 'undefined' && Store.fila && Store.fila.aba, null, { timeout: 60000, polling: 5 });
  const qid = await f.evaluate(() => { Store.commit({ k: '__durante_teste' }, { silencio: true }); return Store.queue.at(-1).qid; });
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
      // FILA-INIT r4 (juiz da coordenação): depois de Cancelar, nada grava até a pessoa decidir; a antiga e a nova do mesmo campo entram juntas e na ordem
      await caso('depois de Cancelar nada grava: aviso e contador ficam aos 10 s e depois de F5; ao confirmar, as duas gravam e vale a mais nova', async () => {
        const op = OP[mod], f0 = quadro.atual;
        await limpa(f0, mod); await f0.evaluate(() => { Store.outrasFilas = []; });
        // a antiga: sem pasta de origem, guardada no navegador (como a de uma aba fechada antes de a pasta ser identificada)
        await f0.evaluate(async ([m, src]) => { const o = Object.assign(new Function('return (' + src + ')')()('VELHO'), { qid: 'qorfa-r4', id: 'qorfa-r4', _seq: 1000, _pasta: '', _base: '' }); const d = await new Promise((ok, no) => { const r = indexedDB.open('vac-fila', 1); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
          await new Promise((ok, no) => { const t = d.transaction('ops', 'readwrite'); t.objectStore('ops').put({ k: m + '|qorfa-r4', pagina: m, qid: 'qorfa-r4', aba: 'aba-fechada', seq: 1000, op: o }); t.oncomplete = ok; t.onerror = () => no(t.error); }); d.close(); }, [mod, op.ini.toString()]);
        const { f } = await recarregaEGrava(p, tit, 'window.__cancela = true');
        await f.evaluate(src => { clearTimeout(Store.t); Store.commit(new Function('return (' + src + ')')()('NOVO'), { silencio: true }); }, op.ini.toString());
        await p.waitForTimeout(10000);
        // o topo do módulo (#stBase) conta as pendentes e marca "gravação pendente" com o aviso; a casca mostra "Alterações pendentes"
        const ver = async (f, q) => { const r = await f.evaluate(() => ({ err: Store.lastErr || '', q: Store.queue.length, topo: (document.querySelector('#stBase') || {}).textContent || '' })), casca = await p.evaluate(() => document.body.innerText);
          assert.ok(/sem pasta de origem/.test(r.err), q + ': o aviso não está no topo: ' + r.err); assert.ok(r.q >= 2, q + ': a contagem de pendentes não inclui as retidas: ' + r.q);
          assert.ok(new RegExp(r.q + ' alteração|gravação pendente', 'i').test(r.topo), q + ': o topo do módulo não mostra a pendência: ' + r.topo); assert.ok(/alterações pendentes/i.test(casca), q + ': a casca não mostra "Alterações pendentes"'); };
        await ver(f, 'aos 10 s');
        // P3-1 (juiz, 23/12/2026): dentro da plataforma o topo do módulo fica oculto; a faixa fixa (a mesma da Linha 360°) diz quantas, por que e como sair
        const faixa = await f.evaluate(() => { const e = document.querySelector('#vacSemVinculo,#l3Fila'); return e && e.getClientRects().length ? e.textContent : ''; });
        assert.ok(faixa, 'sem faixa fixa visível no módulo');
        const al = await f.evaluate(() => { const b = e => e.getBoundingClientRect(), fx = b(document.querySelector('#vacSemVinculo,#l3Fila')), m = document.querySelector('#main'), cs = getComputedStyle(m); return { fl: fx.left, fr: fx.right, fy: fx.top, cl: b(m).left + parseFloat(cs.paddingLeft), cr: b(m).right - parseFloat(cs.paddingRight) }; });
        assert.ok(Math.abs(al.fl - al.cl) <= 1 && Math.abs(al.fr - al.cr) <= 1, 'a faixa não está alinhada aos cartões: ' + JSON.stringify(al));
        assert.ok(al.fy >= 8, 'a faixa encosta nas abas: ' + JSON.stringify(al));
        const nq = await f.evaluate(() => Store.queue.length);
        assert.ok(new RegExp(nq + ' alterações|' + (nq - 1) + ' alterações|sem pasta de origem').test(faixa) && /sem pasta de origem/.test(faixa), 'a faixa não diz quantas e por quê: ' + faixa);
        assert.ok(/Trocar pasta.*mesma pasta.*OK/.test(faixa), 'a faixa não diz como sair: ' + faixa);
        if (mod !== 'linha') assert.ok(new RegExp('^' + nq + ' alteraç').test(faixa.trim()), 'a faixa não começa pela contagem: ' + faixa);
        // o aviso do Trocar pasta não manda voltar e gravar: diz para escolher a mesma pasta e confirmar
        await p.locator('[data-act="connect"]').first().click();
        const dlg = await p.locator('.pend-dialog').first(); await dlg.waitFor({ timeout: 10000 });
        const td = await dlg.textContent();
        assert.ok(!/mais seguro é voltar/.test(td), 'o aviso de Trocar pasta manda voltar e gravar: ' + td);
        assert.ok(/mesma pasta/.test(td) && /OK/.test(td), 'o aviso de Trocar pasta não diz como gravar: ' + td);
        await p.locator('.pend-dialog button', { hasText: 'Voltar' }).first().click();
        // P2 do juiz (4edf597): com formulário aberto, o aviso não diz "Nada é descartado"; avisa que o formulário não salvo se perde,
        // com o formulário no próprio módulo e em outro módulo aberto na plataforma
        const formAberto = fr => fr.evaluate(() => { const d = document.createElement('div'); d.className = 'modal on'; d.id = '__formTeste'; d.innerHTML = '<input id="__campoTeste">'; document.body.append(d); const i = d.querySelector('input'); i.value = 'texto digitado'; i.dispatchEvent(new Event('input', { bubbles: true })); });
        const fechaForm = fr => fr.evaluate(() => document.getElementById('__formTeste')?.remove());
        const dialogo = async () => { await p.locator('[data-act="connect"]').first().click(); const d = p.locator('.pend-dialog').first(); await d.waitFor({ timeout: 10000 }); const t = await d.textContent(); await p.locator('.pend-dialog button', { hasText: 'Voltar' }).first().click(); return t; };
        const formOk = (t, q) => { assert.ok(!/Nada é descartado/.test(t), q + ': o aviso diz "Nada é descartado" com formulário aberto: ' + t);
          assert.ok(/As alterações guardadas não se perdem\. Só um formulário aberto e não salvo se perde: salve-o ou feche-o antes\./.test(t), q + ': o aviso não diz que o formulário aberto se perde: ' + t); };
        await formAberto(f);
        let t1 = await dialogo(); formOk(t1, 'formulário no próprio módulo');
        assert.ok(/formulário aberto/.test(t1.split('Guardado no navegador')[0]), 'a linha do módulo omite o formulário aberto: ' + t1);
        await fechaForm(f);
        // formulário em outro módulo: abre outro módulo na plataforma, deixa o formulário aberto e volta
        const outro = mod === 'inic' ? ['equip', 'Módulo Equipamentos'] : ['inic', 'Módulo Iniciativas / Ações'];
        await p.evaluate(m => { location.hash = '#/' + m; }, outro[0]);
        const fo = await (await p.locator('iframe[title="' + outro[1] + '"]').elementHandle({ timeout: 60000 })).contentFrame();
        await fo.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
        await formAberto(fo);
        await p.evaluate(m => { location.hash = '#/' + m; }, mod); await p.waitForTimeout(1500);
        const t2 = await dialogo(); formOk(t2, 'formulário em outro módulo');
        await fechaForm(fo);
        const lida = await lerArq(p, op.arq);
        assert.equal(op.tem(lida, 'VELHO') || op.tem(lida, 'NOVO'), false, 'gravou antes de confirmar');
        const { f: f2 } = await recarregaEGrava(p, tit, 'window.__cancela = true'); await p.waitForTimeout(1500);
        await ver(f2, 'depois de F5');
        assert.equal(op.tem(await lerArq(p, op.arq), 'VELHO'), false, 'gravou antes de confirmar (depois de F5)');
        // escolher a pasta de novo e confirmar: as duas gravam, na ordem em que foram feitas
        const r = await f2.evaluate(async () => { window.__cancela = false; window.__nconf = 0; let erro = ''; try { await Store.usar(Store.dir.raiz || Store.dir); } catch (e) { erro = e.message; } return { erro, nconf: window.__nconf }; });
        assert.equal(r.erro, '', 'escolher a pasta falhou: ' + r.erro); assert.equal(r.nconf, 1, 'não perguntou ao escolher a pasta de novo');
        await f2.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const base = await lerArq(p, op.arq);
        assert.ok(op.vale(base), 'a mais antiga venceu a mais nova do mesmo campo: ' + op.mostra(base));
        await limpa(f2, mod);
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
      await caso('depois de Cancelar, a base some e a pessoa confirma a pasta: o aviso mostra o motivo atual', async () => {
        const op = OP[mod], f0 = quadro.atual;
        await limpa(f0, mod); await f0.evaluate(() => { Store.outrasFilas = []; });
        await poeOrfa(f0, mod, 'qorfa-p3', 1000, '');
        const { f } = await recarregaEGrava(p, tit, 'window.__cancela = true');
        await f.waitForFunction(() => /sem pasta de origem/.test(Store.lastErr || ''), null, { timeout: 15000 });
        // a base sai da pasta (outra estação apagou) e a pessoa escolhe a pasta de novo e confirma
        await p.evaluate(async n => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); d = await d.getDirectoryHandle('00. Bases'); await d.removeEntry(n); }, op.arq);
        await f.evaluate(async () => { window.__cancela = false; try { await Store.usar(Store.dir.raiz || Store.dir); } catch (e) { } });
        await p.waitForTimeout(3000);
        const r = await f.evaluate(() => ({ err: Store.lastErr || '', read: Store.readErr || '', sumiu: !!Store.sumiu, faixa: (document.querySelector('#vacSemVinculo,#l3Fila') || {}).textContent || '' }));
        assert.ok(!/sem pasta de origem/.test(r.err), 'o erro continua "sem pasta de origem" depois de confirmar: ' + JSON.stringify(r));
        assert.ok(!/sem pasta de origem/.test(r.faixa), 'a faixa continua "sem pasta de origem" depois de confirmar: ' + JSON.stringify(r));
        assert.ok(r.sumiu || r.err || r.read, 'nada mostra que a base sumiu: ' + JSON.stringify(r));
      });
      assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  if (falhas.length) { console.error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- ')); process.exit(1); }
  console.log('ok fila-init-r2');
})().catch(e => { console.error(e); process.exit(1); });
