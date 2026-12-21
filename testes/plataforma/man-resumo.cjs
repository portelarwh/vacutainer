// Manutenção 0.8 (plataforma 3.2.45): tipo e condição do atendimento, tela Enviar (resumo do WhatsApp por horário ou por tipo, um tipo por vez, PDF
// consolidado), apagar com Desfazer / ⋮ / segurar o dedo, ajuste do iPhone e ditado por voz. Serve o próprio CELULAR/manutencao.html (sem plataforma).
// Demonstração, dados fictícios. O que prova:
//  R1. lista: seleção, botão fixo "Resumo WhatsApp" (hoje ou selecionados);
//  R2. tipo (4 botões) e condição (3 botões) no atendimento; atendimento antigo com parou=true aparece como linha parada; pacote leva tipo e cond;
//  R3. texto por horário (um tipo só): "Tipo · condição" em cada falha, totais por condição;
//  R4. texto por tipo (mais de um tipo é o padrão): tabela TIPO | QTD | MIN até 25 colunas, grupos, Planejado x Emergência; "Por horário" volta ao outro formato;
//  R5. um tipo por vez: mensagem só do tipo, ✓ nos enviados e avanço para o próximo; edição respeitada;
//  R6. envio: PDF + texto, só texto, PDF consolidado (resumo + uma página por atendimento);
//  R7. apagar: ⋮, segurar o dedo, aviso de já enviado, Desfazer devolve (com fotos);
//  R8. ditado por voz e o ajuste de data e hora do iPhone;
//  R9. nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }, { c: 'EQ3', n: 'Rotuladora de tubos longa demais' }, { c: 'EQ4', n: 'Etiquetadora' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: '', mfTxt: '', parou: false, ini: '2026-12-08T06:10', fim: '', sint: '', causa: '', acao: '', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: '', cond: '', criadoEm: '2026-12-08T06:10:00Z', enviado: false, ...o });
const ATS = [
  at('a1', { mf: 'M1', parou: true, cond: 'linha', tipo: 'emergencia', fim: '2026-12-08T06:55', sint: 'Sensor de nível sujo', causa: 'Resíduo', acao: 'Limpeza', osId: '4501234' }),
  at('a2', { eq: 'EQ2', tipo: 'corretiva', cond: 'equip', ini: '2026-12-08T09:00', fim: '2026-12-08T09:20', sint: 'Guia desalinhada', acao: 'Ajuste', pecas: 'Parafuso\nArruela' }),
  at('a3', { eq: 'EQ4', tipo: 'preventiva', cond: 'roda', ini: '2026-12-08T10:00', fim: '2026-12-08T10:30', sint: 'Lubrificação semanal' }),
  at('a4', { eq: 'EQ1', tipo: 'melhoria', cond: 'equip', ini: '2026-12-08T11:00', fim: '2026-12-08T12:00', sint: 'Sensor novo' }),
  at('a5', { tec: 'Maria', eq: 'EQ3', parou: true, cond: 'linha', tipo: 'emergencia', ini: '2026-12-08T13:30', fim: '2026-12-08T14:40', sint: 'Motor sem partida', sit: 'pendente' }),
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async (op = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive (2.5.0) vem ligado de fábrica; este teste não trata dele */
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
      await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
      // o Chromium tem SpeechRecognition nativo: o teste troca pelos dois nomes (com ou sem suporte)
      await ctx.addInitScript(voz => { const C = voz ? class { start() { setTimeout(() => { this.onresult({ results: [[{ transcript: 'ruído no cabeçote' }]] }); this.onend(); }, 20); } stop() {} } : undefined; for (const k of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, k, { value: C, configurable: true, writable: true }); }, !!op.voz);
      await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG, op.vazio ? [] : (op.ats || ATS)]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
      await p.goto(base + '/');
      return { ctx, p };
    };
    const tabela = t => t.split('```')[1].split('\n').filter(Boolean);

    // ---------- R1 · lista ----------
    const { p } = await novoCel();
    assert.match(await p.textContent('#bRes'), /Resumo WhatsApp · hoje \(5\)/, 'sem seleção, o botão fixo pega os de hoje');
    await p.check('[data-sel="a1"]'); assert.equal(await p.textContent('#barSel .selk b'), '1 selecionado'); assert.equal((await p.textContent('#bRes')).trim(), 'Enviar');
    await p.click('#selTodos'); assert.equal(await p.textContent('#barSel .selk b'), '5 selecionados');
    await p.click('#selTodos'); assert.match(await p.textContent('#bRes'), /hoje \(5\)/, 'Limpar seleção volta ao padrão');
    ok('lista: botão fixo "Resumo WhatsApp" (hoje), barra de seleção (2.26.0), Selecionar todos e limpar');

    // ---------- R2 · tipo e condição ----------
    await p.evaluate(() => { const a = AT.find(x => x.id === 'a4'); a.tipo = ''; a.cond = ''; a.parou = true; salvar(); render(); });
    if (await p.locator('#verTodos').count()) await p.click('#verTodos'); await p.click('[data-at="a4"]'); await p.waitForSelector('#tipo');
    assert.equal(await p.locator('#tipo button').count(), 4); assert.equal(await p.locator('#cond button').count(), 3);
    assert.equal(await p.locator('#tipo button.on').count(), 0, 'atendimento antigo: sem tipo, nada marcado'); assert.equal(await p.locator('#cond button.on').textContent().then(t => /Linha parada/.test(t)), true, 'parou=true antigo aparece como linha parada');
    await p.click('[data-tipo=melhoria]'); await p.click('[data-cond=equip]');
    let r = await p.evaluate(() => { const a = AT.find(x => x.id === 'a4'), P = pacote(a); return { tipo: a.tipo, cond: a.cond, parou: a.parou, P: { tipo: P.tipo, cond: P.cond, parou: P.parou }, falta: faltaEnvio(novo()) }; });
    assert.deepEqual(r.P, { tipo: 'melhoria', cond: 'equip', parou: false }); assert.equal(r.parou, false, 'só o equipamento parado: a linha não parou'); assert.ok(r.falta.includes('tipo do atendimento') && r.falta.includes('durante o serviço'), 'enviar à plataforma exige tipo e condição');
    await p.click('[data-tipo=melhoria]'); assert.equal(await p.evaluate(() => AT.find(x => x.id === 'a4').tipo), '', 'tocar de novo desmarca'); await p.click('[data-tipo=melhoria]');
    ok('tipo (4 botões) e condição (3): antigo parou=true aparece como linha parada; pacote leva tipo/cond; plataforma exige os dois');

    // ---------- R3 · por horário (um tipo só) ----------
    await p.goto(base + '/'); if (await p.locator('#verTodos').count()) await p.click('#verTodos'); await p.check('[data-sel="a1"]'); await p.check('[data-sel="a5"]'); await p.click('#bRes'); await p.waitForSelector('#rtxt');
    let t = await p.inputValue('#rtxt'), L = t.split('\n');
    assert.equal(await p.locator('#rso').count(), 0, 'um tipo só: sem escolha por tipo'); assert.equal(L[0], '🔧 *MANUTENÇÃO · Linha 3*'); assert.equal(L[1], '📅 08/12/2026 · 2 atendimentos'); assert.equal(L[2], 'Tec: João, Maria', 'Tec logo abaixo da data');
    assert.ok(tabela(t).every(x => x.length <= 25)); assert.match(tabela(t)[0], /^EQUIPAMENTO +\| MIN$/); assert.match(tabela(t).at(-1), /^TOTAL +\| +115$/);
    assert.match(t, /\*FALHAS\*\n1\) 🔴 \*Seladora 2\* · 06h10 às 06h55 🛑\nEmergência · linha parada\nSensor de nível sujo\n2\) 🔴 \*Rotuladora de tubos longa demais\* · 13h30 às 14h40 🛑\nEmergência · linha parada\nMotor sem partida/);
    assert.match(t, /⏱ \*Total: 1h55\*\n🛑 Linha parada: 1h55\nPlanejado: 0% · Emergência: 100%\n✅ 1 concluído · ⏳ 1 pendente\n📎 PDF em anexo$/);
    ok('um tipo só: padrão por horário, "Tipo · condição" em cada falha, totais por condição, Planejado 0% x Emergência 100%');

    // ---------- R4 · por tipo (padrão com mais de um tipo) ----------
    const { p: q } = await novoCel(); await q.click('#bRes'); await q.waitForSelector('#rtxt'); t = await q.inputValue('#rtxt');
    assert.deepEqual(tabela(t), ['TIPO       | QTD | MIN', 'Emergência |   2 | 115', 'Corretiva  |   1 |  20', 'Preventiva |   1 |  30', 'Melhoria   |   1 |  60', '----------------------', 'TOTAL      |   5 | 225']);
    assert.match(t, /🔴 \*EMERGÊNCIA\* · 2 · 1h55\n• \*Seladora 2\* · 06h10 às 06h55 🛑\nSensor de nível sujo\n• \*Rotuladora de tubos longa demais\* · 13h30 às 14h40 🛑\nMotor sem partida\n\n🟠 \*CORRETIVA\* · 1 · 20 min\n• \*Encaixadora\* · 09h às 09h20 ⏸\nGuia desalinhada\n\n🔵 \*PREVENTIVA\* · 1 · 30 min\n• \*Etiquetadora\* · 10h às 10h30 ▶\nLubrificação semanal\n\n🟢 \*MELHORIA\* · 1 · 1h\n• \*Seladora 2\* · 11h às 12h ⏸\nSensor novo/);
    assert.match(t, /⏱ \*Total: 3h45\*\n🛑 Linha parada: 1h55 · ⏸ Equipamento: 1h20 · ▶ Rodando: 30 min\nPlanejado: 49% · Emergência: 51%\n✅ 4 concluídos · ⏳ 1 pendente/);
    await q.click('[data-o=hora]'); t = await q.inputValue('#rtxt'); assert.match(tabela(t)[0], /^EQUIPAMENTO/); assert.match(t, /\*FALHAS\*\n1\) 🔴 \*Seladora 2\*/);
    await q.click('[data-o=tipo]'); assert.match(await q.inputValue('#rtxt'), /^🔧[\s\S]*TIPO       \| QTD/);
    ok('mais de um tipo: padrão por tipo (tabela TIPO | QTD | MIN em 22 colunas, grupos, 3 condições, Planejado 49% x Emergência 51%); "Por horário" troca e volta');

    // ---------- R5 · um tipo por vez ----------
    await q.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { (window.__sh = window.__sh || []).push({ n: d.files[0].name, text: d.text }); }; });
    await q.click('[data-so=emergencia]'); t = await q.inputValue('#rtxt'); L = t.split('\n');
    assert.equal(L[0], '🔴 *EMERGÊNCIA · Linha 3*'); assert.equal(L[1], '📅 08/12/2026 · 2 atendimentos'); assert.ok(!/Planejado/.test(t) && !/Corretiva|Melhoria/.test(t), 'só o tipo escolhido'); assert.match(tabela(t)[0], /^EQUIPAMENTO/);
    await q.fill('#rtxt', t + '\nObs minha'); await q.locator('#rtxt').dispatchEvent('input');
    await q.evaluate(() => { window.__cp = []; Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__cp.push(t); } }, configurable: true }); });
    await q.click('#rWaPdf'); await q.waitForFunction(() => window.__sh && window.__sh.length === 1); const s1 = await q.evaluate(() => window.__sh[0]);
    const cp = await q.evaluate(() => window.__cp); assert.equal(cp.length, 1, 'o texto é copiado antes de compartilhar'); assert.match(cp[0], /Obs minha$/); assert.match(await q.locator('.toast').first().innerText(), /texto está copiado/); assert.equal(await q.locator('.toast .tact').first().innerText(), 'Enviar o texto');
    assert.equal(s1.n, '2026-12-08_MANUT. L3_2 ATEND_EMERG.pdf'); assert.match(s1.text, /Obs minha$/, 'o texto editado vai junto');
    await q.waitForFunction(() => /Próximo/.test(document.body.textContent) || document.querySelector('#rso .chip.on[data-so=corretiva]'));
    assert.equal(await q.locator('#rso .chip.on').getAttribute('data-so'), 'corretiva', 'avança para o próximo tipo'); assert.match(await q.locator('#rso [data-so=emergencia]').textContent(), /^✓/, '✓ no já enviado');
    assert.match(await q.inputValue('#rtxt'), /^🟠 \*CORRETIVA · Linha 3\*/);
    ok('um tipo por vez: mensagem e PDF só do tipo, texto editado respeitado, ✓ no enviado e avanço para o próximo');

    // ---------- R6 · envio ----------
    await q.click('[data-so=""]'); await q.fill('#rtxt', 'MEU TEXTO\n📎 PDF em anexo'); await q.locator('#rtxt').dispatchEvent('input');
    let dlg = 0; q.removeAllListeners('dialog'); q.on('dialog', d => { dlg++; d.dismiss(); }); await q.click('[data-o=hora]'); assert.equal(dlg, 1, 'trocar com edição pergunta'); assert.equal(await q.inputValue('#rtxt'), 'MEU TEXTO\n📎 PDF em anexo'); q.removeAllListeners('dialog'); q.on('dialog', d => d.accept());
    await q.route('https://wa.me/**', rt => rt.fulfill({ status: 200, contentType: 'text/html', body: '<title>wa</title>' }));
    const [rq] = await Promise.all([q.waitForRequest(/wa\.me/), q.click('#rWaTxt')]); assert.equal(decodeURIComponent(rq.url().split('?text=')[1]), 'MEU TEXTO', 'só texto: sem a linha do PDF');
    await q.goto(base + '/'); // o wa.me tirou a página do app
    const pdf = await q.evaluate(async () => { const f = await arquivoPdfLista(AT.slice()), u = new Uint8Array(await f.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return { n: f.name, pg: (s.match(/\/Type\s*\/Page(?![s\w])/g) || []).length, resumo: s.includes('Resumo de manuten'), tec: s.includes('Tec: Jo'), total: s.includes('Total: 3h45'), plan: s.includes('Planejado: 49%'), tipo: s.includes('Emerg\xeancia') }; });
    assert.equal(pdf.pg, 6, 'resumo + 5 atendimentos'); assert.equal(pdf.n, '2026-12-08_MANUT. L3_5 ATEND.pdf'); assert.ok(pdf.resumo && pdf.tec && pdf.total && pdf.plan && pdf.tipo);
    ok('só texto abre o wa.me sem "PDF em anexo"; PDF consolidado: 6 páginas (resumo + 5), tipos, condição e Planejado 49%');

    // ---------- R7 · apagar ----------
    const { p: d } = await novoCel({ ats: ATS.map(a => a.id === 'a2' ? { ...a, enviado: true } : a) });
    let msg = ''; d.removeAllListeners('dialog'); d.on('dialog', x => { msg = x.message(); x.accept(); });
    await d.click('[data-mais="a2"]'); await d.waitForSelector('#folhaAt'); assert.ok(await d.locator('#fApagar').isVisible()); await d.click('#fApagar');
    assert.match(msg, /Encaixadora/); assert.match(msg, /Já foi enviado à plataforma\. Apagar aqui NÃO apaga a OS lá/, 'aviso de já enviado'); await d.waitForFunction(() => !document.querySelector('[data-at="a2"]')); assert.equal(await d.evaluate(() => AT.length), 4);
    assert.match(await d.locator('.toast').textContent(), /Atendimento apagado[\s\S]*Desfazer/); await d.click('.toast .tact'); await d.waitForSelector('[data-at="a2"]'); assert.equal(await d.evaluate(() => AT.length), 5, 'Desfazer devolve');
    await d.locator('[data-at="a3"]').scrollIntoViewIfNeeded(); await d.evaluate(() => scrollBy(0, 120)); const bb = await d.locator('[data-at="a3"]').boundingBox(); await d.mouse.move(bb.x + 40, bb.y + 20); await d.mouse.down(); await d.waitForTimeout(800); await d.mouse.up();
    await d.waitForSelector('#folhaAt'); assert.match(await d.locator('#folhaAt h3').textContent(), /Etiquetadora/); assert.match(d.url(), /#?$|\/$/, 'segurar não abriu o atendimento'); await d.click('#fFecha'); assert.equal(await d.locator('#folhaAt').count(), 0);
    await d.click('[data-at="a3"]'); await d.waitForSelector('#tipo'); ok('apagar: ⋮ e segurar o dedo abrem a folha; já enviado avisa que a OS continua; Desfazer devolve; toque normal abre');

    // ---------- R8 · voz e iPhone ----------
    const { p: v } = await novoCel({ voz: true, vazio: true });
    await v.click('#novo'); await v.waitForSelector('#sint'); assert.equal(await v.locator('[data-mic]').count(), 4, 'um 🎤 em cada campo de texto (sem as peças, que têm o próprio 🎤 por linha)');
    await v.click('[data-mic=sint]'); await v.waitForFunction(() => document.querySelector('#sint').value); assert.equal(await v.inputValue('#sint'), 'Ruído no cabeçote');
    await v.click('[data-mic=obs]'); await v.waitForFunction(() => document.querySelector('#obs').value); await v.click('[data-mic=obs]'); await v.waitForFunction(() => document.querySelector('#obs').value.includes('ruído'));
    assert.equal(await v.inputValue('#obs'), 'Ruído no cabeçote ruído no cabeçote', 'Observação: falas em sequência'); assert.equal(await v.evaluate(() => AT[0].sint), 'Ruído no cabeçote');
    const { p: sem } = await novoCel({ vazio: true }); await sem.click('#novo'); await sem.waitForSelector('#sint'); assert.equal(await sem.locator('[data-mic]').count(), 0, 'sem suporte do navegador, sem botão');
    assert.ok(app.toString().includes('@supports (-webkit-touch-callout:none){input[type=datetime-local].in'), 'ajuste de data e hora só para iPhone'); assert.equal(await sem.evaluate(() => getComputedStyle(document.querySelector('#ini')).fontSize), '18px', 'Android/Chrome: campo de data e hora como os outros campos (escala de fontes 2.42.0: 18 px)');
    ok('ditado por voz nos 4 campos de texto (sem suporte, sem botão); ajuste de data e hora só dentro de @supports do iPhone, Android igual');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
