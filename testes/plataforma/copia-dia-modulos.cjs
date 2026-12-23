// Duas estações (COPIA-DIA, coordenação, 23/12/2026): em Gel, Paradas, Equipamentos, Iniciativas e Linha 360° a cópia do dia ficava entre a
// última leitura da pasta e a escrita da base; o que outra estação gravava durante a cópia saía do arquivo até ela reler. Agora a cópia
// vem antes da releitura (Gel) ou a base é relida depois dela e a fila é reaplicada (os outros quatro).
// r2 (juiz da coordenação): o mesmo com a cópia do dia FALHANDO; antes só se relia quando a cópia dava certo. Pasta fictícia (OPFS), dados fictícios.
// Uso: node copia-dia-modulos.cjs [gel|paradas|equip|inic|linha]
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const so = process.argv[2], falhas = [];
const M = {
  paradas: { titulo: 'Módulo Paradas', arq: 'paradas-base.json', op: t => ({ k: 'cfg', key: 'zzCopia' + t, v: 1 }), tem: (b, t) => !!(b.config || {})['zzCopia' + t] },
  equip: { titulo: 'Módulo Equipamentos', arq: 'equipamentos-base.json', op: t => ({ k: 'os', it: { ...Store.data.os[0], id: 'OS-COPIA-' + t } }), tem: (b, t) => b.os.some(o => o.id === 'OS-COPIA-' + t) },
  inic: { titulo: 'Módulo Iniciativas / Ações', arq: 'iniciativas-base.json', op: t => ({ k: 'nova', a: { ...Store.data.acoes[0], id: 'AC-COPIA-' + t } }), tem: (b, t) => b.acoes.some(a => a.id === 'AC-COPIA-' + t) },
  linha: { titulo: 'Módulo Linha 360°', arq: 'linha360-base.json', op: t => ({ k: 'chk', it: { id: 'CK-COPIA-' + t, titulo: 'De ' + t, ponto: null, posto: null, frequencia: 'turno', ativo: true } }), tem: (b, t) => (b.checklists || b.chk || []).some(c => c.id === 'CK-COPIA-' + t) || JSON.stringify(b).includes('CK-COPIA-' + t) },
};
const solta = A => A.p.evaluate(() => { window.__pausa = 0; });
// Gel: a cópia do dia (fsBackup) espera B gravar; cada estação grava uma observação num barril livre
const gel = async (A, B) => { for (const falha of [false, true]) await gel1(A, B, falha); };
const gel1 = async (A, B, falha) => {
  for (const x of [A, B]) await x.f.waitForFunction(() => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy && !FS.pending.length, null, { timeout: 30000 });
  const sx = falha ? 'F' : '', obs = t => `(async()=>{const l=[...S.lps.values()].find(l=>!l.inUse),ch=newCh();ch.events.push({id:'EV-COPIA-${t}',type:'obs',at:nowDT(),lp:l.lp,text:'copia ${t}',resp:'${t}',blocking:false});await backend.commit(ch)})()`;
  try {
    await A.f.evaluate(falha => { FS.bkDay = null; const o = fsBackup; fsBackup = async (...a) => { fsBackup = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); if (!falha) return o(...a);
      /* r2: a cópia do dia falha (a da subpasta e a da pasta da base) */ const g = FileSystemDirectoryHandle.prototype.getFileHandle, nm = bkNome('diario'); FileSystemDirectoryHandle.prototype.getFileHandle = function (n, ...b) { return n === nm ? Promise.reject(new DOMException('falha da cópia (teste)', 'NotAllowedError')) : g.call(this, n, ...b); }; try { return await o(...a); } finally { FileSystemDirectoryHandle.prototype.getFileHandle = g; } }; }, falha);
    const pa = A.f.evaluate(obs('A' + sx)); await A.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
    await B.f.evaluate(obs('B' + sx)); await B.f.waitForFunction(() => !FS.busy && !FS.pending.length, null, { timeout: 20000 });
    await solta(A); await pa; await A.f.waitForFunction(() => !FS.busy && !FS.pending.length, null, { timeout: 30000 });
    const txt = JSON.stringify(await A.p.evaluate(() => __ler('fifo-base.json')));
    assert.ok(txt.includes('EV-COPIA-B' + sx), 'a gravação de B saiu do arquivo'); assert.ok(txt.includes('EV-COPIA-A' + sx), 'a gravação de A não está no arquivo');
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript'); console.log('ok gel' + (falha ? ' (cópia falhando)' : ''));
  } catch (e) { await solta(A).catch(() => {}); falhas.push('gel' + (falha ? ' (cópia falhando)' : '') + ': ' + e.message.slice(0, 500)); }
};
(async () => {
  if (!so || so === 'gel') await duas('gel', 'Módulo Gestão de Gel', gel);
  for (const [id, m] of Object.entries(M)) {
    if (so && so !== id) continue;
    await duas(id, m.titulo, async (A, B) => {
      for (const falha of [false, true]) {
      const sx = falha ? 'F' : '', nm = id + (falha ? ' (cópia falhando)' : '');
      for (const x of [A, B]) await x.f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && !Store.saving && !Store.queue.length, null, { timeout: 30000 });
      try {
        // a cópia do dia de A espera B gravar (parent.__pausa): B grava e confirma a gravação dele no meio
        // a cópia do dia ainda não existe; A a grava e, logo depois de gravá-la, espera B gravar (parent.__pausa). B já vê a cópia e não grava outra
        await A.f.evaluate(async falha => { const d = await Store.sub(PAGE.backupDir, true); await d.removeEntry(bkNome('diario')).catch(() => {});
          const k = Store.writeJSON ? 'writeJSON' : 'escrever', o = Store[k]; Store[k] = async function (...a) { if (falha && a.includes(bkNome('diario'))) { Store[k] = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); throw new Error('falha da cópia do dia (teste)'); } const r = await o.apply(this, a); if (a.includes(bkNome('diario'))) { Store[k] = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); } return r; }; }, falha);
        // Paradas: duas mudanças de A no mesmo campo antes da cópia; depois do recomeço (continue) vale a mais nova (fila na ordem de _seq)
        if (id === 'paradas' && !falha) await A.f.evaluate(() => { clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zzOrdem', v: 1 }); clearTimeout(Store.t); Store.commit({ k: 'cfg', key: 'zzOrdem', v: 2 }); clearTimeout(Store.t); });
        await A.f.evaluate(`Store.commit((${m.op})('A${sx}'))`); await A.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
        await B.f.evaluate(`clearTimeout(Store.t);Store.commit((${m.op})('B${sx}'))`); await B.f.evaluate(() => Store.save()); await B.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
        await solta(A); await A.f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 30000 });
        const base = await A.p.evaluate(n => __ler(n), m.arq), tem = new Function('b', 't', 'return (' + m.tem + ')(b,t)');
        assert.ok(tem(base, 'B' + sx), 'a gravação de B saiu do arquivo');
        assert.ok(tem(base, 'A' + sx), 'a gravação de A não está no arquivo');
        if (id === 'paradas' && !falha) assert.equal(base.config.zzOrdem, 2, 'depois do recomeço, a mudança mais antiga de A venceu');
        assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
        console.log('ok ' + nm);
      } catch (e) { await solta(A).catch(() => {}); falhas.push(nm + ': ' + e.message.slice(0, 500)); }
      }
    });
  }
  if (falhas.length) throw new Error(falhas.length + ' módulo(s) falharam:\n- ' + falhas.join('\n- '));
  console.log('ok copia-dia-modulos');
})().catch(e => { console.error(e); process.exit(1); });
