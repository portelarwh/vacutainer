// ORD-PEND (3.2.205, coordenação 23/12/2026; achados do juiz da 3.2.201). Pendência das Ordens e troca de pasta durante a cópia.
//   1 pendente + F5 + "Gravar de novo": a importação que B gravou na mesma competência ia embora sem cópia nem aviso (o carregar já via a de B).
//     Agora a pendência guarda o que A tinha visto (pend.visto): a versão de B vai para 00. Backups/Ordens e o aviso diz.
//   1b pendência antiga, sem os campos novos (visto, pasta), continua sendo lida e gravada.
//   2 substituir a mesma competência que B mudou: uma cópia só (antes eram duas iguais, antes-sobrepor e antes-substituir).
//   3 B mudou outra competência: nenhum aviso. 3b B grava a mesma competência e depois outra, durante as cópias: o aviso sai uma vez.
//   4 Ordens, pasta trocada durante a cópia: nada vai para a pasta nova; a pendência fica presa à pasta de origem (na outra pasta não é aplicada
//     e nada novo é gravado) e volta a ser gravada na de origem.
//   5 Produção, pasta trocada durante a cópia: a alteração de A não vai para a pasta nova, não fica "salvo" sem ela e é oferecida (exportar
//     ou descartar); de volta à pasta de origem, é gravada nela.
// Duas estações na mesma pasta (OPFS); segunda pasta "p2" com outra base. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
/* segura em A a escrita das cópias de segurança ("-base_….json") até a liberação; recusa, se pedido, a escrita de ordens-base.json */
const gancho = () => {
  const T = window.top, P = FileSystemFileHandle.prototype, o = P.createWritable;
  if (!T.__g) T.__g = { solta: null, armado: false, todas: false, n: 0, falhaOrd: false };
  const G = T.__g;
  P.createWritable = async function (...a) {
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
    const r1c = await A.f.evaluate(async () => { try { await Ord.reenviar(); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    const d1 = await lerOrd(), bk1 = await copias('zzB1'), av1 = await avisos();
    caso(/^erro/.test(r1) && r1b === 'ok' && r1c === 'ok' && JSON.stringify(d1.competencias['2025-01']).includes('zzA1') && bk1.some(n => /antes-sobrepor/.test(n)) && av1.some(a => avisoOutra.test(a) && /guardada em 00\. Backups\/Ordens/.test(a)),
      'Ordens 1 pendente + F5 + Gravar de novo: a importação de B na mesma competência vai para 00. Backups/Ordens e o aviso diz',
      `A ${r1} · B ${r1b} · de novo ${r1c} · cópias com B ${JSON.stringify(bk1)} · avisos ${JSON.stringify(av1).slice(0, 300)}`);

    /* 1b · pendência antiga, sem visto e sem pasta */
    await prep();
    await A.p.evaluate(() => { window.__g.falhaOrd = true; });
    await grava(A, '2025-02', c('zzA1b', '2026-11-15T12:03:00.000Z'));
    await A.p.evaluate(() => { window.__g.falhaOrd = false; });
    const r1d = await A.f.evaluate(async () => { const p = await Store.IDB.get('ordens.pend'); delete p.visto; delete p.pasta; await Store.IDB.set('ordens.pend', p); Ord.carregado = false; await Ord.carregar(true);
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
    const r4b = await A.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); const outra = !!Ord.pendOutra && /pendente da pasta/.test(Ord.err); Ord.B.competencias['2025-08'] = { marca: 'zzA4b', linhas: [] }; try { await Ord.gravar('2025-08', 'importação'); return 'gravou'; } catch (e) { return outra ? 'recusou' : 'sem aviso: ' + e.message; } });
    const p2b = await A.f.evaluate(async () => { try { return await (await (await __b2.getFileHandle('ordens-base.json')).getFile()).text(); } catch (e) { return ''; } });
    const pend4 = await A.f.evaluate(async () => JSON.stringify(await Store.IDB.get('ordens.pend')));
    caso(base2 === 'base-p2' && /^erro/.test(r4) && !p2.includes('zzA4') && r4b === 'recusou' && !p2b.includes('zzA4') && pend4.includes('2025-07'),
      'Ordens 4 pasta trocada durante a cópia: nada vai para a pasta nova; lá a pendência não é aplicada e nada novo é gravado',
      `base ${base2} · A ${r4} · pasta nova tem A ${p2.includes('zzA4')} · na pasta nova ${r4b} · pendência ${pend4.slice(0, 120)}`);
    await conecta(1);
    const r4c = await A.f.evaluate(async () => { Ord.carregado = false; await Ord.carregar(true); try { await Ord.reenviar(); return 'ok'; } catch (e) { return 'erro: ' + e.message; } });
    caso(r4c === 'ok' && JSON.stringify((await lerOrd()).competencias['2025-07'] || '').includes('zzA4'), 'Ordens 4b de volta à pasta de origem, a pendência é gravada nela', r4c);

    /* 5 · Produção: pasta trocada durante a cópia */
    await A.f.evaluate(() => { Store.S.lastDailyBackup = ''; });
    await arma(A);
    await A.f.evaluate(() => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA5', field: 'x', before: '', after: '1' }); }); window.__pA = Store.flush().then(() => 'ok', e => 'erro: ' + e.message); });
    await esperaPresa(A); const b5 = await conecta(2); await desarma(A);
    await A.f.evaluate(() => __pA); await A.p.waitForTimeout(2500);
    const s5 = await A.f.evaluate(async () => {
      const t2 = await (await (await __b2.getFileHandle('oee-vacutainer-base.json')).getFile()).text(), t1 = await (await (await __b1.getFileHandle('oee-vacutainer-base.json')).getFile()).text();
      const p = await Store.IDB.get('pending');
      return { b2: t2.includes('zzA5'), b1: t1.includes('zzA5'), guardada: !!(p && JSON.stringify(p.db.auditLog).includes('zzA5') && p.baseId !== 'base-p2'), oferta: !!document.querySelector('[data-vac-pend-outra]'), st: Store.S.status, dirty: Store.S.dirty };
    });
    caso(b5 === 'base-p2' && !s5.b2 && s5.guardada && s5.oferta, 'Produção 5 pasta trocada durante a cópia: a alteração de A não vai para a pasta nova, fica guardada e é oferecida', JSON.stringify(s5));
    await A.f.evaluate(() => document.querySelectorAll('.modal-bg,.modal,[data-modal]').forEach(m => m.remove()));
    await conecta(1);
    const r5 = await A.f.evaluate(async () => { const p = await Store.IDB.get('pending'); if (!Store.pendenteCompativel(p)) return 'incompatível'; await Store.applyPending(p); return 'ok'; });
    const t5 = await A.f.evaluate(async () => (await (await (await __b1.getFileHandle('oee-vacutainer-base.json')).getFile()).text()).includes('zzA5'));
    caso(r5 === 'ok' && t5, 'Produção 5b de volta à pasta de origem, a alteração de A é gravada nela', `${r5} · na pasta de origem ${t5}`);

    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  });
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok ord-pend');
})().catch(e => { console.error(e); process.exit(1); });
