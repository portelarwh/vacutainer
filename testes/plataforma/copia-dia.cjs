// COPIA-DIA-ORDENS (3.2.201, P1, coordenação 23/12/2026; roteiro do chat da Administração). A cópia de segurança (diária, ou antes de
// substituir) é escrita entre a leitura da base e a escrita. O que outra estação grava nesse intervalo saía do arquivo: em Ordens, calado
// (não voltava nem avisava); na Produção, voltava só quando a outra estação relia. Regra: reler logo depois da cópia, antes de escrever; se o
// texto mudou, recomeçar e reaplicar sobre a versão nova.
// Duas estações (A segura a escrita da cópia; B grava no meio). Casos:
//   Ordens 1 competências diferentes · Ordens 2 a mesma competência (a de A fica, o registro de B na auditoria também) · Ordens 3 substituição
//   Ordens 4 cópia diária que falha (a releitura vale também aí) · Produção 5 alteração de B durante a cópia diária de A · Produção 6 a
//   cópia que falha: A não grava por cima, a alteração de A fica guardada e a gravação seguinte leva as duas
// Esperado: logo que A termina, o arquivo tem o que A e o que B gravaram. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
/* segura em A a escrita da 1ª cópia de segurança (arquivo "-base_….json" em 00. Backups) até __solta() */
const gancho = () => {
  const T = window.top, P = FileSystemFileHandle.prototype, o = P.createWritable;
  if (!T.__g) T.__g = { nome: '', solta: null, armado: false, falha: false, todas: false, n: 0 };
  const G = T.__g;
  P.createWritable = async function (...a) {
    if (G.armado && (!G.nome || G.todas) && /-base_.*\.json$/.test(this.name)) { G.nome = this.name; G.n++; await new Promise(r => { G.solta = r; }); if (G.falha) throw new DOMException('cópia recusada (simulada)', 'NoModificationAllowedError'); }
    return o.apply(this, a);
  };
};
const arma = (A, falha = false) => A.p.evaluate(falha => { Object.assign(window.__g, { nome: '', solta: null, armado: true, falha }); }, falha);
const esperaPresa = A => A.p.waitForFunction(() => !!window.__g.solta, null, { timeout: 20000 });
const solta = A => A.p.evaluate(() => { const G = window.__g; G.armado = false; G.solta && G.solta(); return G.nome; });
const Store_naoSalvo = st => !/^salvo/.test(st);
const c = (marca, d) => ({ planta: 'PF01', linhas: [{ ordem: '1000' + marca.length, material: 'MAT-' + marca, qtd: 1 }], importadoEm: d, marca });

