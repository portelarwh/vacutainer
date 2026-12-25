// Gestão de Gel (GEL-CONFERE, 24/12/2026): a gravação comum, o Restaurar e a gravação que já estava em curso quando outra estação limpou conferem o
// arquivo no instante da escrita (vacEscreverSeIgual). Se ele mudou depois da última leitura, nada é escrito por cima: a base é relida e a fila é
// reaplicada (contrato 3). Duas estações na mesma pasta fictícia (OPFS), dados fictícios. O Limpar que encontra gravação nova está em gel-limpar-base.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async (A, B) => {
    const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 600)); } finally { await A.f.evaluate(() => { if (window.__cwO) FileSystemFileHandle.prototype.createWritable = __cwO; }); } };
    for (const x of [A, B]) { await x.f.waitForFunction(() => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy);
      await x.f.evaluate(() => { window.confirm = () => true; window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
        window.__calmo = async () => { for (let i = 0; i < 200; i++) { if (!FS.busy) { await fsRefresh(); if (!FS.busy && !FS.pending.length) return true; } await new Promise(r => setTimeout(r, 50)); } return false; };
        window.__obs = async (id, lp) => { const l = S.lps.get(lp), ch = newCh(); ch.lps.set.push({ ...l, lastObs: id, obsCount: (l.obsCount || 0) + 1 }); ch.events.push({ id, type: 'obs', at: nowDT(), lp, text: id }); await backend.commit(ch); };
        /* no instante em que a página vai abrir a base para escrever, outra estação grava. vezes = quantas gravações seguidas; troca: texto -> texto */
        window.__naEscrita = (troca, vezes = 1) => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
          P.createWritable = async function (...a) { if (this.name !== BASE_FILE || __entrou >= vezes) return cw.apply(this, a); __entrou++; const n = await troca(await (await this.getFile()).text());
            await new Promise(r => setTimeout(r, 20)); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; };
        window.__outra = t => { const b = JSON.parse(t), l = b.lps[b.lps.length - 1]; const id = 'evOutra' + b.rev; l.obsCount = (l.obsCount || 0) + 1; l.lastObs = id; b.events.push({ id, type: 'obs', at: '2026-11-15T12:00', lp: l.lp, text: id, resp: 'Outra Pessoa Fictícia' }); b.config = { ...b.config, zzOutra: b.rev }; b.rev++; b.revBy = 'outra'; const { rev, revBy, ...o } = b; return JSON.stringify({ rev, revBy, ...o }); };
      }); }
    const ler = () => A.p.evaluate(() => __ler('fifo-base.json')), calmo = async () => { for (const x of [A, B, A]) assert.ok(await x.f.evaluate(() => __calmo()), 'não acalmou'); };
    const poe = d => A.p.evaluate(async t => { const w = await (await fixtureDir.getFileHandle('fifo-base.json', { create: true })).createWritable(); await w.write(t); await w.close(); }, JSON.stringify(d));
    const lp = await A.f.evaluate(() => [...S.lps.values()].find(l => !l.manualBlock && !l.blockObs && !l.inUse && !l.pendingBaixa).lp), tem = (d, id) => d.events.filter(e => e.id === id).length;

    await caso('gravação comum: outra estação grava entre a última leitura e a escrita, e os dois lançamentos ficam, uma vez cada', async () => { await calmo(); const rev = (await ler()).rev;
      const r = await A.f.evaluate(async lp => { __av.length = 0; __naEscrita(__outra); await __obs('evComum', lp); return { fila: FS.pending.length, err: FS.err, av: __av.join(' | '), entrou: __entrou, outra: S.events.filter(e => /^evOutra/.test(e.id)).length }; }, lp), d = await ler();
      assert.equal(r.entrou, 1); assert.deepEqual([tem(d, 'evOutra' + rev), tem(d, 'evComum'), d.config.zzOutra], [1, 1, rev], 'lançamento perdido na pasta'); assert.deepEqual([r.fila, r.err, r.outra], [0, '', 1]); assert.doesNotMatch(r.av, /Não consegui gravar/); });
    /* a gravação alheia cai logo depois da última releitura, antes de a escrita começar: quem relesse de novo só para conferir, sem juntar o que leu, gravaria por cima */
    await caso('outra estação grava entre a releitura e a escrita: o lançamento dela é juntado antes de gravar, e os dois ficam', async () => { await calmo(); const rev = (await ler()).rev;
      const r = await A.f.evaluate(async lp => { __av.length = 0; const o = fsReadBase; let entrou = 0; fsReadBase = async (...a) => { const cur = await o(...a); if (cur && cur.same && FS.pending.length && !entrou) { entrou = 1; await new Promise(r => setTimeout(r, 20)); const h = await parent.fixtureDir.getFileHandle(BASE_FILE), n = __outra(await (await h.getFile()).text()), w = await h.createWritable(); await w.write(n); await w.close(); } return cur; };
        try { await __obs('evRelida', lp); } finally { fsReadBase = o; } return { entrou, fila: FS.pending.length, err: FS.err }; }, lp), d = await ler();
      assert.equal(r.entrou, 1); assert.deepEqual([tem(d, 'evOutra' + rev), tem(d, 'evRelida'), d.config.zzOutra, d.rev], [1, 1, rev, rev + 2], 'lançamento da outra estação perdido na pasta'); assert.deepEqual([r.fila, r.err], [0, '']); });
    await caso('só a data do arquivo muda na hora da escrita (mesmo conteúdo): grava, uma vez', async () => { await calmo(); const rev = (await ler()).rev;
      const r = await A.f.evaluate(async lp => { __av.length = 0; __naEscrita(t => t); await __obs('evToque', lp); return { fila: FS.pending.length, err: FS.err, av: __av.join(' | '), entrou: __entrou }; }, lp), d = await ler();
      assert.equal(r.entrou, 1); assert.deepEqual([tem(d, 'evToque'), d.rev, r.fila, r.err], [1, rev + 1, 0, '']); assert.doesNotMatch(r.av, /Não consegui gravar/); });
    await caso('a base some da pasta na hora da escrita: não é recriada; a fila fica e o aviso diz', async () => { await calmo(); const antes = await ler();
      const r = await A.f.evaluate(async lp => { __av.length = 0; const o = fsBackup; let n = 0; fsBackup = async (...a) => { const v = await o(...a); if (++n === 2) { await parent.fixtureDir.removeEntry(BASE_FILE); } return v; }; try { await __obs('evSumiu', lp); } finally { fsBackup = o; } let ha = true; try { await FS.base.getFileHandle(BASE_FILE); } catch (e) { ha = false; } return { ha, fila: FS.pending.length, err: FS.err }; }, lp);
      assert.deepEqual([r.ha, r.fila], [false, 1]); assert.match(r.err, /sumiu da pasta: nada foi gravado/); await poe(antes); await A.f.evaluate(() => fsFlush()); await calmo(); const d = await ler(); assert.equal(tem(d, 'evSumiu'), 1); });
    await caso('outra estação grava em todas as tentativas: nada dela se perde, a fila fica guardada com o motivo e entra depois', async () => { await calmo(); const rev = (await ler()).rev;
      const r = await A.f.evaluate(async lp => { __av.length = 0; __naEscrita(__outra, 3); await __obs('evDisputa', lp); return { fila: FS.pending.length, err: FS.err, entrou: __entrou }; }, lp), d = await ler();
      assert.equal(r.entrou, 3); assert.deepEqual([0, 1, 2].map(k => tem(d, 'evOutra' + (rev + k))), [1, 1, 1], 'lançamento da outra estação perdido'); assert.equal(r.fila, 1); assert.match(r.err, /Outra estação gravou na base/);
      await A.f.evaluate(() => fsFlush()); await calmo(); const e = await ler(); assert.equal(tem(e, 'evDisputa'), 1); assert.equal(await A.f.evaluate(() => FS.err), ''); });
    await caso('GEL-RESTAURAR: outra estação grava na hora da escrita do backup; o lançamento dela fica e o backup entra', async () => { await calmo(); const rev = (await ler()).rev;
      const r = await A.f.evaluate(async () => { __av.length = 0; const d = JSON.parse(await (await (await FS.base.getFileHandle(BASE_FILE)).getFile()).text()); d.config = { ...d.config, zzBackup: 'do backup' }; __naEscrita(__outra); let msg = ''; try { await restoreData(d, await restConferir(d), FS.base); } catch (e) { msg = e.message; } return { msg, entrou: __entrou, fila: FS.pending.length, err: FS.err }; }), d = await ler();
      assert.equal(r.entrou, 1); assert.deepEqual([tem(d, 'evOutra' + rev), d.config.zzOutra], [1, rev], 'lançamento da outra estação perdido · ' + JSON.stringify(r)); assert.deepEqual([d.config.zzBackup, r.msg, r.fila, r.err], ['do backup', '', 0, '']); });
    await caso('GEL-LIMPAR-VOLTA: a estação que já estava gravando quando outra limpou não devolve a base inteira', async () => { await calmo(); const n0 = (await ler()).lps.length; assert.ok(n0 > 3);
      await B.f.evaluate(lp => { __av.length = 0; const o = fsWriteBase; fsWriteBase = async (...a) => { fsWriteBase = o; parent.__pausa = 1; while (parent.__pausa) await new Promise(r => setTimeout(r, 5)); return o(...a); }; window.__g = __obs('evTarde', lp).then(() => '', e => e.message); }, lp);
      await B.p.waitForFunction(() => window.__pausa === 1); const m = await A.f.evaluate(async () => { try { await clearDatabase(true); return ''; } catch (e) { return e.message; } }); assert.equal(m, '', 'limpou'); assert.equal((await ler()).lps.length, 0);
      await B.p.evaluate(() => { window.__pausa = 0; }); const msg = await B.f.evaluate(() => __g); await calmo(); const d = await ler(); assert.equal(d.lps.length, 0, 'a base limpa voltou com ' + d.lps.length + ' barris'); assert.match(msg + (await B.f.evaluate(() => __av.join(' | '))), /não está mais no estoque/); });
    await caso('sem erro de JavaScript', async () => { assert.deepEqual([...A.erros, ...B.erros], []); });
    if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok gel-grava-conferida');
  });
})().catch(e => { console.error(e.message); process.exit(1); });
