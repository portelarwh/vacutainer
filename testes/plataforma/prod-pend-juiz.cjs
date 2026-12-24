// PROD-PEND-PASTA (juiz da coordenação, 24/12/2026; 3.2.230): achados da pendência da Produção guardada no navegador. Duas abas do mesmo
// computador (mesmo IndexedDB), pasta fictícia (OPFS), dados fictícios.
//   P1-A1 sem pasta (a casca sem pasta conectada): importar a base JSON, editar, F5: a edição volta na tela.
//   P1-A2 sem pasta: abrir arquivo, editar, F5: a edição volta.
//   P1-A3 sem pasta: editar, entrar e sair do exemplo, editar, F5: as duas edições voltam.
//   P1-C0 sem pasta: duas abas; F5 numa com a outra aberta e com alteração: a segunda não assume a pendência da primeira.
//   P1-B  duas abas aceitam ("Gravar agora") a mesma pendência de uma aba fechada: só uma fica com ela.
//   P1-C  modo local, F5 noutra aba com a primeira aberta e com alteração: a segunda não toma a alteração da primeira.
//   P1-D  edição no modo local logo antes de conectar a pasta (menos de 400 ms): não some.
//   P2-E  conectar a pasta vindo do modo local com alteração: a página não fica "com alteração" (a do modo local é oferecida).
//   P2-F  "Gravar agora" durante uma gravação em curso: não diz "gravadas" sem gravar.
//   P3    F5 logo depois de "Gravar agora": a pendência não fica guardada duas vezes.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { isola } = duas, { TIT, prepara, recarrega } = require('./prod-pend-util.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
(async () => {
  await duas('oee', TIT, async (A, B) => {
    const url = A.p.url().split('#')[0] + '#/oee';
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    const raiz = () => (async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'))();
    // volta ao começo: pasta lembrada e conectada nas duas abas, gravação normal, nada guardado
    const volta = async () => {
      for (const X of [A, B]) { if (X.fechada) { await recarrega(X, url); X.fechada = false; } }
      await A.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; top.__g.closeErro = false; const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); await Store.IDB.set('dirHandle', r); });
      for (const X of [A, B]) await X.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); if (!(Store.S.mode === 'pasta' && Store.S.backend && Store.S.backend.dir && Store.S.backend.dir.name === 'Somente-Ficticio')) await __Y.conecta(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); });
      await A.f.evaluate(() => __Y.limpa());
    };
    const texto = () => A.f.evaluate(() => Store.serialize(Store.S.db));

    /* P1-A · estações sem pasta na casca: o armazenamento é o da casca sem pasta (outro escopo), como no primeiro uso */
    const semPasta = async nome => { const p = await A.p.context().newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.addInitScript(isola, nome);
      const X = { nome, p, erros }; await recarrega(X, url); return X; };
    const base = await texto();
    { const Z = await semPasta('Z1'); const m0 = await Z.f.evaluate(() => Store.S.mode);
      await Z.f.evaluate(async t => { await Store.replaceWithImported(t, 'teste'); await __Y.edita('zzIA1'); await __Y.dorme(800); }, base); await recarrega(Z);
      const r = await Z.f.evaluate(async () => ({ modo: Store.S.mode, tela: __Y.naTela('zzIA1'), guardado: await __Y.guardado('zzIA1') })); r.m0 = m0; await Z.p.close();
      caso(r.m0 !== 'pasta' && r.tela && r.guardado, 'P1-A1 sem pasta: importar a base JSON, editar, F5: a edição volta na tela', JSON.stringify(r)); }
    { const Z = await semPasta('Z2');
      await Z.f.evaluate(async t => { await Store.openFileFallback(t, 'base-ficticia.json'); await __Y.edita('zzFA2'); await __Y.dorme(800); }, base); await recarrega(Z);
      const r = await Z.f.evaluate(async () => ({ modo: Store.S.mode, tela: __Y.naTela('zzFA2'), guardado: await __Y.guardado('zzFA2') })); await Z.p.close();
      caso(r.tela && r.guardado, 'P1-A2 sem pasta: abrir arquivo, editar, F5: a edição volta na tela', JSON.stringify(r)); }
    { const Z = await semPasta('Z3');
      await Z.f.evaluate(async t => { await Store.replaceWithImported(t, 'teste'); await __Y.edita('zzEX1'); await __Y.dorme(600); Store.enterExample(JSON.parse(t)); Store.exitExample(); await __Y.edita('zzEX2'); await __Y.dorme(800); }, base); await recarrega(Z);
      const r = await Z.f.evaluate(async () => ({ modo: Store.S.mode, t1: __Y.naTela('zzEX1'), t2: __Y.naTela('zzEX2') })); await Z.p.close();
      caso(r.t1 && r.t2, 'P1-A3 sem pasta: editar, entrar e sair do exemplo, editar, F5: as duas edições voltam', JSON.stringify(r)); }
    { const Z = await semPasta('Z4'), W = await semPasta('Z4');
      await Z.f.evaluate(async t => { await Store.replaceWithImported(t, 'teste'); await __Y.edita('zzC0'); await __Y.dorme(800); }, base); await recarrega(W);
      const w = await W.f.evaluate(async () => ({ tela: __Y.naTela('zzC0'), dirty: Store.S.dirty, janela: !!__Y.janela() })), z = await Z.f.evaluate(async () => ({ tela: __Y.naTela('zzC0'), guardado: await __Y.guardado('zzC0') }));
      await W.p.close(); await recarrega(Z); const volta = await Z.f.evaluate(() => __Y.naTela('zzC0')); await Z.p.close();
      caso(!w.dirty && !w.janela && z.tela && z.guardado && volta, 'P1-C0 sem pasta: F5 noutra aba com a primeira aberta e com alteração: a segunda não assume a pendência (mostra só a base local do navegador); com a primeira fechada, o F5 dela traz a alteração', JSON.stringify({ w, z, volta })); }

    /* P1-B · duas abas aceitam a mesma pendência de uma aba fechada */
    await volta();
    await A.f.evaluate(() => __Y.morta('pasta', 'zzB1'));
    for (const X of [A, B]) await X.f.evaluate(async () => { await __Y.conecta(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); });
    { const jA = await A.f.evaluate(() => !!__Y.janela()), jB = await B.f.evaluate(() => !!__Y.janela());
      await A.f.evaluate(() => { __Y.falha(true); }); await A.f.evaluate(() => __Y.aplica()); await B.f.evaluate(() => __Y.aplica());
      const est = X => X.f.evaluate(async () => ({ tem: Store.S.dirty && __Y.naTela('zzB1'), toasts: __Y.toasts().slice(0, 300) }));
      const a = await est(A), b = await est(B), n = await A.f.evaluate(() => __Y.copias('zzB1'));
      caso(jA && jB && !(a.tem && b.tem) && (a.tem || b.tem || n > 0), 'P1-B duas abas aceitam a mesma pendência de uma aba fechada: só uma fica com ela, sem perder', JSON.stringify({ jA, jB, a, b, n })); }

    /* P1-C · modo local, F5 na outra aba com a primeira aberta */
    await volta();
    await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.edita('zzC1'); await __Y.dorme(800); });
    await recarrega(B);
    { const b = await B.f.evaluate(async () => ({ modo: Store.S.mode, tela: __Y.naTela('zzC1'), dirty: Store.S.dirty, janela: !!__Y.janela() })), a = await A.f.evaluate(async () => ({ tela: __Y.naTela('zzC1'), guardado: await __Y.guardado('zzC1') }));
      caso(!b.tela && !b.janela && a.tela && a.guardado, 'P1-C modo local: F5 noutra aba com a primeira aberta e com alteração: a segunda não toma a alteração', JSON.stringify({ a, b })); }

    /* P1-D · edição local logo antes de conectar */
    await volta();
    { const r = await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.dorme(300); __Y.editaJa('zzD1'); await __Y.conecta(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); await __Y.dorme(1500);
      return { tela: __Y.naTela('zzD1'), janela: !!__Y.janela(), guardado: await __Y.guardado('zzD1'), status: Store.S.status }; });
      caso(r.guardado && r.janela, 'P1-D edição no modo local logo antes de conectar a pasta: não some (fica guardada e é oferecida)', JSON.stringify(r)); }

    /* P2-E · conectar vindo do modo local com alteração */
    await volta();
    { const r = await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.edita('zzE2'); await __Y.dorme(800); await __Y.conecta(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'));
      return { dirty: Store.S.dirty, status: Store.S.status, janela: !!__Y.janela(), guardado: await __Y.guardado('zzE2') }; });
      caso(!r.dirty && r.status !== 'pendente' && r.janela && r.guardado, 'P2-E conectar vindo do modo local com alteração: a página não fica "com alteração"; a do modo local é oferecida', JSON.stringify(r)); }

    /* P2-F · "Gravar agora" durante uma gravação em curso */
    await volta();
    await A.f.evaluate(() => __Y.morta('pasta', 'zzF2'));
    { const r = await A.f.evaluate(async () => { const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); await __Y.conecta(raiz); const j = !!__Y.janela();
      top.__g.lento = 2500; __Y.editaJa('zzF2b'); Store.flush().catch(() => { }); await __Y.dorme(300); await __Y.aplica(); await __Y.dorme(5000); top.__g.lento = 0; await Store.flush().catch(() => { }); await __Y.dorme(500);
      return { j, base: await __Y.naBase(raiz, 'zzF2'), baseB: await __Y.naBase(raiz, 'zzF2b'), guardado: await __Y.guardado('zzF2'), dirty: Store.S.dirty, toasts: __Y.toasts().slice(0, 300) }; });
      caso(r.j && r.baseB && (r.base || (r.guardado && !/Alterações gravadas/.test(r.toasts))), 'P2-F "Gravar agora" durante uma gravação em curso: não diz "gravadas" sem gravar', JSON.stringify(r)); }

    /* P3 · F5 logo depois de "Gravar agora" */
    await volta();
    await A.f.evaluate(() => __Y.morta('pasta', 'zzP3'));
    await A.f.evaluate(async () => { await __Y.conecta(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); __Y.falha(true); const j = __Y.janela(), b = j && j.querySelector('#pApply'); if (b) b.click(); });
    await A.p.waitForTimeout(150); await recarrega(A);
    { const r = await A.f.evaluate(async () => { __Y.falha(false); await __Y.dorme(300); return { n: await __Y.copias('zzP3'), tela: __Y.naTela('zzP3'), janela: !!__Y.janela() }; });
      caso(r.n <= 1 && (r.n === 1 || r.tela), 'P3 F5 logo depois de "Gravar agora": a pendência não fica guardada duas vezes nem some', JSON.stringify(r)); }

    /* P4 · navegador cheio (N=500, sementes 64 e 283): passar para "aguardando" sem conseguir guardar recusa a troca; o digitado não é descartado */
    await volta();
    { const r = await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); __Y.cota(true); await __Y.edita('zzG1'); await __Y.dorme(500);
      let troca = 'trocou'; try { await Store.startAwaiting(Store.S.db, null); } catch (e) { troca = 'recusou'; }
      const depois = { modo: Store.S.mode, dirty: Store.S.dirty, tela: __Y.naTela('zzG1') }; __Y.cota(false); await Store.startLocal(Store.S.db).catch(() => { }); await __Y.dorme(300);
      return { troca, depois, guardado: await __Y.guardado('zzG1') }; });
      caso(r.troca === 'recusou' && r.depois.modo === 'local' && r.depois.dirty && r.depois.tela && r.guardado, 'P4 navegador cheio: passar para "aguardando" recusa a troca e o digitado fica na tela; com espaço, fica guardado', JSON.stringify(r)); }

    await volta();
    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) console.log('erros', JSON.stringify(js).slice(0, 600));
    assert.deepEqual(js, [], 'sem erro de JavaScript');
  }, ['A', 'A']);
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-pend-juiz');
})().catch(e => { console.error(e); process.exit(1); });
