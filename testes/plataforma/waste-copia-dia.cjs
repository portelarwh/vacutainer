// Waste em duas estações (COPIA-DIA, coordenação, 23/12/2026): a cópia do dia ficava entre a última leitura da pasta e a escrita da base;
// o que outra estação gravava durante a cópia saía do arquivo (e no Waste não voltava). Agora a cópia vem antes da leitura que decide gravar.
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) {
      await x.f.waitForFunction(() => ST.mode === 'pasta');
      await x.f.evaluate(() => { window.prompt = () => 'conferência'; window.confirm = () => true; downloadJSON = (b, nome) => { (window.__baixou = window.__baixou || []).push(nome); };
        window.__novo = (id, txt) => commit('Comentário', b => { b.comments.push({ id, ordem: '900', comp: '', tipo: 'causa provável', causa: '', sub: '', texto: txt, user: user(), userId: vacPessoa.eu().id, data: nowISO(), ativo: true }); }, 'ordem 900');
        // a cópia do dia (perdas-base_AAAA-MM-DD.json) espera a outra estação gravar (parent.__pausa)
        window.__seguraCopia = falha => { const w = writeFile; writeFile = async (d, nome, c) => { if (/^perdas-base_\d{4}-\d\d-\d\d\.json$/.test(nome)) { writeFile = w; parent.__pausa = 1; while (parent.__pausa) await new Promise(z => setTimeout(z, 5)); if (falha) throw new Error('falha da cópia do dia (teste)'); } return w(d, nome, c); }; };
      });
    }
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } };
    const comOutraNaCopia = async (gravaA, idB, falha) => {
      await A.f.evaluate(falha => { localStorage.removeItem('perdas.bkp'); __seguraCopia(falha); }, !!falha);
      const pa = A.f.evaluate(gravaA); await A.p.waitForFunction(() => window.__pausa === 1, null, { timeout: 20000 });
      await B.f.evaluate(id => __novo(id, 'de B'), idB); await A.p.evaluate(() => { window.__pausa = 0; }); await pa;
      await A.f.waitForFunction(() => !ST.gravando, null, { timeout: 20000 }); await A.f.waitForTimeout(300);
    };

    await caso('gravação: outra estação grava durante a cópia do dia; as duas gravações ficam na pasta', async () => {
      await comOutraNaCopia(() => __novo('c-copia-a1', 'de A'), 'c-copia-b1');
      const ids = (await ler()).comments.map(c => c.id);
      assert.ok(ids.includes('c-copia-b1'), 'a gravação de B saiu do arquivo: ' + ids.join(','));
      assert.ok(ids.includes('c-copia-a1'), 'a gravação de A não está no arquivo');
      assert.equal(await A.f.evaluate(() => ST.pending), false, 'ficou pendente');
      assert.ok(await A.p.evaluate(async () => { let d = (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); d = await d; for (const p of ['00. Backups', 'Perdas']) d = await d.getDirectoryHandle(p); for await (const [n] of d.entries()) if (/^perdas-base_\d{4}-\d\d-\d\d\.json$/.test(n)) return true; return false; }), 'a cópia do dia não foi gravada');
    });
    await caso('pendência gravada na sincronização: outra estação grava durante a cópia do dia; a dela fica na pasta e a minha confere antes', async () => {
      // A grava sem a pasta (fica pendente); na sincronização, a cópia do dia espera B gravar
      await A.f.evaluate(() => { window.__w = writeRemote; writeRemote = async () => { throw new Error('pasta fora (teste)'); }; });
      await A.f.evaluate(() => __novo('c-copia-a2', 'de A'));
      await A.f.evaluate(() => { writeRemote = window.__w; });
      assert.equal(await A.f.evaluate(() => ST.pending), true, 'não ficou pendente');
      await comOutraNaCopia(() => syncNow(true), 'c-copia-b2');
      const ids = (await ler()).comments.map(c => c.id);
      assert.ok(ids.includes('c-copia-b2'), 'a gravação de B saiu do arquivo: ' + ids.join(','));
    });
    // r2 (juiz da coordenação): a cópia do dia FALHA; a gravação de B continua no arquivo
    for (const [nome, grava] of [['gravação', null], ['pendência gravada na sincronização', 'sync']]) await caso(nome + ' com a cópia do dia falhando: a gravação da outra estação fica na pasta', async () => {
      const ia = 'c-falha-a-' + (grava || 'g'), ib = 'c-falha-b-' + (grava || 'g');
      if (grava) { await A.f.evaluate(() => { window.__w = writeRemote; writeRemote = async () => { throw new Error('pasta fora (teste)'); }; }); await A.f.evaluate(ia => __novo(ia, 'de A'), ia); await A.f.evaluate(() => { writeRemote = window.__w; }); }
      await comOutraNaCopia(grava ? () => syncNow(true) : new Function('return __novo(' + JSON.stringify(ia) + ', "de A")'), ib, true);
      const ids = (await ler()).comments.map(c => c.id);
      assert.ok(ids.includes(ib), 'a gravação de B saiu do arquivo: ' + ids.join(','));
      // a de A grava, fica pendente ou, como já era no conflito de pendência, sai baixada para conferência (_NAO-GRAVADO)
      assert.ok(ids.includes(ia) || await A.f.evaluate(() => ST.pending || (window.__baixou || []).some(n => /NAO-GRAVADO/.test(n))), 'a gravação de A sumiu sem ficar pendente nem ser baixada');
      if (await A.f.evaluate(() => ST.pending)) { await A.f.evaluate(() => syncNow(true)); await A.f.waitForTimeout(300); }
    });
    await caso('pasta fora com alteração pendente: a sincronização não tenta a cópia do dia nem registra falha de backup a cada vez', async () => {
      await A.f.evaluate(() => { localStorage.removeItem('perdas.bkp'); window.__w = writeRemote; writeRemote = async () => { throw new Error('pasta fora (teste)'); }; });
      await A.f.evaluate(() => __novo('c-copia-a3', 'de A')); await A.f.evaluate(() => { writeRemote = window.__w; });
      const n = await A.f.evaluate(async () => { const g = FileSystemDirectoryHandle.prototype.getFileHandle, r = vacBackupRegistro.registrar; let k = 0;
        FileSystemDirectoryHandle.prototype.getFileHandle = function (nome, ...a) { if (nome === 'perdas-base.json') return Promise.reject(new DOMException('fora', 'NotReadableError')); return g.call(this, nome, ...a); };
        vacBackupRegistro.registrar = async (...a) => { k++; return r.apply(vacBackupRegistro, a); };
        try { for (let i = 0; i < 3; i++) await syncNow(true); } finally { FileSystemDirectoryHandle.prototype.getFileHandle = g; vacBackupRegistro.registrar = r; } return k; });
      assert.equal(n, 0, 'registrou falha de backup sem a pasta');
      await A.f.evaluate(() => syncNow(true)); await A.f.waitForTimeout(300);
      assert.ok((await ler()).comments.some(c => c.id === 'c-copia-a3'), 'a pendência não foi gravada quando a pasta voltou');
    });
    assert.deepEqual(A.erros.concat(B.erros || []), [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-copia-dia');
  });
})().catch(e => { console.error(e); process.exit(1); });
