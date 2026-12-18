// Linha 2.13.0 · Fase 2 (pedido do responsável, 13/12/2026). Demonstração e celular simulado (Pixel 7), dados fictícios. Prova:
//  1. Administração › Apps de celular › Avisos no Meu Turno: limites salvos em parametros.celular.alertas (sem apagar a mensagem do WhatsApp),
//     valor inválido recusado, vazio = padrão (150% e 2,5%) e limites embutidos no MeuTurno.html gerado (CFG.alertas);
//  2. no app (padrão): hora acima de 150% do plano avisa "Confere?"; hora zerada sem parada avisa; com parada ou dentro do limite, sem aviso;
//  3. scrap acima de 2,5% avisa no cartão do scrap; os números gravados não mudam (o aviso não corrige nada);
//  4. fechar o turno mostra a lista de pendências sem bloquear; com os limites do app gerado (120% e 1%), o aviso segue o cadastro.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), op = require('../../scripts/html.cjs').current().text('celular/meu-turno');
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); const u = q.url.split(/[?#]/)[0]; r.end(u === '/MeuTurno.html' ? app : u === '/op' ? op : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [];

    // 1) Administração
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#mtAlH');
    const gerar = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); return require('./linha-modulo.cjs')(fs.readFileSync(await dl.path(), 'utf8'), 'op'); };
    const cfgDe = h => JSON.parse(h.match(/const CFG_EMB=\/\*CFG\*\/([\s\S]*?)\/\*CFG\*\//)[1]);
    assert.deepEqual(cfgDe(await gerar()).alertas, { horaPct: 150, scrapPct: 2.5 }, 'sem limite salvo, o app leva o padrão');
    await f.fill('#mtWa', 'Turno {turno}'); await f.click('#mtWaOk');
    await f.waitForFunction(() => ((Cad.D.parametros || {}).celular || {}).mensagemWhats === 'Turno {turno}', null, { timeout: 15000 });
    await f.fill('#mtAlH', '90'); await f.click('#mtAlOk'); assert.match(await f.textContent('#mtAlOkMsg'), /maior que 100/, 'hora abaixo de 100% recusada');
    await f.fill('#mtAlH', '120'); await f.fill('#mtAlS', '1'); await f.click('#mtAlOk');
    await f.waitForFunction(() => JSON.stringify(((Cad.D.parametros || {}).celular || {}).alertas) === '{"horaPct":120,"scrapPct":1}', null, { timeout: 15000 });
    assert.equal(await f.evaluate(() => Cad.D.parametros.celular.mensagemWhats), 'Turno {turno}', 'salvar os avisos não apaga a mensagem do WhatsApp');
    app = await gerar(); const cfg = cfgDe(app); assert.deepEqual(cfg.alertas, { horaPct: 120, scrapPct: 1 }, 'limites embutidos no MeuTurno.html');
    console.log('ok Administração: limites 120% e 1% salvos em parametros.celular.alertas (mensagem preservada; 90% recusado) e embutidos no app gerado');

    // 2) app com o padrão (sem cadastro): hora acima de 150% e hora zerada sem parada
    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.clock.install({ time: new Date('2026-11-20T17:20:00-03:00') });
    const p = await cel.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await p.goto(base + '/op#inicio'); await p.click('#lancar'); await p.waitForSelector('[data-real]');
    const plano = i => p.evaluate(k => { const T = atual(); return planoSlot(T, T.slots[k]); }, i);
    const av = i => p.evaluate(k => { const e = document.querySelector(`[data-avh="${k}"]`); return e && !e.hidden ? e.textContent : ''; }, i);
    const digita = async (i, v) => { await p.fill(`[data-real="${i}"]`, ''); await p.focus(`[data-real="${i}"]`); await p.keyboard.type(String(v)); await p.clock.runFor(800); };
    const p1 = await plano(1), alto = Math.floor(p1 * 1.5) + 1, ok1 = Math.floor(p1 * 1.5);
    await digita(1, alto);
    assert.equal(await av(1), `⚠ Confere? ${alto} = ${Math.round(alto / p1 * 100)}% do plano.`, 'acima de 150% avisa sem sair do campo');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].slots[1].real), alto, 'o aviso não muda o número gravado');
    await digita(1, ok1); assert.equal(await av(1), '', 'exatamente 150% do plano: sem aviso');
    await digita(2, 0); assert.equal(await av(2), '⚠ Hora zerada sem parada. Lance a parada no ⏱.', 'hora zerada sem parada avisa');
    await p.click('[data-addp="2"]'); await p.waitForSelector('#pmin'); await p.fill('#pmin', '60'); await p.click('[data-mot="Falta de material"]'); await p.click('#pok');
    await p.waitForSelector('[data-delp="2:0"]'); assert.equal(await av(2), '', 'com parada, a hora zerada não avisa');
    await digita(3, alto); await p.evaluate(() => document.activeElement.blur());
    console.log(`ok hora acima de 150% avisa (${alto} de ${p1}); 150% exato não; hora zerada sem parada avisa e some ao lançar a parada; número gravado igual`);

    // 3) scrap acima de 2,5%
    const re = await p.evaluate(() => resumo(atual()).re), sc = Math.ceil(re * 1000 * 0.03);
    await p.fill('#scT', String(sc)); await p.locator('#scT').dispatchEvent('change'); await p.waitForSelector('#avScrap');
    assert.match(await p.textContent('#avScrap'), /^⚠ Scrap \d+,\d\d% acima de 2,5%\. Confira a contagem\.$/);
    assert.equal(await p.evaluate(() => atual().scrapTotal), sc, 'o scrap gravado não muda');
    await p.fill('#scT', String(Math.floor(re * 1000 * 0.02))); await p.locator('#scT').dispatchEvent('change'); await p.waitForTimeout(150);
    assert.equal(await p.locator('#avScrap').count(), 0, 'scrap de 2%: sem aviso');
    await p.fill('#scT', String(sc)); await p.locator('#scT').dispatchEvent('change'); await p.waitForSelector('#avScrap');
    console.log(`ok scrap acima de 2,5% avisa no cartão (${sc} tubos); 2% não; o número gravado não muda`);

    // 4) fechar: lista de pendências sem bloquear
    await p.click('#fechar'); await p.waitForSelector('#pend');
    const pend = await p.textContent('#pend');
    assert.match(pend, /pendência\(s\) · não impedem o fechamento/); assert.match(pend, /hora\(s\) sem produção informada[\s\S]*não como zero/);
    assert.match(pend, new RegExp(`Acima de 150% do plano: [^.]*\\(${alto}\\)`)); assert.match(pend, /Scrap \d+,\d\d% acima de 2,5%/); assert.doesNotMatch(pend, /Hora zerada/);
    await p.click('#fno');
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular gerado: ' + e.message)); m.on('dialog', d => d.accept());
    await m.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await m.goto(base + '/MeuTurno.html#inicio'); await m.click('#lancar'); await m.waitForSelector('[data-real]');
    await m.selectOption('#op', cfg.pessoas[0].id); await m.fill('#lote', '6275199');
    const q0 = await m.evaluate(() => { const T = atual(); return planoSlot(T, T.slots[0]); }), v0 = Math.floor(q0 * 1.3);
    await m.fill('[data-real="0"]', String(v0)); await m.locator('[data-real="0"]').dispatchEvent('change'); await m.waitForTimeout(150);
    assert.match(await m.textContent('[data-avh="0"]'), /^⚠ Confere\? /, 'com o limite do cadastro (120%), 130% do plano avisa');
    await m.click('#fechar'); await m.waitForSelector('#pend'); assert.match(await m.textContent('#pend'), /Acima de 120% do plano/);
    assert.equal(await m.locator('#fok').isDisabled(), false, 'as pendências não impedem o fechamento');
    await m.click('#fok'); await m.waitForSelector('#waTxt'); assert.equal(await m.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).slice(-1)[0].fechado), true);
    console.log('ok fechar: pendências listadas sem bloquear; app gerado segue o limite do cadastro (120%) e fecha o turno');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
