// PROD-PEND-PROP (juiz da coordenação, 24/12/2026; 3.2.231): teste de propriedade da pendência da Produção. Duas abas do mesmo computador
// (mesmo IndexedDB) e duas pastas fictícias (p1 com a base da estação, p2 com outra base). Cada sequência sorteia de 6 a 12 passos, só entre
// os possíveis no estado de cada aba: editar, editar durante uma gravação lenta, gravação falhar ou voltar, close() que grava e cai, sem espaço
// no navegador (liga e desliga), fechar no X a janela "Alterações não gravadas", "Gravar agora" nela (nas duas abas ao mesmo tempo, quando as
// duas a mostram), trocar de pasta, religar sem conseguir ler a base (aguardando), modo local, abrir arquivo, importar a base JSON, F5, fechar
// a aba, abrir a aba de novo, restaurar o backup mais recente e esperar. Sem espaço no navegador, F5 e fechar a aba não são sorteados (a
// faixa diz para não fechar a página). No fim, com a gravação e o espaço de volta, o oráculo:
//   perda      toda edição feita está numa base (p1 ou p2), guardada no navegador ou na memória de uma aba aberta com alteração por gravar;
//   duplicação nenhuma edição entra duas vezes na mesma base;
//   esquecida  toda pendência guardada é oferecida por alguma aba aberta (janela ou lista "guardadas") ou é a sessão atual de uma aba aberta.
// PROD_PROP_N (padrão 12) sequências a partir de PROD_PROP_SEED (padrão 1). Para N=500, rode vários processos com sementes distintas.
// Exclusivamente dados fictícios (OPFS).
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { TIT, gancho, util, okAuto } = require('./prod-pend-util.cjs');
const N = +process.env.PROD_PROP_N || 12, SEED0 = +process.env.PROD_PROP_SEED || 1;
const rng = seed => { let s = (seed * 2654435761) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
const extra = () => {
  const pasta = async q => { const o = await navigator.storage.getDirectory(); return o.getDirectoryHandle(q === 1 ? 'Somente-Ficticio' : 'Somente-Ficticio-p2'); };
  const tenta = async f => { try { const r = await f(); return r === undefined ? 'ok' : String(r); } catch (e) { return 'erro: ' + (e && e.message || e); } };
  window.__Q = {
    pasta,
    edita: async m => { try { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: m, field: 'x', before: '', after: '1' }); }); } catch (e) { return 'recusada: ' + e.message; } await Store.flush().catch(() => { }); await __Y.dorme(200); return 'ok'; },
    editaLento: async (m1, m2) => { top.__g.lento = 1500; const r = []; for (const m of [m1, m2]) { try { Store.mutate((db, audit) => { audit({ action: 'edição', entity: 'prova', entityId: m, field: 'x', before: '', after: '1' }); }); r.push(m); } catch (e) { } if (m === m1) { Store.flush().catch(() => { }); await __Y.dorme(400); } }
      await Store.flush().catch(() => { }); await __Y.dorme(1800); top.__g.lento = 0; await Store.flush().catch(() => { }); return r; },
    conecta: q => tenta(async () => { await connectFolder(await pasta(q), false); await __Y.dorme(500); }),
    semLer: () => tenta(() => Store.startAwaiting(Store.S.db, Store.S.backend && Store.S.backend.dir)),
    local: () => tenta(() => Store.startLocal(Store.S.db)),
    arquivo: () => tenta(async () => Store.openFileFallback(await __Q.texto(1), 'base-ficticia.json')),
    importa: () => tenta(async () => Store.replaceWithImported(await __Q.texto(Store.S.mode === 'pasta' && Store.S.backend && Store.S.backend.dir && Store.S.backend.dir.name !== 'Somente-Ficticio' ? 2 : 1), 'teste')),
    restaura: () => tenta(async () => { await Store.manualBackup(); const L = await Store.listBackups(), n = L[0] && (L[0].name || L[0]); if (!n) return 'sem backup'; await Store.restoreBackup(n, 'teste'); }),
    texto: async q => { try { return await __lerTexto(await (await pasta(q)).getDirectoryHandle('00. Bases'), 'oee-vacutainer-base.json'); } catch (e) { return ''; } },
    vezes: async (q, m) => { const t = await __Q.texto(q); if (!t) return 0; try { return (JSON.parse(t).auditLog || []).filter(a => a.entityId === m).length; } catch (e) { return 0; } },
    memoria: () => Store.S.dirty && Store.S.db ? JSON.stringify(Store.S.db.auditLog || []) : '',
    /* o que esta aba oferece: a janela aberta, a lista "guardadas" e a própria sessão */
    oferece: async () => { const L = await Store.listaGuardadas(); return { ids: L.map(p => p.id), sessao: Store.S.pendId || null }; }
  };
};
(async () => {
  await duas('oee', TIT, async (A, B) => {
    const abas = [A, B], url = A.p.url().split('#')[0], perdas = [];
    for (const X of abas) X.viva = true;
    await A.f.evaluate(async () => {   /* p2: outra base, mesmo cadastro */
      const o = await navigator.storage.getDirectory(), b1 = await (await o.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), rq = await o.getDirectoryHandle('Somente-Ficticio-p2', { create: true }), bq = await rq.getDirectoryHandle('00. Bases', { create: true });
      const cp = async (n, f) => { const t = await __lerTexto(b1, n); const w = await (await bq.getFileHandle(n, { create: true })).createWritable(); await w.write(f ? f(t) : t); await w.close(); };
      await cp('vacutainer-cadastros.json'); await cp('oee-vacutainer-base.json', t => { const b = JSON.parse(t); b.baseId = 'base-p2'; b.saveId = 'sv-p2'; b.auditLog = []; return JSON.stringify(b); });
    });
    let falha = false, cota = false, feitasAtual = [], avisadas = new Set();
    /* navegador cheio (juiz de 24/12): F5 ou fechar com o digitado só na memória perde o que não coube em lugar nenhum. Vale como "avisada"
       só se a página mostrava a faixa de sem espaço (com o botão de baixar) naquela hora; sem a faixa, conta como perda */
    const antesDeSair = async X => { if (!cota) return; const a = await X.f.evaluate(() => ({ faixa: !!document.querySelector('[data-vac-semespaco] [data-act="baixaDigitado"]'), mem: __Q.memoria() })).catch(() => null);
      if (a && a.faixa) for (const m of feitasAtual) if (a.mem.includes(m)) avisadas.add(m); };
    const prepara = async X => { await X.p.evaluate(gancho); await X.f.evaluate(gancho); await X.f.evaluate(util); await X.f.evaluate(extra); await X.f.evaluate(okAuto);
      await X.p.evaluate(v => { window.top.__g = Object.assign(window.top.__g || {}, { falhaBase: v }); }, falha); if (cota) await X.f.evaluate(() => __Y.cota(true)); };
    const quadro = async X => { const h = await X.p.locator('iframe[title="' + TIT + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame();
      await X.f.waitForFunction(() => window.vacPagina?.pronto() && typeof Store !== 'undefined' && Store.S && Store.S.db, null, { timeout: 60000 }).catch(async () => { throw new Error('a Produção não abriu: ' + (await X.p.evaluate(() => document.body.innerText.slice(0, 300)).catch(() => '?'))); });
      await X.p.waitForTimeout(800); await prepara(X); };
    for (const X of abas) await prepara(X);
    const viva = () => abas.filter(X => X.viva);
    const janela = X => X.f.evaluate(() => !!__Y.janela());
    const passo = {
      edita: async (X, m, feitas) => { const r = await X.f.evaluate(m => __Q.edita(m), m); if (r === 'ok') feitas.push(m); return r; },
      lento: async (X, m, feitas) => { const r = await X.f.evaluate(m => __Q.editaLento(m + 'a', m + 'b'), m); feitas.push(...r); return r.length + ' edição(ões)'; },
      falha: async () => { falha = !falha; for (const X of viva()) await X.p.evaluate(v => { window.top.__g.falhaBase = v; }, falha); return falha ? 'liga' : 'desliga'; },
      cai: async X => { await X.p.evaluate(() => { window.top.__g.closeErro = true; }); return 'próximo close() cai'; },
      cota: async () => { cota = !cota; for (const X of viva()) await X.f.evaluate(v => __Y.cota(v), cota); return cota ? 'liga' : 'desliga'; },
      x: async X => X.f.evaluate(async () => (await __Y.fechaX()) ? 'ok' : 'sem janela'),
      aplica: async X => X.f.evaluate(async () => (await __Y.aplica()) ? 'ok' : 'sem botão'),
      aplicaDuas: async () => { const r = await Promise.all(viva().map(X => X.f.evaluate(async () => { const j = __Y.janela(), b = j && j.querySelector('#pApply'); if (!b) return 'sem botão'; b.click(); await __Y.dorme(1500); return Store.S.dirty ? 'ficou com ela' : 'ok'; }))); return r.join(' / '); },
      pasta: async (X, q) => X.f.evaluate(q => __Q.conecta(q), q),
      f5: async X => { await antesDeSair(X); await X.p.reload(); await quadro(X); return 'ok'; },
      fecha: async X => { await antesDeSair(X); X.viva = false; await X.p.goto('about:blank'); return 'ok'; },
      abre: async X => { X.viva = true; await X.p.goto(url + '#/oee'); await quadro(X); return 'ok'; },
      restaura: async X => X.f.evaluate(() => __Q.restaura()),
      semLer: async X => X.f.evaluate(() => __Q.semLer()),
      local: async X => X.f.evaluate(() => __Q.local()),
      arquivo: async X => X.f.evaluate(() => __Q.arquivo()),
      importa: async X => X.f.evaluate(() => __Q.importa()),
      espera: async X => { await X.p.waitForTimeout(2000); return 'ok'; }
    };
    /* sorteio guiado: só o que é possível no estado da aba sorteada */
    const possiveis = async X => {
      if (!X.viva) return [['abre', 1], ['falha', 1]];
      const j = await janela(X), L = [['edita', 6], ['lento', 1], ['falha', 2], ['cai', 1], ['cota', 1], ['pasta', 2], ['restaura', 1], ['semLer', 1], ['local', 1], ['arquivo', 1], ['importa', 1], ['espera', 1]];
      if (j) L.push(['x', 2], ['aplica', 2]);
      if (viva().length === 2 && (await Promise.all(viva().map(janela))).every(Boolean)) L.push(['aplicaDuas', 2]);
      L.push(['f5', 1], ['fecha', 1]);   /* também com o navegador cheio (juiz de 24/12) */
      return L;
    };
    const sorteia = (r, L) => { let v = r() * L.reduce((s, x) => s + x[1], 0); for (const [n, w] of L) { if ((v -= w) < 0) return n; } return L[0][0]; };
    for (let k = 0; k < N; k++) {
      const seed = SEED0 + k, r = rng(seed), feitas = [], log = []; feitasAtual = feitas; avisadas = new Set();
      /* começo limpo: as duas abas abertas na p1, gravação e espaço normais, nada guardado */
      falha = false; cota = false;
      for (const X of abas) { if (!X.viva) await passo.abre(X); await X.p.evaluate(() => { Object.assign(window.top.__g, { falhaBase: false, closeErro: false, lento: 0 }); }); await X.f.evaluate(async () => { __Y.cota(false); document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); }); }
      for (const X of abas) { if (await X.f.evaluate(() => !(Store.S.mode === 'pasta' && Store.S.backend && Store.S.backend.dir && Store.S.backend.dir.name === 'Somente-Ficticio'))) await passo.pasta(X, 1); await X.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(o => o.remove()); await Store.flush().catch(() => { }); }); }
      await A.f.evaluate(() => __Y.limpa());
      const n = 6 + Math.floor(r() * 7);
      try {
        for (let i = 0; i < n; i++) {
          const t = Math.floor(r() * 2), X = abas[t], op = sorteia(r, await possiveis(X));
          const m = 'zp' + seed + 'x' + i, q = 1 + Math.floor(r() * 2);
          log.push(`${t}:${op}${op === 'edita' || op === 'lento' ? ' ' + m : op === 'pasta' ? ' p' + q : ''}`);
          const res = await passo[op](X, op === 'edita' || op === 'lento' ? m : q, feitas); log[log.length - 1] += ' → ' + String(res).slice(0, 70);
        }
        /* fim: a gravação e o espaço voltam; quem está aberto tenta gravar; espera a nova tentativa */
        falha = false; cota = false;
        for (const X of viva()) { await X.p.evaluate(() => { Object.assign(window.top.__g, { falhaBase: false, closeErro: false, lento: 0 }); }); await X.f.evaluate(() => __Y.cota(false)); }
        if (!viva().length) { await passo.abre(A); log.push('0:abre (para conferir)'); }
        for (const X of viva()) await X.f.evaluate(async () => { await Store.flush().catch(() => { }); });
        await A.p.waitForTimeout(1500);
        const Y = viva()[0], t1 = await Y.f.evaluate(() => __Q.texto(1)), t2 = await Y.f.evaluate(() => __Q.texto(2)), todos = await Y.f.evaluate(async () => (await __Y.pends()).map(p => ({ id: p.v.id, k: p.k, txt: JSON.stringify(p.v.db.auditLog || []) })));
        const g = todos.map(x => x.txt).join(''); let mem = ''; const of = new Set();
        for (const X of viva()) { mem += await X.f.evaluate(() => __Q.memoria()); const o = await X.f.evaluate(() => __Q.oferece()); o.ids.forEach(id => of.add(id)); if (o.sessao) of.add(o.sessao); }
        const fora = feitas.filter(m => !t1.includes(m) && !t2.includes(m) && !g.includes(m) && !mem.includes(m)), sumiu = fora.filter(m => !avisadas.has(m)), perdidasAvisadas = fora.length - sumiu.length;
        const dup = []; for (const m of feitas) for (const q of [1, 2]) { const v = await Y.f.evaluate(([q, m]) => __Q.vezes(q, m), [q, m]); if (v > 1) dup.push(`${m} ${v}x em p${q}`); }
        const esquecida = todos.filter(x => !of.has(x.id)).map(x => x.k);
        if (sumiu.length || dup.length || esquecida.length) { perdas.push({ seed, sumiu, dup, esquecida, log }); console.log(`FALHA semente ${seed}: ${JSON.stringify({ sumiu, dup, esquecida })}\n  ` + log.join('\n  ')); }
        else console.log(`ok semente ${seed} (${feitas.length} edição(ões), ${n} passos, ${todos.length} guardada(s)${perdidasAvisadas ? ', ' + perdidasAvisadas + ' perdida(s) com a faixa de sem espaço na tela' : ''})`);
      } catch (e) { perdas.push({ seed, erro: e.message, log }); console.log(`ERRO semente ${seed}: ${e.message.slice(0, 300)}\n  ` + log.join('\n  ')); for (const X of abas) { try { if (X.viva) await quadro(X); } catch (e2) { X.viva = false; } } }
    }
    const js = [...A.erros, ...B.erros].filter(m => !/simulada|cota/.test(m));
    console.log(`${N} sequência(s), ${perdas.length} com perda, duplicação, guardada esquecida ou erro`);
    assert.deepEqual(perdas.map(p => p.seed), [], 'toda edição está numa base uma vez, guardada (e oferecida) ou na memória de uma aba aberta');
    assert.deepEqual(js, [], 'sem erro de JavaScript');
  }, ['A', 'A']);
})().catch(e => { console.error(e); process.exit(1); });
