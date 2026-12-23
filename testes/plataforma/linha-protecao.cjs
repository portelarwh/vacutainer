// Linha 2.40.2 · proteção dos dados do Operação no celular (auditoria 19/12/2026: A1, A2, A3, M4, M5, B7), dados fictícios e sem rede externa.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'linha-protecao-'));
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
    const dialogos = [];
    const celular = async () => {
      const c = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date('2026-12-18T10:20:00-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => { dialogos.push(d.message()); d.accept(); }); });
      return c;
    };
    const abrir = async c => { const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.click('[data-m="op"]'); await p.waitForSelector('main'); return p; };
    const grade = async p => { await p.click('#lancar'); await p.waitForSelector('[data-real]'); };
    const turnos = p => p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos') || '[]'));
    const digitar = async (p, k, v) => {
      await p.fill('[data-real="' + k + '"]', String(v));
      await p.waitForFunction(([i, n]) => JSON.parse(localStorage.getItem('mt.turnos') || '[]').some(t => t.slots[i] && t.slots[i].real === n), [k, v]);
    };

    // A1 · duas abas no mesmo turno: Juntar grava as horas das duas, sem recarregar
    let c = await celular(); let a = await abrir(c); await grade(a); const b = await abrir(c); await grade(b);
    await digitar(a, 3, 35);
    await b.fill('[data-real="4"]', '45'); await b.waitForSelector('#conflitoTurnos #juntarTurnos');
    await b.click('#juntarTurnos'); await b.waitForSelector('#conflitoTurnos', { state: 'detached' });
    let L = await turnos(b); assert.equal(L.length, 1); assert.deepEqual([L[0].slots[3].real, L[0].slots[4].real], [35, 45], 'as duas abas preservadas');
    await digitar(b, 5, 50);
    assert.equal((await turnos(b))[0].slots[3].real, 35, 'depois de juntar, a aba volta a gravar sem perder a outra');
    // mesma hora alterada nas duas: pergunta; OK mantém o desta aba
    await a.fill('[data-real="2"]', '20'); await a.waitForSelector('#conflitoTurnos #juntarTurnos'); dialogos.length = 0;
    await a.click('#juntarTurnos'); await a.waitForSelector('#conflitoTurnos', { state: 'detached' });
    L = await turnos(a); assert.deepEqual([L[0].slots[2].real, L[0].slots[5].real], [20, 50]);
    await b.fill('[data-real="2"]', '22'); await b.waitForSelector('#conflitoTurnos #juntarTurnos');
    dialogos.length = 0; await b.click('#juntarTurnos'); await b.waitForSelector('#conflitoTurnos', { state: 'detached' });
    assert.ok(dialogos.some(m => /duas abas/.test(m)), 'pergunta quando a mesma hora mudou nas duas abas');
    L = await turnos(b); assert.equal(L[0].slots[2].real, 22, 'OK mantém o valor desta aba');
    console.log('ok A1: Juntar com a outra aba preserva as duas e pergunta quando a mesma hora mudou');

    // A1 · cópia baixada volta pelo Importar (mesmo id, conteúdo diferente: pergunta e substitui)
    const [cp] = await Promise.all([b.waitForEvent('download'), b.evaluate(() => exportarTurnos())]);
    const copia = JSON.parse(fs.readFileSync(await cp.path(), 'utf8')); copia.turnos[0].slots[6].real = 66;
    const arqCopia = path.join(tmp, 'copia.json'); fs.writeFileSync(arqCopia, JSON.stringify(copia));
    await b.click('#vacHome'); await b.click('[data-m="op"]'); await b.click('#tabs a[href="#historico"]'); await b.waitForSelector('#imp', { state: 'attached' });
    dialogos.length = 0; await b.setInputFiles('#imp', arqCopia);
    await b.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].slots[6].real === 66);
    assert.ok(dialogos.some(m => /Substituir/.test(m)), 'confirma antes de substituir');
    console.log('ok A1: a cópia com o mesmo turno substitui depois de confirmar');

    // A2 · arquivo malformado: nada é gravado e o app continua
    const antes = JSON.stringify(await turnos(b));
    const ruim = path.join(tmp, 'ruim.json'); fs.writeFileSync(ruim, JSON.stringify({ turnos: [{ data: '2026-12-17', turno: 'T1', fechado: true }] }));
    await b.setInputFiles('#imp', ruim); await b.waitForTimeout(400);
    assert.equal(JSON.stringify(await turnos(b)), antes, 'arquivo malformado não grava nada');
    assert.match(await b.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' ')), /Nada foi importado/);
    await b.click('#vacHome'); await b.click('[data-m="op"]'); await b.waitForSelector('#lancar');
    console.log('ok A2: importação malformada recusada inteira, app segue abrindo');
    await c.close();

    // A3 · scrap só inteiros sem separador; gel com ponto de milhar recusado; B7 troca de etapa com valor inválido
    c = await celular(); a = await abrir(c); await grade(a);
    await a.click('[data-et="scrap"]'); await a.waitForSelector('#scT');
    for (const v of ['1.000', '2,000', '-3', '1e3']) {
      await a.fill('#scT', v); await a.locator('#scT').blur(); await a.waitForTimeout(150);
      assert.equal((await turnos(a))[0].scrapTotal, null, 'scrap "' + v + '" recusado');
      assert.equal(await a.locator('#scT').evaluate(e => e.validity.valid), false);
    }
    await a.click('[data-et="gel"]');
    assert.equal(await a.evaluate(() => document.querySelector('main').dataset.etapa), 'scrap', 'não troca de etapa com scrap inválido');
    await a.fill('#scT', '1000'); await a.locator('#scT').blur(); await a.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].scrapTotal === 1000);
    await a.fill('#scT', '0'); await a.locator('#scT').blur(); await a.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].scrapTotal === 0);
    await a.click('[data-et="gel"]'); await a.waitForSelector('#gA');
    await a.fill('#gA', '1.250'); await a.locator('#gA').blur(); await a.waitForTimeout(150);
    assert.equal((await turnos(a))[0].gel.aplicadoKg, null, 'gel "1.250" ambíguo recusado');
    await a.fill('#gA', '1,25'); await a.locator('#gA').blur(); await a.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].gel.aplicadoKg === 1.25);
    await a.fill('#gA', '12.5'); await a.locator('#gA').blur(); await a.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].gel.aplicadoKg === 12.5);
    assert.equal(await a.inputValue('#gA'), '12,5', 'o peso aceito volta ao campo com vírgula (eco do valor lido)');
    console.log('ok A3/B7: scrap inteiro sem separador, gel sem milhar ambíguo, etapa não troca com valor inválido');

    // parada: minutos só inteiros
    await a.click('[data-et="horas"]'); await a.click('[data-addp="1"]'); await a.waitForSelector('#pmin');
    await a.fill('#pmin', '7.5'); if (await a.$('[data-pcat]')) await a.click('[data-pcat]'); await a.click('[data-mot]'); await a.click('#pok'); await a.waitForTimeout(150);
    assert.equal((await turnos(a))[0].slots[1].par.length, 0, 'minuto fracionado recusado');
    await a.fill('#pmin', '7'); await a.click('#pok'); await a.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].slots[1].par.length === 1);
    console.log('ok paradas: minutos inteiros');
    await c.close();

    // M5 · turno ilegível no aparelho: abre, avisa, baixa a cópia bruta e só então remove
    c = await celular(); const p0 = await c.newPage(); await p0.goto(base + '/Linha.html');
    const bom = { id: 'bom1', data: '2026-12-17', turno: 'T1', cat: '360060', slots: [{ de: '06:00', ate: '07:00', min: 60, real: 50, par: [] }], gel: { aplicadoKg: null, itens: {} }, fechado: true };
    await p0.evaluate(v => localStorage.setItem('mt.turnos', v), JSON.stringify([bom, { id: 'ruim', data: '2026-12-17' }]));
    await p0.click('[data-m="op"]'); await p0.waitForSelector('#conflitoTurnos');
    assert.match(await p0.innerText('#conflitoTurnos'), /ilegíve/);
    assert.equal(await p0.locator('#limparIlegiveis').isDisabled(), true, 'remover só depois de baixar');
    const [bruto] = await Promise.all([p0.waitForEvent('download'), p0.click('#copiarTurnos')]);
    assert.equal(JSON.parse(fs.readFileSync(await bruto.path(), 'utf8')).length, 2, 'cópia bruta com tudo, inclusive o ilegível');
    await p0.click('#limparIlegiveis'); await p0.waitForSelector('#conflitoTurnos', { state: 'detached' });
    assert.deepEqual((await turnos(p0)).map(t => t.id), ['bom1']);
    await p0.click('#vacHome'); await p0.click('[data-m="op"]'); await p0.waitForSelector('#lancar');
    assert.equal(await p0.$('#conflitoTurnos'), null);
    console.log('ok M5: turno ilegível não trava o app; cópia bruta antes de remover');
    await c.close();

    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
