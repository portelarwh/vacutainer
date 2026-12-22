// MAN-TEMPO · dois tempos no atendimento (pedido do responsável, 22/12/2026), lado da plataforma e dos Indicadores. Dados fictícios. Prova:
//  T1 OS nova: total 2 h + conserto 30 min = acompanhamento 1 h 30 na prévia, no detalhe e na lista; grava consertoMin ao lado de duracaoMin;
//  T2 pacote antigo: registro igual ao de antes (sem a chave), "não informado" na tela, e o reenvio dele não parece alterado;
//  T3 reenvio com o conserto corrigido atualiza a mesma OS sem duplicar (OS nova, apontamento, OS do ponto e pendente); mais velho não volta atrás;
//     OS mexida na plataforma continua pedindo conferência; reenvio sem o conserto volta a "não informado";
//  T4 conserto inválido (maior que o total, negativo, texto) ou atendimento sem fim = não informado; zero vale; meia-noite;
//  T5 resumo por equipamento, técnico (ID) e tipo: somas, % só de quem informou e quantos não informaram; em aberto fora da soma; filtros;
//  T6 exports, MTTR/MTBF e Rotina do dia idênticos com e sem o conserto; schemaVersion igual;
//  T7 Indicadores (Gestão) mostra os três tempos na ficha e na lista; Equipe da Manutenção também;
//  T8 nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'man-tempos-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe', env: { ...process.env, LINHA_DRIVE_URL: '', LINHA_DRIVE_TOKEN: '', LINHA_DRIVE_TOKEN_LEITURA: '' } });
  const LINHA = fs.readFileSync(path.join(site, 'index.html')); fs.rmSync(site, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/linha') ? LINHA : html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const vigia = async c => { await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); }); };
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }); await vigia(ctx);
    const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T18:00:00')); await page.goto(base + '?demo=1#/equip?rota=%23aba%3Dos');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Equipamentos'); await f.waitForSelector('.os-k', { timeout: 30000 });
    // pacote exatamente como o celular anterior monta; `conserto` só entra quando o técnico informou
    const pac = (id, o = {}) => ({ a: 'manutencao', v: 1, id, editadoEm: '2026-11-10T13:00:00.000Z', apId: id, eq: 'EQ03', eqn: 'Tullip', mf: '', mfn: '', parou: false, tipo: 'corretiva', cond: 'equip', ini: '2026-11-10T08:00', fim: '2026-11-10T10:00', dur: 120, sint: 'Mola quebrada', causa: 'Fadiga', acao: 'Troca da mola', pecas: [], pecasT: [], pontos: [], comPend: false, motivoPend: '', sit: 'concluida', tec: 'João', tecId: '', obs: '', osId: '', fotos: [], cr: 1, cadRev: null, ...o });
    const com = (P, conserto, em = '2026-11-10T14:00:00.000Z') => ({ ...P, editadoEm: em, conserto });
    const grava = P => f.evaluate(P => EqImp.gravar(P).id, P), osDe = id => f.evaluate(i => Store.data.os.find(o => o.id === i), id), nOS = () => f.evaluate(() => Store.data.os.length);
    const plano = P => f.evaluate(P => { const X = EqImp.plano(P); return { pode: EqImp.podeGravar(X), concluir: X.concluir, bloq: X.bloq, av: X.av.join(' ') }; }, P);
    const detalhe = async id => { await f.evaluate(i => { App.tab = 'os'; App.f.st = ''; App.osSel = i; render(); }, id); return f.locator('.det').innerText(); };
    const linha = id => f.locator(`tr[data-os="${id}"]`).innerText();
    const TRES = /Total\s*2 h[\s\S]*Conserto\s*30 min[\s\S]*Acompanhamento\s*1 h 30/i, limpa = s => s.replace(/\s+/g, ' ');

    // T6 · antes: o que não pode mudar
    const foto = () => f.evaluate(() => { const e = calcExports(Store.data); delete e.geradoEm; App.tab = 'equip'; App.eq = 'EQ03'; App.fsub = 'falhas'; render(); return { e: JSON.stringify(e), mt: document.querySelector('.ficha').innerText.match(/Por mês[^\n]*/)[0], sv: Store.data.schemaVersion }; });
    const f0 = await foto(); assert.match(f0.mt, /MTBF[\s\S]*MTTR/);

    // T2
    const A = pac('ant'), idA = await grava(A), oA = await osDe(idA);
    assert.equal('consertoMin' in oA.origem.dados, false, 'sem a chave nova'); assert.equal(oA.origem.dados.duracaoMin, 120);
    assert.equal(oA.descricao, 'Sintoma: Mola quebrada\nCausa: Fadiga\nAção: Troca da mola\nTipo: Corretiva (planejada)\nDurante o serviço: só o equipamento parado\nInício 10/11 08:00 · fim 10/11 10:00 · 120 min', 'descrição igual à de antes');
    assert.deepEqual(await plano(A), { pode: false, concluir: false, bloq: false, av: '' }, 'reenvio do pacote antigo: nada mudou'); assert.equal(await grava(A), idA);
    // base gravada antes da revisão guardada: a comparação pela descrição também não pode acusar mudança
    assert.deepEqual(await f.evaluate(({ A, id }) => { const o = Store.data.os.find(x => x.id === id), r = o.origem.dados.revisao; delete o.origem.dados.revisao; const X = EqImp.plano(A); o.origem.dados.revisao = r; return [X.bloq, X.concluir]; }, { A, id: idA }), [false, false]);
    let d = limpa(await detalhe(idA)); assert.match(d, /Total 2 h/i); assert.match(d, /Conserto não informado/i); assert.match(d, /Acompanhamento —/i); assert.match(limpa(await linha(idA)), /Total 2 h · Conserto não informado/);
    ok('T2 pacote antigo: registro e descrição iguais aos de antes, reenvio não parece alterado, tela diz "não informado"');

    // T1
    const B = com(pac('novo'), 30), prev = await f.evaluate(P => { const x = document.createElement('div'); x.innerHTML = EqImp.prevHtml(EqImp.plano(P)); return x.innerText || x.textContent; }, B); assert.match(prev, /Conserto 30 min · Acompanhamento 1 h 30/);
    const n0 = await nOS(), idB = await grava(B), oB = await osDe(idB); assert.equal(await nOS(), n0 + 1); assert.deepEqual([oB.origem.dados.duracaoMin, oB.origem.dados.consertoMin], [120, 30]); assert.ok(!/acomp/i.test(Object.keys(oB.origem.dados).join()), 'acompanhamento nunca é gravado');
    assert.match(await detalhe(idB), TRES); assert.match(limpa(await linha(idB)), /Total 2 h · Conserto 30 min · Acompanhamento 1 h 30/);
    ok('T1 OS nova: três tempos na prévia, no detalhe e na lista');

    // T3
    let p2 = await plano(com(B, 45, '2026-11-10T15:00:00.000Z')); assert.deepEqual([p2.pode, p2.concluir, p2.bloq], [true, true, false]);
    assert.equal(await grava(com(B, 45, '2026-11-10T15:00:00.000Z')), idB); assert.equal(await nOS(), n0 + 1, 'não duplica'); assert.equal((await osDe(idB)).origem.dados.consertoMin, 45); assert.equal((await osDe(idB)).apontamentos.length, 1);
    assert.match(limpa(await linha(idB)), /Conserto 45 min · Acompanhamento 1 h 15/); assert.equal((await plano(com(B, 45, '2026-11-10T15:00:00.000Z'))).pode, false, 'de novo: nada a fazer');
    assert.equal((await plano(com(B, 10, '2026-11-10T12:00:00.000Z'))).bloq, true, 'cópia mais velha não volta atrás'); assert.equal((await osDe(idB)).origem.dados.consertoMin, 45);
    await grava({ ...pac('novo'), editadoEm: '2026-11-10T15:30:00.000Z' }); { const x = (await osDe(idB)).origem.dados; assert.ok(x.consertoMin == null); } assert.match(limpa(await linha(idB)), /Conserto não informado/, 'desfeito no celular volta a não informado'); await grava(com(B, 30, '2026-11-10T15:40:00.000Z')); assert.match(limpa(await linha(idB)), /Conserto 30 min/);
    await grava(com(A, 0)); assert.deepEqual([(await osDe(idA)).origem.dados.consertoMin, await nOS()], [0, n0 + 1], 'antigo reenviado com o conserto atualiza a mesma OS; zero vale'); assert.match(limpa(await linha(idA)), /Conserto 0 min · Acompanhamento 2 h/);
    // apontamento em OS existente
    const C = com(pac('apo', { osId: 'OS-T-0091', ini: '2026-11-09T23:00', fim: '2026-11-10T01:00' }), 30); assert.equal(await grava(C), 'OS-T-0091'); let ap = (await osDe('OS-T-0091')).apontamentos.filter(x => x.id === 'ap-apo'); assert.equal(ap.length, 1); assert.deepEqual([ap[0].cel.duracaoMin, ap[0].cel.consertoMin], [120, 30], 'passa da meia-noite'); assert.match(await detalhe('OS-T-0091'), TRES);
    await grava(com(C, 60, '2026-11-10T16:00:00.000Z')); ap = (await osDe('OS-T-0091')).apontamentos.filter(x => x.id === 'ap-apo'); assert.equal(ap.length, 1); assert.equal(ap[0].cel.consertoMin, 60); assert.equal((await osDe('OS-T-0091')).status, 'aberta', 'a situação da OS não muda');
    // OS do ponto a corrigir
    await grava(pac('pai', { comPend: true, pontos: [{ id: 'q1', eq: 'EQ03', tipo: 'corretiva', desc: 'Apertar guia' }] })); const D = com(pac('filho', { pontoOrigem: { atendimento: 'pai', ponto: 'q1' } }), 30), n1 = await nOS(), idD = await grava(D); assert.equal(await nOS(), n1); assert.match(await detalhe(idD), TRES);
    await grava(com(D, 90, '2026-11-10T16:00:00.000Z')); { const o = await osDe(idD); assert.deepEqual([o.apontamentos.length, o.apontamentos[0].cel.consertoMin, o.status, await nOS()], [1, 90, 'concluída', n1], 'OS do ponto atualiza sem duplicar'); }
    assert.equal((await plano({ ...com(D, 90, '2026-11-10T17:00:00.000Z'), acao: 'Outra ação' })).bloq, true, 'outra correção na OS do ponto continua pedindo conferência');
    // pendente: só o conserto atualiza; a OS continua aberta
    const E = pac('pend', { sit: 'pendente', motivoPend: 'peca', tipo: 'preventiva' }), idE = await grava(E), n2 = await nOS(); assert.equal((await plano(E)).pode, false);
    await grava(com(E, 30)); { const o = await osDe(idE); assert.deepEqual([o.status, o.concluidaEm, o.origem.dados.consertoMin, o.origem.dados.motivoPend, await nOS()], ['aberta', null, 30, 'peca', n2]); assert.match(o.descricao, /Pendente: aguardando peça/); }
    await grava({ ...com(E, 40, '2026-11-10T17:00:00.000Z'), sit: 'concluida', motivoPend: '' }); { const o = await osDe(idE); assert.deepEqual([o.status, o.origem.dados.consertoMin, await nOS()], ['concluída', 40, n2], 'depois conclui normalmente'); }
    // OS mexida na plataforma
    const F = pac('mex'), idF = await grava(F); await f.evaluate(i => Store.commit({ k: 'osc', ac: i, f: { titulo: 'Ajustado na mesa' } }), idF); p2 = await plano(com(F, 30)); assert.equal(p2.bloq, true); assert.match(p2.av, /Confira/); assert.equal((await osDe(idF)).titulo, 'Ajustado na mesa');
    ok('T3 reenvio corrige o conserto sem duplicar: OS nova, apontamento, OS do ponto e pendente; mais velho ou OS mexida pedem conferência');

    // T3b · nada se perde calado, e o conserto de um não trava o outro. O relógio anda a cada passo, como na vida real.
    let hora = Date.parse('2026-11-10T18:01:00'); const anda = () => page.clock.setFixedTime(new Date(hora += 61e3)), osc = (id, x) => f.evaluate(([i, x]) => Store.commit({ k: 'osc', ac: i, f: x, ev: { tipo: 'edição' } }), [id, x]);
    const PE = { sit: 'pendente', motivoPend: 'peca' }, conclui = (P, c, em = '2026-11-10T17:00:00.000Z') => ({ ...com(P, c, em), sit: 'concluida', motivoPend: '' });
    for (const [i, x] of [['repro', { programadaPara: '2026-11-20' }], ['fechada', { status: 'concluída', concluidaEm: '2026-11-10T12:00:00.000Z' }]]) {
      const P = pac(i, PE), id = await grava(P); await anda(); await osc(id, x); await anda(); const antes = JSON.stringify(await osDe(id)); p2 = await plano(com(P, 30));
      assert.deepEqual([p2.pode, p2.bloq], [false, true], i + ': a OS mexida na plataforma bloqueia, não some'); assert.match(p2.av, /Confira/); await assert.rejects(grava(com(P, 30)), /Confira/); assert.equal(JSON.stringify(await osDe(id)), antes);
      await f.evaluate(P => { vacCelCaixa.receber(P); EqImp.caixa(); }, com(P, 30)); const L = f.locator(`#cxTab tr[data-k="manutencao:${i}"]`); assert.match(await L.innerText(), /Confira/); assert.doesNotMatch(await L.innerText(), /já é a/); assert.ok(await L.locator('[data-cxg]').isDisabled(), 'botão da caixa desligado'); await f.evaluate(() => { let e = document.getElementById('cxCorpo'); while (e && e.parentElement && e.parentElement !== document.body) e = e.parentElement; e && e.remove(); });
    }
    { const P = pac('junto', PE), id = await grava(P); await anda(); const Q = { ...com(P, 30), fim: '2026-11-10T11:00', dur: 180 }; p2 = await plano(Q); assert.deepEqual([p2.pode, p2.bloq], [false, true], 'total e conserto mudam juntos no pendente'); assert.equal((await plano({ ...P, editadoEm: '2026-11-10T09:00:00.000Z', acao: 'velha' })).bloq, false, 'cópia mais velha não acusa'); assert.equal((await osDe(id)).origem.dados.duracaoMin, 120); }
    { const P = pac('ordem', PE), id = await grava(P); await anda(); await grava(com(P, 30, '2026-11-10T15:00:00.000Z')); assert.equal((await plano(conclui(P, null, '2026-11-10T14:00:00.000Z'))).bloq, true, 'conclusão mais velha não apaga o conserto mais novo'); assert.equal((await plano(conclui(P, 40))).bloq, false); assert.equal((await osDe(id)).origem.dados.consertoMin, 30); }
    { // OS reaberta e programada na mesa: os pontos novos entram; o resto da correção fica de fora, com aviso
      const q = (id, desc) => ({ id, eq: 'EQ03', tipo: 'corretiva', desc }), casos = [['ptnovo', {}, { comPend: true, pontos: [q('q', 'Guia frouxa')] }], ['ptdois', { comPend: true, pontos: [q('q', 'Guia frouxa')] }, { acao: 'Outra ação', comPend: true, pontos: [q('q', 'Guia frouxa'), q('r', 'Correia gasta')] }]];
      for (const [i, o0, o1] of casos) { const id = await grava(pac(i, o0)); await anda(); await osc(id, { status: 'programada', concluidaEm: null }); await anda(); const P = { ...pac(i, o1), editadoEm: '2026-11-10T15:00:00.000Z' }, n = await nOS(), antes = await osDe(id); p2 = await plano(P);
        assert.deepEqual([p2.pode, p2.bloq], [true, false], i); assert.match(p2.av, /pontos a corrigir entram/i); assert.match(p2.av, /não foi aplicada/);
        await f.evaluate(P => { vacCelCaixa.receber(P); EqImp.caixa(); }, P); const L = f.locator(`#cxTab tr[data-k="manutencao:${i}"]`); assert.match(await L.innerText(), /não foi aplicada/); await L.locator('[data-cxg]').click(); await f.waitForFunction(k => /Com problema/.test(document.querySelector(`#cxTab tr[data-k="${k}"]`).innerText), 'manutencao:' + i);
        assert.match(await L.innerText(), /não foi aplicada/, 'não fica "Gravado" calado'); assert.equal((await L.innerText()).split('Ajuste a OS aqui').length - 1, 1, 'a orientação aparece uma vez só'); assert.ok(await L.locator('[data-cxg]').isDisabled()); assert.equal(await nOS(), n + 1, 'a OS do ponto novo entra'); const o = await osDe(id); assert.deepEqual([o.status, o.descricao, o.apontamentos], [antes.status, antes.descricao, antes.apontamentos]);
        p2 = await plano(P); assert.deepEqual([p2.pode, p2.bloq], [false, true]); assert.match(p2.av, /Ajuste a OS aqui e tire o item em Importações › 07/); await f.evaluate(() => { let e = document.getElementById('cxCorpo'); while (e && e.parentElement && e.parentElement !== document.body) e = e.parentElement; e && e.remove(); }); } }
    { // apontamento em OS de outro: conclusão mais velha não apaga o conserto mais novo
      const id = await grava(pac('donoA', PE)), B = pac('donoB', { ...PE, osId: id }); await grava(B); await anda(); await grava(com(B, 30, '2026-11-10T15:00:00.000Z')); p2 = await plano(conclui(B, null, '2026-11-10T14:00:00.000Z')); assert.equal(p2.bloq, true, 'apontamento: conclusão mais velha'); assert.match(p2.av, /mais antiga/); assert.equal((await osDe(id)).apontamentos.find(a => a.id === 'ap-donoB').cel.consertoMin, 30); assert.equal((await plano(conclui(B, 40))).bloq, false); }
    { // B corrige só o conserto; A conclui depois
      const PA = pac('colA', PE), id = await grava(PA), PB = pac('colB', { ...PE, osId: id, tec: 'Ana' }); await anda(); await grava(PB); await anda(); const a0 = (await osDe(id)).atualizadaEm; assert.equal(await grava(com(PB, 20)), id); { const o = await osDe(id); assert.equal(o.atualizadaEm, a0, 'conserto de outro atendimento não marca a OS como alterada'); assert.equal(o.apontamentos.find(x => x.id === 'ap-colB').cel.consertoMin, 20); }
      p2 = await plano(conclui(PA, 30)); assert.deepEqual([p2.pode, p2.bloq], [true, false], 'A conclui'); await anda(); await grava(conclui(PA, 30)); assert.equal((await osDe(id)).status, 'concluída'); }
    { // pendente sem ação: corrigir o conserto não inventa apontamento; e a mesma correção vinda de duas estações
      const P = pac('semacao', { ...PE, acao: '' }), id = await grava(P); await anda(); const r = await f.evaluate(([P, id]) => { const D0 = clone(Store.data), n = Store.queue.length; EqImp.gravar(P); const op = clone(Store.queue[Store.queue.length - 1]), o = Store.data.os.find(x => x.id === id), antes = JSON.stringify(o); let e = ''; try { applyOp(Store.data, { ...op, id: 'outra-estacao' }); } catch (x) { e = x.message; }
        const D1 = clone(D0); D1.os.find(x => x.id === id).titulo = 'mudou'; let e2 = ''; try { applyOp(D1, op); } catch (x) { e2 = x.message; } return { ap: o.apontamentos.length, c: o.origem.dados.consertoMin, e, igual: antes === JSON.stringify(o), e2, n }; }, [com(P, 30), id]);
      assert.deepEqual([r.ap, r.c, r.e, r.igual], [0, 30, '', true]); assert.match(r.e2, /A OS mudou/, 'OS diferente continua recusada'); }
    { // base gravada pela plataforma antiga: o conserto ficou só dentro da revisão
      const id = await grava(com(pac('velhaplat', { eq: 'EQ05' }), 30)), idAp = await grava(com(pac('velhaap', { osId: 'OS-T-0091' }), 45)); await f.evaluate(([i, a]) => { delete Store.data.os.find(o => o.id === i).origem.dados.consertoMin; delete Store.data.os.find(o => o.id === a).apontamentos.find(x => x.id === 'ap-velhaap').cel.consertoMin; }, [id, idAp]);
      const le = i => f.evaluate(i => atendimentosTempo(Store.data).find(x => x.id === i).conserto, i); assert.deepEqual([await le('velhaplat'), await le('velhaap')], [30, 45]); await anda(); await grava(pac('velhaplat', { eq: 'EQ05', editadoEm: '2026-11-10T15:00:00.000Z' })); assert.equal(await le('velhaplat'), null, 'reenvio sem o conserto = não informado');
      // versões misturadas: a nova cria com 30 e a antiga importa a correção (troca a revisão, mas deixa o consertoMin de antes)
      const mx = await grava(com(pac('mista', { eq: 'EQ05' }), 30)), antiga = async P => { await anda(); await grava(P); await f.evaluate(i => { Store.data.os.find(o => o.id === i).origem.dados.consertoMin = 30; }, mx); };
      await antiga(com(pac('mista', { eq: 'EQ05' }), 60, '2026-11-10T16:00:00.000Z')); assert.equal(await le('mista'), 60, 'vale a revisão, não o campo velho'); assert.match(limpa(await linha(mx)), /Conserto 1 h · Acompanhamento 1 h/); assert.match(limpa(await detalhe(mx)), /Conserto 1 h/i);
      await antiga(pac('mista', { eq: 'EQ05', editadoEm: '2026-11-10T17:00:00.000Z' })); assert.equal(await le('mista'), null); assert.match(limpa(await linha(mx)), /Conserto não informado/);
      const im = await grava(com(pac('velhamaior', { eq: 'EQ05' }), 500)); assert.ok(im); assert.equal(await le('velhamaior'), null, 'mesma conferência contra o total'); }
    { // o tempo é de quem atendeu, não do responsável atual da OS
      const id = await grava(com(pac('dono', { ...PE, acao: '', tec: 'João', tecId: '9002' }), 30)); await anda(); await osc(id, { responsavel: 'Outra Pessoa', responsavelId: '777' }); assert.deepEqual(await f.evaluate(() => { const x = atendimentosTempo(Store.data).find(x => x.id === 'dono'); return [x.tecId, x.tec]; }), ['9002', 'João']); }
    await page.clock.setFixedTime(new Date('2026-11-10T18:00:00'));
    ok('T3b OS mexida na plataforma avisa e bloqueia na caixa; conserto de um não trava a conclusão do outro; duas estações; base da plataforma antiga; técnico certo');

    // T4
    for (const [i, v] of [['maior', 121], ['neg', -1], ['txt', '30'], ['frac', 10.5]]) { const o = await osDe(await grava(com(pac(i, { eq: 'EQ05' }), v))); assert.equal('consertoMin' in o.origem.dados, false, i); }
    const oT = await osDe(await grava(com(pac('todo', { eq: 'EQ05' }), 120))); assert.equal(oT.origem.dados.consertoMin, 120); assert.match(limpa(await detalhe(oT.id)), /Conserto 2 h Acompanhamento 0 min/i);
    const oAb = await osDe(await grava(com(pac('aberto', { eq: 'EQ05', sit: 'pendente', motivoPend: 'peca', fim: '', dur: null, tec: 'Ana' }), 30))); assert.equal('consertoMin' in oAb.origem.dados, false); d = await detalhe(oAb.id); assert.doesNotMatch(d, /Conserto\s*30/i); assert.match(limpa(d), /Total —/i, 'sem fim: sem total');
    const oZ = await osDe(await grava(pac('zero', { eq: 'EQ05', fim: '2026-11-10T08:00', dur: 0 }))); d = limpa(await detalhe(oZ.id)); assert.match(d, /Total 0 min/i); assert.doesNotMatch(d, /em aberto|não informado/i, 'início igual ao fim não é "em aberto"'); assert.deepEqual(await f.evaluate(i => { const S = somaTempos(atendimentosDaOS(Store.data.os.find(o => o.id === i))); return [S.n, S.aberto, S.total, S.sem]; }, oZ.id), [1, 0, 0, 0]);
    ok('T4 maior que o total, negativo, texto ou sem fim = não informado; zero e todo o tempo valem');

    // T5 · base só com este cenário
    await f.evaluate(() => { Store.data.os = []; Store.data.eventos = []; });
    const id1 = '9001';
    await grava(com(pac('s1', { tecId: id1, tec: 'Nome antigo' }), 30)); await grava(pac('s2', { tecId: id1, tec: 'Nome novo', fim: '2026-11-10T09:00', dur: 60 })); await grava(com(pac('s3', { eq: 'EQ05', tipo: 'preventiva', tec: 'Ana', ini: '2026-11-09T10:00', fim: '2026-11-09T11:00', dur: 60 }), 60)); await grava(pac('s4', { eq: 'EQ05', tipo: 'preventiva', tec: 'Ana', sit: 'pendente', motivoPend: 'peca', fim: '', dur: null })); await grava(com(pac('s5', { tec: 'Ana', ini: '2026-10-01T10:00', fim: '2026-10-01T11:00', dur: 60 }), 5));
    await f.evaluate(() => { App.osSel = null; ir('rot'); }); await f.waitForSelector('#tpCard'); const lin = async (t, x) => limpa(await f.locator(`#${t} tr`, { hasText: x }).innerText());
    const K = limpa(await f.locator('#tpKpi').innerText()); assert.match(K, /Atendimentos 3/i); assert.match(K, /Tempo total 4 h/i); assert.match(K, /Conserto 1 h 30/i); assert.match(K, /Acompanhamento 1 h 30/i); assert.match(K, /% de conserto 50%/i); assert.match(K, /Não informaram 1/i);
    assert.match(limpa(await f.locator('#tpCard').innerText()), /1 em aberto/); assert.doesNotMatch(K, /NaN|undefined/);
    assert.match(await lin('tpEq', 'EQ03'), / 2 3 h 30 min 1 h 30 25% 1 de 2 · 1 h$/); assert.match(await lin('tpEq', 'EQ05'), / 1 1 h 1 h 0 min 100% 0 de 1$/);
    assert.equal(await f.locator('#tpTec tbody tr').count(), 2, 'o mesmo ID é um técnico só'); assert.match(await lin('tpTec', 'Ana'), /Ana 1 1 h 1 h 0 min 100%/);
    assert.match(await lin('tpTipo', 'Corretiva'), / 2 3 h 30 min 1 h 30 25% 1 de 2 · 1 h$/); assert.match(await lin('tpTipo', 'Preventiva'), / 1 1 h /);
    await f.fill('#rtDe', '2026-11-10'); await f.dispatchEvent('#rtDe', 'change'); await f.waitForFunction(() => !/EQ05/.test(document.getElementById('tpEq').innerText)); await f.selectOption('#rtTec', 'n:ana'); await f.waitForFunction(() => /em aberto/.test(document.getElementById('tpCard').innerText) && !document.getElementById('tpEq')); await f.selectOption('#rtTec', '');
    await f.fill('#rtDe', '2026-11-10'); await grava(pac('s6', { eq: 'EQ01', eqn: 'x' })); await f.evaluate(() => render()); assert.match(await lin('tpEq', 'EQ01'), / 1 2 h — — — 1 de 1 · 2 h$/, 'ninguém informou: traço, nunca zero');
    await f.fill('#rtDe', '2026-09-01'); await f.fill('#rtAte', '2026-09-02'); await f.dispatchEvent('#rtAte', 'change'); await f.waitForSelector('#tpVazio');
    await f.fill('#rtDe', '2026-11-04'); await f.fill('#rtAte', '2026-11-10'); await f.dispatchEvent('#rtAte', 'change'); await f.waitForSelector('#tpEq'); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(300);
    { const m = await f.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, rola: [...document.querySelectorAll('#tpCard .tw')].some(t => t.scrollWidth > t.clientWidth + 1), txt: document.querySelector('#tpEq tbody tr').innerText, fora: [...document.querySelectorAll('#tpCard td')].filter(c => c.getBoundingClientRect().right > innerWidth).length })); assert.ok(m.sw <= m.iw && !m.rola && !m.fora, '390 px sem rolar: ' + JSON.stringify(m)); const rot = await f.evaluate(() => [...document.querySelectorAll('#tpEq tbody tr:first-child td')].map(c => getComputedStyle(c, '::before').content).join()); assert.match(rot, /Total[\s\S]*Conserto[\s\S]*Acompanhamento/); } await page.setViewportSize({ width: 1440, height: 1000 });
    ok('T5 resumo por equipamento, técnico e tipo: somas, % só de quem informou, não informaram e em aberto à parte; filtros');

    // T6
    const cena = async c => { await f.evaluate(() => { const D = Store.data; D.os = []; D.eventos = []; D.rotinas = []; D.rapidos = []; App.fr = { de: '', ate: '', tec: '' }; });
      for (const [i, o] of [['x1', {}], ['x2', { osId: '', eq: 'EQ05', tipo: 'melhoria', local: { x: 4, y: 5, ponto: 'p1' } }]]) await grava(c ? com(pac(i, o), 30, pac(i).editadoEm) : pac(i, o));
      await f.evaluate(() => { EqImp.gravarRotina({ a: 'rotina', id: 'rt1', d: '2026-11-10', tec: 'João', tecId: '', l: [{ id: '1', eq: 'EQ03', tipo: 'corretiva', min: 120, atId: 'x1' }, { id: '2', eq: 'EQ05', tipo: 'outros', min: 20 }] }); EqImp.gravarRapido({ a: 'manutencao', porte: 'rapido', id: 'rp', eq: 'EQ03', tec: 'João', ini: '2026-11-10T07:00', fim: '2026-11-10T07:05', dur: 5 }); ir('rot'); });
      const r = await f.evaluate(() => { const e = calcExports(Store.data); return { rot: ['rtEq', 'rtDia', 'rpEq', 'rpTec'].map(i => document.getElementById(i).innerText).join('\n'), kpi: document.querySelector('.rtk').innerText, e: JSON.stringify({ ...e, geradoEm: 0 }).replace(/OS-\d{8}-\w{4}/g, 'OS').replace(/"criadaEm":"[^"]*"/g, '') }; }); return r; };
    const sem = await cena(false), cc = await cena(true); assert.deepEqual(cc, sem, 'exports, Rotina do dia e rápidos iguais com e sem o conserto'); assert.match(sem.e, /"min":120/); assert.doesNotMatch(cc.e, /conserto/i); assert.match(sem.kpi, /2h20/);
    const f1 = await foto(); assert.equal(f1.mt, f0.mt, 'MTBF e MTTR do Paradas iguais'); assert.equal(f1.sv, f0.sv, 'schemaVersion igual');
    ok('T6 exports, MTTR/MTBF, Rotina do dia, rápidos e schemaVersion idênticos');

    // T7
    const cel = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); await vigia(cel); await cel.addInitScript(() => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('mm.tecId', '"9009"'); localStorage.setItem('mm.cfg', JSON.stringify({ linha: 'Linha Fictícia', maqs: [{ c: 'EQ1', n: 'Seladora' }], modos: [], pessoas: [], fonte: { cadRev: 5 }, rev: 8 })); }); await cel.clock.install({ time: new Date('2026-12-14T09:00:00-03:00') });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', x => x.accept()); await m.goto(base + 'linha'); await m.waitForFunction(() => window.VAC_GESTAO);
    await m.evaluate(async () => { const x = (id, o) => ({ id, eq: 'EQ1', eqn: 'Seladora ' + id, ini: '2026-12-14T06:00', fim: '2026-12-14T08:00', dur: 120, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva', acao: 'Troca', ...o });
      await VAC_GESTAO._gravar({ dia: '2026-12-14', equipeEm: '2026-12-14T11:00:00Z', equipe: { mt: [], rt: [], mm: [x('a1', { conserto: 30 }), x('a2', {}), x('a3', { conserto: 0 }), x('a4', { fim: '', dur: null, sit: 'pendente' }), x('a5', { porte: 'rapido', fim: '2026-12-14T06:05', dur: 5 }), x('a6', { conserto: 500 })] } }); localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-12-14T11:42:00Z', origem: 'qr' })); });
    await m.click('[data-m="ges"]'); await m.click('#gesTabEquipe'); const it = id => m.locator(`[data-ficha="mm:${id}"]`).innerText(), ficha = async id => { await m.click(`[data-ficha="mm:${id}"]`); const t = limpa(await m.locator('#gesFicha').innerText()); await m.click('#gesFichaFecha'); return t; };
    assert.match(limpa(await it('a1')), /120 min[\s\S]*conserto 30 min · acompanhamento 90 min/); assert.match(limpa(await it('a2')), /conserto não informado/); assert.doesNotMatch(await it('a5'), /conserto/); assert.doesNotMatch(await it('a4'), /conserto/);
    assert.match(await ficha('a1'), /Duração 120 min Conserto 30 min Acompanhamento 90 min/); assert.match(await ficha('a2'), /Duração 120 min Conserto não informado Acompanhamento —/); assert.match(await ficha('a3'), /Conserto 0 min Acompanhamento 120 min/); assert.match(await ficha('a6'), /Conserto não informado/); assert.match(await ficha('a4'), /Conserto — Acompanhamento —/); assert.doesNotMatch(await ficha('a5'), /Conserto/);
    await m.evaluate(() => VAC_LINHA.trocar()); await m.waitForFunction(() => window.VAC_GESTAO); await m.click('[data-m="man"]'); await m.waitForSelector('#novo'); await m.click('#eqBt'); await m.locator('#eqLista [data-pt="mm:a1"]').click(); assert.match(limpa(await m.locator('#ptFicha').innerText()), /Duração 120 min Conserto 30 min Acompanhamento 90 min/);
    ok('T7 Indicadores e Equipe mostram os três tempos; sem o dado, "não informado"; rápido não mostra');
    assert.deepEqual(erros, []); assert.deepEqual(externos, []); ok('T8 sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
