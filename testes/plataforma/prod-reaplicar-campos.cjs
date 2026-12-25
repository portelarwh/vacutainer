// PROD-ABRE-REAPLICAR, 2ª devolução da coordenação (25/12/2026): sorteio por CAMPO. Por semente, A edita sem a pasta (modo local) e B
// grava na pasta campos sorteados (observação do turno; observação e produção de 3 intervalos), às vezes o mesmo campo, às vezes outro
// campo do mesmo registro. Em parte das sementes as duas estações criam o MESMO dia (data, linha e máquina) antes de editar: A sem a pasta,
// B na pasta. A reaplica, com escolha sorteada no que as duas mudaram.
// Oráculo próprio, por campo: registro com algum campo mudado pelas duas = "mudou na base" (escolha); só por A = "entra sozinho". No fim,
// cada campo tem na base: o de A se só A mudou; o de B se só B mudou; nos dois, o da escolha ("usar o meu" = A); nenhum = o original.
// Um dia só para a data; nenhum ID de auditoria repetido; a guardada não sobra; sem erro de JavaScript. PROD_REAP_SEED/PROD_REAP_N.
const duas = require('./duas-estacoes.cjs'), { TIT, prepara } = require('./prod-pend-util.cjs');
const SEED0 = +process.env.PROD_REAP_SEED || 1, N = +process.env.PROD_REAP_N || 16;
const rng = s => () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
(async () => {
  let ruins = 0;
  await duas('oee', TIT, async (A, B) => {
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); await X.f.evaluate(() => {
      const raiz = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      /* registro pela chave natural: 't' = 1º turno; 'i:<início>-<fim>' = intervalo dele pela faixa */
      const acha = (db, date, key) => { const d = (db.productionDays || []).find(x => !x.deleted && x.date === date && x.lineId === 'line_vac'); if (!d) return null; const ps = (d.shifts || []).find(p => !p.summary && !p.deleted); if (!ps) return null;
        if (key === 't') return { d, ps, r: ps }; const [a, b] = key.slice(2).split('-').map(Number), iv = (ps.intervals || []).find(i => !i.deleted && i.start === a && i.end === b); return iv ? { d, ps, iv, r: iv } : null; };
      window.__C = {
        raiz, acha,
        conecta: async () => { await __Y.conecta(await raiz()); document.querySelectorAll('.overlay').forEach(o => o.remove()); },
        chaves: date => { const x = acha(Store.S.db, date, 't'); return ['t'].concat(x.ps.intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start).slice(1, 4).map(i => 'i:' + i.start + '-' + i.end)); },
        edita: async (date, key, campo, v, grava) => { const x = acha(Store.S.db, date, key); if (key === 't') Actions.setShiftField(x.d.id, x.ps.id, 'note', v); else Actions.setIv(x.d.id, x.iv.id, campo, v); if (grava) await Store.flush().catch(() => { }); await __Y.dorme(200); },
        base: async () => JSON.parse(await __Y.lerBase(await raiz())),
        valores: async (date, chaves) => { const b = await __C.base(), o = {}; for (const k of chaves) { const x = acha(b, date, k); o[k + '|note'] = x ? (x.r.note || '') : '(sem registro)'; if (k !== 't') o[k + '|good'] = x ? (x.r.good == null ? '' : String(x.r.good)) : '(sem registro)'; }
          const ids = (b.auditLog || []).map(a => a.id); return { o, dup: ids.length - new Set(ids).size, dias: (b.productionDays || []).filter(d => !d.deleted && d.date === date && d.lineId === 'line_vac').length }; },
        guardada: async m => { const L = await Store.listaGuardadas(); return L.find(p => p.mode !== 'pasta' && JSON.stringify(p.db).includes(m)) || null; },
        /* data útil sem lançamento, a partir de dias atrás */
        dataLivre: async atras => { const b = await __C.base(); for (let k = atras; k < atras + 60; k++) { const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - k); const y = x.toISOString().slice(0, 10), w = x.getUTCDay();
          if (w === 0 || w === 6) continue; if ([b.productionDays, Store.S.db.productionDays].some(L => (L || []).some(d => !d.deleted && d.date === y && d.lineId === 'line_vac'))) continue; return y; } return null; }
      };
    }); }
    const volta = async () => {
      for (const X of [A, B]) await X.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); if (Store.S.mode !== 'pasta') await __C.conecta(); await Store.flush().catch(() => { }); });
      await A.f.evaluate(() => __Y.limpa()); for (const X of [A, B]) await X.f.evaluate(() => Store.checkExternal().catch(() => { }));
    };
    for (let k = 0; k < N; k++) {
      const seed = SEED0 + k, r = rng(seed * 104729), pick = L => L[Math.floor(r() * L.length)], log = [];
      try {
        await volta();
        const mesmoDia = r() < 0.6, marca = 'zqF' + seed + 'x';
        const date = mesmoDia ? await A.f.evaluate(a => __C.dataLivre(a), 12 + (seed * 3) % 300) : await A.f.evaluate(() => curDay().date);
        if (!date) throw new Error('sem data livre');
        await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.dorme(200); });
        if (mesmoDia) await A.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); }, date);
        const chaves = await A.f.evaluate(y => __C.chaves(y), date);
        const orig = mesmoDia ? null : (await A.f.evaluate(([y, c]) => __C.valores(y, c), [date, chaves])).o;
        const campos = chaves.flatMap(c => c === 't' ? [[c, 'note']] : [[c, 'note'], [c, 'good']]);
        const aV = {}, bV = {}, dec = {};
        for (const [c, f] of campos) if (r() < 0.45) aV[c + '|' + f] = f === 'good' ? 1 + Math.floor(r() * 30) : marca + c + f;
        if (!Object.keys(aV).some(kf => kf.endsWith('|note'))) aV['t|note'] = marca + 'tnote';   /* uma observação com a marca acha a guardada */
        for (const [kf, v] of Object.entries(aV)) { const [c, f] = kf.split('|'); await A.f.evaluate(([y, c, f, v]) => __C.edita(y, c, f, v, false), [date, c, f, v]); }
        if (mesmoDia) await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await Store.flush().catch(() => { }); await __Y.dorme(300); }, date);
        else await B.f.evaluate(() => Store.checkExternal().catch(() => { }));
        for (const [c, f] of campos) if (r() < 0.4) { const v = f === 'good' ? 31 + Math.floor(r() * 30) : 'zqG' + seed + c + f; bV[c + '|' + f] = v; await B.f.evaluate(([y, c, f, v]) => __C.edita(y, c, f, v, true), [date, c, f, v]); }
        log.push(`${mesmoDia ? 'mesmo dia ' + date : 'dia existente'}; A: ${Object.keys(aV).join(',')}; B: ${Object.keys(bV).join(',')}`);
        await A.f.evaluate(() => __C.conecta());
        const plano = await A.f.evaluate(async m => { const p = await __C.guardada(m); if (!p) return null; return (await Store.planoReaplicar(p)).itens.map(i => ({ k: i.k, entity: i.entity, tipo: i.tipo, assin: i.assin, motivo: i.motivo || '', onde: i.onde })); }, marca);
        if (!plano) throw new Error('guardada não encontrada');
        /* oráculo de classificação, por registro: chave natural do registro do item (pela tela de A, guardada) */
        const natural = await A.f.evaluate(async ([m, y]) => { const p = await __C.guardada(m), o = {}; const d = p.db.productionDays.find(x => !x.deleted && x.date === y && x.lineId === 'line_vac'), ps = d.shifts.find(q => !q.summary && !q.deleted);
          o['turno|' + ps.id] = 't'; for (const i of ps.intervals) o['intervalo|' + i.id] = 'i:' + i.start + '-' + i.end; return o; }, [marca, date]);
        const erros = [], esc = {};
        for (const it of plano) {
          const c = natural[it.k]; if (!c) { if (it.tipo === 'fora' || it.tipo === 'escolher') erros.push(`${it.k.split('|')[0]} ${it.tipo}${it.motivo ? ' (' + it.motivo + ')' : ''} sem motivo para isso`); continue; }
          const ambos = Object.keys(aV).some(kf => kf.startsWith(c + '|') && kf in bV), quer = ambos ? 'escolher' : 'auto';
          if (it.tipo !== quer) erros.push(`${c} ${it.tipo}${it.motivo ? ' (' + it.motivo + ')' : ''} (esperado ${quer})`);
          if (it.tipo === 'escolher') { esc[it.k] = { e: r() < 0.5 ? 'meu' : 'base', assin: it.assin }; dec[c] = esc[it.k].e; }
        }
        log.push('plano: ' + plano.map(i => (natural[i.k] || i.entity) + ':' + i.tipo + (dec[natural[i.k]] ? '/' + dec[natural[i.k]] : '')).join(' '));
        const res = await A.f.evaluate(async ([m, esc]) => { const p = await __C.guardada(m); return Store.reaplicar(p, esc).then(x => JSON.stringify(x), e => 'erro: ' + e.message); }, [marca, esc]); log.push('-> ' + res);
        await A.f.evaluate(async () => { for (let i = 0; i < 6 && Store.S.dirty; i++) { await Store.flush().catch(() => { }); await __Y.dorme(400); } });
        const fim = await A.f.evaluate(([y, c]) => __C.valores(y, c), [date, chaves]), sobra = await A.f.evaluate(async m => { const p = await __C.guardada(m); return p ? (await Store.planoReaplicar(p)).itens.filter(i => i.tipo !== 'ja').map(i => i.k + ':' + i.tipo + (i.motivo ? ' (' + i.motivo + ')' : '')) : []; }, marca);
        for (const [c, f] of campos) {
          const kf = c + '|' + f, nasce = '', base0 = orig ? String(orig[kf] ?? '') : nasce;
          const esperado = kf in aV ? (kf in bV ? (dec[c] === 'meu' ? aV[kf] : bV[kf]) : aV[kf]) : (kf in bV ? bV[kf] : base0);
          if (!(mesmoDia && !(kf in aV) && !(kf in bV)) && String(fim.o[kf]) !== String(esperado)) erros.push(`${kf} base=${fim.o[kf]} esperado=${esperado}`);
        }
        if (fim.dias !== 1) erros.push(fim.dias + ' dia(s) para a data');
        if (fim.dup) erros.push(fim.dup + ' ID(s) de auditoria repetido(s)');
        if (sobra.length) erros.push('a guardada sobrou com ' + sobra.join(', '));
        if (erros.length) { ruins++; console.log(`FALHA semente ${seed}: ${erros.join(' | ')}\n   ${log.join('\n   ')}`); }
        else console.log(`ok semente ${seed} (${mesmoDia ? 'mesmo dia' : 'dia existente'}; ${Object.keys(aV).length} campo(s) de A, ${Object.keys(bV).length} de B, ${Object.keys(dec).length} escolha(s))`);
      } catch (e) { ruins++; console.log(`ERRO semente ${seed}: ${e && e.message ? e.message.slice(0, 300) : e}\n   ${log.join('\n   ')}`); }
    }
    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) { console.log('erros', JSON.stringify(js).slice(0, 600)); ruins++; }
  }, ['A', 'A'], { hora: '2026-11-16T12:00:00Z' });   /* dia útil (segunda): o lançamento comum da linha */
  console.log(`${N} sequência(s), ${ruins} com campo errado, classificação errada, dia duplicado, ID repetido, guardada sobrando ou erro`);
  if (ruins) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
