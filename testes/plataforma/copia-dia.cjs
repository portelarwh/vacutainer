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
  if (!T.__g) T.__g = { nome: '', solta: null, armado: false, falha: false };
  const G = T.__g;
  P.createWritable = async function (...a) {
    if (G.armado && !G.nome && /-base_.*\.json$/.test(this.name)) { G.nome = this.name; await new Promise(r => { G.solta = r; }); if (G.falha) throw new DOMException('cópia recusada (simulada)', 'NoModificationAllowedError'); }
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
      const temA = comps.includes('zzA' + n), temB = n === 2 ? aud.includes('teste B zzB' + n) : comps.includes('zzB' + n);
      caso(bNoMeio && rA === 'ok' && temA && temB, `Ordens ${n} ${['', 'competências diferentes', 'a mesma competência', 'substituição', 'cópia diária que falha'][n]}: o que A e B gravaram fica no arquivo`,
        `cópia presa ${nome} · B no meio ${bNoMeio} · A ${rA} · tem A ${temA} · tem B ${temB} · avisos ${av.slice(0, 200)}`);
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
    const log = JSON.stringify((await lerP()).auditLog), guardada = await A.f.evaluate(async n => Store.S.dirty && JSON.stringify(Store.S.db.auditLog).includes('zzA' + n) && !!(await Store.IDB.get('pending')), n);
    const ok = falha ? bNoMeio && log.includes('zzB' + n) && !log.includes('zzA' + n) && guardada && Store_naoSalvo(st) : bNoMeio && log.includes('zzA' + n) && log.includes('zzB' + n);
    caso(ok, falha ? 'Produção 6 cópia diária que falha com B gravando no meio: A não grava por cima, a de B fica e a de A continua guardada' : 'Produção 5 alteração de B durante a cópia diária de A: as duas ficam no arquivo, sem esperar B reler',
      `cópia presa ${nome} · A ${rA} ${st} · B no meio ${bNoMeio} · tem A ${log.includes('zzA' + n)} · tem B ${log.includes('zzB' + n)} · guardada ${guardada}`);
    if (falha) { await A.f.evaluate(() => Store.flush()); await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 20000 }).catch(() => {}); const l2 = JSON.stringify((await lerP()).auditLog);
      caso(l2.includes('zzA' + n) && l2.includes('zzB' + n), 'Produção 6b depois da falha, a gravação seguinte leva a de A sem apagar a de B', `tem A ${l2.includes('zzA' + n)} · tem B ${l2.includes('zzB' + n)}`); }
    }
    assert.deepEqual(A.erros.concat(B.erros), [], 'sem erro de JavaScript');
  });
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s):\n' + falhas.join('\n'));
  console.log('ok copia-dia');
})().catch(e => { console.error(e); process.exit(1); });
