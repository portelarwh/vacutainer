// Linha 2.38.0 · Operação: Lançar por etapas (proposta aprovada em 18/12/2026). Celular simulado (Pixel 7), app Operação, configuração de exemplo, dados fictícios. Prova:
//  1. o turno abre na etapa Horas, com produzido/plano e min parados no topo; os campos das outras etapas ficam na página, escondidos, não apagados;
//  2. as etapas mostram ✓/! e contagem (Horas n/N, Paradas n); "Falta para fechar" fica na barra e se atualiza enquanto se digita;
//  3. lote e operador na etapa Turno, paradas listadas (e removidas) na etapa Paradas, scrap na etapa Scrap; nada se perde ao trocar de etapa;
//  4. Fechar turno continua só avisando (a lista de pendências abre igual); Salvar rascunho guarda e volta ao início sem fechar;
//  5. "Ver tudo numa tela" mostra a página inteira como antes (barra com Produzido/plano); vale só para a tela aberta: não é lembrado ao abrir outro (2.42.0); "Ver por etapas" volta;
//  6. 360×640: etapas e botões da barra com 48 px ou mais, sem sobreposição e sem rolagem lateral; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const html = require('../../scripts/html.cjs').current().text('celular/meu-turno');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    const vis = async s => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();
    const txt = async s => (await vis(s)) ? (await p.textContent(s)).replace(/\s+/g, ' ').trim() : '';
    const aba = k => p.click(`#otabs [data-et="${k}"]`);
    const base = 'http://127.0.0.1:' + srv.address().port;
    await p.goto(base + '/#inicio'); await p.click('#lancar'); await p.waitForSelector('#otabs');

    // 1) abre em Horas; topo com produzido/plano e parados; o resto escondido, não apagado
    assert.equal(await p.getAttribute('main', 'data-etapa'), 'horas', 'abre na etapa Horas');
    for (const s of ['#kTot', '#kPar', '[data-real="0"]', '#bRasc', '#fechar', '#falta']) assert.ok(await vis(s), s + ' à vista na etapa Horas');
    for (const s of ['#lote', '#scT', '#obs', '#cPar', '#descartar']) assert.ok(!(await vis(s)), s + ' escondido na etapa Horas');
    assert.ok(await p.evaluate(() => !!document.querySelector('#lote') && !!document.querySelector('#scT') && !!document.querySelector('#obs')), 'campos de outras etapas continuam na página (escondidos, não apagados)');
    assert.match(await txt('#kTot'), /^— \/ /, 'sem hora lançada, o produzido é "—", nunca zero'); assert.match(await txt('#kPct'), /sem produção lançada/);
    const abas = await p.evaluate(() => [...document.querySelectorAll('#otabs [data-et]')].map(b => b.dataset.et)); for (const k of ['turno', 'horas', 'par', 'scrap', 'mais']) assert.ok(abas.includes(k), 'etapa ' + k);
    console.log('ok etapa Horas: topo com produzido/plano e parados, campos das outras etapas escondidos (não apagados)');

    // 2) ✓/! e contagem; Falta para fechar ao vivo
    const f0 = await txt('#falta'); assert.match(f0, /^Falta para fechar:/); assert.match(f0, /lote/); assert.match(f0, /hora/); assert.match(f0, /scrap/);
    const n = await p.evaluate(() => atual().slots.length);
    assert.equal(await txt('#otabs [data-et="horas"] em'), '0/' + n, 'Horas mostra lançadas/total'); assert.equal(await txt('#otabs [data-et="scrap"] em'), '!'); assert.equal(await txt('#otabs [data-et="turno"] em'), '!');
    await p.fill('[data-real="0"]', '14'); await p.clock.runFor(900);
    assert.equal(await txt('#otabs [data-et="horas"] em'), '1/' + n, 'Horas atualiza ao digitar'); assert.match(await txt('#kTot'), /^14 \/ /, 'o topo atualiza ao digitar');
    assert.equal(await p.evaluate(() => atual().slots[0].real), 14, 'a hora foi gravada');
    console.log('ok etapas com ✓/! e contagem (Horas 1/' + n + '); topo e "Falta para fechar" atualizam ao digitar');

    // 3) turno, paradas, scrap
    await aba('turno'); assert.equal(await p.getAttribute('main', 'data-etapa'), 'turno');
    assert.ok(await vis('#lote') && await vis('#cat') && !(await vis('[data-real="0"]')), 'etapa Turno: lote e catálogo à vista, horas escondidas');
    await p.fill('#lote', '123456'); await p.locator('#lote').dispatchEvent('input');
    assert.ok(!/lote/.test(await txt('#falta')), 'lote informado sai do "Falta para fechar": ' + await txt('#falta'));
    await p.evaluate(() => { const T = atual(); T.slots[0].par.push({ id: 'p1', min: 10, mot: 'Setup (TESTE)', motc: '', maq: '', maqc: '', obs: '' }); salvarT(); render(); });
    await aba('par'); assert.ok(await vis('#cPar') && await vis('#cPar [data-delp="0:0"]'), 'etapa Paradas lista a parada da hora 0'); assert.match(await txt('#cPar'), /10'.*Setup \(TESTE\)/);
    assert.equal(await txt('#otabs [data-et="par"] em'), '1', 'Paradas mostra a contagem'); assert.match(await txt('#kPar'), /^10 min$/);
    assert.equal(await p.locator('#cPar [data-addp]').count(), n, 'um botão por hora para registrar parada');
    await p.click('#cPar [data-delp="0:0"]'); await p.waitForSelector('#cPar .small.muted');
    assert.equal(await p.evaluate(() => atual().slots[0].par.length), 0, 'remover tira a parada'); assert.match(await txt('#kPar'), /^0 min$/);
    await aba('scrap'); assert.ok(await vis('#scT') && !(await vis('#lote')), 'etapa Scrap');
    await p.fill('#scT', '230'); await p.locator('#scT').dispatchEvent('change'); await p.waitForTimeout(150);
    assert.equal(await txt('#otabs [data-et="scrap"] em'), '✓', 'scrap informado: ✓'); assert.ok(!/scrap/.test(await txt('#falta')), 'scrap sai do "Falta para fechar"');
    await aba('horas'); assert.equal(await p.inputValue('[data-real="0"]'), '14', 'trocar de etapa não perde a hora'); await aba('turno'); assert.equal(await p.inputValue('#lote'), '123456');
    console.log('ok lote na etapa Turno, paradas listadas e removidas, scrap na etapa Scrap; nada se perde ao trocar de etapa');

    // 4) Fechar turno só avisa; Salvar rascunho guarda e volta ao início
    await p.click('#fechar'); await p.waitForSelector('#fno');
    assert.match(await p.textContent('#pend'), /pendência|Nada pendente/); await p.click('#fno');
    await p.click('#bRasc'); await p.waitForSelector('#lancar');
    const g = await p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos'))[0]); assert.equal(g.lote, '123456'); assert.ok(!g.fechado, 'rascunho: o turno segue aberto (não fechou)');
    console.log('ok Fechar turno só avisa; Salvar rascunho guarda e volta ao início com o turno aberto');

    // 5) Ver tudo numa tela
    await p.click('#lancar'); await p.waitForSelector('#otabs'); await p.click('#etTog'); await p.waitForSelector('#barTot');
    for (const s of ['#cat', '[data-real="0"]', '#scT', '#descartar', '#barTot', '#fechar']) assert.ok(await vis(s), s + ' à vista em "Ver tudo"');
    assert.ok(!(await vis('#otabs')) && !(await vis('#bRasc')), 'sem etapas e sem Salvar rascunho em "Ver tudo"');
    await p.click('#etTog'); await p.waitForSelector('#otabs'); assert.equal(await p.getAttribute('main', 'data-etapa'), 'horas', 'voltar às etapas recomeça em Horas');
    await p.click('#etTog'); await p.waitForSelector('#barTot'); assert.ok(!(await vis('#otabs')));
    await p.evaluate(() => { location.hash = 'inicio'; }); await p.waitForSelector('#lancar'); await p.click('#lancar'); await p.waitForSelector('#otabs');
    assert.equal(await p.getAttribute('main', 'data-etapa'), 'horas', 'não é lembrado ao abrir outro: o turno volta a abrir por etapas, em Horas');
    await p.reload(); await p.waitForSelector('[data-real]'); assert.ok(await vis('#otabs') && !(await vis('#barTot')), 'nem ao recarregar');
    assert.equal(await p.evaluate(() => localStorage.getItem('mt.etapas')), null, 'nada guardado no celular');
    console.log('ok "Ver tudo numa tela" só nesta tela (não é lembrado ao abrir outro); "Ver por etapas" volta');

    // 6) 360×640
    await p.setViewportSize({ width: 360, height: 640 });
    for (const k of ['turno', 'horas', 'par', 'scrap', 'mais']) {
      await aba(k); await p.waitForTimeout(100);
      const m = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth, tabs: [...document.querySelectorAll('#otabs button')].map(b => Math.round(b.getBoundingClientRect().height)),
        bar: [...document.querySelectorAll('#barra .btn')].map(b => { const r = b.getBoundingClientRect(); return { h: Math.round(r.height), l: Math.round(r.left), r: Math.round(r.right) }; }) }));
      assert.ok(m.sw <= m.iw, 'sem rolagem lateral na etapa ' + k); assert.ok(m.tabs.every(h => h >= 48), 'etapas com 48 px ou mais: ' + m.tabs);
      assert.ok(m.bar.length === 2 && m.bar.every(b => b.h >= 48 && b.l >= 0 && b.r <= m.iw), 'barra na etapa ' + k + ': ' + JSON.stringify(m.bar)); assert.ok(m.bar[1].l >= m.bar[0].r, 'botões da barra não se sobrepõem');
    }
    console.log('ok 360×640: etapas e botões ≥ 48 px, sem sobreposição, sem rolagem lateral');

    assert.deepEqual(erros, [], 'nenhum erro de JavaScript');
    console.log('ok nenhum erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
