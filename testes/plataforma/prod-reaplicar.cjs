// PROD-ABRE-REAPLICAR (coordenação, 25/12/2026): a alteração feita fora da pasta (modo local, arquivo) é reaplicada item a item sobre a
// base da pasta, sem redigitar. Duas abas do mesmo computador, pasta fictícia (OPFS), dados fictícios.
//   R1 o registro que na base está igual ao ponto de partida entra sozinho (depois do Confirmar); a auditoria diz quem fez e quem aplicou
//   R2 o registro que mudou na base mostra os dois valores; "usar o meu" grava o meu
//   R2b "manter o da base" deixa o da base e a guardada sai (decidida)
//   R4 aplicar de novo a mesma guardada não repete nada (a base já tem o valor)
//   R5 guardada de outra base: não reaplica (só exportar)
//   R6 tela: a janela da guardada tem "Reaplicar na base da pasta", a lista e um botão só de confirmar
//   R7 turno inativo no cadastro: a observação entra, como na tela
//   R8 sem permissão de gravação: nada entra
//   R9 a escolha vale só para o valor que a pessoa viu (outra estação mudou de novo: volta para escolher)
//   R10 dia criado sem a pasta entra inteiro, com o turno e a auditoria dele; R10b o mesmo dia lançado por outra estação é adotado
//   R11 campo diferente do mesmo registro mudado por cada estação: entram os dois, sem escolha
//   R12 o mesmo campo mudado pelas duas pede escolha só dele; "usar o meu" não apaga o outro campo da outra estação
//   R13 dia criado pelas duas: intervalo casado pela faixa recebe o campo de cada uma; parada igual pede escolha; IDs e auditoria da base; sem repetir
//   R14 perfil sem permissão de lançar: nada entra
//   R15 dia fechado na base: o item fica na lista com o motivo
//   R16 a base muda com a janela aberta: o que mudou não entra e a tela diz
//   R18 início e fim da parada são um grupo: "manter o da base" não mistura o início de um com o fim do outro
//   R19 hora dividida sem a pasta: nada entra pela metade; R20 dia lançado pelo total na outra estação: a produção da hora não entra (a
//   tela recusa, com o motivo dela); a observação da mesma hora entra, como entraria digitada à mão
//   R17 mais de 12 campos: "e mais N campos" com a lista completa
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
      const reap2 = await __R.audit(a => a.action === 'reaplicação'), vezes = (await __R.audit(a => a.action === 'edição' && a.after === 'zzR1')).length;
      return { tipo: it && it.tipo, res, nota, reap: reap.length, motivo: reap[0] && reap[0].reason, guardada: !!(await __R.guardada('zzR1')), res2, reap2: reap2.length, vezes }; });
      caso(r.tipo === 'auto' && r.nota === 'zzR1' && r.reap >= 1 && /aplicad/i.test(r.motivo || '') && !r.guardada, 'R1 registro igual ao ponto de partida entra sozinho; a auditoria registra quem fez e quem aplicou; a guardada sai', JSON.stringify(r));
      caso(r.reap2 === r.reap && r.vezes === 1, 'R4 aplicar de novo a mesma guardada não repete nada (a base já tem o valor)', JSON.stringify(r)); }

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
      caso(r.tipo === 'auto' && r.nota === 'zzR7' && !r.guardada, 'R7 turno inativo no cadastro: a tela aceita a observação do turno, então ela entra (mesma regra da tela)', JSON.stringify(r)); }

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
      const m = 'zz' + nome, y = await A.f.evaluate(async ([m, dias]) => { await __R.local(); const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - dias); while ([0, 6].includes(x.getUTCDay())) x.setUTCDate(x.getUTCDate() - 1); const y = x.toISOString().slice(0, 10);
        if (db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) return 'já existe';
        Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary);
        Actions.setShiftField(d.id, ps.id, 'note', m); await __Y.dorme(400); return y; }, [m, dias]);
      if (outro) await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await Store.flush().catch(() => { }); await __Y.dorme(400); }, y);
      const r = await A.f.evaluate(async ([m, y]) => { await __R.conecta(); const p = await __R.guardada(m); if (!p || !Store.planoReaplicar) return { y, p: !!p };
        const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'dia'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
        const b = await __R.base(), ds = (b.productionDays || []).filter(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ids = (b.auditLog || []).map(a => a.id);
        return { y, tipo: it && it.tipo, motivo: it && it.motivo, res, dias: ds.length, nota: ds.some(d => (d.shifts || []).some(p => p.note === m)), audNota: (b.auditLog || []).some(a => a.after === m || String(a.after || '').includes(m)), dup: ids.length - new Set(ids).size, guardada: !!(await __R.guardada(m)) }; }, [m, y]);
      if (!outro) caso((r.tipo === 'ja' || r.tipo === 'auto') && r.dias === 1 && r.nota && r.audNota && !r.dup && !r.guardada, 'R10 dia criado sem a pasta entra inteiro, com o turno anotado e a auditoria dele, uma vez só', JSON.stringify(r));
      else caso(r.tipo !== 'fora' && r.dias === 1 && r.nota && !r.dup && !r.guardada, 'R10b o mesmo dia já lançado por outra estação: o dia da base é adotado (um dia só) e o turno anotado sem a pasta entra nele', JSON.stringify(r));
    }

    /* R11 · campos diferentes do mesmo registro: entram os dois */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); const t = __R.turno(), iv = curDay().shifts[0].intervals[1].id; Actions.setIv(t.dia, iv, 'note', 'zzR11'); await __Y.dorme(300); });
    await B.f.evaluate(async () => { const d = curDay(), iv = d.shifts[0].intervals[1].id; Actions.setIv(d.id, iv, 'good', 7); await Store.flush().catch(() => { }); await __Y.dorme(400); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR11'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'intervalo'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
      const b = await __R.base(), d = b.productionDays.find(x => x.id === curDay().id), iv = d.shifts[0].intervals[1]; return { tipo: it && it.tipo, res, note: iv.note, good: iv.good, guardada: !!(await __R.guardada('zzR11')) }; });
      caso(r.tipo === 'auto' && r.note === 'zzR11' && r.good === 7 && !r.guardada, 'R11 cada estação mudou um campo diferente do mesmo registro: entram os dois, sem escolha', JSON.stringify(r)); }

    /* R12 · o mesmo campo pelas duas: escolha só dele; "usar o meu" não apaga o outro campo */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); const d = curDay(), iv = d.shifts[0].intervals[2].id; Actions.setIv(d.id, iv, 'note', 'zzR12a'); await __Y.dorme(300); });
    await B.f.evaluate(async () => { const d = curDay(), iv = d.shifts[0].intervals[2].id; Actions.setIv(d.id, iv, 'note', 'zzR12b'); Actions.setIv(d.id, iv, 'good', 9); await Store.flush().catch(() => { }); await __Y.dorme(400); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR12a'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'intervalo'); const res = it ? await Store.reaplicar(p, { [it.k]: { e: 'meu', assin: it.assin } }).catch(e => 'erro: ' + e.message) : 'sem item'; await __Y.dorme(500);
      const b = await __R.base(), d = b.productionDays.find(x => x.id === curDay().id), iv = d.shifts[0].intervals[2]; return { tipo: it && it.tipo, campos: it && (it.campos || []).map(c => c.campo), res, note: iv.note, good: iv.good }; });
      caso(r.tipo === 'escolher' && JSON.stringify(r.campos) === JSON.stringify(['observação']) && r.note === 'zzR12a' && r.good === 9, 'R12 o mesmo campo mudado pelas duas pede escolha só dele; "usar o meu" grava o meu e não apaga o campo que só a outra estação mudou', JSON.stringify(r)); }

    /* R13 · o mesmo dia criado pelas duas: intervalo pela faixa, parada igual, IDs da base, sem repetir */
    await volta();
    { const y = await A.f.evaluate(async () => { await __R.local(); const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 9); while ([0, 6].includes(x.getUTCDay())) x.setUTCDate(x.getUTCDate() - 1); const y = x.toISOString().slice(0, 10);
        if (db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) return 'já existe';
        Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary);
        Actions.setIv(d.id, ps.intervals[1].id, 'note', 'zzR13'); await __Y.dorme(200);
        const code = db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && U.between(d.date, c.validFrom, c.validTo)), s0 = ps.intervals[3].start;
        Actions.saveEvent(d.id, { codeId: code.id, start: s0, end: s0 + 5, note: 'zzR13p' }); await __Y.dorme(400); window.__r13 = { code: code.id, s0 }; return y; });
      await B.f.evaluate(async ([y, c]) => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary);
        Actions.setIv(d.id, ps.intervals[1].id, 'good', 5); Actions.saveEvent(d.id, { codeId: c.code, start: c.s0, end: c.s0 + 5 }); await Store.flush().catch(() => { }); await __Y.dorme(500); }, [y, await A.f.evaluate(() => window.__r13)]);
      const r = await A.f.evaluate(async ([y, c]) => { await __R.conecta(); const p = await __R.guardada('zzR13'); if (!p || !Store.planoReaplicar) return { y, p: !!p };
        const I = (await Store.planoReaplicar(p)).itens, iv = I.find(i => i.entity === 'intervalo'), pa = I.find(i => i.entity === 'parada');
        const res = await Store.reaplicar(p, pa ? { [pa.k]: { e: 'base', assin: pa.assin } } : {}).catch(e => 'erro: ' + e.message); await __Y.dorme(600);
        const b = await __R.base(), ds = b.productionDays.filter(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), d = ds[0], ps = d && d.shifts.find(q => !q.summary), bi = ps && ps.intervals[1];
        const aud = (b.auditLog || []).filter(a => a.after === 'zzR13' || String(a.after || '').includes('zzR13')), n1 = (b.auditLog || []).length;
        const res2 = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500); const n2 = ((await __R.base()).auditLog || []).length;
        return { y, tiv: iv && iv.tipo, tpa: pa && pa.tipo, res, dias: ds.length, note: bi && bi.note, good: bi && bi.good, paradas: d ? d.events.filter(e => !e.deleted && e.codeId === c.code && e.start === c.s0).length : -1, notaParada: d ? (d.events.find(e => !e.deleted && e.codeId === c.code && e.start === c.s0) || {}).note : null,
          audId: aud.length && bi ? aud.every(a => a.entityId === bi.id) : false, repetiu: n2 !== n1, guardada: !!(await __R.guardada('zzR13')) }; }, [y, await A.f.evaluate(() => window.__r13)]);
      caso(r.tiv === 'auto' && r.tpa === 'escolher' && r.dias === 1 && r.note === 'zzR13' && r.good === 5 && r.paradas === 1 && r.notaParada !== 'zzR13p' && r.audId && !r.repetiu && !r.guardada, 'R13 o mesmo dia criado pelas duas: o intervalo (casado pela faixa) recebe o campo de cada uma; a parada igual pede escolha e não duplica; a auditoria aponta para o ID da base; reaplicar de novo não repete', JSON.stringify(r)); }

    /* R14 · sem permissão de lançar */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); await __Y.nota('zzR14'); await __R.conecta(); const p = await __R.guardada('zzR14'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const vp = window.vacPode; window.vacPode = (m, a) => a === 'lancar' ? false : (vp ? vp(m, a) : true); let plano = '', res;
      try { plano = await Store.planoReaplicar(p).then(() => 'abriu', e => e.message); res = await Store.reaplicar(p, {}).then(() => 'reaplicou', e => e.message); } finally { window.vacPode = vp; } await __Y.dorme(400);
      return { plano, res, nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR14')) }; });
      caso(/perfil/i.test(r.plano) && /perfil/i.test(r.res) && r.nota !== 'zzR14' && r.guardada, 'R14 perfil sem permissão de lançar na Produção: a lista não abre, nada entra e a guardada continua', JSON.stringify(r)); }

    /* R15 · dia fechado na base */
    await volta();
    await A.f.evaluate(async () => { await __R.local(); const t = __R.turno(); Actions.setIv(t.dia, t.iv, 'good', 15); Actions.setIv(t.dia, t.iv, 'note', 'zzR15'); await __Y.dorme(300); });
    await B.f.evaluate(async () => { const id = curDay().id; Store.mutate((db, audit) => { const d = db.productionDays.find(x => x.id === id); d.status = 'fechado'; audit({ action: 'fechamento', entity: 'dia', entityId: d.id, after: 'fechado (teste)' }); }); await Store.flush().catch(() => { }); await __Y.dorme(400); });
    { const r = await A.f.evaluate(async () => { await __R.conecta(); const p = await __R.guardada('zzR15'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'intervalo'); const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
      const b = await __R.base(), t = __R.turno(), iv = b.productionDays.find(d => d.id === t.dia).shifts.find(q => q.id === t.ps).intervals.find(i => i.id === t.iv);
      return { tipo: it && it.tipo, motivo: it && it.motivo, nota: iv.good === 15 ? 'zzR15' : '', guardada: !!(await __R.guardada('zzR15')) }; });
      caso(r.tipo === 'fora' && /fechado/.test(r.motivo || '') && /recusou/.test(r.motivo || '') && r.nota !== 'zzR15' && r.guardada, 'R15 dia fechado na base: não é alterado por aqui; o item fica na lista com o motivo e a guardada continua', JSON.stringify(r)); }
    await B.f.evaluate(async () => { const id = curDay().id; Store.mutate((db, audit) => { const d = db.productionDays.find(x => x.id === id); d.status = 'em lançamento'; audit({ action: 'reabertura', entity: 'dia', entityId: d.id, after: 'reaberto (teste)' }); }); await Store.flush().catch(() => { }); await __Y.dorme(400); });

    /* R16 · a base muda com a janela aberta */
    await volta();
    { await A.f.evaluate(async () => { window.__toasts = []; if (!window.__toastO) { window.__toastO = toast; toast = (...a) => { __toasts.push(String(a[0])); return __toastO(...a); }; } await __R.local(); await __Y.nota('zzR16a'); await __Y.conecta(await __R.raiz()); await __Y.dorme(500);
        const j = __Y.janela(), bt = j && j.querySelector('#pReap'); if (bt) bt.click(); await __Y.dorme(600); });
      await B.f.evaluate(async () => { await Store.checkExternal().catch(() => { }); await __Y.nota('zzR16b'); });
      const r = await A.f.evaluate(async () => { const w = [...document.querySelectorAll('.overlay')].find(o => o.querySelector('[data-vac-reap]')), ok = w && w.querySelector('#rpOk'); if (!ok) return { janela: !!w };
        const eraAuto = !!w.querySelector('[data-rp-auto]'); ok.click(); await __Y.dorme(2500);
        return { eraAuto, avisos: __toasts.join(' | ').slice(0, 300), nota: await __R.notaNaBase(), guardada: !!(await __R.guardada('zzR16a')) }; });
      caso(r.eraAuto && /mudou enquanto a janela/.test(r.avisos || '') && r.nota === 'zzR16b' && r.guardada, 'R16 a base mudou com a janela aberta: o que mudou não entra, a tela diz e a guardada continua', JSON.stringify(r)); }

    /* R17 · mais de 12 campos */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); const t = __R.turno(), cats = [''].concat(db().catalogs.filter(c => !c.deleted).map(c => c.id).slice(0, 4), ['cat_r17_a', 'cat_r17_b']);   /* 7 catálogos (o cenário tem 4; mais "sem catálogo" e 2 de teste) × refugo e descartes + observação = 15 campos */
        cats.forEach((c, i) => { Actions.setScrapCatalogo(t.dia, t.ps, c, 10 + i, null); Actions.setScrapDescartes(t.dia, t.ps, c, { teste: 1 + i }); }); Actions.setShiftField(t.dia, t.ps, 'note', 'zzR17');
        await __Y.dorme(300); await __Y.conecta(await __R.raiz()); await __Y.dorme(500);
        const pp = (await Store.listaGuardadas()).find(q => JSON.stringify(q.db).includes('zzR17')), it = pp && (await Store.planoReaplicar(pp)).itens.find(i => i.entity === 'turno'), n = it ? (it.entram || []).length : 0;
        const j = __Y.janela(), bt = j && j.querySelector('#pReap'); if (!bt) return { botao: false }; bt.click(); await __Y.dorme(600);
        const w = [...document.querySelectorAll('.overlay')].find(o => o.querySelector('[data-vac-reap]')), det = w && w.querySelector('details[data-rp-mais]');
        const txt = det ? det.textContent : ''; w && w.querySelector('[data-close]') && w.querySelector('[data-close]').click();
        return { botao: true, n, cats: cats.length, resumo: det ? det.querySelector('summary').textContent : '', txt: txt.slice(0, 120), visiveis: w && w.querySelector('[data-rp-auto] table') ? w.querySelector('[data-rp-auto] table').querySelectorAll('tr').length - 1 : 0 }; });
      caso(r.n > 12 && r.resumo === `e mais ${r.n - 12} ${r.n - 12 === 1 ? 'campo' : 'campos'}` && r.visiveis === 12 && r.txt.length > 0, 'R17 registro com mais de 12 campos mudados: 12 à vista e "e mais N campos" com a lista completa ao abrir', JSON.stringify(r)); }

    /* R18 · campos que só valem juntos (início e fim da parada) são um grupo: A muda início e fim, B só o fim; "manter o da base" não
       mistura o início de A com o fim de B */
    await volta();
    const p18 = await B.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0], code = db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && U.between(d.date, c.validFrom, c.validTo)), s0 = ps.intervals[4].start;
      const ev = Actions.saveEvent(d.id, { codeId: code.id, start: s0, end: s0 + 5 }); await Store.flush().catch(() => { }); await __Y.dorme(400); return { dia: d.id, id: ev && ev.id, code: code.id, s0 }; });
    await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __R.local(); Actions.saveEvent(x.dia, { id: x.id, codeId: x.code, start: x.s0 + 10, end: x.s0 + 15, note: 'zzR18' }); await __Y.dorme(400); }, p18);
    await B.f.evaluate(async x => { Actions.saveEvent(x.dia, { id: x.id, codeId: x.code, start: x.s0, end: x.s0 + 8 }); await Store.flush().catch(() => { }); await __Y.dorme(400); }, p18);
    { const r = await A.f.evaluate(async x => { await __R.conecta(); const p = await __R.guardada('zzR18'); if (!p || !Store.planoReaplicar) return { p: !!p };
      const it = (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'parada'); const res = it ? await Store.reaplicar(p, { [it.k]: { e: 'base', assin: it.assin } }).catch(e => 'erro: ' + e.message) : 'sem item'; await __Y.dorme(500);
      const b = await __R.base(), ev = b.productionDays.find(d => d.id === x.dia).events.find(e => e.id === x.id); return { tipo: it && it.tipo, campos: it && (it.campos || []).map(c => c.campo), res, start: ev.start - x.s0, end: ev.end - x.s0, note: ev.note }; }, p18);
      caso(r.tipo === 'escolher' && r.start === 0 && r.end === 8 && r.note === 'zzR18', 'R18 início e fim da parada são um grupo: mudados pelas duas, "manter o da base" deixa os dois da base (sem misturar) e a observação, só minha, entra', JSON.stringify(r)); }

    /* R19 · hora dividida sem a pasta: a hora nova não tem auditoria própria; nada entra pela metade */
    await volta();
    { const r = await A.f.evaluate(async () => { await __R.local(); const d = curDay(), ps = d.shifts[0], iv = ps.intervals[5], b0 = await __R.base();
        Actions.splitInterval(d.id, iv.id, iv.start + 20); await __Y.dorme(200); Actions.setIv(d.id, ps.intervals.find(x => x.start === iv.start + 20).id, 'note', 'zzR19'); await __Y.dorme(300);
        await __R.conecta(); const p = await __R.guardada('zzR19'); if (!p || !Store.planoReaplicar) return { p: !!p };
        const I = (await Store.planoReaplicar(p)).itens; const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
        const b = await __R.base(), bps = b.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id), biv = bps.intervals.find(x => x.id === iv.id), ivb0 = b0.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id).intervals.find(x => x.id === iv.id);
        return { tipos: I.map(i => i.entity + ':' + i.tipo).join(' '), motivo: (I.find(i => i.tipo === 'fora') || {}).motivo, res, fimIgual: biv && ivb0 && biv.end === ivb0.end, n: bps.intervals.length === b0.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id).intervals.length, guardada: !!(await __R.guardada('zzR19')) }; });
      caso(/fora/.test(r.tipos) && !/auto/.test(r.tipos) && /dividir a hora|trocad/.test(r.motivo || '') && r.fimIgual && r.n && r.guardada, 'R19 hora dividida sem a pasta: nada entra pela metade (a base não fica com a hora encurtada sem a nova); o item fica na lista com o motivo e a guardada continua', JSON.stringify(r)); }

    /* R20 · dia criado pelas duas e lançado pelo total na base: a produção hora a hora não entra no período do total */
    await volta();
    { const y = await A.f.evaluate(async () => { await __R.local(); const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - 16); while ([0, 6].includes(x.getUTCDay())) x.setUTCDate(x.getUTCDate() - 1); const y = x.toISOString().slice(0, 10);
        if (db().productionDays.some(z => !z.deleted && z.date === y && z.lineId === 'line_vac')) return 'já existe';
        Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary);
        Actions.setIv(d.id, ps.intervals[0].id, 'good', 3); Actions.setIv(d.id, ps.intervals[0].id, 'note', 'zzR20'); await __Y.dorme(400); return y; });
      await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); const d = db().productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(p => !p.summary), iv = ps.intervals[0], fim = ps.intervals[ps.intervals.length - 1].end, cat = ps.initialCatalogId || db().catalogs.find(c => !c.deleted).id;
        await Actions.lancarTotal(d.id, ps.id, [{ start: iv.start, end: iv.end, good: 10 }, { start: iv.end, end: fim, catalogId: cat, good: 20 }]); await Store.flush().catch(() => { }); await __Y.dorme(500); }, y);
      const r = await A.f.evaluate(async y => { await __R.conecta(); const p = await __R.guardada('zzR20'); if (!p || !Store.planoReaplicar) return { y, p: !!p };
        const L = (await Store.planoReaplicar(p)).itens.filter(i => i.entity === 'intervalo'), it = L.find(i => i.tipo !== 'fora'), fo = L.find(i => i.tipo === 'fora'); const res = await Store.reaplicar(p, it && it.tipo === 'escolher' ? { [it.k]: { e: 'meu', assin: it.assin } } : {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500);
        const b = await __R.base(), d = b.productionDays.find(z => !z.deleted && z.date === y && z.lineId === 'line_vac'), ps = d.shifts.find(q => !q.summary);
        return { y, fora: !!fo, motivo: fo && fo.motivo, res, good: ps.intervals[0].good, note: ps.intervals[0].note || null, modo: ps.lancamento && ps.lancamento.modo, guardada: !!(await __R.guardada('zzR20')) }; }, y);
      caso(r.fora && /recusou/.test(r.motivo || '') && /total/.test(r.motivo || '') && r.good === 10 && r.note === 'zzR20' && r.modo === 'total' && r.guardada, 'R20 o mesmo dia lançado pelo total na outra estação: a produção hora a hora não entra no período do total; fica na lista com o motivo', JSON.stringify(r)); }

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
  }, ['A', 'A'], { hora: '2026-11-16T12:00:00Z' });   /* dia útil (segunda): o lançamento comum da linha */
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-reaplicar');
})().catch(e => { console.error(e); process.exit(1); });
