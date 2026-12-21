// Linha 2.25.0 · pedido do responsável (15/12/2026). Celular simulado (Pixel 7), app Manutenção com configuração vazia, dados fictícios. Prova:
//  1. "Começou às" sempre à vista; no modo Duração, um toque fecha o tempo: fim = início + duração; o pacote segue com ini, fim e dur;
//  2. mudar o início no modo Duração leva o fim junto; "Outro tempo" aceita minutos de 1 a 1440; fim depois de agora gera aviso;
//  3. modo Hora do fim (lembrado neste celular): duração = fim − início; "Agora" põe o fim na hora atual;
//  4. sem fim, a duração fica em branco (ausência não vira zero) e o atendimento concluído continua incompleto;
//  5. Salvar grava no celular, volta à lista e diz o que falta (com "Completar") ou "Completo"; nada é enviado;
//  6. botões com altura de toque e barra na largura do celular; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = require('../../scripts/html.cjs').current().text('celular/manutencao');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.clock.install({ time: new Date('2026-11-20T10:00:00-03:00') });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#inicio'); await p.click('#novo'); await p.waitForSelector('#dch');
    const at = () => p.evaluate(() => { const a = AT[0]; return { ini: a.ini, fim: a.fim, dur: MM.duracao(a) }; });
    const ini = async v => { await p.fill('#ini', v); await p.locator('#ini').dispatchEvent('change'); };
    const card = () => p.locator('.card', { has: p.locator('#tmodo') });
    const saida = path.resolve(__dirname, '../saida'); fs.mkdirSync(saida, { recursive: true });

    // 4) sem fim
    assert.deepEqual(await at(), { ini: '2026-11-20T10:00', fim: '', dur: null }, 'novo: começou agora, sem fim, sem duração');
    assert.match(await p.textContent('#dlin'), /10:00 → sem duração/);
    assert.ok((await p.evaluate(() => MM.faltas(AT[0]))).includes('fim do atendimento'), 'concluído sem fim continua incompleto');
    console.log('ok sem fim: "sem duração" e atendimento incompleto (ausência não vira zero)');

    // 1) Começou às + duração
    assert.ok(await p.isVisible('#ini'), 'Começou às à vista');
    await ini('2026-11-20T08:10'); await p.click('[data-dur="45"]');
    assert.deepEqual(await at(), { ini: '2026-11-20T08:10', fim: '2026-11-20T08:55', dur: 45 }, '08:10 + 45 min = 08:55');
    assert.equal(await p.getAttribute('[data-dur="45"]', 'aria-pressed'), 'true');
    assert.match(await p.textContent('#dlin'), /08:10 → 08:55 · 45 min/);
    const pk = await p.evaluate(() => MM.pacote(AT[0], CFG, AT)); assert.deepEqual([pk.ini, pk.fim, pk.dur], ['2026-11-20T08:10', '2026-11-20T08:55', 45], 'pacote com ini, fim e dur');
    await card().screenshot({ path: path.join(saida, 'man-duracao-45.png') });
    console.log('ok Começou às 08:10 + 45 min: fim 08:55; pacote com ini, fim e dur');

    // 2) início leva o fim; outro tempo; aviso de futuro
    await ini('2026-11-20T08:30'); assert.deepEqual(await at(), { ini: '2026-11-20T08:30', fim: '2026-11-20T09:15', dur: 45 }, 'início novo, duração mantida');
    await p.fill('#durMin', '37'); await p.locator('#durMin').dispatchEvent('change');
    assert.deepEqual(await at(), { ini: '2026-11-20T08:30', fim: '2026-11-20T09:07', dur: 37 }, 'outro tempo: 37 min');
    assert.equal(await p.inputValue('#durMin'), '37');
    await p.fill('#durMin', '0'); await p.locator('#durMin').dispatchEvent('change');
    assert.equal((await at()).dur, 37, '0 min é recusado'); await p.waitForSelector('.toast:has-text("de 1 a 1440")');
    await p.click('[data-dur="120"]'); assert.match(await p.textContent('#dlin'), /termina depois de agora/, 'fim no futuro: aviso');
    await p.click('[data-dur="60"]'); assert.doesNotMatch(await p.textContent('#dlin'), /depois de agora/);
    console.log('ok início leva o fim junto; outro tempo 37 min; 0 recusado; fim depois de agora avisa');

    // 3) Hora do fim, lembrado
    await p.click('[data-tm="fim"]'); await p.waitForSelector('#fim');
    assert.equal(await p.isVisible('#dch'), false, 'modo fim: sem botões de duração');
    await p.fill('#fim', '2026-11-20T09:50'); await p.locator('#fim').dispatchEvent('change');
    assert.deepEqual(await at(), { ini: '2026-11-20T08:30', fim: '2026-11-20T09:50', dur: 80 }, 'duração = fim − início');
    assert.match(await p.textContent('#dlin'), /08:30 → 09:50 · 1h20/);
    await card().screenshot({ path: path.join(saida, 'man-duracao-fim.png') });
    await p.click('#fimAgora'); assert.equal((await at()).fim, '2026-11-20T10:00', 'Agora: fim na hora atual');
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mm.tempoModo'))), 'fim', 'escolha lembrada');
    console.log('ok Hora do fim: duração = fim − início (1h20); Agora; escolha lembrada neste celular');

    // 6) toque e barra
    const peq = await p.evaluate(() => [...document.querySelectorAll('#tmodo button,#ini,#fim,#fimAgora,.bar .btn')].map(e => [e.id || e.dataset.tm || e.tagName, Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44));
    assert.deepEqual(peq, [], 'altura de toque');
    const barra = await p.evaluate(() => { const b = document.querySelector('#barra'); return { cabe: b.scrollWidth <= b.clientWidth, txt: [...b.querySelectorAll('.btn')].map(x => x.textContent.trim()) }; });
    assert.deepEqual(barra, { cabe: true, txt: ['📷 Foto', 'Só salvar', 'Salvar e enviar'] }, 'barra com Só salvar e Salvar e enviar (2.42.0), sem passar da largura');
    await p.click('[data-tm="dur"]'); await p.waitForSelector('#dch');
    console.log('ok barra: Foto, Galeria, Salvar e Enviar na largura do celular; toques com 44 px ou mais');

    // 5) Salvar
    await p.click('#bSalvar'); await p.waitForSelector('#novo');
    const t1 = await p.locator('.toast').last().textContent(); assert.match(t1, /^Salvo no celular\. Falta: .*equipamento/); assert.match(t1, /Completar$/);
    await p.screenshot({ path: path.join(saida, 'man-duracao-salvo.png') });
    assert.equal(JSON.parse(await p.evaluate(() => localStorage.getItem('mm.atend')))[0].fim, '2026-11-20T10:00', 'gravado no celular');
    assert.equal(await p.evaluate(() => AT[0].enviado), false, 'Salvar não envia');
    await p.locator('.toast .tact').last().click(); await p.waitForSelector('#dch'); assert.match(await p.evaluate(() => location.hash), /^#at\//);
    await p.evaluate(() => { Object.assign(AT[0], { eq: 'EQ-T', tec: 'Técnico (TESTE)', tipo: 'corretiva', cond: 'linha', mf: '_', mfTxt: 'Folga (TESTE)', acao: 'Ajuste' }); salvar(); });
    await p.click('#bSalvar'); await p.waitForSelector('#novo'); await p.waitForSelector('.toast:has-text("Salvo no celular. Completo.")');
    console.log('ok Salvar: grava, volta à lista, diz o que falta (Completar reabre) ou "Completo"; nada é enviado');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
