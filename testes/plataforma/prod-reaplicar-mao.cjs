// PROD-ABRE-REAPLICAR, 3ª devolução (25/12/2026): sorteio com o oráculo obrigatório da coordenação. O dia final depois de reaplicar tem de
// ser o mesmo dia digitado À MÃO na tela, com a pasta (produção, refugo, paradas, abonos, situação, metas congeladas, OEE).
// Por semente, com as mesmas operações sorteadas:
//   1. à mão: B faz as dele na pasta; depois A digita na pasta, pela tela, o que deve entrar (lançamento simples; no campo que as duas
//      mudaram, só se a escolha for "o meu"; nada do registro em que A fez uma operação estrutural; o que a tela recusar, não entra);
//   2. a base volta ao ponto de partida;
//   3. reaplicação: A faz TODAS as dela sem a pasta (inclusive estruturais: hora extra, dividir a hora, sem produção, modo do refugo); B faz
//      as dele na pasta; A reconecta e reaplica, com as mesmas escolhas.
// O dia (por chave natural; IDs à parte) tem de bater; a guardada fica só se houve estrutural ou recusa. Parte das sementes cria o MESMO dia
// nas duas estações. PROD_REAP_SEED / PROD_REAP_N.
// 5ª devolução (25/12/2026): refugo pelo total do turno (contra catálogo é escolha; "o meu" = o estado final de A, como digitado) e lançamentos
// IGUAIS legítimos (abono ou parada do dia com o mesmo tipo e tempo) nas duas estações, às vezes já com um igual no ponto de partida: casam um
// para um só com os da outra estação depois do ponto de partida; cada casado é escolha ("é o mesmo" não lança, "é outro" lança). A contagem final
// tem de ser a de quem digitou, conforme a escolha.
const duas = require('./duas-estacoes.cjs'), { TIT, prepara } = require('./prod-pend-util.cjs');
const SEED0 = +process.env.PROD_REAP_SEED || 1, N = +process.env.PROD_REAP_N || 12;
const rng = s => () => { s = (s * 1103515245 + 12345) >>> 0; return s / 4294967296; };
(async () => {
  let ruins = 0;
  await duas('oee', TIT, async (A, B) => {
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); await X.f.evaluate(() => {
      const raiz = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      const dia = (db, y) => (db.productionDays || []).find(d => !d.deleted && d.date === y && d.lineId === 'line_vac');
      const turnos = d => (d.shifts || []).filter(p => !p.deleted && !p.summary).sort((a, b) => U.toMin(a.snap.start) - U.toMin(b.snap.start));
      const horas = ps => (ps.intervals || []).filter(i => !i.deleted).sort((a, b) => a.start - b.start);
      window.__M = {
        raiz, dia,
        conecta: async () => { await __Y.conecta(await raiz()); document.querySelectorAll('.overlay').forEach(o => o.remove()); },
        grava: async () => { for (let i = 0; i < 6; i++) { await Store.flush().catch(() => { }); if (!Store.S.dirty) break; await __Y.dorme(300); } await __Y.dorme(200); },
        texto: async () => __Y.lerBase(await raiz()),
        /* volta a base ao ponto de partida (com versão nova, para as abas relerem) */
        esquece: async () => { Store.S.confirmadas = []; await Store.IDB.set('confirmadas', []).catch(() => { }); },
        repoe: async t0 => { const cur = JSON.parse(await __Y.lerBase(await raiz())), b = JSON.parse(t0); b.databaseVersion = (cur.databaseVersion || 0) + 1; b.savedAt = new Date().toISOString();
          const h = await (await (await raiz()).getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json'), w = await h.createWritable(); await w.write(JSON.stringify(b, null, 2)); await w.close(); },
        livre: async atras => { const b = JSON.parse(await __Y.lerBase(await raiz())); for (let k = atras; k < atras + 200; k++) { const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - k); if ([0, 6].includes(x.getUTCDay())) continue; const y = x.toISOString().slice(0, 10);
          if ([0, 6].includes(x.getUTCDay())) continue; if ([b.productionDays, Store.S.db.productionDays].some(L => (L || []).some(d => !d.deleted && d.date === y && d.lineId === 'line_vac'))) continue; return y; } return null; },
        /* uma operação, pela tela (Actions), sobre o dia da data (chave natural); devolve '' ou a recusa */
        op: async (y, o) => {
          try {
            if (o.t === 'cria') { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(150); return ''; }
            const d = dia(db(), y); if (!d) return 'sem o dia'; const T = turnos(d), t1 = T[0], H = horas(t1), cats = db().catalogs.filter(c => !c.deleted).map(c => c.id).sort();
            const cod = () => db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && !c.deductsPlanned && U.between(d.date, c.validFrom, c.validTo));
            if (o.t === 'good') Actions.setIv(d.id, H[o.iv].id, 'good', o.v);
            else if (o.t === 'ivnote') Actions.setIv(d.id, H[o.iv].id, 'note', o.v);
            else if (o.t === 'tnote') Actions.setShiftField(d.id, t1.id, 'note', o.v);
            else if (o.t === 'dnote') Actions.setDayField(d.id, 'note', o.v);
            else if (o.t === 'scrapcat') Actions.setScrapCatalogo(d.id, t1.id, cats[o.cat], o.v, null);
            else if (o.t === 'scrapcatk') Actions.setScrapCatalogo(d.id, t1.id, o.key, o.v, null);
            else if (o.t === 'scraptot') Actions.setShiftField(d.id, t1.id, 'scrap', o.v);
            else if (o.t === 'abig') Actions.saveAbono(d.id, t1.id, { minutes: o.min, motivo: o.v });
            else if (o.t === 'pdig') Actions.saveEventoDia(d.id, { codeId: cod().id, minutes: o.min, note: o.v });
            else if (o.t === 'parada') { const s0 = H[o.slot].start + 5; Actions.saveEvent(d.id, { codeId: cod().id, start: s0, end: s0 + o.dur, note: o.v }); }
            else if (o.t === 'abono') Actions.saveAbono(d.id, t1.id, { minutes: o.min, motivo: o.v });
            else if (o.t === 'extra') { const L = T[T.length - 1], fim = Math.max(...d.shifts.flatMap(p => p.intervals.filter(i => !i.deleted).map(i => i.end))); Actions.addInterval(d.id, L.id, fim, fim + 60, 'extra'); }
            else if (o.t === 'split') Actions.splitInterval(d.id, H[5].id, H[5].start + 20);
            else if (o.t === 'off2') { if (!T[1]) return 'sem 2º turno'; Actions.setShiftOff(d.id, T[1].id, true, 'teste', 'prog'); }
            else if (o.t === 'scrapmode') Actions.setScrapMode(d.id, 'day');
            await __Y.dorme(120); return '';
          } catch (e) { return e && e.message ? e.message : String(e); }
        },
        /* o dia, por chave natural, com OEE (da tela de quem lê: a base relida) */
        retrato: async y => {
          await Store.checkExternal().catch(() => { }); const D = db(), d = dia(D, y); if (!d) return null; const r = Engine.computeDay(D, d), fx = id => { for (const p of d.shifts || []) { const i = (p.intervals || []).find(z => z.id === id); if (i) return i.start + '-' + i.end; } return id ? '?' : null; };
          const z = v => v == null || v === '' ? null : v, n4 = v => v == null || !isFinite(v) ? null : Math.round(v * 1e4) / 1e4;
          return { status: d.status, note: z(d.note), scrapMode: d.scrapMode || 'shift', scrapDay: z(d.scrapDay), oee: n4(r && r.r && r.r.oee),
            turnos: turnos(d).map(p => ({ t: p.shiftId, status: p.status, off: !!p.off, note: z(p.note), scrap: z(p.scrap), cat: Object.entries(p.scrapCat || {}).map(([c, v]) => c + ':' + v.total).sort().join(','),
              horas: horas(p).map(i => [i.start, i.end, z(i.good), z(i.note), z(i.catalogId), i.tgt ? estavelTeste(i.tgt) : null].join('|')) })),
            paradas: (d.events || []).filter(e => !e.deleted).map(e => [e.codeId, e.start, e.end, e.minutes, z(e.note), !!e.abono, e.nivel || '', fx(e.intervalId)].join('|')).sort() };
        },
        guardada: async m => (await Store.listaGuardadas()).find(p => p.mode !== 'pasta' && JSON.stringify(p.db).includes(m)) || null
      };
      window.estavelTeste = v => JSON.stringify(v, Object.keys(v || {}).sort());
    }); }
    const volta = async () => {
      for (const X of [A, B]) await X.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); if (Store.S.mode !== 'pasta') await __M.conecta(); await __M.grava(); });
      await A.f.evaluate(() => __Y.limpa()); for (const X of [A, B]) await X.f.evaluate(() => Store.checkExternal().catch(() => { }));
    };
    const roda = async (X, y, ops) => { const out = []; for (const o of ops) out.push(await X.f.evaluate(([y, o]) => __M.op(y, o), [y, o])); return out; };
    for (let k = 0; k < N; k++) {
      const seed = SEED0 + k, r = rng(seed * 7727), pick = L => L[Math.floor(r() * L.length)], log = [];
      try {
        await volta();
        const mesmo = r() < 0.4, marca = 'zqM' + seed + 'x';
        const y = mesmo ? await A.f.evaluate(a => __M.livre(a), 30 + (seed * 7) % 400) : await A.f.evaluate(() => curDay().date);
        if (!y) throw new Error('sem data livre');
        /* operações sorteadas (as mesmas nos dois caminhos) */
        const simplesA = [], simplesB = [];
        const geraS = (L, quem, n, slot) => { for (let i = 0; i < n; i++) { const t = pick(['good', 'good', 'ivnote', 'tnote', 'dnote', 'scrapcat', 'scraptot', 'parada', 'abono']);
          if (t === 'good') L.push({ t, iv: Math.floor(r() * 6), v: 1 + Math.floor(r() * 300) }); else if (t === 'ivnote') L.push({ t, iv: Math.floor(r() * 6), v: quem + seed + 'n' + i });
          else if (t === 'tnote') L.push({ t, v: quem + seed + 't' + i }); else if (t === 'dnote') { if (quem === 'zqB') continue; L.push({ t, v: quem + seed + 'd' + i }); }
          else if (t === 'scrapcat') L.push({ t, cat: Math.floor(r() * 2), v: 1 + Math.floor(r() * 40) }); else if (t === 'scraptot') L.push({ t, v: 1 + Math.floor(r() * 40) }); else if (t === 'parada') { if (L.some(o => o.t === 'parada')) continue; L.push({ t, slot, dur: 3 + Math.floor(r() * 8), v: quem + seed + 'p' }); }
          else if (t === 'abono') { if (quem === 'zqB' || L.some(o => o.t === 'abono')) continue; L.push({ t, min: 3 + Math.floor(r() * 7), v: quem + seed + 'a' }); } } };
        geraS(simplesA, 'zqA', 2 + Math.floor(r() * 4), 6); geraS(simplesB, 'zqB', 1 + Math.floor(r() * 4), 7);
        /* lançamentos iguais legítimos: A lança nA, B lança nB (depois do ponto de partida); às vezes já há um igual na base antes */
        const ig = r() < 0.45 ? { t: pick(['abig', 'pdig']), v: 'zqI' + seed, min: 20 + seed % 9 } : null, nA = ig ? 1 + (r() < 0.5 ? 1 : 0) : 0, nB = ig ? Math.floor(r() * 3) : 0, pre = !!ig && !mesmo && r() < 0.3;
        const mIg = Math.min(nA, nB), escIg = []; for (let i = 0; i < mIg; i++) escIg.push(r() < 0.5 ? 'meu' : 'base');
        for (let i = 0; i < nA; i++) simplesA.push({ t: ig.t, v: ig.v, min: ig.min }); for (let i = 0; i < nB; i++) simplesB.push({ t: ig.t, v: ig.v, min: ig.min });
        simplesA.push({ t: 'tnote', v: marca });   /* a marca acha a guardada */
        const estrA = r() < 0.4 ? [{ t: pick(['extra', 'split', 'off2', 'scrapmode']) }] : [], estrB = r() < 0.15 ? [{ t: 'scrapmode' }] : [];
        const opsB = (mesmo ? [{ t: 'cria' }] : []).concat(simplesB, estrB), escolha = {};
        log.push(`${mesmo ? 'mesmo dia ' + y : 'dia existente'}; A: ${simplesA.concat(estrA).map(o => o.t + (o.iv != null ? o.iv : o.cat != null ? 'c' + o.cat : '')).join(',')}; B: ${opsB.map(o => o.t + (o.iv != null ? o.iv : o.cat != null ? 'c' + o.cat : '')).join(',')}`);
        /* campo de cada operação simples (chave natural) e registro dele */
        const campo = o => o.t === 'good' ? 'i' + o.iv + '|good' : o.t === 'ivnote' ? 'i' + o.iv + '|note' : o.t === 'tnote' ? 't|note' : o.t === 'dnote' ? 'd|note' : null;   /* refugo: à parte (abaixo) */
        const ehRef = o => o.t === 'scrapcat' || o.t === 'scraptot', ehIg = o => o.t === 'abig' || o.t === 'pdig';
        const reg = c => c ? c.split('|')[0] : null;
        const fin = L => { const o = {}; for (const x of L) if (campo(x)) o[campo(x)] = x.v; return o; };
        if (pre) { await B.f.evaluate(async ([y, o]) => { await __M.op(y, o); await __M.grava(); }, [y, { t: ig.t, v: ig.v, min: ig.min }]); for (const X of [A, B]) await X.f.evaluate(() => Store.checkExternal().catch(() => { })); }
        log.push(ig ? `iguais ${ig.t}: A ${nA}, B ${nB}${pre ? ', 1 no ponto de partida' : ''}, escolhas ${escIg.join(',')}` : 'sem iguais');
        const t0 = await A.f.evaluate(() => __M.texto());
        const orig = await A.f.evaluate(async ([y, mesmo]) => { if (mesmo) return null; const d = __M.dia(db(), y), T = d.shifts.filter(p => !p.deleted && !p.summary).sort((a, b) => U.toMin(a.snap.start) - U.toMin(b.snap.start)), H = T[0].intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start), cats = db().catalogs.filter(c => !c.deleted).map(c => c.id).sort(), o = {};
          for (let i = 0; i < 6; i++) { o['i' + i + '|good'] = H[i].good ?? null; o['i' + i + '|note'] = H[i].note || null; } o['t|note'] = T[0].note || null; o['d|note'] = d.note || null; for (let c = 0; c < 2; c++) o['t|cat' + c] = ((T[0].scrapCat || {})[cats[c]] || {}).total ?? null;
          o.ref = T[0].scrapCat ? { mode: 'cat', tot: T[0].scrap ?? null, cats: Object.fromEntries(Object.entries(T[0].scrapCat).filter(([, v]) => v && v.total != null).map(([k, v]) => [k, v.total])) } : { mode: 'tot', tot: T[0].scrap ?? null, cats: {} }; return o; }, [y, mesmo]);
        /* refugo do 1º turno: estado final de cada estação, como a tela faz (total tira o detalhe; o 1º catálogo leva o total para "sem catálogo") */
        const catIds = await A.f.evaluate(() => db().catalogs.filter(c => !c.deleted).map(c => c.id).sort());
        const ref0 = orig ? orig.ref : { mode: 'tot', tot: null, cats: {} };
        const simRef = L => { let st = JSON.parse(JSON.stringify(ref0)); for (const o of L) { if (o.t === 'scraptot') st = { mode: 'tot', tot: o.v, cats: {} };
          else if (o.t === 'scrapcat') { const k = catIds[o.cat]; if (st.mode === 'tot') st = { mode: 'cat', tot: st.tot, cats: st.tot != null && k !== '' ? { '': st.tot } : {} }; if (o.v == null) delete st.cats[k]; else st.cats[k] = o.v; } } return st; };
        const norm = st => st.mode === 'tot' ? (st.tot == null ? {} : { '': st.tot }) : st.cats, mudou = (a, b) => [...new Set(Object.keys(norm(a)).concat(Object.keys(norm(b))))].filter(k => (norm(a)[k] ?? null) !== (norm(b)[k] ?? null));
        const refA = simRef(simplesA.filter(ehRef)), refB = simRef(simplesB.filter(ehRef)), KA = mudou(ref0, refA), KB = mudou(ref0, refB);
        const igualRef = JSON.stringify(Object.entries(norm(refA)).sort()) === JSON.stringify(Object.entries(norm(refB)).sort());
        const semCat = ref0.mode === 'tot' && refA.mode === 'tot' && refB.mode === 'tot';   /* ninguém por catálogo: o total é um campo só */
        const refConf = KA.length && KB.length && !igualRef && (semCat || refA.mode === 'tot' || refB.mode === 'tot' || KA.includes('') || KB.includes(''));
        const refChoque = refConf ? [] : KA.filter(k => KB.includes(k) && (norm(refA)[k] ?? null) !== (norm(refB)[k] ?? null));
        const aF = fin(simplesA), bF = fin(simplesB), mudouA = c => (orig ? orig[c] : null) !== aF[c] && !(orig == null && (aF[c] == null || aF[c] === '')), mudouB = c => c in bF && (orig ? orig[c] : null) !== bF[c];
        /* registros em choque: algum campo mudado pelas duas com valor diferente */
        const choque = new Set(Object.keys(aF).filter(c => mudouA(c) && mudouB(c) && String(aF[c]) !== String(bF[c])).map(reg));
        if (refConf || refChoque.length) choque.add('t');
        for (const g of choque) escolha[g] = r() < 0.5 ? 'meu' : 'base';
        /* registros atingidos pela estrutural de A (o oráculo da lista branca) */
        const travado = new Set(); for (const o of estrA) { if (o.t === 'split') { travado.add('t'); for (let i = 0; i < 6; i++) travado.add('i' + i); } if (o.t === 'scrapmode') travado.add('d'); }
        /* ---------- 1. à mão ---------- */
        const recB1 = await roda(B, y, opsB); await B.f.evaluate(() => __M.grava());
        await A.f.evaluate(() => Store.checkExternal().catch(() => { }));
        /* hora extra de A: o turno dela (o último) é trocado; se for o 1º, trava as operações dele */
        const ult1 = await A.f.evaluate(y => { const d = __M.dia(db(), y), T = d.shifts.filter(p => !p.deleted && !p.summary); return T.length === 1; }, y);
        if (estrA.some(o => o.t === 'extra') && ult1) { travado.add('t'); for (let i = 0; i < 6; i++) travado.add('i' + i); }
        /* o que A digita à mão no refugo: com choque total x catálogo, o estado final dela ("o meu") ou nada ("o da base"); sem choque, cada
           catálogo que só ela mudou (ou o total, se o dela é pelo total) */
        const refMao = travado.has('t') || !KA.length ? [] : refConf ? (escolha.t !== 'meu' ? [] : refA.mode === 'tot' ? [{ t: 'scraptot', v: refA.tot }] : [{ t: 'scraptot', v: null }].concat(Object.entries(refA.cats).map(([key, v]) => ({ t: 'scrapcatk', key, v }))))
          : refA.mode === 'tot' ? [{ t: 'scraptot', v: refA.tot }] : KA.filter(k => !(refChoque.includes(k) && escolha.t === 'base')).map(key => ({ t: 'scrapcatk', key, v: refA.cats[key] ?? null }));
        /* iguais: os que não casaram entram; os casados, só com "é outro, lançar também" */
        const igMao = ig ? Array.from({ length: nA - mIg + escIg.filter(e => e === 'meu').length }, () => ({ t: ig.t, v: ig.v, min: ig.min })) : [];
        const aMao = simplesA.filter(o => !ehRef(o) && !ehIg(o)).concat(refMao, igMao).filter(o => { const c = campo(o); if (!c) return true; if (travado.has(reg(c))) return false; if (choque.has(reg(c)) && escolha[reg(c)] === 'base' && mudouB(c) && String(aF[c]) !== String(bF[c])) return false; return true; })
          .filter((o, i, L) => !campo(o) || L.findLastIndex(x => campo(x) === campo(o)) === i)   /* só o valor final de cada campo */
          .filter(o => !campo(o) || mudouA(campo(o)));
        const recA1 = await roda(A, y, aMao); await A.f.evaluate(() => __M.grava());
        const ref = await B.f.evaluate(y => __M.retrato(y), y);
        const recusa = recA1.some(Boolean);
        /* ---------- 2. volta ao ponto de partida ---------- */
        for (const X of [A, B]) await X.f.evaluate(() => __M.esquece()); await A.f.evaluate(t => __M.repoe(t), t0); for (const X of [A, B]) await X.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); await __Y.dorme(200); });
        /* ---------- 3. reaplicação ---------- */
        await A.f.evaluate(async () => { await Store.startLocal(Store.S.db); await __Y.dorme(200); });
        const recA2 = await roda(A, y, (mesmo ? [{ t: 'cria' }] : []).concat(simplesA, estrA)), estrFeita = estrA.length && !recA2[recA2.length - 1];
        const recB2 = await roda(B, y, opsB); await B.f.evaluate(() => __M.grava());
        await A.f.evaluate(() => __M.conecta());
        const natural = await A.f.evaluate(async ([m, y]) => { const p = await __M.guardada(m); if (!p) return null; const d = __M.dia(p.db, y), T = d.shifts.filter(q => !q.deleted && !q.summary).sort((a, b) => U.toMin(a.snap.start) - U.toMin(b.snap.start)), o = { ['dia|' + d.id]: 'd', ['turno|' + T[0].id]: 't' };
          T[0].intervals.filter(i => !i.deleted).sort((a, b) => a.start - b.start).forEach((i, n) => { o['intervalo|' + i.id] = 'i' + n; }); return o; }, [marca, y]);
        if (!natural) throw new Error('guardada não encontrada');
        const plano = await A.f.evaluate(async m => { const p = await __M.guardada(m); return (await Store.planoReaplicar(p)).itens.map(i => ({ k: i.k, tipo: i.tipo, assin: i.assin, motivo: i.motivo || '', igual: !!i.igual, choque: (i.campos || []).filter(c => c.conflito && !c.aviso).map(c => c.campo + ' ' + c.base + '/' + c.meu).join('; ') })); }, marca);
        const esc = {}; let nIg = 0; for (const it of plano) if (it.tipo === 'escolher') { const g = natural[it.k]; esc[it.k] = { e: it.igual ? escIg[nIg++] || 'meu' : escolha[g] || 'meu', assin: it.assin }; }
        if (nIg !== mIg) log.push(`AVISO: ${nIg} igual(is) casado(s) no plano; esperado ${mIg}`);
        log.push('plano: ' + plano.map(i => (natural[i.k] || i.k.split('|')[0]) + ':' + i.tipo + (esc[i.k] ? '/' + esc[i.k].e + '[' + i.choque + ']' : '') + (i.tipo === 'fora' ? '(' + i.motivo.slice(0, 60) + ')' : '')).join(' '));
        const res = await A.f.evaluate(async ([m, esc]) => { const p = await __M.guardada(m); return Store.reaplicar(p, esc).then(x => JSON.stringify(x), e => 'erro: ' + e.message); }, [marca, esc]); log.push('-> ' + res);
        await A.f.evaluate(() => __M.grava());
        const fim = await B.f.evaluate(y => __M.retrato(y), y), sobra = !!(await A.f.evaluate(m => __M.guardada(m), marca));
        if (sobra) log.push('ficou: ' + await A.f.evaluate(async m => { const p = await __M.guardada(m); return JSON.stringify((await Store.planoReaplicar(p)).itens.filter(i => i.tipo !== 'ja').map(i => [i.k.split('|')[0], i.tipo, i.motivo || '', (i.entram || []).concat(i.campos || []).map(c => c.campo + ' ' + c.base + '>' + c.meu).join('; ')])).slice(0, 700); }, marca));
        /* ---------- comparação ---------- */
        const erros = [];
        if (JSON.stringify(recB1) !== JSON.stringify(recB2)) erros.push('as operações de B não deram o mesmo resultado nos dois caminhos: ' + JSON.stringify([recB1, recB2]));
        if (nIg !== mIg) erros.push(`casamento dos iguais: ${nIg} escolha(s) no plano, esperado ${mIg} (um para um, só com os da outra estação depois do ponto de partida)`);
        if (JSON.stringify(ref) !== JSON.stringify(fim)) { const a = JSON.stringify(ref), b = JSON.stringify(fim); let i = 0; while (i < a.length && a[i] === b[i]) i++; erros.push(`dia diferente do digitado à mão: à mão …${a.slice(Math.max(0, i - 80), i + 120)}… reaplicado …${b.slice(Math.max(0, i - 80), i + 120)}…`); }
        const querSobra = !!(estrFeita || recusa || recA2.slice(0, recA2.length - estrA.length).some(Boolean));
        if (sobra !== querSobra) erros.push(`guardada ${sobra ? 'sobrou' : 'saiu'} (esperado ${querSobra ? 'ficar' : 'sair'}); recusas à mão ${JSON.stringify(recA1.filter(Boolean))}`);
        await volta(); for (const X of [A, B]) await X.f.evaluate(() => __M.esquece()); await A.f.evaluate(t => __M.repoe(t), t0); for (const X of [A, B]) await X.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); await __Y.dorme(200); });
        if (erros.length) { ruins++; console.log(`FALHA semente ${seed}: ${erros.join(' | ')}\n   ${log.join('\n   ')}`); }
        else console.log(`ok semente ${seed} (${mesmo ? 'mesmo dia' : 'dia existente'}; ${simplesA.length + estrA.length} op(s) de A, ${opsB.length} de B, ${Object.keys(esc).length} escolha(s)${estrA.length ? ', estrutural ' + estrA[0].t : ''})`);
      } catch (e) { ruins++; console.log(`ERRO semente ${seed}: ${e && e.message ? e.message.slice(0, 300) : e}\n   ${log.join('\n   ')}`); }
    }
    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) { console.log('erros', JSON.stringify(js).slice(0, 600)); ruins++; }
  }, ['A', 'A'], { hora: '2026-11-16T12:00:00Z' });   /* dia útil (segunda): o lançamento comum da linha */
  console.log(`${N} semente(s), ${ruins} com dia diferente do digitado à mão, guardada errada ou erro`);
  if (ruins) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
