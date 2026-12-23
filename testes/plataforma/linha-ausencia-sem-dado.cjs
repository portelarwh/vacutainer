// 3.2.189 (devolução do juiz do #397; contrato 1: ausência ou erro nunca vira zero). Linha 360° sem o resumo de Iniciativas e/ou de
// Equipamentos: a linha "Risco" do e-mail diz "sem dado" para a fonte que falta e a situação não conclui "Adequado"; sem Paradas e sem
// Equipamentos, o resumo da área e o pino dizem "sem dado" (não "0 min parados · 0 ocorrência(s) · 0 OS aberta(s)" nem "OS abertas: 0"); a
// Linha 360° usa exatamente "sem dado", como o Equipamentos. E o quadro do Equipamentos sem o resumo do Paradas diz "Paradas: sem dado", não
// "Sem paradas".
// Demonstração (dados fictícios); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), page = await ctx.newPage(), erros = [], externos = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const l = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await l.waitForFunction(() => typeof App !== 'undefined' && typeof Ext !== 'undefined' && Ext.inic && Ext.equip && Ext.par && window.vacPagina?.pronto(), null, { timeout: 60000 });
    await l.evaluate(() => { window.__ext = { inic: Ext.inic, equip: Ext.equip, par: Ext.par }; vacEmail.copiar = async d => { window.__d = d; return true; }; });
    const email = semFontes => l.evaluate(async semFontes => { Object.assign(Ext, window.__ext); for (const k of semFontes) Ext[k] = null; window.__d = null; await emailLinha();
      const d = window.__d; return { status: d.status, risco: ((d.resumo || []).find(x => x.rot === 'Risco') || {}).txt || null }; }, semFontes);
    // 1 · e-mail: linha "Risco" e situação
    const base = await email([]); assert.ok(base.risco, 'com as duas fontes há a linha Risco');
    for (const sem of [['inic'], ['equip'], ['inic', 'equip']]) {
      const r = await email(sem), nome = 'sem ' + sem.join(' e ');
      assert.ok(r.risco, nome + ': a linha Risco aparece (dizendo o que falta)');
      assert.match(r.risco, /sem dado/, nome + ': Risco diz "sem dado": ' + r.risco);
      assert.doesNotMatch(r.risco, /Nenhuma OS ou ação atrasada/, nome + ': não conclui "nenhuma atrasada": ' + r.risco);
      if (sem.includes('inic')) assert.doesNotMatch(r.risco, /\b0 ação/, nome + ': ações não viram 0: ' + r.risco);
      if (sem.includes('equip')) assert.doesNotMatch(r.risco, /\b0 OS/, nome + ': OS não viram 0: ' + r.risco);
      assert.notEqual(r.status, 'Adequado', nome + ': situação não conclui Adequado (' + r.risco + ')');
    }
    console.log('ok e-mail da Linha 360°: "Risco" diz "sem dado" para a fonte que falta e a situação não conclui "Adequado"');
    // 2 · planta: resumo da área e pinos
    const planta = (semFontes, cam) => l.evaluate(async ({ semFontes, cam }) => { Object.assign(Ext, window.__ext); for (const k of semFontes) Ext[k] = null; App.camada = cam; App.zona = 'preparo'; App.zonas = true; ir('mapa');
      await new Promise(r => setTimeout(r, 300)); const leg = document.querySelector('.l3-leg[role=status]');
      return { area: leg ? [...leg.querySelectorAll('span')].map(s => s.textContent).filter(x => x.trim()) : [], pinos: [...document.querySelectorAll('#cv [data-pin]')].map(b => b.getAttribute('title')), corpo: document.body.innerText }; }, { semFontes, cam });
    let m = await planta(['par', 'equip'], 'os');
    assert.ok(!m.area.some(x => /^0 min parados$|^0 ocorrência|^0 OS aberta/.test(x)), 'resumo da área sem Paradas e sem Equipamentos não vira 0: ' + m.area.join(' | '));
    assert.ok(m.area.includes('Tempo parado: sem dado') && m.area.includes('Ocorrências: sem dado') && m.area.includes('OS abertas: sem dado'), 'resumo da área diz "sem dado": ' + m.area.join(' | '));
    assert.ok(m.pinos.length >= 10 && m.pinos.every(x => /OS abertas: sem dado /.test(x)), 'pinos: "OS abertas: sem dado", não 0: ' + m.pinos.slice(0, 2).join(' | '));
    m = await planta(['inic'], 'ac');
    assert.ok(m.pinos.every(x => /Ações abertas: sem dado /.test(x)) && m.area.includes('Ações: sem dado'), 'Ações: "sem dado" (singular): ' + m.area.join(' | '));
    m = await planta([], 'os');
    assert.ok(m.area.some(x => / min parados$/.test(x)) && m.area.some(x => / OS aberta\(s\)$/.test(x)), 'com as fontes lidas, os números de antes: ' + m.area.join(' | '));
    assert.ok(m.pinos.every(x => !/sem dado/.test(x)), 'com as fontes lidas, pinos com número');
    m = await planta(['par', 'equip', 'inic'], 'min');
    assert.doesNotMatch(m.corpo, /sem dados/, 'a Linha 360° usa exatamente "sem dado"');
    console.log('ok planta da Linha 360°: resumo da área e pinos dizem "sem dado" sem a fonte; com a fonte, os números de antes');
    await l.evaluate(() => Object.assign(Ext, window.__ext));
    // 3 · Equipamentos: quadro de saúde sem o resumo do Paradas
    await page.evaluate(() => { location.hash = '#/equip'; });
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForSelector('.sq-g', { timeout: 30000 });
    const quadro = () => f.evaluate(() => { App.tab = 'saude'; App.viz = 'quadro'; App.gav = null; render(); const c = [...document.querySelectorAll('.sq-t .sq-r li:first-child')].map(x => x.textContent.trim());
      App.gav = document.querySelector('.sq-t [data-eqgav]').dataset.eqgav; render(); const g = document.querySelector('.gav').innerText; App.gav = null; render(); return { c, g }; });
    await f.evaluate(() => { window.__par = Ext.par; Ext.par = null; });
    let q = await quadro();
    assert.ok(q.c.length >= 5 && q.c.every(x => x === 'Paradas: sem dado'), 'quadro sem o Paradas: "Paradas: sem dado", não "Sem paradas": ' + [...new Set(q.c)].join(' | '));
    assert.doesNotMatch(q.g, /Sem paradas no período/, 'gaveta sem o Paradas não diz "Sem paradas no período"');
    await f.evaluate(() => { Ext.par = { ...window.__par, eventos: [] }; });
    q = await quadro();
    assert.ok(q.c.every(x => x === 'Sem paradas'), 'com o Paradas lido e nenhuma parada: "Sem paradas": ' + [...new Set(q.c)].join(' | '));
    await f.evaluate(() => { Ext.par = window.__par; });
    console.log('ok quadro do Equipamentos: "Paradas: sem dado" sem o resumo do Paradas; "Sem paradas" com o resumo lido e nenhuma parada');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
    console.log('linha-ausencia-sem-dado: ok');
  } catch (e) { console.error('FALHA linha-ausencia-sem-dado:', e.message || e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
