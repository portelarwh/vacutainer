// Waste (WASTE-CONFERE, 25/12/2026): toda gravação da base confere o arquivo no instante da escrita (vacEscreverSeLido). Se outra estação gravou depois da
// última leitura, nada é escrito por cima: a base é relida e a alteração (ou a fila) é reaplicada, até 3 vezes; depois espera na fila, com aviso. Base que
// sumiu da pasta não é recriada (contrato 3). Duas estações na mesma pasta fictícia (OPFS), gravando pelo formulário da tela. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const falhas = [], ARQ = 'perdas-base.json', caso = async (n, f) => { try { await calmo(); await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\n+/g, ' ').slice(0, 600)); } finally { await A.f.evaluate(() => { if (window.__cwO) FileSystemFileHandle.prototype.createWritable = __cwO; }); } };
    for (const x of [A, B]) { await x.f.waitForFunction(() => ST.mode === 'pasta' && !ST.gravando && !ST.pending);
      await x.f.evaluate(ARQ => { window.confirm = () => true; window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.__dl = []; downloadJSON = (o, n) => { __dl.push(n); };
        window.__pausa = ms => new Promise(r => setTimeout(r, ms)); window.__fh = c => parent.fixtureDir.getFileHandle(ARQ, { create: !!c });
        window.__livre = async () => { for (let i = 0; i < 300 && ST.gravando; i++) await __pausa(50); };
        /* pela tela: abre o formulário de comentário da ordem, escreve e clica em Salvar */
        window.__tela = async (o, txt) => { openOrder(o); commentForm(o, ''); document.querySelector('#cmTxt').value = txt; document.querySelector('#cmSave').click(); await __pausa(30); await __livre(); closeModals(); };
        window.__estado = () => ({ fila: WF.Q.length, pend: !!ST.pending, err: ST.err || '', av: __av.join(' | '), nao: WF.nao.length, sumiu: (document.querySelector('#sumiu') || {}).innerText || '' });
        /* no instante em que a página abre a base para escrever, outra estação grava (vezes seguidas) */
        window.__naEscrita = (troca, vezes = 1) => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
          P.createWritable = async function (...a) { if (this.name !== ARQ || __entrou >= vezes) return cw.apply(this, a); __entrou++; const n = await troca(await (await this.getFile()).text()); await __pausa(20); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; };
        window.__outra = t => { const b = JSON.parse(t); b.rev++; b.updatedAt = new Date().toISOString(); b.updatedBy = 'Outra Pessoa Fictícia'; b.comments.push({ id: 'outra' + b.rev, ordem: '900', tipo: 'comentário', texto: 'outra ' + b.rev, user: 'Outra Pessoa Fictícia', data: b.updatedAt, ativo: true }); b.audit.push({ t: b.updatedAt, u: 'Outra Pessoa Fictícia', uid: 'zz9', a: 'Comentário', d: 'ordem 900' }); return JSON.stringify(b); };
      }, ARQ); }
    const ler = () => A.p.evaluate(a => __ler(a), ARQ), tem = (d, t) => d.comments.filter(c => c.texto === t).length, poe = d => A.f.evaluate(async t => { const w = await (await __fh(true)).createWritable(); await w.write(t); await w.close(); }, JSON.stringify(d));
    const calmo = async () => { for (const x of [A, B, A]) await x.f.evaluate(async () => { for (let i = 0; i < 40; i++) { await syncNow(true); if (!ST.pending && !WF.pend()) break; await __pausa(150); } __av.length = 0; }); };
    const ordem = await A.f.evaluate(() => B.rows[0].ordem);

    await caso('B grava pela tela entre a última leitura de A e a escrita de A: os dois comentários ficam, uma vez cada, sem aviso de perda', async () => {
      await A.f.evaluate(() => { const o = writeRemote; writeRemote = async (...a) => { writeRemote = o; parent.__pausa = 1; while (parent.__pausa) await __pausa(5); return o(...a); }; });
      const g = A.f.evaluate(o => __tela(o, 'comum de A'), ordem); await A.p.waitForFunction(() => window.__pausa === 1); await B.f.evaluate(o => __tela(o, 'comum de B'), ordem); assert.equal(tem(await ler(), 'comum de B'), 1);
      await A.p.evaluate(() => { window.__pausa = 0; }); await g; const d = await ler(); assert.deepEqual([tem(d, 'comum de B'), tem(d, 'comum de A')], [1, 1], 'gravação de B perdida na pasta');
      const e = await A.f.evaluate(() => __estado()); assert.deepEqual([e.fila, e.pend, e.err, e.nao, e.sumiu], [0, false, '', 0, '']); await B.f.evaluate(() => syncNow(true)); assert.equal(await B.f.evaluate(() => __estado().sumiu), ''); });
    await caso('outra estação grava enquanto o arquivo é escrito: os dois ficam', async () => {
      const r = await A.f.evaluate(async o => { __naEscrita(__outra); const n = B.rev; await __tela(o, 'no meio'); return { n, entrou: __entrou, ...__estado() }; }, ordem), d = await ler();
      assert.equal(r.entrou, 1); assert.deepEqual([tem(d, 'outra ' + (r.n + 1)), tem(d, 'no meio'), d.rev, d.audit.filter(a => a.a === 'Comentário' && a.t === d.updatedAt).length], [1, 1, r.n + 2, 1]); assert.deepEqual([r.fila, r.pend, r.err, r.sumiu], [0, false, '', '']); });
    await caso('só a data do arquivo muda (mesmo conteúdo): grava uma vez, sem aviso', async () => {
      const r = await A.f.evaluate(async o => { __naEscrita(t => t); const n = B.rev; await __tela(o, 'so data'); return { n, ...__estado() }; }, ordem), d = await ler(); assert.deepEqual([tem(d, 'so data'), d.rev, r.fila, r.err], [1, r.n + 1, 0, '']); });
    await caso('outra estação grava nas 3 tentativas: nada dela se perde, a alteração espera na fila com o motivo e entra sozinha depois', async () => {
      const r = await A.f.evaluate(async o => { __naEscrita(__outra, 3); const n = B.rev; await __tela(o, 'disputa'); return { n, entrou: __entrou, ...__estado() }; }, ordem), d = await ler();
      assert.equal(r.entrou, 3); assert.deepEqual([1, 2, 3].map(k => tem(d, 'outra ' + (r.n + k))), [1, 1, 1]); assert.equal(tem(d, 'disputa'), 0); assert.deepEqual([r.fila, r.pend], [1, true]); assert.match(r.err, /Outra estação gravou na base 3 vezes/); assert.match(r.av, /Outra estação gravou na base 3 vezes/);
      await A.f.waitForFunction(() => !ST.pending && !WF.Q.length, null, { timeout: 30000 }); const e = await ler(); assert.equal(tem(e, 'disputa'), 1); const f = await A.f.evaluate(() => __estado()); assert.deepEqual([f.err, f.sumiu], ['', '']); });
    await caso('fila de quando a pasta estava fora: outra estação grava na hora da escrita da fila; os dois ficam', async () => {
      const r = await A.f.evaluate(async o => { const rr = readRemote, sn = syncNow; readRemote = async () => { throw new Error('fora'); }; syncNow = async () => { }; /* fora também para a conferência automática (4 s e 15 s depois de gravar), que lê por outro caminho e gravava a fila antes da conta */ await __tela(o, 'fila 1'); await __tela(o, 'fila 2'); readRemote = rr; syncNow = sn; const q = WF.Q.length, n = B.rev - 2; __naEscrita(__outra); await syncNow(true); return { q, n, entrou: __entrou, ...__estado() }; }, ordem), d = await ler();
      assert.deepEqual([r.q, r.entrou], [2, 1]); assert.deepEqual([tem(d, 'outra ' + (r.n + 1)), tem(d, 'fila 1'), tem(d, 'fila 2')], [1, 1, 1], JSON.stringify(r)); assert.deepEqual([r.fila, r.pend, r.err, r.nao, r.sumiu], [0, false, '', 0, '']); });
    await caso('os dois mudam o mesmo comentário no instante da escrita: o da outra estação fica, nada é gravado por cima e a pessoa escolhe', async () => {
      const r = await A.f.evaluate(async o => { await __tela(o, 'alvo'); const c = B.comments.find(x => x.texto === 'alvo'); __naEscrita(t => { const b = JSON.parse(__outra(t)), x = b.comments.find(y => y.id === c.id); x.texto = 'alvo mudado pela outra'; return JSON.stringify(b); });
        openOrder(o); commentForm(o, c.comp || '', c.id); document.querySelector('#cmTxt').value = 'alvo mudado por A'; document.querySelector('#cmSave').click(); await __pausa(30); await __livre(); const aberto = !!document.querySelector('#cmTxt'); closeModals(); return { aberto, tela: B.comments.find(x => x.id === c.id).texto, ...__estado() }; }, ordem), d = await ler();
      assert.deepEqual([tem(d, 'alvo mudado pela outra'), tem(d, 'alvo mudado por A')], [1, 0]); assert.deepEqual([r.aberto, r.tela, r.fila, r.pend], [true, 'alvo mudado pela outra', 0, false], JSON.stringify(r)); });
    await caso('a base some da pasta depois da última leitura: não é recriada; a alteração fica na fila com o motivo e entra quando ela volta', async () => { const antes = await ler();
      const r = await A.f.evaluate(async ([o, ARQ]) => { const w = writeRemote; writeRemote = async (...a) => { writeRemote = w; await parent.fixtureDir.removeEntry(ARQ); return w(...a); }; await __tela(o, 'sumida'); const ha = async () => { try { return (await (await __fh()).getFile()).size; } catch (e) { return 'ausente'; } }; const h1 = await ha(), e1 = __estado(); await syncNow(true); return { h1, e1, h2: await ha(), e2: __estado() }; }, [ordem, ARQ]);
      assert.deepEqual([r.h1, r.e1.fila, r.e1.pend, r.h2, r.e2.fila], ['ausente', 1, true, 'ausente', 1], JSON.stringify(r)); assert.match(r.e1.err, /sumiu da pasta/); assert.match(r.e1.av, /sumiu da pasta/); assert.match(r.e2.err, /sumiu da pasta/);
      await poe(antes); await calmo(); const d = await ler(); assert.equal(tem(d, 'sumida'), 1); assert.equal(d.comments.length, antes.comments.length + 1); assert.equal(await A.f.evaluate(() => ST.err || ''), ''); });
    await caso('sem erro de JavaScript', async () => { assert.deepEqual([...A.erros, ...B.erros], []); });
    if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok waste-grava-conferida');
  });
})().catch(e => { console.error(e.message); process.exit(1); });
