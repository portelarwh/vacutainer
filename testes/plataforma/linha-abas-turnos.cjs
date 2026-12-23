// Linha 2.40.3 · auditoria 19/12/2026: A4 (Manutenção em duas abas), M6 (aba que só lê acompanha a outra; avisos de turno apagado),
// M1 (aba Meu turno com turno de outro dia aberto) e M2 (turnos abertos à vista). Dados fictícios, sem rede externa.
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
    const hora = h => new Date('2026-12-18T' + h + ':00-03:00'), dialogos = [];
    const celular = async h => {
      const c = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(hora(h));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => { dialogos.push(d.message()); d.accept(); }); });
      return c;
    };
    const modulo = async (c, m) => { const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.click('[data-m="' + m + '"]'); await p.waitForSelector('main'); return p; };
    const ler = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '[]'), k);

    // A4 · Manutenção em duas abas: a segunda não apaga a primeira; Juntar grava as duas
    let c = await celular('10:00'); const a = await modulo(c, 'man'), b = await modulo(c, 'man');
    await a.evaluate(() => { const x = novo(); x.sint = 'A'; AT.push(x); return salvar(); });
    assert.equal(await b.evaluate(() => AT.length), 1, 'aba sem mudanças acompanha a outra (evento storage)');
    await a.evaluate(() => { const x = novo(); x.sint = 'A2'; AT.push(x); return salvar(); });
    await b.waitForFunction(() => AT.length === 2);
    await b.evaluate(() => { AT.find(x => x.sint === 'A').sint = 'A editado por B'; });
    await a.evaluate(() => { const x = novo(); x.sint = 'A3'; AT.push(x); return salvar(); });
    await b.waitForSelector('#conflitoMM #juntarMM');
    assert.equal(await b.evaluate(() => salvar()), false, 'aba desatualizada não grava por cima');
    assert.deepEqual((await ler(b, 'mm.atend')).map(x => x.sint), ['A', 'A2', 'A3']);
    await b.click('#juntarMM'); await b.waitForSelector('#conflitoMM', { state: 'detached' });
    assert.deepEqual((await ler(b, 'mm.atend')).map(x => x.sint), ['A editado por B', 'A2', 'A3'], 'Juntar preserva as duas abas');
    assert.equal(await b.evaluate(() => { const x = novo(); x.sint = 'B'; AT.push(x); return salvar(); }), true, 'depois de juntar volta a gravar');
    // rotinas: mesma proteção
    await a.waitForFunction(() => AT.length === 4);
    await a.evaluate(() => { ROT.push({ id: 'r-a', linhas: [] }); return rotSalvar(); });
    await b.waitForFunction(() => ROT.length === 1);
    await b.evaluate(() => { ROT.push({ id: 'r-b', linhas: [] }); });
    await a.evaluate(() => { ROT.push({ id: 'r-a2', linhas: [] }); return rotSalvar(); });
    await b.waitForSelector('#conflitoMM #juntarMM'); await b.click('#juntarMM'); await b.waitForSelector('#conflitoMM', { state: 'detached' });
    assert.deepEqual((await ler(b, 'mm.rotinas')).map(x => x.id).sort(), ['r-a', 'r-a2', 'r-b']);
    console.log('ok A4: Manutenção e rotinas em duas abas sem perda; aba sem mudanças acompanha a outra');
    await c.close();

    // M6 · Operação: aba parada acompanha a outra sem bloquear; aviso de turno apagado não se perde entre abas
    c = await celular('10:00'); const o1 = await modulo(c, 'op'), o2 = await modulo(c, 'op');
    const enviado = (id, data) => ({ id, data, turno: 'T1', cat: '360060', operador: 'Ana', operadorId: '9001', lote: '1', op: '', slots: [{ de: '06:00', ate: '07:00', min: 60, real: 50, par: [] }], gel: { aplicadoKg: null, itens: {} }, scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, fechado: true, fechadoEm: data + 'T15:00:00.000Z', enviadoEm: data + 'T16:00:00.000Z' });
    await o1.evaluate(L => { TURNOS.push(...L); return salvarT(); }, [enviado('e1', '2026-12-15'), enviado('e2', '2026-12-16')]);
    await o2.waitForFunction(() => TURNOS.length === 2);
    await o1.evaluate(() => apagarTurno(TURNOS.find(t => t.id === 'e1')));
    await o2.waitForFunction(() => TURNOS.length === 1 && ALT.length === 1);
    await o2.evaluate(() => apagarTurno(TURNOS.find(t => t.id === 'e2')));
    assert.deepEqual((await ler(o2, 'mt.alteracoes')).map(x => x.id).sort(), ['e1', 'e2'], 'os dois avisos de turno apagado ficam');
    assert.equal(await o2.$('#conflitoTurnos'), null);
    console.log('ok M6: aba parada acompanha a outra; avisos de turno apagado preservados');
    await c.close();

    // M1/M2 · 3º turno de ontem aberto às 07:10: Meu turno pergunta qual; Início e menu mostram os abertos
    c = await celular('03:00'); const p = await modulo(c, 'op');
    await p.click('#lancar'); await p.waitForSelector('[data-real]');
    await p.fill('[data-real="1"]', '20'); await p.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].slots[1].real === 20);
    await c.clock.setFixedTime(hora('07:10'));
    await p.click('#vacHome'); await p.click('[data-m="op"]'); await p.waitForSelector('#lancar');
    assert.match(await p.innerText('#abertosOutros'), /17\/12\/2026[\s\S]*3º Turno/, 'Início mostra o turno aberto de ontem');
    await p.click('#tabs a[href="#turno"]'); await p.waitForSelector('#escolhaTurno');
    assert.match(await p.innerText('#escolhaTurno'), /3º Turno[\s\S]*Lançar 07:00/);
    await p.click('#escolhaLancar'); await p.waitForSelector('[data-real]');
    assert.match(await p.innerText('header'), /1º Turno/);
    const L = await ler(p, 'mt.turnos'); assert.deepEqual(L.map(t => t.turno), ['T3', 'T1']);
    await p.click('#vacHome');
    assert.match(await p.innerText('[data-m="op"]'), /2 turnos abertos[\s\S]*ontem/);
    await p.click('[data-m="op"]'); await p.click('#tabs a[href="#turno"]'); await p.waitForSelector('[data-real]');
    assert.match(await p.innerText('header'), /1º Turno/, 'com o turno do relógio aberto, Meu turno vai direto a ele');
    console.log('ok M1/M2: Meu turno escolhe entre o turno de ontem e o do relógio; abertos à vista no Início e no menu');
    await c.close();

    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
