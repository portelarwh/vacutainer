// PROD-PEND-PASTA e PROD-RETENTA (juízes da ORD-PEND r3/r4, 23-24/12/2026). Pendência da Produção guardada no navegador.
//   R  depois de um erro de gravação, a Produção tenta de novo sozinha (antes: só no botão, na edição seguinte ou num flush).
//   a  criar a base numa pasta vazia não leva a alteração ainda não gravada da pasta de origem; ela fica guardada para a origem.
//   b  duas abas em pastas diferentes: a gravação de uma não apaga a pendência da outra.
//   d  sem espaço no IndexedDB: o aviso não diz que as alterações "continuam guardadas neste navegador".
//   e  religar a mesma pasta depois de uma falha: um flush com a janela da pendência aberta não diz "salvo" nem apaga a pendência sem gravá-la.
//   f  a pendência do modo local guarda e mostra o nome da última pasta.
//   g  "Gravar agora" de uma pendência guardada à parte não troca a pendência atual de outra aba.
// r2 (juiz, 24/12/2026):
//   1  base trocada, "Gravar na base que está agora na pasta", salvo: a pendência sai (antes, todo F5 mandava redigitar).
//   2  close() grava e lança erro: a nova tentativa confere a gravação e não reaplica (antes, a alteração entrava duas vezes).
//   3  pendência de uma aba que fechou, mesma pasta: a gravação desta aba não a apaga.
//   4  pendência de uma aba que fechou; esta aba cria a base numa pasta vazia com os dados dela: a outra pendência fica.
//   5  pendência do modo local de uma aba que fechou: continua oferecida ao conectar.
//   P3 F5 depois de um close() que gravou: a pendência que já está na base não é avisada.
// r3 (juiz, 24/12/2026):
//   P1-1 gravação falha; religar não lê a base (aguardando); a leitura volta; janela fechada no X; outra edição: a primeira não some.
//   P1-2 modo local, conecta a pasta, X, outra edição: a pendência local não some.
//   P2-1 "Gravar agora" com o navegador sem espaço: a pendência não some.
//   P2-2 backup mais velho restaurado depois da pendência: ela é oferecida (os IDs ficam na auditoria, o valor não).
//   P3a pendência antiga sem id e edição nova: as duas ficam guardadas.
// O que está guardado é lido direto do IndexedDB (prod-pend-util.cjs): o teste vale antes e depois do armazém da 3.2.230.
// Pastas fictícias (OPFS): a da estação, "p2" com outra base e "p6" só com o cadastro. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
const { prepara } = require('./prod-pend-util.cjs');
(async () => {
  await duas('oee', 'Módulo Produção', async (A, B) => {
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    await A.f.evaluate(async () => {
      const r = await parent.showDirectoryPicker(), b1 = await r.getDirectoryHandle('00. Bases');
      const nova = async (q, base) => { const rq = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio-p' + q, { create: true }), bq = await rq.getDirectoryHandle('00. Bases', { create: true });
        const cp = async (n, f) => { const t = await (await (await b1.getFileHandle(n)).getFile()).text(); const w = await (await bq.getFileHandle(n, { create: true })).createWritable(); await w.write(f ? f(t) : t); await w.close(); };
        await cp('vacutainer-cadastros.json'); if (base) await cp('oee-vacutainer-base.json', t => { const b = JSON.parse(t); b.baseId = 'base-p' + q; b.saveId = 'sv-p' + q; b.auditLog = []; return JSON.stringify(b); }); return rq; };
      window.__D = { 1: r, 2: await nova(2, true), 6: await nova(6, false) };
    });
    await B.f.evaluate(async () => { const o = await navigator.storage.getDirectory(); window.__D = { 2: await o.getDirectoryHandle('Somente-Ficticio-p2') }; });

    /* R · tenta de novo sozinha */
    const rR = await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzR1'); await __Y.dorme(2500); const st = Store.S.status; __Y.falha(false); await __Y.dorme(20000);
      return { st, gravou: await __Y.naBase(__D[1], 'zzR1'), st2: Store.S.status, dirty: Store.S.dirty }; });
    caso(rR.st === 'erro' && rR.gravou && !rR.dirty, 'R depois de um erro de gravação, a Produção tenta de novo sozinha (20 s sem tocar)', JSON.stringify(rR));

    /* e · religar a mesma pasta depois de uma falha; flush com a janela aberta */
    const rE = await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzE1'); await __Y.dorme(2500); const st = Store.S.status;
      await __Y.conecta(__D[1]); const j = !!__Y.janela(); __Y.falha(false); await Store.flush().catch(() => { }); await __Y.dorme(300);
      const r = { st, j, st2: Store.S.status, naBase: await __Y.naBase(__D[1], 'zzE1'), guardado: await __Y.guardado('zzE1') }; await __Y.limpa(); return r; });
    caso(rE.st === 'erro' && rE.j && (rE.naBase || (rE.guardado && rE.st2 !== 'salvo')), 'e religar a mesma pasta depois de uma falha: flush com a janela aberta não diz "salvo" nem apaga a pendência sem gravá-la', JSON.stringify(rE));

    /* g · "Gravar agora" de uma guardada à parte não troca a pendência atual de outra aba */
    const rG = await A.f.evaluate(async () => { await __Y.limpa(); await __Y.morta('pasta', 'zzG1', '2026-11-15T14:00:00.000Z'); const L = await __Y.guardaTudo(), p1 = L.find(x => x[0] === 'pending')[1];
      const db = JSON.parse(JSON.stringify(p1.db)); db.auditLog = db.auditLog.filter(a => a.entityId !== 'zzG1').concat([{ id: 'a-zzG2', ts: '2026-11-15T14:10:00.000Z', user: 'Pessoa Fictícia A', action: 'edição', entity: 'prova', entityId: 'zzG2', field: 'x', before: '', after: '1', dbVersion: Store.S.baseVersion + 1 }]);
      const k = p1.baseId + '|' + (p1.pastaId || '') + '#2026-11-15T14:10:00.000Z'; await __Y.repoe([['pending.outras', { [k]: Object.assign({}, p1, { db, at: '2026-11-15T14:10:00.000Z' }) }]]);
      __Y.falha(true); await __Y.conecta(__D[1]); const j = !!__Y.janela(); await __Y.aplica(); await __Y.dorme(300);
      const r = { j, g1: await __Y.guardado('zzG1'), g2: await __Y.guardado('zzG2') }; __Y.falha(false); await Store.flush().catch(() => { }); await __Y.limpa(); return r; });
    caso(rG.j && rG.g1 && rG.g2, 'g "Gravar agora" de uma pendência guardada à parte não troca a pendência atual de outra aba (as duas ficam)', JSON.stringify(rG));

    /* d · sem espaço no IndexedDB */
    const rD = await A.f.evaluate(async () => { await __Y.limpa(); __Y.cota(true);
      __Y.falha(true); await __Y.edita('zzD1'); await __Y.dorme(600); const st = Store.S.status, err = Store.S.error || '', banner = ((document.querySelector('#banner') || {}).textContent || '');
      __Y.cota(false); __Y.falha(false); await Store.flush().catch(() => { }); await __Y.limpa(); return { st, err, banner: banner.slice(0, 300) }; });
    caso(rD.st === 'erro' && !/continuam guardadas neste navegador/.test(rD.banner + rD.err) && /sem espaço/i.test(rD.banner + rD.err), 'd sem espaço no IndexedDB: o aviso diz que não foi guardada neste navegador', JSON.stringify(rD));

    /* f · pendência do modo local com o nome da última pasta */
    const rF = await A.f.evaluate(async () => { await __Y.limpa(); const nome = Store.S.backend.dir.name; Store.S.mode = 'local'; await __Y.edita('zzF1'); await __Y.dorme(600); const p = ((await __Y.pends()).find(x => JSON.stringify(x.v).includes('zzF1')) || {}).v;
      Store.S.dirty = false; await __Y.conecta(__D[1]); const j = __Y.janela(), txt = j ? (j.querySelector('[data-vac-pend-local]') || {}).textContent || '' : '';
      const r = { modo: p && p.mode, pasta: p && p.pasta, nome, mostra: txt.includes(nome), txt: txt.slice(0, 200) }; await __Y.limpa(); return r; });
    caso(rF.modo === 'local' && rF.pasta === rF.nome && rF.mostra, 'f a pendência do modo local guarda e mostra o nome da última pasta', JSON.stringify(rF));

    /* b · duas abas em pastas diferentes */
    await B.f.evaluate(async () => { await __Y.conecta(__D[2]); document.querySelectorAll('.overlay').forEach(o => o.remove()); });
    await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzB1'); await __Y.dorme(2500); });
    const rB2 = await B.f.evaluate(async () => { await __Y.edita('zzB2'); await __Y.dorme(800); return { st: Store.S.status, base: Store.S.db.baseId, gravou: await __Y.naBase(__D[2], 'zzB2') }; });
    const rB = await A.f.evaluate(async () => { const r = { guardado: await __Y.guardado('zzB1') }; __Y.falha(false); await Store.flush().catch(() => { }); await __Y.limpa(); return r; });
    caso(rB2.gravou && rB.guardado, 'b duas abas em pastas diferentes: a gravação de uma não apaga a pendência da outra', JSON.stringify({ rB2, rB }));

    /* a · criar a base numa pasta vazia não leva a pendência da origem */
    const rA = await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzA1'); await __Y.dorme(2500); const st = Store.S.status; __Y.falha(false);
      await __Y.conecta(__D[6]); document.querySelectorAll('.overlay').forEach(o => o.remove());
      const r = { st, criou: !!(Store.S.mode === 'pasta' && Store.S.backend.dir.name === 'Somente-Ficticio-p6'), naNova: await __Y.naBase(__D[6], 'zzA1'), guardado: await __Y.guardado('zzA1') };
      await __Y.conecta(__D[1]); const j = __Y.janela(); r.volta = !!j; await __Y.limpa(); return r; });
    caso(rA.st === 'erro' && rA.criou && !rA.naNova && rA.guardado && rA.volta, 'a criar a base numa pasta vazia não leva a alteração não gravada da origem; ela fica guardada e volta na origem', JSON.stringify(rA));
    /* P1-1 */
    const p11 = await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzP11a'); await Store.startAwaiting(Store.S.db, __D[1]); __Y.falha(false);
      await __Y.conecta(__D[1]); const j = await __Y.fechaX(); await __Y.edita('zzP11b'); await __Y.dorme(800);
      const r = { j, b: await __Y.naBase(__D[1], 'zzP11b'), a: await __Y.guardado('zzP11a') || await __Y.naBase(__D[1], 'zzP11a') }; await __Y.limpa(); return r; });
    caso(p11.j && p11.b && p11.a, 'P1-1 gravação falha, religar sem ler, a leitura volta, X, outra edição: a primeira não some', JSON.stringify(p11));
    /* P1-2 */
    const p12 = await A.f.evaluate(async () => { await __Y.limpa(); await Store.startLocal(Store.S.db); await __Y.edita('zzP12a');
      await __Y.conecta(__D[1]); const j = await __Y.fechaX(); await __Y.edita('zzP12b'); await __Y.dorme(800);
      const r = { j, b: await __Y.naBase(__D[1], 'zzP12b'), a: await __Y.guardado('zzP12a') }; await __Y.limpa(); return r; });
    caso(p12.j && p12.b && p12.a, 'P1-2 modo local, conecta a pasta, X, outra edição: a pendência local não some', JSON.stringify(p12));
    /* P2-1 */
    const p21 = await A.f.evaluate(async () => { await __Y.limpa(); __Y.falha(true); await __Y.edita('zzP21'); __Y.falha(false); await __Y.conecta(__D[1]); const x = await __Y.fechaX();
      await __Y.conecta(__D[1]); __Y.cota(true); const ap = await __Y.aplica(); __Y.cota(false); await __Y.dorme(300);
      const r = { x, ap, guardado: await __Y.guardado('zzP21') || await __Y.naBase(__D[1], 'zzP21') }; document.querySelectorAll('.overlay').forEach(o => o.remove()); await __Y.limpa(); return r; });
    caso(p21.x && p21.ap && p21.guardado, 'P2-1 "Gravar agora" sem espaço no navegador: a pendência não some', JSON.stringify(p21));
    /* P2-2 */
    const p22 = await A.f.evaluate(async () => { await __Y.limpa(); await Store.manualBackup(); await __Y.dorme(300); const L = await Store.listBackups(), n = L[0] && (L[0].name || L[0]);
      top.__g.closeErro = true; await __Y.nota('zzP22'); await __Y.dorme(600); const p0 = await __Y.guardaTudo(), temPend = JSON.stringify(p0).includes('zzP22');
      let rr = ''; try { await Store.restoreBackup(n, 'teste'); } catch (e) { rr = e.message; } await __Y.dorme(400);
      await __Y.repoe(p0);   /* a confirmação se perdeu (F5 antes de a nova tentativa conferir): a pendência desta aba continua guardada */
      await __Y.conecta(__D[1]); const j = !!__Y.janela(); const r = { temPend, rr, j, guardado: await __Y.guardado('zzP22'), naNota: (await (async () => { const b = await __lerArquivo(await __D[1].getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json'); return JSON.stringify(b.productionDays).includes('zzP22'); })()) };
      document.querySelectorAll('.overlay').forEach(o => o.remove()); await __Y.limpa(); return r; });
    caso(p22.temPend && !p22.rr && !p22.naNota && p22.j && p22.guardado, 'P2-2 backup mais velho restaurado depois da pendência: ela é oferecida, não sai calada', JSON.stringify(p22));
    /* P3a */
    const p3a = await A.f.evaluate(async () => { await __Y.limpa(); await Store.startLocal(Store.S.db); const at = '2026-11-14T10:00:00.000Z', db = JSON.parse(Store.serialize(Store.S.db)); db.auditLog = (db.auditLog || []).concat([{ id: 'a-zzV3', ts: at, user: 'Pessoa Fictícia A', action: 'edição', entity: 'prova', entityId: 'zzV3', field: 'x', before: '', after: '1' }]);
      await __Y.repoe([['pending', { db, baseVersion: Store.S.baseVersion, at, mode: 'local', baseId: Store.S.db.baseId, rev: 1 }]]); await __Y.edita('zzN3a'); await __Y.dorme(1500);
      const r = { nova: await __Y.guardado('zzN3a'), antiga: await __Y.guardado('zzV3') }; await __Y.conecta(__D[1]); document.querySelectorAll('.overlay').forEach(o => o.remove()); await __Y.limpa(); return r; });
    caso(p3a.nova && p3a.antiga, 'P3a pendência antiga sem id e edição nova no modo local: as duas ficam guardadas', JSON.stringify(p3a));
    /* 2 · close() grava e lança erro: a nova tentativa não reaplica */
    const r2 = await A.f.evaluate(async () => { await __Y.limpa(); top.__g.closeErro = true; await __Y.edita('zzC2'); const st = Store.S.status; await __Y.dorme(19000);
      return { st, vezes: await __Y.vezes(__D[1], 'zzC2'), dirty: Store.S.dirty, st2: Store.S.status }; });
    caso(r2.vezes === 1 && !r2.dirty, '2 close() grava e lança erro: a nova tentativa confere a gravação e não reaplica (uma vez na base)', JSON.stringify(r2));
    /* P3 · F5 depois de um close() que gravou */
    const rP3 = await A.f.evaluate(async () => { await __Y.limpa(); top.__g.closeErro = true; Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzP3', field: 'x', before: '', after: '1' }); }); await Store.flush().catch(() => { });
      await __Y.conecta(__D[1]); const j = !!__Y.janela(); await __Y.dorme(1500); const r = { j, vezes: await __Y.vezes(__D[1], 'zzP3'), guardado: await __Y.guardado('zzP3') }; await __Y.limpa(); return r; });
    caso(!rP3.j && rP3.vezes === 1 && !rP3.guardado, 'P3 F5 depois de um close() que gravou: a pendência que já está na base não é avisada nem fica guardada', JSON.stringify(rP3));
    /* 3 · pendência de aba que fechou, mesma pasta: a gravação desta aba não a apaga */
    const r3 = await A.f.evaluate(async () => { await __Y.limpa(); await __Y.morta('pasta', 'zzM3'); await __Y.edita('zzN3'); await __Y.dorme(1500);
      const r = { gravou: await __Y.naBase(__D[1], 'zzN3'), guardado: await __Y.guardado('zzM3') }; await __Y.conecta(__D[1]); r.oferecida = !!__Y.janela(); await __Y.limpa(); return r; });
    caso(r3.gravou && r3.guardado && r3.oferecida, '3 pendência de uma aba que fechou, mesma pasta: a gravação desta aba não a apaga e ela é oferecida ao abrir', JSON.stringify(r3));
    /* 5 · pendência do modo local de aba que fechou */
    const r5 = await A.f.evaluate(async () => { await __Y.limpa(); await __Y.morta('local', 'zzL5'); __Y.falha(true); await __Y.edita('zzN5'); await __Y.dorme(600); __Y.falha(false); await Store.flush().catch(() => { }); await __Y.dorme(600);
      await __Y.conecta(__D[1]); const j = __Y.janela(), r = { oferecida: !!(j && j.querySelector('[data-vac-pend-local]')), guardado: await __Y.guardado('zzL5') }; await __Y.limpa(); return r; });
    caso(r5.oferecida && r5.guardado, '5 pendência do modo local de uma aba que fechou: continua guardada e é oferecida ao conectar', JSON.stringify(r5));
    /* 4 · pendência de aba que fechou; esta aba cria a base numa pasta vazia */
    const r4 = await A.f.evaluate(async () => { await __Y.limpa(); await __Y.morta('pasta', 'zzM4'); const o = await navigator.storage.getDirectory(), rq = await o.getDirectoryHandle('Somente-Ficticio-p7', { create: true }), bq = await rq.getDirectoryHandle('00. Bases', { create: true });
      const b1 = await __D[1].getDirectoryHandle('00. Bases'), t = await (await (await b1.getFileHandle('vacutainer-cadastros.json')).getFile()).text(), w = await (await bq.getFileHandle('vacutainer-cadastros.json', { create: true })).createWritable(); await w.write(t); await w.close();
      await __Y.conecta(rq); document.querySelectorAll('.overlay').forEach(x => x.remove()); const r = { criou: Store.S.backend.dir.name === 'Somente-Ficticio-p7', guardado: await __Y.guardado('zzM4') }; await __Y.conecta(__D[1]); await __Y.limpa(); return r; });
    caso(r4.criou && r4.guardado, '4 pendência de uma aba que fechou; esta aba cria a base numa pasta vazia: a outra pendência fica', JSON.stringify(r4));
    /* 1 · base trocada, Gravar na base de agora, salvo: a pendência sai */
    const r1 = await A.f.evaluate(async () => { await __Y.limpa(); const b1 = await __D[1].getDirectoryHandle('00. Bases'), h = await b1.getFileHandle('oee-vacutainer-base.json'), o = JSON.parse(await (await h.getFile()).text()); o.baseId = 'outra-base-r1'; const w = await h.createWritable(); await w.write(JSON.stringify(o)); await w.close();
      await __Y.edita('zzT1'); await __Y.dorme(600); const st = Store.S.status; try { const i = await Store.trocaInfo(); await Store.trocaGravar(i.baseId); } catch (e) { return { erro: e.message }; } await __Y.dorme(600);
      const r = { st, st2: Store.S.status, naBase: await __Y.naBase(__D[1], 'zzT1'), guardado: await __Y.guardado('zzT1') }; await __Y.conecta(__D[1]); r.janela = !!__Y.janela(); await __Y.limpa(); return r; });
    caso(r1.st === 'erro' && r1.naBase && r1.st2 === 'salvo' && !r1.guardado && !r1.janela, '1 base trocada, "Gravar na base que está agora na pasta", salvo: a pendência sai e o F5 não manda redigitar', JSON.stringify(r1));
        if (A.erros.length || B.erros.length) console.log('erros', JSON.stringify(A.erros.concat(B.erros)).slice(0, 600));
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  }, ['A', 'A']);
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-pend-pasta');
})().catch(e => { console.error(e); process.exit(1); });
