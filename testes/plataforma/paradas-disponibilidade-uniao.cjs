// Plataforma 3.2.32 · PAR-UNIAO (auditoria dos motores, 07/12/2026): paradas do mesmo equipamento que se sobrepõem contam uma vez na disponibilidade
// e no tempo operando (união dos intervalos por equipamento). Sem sobreposição, nada muda; evento sem início/fim que fechem com os minutos soma como veio.
// MTTR/MTBF (P-02, definição do responsável em 07/12/2026): cada ocorrência é uma falha; quebras = soma das ocorrências dos eventos de quebra. Dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/paradas'; });
    const f = await (await page.locator('iframe[title="Módulo Paradas"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof statsEquip === 'function' && Store && Store.data && Store.data.eventos, null, { timeout: 20000 });
    // dois casos: tempo estimado pelo cadastro dos turnos (o de sempre; o Forms importado cobre o dia, N-MTBF 01/01/2027) e tempo medido pela Produção
    for (const medido of [false, true]) {
    const r = await f.evaluate(medido => {
      Store.data.importacoes = medido ? [] : [{ id: 'imp-dia', de: '2026-11-20', ate: '2026-11-20', erros: 0 }];
      const turnos = Cad.turnos().map(t => ({ dia: '2026-11-20', turno: t.codigo, minutosProgramados: 470, semProducao: null, fechado: true }));
      Ext.oee = { ...(Ext.oee || { exportsVersion: 1 }), porDia: [], tempoProgramadoTurnos: medido ? turnos : [] };
      const q = Store.data.eventos.find(e => classe(e) === 'quebra') || Store.data.eventos[0];
      const mk = (id, ini, fim, min, extra = {}) => ({ ...q, id, dia: '2026-11-20', inicio: ini, fim, minutos: min, ocorrencias: 1, equipamento: q.equipamento, ...extra });
      const dia = '2026-11-20', stat = L => { const S = statsEquip(L, dia, dia, '', L); const x = S.find(s => s.eq === q.equipamento) || S[0]; return { min: x.min, disp: x.disp, mtbf: x.mtbf, mttr: x.mttr, nQ: x.nQ }; };
      const P = programado([mk('p', '08:00', '09:00', 60)], dia, dia, ''), prog = P.min;
      return {
        prog, fonte: P.fonte,
        sobre: stat([mk('a', '08:00', '09:00', 60), mk('b', '08:30', '09:30', 60)]),                 // 08:00–09:30 = 90 min
        dentro: stat([mk('a', '08:00', '10:00', 120), mk('b', '08:30', '09:00', 30)]),               // contida: 120
        separadas: stat([mk('a', '08:00', '09:00', 60), mk('b', '10:00', '11:00', 60)]),             // 120 (sem sobreposição)
        meiaNoite: stat([mk('a', '23:30', '00:30', 60), mk('b', '23:45', '00:15', 30)]),             // 60
        diasSeguidos: minUniao([mk('a', '23:30', '00:30', 60), mk('b', '00:00', '01:00', 60, { dia: '2026-11-21' })]),
        eqDistintos: minUniao([mk('a', '23:30', '00:30', 60), mk('b', '00:00', '01:00', 60, { dia: '2026-11-21', equipamento: 'OUTRO' })]),
        semHorario: stat([mk('a', '08:00', '09:00', 60), mk('b', null, null, 45, { ocorrencias: 3 })]), // 60 + 45
      };
    }, medido);
    assert.equal(r.fonte, medido ? 'OEE' : 'estimado', 'fonte do tempo programado');
    const disp = m => +(1 - m / r.prog).toFixed(6);
    assert.ok(r.prog > 0, 'tempo programado conhecido: ' + r.prog);
    assert.equal(+r.sobre.disp.toFixed(6), disp(90), `sobreposta: disponibilidade pela união (90 min) ${JSON.stringify(r.sobre)}`);
    assert.equal(r.sobre.min, 120, 'o tempo de parada registrado continua a soma dos eventos (120)');
    assert.equal(+r.dentro.disp.toFixed(6), disp(120), 'contida: 120 min');
    assert.equal(+r.separadas.disp.toFixed(6), disp(120), 'sem sobreposição: igual a antes (120 min)');
    assert.equal(+r.meiaNoite.disp.toFixed(6), disp(60), 'atravessa a meia-noite: união de 60 min');
    assert.equal(r.diasSeguidos, 90, 'eventos de datas consecutivas compartilham 30 min');
    assert.equal(r.eqDistintos, 120, 'a união é independente por equipamento');
    assert.equal(+r.semHorario.disp.toFixed(6), disp(105), 'sem horário que feche com os minutos: soma como veio (60 + 45)');
    assert.equal(r.sobre.nQ, 2, 'duas linhas de 1 ocorrência = 2 quebras');
    assert.equal(r.semHorario.nQ, 4, 'P-02: 1 + 3 ocorrências = 4 quebras (não 2 linhas)');
    assert.equal(+r.semHorario.mttr.toFixed(4), +(105 / 4).toFixed(4), 'MTTR = minutos de quebra ÷ ocorrências: ' + r.semHorario.mttr);
    const opH = (r.prog - 105) / 4 / 60;
    assert.equal(+r.semHorario.mtbf.toFixed(4), +opH.toFixed(4), 'MTBF = tempo operando ÷ ocorrências: ' + r.semHorario.mtbf);
    console.log('ok ' + r.fonte + ' · disponibilidade: sobreposição conta uma vez (90 em vez de 120), contida, meia-noite e sem horário; sem sobreposição não muda; MTTR/MTBF por ocorrência');
    }
    assert.ok(!erros.length, erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
