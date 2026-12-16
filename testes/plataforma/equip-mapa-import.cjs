// Plataforma 3.2.94 · MAPA-02 (Entrega 3): o Equipamentos guarda o local e a contagem de marcas do atendimento do app Manutenção, e o local/texto
// da linha da Rotina. Registro sem local nem marcas fica idêntico ao de antes. Dados fictícios (demonstração), só na memória.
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
    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'mp1', apId: 'mp1', eq, eqn: '', mf: '', mfn: 'Folga', tipo: 'emergencia', cond: 'roda', parou: false,
      ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Ruído', causa: '', acao: 'Ajustado', pecas: [], sit: 'concluida', tec: 'João', tecId: '', validado: true, ...o });
    const local = { x: 41.5, y: 22, ponto: 'p3', mapaRev: 'r1' };
    const fotos = [{ etq: 'a', leg: '', marcas: [...mk('emergencia', 2), ...mk('info-preto', 1)] }, { etq: 'b', leg: '', marcas: mk('melhoria', 1) }];

    // I1 · OS nova com local e marcas
    const a = await f.evaluate(P => { const id = EqImp.aplicar(P), o = Store.data.os.find(x => x.id === id); return o.origem.dados; }, pac({ local, fotos }));
    assert.deepEqual(a.local, { x: 41.5, y: 22, ponto: 'p3' }); assert.deepEqual(a.marcas, { emergencia: 2, corretiva: 0, preventiva: 0, melhoria: 1 }, 'preto não conta'); assert.equal(a.atId, 'mp1');
    ok('I1 OS nova guarda local, marcas por tipo (preto não conta) e o id do atendimento');

    // I2 · sem local e sem marcas: nada de chaves novas
    const b = await f.evaluate(P => { const id = EqImp.aplicar(P), o = Store.data.os.find(x => x.id === id); return JSON.stringify([o.origem.dados, o.apontamentos]); }, pac({ id: 'mp2', apId: 'mp2' }));
    assert.ok(!/"local"|"marcas"|"atId"/.test(b), 'sem as chaves novas: ' + b);
    ok('I2 atendimento sem local nem marcas fica idêntico ao de antes');

    // I3 · apontamento em OS existente (caminho `apontamento`)
    const c = await f.evaluate(([P1, P2]) => { const osId = EqImp.aplicar(P1); const id = EqImp.aplicar({ ...P2, osId }); const o = Store.data.os.find(x => x.id === osId);
      return { same: id === osId, aps: o.apontamentos.map(x => ({ id: x.id, cel: x.cel && { local: x.cel.local, marcas: x.cel.marcas, atId: x.cel.atId } })) }; },
      [pac({ id: 'mp3', apId: 'mp3', sit: 'pendente', fim: null }), pac({ id: 'mp4', apId: 'mp4', local, fotos })]);
    const ap4 = c.aps.find(x => x.id === 'ap-mp4'); assert.ok(ap4 && ap4.cel, 'apontamento mp4'); assert.deepEqual(ap4.cel.local, { x: 41.5, y: 22, ponto: 'p3' }); assert.equal(ap4.cel.marcas.emergencia, 2); assert.equal(ap4.cel.atId, 'mp4');
    ok('I3 apontamento (cel) guarda local, marcas e atId');

    // I4 · concluir o que estava pendente leva local e marcas para a OS
    const d = await f.evaluate(([P1, P2]) => { const id = EqImp.aplicar(P1); EqImp.aplicar(P2); const o = Store.data.os.find(x => x.id === id); return { dados: o.origem.dados, st: o.status }; },
      [pac({ id: 'mp5', apId: 'mp5', sit: 'pendente', fim: null, ini: '2026-11-10T07:00' }), pac({ id: 'mp5', apId: 'mp5', ini: '2026-11-10T07:00', fim: '2026-11-10T07:30', local, fotos })]);
    assert.equal(d.st, 'concluída'); assert.deepEqual(d.dados.local, { x: 41.5, y: 22, ponto: 'p3' }); assert.equal(d.dados.marcas.melhoria, 1);
    ok('I4 conclusão de atendimento pendente leva o local e as marcas');

    // I5 · local inválido é descartado
    const e = await f.evaluate(P => { const id = EqImp.aplicar(P), o = Store.data.os.find(x => x.id === id); return JSON.stringify(o.origem.dados); }, pac({ id: 'mp6', apId: 'mp6', local: { x: 'abc', y: 3, ponto: 'p1' } }));
    assert.ok(!/"local"/.test(e), 'local com x não numérico não entra: ' + e);
    ok('I5 local com coordenada não numérica é descartado');

    // I6 · Rotina: local e texto por linha, só quando existem
    const r = await f.evaluate(() => EqImp.rotinaRegistro({ a: 'rotina', id: 'r1', d: '2026-11-10', tec: 'T', l: [
      { id: '1', eq: 'EQ01', tipo: 'corretiva', min: 20, local: { x: 10, y: 20, ponto: 'p1', mapaRev: 'r' }, txt: 'troquei o sensor' },
      { id: '2', eq: 'EQ01', tipo: 'outros', min: 5 },
      { id: '3', eq: 'EQ01', tipo: 'melhoria', min: 5, local: { x: 'x', y: 2 }, txt: 'a'.repeat(300) }] }));
    assert.deepEqual(r.l[0].local, { x: 10, y: 20, ponto: 'p1' }); assert.equal(r.l[0].txt, 'troquei o sensor');
    assert.ok(!('local' in r.l[1]) && !('txt' in r.l[1]), 'linha sem local nem texto: sem chaves novas');
    assert.ok(!('local' in r.l[2]) && r.l[2].txt.length === 120, 'local inválido sai; texto corta em 120');
    ok('I6 linha da Rotina guarda local e texto só quando existem');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
