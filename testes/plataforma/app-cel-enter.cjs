// Plataforma 3.2.39 · Linha no celular, Operação 1.1 · hora a hora pela Opção A (escolha do responsável, 07/12/2026). Celular simulado
// (Pixel 7), app CELULAR/index.html com a configuração de exemplo, dados fictícios. Prova:
//  1. lista compacta: uma linha por hora com hora, plano, produzido, acumulado e o ⏱ da parada; o teclado mostra Próx. (enterkeyhint);
//  2. digitar e apertar Enter grava a hora e põe o foco na próxima hora vazia (pula as já lançadas), sem precisar tocar na tela;
//  3. tocar em outra hora também grava a anterior e o foco fica na hora tocada;
//  4. Enter na última hora fecha o teclado e avisa; a parada continua no ⏱ e o botão passa a mostrar os minutos;
//  5. nenhum número muda de regra (acumulado = Σ produzido) e não há erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const mt = require('../../scripts/html.cjs').current().text('celular/meu-turno');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(mt); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#inicio'); await p.click('#lancar'); await p.waitForSelector('[data-real]');
    const foco = () => p.evaluate(() => document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.real ?? null : null);
    const reais = () => p.evaluate(() => atual().slots.map(s => s.real));

    // 1) lista compacta
    const n = await p.locator('[data-real]').count();
    assert.equal(await p.locator('.slot.hl').count(), n); assert.equal(await p.locator('[data-addp]').count(), n, 'um ⏱ por hora');
    assert.equal(await p.getAttribute('[data-real="0"]', 'enterkeyhint'), 'next'); assert.equal(await p.getAttribute(`[data-real="${n - 1}"]`, 'enterkeyhint'), 'done');
    assert.match(await p.textContent('.hdica'), /Próx\./);
    console.log(`ok lista compacta: ${n} horas, cada uma com hora, plano, produzido, acumulado e ⏱; teclado com Próx.`);

    // 2) Enter grava e vai para a próxima hora vazia
    await p.focus('[data-real="0"]'); await p.keyboard.type('14'); await p.keyboard.press('Enter');
    assert.equal(await foco(), '1'); await p.keyboard.type('61'); await p.keyboard.press('Enter');
    assert.equal(await foco(), '2');
    await p.evaluate(() => { atual().slots[3].real = 28; salvarT(); });   /* a hora 4 já lançada: o Enter da 3 pula para a 5 */
    await p.keyboard.type('61'); await p.keyboard.press('Enter');
    assert.equal(await foco(), '4', 'pula a hora já lançada');
    assert.deepEqual((await reais()).slice(0, 4), [14, 61, 61, 28]);
    assert.match(await p.locator('.slot.hl').nth(2).innerText(), /136\s*\/\s*140/, 'acumulado 14 + 61 + 61 = 136 de 140');
    console.log('ok Enter grava a hora e o foco vai para a próxima hora vazia (pula a já lançada); acumulado 136/140');

    // 3) tocar em outra hora grava a anterior e o foco fica na tocada
    await p.keyboard.type('50'); await p.tap('[data-real="6"]'); await p.waitForFunction(() => document.activeElement && document.activeElement.dataset.real === '6');
    assert.equal((await reais())[4], 50, 'a hora 5 ficou gravada ao tocar na 7');
    console.log('ok tocar em outra hora grava a anterior e mantém o foco na hora tocada');

    // 4) Enter na última hora: fecha o teclado e avisa; parada pelo ⏱ depois
    /* o toque anterior ainda redesenha a lista: espera assentar e preenche de uma vez (digitar tecla a tecla perdia o 1º dígito) */
    await p.waitForTimeout(400); await p.focus(`[data-real="${n - 1}"]`); await p.fill(`[data-real="${n - 1}"]`, '90'); await p.keyboard.press('Enter');
    assert.equal(await foco(), null, 'teclado fechado'); assert.match(await p.textContent('.toast'), /Ainda há hora sem produção acima/);
    assert.equal((await reais())[n - 1], 90);
    await p.click('[data-addp="3"]'); await p.fill('#pmin', '25'); await p.click('[data-mot="Falta de material"]'); await p.click('#pok');
    assert.equal((await p.textContent('[data-addp="3"]')).trim(), "25'", 'o ⏱ mostra os minutos parados');
    assert.equal(await p.locator('.slot.hl').nth(3).locator('.par').count(), 1, 'a parada aparece embaixo da hora');
    await p.evaluate(() => { location.hash = 'turno'; scrollTo(0, 0); }); await p.locator('.card', { hasText: 'Hora a hora' }).screenshot({ path: path.resolve(__dirname, '../saida/app-cel-enter.png') });
    console.log('ok Enter na última hora fecha o teclado e avisa; parada lançada depois pelo ⏱ (mostra 25\')');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
