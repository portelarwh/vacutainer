// TEXTOS-PEQUENOS (01/01/2027) · 1 Produção › Paradas e Resultados com o quadro em 701 px: nenhuma escolha do filtro aparece cortada ("Linha Vacutainer");
// 2 Operação do Linha em 360 px: nome longo do operador (com e sem espaço) não passa da tela nem da imagem do turno. Dados fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const { montar, novoReceptor } = require('./avisos-base.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
async function filtro() {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const p = await browser.newPage({ viewport: { width: 701, height: 900 } }); await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee'); const f = await require('./quadro-pronto.cjs')(p, 'Módulo Produção');
    const larg = () => f.evaluate(() => innerWidth);
    for (const aba of ['overview', 'stops', 'history']) for (const w of [701, 760, 821]) {
      await p.evaluate(a => { location.hash = '#/oee?tab=' + a; }, aba);
      for (let i = 0; i < 5 && await larg() !== w; i++) { await p.setViewportSize({ width: p.viewportSize().width + w - await larg(), height: 900 }); await p.waitForTimeout(200); }
      assert.equal(await larg(), w, 'largura do quadro');
      const mede = () => f.evaluate(() => [...document.querySelectorAll('#gFilters select')].filter(e => e.getClientRects().length).map(e => {
        const s = getComputedStyle(e), c = document.createElement('canvas').getContext('2d'); c.font = s.font; const t = e.selectedOptions[0]?.text || '';
        return { t, texto: Math.ceil(c.measureText(t).width), cabe: Math.floor(e.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight) - 18) }; }));
      await f.waitForFunction(() => [...document.querySelectorAll('#gFilters select')].some(e => e.getClientRects().length)); await p.waitForTimeout(400);
      const L = await mede(); assert.ok(L.some(x => x.t === 'Linha Vacutainer'), aba + ': filtro da linha na tela'); assert.deepEqual(L.filter(x => x.texto > x.cabe), [], aba + ' em ' + w + ' px: escolha cortada');
    }
    console.log('ok filtro da Visão geral, Paradas e Resultados: nenhuma escolha cortada em 701, 760 e 821 px');
  } finally { if (browser) await browser.close(); srv.close(); }
}
async function operador() {
  const T = await montar();
  try {
    for (const nome of ['Maximiliano Bartolomeu Vasconcelos de Albuquerque Cavalcanti Fictício Terceiro da Silva e Souza', 'Wolfeschlegelsteinhausenbergerdorff-Fictício']) {
      const m = await T.abrir({ hora: '2026-12-14T14:35', R: novoReceptor(), corpos: [], init: [() => { sessionStorage.setItem('linha.aberto', '1'); const f = CanvasRenderingContext2D.prototype.fillText; window.__fora = []; CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { if (this.textAlign !== 'center' && x + this.measureText(t).width > this.canvas.width) window.__fora.push(t); return f.apply(this, arguments); }; }],
        ls: { 'mt.operador': JSON.stringify(nome), 'mt.operadorId': '"9004"', 'linha.eu': '9004', 'linha.gente': { geradoEm: '2026-12-14T00:00:00Z', perfis: [{ c: 'P1', n: 'Operador', celular: { op: true, man: true, ges: true, chk: true, cad: true, enviar: false } }], gente: [{ id: '9004', n: nome, t: 'T2', p: 'P1' }] } } });
      await m.setViewportSize({ width: 360, height: 800 }); await m.click('[data-m="op"]'); await m.click('#lancar'); await m.clock.runFor(500);
      const id = await m.evaluate(() => { const t = TURNOS[0]; t.fechado = true; t.lote = 'L-FICTICIO-1'; salvarT(t.id); return t.id; });
      for (const r of ['inicio', 'historico', 'rel/' + id]) {
        await m.evaluate(r => { location.hash = '#' + r; }, r); await m.clock.runFor(1000);
        if (r !== 'rel/' + id) assert.ok((await m.locator('.it').first().innerText()).includes(nome.slice(0, 11)), r + ': o nome está no cartão');
        assert.deepEqual(await m.evaluate(() => [...document.querySelectorAll('main *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + 1).map(e => e.tagName + '.' + e.className)), [], r + ' em 360 px: passa da tela');
      }
      assert.deepEqual(await m.evaluate(() => window.__fora), [], 'texto cortado na imagem do turno'); await m.context().close();
    }
    assert.deepEqual(T.erros, []); console.log('ok nome longo do operador em 360 px: cabe no Início, no Histórico e na imagem do turno');
  } finally { await T.fim(); }
}
filtro().then(operador).then(() => console.log('ok textos-pequenos')).catch(e => { console.error(e); process.exitCode = 1; });
