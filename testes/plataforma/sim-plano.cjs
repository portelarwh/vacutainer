// Plataforma 1.8.124/1.8.125 · SIM-PLANO (docs/PLANO-SIMULADOR.md, decisões do responsável em 30/11/2026). Demonstração, dados fictícios.
// Prova: Administração › Tempos de troca (plano) e tampa, rolha e lote mínimo no catálogo, com validação; Produção › Plano do mês › Simulação:
// classificação das trocas (família, tampa/rolha, tubo), melhor ordem, lotes, cronograma pelos turnos com startup, tempo medido nas paradas
// de troca, alertas (não cabe no mês, lote inválido) e CSV. Nada é gravado na base.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/Sao_Paulo', acceptDownloads: true }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T10:00:00-03:00'));
    // 1. Administração
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const a = await (await p.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await a.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D, null, { timeout: 60000 });
    const adm = await a.evaluate(() => {
      const ok = { codigo: 'TR-T', nome: 'Teste (fictício)', tipo: 'familia', deFamilia: 'SST', paraFamilia: 'EDTA', ativo: true, vigencias: [{ de: '2026-12-01', ate: null, minutos: 45 }] };
      return { ok: cadValidarItem('trocasPlano', ok, Cad.D, { novo: true }), semTipo: cadValidarItem('trocasPlano', { ...ok, tipo: 'x' }, Cad.D, { novo: true }), minNeg: cadValidarItem('trocasPlano', { ...ok, vigencias: [{ de: '2026-12-01', ate: null, minutos: -5 }] }, Cad.D, { novo: true }),
        famX: cadValidarItem('trocasPlano', { ...ok, paraFamilia: 'NAO-EXISTE' }, Cad.D, { novo: true }), loteMin: cadValidarItem('catalogos', { ...Cad.D.catalogos[0], vigencias: [{ ...Cad.D.catalogos[0].vigencias[0], caixasLoteMin: 99999 }] }, Cad.D),
        assunto: ADM_ASSUNTOS.find(x => x.id === 'planta').itens.includes('trocasPlano'), demo: (Cad.D.trocasPlano || []).length };
    });
    assert.deepEqual(adm.ok, [], 'tempo de troca válido');
    assert.ok(adm.semTipo.some(e => /tipo de troca/.test(e)) && adm.minNeg.some(e => /minutos/.test(e)) && adm.famX.some(e => /não existe/.test(e)), 'tipo, minutos e família validados: ' + JSON.stringify(adm));
    assert.ok(adm.loteMin.some(e => /lote mínimo/.test(e)), 'lote mínimo acima do lote é recusado');
    assert.ok(adm.assunto && adm.demo >= 9, 'Tempos de troca em Planta e linha; cenário fictício com tempos');
    await a.evaluate(() => { location.hash = '#cadastros/trocasPlano'; }); await a.waitForFunction(() => /TR-PARA-SST/.test(document.body.innerText), null, { timeout: 30000 });
    console.log('ok Administração: Tempos de troca (plano) em Planta e linha, com validação; lote mínimo não passa do lote');

    // 2. Produção: motor da simulação
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=plan');
    const q = p.locator('iframe[title="Módulo Produção"]'); await q.contentFrame().locator('body').waitFor({ state: 'attached', timeout: 60000 });
    const f = await (await q.elementHandle()).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto() && typeof SimPlano !== 'undefined' && (simCad().catalogos || []).length, null, { timeout: 60000 });
    const r = await f.evaluate(() => {
      const C = simCad(), K = SimPlano.catalogos(C, '2026-12-01'), R = SimPlano.regras(C, '2026-12-01'), t = (x, y) => { const o = SimPlano.transicao(R, K[x], K[y]); return [o.tipo, o.min]; };
      const out = { tr: [t('360056', '360060'), t('360060', '360056'), t('360060', '360051'), t('360060', '360060')] };
      const custo = (x, y) => SimPlano.transicao(R, x, y).min;
      out.ordem = SimPlano.ordem([K['360056'], K['360051'], K['360060']], custo, K['360060'], null).map(x => x.code);
      out.l1 = SimPlano.lotes({ qty: 1700000, loteMax: 900000, loteMin: 800000 }); out.l2 = SimPlano.lotes({ qty: 2000000, loteMax: 900000, loteMin: 800000 });
      // ordem grande (15 catálogos fictícios) não trava e devolve todos
      const muitos = Array.from({ length: 15 }, (_, i) => ({ ...K['360056'], code: 'X' + i, fam: i % 2 ? 'SST' : 'EDTA', tampa: 't' + (i % 3) }));
      const t0 = performance.now(); out.n15 = SimPlano.ordem(muitos, custo, null, null).length; out.ms15 = performance.now() - t0;
      const d = db(), plan = { id: 'pl_sim', lineId: PLAN_LINE, month: '2026-12', workdays: [1, 2, 3, 4, 5, 6], exc: [], extra: [], versions: [] };
      const X = SimPlano.simular(d, C, plan, { itens: [{ code: '360060', qty: 5400000, on: true }, { code: '360056', qty: 2520000, on: true }], perf: { SST: 0.8, EDTA: 0.75 }, prev: '360056', fim: '', modo: 'auto', usar: {} });
      out.seq = X.seq.map(x => x.code); out.term = !!X.S.termino; out.startups = X.S.startups; out.lotes = X.S.lotesTroca; out.cat = X.S.trocas.map(x => x.min); out.alertas = X.alertas;
      out.oee = X.oee > 0 && X.oee < 1; out.seg7 = (X.J.find(j => j.date === '2026-12-07') || {}).startup; out.ter1 = (X.J.find(j => j.date === '2026-12-01') || {}).startup; out.linhas = X.S.linhas.length; out.primeiro = X.S.linhas[0].ini.getDay();
      const big = SimPlano.simular(d, C, plan, { itens: [{ code: '360060', qty: 60000000, on: true }], perf: { SST: 0.8 }, prev: '', fim: '', modo: 'auto', usar: {} });
      out.big = { term: big.S.termino, ex: big.S.excesso > 0, al: big.alertas.some(a => /não cabe no mês/.test(a)) };
      out.medido = SimPlano.medido(d, C, R, '2026-11-27', PLAN_LINE);
      out.semGravar = JSON.stringify(d).includes('pl_sim');
      // revisão do Codex (PR 220): família sem regra avisa; regra de lote da família vale; startup que passa do calendário não quebra
      const Rsf = R.filter(x => x.tipo !== 'familia'), fs = SimPlano.transicao(Rsf, K['360056'], K['360060']); out.famSem = [fs.tipo, fs.min, !!fs.semTempo];
      const C2 = JSON.parse(JSON.stringify(C)); C2.trocasPlano.push({ codigo: 'TR-LOTE-SST', nome: 'Lote SST (fictício)', tipo: 'lote', deFamilia: 'SST', paraFamilia: 'SST', ativo: true, vigencias: [{ de: '2025-01-01', ate: null, minutos: 15 }] });
      out.loteSst = SimPlano.simular(d, C2, plan, { itens: [{ code: '360060', qty: 1700000, on: true }], perf: { SST: 0.8 }, prev: '', fim: '', modo: 'auto', usar: {} }).S.loteMin;
      const Jc = [{ date: '2026-12-01', segs: [[360, 420]], startup: false }, { date: '2026-12-02', segs: [[360, 420]], startup: true }], x1 = { ...K['360060'], qty: K['360060'].pph * 100 / 60, perf: 1 };
      try { const S1 = SimPlano.cronograma(Jc, [x1], R, null, { usar: {} }); out.stCap = [S1.termino, S1.excesso > 0]; } catch (e) { out.stCap = 'quebrou: ' + e.message; }
      return out;
    });
    assert.deepEqual(r.tr, [['familia', 270], ['familia', 60], ['comp1', 40], [null, 0]], 'EDTA→SST 270 (família), SST→EDTA 60, SST 13x100→13x75 com tampa diferente 40, continuidade 0');
    assert.deepEqual(r.ordem, ['360060', '360051', '360056'], 'continua o catálogo do mês anterior e deixa a troca de família para o fim');
    assert.deepEqual([r.l1.arr, r.l1.valido, r.l2.arr.length, r.l2.valido], [[900000, 800000], true, 3, false], 'lotes entre o mínimo e o máximo; 2,0 mi não cabe em 3 lotes de 800–900 mil');
    assert.ok(r.n15 === 15 && r.ms15 < 3000, '15 catálogos: ordem por heurística sem travar (' + Math.round(r.ms15) + ' ms)');
    assert.deepEqual(r.seq, ['360056', '360060'], 'continua EDTA (sobrou do mês anterior) e depois SST');
    assert.ok(r.term && r.oee && r.cat[0] === 270 && r.lotes === 6, 'cabe no mês, troca EDTA→SST de 270 min, 6 trocas de lote (2 lotes EDTA, 6 SST): ' + JSON.stringify(r));
    assert.ok(r.startups >= 1 && r.seg7 === true && r.ter1 === false, 'startup na segunda depois do domingo sem turno, não na terça 1º/12 (a linha rodou na segunda 30/11): ' + JSON.stringify([r.startups, r.seg7, r.ter1]));
    assert.equal(r.primeiro, 2, 'dezembro/26 começa na terça (dia 1)');
    assert.ok(!r.alertas.some(a => /não cabe/.test(a)), 'sem alerta de capacidade: ' + r.alertas.join(' | '));
    assert.deepEqual([r.big.term, r.big.ex, r.big.al], [null, true, true], 'volume acima da capacidade: sem término e com alerta');
    assert.deepEqual(r.famSem, ['familia', 0, true], 'troca de família sem regra fica como família, com aviso de tempo faltando');
    assert.equal(r.loteSst, 15, 'regra de lote da família SST vale sobre a genérica');
    assert.deepEqual(r.stCap, [null, true], 'startup que passa do fim do calendário dá "não cabe", sem quebrar');
    assert.equal(typeof r.medido, 'object'); assert.equal(r.semGravar, false, 'nada gravado na base');
    console.log('ok Simulação: trocas por família, tampa/rolha e tubo; melhor ordem; lotes; cronograma com startup; capacidade; nada gravado');

    // 3. tela
    await f.evaluate(() => { App.planMonth = '2026-12'; render(); });
    await f.click('#simAbre'); await f.waitForSelector('#simRoda');
    await f.selectOption('#simAdd', '360051'); await f.waitForSelector('[data-simq]');
    await f.locator('[data-simq]').last().fill('1700000'); await f.locator('[data-simq]').last().dispatchEvent('change');
    await f.click('#simRoda'); await f.waitForSelector('#simCron tbody tr');
    const tela = await f.evaluate(() => ({ kpis: document.querySelector('#simPlano .kpis').innerText, cron: document.querySelectorAll('#simCron tbody tr').length, trocas: document.querySelectorAll('#simTrocas tbody tr').length }));
    assert.match(tela.kpis, /Término previsto/i); assert.ok(tela.cron >= 2 && tela.trocas >= 9, JSON.stringify(tela));
    const [dl] = await Promise.all([p.waitForEvent('download'), f.click('#simCsv')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8'); assert.match(csv, /^\ufeff?Lote;Catalogo;Familia;Quantidade;Inicio;Fim/); assert.match(csv, /360051/);
    await f.selectOption('#simModo', 'manual'); await f.waitForSelector('[data-simdn]');
    console.log('ok tela: abrir, acrescentar catálogo, simular, cronograma, tempos padrão × medido, CSV e ordem manual');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
