// Linha 2.40.1 · Operação no celular gerado pela Administração, sem rede externa e com dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');
    await ctx.close();
    const hora = h => new Date('2026-12-18T' + h + ':00-03:00');
    const celular = async h => {
      const c = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(hora(h));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => p.on('pageerror', e => erros.push(e.message)));
      return c;
    };
    const abrir = async c => {
      const p = await c.newPage();
      await p.goto(base + '/Linha.html');
      await p.click('[data-m="op"]');
      await p.waitForSelector('#lancar');
      return p;
    };
    const grade = async p => { await p.click('#lancar'); await p.waitForSelector('[data-real]'); };
    const turnos = p => p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos') || '[]'));
    const digitar = async (p, k, v) => {
      await p.fill('[data-real="' + k + '"]', String(v));
      await p.waitForFunction(([i, n]) => JSON.parse(localStorage.getItem('mt.turnos')).some(t => t.slots[i].real === n), [k, v]);
    };
    const c = await celular('03:00'), p = await abrir(c);
    assert.match(await p.innerText('.tcard'), /17\/12 23:00.*18\/12 06:00/);
    await grade(p);
    await digitar(p, 4, 123);
    for (const width of [320, 344, 360, 390, 412]) {
      await p.setViewportSize({ width, height: 640 });
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth &&
        [...document.querySelectorAll('#otabs, #otabs button, [data-real="4"]')].every(e => e.scrollWidth <= e.clientWidth)), 'grade e etapas em ' + width);
    }
    await p.setViewportSize({ width: 320, height: 568 });
    const posicao = await p.evaluate(() => {
      document.querySelector('[data-real="4"]').scrollIntoView({ block: 'center' });
      return ['#vacBar', '.hh', '[data-real="4"]', '#barra'].map(seletor => {
        const { top, bottom } = document.querySelector(seletor).getBoundingClientRect();
        return { top, bottom };
      });
    });
    const [topo, titulos, entrada, acoes] = posicao;
    assert.ok(titulos.top >= topo.bottom && titulos.bottom <= entrada.top && entrada.bottom <= acoes.top, 'títulos e campo à vista');
    for (const v of ['-5', '1e3', '1,5']) {
      const i = p.locator('[data-real="4"]');
      await i.fill(v); await i.press('Enter');
      assert.equal(await i.evaluate(e => e.validity.valid), false);
      assert.equal((await turnos(p))[0].slots[4].real, 123);
    }
    await digitar(p, 4, 0);
    await p.click('#vacHome');
    assert.doesNotMatch(await p.innerText('[data-m="op"]'), /ontem|feche/i);
    console.log('ok madrugada, grade, recusa de entradas inválidas e zero explícito');

    await p.click('[data-m="op"]'); await grade(p);
    await digitar(p, 1, 25);
    await p.click('[data-et="turno"]');
    await p.selectOption('#op', { index: 1 });
    await p.fill('#lote', '00501'); await p.locator('#lote').blur();
    await p.click('#fechar'); await p.click('#fok'); await p.waitForSelector('#waTxt');
    await p.click('#vacHome'); await p.click('[data-m="op"]');
    assert.match(await p.innerText('.tcard'), /25[\s\S]*Turno fechado/);
    await c.clock.setFixedTime(hora('08:10'));
    await p.click('#vacHome'); await p.click('[data-m="op"]');
    await p.click('[data-mais]'); await p.click('#fReab'); await p.waitForSelector('[data-real]');
    await p.click('#vacVoltar');
    assert.match(await p.innerText('#lancar'), /08:00/);
    await grade(p); await digitar(p, 2, 39);
    const lista = await turnos(p);
    assert.equal(lista.find(t => t.turno === 'T3').slots[2].real, null);
    assert.equal(lista.find(t => t.turno === 'T1').slots[2].real, 39);
    console.log('ok cartão fechado e destino do lançamento depois de reabrir o turno anterior');

    const outro = await abrir(c); await grade(outro);
    await digitar(p, 3, 35);
    await outro.fill('[data-real="4"]', '45');
    await outro.waitForSelector('#conflitoTurnos');
    assert.equal((await turnos(p)).find(t => t.turno === 'T1').slots[3].real, 35);
    const [copia] = await Promise.all([outro.waitForEvent('download'), outro.click('#copiarTurnos')]);
    assert.equal(JSON.parse(fs.readFileSync(await copia.path())).turnos.find(t => t.turno === 'T1').slots[4].real, 45);
    await c.close();
    console.log('ok aba desatualizada não sobrescreve a outra e permite baixar a cópia');

    const dia = await celular('05:59'), m = await abrir(dia);
    assert.match(await m.innerText('#lancar'), /05:00/);
    await dia.clock.setFixedTime(hora('06:01'));
    await m.click('#lancar');
    assert.equal((await turnos(m)).length, 0, 'toque na hora desatualizada não cria turno');
    assert.match(await m.innerText('#lancar'), /06:00/);
    await grade(m);
    assert.equal((await turnos(m))[0].turno, 'T1');
    console.log('ok virada exige conferir o horário antes de gravar');
    for (const [mod, qr] of [['ges', '#gesQr'], ['chk', '#ckQr']]) {
      await m.goto(base + '/Linha.html');
      await m.click('[data-m="' + mod + '"]');
      await m.click(qr); await m.waitForSelector('#foto');
      await m.click('#canc'); await m.waitForSelector('[data-m="op"]');
    }
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    console.log('ok atalhos para o leitor de QR em Indicadores e Checklist');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
