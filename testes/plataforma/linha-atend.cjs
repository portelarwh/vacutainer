// Plataforma 3.2.94 · MAPA-02 (Entrega 3): camada Atendimentos na Visão da linha do Linha 360°. Bolhas por local, tamanho pela quantidade, cor pelo tipo,
// chips de tipo, Contar OS × Itens marcados, "Sem local no mapa", lista do local e "sem dados" ≠ zero. Dados fictícios injetados em Ext.equip.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#cv'); await page.waitForTimeout(800);
    const Z = { emergencia: 0, corretiva: 0, preventiva: 0, melhoria: 0 };
    const it = (id, o) => ({ id, dia: '2026-11-09', origem: 'os', tipo: 'emergencia', local: { x: 30, y: 40, ponto: '1' }, equipamento: 'EQ01', itens: { ...Z }, min: 10, ...o });
    const LISTA = [
      it('a', { itens: { ...Z, emergencia: 2, melhoria: 1 } }), it('b', { tipo: 'corretiva', local: { x: 31, y: 40.5, ponto: '1' } }), it('b2', { tipo: 'corretiva', local: { x: 31, y: 40.5, ponto: '1' } }),
      it('c', { tipo: 'melhoria', local: { x: 70, y: 70, ponto: '2' }, itens: { ...Z, melhoria: 4 } }),
      it('e', { local: null }), it('f', { dia: '2026-10-01' })];
    const aplica = ex => f.evaluate(x => { Ext.equip = x; App.f.per = '7'; App.at = { tipos: { emergencia: true, corretiva: true, preventiva: true, melhoria: true }, modo: 'os', sel: null }; App.camada = 'atend'; render(); }, ex);

    // L1 · sem export = sem dados, nenhuma bolha, nenhum zero
    await aplica(null);
    assert.equal(await f.locator('[data-cam="atend"][aria-pressed="true"]').count(), 1, 'botão da camada Atendimentos ativo');
    assert.equal(await f.locator('.l3-at').count(), 0); assert.equal(await f.locator('#atSemDados').count(), 1); assert.match(await f.locator('#atSemDados').innerText(), /Sem dado:/); assert.equal(await f.locator('#atSem').count(), 0, 'sem número de "sem local" quando não há dado');
    ok('L1 sem o export do Equipamentos: "Sem dados", nenhuma bolha e nenhum zero');

    // L2 · bolhas, contagem, tamanho e cor
    await aplica({ atendimentosMapa: LISTA });
    const B = await f.evaluate(() => [...document.querySelectorAll('.l3-at')].map(b => ({ t: b.textContent.trim(), w: b.getBoundingClientRect().width, bg: b.style.background })));
    assert.equal(B.length, 2, 'duas bolhas: {a,b,b2} e {c}'); assert.deepEqual(B.map(b => b.t).sort(), ['1', '3']);
    const grande = B.find(b => b.t === '3'), pequena = B.find(b => b.t === '1'); assert.ok(grande.w > pequena.w, 'maior contagem, bolha maior');
    assert.match(pequena.bg, /rgb\(47, 158, 110\)|#2f9e6e/i, 'melhoria = verde do app'); assert.match(grande.bg, /conic-gradient/, 'bolha mista tem fatias');
    assert.match(await f.locator('#atSem').innerText(), /Sem local no mapa: 1/);
    ok('L2 bolhas por local com o número dentro; maior contagem = bolha maior; cor do tipo (mista em fatias); "Sem local no mapa: 1"');

    // L3 · Contar OS × Itens marcados
    await f.click('[data-atmodo="itens"]');
    const I = await f.evaluate(() => [...document.querySelectorAll('.l3-at')].map(b => b.textContent.trim()).sort());
    assert.deepEqual(I, ['3', '4'], 'itens: a soma 2+1 e 4 marcas de melhoria; b e b2 (0 marcas) não pesam');
    assert.equal(await f.locator('[data-atmodo="itens"][aria-pressed="true"]').count(), 1);
    await f.click('[data-atmodo="os"]'); assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('.l3-at')].map(b => b.textContent.trim()).sort()), ['1', '3']);
    ok('L3 Contar: Itens marcados soma as marcas (3 e 4); OS conta 1 por atendimento (3 e 1)');

    // L4 · chips de tipo
    await f.click('[data-attp="emergencia"]');
    assert.equal(await f.locator('[data-attp="emergencia"][aria-pressed="false"]').count(), 1);
    assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('.l3-at')].map(b => b.textContent.trim()).sort()), ['1', '2'], 'sem emergência: {b,b2} = 2 e {c} = 1');
    assert.match(await f.locator('#atSem').innerText(), /Sem local no mapa: 0/, 'e (emergência) era o sem-local; saiu junto com o tipo');
    for (const k of ['corretiva', 'preventiva', 'melhoria']) await f.click(`[data-attp="${k}"]`);
    assert.equal(await f.locator('.l3-at').count(), 0); assert.match(await f.locator('#atPainel').innerText(), /Nenhum tipo escolhido/);
    for (const k of ['emergencia', 'corretiva', 'preventiva', 'melhoria']) await f.click(`[data-attp="${k}"]`);
    assert.equal(await f.locator('.l3-at').count(), 4 - 2, 'chips religados: de volta às 2 bolhas');
    ok('L4 chip de tipo liga/desliga a cor; sem tipo escolhido: aviso e nenhuma bolha');

    // L5 · clicar na bolha abre a lista do local por tipo
    await f.click('.l3-at >> nth=0'); await page.waitForTimeout(200);
    const lt = await f.locator('#atLista').innerText(); assert.match(lt, /Emergência/); assert.match(lt, /Corretiva/); assert.match(lt, /EQ01/); assert.match(lt, /10 min/);
    assert.equal(await f.locator('.l3-at.on').count(), 1);
    ok('L5 clique na bolha lista os atendimentos do local, agrupados por tipo');

    // L6 · período
    await f.evaluate(() => { App.f.per = 'p'; App.f.de = '2026-10-01'; App.f.ate = '2026-10-31'; render(); });
    assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('.l3-at')].map(b => b.textContent.trim())), ['1']); // só f, de 01/10
    await f.evaluate(() => { App.f.per = '7'; render(); });
    ok('L6 o período da página manda: outubro mostra só o atendimento de outubro');

    // L7 · as outras camadas seguem iguais
    for (const c of ['min', 'os', 'fotos']) { await f.evaluate(c => { App.camada = c; render(); }, c); assert.equal(await f.locator('.l3-at').count(), 0, 'camada ' + c + ' sem bolhas de atendimento'); }
    assert.equal(await f.locator('.l3-pin').count() > 0, true);
    ok('L7 as camadas existentes não ganham bolhas e continuam desenhando os pontos');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
