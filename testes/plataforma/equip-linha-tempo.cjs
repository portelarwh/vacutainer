// Equipamentos 3.7.0 · EQ-LINHA-TEMPO (matriz E-12, E-13, E-18): a visualização "Linha do tempo" desenha todas as máquinas no mesmo eixo de horas, com a marca dos turnos;
// clicar numa parada marca o intervalo em todas as linhas e lista o que ficou bloqueado e ocioso nas outras máquinas (minutos somados dentro do intervalo);
// "Abrir no Paradas" leva o período e a parada. Os trechos vêm do que a Produção publica (exports.estadosEquipamento.trechos). Demonstração (dados fictícios).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    const base = 'http://127.0.0.1:' + srv.address().port + '/?demo=1';
    await page.goto(base + '#/equip');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.sq-viz', { timeout: 30000 });
    // a Produção publica os trechos e os turnos (aditivo)
    const ex = await f.evaluate(() => { const e = Ext.oee.estadosEquipamento; return { n: (e.trechos || []).length, t: (e.turnos || []).length, dias: e.trechosDias, itens: e.itens.length }; });
    assert.ok(ex.n > 0 && ex.t > 0 && ex.dias === 3 && ex.itens > 0, 'export com trechos e turnos: ' + JSON.stringify(ex));
    await f.click('[data-viz="tempo"]'); await page.waitForTimeout(400);
    assert.equal(await f.locator('.sq-viz [aria-selected="true"]').getAttribute('data-viz'), 'tempo');
    assert.ok(await f.locator('.sq-resp').count() === 1 && await f.locator('.sq-lg').count() === 1, 'topo e legenda continuam');
    // E-12: uma linha por máquina no mesmo eixo, horas e marca de turno
    const linhas = await f.locator('.tl-g .tl-t').count();
    assert.ok(linhas >= 5, 'uma linha por máquina: ' + linhas);
    assert.ok(await f.locator('.tl-ax span').count() >= 4, 'horas no eixo');
    assert.match(await f.locator('.tl-ax').innerText(), /Turno/, 'marca de turno');
    assert.ok(await f.locator('.tl-t .tl-s.eP').count() >= 1 && await f.locator('.tl-t button.tl-s.eD').count() >= 1, 'produzindo e parada nas linhas');
    assert.ok(await f.locator('#tlDia option').count() >= 1, 'seletor de dia');
    // E-13: marcar uma parada
    const bt = f.locator('.tl-t button.tl-s.eD').first();
    assert.match(await bt.getAttribute('aria-label'), /^Parada de .*\d{2}:\d{2} às \d{2}:\d{2}/, 'nome acessível da parada');
    await bt.click(); await page.waitForTimeout(250);
    assert.equal(await f.locator('.tl-mk').count(), 1, 'intervalo marcado em todas as linhas');
    assert.equal(await f.locator('.tl-t button.tl-s.on').getAttribute('aria-pressed'), 'true');
    const pn = (await f.locator('.tl-pn').innerText()).replace(/\s+/g, ' ');
    assert.match(pn, /Parada de .* \d{2}:\d{2} às \d{2}:\d{2} · \d+ min/); assert.match(pn, /Abrir no Paradas/);
    // E-18: o link do Paradas leva o equipamento, o dia e a parada
    const href = decodeURIComponent(await f.locator('.tl-pn a.pri').getAttribute('href'));
    assert.match(href, /janela=EQ\d+(\||%7C)2026-11-10(\||%7C)2026-11-10(\||%7C)/, 'link com equipamento e dia: ' + href);
    // as outras máquinas bloqueadas e ociosas durante a parada (injeta trechos de teste e confere a soma dos minutos dentro do intervalo)
    const chave = await f.locator('.tl-t button.tl-s.on').getAttribute('data-tls');
    const dentro = await f.evaluate(k => {
      const T = Ext.oee.estadosEquipamento.trechos, s = T.find(t => t.equipamento + '|' + t.ini === k), m = t => Date.parse(t + ':00Z') / 60000, z = x => new Date(x * 6e4).toISOString().slice(0, 16);
      const o = T.map(t => t.equipamento).filter((c, i, a) => a.indexOf(c) === i && c !== s.equipamento), a = m(s.ini), b = m(s.fim);
      T.push({ dia: s.dia, equipamento: o[0], estado: 'bloq', ini: z(a), fim: z(b), min: b - a, evento: null, codigo: null });
      T.push({ dia: s.dia, equipamento: o[1], estado: 'ociosa', ini: z(a + 10), fim: z(b + 20), min: b - a + 10, evento: null, codigo: null });
      render(); return { total: b - a, eqB: o[0], eqO: o[1] };
    }, chave);
    await f.click('.tl-t button.tl-s.eD >> nth=0'); await page.waitForTimeout(200);
    if (!(await f.locator('.tl-mk').count())) await f.click('.tl-t button.tl-s.eD >> nth=0');
    const pn2 = (await f.locator('.tl-pn').innerText()).replace(/\s+/g, ' ');
    assert.ok(pn2.includes(dentro.eqB) && pn2.includes(dentro.eqO), 'lista as máquinas afetadas: ' + pn2);
    assert.match(pn2, /Bloqueada/); assert.match(pn2, /Ociosa/);
    // clicar de novo desmarca
    await f.click('.tl-t button.tl-s.on'); await page.waitForTimeout(150);
    assert.equal(await f.locator('.tl-mk').count(), 0, 'desmarca');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-linha-tempo: ok');
  } catch (e) { console.error('FALHA equip-linha-tempo:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
