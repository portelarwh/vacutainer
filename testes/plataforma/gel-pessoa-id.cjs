// GEL-PES: a Gestão de Gel guarda o ID do cadastro ao lado do nome de quem registrou. Só campo novo: nada do passado muda, nome repetido ou fora do
// cadastro fica sem ID e a tela diz, quem mostra usa o nome atual e nenhum número muda. Uma estação, pasta que falha e duas estações. Dados fictícios.
const assert = require('assert/strict');
const PESSOAS = [{ codigo: '7001', nome: 'Ana Teste', ativo: true }, { codigo: '7002', nome: 'Beto Teste', ativo: true }, { codigo: '7003', nome: 'Caio Teste', ativo: true }, { codigo: '7004', nome: 'Caio Teste', ativo: true }];
const ajudas = PESSOAS => {
const real = vacCad; let L = []; vacCad = Object.assign(() => { const c = real() || {}; return { ...c, usuarios: (c.usuarios || []).filter(u => !/^700/.test(u.codigo)).concat(L) }; }, real); window.__cad = x => { L = x; memoClear(); };   // a casca relê o cadastro: as pessoas do teste entram por cima
  window.__cad(PESSOAS); window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
  window.__ate = async (f, m) => { for (let i = 0; i < 300; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 30)); } throw new Error('não aconteceu: ' + m + ' · ' + __av.slice(-3).join(' | ')); };
  window.__poe = (s, v) => { const e = document.querySelector(s); if (!e) throw new Error('sem o campo ' + s); if (e.type === 'checkbox') e.checked = v; else e.value = v; for (const k of ['input', 'change']) e.dispatchEvent(new Event(k, { bubbles: true })); };
  /* abre, preenche e salva pela própria janela; espera a janela fechar e a gravação acabar */
  window.__salva = async (campos, botao) => { for (const [s, v] of campos) __poe(s, v); const n = __av.length; document.querySelector(botao).click(); await __ate(() => __av.length > n && !FS.busy, 'salvar ' + botao); };
  window.__ult = (lp, tipo) => S.events.filter(e => e.lp === lp && e.type === tipo).at(-1);
};
const par = (o, k = 'resp') => o && [o[k], o[k + 'Id']];
(async () => {
  await require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
    await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy); await f.evaluate(ajudas, PESSOAS);
    const lps = await f.evaluate(() => D.act.filter(l => !l.manualBlock && !l.blockObs && !l.inUse && !l.pendingBaixa && l.qtyKg > 30).map(l => l.lp).slice(0, 8)); assert.ok(lps.length >= 6, 'barris livres: ' + lps.length); const [a, b, c, d, g, h] = lps;
    const ler = () => p.evaluate(async () => JSON.parse(await (await (await fixtureDir.getFileHandle('fifo-base.json')).getFile()).text()));
    const obs = (lp, quem, txt) => f.evaluate(async ([lp, quem, txt]) => { openObs(lp); await __salva([['#oT', txt], ['#oR', quem]], '#oSave'); return __ult(lp, 'obs'); }, [lp, quem, txt]);
    const antes = await ler(), schema = antes.schemaVersion;

    // 1. nome único liga ao ID (sem ligar para maiúscula e acento); código digitado vira o nome; nome repetido e fora do cadastro ficam sem ID
    assert.deepEqual(par(await obs(a, 'Ana Teste', 'um')), ['Ana Teste', '7001'], 'o evento guarda o ID ao lado do nome');
    assert.deepEqual(par(await obs(a, '  ána  teste', 'dois')), ['Ana Teste', '7001']); assert.deepEqual(par(await obs(a, '7004', 'tres')), ['Caio Teste', '7004'], 'o código resolve o nome repetido');
    assert.deepEqual(par(await obs(a, 'Caio Teste', 'quatro')), ['Caio Teste', ''], 'nome de duas pessoas fica sem ID'); assert.deepEqual(par(await obs(a, 'Zeca de Fora', 'cinco')), ['Zeca de Fora', ''], 'fora do cadastro fica sem ID');
    await obs(a, '7001', 'seis'); assert.equal(await f.evaluate(() => lastResp()), 'Ana Teste', 'o campo lembra o nome, não o código');
    let t = await f.evaluate(lp => { openObs(lp); const x = document.querySelector('.obslist').innerText; closeModal(); return x; }, a); assert.equal((t.match(/sem ID do cadastro/g) || []).length, 2, 'só os dois sem ID têm o selo: ' + t);

    // 2. editar e excluir: quem mexeu tem o próprio ID; o autor fica
    let r = await f.evaluate(async lp => { const e = S.events.find(x => x.lp === lp && x.text === 'um'); openObsEdit(e.id); await __salva([['#eT', 'um editado'], ['#eR', 'Beto Teste']], '#eSave'); const u = structuredClone(S.events.find(x => x.id === e.id)); openObsEdit(e.id); await __salva([['#eT', 'um de novo'], ['#eR', 'Zeca de Fora']], '#eSave'); return [u, S.events.find(x => x.id === e.id)]; }, a);
    assert.deepEqual([par(r[0]), par(r[0], 'editedBy'), par(r[0].history[0], 'by')], [['Ana Teste', '7001'], ['Beto Teste', '7002'], ['Ana Teste', '7001']]);
    assert.deepEqual([par(r[1]), par(r[1], 'editedBy'), par(r[1].history[1], 'by')], [['Ana Teste', '7001'], ['Zeca de Fora', ''], ['Beto Teste', '7002']], 'trocar o nome por um de fora limpa o ID');

    // 3. o passado não é preenchido: registro sem ID continua sem ID ao ser editado, no autor e no histórico
    r = await f.evaluate(async lp => { const ch = newCh(), id = uid(); ch.events.push({ id, type: 'obs', at: '2026-11-01T08:00', lp, resp: 'Ana Teste', text: 'antiga', blocking: false }); const v = pesCarimba; pesCarimba = () => {}; try { await backend.commit(ch); } finally { pesCarimba = v; }
      openObsEdit(id); await __salva([['#eT', 'antiga editada'], ['#eR', 'Beto Teste']], '#eSave'); return S.events.find(x => x.id === id); }, b);
    assert.ok(!('respId' in r) && !('byId' in r.history[0]), 'o autor antigo não ganha ID pelo nome'); assert.equal(r.editedById, '7002');

    // 4. retirada parcial, segunda parcial, edição da baixa e desfazer: IDs certos e o saldo é o mesmo de sempre
    r = await f.evaluate(async lp => { const foto = () => structuredClone({ b: S.lps.get(lp).pendingBaixa, p: S.lps.get(lp).partialOut }), bx = async (q, kg) => { render(); openBaixa(lp); const C = [['#bKg', kg], ['#bResp', q]]; document.querySelector('input[name=bTot][value="0"]').click(); if (document.querySelector('#bReason')) { __poe('#bReason', 'Outro'); __poe('#bDevC', 'teste'); } await __salva(C, '#bSave'); return foto(); };
      const um = await bx('Ana Teste', '5'), dois = await bx('Beto Teste', '3'), id = dois.b.eventId; openEditBaixa(id); await __salva([['#ebKg', '4'], ['#ebR', 'Ana Teste'], ['#ebW', 'digitei errado']], '#ebGo'); closeModal(); const ed = structuredClone(S.events.find(e => e.id === id)), tres = foto();
      openCancel(lp); await __salva([['#cR', 'Zeca de Fora'], ['#cT', 'engano']], '#cSave'); const l = S.lps.get(lp); return { um, dois, ed, tres, ev: S.events.find(e => e.id === id), canc: __ult(lp, 'cancel'), fim: [l.partialOut, l.pendingBaixa] }; }, c);
    assert.deepEqual([par(r.um.b), r.um.p, par(r.dois.b), r.dois.p, par(r.tres.b), r.tres.p], [['Ana Teste', '7001'], 5, ['Beto Teste', '7002'], 8, ['Beto Teste', '7002'], 9]);
    assert.deepEqual([par(r.ed), par(r.ed, 'editedBy'), par(r.ed.history[0], 'by')], [['Beto Teste', '7002'], ['Ana Teste', '7001'], ['Ana Teste', '7001']]); assert.deepEqual([par(r.ev, 'deletedBy'), par(r.canc), r.fim[0], par(r.fim[1]), r.fim[1].eventId], [['Zeca de Fora', ''], ['Zeca de Fora', ''], 5, ['Ana Teste', '7001'], r.um.b.eventId]);   // GEL-DESFAZ-PARCIAIS: a retirada de 5 kg da Ana continua descontada

    // 5. auditoria, linha, bloqueio e liberação
    r = await f.evaluate(async ([d, g]) => { openAudit(d); await __salva([['#auP', 'Beto Teste']], '#auGo'); const aud = structuredClone([S.lps.get(d).audit, __ult(d, 'audit')]); openBlock(g); await __salva([['#kR', 'Ana Teste']], '#kSave'); const bl = __ult(g, 'bloqueio'); quickRelease(g); await __salva([['#rR', 'Beto Teste']], '#rSave'); return { aud, bl, li: __ult(g, 'liberacao'), livre: !S.lps.get(g).manualBlock }; }, [d, g]);
    assert.deepEqual([par(r.aud[0], 'by'), par(r.aud[1]), par(r.bl), par(r.li), r.livre], [['Beto Teste', '7002'], ['Beto Teste', '7002'], ['Ana Teste', '7001'], ['Beto Teste', '7002'], true]);

    // 6. troca de nome no cadastro: telas, histórico e planilha mostram o nome atual; sem ID fica o nome guardado
    r = await f.evaluate(async ([a, d, PESSOAS]) => { __cad(PESSOAS.map(p => p.codigo === '7002' ? { ...p, nome: 'Roberto Novo' } : p)); const o = {}, of = offerFile; offerFile = (n, x) => { o.csv = x; }; exportHist(); offerFile = of; ui.tab = 'hist'; ui.histDays = 'all'; render(); o.hist = document.querySelector('#panel').innerText; openDetail(d); o.ficha = document.querySelector('#ov').innerText; closeModal(); openObs(a); o.obs = document.querySelector('.obslist').innerHTML; closeModal(); o.guardado = S.lps.get(d).audit.by; __cad(PESSOAS); return o; }, [a, d, PESSOAS]);
    for (const k of ['csv', 'hist', 'ficha']) { assert.match(r[k], /Roberto Novo/, k + ' com o nome atual'); assert.doesNotMatch(r[k], /Beto Teste/, k + ' sem o nome antigo'); } assert.equal(r.guardado, 'Beto Teste', 'mostrar não regrava'); assert.match(r.csv, /Zeca de Fora/);

    // 7. registro de produção e exclusão dele
    r = await f.evaluate(async () => { const ch = newCh(); ch.prodlog = [{ date: '2026-11-02', turns: {}, orders: [], sT: '', sB: '', sP: '', resp: '7003', obs: '', savedAt: nowDT() }]; await backend.commit(ch); const um = structuredClone(S.prodlog['2026-11-02']), v = newCh(); v.prodlog = [{ ...um, respId: undefined, obs: 'x' }]; await backend.commit(v); return [um, S.prodlog['2026-11-02']]; });
    assert.deepEqual([par(r[0]), par(r[1]), r[1].obs], [['Caio Teste', '7003'], ['Caio Teste', '7003'], 'x'], 'quem não trocou o responsável mantém o ID guardado');

    // 8. pasta fora: a fila guarda o ID de quem registrou e ele chega à base
    r = await f.evaluate(async lp => { const w = fsWriteBase; fsWriteBase = async () => { throw new Error('pasta fora'); }; openObs(lp); await __salva([['#oT', 'na fila'], ['#oR', '7003']], '#oSave'); const fila = FS.pending.flatMap(c => c.events).find(e => e.text === 'na fila'); fsWriteBase = w; __cad([]); await fsFlush(); await __ate(() => !FS.busy && !FS.pending.length, 'fila gravada'); return fila; }, h); await f.evaluate(L => __cad(L), PESSOAS);
    let base = await ler(); assert.deepEqual([par(r), par(base.events.find(e => e.text === 'na fila'))], [['Caio Teste', '7003'], ['Caio Teste', '7003']]);

    // 9. restauração de backup: os registros do arquivo entram como estão, sem ID inventado; os que têm ID ficam
    r = await f.evaluate(async lp => { const d = JSON.parse(JSON.stringify(snapshotData())); d.events.push({ id: 'ev-antigo', type: 'obs', at: '2026-10-01T08:00', lp, resp: 'Ana Teste', text: 'do backup' }, { id: 'ev-novo', type: 'obs', at: '2026-10-01T08:01', lp, resp: 'Beto Teste', respId: '7002', text: 'do backup com ID' }); await restoreData(d, []); await __ate(() => !FS.busy, 'restaurar'); return ['ev-antigo', 'ev-novo'].map(i => S.events.find(e => e.id === i)); }, a);
    assert.ok(!('respId' in r[0]) && r[1].respId === '7002');

    // 10. o que já estava na base não mudou; esquema igual
    base = await ler(); assert.equal(base.schemaVersion, schema); const E = new Map(base.events.map(e => [e.id, e])); for (const e of antes.events) assert.deepEqual(E.get(e.id), e, 'evento antigo intacto: ' + e.id);
    const X = Object.fromEntries(base.lps.map(l => [l.lp, l])); for (const l of antes.lps) if (!lps.includes(l.lp)) assert.deepEqual(X[l.lp], l, 'barril não tocado intacto: ' + l.lp);

    // 11. finalizados por pessoa: conta pelo ID; quem não tem ID fica à parte
    r = await f.evaluate(() => { const L = (x, i) => ({ l: { lp: 'x' + i, lastQtyKg: 10 }, st: 'conf', kg: 10, mov: 'Consumido', resp: x[0], respK: x[1] ? 'id:' + x[1] : x[0] }); return finStats([['Caio Teste', '7003'], ['Caio Teste', '7003'], ['Caio Teste', '7004'], ['Caio Teste', '']].map(L)).byResp.map(([k, v]) => [k, v.n]); });
    assert.deepEqual(r, [['Caio Teste (7003)', 2], ['Caio Teste (7004)', 1], ['Caio Teste (sem ID do cadastro)', 1]]);

    // 12. o campo Responsável oferece as pessoas do cadastro
    r = await f.evaluate(async lp => { openObs(lp); document.querySelector('#oR').focus(); const i = document.querySelector('#oR'), n = [...(i.list ? i.list.options : [])].map(o => o.value); closeModal(); return n; }, a); assert.ok(r.includes('7003') && r.includes('7004'), 'lista: ' + r.slice(0, 5));
    // 13. nome que passou a ser de outra pessoa (7001 vira Ana Souza, 7009 é a nova Ana Teste): vale o cadastro de agora; a cópia do registro não perde o ID
    const cad2 = PESSOAS.map(p => p.codigo === '7001' ? { ...p, nome: 'Ana Souza' } : p).concat({ codigo: '7009', nome: 'Ana Teste', ativo: true }), dia = '2025-10-06';
    await f.evaluate(() => { window.__dia = async (d, C) => { ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); if (!ui.rgDraft.orders.some(o => o.t > 0)) { ui.rgDraft.orders = [{ cat: (S.catalogs[0] || {}).id || '', t: 100000 }]; render(); } const viu = document.querySelector('[data-rg=resp]').value; for (const [k, v] of C) __poe('[data-rg=' + k + ']', v); const n = S.events.length; for (let i = 0; i < 3 && S.events.length === n; i++) { await rgSave(); await __ate(() => !FS.busy, 'registro'); } if (S.events.length === n) throw new Error('não salvou o dia: ' + __av.slice(-2)); const r = S.prodlog[d], e = S.events.filter(e => e.type === 'producao').at(-1); return { viu, reg: [r.resp, r.respId], ev: [e.resp, e.respId] }; };
      /* o quadro continua (_vacDono): aqui se confere a guarda de dentro do módulo; a casca refaz o quadro quando entra outra pessoa (teste troca-pessoa) */
      window.__sessao = (i, n) => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = i; localStorage.setItem('vac.userId', i); localStorage.setItem('vac.user', n); localStorage.setItem('vac.sessao', JSON.stringify({ id: i, nome: n, em: (window.__em = (window.__em || Date.now()) + 1), ate: Date.now() + 36e5 })); }; window.__orig = [localStorage.getItem('vac.userId'), localStorage.getItem('vac.user')]; });
    const D = (C, d = dia) => f.evaluate(([d, C]) => __dia(d, C), [d, C]), dois = (r, id, m) => { assert.equal(r.reg[1], id, m); assert.deepEqual(r.ev, r.reg, m + ': registro e evento com a mesma pessoa'); };
    dois(await D([['resp', 'Ana Teste']]), '7001', 'dia gravado'); await D([['resp', '7001']], '2025-10-09'); await f.evaluate(L => __cad(L), cad2);
    r = await D([['obs', 'só a observação']], '2025-10-09'); assert.equal(r.viu, 'Ana Souza'); dois(r, '7001', 'sem mexer na pessoa o ID fica'); r = await D([['resp', 'Ana Teste']]); dois(r, '7009', 'o nome digitado é o da pessoa de hoje');
    r = await f.evaluate(async ([c, PESSOAS, cad2]) => { __cad(PESSOAS); render(); openBaixa(c); document.querySelector('input[name=bTot][value="0"]').click(); if (document.querySelector('#bReason')) { __poe('#bReason', 'Outro'); __poe('#bDevC', 'teste'); } await __salva([['#bKg', '5'], ['#bResp', 'Ana Teste']], '#bSave'); __cad(cad2);
      const id = S.lps.get(c).pendingBaixa.eventId; openEditBaixa(id); await __salva([['#ebKg', '4'], ['#ebR', 'Beto Teste'], ['#ebW', 'digitei errado']], '#ebGo'); closeModal(); const e = S.events.find(e => e.id === id), b = S.lps.get(c).pendingBaixa; return [[e.resp, e.respId], [b.resp, b.respId], pQ(b)]; }, [c, PESSOAS, cad2]);
    assert.deepEqual(r, [['Ana Teste', '7001'], ['Ana Teste', '7001'], 'Ana Souza'], 'a cópia depois da troca de nome não perde o ID'); await f.evaluate(L => __cad(L), PESSOAS);

    // 14. pessoa de nome repetido: editar só a observação mantém o ID no registro e no evento
    dois(await D([['resp', '7004']]), '7004', 'código'); dois(await D([['obs', 'outra']]), '7004', 'só a observação'); dois(await D([['resp', 'Zeca de Fora']]), '', 'fora do cadastro');
    r = await f.evaluate(async d => { const v = pesCarimba, ch = newCh(); ch.prodlog = [{ ...S.prodlog[d], resp: 'Ana Teste', respId: undefined }]; delete ch.prodlog[0].respId; pesCarimba = () => {}; try { await backend.commit(ch); } finally { pesCarimba = v; } return __dia(d, [['obs', 'dia antigo']]); }, dia); assert.deepEqual([r.reg, r.ev], [['Ana Teste', undefined], ['Ana Teste', '']], 'dia antigo não é ligado pelo nome, nem no evento');

    // 15. nome repetido, sessão identificada: campo como veio usa o ID da sessão; mexeu no nome, regra normal
    r = await f.evaluate(async ([a, d, d2]) => { __sessao('7003', 'Caio Teste'); const o = async (C) => { openObs(a); const t = 's' + S.events.length; await __salva([['#oT', t], ...C], '#oSave'); closeModal(); return S.events.find(e => e.text === t).respId; }, x = {};
      x.igual = await o([]); x.mexeu = await o([['#oR', 'Caio Test'], ['#oR', 'Caio Teste']]); x.codigo = await o([['#oR', '7004']]); __sessao('7003', 'Caio Teste'); x.dia = await __dia(d2, [['obs', 'novo']]); x.diaMexeu = await __dia(d2 = '2025-10-08', [['resp', 'Caio Tes'], ['resp', 'Caio Teste']]);
      __sessao('7003', 'Caio Teste'); openObs(a); __sessao('7004', 'Caio Teste'); await __salva([['#oT', 'trocou a sessão']], '#oSave'); closeModal(); x.aberta = S.events.find(e => e.text === 'trocou a sessão').respId; __sessao(...__orig); return x; }, [a, dia, '2025-10-07']);
    assert.deepEqual([r.igual, r.mexeu, r.codigo, r.aberta], ['7003', '', '7004', '7003'], 'sessão'); dois(r.dia, '7003', 'dia novo com a sessão'); dois(r.diaMexeu, '', 'dia novo com o nome mexido');

    // 16. rodada de auditoria: o ID da sessão vale até concluir, em outra hora
    r = await f.evaluate(async () => { __sessao('7003', 'Caio Teste'); const vai = async mexe => { openRoundNew(); const o = [...document.querySelectorAll('#rnL option')].find(o => o.value && !isLineLoc(o.value) && D.act.some(x => locKey(x.location) === o.value)); __poe('#rnL', o.value); if (mexe) __poe('#rnR', 'Caio Teste'); document.querySelector('#rnGo').click(); const R = ui.round; R.lps.forEach(x => R.items[x] = { st: 'ok' }); await roundSave({}); await __ate(() => !FS.busy, 'rodada'); const e = S.events.find(e => e.id === R.id), t = S.events.filter(e => e.roundId === R.id && e.type === 'audit').map(e => e.respId); return [e && e.respId, [...new Set(t)]]; }; const x = [await vai(false), await vai(true)]; __sessao(...__orig); return x; });
    assert.deepEqual(r, [['7003', ['7003']], ['', ['']]], 'rodada');
    assert.deepEqual(erros, []);
  }, { pessoas: PESSOAS.map(u => [u.codigo, u.nome]) });
  // 17. o SEGUNDO registro, com o campo já preenchido e sem mexer, sai com a pessoa que o campo mostra: nunca o nome de uma com o ID de outra
  await require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
    const prep = async (f, L) => { await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy); await f.evaluate(ajudas, L); await f.evaluate(() => {
      window.__sessao = (i, n) => { for (const q of parent.document.querySelectorAll('iframe')) q._vacDono = i; localStorage.setItem('vac.userId', i); localStorage.setItem('vac.user', n); localStorage.setItem('vac.sessao', JSON.stringify({ id: i, nome: n, em: performance.now(), ate: Date.now() + 36e5 })); };
      const lp = D.act.find(l => l._elig && !l.inUse && l.qtyKg > 60).lp; let k = 0;
      window.__obs = async q => { openObs(lp); const viu = document.querySelector('#oR').value, t = 'n' + (++k) + performance.now(); await __salva([['#oT', t], ...(q == null ? [] : [['#oR', q]])], '#oSave'); closeModal(); const e = S.events.find(e => e.text === t); return [viu, e.resp, e.respId]; };
      window.__aud = async q => { openAudit(lp); const viu = document.querySelector('#auP').value; await __salva(q == null ? [] : [['#auP', q]], '#auGo'); closeModal(); const e = S.events.filter(e => e.type === 'audit').at(-1), a = S.lps.get(lp).audit; if (a.byId !== e.respId || a.by !== e.resp) throw new Error('auditoria e evento diferentes'); return [viu, e.resp, e.respId]; };
      const dias = ['2025-10-06', '2025-10-07', '2025-10-08', '2025-10-09', '2025-10-10', '2025-10-13', '2025-10-14', '2025-10-15', '2025-10-16', '2025-10-17'].filter(d => !S.prodlog[d]);
      window.__reg = async q => { const d = dias.shift(); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); ui.rgDraft.orders = [{ cat: (S.catalogs[0] || {}).id || '', t: 100000 }]; render(); const viu = document.querySelector('[data-rg=resp]').value; if (q != null) __poe('[data-rg=resp]', q); const n = S.events.length; for (let i = 0; i < 3 && S.events.length === n; i++) { await rgSave(); await __ate(() => !FS.busy, 'dia'); } const r = S.prodlog[d], e = S.events.filter(e => e.type === 'producao').at(-1); if (r.respId !== e.respId) throw new Error('registro e evento diferentes'); return [viu, r.resp, r.respId]; }; }); };
    await prep(f, PESSOAS); const N9 = 'Pessoa Fictícia de Verificação', falhas = [];
    const casos = [['9099', N9, 'Zeca de Fora', 'Zeca de Fora', ''], ['9099', N9, 'Ana Teste', 'Ana Teste', '7001'], ['7003', 'Caio Teste', '7004', 'Caio Teste', '7004']];
    for (const onde of ['__obs', '__aud', '__reg']) for (const [i, n, q, nome, id] of casos) { const r = await f.evaluate(async ([o, i, n, q]) => { __sessao(i, n); return [await window[o](null), await window[o](q), await window[o](null)]; }, [onde, i, n, q]);
      try { assert.deepEqual(r, [[n, n, i], [n, nome, id], [nome, nome, id]]); } catch { falhas.push([onde, q, JSON.stringify(r)]); } }
    const caso = async (nome, fn, esp) => { const r = await fn(); try { assert.deepEqual(r, esp); } catch { falhas.push([nome, JSON.stringify(r)]); } };
    await caso('sessão trocada entre os dois', () => f.evaluate(async () => { __sessao('7003', 'Caio Teste'); await __obs('7004'); __sessao('7002', 'Beto Teste'); const a = await __obs(null); __sessao('7003', 'Caio Teste'); await __obs('7004'); __sessao('7003', 'Caio Teste'); return [a, await __obs(null)]; }), [['Beto Teste', 'Beto Teste', '7002'], ['Caio Teste', 'Caio Teste', '7003']]);
    await caso('nome da sessão gravado por fora, sem ID', () => f.evaluate(async n => { __sessao('9099', n); localStorage.setItem('vac.user', 'Zeca de Fora'); return __obs(null); }, N9), [N9, N9, '9099']);
    await caso('renomeada entre os dois', () => f.evaluate(async ([P, n]) => { __sessao('9099', n); await __obs('Ana Teste'); __cad(P.map(p => p.codigo === '7001' ? { ...p, nome: 'Ana Souza' } : p).concat({ codigo: '7009', nome: 'Ana Teste', ativo: true })); const r = [await __obs(null), await __obs(null)]; __cad(P); return r; }, [PESSOAS, N9]), [['Ana Souza', 'Ana Souza', '7001'], ['Ana Souza', 'Ana Souza', '7001']]);
    /* digitação e escolha de um código da lista de sugestões, com evento input real (o navegador sem tela não abre a lista: o valor da opção entra por insertText) */
    for (const [como, tx, lista] of [['digitado', '7004', 0], ['escolhido na lista', 'Caio', 2]]) await caso(como, async () => { await f.evaluate(n => { __sessao('9099', n); openObs(D.act.find(l => l._elig && !l.inUse && l.qtyKg > 60).lp); }, N9); await f.locator('#oT').fill('pelo teclado ' + como); await p.waitForTimeout(150); await f.locator('#oR').focus(); await p.keyboard.press('Control+A'); await p.keyboard.type(tx); if (lista) assert.ok(await f.evaluate(() => { const o = document.querySelector('#oR'); if (![...o.list.options].some(x => x.value === '7004')) return false; o.select(); return document.execCommand('insertText', false, '7004'); })); await f.evaluate(() => document.querySelector('#oSave').click()); await f.waitForFunction(t => S.events.some(e => e.text === t) && !FS.busy, 'pelo teclado ' + como); return f.evaluate(async t => { closeModal(); const e = S.events.find(e => e.text === t); return [[e.resp, e.respId], await __obs(null)]; }, 'pelo teclado ' + como); }, [['Caio Teste', '7004'], ['Caio Teste', 'Caio Teste', '7004']]);
    /* GEL-PES-VAZIO: dia antigo sem código, salvo sem mexer no Responsável: continua sem código e não vira a pessoa dos próximos. Digitado, vira; ID igual ao de antes */
    for (const [nome, guarda] of [['sem o campo', {}], ['com código vazio', { respId: '' }]]) await caso('dia antigo ' + nome, () => f.evaluate(async ([n, guarda]) => { __sessao('9099', n); const dia = '2025-09-' + (guarda.respId === '' ? '10' : '11'), ch = newCh(); ch.prodlog = [{ date: dia, turns: {}, orders: [{ cat: (S.catalogs[0] || {}).id || '', t: 1000 }], sT: '', sB: '', sP: '', resp: 'Ana Teste', obs: '', savedAt: '2025-09-12T08:00', ...guarda }];
      const v = pesCarimba; pesCarimba = () => {}; try { await backend.commit(ch); } finally { pesCarimba = v; } const salva = async q => { ui.rgDate = dia; ui.rgDraft = null; ui.tab = 'prod'; render(); if (q) __poe('[data-rg=resp]', q); const k = S.events.length; for (let i = 0; i < 3 && S.events.length === k; i++) { await rgSave(); await __ate(() => !FS.busy, 'dia'); } return [S.prodlog[dia].resp, S.prodlog[dia].respId ?? null]; };
      const a = await salva(), b = await __obs(null), c = await salva('Beto Teste'), d = await __obs(null); return [a, b, c, d]; }, [N9, guarda]), [['Ana Teste', guarda.respId ?? null], [N9, N9, '9099'], ['Beto Teste', '7002'], ['Beto Teste', 'Beto Teste', '7002']]);
    for (const [q, nome, id] of [['7004', 'Caio Teste', '7004'], ['Zeca de Fora', 'Zeca de Fora', '']]) await caso('F5 depois de ' + q, async () => { await f.evaluate(async ([n, q]) => { __sessao('9099', n); await __obs(q); }, [N9, q]); await p.reload(); f = await require('./quadro-pronto.cjs')(p, 'Módulo Gestão de Gel'); await prep(f, PESSOAS); return f.evaluate(() => __obs(null)); }, [nome, nome, id]);
    assert.deepEqual(falhas, [], 'segundo registro'); assert.deepEqual(erros, []);
  }, { pessoas: PESSOAS.map(u => [u.codigo, u.nome]) });
  await require('./duas-estacoes.cjs')('gel', 'Módulo Gestão de Gel', async (A, B) => {
    for (const x of [A, B]) { await x.f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy); await x.f.evaluate(ajudas, PESSOAS); }
    const lp = await A.f.evaluate(() => D.act.find(l => l._elig && !l.inUse && l.qtyKg > 60).lp), reg = (x, q, t) => x.f.evaluate(async ([lp, q, t]) => { openObs(lp); await __salva([['#oT', t], ['#oR', q]], '#oSave'); }, [lp, q, t]);
    await reg(A, 'Ana Teste', 'de A'); await reg(B, '7004', 'de B'); await A.f.evaluate(() => fsRefresh());
    const id = await A.f.evaluate(lp => S.events.find(e => e.lp === lp && e.text === 'de B').id, lp); await A.f.evaluate(async id => { openObsEdit(id); await __salva([['#eT', 'de B, editada em A'], ['#eR', 'Ana Teste']], '#eSave'); }, id);
    const d = await A.p.evaluate(() => __ler('fifo-base.json')), E = d.events.filter(e => e.lp === lp && e.type === 'obs').slice(-2), l = d.lps.find(x => x.lp === lp);
    assert.deepEqual(E.map(e => [e.text, e.respId, e.editedById]), [['de A', '7001', undefined], ['de B, editada em A', '7004', '7001']]); assert.equal(l.obsCount, 2);
  });
  console.log('ok Gel: ID do cadastro ao lado do nome, sem tocar no passado; nome atual nas telas; fila, duas estações e restauração');
})().catch(e => { console.error(e); process.exit(1); });
