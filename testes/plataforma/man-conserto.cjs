// MAN-TEMPO · dois tempos no atendimento (pedido do responsável, 22/12/2026), lado do celular. App Manutenção sozinho, dados fictícios. Prova:
//  C1 total 2h + conserto 30 min = acompanhamento 1h30, num toque; o pacote leva ini, fim e dur como antes e `conserto` a mais;
//  C2 "Todo o tempo" acompanha a mudança do total; zero ("Só acompanhei") é resposta; tocar de novo desfaz; só opções menores que o total;
//  C3 "Outro": minutos livres; maior que o total não entra e a tela explica;
//  C4 início ou fim mudam depois e o conserto não cabe: avisa, pede de novo, e o pacote sai sem conserto;
//  C5 não informado não vira zero nem "todo o tempo" e não impede salvar nem enviar; o passo 3 lembra e um toque preenche;
//  C6 atendimento passando da meia-noite; em aberto (sem fim); rápido (sem a pergunta);
//  C7 rascunho antigo aberto na versão nova: pacote idêntico ao de antes;
//  C8 PDF, imagem, prévia e WhatsApp mostram os três tempos; totais do resumo com os que não informaram; tempo do dia (Rotina) igual;
//  C9 360 e 390 px, claro e escuro: sem rolagem lateral, alvos de toque com 44 px ou mais; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), html = H.text('celular/manutencao'), JSPDF = H.text('biblioteca/jspdf'), ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
// rascunho como a versão anterior gravava: sem nenhuma chave do conserto
const at = (id, o) => ({ id, tec: 'João', tecId: '9002', eq: 'EQ1', osm: false, osmNum: '', eqNovo: false, eqTxt: '', eqOnde: '', mf: 'M1', mfTxt: '', parou: false, ini: '2026-12-08T06:00', fim: '2026-12-08T08:00', sint: 'Sensor sujo', causa: '', acao: 'Limpeza', pecas: '', sit: 'concluida', comPend: false, motivoPend: '', pontos: [], troca: false, pecasT: [], obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'equip', criadoEm: '2026-12-08T06:00:00Z', enviado: true, atualizadoEm: '2026-12-08T08:01:00.000Z', ...o });
const ANTIGO = { a: 'manutencao', v: 1, id: 'v1', editadoEm: '2026-12-08T08:01:00.000Z', apId: 'v1', eq: 'EQ1', eqn: 'Seladora 2', mf: 'M1', mfn: 'Sensor', parou: false, tipo: 'corretiva', cond: 'equip', ini: '2026-12-08T06:00', fim: '2026-12-08T08:00', dur: 120, sint: 'Sensor sujo', causa: '', acao: 'Limpeza', pecas: [], pecasT: [], pontos: [], comPend: false, motivoPend: '', sit: 'concluida', tec: 'João', tecId: '9002', obs: '', osId: '', fotos: [], cr: 1, cadRev: null };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const abre = async (ats, o = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', ...o });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
      await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
      await ctx.addInitScript(([c, a, t]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(c)); localStorage.setItem('mm.atend', JSON.stringify(a)); localStorage.setItem('linha.tema', JSON.stringify(t)); } }, [CFG, ats, o.tema || 'escuro']);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base); await p.waitForSelector('#novo'); return p;
    };
    const irAt = async (p, id, passo = 2) => { await p.evaluate(i => { location.hash = '#at/' + i; }, id); await p.waitForSelector('#steps'); await p.click(`[data-passoir="${passo}"]`); };
    const pac = (p, id) => p.evaluate(i => MM.pacote(AT.find(a => a.id === i), CFG, AT), id);
    const linha = p => p.locator('#consTxt').innerText(), chips = p => p.locator('#cons [data-cons]').evaluateAll(L => L.map(b => b.dataset.cons));
    const muda = async (p, sel, v) => { await p.fill(sel, v); await p.locator(sel).dispatchEvent('change'); };

    // C7 · antes de tocar em qualquer coisa
    const p = await abre([at('v1'), at('v2', { ini: '2026-12-08T09:00', fim: '2026-12-08T09:20', tipo: 'melhoria', cond: 'roda' })]);
    await irAt(p, 'v1'); await p.waitForSelector('#cons');
    assert.equal(JSON.stringify(await pac(p, 'v1')), JSON.stringify(ANTIGO), 'pacote do rascunho antigo: byte a byte o de antes');
    assert.deepEqual(await p.evaluate(() => [AT[0].enviado, 'conserto' in AT[0], AT[0].atualizadoEm]), [true, false, '2026-12-08T08:01:00.000Z'], 'abrir não altera nem volta a enviar');
    ok('C7 rascunho antigo abre na versão nova sem mudar: pacote idêntico, continua enviado');

    // C1
    assert.match(await linha(p), /Total 2h · Conserto não informado/);
    assert.deepEqual(await chips(p), ['tudo', '0', '15', '30', '45', '60', 'outro']);
    await p.click('#cons [data-cons="30"]');
    assert.equal((await linha(p)).trim(), 'Total 2h · Conserto 30 min · Acompanhamento 1h30'); assert.equal(await p.getAttribute('#cons [data-cons="30"]', 'aria-pressed'), 'true');
    let P = await pac(p, 'v1'); assert.deepEqual([P.ini, P.fim, P.dur, P.conserto], ['2026-12-08T06:00', '2026-12-08T08:00', 120, 30]); assert.ok(!('acomp' in P) && !('acompanhamento' in P), 'acompanhamento nunca é gravado');
    { const { conserto, editadoEm, ...r } = P, { editadoEm: e0, ...r0 } = ANTIGO; assert.deepEqual(r, r0, 'fora o conserto, o pacote é o mesmo'); assert.ok(editadoEm > e0, 'a revisão fica mais nova'); }
    assert.equal(await p.evaluate(() => AT[0].enviado), false, 'volta à lista do Enviar'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mm.atend'))[0].conserto), 30, 'guardado no celular');
    ok('C1 total 2h, conserto 30 min num toque, acompanhamento 1h30; pacote ganha só `conserto`');

    // C2
    await p.click('#cons [data-cons="tudo"]'); assert.equal((await linha(p)).trim(), 'Total 2h · Conserto 2h · Acompanhamento 0 min'); assert.equal((await pac(p, 'v1')).conserto, 120);
    await p.click('[data-dur="180"]'); assert.equal((await pac(p, 'v1')).conserto, 180, 'todo o tempo acompanha o total'); assert.match(await linha(p), /Total 3h · Conserto 3h/);
    await p.click('#cons [data-cons="0"]'); assert.equal((await linha(p)).trim(), 'Total 3h · Conserto 0 min · Acompanhamento 3h'); assert.equal((await pac(p, 'v1')).conserto, 0, 'zero é resposta');
    assert.match(await p.textContent('#cons [data-cons="0"]'), /Só acompanhei/);
    await p.click('#cons [data-cons="0"]'); assert.equal('conserto' in (await pac(p, 'v1')), false, 'tocar de novo desfaz'); assert.match(await linha(p), /Conserto não informado/);
    await p.click('[data-dur="30"]'); assert.deepEqual(await chips(p), ['tudo', '0', '15', 'outro'], 'só opções menores que o total'); await p.click('[data-dur="120"]');
    ok('C2 "Todo o tempo" segue o total; "Só acompanhei" = 0; tocar de novo desfaz; opções só menores que o total');

    // C3
    await p.click('#cons [data-cons="outro"]'); await p.waitForSelector('#consMin'); await p.fill('#consMin', '37'); assert.equal((await pac(p, 'v1')).conserto, 37); assert.match(await linha(p), /Conserto 37 min · Acompanhamento 1h23/);
    await p.fill('#consMin', '150'); assert.match(await p.innerText('#consErro'), /2h30[\s\S]*maior que o total \(2h\)/); assert.equal('conserto' in (await pac(p, 'v1')), false, 'maior que o total não entra');
    await p.fill('#consMin', '10.5'); assert.equal('conserto' in (await pac(p, 'v1')), false, 'só minutos inteiros'); await p.fill('#consMin', '120'); assert.equal((await pac(p, 'v1')).conserto, 120, 'igual ao total vale'); assert.equal(await p.locator('#consErro').isVisible(), false);
    await p.fill('#consMin', '37'); await p.click('#bProx'); await p.waitForSelector('#acao'); assert.equal((await pac(p, 'v1')).conserto, 37, 'digitar e continuar direto não perde o valor'); await p.click('[data-passoir="2"]'); assert.equal(await p.inputValue('#consMin'), '37', 'o valor livre volta à tela');
    ok('C3 Outro: 37 min; 2h30 num total de 2h é recusado com explicação');

    await p.click('#cons [data-cons="outro"]'); await p.click('#cons [data-cons="outro"]'); await p.fill('#consMin', '150'); assert.ok(await p.locator('#consErro').isVisible()); await p.click('[data-dur="180"]'); assert.equal(await p.locator('#consErro').isVisible(), false, 'aviso do total anterior sai quando o total muda'); await p.click('[data-dur="120"]'); assert.equal(await p.locator('#consErro').isVisible(), false);
    // C4
    await p.click('#cons [data-cons="60"]'); await p.click('[data-dur="45"]'); assert.match(await p.innerText('#consErro'), /1h[\s\S]*maior que o total \(45 min\)[\s\S]*Informe de novo/); assert.match(await linha(p), /Total 45 min · Conserto não informado/);
    assert.equal(await p.locator('#cons .on').count(), 0); assert.equal('conserto' in (await pac(p, 'v1')), false, 'conserto que não cabe não vai no pacote');
    await p.click('#cons [data-cons="15"]'); assert.equal(await p.locator('#consErro').isVisible(), false); assert.match(await linha(p), /Conserto 15 min · Acompanhamento 30 min/);
    await p.click('[data-tm="fim"]'); await muda(p, '#fim', '2026-12-08T06:10'); assert.match(await p.innerText('#consErro'), /maior que o total \(10 min\)/, 'mudar o fim também avisa');
    await muda(p, '#fim', '2026-12-08T08:00'); await p.click('#cons [data-cons="60"]'); await muda(p, '#ini', '2026-12-08T07:30'); assert.match(await p.innerText('#consErro'), /maior que o total \(30 min\)/, 'mudar o início também avisa');
    await muda(p, '#fim', '2026-12-08T07:00'); assert.equal('conserto' in (await pac(p, 'v1')), false, 'fim antes do início: sem conserto'); assert.equal(await p.locator('#cons [data-cons]').count(), 0);
    ok('C4 início ou fim mudam e o conserto não cabe: avisa, pede de novo e não envia o valor');

    // C6
    await muda(p, '#ini', '2026-12-07T23:15'); await muda(p, '#fim', '2026-12-08T01:15'); await p.click('#cons [data-cons="30"]'); assert.equal((await linha(p)).trim(), 'Total 2h · Conserto 30 min · Acompanhamento 1h30', 'meia-noite'); P = await pac(p, 'v1'); assert.deepEqual([P.dur, P.conserto], [120, 30]);
    await muda(p, '#fim', ''); assert.equal(await p.locator('#cons [data-cons]').count(), 0); assert.match(await p.innerText('#cons'), /duração/i, 'em aberto: pede a duração antes'); P = await pac(p, 'v1'); assert.equal(P.dur, null); assert.equal('conserto' in P, false, 'em aberto não leva conserto');
    await p.click('[data-tm="dur"]'); await muda(p, '#ini', '2026-12-08T06:00'); await p.click('[data-dur="15"]'); await p.click('#cons [data-cons="tudo"]');
    await p.click('[data-passoir="1"]'); await p.click('[data-porte="rapido"]'); await p.click('[data-passoir="2"]'); assert.equal(await p.locator('#cons').count(), 0, 'rápido não pergunta'); assert.equal('conserto' in (await pac(p, 'v1')), false);
    await p.click('[data-passoir="1"]'); await p.click('[data-porte=""]'); await p.click('[data-passoir="2"]'); assert.equal(await p.getAttribute('#cons [data-cons="tudo"]', 'aria-pressed'), 'true', 'voltar a Com intervenção guarda a resposta'); await p.click('[data-dur="120"]'); await p.click('#cons [data-cons="tudo"]');
    ok('C6 passa da meia-noite; em aberto pede a duração e não leva conserto; rápido não pergunta');

    // C5
    assert.deepEqual(await p.evaluate(() => MM.faltas(AT[0])), [], 'não informado não é falta'); await p.click('#bProx'); await p.waitForSelector('#consLem'); assert.ok(await p.locator('#consLem').isVisible()); assert.match(await p.innerText('#consLem'), /Quanto tempo foi conserto/); assert.match(await p.innerText('#resumo'), /Conserto não informado/);
    await p.click('#bSalvar'); await p.waitForSelector('#novo'); assert.match(await p.locator('.toast').last().innerText(), /Completo[\s\S]*Conserto não informado/); await p.locator('.toast .tact').last().click(); await p.waitForSelector('#cons'); assert.ok(await p.locator('#cons').isVisible(), 'Informar abre o passo 2');
    await p.click('[data-passoir="3"]'); await p.click('#consLem [data-cons="30"]'); assert.equal(await p.locator('#consLem').count(), 0, 'um toque preenche e o lembrete some'); assert.match(await p.innerText('#resumo'), /Conserto 30 min · Acompanhamento 1h30/);
    await p.click('#bSalvar'); await p.waitForSelector('#novo'); assert.doesNotMatch(await p.locator('.toast').last().innerText(), /Conserto não informado/);
    await irAt(p, 'v2', 3); await p.click('[data-s3="pend"]'); assert.equal(await p.locator('#consLem').count(), 0, 'pendente: sem lembrete'); await p.click('[data-s3="conc"]'); assert.equal(await p.locator('#consLem').count(), 1);
    ok('C5 não informado salva e envia; o passo 3 lembra só no concluído e um toque preenche');

    // C8
    const s = await p.evaluate(async () => { const L = AT.slice().sort((a, b) => a.ini < b.ini ? -1 : 1), t = async x => { const u = new Uint8Array(await (await gerarPdfLista(x)).arrayBuffer()); let o = ''; for (const c of u) o += String.fromCharCode(c); return o; };
      return { completo: txtResumo(L, { fmt: 'completo' }).txt, resumo: txtResumo(L, { fmt: 'resumo' }).txt, sem: txtResumo([AT.find(a => a.id === 'v2')], { fmt: 'completo' }).txt, pdf1: await t([AT.find(a => a.id === 'v1')]), pdf2: await t(L), html: relHtml(relModelo(AT.find(a => a.id === 'v1')), [], false, 'v1'), dur: AT.map(a => MM.duracao(a)), png: (await pngRelatorio(AT.find(a => a.id === 'v1'))).size }; });
    assert.match(s.completo, /Conserto 30 min · Acompanhamento 1h30/); assert.match(s.completo, /Conserto não informado/); assert.match(s.completo, /Total: 2h20/, 'total igual');
    assert.match(s.resumo, /Conserto: 30 min · Acompanhamento: 1h30 \(1 não informou\)/); assert.doesNotMatch(s.sem, /Conserto: 0|Conserto 0/, 'não informado nunca vira zero');
    for (const x of [s.pdf1, s.pdf2]) assert.match(x, /Conserto 30 min · Acompanhamento 1h30/, 'PDF'); assert.match(s.pdf2, /Conserto n.o informado/); assert.match(s.html, /Total 2h · Conserto 30 min · Acompanhamento 1h30/); assert.ok(s.png > 5000);
    assert.deepEqual(s.dur, [120, 20]); const dia = await p.evaluate(() => { location.hash = '#rot'; return new Promise(r => setTimeout(() => r(document.body.innerText), 400)); }); assert.match(dia, /2h20/, 'tempo do dia: o total, não o conserto');
    ok('C8 PDF, prévia, imagem e WhatsApp mostram os três tempos; Rotina do dia segue com o total');

    // C9
    for (const tema of ['claro', 'escuro']) for (const w of [360, 390]) { const q = await abre([at('v1', { conserto: 30 })], { viewport: { width: w, height: 780 }, tema }); await irAt(q, 'v1');
      for (const alvo of ['30', 'outro']) { if (alvo === 'outro') await q.click('#cons [data-cons="outro"]');
        const m = await q.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, h: [...document.querySelectorAll('#cons button,#cons input')].map(b => { const r = b.getBoundingClientRect(); return [Math.round(r.height), Math.round(r.width), Math.round(r.right)]; }), corta: [...document.querySelectorAll('#cons button')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent), fs: Math.min(...[...document.querySelectorAll('#cons *')].map(e => parseFloat(getComputedStyle(e).fontSize))) }));
        assert.ok(m.sw <= m.iw && m.h.every(x => x[2] <= m.iw), tema + ' ' + w + ': cabe'); assert.ok(m.h.length && m.h.every(x => x[0] >= 44 && x[1] >= 44), tema + ' ' + w + ': toque ' + JSON.stringify(m.h)); assert.deepEqual(m.corta, []); assert.ok(m.fs >= 14, 'letra de 14 px ou mais'); }
      await q.context().close(); }
    ok('C9 360 e 390 px, claro e escuro: cabe e os toques têm 44 px ou mais');
    assert.deepEqual(erros, []); assert.deepEqual(externos, []); ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
