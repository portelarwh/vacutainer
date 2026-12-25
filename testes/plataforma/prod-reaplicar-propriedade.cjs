// PROD-ABRE-REAPLICAR: sorteio com oráculo (coordenação, 25/12/2026). Por semente: a estação A edita sem a pasta (modo local) de 1 a 4
// registros (observação do turno e de 3 intervalos); a estação B grava na pasta alguns dos mesmos registros; A conecta e reaplica em
// rodadas, com perturbações sorteadas: conflito (B muda um registro ainda pendente entre o plano e o Confirmar), pasta que cai no meio da
// gravação, F5 no meio da gravação e B gravando outro registro durante a gravação de A. Escolhas sorteadas ("usar o meu"/"manter o da base").
// Oráculo: em cada plano, o registro que B gravou depois que A começou tem de vir como "mudou na base" e o outro como "entra sozinho"; no fim, cada registro tem na base o valor que a última decisão aplicada manda (o de A para "entra sozinho"/"usar o meu"; o último
// de B para "manter o da base"; o de B ou o original nos que A não mexeu); nenhum ID de auditoria repetido; a guardada de A não sobra com
// item pendente; sem erro de JavaScript. PROD_REAP_SEED e PROD_REAP_N escolhem as sementes. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { TIT, prepara, recarrega } = require('./prod-pend-util.cjs');
const SEED0 = +process.env.PROD_REAP_SEED || 1, N = +process.env.PROD_REAP_N || 20;
const rng = s => () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
(async () => {
  let ruins = 0;
  await duas('oee', TIT, async (A, B) => {
    const url = A.p.url().split('#')[0] + '#/oee';
    const instala = async X => { await prepara(X); await X.f.evaluate(() => {
      const raiz = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      window.__P = {
        raiz,
        conecta: async () => { await __Y.conecta(await raiz()); document.querySelectorAll('.overlay').forEach(o => o.remove()); },
        regs: () => { const d = curDay(), p = d.shifts[0]; return [{ k: 'turno|' + p.id, dia: d.id, ps: p.id }].concat(p.intervals.slice(0, 3).map(i => ({ k: 'intervalo|' + i.id, dia: d.id, iv: i.id }))); },
        edita: async (r, v) => { if (r.iv) Actions.setIv(r.dia, r.iv, 'note', v); else Actions.setShiftField(r.dia, r.ps, 'note', v); await Store.flush().catch(() => { }); await __Y.dorme(250); },
        valores: async () => { const b = JSON.parse(await __Y.lerBase(await raiz())), o = {}; for (const d of b.productionDays || []) for (const p of d.shifts || []) { o['turno|' + p.id] = p.note || ''; for (const i of p.intervals || []) o['intervalo|' + i.id] = i.note || ''; }
          const ids = (b.auditLog || []).map(a => a.id); return { o, dup: ids.length - new Set(ids).size }; },
        /* registros em que a tela de A (de onde ela parte) difere da base da pasta: para o oráculo, já "mudaram na base" */
        difere: async () => { const tira = r => { const c = Object.assign({}, r); for (const k of ['updatedAt', 'updatedBy', 'revision', '_rev', 'intervals', 'shifts', 'events']) delete c[k]; return JSON.stringify(c); };
          const b = JSON.parse(await __Y.lerBase(await raiz())), m = (db, k) => { for (const d of db.productionDays || []) for (const p of d.shifts || []) { if ('turno|' + p.id === k) return tira(p); for (const i of p.intervals || []) if ('intervalo|' + i.id === k) return tira(i); } return null; };
          return __P.regs().map(r => r.k).filter(k => m(Store.S.db, k) !== m(b, k)); },
        guardada: async m => { const L = await Store.listaGuardadas(); return L.find(p => p.mode !== 'pasta' && JSON.stringify(p.db).includes(m)) || null; }
      };
    }); };
    for (const X of [A, B]) { await instala(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    const volta = async () => {
      await A.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; await Store.IDB.set('dirHandle', await __P.raiz()); });
      for (const X of [A, B]) await X.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); if (Store.S.mode !== 'pasta') await __P.conecta(); await Store.flush().catch(() => { }); });
      await A.f.evaluate(() => __Y.limpa()); await B.f.evaluate(() => Store.checkExternal().catch(() => { }));
    };
    for (let k = 0; k < N; k++) {
      const seed = SEED0 + k, r = rng(seed * 7919), pick = L => L[Math.floor(r() * L.length)], log = [];
      try {
        await volta();
        const regs = await A.f.evaluate(() => __P.regs()), orig = (await A.f.evaluate(() => __P.valores())).o, aFinal = {}, bFinal = {}, dec = {}, marca = 'zqA' + seed + 'x';
        const bTocou = new Set(), tipoErrado = [];   /* oráculo próprio: registro que B gravou depois que A começou = "mudou na base" */
        const aSet = regs.filter(() => r() < 0.6); if (!aSet.length) aSet.push(pick(regs));
        for (const k of await A.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); return __P.difere(); })) bTocou.add(k);
        await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.dorme(200); });
        for (const [j, g] of aSet.entries()) { const v = marca + j; aFinal[g.k] = v; await A.f.evaluate(([g, v]) => __P.edita(g, v), [g, v]); }
        log.push('A local ' + aSet.map(g => g.k.split('|')[0]).join(','));
        for (const [j, g] of regs.filter(() => r() < 0.4).entries()) { const v = 'zqB' + seed + 'y' + j; bFinal[g.k] = v; bTocou.add(g.k); await B.f.evaluate(([g, v]) => __P.edita(g, v), [g, v]); log.push('B grava ' + g.k.split('|')[0]); }
        await A.f.evaluate(() => __P.conecta());
        let sobra = null;
        for (let rod = 0; rod < 7; rod++) {
          const tem = await A.f.evaluate(m => __P.guardada(m).then(p => !!p), marca); if (!tem) break;
          const calmo = rod >= 4, pert = calmo ? 'nada' : pick(['nada', 'nada', 'conflito', 'cai', 'f5', 'outra']);
          const plano = await A.f.evaluate(async m => { const p = await __P.guardada(m); return (await Store.planoReaplicar(p)).itens.map(i => ({ k: i.k, tipo: i.tipo, assin: i.assin })); }, marca);
          const pend = plano.filter(i => i.tipo === 'auto' || i.tipo === 'escolher');
          for (const i of plano) { const quer = bTocou.has(i.k) ? 'escolher' : 'auto'; if ((i.tipo === 'auto' || i.tipo === 'escolher') && i.tipo !== quer) tipoErrado.push(`r${rod} ${i.k.split('|')[0]} ${i.tipo} (esperado ${quer})`); if (i.tipo === 'fora') tipoErrado.push(`r${rod} ${i.k.split('|')[0]} fora sem motivo para isso`); }
          if (!pend.length) { sobra = plano; break; }
          let k2 = null; if (pert === 'conflito') { k2 = pick(pend).k; const g = regs.find(x => x.k === k2), v = 'zqC' + seed + 'r' + rod; bFinal[g.k] = v; bTocou.add(g.k); await B.f.evaluate(([g, v]) => __P.edita(g, v), [g, v]); }
          const esc = {}; for (const i of pend) { if (i.tipo === 'escolher') esc[i.k] = { e: r() < 0.5 ? 'meu' : 'base', assin: i.assin }; dec[i.k] = i.tipo === 'auto' ? 'auto' : esc[i.k].e; }
          if (k2) delete dec[k2];   /* mudou na base depois do plano: a decisão vista não vale; o item volta para escolher */
          log.push(`r${rod} ${pert} ` + pend.map(i => i.k.split('|')[0][0] + ':' + (i.tipo === 'auto' ? 'auto' : esc[i.k].e)).join(' '));
          if (pert === 'f5') {
            await A.f.evaluate(([m, esc]) => { top.__g.lento = 1500; __P.guardada(m).then(p => Store.reaplicar(p, esc)).catch(() => { }); }, [marca, esc]);
            await A.p.waitForTimeout(600); await recarrega(A, url); await instala(A); await A.f.evaluate(async () => { top.__g.lento = 0; await Store.IDB.set('dirHandle', await __P.raiz()); await __P.conecta(); });
            continue;
          }
          if (pert === 'cai') await A.f.evaluate(() => __Y.falha(true));
          if (pert === 'outra') { await A.f.evaluate(() => { top.__g.lento = 1200; }); }
          const run = A.f.evaluate(async ([m, esc]) => { const p = await __P.guardada(m); return Store.reaplicar(p, esc).then(x => JSON.stringify(x), e => 'erro: ' + e.message); }, [marca, esc]);
          if (pert === 'outra') { await A.p.waitForTimeout(300); const fora = regs.filter(g => !aSet.includes(g)); if (fora.length) { const g = pick(fora), v = 'zqO' + seed + 'r' + rod; bFinal[g.k] = v; bTocou.add(g.k); await B.f.evaluate(([g, v]) => __P.edita(g, v), [g, v]); } }
          const res = await run; log.push('  -> ' + res);
          /* B relê a pasta e termina a própria gravação: a de "outra" pode ter sido gravada por cima na janela do close() de A; a releitura
             a reaplica (PROD-CONF, confirmadas), como no uso real */
          log.push('  B ' + await B.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); for (let i = 0; i < 8 && Store.S.dirty; i++) { await Store.flush().catch(() => { }); await __Y.dorme(400); } return JSON.stringify({ dirty: !!Store.S.dirty, conflito: !!Store.S.conflict, status: Store.S.status || '' }); }));
          await A.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; for (let i = 0; i < 6 && Store.S.dirty; i++) { await Store.flush().catch(() => { }); await __Y.dorme(400); } document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) { await Store.resolveReload().catch(() => { }); } });
        }
        const fim = await A.f.evaluate(() => __P.valores()), restou = await A.f.evaluate(async m => { const p = await __P.guardada(m); return p ? (await Store.planoReaplicar(p)).itens.filter(i => i.tipo !== 'ja').map(i => i.k + ':' + i.tipo + (i.motivo ? ' (' + i.motivo + ')' : '')) : []; }, marca);
        const erros = [];
        for (const g of regs) {
          const d = dec[g.k], esperado = aFinal[g.k] != null ? (d === 'auto' || d === 'meu' ? aFinal[g.k] : d === 'base' ? (bFinal[g.k] ?? orig[g.k]) : '(sem decisão)') : (bFinal[g.k] ?? orig[g.k]);
          if (fim.o[g.k] !== esperado) erros.push(`${g.k.split('|')[0]} base=${fim.o[g.k]} esperado=${esperado} (decisão ${d || '-'})`);
        }
        if (tipoErrado.length) erros.push('classificação errada: ' + tipoErrado.join(', '));
        if (fim.dup) erros.push(fim.dup + ' ID(s) de auditoria repetido(s)');
        if (restou.length) erros.push('a guardada sobrou com ' + restou.join(', '));
        if (erros.length) { ruins++; console.log(`FALHA semente ${seed}: ${erros.join(' | ')}\n   ${log.join('\n   ')}`); }
        else console.log(`ok semente ${seed} (${aSet.length} de A, ${Object.keys(bFinal).length} de B; ${log.filter(l => /^r\d/.test(l)).length} rodada(s))`);
      } catch (e) { ruins++; console.log(`ERRO semente ${seed}: ${e && e.message ? e.message.slice(0, 300) : e}\n   ${log.join('\n   ')}`); }
    }
    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) { console.log('erros', JSON.stringify(js).slice(0, 600)); ruins++; }
  }, ['A', 'A'], { hora: '2026-11-16T12:00:00Z' });   /* dia útil (segunda): o lançamento comum da linha */
  console.log(`${N} sequência(s), ${ruins} com valor errado, ID repetido, guardada sobrando ou erro`);
  if (ruins) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
