// HIST-2 (22/12/2026). Pasta fictícia em OPFS. A linha que sai da lista ativa da trilha não se perde mais:
// G1 pasta fora do ar ao gravar e sincronização depois (Waste); G2 releitura de confirmação que falha (Iniciativas);
// G3 página fechada entre gravar o cadastro e arquivar (Administração). E: mesma linha em dois lotes conta pela maior quantidade de um lote;
// R2 outra estação grava o mesmo arquivo do mês ao mesmo tempo; R5 2.000 lotes guardados não travam a página.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
const ESPERA = { timeout: 60000 };
const lotes = () => { const L = []; for (const k of localStorage.chaves()) if (k.startsWith('vac.historicoAuditoria.lote.')) { const v = JSON.parse(localStorage.getItem(k)); L.push({ c: Array.isArray(v) ? true : v.c, l: (Array.isArray(v) ? v : v.l).map(x => x.u || x.id || x.codigo) }); } return L; };
(async () => {
  /* G1 · Waste: pasta fora do ar ao gravar; a sincronização grava a base depois e a linha cortada vai para o histórico */
  await abrir('perdas', 'Módulo Waste', async f => {
    await f.waitForFunction(() => ST.mode === 'pasta', null, ESPERA);
    const r = await f.evaluate(`(async () => {
      const lotes = ${lotes.toString()};
      B.audit = Array.from({ length: 3000 }, (_, i) => ({ t: (i < 2 ? '2026-10-0' + (i + 1) : '2026-11-10') + 'T10:00:00.000Z', u: 'x' + i, a: 'a', d: '' })); await writeRemote();
      const rr = readRemote; let fora = true; readRemote = async () => { if (fora) throw new DOMException('A pasta não está acessível.', 'NotFoundError'); return rr(); };
      await commit('teste G1', b => { b.zzx = 1; }); await new Promise(r => setTimeout(r, 800));
      const ler = async () => { try { const d = await subDir(PAGE.backupDir); return (await (await (await d.getFileHandle('historico-auditoria_2026-10.jsonl')).getFile()).text()).trim().split('\\n').map(x => JSON.parse(x).u); } catch (e) { return 'ERRO ' + e.name; } };
      const antes = { pendente: ST.pending, hist: await ler(), lotes: lotes() };
      fora = false; readRemote = rr; await syncNow(true);
      let hist = null; for (let i = 0; i < 40; i++) { hist = await ler(); if (Array.isArray(hist)) break; await new Promise(r => setTimeout(r, 250)); }
      return { antes, pendente: ST.pending, hist, lotes: lotes() };
    })()`);
    assert.equal(r.antes.pendente, true, 'G1: com a pasta fora do ar a alteração fica pendente: ' + JSON.stringify(r));
    assert.match(String(r.antes.hist), /^ERRO/, 'G1: nada no histórico antes de a base ser gravada: ' + JSON.stringify(r));
    assert.deepEqual(r.antes.lotes, [{ c: false, l: ['x0'] }], 'G1: a linha cortada ficou guardada (preparada) antes de gravar: ' + JSON.stringify(r));
    assert.equal(r.pendente, false, 'G1: a sincronização gravou: ' + JSON.stringify(r));
    assert.deepEqual(r.hist, ['x0'], 'G1: depois da sincronização a linha cortada vai para o histórico: ' + JSON.stringify(r));
    assert.deepEqual(r.lotes, [], 'G1: nada fica guardado: ' + JSON.stringify(r));
    console.log('ok G1 Waste: pasta fora ao gravar; depois da sincronização a linha cortada (x0) vai para o histórico');
  });

  /* G2 · Iniciativas: a releitura de confirmação falha (NotReadableError), a página relê e reaplica; a linha da 1ª gravação não se perde */
  await abrir('inic', 'Módulo Iniciativas / Ações', async f => {
    await f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && !Store.test && Store.baseFound !== false, null, ESPERA);
    const r = await f.evaluate(async () => {
      const velhas = Array.from({ length: 5000 }, (_, i) => ({ em: (i < 2 ? '2026-06-0' + (i + 1) : '2026-11-10') + 'T10:00:00.000Z', por: 'Pessoa Fictícia', k: 'teste', acao: 'teste', id: 'v' + i, ref: 'r' + i }));
      const b = await Store.ler(); b.auditoria = velhas; await Store.escrever(b);
      while (Store.saving) await new Promise(r => setTimeout(r, 100));
      const esc = Store.escrever, ler = Store.ler; let falhas = 1, acabou = false;
      Store.escrever = async function (...a) { const x = await esc.apply(this, a); if (falhas > 0) acabou = true; return x; };
      Store.ler = async function (...a) { if (acabou) { acabou = false; falhas--; throw new DOMException('O arquivo mudou durante a leitura.', 'NotReadableError'); } return ler.apply(this, a); };
      Store.commit({ k: '__teste-historico' }); clearTimeout(Store.t); await Store.save();
      for (let i = 0; i < 40 && Store.saving; i++) await new Promise(r => setTimeout(r, 100));
      Store.escrever = esc; Store.ler = ler;
      let L = null; for (let i = 0; i < 40; i++) { try { const d = await Store.sub(PAGE.backupDir, false); L = (await (await (await d.getFileHandle('historico-auditoria_2026-06.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).id); if (L.length >= 2) break; } catch (e) { L = 'ERRO ' + e.message; } await new Promise(r => setTimeout(r, 250)); }
      return { falhas, fila: Store.queue.length, hist: L, guardados: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.equal(r.falhas, 0, 'G2: a releitura de confirmação falhou uma vez: ' + JSON.stringify(r));
    assert.equal(r.fila, 0, 'G2: a operação foi gravada: ' + JSON.stringify(r));
    assert.deepEqual(r.hist, ['v0', 'v1'], 'G2: a linha da gravação cuja confirmação falhou (v0) também vai para o histórico: ' + JSON.stringify(r));
    assert.equal(r.guardados, 0, 'G2: nada fica guardado: ' + JSON.stringify(r));
    console.log('ok G2 Iniciativas: releitura de confirmação que falha não perde a linha cortada (v0 e v1 no histórico)');
  });

  /* G3, maior quantidade por lote, R2 e R5 · Administração */
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Store.mode === 'pasta' && Cad.base && Cad.fonte === 'pasta', null, ESPERA);
    await f.evaluate(async () => {
      const h = await Store.dir.getFileHandle(CAD_FILE), doc = JSON.parse(await (await h.getFile()).text());
      doc.auditoria = Array.from({ length: CAD_AUD_MAX }, (_, i) => ({ em: (i < 2 ? '2026-08-0' + (i + 1) : '2026-11-10') + 'T10:00:00', por: 'Pessoa Fictícia', acao: 'edição', tipo: 'linhas', codigo: 'c' + i, campo: null, antes: null, depois: null, motivo: null }));
      const eu = (doc.usuarios || []).find(u => String(u.codigo) === '9099'); if (eu) eu.perfil = 'ADMIN';
      const w = await h.createWritable(); await w.write(JSON.stringify(doc)); await w.close(); Cad.mod = 0; await Cad.ler();
      if (!Lock.ok()) Lock.on(Cad.D.seguranca && Cad.D.seguranca.senhaHash);
    });
    const histDe = mes => f.evaluate(async m => { try { const d = await Store.sub(CAD_BKP, false); return (await (await (await d.getFileHandle('historico-auditoria_' + m + '.jsonl')).getFile()).text()).trim().split('\n').map(x => { try { return JSON.parse(x).codigo; } catch (e) { return x; } }); } catch (e) { return 'ERRO ' + e.name; } }, mes);
    const guardados = () => f.evaluate(`(${lotes.toString()})()`);

    /* G3: a página fecha entre gravar o cadastro e arquivar (aqui: arquivarCortadas não roda); ao abrir de novo, a linha vai para o histórico */
    const g3 = await f.evaluate(async () => {
      const arq = Cad.arquivarCortadas; Cad.arquivarCortadas = function () { this._cortadas = null; };
      const L0 = Cad.D.linhas[0];
      await Cad.ops([{ acao: 'edição', tipo: 'linhas', codigo: L0.codigo, mudancas: { nome: { antes: L0.nome, depois: L0.nome + ' (G3)' } }, motivo: 'teste G3' }]);
      for (let i = 0; i < 60 && Cad.status !== 'salvo'; i++) await new Promise(r => setTimeout(r, 250));
      Cad.arquivarCortadas = arq; return Cad.status;
    });
    assert.equal(g3, 'salvo');
    assert.match(String(await histDe('2026-08')), /^ERRO/, 'G3: antes de abrir de novo, nada no histórico');
    assert.deepEqual(await guardados(), [{ c: false, l: ['c0'] }], 'G3: a linha cortada ficou guardada antes de gravar o cadastro');
    await f.evaluate(() => vacHistoricoAuditoria.retomar());   /* o mesmo que roda ao abrir a página */
    assert.deepEqual(await histDe('2026-08'), ['c0'], 'G3: ao abrir de novo, a linha cortada vai para o histórico');
    assert.deepEqual(await guardados(), [], 'G3: nada fica guardado');
    console.log('ok G3 Administração: página fechada entre gravar o cadastro e arquivar; ao abrir de novo, c0 vai para o histórico');

    /* a mesma linha em dois lotes (duas tentativas da mesma gravação) entra uma vez; duas iguais no mesmo lote entram as duas */
    const mx = await f.evaluate(async () => {
      const y = { em: '2026-05-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'y' }, z = { ...y, codigo: 'z' }, pre = 'vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.';
      localStorage.setItem(pre + 'a1', JSON.stringify({ c: true, l: [y, z, z] })); localStorage.setItem(pre + 'a2', JSON.stringify({ c: true, l: [y, z] }));
      await vacHistoricoAuditoria.retomar();
    });
    assert.deepEqual(await histDe('2026-05'), ['y', 'z', 'z'], 'mesma linha em dois lotes conta pela maior quantidade de um lote');
    console.log('ok a mesma linha em dois lotes entra uma vez (maior quantidade de um lote: y uma vez, z duas)');

    /* R2: outra estação grava o mesmo arquivo do mês logo depois; o lote só sai do navegador quando a linha está no arquivo */
    const r2 = await f.evaluate(async () => {
      const mes = 'historico-auditoria_2026-04.jsonl', cw = FileSystemFileHandle.prototype.createWritable; let outra = 1;
      FileSystemFileHandle.prototype.createWritable = async function (...a) {
        const w = await cw.apply(this, a); if (this.name !== mes || !outra) return w;
        const fh = this, fecha = w.close.bind(w);
        w.close = async () => { await fecha(); if (outra-- > 0) { const o = await cw.call(fh); await o.write('{"em":"2026-04-01T10:00:00","codigo":"outra"}\n'); await o.close(); } };
        return w;
      };
      const ok = await vacHistoricoAuditoria.arquivar('cadastro', [{ em: '2026-04-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'r2' }]);
      const g1 = localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length;
      FileSystemFileHandle.prototype.createWritable = cw;
      await vacHistoricoAuditoria.retomar();
      return { ok, g1, g2: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.deepEqual(r2, { ok: false, g1: 1, g2: 0 }, 'R2: o lote fica até a linha estar no arquivo: ' + JSON.stringify(r2));
    assert.deepEqual(await histDe('2026-04'), ['outra', 'r2'], 'R2: a linha de cada estação fica no arquivo');
    console.log('ok R2 outra estação grava o mesmo mês: o lote fica guardado e a linha entra na tentativa seguinte');

    /* R5: 2.000 lotes guardados (pasta fora do ar por muito tempo) são gravados sem travar a página */
    const r5 = await f.evaluate(async () => {
      const pre = 'vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.';
      for (let i = 0; i < 2000; i++) localStorage.setItem(pre + 'm' + String(i).padStart(5, '0'), JSON.stringify({ c: true, l: [{ em: '2026-03-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'm' + i }] }));
      let maior = 0, ult = performance.now(); const t = setInterval(() => { const a = performance.now(); maior = Math.max(maior, a - ult); ult = a; }, 10);
      const t0 = performance.now(); await vacHistoricoAuditoria.retomar(); const ms = performance.now() - t0; clearInterval(t);
      const d = await Store.sub(CAD_BKP, false), n = (await (await (await d.getFileHandle('historico-auditoria_2026-03.jsonl')).getFile()).text()).trim().split('\n').length;
      return { ms: Math.round(ms), maior: Math.round(maior), n, sobra: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.equal(r5.n, 2000, 'R5: as 2.000 linhas foram gravadas: ' + JSON.stringify(r5));
    assert.equal(r5.sobra, 0, 'R5: nada fica guardado: ' + JSON.stringify(r5));
    assert.ok(r5.maior < 1500, 'R5: a página não fica travada (maior intervalo sem resposta ' + r5.maior + ' ms; antes, cerca de 8 s): ' + JSON.stringify(r5));
    console.log('ok R5 2.000 lotes gravados em ' + r5.ms + ' ms; maior intervalo sem resposta ' + r5.maior + ' ms');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  });
})().catch(e => { console.error(e); process.exit(1); });