(async () => {
  await duas('oee', 'Módulo Produção', async (A, B) => {
    await A.p.evaluate(gancho); await A.f.evaluate(gancho);
    for (const X of [A, B]) await X.f.waitForFunction(() => Store.S.mode === 'pasta');
    const lerOrd = () => A.p.evaluate(() => __ler('ordens-base.json'));
    /* B cria o arquivo de ordens com uma competência inicial; A lê */
    await B.f.evaluate(async c0 => { await Ord.carregar(true); Ord.B.competencias['2024-12'] = c0; Ord.aud('teste', '2024-12'); await Ord.gravar('2024-12', 'importação'); }, c('ini', '2026-11-15T11:00:00.000Z'));
    for (const [n, compA, compB, motivo, falha] of [[1, '2025-01', '2025-02', 'importação'], [2, '2025-03', '2025-03', 'importação'], [3, '2024-12', '2025-04', 'substituição'], [4, '2025-05', '2025-06', 'importação', true]]) {
      await A.f.evaluate(async () => { localStorage.removeItem('ordens.bk'); window.__av = window.__av || []; __av.length = 0; if (!window.__t0) { window.__t0 = toast; toast = (...a) => { __av.push(String(a[0])); return __t0(...a); }; } await Ord.carregar(true); });
      await B.f.evaluate(() => Ord.carregar(true));
      await arma(A, !!falha);
      await A.f.evaluate(([comp, cc, motivo]) => { window.__pA = (async () => { Ord.B.competencias[comp] = cc; Ord.aud('teste A', comp); await Ord.gravar(comp, motivo); })().then(() => 'ok', e => 'erro: ' + e.message); }, [compA, c('zzA' + n, '2026-11-15T12:0' + n + ':00.000Z'), motivo]);
      await esperaPresa(A);
      await B.f.evaluate(async ([comp, cc]) => { Ord.B.competencias[comp] = cc; Ord.aud('teste B ' + cc.marca, comp); await Ord.gravar(comp, 'importação'); }, [compB, c('zzB' + n, '2026-11-15T12:1' + n + ':00.000Z')]);
      const meio = await lerOrd(), bNoMeio = JSON.stringify(meio.competencias).includes('zzB' + n);
      const nome = await solta(A), rA = await A.f.evaluate(() => __pA), av = await A.f.evaluate(() => __av.join(' | '));
      const d = await lerOrd(), comps = JSON.stringify(d.competencias), aud = JSON.stringify(d.auditoria || []);
      const bk = n === 2 ? await A.p.evaluate(async m => { const r = await showDirectoryPicker(); let d = await r.getDirectoryHandle('00. Backups'); d = await d.getDirectoryHandle('Ordens'); const L = []; for await (const [k, h] of d.entries()) if (h.kind === 'file' && /antes-sobrepor/.test(k) && (await (await h.getFile()).text()).includes(m)) L.push(k); return L; }, 'zzB' + n) : [];
      const temA = comps.includes('zzA' + n), temB = n === 2 ? aud.includes('teste B zzB' + n) && bk.length === 1 && /guardada em 00\. Backups\/Ordens/.test(av) : comps.includes('zzB' + n);
      caso(bNoMeio && rA === 'ok' && temA && temB, `Ordens ${n} ${['', 'competências diferentes', 'a mesma competência (a de B vai para 00. Backups e o aviso diz)', 'substituição', 'cópia diária que falha'][n]}: o que A e B gravaram fica no arquivo`,
        `cópia presa ${nome} · B no meio ${bNoMeio} · A ${rA} · tem A ${temA} · tem B ${temB} · cópia da versão de B ${JSON.stringify(bk)} · avisos ${av.slice(0, 300)}`);
    }

    /* Produção: alteração de B durante a cópia diária de A (5 a cópia dá certo; 6 a cópia falha: A não grava por cima e a alteração dela fica guardada) */
    const lerP = () => A.p.evaluate(() => __ler('oee-vacutainer-base.json'));
    for (const [n, falha] of [[5, false], [6, true]]) {
    await A.f.evaluate(() => { Store.S.lastDailyBackup = ''; });
    await arma(A, falha);
    await A.f.evaluate(n => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA' + n, field: 'x', before: '', after: '1' }); }); window.__pA = Store.flush().then(() => 'ok', e => 'erro: ' + e.message); }, n);
    await esperaPresa(A);
    await B.f.evaluate(n => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzB' + n, field: 'x', before: '', after: '1' }); }); return Store.flush(); }, n);
    const bNoMeio = JSON.stringify((await lerP()).auditLog).includes('zzB' + n);
    const nome = await solta(A), rA = await A.f.evaluate(() => __pA), st = await A.f.evaluate(() => Store.S.status + ' ' + (Store.S.error || ''));
    if (!falha) await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 20000 }).catch(() => {});
    const log = JSON.stringify((await lerP()).auditLog), guardada = await A.f.evaluate(async n => Store.S.dirty && JSON.stringify(Store.S.db.auditLog).includes('zzA' + n) && (await Store.IDB.chaves('pend:')).length > 0, n);
    const ok = falha ? bNoMeio && log.includes('zzB' + n) && !log.includes('zzA' + n) && guardada && Store_naoSalvo(st) : bNoMeio && log.includes('zzA' + n) && log.includes('zzB' + n);
    caso(ok, falha ? 'Produção 6 cópia diária que falha com B gravando no meio: A não grava por cima, a de B fica e a de A continua guardada' : 'Produção 5 alteração de B durante a cópia diária de A: as duas ficam no arquivo, sem esperar B reler',
      `cópia presa ${nome} · A ${rA} ${st} · B no meio ${bNoMeio} · tem A ${log.includes('zzA' + n)} · tem B ${log.includes('zzB' + n)} · guardada ${guardada}`);
    if (falha) { await A.f.evaluate(() => Store.flush()); await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 20000 }).catch(() => {}); const l2 = JSON.stringify((await lerP()).auditLog);
      caso(l2.includes('zzA' + n) && l2.includes('zzB' + n), 'Produção 6b depois da falha, a gravação seguinte leva a de A sem apagar a de B', `tem A ${l2.includes('zzA' + n)} · tem B ${l2.includes('zzB' + n)}`); }
    }
    /* Produção 7 (juiz): cópia por alteração relevante (backup:true, como fechar, reabrir e importar) com B gravando durante TODAS as cópias.
       Até 3 voltas: no máximo 4 cópias, depois "pendente" com o aviso; antes, o limite comparava outra variável e girava sem fim em "salvando". */
    {
      await A.p.evaluate(() => Object.assign(window.__g, { nome: '', solta: null, armado: true, falha: false, todas: true, n: 0 }));
      await A.f.evaluate(() => { window.__primeira = null; Store.on(w => { if (w === 'status' && window.__primeira == null && Store.S.status === 'pendente' && /várias vezes/.test(Store.S.error || '')) window.__primeira = window.top.__g.n; });
        Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzA7', field: 'x', before: '', after: '1' }); }, { backup: true, backupReason: 'teste' }); });
      let fim = '', i = 0, nb = 0;
      for (; i < 9; i++) {
        const h = await A.p.waitForFunction(() => window.__g.solta ? 'presa' : '', null, { timeout: 4000 }).then(() => 'presa', () => '');
        fim = await A.f.evaluate(() => Store.S.status + ' ' + (Store.S.error || ''));
        if (!h) break;
        await B.f.evaluate(i => { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: 'zzB7-' + i, field: 'x', before: '', after: '1' }); }); return Store.flush(); }, i); nb++;
        await A.p.evaluate(() => { const G = window.__g, s = G.solta; G.solta = null; s && s(); });
        await A.p.waitForTimeout(150);
        if (await A.f.evaluate(() => window.__primeira != null)) break;
      }
      const n = await A.p.evaluate(() => { const G = window.__g; G.armado = false; G.todas = false; const s = G.solta; G.solta = null; s && s(); return G.n; });
      const primeira = await A.f.evaluate(() => window.__primeira), ok1 = primeira != null && primeira <= 4;
      caso(ok1, 'Produção 7 B grava durante todas as cópias (backup:true): no máximo 4 cópias, depois "pendente" com o aviso, sem ficar em "salvando"', `cópias até o aviso ${primeira} · cópias no total ${n} · rodadas ${i} · estado ${fim.slice(0, 200)}`);
      await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }).catch(() => {});
      const l7 = JSON.stringify((await lerP()).auditLog), todasB = nb > 0 && Array.from({ length: nb }, (_, k) => k).every(k => l7.includes('zzB7-' + k));
      caso(l7.includes('zzA7') && todasB, 'Produção 7b depois disso, a gravação seguinte leva a de A e todas as de B', `tem A ${l7.includes('zzA7')} · todas as ${nb} de B ${todasB}`);
    }
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  });
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s):\n' + falhas.join('\n'));
  console.log('ok copia-dia');
})().catch(e => { console.error(e); process.exit(1); });
