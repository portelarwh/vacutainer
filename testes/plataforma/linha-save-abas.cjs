// LINHA-SAVE-ABAS (coordenação, 23/12/2026): duas abas do MESMO navegador gravando juntas na Linha 360°, Paradas, Equipamentos e Iniciativas.
// A aba B lê a base e aplica a fila e, logo antes de escrever, a aba A lê, grava e confirma; depois B escreve por cima com a base que leu antes. A gravação de A
// saía do arquivo (A já a tinha confirmado; só voltava na releitura seguinte, por Store.perdidas). Pasta fictícia (OPFS), dados fictícios.
// Rodada 2 (juiz da coordenação): (1) a aba que espera a trava há mais de 30 s não fica em "gravando" sem aviso: a alteração fica na fila, o aviso
// fixo pede para fechar ou recarregar a outra aba e a gravação é tentada de novo sozinha; (2) Paradas: o Restaurar entra na mesma trava (a outra aba,
// prestes a escrever, apagava a restauração); (3) nenhuma pergunta "Vincular e gravar?" com a trava na mão (preparar() roda de novo dentro do laço).
// Rodada 3: (4) AbortError da própria escrita não é "outra aba"; (5) 3ª pergunta seguida dá texto para a pessoa; (a) Restaurar com a trava ocupada não se repete.
// Uso: node linha-save-abas.cjs [linha|paradas|equip|inic]
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const so = process.argv[2], falhas = [];
const M = {
  linha: { titulo: 'Módulo Linha 360°', arq: 'linha360-base.json', op: t => ({ k: 'chk', it: { id: 'CK-ABAS-' + t, titulo: 'De ' + t, ponto: null, posto: null, frequencia: 'turno', ativo: true } }), tem: (b, t) => JSON.stringify(b).includes('CK-ABAS-' + t + '"') },
  paradas: { titulo: 'Módulo Paradas', arq: 'paradas-base.json', op: t => ({ k: 'cfg', key: 'zzAbas' + t, v: 1 }), tem: (b, t) => !!(b.config || {})['zzAbas' + t] },
  equip: { titulo: 'Módulo Equipamentos', arq: 'equipamentos-base.json', op: t => ({ k: 'os', it: { ...Store.data.os[0], id: 'OS-ABAS-' + t } }), tem: (b, t) => b.os.some(o => o.id === 'OS-ABAS-' + t) },
  inic: { titulo: 'Módulo Iniciativas / Ações', arq: 'iniciativas-base.json', op: t => ({ k: 'nova', a: { ...Store.data.acoes[0], id: 'AC-ABAS-' + t } }), tem: (b, t) => b.acoes.some(a => a.id === 'AC-ABAS-' + t) },
};
(async () => {
  for (const [id, m] of Object.entries(M)) {
    if (so && so !== id) continue;
    await duas(id, m.titulo, async (A, B) => {
      const solta = () => B.p.evaluate(() => { window.__pausa = 0; });
      try {
        for (const x of [A, B]) await x.f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && Store.perm && !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        // B: já leu a base e aplicou a fila (inclusive Store.perdidas); espera (parent.__pausa) logo antes de escrever a base
        await B.f.evaluate(() => { const k = Store.writeJSON ? 'writeJSON' : 'escrever', o = Store[k], base = k === 'writeJSON' ? a => a[0] === PAGE.baseFile : a => !a[1] && !a[2]; Store[k] = async function (...a) { if (base(a)) { Store[k] = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); } return o.apply(this, a); }; });
        await B.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('B'));clearTimeout(Store.t);void Store.save()`);
        await B.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
        await A.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('A'));clearTimeout(Store.t);void Store.save()`);
        // A grava enquanto B espera (sem trava entre as abas) ou espera B (com trava); em 4 s B segue de qualquer jeito
        await A.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 4000 }).catch(() => {});
        await solta();
        for (const x of [A, B]) await x.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const base = await A.p.evaluate(n => __ler(n), m.arq), tem = new Function('b', 't', 'return (' + m.tem + ')(b,t)');
        assert.ok(tem(base, 'B'), 'a gravação da aba B não está no arquivo');
        assert.ok(tem(base, 'A'), 'a gravação da aba A saiu do arquivo (B gravou por cima com a base que leu antes)');
        // a pergunta "Vincular e gravar?" aberta na aba A não segura a gravação da aba B (a trava vale só para ler-aplicar-gravar-conferir)
        await A.f.evaluate(() => { window.confirm = () => { const t = performance.now() + 6000; while (performance.now() < t) { } return false; }; Store.queue.push({ k: '__sem_origem_teste', qid: 'q-abas-pergunta', id: 'q-abas-pergunta', _seq: 1, _pasta: '', _base: (Store._lida || {}).baseId || '' }); Store._recusouVincular = null; setTimeout(() => Store.save(), 0); });
        await A.p.waitForTimeout(300);
        const t0 = Date.now();
        await B.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('B2'));clearTimeout(Store.t);void Store.save()`);
        await B.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const dt = Date.now() - t0;
        assert.ok(tem(await A.p.evaluate(n => __ler(n), m.arq), 'B2'), 'a gravação da aba B não foi feita');
        assert.ok(dt < 4000, 'a aba B esperou a pergunta aberta na aba A (' + dt + ' ms)');
        await A.f.waitForFunction(() => !Store.saving, null, { timeout: 30000 }); await A.f.evaluate(() => { Store.queue = Store.queue.filter(o => o.qid !== 'q-abas-pergunta'); if (Store.outrasFilas) Store.outrasFilas = Store.outrasFilas.filter(o => o.qid !== 'q-abas-pergunta'); });
        const ler = () => A.p.evaluate(n => __ler(n), m.arq), parado = x => x.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const pausaB = () => B.f.evaluate(() => { const k = Store.writeJSON ? 'writeJSON' : 'escrever', o = Store[k], base = k === 'writeJSON' ? a => a[0] === PAGE.baseFile : a => !a[1] && !a[2]; Store[k] = async function (...a) { if (base(a)) { Store[k] = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); } return o.apply(this, a); }; });
        // (3) uma alteração sem pasta de origem entra durante a gravação: a pergunta sai fora da trava (contador de travas tomadas nesta aba)
        await B.f.evaluate(`(() => { window.__held = 0; window.__perguntas = []; const req = navigator.locks.request.bind(navigator.locks);
          navigator.locks.request = (n, ...r) => { const cb = r.pop(), nossa = /^vac-gravar\|/.test(n); return req(n, ...r, async l => { if (l && nossa) window.__held++; try { return await cb(l); } finally { if (l && nossa) window.__held--; } }); };
          window.confirm = () => { window.__perguntas.push(window.__held); return true; };
          const k = Store.writeJSON ? 'writeJSON' : 'escrever', o = Store[k], base = k === 'writeJSON' ? a => a[0] === PAGE.baseFile : a => !a[1] && !a[2];
          Store[k] = async function (...a) { if (base(a)) { Store[k] = o; Store.queue.push(Object.assign((${m.op})('B3'), { qid: 'q-abas-meio', id: 'q-abas-meio', _seq: Date.now() * 1000, _pasta: '', _base: (Store._lida || {}).baseId || '' })); } return o.apply(this, a); };
          clearTimeout(Store.t); Store.commit((${m.op})('B3a')); clearTimeout(Store.t); void Store.save(); })()`);
        await parado(B);
        const pq = await B.f.evaluate(() => window.__perguntas);
        assert.ok(pq.length >= 1, '(3) a alteração sem pasta de origem não perguntou');
        assert.ok(pq.every(h => h === 0), '(3) "Vincular e gravar?" apareceu com a trava na mão: ' + JSON.stringify(pq));
        assert.ok(tem(await ler(), 'B3'), '(3) a alteração confirmada não gravou');
        // (1) a aba A fica com a trava e não devolve (leitura que nunca responde); a aba B avisa, mantém a fila e tenta de novo sozinha
        await A.f.evaluate(async () => { const o = await vacOrigemPasta(Store.dir); navigator.locks.request('vac-gravar|' + PAGE.id + '|' + (o || '?'), () => new Promise(r => { window.__soltaTrava = r; })); });
        await A.f.waitForFunction(() => typeof window.__soltaTrava === 'function', null, { timeout: 10000 });
        await B.f.evaluate(`window.__vacTravaMs = 2500; clearTimeout(Store.t); Store.commit((${m.op})('B4')); clearTimeout(Store.t); void Store.save()`);
        await B.f.waitForFunction(() => /Outra aba desta página está gravando há mais de 30 s\. Feche ou recarregue a outra aba\./.test(Store.lastErr || ''), null, { timeout: 20000 });
        await B.f.waitForFunction(() => /Outra aba desta página está gravando há mais de 30 s/.test((document.querySelector('#vacSemVinculo,#l3Fila') || {}).textContent || ''), null, { timeout: 10000 }).catch(() => {});
        const r1 = await B.f.evaluate(() => ({ q: Store.queue.length, faixa: (document.querySelector('#vacSemVinculo,#l3Fila') || {}).textContent || '' }));
        assert.ok(r1.q >= 1, '(1) a alteração saiu da fila');
        assert.ok(/Outra aba desta página está gravando há mais de 30 s/.test(r1.faixa), '(1) sem aviso fixo: ' + r1.faixa);
        assert.equal(tem(await ler(), 'B4'), false, '(1) gravou sem a trava');
        await A.f.evaluate(() => window.__soltaTrava());
        await B.f.waitForFunction(() => !Store.saving && !Store.queue.length && !Store.lastErr, null, { timeout: 30000 });
        assert.ok(tem(await ler(), 'B4'), '(1) não tentou de novo sozinha depois que a outra aba soltou');
        assert.equal(await B.f.evaluate(() => !!document.querySelector('#vacSemVinculo,#l3Fila')), false, '(1) o aviso não sumiu depois de gravar');
        await B.f.evaluate(() => { window.__vacTravaMs = 0; });
        // (4) rodada 3: a escrita da base falha com AbortError, sem outra aba: mostra o motivo real e não reescreve a cada segundo
        await B.f.evaluate(`(() => { window.__escritas = 0; const k = Store.writeJSON ? 'writeJSON' : 'escrever', o = Store[k], base = k === 'writeJSON' ? a => a[0] === PAGE.baseFile : a => !a[1] && !a[2];
          window.__repoe = () => { Store[k] = o; }; Store[k] = async function (...a) { if (base(a)) { window.__escritas++; throw new DOMException('A escrita foi interrompida (teste)', 'AbortError'); } return o.apply(this, a); };
          clearTimeout(Store.t); Store.commit((${m.op})('B6')); clearTimeout(Store.t); void Store.save(); })()`);
        await B.p.waitForTimeout(6000);
        const r4 = await B.f.evaluate(() => ({ n: window.__escritas, err: Store.lastErr || '', q: Store.queue.length }));
        assert.doesNotMatch(r4.err, /Outra aba/, '(4) o AbortError da escrita virou "outra aba gravando": ' + JSON.stringify(r4));
        assert.match(r4.err, /interrompida/, '(4) sem o motivo real: ' + JSON.stringify(r4));
        assert.ok(r4.n <= 2, '(4) reescreveu sozinha a cada segundo: ' + JSON.stringify(r4));
        assert.ok(r4.q >= 1, '(4) a alteração saiu da fila');
        await B.f.evaluate(() => { window.__repoe(); clearTimeout(Store.t); void Store.save(); }); await parado(B);
        // (5) rodada 3: a pergunta surge de novo dentro da trava 3 vezes seguidas: texto para a pessoa, não o interno; a alteração fica na fila
        await B.f.evaluate(`(() => { const o = Store.preparar; window.__repoeP = () => { Store.preparar = o; }; Store.preparar = async function (s) { if (s) throw Object.assign(new Error('pergunta interna (teste)'), { vacPerguntar: true }); return o.call(this, s); };
          clearTimeout(Store.t); Store.commit((${m.op})('B7')); clearTimeout(Store.t); void Store.save(); })()`);
        await B.f.waitForFunction(() => !Store.saving && !!Store.lastErr, null, { timeout: 20000 }); await B.p.waitForTimeout(500);
        const r5 = await B.f.evaluate(() => ({ err: Store.lastErr, q: Store.queue.length, faixa: (document.querySelector('#vacSemVinculo,#l3Fila') || {}).textContent || '' }));
        assert.equal(r5.err, 'Há alterações esperando a sua resposta. Clique em Atualizar.', '(5) texto: ' + JSON.stringify(r5));
        assert.ok(r5.q >= 1, '(5) a alteração saiu da fila');
        assert.ok(r5.faixa.includes('Há alterações esperando a sua resposta'), '(5) sem aviso fixo: ' + r5.faixa);
        await B.f.evaluate(() => { window.__repoeP(); clearTimeout(Store.t); void Store.save(); }); await parado(B);
        // (2) Paradas: Restaurar na aba A enquanto a B está prestes a escrever; a restauração não pode sumir
        if (id === 'paradas') {
          const NB = 'paradas-base_2026-12-01_teste-abas.json';
          await A.f.evaluate(async nb => { const r = await Store.findBase(), o = JSON.parse(JSON.stringify(r.obj)); o.config.zzRestaurado = 'SIM'; await Store.writeJSON(nb, o, await Store.sub(PAGE.backupDir, true)); }, NB);
          await pausaB();
          await B.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('B5'));clearTimeout(Store.t);void Store.save()`);
          await B.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
          await A.f.evaluate(nb => { window.__rest = Store.listBackups().then(L => Store.restaurar(L.find(x => x.nome === nb))); }, NB);
          await A.p.waitForTimeout(2500); await solta();
          await A.f.evaluate(() => window.__rest); await parado(B);
          assert.equal((await ler()).config.zzRestaurado, 'SIM', '(2) a outra aba apagou a restauração (Restaurar fora da trava)');
          // (a) rodada 3: Restaurar com a trava ocupada por outra aba não é repetido sozinho e diz isso
          const NB2 = 'paradas-base_2026-12-02_teste-abas.json';
          await A.f.evaluate(async nb => { const r = await Store.findBase(), o = JSON.parse(JSON.stringify(r.obj)); o.config.zzRestaurado2 = 'SIM'; await Store.writeJSON(nb, o, await Store.sub(PAGE.backupDir, true)); }, NB2);
          await A.f.evaluate(async () => { window.__soltaTrava = null; const o = await vacOrigemPasta(Store.dir); navigator.locks.request('vac-gravar|' + PAGE.id + '|' + (o || '?'), () => new Promise(r => { window.__soltaTrava = r; })); });
          await A.f.waitForFunction(() => typeof window.__soltaTrava === 'function', null, { timeout: 10000 });
          const ra = await B.f.evaluate(async nb => { window.__vacTravaMs = 2500; try { const L = await Store.listBackups(); await Store.restaurar(L.find(x => x.nome === nb)); return 'restaurou'; } catch (e) { return e.message; } finally { window.__vacTravaMs = 0; } }, NB2);
          await A.f.evaluate(() => window.__soltaTrava()); await A.p.waitForTimeout(3000);
          assert.match(ra, /Outra aba desta página está gravando há mais de 30 s[\s\S]*Nada foi restaurado\. Tente de novo\./, '(a) texto do Restaurar: ' + ra);
          assert.doesNotMatch(ra, /tentada de novo sozinha/, '(a) promete repetir sozinho: ' + ra);
          assert.equal((await ler()).config.zzRestaurado2, undefined, '(a) restaurou sozinho depois');
        }
        assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
        console.log('ok ' + id);
      } catch (e) { await solta().catch(() => {}); falhas.push(id + ': ' + e.message.slice(0, 500)); }
    }, ['A', 'A']);
  }
  if (falhas.length) throw new Error(falhas.length + ' módulo(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok linha-save-abas');
})().catch(e => { console.error(e); process.exit(1); });
