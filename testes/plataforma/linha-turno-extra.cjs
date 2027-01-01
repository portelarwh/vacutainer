// Linha 2.40.5 · auditoria 19/12/2026, M3: lançar um turno fora do relógio (domingo/hora extra sem jornada, turno esquecido de hoje,
// ontem ou anteontem). Dados fictícios, sem rede externa. Prova:
//  1. domingo sem jornada: Início mostra "Outro turno"; a folha lista hoje como turno extra (só os que já começaram) e os 7 dias anteriores (2 até a entrega 6);
//  2. turno extra pede confirmação, nasce marcado (extra) com o horário do cadastro e sem turnos anteriores do dia; abre na tela do turno;
//  3. turno esquecido (2º turno de sexta, já terminado) é criado com a data certa; turno futuro de hoje não aparece;
//  4. turno já aberto continua; turno fechado abre a folha (Reabrir para corrigir), sem duplicar.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [], dialogos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');
    await ctx.close();
    const celular = async quando => {
      const c = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await c.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
      await c.clock.setFixedTime(new Date(quando + '-03:00'));
      await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      c.on('page', p => { p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => { dialogos.push(d.message()); d.accept(); }); });
      const p = await c.newPage(); await p.goto(base + '/Linha.html'); await p.click('[data-m="op"]'); await p.waitForSelector('main');
      return { c, p };
    };
    const turnos = p => p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos') || '[]'));
    const opcoes = p => p.$$eval('.modal [data-outro]', L => L.map(b => b.dataset.outro));

    // 1 e 2 · domingo 20/12 10:00, sem jornada
    let { c, p } = await celular('2026-12-20T10:00:00');
    assert.match(await p.innerText('main'), /Nenhum turno cadastrado para hoje/);
    await p.click('#outroTurno'); await p.waitForSelector('.modal [data-outro]');
    const L1 = await opcoes(p);
    assert.ok(L1.includes('2026-12-20|T1'), 'hoje: 1º turno extra (já começou)');
    assert.ok(!L1.includes('2026-12-20|T2') && !L1.includes('2026-12-20|T3'), 'hoje: turnos que ainda não começaram ficam de fora');
    for (const t of ['T1', 'T2', 'T3']) { assert.ok(L1.includes('2026-12-19|' + t), 'ontem ' + t); assert.ok(L1.includes('2026-12-18|' + t), 'anteontem ' + t); }
    for (const d of ['17', '16', '15', '14', '13']) assert.ok(L1.includes('2026-12-' + d + '|T1'), 'até 7 dias atrás (entrega 6): ' + d);
    assert.ok(!L1.some(x => x.startsWith('2026-12-12')), 'nada além de 7 dias');
    assert.match(await p.innerText('.modal'), /turno extra/i, 'dia sem jornada aparece como turno extra');
    dialogos.length = 0;
    await p.click('.modal [data-outro="2026-12-20|T1"]'); await p.waitForSelector('#lote', { state: 'attached' });
    assert.ok(dialogos.some(d => /extra/i.test(d)), 'turno extra pede confirmação');
    let T = (await turnos(p)).find(x => x.data === '2026-12-20');
    assert.ok(T, 'turno de domingo criado'); assert.equal(T.turno, 'T1'); assert.equal(T.extra, true, 'marcado como extra');
    assert.deepEqual(T.seq.map(x => x.c), ['T1'], 'sem turnos anteriores do dia (não pede produção de outros turnos)');
    assert.equal(T.slots[0].de, '06:00'); assert.match(await p.innerText('body'), /1º Turno/);
    console.log('ok M3.1/2 domingo sem jornada: Outro turno lança turno extra confirmado, com horário do cadastro');
    await c.close();

    // 3 e 4 · sexta 18/12 23:10: 2º turno (14:30–23:00) esquecido; 3º turno é o de agora
    ({ c, p } = await celular('2026-12-18T23:10:00'));
    await p.click('#outroTurno'); await p.waitForSelector('.modal [data-outro]');
    const L2 = await opcoes(p);
    assert.ok(L2.includes('2026-12-18|T2') && L2.includes('2026-12-18|T1'), 'turnos de hoje já começados');
    dialogos.length = 0;
    await p.click('.modal [data-outro="2026-12-18|T2"]'); await p.waitForSelector('#lote', { state: 'attached' });
    assert.equal(dialogos.length, 0, 'turno da jornada não pede confirmação de extra');
    T = (await turnos(p)).find(x => x.turno === 'T2');
    assert.equal(T.data, '2026-12-18'); assert.ok(!T.extra, 'turno da jornada não é extra');
    console.log('ok M3.3 turno esquecido de hoje é criado com a data certa');
    // já aberto: continua, sem duplicar
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#outroTurno');
    await p.click('#outroTurno'); await p.waitForSelector('.modal [data-outro]');
    assert.match(await p.innerText('.modal [data-outro="2026-12-18|T2"]'), /Continuar/);
    await p.click('.modal [data-outro="2026-12-18|T2"]'); await p.waitForSelector('#lote', { state: 'attached' });
    assert.equal((await turnos(p)).filter(x => x.turno === 'T2').length, 1, 'não duplica o turno aberto');
    // fechado: abre a folha do turno
    await p.evaluate(() => { const t = TURNOS.find(x => x.turno === 'T2'); t.fechado = true; t.fechadoEm = new Date().toISOString(); return salvarT(); });
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#outroTurno');
    await p.click('#outroTurno'); await p.waitForSelector('.modal [data-outro]');
    assert.match(await p.innerText('.modal [data-outro="2026-12-18|T2"]'), /Fechado/);
    await p.click('.modal [data-outro="2026-12-18|T2"]'); await p.waitForSelector('#fReab');
    assert.equal((await turnos(p)).filter(x => x.turno === 'T2').length, 1, 'não duplica o turno fechado');
    console.log('ok M3.4 turno aberto continua; fechado abre a folha (Reabrir para corrigir)');
    await c.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    console.log('ok sem erro de JavaScript e sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
