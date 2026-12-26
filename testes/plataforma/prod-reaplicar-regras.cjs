// PROD-ABRE-REAPLICAR, 3ª devolução da coordenação (25/12/2026): lista branca e as mesmas recusas da tela. A digita sem a pasta (modo local);
// B grava na pasta. Casos reproduzidos pela coordenação:
//   T1 observação + comentário de relatório + coluna P do SQDCP: a observação entra; os outros dois ficam na lista; a guardada só sai quando
//      os dois forem descartados
//   T2 mover o dia: não entra sozinho (a base não fica com o dia em dobro)
//   T3 hora extra igual nas duas estações: não entra sozinha (um intervalo só na base)
//   T4 A exclui a parada, B a prolonga: a exclusão não entra e não cobre a parada de B
//   T5 "sem produção" de A com produção lançada por B: não entra; o turno continua no cálculo
//   T6 fechar o turno: não entra sozinho
//   T7 a lista mostra rótulos de gente: nome do tipo, HH:MM; nada de ID, JSON ou nome de campo interno
//   T8 abono só com minutos e parada do dia entram, pelas funções da tela deles
//   T9 a gravação cai: na nova tentativa entra; ao abrir de novo a guardada, a Produção reconhece que já está tudo na base e ela sai
//      sozinha; dia vazio criado nas duas: a guardada sai sozinha
//   T10 refugo por turno em dia que B passou para diário: a tela recusa; fica na lista com o motivo da tela
//   T11 só um comentário de relatório: a lista não abre vazia
//   T12 o dia fica "em lançamento" com a produção reaplicada; refugo de catálogos diferentes no mesmo turno soma
//   T13 parada que a tela recusaria (sobreposta a outra): fica na lista com o motivo da tela
//   T14 abono só com minutos no dia criado pelas duas: o turno dele passa a ser o turno do dia da base (sem a troca de IDs, vermelho)
// 4ª devolução (25/12/2026), todos em dia útil:
//   T15 dia excluído e T16 dia movido pela outra estação: não voltam sozinhos · T17 dia vazio só da guardada entra (não é "já na base")
//   T18 o que a guardada já gravou e a outra estação mudou: escolha · T19 rótulos do cadastro e tabela sem corte a 820 px
//   T20 abono igual nas duas: não dobra · T21 parada do dia em dia hora a hora: avisa · T22 paradas que trocaram de horário entram juntas
//   T23 marca do calendário com nome claro · T24 abono novo sem linhas "vazio" · T25 o recusado no meio do lote é desfeito (sem isso, vermelho)
// 5ª devolução: T20 igual é escolha sem pré-marcar · T26 iguais da própria guardada entram · T27 um para um · T28 igual do ponto de partida não
//   engole o de A · T29 total contra catálogo é escolha · T30 máquina pelo código · T31 dia das duas que B excluiu: aviso · T32 recusa no conjunto
//   · T33 parada nova que entrou e B alterou: "já entrou", com o motivo na lista · T34 parada igual com horário: sem "é outro"
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { TIT, prepara } = require('./prod-pend-util.cjs');
const falhas = [], caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
(async () => {
  await duas('oee', TIT, async (A, B) => {
    for (const X of [A, B]) { await prepara(X); await X.f.waitForFunction(() => Store.S.mode === 'pasta'); }
    for (const X of [A, B]) await X.f.evaluate(() => {
      const raiz = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
      window.__T = {
        raiz,
        conecta: async () => { await __Y.conecta(await raiz()); document.querySelectorAll('.overlay').forEach(o => o.remove()); },
        local: async () => { await Store.startLocal(Store.S.db); await __Y.dorme(200); },
        grava: async () => { await Store.flush().catch(() => { }); await __Y.dorme(300); },
        guardada: async m => (await Store.listaGuardadas()).find(p => JSON.stringify(p.db).includes(m)),
        base: async () => { try { return JSON.parse(await __Y.lerBase(await raiz())); } catch (e) { return null; } },
        dia: (b, y) => (b.productionDays || []).filter(d => !d.deleted && d.date === y && d.lineId === 'line_vac'),
        codigo: () => { const d = curDay(); return db().downtimeCodes.find(c => c.active !== false && !c.requiresNote && !c.requiresPrevCatalog && !c.requiresNextCatalog && !c.deductsPlanned && U.between(d.date, c.validFrom, c.validTo)); },
        livre: async atras => { const b = await __T.base(); for (let k = atras; k < atras + 400; k++) { const x = new Date(curDay().date + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() - k); const y = x.toISOString().slice(0, 10);
          if ([0, 6].includes(x.getUTCDay())) continue; if ([b.productionDays, Store.S.db.productionDays].some(L => (L || []).some(d => !d.deleted && d.date === y && d.lineId === 'line_vac'))) continue; return y; } return null; },
        plano: async m => { const p = await __T.guardada(m); if (!p) return null; return (await Store.planoReaplicar(p)).itens.map(i => ({ k: i.k, entity: i.entity, tipo: i.tipo, motivo: i.motivo || '', outro: !!i.outro, igual: !!i.igual, assin: i.assin })); },
        reaplica: async (m, esc = {}, desc = []) => { const p = await __T.guardada(m); if (!p) return 'sem guardada'; const r = await Store.reaplicar(p, esc, desc).catch(e => 'erro: ' + e.message); await __Y.dorme(500); return r; },
        abreLista: async () => { await __T.conecta(); await __Y.conecta(await raiz()); await __Y.dorme(500); const j = __Y.janela(), bt = j && j.querySelector('#pReap'); if (!bt) return null; bt.click(); await __Y.dorme(700);
          return [...document.querySelectorAll('.overlay')].find(o => o.querySelector('[data-vac-reap]')) || null; }
      };
    });
    const volta = async () => {
      await A.f.evaluate(async () => { __Y.falha(false); top.__g.lento = 0; await Store.IDB.set('dirHandle', await __T.raiz()); });
      for (const X of [A, B]) await X.f.evaluate(async () => { window.__toasts = []; if (!window.__toastO) { window.__toastO = toast; toast = (...a) => { __toasts.push(String(a[0])); return __toastO(...a); }; }
        document.querySelectorAll('.overlay').forEach(o => o.remove()); if (Store.S.conflict) await Store.resolveReload().catch(() => { }); if (Store.S.mode !== 'pasta') await __T.conecta(); await Store.flush().catch(() => { }); });
      await A.f.evaluate(() => __Y.limpa());
      for (const X of [A, B]) await X.f.evaluate(() => Store.checkExternal().catch(() => { }));
    };

    /* T1 · observação + comentário de relatório + coluna P do SQDCP */
    await volta();
    { const r = await A.f.evaluate(async () => { await __T.local(); const d = curDay(), ps = d.shifts[0]; Actions.setShiftField(d.id, ps.id, 'note', 'zzT1');
        Actions.saveReportNote('rel-teste-t1', 'zzT1c'); let sq = 'ok'; try { const q = ((db().sqdcp || {}).quadros || {})['line_vac'] || {}; Actions.setSQDCPP('line_vac', q.p === 'produtividade' ? 'pessoas' : 'produtividade'); } catch (e) { sq = e.message; }
        await __Y.dorme(300); await __T.conecta(); const pl = await __T.plano('zzT1'); const r1 = await __T.reaplica('zzT1');
        const b = await __T.base(), nota = b.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id).note, ainda = !!(await __T.guardada('zzT1'));
        const outros = (await __T.plano('zzT1') || []).filter(i => i.tipo === 'fora').map(i => i.k); await __T.reaplica('zzT1', {}, outros);
        return { sq, pl: pl && pl.map(i => i.entity + ':' + i.tipo).join(' '), r1, nota, ainda, outros: outros.length, sai: !(await __T.guardada('zzT1')), comentNaBase: JSON.stringify(await __T.base()).includes('zzT1c') }; });
      caso(/turno:auto/.test(r.pl || '') && /comentário de relatório:fora/.test(r.pl || '') && (r.sq !== 'ok' || /quadro SQDCP:fora/.test(r.pl || '')) && r.nota === 'zzT1' && r.ainda && r.outros >= 1 && r.sai && !r.comentNaBase,
        'T1 observação + comentário de relatório + SQDCP: a observação entra; os outros ficam na lista e a guardada só sai quando forem descartados', JSON.stringify(r)); }

    /* T2 · mover o dia */
    await volta();
    { const r = await A.f.evaluate(async () => { const y = await __T.livre(40), d = curDay(), d0 = d.date; await __T.local(); let erro = ''; try { await Actions.moveDay(d.id, y, 'teste'); } catch (e) { erro = e.message; } await __Y.dorme(300);
        Actions.saveReportNote('rel-t2', 'zzT2'); await __Y.dorme(200); await __T.conecta(); const pl = await __T.plano('zzT2'); await __T.reaplica('zzT2');
        const b = await __T.base(); return { erro, pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.motivo ? '(' + i.motivo + ')' : '')).join(' '), orig: __T.dia(b, d0).length, novo: __T.dia(b, y).length }; });
      caso(!r.erro && /dia:fora\(não entra sozinha: mover o dia/.test(r.pl || '') && !/:auto/.test(r.pl || '') && r.orig === 1 && r.novo === 0, 'T2 mover o dia não entra sozinho: a base não fica com o dia em dobro', JSON.stringify(r)); }

    /* T3 · hora extra igual nas duas estações */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[d.shifts.length - 1], fim = Math.max(...d.shifts.flatMap(p => p.intervals.filter(i => !i.deleted).map(i => i.end))); await __T.local();
        Actions.addInterval(d.id, ps.id, fim, fim + 60, 'extra'); await __Y.dorme(300); const iv = db().productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id).intervals.find(i => i.start === fim); Actions.setIv(d.id, iv.id, 'note', 'zzT3'); await __Y.dorme(300); return { dia: d.id, ps: ps.id, fim }; });
      await B.f.evaluate(async x => { Actions.addInterval(x.dia, x.ps, x.fim, x.fim + 60, 'extra'); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT3'); const res = await __T.reaplica('zzT3'); const b = await __T.base(), ps = b.productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps);
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo).join(' '), res, n: ps.intervals.filter(i => !i.deleted && i.start === x.fim).length, guardada: !!(await __T.guardada('zzT3')) }; }, fx);
      caso(r.pl && !/:auto/.test(r.pl) && /intervalo:fora/.test(r.pl) && r.n === 1 && r.guardada, 'T3 hora extra igual nas duas estações: não entra sozinha; um intervalo só na base', JSON.stringify(r)); }

    /* T4 · A exclui a parada, B a prolonga */
    await volta();
    { const ev = await B.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), s0 = d.shifts[0].intervals[6].start; const e = Actions.saveEvent(d.id, { codeId: c.id, start: s0, end: s0 + 10 }); await __T.grava(); return { dia: d.id, id: e.id, c: c.id, s0 }; });
      await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __T.local(); Actions.deleteEvent(x.dia, x.id, 'zzT4'); await __Y.dorme(300); }, ev);
      await B.f.evaluate(async x => { Actions.saveEvent(x.dia, { id: x.id, codeId: x.c, start: x.s0, end: x.s0 + 40, note: 'zzT4b' }); await __T.grava(); }, ev);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT4'); const res = await __T.reaplica('zzT4'); const b = await __T.base(), e = b.productionDays.find(d => d.id === x.dia).events.find(y => y.id === x.id);
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), res, apagada: !!e.deleted, fim: e.end - x.s0, note: e.note }; }, ev);
      caso(/parada:fora\(não entra sozinha: excluir/.test(r.pl || '') && !r.apagada && r.fim === 40 && r.note === 'zzT4b', 'T4 A exclui a parada que B prolongou: a exclusão não entra sozinha e não cobre B', JSON.stringify(r)); }

    /* T5 · "sem produção" de A com produção lançada por B */
    await volta();
    { const fx = await B.f.evaluate(async () => { const y = await __T.livre(60); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); const d = __T.dia(db(), y)[0]; return { y, dia: d.id, ps: d.shifts.find(p => !p.summary).id }; });
      await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __T.local(); Actions.setShiftOff(x.dia, x.ps, true, 'zzT5', 'prog'); await __Y.dorme(300); }, fx);
      await B.f.evaluate(async x => { const ps = db().productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps); Actions.setIv(x.dia, ps.intervals[0].id, 'good', 600); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT5'); await __T.reaplica('zzT5'); const b = await __T.base(), ps = b.productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps);
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), off: !!ps.off, good: ps.intervals[0].good }; }, fx);
      caso(/turno:fora\(não entra sozinha: marcar o turno sem produção/.test(r.pl || '') && !r.off && r.good === 600, 'T5 "sem produção" com produção lançada na outra estação: não entra; o turno continua no cálculo', JSON.stringify(r)); }

    /* T6 · fechar o turno */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0], st0 = ps.status; await __T.local();
        Store.mutate((db, audit) => { const p = db.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id); p.status = 'fechado'; audit({ action: 'fechamento', entity: 'turno', entityId: p.id, field: 'status', before: st0, after: 'fechado', reason: 'zzT6' }); }); await __Y.dorme(300);
        await __T.conecta(); const pl = await __T.plano('zzT6'); await __T.reaplica('zzT6'); const b = await __T.base();
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), st: b.productionDays.find(x => x.id === d.id).shifts.find(x => x.id === ps.id).status, st0 }; });
      caso(/turno:fora\(não entra sozinha: fechar/.test(r.pl || '') && r.st === r.st0, 'T6 fechar o turno não entra sozinho', JSON.stringify(r)); }

    /* T7 · rótulos de gente */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), s0 = d.shifts[0].intervals[7].start + 3, eq = (db().machines || []).find(m => !m.deleted && m.lineId === 'line_vac') || (db().machines || [])[0]; await __T.local();
        Actions.saveEvent(d.id, { codeId: c.id, start: s0, end: s0 + 7, equipmentId: eq ? eq.id : null, note: 'zzT7' }); await __Y.dorme(300);
        const w = await __T.abreLista(); if (!w) return { janela: false }; const txt = w.querySelector('[data-vac-reap]').textContent; w.querySelectorAll('[data-close]').forEach(b => b.click());
        return { hhmm: txt.includes(U.hhmm(s0)) && txt.includes(U.hhmm(s0 + 7)), nome: txt.includes(c.name), ruim: (txt.match(/\b(dc|mac|ev|iv|ps|day)_[a-z0-9]+|[{}]|"[a-zA-Z]+":|deleted|offType|modoLanc|undefined|NaN|null/g) || []).slice(0, 5), trecho: txt.slice(0, 300) }; });
      caso(r.hhmm && r.nome && !r.ruim.length, 'T7 a lista mostra rótulos de gente (tipo pelo nome, HH:MM), sem ID, JSON ou campo interno', JSON.stringify(r)); }

    /* T8 · abono só com minutos e parada do dia */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0], c = __T.codigo(); await __T.local(); let e1 = '', e2 = '';
        try { Actions.saveAbono(d.id, ps.id, { minutes: 7, motivo: 'zzT8a' }); } catch (e) { e1 = e.message; } try { Actions.saveEventoDia(d.id, { codeId: c.id, minutes: 9, note: 'zzT8b' }); } catch (e) { e2 = e.message; } await __Y.dorme(300);
        await __T.conecta(); const pl = await __T.plano('zzT8a'); await __T.reaplica('zzT8a'); const b = await __T.base(), evs = b.productionDays.find(x => x.id === d.id).events.filter(e => !e.deleted);
        return { e1, e2, pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.motivo ? '(' + i.motivo + ')' : '')).join(' '), abono: evs.some(e => e.abono && e.minutes === 7 && e.note === 'zzT8a'), doDia: evs.some(e => e.nivel === 'dia' && e.minutes === 9 && e.note === 'zzT8b'), guardada: !!(await __T.guardada('zzT8a')) }; });
      caso(!r.e1 && !r.e2 && r.abono && r.doDia && !r.guardada, 'T8 abono só com minutos e parada do dia entram pelas funções da tela deles', JSON.stringify(r)); }

    /* T9 · a gravação cai; na volta, a guardada já está toda na base e sai sozinha; dia vazio criado nas duas */
    await volta();
    { const r = await A.f.evaluate(async () => { await __T.local(); const d = curDay(); Actions.setShiftField(d.id, d.shifts[0].id, 'note', 'zzT9'); await __Y.dorme(300); await __T.conecta();
        __Y.falha(true); const res = await __T.reaplica('zzT9'); __Y.falha(false); for (let i = 0; i < 10 && Store.S.dirty; i++) { await Store.flush().catch(() => { }); await __Y.dorme(500); }
        const naBase = (await __T.base()).productionDays.find(x => x.id === d.id).shifts[0].note === 'zzT9', antes = !!(await __T.guardada('zzT9'));
        __toasts.length = 0; const p = await __T.guardada('zzT9'); if (p) await reaplicarModal(p); await __Y.dorme(400);
        return { res, naBase, antes, toast: __toasts.join(' | ').slice(0, 200), depois: !!(await __T.guardada('zzT9')), janela: !![...document.querySelectorAll('.overlay')].find(o => o.querySelector('[data-vac-reap]')) }; });
      caso(r.naBase && r.antes && /já está tudo na base/i.test(r.toast) && !r.depois && !r.janela, 'T9 a gravação caiu e entrou na nova tentativa: ao abrir a guardada, a Produção reconhece que já está tudo na base e ela sai sozinha', JSON.stringify(r)); }
    await volta();
    { const y = await A.f.evaluate(async () => { const y = await __T.livre(80); await __T.local(); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); return y; });
      await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); }, y);
      const r = await A.f.evaluate(async y => { await __T.conecta(); const p = (await Store.listaGuardadas()).find(q => q.mode !== 'pasta' && (q.db.productionDays || []).some(d => d.date === y)); if (!p) return { p: false };
        __toasts.length = 0; await reaplicarModal(p); await __Y.dorme(400); const b = await __T.base();
        return { toast: __toasts.join(' | ').slice(0, 200), sai: !(await Store.listaGuardadas()).some(q => q.id === p.id && q.at === p.at), dias: __T.dia(b, y).length }; }, y);
      caso(/já está tudo na base/i.test(r.toast || '') && r.sai && r.dias === 1, 'T9b dia vazio criado nas duas estações: a guardada sai sozinha, um dia só', JSON.stringify(r)); }

    /* T10 · refugo por turno em dia que B passou para diário */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0]; await __T.local(); let e = ''; try { Actions.setShiftField(d.id, ps.id, 'scrap', 7); Actions.setShiftField(d.id, ps.id, 'note', 'zzT10'); } catch (x) { e = x.message; } await __Y.dorme(300); return { dia: d.id, ps: ps.id, e, s0: ps.scrap }; });
      await B.f.evaluate(async x => { Actions.setScrapMode(x.dia, 'day'); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const w = await __T.abreLista(), li = w && [...w.querySelectorAll('[data-rp-fora] li')].map(l => l.textContent).find(t => /recusou/.test(t)) || ''; w && w.querySelectorAll('[data-close]').forEach(b => b.click()); const pl = await __T.plano('zzT10'); await __T.reaplica('zzT10'); const b = await __T.base(), ps = b.productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps);
        return { e: x.e, pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), scrap: ps.scrap, s0: x.s0, note: ps.note, li: li.slice(-160), guardada: !!(await __T.guardada('zzT10')) }; }, fx);
      caso(!r.e && /turno:fora\(a tela recusou: O scrap deste dia é lançado como total diário/.test(r.pl || '') && r.scrap !== 7 && r.note === 'zzT10' && /refugo/.test(r.li) && /o resto deste registro entra/.test(r.li) && r.guardada, 'T10 refugo por turno em dia que a outra estação passou para diário: a tela recusa o refugo (fica na lista com o motivo dela e o campo); a observação entra, como digitada à mão', JSON.stringify(r)); }
    await B.f.evaluate(async () => { Actions.setScrapMode(curDay().id, 'shift'); await __T.grava(); });

    /* T11 · só um comentário de relatório: a lista não abre vazia */
    await volta();
    { const r = await A.f.evaluate(async () => { await __T.local(); Actions.saveReportNote('rel-t11', 'zzT11'); await __Y.dorme(300); const w = await __T.abreLista(); if (!w) return { janela: false };
        const fora = w.querySelectorAll('[data-rp-fora] li').length, txt = w.querySelector('[data-vac-reap]').textContent; w.querySelectorAll('[data-close]').forEach(b => b.click()); return { fora, comentario: /Comentário de relatório/.test(txt) }; });
      caso(r.fora === 1 && r.comentario, 'T11 só um comentário de relatório: a lista mostra o item com o motivo (não abre vazia)', JSON.stringify(r)); }

    /* T12 · o dia fica "em lançamento"; refugo de catálogos diferentes no mesmo turno soma */
    await volta();
    { const fx = await B.f.evaluate(async () => { const y = await __T.livre(100); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); const d = __T.dia(db(), y)[0], cats = db().catalogs.filter(c => !c.deleted).map(c => c.id);
        return { y, dia: d.id, ps: d.shifts.find(p => !p.summary).id, st: d.status, cx: cats[0], cy: cats[1] }; });
      await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __T.local(); const ps = db().productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps);
        Actions.setIv(x.dia, ps.intervals[1].id, 'good', 50); Actions.setIv(x.dia, ps.intervals[1].id, 'note', 'zzT12'); Actions.setScrapCatalogo(x.dia, x.ps, x.cx, 4, null); await __Y.dorme(300); }, fx);
      await B.f.evaluate(async x => { Actions.setScrapCatalogo(x.dia, x.ps, x.cy, 6, null); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT12'); await __T.reaplica('zzT12'); const b = await __T.base(), d = b.productionDays.find(z => z.id === x.dia), ps = d.shifts.find(p => p.id === x.ps);
        return { st0: x.st, pl: pl && pl.map(i => i.entity + ':' + i.tipo).join(' '), st: d.status, good: ps.intervals[1].good, cats: Object.keys(ps.scrapCat || {}).length, scrap: ps.scrap }; }, fx);
      caso(r.st === 'em lançamento' && r.good === 50 && r.cats === 2 && r.scrap === 10 && !/escolher|fora/.test(r.pl || ''), 'T12 o dia fica "em lançamento" com a produção reaplicada; refugo de catálogos diferentes no mesmo turno soma', JSON.stringify(r)); }

    /* T13 · parada sobreposta: a tela recusa */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), c2 = db().downtimeCodes.find(x => x.id !== c.id && x.active !== false && !x.requiresNote && !x.requiresPrevCatalog && !x.requiresNextCatalog && !x.deductsPlanned && U.between(d.date, x.validFrom, x.validTo)) || c, s0 = d.shifts[0].intervals[3].start + 30;
        await __T.local(); Actions.saveEvent(d.id, { codeId: c2.id, start: s0 + 5, end: s0 + 15, note: 'zzT13' }); await __Y.dorme(300); return { dia: d.id, c: c.id, s0 }; });
      await B.f.evaluate(async x => { Actions.saveEvent(x.dia, { codeId: x.c, start: x.s0, end: x.s0 + 10, note: 'zzT13b' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT13'); await __T.reaplica('zzT13'); const b = await __T.base(), evs = b.productionDays.find(d => d.id === x.dia).events.filter(e => !e.deleted);
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), minha: evs.some(e => e.note === 'zzT13'), dela: evs.some(e => e.note === 'zzT13b'), guardada: !!(await __T.guardada('zzT13')) }; }, fx);
      caso(/parada:fora\(a tela recusou/.test(r.pl || '') && !r.minha && r.dela && r.guardada, 'T13 parada sobreposta a uma da outra estação: a tela recusa e o item fica na lista com o motivo dela', JSON.stringify(r)); }

    /* T14 · abono só com minutos no dia criado pelas duas: o turno dele passa a ser o turno do dia da base */
    await volta();
    { const y = await A.f.evaluate(async () => { const y = await __T.livre(15); if (!y) return null; await __T.local(); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300);
        const d = __T.dia(db(), y)[0], T = d.shifts.filter(p => !p.deleted && !p.summary).sort((a, b) => U.toMin(a.snap.start) - U.toMin(b.snap.start)); Actions.saveAbono(d.id, T[0].id, { minutes: 6, motivo: 'zzT14' }); await __Y.dorme(300); return y; });
      if (y) await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); }, y);
      const r = !y ? { semData: true } : await A.f.evaluate(async y => { await __T.conecta(); const pl = await __T.plano('zzT14'); await __T.reaplica('zzT14'); const b = await __T.base(), ds = __T.dia(b, y), d = ds[0], e = d && d.events.find(x => !x.deleted && x.note === 'zzT14'),
          T = d ? d.shifts.filter(p => !p.deleted && !p.summary).sort((a, b) => U.toMin(a.snap.start) - U.toMin(b.snap.start)) : [];
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.motivo ? '(' + i.motivo + ')' : '')).join(' '), dias: ds.length, tem: !!e, turno: !!(e && T[0] && e.productionShiftId === T[0].id), guardada: !!(await __T.guardada('zzT14')) }; }, y);
      caso(r.dias === 1 && r.tem && r.turno && !r.guardada, 'T14 abono só com minutos no dia criado pelas duas: entra no dia da base, no turno do dia da base', JSON.stringify(r)); }

    /* T15 · P1: dia útil que a outra estação EXCLUIU: não volta sozinho */
    await volta();
    { const fx = await B.f.evaluate(async () => { const y = await __T.livre(140); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); const d = __T.dia(db(), y)[0]; return { y, dia: d.id, turnos: d.shifts.filter(p => !p.summary).length }; });
      await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __T.local(); const d = db().productionDays.find(z => z.id === x.dia), ps = d.shifts.find(p => !p.summary); Actions.setIv(d.id, ps.intervals[1].id, 'good', 70); Actions.setIv(d.id, ps.intervals[1].id, 'note', 'zzT15'); await __Y.dorme(300); }, fx);
      await B.f.evaluate(async x => { Actions.deleteDay(x.dia, 'teste'); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT15'); await __T.reaplica('zzT15'); const b = await __T.base();
        return { turnos: x.turnos, pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), dias: __T.dia(b, x.y).length, naBase: JSON.stringify(b.productionDays).includes('zzT15'), guardada: !!(await __T.guardada('zzT15')) }; }, fx);
      caso(r.turnos > 0 && /intervalo:fora\(outra estação excluiu este dia/.test(r.pl || '') && !/:auto/.test(r.pl || '') && r.dias === 0 && !r.naBase && r.guardada, 'T15 dia útil excluído pela outra estação: não volta sozinho; fica na lista com o motivo', JSON.stringify(r)); }

    /* T16 · P1: dia útil que a outra estação MOVEU: não volta na data antiga */
    await volta();
    { const fx = await B.f.evaluate(async () => { const y = await __T.livre(160); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); const d = __T.dia(db(), y)[0]; return { y, dia: d.id }; });
      await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __T.local(); const d = db().productionDays.find(z => z.id === x.dia), ps = d.shifts.find(p => !p.summary); Actions.setIv(d.id, ps.intervals[1].id, 'good', 70); Actions.setIv(d.id, ps.intervals[1].id, 'note', 'zzT16'); await __Y.dorme(300); }, fx);
      const z = await B.f.evaluate(async x => { const z = await __T.livre(180); await Actions.moveDay(x.dia, z, 'teste'); await __T.grava(); return z; }, fx);
      const r = await A.f.evaluate(async ([x, z]) => { await __T.conecta(); const pl = await __T.plano('zzT16'); await __T.reaplica('zzT16'); const b = await __T.base();
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + '(' + i.motivo + ')').join(' '), antigo: __T.dia(b, x.y).length, novo: __T.dia(b, z).length, naBase: JSON.stringify(b.productionDays).includes('zzT16'), guardada: !!(await __T.guardada('zzT16')) }; }, [fx, z]);
      caso(/intervalo:fora\(outra estação moveu este dia para/.test(r.pl || '') && r.antigo === 0 && r.novo === 1 && !r.naBase && r.guardada, 'T16 dia útil movido pela outra estação: não volta na data antiga (um dia só, na data nova); fica na lista com o motivo', JSON.stringify(r)); }

    /* T17 · P2-1: dia vazio criado só na guardada: não é "já na base"; entra */
    await volta();
    { const r = await A.f.evaluate(async () => { const y = await __T.livre(200); await __T.local(); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(300); await __T.conecta();
        const p = (await Store.listaGuardadas()).find(q => q.mode !== 'pasta' && (q.db.productionDays || []).some(d => !d.deleted && d.date === y)); if (!p) return { p: false };
        const pl = await Store.planoReaplicar(p); __toasts.length = 0; const w = await __T.abreLista(), txt = w ? w.querySelector('[data-vac-reap]').textContent : ''; w && w.querySelectorAll('[data-close]').forEach(b => b.click());
        const res = await Store.reaplicar(p, {}).catch(e => 'erro: ' + e.message); await __Y.dorme(500); const b = await __T.base();
        return { nada: pl.nada, tipos: pl.itens.map(i => i.entity + ':' + i.tipo).join(' '), janela: /Entram sozinhas/.test(txt), toast: __toasts.join(' | ').slice(0, 120), res, dias: __T.dia(b, y).length, sai: !(await Store.listaGuardadas()).some(q => q.id === p.id && q.at === p.at) }; });
      caso(!r.nada && /dia:auto/.test(r.tipos || '') && r.janela && !/já está tudo na base/i.test(r.toast || '') && r.dias === 1 && r.sai, 'T17 dia vazio criado só sem a pasta: não é "já na base"; a lista mostra e ele entra', JSON.stringify(r)); }

    /* T18 · P2-2: a gravação caiu e entrou na nova tentativa; B voltou o valor ao de antes; ao reabrir, não entra sozinho de novo: é escolha */
    await volta();
    { const r = await A.f.evaluate(async () => { await __T.local(); const d = curDay(), iv = d.shifts[0].intervals[4], g0 = iv.good == null ? null : iv.good; Actions.setIv(d.id, iv.id, 'good', 999); Actions.setIv(d.id, iv.id, 'note', 'zzT18'); await __Y.dorme(300); await __T.conecta();
        __Y.falha(true); const res = await __T.reaplica('zzT18'); __Y.falha(false); for (let i = 0; i < 10 && Store.S.dirty; i++) { await Store.flush().catch(() => { }); await __Y.dorme(500); }
        const g1 = (await __T.base()).productionDays.find(x => x.id === d.id).shifts[0].intervals.find(x => x.id === iv.id).good; return { res, g1, g0, dia: d.id, iv: iv.id }; });
      await B.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); for (let i = 0; i < 100 && Store.S.dbTela !== Store.S.db; i++) await __Y.dorme(50); /* digita na tela já redesenhada (PROD-CONF-MENOR 4) */ Actions.setIv(x.dia, x.iv, 'good', x.g0); await __T.grava(); }, r);
      const r2 = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT18'); const it = (pl || []).find(i => i.entity === 'intervalo'); await __T.reaplica('zzT18');
        const g2 = (await __T.base()).productionDays.find(z => z.id === x.dia).shifts[0].intervals.find(z => z.id === x.iv).good; return { tipo: it && it.tipo, g2 }; }, r);
      caso(r.g1 === 999 && r2.tipo === 'escolher' && (r2.g2 == null ? null : r2.g2) === r.g0, 'T18 o que a guardada já gravou (gravação caiu e entrou depois) e a outra estação voltou ao valor de antes: não entra sozinho de novo; é escolha', JSON.stringify([r, r2])); }

    /* T19 · P2-3: rótulos de parada, abono e refugo por catálogo (pelo código, como a tela grava) com o nome do cadastro; tabela sem corte a 820 px */
    await volta();
    await A.p.setViewportSize({ width: 820, height: 900 });
    { const r = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0], c = __T.codigo(), s0 = (d.shifts[1] || ps).intervals[1].start + 2, cats = db().catalogs.filter(x => !x.deleted && x.code).slice(0, 2); await __T.local();
        Actions.saveEvent(d.id, { codeId: c.id, start: s0, end: s0 + 6, note: 'zzT19 ' + 'motivo comprido da parada para ver a coluna inteira '.repeat(4) }); Actions.saveAbono(d.id, ps.id, { minutes: 4, motivo: 'zzT19a' }); for (const [i, x] of cats.entries()) Actions.setScrapCatalogo(d.id, ps.id, String(x.code), 3 + i, null); await __Y.dorme(300);
        const w = await __T.abreLista(); if (!w) return { janela: false }; const box = w.querySelector('[data-vac-reap]'), txt = box.textContent;
        const corte = [...box.querySelectorAll('td,th')].filter(t => t.scrollWidth > t.clientWidth + 1).length, larga = [...box.querySelectorAll('.tw')].filter(t => t.scrollWidth > t.clientWidth + 1).length;
        w.querySelectorAll('[data-close]').forEach(b => b.click());
        return { fora: /fora do cadastro/.test(txt), nomes: cats.every(x => txt.includes(String(x.code))) && txt.includes(c.name), corte, larga, cats: cats.length }; });
      caso(r.cats === 2 && !r.fora && r.nomes && !r.corte && !r.larga, 'T19 parada, abono e refugo por catálogo com o nome do cadastro (dois catálogos distintos); tabela sem corte a 820 px, mesmo com observação comprida', JSON.stringify(r)); }
    await A.p.setViewportSize({ width: 1280, height: 900 });

    /* T20 · P1 (5ª devolução): abono igual das duas estações em dia que já existia: é escolha, sem pré-marcar; "é o mesmo" não dobra */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0]; await __T.local(); Actions.saveAbono(d.id, ps.id, { minutes: 30, motivo: 'zzT20' }); await __Y.dorme(300); return { dia: d.id, ps: ps.id }; });
      await B.f.evaluate(async x => { Actions.saveAbono(x.dia, x.ps, { minutes: 30, motivo: 'zzT20' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { const w = await __T.abreLista(), box = w && w.querySelector('[data-vac-reap]'), txt = box ? box.textContent : '', marcados = box ? box.querySelectorAll('[data-rp-esc] input:checked').length : -1; w && w.querySelectorAll('[data-close]').forEach(b => b.click());
        const pl = await __T.plano('zzT20'), it = (pl || []).find(i => i.entity === 'abono'); await __T.reaplica('zzT20', it ? { [it.k]: { e: 'base', assin: it.assin } } : {}); const b = await __T.base(), evs = b.productionDays.find(d => d.id === x.dia).events.filter(e => !e.deleted && e.note === 'zzT20');
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.igual ? '=' : '')).join(' '), rot: /É o mesmo lançamento/.test(txt) && /É outro, lançar também/.test(txt), marcados, n: evs.length, guardada: !!(await __T.guardada('zzT20')) }; }, fx);
      caso(/abono:escolher=/.test(r.pl || '') && r.rot && r.marcados === 0 && r.n === 1 && !r.guardada, 'T20 abono igual nas duas estações: escolha "é o mesmo lançamento" / "é outro, lançar também", sem pré-marcar; "é o mesmo" não dobra', JSON.stringify(r)); }

    /* T26 · P1: dois abonos iguais lançados por A (e nenhum por B): os dois entram; um não casa com o outro da própria guardada */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0]; await __T.local(); Actions.saveAbono(d.id, ps.id, { minutes: 25, motivo: 'zzT26' }); Actions.saveAbono(d.id, ps.id, { minutes: 25, motivo: 'zzT26' }); await __Y.dorme(300); await __T.conecta();
        const pl = await __T.plano('zzT26'); const res = await __T.reaplica('zzT26'); const b = await __T.base(), n = b.productionDays.find(x => x.id === d.id).events.filter(e => !e.deleted && e.note === 'zzT26').length;
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo).join(' '), n, guardada: !!(await __T.guardada('zzT26')) }; });
      caso(r.pl === 'abono:auto abono:auto' && r.n === 2 && !r.guardada, 'T26 dois abonos iguais da mesma guardada: os dois entram (não casam entre si)', JSON.stringify(r)); }

    /* T27 · P1: A dois iguais, B um: um para um (uma escolha e um que entra); "é outro" lança também (3 no fim) */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0]; await __T.local(); Actions.saveAbono(d.id, ps.id, { minutes: 35, motivo: 'zzT27' }); Actions.saveAbono(d.id, ps.id, { minutes: 35, motivo: 'zzT27' }); await __Y.dorme(300); return { dia: d.id, ps: ps.id }; });
      await B.f.evaluate(async x => { Actions.saveAbono(x.dia, x.ps, { minutes: 35, motivo: 'zzT27' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { const w = await __T.abreLista(), abriu = !!w; w && w.querySelectorAll('[data-close]').forEach(b => b.click());
        const pl = await __T.plano('zzT27'), esc = {}; for (const i of pl || []) if (i.tipo === 'escolher') esc[i.k] = { e: 'meu', assin: i.assin };
        await __T.reaplica('zzT27', esc); const b = await __T.base(), n = b.productionDays.find(d => d.id === x.dia).events.filter(e => !e.deleted && e.note === 'zzT27').length;
        return { abriu, pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.igual ? '=' : '')).sort().join(' '), n, guardada: !!(await __T.guardada('zzT27')) }; }, fx);
      caso(r.abriu && r.pl === 'abono:auto abono:escolher=' && r.n === 3 && !r.guardada, 'T27 A lançou dois iguais e B um: um casa (escolha) e o outro entra; "é outro, lançar também" deixa os três', JSON.stringify(r)); }

    /* T28 · P1: a base já tinha um igual no ponto de partida: o de A entra (não some) */
    await volta();
    { const fx = await B.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0]; Actions.saveAbono(d.id, ps.id, { minutes: 15, motivo: 'zzT28' }); await __T.grava(); return { dia: d.id, ps: ps.id }; });
      const r = await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __Y.dorme(300); await __T.local(); Actions.saveAbono(x.dia, x.ps, { minutes: 15, motivo: 'zzT28' }); await __Y.dorme(300); await __T.conecta();
        const pl = await __T.plano('zzT28'); await __T.reaplica('zzT28'); const b = await __T.base(), n = b.productionDays.find(d => d.id === x.dia).events.filter(e => !e.deleted && e.note === 'zzT28').length;
        return { pl: pl && pl.map(i => i.entity + ':' + i.tipo).join(' '), n, guardada: !!(await __T.guardada('zzT28')) }; }, fx);
      caso(r.pl === 'abono:auto' && r.n === 2 && !r.guardada, 'T28 a base já tinha um abono igual antes: o de A entra como novo (não some)', JSON.stringify(r)); }

    /* T29 · P2: refugo do turno pelo total (A, 6) contra refugo por catálogo (B, 50): escolha; "o meu" fica 6, como digitado à mão */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts.filter(p => !p.deleted && !p.summary)[0]; await __T.local(); Actions.setShiftField(d.id, ps.id, 'scrap', 6); Actions.setShiftField(d.id, ps.id, 'note', 'zzT29'); await __Y.dorme(300); return { dia: d.id, ps: ps.id, cat: db().catalogs.filter(c => !c.deleted)[0].id }; });
      await B.f.evaluate(async x => { Actions.setScrapCatalogo(x.dia, x.ps, x.cat, 50, null); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); const pl = await __T.plano('zzT29'), it = (pl || []).find(i => i.entity === 'turno'); await __T.reaplica('zzT29', it && it.tipo === 'escolher' ? { [it.k]: { e: 'meu', assin: it.assin } } : {});
        const ps = (await __T.base()).productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps); return { tipo: it && it.tipo, scrap: ps.scrap, cat: ps.scrapCat || null, note: ps.note }; }, fx);
      caso(r.tipo === 'escolher' && r.scrap === 6 && !r.cat && r.note === 'zzT29', 'T29 refugo pelo total de um lado e por catálogo do outro: escolha (sem somar); "o meu" grava o total, como à mão', JSON.stringify(r)); }

    /* T30 · P3: refugo por catálogo lançado por máquina: o valor mostra a máquina do cadastro (não "item fora do cadastro") */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[0], cat = db().catalogs.filter(c => !c.deleted && c.code)[0], m = (db().machines || []).find(x => x.code && x.name); if (!m) return { sem: true };
        await __T.local(); Actions.setScrapCatalogo(d.id, ps.id, String(cat.code), 7, { [m.code]: 7 }); Actions.setShiftField(d.id, ps.id, 'note', 'zzT30'); await __Y.dorme(300); await __T.conecta();
        const it = (await Store.planoReaplicar(await __T.guardada('zzT30'))).itens.find(i => i.entity === 'turno'), txt = JSON.stringify(it ? it.entram : []);
        await __T.reaplica('zzT30'); return { fora: /fora do cadastro/.test(txt), maq: txt.includes(m.name), txt: txt.slice(0, 200) }; });
      caso(!r.sem && !r.fora && r.maq, 'T30 refugo por catálogo lançado por máquina: o valor mostra o nome da máquina do cadastro', JSON.stringify(r)); }

    /* T31 · P3: dia criado pelas duas que B excluiu: o de A é criado de novo, com aviso na linha */
    await volta();
    { const y = await A.f.evaluate(async () => { const y = await __T.livre(240); await __T.local(); Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __Y.dorme(200); const d = __T.dia(db(), y)[0]; Actions.setDayField(d.id, 'note', 'zzT31'); await __Y.dorme(300); return y; });
      await B.f.evaluate(async y => { Actions.createDay(y, 'line_vac', pontoOee('line_vac')); await __T.grava(); Actions.deleteDay(__T.dia(db(), y)[0].id, 'teste'); await __T.grava(); }, y);
      const r = await A.f.evaluate(async y => { await __T.conecta(); const p = await __T.guardada('zzT31'), it = p && (await Store.planoReaplicar(p)).itens.find(i => i.entity === 'dia');
        const av = it ? (it.entram || []).filter(l => l.aviso).map(l => l.campo).join(' ') : ''; await __T.reaplica('zzT31'); const ds = __T.dia(await __T.base(), y);
        return { tipo: it && it.tipo, av, dias: ds.length, nota: ds[0] && ds[0].note }; }, y);
      caso(r.tipo === 'auto' && /excluiu um dia desta data/.test(r.av) && r.dias === 1 && r.nota === 'zzT31', 'T31 dia que as duas criaram e a outra estação excluiu: o seu é criado de novo, com aviso na linha', JSON.stringify(r)); }

    /* T33 · P3: parada nova que já entrou (a guardada ficou por outra escolha) e a outra estação alterou depois: "já entrou", não é escolha */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts.filter(p => !p.deleted && !p.summary)[0], c = __T.codigo(), ocup = (d.events || []).filter(e => !e.deleted && e.start != null), H = ps.intervals.filter(i => !i.deleted);
        const s0 = H.map(i => i.start + 30).find(x => !ocup.some(e => e.start < x + 12 && (e.end ?? e.start) > x - 2)); await __T.local(); const ev = Actions.saveEvent(d.id, { codeId: c.id, start: s0, end: s0 + 6, note: 'zzT33p' }); Actions.setShiftField(d.id, ps.id, 'note', 'zzT33a'); await __Y.dorme(300); return { dia: d.id, ps: ps.id, ev: ev.id, c: c.id, s0 }; });
      await B.f.evaluate(async x => { Actions.setShiftField(x.dia, x.ps, 'note', 'zzT33b'); await __T.grava(); }, fx);
      const r1 = await A.f.evaluate(async () => { await __T.conecta(); const r = await __T.reaplica('zzT33p'); return { r: JSON.stringify(r), guardada: !!(await __T.guardada('zzT33p')) }; });
      await B.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __Y.dorme(300); Actions.saveEvent(x.dia, { id: x.ev, codeId: x.c, start: x.s0, end: x.s0 + 6, note: 'zzT33p alterada' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await Store.checkExternal().catch(() => { }); await __Y.dorme(300); const pl = await __T.plano('zzT33p'), it = (pl || []).find(i => i.k === 'parada|' + x.ev);
        const w = await __T.abreLista(), li = w && w.querySelector('[data-rp-ja-motivos] [data-rp-item="parada|' + x.ev + '"]'), txt = li ? li.textContent : ''; w && w.querySelectorAll('[data-close]').forEach(b => b.click());
        return { tipo: it && it.tipo, motivo: it && it.motivo, lista: txt }; }, fx);
      await A.f.evaluate(async () => { const p = await __T.guardada('zzT33p'); if (p) await __T.reaplica('zzT33p', {}, (await Store.planoReaplicar(p)).itens.map(i => i.k)); });
      caso(r1.guardada && r.tipo === 'ja' && /já entrou; alterada depois por outra estação/.test(r.motivo || '') && /já entrou; alterada depois por outra estação/.test(r.lista), 'T33 parada nova que já entrou e a outra estação alterou depois: "já entrou, alterada depois por outra estação" (não volta como escolha)', JSON.stringify([r1, r])); }

    /* T34 · P3 (aprovação, 25/12/2026): parada com o mesmo tipo e horário nas duas: a tela não aceita duas sobrepostas, então não há "é outro";
       é a mesma parada e a observação diferente é escolha sobre a da base. Igual em tudo: "já na base" com o motivo à vista */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), ocup = (d.events || []).filter(e => !e.deleted && e.start != null), H = d.shifts.filter(p => !p.deleted && !p.summary).flatMap(p => p.intervals.filter(i => !i.deleted && i.end - i.start >= 60));
        const L = H.map(i => i.start + 8).filter(x => !ocup.some(e => e.start < x + 12 && (e.end ?? e.start + (e.minutes || 0)) > x - 2)), s1 = L[0], s2 = L.find(x => x > s1 + 20);
        await __T.local(); const e1 = Actions.saveEvent(d.id, { codeId: c.id, start: s1, end: s1 + 6, note: 'zzT34a' }), e2 = Actions.saveEvent(d.id, { codeId: c.id, start: s2, end: s2 + 6, note: 'zzT34m' }); await __Y.dorme(300); return { dia: d.id, c: c.id, s1, s2, e1: e1.id, e2: e2.id }; });
      await B.f.evaluate(async x => { Actions.saveEvent(x.dia, { codeId: x.c, start: x.s1, end: x.s1 + 6, note: 'zzT34b' }); Actions.saveEvent(x.dia, { codeId: x.c, start: x.s2, end: x.s2 + 6, note: 'zzT34m' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { const w = await __T.abreLista(), box = w && w.querySelector('[data-vac-reap]'), txt = box ? box.textContent : '', mot = box ? (box.querySelector('[data-rp-ja-motivos]') || {}).textContent || '' : ''; w && w.querySelectorAll('[data-close]').forEach(b => b.click());
        const pl = await __T.plano('zzT34a'), i1 = (pl || []).find(i => i.k === 'parada|' + x.e1), i2 = (pl || []).find(i => i.k === 'parada|' + x.e2);
        const res = await __T.reaplica('zzT34a', i1 && i1.tipo === 'escolher' ? { [i1.k]: { e: 'meu', assin: i1.assin } } : {}); const evs = (await __T.base()).productionDays.find(d => d.id === x.dia).events.filter(e => !e.deleted && e.codeId === x.c && (e.start === x.s1 || e.start === x.s2));
        return { t1: i1 && i1.tipo + (i1.igual ? '=' : ''), t2: i2 && i2.tipo, outro: /É outro/.test(txt), mot: /mesmo tipo e horário/.test(mot), n1: evs.filter(e => e.start === x.s1).length, nota1: (evs.find(e => e.start === x.s1) || {}).note, n2: evs.filter(e => e.start === x.s2).length, res: JSON.stringify(res), guardada: !!(await __T.guardada('zzT34a')) }; }, fx);
      caso(r.t1 === 'escolher' && r.t2 === 'ja' && !r.outro && r.mot && r.n1 === 1 && r.nota1 === 'zzT34a' && r.n2 === 1 && !r.guardada, 'T34 parada com o mesmo tipo e horário nas duas: sem "é outro" (a tela recusaria); a observação diferente é escolha e "o meu" fica na parada da base; igual em tudo é "já na base" com o motivo', JSON.stringify(r)); }

    /* T32 · P3: troca de horário em que a tela recusa uma (sobrepõe outra parada nova de B): cada uma fica com o próprio motivo, sem
       "duplicada" na que não tem culpa */
    await volta();
    { const fx = await B.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), ocup = (d.events || []).filter(e => !e.deleted && e.start != null), H = d.shifts.filter(p => !p.deleted && !p.summary).flatMap(p => p.intervals.filter(i => !i.deleted && i.end - i.start >= 60));
        const a = (H.map(i => i.start + 5).find(x => !ocup.some(e => e.start < x + 55 && (e.end ?? e.start + (e.minutes || 0)) > x - 5)) ?? H[3].start) + 5, b = a + 20;   /* uma hora livre (outras rodadas deixam paradas) */ const x = Actions.saveEvent(d.id, { codeId: c.id, start: a, end: a + 8, note: 'zzT32x' }), y = Actions.saveEvent(d.id, { codeId: c.id, start: b, end: b + 8, note: 'zzT32y' }); await __T.grava(); return { dia: d.id, x: x.id, y: y.id, a, b, c: c.id }; });
      /* A: y sai do lugar dela (para c) e x vai para o lugar de y; B lança z onde y chegaria */
      await A.f.evaluate(async f => { await Store.checkExternal().catch(() => { }); await __Y.dorme(300); await __T.local(); const c = f.a + 40;
        Actions.saveEvent(f.dia, { id: f.y, codeId: f.c, start: c, end: c + 8, note: 'zzT32y' }); Actions.saveEvent(f.dia, { id: f.x, codeId: f.c, start: f.b, end: f.b + 8, note: 'zzT32x' }); await __Y.dorme(300); }, fx);
      await B.f.evaluate(async f => { const c = f.a + 40; Actions.saveEvent(f.dia, { codeId: f.c, start: c - 2, end: c + 3, note: 'zzT32z' }); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async f => { await __T.conecta(); const p = await __T.guardada('zzT32x'), I = (await Store.planoReaplicar(p)).itens, mx = (I.find(i => i.k === 'parada|' + f.x) || {}).motivo || '', my = (I.find(i => i.k === 'parada|' + f.y) || {}).motivo || '';
        await __T.reaplica('zzT32x', {}, I.filter(i => i.tipo === 'fora').map(i => i.k)); return { mx, my }; }, fx);
      caso(/sobrep/i.test(r.my) && !/duplicad/i.test(r.my) && /não entra sem/.test(r.mx) && !/duplicad/i.test(r.mx), 'T32 troca de horário com uma recusada pela tela: a recusada diz o motivo dela; a outra diz que dependia dela (sem "duplicada")', JSON.stringify(r)); }

    /* T21 · P3: parada do dia em dia hora a hora: a lista diz que ela não entra no cálculo */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(), c = __T.codigo(); await __T.local(); Actions.saveEventoDia(d.id, { codeId: c.id, minutes: 8, note: 'zzT21' }); await __Y.dorme(300); await __T.conecta();
        const pl = await Store.planoReaplicar(await __T.guardada('zzT21')), it = pl.itens.find(i => i.entity === 'parada'); return { modo: d.modoLanc || 'hh', tipo: it && it.tipo, aviso: it && (it.entram || []).some(l => l.aviso && /não entra no cálculo/.test(l.campo)) }; });
      caso(r.modo !== 'dia' && r.tipo === 'auto' && r.aviso, 'T21 parada do dia em dia hora a hora: a lista avisa que ela fica registrada e não entra no cálculo', JSON.stringify(r)); }
    await A.f.evaluate(async () => { const p = await __T.guardada('zzT21'); if (p) await Store.reaplicar(p, {}, []).catch(() => { }); });

    /* T22 · P3: duas paradas que trocaram de horário entre si: entram juntas (o conjunto final é validado) */
    await volta();
    { const fx = await B.f.evaluate(async () => { const d = curDay(), c = __T.codigo(), a = d.shifts[0].intervals[5].start + 10, b = a + 20; const x = Actions.saveEvent(d.id, { codeId: c.id, start: a, end: a + 8, note: 'zzT22x' }), y = Actions.saveEvent(d.id, { codeId: c.id, start: b, end: b + 8, note: 'zzT22y' }); await __T.grava(); return { dia: d.id, x: x.id, y: y.id, a, b, c: c.id }; });
      await A.f.evaluate(async f => { await Store.checkExternal().catch(() => { }); await __T.local(); const livre = f.a + 40;
        Actions.saveEvent(f.dia, { id: f.x, codeId: f.c, start: livre, end: livre + 8, note: 'zzT22x' }); Actions.saveEvent(f.dia, { id: f.y, codeId: f.c, start: f.a, end: f.a + 8, note: 'zzT22y' }); Actions.saveEvent(f.dia, { id: f.x, codeId: f.c, start: f.b, end: f.b + 8, note: 'zzT22x' }); await __Y.dorme(300); }, fx);
      const r = await A.f.evaluate(async f => { await __T.conecta(); const pl = await __T.plano('zzT22x'); await __T.reaplica('zzT22x'); const b = await __T.base(), evs = b.productionDays.find(d => d.id === f.dia).events;
        const ex = evs.find(e => e.id === f.x), ey = evs.find(e => e.id === f.y); return { pl: pl && pl.map(i => i.entity + ':' + i.tipo + (i.motivo ? '(' + i.motivo.slice(0, 50) + ')' : '')).join(' '), x: ex.start === f.b, y: ey.start === f.a, guardada: !!(await __T.guardada('zzT22x')) }; }, fx);
      caso(/^(parada:auto ?)+$/.test(r.pl || '') && r.x && r.y && !r.guardada, 'T22 duas paradas que trocaram de horário entre si: entram juntas, com o conjunto final validado', JSON.stringify(r)); }

    /* T23 · P3: marca do calendário com nome claro */
    await volta();
    { const r = await A.f.evaluate(async () => { const z = await __T.livre(220); await __T.local(); Actions.setDayOff(z, 'line_vac', 'zzT23'); await __Y.dorme(300); const w = await __T.abreLista(); if (!w) return { janela: false };
        const li = [...w.querySelectorAll('[data-rp-fora] li')].map(l => l.textContent).find(t => /calendário/i.test(t)) || ''; w.querySelectorAll('[data-close]').forEach(b => b.click()); return { z, li: li.slice(0, 160), data: li.includes(U.brDate(z)) }; });
      caso(/Marca do calendário de/.test(r.li) && r.data && !/Registro de|dia\|/.test(r.li), 'T23 marca do calendário: a lista mostra "Marca do calendário de <data>"', JSON.stringify(r)); }
    await A.f.evaluate(async () => { const p = await __T.guardada('zzT23'); if (p) { const fo = (await Store.planoReaplicar(p)).itens.filter(i => i.tipo === 'fora').map(i => i.k); await Store.reaplicar(p, {}, fo).catch(() => { }); } });

    /* T24 · P3: abono novo sem linhas "vazio" */
    await volta();
    { const r = await A.f.evaluate(async () => { const d = curDay(); await __T.local(); Actions.saveAbono(d.id, d.shifts[0].id, { minutes: 5, motivo: 'zzT24' }); await __Y.dorme(300); await __T.conecta();
        const it = (await Store.planoReaplicar(await __T.guardada('zzT24'))).itens.find(i => i.entity === 'abono'); return { tipo: it && it.tipo, linhas: it && it.entram.map(l => l.campo + ':' + l.meu) }; });
      caso(r.tipo === 'auto' && r.linhas.length >= 2 && !r.linhas.some(l => /:vazio$/.test(l)), 'T24 abono novo: a lista mostra só o que foi lançado (sem linhas "vazio")', JSON.stringify(r)); }
    await A.f.evaluate(async () => { const p = await __T.guardada('zzT24'); if (p) await Store.reaplicar(p, {}).catch(() => { }); });

    /* T25 · lançamento recusado no meio do lote é desfeito: a observação do turno entra com a linha de auditoria dela (sem o desfazer, a
       observação da 1ª tentativa ficaria na base sem auditoria) */
    await volta();
    { const fx = await A.f.evaluate(async () => { const d = curDay(), ps = d.shifts[1] || d.shifts[0]; await __T.local(); Actions.setShiftField(d.id, ps.id, 'note', 'zzT25'); Actions.setShiftField(d.id, ps.id, 'scrap', 5); await __Y.dorme(300); return { dia: d.id, ps: ps.id }; });
      await B.f.evaluate(async x => { Actions.setScrapMode(x.dia, 'day'); await __T.grava(); }, fx);
      const r = await A.f.evaluate(async x => { await __T.conecta(); await __T.reaplica('zzT25'); const b = await __T.base(), ps = b.productionDays.find(d => d.id === x.dia).shifts.find(p => p.id === x.ps);
        return { note: ps.note, aud: (b.auditLog || []).some(a => a.action === 'edição' && a.entity === 'turno' && a.entityId === x.ps && a.field === 'note' && a.after === 'zzT25') }; }, fx);
      caso(r.note === 'zzT25' && r.aud, 'T25 lançamento recusado no meio do lote é desfeito: o que entra tem a linha de auditoria dele', JSON.stringify(r)); }
    await B.f.evaluate(async () => { Actions.setScrapMode(curDay().id, 'shift'); await __T.grava(); });

    const js = A.erros.concat(B.erros).filter(m => !/simulada/.test(m));
    if (js.length) console.log('erros', JSON.stringify(js).slice(0, 600));
    assert.deepEqual(js, [], 'sem erro de JavaScript');
  }, ['A', 'A'], { hora: '2026-11-16T12:00:00Z' });   /* dia útil (segunda): o lançamento comum da linha */
  if (falhas.length) throw new assert.AssertionError({ message: `${falhas.length} caso(s) vermelho(s):\n` + falhas.join('\n') });
  console.log('ok prod-reaplicar-regras');
})().catch(e => { console.error(e); process.exit(1); });
