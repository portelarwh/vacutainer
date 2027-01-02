// Entrega 17 · RECEBER: "Gravar tudo de uma vez" não decide no lugar da pessoa nem diz o que não conferiu. Modo normal, pasta fictícia em OPFS. Dados fictícios.
//  1. dois celulares no mesmo turno;  2. base restaurada: nada é "já estava" sem estar na pasta;  3. página que não abre e marca do lote que não grava: a tela diz;
//  5. data no futuro, turno aberto e tipo de parada fora do cadastro;  6. parada com relógio errado;  7. F5 com a Produção presa: a janela antiga não cria conflito;
//  8. gravado com outra versão em dúvida;  9. checklist mudado na Linha 360° no meio do lote;  10. permissão perdida no meio do lote;
//  11. parada que se junta a outra do mesmo lote, com o relógio errado: fica para a pessoa;
//  12. parada já digitada à mão igual à do turno: não entra sozinha, e um a um a tela avisa antes;  13. pasta que não responde à leitura: a tela avisa, dá saída e diz não conferida;
//  14. página dona recarregada no meio da gravação: a tela não fica presa;  15. texto digitado e não salvo em Equipamentos e na Linha 360° fica.
const assert = require('assert/strict');
require('./caixa-tudo-base.cjs')(['A'], async ({ A, bloco, disco, poe, religa, vai, imp, abrir, limpa, guarda, conferir, sim, fase, tabela, motivos, turnos, os, chk, cap, C, F, G, dia, NOMES }) => {
  const so = (T, o) => ({ ...T, mt: [], mm: [], rt: [], checklists: [], paradas: [], decisoes: [], ...o }), txt = f => f.locator('#icLote').innerText().then(t => t.replace(/\s+/g, ' ')), DOIS = 'Outro celular mandou o mesmo turno';
  const grava = async f => { if (await f.locator('#icLoteSim').isEnabled()) return sim(f); return tabela(f); };

  await bloco('1', 'dois celulares no mesmo turno: nenhum entra sozinho, e as paradas dele esperam', async () => {
    const f = await imp(A); await limpa(f); const T = dia(G.dias[0], 'e17a-'), o = { ...T.mt[0], id: 'e17a-OUTRO', opId: T.mt[1].opId, s: T.mt[0].s.map(h => [h[0], h[1], 7]) }; await abrir(f, so(T, { mt: [T.mt[0], o], paradas: T.paradas, decisoes: T.decisoes })); await conferir(f); let M = await motivos(f); assert.equal(M[DOIS], 2, JSON.stringify(M)); assert.equal(M['O turno deste horário ainda pede uma decisão'], 2); await cap('11-dois-celulares', A);
    const R = await grava(f); assert.deepEqual(await turnos('e17a-'), []); assert.ok(!R.oee['Não entraram'], 'nada fica em grave de novo: ' + JSON.stringify(R));
    /* um já lançado: o outro continua a pedir decisão */
    await limpa(f); await abrir(f, so(T, { mt: [T.mt[0]] })); await conferir(f); await sim(f); await abrir(f, { ...so(T, { mt: [T.mt[0], o] }), geradoEm: '2026-11-15T11:00:00.000Z' }); const R2 = await conferir(f); assert.deepEqual([R2.oee['Vai gravar'], R2.oee['Já estavam'], R2.oee['Precisam de você']], [0, 1, 1]); assert.equal((await motivos(f))[DOIS], 1);
  });

  await bloco('2', 'base voltou a uma cópia anterior: a tela não diz que já estava', async () => {
    const f = await imp(A); await limpa(f); const o0 = await disco('oee'), T = dia(G.dias[3], 'e17b-'); await abrir(f, so(T, { mt: T.mt })); await conferir(f); assert.equal((await sim(f)).oee.Gravados, 3); o0.databaseVersion = (await disco('oee')).databaseVersion + 1; await poe('oee', o0); await A.p.reload(); await religa(A.p);
    const g = await imp(A), R = await conferir(g); assert.equal((await turnos('e17b-')).length, 0); assert.deepEqual([R.oee['Já estavam'], R.oee['Precisam de você']], [0, 3], JSON.stringify(R)); assert.equal((await motivos(g))['Já foi gravado, mas não está mais na base'], 3);
  });

  await bloco('3', 'página que não abre: os itens dela aparecem como não conferidos', async () => {
    const f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[4], 'e17c-')); await f.evaluate(() => { const h = parent.vacAppHost; ImpLote.host = () => ({ ...h, pagina: id => id === 'equip' ? Promise.reject(new Error('Equipamentos não abriu em 60 s. Tente de novo.')) : h.pagina(id) }); });
    const ver = async () => { const R = await tabela(f), M = await motivos(f), t = await txt(f); assert.equal(R.equip['Precisam de você'], 6, JSON.stringify(R)); assert.ok(Number.isNaN(R.equip['Já estavam']) || R.equip['Já estavam'] === null, 'não conferido não é zero'); assert.ok(M['Não conferido: a página não respondeu'] >= 1); assert.match(t, /Não conferido/i); assert.match(t, /Confira de novo/); };
    await conferir(f); await ver(); await cap('12-nao-conferido', A); await sim(f); await ver(); assert.equal((await os('e17c-')).length, 0); await f.evaluate(() => { ImpLote.host = () => parent.vacAppHost; ImpLote.fase = ''; ImpLote.pinta(); });
    /* a marca do lote não grava: nada entra e a tela diz por quê */
    await conferir(f); await f.evaluate(() => { vacCelCaixa.__m = vacCelCaixa.marcaLote; vacCelCaixa.marcaLote = () => Promise.reject(new Error('A memória deste navegador está cheia.')); }); const R = await sim(f), t = await txt(f); await f.evaluate(() => { vacCelCaixa.marcaLote = vacCelCaixa.__m; }); assert.equal(R.equip['Não entraram'], 6, JSON.stringify(R)); assert.match(t, /6 não entraram/); assert.match(t, /Nada foi gravado\. A memória deste navegador está cheia/); assert.doesNotMatch(t, /Nada novo para gravar/);
  });

  await bloco('5', 'data no futuro, turno aberto e tipo fora do cadastro pedem a pessoa antes de gravar', async () => {
    const f = await imp(A); await limpa(f); const T = dia(G.dias[1], 'e17d-'); T.mt[0].p = [[T.mt[0].s[1][0], 5, 'ZZ', 'Inexistente', '', '', '', 'p']]; T.mt[1].d = '2027-03-10'; T.mt[2].f = false; await abrir(f, so(T, { mt: T.mt })); const R = await conferir(f), M = await motivos(f); assert.equal(R.oee['Vai gravar'], 0, JSON.stringify([R, M]));
    assert.deepEqual(M, { 'A Produção não aceita do jeito que veio': 1, 'A data está no futuro': 1, 'O turno ainda está aberto no celular': 1 }); await grava(f); assert.deepEqual(await turnos('e17d-'), []); assert.ok(!(await disco('oee')).productionDays.some(d => d.date === '2027-03-10'));
  });

  await bloco('6', 'parada com o relógio do celular errado não entra no OEE sozinha', async () => {
    const f = await imp(A); await limpa(f); const T = dia(G.dias[2], 'e17e-'); T.paradas.forEach(p => { p.relogioMin = 47; }); T.decisoes.forEach(d => { delete d.inicioEm; delete d.fimEm; d.escolha = 'linha'; }); await abrir(f, so(T, { mt: T.mt, paradas: T.paradas, decisoes: T.decisoes })); await conferir(f); assert.equal((await motivos(f))['A parada pede conferência'], 3); await sim(f);
    const D = await disco('oee'); assert.equal((await turnos('e17e-')).length, 3); assert.equal(D.productionDays.filter(d => d.date === G.dias[2]).flatMap(d => d.events).filter(e => !e.deleted && e.paradaCel).length, 0);
  });

  await bloco('11', 'parada que se junta a outra do mesmo lote: com o relógio errado fica para a pessoa; certa, entra junto', async () => {
    const f = await imp(A); await limpa(f); const d = G.dias[8], T = dia(d, 'e17j-'), D = T.paradas.filter(p => T.decisoes.some(x => x.parada === p.id)).slice(0, 3), de = id => T.decisoes.find(x => x.parada === id); de(D[0].id).escolha = 'linha';
    for (const p of D.slice(1)) { Object.assign(de(p.id), { escolha: 'juntar', juntarA: D[0].id }); for (const k of ['causaMaq', 'inicioEm', 'fimEm']) delete de(p.id)[k]; } D[1].relogioMin = 47; await abrir(f, so(T, { paradas: D, decisoes: D.map(p => de(p.id)) }));
    const R = await conferir(f), M = await motivos(f); assert.deepEqual([R.oee['Vai gravar'], R.oee['Precisam de você'], M['A parada pede conferência']], [2, 1, 1], JSON.stringify([R, M])); await sim(f); const L = (await disco('oee')).paradasCel.filter(x => D.some(p => p.id === x.id)); assert.deepEqual(L.map(x => [x.id, x.esc]).sort(), [[D[0].id, 'linha'], [D[2].id, 'juntar']].sort()); assert.equal((await motivos(f))['A parada pede conferência'], 1);
  });

  await bloco('12', 'parada digitada à mão igual à do turno do celular: no lote fica para a pessoa; um a um, avisa antes', async () => {
    const d = G.dias[9], T = dia(d, 'e17m-'), m = T.mt[0], h = G.turnos[0].h[1][0], P = G.paradas[0], mq = C.eqs[0]; m.p = [[h, 5, P.c, P.n, mq, '', 'Ajuste', 'p1']]; const o = await vai(A, 'oee?tab=launch', NOMES.oee);
    await o.evaluate(async ([d, t, h, c, q]) => { Actions.createDay(d, 'line_vac', pontoOee('line_vac')); const D = db().productionDays.find(x => x.date === d && !x.deleted), s = D.shifts.find(s => s.snap.code === t), iv = s.intervals.find(i => !i.deleted && U.hhmm(i.start) === h), e = { codeId: db().downtimeCodes.find(x => String(x.code) === c).id, minutes: 5, intervalId: iv.id, equipmentId: db().machines.find(x => String(x.code) === q)?.id || null, note: 'digitada' }; Actions.saveEvent(D.id, e); await Store.flush(); }, [d, m.t, h, P.c, mq]);
    const ev = async () => (await disco('oee')).productionDays.find(x => x.date === d && !x.deleted).events.filter(e => !e.deleted && !e.auto && !e.abono).map(e => e.turnoCel || 'mão'), f = await imp(A); await limpa(f); await abrir(f, so(T, { mt: [m] })); const R = await conferir(f); assert.deepEqual([R.oee['Vai gravar'], (await motivos(f))['Parada igual já digitada no Lançamento']], [0, 1], JSON.stringify([R, await motivos(f)])); assert.match(await txt(f), /apague a digitada/); assert.deepEqual(await ev(), ['mão']);
    const um = sim => A.p.evaluate(([id, sim]) => { window.__sim = sim; window.__perg = []; return vacAppHost.paginaAgora('oee').eval(`(async()=>{const c=window.confirm;window.confirm=t=>{parent.__perg.push(t);return parent.__sim};try{const r=CelImp.aplicar(vacCelCaixa.item(${JSON.stringify(id)}).p,true);await Store.flush();return [r.ok.length,parent.__perg]}finally{window.confirm=c}})()`); }, ['meu-turno:' + m.id, sim]);
    const nao = await um(false); assert.equal(nao[0], 0); assert.match(nao[1].join(), /as duas contariam/); assert.deepEqual(await ev(), ['mão']); assert.equal((await um(true))[0], 1); assert.deepEqual((await ev()).sort(), [m.id, 'mão'].sort(), 'só com o sim da pessoa');
  });
  await bloco('13', 'pasta que não responde à leitura: avisa, dá saída, diz não conferida e nada se perde', async () => {
    const f = await imp(A); await limpa(f); const T = dia(G.dias[10], 'e17o-'); await abrir(f, so(T, { mt: T.mt, rt: T.rt })); await conferir(f); await f.click('#icLoteNao'); const r0 = JSON.stringify(await disco('oee')), prende = p => A.p.evaluate(p => { const W = vacAppHost.paginaAgora('oee'); if (p) { W.__gf = W.FileSystemFileHandle.prototype.getFile; W.FileSystemFileHandle.prototype.getFile = function () { return new Promise(ok => { (W.__solta = W.__solta || []).push(() => ok(W.__gf.call(this))); }); }; } else { W.FileSystemFileHandle.prototype.getFile = W.__gf; W.__solta.forEach(x => x()); W.__solta = []; } }, p);
    await prende(true); await f.evaluate(() => { ImpLote.LENTO = 1500; }); await f.click('#icGravarTudo'); await f.waitForSelector('#icLoteSair', { timeout: 20000 }); assert.match(await txt(f), /ainda não respondeu/); await f.click('#icLoteSair'); await fase(f, 'resumo'); let M = await tabela(f); assert.deepEqual([M.oee['Precisam de você'], M.equip['Precisam de você']], [3, 2], JSON.stringify(M)); assert.match(await txt(f), /parou de esperar/); assert.equal(await f.locator('#icLoteSim').isDisabled(), true);
    /* sem ninguém tocar: o prazo da página fecha a espera, e as outras páginas seguem */
    await A.p.evaluate(() => vacAppHost.paginaAgora('oee').eval('vacCelDona.PRAZO=2500')); await f.click('#icLoteNao'); await f.click('#icGravarTudo'); await fase(f, 'resumo'); M = await motivos(f); assert.equal(M['Não conferido: a página não respondeu'], 3, JSON.stringify(M)); assert.match(await txt(f), /A pasta não respondeu à leitura/); assert.equal((await tabela(f)).equip['Vai gravar'], 2); assert.equal(JSON.stringify(await disco('oee')), r0);
    await prende(false); await A.p.evaluate(() => vacAppHost.paginaAgora('oee').eval('vacCelDona.PRAZO=60000')); await f.click('#icLoteNao'); const R = await conferir(f); assert.deepEqual([R.oee['Vai gravar'], R.equip['Vai gravar']], [3, 2]); await sim(f); assert.equal((await turnos('e17o-')).length, 3);
  });
  await bloco('14', 'página dona recarregada no meio da gravação: a tela diz e não fica presa', async () => {
    const f = await imp(A); await limpa(f); const T = dia(G.dias[11], 'e17q-'); await abrir(f, so(T, { rt: T.rt, checklists: T.checklists })); await conferir(f); await A.p.evaluate(() => { const W = vacAppHost.paginaAgora('equip'); W.eval('vacCelDona.gravar=()=>new Promise(()=>{})'); setTimeout(() => W.location.reload(), 1500); });
    await f.click('#icLoteSim'); await f.waitForFunction(() => ImpLote.fase === 'fim', null, { timeout: 40000 }); const R = await tabela(f); assert.deepEqual([R.equip['Não entraram'], R.linha.Gravados], [2, 1], JSON.stringify(R)); assert.match(await txt(f), /recomeçou no meio/); assert.equal((await conferir(f)).equip['Vai gravar'], 2); await sim(f); assert.equal((await disco('equip')).rotinas.filter(r => T.rt.some(t => t.id === r.id)).length, 2);
  });
  await bloco('15', 'texto digitado e não salvo em Equipamentos e na Linha 360° continua depois da gravação', async () => {
    const e = await vai(A, 'equip?tab=os', NOMES.equip), id = await e.evaluate(() => Store.data.os[0].id); await e.evaluate(id => { location.hash = '#os=' + id; }, id); await e.waitForSelector('#apNovo'); await e.locator('#apNovo').pressSequentially('troquei a correia'); const L = await vai(A, 'linha?tab=form', NOMES.linha); await L.locator('#main button', { hasText: /Novo|\+/ }).first().click(); await L.locator('#fmTitulo').pressSequentially('formulário digitado');
    const q = n => A.p.frameLocator(`iframe[title="${NOMES[n]}"]`), f = await imp(A), T = dia(G.dias[6], 'e17t-'); await limpa(f); await abrir(f, so(T, { mm: T.mm, rt: T.rt, checklists: T.checklists })); await conferir(f); const R = await sim(f); assert.deepEqual([R.equip.Gravados, R.linha.Gravados], [6, 1], JSON.stringify(R)); await A.p.waitForTimeout(800);
    assert.deepEqual([await q('equip').locator('#apNovo').inputValue(), await q('linha').locator('#fmTitulo').inputValue()], ['troquei a correia', 'formulário digitado']);
  });

  await bloco('7', 'F5 com a Produção presa: depois de completar, a janela antiga não cria conflito', async () => {
    let f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[6], 'e17f-')); await conferir(f); await A.p.evaluate(() => { const W = vacAppHost.paginaAgora('oee'); W.FileSystemFileHandle.prototype.createWritable = async () => { throw new W.DOMException('fora', 'NotReadableError'); }; });
    await f.click('#icLoteSim'); await A.p.waitForTimeout(4000); await A.p.reload(); await religa(A.p); f = await imp(A); await conferir(f); await sim(f); const v = (await disco('oee')).databaseVersion, o = await vai(A, 'oee?tab=launch', NOMES.oee); await o.waitForSelector('#pApply,#pReap', { timeout: 20000 });
    await o.evaluate(() => (document.querySelector('#pApply') || document.querySelector('#pReap')).click()); await o.waitForFunction(() => /Já está tudo na base/.test(document.body.innerText), null, { timeout: 15000 }); assert.deepEqual(await o.evaluate(async () => [!!Store.S.conflict, Store.S.dirty, (await Store.listaGuardadas()).length]), [false, false, 0]); const D = await disco('oee'); assert.equal(D.databaseVersion, v); assert.equal((await turnos('e17f-')).length, 3);
  });

  await bloco('8', 'gravado com outra versão em dúvida: a tela avisa', async () => {
    const f = await imp(A); await limpa(f); const m = dia(G.dias[5], 'e17g-').mt[2]; await guarda(f, { mt: [m] }); await conferir(f); await sim(f); await guarda(f, { mt: [{ ...m, s: m.s.map(h => [h[0], h[1], 11]) }] }); const R = await conferir(f); assert.deepEqual([R.oee['Vai gravar'], R.oee['Precisam de você']], [0, 1]); assert.equal((await motivos(f))['Já gravado, mas chegou outra versão e não dá para saber qual é a mais nova'], 1); await limpa(f);
  });

  await bloco('9', 'checklist mudado na Linha 360° no meio do lote: a nota daqui fica', async () => {
    const d = G.dias[4], f = await imp(A); await limpa(f); const L = ['e17h-1', 'e17h-2'].map(id => F(d).pronto(id, { dia: d, turno: G.turnos[0].c, prazo: d + 'T16:00:00Z' })), T = dia(d, 'e17h-'); await abrir(f, so(T, { checklists: L })); await conferir(f); await sim(f); await abrir(f, { ...so(T, { checklists: L.map(x => ({ ...x, rev: x.rev + 1 })) }), geradoEm: '2026-11-15T11:30:00.000Z' }); assert.equal((await conferir(f)).linha['Vai gravar'], 2);
    await A.p.evaluate(() => vacAppHost.paginaAgora('linha').eval(`{const g=vacCelDona.gravar.bind(vacCelDona);let feito=0;vacCelDona.gravar=(q,diz,sim)=>g(q,(k,n)=>{diz(k,n);if(k!==1||feito)return;feito=1;const E=cilExecs().find(e=>e.origemCelular==='e17h-2'),i=Object.keys(E.itens)[0];cilCommit('exec',{id:E.id,itens:{[i]:{...E.itens[i],v:'nok',obs:'NOTA LOCAL'}}})},sim)}`));
    const R = await sim(f); assert.deepEqual([R.linha.Gravados, R.linha['Precisam de você']], [1, 1], JSON.stringify(R)); assert.equal((await motivos(f))['Foi mudado na plataforma depois de importado'], 1); const e = (await disco('linha')).cil.execucoes.find(e => e.origemCelular === 'e17h-2'); assert.match(JSON.stringify(e), /NOTA LOCAL/); assert.equal(Object.values(e.itens)[0].v, 'nok');
  });

  await bloco('10', 'permissão perdida no meio do lote: o resto não entra e a tela diz', async () => {
    const f = await imp(A); await limpa(f); await abrir(f, dia(G.dias[1], 'e17i-')); await conferir(f); const c = await disco('cad'), eu = c.usuarios.find(u => u.codigo === '9099'), b = c.perfis.find(p => p.codigo === eu.perfil), era = eu.perfil, pm = JSON.parse(JSON.stringify(b.permissoes)), m = Object.keys(pm).find(x => /^equip/.test(x)); pm[m] = Object.fromEntries(Object.keys(pm[m]).map(a => [a, a === 'ver' || a === 'exportar'])); c.perfis.push({ ...b, codigo: 'SOPROD', nome: 'Só produção', permissoes: pm }); eu.perfil = 'SOPROD'; c.rev++; c.revId = 'perdeu';
    await f.click('#icLoteSim'); await poe('cad', c); await fase(f, 'fim'); const R = await tabela(f), t = await txt(f); assert.equal(R.oee.Gravados, 6, JSON.stringify(R)); assert.deepEqual([R.equip.Gravados, R.linha.Gravados], [0, 0], JSON.stringify(R)); assert.deepEqual([R.equip['Não entraram'], R.linha['Não entraram']], [6, 1], JSON.stringify(R)); assert.equal((await os('e17i-')).length, 0); assert.equal(await chk('e17i-chk'), 0); assert.match(t, /permi/);
    const z = await disco('cad'); z.usuarios.find(u => u.codigo === '9099').perfil = era; z.rev++; z.revId = 'volta'; await poe('cad', z); await A.p.reload(); await religa(A.p);
  });
});
