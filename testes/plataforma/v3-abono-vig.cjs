// Plataforma 3.0.0 · pedidos do responsável (30/11/2026). Demonstração, dados fictícios.
// 1. VERSÃO-ÚNICA: plataforma e todos os módulos em 3.0.0.
// 2. ABONO-MES: "Produção encerrada antes" preenche o início com o minuto da última caixa do servidor no turno.
// 3. VIG-CORR: "Corrigir vigência" desativa a vigência com motivo e abre uma cópia com as mesmas datas para editar (ex.: divergência máxima da meta de OEE).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept('Divergência errada (fictício)')); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    // 1. versões
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const vs = await p.evaluate(() => [...document.querySelectorAll('textarea[data-vac-source]')].length);
    assert.ok(vs > 0);
    const html0 = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
    const mapa = JSON.parse(html0.match(/\{"oee":"[^}]+\}/)[0]);
    /* a partir de 3.0.0 cada módulo evolui pelo seu número (ex.: Produção 3.1.0 com a aba Setup): todos começam em 3 */
    assert.ok(Object.values(mapa).every(v => /^3\.\d+\.\d+$/.test(v)) && Object.keys(mapa).length >= 9, 'todos os módulos a partir de 3.0.0: ' + JSON.stringify(mapa));
    assert.match(html0, /const VERSION = "(?:[3-9]|\d{2,})\.\d+\.\d+"/, 'plataforma 3.x');
    console.log('ok versão 3.x na plataforma e nos ' + Object.keys(mapa).length + ' módulos');

    // 2. abono com a última caixa do servidor
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && typeof abonoUltimaCaixa === 'function', null, { timeout: 60000 });
    const caso = await f.evaluate(() => {
      const d = db(), segs = (d.server || {}).segments || [];
      for (const day of d.productionDays.filter(x => !x.deleted && segs.some(s => s.t0.slice(0, 10) === x.date))) for (const ps of day.shifts) {
        const u = abonoUltimaCaixa(day, ps); if (u == null) continue;
        const base = ServerData.dayStartMin(day.date), A = base + U.toMin(ps.snap.start), B = base + U.toMin(ps.snap.end) + (U.toMin(ps.snap.end) > U.toMin(ps.snap.start) ? 0 : 1440); let m1 = -Infinity;
        for (const sg of segs) for (const m of ServerData.dec(sg)) if (m >= A && m < B && m > m1) m1 = m;
        return { dayId: day.id, psId: ps.id, u, esperado: ((Math.ceil(m1 - 1e-9) - base) % 1440 + 1440) % 1440 };
      }
      return null;
    });
    assert.ok(caso, 'a demonstração tem turno com caixas do servidor');
    assert.equal(caso.u, caso.esperado, 'último minuto com caixa no turno');
    await f.evaluate(c => { const day = db().productionDays.find(x => x.id === c.dayId); abonoModal(day, c.psId); }, caso);
    await f.click('#abEnd');
    const tela = await f.evaluate(() => ({ s: document.querySelector('#abS').value, e: document.querySelector('#abE').value, m: document.querySelector('#abM').value, h: document.querySelector('#abH').textContent }));
    assert.equal(tela.s, await f.evaluate(u => U.hhmm(u), caso.u), 'início preenchido com a última caixa');
    assert.ok(tela.m === 'Produção encerrada antes' && /última caixa do servidor/.test(tela.h), JSON.stringify(tela));
    await f.evaluate(() => document.querySelector('.mod-bg [data-close]')?.click());
    console.log('ok abono "Produção encerrada antes": início ' + tela.s + ' pela última caixa do servidor, fim ' + tela.e);

    // 3. corrigir vigência da meta de OEE
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const a = await (await p.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await a.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && (Cad.D.metasOee || []).length, null, { timeout: 60000 });
    const cod = await a.evaluate(() => Cad.D.metasOee[0].codigo), w = (ms = 600) => a.waitForTimeout(ms);
    await a.evaluate(c => { location.hash = '#cadastros/metasOee/' + encodeURIComponent(c); }, cod); await w(1200);
    await a.fill('#fvDe', '2027-03-01'); await a.click('#fvNova'); await w(); await a.click('#fSalvar'); await w(1500);
    await a.evaluate(c => { location.hash = '#cadastros/metasOee'; setTimeout(() => { location.hash = '#cadastros/metasOee/' + encodeURIComponent(c); }, 300); }, cod); await w(1500);
    const i = await a.evaluate(c => Cad.D.metasOee.find(x => x.codigo === c).vigencias.findIndex(v => v.de === '2027-03-01'), cod);
    assert.ok(i >= 0, 'vigência futura criada');
    await a.click(`[data-corvig="${i}"]`); await w();
    await a.fill(`[data-p="vigencias.${i}.divergenciaMaxPct"]`, '4'); await a.locator(`[data-p="vigencias.${i}.divergenciaMaxPct"]`).dispatchEvent('change'); await w();
    await a.click('#fSalvar'); await w(1500);
    const r = await a.evaluate(c => { const it = Cad.D.metasOee.find(x => x.codigo === c); return { v: it.vigencias.filter(v => v.de === '2027-03-01').map(v => +v.divergenciaMaxPct), d: (it.vigenciasDesativadas || []).filter(v => v.de === '2027-03-01').map(v => v.motivoDesativacao) }; }, cod);
    assert.deepEqual(r.v, [4], 'a vigência corrigida tem a divergência nova');
    assert.ok(r.d.length === 1 && /corrigida: Divergência errada/.test(r.d[0]), 'a original fica em Desativadas com o motivo: ' + JSON.stringify(r));
    console.log('ok Corrigir vigência: original em Desativadas com o motivo, cópia com as mesmas datas e a divergência nova');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
