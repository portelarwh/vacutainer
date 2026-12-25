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
      const lotes = ${lotes.toString()}; globalThis.__vacHistEspera = 0;   /* a conferência seguinte, sem esperar 15 s */
      B.audit = Array.from({ length: 3000 }, (_, i) => ({ t: (i < 2 ? '2026-10-0' + (i + 1) : '2026-11-10') + 'T10:00:00.000Z', u: 'x' + i, a: 'a', d: '' })); await writeRemote((await readRemote()).lido);
      const rr = readRemote; let fora = true; readRemote = async () => { if (fora) throw new DOMException('A pasta não está acessível.', 'NotFoundError'); return rr(); };
      await commit('teste G1', b => { b.zzx = 1; }); await new Promise(r => setTimeout(r, 800));
      const ler = async () => { try { const d = await subDir(PAGE.backupDir); return (await (await (await d.getFileHandle('historico-auditoria_2026-10.jsonl')).getFile()).text()).trim().split('\\n').map(x => JSON.parse(x).u); } catch (e) { return 'ERRO ' + e.name; } };
      const antes = { pendente: ST.pending, hist: await ler(), lotes: lotes() };
      fora = false; readRemote = rr; await syncNow(true);
      let hist = null; for (let i = 0; i < 40; i++) { hist = await ler(); if (Array.isArray(hist)) break; await new Promise(r => setTimeout(r, 250)); }
      await vacHistoricoAuditoria.retomar();   /* conferência seguinte: o lote sai do navegador */
      const g1 = { pendente: ST.pending, hist, lotes: lotes() };
      /* G1b (juiz): a página sem a pasta desde o começo (modo local). A sincronização grava a base cortada; a linha não se perde */
      ST.mode = 'local'; await commit('teste G1b', b => { b.zzy = 1; }); await new Promise(r => setTimeout(r, 300));
      const local = { modo: ST.mode, pendente: ST.pending, lotes: lotes() };
      ST.mode = 'pasta'; await syncNow(true);
      let h2 = null; for (let i = 0; i < 40; i++) { h2 = await ler(); if (Array.isArray(h2) && h2.length >= 2) break; await new Promise(r => setTimeout(r, 250)); }
      await vacHistoricoAuditoria.retomar();
      return { antes, ...g1, local, h2, lotes2: lotes() };
    })()`);
    assert.equal(r.antes.pendente, true, 'G1: com a pasta fora do ar a alteração fica pendente: ' + JSON.stringify(r));
    assert.match(String(r.antes.hist), /^ERRO/, 'G1: nada no histórico antes de a base ser gravada: ' + JSON.stringify(r));
    assert.deepEqual(r.antes.lotes, [{ c: false, l: ['x0'] }], 'G1: a linha cortada ficou guardada (preparada) antes de gravar: ' + JSON.stringify(r));
    assert.equal(r.pendente, false, 'G1: a sincronização gravou: ' + JSON.stringify(r));
    assert.deepEqual(r.hist, ['x0'], 'G1: depois da sincronização a linha cortada vai para o histórico: ' + JSON.stringify(r));
    assert.deepEqual(r.lotes, [], 'G1: nada fica guardado: ' + JSON.stringify(r));
    assert.deepEqual([r.local.modo, r.local.pendente, r.local.lotes], ['local', true, [{ c: false, l: ['x1'] }]], 'G1b: sem a pasta, a linha cortada fica guardada: ' + JSON.stringify(r));
    assert.deepEqual([r.h2, r.lotes2], [['x0', 'x1'], []], 'G1b: depois da sincronização, x1 vai para o histórico e nada fica guardado: ' + JSON.stringify(r));
    console.log('ok G1 Waste: pasta fora ao gravar; depois da sincronização a linha cortada (x0) vai para o histórico');
    console.log('ok G1b Waste sem a pasta desde o começo (modo local): a sincronização grava a base e a linha cortada (x1) vai para o histórico');
  });

  /* G2 · Iniciativas: a releitura de confirmação falha (NotReadableError), a página relê e reaplica; a linha da 1ª gravação não se perde */
  await abrir('inic', 'Módulo Iniciativas / Ações', async f => {
    await f.waitForFunction(() => typeof Store !== 'undefined' && Store.dir && !Store.test && Store.baseFound !== false, null, ESPERA);
    const r = await f.evaluate(async () => {
      globalThis.__vacHistEspera = 0;
      const velhas = Array.from({ length: 5000 }, (_, i) => ({ em: (i < 2 ? '2026-06-0' + (i + 1) : '2026-11-10') + 'T10:00:00.000Z', por: 'Pessoa Fictícia', k: 'teste', acao: 'teste', id: 'v' + i, ref: 'r' + i }));
      const b = await Store.ler(); b.auditoria = velhas; await Store.escrever(b);
      while (Store.saving) await new Promise(r => setTimeout(r, 100));
      const esc = Store.escrever, ler = Store.ler; let falhas = 1, acabou = false;
      Store.escrever = async function (...a) { const x = await esc.apply(this, a); if (falhas > 0 && !a[2]) acabou = true; return x; };   /* só a escrita da base: a cópia do dia usa a mesma função, com o nome do arquivo */
      Store.ler = async function (...a) { if (acabou) { acabou = false; falhas--; throw new DOMException('O arquivo mudou durante a leitura.', 'NotReadableError'); } return ler.apply(this, a); };
      Store.commit({ k: '__teste-historico' }); clearTimeout(Store.t); await Store.save();
      for (let i = 0; i < 40 && Store.saving; i++) await new Promise(r => setTimeout(r, 100));
      Store.escrever = esc; Store.ler = ler;
      let L = null; for (let i = 0; i < 40; i++) { try { const d = await Store.sub(PAGE.backupDir, false); L = (await (await (await d.getFileHandle('historico-auditoria_2026-06.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).id); if (L.length >= 2) break; } catch (e) { L = 'ERRO ' + e.message; } await new Promise(r => setTimeout(r, 250)); }
      await vacHistoricoAuditoria.retomar();
      let L2; try { const d = await Store.sub(PAGE.backupDir, false); L2 = (await (await (await d.getFileHandle('historico-auditoria_2026-06.jsonl')).getFile()).text()).trim().split('\n').map(x => JSON.parse(x).id); } catch (e) { L2 = 'ERRO ' + e.message; }
      const aud = (await Store.ler()).auditoria || [], naBase = aud.map(a => a.id).filter(x => /^v[0-9]+$/.test(x));
      return { falhas, fila: Store.queue.length, hist: L, hist2: L2, linhas: aud.filter(a => /__teste-historico/.test(JSON.stringify(a))).length, n: aud.length, naBase: naBase.slice(0, 2), todas: Array.isArray(L2) ? L2.concat(naBase) : [], guardados: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.equal(r.falhas, 0, 'G2: a releitura de confirmação falhou uma vez: ' + JSON.stringify(r));
    assert.equal(r.fila, 0, 'G2: a operação foi gravada: ' + JSON.stringify(r));
    /* 3.2.228: a reaplicação depois da confirmação que falha não repete a linha do commit na auditoria (antes eram 2 linhas e saíam v0 e v1).
       Uma linha só, 5000 registros: sai só v0, que vai para o histórico; v1 continua na base. Toda velha está na base ou no histórico, uma vez só. */
    const { todas, ...rr } = r;
    assert.equal(r.linhas, 1, 'G2: a linha do commit entra uma vez só na auditoria: ' + JSON.stringify(rr));
    assert.deepEqual([r.hist, r.hist2], [['v0'], ['v0']], 'G2: a linha cortada (v0) vai para o histórico, também depois do retomar: ' + JSON.stringify(rr));
    assert.deepEqual([r.n, r.naBase], [5000, ['v1', 'v2']], 'G2: v1 continua na base: ' + JSON.stringify(rr));
    assert.deepEqual([todas.length, new Set(todas).size], [4999 + 1, 5000], 'G2: das 5000 velhas, nenhuma some nem se repete entre a base e o histórico: ' + JSON.stringify(rr));
    assert.equal(r.guardados, 0, 'G2: nada fica guardado: ' + JSON.stringify(r));
    console.log('ok G2 Iniciativas: releitura de confirmação que falha não perde a linha cortada (v0 no histórico, v1 na base) nem repete a do commit');
  });

  /* G3, maior quantidade por lote, R2 e R5 · Administração */
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Store.mode === 'pasta' && Cad.base && Cad.fonte === 'pasta', null, ESPERA);
    await f.evaluate(async () => {
      globalThis.__vacHistEspera = 0;
      const h = await Store.dir.getFileHandle(CAD_FILE), doc = JSON.parse(await (await h.getFile()).text());
      doc.auditoria = Array.from({ length: CAD_AUD_MAX }, (_, i) => ({ em: (i < 2 ? '2026-08-0' + (i + 1) : '2026-11-10') + 'T10:00:00', por: 'Pessoa Fictícia', acao: 'edição', tipo: 'linhas', codigo: 'c' + i, campo: null, antes: null, depois: null, motivo: null }));
      const eu = (doc.usuarios || []).find(u => String(u.codigo) === '9099'); if (eu) eu.perfil = 'ADMIN';
      const w = await h.createWritable(); await w.write(JSON.stringify(doc)); await w.close(); Cad.mod = 0; await Cad.ler();
      if (!Lock.ok()) Lock.on(Cad.D.seguranca && Cad.D.seguranca.senhaHash);
    });
    const histDe = mes => f.evaluate(async m => { try { const d = await Store.sub(CAD_BKP, false); return (await (await (await d.getFileHandle('historico-auditoria_' + m + '.jsonl')).getFile()).text()).trim().split('\n').map(x => { try { return JSON.parse(x).codigo; } catch (e) { return x; } }); } catch (e) { return 'ERRO ' + e.name; } }, mes);
    const guardados = () => f.evaluate(`(${lotes.toString()})()`);

    /* G3: a página fecha entre gravar o cadastro e arquivar (aqui: arquivarCortadas não roda); ao abrir de novo, a linha vai para o histórico */
    /* a conferência da abertura (4 s depois de carregar) já é o "abrir de novo": passa antes, para não cair no meio do caso */
    await f.evaluate(async () => { await new Promise(r => setTimeout(r, 4000)); await vacHistoricoAuditoria.retomar(); });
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
    await f.evaluate(async () => { await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar(); });   /* o mesmo que roda ao abrir a página; a 2ª é a conferência */
    assert.deepEqual(await histDe('2026-08'), ['c0'], 'G3: ao abrir de novo, a linha cortada vai para o histórico');
    assert.deepEqual(await guardados(), [], 'G3: nada fica guardado');
    console.log('ok G3 Administração: página fechada entre gravar o cadastro e arquivar; ao abrir de novo, c0 vai para o histórico');

    /* a mesma linha em dois lotes (duas tentativas da mesma gravação) entra uma vez; duas iguais no mesmo lote entram as duas */
    const mx = await f.evaluate(async () => {
      const y = { em: '2026-05-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'y' }, z = { ...y, codigo: 'z' }, pre = 'vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.';
      localStorage.setItem(pre + 'a1', JSON.stringify({ c: true, l: [y, z, z] })); localStorage.setItem(pre + 'a2', JSON.stringify({ c: true, l: [y, z] }));
      await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar();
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
      await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar();
      return { ok, g1, g2: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.deepEqual(r2, { ok: false, g1: 1, g2: 0 }, 'R2: o lote fica até a linha estar no arquivo: ' + JSON.stringify(r2));
    assert.deepEqual(await histDe('2026-04'), ['outra', 'r2'], 'R2: a linha de cada estação fica no arquivo');
    console.log('ok R2 outra estação grava o mesmo mês: o lote fica guardado e a linha entra na tentativa seguinte');

    /* R2b (juiz): outra estação leu o arquivo antes e grava depois da minha releitura (a linha some do arquivo). O lote só sai do navegador
       numa conferência seguinte que acha a linha; aqui ela é gravada de novo */
    const r2b = await f.evaluate(async () => {
      globalThis.__vacHistEspera = 400;
      const d = await Store.sub(CAD_BKP, false), mes = 'historico-auditoria_2026-01.jsonl', n = () => localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length;
      const ok = await vacHistoricoAuditoria.arquivar('cadastro', [{ em: '2026-01-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'r2b' }]);
      const g1 = n(); const w = await (await d.getFileHandle(mes)).createWritable(); await w.write('{"em":"2026-01-01T10:00:00","codigo":"velha"}\n'); await w.close();   /* a gravação da outra estação, sem r2b */
      for (let i = 0; i < 40 && n(); i++) await new Promise(r => setTimeout(r, 200));
      globalThis.__vacHistEspera = 0;
      return { ok, g1, g2: n() };
    });
    assert.deepEqual(r2b, { ok: true, g1: 1, g2: 0 }, 'R2b: o lote espera a conferência seguinte: ' + JSON.stringify(r2b));
    assert.deepEqual(await histDe('2026-01'), ['velha', 'r2b'], 'R2b: a linha apagada pela outra estação foi gravada de novo');
    console.log('ok R2b outra estação apaga a linha depois da releitura: a conferência seguinte grava de novo antes de tirar o lote');

    /* M (juiz): navegador sem espaço. O lote fica na memória da página e segue a mesma regra: não confirmado, é resolvido pela base */
    const m = await f.evaluate(async () => {
      const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).includes('historicoAuditoria.lote')) throw new DOMException('cheio', 'QuotaExceededError'); return si.call(this, k, v); };
      try {
        const L = vacHistoricoAuditoria.preparar('cadastro', [{ em: '2026-02-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'mm' }]);
        await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar();   /* sem confirmar (a releitura falhou): a linha não está na base */
        return { mem: !!(L && L.m), aviso: [...document.querySelectorAll('[role=alert], #toasts *')].some(e => /sem espaço/.test(e.textContent)) };
      } finally { Storage.prototype.setItem = si; }
    });
    assert.deepEqual(m, { mem: true, aviso: true }, 'M: sem espaço, o lote fica na memória, com aviso: ' + JSON.stringify(m));
    assert.deepEqual(await histDe('2026-02'), ['mm'], 'M: o lote da memória, não confirmado, foi resolvido pela base e gravado');
    console.log('ok M navegador sem espaço: o lote fica na memória da página, com aviso, e é gravado depois de resolvido pela base');

    /* R5: 2.000 lotes guardados (pasta fora do ar por muito tempo) são gravados sem travar a página */
    const r5 = await f.evaluate(async () => {
      const pre = 'vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.';
      for (let i = 0; i < 2000; i++) localStorage.setItem(pre + 'm' + String(i).padStart(5, '0'), JSON.stringify({ c: true, l: [{ em: '2026-03-10T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'm' + i }] }));
      let maior = 0, ult = performance.now(); const t = setInterval(() => { const a = performance.now(); maior = Math.max(maior, a - ult); ult = a; }, 10);
      const t0 = performance.now(); await vacHistoricoAuditoria.retomar(); const ms = performance.now() - t0; await vacHistoricoAuditoria.retomar(); clearInterval(t);
      const d = await Store.sub(CAD_BKP, false), n = (await (await (await d.getFileHandle('historico-auditoria_2026-03.jsonl')).getFile()).text()).trim().split('\n').length;
      return { ms: Math.round(ms), maior: Math.round(maior), n, sobra: localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length };
    });
    assert.equal(r5.n, 2000, 'R5: as 2.000 linhas foram gravadas: ' + JSON.stringify(r5));
    assert.equal(r5.sobra, 0, 'R5: nada fica guardado: ' + JSON.stringify(r5));
    assert.ok(r5.maior < 1500, 'R5: a página não fica travada (maior intervalo sem resposta ' + r5.maior + ' ms; antes, cerca de 8 s): ' + JSON.stringify(r5));
    console.log('ok R5 2.000 lotes gravados em ' + r5.ms + ' ms; maior intervalo sem resposta ' + r5.maior + ' ms');

    /* FILA-CHAVES: com 2.000 chaves no navegador, olhar as abas abertas e as reservas não trava a página (era de 1 a 5 s por leitura, a cada 5 s) */
    const fc = await f.evaluate(() => {
      for (let i = 0; i < 2000; i++) localStorage.setItem('vac.teste-chaves.' + i, 'x');
      const F = vacFila('portal'), t = performance.now(); F.vivas(); F.reservas(); const ms = performance.now() - t;
      for (let i = 0; i < 2000; i++) localStorage.removeItem('vac.teste-chaves.' + i);
      return Math.round(ms);
    });
    assert.ok(fc < 500, 'FILA-CHAVES: abas e reservas lidas sem travar a página (' + fc + ' ms)');
    console.log('ok FILA-CHAVES abas e reservas com 2.000 chaves em ' + fc + ' ms');

    /* A1 (juiz da coordenação). Hoje 2026-11-15: guarda 12 meses, a partir de 2025-11. Linha de mês anterior não é gravada (a limpeza apagaria o
       arquivo logo depois) e o lote sai; lote misto grava só a recente; o mês do limite fica; linha sem data vai para o arquivo sem-data */
    const ret = await f.evaluate(async () => {
      globalThis.__vacHistEspera = 0;
      const d = await Store.sub(CAD_BKP, false), x = (em, c) => ({ em, por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: c }), n = () => localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length;
      const nomes = async () => { const L = []; for await (const [k] of d.entries()) if (/^historico-auditoria_/.test(k)) L.push(k); return L.sort(); };
      const ok1 = await vacHistoricoAuditoria.arquivar('cadastro', [x('2025-10-10T10:00:00', 'velha')]); await vacHistoricoAuditoria.retomar(); const s1 = n();
      const ok2 = await vacHistoricoAuditoria.arquivar('cadastro', [x('2025-09-01T10:00:00', 'velha2'), x('2026-06-10T10:00:00', 'recente'), x('2025-11-01T00:00:00', 'limite'), { por: 'Pessoa Original', codigo: 'semdata' }]);
      await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar();
      return { ok1, s1, ok2, s2: n(), nomes: await nomes() };
    });
    assert.deepEqual([ret.ok1, ret.s1], [true, 0], 'A1: lote só com linha além de 12 meses sai do navegador (antes ficava para sempre): ' + JSON.stringify(ret));
    assert.deepEqual([ret.ok2, ret.s2], [true, 0], 'A1: lote misto sai depois da conferência: ' + JSON.stringify(ret));
    assert.ok(!ret.nomes.some(k => /2025-(09|10)/.test(k)) && ret.nomes.includes('historico-auditoria_2025-11.jsonl') && ret.nomes.includes('historico-auditoria_sem-data.jsonl'), 'A1: nada além de 12 meses; o mês do limite e o sem data ficam: ' + JSON.stringify(ret.nomes));
    assert.deepEqual(await histDe('2026-06'), ['recente'], 'A1: a linha recente do lote misto foi gravada');
    assert.deepEqual(await histDe('2025-11'), ['limite'], 'A1: a linha do mês do limite foi gravada');
    console.log('ok A1 linha além de 12 meses não é gravada e o lote sai; lote misto grava a recente; o mês do limite e a linha sem data ficam');

    /* navegador totalmente cheio: a marca da conferência não cabe, mas o lote sai na conferência seguinte (hora guardada na página) */
    const cheio = await f.evaluate(async () => {
      globalThis.__vacHistEspera = 0;
      const pre = 'vac.historicoAuditoria.lote.' + encodeURIComponent('portal|cadastro') + '.';
      localStorage.setItem(pre + 'cheio', JSON.stringify({ c: true, l: [{ em: '2026-07-20T10:00:00', por: 'Pessoa Original', acao: 'edição', tipo: 'linhas', codigo: 'cheio' }] }));
      const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (String(k).includes('historicoAuditoria.lote')) throw new DOMException('cheio', 'QuotaExceededError'); return si.call(this, k, v); };
      try { await vacHistoricoAuditoria.retomar(); await vacHistoricoAuditoria.retomar(); } finally { Storage.prototype.setItem = si; }
      return localStorage.chaves().filter(k => k.startsWith('vac.historicoAuditoria.lote.')).length;
    });
    assert.equal(cheio, 0, 'navegador cheio: o lote gravado sai na conferência seguinte');
    console.log('ok navegador totalmente cheio: o lote gravado sai na conferência seguinte');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  });
})().catch(e => { console.error(e); process.exit(1); });
