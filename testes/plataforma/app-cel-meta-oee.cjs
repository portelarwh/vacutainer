// Plataforma 3.2.39 · meta de OEE por catálogo no celular (pedido do responsável, 07/12/2026). Demonstração, dados fictícios. Prova que a
// Administração manda ao app a mesma meta que a Produção usa (Engine.resolveTarget): só metas da linha do app (ou sem linha) e a mais
// específica nesta ordem: catálogo + ponto de OEE, catálogo, família + ponto de OEE, família, ponto de OEE, linha. Meta de outra máquina
// não vale para o catálogo nem para a linha. Também confere que o cadastro leva a categoria de cada tipo de parada (motivosCat).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); await page.clock.setFixedTime(new Date('2026-12-07T10:00:00-03:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP === 'object', null, { timeout: 60000 });

    const r = await f.evaluate(() => {
      const V = p => [{ de: '2026-01-01', ate: null, oeeMetaPct: p }];
      const meta = (codigo, o, p) => ({ codigo, ativo: true, linha: null, equipamento: null, familia: null, catalogo: null, ...o, vigencias: V(p) });
      const c = { codigo: 'C1', familia: 'F1', vigencias: [{ de: '2026-01-01', ate: null, pphNominal: 60000 }] };
      const oee = M => MT_APP.metaCat({ metasOee: M }, c, '2026-12-07', 'VAC', 'EQ9').oee;
      const LIN = meta('LIN', { linha: 'VAC' }, 70), OUTRA = meta('OUT', { linha: 'OUT', catalogo: 'C1' }, 99), EQX = meta('EQX', { equipamento: 'EQ1', catalogo: 'C1' }, 95);
      return {
        linha: oee([LIN, OUTRA, EQX]),                                                                     // outra linha e outra máquina não valem
        eqLinha: oee([meta('EQL', { equipamento: 'EQ1' }, 95), LIN]),                                     // meta de máquina não é a da linha
        ponto: oee([LIN, meta('PT', { equipamento: 'EQ9' }, 71)]),
        familia: oee([LIN, meta('PT', { equipamento: 'EQ9' }, 71), meta('FAM', { familia: 'F1' }, 72)]),
        famPonto: oee([meta('FAM', { familia: 'F1' }, 72), meta('FAMPT', { familia: 'F1', equipamento: 'EQ9' }, 73)]),
        catalogo: oee([meta('FAMPT', { familia: 'F1', equipamento: 'EQ9' }, 73), meta('CAT', { catalogo: 'C1' }, 75), EQX]),
        catPonto: oee([meta('CAT', { catalogo: 'C1' }, 75), meta('CATPT', { catalogo: 'C1', equipamento: 'EQ9' }, 80)]),
        semMeta: MT_APP.metaCat({ metasOee: [] }, c, '2026-12-07', 'VAC', 'EQ9'),
        meta: MT_APP.metaCat({ metasOee: [meta('CAT', { catalogo: 'C1' }, 75)] }, c, '2026-12-07', 'VAC', 'EQ9').meta,
        cfg: (() => { const x = MT_APP.cfg(Cad.D).c; return { cat: x.motivosCat, mot: x.motivos }; })()
      };
    });
    assert.equal(r.linha, 0.70, 'meta de outra linha e de outra máquina não vale: fica a da linha');
    assert.equal(r.eqLinha, 0.70, 'meta só de outra máquina não substitui a da linha');
    assert.equal(r.ponto, 0.71, 'ponto de OEE vale mais que a linha');
    assert.equal(r.familia, 0.72, 'família vale mais que o ponto de OEE');
    assert.equal(r.famPonto, 0.73, 'família + ponto de OEE vale mais que a família');
    assert.equal(r.catalogo, 0.75, 'catálogo vale mais que família + ponto; catálogo de outra máquina não vale');
    assert.equal(r.catPonto, 0.80, 'catálogo + ponto de OEE é a mais específica');
    assert.deepEqual(r.semMeta, { meta: 60, oee: null, pph: 60000 }, 'sem meta de OEE: o PPH (60 mil/h) e a meta de OEE ausente');
    assert.equal(r.meta, 45, 'meta por hora = PPH × OEE meta (60 mil × 75% = 45 mil/h)');
    console.log('ok meta de OEE do celular na ordem da Produção: catálogo + ponto › catálogo › família + ponto › família › ponto › linha; outra linha ou máquina não vale');
    assert.ok(r.cfg.mot.every(m => typeof r.cfg.cat[m] === 'string') && r.cfg.cat['Falha mecânica'] === 'Quebra' && r.cfg.cat['Troca de catálogo'] === 'Setup', 'categoria de cada tipo de parada: ' + JSON.stringify(r.cfg.cat));
    console.log('ok cadastro do celular leva a categoria de cada tipo de parada: ' + JSON.stringify(r.cfg.cat));
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
