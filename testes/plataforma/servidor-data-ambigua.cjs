// Plataforma 3.2.38 · Servidor (MES): data ambígua no CSV (07/12/2026). Arquivo em D/M/AAAA 24 h com dias até 12 (ex.: 03/12/2026) era lido
// calado como M/D (12 de março) e a importação substituía o período errado. Agora: dia > 12 → D/M; mês > 12 ou AM/PM → M/D; ambíguo →
// o período mais curto e, no empate, o mais perto de hoje; a prévia avisa e oferece "Ler como …". Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), assert = require('assert/strict');
const html = fs.readFileSync(require('path').resolve(__dirname, '../../Plataforma.html'));
(async () => { const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()); const page = await b.newPage({ viewport: { width: 1440, height: 1000 } }); const erros = []; page.on('pageerror', e => erros.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
  await page.evaluate(() => { location.hash = '#/oee?tab=launch'; });
  const o = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame(); await o.waitForFunction(() => window.vacPagina?.pronto());
  const r = await o.evaluate(() => { const csv = l => 'Time,Catalogo,Lote,Caixa\n' + l.join('\n'), P = (l, o) => { const p = ServerData.parseCsv(csv(l), o); return [p.order, p.ambiguous, p.rows[0].t, p.rows[p.rows.length - 1].t]; };
    return {
      dm2dias: P(['03/12/2026 06:00:00,360060,T1,', '03/12/2026 06:01:00,,,1', '04/12/2026 00:10:00,,,2']),
      dm1dia: P(['03/12/2026 06:00:00,360060,T1,', '03/12/2026 06:01:00,,,1'], { hoje: '2026-12-07' }),
      dm1diaForcado: P(['03/12/2026 06:00:00,360060,T1,', '03/12/2026 06:01:00,,,1'], { hoje: '2026-12-07', order: 'mdy' }),
      us: P(['12/3/2026 6:00:00 AM,360060,T1,', '12/3/2026 6:01:00 AM,,,1']),
      dm25: P(['25/11/2026 06:00:00,360060,T1,', '25/11/2026 06:01:00,,,1']),
      md25: P(['11/25/2026 06:00:00,360060,T1,', '11/25/2026 06:01:00,,,1']),
      iso: P(['2026-12-03 06:00:00,360060,T1,', '2026-12-03 06:01:00,,,1']) }; });
    assert.deepEqual(r.dm2dias.slice(0, 3), ['dmy', true, '2026-12-03T06:00:00']);
  assert.deepEqual(r.dm1dia.slice(0, 3), ['dmy', true, '2026-12-03T06:00:00']);
  assert.deepEqual(r.dm1diaForcado.slice(0, 3), ['mdy', true, '2026-03-12T06:00:00']);
  assert.deepEqual(r.us.slice(0, 3), ['mdy', false, '2026-12-03T06:00:00']);
  assert.deepEqual(r.dm25.slice(0, 3), ['dmy', false, '2026-11-25T06:00:00']);
  assert.deepEqual(r.md25.slice(0, 3), ['mdy', false, '2026-11-25T06:00:00']);
  assert.deepEqual(r.iso.slice(0, 2), ['mdy', false]);
  console.log('ok leitura da data: D/M ou M/D decidido pelo dia > 12, AM/PM ou, se ambíguo, pelo período mais curto e mais perto de hoje');
  // prévia real: escolher o CSV, ver o aviso e trocar a leitura
  const fc = page.waitForEvent('filechooser'); await o.evaluate(() => { SrvUI.importFlow(); }); const ch = await fc;
  await ch.setFiles({ name: 'srv.csv', mimeType: 'text/csv', buffer: Buffer.from('Time,Catalogo,Lote,Caixa\n03/12/2026 06:00:00,360060,T1,\n03/12/2026 06:01:00,,,1\n03/12/2026 06:03:00,,,2\n') });
  await o.locator('#svAmb').waitFor(); const t1 = await o.locator('#svAmb').textContent();
  await o.click('#svOrd'); await o.locator('#svAmb').waitFor(); await o.waitForFunction(() => /M\/D\/AAAA/.test(document.querySelector('.modal .mb p').textContent));
  const t2 = await o.locator('.modal .mb p').first().textContent();
    assert.match(t1, /03\/12\/2026 06:00 a 03\/12\/2026 06:03/); assert.match(t2, /12\/03\/2026 06:00 a 12\/03\/2026 06:03/);
  console.log('ok prévia: data ambígua avisa o período e "Ler como M/D/AAAA" relê o arquivo');
  assert.deepEqual(erros, []); console.log('ok sem erro de JavaScript');
  await b.close(); srv.close(); })().catch(e => { console.error(e); process.exit(1); });
