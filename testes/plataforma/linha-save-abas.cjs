// LINHA-SAVE-ABAS (coordenação, 23/12/2026): duas abas do MESMO navegador gravando juntas na Linha 360°, Paradas, Equipamentos e Iniciativas.
// A aba B lê a base e aplica a fila e, logo antes de escrever, a aba A lê, grava e confirma; depois B escreve por cima com a base que leu antes. A gravação de A
// saía do arquivo (A já a tinha confirmado; só voltava na releitura seguinte, por Store.perdidas). Pasta fictícia (OPFS), dados fictícios.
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
        await A.f.evaluate(() => { window.confirm = () => { const t = performance.now() + 6000; while (performance.now() < t) { } return false; }; Store.queue.push({ k: '__sem_origem_teste', qid: 'q-abas-pergunta', id: 'q-abas-pergunta', _seq: 1, _pasta: '' }); Store._recusouVincular = null; setTimeout(() => Store.save(), 0); });
        await A.p.waitForTimeout(300);
        const t0 = Date.now();
        await B.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('B2'));clearTimeout(Store.t);void Store.save()`);
        await B.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const dt = Date.now() - t0;
        assert.ok(tem(await A.p.evaluate(n => __ler(n), m.arq), 'B2'), 'a gravação da aba B não foi feita');
        assert.ok(dt < 4000, 'a aba B esperou a pergunta aberta na aba A (' + dt + ' ms)');
        await A.f.waitForFunction(() => !Store.saving, null, { timeout: 30000 }); await A.f.evaluate(() => { Store.queue = Store.queue.filter(o => o.qid !== 'q-abas-pergunta'); if (Store.outrasFilas) Store.outrasFilas = Store.outrasFilas.filter(o => o.qid !== 'q-abas-pergunta'); });
        assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
        console.log('ok ' + id);
      } catch (e) { await solta().catch(() => {}); falhas.push(id + ': ' + e.message.slice(0, 500)); }
    }, ['A', 'A']);
  }
  if (falhas.length) throw new Error(falhas.length + ' módulo(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok linha-save-abas');
})().catch(e => { console.error(e); process.exit(1); });
