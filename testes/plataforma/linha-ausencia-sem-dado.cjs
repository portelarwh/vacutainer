// 3.2.189 (devolução do juiz do #397; contrato 1: ausência ou erro nunca vira zero). Linha 360° sem o resumo de Iniciativas e/ou de
// Equipamentos: a linha "Risco" do e-mail diz "sem dado" para a fonte que falta e a situação não conclui "Adequado".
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
    await l.evaluate(() => Object.assign(Ext, window.__ext));
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido externo');
    console.log('linha-ausencia-sem-dado: ok');
  } catch (e) { console.error('FALHA linha-ausencia-sem-dado:', e.message || e); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
