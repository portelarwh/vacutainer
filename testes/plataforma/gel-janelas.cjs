// Gestão de Gel: cada janela que grava o barril, por clique, com duas estações. A abre a janela; B bloqueia o mesmo barril (ou grava o mesmo
// dado); A relê a base e só então salva. O bloqueio nunca some; retirada e entrada na linha não entram e o aviso aparece na janela, com o
// digitado preservado. Dados fictícios. LISTA=1 mostra o resultado de cada janela.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async (A, B) => {
    const falhas = [], linhas = [];
    for (const x of [A, B]) {
      x.clica = async s => { await x.f.waitForSelector(s, { state: 'attached', timeout: 8000 }); await x.f.evaluate(s => document.querySelector(s).click(), s); };
      x.f.fill = async (s, v) => { await x.f.waitForSelector(s, { state: 'attached', timeout: 8000 }); await x.f.evaluate(([s, v]) => { const e = document.querySelector(s); e.value = v; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); }, [s, v]); };   // a janela foca o 1º campo 20 ms depois de abrir: digitar pelo teclado logo antes disso cairia no campo errado
      await x.f.waitForFunction(() => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy);
      await x.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
        window.__calmo = async () => { for (let i = 0; i < 60; i++) { if (!FS.busy) { await fsRefresh(); if (!FS.busy && !FS.pending.length) return; } await new Promise(r => setTimeout(r, 40)); } }; });
    }
    const ler = () => A.p.evaluate(() => __ler('fifo-base.json')), orig = await ler();
    const calmo = async () => { for (const x of [A, B, A]) await x.f.evaluate(() => __calmo()); };
    const zera = async () => { const rev = (await ler()).rev + 1; await A.p.evaluate(async t => { const w = await (await fixtureDir.getFileHandle('fifo-base.json')).createWritable(); await w.write(t); await w.close(); }, JSON.stringify({ rev, ...orig, rev }));
      for (const x of [A, B]) await x.f.evaluate(async () => { closeModal(); __av.length = 0; FS.pending = []; FS.conf = []; ui.round = null; const C = await vacFila('gel').confirmadas(864e5); await vacFila('gel').esquecer(C.map(c => c.qid)); FS.mod = 0; await __calmo(); render(); }); };
    const [L, L2] = await A.f.evaluate(() => D.act.filter(l => !l.manualBlock && !l.blockObs && !l.inUse && !l.pendingBaixa && l.qtyKg > 30 && l.material === D.planMat).map(l => l.lp)); assert.ok(L && L2, 'dois barris livres');
    const grava = (x, fn, arg) => x.f.evaluate(async ([fn, arg]) => { const ch = newCh(); (0, eval)('(' + fn + ')')(ch, arg); await backend.commit(ch); render(); }, [fn.toString(), arg]);
    const bloqueia = async (x, lp) => { await x.f.evaluate(lp => openBlock(lp), lp); await x.f.fill('#kR', 'Pessoa B'); await x.f.fill('#kT', 'lote suspeito'); await x.clica('#kSave'); await x.f.waitForFunction(() => !document.querySelector('#kSave')); };
    const abre = (nome, lp) => A.f.evaluate(([n, lp]) => { render(); (0, eval)(n)(lp); }, [nome, lp]), resp = id => A.f.fill(id, 'Pessoa A');
    const motivo = async () => { if (await A.f.$('#bReason')) { await A.f.selectOption('#bReason', 'Outro'); await A.f.fill('#bDevC', 'teste'); } };
    const naLinha = lp => grava(A, (ch, lp) => { const l = S.lps.get(lp); const { doc, ev } = lineEntry(l, 1, nowDT(), 'Preparo', null, null); ch.lps.set.push(doc); ch.events.push(ev); }, lp);
    const retirada = async (kg, mov) => { await abre('openBaixa', L); await A.f.selectOption('#bMov', mov); if (kg) await A.f.fill('#bKg', String(kg)); await A.clica(`input[name=bTot][value="${kg ? 1 - 1 : 1}"]`); await A.f.fill('#bObs', 'digitado A'); await resp('#bResp'); await motivo(); };
    const comObs = () => grava(A, (ch, lp) => { const l = S.lps.get(lp); ch.lps.set.push({ ...l, obsCount: 1, lastObs: 'primeira' }); ch.events.push({ id: 'evObs', type: 'obs', at: nowDT(), lp, text: 'primeira', resp: 'Preparo', blocking: false }); }, L);
    // [janela, preparo, abrir e preencher, botão, 'entra' | 'recusa', prova de que a alteração de A entrou (base, evento)]
    const ev = (d, f) => d.events.filter(e => e.lp === L && !orig.events.some(o => o.id === e.id) && f(e)).length, bar = d => d.lps.find(l => l.lp === L);
    const casos = [
      ['Retirada parcial', null, () => retirada(5, 'Consumido'), '#bSave', 'recusa', d => ev(d, e => e.type === 'baixa')],
      ['Retirada total', null, () => retirada(0, 'Consumido'), '#bSave', 'recusa', d => ev(d, e => e.type === 'baixa')],
      ['Transferência', null, () => retirada(0, 'Transferido'), '#bSave', 'recusa', d => ev(d, e => e.type === 'baixa')],
      ['Colocar na linha (abertura)', null, () => abre('openLineHead', L), '#lhGo', 'recusa', d => ev(d, e => e.type === 'linha')],
      ['Observação', null, async () => { await abre('openObs', L); await A.f.fill('#oT', 'digitado A'); await resp('#oR'); }, '#oSave', 'entra', d => ev(d, e => e.text === 'digitado A')],
      ['Editar observação', comObs, async () => { await abre('openObsEdit', 'evObs'); await A.f.fill('#eT', 'digitado A'); await resp('#eR'); }, '#eSave', 'entra', d => ev(d, e => e.text === 'digitado A')],
      ['Excluir observação', comObs, async () => { await abre('openObsDelete', 'evObs'); await A.f.fill('#dM', 'engano'); await resp('#dR'); }, '#dGo', 'entra', d => ev(d, e => e.id === 'evObs' && e.deleted)],
      ['Auditoria do barril', null, async () => { await abre('openAudit', L); await resp('#auP'); }, '#auOk', 'entra', d => ev(d, e => e.type === 'audit')],
      ['Encerrar divergência', () => grava(A, (ch, lp) => { const l = S.lps.get(lp), { doc, ev } = buildAudit(l, { found: false, note: '' }, { resp: 'Preparo' }); ch.lps.set.push(doc); ch.events.push(ev); }, L), async () => { await abre('openAudClose', L); await resp('#acR'); }, '#acGo', 'entra', d => ev(d, e => e.closeOf)],
      ['Editar cabeçote', () => naLinha(L), async () => { await abre('openLineEdit', L); await A.clica('input[name=leH][value="2"]'); await resp('#leR'); }, '#leGo', 'entra', d => bar(d).inUse && +bar(d).inUse.head === 2],
      ['Conferir linha (barril novo)', null, async () => { await abre('openLineCheck'); await A.f.evaluate(lp => { const x = [...document.querySelectorAll('[data-lc]')].find(x => !x.value); x.value = lp; x.dispatchEvent(new Event('change')); }, L); await resp('#lcR'); }, '#lcGo', 'recusa', d => ev(d, e => e.type === 'linha' && e.entry), true],
      ['Altura da bomba', () => naLinha(L), async () => { await abre('openHMeas', L); await A.f.fill('#hmCm', '40'); await resp('#hmR'); }, '#hmGo', 'entra', d => ev(d, e => e.hMeas === 40)],
      ['Excluir medição', async () => { await naLinha(L); await grava(A, (ch, lp) => { const l = S.lps.get(lp); ch.lps.set.push({ ...l, inUse: { ...l.inUse, meas: [{ id: 'hm1', evId: 'evM', at: nowDT(), cm: 40, by: 'Preparo' }] } }); ch.events.push({ id: 'evM', type: 'linha', at: nowDT(), lp, hMeas: 40, text: 'medição' }); }, L); }, async () => { await abre('openHMeasDel', L + '|hm1'); await resp('#hdR'); }, '#hdGo', 'entra', d => ev(d, e => e.delMeasEv === 'evM')],
      ['Desfazer baixa', () => grava(A, (ch, lp) => { const l = S.lps.get(lp); ch.lps.set.push({ ...l, pendingBaixa: { eventId: 'evB', at: nowDT(), kg: l.qtyKg, mov: 'Consumido', resp: 'Preparo', total: true } }); ch.events.push({ id: 'evB', type: 'baixa', at: nowDT(), lp, kg: l.qtyKg, mov: 'Consumido', total: true, resp: 'Preparo' }); }, L), async () => { await abre('openCancel', L); await resp('#cR'); await A.f.fill('#cT', 'engano'); }, '#cSave', 'entra', d => ev(d, e => e.type === 'cancel')],
      ['Editar baixa', () => grava(A, (ch, lp) => { const l = S.lps.get(lp); ch.lps.set.push({ ...l, partialOut: 5, pendingBaixa: { eventId: 'evB', at: nowDT(), kg: 5, mov: 'Consumido', resp: 'Preparo', total: false } }); ch.events.push({ id: 'evB', type: 'baixa', at: nowDT(), lp, kg: 5, mov: 'Consumido', total: false, resp: 'Preparo' }); }, L), async () => { await abre('openEditBaixa', 'evB'); await A.f.fill('#ebKg', '7'); await resp('#ebR'); await A.f.fill('#ebW', 'digitei errado'); }, '#ebGo', 'entra', d => bar(d).partialOut === 7 && ev(d, e => e.id === 'evB' && e.kg === 7)],
      ['Marcar indisponível', null, async () => { await abre('openBlock', L); await A.f.selectOption('#kM', 'Outro'); await resp('#kR'); }, '#kSave', 'entra', d => ev(d, e => e.type === 'bloqueio') === 2],
    ];
    for (const [nome, preparo, abrir, botao, espera, entrou, parcial] of casos) {
      let r = {}; try {
        await zera(); if (preparo) { await preparo(); await calmo(); }
        await abrir(); await bloqueia(B, L); await A.f.evaluate(() => fsRefresh()); await A.clica(botao);
        await A.f.waitForFunction(() => __av.length > 0, null, { timeout: 8000 }); await A.f.waitForFunction(() => !FS.busy); r.tela = await A.f.evaluate(() => (document.querySelector('#jChoque') || {}).innerText || ''); r.av = await A.f.evaluate(() => __av[0]);
        if (espera === 'recusa' && r.tela && !parcial) { await A.clica('#jVer'); r.ver = await A.f.innerText('#jAtual'); r.dig = await A.f.evaluate(() => (document.querySelector('#bObs') || { value: 'digitado A' }).value); }
        await A.f.evaluate(() => closeModal()); await calmo(); const d = await ler(), b = bar(d); r.bloqueado = !!(b && b.manualBlock && b.blockReasonType === 'Problema de qualidade'); r.entrou = !!entrou(d);
      } catch (e) { r.erro = e.message.slice(0, 160); }
      const ok = !r.erro && r.bloqueado && (espera === 'entra' ? r.entrou : !r.entrou && (parcial ? /Pessoa B/.test(r.av) : /bloqueado por Pessoa B em .*lote suspeito/.test(r.tela) && /Indisponível/.test(r.ver) && r.dig === 'digitado A'));
      linhas.push(`${ok ? 'ok   ' : 'FALHA'} ${nome}: bloqueio ${r.bloqueado ? 'continua' : 'SUMIU'}; alteração de A ${r.entrou ? 'entrou' : 'não entrou'}${r.tela ? '; aviso na janela' : ''}${r.erro ? '; ' + r.erro : ''}`); if (!ok) falhas.push(nome + ' ' + JSON.stringify(r));
    }
    // liberar: A viu o bloqueio 1; B bloqueou de novo por outro motivo
    const extra = async (nome, fn) => { let r; try { await zera(); r = await fn(); } catch (e) { r = { ok: false, erro: e.message.slice(0, 200) }; } linhas.push(`${r.ok ? 'ok   ' : 'FALHA'} ${nome}: ${r.txt || r.erro}`); if (!r.ok) falhas.push(nome + ' ' + JSON.stringify(r)); };
    await extra('Liberar barril', async () => { await bloqueia(A, L); await calmo(); await abre('quickRelease', L); await resp('#rR'); await bloqueia(B, L); await A.f.evaluate(() => fsRefresh()); await A.clica('#rSave'); await A.f.waitForFunction(() => __av.length > 0); await A.f.evaluate(() => closeModal()); await calmo(); const d = await ler(); const bl = bar(d).manualBlock; return { ok: bl && !ev(d, e => e.type === 'liberacao'), txt: 'bloqueio novo ' + (bl ? 'continua' : 'SUMIU') }; });
    await extra('Liberar barril sem ninguém mexer', async () => { await bloqueia(A, L); await calmo(); await abre('quickRelease', L); await resp('#rR'); await A.clica('#rSave'); await A.f.waitForFunction(() => __av.includes('Barril liberado.')); await calmo(); const d = await ler(); return { ok: !bar(d).manualBlock && ev(d, e => e.type === 'liberacao') === 1, txt: 'libera normalmente' }; });
    await extra('Retirada depois de ver o bloqueio', async () => { await bloqueia(B, L); await calmo(); await retirada(5, 'Consumido'); await A.clica('#bSave'); await A.f.waitForFunction(() => __av.includes('Retirada parcial registrada.')); await calmo(); const d = await ler(); return { ok: bar(d).manualBlock && bar(d).partialOut === 5, txt: 'entra com justificativa, bloqueio continua' }; });
    await extra('Barril que entra no lugar', async () => { await naLinha(L); await calmo(); await abre('openBaixa', L); await resp('#bResp'); await motivo(); const L2 = await A.f.evaluate(() => { const s = document.querySelector('#bNx'); s.value = [...s.options].map(o => o.value).filter(Boolean)[0] || ''; s.dispatchEvent(new Event('change')); return s.value; }); if (!L2) return { ok: false, txt: 'sem candidato' }; if (await A.f.$('#lnCo')) await A.f.evaluate(() => { document.querySelector('#lnCo').value = 'teste'; }); await bloqueia(B, L2); await A.f.evaluate(() => fsRefresh()); await A.clica('#bSave'); await A.f.waitForFunction(() => __av.length > 0); await A.f.evaluate(() => closeModal()); await calmo(); const d = await ler(), b2 = d.lps.find(l => l.lp === L2); return { ok: b2.manualBlock && !b2.inUse && ev(d, e => e.type === 'baixa') === 1, txt: `consumo ${ev(d, e => e.type === 'baixa') === 1 ? 'fica' : 'perdido'}; próximo ${b2.manualBlock ? 'bloqueado' : 'SOLTO'}${b2.inUse ? ' e NA LINHA' : ''}` }; });
    await extra('Remix do lote inteiro', async () => { await abre('openObs', L); await resp('#oR'); if (!await A.f.$('#oRxLot')) return { ok: true, txt: 'lote com um barril só' }; await A.clica('#oRx'); await A.clica('#oRxLot'); const irmao = await A.f.evaluate(lp => { const l = S.lps.get(lp); return [...S.lps.values()].find(x => x.batch === l.batch && x.material === l.material && x.lp !== lp).lp; }, L); await bloqueia(B, irmao); await A.f.evaluate(() => fsRefresh()); await A.clica('#oSave'); await A.f.waitForFunction(() => __av.length > 0); await calmo(); const d = await ler(), i = d.lps.find(l => l.lp === irmao); return { ok: !!i.manualBlock && i.remix === true, txt: 'irmão do lote ' + (i.manualBlock ? 'continua bloqueado' : 'SOLTO') }; });
    for (const [nome, fn, campo, botao] of [['Regularizar baixa', 'openRegularize', '#rgR', '#rgGo'], ['Registrar destino', 'openResolve', '#sR', '#sSave']]) await extra(nome + ' nos dois lados', async () => {
      await grava(A, (ch, lp) => { const l = S.lps.get(lp); ch.lps.del.push(lp); ch.closed.set.push({ ...l, closedAt: nowDT(), lastQtyKg: l.qtyKg, closeReason: 'Não localizado na última atualização' }); ch.events.push({ id: 'evSai', type: 'saida', at: nowDT(), lp }); }, L); await calmo();
      for (const x of [A, B]) { await x.f.evaluate(([fn, lp]) => (0, eval)(fn)(fn === 'openRegularize' ? [lp] : lp), [fn, L]); await x.f.fill(campo, 'Pessoa ' + x.nome); }
      if (botao === '#sSave') await B.f.selectOption('#sM', 'Descartado');
      await B.clica(botao); await B.f.waitForFunction(() => __av.length > 0); await A.f.evaluate(() => fsRefresh()); await A.clica(botao); await A.f.waitForFunction(() => __av.length > 0); await calmo(); const d = await ler(), n = ev(d, e => ['baixa', 'resolucao'].includes(e.type)); return { ok: n === 1, txt: n + ' registro(s) na base' }; });
    // rodada de auditoria e zonas (Configuração): as duas estações com a tela aberta
    const rodada = linha => async () => {
      await A.f.evaluate(async ([lp, linha]) => { const k = locKey(S.lps.get(lp).location); const ch = newCh(); ch.config = { locs: { [k]: { t: linha ? '1' : 'out' } } }; await backend.commit(ch); closeModal(); render(); }, [L, linha]); await calmo();
      await A.f.evaluate(([lp, linha]) => { const k = locKey(S.lps.get(lp).location); __av.length = 0; ui.round = { id: 'rd-teste', mode: 'real', place: k, isLine: isLineLoc(k), scope: k, resp: 'Pessoa A', at: nowDT(), lps: [lp], items: { [lp]: { st: 'ok', head: linha ? 1 : 0 } }, extras: [] }; ui.tab = 'aud'; render(); }, [L, linha]);
      await bloqueia(B, L); await A.f.evaluate(() => fsRefresh()); await A.clica('[data-act="roundSave"]'); await A.clica('#rsGo'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); const av = await A.f.evaluate(() => __av.join(' | ')); await calmo(); const d = await ler(), b = bar(d);
      return { ok: !!b.manualBlock && b.blockReasonType === 'Problema de qualidade' && ev(d, e => e.type === 'audit') === 1 && d.events.some(e => e.id === 'rd-teste') && (linha ? /Pessoa B/.test(av) : true), txt: `bloqueio ${b.manualBlock ? 'continua' : 'SUMIU'}; auditoria ${ev(d, e => e.type === 'audit')}; na linha ${!!b.inUse}; aviso: ${av}` };
    };
    await extra('Rodada de auditoria', rodada(false)); await extra('Rodada na linha, barril no cabeçote', rodada(true));
    await extra('Zonas: locais diferentes', async () => {
      for (const x of [A, B]) await x.f.evaluate(() => openConfig('zonas')); const ks = await A.f.evaluate(() => [...document.querySelectorAll('[data-loct]')].map(s => s.dataset.loct)); const [k1, k2] = ks;
      await B.f.selectOption(`[data-loct="${k1}"]`, 'out'); await A.f.selectOption(`[data-loct="${k2}"]`, 'alert'); await B.clica('#locSave'); await B.f.waitForFunction(() => __av.length > 0 && !FS.busy); await A.f.evaluate(() => fsRefresh()); await A.clica('#locSave'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); await A.f.evaluate(() => closeModal()); await B.f.evaluate(() => closeModal()); await calmo();
      const c = (await ler()).config.locs || {}; return { ok: c[k1]?.t === 'out' && c[k2]?.t === 'alert', txt: JSON.stringify([c[k1], c[k2]]) };
    });
    await extra('Zonas: o mesmo local', async () => {
      for (const x of [A, B]) await x.f.evaluate(() => openConfig('zonas')); const k = await A.f.evaluate(() => document.querySelector('[data-loct]').dataset.loct);
      await B.f.selectOption(`[data-loct="${k}"]`, 'out'); await A.f.selectOption(`[data-loct="${k}"]`, 'alert'); await B.clica('#locSave'); await B.f.waitForFunction(() => __av.length > 0 && !FS.busy); await A.f.evaluate(() => fsRefresh()); await A.clica('#locSave'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); const av = await A.f.evaluate(() => __av.join(' | ')); await A.f.evaluate(() => closeModal()); await B.f.evaluate(() => closeModal()); await calmo();
      const c = (await ler()).config.locs || {}; return { ok: c[k]?.t === 'out' && /outra estação|outra pessoa|conferi/i.test(av), txt: JSON.stringify(c[k]) + '; aviso: ' + av };
    });
    await extra('Zonas: zona de um, tipo do outro', async () => {
      for (const x of [A, B]) await x.f.evaluate(() => openConfig('zonas')); const [k1, k2] = await A.f.evaluate(() => [...document.querySelectorAll('[data-locz]')].map(s => s.dataset.locz));
      await B.f.fill(`[data-locz="${k1}"]`, '999 - ZONA B'); await B.clica('#locSave'); await B.f.waitForFunction(() => __av.length > 0 && !FS.busy); await A.f.evaluate(() => fsRefresh()); await A.f.selectOption(`[data-loct="${k2}"]`, 'alert'); await A.clica('#locSave'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); const av = await A.f.evaluate(() => __av.join(' | ')); await A.f.evaluate(() => closeModal()); await B.f.evaluate(() => closeModal()); await calmo();
      const c = (await ler()).config; return { ok: (c.locZone || {})[k1]?.z === '999 - ZONA B' && (c.locs || {})[k2]?.t === 'alert' && av === 'Locais salvos.', txt: JSON.stringify([(c.locZone || {})[k1], (c.locs || {})[k2]]) + '; aviso: ' + av };
    });
    await extra('Configuração geral: salvar de novo depois do choque', async () => {
      for (const x of [A, B]) await x.f.evaluate(() => openConfig('geral')); const av = []; await B.f.fill('#cC', '41'); await A.f.fill('#cC', '42'); await B.clica('#cfgSave'); await B.f.waitForFunction(() => __av.length > 0 && !FS.busy); await A.f.evaluate(() => fsRefresh());
      for (const n of [1, 2]) { await A.clica('#cfgSave'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); av.push(await A.f.evaluate(() => __av.splice(0).join(' | '))); } await A.f.evaluate(() => closeModal()); await B.f.evaluate(() => closeModal()); await calmo();
      const c = (await ler()).config; return { ok: c.critDays === 41 && av.every(t => /outra estação/.test(t) && !/salva/.test(t)), txt: c.critDays + '; avisos: ' + av.join(' // ') };
    });
    for (const [nome, d1, d2] of [['Plano: dias diferentes', '2026-11-16', '2026-11-17'], ['Plano: o mesmo dia, um em tubos', '2026-11-16', '2026-11-16']]) await extra(nome, async () => {
      await B.f.evaluate(d => openDayOrders(d), d1); await A.f.evaluate(d => openDayOrders(d), d2); await B.f.evaluate(() => document.querySelector('[data-dou="tubos"]').click()); await B.f.fill('#doRows [data-of="t"]', '5000'); await B.clica('#doSave'); await B.f.waitForFunction(() => !document.querySelector('#ov') && !FS.busy && !FS.pending.length); await A.f.evaluate(() => fsRefresh());
      await A.f.evaluate(() => document.querySelector('[data-dou="barris"]').click()); await A.f.fill('#doRows [data-of="n"]', '3'); await A.clica('#doSave'); await A.f.waitForFunction(() => !document.querySelector('#ov') && !FS.busy && !FS.pending.length); const av = await A.f.evaluate(() => __av.join(' | ')); await calmo(); const p = (await ler()).plan;
      return { ok: p[d1].unit === 'tubos' && +p[d1].orders[0].t === 5000 && (d1 === d2 ? /outra estação/.test(av) : p[d2].orders[0].n === 3 && !av), txt: JSON.stringify([p[d1], p[d2]]) + '; aviso: ' + av };
    });
    await extra('Justificar movimentação nos dois lados', async () => {
      await grava(A, (ch, lp) => ch.events.push({ id: 'evZ', type: 'zona', kind: 'retorno', at: nowDT(), lp, batch: '1', from: 'A1', to: 'A2', text: 'Retorno' }), L); await calmo();
      for (const x of [A, B]) { await x.f.evaluate(() => openZoneResolve('evZ')); await x.f.fill('#zrT', 'motivo ' + x.nome); await x.f.fill('#zrR', 'Pessoa ' + x.nome); }
      await B.clica('#zrGo'); await B.f.waitForFunction(() => __av.length > 0); await A.f.evaluate(() => fsRefresh()); await A.clica('#zrGo'); await A.f.waitForFunction(() => __av.length > 0 && !FS.busy); const av = await A.f.evaluate(() => __av.join(' | ') + ' ' + ((document.querySelector('#jChoque') || {}).innerText || '')); await A.f.evaluate(() => closeModal()); await calmo();
      const e = (await ler()).events.filter(e => e.id === 'evZ'); return { ok: e.length === 1 && e[0].resolvedBy === 'Pessoa B' && e[0].resolution === 'motivo B' && !/^Justificativa registrada/.test(av), txt: `${e.length} registro, por ${e[0].resolvedBy}: ${e[0].resolution}; aviso: ${av}` };
    });
    if (process.env.LISTA) console.log(linhas.join('\n'));
    assert.deepEqual([...A.erros, ...B.erros], []); assert.deepEqual(falhas, [], falhas.length + ' janela(s) com falha:\n' + falhas.join('\n'));
    console.log('ok Gel: ' + linhas.length + ' janelas com duas estações; bloqueio nunca some, retirada e entrada na linha avisam na janela');
  });
})().catch(e => { console.error(e.message ? e.message.slice(0, 6000) : e); process.exit(1); });
