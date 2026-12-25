// PROD-ABRE-REAPLICAR (coordenação, 25/12/2026): a alteração feita fora da pasta (modo local, arquivo) é reaplicada item a item sobre a
// base da pasta, sem redigitar. Duas abas do mesmo computador, pasta fictícia (OPFS), dados fictícios.
//   R1 o registro que na base está igual ao ponto de partida entra sozinho (depois do Confirmar); a auditoria diz quem fez e quem aplicou
//   R2 o registro que mudou na base mostra os dois valores; "usar o meu" grava o meu
//   R2b "manter o da base" deixa o da base e a guardada sai (decidida)
//   R4 aplicar de novo a mesma guardada não repete nada (ID de auditoria)
//   R5 guardada de outra base: não reaplica (só exportar)
//   R6 tela: a janela da guardada tem "Reaplicar na base da pasta", a lista e um botão só de confirmar
//   R7 turno inativo no cadastro: o item fica na lista com o motivo e não entra
//   R8 sem permissão de gravação: nada entra
//   R9 a escolha vale só para o valor que a pessoa viu (outra estação mudou de novo: volta para escolher)
//   R10 dia criado sem a pasta entra inteiro, com o turno e a auditoria dele; R10b o mesmo dia lançado por outra estação fica com o motivo
//   R3 registro que não existe mais na base (dia excluído por outra estação): fica na lista com o motivo; a guardada continua
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { TIT, prepara } = require('./prod-pend-util.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
(async () => {
  await duas('oee', TIT, async (A, B) => {
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    // ajudantes da reaplicação, nas duas abas
    for (const X of [A, B]) await X.f.evaluate(() => {
      const raiz = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      window.__R = {
        raiz,
        conecta: async () => { await __Y.conecta(await raiz()); document.querySelectorAll('.overlay').forEach(o => o.remove()); },
        local: async () => { await Store.startLocal(Store.S.db); await __Y.dorme(200); },
        turno: () => { const d = curDay(); return { dia: d.id, ps: d.shifts[0].id, iv: d.shifts[0].intervals[0].id, shiftId: d.shifts[0].shiftId }; },
        notaIv: async m => { const t = __R.turno(); Actions.setIv(t.dia, t.iv, 'note', m); await Store.flush().catch(() => { }); await __Y.dorme(300); },
        guardada: async m => (await Store.listaGuardadas()).find(p => JSON.stringify(p.db).includes(m)),
        base: async () => { try { return JSON.parse(await __Y.lerBase(await raiz())); } catch (e) { return null; } },
        notaNaBase: async () => { const b = await __R.base(), t = __R.turno(); for (const d of (b && b.productionDays) || []) for (const p of d.shifts || []) if (p.id === t.ps) return p.note || ''; return null; },
        audit: async (f) => { const b = await __R.base(); return ((b && b.auditLog) || []).filter(f); }
      };
    });
    const volta = async () => {
      await A.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; await Store.IDB.set('dirHandle', await __R.raiz()); });
      for (const X of [A, B]) await X.f.evaluate(async () => { Store.S.access = Store.S.access === 'read' ? 'write' : Store.S.access; document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); if (Store.S.mode !== 'pasta') await __R.conecta(); });
      await A.f.evaluate(() => __Y.limpa());
      await B.f.evaluate(() => Store.checkExternal().catch(() => { }));
    };
    const temApi = await A.f.evaluate(() => typeof Store.planoReaplicar === 'function' && typeof Store.reaplicar === 'function');
    caso(temApi, 'R0 a Produção oferece reaplicar a guardada sobre a base da pasta (sem a API, a pessoa só exporta, descarta ou redigita)', 'sem Store.planoReaplicar/Store.reaplicar');

    /* R1 · entra sozinho + auditoria + R4 aplicar de novo não repete */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR1'); await __R.conecta(); const p = await __R.guardada('zzR1'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const plano = await Store.planoReaplicar(p), it = plano.itens.find(i => i.entity === 'turno'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
      const nota = await __R.notaNaBase(), reap = await __R.audit(a => a.action === 'reaplicação'), orig = (p.ids || []).filter(Boolean);
      const res2 = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
      const reap2 = await __R.audit(a => a.action === 'reaplicação'), vezes = orig.length ? (await __R.audit(a => a.id === orig[0])).length : -1;
      return { tipo: it && it.tipo, res, nota, reap: reap.length, motivo: reap[0] && reap[0].reason, guardada: !!(await __R.guardada('zzR1')), res2, reap2: reap2.length, vezes }; });
      caso(r.tipo === 'auto' && r.nota === 'zzR1' && r.reap >= 1 && /aplicad/i.test(r.motivo || '') && !r.guardada, 'R1 registro igual ao ponto de partida entra sozinho; a auditoria registra quem fez e quem aplicou; a guardada sai', JSON.stringify(r));
      caso(r.reap2 === r.reap && r.vezes === 1, 'R4 aplicar de novo a mesma guardada não repete nada (ID de auditoria)', JSON.stringify(r)); }

    /* R2 · mudou na base: os dois valores, "usar o meu" */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR2a'); });
    await B.f.evaluate(async () => { await __Y.nota('zzR2b'); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR2a'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'turno'); const res = it ? await Store.reaplicar(p, { [it.k]: 'meu' }).catch(e => 'erro: ' + e.message) : 'sem item'; await __Y.dorme(500);
      return { tipo: it && it.tipo, txt: it && JSON.stringify(it.campos || []), res, nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR2a')) }; });
      caso(r.tipo === 'escolher' && /zzR2a/.test(r.txt) && /zzR2b/.test(r.txt) && r.nota === 'zzR2a' && !r.guardada, 'R2 registro que mudou na base mostra os dois valores; "usar o meu" grava o meu', JSON.stringify(r)); }

    /* R2b · "manter o da base" */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR2c'); });
    await B.f.evaluate(async () => { await __Y.nota('zzR2d'); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR2c'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'turno'); const res = it ? await Store.reaplicar(p, { [it.k]: 'base' }).catch(e => 'erro: ' + e.message) : 'sem item'; await __Y.dorme(500);
      return { tipo: it && it.tipo, res, nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR2c')) }; });
      caso(r.tipo === 'escolher' && r.nota === 'zzR2d' && !r.guardada, 'R2b "manter o da base" deixa o valor da base e a guardada sai (decidida)', JSON.stringify(r)); }

    /* R5 · outra base: só exportar */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR5'); await __R.conecta();
      await __Y.repoe((await __Y.guardaTudo()).filter(([k, v]) => JSON.stringify(v).includes('zzR5')).map(([k, v]) => [k, Object.assign(v, { baseId: 'outra-base-ficticia' })]));
      const p = await __R.guardada('zzR5'); if (!p || !Store.planoReaplicar) return { p: !!p };
      let erro = ''; try { await Store.planoReaplicar(p); } catch (e) { erro = e.message; } const res = await Store.reaplicar(p, {}).then(() => 'reaplicou', e => 'recusou');
      return { erro, res, nota: await __R.notaNaBase() }; });
      caso(/outra base/i.test(r.erro || '') && r.res === 'recusou' && r.nota !== 'zzR5', 'R5 guardada de outra base: não reaplica (só exportar)', JSON.stringify(r)); }

    /* R6 · tela */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR6'); await __Y.conecta(await __R.raiz()); await __Y.dorme(500);
      const j = __Y.janela(), bt = j && j.querySelector('#pReap'); if (!bt) return { janela: !!j, botao: false };
      bt.click(); await __Y.dorme(600); const w = [...document.querySelectorAll('.overlay')].find(o => o.querySelector('[data-vac-reap]')), ok = w && w.querySelector('#rpOk');
      const txt = w ? w.textContent : ''; if (ok) ok.click(); await __Y.dorme(1500);
      return { janela: !!j, botao: true, lista: !!w, entra: /Entram sozinh/i.test(txt), ok: !!ok, nota: await __R.notaNaBase() }; });
      caso(r.botao && r.lista && r.entra && r.ok && r.nota === 'zzR6', 'R6 a janela da guardada feita sem a pasta tem "Reaplicar na base da pasta"; a lista mostra o que entra e um botão só confirma e grava', JSON.stringify(r)); }

    /* R7 · turno inativo no cadastro */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR7'); await __R.conecta(); const p = await __R.guardada('zzR7'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const t = __R.turno(), sh = Store.S.db.shifts.find(s => s.id === t.shiftId), st0 = sh && sh.status; if (sh) sh.status = 'inativo';
      let it = null, res = null; try { it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'turno'); res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500); } finally { if (sh) sh.status = st0; }
      return { tipo: it && it.tipo, motivo: it && it.motivo, nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR7')) }; });
      caso(r.tipo === 'fora' && /turno/i.test(r.motivo || '') && r.nota !== 'zzR7' && r.guardada, 'R7 turno inativo no cadastro: o item fica na lista com o motivo, não entra e a guardada continua', JSON.stringify(r)); }

    /* R8 · sem permissão */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR8'); await __R.conecta(); const p = await __R.guardada('zzR8'); if (!p || !Store.planoReaplicar) return { p: !!p };
      Store.S.access = 'read'; let res; try { res = await Store.reaplicar(p, {}).then(() => 'reaplicou', e => 'recusou'); } finally { Store.S.access = 'write'; } await __Y.dorme(400);
      return { res, nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR8')) }; });
      caso(r.res === 'recusou' && r.nota !== 'zzR8' && r.guardada, 'R8 sem permissão de gravação na pasta: nada entra e a guardada continua', JSON.stringify(r)); }

    /* R9 · a escolha vale só para o valor que a pessoa viu: se outra estação muda o registro de novo antes do Confirmar, nada entra e o item
       volta para escolher */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR9a'); });
    await B.f.evaluate(async () => { await __Y.nota('zzR9b'); });
    { const p0 = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR9a'); if (!p || !Store.planoReaplicar) return null; const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'turno'); return it ? { k: it.k, assin: it.assin, tipo: it.tipo } : null; });
      await B.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); await __Y.nota('zzR9c'); });
      const r = !p0 ? { p0 } : await A.f.evaluate(async it => { await Store.checkExternal().catch(() => { }); const p = await __R.guardada('zzR9a'); const res = await Store.reaplicar(p, { [it.k]: { e: 'meu', assin: it.assin } }).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
        const dep = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'turno'); return { tipo: it.tipo, res, nota: await __R.notaNaBase(), depois: dep && dep.tipo, guardada: !!(await __R.guardada('zzR9a')) }; }, p0);
      caso(r.tipo === 'escolher' && r.nota === 'zzR9c' && r.depois === 'escolher' && r.guardada, 'R9 "usar o meu" vale só para o valor que a pessoa viu: outra estação mudou de novo, nada entra e o item volta para escolher', JSON.stringify(r)); }

    /* R10 · dia criado sem a pasta entra inteiro (com o turno anotado e a auditoria dele); R10b o mesmo dia criado por outra estação: fica
       na lista com o motivo */
    for (const [nome, dias, outro] of [['R10', 5, false], ['R10b', 6, true]]) {
      await volta();
      const m = 'zz' + nome, y = await A.f.evaluate(async ([m, dias]) => { await __R.local(); const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - dias); const y = x.toISOString().slice(0, 10);
        if (db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) return 'já existe';
        Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary);
        Actions.setShiftField(d.id, ps.id, 'note', m); await __Y.dorme(400); return y; }, [m, dias]);
      if (outro) await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await Store.flush().catch(() => { }); await __Y.dorme(400); }, y);
      const r = await A.f.evaluate(async ([m, y]) => { await __R.conecta(); const p = await __R.guardada(m); if (!p || !Store.planoReaplicar) return { y, p: !!p };
        const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'dia'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
        const b = await __R.base(), ds = (b.productionDays || []).filter(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ids = (b.auditLog || []).map(a => a.id);
        return { y, tipo: it && it.tipo, motivo: it && it.motivo, res, dias: ds.length, nota: ds.some(d => (d.shifts || []).some(p => p.note === m)), audNota: (b.auditLog || []).some(a => a.after === m || String(a.after || '').includes(m)), dup: ids.length - new Set(ids).size, guardada: !!(await __R.guardada(m)) }; }, [m, y]);
      if (!outro) caso(r.tipo === 'auto' && r.dias === 1 && r.nota && r.audNota && !r.dup && !r.guardada, 'R10 dia criado sem a pasta entra inteiro, com o turno anotado e a auditoria dele, uma vez só', JSON.stringify(r));
      else caso(r.tipo === 'fora' && /outra estação/.test(r.motivo || '') && r.dias === 1 && !r.nota && r.guardada, 'R10b o mesmo dia já lançado por outra estação: não entra de novo, fica na lista com o motivo', JSON.stringify(r));
    }

    /* R3 · o dia não existe mais (excluído por outra estação): por último, porque exclui o dia */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); await __R.notaIv('zzR3'); });
    await B.f.evaluate(async () => { Actions.deleteDay(curDay().id, 'teste'); await Store.flush().catch(() => { }); await __Y.dorme(400); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR3'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'intervalo'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
      const b = await __R.base(); return { tipo: it && it.tipo, motivo: it && it.motivo, naBase: JSON.stringify(b).includes('zzR3'), guardada: !!(await __R.guardada('zzR3')) }; });
      caso(r.tipo === 'fora' && !!r.motivo && !r.naBase && r.guardada, 'R3 o registro que não existe mais na base fica na lista com o motivo; nada entra e a guardada continua', JSON.stringify(r)); }

    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) console.log('erros', JSON.stringify(js).slice(0, 600));
    assert.deepEqual(js, [], 'sem erro de JavaScript');
  }, ['A', 'A']);
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-reaplicar');
})().catch(e => { console.error(e); process.exit(1); });
