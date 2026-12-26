// ORD-PEND (3.2.212, coordenação 23/12/2026; achados do juiz da 3.2.201). Pendência das Ordens e troca de pasta durante a cópia.
//   1 pendente + F5 + "Gravar de novo": a importação que B gravou na mesma competência ia embora sem cópia nem aviso (o carregar já via a de B).
//     Desde 25/12/2026 (ORD-PEND-VELHA) a página pergunta antes; os casos 1 e 14 seguem com "Usar a minha".
//     Agora a pendência guarda o que A tinha visto (pend.visto): a versão de B vai para 00. Backups/Ordens e o aviso diz.
//   1b pendência antiga, sem os campos novos (visto, pasta), continua sendo lida e gravada.
//   2 substituir a mesma competência que B mudou: uma cópia só (antes eram duas iguais, antes-sobrepor e antes-substituir).
//   3 B mudou outra competência: nenhum aviso. 3b B grava a mesma competência e depois outra, durante as cópias: o aviso sai uma vez.
//   4 Ordens, pasta trocada durante a cópia: nada vai para a pasta nova; lá a pendência não é aplicada, importação nova segue (juiz da 3.2.212)
//     e, de volta à pasta de origem, a pendência é gravada nela.
//   5 Produção, pasta trocada durante a cópia: a alteração de A não vai para a pasta nova, não fica "salvo" sem ela e é oferecida (exportar
//     ou descartar); de volta à pasta de origem, é gravada nela.
// Devolução do juiz da 3.2.212 (23/12/2026):
//   6 F5 com a base da Produção "aguardando": a pendência não é dita de outra pasta; ao conectar, as Ordens releem, "Gravar de novo" volta e
//     importação nova é aceita.
//   7 mesma pasta com a base criada de novo (outro baseId): a pendência sai como de outra base, importação nova segue, Exportar e Descartar
//     (com confirmação). 7b mesma base noutra pasta: "Gravar nesta pasta" pergunta nomeando as duas pastas e grava.
//   8 Produção, outra pasta com a MESMA base (cópia), troca durante a cópia diária: nunca "salvo" sem a alteração; ela fica guardada para a origem.
//   9 Produção: gravar na outra pasta não apaga a pendência da origem (fica guardada; 3.2.231: na chave dela); de volta à origem, ela é oferecida e gravada.
//   10 Produção: Restaurar um backup na outra pasta não apaga a pendência da origem.
//   11 duas abas do mesmo navegador: a pendência de Ordens de uma não some quando a outra grava (mesma pasta ou outra).
// Devolução do juiz (r3, 23/12/2026):
//   12 pasta sem ordens-base.json: pendente de jan/2025; noutra pasta importa fev/2025; de volta, "Gravar de novo" grava jan/2025 (antes:
//     gravava a cópia da outra pasta, sem jan/2025, dizia "gravada" e apagava a pendência). 12c a pasta sem arquivo não recebe as
//     competências da cópia de outra pasta.
//   13 "Gravar nesta pasta" com competência em comum com a pendência desta pasta: recusa, diz qual e indica Exportar; as duas ficam.
//     13b sem competência em comum, numa pasta sem arquivo: grava as duas.
//   14 pendência antiga sem `visto`: a importação da outra estação na mesma competência vai para 00. Backups/Ordens, com aviso.
//   15 Produção: fechar no X a janela da pendência e editar não apaga a pendência; as duas ficam.
//   15b/15c Produção: pendência do modo local / de "aguardando" fechada no X volta a ser oferecida ao conectar de novo.
//   15d Produção: a fechada no X, oferecida de novo, "Gravar agora" falha e depois grava: não volta a ser oferecida.
//   15e Produção: duas fechadas no X na mesma pasta não se sobrescrevem e cada uma é oferecida uma vez só.
//   15f Produção: a base mudou desde a pendência: o aviso diz a última gravação, sem "outra pessoa".
// Duas estações na mesma pasta (OPFS); pasta "p2" com outra base e "p3" cópia com a mesma base. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
/* segura em A a escrita das cópias de segurança ("-base_….json") até a liberação; recusa, se pedido, a escrita de ordens-base.json */
const gancho = () => {
  const T = window.top, P = FileSystemFileHandle.prototype, o = P.createWritable;
  if (!T.__g) T.__g = { solta: null, armado: false, todas: false, n: 0, falhaOrd: false };
  const G = T.__g;
  P.createWritable = async function (...a) {
    if (G.falhaBase && this.name === 'oee-vacutainer-base.json') throw new DOMException('gravação recusada (simulada)', 'NoModificationAllowedError');
    if (G.falhaOrd && this.name === 'ordens-base.json') throw new DOMException('gravação recusada (simulada)', 'NoModificationAllowedError');
    if (G.armado && (G.todas || !G.n) && /-base_.*\.json$/.test(this.name)) { G.n++; await new Promise(r => { G.solta = r; }); }
    return o.apply(this, a);
  };
};
const arma = (A, todas = false) => A.p.evaluate(todas => Object.assign(window.__g, { solta: null, armado: true, todas, n: 0 }), todas);
const esperaPresa = A => A.p.waitForFunction(() => !!window.__g.solta, null, { timeout: 20000 });
const soltaUma = A => A.p.evaluate(() => { const G = window.__g, s = G.solta; G.solta = null; s && s(); });
const desarma = A => A.p.evaluate(() => { const G = window.__g; G.armado = false; const s = G.solta; G.solta = null; s && s(); });
const c = (marca, d) => ({ planta: 'PF01', linhas: [{ ordem: '1000' + marca.length, material: 'MAT-' + marca, qtd: 1 }], importadoEm: d, marca });
const avisoOutra = /alterado por outra pessoa/;

