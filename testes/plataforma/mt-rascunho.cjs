// Linha 2.12.0 · Fase 1 (pedido do responsável, 13/12/2026). Celular simulado (Pixel 7), app CELULAR/index.html e CELULAR/manutencao.html
// com a configuração de exemplo, dados fictícios. Prova:
//  1. hora em edição fica diferente da gravada: borda tracejada (.ed), "editando", acumulado em prévia (.pv) e barra "Não salvo";
//  2. a hora é gravada sozinha 0,7 s depois da última tecla, sem sair do campo: "✓ salvo", acumulado e barra atualizados, "Salvo às HH:MM";
//  3. ao sair do app (aba escondida) o que está digitado é gravado na hora, também em campo que só grava ao sair (scrap);
//  4. apagar o número volta a "não informado" (null), nunca zero;
//  5. áreas de toque de pelo menos 48 px nos botões, campos e etiquetas da Operação e da Manutenção; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const arq = { '/op': require('../../scripts/html.cjs').current().text('celular/meu-turno'), '/man': require('../../scripts/html.cjs').current().text('celular/manutencao') };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(arq[q.url.split(/[?#]/)[0]] || ''); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await p.addInitScript(() => localStorage.setItem('mm.passos', 'false')); // formulário numa tela só (os passos têm teste próprio: man-passos)
    const base = 'http://127.0.0.1:' + srv.address().port;
    await p.goto(base + '/op#inicio'); await p.click('#lancar'); await p.waitForSelector('[data-real]');
    const reais = () => p.evaluate(() => atual().slots.map(s => s.real));
    const gravado = () => p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].slots.map(s => s.real));

    // 1) em edição: diferente da gravada
    await p.fill('[data-real="0"]', '14'); await p.locator('[data-real="0"]').dispatchEvent('change'); await p.waitForTimeout(100);
    await p.focus('[data-real="1"]'); await p.keyboard.type('61');
    const ed = await p.evaluate(() => ({ ed: document.querySelector('.slot[data-i="1"]').classList.contains('ed'), st: document.querySelector('[data-sst="1"]').textContent,
      pv: document.querySelector('[data-acc="1"]').classList.contains('pv'), acc: document.querySelector('[data-acc="1"]').textContent, bar: document.querySelector('#svst').textContent }));
    assert.deepEqual(ed, { ed: true, st: 'editando', pv: true, acc: '75/84', bar: '● Não salvo · digitando' }, 'em edição: borda, "editando", prévia 14 + 61 e barra "Não salvo"');
    assert.equal((await gravado())[1], null, 'antes da pausa, a hora ainda não está gravada');
    console.log('ok em edição: borda tracejada, "editando", acumulado em prévia (75/84) e "Não salvo · digitando"');

    // 2) grava sozinha depois da pausa, sem sair do campo
    await p.clock.runFor(800);
    assert.equal((await gravado())[1], 61, 'gravado no celular sem sair do campo');
    const sv = await p.evaluate(() => ({ foco: document.activeElement.dataset.real, ed: document.querySelector('.slot[data-i="1"]').classList.contains('ed'), st: document.querySelector('[data-sst="1"]').textContent,
      pv: document.querySelector('[data-acc="1"]').classList.contains('pv'), acc: document.querySelector('[data-acc="1"]').textContent, tot: document.querySelector('#barTot').textContent, bar: document.querySelector('#svst').textContent }));
    assert.equal(sv.foco, '1', 'o foco (e o teclado) continua na hora'); assert.equal(sv.ed, false); assert.equal(sv.st, '✓ salvo'); assert.equal(sv.pv, false);
    assert.equal(sv.acc, '75/84'); assert.match(sv.tot, /^75 \/ 462/); assert.match(sv.bar, /^✓ Salvo neste celular às 17:2\d$/);
    await p.clock.runFor(2100); assert.equal(await p.textContent('[data-sst="1"]'), '', 'o "✓ salvo" some depois de 2 s');
    console.log('ok grava sozinha 0,7 s depois da última tecla, sem fechar o teclado; acumulado 75/84 e "Salvo neste celular às HH:MM"');

    // 3) sair do app grava o que está digitado (hora e scrap)
    await p.focus('[data-real="2"]'); await p.keyboard.type('55');
    await p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
    assert.equal((await gravado())[2], 55, 'hora digitada gravada ao esconder o app');
    await p.evaluate(() => { delete document.visibilityState; });
    await p.fill('#scT', '230'); await p.focus('#scT');
    await p.evaluate(() => dispatchEvent(new Event('pagehide')));
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].scrapTotal), 230, 'scrap digitado gravado ao fechar o app');
    console.log('ok sair do app grava o que está digitado (hora 55 e scrap 230)');

    // 4) apagar volta a "não informado"
    await p.waitForSelector('[data-real="2"]'); await p.fill('[data-real="2"]', ''); await p.clock.runFor(800);
    assert.deepEqual((await reais()).slice(0, 3), [14, 61, null]); assert.equal((await gravado())[2], null, 'hora apagada fica null, não zero');
    console.log('ok apagar o número volta a "não informado" (null), nunca zero');

    // 5) 48 px
    const pequenos = sel => p.evaluate(s => [...document.querySelectorAll(s)].filter(e => e.offsetParent).map(e => { const r = e.getBoundingClientRect(); return { t: (e.className || e.tagName) + ':' + (e.textContent || '').trim().slice(0, 14), h: Math.round(r.height), w: Math.round(r.width) }; }).filter(x => x.h < 48), sel);
    const OP = '#app button,#app input:not([type=checkbox]):not([type=radio]):not([type=file]),#app select,#app .chip,#app .lk,.bar .btn';
    await p.click('[data-addp="1"]'); await p.waitForSelector('#pmin'); await p.fill('#pmin', '10'); await p.click('[data-mot="Falta de material"]'); await p.click('#pok');
    assert.deepEqual(await pequenos(OP), [], 'Meu turno: tudo com 48 px ou mais');
    const x = await p.locator('.par .x').first().boundingBox(); assert.ok(x.width >= 48 && x.height >= 48, 'remover parada com 48 × 48 px');
    for (const r of ['inicio', 'historico', 'gel']) { await p.evaluate(h => { location.hash = h; }, r); await p.waitForTimeout(150); assert.deepEqual(await pequenos(OP), [], r + ': tudo com 48 px ou mais'); }
    console.log('ok Operação: botões, campos e etiquetas com 48 px ou mais (Meu turno, Início, Histórico, Gel; remover parada 48 × 48)');

    await p.goto(base + '/man#inicio'); await p.click('#novo'); await p.waitForSelector('#sint');
    const MAN = '#app button,#app input:not([type=checkbox]):not([type=radio]):not([type=file]),#app select,#app .chip,#app .lk';
    assert.deepEqual(await pequenos(MAN), [], 'Atendimento: tudo com 48 px ou mais');
    await p.evaluate(() => { localStorage.setItem('mm.tec', JSON.stringify('Técnico (TESTE)')); ROTSEL.modo = 'maq'; location.hash = 'rot'; }); await p.waitForSelector('[data-rt]');
    await p.click('[data-rt="corretiva"]'); await p.click('[data-re="_g"]'); await p.click('[data-rm="30"]'); await p.waitForSelector('.rrow.rlin');
    assert.deepEqual(await pequenos(MAN), [], 'Rotina: tudo com 48 px ou mais');
    const lin = await p.evaluate(() => { const r = document.querySelector('.rrow.rlin'), n = r.querySelector('.rnm').getBoundingClientRect(); return { nome: Math.round(n.width), cabe: r.scrollWidth <= r.clientWidth }; });
    assert.ok(lin.nome >= 120 && lin.cabe, 'linha da rotina: nome com espaço e nada passa da largura ' + JSON.stringify(lin));
    console.log('ok Manutenção: Atendimento e Rotina com 48 px ou mais; linha da rotina em duas faixas, sem passar da largura');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
