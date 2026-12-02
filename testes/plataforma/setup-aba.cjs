// Plataforma 3.1.0 · SETUP (pedido do responsável, 30/11/2026): aba Setup na Produção. Demonstração, dados fictícios, em memória.
// Prova: a aba aparece; a troca lançada (TRC com catálogo anterior e seguinte) entra com o padrão da Administração e a diferença; a troca medida
// pelo servidor sem parada pode ser registrada como TRC/TRL no dia certo e passa a "lançada"; Registrar troca abre a parada com o tipo TRC.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee');
    const f = await (await p.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => window.vacPagina?.pronto() && App.views.setup, null, { timeout: 60000 });
    assert.ok(await f.evaluate(() => ROUTES.some(r => r[0] === 'setup' && r[1] === 'Setup')), 'aba Setup na Produção');
    // 1. troca lançada com o padrão
    const dia = await f.evaluate(() => {
      const d = db(), day = d.productionDays.filter(x => !x.deleted && x.status !== 'fechado' && x.shifts.some(s => s.intervals.length)).sort((a, b) => a.date < b.date ? 1 : -1)[0];
      const cat = k => (d.catalogs.find(c => c.code === k) || {}).id, code = d.downtimeCodes.find(c => c.code === 'TRC');
      const livre = i => !day.events.some(e => !e.deleted && (e.intervalId === i.id || (e.start != null && U.overlap(e.start, e.end, i.start, i.start + 45) > 0)));
      const iv = day.shifts.flatMap(s => s.intervals).filter(i => !i.deleted && i.end - i.start >= 45).find(livre);
      if (!code) return { semTRC: true };
      Actions.saveEvent(day.id, { codeId: code.id, start: iv.start, end: iv.start + 45, prevCatalogId: cat('360056'), nextCatalogId: cat('360060'), note: 'Troca fictícia' });
      SetupV.de = U.addDays(day.date, -30); SetupV.ate = day.date; go('setup'); return { date: day.date };
    });
    assert.ok(!dia.semTRC, 'o cadastro fictício tem TRC');
    await f.waitForSelector('#suLanc');
    const linha = await f.evaluate(() => [...document.querySelectorAll('#suLanc tbody tr')].map(tr => [...tr.cells].map(c => c.textContent.trim())).find(r => /360056 → 360060/.test(r[3])));
    assert.ok(linha && linha[5] === '45 min' && linha[6] === '270 min' && linha[7] === '-225 min', 'troca lançada com real, padrão e diferença: ' + JSON.stringify(linha));
    console.log('ok troca lançada: EDTA → SST com 45 min, padrão 270 min (Administração), diferença -225 min');
    // indicadores do estudo
    const st = await f.evaluate(() => setupStats([10, 20, 30, 100].map(min => ({ min, padrao: 20 }))));
    assert.deepEqual([st.n, st.media, st.mediana, st.min, st.max, st.total, st.desvio], [4, 40, 25, 10, 100, 160, 20], 'média, mediana, menor, maior, total e desvio do padrão');
    assert.ok(await f.locator('#suKpis').count(), 'indicadores de decisão');
    assert.match(await f.locator('#suKpis').innerText(), /Tempo em troca[\s\S]*Troca média[\s\S]*Dentro do padrão[\s\S]*Acima do padrão/i);
    const st2 = await f.evaluate(() => setupStats([{ min: 30, padrao: 20 }, { min: 10, padrao: 20 }, { min: 50, padrao: null }]));
    assert.deepEqual([st2.nPad, st2.nAcima, st2.pctDentro, st2.excesso], [2, 1, 0.5, 10], 'dentro do padrão e minutos acima do padrão só contam trocas com padrão');
    assert.ok(await f.locator('#suFaixa svg').count(), 'gráfico de dispersão por par');
    assert.ok(await f.locator('#suFiltros .vac-limpar, #suLimpa').count(), 'Limpar filtros');
    await f.click('#suPares tbody tr[data-supar^="catalogo|360056|360060"]'); await f.waitForSelector('#suOcorr');
    assert.match(await f.locator('#suOcorr').innerText(), /45 min/, 'ocorrências do par 360056 → 360060');
    console.log('ok estudo: indicadores de decisão, dispersão e par de → para com as ocorrências abertas na própria linha');
    // F7: duas paradas do mesmo par no mesmo dia, em intervalos separados, são duas trocas (só somam quando são seguidas)
    const n2 = await f.evaluate(() => {
      const d = db(), day = d.productionDays.find(x => x.date === SetupV.ate && !x.deleted), cat = k => (d.catalogs.find(c => c.code === k) || {}).id, code = d.downtimeCodes.find(c => c.code === 'TRC');
      const conta = () => { SetupV.fonte = 'lancadas'; SetupV.tipo = 'catalogo'; return setupDados(SetupV.de, SetupV.ate).est.lancadas.filter(r => r.tipo === 'catalogo' && r.de === '360056' && r.para === '360060').length; }, antes = conta();
      const livre = i => !day.events.some(e => !e.deleted && e.start != null && U.overlap(e.start, e.end, i.start, i.start + 20) > 0);
      const ivs = day.shifts.flatMap(s => s.intervals).filter(i => !i.deleted && i.end - i.start >= 20 && livre(i)).slice(0, 2);
      for (const i of ivs) Actions.saveEvent(day.id, { codeId: code.id, start: i.start, end: i.start + 20, prevCatalogId: cat('360056'), nextCatalogId: cat('360060'), note: 'Troca fictícia F7' });
      const trocas = conta();
      for (const e of day.events.filter(x => !x.deleted && x.note === 'Troca fictícia F7')) Actions.deleteEvent(day.id, e.id, 'teste F7');   /* só para a prova: libera os horários para o passo seguinte */
      return { feitas: ivs.length, antes, trocas };
    });
    assert.ok(n2.feitas >= 2, 'o dia da demonstração tem dois intervalos livres: ' + JSON.stringify(n2));
    assert.equal(n2.trocas, n2.antes + n2.feitas, 'paradas separadas do mesmo par e dia contam como trocas separadas: ' + JSON.stringify(n2));
    console.log('ok trocas separadas no mesmo dia e par contam separadas (' + n2.trocas + ' trocas)');
    // bancada de trocas: A e B pelas listas (o arrastar usa os mesmos dados), atributos, padrão × medido, ranking e sequência
    const bb = await f.evaluate(() => {
      const c = Object.keys(SimPlano.catalogos(simCad(), SetupV.ate)).sort(); SetupB.a = c.includes('360056') ? '360056' : c[0]; SetupB.b = c.includes('360060') ? '360060' : c[1]; SetupB.seq = [];
      render(); return { c };
    });
    await f.waitForSelector('#suAtrib'); await f.waitForSelector('#suCusto');
    assert.match(await f.locator('#suAtrib').innerText(), /Família[\s\S]*Tampa[\s\S]*Rolha/i, 'atributos que mudam entre A e B');
    assert.match(await f.locator('#suCusto').innerText(), /270 min/, 'tempo padrão do cadastro (EDTA → SST)');
    await f.selectOption('#suSeqAdd', bb.c[0]); await f.selectOption('#suSeqAdd', bb.c[1]); await f.selectOption('#suSeqAdd', bb.c[0]);
    await f.waitForSelector('#suSeqKpis');
    const sq = await f.evaluate(() => ({ seq: SetupB.seq.slice(), kp: document.querySelector('#suSeqKpis').innerText }));
    assert.equal(sq.seq.length, 3, 'sequência montada pela lista'); assert.match(sq.kp, /Tempo de troca da sequência/i);
    await f.click('[data-sudn="0"]'); assert.equal(await f.evaluate(() => SetupB.seq[1]), sq.seq[0], 'seta ↓ move o catálogo');
    // melhor ordem mantém o 1º catálogo no começo, mesmo com custos assimétricos (A→B, B→A e A→C custam 1; o resto 100)
    const mo = await f.evaluate(() => {
      const K = { A: { code: 'A' }, B: { code: 'B' }, C: { code: 'C' } }, custo = (a, b) => ['AB', 'BA', 'AC'].includes(a + b) ? 1 : 100;
      return setupMelhorOrdem(['A', 'B', 'C'], K, custo);
    });
    assert.equal(mo.ord[0], 'A', 'o 1º catálogo continua no começo: ' + JSON.stringify(mo)); assert.equal([...mo.ord].sort().join(''), 'ABC', 'usa todos os catálogos uma vez'); assert.equal(mo.total, 101, 'total da melhor ordem que começa em A');
    await f.evaluate(() => { SetupB.a = SetupB.b = ''; SetupB.seq = []; render(); });
    console.log('ok bancada de trocas: atributos, padrão × medido, ranking e sequência (em memória, nada gravado)');
    // 2. troca do servidor registrada como parada
    const s = await f.evaluate(() => {
      /* a demonstração tem um só trecho de lote do servidor: divide em dois lotes (fictícios) com um intervalo de pelo menos 25 min, só em memória */
      const d = db(), segs = d.server.segments, s0 = segs[0], mins = ServerData.dec(s0), k = Math.floor(mins.length / 2); let j = k; while (j < mins.length && mins[j] - mins[k - 1] < 25) j++;
      const A = { ...s0, id: s0.id + '_a', t1: ServerData.fromMin(mins[k - 1]), n: k, ...ServerData.enc(mins.slice(0, k)) }, B = { ...s0, id: s0.id + '_b', lot: '9999001', cat: '360051', resumed: false, t0: ServerData.fromMin(mins[j]), n: mins.length - j, ...ServerData.enc(mins.slice(j)) };
      segs.splice(0, 1, A, B);
      const meses = [...new Set(((db().server || {}).segments || []).map(x => x.t0.slice(0, 7)))].sort();
      for (const M of meses) { const a = M + '-01', b = U.monthEnd(a), X = setupDados(a, b), c = X.srv.find(r => !r.lancada && !r.longa && r.alvo && r.alvo.day.status !== 'fechado'); if (c) { SetupV.de = a; SetupV.ate = b; SetupV.fonte = 'servidor'; SetupV.tipo = 'todos'; render(); return { M, id: c.id, tipo: c.tipo, n: X.srv.length }; } }
      return { meses };
    });
    assert.ok(s.id, 'a demonstração tem troca do servidor sem parada: ' + JSON.stringify(s));
    await f.waitForSelector(`[data-sureg="${s.id}"]`); await f.click(`[data-sureg="${s.id}"]`);
    await f.waitForTimeout(800); const toastTxt = await f.evaluate(() => [...document.querySelectorAll('.toast, .toasts *')].map(x => x.textContent).join(' | '));
    await f.waitForFunction(id => (setupDados(SetupV.de, SetupV.ate).srv.find(r => r.id === id) || {}).lancada === true, s.id, { timeout: 15000 }).catch(e => { throw new Error('não marcou lançada; aviso: ' + toastTxt + ' · ' + JSON.stringify(s)); });
    const ev = await f.evaluate(id => { const r = setupDados(SetupV.de, SetupV.ate).lanc.find(x => /Setup \(servidor\)/.test(x.nota)); return r ? { tipo: r.tipo, de: r.de, para: r.para } : null; }, s.id);
    assert.ok(ev && ev.tipo === s.tipo, 'parada gravada com o tipo da troca do servidor: ' + JSON.stringify(ev));
    console.log(`ok troca do servidor (${s.tipo}) registrada como parada no dia certo e marcada como lançada`);
    // 3. Registrar troca abre a parada com TRC
    await f.evaluate(d => { SetupV.de = d; SetupV.ate = d; render(); }, dia.date); await f.fill('#suD', dia.date); await f.click('#suNova');
    await f.waitForSelector('#eCode'); await f.waitForTimeout(200);
    assert.equal(await f.evaluate(() => (db().downtimeCodes.find(c => c.id === document.querySelector('#eCode').value) || {}).code), 'TRC', 'janela de parada já com TRC');
    console.log('ok Registrar troca abre a janela de parada do dia com o tipo TRC');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
