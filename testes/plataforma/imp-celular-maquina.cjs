// Plataforma 3.2.69 · Importar turno do celular: máquina fora do cadastro é escolhida na prévia (ou "Gravar sem máquina");
// ID de operador fora do cadastro não é gravado (fica em Sem responsável). Dados fictícios (demonstração), só na memória.
const path = require('path'), R = path.resolve(__dirname, '../..') + '/';
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), assert = require('assert/strict');
const html = fs.readFileSync(R+'Plataforma.html');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')());
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
  await page.evaluate(() => { location.hash = '#/oee'; });
  const oee = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
  await oee.waitForFunction(() => typeof CelImp !== 'undefined' && typeof db === 'function', null, { timeout: 60000 });
  const info = await oee.evaluate(() => {
    const d = db(), dia = d.productionDays.filter(x => !x.deleted).map(x => x.date).sort().pop() || '2026-12-07';
    d.downtimeCodes.filter(c => c.code === 'FME').forEach(c => { c.allowsManualDuration = true; }); const code = d.downtimeCodes.find(c => c.code === 'FME');
    const cat = d.catalogs[0];
    const P = { a: 'meu-turno', v: 1, id: 'tmaq', editadoEm: '2026-12-13T10:00:00Z', d: dia, t: 'T1', c: cat.code, op: 'Fulano', opId: 'nao-existe', u: 'mil', s: [['06:00', '07:00', null]], p: [['06:00', 5, code.code, code.name, 'ZZ9', 'Máquina nova']], f: true };
    localStorage.removeItem(vacCelCaixa.chave()); vacCelCaixa.receber(P); CelImp.caixa(); return { dia, P };
  });
  await oee.waitForSelector('#cxTab');
  const linha = await oee.locator('#cxTab').innerText(); assert.match(linha, /não está no cadastro/i); assert.match(linha, /Sem responsável/i);
  await oee.click('[data-cxv]'); await oee.waitForSelector('#cxPrev select[data-cmaq]');
  await oee.click('[data-cxg]'); await oee.waitForTimeout(500);
  assert.match(await oee.locator('#cxTab').innerText(), /Escolha a máquina|não está no cadastro/i);
  await oee.click('[data-cxv]'); await oee.selectOption('#cxPrev select[data-cmaq]', '__sem'); await oee.waitForTimeout(300);
  assert.equal(await oee.locator('#cxPrev select[data-cmaq]').inputValue(), '__sem', 'escolha mantida após redesenhar');
  await oee.evaluate(() => db().downtimeCodes.filter(c => c.code === 'FME').forEach(c => { c.allowsManualDuration = true; })); await oee.click('[data-cxg]'); await oee.waitForTimeout(800); await oee.waitForFunction(() => /Gravado/i.test(document.getElementById('cxTab').innerText), null, { timeout: 10000 });
  const g = await oee.evaluate(dia => { const day = db().productionDays.find(x => !x.deleted && x.date === dia && x.lineId === 'line_vac'); const ev = day.events.filter(e => !e.deleted && e.turnoCel === 'tmaq'); const ps = day.shifts.find(s => !s.deleted && s.snap.code === 'T1'); return { n: ev.length, eq: ev[0]?.equipmentId, note: ev[0]?.note, rid: ps.responsibleId, r: ps.responsible }; }, info.dia);
  console.log(JSON.stringify(g));
  assert.equal(g.n, 1); assert.equal(g.eq, null); assert.match(g.note, /Máquina nova/); assert.equal(g.rid, null);
  assert.deepEqual(erros, []); console.log('OK prévia: seletor, bloqueio, gravar sem máquina, ID desconhecido não gravado');
  await browser.close(); srv.close();
})().catch(e => { console.error(e); process.exit(1); });
