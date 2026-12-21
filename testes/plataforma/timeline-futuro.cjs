// TLV-01 (consultoria QA, 21/12/2026, decisão do responsável): na Linha do tempo da Produção só entra o tempo já decorrido.
// Hoje às 10:00 (hora da planta, America/Sao_Paulo) o total é 06:00 → 10:00 e a % de produção útil não conta o futuro como Produzindo;
// período sem nenhum registro mostra "—" (nunca 100% nem 0%); dia inteiramente passado continua igual (1440 min).
// Demonstração (?demo=1), dados fictícios, relógio fixo, sem internet. Uso: node testes/plataforma/timeline-futuro.cjs [caminho-do-html]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const html = fs.readFileSync(process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../../Plataforma.html'));
const TZ = 'America/Sao_Paulo', HOJE = '2026-12-21';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const b = await chromium.launch(require('./chromium.cjs')()); const erros = [];
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: TZ }); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.dismiss());
    await p.clock.setFixedTime(new Date(HOJE + 'T10:00:00-03:00'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=timeline');
    await p.waitForFunction(() => [...document.querySelectorAll('iframe')].some(f => f.offsetParent && f.contentWindow.vacPagina?.pronto?.() && f.contentDocument.querySelector('#tloCv')), null, { timeout: 60000 });
    let f; for (const x of p.frames()) if (x.parentFrame() && await x.evaluate(() => !!(window.frameElement && window.frameElement.offsetParent)).catch(() => false)) f = x;
    const ler = () => f.evaluate(() => { const M = TLV.modelo(), k = id => (document.querySelector(`[data-tlk="${id}"]`) || {}).innerText || '';
      return { data: App.tl.date, periodo: M.b - M.a, total: M.total, ate: M.ate == null ? null : M.ate - M.a, t: M.t, soma: M.soma, util: M.util, kUtil: k('util'), kParada: k('parada'), kTotal: k('total'),
        leg: !!document.querySelector('[data-tlleg="futuro"]'), aviso: [...document.querySelectorAll('[data-tlav]')].map(e => e.dataset.tlav), agora: Timeline.iso(M.agora) }; });
    const vai = async (data) => { await f.evaluate(d => { App.tl.date = d; App.tl.modo = 'dia'; render(); }, data); await f.waitForSelector('[data-tlk="util"]'); await p.waitForTimeout(300); return ler(); };

    // 1) hoje às 10:00: total = 240 min decorridos (06:00 → 10:00), nada do futuro em nenhum estado
    const h = await ler();
    assert.equal(h.data, HOJE, 'abre no dia de hoje'); assert.equal(h.agora, HOJE + 'T10:00:00', 'relógio da planta às 10:00');
    assert.equal(h.periodo, 1440, 'o dia de produção continua com 24 h no eixo');
    assert.equal(h.total, 240, 'hoje às 10:00: tempo considerado = 240 min até agora ' + JSON.stringify(h));
    assert.ok(Math.abs(h.soma - h.total) < 1e-6, 'os quatro estados somam só o tempo decorrido');
    assert.ok(Math.abs(h.util - h.t.prod / 240) < 1e-9 && h.t.prod <= 240, '% útil = Produzindo ÷ 240 min, sem o futuro');
    assert.notEqual(h.kUtil.match(/[\d,]+%/)[0], '68,7%', 'a % útil não conta mais os 1200 min futuros como Produzindo');
    assert.match(h.kUtil, /87,4%/, '% útil de hoje às 10:00 · ' + h.kUtil); assert.match(h.kUtil, /até 10:00/, 'o KPI diz o período considerado');
    assert.match(h.kTotal, /4 h 00/, 'tempo decorrido 4 h · ' + h.kTotal); assert.match(h.kTotal, /conta até 10:00 \(agora\)/);
    assert.ok(h.leg, 'legenda mostra "ainda não decorrido"');
    console.log('ok hoje às 10:00: ' + h.total + ' min, % útil ' + h.kUtil.match(/[\d,]+%/)[0]);

    // 2) dia sem nenhum registro (sexta passada, sem lançamento, MES ou tag): porcentagens "—"
    const v = await vai('2026-12-18');
    assert.equal(v.total, 1440, 'dia passado sem registro: período inteiro');
    assert.equal(v.util, null, 'sem registro: % útil ausente (null), não 100% nem 0%');
    assert.match(v.kUtil, /—/, 'KPI % útil mostra "—" · ' + v.kUtil); assert.doesNotMatch(v.kUtil, /100,0%|0,0%/);
    assert.match(v.kParada, /—/, '% do período também "—" · ' + v.kParada);
    assert.ok(v.aviso.includes('semregistro') || v.aviso.includes('vazio'), 'aviso de período sem registro ' + v.aviso);
    console.log('ok dia sem registro: "—"');

    // 2a) revisão: dia lançado por dia (modo Dia, sem produção por hora) conta como registro, não vira "—"
    const md = await f.evaluate(() => { const d = db(), M = TLV.modelo(), lin = App.tl.lineId, dia = '2026-12-18', a = Timeline.inicioDia(dia), C = Timeline.coletar(d, a, a + 1440, lin, a + 2880);
      const antes = Timeline.temRegistro(d, C, lin, a, a + 1440);
      d.productionDays.push({ id: 'teste-modo-dia', lineId: lin, date: dia, modoLanc: 'dia', lancDia: { good: 1200 }, shifts: [] });
      let depois; try { depois = Timeline.temRegistro(d, C, lin, a, a + 1440); } finally { d.productionDays = d.productionDays.filter(x => x.id !== 'teste-modo-dia'); }
      return { antes, depois }; });
    assert.equal(md.antes, false, 'sem lançamento: sem registro'); assert.equal(md.depois, true, 'dia lançado por dia (1200 peças) conta como registro');
    console.log('ok dia lançado por dia conta como registro');

    // 2b) período que ainda não começou (amanhã): nada decorrido, "—"
    const am = await vai('2026-12-22');
    assert.equal(am.total, 0, 'amanhã: nada decorrido'); assert.match(am.kUtil, /—/); assert.ok(am.aviso.includes('futuro'), 'aviso "o período ainda não começou"');
    console.log('ok período futuro: "—"');

    // 3) o mesmo dia, depois de terminado: exatamente como antes (1440 min, futuro nenhum)
    await p.clock.setFixedTime(new Date('2026-12-22T08:00:00-03:00'));
    const pa = await vai(HOJE);
    const ref = await f.evaluate(() => { const M = TLV.modelo(), R = Timeline.modelo(db(), { a: M.a, b: M.b, lineId: App.tl.lineId, agora: M.b + 600 }); return { t: R.t, total: R.total, util: R.util }; });
    assert.equal(pa.periodo, 1440); assert.equal(pa.total, 1440, 'dia passado: total 1440 ' + JSON.stringify(pa));
    assert.ok(Math.abs(pa.soma - 1440) < 1e-6, 'dia passado: soma = 1440');
    assert.deepEqual(pa.t, ref.t, 'dia passado: os mesmos minutos por estado'); assert.ok(!pa.leg, 'dia passado: sem faixa "ainda não decorrido"');
    assert.match(pa.kUtil, /68,7%/, 'dia passado: % útil de antes · ' + pa.kUtil);
    console.log('ok dia passado inalterado: 1440 min, % útil ' + pa.kUtil.match(/[\d,]+%/)[0]);

    assert.deepEqual(erros, [], 'erro de página');
    console.log('ok TLV-01 linha do tempo sem o futuro');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e.message || e); process.exitCode = 1; });
