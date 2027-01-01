// WASTE-LEITURA (A12) · a cor do MUV é pela meta por padrão; sem meta em todos os meses do período não há semáforo; o Fechamento e o quadro por
// competência usam o mesmo critério; valor acima de R$ 1 milhão cabe no cartão; "De onde vem o desvio" nasce recolhido. O export não muda.
// Gabarito em memória, sobre a demonstração: três meses com o mesmo MUV e meta só em parte deles. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const falhas = [];
  const caso = (n, f) => { try { f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ': ' + String(e.message).split('\n').slice(0, 12).join(' ')); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-12-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows.length);
    // gabarito: uma só competência de base, copiada para out, nov e dez; cada mês com o MUV = M
    await f.evaluate(() => {
      const per0 = allPers().slice(-1)[0], base = B.rows.filter(x => !x.sup && x.per === per0).map(x => ({ ...x })), alvo = base.find(x => !isDelivery(x)); alvo.dEmp = (alvo.dEmp || 0) + 1000; alvo.cR = (alvo.cR || 0) + 1000;   /* desfavorável */
      window.__rows0 = B.rows.slice(); window.__mk = fator => { B.rows = []; for (const per of ['2026-10', '2026-11', '2026-12']) for (const x of base) { const y = { ...x, id: x.id + per, per, ordem: x.ordem + per.slice(5) }; for (const k of ['cT', 'cR', 'dSap', 'dEstr', 'dEmp', 'dPreco']) if (Number.isFinite(y[k])) y[k] *= fator; B.rows.push(y); } B.closings = []; };
      window.metasMuv = () => []; window.metasMuvTodas = () => []; window.__meta = {}; window.vacMetaAreaMes = (c, per) => c === 'WASTE-MES' && window.__meta[per] != null ? { valor: window.__meta[per] } : null; B.config.meta = null;
      localStorage.removeItem('perdas.cor'); localStorage.removeItem('vac.waste.kpis'); localStorage.removeItem('vac.grupos.perdas');
      window.__ler = () => {
        _metaMes.clear(); renderAll(); renderPainel(); renderFechamento();
        const t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : null, cor = e => e ? (/\bbad\b/.test(e.className) ? 'vermelho' : /\bgood\b/.test(e.className) ? 'verde' : 'neutro') : null;
        const kp = n => { const k = [...document.querySelectorAll('#kpis .kpi')].find(x => x.querySelector('.l').textContent.trim() === n); return { v: t(k.querySelector('.v')), cor: cor(k.querySelector('.v')), s: t(k.querySelector('.s')) }; };
        const pc = [...document.querySelectorAll('#porComp tr')].slice(1).map(r => ({ mes: t(r.cells[0]).slice(0, 6), cor: cor(r.cells[4]), v: t(r.cells[4]), sit: t(r.cells[9]) }));
        const cab = [...document.querySelectorAll('#fechBox th')].map(t), col = n => cab.indexOf(n), fe = [...document.querySelectorAll('#fechBox tr')].slice(1).map(r => ({ mes: t(r.cells[0]), atual: cor(r.cells[col('MUV atual')]), oficial: cor(r.cells[col('MUV oficial')]), meta: col('Meta do MUV') < 0 ? null : t(r.cells[col('Meta do MUV')]) }));
        return { muv: kp('MUV'), fy: kp('Acumulado no FY (MUV)'), rvt: kp('Desvio Real vs Teórico'), pct: kp('MUV %').cor, sit: t(document.querySelector('#vkSit .vk-st')), barra: !!document.querySelector('#vkSit .vk-bar'), sitMeta: t(document.querySelectorAll('#vkSit .vk-mt b')[1]), acum: t(document.querySelector('#chAcum')), pc, fe };
      };
      __mk(1);
    });
    const M = await f.evaluate(() => aggOrders(vigRows().filter(r => r.per === '2026-12')).reduce((a, o) => a + o.muv, 0));
    assert.ok(M > 0, 'gabarito com MUV desfavorável: ' + M);
    const com = m => f.evaluate(m => { window.__meta = m; return __ler(); }, m);
    const cheia = await com({ '2026-10': M * 2, '2026-11': M * 2, '2026-12': M / 2 }), falta = await com({ '2026-10': M * 2, '2026-12': M / 2 }), nada = await com({});
    if (process.env.MOSTRA) console.log(JSON.stringify({ M, cheia, falta, nada }, null, 1));

    caso('L1 meta nos três meses: MUV (3M) contra a meta (4,5M), verde e dentro', () => {
      assert.equal(cheia.muv.cor, 'verde'); assert.match(cheia.muv.s, /dentro/); assert.equal(cheia.fy.cor, 'verde'); assert.match(cheia.sit, /Dentro da meta/); assert.ok(cheia.barra);
      assert.equal(cheia.rvt.cor, 'neutro', 'só o MUV tem cor'); });
    caso('L2 falta a meta de um mês: sem cor, sem barra, sem "acima" nem diferença; a tela diz 2 de 3', () => {
      assert.equal(falta.muv.cor, 'neutro'); assert.equal(falta.pct, 'neutro'); assert.match(falta.muv.s, /meta em 2 de 3 meses, sem semáforo/); assert.ok(!/acima|dentro/.test(falta.muv.s));
      assert.match(falta.sit, /Meta em 2 de 3 meses/); assert.ok(!falta.barra); assert.equal(falta.sitMeta, '—'); });
    caso('L3 acumulado do ano fiscal: mesma regra', () => {
      assert.equal(falta.fy.cor, 'neutro'); assert.match(falta.fy.s, /meta em 2 de 3 meses/); assert.match(falta.acum, /meta em 2 de 3 meses, sem comparação/); assert.ok(!/do target/.test(falta.acum)); assert.match(cheia.acum, /dentro do target/); });
    caso('L4 o MUV não muda com a meta', () => { assert.equal(falta.muv.v, cheia.muv.v); assert.equal(nada.muv.v, cheia.muv.v); assert.equal(falta.fy.v, cheia.fy.v); });
    caso('L5 por competência: cada mês contra a meta dele; total só com todos', () => {
      assert.deepEqual(cheia.pc.map(x => [x.mes, x.cor, x.sit]), [['dez/26', 'vermelho', 'acima'], ['nov/26', 'verde', 'dentro'], ['out/26', 'verde', 'dentro'], ['Total', 'verde', '']]);
      assert.deepEqual(falta.pc.map(x => x.cor), ['vermelho', 'neutro', 'verde', 'neutro']); });
    caso('L6 Fechamento: meta do mês, mesma cor do painel; sem meta, sem cor', () => {
      assert.deepEqual(falta.fe.map(x => x.atual), ['vermelho', 'neutro', 'verde']); assert.match(falta.fe[0].meta, /acima/); assert.equal(falta.fe[1].meta, 'sem meta'); assert.match(falta.fe[2].meta, /dentro/);
      assert.deepEqual(nada.fe.map(x => x.atual), ['neutro', 'neutro', 'neutro']); });
    const fech = await f.evaluate(M => { window.__meta = { '2026-10': M * 2 }; B.closings = [{ per: '2026-10', fy: fyOf('2026-10'), v: 1, status: 'fechado', data: '2026-11-02T10:00:00Z', user: 'Pessoa de teste', muv: M * 3, liquido: 0, perda: 0, ganho: 0, ordens: 1, snapshot: [] }]; const r = __ler().fe[2]; B.closings = []; return r; }, M);
    caso('L7 mês fechado: a situação é do MUV oficial congelado', () => { assert.equal(fech.oficial, 'vermelho'); assert.equal(fech.atual, 'verde'); assert.match(fech.meta, /acima/); });
    const sinal = await f.evaluate(() => { localStorage.setItem('perdas.cor', 'sinal'); window.__meta = {}; const r = __ler(); localStorage.removeItem('perdas.cor'); return r; });
    caso('L8 quem escolher "pelo sinal" continua com a cor pelo sinal', () => { assert.equal(sinal.muv.cor, 'vermelho'); assert.equal(sinal.rvt.cor, 'vermelho'); assert.ok(sinal.pc.every(x => x.cor === 'vermelho')); });
    const linha = await f.evaluate(M => { const g = [window.metasMuv, window.metasMuvTodas, window.vacMetaAreaMes, window.linhaDe]; const MS = [{ codigo: 'WASTE-MUV-A', ativo: true, linha: 'A', periodo: 'mês', unidade: 'R$' }, { codigo: 'WASTE-MUV-B', ativo: true, linha: 'B', periodo: 'mês', unidade: 'R$' }];
      window.metasMuv = window.metasMuvTodas = () => MS; window.vacMetaAreaMes = (c, p) => c === 'WASTE-MUV-A' || p === '2026-11' ? { valor: 80 } : null; window.linhaDe = o => ({ cod: o.cat, nome: o.cat });
      try { return linhaMetaHtml([{ per: '2026-10', cat: 'A', muv: 100 }, { per: '2026-11', cat: 'A', muv: 100 }, { per: '2026-10', cat: 'B', muv: 50 }, { per: '2026-11', cat: 'B', muv: 50 }]).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/\s/g, ' '); } finally { [window.metasMuv, window.metasMuvTodas, window.vacMetaAreaMes, window.linhaDe] = g; } }, M);
    caso('L9 MUV × target por linha: linha com meta em 1 de 2 meses fica sem comparação e fora do total', () => {
      assert.match(linha, /B \(meta em 1 de 2 meses\)\|R\$ 100,00\|–\|–\|–/); assert.match(linha, /Total das linhas com target\|R\$ 200,00\|R\$ 160,00\|▲ R\$ 40,00/); });
    const rep = await f.evaluate(async () => { const T = document.getElementById('t-painel'), espera = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 120))); window.__meta = {}; __ler(); await espera();
      const s = () => [...T.querySelectorAll('.vk-sec')].find(x => /De onde vem o desvio/.test(x.textContent)), a = s().classList.contains('fechada'); s().querySelector('.vk-sec-tg').click(); await espera(); renderPainel(); await espera(); return { a, b: s().classList.contains('fechada'), n: document.querySelectorAll('#vkDec .vk-dc').length }; });
    caso('L10 "De onde vem o desvio" nasce recolhido, abre num toque e fica aberto', () => assert.deepEqual(rep, { a: true, b: false, n: 4 }));
    const cheio = await f.evaluate(async () => { const T = document.getElementById('t-painel'), espera = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 120))), P = Storage.prototype, si = P.setItem; localStorage.removeItem('vac.grupos.perdas'); P.setItem = () => { throw new DOMException('cheia', 'QuotaExceededError'); };
      try { const s = () => [...T.querySelectorAll('.vk-sec')].find(x => /De onde vem o desvio/.test(x.textContent)).classList.contains('fechada'); renderPainel(); await espera(); const a = s(); [...T.querySelectorAll('.vk-sec')].find(x => /De onde vem o desvio/.test(x.textContent)).querySelector('.vk-sec-tg').click(); await espera(); renderPainel(); await espera(); return { a, b: s() }; } finally { P.setItem = si; } });
    caso('L10b navegador que não guarda: também nasce recolhido, e aberto continua aberto', () => assert.deepEqual(cheio, { a: true, b: false }));
    const exp = await f.evaluate(() => { const e = () => { const x = buildExports(); delete x.geradoEm; return JSON.stringify(x); }; localStorage.setItem('perdas.cor', 'sinal'); const a = e(); localStorage.removeItem('perdas.cor'); return a === e(); });
    caso('L11 a cor não entra no export', () => assert.ok(exp));
    /* devolução da revisão: Fechamento em dólar e MUV igual à meta. US$ 1 = R$ 5 */
    const usd = await f.evaluate(M => { const g = window.cotUSD; localStorage.setItem('perdas.moeda', 'USD'); window.__meta = { '2026-10': M * 2, '2026-11': M * 2, '2026-12': M / 2 };
      B.closings = [{ per: '2026-10', fy: fyOf('2026-10'), v: 1, status: 'fechado', data: '2026-11-02T10:00:00Z', user: 'Pessoa de teste', muv: +M.toFixed(2), liquido: 500, perda: 0, ganho: 0, ordens: 1 }];
      const tela = () => { const r = __ler(), c = [...document.querySelectorAll('#fechBox tr')].slice(1).map(x => [...x.cells].map(y => y.textContent.replace(/\s+/g, ' ').trim())); return { fe: r.fe, pc: r.pc, c }; };
      try { window.cotUSD = () => 5; const com = tela(), of = [fmtC(M / 5), fmtC(100)].map(x => x.replace(/\s+/g, ' ')), conf = window.confirm; let pergunta = ''; window.confirm = t => { pergunta = t.replace(/\s+/g, ' '); return false; }; closeMonth('2026-12'); window.confirm = conf; window.cotUSD = () => null; const sem = tela(); return { com, of, pergunta, sem }; }
      finally { window.cotUSD = g; localStorage.removeItem('perdas.moeda'); B.closings = []; } }, M);
    caso('L14 Fechamento em dólar: MUV e meta na mesma moeda, com o valor e a situação do quadro por competência', () => {
      assert.deepEqual(usd.com.fe.map(x => x.atual), ['vermelho', 'verde', 'verde']); assert.match(usd.com.fe[0].meta, /acima/); assert.match(usd.com.fe[1].meta, /dentro/); assert.match(usd.com.fe[2].meta, /dentro/); assert.equal(usd.com.fe[2].oficial, 'verde');
      assert.deepEqual(usd.com.c.map(x => x[3]), usd.com.pc.slice(0, 3).map(x => x.v)); assert.equal(usd.com.c[2][6], usd.of[0]); assert.equal(usd.com.c[2][7], usd.of[1]); assert.ok(usd.pergunta.includes('MUV ' + usd.of[0]), usd.pergunta); });
    caso('L15 dólar sem cotação: "–" e sem cor, nunca zero nem real com sinal de dólar', () => { assert.deepEqual(usd.sem.c.map(x => x[3]), ['–', '–', '–']); assert.deepEqual(usd.sem.fe.map(x => x.atual), ['neutro', 'neutro', 'neutro']); assert.equal(usd.sem.c[2][6], '–'); });
    const limite = d => f.evaluate(([M, d]) => { const c = Math.round(M * 100) / 100, m = M - c > 0 ? c : c - 1e-7; window.__meta = { '2026-10': m + d, '2026-11': m + d, '2026-12': m + d };   /* a sobra menor que um centavo, para o lado de cima */
      const r = __ler(), T = [window.metasMuv, window.metasMuvTodas, window.linhaDe, window.vacMetaAreaMes]; let linha; const MS = [{ codigo: 'WASTE-MUV-A', ativo: true, linha: 'A', periodo: 'mês', unidade: 'R$' }];
      window.metasMuv = window.metasMuvTodas = () => MS; window.linhaDe = o => ({ cod: o.cat, nome: o.cat }); window.vacMetaAreaMes = () => ({ valor: m + d });
      try { _metaMes.clear(); linha = linhaMetaHtml([{ per: '2026-10', cat: 'A', muv: M }]); } finally { [window.metasMuv, window.metasMuvTodas, window.linhaDe, window.vacMetaAreaMes] = T; _metaMes.clear(); }
      const kpi = docMensal('2026-12').blocos.find(b => b.tipo === 'kpis').itens[0], tv = tvSlides()[0].html, d2 = document.createElement('div'); d2.innerHTML = tv; const bk = [...d2.querySelectorAll('.bk')].find(x => x.querySelector('.l').textContent === 'MUV').querySelector('.v').className;
      return { sobra: M > m, v: [r.muv.cor, r.pct, r.fy.cor, ...r.pc.slice(0, 3).map(x => x.cor + ' ' + x.sit), ...r.fe.map(x => x.atual + ' ' + (/acima/.test(x.meta) ? 'acima' : 'dentro'))], s: r.muv.s, sit: r.sit, acum: r.acum, mensal: kpi[3], tv: bk, serie: trendSerie('2026-12').map(x => x.color), linhaRuim: /class="n bad"/.test(linha) || /fill:var\(--bad\)|fill="var\(--bad\)"/.test(linha) }; }, [M, d]);
    const igual = await limite(0), acima = await limite(-.02);
    caso('L16 MUV igual à meta, com sobra menor que um centavo: dentro em todos os lugares', () => { assert.ok(igual.sobra, 'o gabarito tem a sobra'); assert.deepEqual([...new Set(igual.v)].sort(), ['verde', 'verde dentro']); assert.match(igual.s, /dentro \(R\$\s?0,00\)/); assert.match(igual.sit, /Dentro da meta/); assert.match(igual.acum, /dentro do target/); assert.equal(igual.mensal, 'good'); assert.match(igual.tv, /good/); assert.deepEqual([...new Set(igual.serie)], ['var(--ok)']); assert.equal(igual.linhaRuim, false); });
    caso('L17 dois centavos acima continua acima', () => { assert.deepEqual([...new Set(acima.v)].sort(), ['vermelho', 'vermelho acima']); assert.match(acima.s, /acima \(R\$\s?0,0\d\)/); assert.match(acima.acum, /acima do target/); assert.equal(acima.mensal, 'bad'); assert.match(acima.tv, /bad/); assert.ok(acima.linhaRuim); });
    /* devolução do juiz: filtro de linha na Visão Geral não muda a meta de quem soma todas as linhas. Metade do MUV em cada linha, meta de 0,75M por linha: M contra 1,5M é dentro; contra 0,75M seria acima */
    const filtro = await f.evaluate(M => { const g = [window.metasMuv, window.metasMuvTodas, window.vacMetaAreaMes, window.linhaDe], MS = ['A', 'B'].map(l => ({ codigo: 'WASTE-MUV-' + l, ativo: true, linha: l, periodo: 'mês', unidade: 'R$' }));
      window.metasMuv = window.metasMuvTodas = () => MS; window.vacMetaAreaMes = c => /^WASTE-MUV/.test(c) ? { valor: M * .75 } : null; window.linhaDe = () => ({ cod: 'A', nome: 'A' });
      const tira = (h, x) => { const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('.bk')].find(b => b.querySelector('.l').textContent === x); };
      const le = l => { F.linha = l; const r = __ler(), m = docMensal('2026-12').blocos.find(b => b.tipo === 'kpis').itens[0], t = docPorTipo('2026-10', '2026-12').blocos.find(b => b.tipo === 'kpis').itens.slice(-1)[0], tv = tira(tvSlides()[0].html, 'MUV'); const lim = x => x.replace(/\s+/g, ' ');
        const o = { mensal: [m[3], lim(m[2])], tipo: t[3], tv: [tv.querySelector('.v').className.split(' ').pop(), lim(tv.querySelector('.s').textContent)], serie: trendSerie('2026-12').map(x => [x.color, x.meta]), fech: r.fe.map(x => x.atual + x.meta), qual: qualityIssues().filter(x => /Meta de perda/.test(x.tit)).length, painel: r.muv.cor,
          linha: linhaMetaHtml([{ per: '2026-12', cat: 'A', muv: M }]).replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, '|').replace(/\|+/g, '|').replace(/\s/g, ' ') }; return o; };
      try { return { sem: le(''), com: le('A'), b: le('C'), alvo: fmtR(M * 1.5).replace(/\s+/g, ' ') }; } finally { F.linha = ''; [window.metasMuv, window.metasMuvTodas, window.vacMetaAreaMes, window.linhaDe] = g; _metaMes.clear(); } }, M);
    if (process.env.MOSTRA) console.log(JSON.stringify(filtro, null, 1));
    caso('L19 filtro de linha: mensal, por tipo, TV, tendência e Fechamento usam a meta de todas as linhas', () => { for (const k of ['com', 'b']) for (const x of ['mensal', 'tipo', 'tv', 'serie', 'fech', 'qual']) assert.deepEqual(filtro[k][x], filtro.sem[x], k + ' ' + x);
      assert.equal(filtro.com.mensal[0], 'good'); assert.ok(filtro.com.mensal[1].includes('meta ' + filtro.alvo), filtro.com.mensal[1]); assert.equal(filtro.com.tipo, 'good'); assert.equal(filtro.com.tv[0], 'good'); assert.match(filtro.com.fech[0], /verde.*dentro/); });
    caso('L20 o painel filtrado continua com a meta da linha escolhida, também no quadro por linha', () => { assert.equal(filtro.com.painel, 'vermelho'); assert.match(filtro.sem.linha, /\|B\|/); assert.doesNotMatch(filtro.com.linha, /\|B\|/); });
    for (const [w, h] of [[1440, 1000], [1024, 800], [390, 844]]) {
      await page.setViewportSize({ width: w, height: h });
      const r = await f.evaluate(async () => { __mk(20000); window.__meta = {}; __ler(); document.querySelectorAll('#kpis details').forEach(d => d.open = true); await new Promise(r => setTimeout(r, 200)); const maior = Math.max(...vigRows().map(x => Math.abs(x.cT || 0)));
        const fora = []; for (const k of document.querySelectorAll('#kpis .kpi, #vkSit .vk-main, #vkDiag .vk-dc, #vkDec .vk-dc')) { const q = k.getBoundingClientRect(); if (!q.width) continue; for (const v of k.querySelectorAll('.v, .vk-big, .vk-mt b')) { const g = document.createRange(); g.selectNodeContents(v); const z = g.getBoundingClientRect(); if (z.right > q.right + .5) fora.push(v.textContent + ' +' + Math.round(z.right - q.right)); } }
        const txt = [...document.querySelectorAll('#kpis .kpi .v')].map(v => v.textContent.trim()), fs = [...document.querySelectorAll('#kpis .kpi .v')].map(v => parseFloat(getComputedStyle(v).fontSize)); __mk(1); return { fora, grande: txt.filter(x => /\d\.\d{3}\.\d{3},/.test(x)).length, min: Math.min(...fs), maior }; });
      if (process.env.MOSTRA) console.log(w, JSON.stringify(r));
      caso('L12 ' + w + ' px: valor acima de R$ 1 milhão cabe no próprio cartão', () => { assert.ok(r.grande >= 4, 'cenário com milhões: ' + r.grande); assert.deepEqual(r.fora, []); assert.ok(r.min >= 15, 'letra legível: ' + r.min); });
    }
    await page.setViewportSize({ width: 1440, height: 1000 }); await page.evaluate(() => { location.hash = '#/portal'; });
    const a = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle()).contentFrame(); await a.waitForFunction(() => typeof adaptPerdas === 'function' && typeof MOD !== 'undefined' && MOD.data && MOD.data.perdas, null, { timeout: 60000 });
    const adm = await a.evaluate(() => { const real = MOD.data.perdas.ex, m = (per, muv, meta) => ({ per, muv, meta, liquido: muv, ordens: 1, criticas: 0, fechado: true }), ex = L => ({ ...real, porMes: L, pendencias: [] }), mes = curM(), ant = addDays(mes + '-01', -1).slice(0, 7), r0 = Per.range, um = meta => adaptPerdas({ exports: ex([m(mes, 100, meta)]) }), per = (x, y) => { MOD.data.perdas.ex = ex([m(ant, 100, x), m(mes, 100, y)]); Per.range = () => [ant + '-01', mes + '-28']; try { const k = kpisPer('perdas').kpis[0]; return [k[1], k[2], k[3]]; } finally { Per.range = r0; MOD.data.perdas.ex = real; } };
      return { mes: [200, 50, null].map(v => um(v).kpis[0][3]), serie: [200, 50, null].map(v => um(v).serie[0].color), per: [per(200, 200), per(50, 50), per(200, null)] }; });
    caso('L13 Administração: mesma regra no mês, no gráfico e no período', () => { assert.deepEqual(adm.mes, ['good', 'bad', '']); assert.deepEqual(adm.serie, ['var(--ok)', 'var(--crit)', 'var(--accent)']); assert.deepEqual(adm.per.map(x => x[2]), ['good', 'bad', '']); assert.match(adm.per[0][1], /meta R\$\s?400/); assert.doesNotMatch(adm.per[2][1], /meta/); assert.equal(new Set(adm.per.map(x => x[0])).size, 1, 'o MUV não muda'); });
    const lim = await a.evaluate(() => { const real = MOD.data.perdas.ex, mes = curM(), r0 = Per.range, m = { per: mes, muv: 100, meta: 99.9999999, liquido: 100, ordens: 1, criticas: 0, fechado: true }, ex = { ...real, porMes: [m], pendencias: [] }, k = adaptPerdas({ exports: ex }).kpis[0][3], reu = (liq, meta) => { const g = window.reuDados, d = document.createElement('div'); document.body.append(d); window.reuDados = () => ({ oee: null, par: null, gel: null, ac: null, iex: null, ws: { mes, liq, meta, muv: true } }); try { viewReuniao(d); return d.querySelectorAll('.reu-k .kpi')[4].className.replace('kpi ', ''); } finally { window.reuDados = g; d.remove(); } }; MOD.data.perdas.ex = ex; Per.range = () => [mes + '-01', mes + '-28'];
      try { return [k, kpisPer('perdas').kpis[0][3], corMetaW(100.01, 100), reu(100, 99.9999999), reu(100.01, 100)]; } finally { Per.range = r0; MOD.data.perdas.ex = real; } });
    caso('L18 Administração e Reunião diária: igual à meta é dentro', () => assert.deepEqual(lim, ['good', 'good', 'bad', 'good', 'bad']));
    caso('sem erro de página', () => assert.deepEqual(erros, []));
  } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok waste-leitura');
})().catch(e => { console.error('FALHA', e && e.stack || e); process.exit(1); });
