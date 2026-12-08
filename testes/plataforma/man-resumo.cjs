// Manutenção 0.7 (plataforma 3.2.44): resumo para o WhatsApp, PDF consolidado e ditado por voz no app de celular do técnico.
// Serve o próprio CELULAR/manutencao.html (sem plataforma). Demonstração, dados fictícios. O que prova:
//  R1. seleção na lista (um, todos, limpar) e barra "Resumo WhatsApp (n)";
//  R2. texto Resumo: cabeçalho, "Tec:" logo abaixo da data, tabela monoespaçada de até 25 colunas, falhas com horário e sintoma, totais;
//      atendimento em andamento fica fora do total (ausência não é zero); Completo traz causa, ação, peças e OS;
//  R3. texto editável: a edição vale no envio; trocar de formato com edição pede confirmação;
//  R4. "WhatsApp · PDF + texto" compartilha um PDF consolidado com o texto; só texto abre o wa.me sem a linha do PDF;
//  R5. PDF consolidado: resumo na primeira página, uma página por atendimento, nome do arquivo, um atendimento sai igual ao de sempre;
//  R6. ditado por voz: botão 🎤 só com suporte do navegador; o texto entra no campo e é gravado.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/manutencao.html'));
const ok = m => console.log('ok ' + m);
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }, { c: 'EQ3', n: 'Rotuladora de tubos longa demais' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
const at = (id, o) => ({ id, tec: '', tecId: '', eq: 'EQ1', mf: '', mfTxt: '', parou: false, ini: '2026-12-08T06:10', fim: '', sint: '', causa: '', acao: '', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', criadoEm: '2026-12-08T06:10:00Z', enviado: false, ...o });
const ATS = [
  at('a1', { tec: 'João', mf: 'M1', parou: true, fim: '2026-12-08T06:55', sint: 'Sensor de nível sujo', causa: 'Resíduo', acao: 'Limpeza', osId: '4501234' }),
  at('a2', { tec: 'João', eq: 'EQ2', ini: '2026-12-08T09:00', fim: '2026-12-08T09:20', sint: 'Guia desalinhada', acao: 'Ajuste', pecas: 'Parafuso\nArruela' }),
  at('a3', { tec: 'Maria', eq: 'EQ3', parou: true, ini: '2026-12-08T13:30', fim: '2026-12-08T14:40', sint: 'Motor sem partida', sit: 'pendente' }),
  at('a4', { eq: 'EQ1', ini: '2026-12-08T15:00', sit: 'pendente' }),
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async (op = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
      await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
      // o Chromium tem SpeechRecognition nativo: o teste troca pelos dois nomes (com ou sem suporte)
      await ctx.addInitScript(voz => { const C = voz ? class { start() { setTimeout(() => { this.onresult({ results: [[{ transcript: 'ruído no cabeçote' }]] }); this.onend(); }, 20); } stop() {} } : undefined; for (const k of ['SpeechRecognition', 'webkitSpeechRecognition']) Object.defineProperty(window, k, { value: C, configurable: true, writable: true }); }, !!op.voz);
      await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG, op.vazio ? [] : ATS]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/');
      return { ctx, p };
    };

    // ---------- R1 · seleção ----------
    const { p } = await novoCel();
    assert.equal(await p.locator('#bRes').count(), 0, 'sem seleção, sem barra');
    await p.check('[data-sel="a1"]'); assert.match(await p.textContent('#bRes'), /Resumo WhatsApp \(1\)/);
    await p.click('#selTodos'); assert.match(await p.textContent('#bRes'), /\(4\)/);
    await p.click('#selTodos'); assert.equal(await p.locator('#bRes').count(), 0, 'Limpar seleção tira a barra');
    await p.click('#selTodos'); await p.click('#bRes'); await p.waitForSelector('#rtxt');
    ok('seleção: um, todos e limpar; barra "Resumo WhatsApp (n)"');

    // ---------- R2 · texto ----------
    const t = await p.inputValue('#rtxt'), L = t.split('\n');
    assert.equal(L[0], '🔧 *MANUTENÇÃO · Linha 3*'); assert.equal(L[1], '📅 08/12/2026 · 4 atendimentos'); assert.equal(L[2], 'Tec: João, Maria', 'Tec logo abaixo da data');
    const bloco = t.split('```')[1].split('\n').filter(Boolean);
    assert.ok(bloco.every(x => x.length <= 25), 'tabela com até 25 colunas: ' + bloco.map(x => x.length));
    assert.deepEqual(bloco.slice(0, 3), ['EQUIPAMENTO         | MIN', 'Seladora 2          |  45', 'Encaixadora         |  20']);
    assert.ok(bloco.some(x => /^Seladora 2 +\| +-$/.test(x)), 'em andamento: "-" na tabela, não 0'); assert.match(bloco[bloco.length - 1], /^TOTAL +\| +135$/);
    assert.match(t, /1\) \*Seladora 2\* · 06h10 às 06h55 🛑\nSensor de nível sujo\n2\) \*Encaixadora\* · 09h às 09h20\nGuia desalinhada/);
    assert.match(t, /4\) \*Seladora 2\* · 15h · em andamento\n\n/); assert.match(t, /⏱ \*Total: 2h15\* \(1 em aberto, fora do total\)/); assert.match(t, /🛑 Parou a linha: 1h55/); assert.match(t, /✅ 2 concluídos · ⏳ 2 pendentes\n📎 PDF em anexo$/);
    assert.ok(!t.includes('OS 4501234') && !t.includes('Causa'), 'o resumo não traz OS nem causa');
    await p.click('[data-m=completo]'); const c = await p.inputValue('#rtxt');
    assert.match(c, /\*1\) Seladora 2\* · OS 4501234\n🕒 06h10 às 06h55 · 45 min 🛑 parou a linha\n\*Falha:\* Sensor\n\*Sintoma:\* Sensor de nível sujo\n\*Causa:\* Resíduo\n\*Ação:\* Limpeza\n✅ Concluído/);
    assert.match(c, /\*Peças:\* Parafuso, Arruela/); assert.match(c, /🕒 15h · em andamento\n⏳ Pendente/);
    ok('texto Resumo e Completo: Tec abaixo da data, tabela de 25 colunas, em andamento fora do total (135 min), OS só no Completo');

    // ---------- R3 · edição ----------
    await p.click('[data-m=resumo]'); await p.fill('#rtxt', 'MEU TEXTO\n📎 PDF em anexo'); await p.locator('#rtxt').dispatchEvent('input');
    let dlg = 0; p.removeAllListeners('dialog'); p.on('dialog', d => { dlg++; d.dismiss(); });
    await p.click('[data-m=completo]'); assert.equal(dlg, 1, 'trocar de formato com edição pergunta'); assert.equal(await p.inputValue('#rtxt'), 'MEU TEXTO\n📎 PDF em anexo', 'recusou: a edição fica');
    p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
    ok('texto editável; trocar de formato com edição pede confirmação e respeita o "não"');

    // ---------- R4 · envio ----------
    await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async d => { window.__sh = { n: d.files[0].name, t: d.files[0].type, sz: d.files[0].size, text: d.text }; }; });
    await p.click('#rWaPdf'); await p.waitForFunction(() => window.__sh); const sh = await p.evaluate(() => window.__sh);
    assert.equal(sh.n, 'Manutencao_Linha-3_2026-12-08_4-atendimentos.pdf'); assert.equal(sh.t, 'application/pdf'); assert.ok(sh.sz > 2000); assert.equal(sh.text, 'MEU TEXTO\n📎 PDF em anexo', 'o texto editado vai junto');
    await p.route('https://wa.me/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>wa</title>' }));
    const [rq] = await Promise.all([p.waitForRequest(/wa\.me/), p.click('#rWaTxt')]);
    assert.equal(decodeURIComponent(rq.url().split('?text=')[1]), 'MEU TEXTO', 'só texto: sem a linha do PDF');
    ok('WhatsApp · PDF + texto compartilha o PDF consolidado com o texto editado; só texto abre o wa.me sem "PDF em anexo"');

    // ---------- R5 · PDF consolidado ----------
    const { p: q } = await novoCel();
    const r = await q.evaluate(async () => {
      const txt = async f => { const u = new Uint8Array(await f.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return s; };
      const todos = AT.slice(), um = [AT[0]], fT = await arquivoPdfLista(todos), fU = await arquivoPdfLista(um), fA = await gerarPdf(AT[0]);
      const sT = await txt(fT), sU = await txt(fU), pg = s => (s.match(/\/Type\s*\/Page(?![s\w])/g) || []).length;
      return { nT: fT.name, nU: fU.name, pgT: pg(sT), pgU: pg(sU), resumo: sT.includes('Resumo de manuten'), tec: sT.includes('Tec: Jo'), total: sT.includes('Total: 2h15'), aberto: sT.includes('1 em aberto'), semResumoUm: !sU.includes('Resumo de manuten'), tit: sU.includes('Relat\xf3rio de atendimento'), blob: fA.type };
    });
    assert.equal(r.pgT, 5, 'resumo + 4 atendimentos'); assert.equal(r.pgU, 1); assert.equal(r.nU, 'OS-4501234_Seladora-2_2026-12-08.pdf', 'um atendimento mantém o nome de sempre'); assert.equal(r.nT, 'Manutencao_Linha-3_2026-12-08_4-atendimentos.pdf');
    assert.ok(r.resumo && r.tec && r.total && r.aberto && r.semResumoUm && r.tit); assert.equal(r.blob, 'application/pdf');
    ok('PDF consolidado: 5 páginas (resumo + 4), nome do arquivo, totais e "em aberto"; um atendimento sai como o relatório de sempre');

    // ---------- R6 · voz ----------
    const { p: v } = await novoCel({ voz: true, vazio: true });
    await v.click('#novo'); await v.waitForSelector('#sint'); assert.equal(await v.locator('[data-mic]').count(), 5, 'um 🎤 em cada campo de texto');
    await v.click('[data-mic=sint]'); await v.waitForFunction(() => document.querySelector('#sint').value);
    assert.equal(await v.inputValue('#sint'), 'Ruído no cabeçote'); await v.click('[data-mic=pecas]'); await v.waitForFunction(() => document.querySelector('#pecas').value);
    await v.click('[data-mic=pecas]'); await v.waitForFunction(() => document.querySelector('#pecas').value.includes('\n'));
    assert.equal(await v.inputValue('#pecas'), 'Ruído no cabeçote\nruído no cabeçote', 'Peças: cada fala em uma linha');
    assert.equal(await v.evaluate(() => AT[0].sint), 'Ruído no cabeçote', 'o texto ditado foi gravado');
    const { p: sem } = await novoCel({ vazio: true }); await sem.click('#novo'); await sem.waitForSelector('#sint'); assert.equal(await sem.locator('[data-mic]').count(), 0, 'sem suporte do navegador, sem botão');
    ok('ditado por voz: 🎤 nos 5 campos, texto entra e é gravado; sem suporte do navegador o botão não aparece');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
