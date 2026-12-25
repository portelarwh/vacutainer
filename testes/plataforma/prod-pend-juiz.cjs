// PROD-PEND-PASTA (juiz da coordenação, 24/12/2026; 3.2.231): achados da pendência da Produção guardada no navegador. Duas abas do mesmo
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

    /* juiz de 24/12 (887b978), navegador cheio: toda gravação no armazém do navegador falha */
    const raizJ = "(await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')";
    /* P5 (P2-3) · a primeira gravação do dia com a pasta boa: a marca do backup no navegador não derruba a gravação */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); Store.S.lastDailyBackup = null; __Y.cota(true);
      const erros = [], f = w => { if (w === 'save-error') erros.push(Store.S.error); }; Store.S.listeners.add(f);
      await __Y.edita('zzH1'); await __Y.dorme(1200); Store.S.listeners.delete(f); const st = Store.S.status; __Y.cota(false); return { st, erros, base: await __Y.naBase(raiz, 'zzH1') }; }, raizJ);
      caso(r.base && r.st !== 'erro' && !r.erros.length, 'P5 navegador cheio: a primeira gravação do dia vai para a pasta (a marca do backup no navegador não derruba)', JSON.stringify(r)); }

    /* P6 (P2-1) · pendência do formato antigo com o navegador cheio: a migração não grava, mas ela continua oferecida e grava; depois não volta */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.morta('pasta', 'zzM1'); __Y.cota(true);
      const tem = p => JSON.stringify(p.db).includes('zzM1'); await Store.contaGuardadas(); const L = await Store.listaGuardadas(), p = L.find(tem), n = Store.S.nGuardadas;
      let res = null; if (p) res = await Store.applyPending(p).catch(e => 'erro: ' + e.message); await __Y.dorme(800);
      const base = await __Y.naBase(raiz, 'zzM1'); __Y.cota(false); const L2 = await Store.listaGuardadas();
      return { oferece: !!p, n, res, base, volta: L2.filter(tem).length }; }, raizJ);
      caso(r.oferece && r.n >= 1 && r.base && r.volta === 0, 'P6 navegador cheio: a pendência do formato antigo que não migrou é oferecida (lista e pílula), grava com Gravar agora e não volta', JSON.stringify(r)); }

    /* P7 (P2-2) · modo local e modo arquivo com o navegador cheio: a faixa diz que nada foi guardado e oferece baixar o digitado; também na recusa da troca */
    await volta();
    { const r = await A.f.evaluate(async () => { const faixa = () => { const b = document.querySelector('[data-vac-semespaco]'); return !!(b && /NÃO ficaram guardadas/.test(b.textContent) && b.querySelector('[data-act="baixaDigitado"]')); };
      await Store.startLocal(Store.S.db); __Y.cota(true); await __Y.edita('zzL1'); await __Y.dorme(500); const local = faixa();
      let recusou = false; try { await Store.startAwaiting(Store.S.db, null); } catch (e) { recusou = true; } await __Y.dorme(300); const naRecusa = faixa();
      __Y.cota(false); await Store.startLocal(Store.S.db); await Store.openFileFallback(Store.serialize(Store.S.db), 'base-ficticia.json'); __Y.cota(true); await __Y.edita('zzL2'); await __Y.dorme(500);
      const arquivo = faixa(); __Y.cota(false); await Store.startLocal(Store.S.db).catch(() => { }); return { local, recusou, naRecusa, arquivo }; });
      caso(r.local && r.recusou && r.naRecusa && r.arquivo, 'P7 navegador cheio no modo local e no modo arquivo: a faixa diz que nada foi guardado e tem o botão de baixar, também na troca recusada', JSON.stringify(r)); }

    /* P8 (P3) · migração interrompida: a mesma pendência antiga não é oferecida duas vezes, nem de novo depois de gravada (a base já tem o ID e o valor) */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.morta('pasta', 'zzR1');
      const velha = (await __Y.guardaTudo()).filter(([k]) => k === 'pending'), tem = p => JSON.stringify(p.db).includes('zzR1');
      await Store.listaGuardadas(); await __Y.repoe(velha); const L = await Store.listaGuardadas(), n = L.filter(tem).length;   /* o antigo voltou: a migração repete */
      const res = await Store.applyPending(L.find(tem)).catch(e => 'erro: ' + e.message); await __Y.dorme(800);
      await __Y.repoe(velha); const L3 = await Store.listaGuardadas();   /* interrompida de novo, depois de gravada */
      return { n, res, base: await __Y.naBase(raiz, 'zzR1'), depois: L3.filter(tem).length }; }, raizJ);
      caso(r.n === 1 && r.base && r.depois === 0, 'P8 migração interrompida: a pendência antiga é oferecida uma vez só e não volta depois de gravada', JSON.stringify(r)); }

    /* P9 (P3) · edição durante a gravação e a página troca de base: a pendência guardada com essa edição não é apagada pela gravação que termina */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.edita('zzT0');   /* a cópia de segurança do dia já foi feita: o close() lento abaixo é o da gravação de T1 */
      __Y.falha(true); await __Y.edita('zzT1'); __Y.falha(false);   /* a gravação de T1 foi recusada: a sessão já está guardada (com id) */
      top.__g.lento = 2000; Store.flush().catch(() => { }); await __Y.dorme(500); __Y.editaJa('zzT2'); await Store.startLocal(Store.S.db).catch(e => e); await __Y.dorme(3500); top.__g.lento = 0;
      return { t0: await __Y.naBase(raiz, 'zzT0'), t1: await __Y.naBase(raiz, 'zzT1'), t2: await __Y.naBase(raiz, 'zzT2'), guardada: await __Y.guardado('zzT2') }; }, raizJ);
      caso(r.t0 && r.t1 && (r.t2 || r.guardada), 'P9 edição durante a gravação e troca de base: a gravação que termina não apaga a pendência que tem a edição nova', JSON.stringify(r)); }

    /* juiz de 25/12 (d9ddd23) */
    /* P10 (P2) · a pílula conta sem ler as pendências inteiras: nenhuma leitura de pendência por gravação (lenta, recusada ou normal) */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz);
      for (const m of ['zzN1', 'zzN2']) { await __Y.morta('pasta', m); await Store.listaGuardadas(); } document.querySelectorAll('.overlay').forEach(o => o.remove()); await Store.contaGuardadas();
      const I = Store.IDB, g0 = I.get, lidas = []; I.get = function (k, ...a) { if (typeof k === 'string' && (k === 'pending' || k === 'pending.outras' || k.startsWith('pend:'))) lidas.push(k); return g0.call(this, k, ...a); };
      try { top.__g.lento = 600; await __Y.edita('zzN3'); top.__g.lento = 0; __Y.falha(true); await __Y.edita('zzN4'); __Y.falha(false); await Store.flush().catch(() => { }); await __Y.edita('zzN5'); await __Y.dorme(800); } finally { I.get = g0; top.__g.lento = 0; __Y.falha(false); }
      const n = Store.S.nGuardadas, lista = (await Store.listaGuardadas()).length; return { lidas: lidas.length, k: lidas.slice(0, 4), n, lista, base: await __Y.naBase(raiz, 'zzN5') }; }, raizJ);
      caso(r.lidas === 0 && r.n === 2 && r.lista === 2 && r.base, 'P10 a pílula conta as guardadas sem ler nenhuma pendência a cada gravação (lenta, recusada ou normal) e o número bate com a lista', JSON.stringify(r)); }

    /* P11 (P3a) · conflito aberto com o navegador cheio: quando o espaço volta, a página guarda de novo sozinha (a pendência aberta em conflito
       só estava na memória: a antiga não migrou por falta de espaço e foi aberta direto da chave antiga) */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.morta('pasta', 'zzQ0');
      await __Y.repoe((await __Y.guardaTudo()).filter(([k]) => k === 'pending').map(([k, v]) => [k, Object.assign(v, { baseVersion: v.baseVersion - 1 })])); __Y.cota(true);
      const p = (await Store.listaGuardadas()).find(x => JSON.stringify(x.db).includes('zzQ0')); document.querySelectorAll('.overlay').forEach(o => o.remove());
      const res = p ? await Store.applyPending(p).catch(e => 'erro: ' + e.message) : 'sem'; await __Y.dorme(800); const cheio = !!Store.S.erroGuarda;
      const nova = async () => (await __Y.todos()).some(([k, v]) => k.startsWith('pend:') && JSON.stringify(v).includes('zzQ0'));
      __Y.cota(false); await __Y.dorme(17500); return { velha: !!(p && p.velha), res, cheio, conflito: !!Store.S.conflict, erro: !!Store.S.erroGuarda, guardada: await nova() }; }, raizJ);
      caso(r.res === 'conflict' && r.cheio && r.conflito && !r.erro && r.guardada, 'P11 conflito aberto e navegador cheio: com o espaço de volta, a página guarda de novo sozinha', JSON.stringify(r)); }

    /* P12 (P3b) · a antiga já gravada volta a ser oferecida depois de restaurar um backup anterior a ela (mesmo critério de naBase) */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz);
      await Store.manualBackup(); const bk = (await Store.listBackups())[0], nome = bk && (bk.name || bk);
      await __Y.morta('pasta', 'zzK1'); const velha = (await __Y.guardaTudo()).filter(([k]) => k === 'pending'), tem = p => JSON.stringify(p.db).includes('zzK1');
      const p = (await Store.listaGuardadas()).find(tem); document.querySelectorAll('.overlay').forEach(o => o.remove()); const res = p ? await Store.applyPending(p).catch(e => 'erro: ' + e.message) : 'sem'; await __Y.dorme(600);
      await __Y.repoe(velha); const antes = (await Store.listaGuardadas()).filter(tem).length;
      const rest = await Store.restoreBackup(nome, 'teste').then(() => 'ok', e => 'erro: ' + e.message); await __Y.dorme(600);
      await __Y.repoe(velha); const depois = (await Store.listaGuardadas()).filter(tem).length; return { nome, res, antes, rest, depois }; }, raizJ);
      caso(r.res === 'applied' && r.antes === 0 && r.rest === 'ok' && r.depois === 1, 'P12 a pendência antiga já gravada é oferecida de novo depois de restaurar um backup anterior a ela', JSON.stringify(r)); }

    /* P13 (P3c) · importar o arquivo baixado ("Baixar o que foi digitado"/exportar): as marcas da exportação não ficam na base */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.edita('zzX1');
      const t = Store.pendingExport(); await Store.replaceWithImported(t, 'teste'); await __Y.dorme(600);
      const b = await __lerTexto(await raiz.getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json'), tela = Store.serialize(Store.S.db);
      return { exportou: /pendingExportedAt/.test(t), base: /pendingExportedAt|pendingBaseVersion|_exportNote/.test(b), tela: /pendingExportedAt|pendingBaseVersion|_exportNote/.test(tela) }; }, raizJ);
      caso(r.exportou && !r.base && !r.tela, 'P13 importar o arquivo exportado: pendingExportedAt, pendingBaseVersion e _exportNote não ficam na base', JSON.stringify(r)); }

    /* P14 (P3d) · a guardada cujos IDs estão na base mas com outro valor no registro (sem restauração no meio) continua oferecida (naBase compara o valor) */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz);
      __Y.falha(true); await __Y.nota('zzV1'); const snap = (await __Y.guardaTudo()).filter(([k, v]) => JSON.stringify(v).includes('zzV1')); __Y.falha(false); await Store.flush().catch(() => { }); await __Y.dorme(400);
      await __Y.nota('zzV2'); await __Y.dorme(400); const gravou = await __Y.lerBase(raiz);
      await __Y.repoe(snap); await __Y.conecta(raiz); const L = await Store.listaGuardadas(), oferece = L.filter(p => JSON.stringify(p.db).includes('zzV1')).length;
      return { snap: snap.length, v1: /zzV1/.test(gravou), v2: /zzV2/.test(gravou), oferece, janela: !!__Y.janela() }; }, raizJ);
      caso(r.snap === 1 && r.v1 && r.v2 && r.oferece === 1, 'P14 a guardada com os IDs na base mas valor diferente no registro (sem restauração) continua oferecida, não sai calada', JSON.stringify(r)); }

    /* P15 (P3d) · edição durante a gravação (sem troca de base): a gravação que termina não encerra a sessão; a edição nova grava ou fica guardada */
    await volta();
    { const r = await A.f.evaluate(async raizJ => { const raiz = await eval('(async () => ' + raizJ + ')()'); await __Y.conecta(raiz); await __Y.edita('zzW0');
      top.__g.lento = 1500; __Y.editaJa('zzW1'); Store.flush().catch(() => { }); await __Y.dorme(400); __Y.editaJa('zzW2'); await __Y.dorme(1700); top.__g.lento = 3000;
      let meio = null; for (let i = 0; i < 40 && !(await __Y.naBase(raiz, 'zzW1')); i++) await __Y.dorme(100); meio = { base1: await __Y.naBase(raiz, 'zzW1'), guardado2: await __Y.guardado('zzW2'), dirty: Store.S.dirty };
      top.__g.lento = 0; await __Y.dorme(4500); return { meio, w1: await __Y.naBase(raiz, 'zzW1'), w2: await __Y.naBase(raiz, 'zzW2'), g2: await __Y.guardado('zzW2') }; }, raizJ);
      caso(r.meio.base1 && r.meio.guardado2 && r.w1 && (r.w2 || r.g2), 'P15 edição durante a gravação: a gravação que termina não apaga a pendência com a edição nova; ela grava em seguida', JSON.stringify(r)); }

    await volta();
    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) console.log('erros', JSON.stringify(js).slice(0, 600));
    assert.deepEqual(js, [], 'sem erro de JavaScript');
  }, ['A', 'A']);
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-pend-juiz');
})().catch(e => { console.error(e); process.exit(1); });
