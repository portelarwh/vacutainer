// Plataforma 3.2.94 · MAPA-02 (Entrega 3): export aditivo `atendimentosMapa` do Equipamentos (exportsVersion continua 1) e rotinas com a paleta do app.
// Atendimento do celular sem local entra com local null (vira "Sem local no mapa" na Linha 360°); a Rotina ligada a atendimento e o tipo "outros" ficam fora.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });
    const eq = await f.evaluate(() => String(eqs()[0].codigo));
    const mk = (tp, n) => Array.from({ length: n }, (_, i) => ({ id: tp + i, t: 'seta', tp, c: '#000000', x1: 10, y1: 10, x2: 20, y2: 20, txt: '' }));
    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'x', apId: 'x', eq, eqn: '', mf: '', mfn: 'Folga', tipo: 'emergencia', cond: 'roda', parou: false,
      ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Ruído', causa: '', acao: 'Ajustado', pecas: [], sit: 'concluida', tec: 'João', tecId: '', validado: true, ...o });
    const local = { x: 41.5, y: 22, ponto: 'p3', mapaRev: 'r1' }, fotos = [{ etq: 'a', leg: '', marcas: [...mk('emergencia', 2), ...mk('info-preto', 1)] }, { etq: 'b', leg: '', marcas: mk('melhoria', 1) }];
    const base = await f.evaluate(() => { const e = calcExports(Store.data); return { v: e.exportsVersion, chaves: Object.keys(e).sort(), n: (e.atendimentosMapa || []).length, tem: 'atendimentosMapa' in e }; });
    assert.equal(base.tem, true, 'campo presente (lista vazia quando não há atendimento do celular)'); assert.equal(base.n, 0, 'a demonstração não tem atendimento do celular'); assert.equal(base.v, 1);

    const R = await f.evaluate(([A1, A2, A3, A4, A5, A6a, A6b, rot]) => {
      EqImp.aplicar(A1); EqImp.aplicar(A1);                       // (a) com local; reimportar não duplica
      EqImp.aplicar(A2);                                          // (b) sem local
      const osId = EqImp.aplicar(A3);                             // (c) OS própria pendente + apontamentos de outros atendimentos nela
      EqImp.aplicar({ ...A4, osId }); EqImp.aplicar({ ...A5, osId });
      EqImp.aplicar(A6a); EqImp.aplicar(A6b);                     // (d) pendente → concluída com local: um item só
      EqImp.gravarRotina(rot);                                    // (e) rotina
      const e = calcExports(Store.data);
      return { v: e.exportsVersion, chaves: Object.keys(e).sort(), L: e.atendimentosMapa, rotCor: ROT_COR };
    }, [pac({ id: 'a1', apId: 'a1', local, fotos }), pac({ id: 'a2', apId: 'a2', tipo: 'preventiva' }),
      pac({ id: 'a3', apId: 'a3', sit: 'pendente', fim: null, tipo: 'corretiva' }),
      pac({ id: 'a4', apId: 'a4', tipo: 'melhoria', local: { x: 70, y: 70, ponto: 'p9', mapaRev: 'r1' }, fotos: [{ etq: 'c', leg: '', marcas: mk('melhoria', 3) }] }),
      pac({ id: 'a5', apId: 'a5', tipo: 'corretiva' }),
      pac({ id: 'a6', apId: 'a6', sit: 'pendente', fim: null, ini: '2026-11-09T07:00' }),
      pac({ id: 'a6', apId: 'a6', ini: '2026-11-09T07:00', fim: '2026-11-09T07:30', local: { x: 5, y: 6, ponto: 'p1', mapaRev: 'r1' } }),
      { a: 'rotina', id: 'rt1', d: '2026-11-10', tec: 'T', l: [
        { id: '1', eq, tipo: 'corretiva', min: 20, local: { x: 10, y: 20, ponto: 'p1', mapaRev: 'r' }, txt: 'troquei o sensor' },
        { id: '2', eq, tipo: 'outros', min: 5, local: { x: 11, y: 21, ponto: 'p1', mapaRev: 'r' } },
        { id: '3', eq, tipo: 'preventiva', min: 15, atId: 'a1', local: { x: 12, y: 22, ponto: 'p1', mapaRev: 'r' } },
        { id: '4', eq, tipo: 'melhoria', min: 10 }] }]);
    assert.equal(R.v, 1, 'exportsVersion continua 1');
    for (const k of ['os', 'porEvento', 'tags', 'pendencias', 'kpis']) assert.ok(R.chaves.includes(k), 'chave antiga ' + k);
    const por = id => R.L.filter(x => x.id === id);
    const zero = { emergencia: 0, corretiva: 0, preventiva: 0, melhoria: 0 };
    assert.equal(por('a1').length, 1, 'a1 uma vez só (reimportar não duplica)');
    assert.deepEqual(por('a1')[0], { id: 'a1', dia: '2026-11-10', origem: 'os', tipo: 'emergencia', local: { x: 41.5, y: 22, ponto: 'p3' }, equipamento: eq, itens: { emergencia: 2, corretiva: 0, preventiva: 0, melhoria: 1 }, min: 40 });
    assert.equal(por('a2')[0].local, null); assert.deepEqual(por('a2')[0].itens, zero); assert.equal(por('a2')[0].tipo, 'preventiva');
    assert.equal(por('a3')[0].local, null); assert.equal(por('a3')[0].min, 0, 'pendente: sem duração, 0 minutos');
    assert.deepEqual(por('a4')[0].local, { x: 70, y: 70, ponto: 'p9' }); assert.equal(por('a4')[0].itens.melhoria, 3);
    assert.equal(por('a5').length, 1); assert.equal(por('a5')[0].local, null);
    assert.equal(por('a6').length, 1, 'pendente → concluída: um item'); assert.deepEqual(por('a6')[0].local, { x: 5, y: 6, ponto: 'p1' }); assert.equal(por('a6')[0].dia, '2026-11-09'); assert.equal(por('a6')[0].min, 30);
    ok('E1 atendimentos do celular saem uma vez cada, com local, itens por tipo, dia e minutos; sem local = local null');
    const rt = R.L.filter(x => x.origem === 'rotina');
    assert.equal(rt.length, 2, 'rotina: corretiva e melhoria (outros e linha com atendimento ficam fora)');
    assert.deepEqual(rt.find(x => x.tipo === 'corretiva'), { id: 'rt1:1', dia: '2026-11-10', origem: 'rotina', tipo: 'corretiva', local: { x: 10, y: 20, ponto: 'p1' }, equipamento: eq, itens: zero, min: 20 });
    assert.equal(rt.find(x => x.tipo === 'melhoria').local, null);
    assert.equal(R.L.length, 8, 'a1, a2, a3, a4, a5, a6 + 2 da rotina');
    ok('E2 Rotina: uma linha por registro, sem "outros" e sem a linha ligada a atendimento; sem local = local null');
    assert.deepEqual([R.rotCor.emergencia, R.rotCor.corretiva, R.rotCor.preventiva, R.rotCor.melhoria], ['#c93c3c', '#d9822b', '#2f6fd6', '#2f9e6e']);
    ok('E3 cores das rotinas = paleta do app');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