(async () => {
  await duas('oee', 'Módulo Produção', async (A, B) => {
    await A.p.evaluate(gancho); await A.f.evaluate(gancho);
    for (const X of [A, B]) await X.f.waitForFunction(() => Store.S.mode === 'pasta');
    const lerOrd = (arq = 'ordens-base.json') => A.p.evaluate(a => __ler(a), arq);
    /* cópias em 00. Backups/Ordens com um texto, e o nome de cada uma */
    const copias = m => A.p.evaluate(async m => { const r = await showDirectoryPicker(); let d = await r.getDirectoryHandle('00. Backups'); d = await d.getDirectoryHandle('Ordens'); const L = []; for await (const [k, h] of d.entries()) if (h.kind === 'file' && (await (await h.getFile()).text()).includes(m)) L.push(k); return L.sort(); }, m);
    const avisos = () => A.f.evaluate(() => __av.slice());
    const prep = async () => { await A.f.evaluate(async () => { localStorage.removeItem('ordens.bk'); window.__av = window.__av || []; __av.length = 0; if (!window.__t0) { window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; } await Ord.carregar(true); }); await B.f.evaluate(() => Ord.carregar(true)); };
    const grava = (X, comp, cc, motivo = 'importação', aud = 'teste') => X.f.evaluate(async ([comp, cc, motivo, aud]) => { Ord.B.competencias[comp] = cc; Ord.aud(aud + ' ' + cc.marca, comp); try { await Ord.gravar(comp, motivo); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [comp, cc, motivo, aud]);
    await B.f.evaluate(async c0 => { await Ord.carregar(true); Ord.B.competencias['2024-12'] = c0; Ord.aud('teste', '2024-12'); await Ord.gravar('2024-12', 'importação'); }, c('ini', '2026-11-15T11:00:00.000Z'));

    /* 1 · pendente + F5 + Gravar de novo */
    await prep();
    await A.p.evaluate(() => { window.__g.falhaOrd = true; });
    const r1 = await grava(A, '2025-01', c('zzA1', '2026-11-15T12:01:00.000Z'));
    await A.p.evaluate(() => { window.__g.falhaOrd = false; });
    const r1b = await grava(B, '2025-01', c('zzB1', '2026-11-15T12:02:00.000Z'));
    await A.f.evaluate(async () => { __av.length = 0; Ord.carregado = false; await Ord.carregar(true); });   // F5: relê a pasta e a pendência guardada
    const r1c = await A.f.evaluate(async () => { try { await Ord.reenviar(); return 'gravou sem perguntar'; } catch (e) { if (!/mudou na pasta/.test(e.message)) return 'erro: ' + e.message; } try { const d = Ord.duvida[0]; await Ord.duvUsarMinha(d.c, d.h); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });   /* ORD-PEND-VELHA: pergunta antes; aqui a pessoa usa a dela */
    const d1 = await lerOrd(), bk1 = await copias('zzB1'), av1 = await avisos();
    caso(/^erro/.test(r1) && r1b === 'ok' && r1c === 'ok' && JSON.stringify(d1.competencias['2025-01']).includes('zzA1') && bk1.some(n => /antes-sobrepor/.test(n)) && av1.some(a => avisoOutra.test(a) && /guardada em 00\. Backups\/Ordens/.test(a)),
      'Ordens 1 pendente + F5 + Gravar de novo: a importação de B na mesma competência vai para 00. Backups/Ordens e o aviso diz',
      `A ${r1} · B ${r1b} · de novo ${r1c} · cópias com B ${JSON.stringify(bk1)} · avisos ${JSON.stringify(av1).slice(0, 300)}`);

    /* 1b · pendência antiga, sem visto e sem pasta */
    await prep();
    await A.p.evaluate(() => { window.__g.falhaOrd = true; });
    await grava(A, '2025-02', c('zzA1b', '2026-11-15T12:03:00.000Z'));
    await A.p.evaluate(() => { window.__g.falhaOrd = false; });
    const r1d = await A.f.evaluate(async () => { const m = await Store.IDB.get('ordens.pends'), k = Ord.chavePasta(), p = m ? m[k] : await Store.IDB.get('ordens.pend'); if (m) delete m[k]; delete p.visto; delete p.pasta; delete p.dados; delete p.pastaNome; delete p.pid; if (m) await Store.IDB.set('ordens.pends', m); await Store.IDB.set('ordens.pend', p); Ord.carregado = false; await Ord.carregar(true);
      const lida = !!Ord.pend && JSON.stringify(Ord.B.competencias['2025-02'] || '').includes('zzA1b'); try { await Ord.reenviar(); return lida ? 'ok' : 'não lida'; } catch (e) { return 'erro: ' + e.message; } });
    caso(r1d === 'ok' && JSON.stringify((await lerOrd()).competencias['2025-02']).includes('zzA1b'), 'Ordens 1b pendência antiga, sem os campos novos, continua sendo lida e gravada', r1d);

    /* 2 · substituir a mesma competência que B mudou: uma cópia só */
    await prep();
    await grava(B, '2024-12', c('zzB2', '2026-11-15T12:04:00.000Z'));
    const r2 = await grava(A, '2024-12', c('zzA2', '2026-11-15T12:05:00.000Z'), 'substituição');
    const bk2 = await copias('zzB2'), av2 = (await avisos()).filter(a => avisoOutra.test(a));
    caso(r2 === 'ok' && bk2.length === 1 && /antes-substituir/.test(bk2[0]) && /antes-sobrepor/.test(bk2[0]) && av2.length === 1,
      'Ordens 2 substituir a mesma competência que B mudou: uma cópia só (antes de substituir e de sobrepor) e um aviso', `A ${r2} · cópias com B ${JSON.stringify(bk2)} · avisos ${av2.length}`);

    /* 3 · B mudou outra competência: nenhum aviso */
    await prep();
    await grava(B, '2025-04', c('zzB3', '2026-11-15T12:06:00.000Z'));
    const r3 = await grava(A, '2025-03', c('zzA3', '2026-11-15T12:07:00.000Z'));
    const av3 = (await avisos()).filter(a => avisoOutra.test(a)), d3 = JSON.stringify((await lerOrd()).competencias);
    caso(r3 === 'ok' && !av3.length && d3.includes('zzA3') && d3.includes('zzB3'), 'Ordens 3 B mudou outra competência: as duas ficam e nenhum aviso', `A ${r3} · avisos ${JSON.stringify(av3)}`);

    /* 3b · durante as cópias, B grava a mesma competência e depois outra: o aviso sai uma vez */
    await prep();
    await arma(A, true);
    await A.f.evaluate(cc => { window.__pA = (async () => { Ord.B.competencias['2025-05'] = cc; Ord.aud('teste A', '2025-05'); await Ord.gravar('2025-05', 'importação'); })().then(() => 'ok', e => 'erro: ' + e.message); }, c('zzA3b', '2026-11-15T12:08:00.000Z'));
    await esperaPresa(A); await grava(B, '2025-05', c('zzB3b', '2026-11-15T12:09:00.000Z')); await soltaUma(A);
    await esperaPresa(A); await grava(B, '2025-06', c('zzB3c', '2026-11-15T12:10:00.000Z')); await desarma(A);
    const r3b = await A.f.evaluate(() => __pA), av3b = (await avisos()).filter(a => avisoOutra.test(a));
    caso(r3b === 'ok' && av3b.length === 1, 'Ordens 3b durante as cópias, B grava a mesma competência e depois outra: um aviso só', `A ${r3b} · avisos ${JSON.stringify(av3b)}`);

    /* segunda pasta, com outra base da Produção */
    await A.f.evaluate(async () => {
      const r = await parent.showDirectoryPicker(), b1 = await r.getDirectoryHandle('00. Bases');
      const r2 = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio-p2', { create: true }), b2 = await r2.getDirectoryHandle('00. Bases', { create: true });
      const cp = async (n, f) => { const t = await (await (await b1.getFileHandle(n)).getFile()).text(); const w = await (await b2.getFileHandle(n, { create: true })).createWritable(); await w.write(f ? f(t) : t); await w.close(); };
      await cp('vacutainer-cadastros.json'); await cp('oee-vacutainer-base.json', t => { const b = JSON.parse(t); b.baseId = 'base-p2'; b.saveId = 'sv-p2'; b.auditLog = []; return JSON.stringify(b); });
      window.__d1 = r; window.__d2 = r2; window.__b1 = b1; window.__b2 = b2;
    });
    const conecta = q => A.f.evaluate(async q => { await connectFolder(q === 2 ? __d2 : __d1, false); await new Promise(r => setTimeout(r, 300)); return Store.S.db.baseId; }, q);

    /* 4 · Ordens: pasta trocada durante a cópia */
    await prep();
    await arma(A);
    await A.f.evaluate(cc => { window.__pA = (async () => { Ord.B.competencias['2025-07'] = cc; Ord.aud('teste A', '2025-07'); await Ord.gravar('2025-07', 'importação'); })().then(() => 'ok', e => 'erro: ' + e.message); }, c('zzA4', '2026-11-15T12:11:00.000Z'));
    await esperaPresa(A); const base2 = await conecta(2); await desarma(A);
    const r4 = await A.f.evaluate(() => __pA);
    const p2 = await A.f.evaluate(async () => { try { return await (await (await __b2.getFileHandle('ordens-base.json')).getFile()).text(); } catch (e) { return ''; } });
    const r4b = await A.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); const outra = !Ord.pend && (Ord.pendOutras || []).some(p => p.comps.includes('2025-07')) && !JSON.stringify(Ord.B.competencias['2025-07'] || '').includes('zzA4'); Ord.B.competencias['2025-08'] = { marca: 'zzA4b', linhas: [] }; Ord.aud('teste A', '2025-08'); const ok = setInterval(() => { const b = document.querySelector('#cOk'); if (b) b.click(); }, 100);   /* pasta sem ordens-base.json: confirma criar */
      try { await Ord.gravar('2025-08', 'importação'); return outra ? 'gravou' : 'gravou, mas sem a pendência de outra pasta à parte'; } catch (e) { return 'erro: ' + e.message; } finally { clearInterval(ok); } });
    const p2b = await A.f.evaluate(async () => { try { return await (await (await __b2.getFileHandle('ordens-base.json')).getFile()).text(); } catch (e) { return ''; } });
    const pend4 = await A.f.evaluate(async () => JSON.stringify(await Store.IDB.get('ordens.pends')) || '');
    caso(base2 === 'base-p2' && /^erro/.test(r4) && !p2.includes('zzA4') && r4b === 'gravou' && !p2b.includes('"zzA4"') && p2b.includes('zzA4b') && pend4.includes('2025-07'),
      'Ordens 4 pasta trocada durante a cópia: nada vai para a pasta nova; lá a pendência não é aplicada e importação nova é gravada',
      `base ${base2} · A ${r4} · pasta nova tem A ${p2.includes('zzA4')} · na pasta nova ${r4b} · pendência ${pend4.slice(0, 120)}`);
    await conecta(1);
    const r4c = await A.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); try { await Ord.reenviar(); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    caso(r4c === 'ok' && JSON.stringify((await lerOrd()).competencias['2025-07'] || '').includes('zzA4'), 'Ordens 4b de volta à pasta de origem, a pendência é gravada nela', r4c);

    /* 5 · Produção: pasta trocada durante a cópia */
    await A.f.evaluate(() => { Store.S.lastDailyBackup = ''; window.__k1 = Store.S.db.baseId + '|' + Store.S.backend.pastaId; window.__pend1 = async () => (await Promise.all((await Store.IDB.chaves('pend:')).map(k => Store.IDB.get(k)))).concat([await Store.IDB.get('pending')], Object.values((await Store.IDB.get('pending.outras')) || {})).find(p => p && p.db && p.baseId + '|' + (p.pastaId || '') === __k1);   /* 3.2.231: uma chave por pendência ('pend:' + id) */ });
    await arma(A);
    await A.f.evaluate(() => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA5', field: 'x', before: '', after: '1' }); }); window.__pA = Store.flush().then(() => 'ok', e => 'erro: ' + e.message); });
    await esperaPresa(A); const b5 = await conecta(2); await desarma(A);
    await A.f.evaluate(() => __pA); await A.p.waitForTimeout(2500);
    const s5 = await A.f.evaluate(async () => {
      const t2 = await (await (await __b2.getFileHandle('oee-vacutainer-base.json')).getFile()).text(), t1 = await (await (await __b1.getFileHandle('oee-vacutainer-base.json')).getFile()).text();
      const p = await __pend1();
      return { b2: t2.includes('zzA5'), b1: t1.includes('zzA5'), guardada: !!(p && JSON.stringify(p.db.auditLog).includes('zzA5') && p.baseId !== 'base-p2'), oferta: !!document.querySelector('[data-vac-pend-outra]'), st: Store.S.status, dirty: Store.S.dirty };
    });
    caso(b5 === 'base-p2' && !s5.b2 && s5.guardada && s5.oferta, 'Produção 5 pasta trocada durante a cópia: a alteração de A não vai para a pasta nova, fica guardada e é oferecida', JSON.stringify(s5));
    await A.f.evaluate(() => document.querySelectorAll('.modal-bg,.modal,[data-modal]').forEach(m => m.remove()));
    await conecta(1);
    const r5 = await A.f.evaluate(async () => { const p = await __pend1(); if (!Store.pendenteCompativel(p)) return 'incompatível'; await Store.applyPending(p); return 'ok'; });
    const t5 = await A.f.evaluate(async () => (await (await (await __b1.getFileHandle('oee-vacutainer-base.json')).getFile()).text()).includes('zzA5'));
    caso(r5 === 'ok' && t5, 'Produção 5b de volta à pasta de origem, a alteração de A é gravada nela', `${r5} · na pasta de origem ${t5}`);

    const nao = () => A.f.evaluate(() => document.querySelectorAll('.modal-bg,.modal,[data-modal]').forEach(m => m.remove()));
    const recarga = () => A.f.evaluate(async () => { if (!Ord.carregado) await Ord.carregar(); });
    const tentaOrd = (comp, marca) => A.f.evaluate(async ([comp, marca]) => { Ord.B.competencias[comp] = { marca, linhas: [] }; Ord.aud('teste A ' + marca, comp); try { await Ord.gravar(comp, 'importação'); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }, [comp, marca]);
    const pendente = async (comp, marca) => { await A.p.evaluate(() => { window.__g.falhaOrd = true; }); const r = await grava(A, comp, c(marca, '2026-11-15T12:20:00.000Z')); await A.p.evaluate(() => { window.__g.falhaOrd = false; }); return r; };
    const temNa = (q, m, arq = 'ordens-base.json') => A.f.evaluate(async ([q, m, arq]) => { try { return (await (await (await (q === 3 ? __b3 : q === 2 ? __b2 : __b1).getFileHandle(arq)).getFile()).text()).includes(m); } catch (e) { return false; } }, [q, m, arq]);
    await nao(); await conecta(1);
    /* p3: cópia da pasta de origem, com a MESMA base */
    await A.f.evaluate(async () => {
      const r3 = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio-p3', { create: true }), b3 = await r3.getDirectoryHandle('00. Bases', { create: true });
      for (const n of ['vacutainer-cadastros.json', 'oee-vacutainer-base.json', 'ordens-base.json']) { const t = await (await (await __b1.getFileHandle(n)).getFile()).text(); const w = await (await b3.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }
      window.__d3 = r3; window.__b3 = b3;
    });
    const conecta3 = () => A.f.evaluate(async () => { await connectFolder(__d3, false); await new Promise(r => setTimeout(r, 300)); return Store.S.backend.pastaId + '|' + Store.S.db.baseId; });

    /* 6 · F5 com a base "aguardando" */
    await prep();
    const r6a = await pendente('2025-09', 'zzA6');
    const r6 = await A.f.evaluate(async () => {
      const db = JSON.parse(Store.serialize(Store.S.db)); db.baseId = 'base-cache-provisoria'; await Store.startAwaiting(db, __d1); Ord.carregado = false; await Ord.carregar(true);
      const antes = { outra: !!Ord.pendOutra || (Ord.pendOutras || []).length > 0, volte: /Volte àquela pasta/.test(Ord.err) };
      await connectFolder(__d1, false); await new Promise(r => setTimeout(r, 300));
      const releu = !Ord.carregado; if (!Ord.carregado) await Ord.carregar();
      const pend = !!(Ord.pend && Ord.pend.comps.includes('2025-09')), outra = !!Ord.pendOutra || (Ord.pendOutras || []).length > 0;
      Ord.B.competencias['2025-10'] = { marca: 'zzA6b', linhas: [] }; Ord.aud('teste A', '2025-10'); let g; try { await Ord.gravar('2025-10', 'importação'); g = 'ok'; } catch (e) { g = 'erro: ' + e.message; }
      return { antes, releu, pend, outra, g, modo: Store.S.mode };
    });
    caso(/^erro/.test(r6a) && !r6.antes.outra && !r6.antes.volte && r6.releu && r6.pend && !r6.outra && r6.g === 'ok' && await temNa(1, 'zzA6') && await temNa(1, 'zzA6b'),
      'Ordens 6 F5 com a base aguardando: nada de "outra pasta"; ao conectar, relê, a pendência volta e importação nova é aceita', JSON.stringify(r6));
    await nao();

    /* 7 · mesma pasta, base criada de novo */
    await prep();
    const r7a = await pendente('2025-11', 'zzA7');
    await A.f.evaluate(async () => { const h = await __b1.getFileHandle('oee-vacutainer-base.json'), t = await (await h.getFile()).text(); window.__base1 = t; const b = JSON.parse(t); b.baseId = 'base-recriada'; b.saveId = 'sv-recriada'; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); });
    await conecta(1); await recarga();
    const r7 = await A.f.evaluate(async () => {
      const o = (Ord.pendOutras || []).find(p => p.comps.includes('2025-11')), k = o && o._k;
      Ord.B.competencias['2025-12'] = { marca: 'zzA7b', linhas: [] }; Ord.aud('teste A', '2025-12'); let g; try { await Ord.gravar('2025-12', 'importação'); g = 'ok'; } catch (e) { g = 'erro: ' + e.message; }
      go('ordens'); await new Promise(r => setTimeout(r, 400));
      const nota = document.querySelector('[data-vac-ord-outra]'), txt = nota ? nota.textContent : '';
      window.__dl = null; const dl0 = window.download; window.download = (n, t) => { window.__dl = { n, t }; };
      const exp = nota && nota.querySelector('[data-opo="exp"]'); if (exp) exp.click(); await new Promise(r => setTimeout(r, 200)); window.download = dl0;
      const desc = nota && nota.querySelector('[data-opo="desc"]'); if (desc) desc.click(); await new Promise(r => setTimeout(r, 200));
      const dlg = document.querySelector('#cOk'), pergunta = dlg ? dlg.closest('.modal, .modal-bg, [data-modal]').textContent : ''; if (dlg) dlg.click(); await new Promise(r => setTimeout(r, 400));
      const ainda = !!((await Store.IDB.get('ordens.pends')) || {})[k];
      return { k: !!k, base: /outra base/.test(txt), g, dl: !!(__dl && /zzA7/.test(__dl.t)), pergunta: /Descartar/.test(pergunta) && /zzA7|2025|nov/i.test(pergunta), ainda, nota: txt.slice(0, 160) };
    });
    caso(/^erro/.test(r7a) && r7.k && r7.base && r7.g === 'ok' && r7.dl && r7.pergunta && !r7.ainda && await temNa(1, 'zzA7b') && !(await temNa(1, 'zzA7"')),
      'Ordens 7 base criada de novo na mesma pasta: pendência de outra base, importação nova segue, Exportar e Descartar com confirmação', JSON.stringify(r7));
    await A.f.evaluate(async () => { const w = await (await __b1.getFileHandle('oee-vacutainer-base.json')).createWritable(); await w.write(__base1); await w.close(); go('launch'); });
    await nao(); await conecta(1);

    /* 7b · mesma base noutra pasta: Gravar nesta pasta */
    await prep();
    const r7ba = await pendente('2026-01', 'zzA7c');
    const id3 = await conecta3(); await recarga();
    const r7b = await A.f.evaluate(async () => {
      Ord.B.competencias['2026-02'] = { marca: 'zzA7d', linhas: [] }; Ord.aud('teste A', '2026-02'); let g; try { await Ord.gravar('2026-02', 'importação'); g = 'ok'; } catch (e) { g = 'erro: ' + e.message; }
      go('ordens'); await new Promise(r => setTimeout(r, 400));
      const nota = document.querySelector('[data-vac-ord-outra]'), txt = nota ? nota.textContent : '', b = nota && nota.querySelector('[data-opo="aqui"]'); if (b) b.click(); await new Promise(r => setTimeout(r, 200));
      const dlg = document.querySelector('#cOk'), pergunta = dlg ? dlg.closest('.modal, .modal-bg, [data-modal]').textContent : ''; if (dlg) dlg.click(); await new Promise(r => setTimeout(r, 1500));
      go('launch');
      return { g, pasta: /outra pasta/.test(txt), pergunta, sobra: Object.keys((await Store.IDB.get('ordens.pends')) || {}).length };
    });
    caso(/^erro/.test(r7ba) && /Somente-Ficticio-p3/.test(id3) && r7b.g === 'ok' && r7b.pasta && /Somente-Ficticio\b/.test(r7b.pergunta) && /Somente-Ficticio-p3/.test(r7b.pergunta) && await temNa(3, 'zzA7c') && await temNa(3, 'zzA7d') && !(await temNa(1, 'zzA7c')) && r7b.sobra === 0,
      'Ordens 7b mesma base noutra pasta: "Gravar nesta pasta" pergunta nomeando as duas pastas e grava nesta', `${id3} · ${JSON.stringify(r7b).slice(0, 400)}`);
    await nao(); await conecta(1);

    /* 8 · Produção: cópia da pasta com a mesma base, troca durante a cópia diária */
    await A.f.evaluate(() => { Store.S.lastDailyBackup = ''; window.__k1 = Store.S.db.baseId + '|' + Store.S.backend.pastaId; window.__pend1 = async () => (await Promise.all((await Store.IDB.chaves('pend:')).map(k => Store.IDB.get(k)))).concat([await Store.IDB.get('pending')], Object.values((await Store.IDB.get('pending.outras')) || {})).find(p => p && p.db && p.baseId + '|' + (p.pastaId || '') === __k1);   /* 3.2.231: uma chave por pendência ('pend:' + id) */ });
    await arma(A);
    await A.f.evaluate(() => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA8', field: 'x', before: '', after: '1' }); }); window.__pA = Store.flush().then(() => 'ok', e => 'erro: ' + e.message); });
    await esperaPresa(A); const id8 = await conecta3(); await desarma(A);
    await A.f.evaluate(() => __pA); await A.p.waitForTimeout(2500);
    const s8 = await A.f.evaluate(async () => { const p = await __pend1(); return { guardada: !!(p && JSON.stringify(p.db.auditLog).includes('zzA8')), st: Store.S.status, dirty: Store.S.dirty, oferta: !!document.querySelector('[data-vac-pend-outra]') }; });
    const b8 = { p3: await temNa(3, 'zzA8', 'oee-vacutainer-base.json'), p1: await temNa(1, 'zzA8', 'oee-vacutainer-base.json') };
    caso(/Somente-Ficticio-p3/.test(id8) && !b8.p3 && s8.st !== 'salvo' && (s8.guardada || b8.p1) && s8.guardada && s8.oferta,
      'Produção 8 cópia da pasta com a mesma base, troca durante a cópia diária: nunca "salvo" sem a alteração; ela fica guardada para a origem', JSON.stringify({ id8, s8, b8 }));
    await nao();

    /* 9 · Produção: gravar na outra pasta não apaga a pendência da origem */
    await A.f.evaluate(async () => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA9', field: 'x', before: '', after: '1' }); }); await Store.flush(); await new Promise(r => setTimeout(r, 300)); });
    const s9 = await A.f.evaluate(async () => ({ st: Store.S.status, origem: !!(await __pend1()) }));
    caso(await temNa(3, 'zzA9', 'oee-vacutainer-base.json') && s9.origem, 'Produção 9 gravar na outra pasta não apaga a pendência da origem', JSON.stringify(s9));

    /* 10 · Produção: Restaurar na outra pasta não apaga a pendência da origem */
    const s10 = await A.f.evaluate(async () => { await Store.manualBackup(); const L = await Store.listBackups(), n = L[0] && (L[0].name || L[0]); let r; try { await Store.restoreBackup(n, 'teste'); r = 'ok'; } catch (e) { r = 'erro: ' + e.message; } return { r, n: L.length, origem: !!(await __pend1()) }; });
    caso(s10.r === 'ok' && s10.origem, 'Produção 10 Restaurar na outra pasta não apaga a pendência da origem', JSON.stringify(s10));
    await nao(); await conecta(1);
    const r9 = await A.f.evaluate(async () => { const p = await __pend1(); if (!p) return 'sem pendência'; if (!Store.pendenteCompativel(p)) return 'incompatível'; await Store.applyPending(p); return (await __pend1()) ? 'ficou' : 'ok'; });
    caso(r9 === 'ok' && await temNa(1, 'zzA8', 'oee-vacutainer-base.json'), 'Produção 9b de volta à origem, a pendência é oferecida e gravada nela', r9);
    await nao();

    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  });
  /* 12 a 15 · devolução do juiz (r3) */
  await duas('oee', 'Módulo Produção', async (A, B) => {
    await A.p.evaluate(gancho); await A.f.evaluate(gancho);
    for (const X of [A, B]) await X.f.waitForFunction(() => Store.S.mode === 'pasta');
    /* "Criar arquivo?" (cópia deste navegador) e as confirmações das saídas: OK sozinho */
    await A.f.evaluate(() => { window.__ok = setInterval(() => { const b = document.querySelector('#cOk'); if (b) b.click(); }, 50); window.__av = []; window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; });
    await A.f.evaluate(async () => {
      const r = await parent.showDirectoryPicker(), b1 = await r.getDirectoryHandle('00. Bases'); try { await b1.removeEntry('ordens-base.json'); } catch (e) { }
      const nova = async q => { const rq = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio-p' + q, { create: true }), bq = await rq.getDirectoryHandle('00. Bases', { create: true });
        const cp = async (n, f) => { const t = await (await (await b1.getFileHandle(n)).getFile()).text(); const w = await (await bq.getFileHandle(n, { create: true })).createWritable(); await w.write(f ? f(t) : t); await w.close(); };
        await cp('vacutainer-cadastros.json'); await cp('oee-vacutainer-base.json', t => { const b = JSON.parse(t); b.baseId = 'base-p' + q; b.saveId = 'sv-p' + q; b.auditLog = []; return JSON.stringify(b); }); return [rq, bq]; };
      window.__D = { 1: [r, b1] }; for (const q of [2, 4, 5]) window.__D[q] = await nova(q);
    });
    const conecta = q => A.f.evaluate(async q => { await connectFolder(__D[q][0], false); await new Promise(r => setTimeout(r, 300)); document.querySelectorAll('.overlay').forEach(m => m.remove()); Ord.carregado = false; await Ord.carregar(true); return Store.S.db.baseId; }, q);
    const temNa = (q, m) => A.f.evaluate(async ([q, m]) => { try { return (await (await (await __D[q][1].getFileHandle('ordens-base.json')).getFile()).text()).includes(m); } catch (e) { return false; } }, [q, m]);
    const imp = (comp, marca, falha = false) => A.f.evaluate(async ([comp, marca, falha]) => { top.__g.falhaOrd = falha; Ord.B.competencias[comp] = { planta: 'PF01', linhas: [], marca }; Ord.aud('teste ' + marca, comp); try { await Ord.gravar(comp, 'importação'); return 'ok'; } catch (e) { return 'erro: ' + e.message; } finally { top.__g.falhaOrd = false; } }, [comp, marca, falha]);
    const pends = () => A.f.evaluate(async () => JSON.stringify((await Store.IDB.get('ordens.pends')) || {}));

    /* 12 · pasta sem arquivo: Gravar de novo grava a pendência, não a cópia da outra pasta */
    await conecta(1);
    const r12a = await imp('2025-01', 'zzJ1', true);
    await conecta(2); const r12b = await imp('2025-02', 'zzF2');
    await conecta(1);
    const r12 = await A.f.evaluate(async () => { const tinha = !!(Ord.pend && Ord.pend.comps.includes('2025-01')); try { await Ord.reenviar(); return tinha ? 'ok' : 'sem pendência'; } catch (e) { return 'erro: ' + e.message; } });
    const p12 = await pends();
    caso(/^erro/.test(r12a) && r12b === 'ok' && r12 === 'ok' && await temNa(1, 'zzJ1') && !(await temNa(1, 'zzF2')) && !(await temNa(2, 'zzJ1')) && !p12.includes('zzJ1'),
      'Ordens 12 pasta sem arquivo: "Gravar de novo" grava a pendência dela (jan/2025), não a cópia da outra pasta',
      JSON.stringify({ r12a, r12b, r12, A_jan: await temNa(1, 'zzJ1'), A_fev: await temNa(1, 'zzF2'), p2_jan: await temNa(2, 'zzJ1'), pend: p12.slice(0, 160) }));

    /* 12c · a pasta sem arquivo não recebe as competências da cópia de outra pasta */
    await conecta(1); await conecta(4); const r12c = await imp('2025-03', 'zzM4');
    caso(r12c === 'ok' && await temNa(4, 'zzM4') && !(await temNa(4, 'zzJ1')) && !(await temNa(4, 'zzF2')), 'Ordens 12c pasta sem arquivo não recebe as competências da cópia de outra pasta',
      JSON.stringify({ r12c, jan: await temNa(4, 'zzJ1'), fev: await temNa(4, 'zzF2') }));

    /* 13 · Gravar nesta pasta com competência em comum: recusa */
    await conecta(1); const r13a = await imp('2025-05', 'zzX1', true);
    await conecta(5); const r13b = await imp('2025-05', 'zzX5', true);
    const r13 = await A.f.evaluate(async () => { const o = (Ord.pendOutras || []).find(p => p.comps.includes('2025-05')); if (!o) return 'sem a outra'; try { await Ord.pendAqui(o._k); return 'gravou'; } catch (e) { return 'erro: ' + e.message; } });
    const p13 = await pends();
    caso(/^erro/.test(r13a) && /^erro/.test(r13b) && /^erro: /.test(r13) && /mai/i.test(r13) && /Exportar/.test(r13) && p13.includes('zzX1') && p13.includes('zzX5') && !(await temNa(5, 'zzX')),
      'Ordens 13 "Gravar nesta pasta" com a mesma competência pendente aqui: recusa, diz qual e indica Exportar; as duas ficam', JSON.stringify({ r13a, r13b, r13, pend: p13.slice(0, 200) }));

    /* 13b · sem competência em comum, numa pasta sem arquivo: grava as duas (antes, descarta aqui a pendência de mai/2025 da pasta 1, recusada no 13) */
    const r13x = await A.f.evaluate(async () => { const o = (Ord.pendOutras || []).find(p => p.comps.includes('2025-05')); if (!o) return 'sem a outra'; await Ord.pendDescartar(o._k); return 'ok'; });
    await conecta(1); const r13c = await imp('2025-06', 'zzY1', true);
    await conecta(5); const r13d = await imp('2025-07', 'zzY5', true);
    const r13e = await A.f.evaluate(async () => { const o = (Ord.pendOutras || []).find(p => p.comps.includes('2025-06')); if (!o) return 'sem a outra'; try { await Ord.pendAqui(o._k); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    caso(/^erro/.test(r13c) && /^erro/.test(r13d) && r13e === 'ok' && await temNa(5, 'zzY1') && await temNa(5, 'zzY5') && await temNa(5, 'zzX5') && r13x === 'ok' && !(await pends()).includes('zzY'),
      'Ordens 13b "Gravar nesta pasta" sem competência em comum, pasta sem arquivo: grava as duas', JSON.stringify({ r13c, r13d, r13e, Y1: await temNa(5, 'zzY1'), Y5: await temNa(5, 'zzY5'), X5: await temNa(5, 'zzX5') }));

    /* 14 · pendência antiga sem visto: a importação da outra estação vai para 00. Backups/Ordens, com aviso */
    await conecta(1);
    const r14a = await imp('2025-08', 'zzV1', true);
    const r14b = await B.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); Ord.B.competencias['2025-08'] = { planta: 'PF01', linhas: [], marca: 'zzV2' }; Ord.aud('teste B', '2025-08'); try { await Ord.gravar('2025-08', 'importação'); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    const r14 = await A.f.evaluate(async () => { const m = await Store.IDB.get('ordens.pends'), k = Ord.chavePasta(), p = m[k]; delete m[k]; delete p.visto; delete p.pasta; delete p.dados; delete p.pastaNome; delete p.pid; await Store.IDB.set('ordens.pends', m); await Store.IDB.set('ordens.pend', p);
      __av.length = 0; Ord.carregado = false; await Ord.carregar(true); try { await Ord.reenviar(); return 'gravou sem perguntar'; } catch (e) { if (!/mudou na pasta/.test(e.message)) return 'erro: ' + e.message; } try { const d = Ord.duvida[0]; await Ord.duvUsarMinha(d.c, d.h); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    const bk14 = await A.f.evaluate(async () => { const r = await parent.showDirectoryPicker(); let d = await r.getDirectoryHandle('00. Backups'); d = await d.getDirectoryHandle('Ordens'); const L = []; for await (const [k, h] of d.entries()) if (h.kind === 'file' && (await (await h.getFile()).text()).includes('zzV2')) L.push(k); return L; });
    const av14 = await A.f.evaluate(() => __av.slice());
    caso(/^erro/.test(r14a) && r14b === 'ok' && r14 === 'ok' && await temNa(1, 'zzV1') && bk14.length >= 1 && av14.some(a => /alterado por outra pessoa/.test(a)),
      'Ordens 14 pendência antiga sem visto: a importação da outra estação na mesma competência vai para 00. Backups/Ordens, com aviso', JSON.stringify({ r14a, r14b, r14, bk14, av: av14.slice(0, 3) }));

    /* 15 · Produção: fechar no X a janela da pendência e editar não apaga a pendência */
    const r15 = await A.f.evaluate(async () => {
      clearInterval(__ok);
      const db = JSON.parse(Store.serialize(Store.S.db)); db.auditLog = (db.auditLog || []).concat([{ id: 'a-zzP1', ts: '2026-11-15T12:40:00.000Z', user: 'Pessoa Fictícia A', action: 'edição', entity: 'prova', entityId: 'zzP1', field: 'x', before: '', after: '1', dbVersion: Store.S.baseVersion + 1 }]);
      await Store.IDB.set('pending', { db, baseVersion: Store.S.baseVersion, at: '2026-11-15T12:40:00.000Z', mode: 'pasta', baseId: Store.S.db.baseId, pastaId: Store.S.backend.pastaId || '', pasta: Store.S.backend.dir.name, rev: 1 });
      await connectFolder(__D[1][0], false); await new Promise(r => setTimeout(r, 500));
      const janela = [...document.querySelectorAll('.overlay')].find(o => /Alterações não gravadas/.test(o.textContent)); if (!janela) return { janela: false };
      janela.querySelector('[data-close]').click(); await new Promise(r => setTimeout(r, 300));
      Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzP2', field: 'x', before: '', after: '2' }); }); await Store.flush(); await new Promise(r => setTimeout(r, 500));
      const guard = JSON.stringify((await Promise.all((await Store.IDB.chaves('pend:')).map(k => Store.IDB.get(k)))).concat([await Store.IDB.get('pending')], Object.values((await Store.IDB.get('pending.outras')) || {})));
      return { janela: true, p1: guard.includes('zzP1'), st: Store.S.status };
    });
    caso(r15.janela && r15.p1 && await A.f.evaluate(async () => (await (await (await __D[1][1].getFileHandle('oee-vacutainer-base.json')).getFile()).text()).includes('zzP2')),
      'Produção 15 fechar no X a janela da pendência e editar: a pendência fica guardada e a edição nova é gravada', JSON.stringify(r15));

    /* 15b-15e · Produção: a pendência fechada no X (r4 do juiz) */
    await A.f.evaluate(() => {
      const dorme = ms => new Promise(r => setTimeout(r, ms));
      window.__X = {
        dorme,
        limpa: async () => { await Store.IDB.troca([], (await Store.IDB.chaves('pend:')).concat(['pending', 'pending.outras'])); },
        poe: async (mode, at, marca) => { const db = JSON.parse(Store.serialize(Store.S.db)); db.auditLog = (db.auditLog || []).concat([{ id: 'a-' + marca, ts: at, user: 'Pessoa Fictícia A', action: 'edição', entity: 'prova', entityId: marca, field: 'x', before: '', after: '1', dbVersion: Store.S.baseVersion + 1 }]);
          const p = { db, baseVersion: Store.S.baseVersion, at, mode, baseId: Store.S.db.baseId, rev: 1 }; if (mode === 'pasta') Object.assign(p, { pastaId: Store.S.backend.pastaId || '', pasta: Store.S.backend.dir.name }); await Store.IDB.set('pending', p); },
        janela: () => [...document.querySelectorAll('.overlay')].find(o => /Alterações não gravadas/.test(o.textContent)),
        abre: async () => { const v = __X.janela(); if (v) v.querySelector('[data-close]').click(); await dorme(200); await connectFolder(__D[1][0], false); await dorme(600); return __X.janela(); },
        fecha: async j => { j.querySelector('[data-close]').click(); await dorme(400); },
        chaves: async () => Store.IDB.chaves('pend:'),   /* 3.2.231: fechar no X não move nada; cada guardada tem a sua chave */
        naBase: async marca => (await (await (await __D[1][1].getFileHandle('oee-vacutainer-base.json')).getFile()).text()).includes(marca)
      };
    });
    for (const [k, mode] of [['15b', 'local'], ['15c', 'aguardando']]) {
      const r = await A.f.evaluate(async mode => {
        await __X.limpa(); await __X.poe(mode, '2026-11-15T12:50:00.000Z', 'zzL-' + mode);
        let j = await __X.abre(); if (!j) return { j1: false }; const l1 = !!j.querySelector('[data-vac-pend-local]'); await __X.fecha(j);
        const ch = await __X.chaves(); j = await __X.abre(); const j2 = !!j, l2 = !!(j && j.querySelector('[data-vac-pend-local]')); if (j) await __X.fecha(j);
        const ch2 = await __X.chaves(); j = await __X.abre(); const j3 = !!j; if (j) await __X.fecha(j);
        return { j1: true, l1, ch, j2, l2, ch2, j3 };
      }, mode);
      caso(r.j1 && r.l1 && r.j2 && r.l2 && r.j3 && r.ch.length === 1 && r.ch2.length === 1,
        `Produção ${k} pendência ${mode === 'local' ? 'do modo local' : 'de "aguardando"'} fechada no X: volta a ser oferecida ao conectar de novo, sempre a mesma`, JSON.stringify(r));
    }
    const r15d = await A.f.evaluate(async () => {
      await __X.limpa(); await __X.poe('pasta', '2026-11-15T13:00:00.000Z', 'zzQ1');
      let j = await __X.abre(); if (!j) return { j1: false }; await __X.fecha(j);
      j = await __X.abre(); const ap = j && j.querySelector('#pApply'); if (!ap) return { j1: true, ap: false };
      top.__g.falhaBase = true; ap.click(); await __X.dorme(1500); const falhou = !(await __X.naBase('zzQ1'));
      top.__g.falhaBase = false; try { await Store.flush(); } catch (e) { } await __X.dorme(800); const gravou = await __X.naBase('zzQ1');
      j = await __X.abre(); const j3 = !!j, txt = j ? j.textContent.slice(0, 300) : ''; if (j) await __X.fecha(j);
      return { j1: true, ap: true, falhou, gravou, j3, txt, ch: await __X.chaves() };
    });
    caso(r15d.ap && r15d.falhou && r15d.gravou && !r15d.j3 && !r15d.ch.length,
      'Produção 15d a fechada no X, "Gravar agora" falha e depois grava: não volta a ser oferecida', JSON.stringify(r15d));
    const r15e = await A.f.evaluate(async () => {
      await __X.limpa(); await __X.poe('pasta', '2026-11-15T13:10:00.000Z', 'zzR1');
      let j = await __X.abre(); if (!j) return { j1: false }; await __X.fecha(j);
      await __X.poe('pasta', '2026-11-15T13:20:00.000Z', 'zzR2'); j = await __X.abre(); if (!j) return { j1: true, j2: false }; await __X.fecha(j);
      const ch = await __X.chaves(), vistas = [];
      for (let i = 0; i < 3; i++) { j = await __X.abre(); if (!j) break; vistas.push([...j.querySelectorAll('p')].slice(0, 2).map(p => p.textContent).join(' ').slice(0, 220)); /* a 1ª linha é o autor; a 2ª diz quando foi */ j.querySelector('#pDisc').click(); await __X.dorme(300); const ok = document.querySelector('#cOk'); if (ok) ok.click(); await __X.dorme(700); }
      return { j1: true, j2: true, ch, vistas, ch2: await __X.chaves() };
    });
    caso(r15e.j2 && r15e.ch.length === 2 && r15e.vistas.length === 2 && r15e.vistas[0] !== r15e.vistas[1] && !r15e.ch2.length,
      'Produção 15e duas fechadas no X na mesma pasta: não se sobrescrevem e cada uma é oferecida uma vez só', JSON.stringify(r15e));
    const r15f = await A.f.evaluate(async () => {
      await __X.limpa(); await __X.poe('pasta', '2026-11-15T13:30:00.000Z', 'zzM1'); const p = await Store.IDB.get('pending'); p.baseVersion = Store.S.baseVersion - 1; await Store.IDB.set('pending', p);
      const j = await __X.abre(); if (!j) return { j: false }; const m = j.querySelector('[data-vac-pend-mudou]'), txt = j.textContent; j.querySelector('#pDisc').click(); await __X.dorme(300); const ok = document.querySelector('#cOk'); if (ok) ok.click(); await __X.dorme(500);
      return { j: true, mudou: !!m, outra: /outra pessoa/.test(txt), txt: (m ? m.textContent : txt).slice(0, 200) };
    });
    caso(r15f.j && r15f.mudou && !r15f.outra, 'Produção 15f a base mudou desde a pendência: o aviso diz a última gravação, sem "outra pessoa" (pode ter sido esta estação)', JSON.stringify(r15f));
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  });
  /* 11 · duas abas do mesmo navegador */
  await duas('oee', 'Módulo Produção', async (A, B) => {
    for (const X of [A, B]) { await X.p.evaluate(gancho); await X.f.evaluate(gancho); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    const mesma = await A.f.evaluate(async () => { await Store.IDB.set('sonda-aba', 'A'); return 1; }) && await B.f.evaluate(async () => (await Store.IDB.get('sonda-aba')) === 'A');
    for (const X of [A, B]) await X.f.evaluate(() => Ord.carregar(true));
    await A.p.evaluate(() => { window.__g.falhaOrd = true; });
    const ra = await A.f.evaluate(async () => { Ord.B.competencias['2026-03'] = { marca: 'zzT1', linhas: [] }; Ord.aud('aba 1', '2026-03'); try { await Ord.gravar('2026-03', 'importação'); return 'ok'; } catch (e) { return 'erro'; } });
    await A.p.evaluate(() => { window.__g.falhaOrd = false; });
    const rb = await B.f.evaluate(async () => { Ord.B.competencias['2026-04'] = { marca: 'zzT2', linhas: [] }; Ord.aud('aba 2', '2026-04'); try { await Ord.gravar('2026-04', 'importação'); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    const d = JSON.stringify((await A.p.evaluate(() => __ler('ordens-base.json'))).competencias);
    const ficou = await A.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); return !!(Ord.pend && Ord.pend.comps.includes('2026-03')); });
    caso(mesma && ra === 'erro' && rb === 'ok' && d.includes('zzT2') && (d.includes('zzT1') || ficou),
      'Ordens 11 duas abas do mesmo navegador: a pendência de uma aba não some quando a outra grava na mesma pasta', JSON.stringify({ mesma, ra, rb, comT1: d.includes('zzT1'), ficou }));
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  }, ['A', 'A']);
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok ord-pend');
})().catch(e => { console.error(e); process.exit(1); });
