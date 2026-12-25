// EQ-ARV-06 · filtro Área do Paradas, Pareto por área e subsistema, link #janela=area:COD e relatório "Paradas por área".
// 30 cenários sorteados de 3 níveis contra a conta feita aqui; sem árvore, a tela e o relatório ficam como antes. Dados fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs'), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
let s = 4242; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 2147483648 * n)), n0 = v => Math.round(v).toLocaleString('pt-BR');
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/paradas');
    const f = await quadro(page, 'Módulo Paradas'); await f.waitForSelector('#fEq');
    // sem árvore
    let r = await f.evaluate(() => { App.go('pareto'); const d = [...document.querySelectorAll('#pDim button')].map(b => b.dataset.d); App.go('geral'); return { area: document.querySelectorAll('#fAr').length, d, txt: document.querySelector('#main').innerText, rel: relParadas().blocos.map(b => b.titulo || b.tipo) }; });
    assert.equal(r.area, 0); assert.deepEqual(r.d, ['codigo', 'grupo', 'equip', 'classe', 'comp', 'modo', 'turno', 'eqcod', 'desc']); assert.ok(!/minutos-máquina|Área/.test(r.txt)); assert.ok(!r.rel.some(t => /área/i.test(t)));
    console.log('ok sem árvore: tela, Pareto e relatório como antes');
    let conferidas = 0;
    for (let k = 0; k < 30; k++) {
      const E = []; for (let q = 0; q < 4; q++) { const p = 'P' + q; E.push({ codigo: p }); for (let i = 0; i < (q ? rnd(3) : 2); i++) { const c = p + 'F' + i; E.push({ codigo: c, pai: p }); for (let g = 0; g < (q || i ? rnd(3) : 1); g++) E.push({ codigo: c + 'N' + g, pai: c }); } }
      const pai = Object.fromEntries(E.map(e => [e.codigo, e.pai])), sobe = c => { const L = []; for (let x = c; x; x = pai[x]) L.push(x); return L; };
      const V = Array.from({ length: 50 }, (_, i) => ({ id: 'F' + i, equipamento: rnd(9) ? E[rnd(E.length)].codigo : 'LINHA', codigo: ['FME', 'SNS', 'AJP'][rnd(3)], minutos: 1 + rnd(50), ocorrencias: 1 + rnd(3), dia: '2026-11-' + String(1 + rnd(10)).padStart(2, '0') }));
      const areas = E.filter(e => E.some(x => x.pai === e.codigo)).map(e => e.codigo), de = '2026-11-04', ate = '2026-11-10';
      r = await f.evaluate(({ E, V, areas, de, ate }) => {
        window.__b = window.__b || eventosTodos()[0]; const L = V.map(v => ({ ...__b, codigoApontado: v.codigo, ...v })); eventosTodos = () => L;
        Ext.cad = { ...Ext.cad, equipamentos: E.map(e => ({ nome: 'Nome ' + e.codigo, tipo: 'equipamento', ativo: true, ...e })) }; Cad.build();
        F.eq = F.turno = F.cls = F.grupo = ''; F.de = de; F.ate = ate; const perda = L => L.filter(e => !NAO_PERDA.has(classe(e))), T = X => [X.reduce((t, e) => t + e.minutos, 0), X.reduce((t, e) => t + (e.ocorrencias || 1), 0)], G = () => Object.fromEntries(VIEWS.pareto.G.map(g => [g.k, [g.min, g.n]]));
        F.area = ''; const tudo = T(perda(F.apply(L))), rel = relParadas().blocos.find(b => /Paradas por área/.test(b.titulo || '')); VIEWS.pareto.dim = 'area'; App.go('pareto'); const porArea = G();
        const A = {}; for (const a of areas) { F.area = a; VIEWS.pareto.dim = 'subs'; App.render(); const g = G(); VIEWS.pareto.dim = 'codigo'; App.render(); A[a] = { t: T(perda(F.apply(L))), sub: g, cod: G(), rel: relParadas().blocos.find(b => /Paradas por área/.test(b.titulo || '')) }; }
        const n = document.querySelectorAll('#fAr option').length; F.area = ''; VIEWS.pareto.dim = 'codigo'; return { tudo, rel, porArea, A, n };
      }, { E, V, areas, de, ate });
      const L = V.filter(v => v.dia >= de && v.dia <= ate), soma = X => [X.reduce((t, e) => t + e.minutos, 0), X.reduce((t, e) => t + e.ocorrencias, 0)], grupo = (X, kf) => { const o = {}; for (const e of X) (o[kf(e)] = o[kf(e)] || []).push(e); return Object.fromEntries(Object.entries(o).map(([q, x]) => [q, soma(x)])); };
      assert.equal(r.n, areas.length + 1); assert.deepEqual(r.tudo, soma(L), 'sem filtro, a linha inteira');
      const raizArea = v => { const t = sobe(v.equipamento).at(-1); return areas.includes(t) ? t : 'fora'; }, pa = grupo(L, raizArea);
      assert.deepEqual(Object.fromEntries(Object.entries(r.porArea).map(([q, v]) => [q === '(fora)' ? 'fora' : q, v])), pa, 'Pareto por área ' + k);
      const tot = r.rel.linhas.filter(l => l[1] === 'Total' || l[0] === 'Fora de área');
      assert.deepEqual(Object.fromEntries(tot.map(l => [l[0] === 'Fora de área' ? 'fora' : l[0].replace('Nome ', ''), [l[2], l[3]]])), Object.fromEntries(Object.entries(pa).map(([q, v]) => [q, v.map(n0)])), 'o relatório fecha com o total');
      for (const a of areas) { conferidas++; const X = L.filter(v => sobe(v.equipamento).includes(a)); assert.deepEqual(r.A[a].t, soma(X)); assert.deepEqual(r.A[a].cod, grupo(X, v => v.codigo));
        const sub = grupo(X, v => { const c = sobe(v.equipamento), i = c.indexOf(a); return i ? c[i - 1] : a; }); assert.deepEqual(r.A[a].sub, sub, a);
        if (X.length) assert.deepEqual(r.A[a].rel.linhas.filter(l => l[1] !== 'Total').map(l => l[2]).sort(), Object.values(sub).map(v => n0(v[0])).sort()); }
    }
    console.log('ok 30 cenários de 3 níveis: ' + conferidas + ' áreas (filtro, Pareto e relatório)');
    // "Fora de área" é uma barra como as outras: clicar mostra as paradas dela e a ação não leva a chave interna
    r = await f.evaluate(() => { VIEWS.pareto.dim = 'area'; App.sel.par = null; F.area = ''; App.go('pareto'); document.querySelector('#pCh [data-k="(fora)"]').dispatchEvent(new MouseEvent('click', { bubbles: true })); const g = VIEWS.pareto.G.find(g => g.k === '(fora)'), a = acaoPlanner('pareto', 'area', '(fora)', 'Fora de área', g.ev); const x = [document.querySelector('.pux-selbar b')?.innerText, VIEWS.pareto.L.length === g.ev.length && g.ev.length > 0, a.vinculos.length]; App.sel.par = null; VIEWS.pareto.dim = 'codigo'; return x; });
    assert.deepEqual(r, ['Fora de área', true, 0], 'clicar em Fora de área');
    // tela: filtro, pílula, indicadores que não valem para área, link e equipamento fora da área
    await f.evaluate(() => { Ext.cad = { ...Ext.cad, equipamentos: [{ codigo: 'P0', nome: 'Principal' }, { codigo: 'P0F0', nome: 'Filho', pai: 'P0' }, { codigo: 'P1', nome: 'Outra' }].map(e => ({ tipo: 'equipamento', ativo: true, ...e })) }; Cad.build(); F.eq = 'P1'; App.go('geral'); });
    await f.selectOption('#fAr', 'P0'); assert.equal(await f.evaluate(() => F.eq), '', 'equipamento fora da área sai do filtro');
    assert.deepEqual(await f.locator('#fEq option').evaluateAll(L => L.map(o => o.value).sort()), ['', 'P0', 'P0F0']);
    const txt = await f.locator('#main').innerText(); assert.match(txt, /minutos-máquina/); assert.match(txt, /Área:\s+Principal/);
    assert.equal(await f.locator('.kpi', { hasText: /MTBF da linha/i }).locator('.v').innerText(), '—', 'MTBF da linha não vale para minutos-máquina');
    for (const w of [1366, 800]) { await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(200); const d = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(d <= 1, 'rolagem lateral em ' + w + ': ' + d); }
    if (process.env.VAC_PRINTS) await page.screenshot({ path: process.env.VAC_PRINTS + '/teste-paradas.png' });
    await f.click('[data-pux-tira="area"]'); assert.equal(await f.evaluate(() => F.area), '');
    r = await f.evaluate(() => { location.hash = encodeURIComponent('janela=area:P0|2026-11-04|2026-11-10|'); rota(); const a = [F.area, F.eq, F.de, F.ate, App.tab]; const h = paretoHash('codigo', ''); F.area = ''; abrirPareto(decodeURIComponent(h.slice(7))); a.push(F.area, F.eq); location.hash = encodeURIComponent('janela=P1|2026-11-04|2026-11-10|'); rota(); a.push(F.area, F.eq); Ext.cad.equipamentos = Ext.cad.equipamentos.map(e => ({ ...e, pai: undefined })); F.area = 'P0'; F.eq = ''; a.push(F.apply(eventosTodos()).length === eventosTodos().filter(e => e.dia >= F.de && e.dia <= F.ate).length); return a; });
    assert.deepEqual(r, ['P0', '', '2026-11-04', '2026-11-10', 'eventos', 'P0', '', '', 'P1', true], 'link com área, link do Pareto e área que deixou de existir');
    // link com área que não existe: a linha inteira, com aviso que fica na tela e sai pelo botão
    r = await f.evaluate(() => { location.hash = encodeURIComponent('janela=area:P0|2026-11-04|2026-11-10|'); rota(); return document.querySelector('#main [data-area-falta]')?.innerText || ''; });
    assert.match(r, /P0/); assert.match(r, /linha inteira/); await f.click('[data-area-falta] button'); assert.equal(await f.locator('[data-area-falta]').count(), 0);
    // relatório: linha grave legível na tela, nos dois temas, no PDF e no Outlook (AA = 4,5:1)
    for (const tema of ['light', 'dark']) { const c = await f.evaluate(async t => { document.documentElement.dataset.theme = t; const d = document.createElement('div'); d.innerHTML = Report.html({ titulo: 'x', blocos: [{ tipo: 'tabela', cab: ['a', 'b'], linhas: [['x', 'y']], destaque: ['hl3'] }] }); document.body.append(d);
        const lum = s => { const [r, g, b] = s.match(/[\d.]+/g).map(Number).map(v => v / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
        const L = [...d.querySelectorAll('td')].map(x => { const s = getComputedStyle(x), a = lum(s.color), b = lum(s.backgroundColor); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); }); d.remove(); return L; }, tema);
      assert.ok(c.every(x => x >= 4.5), 'contraste da linha grave, tema ' + tema + ': ' + c.map(x => x.toFixed(1))); }
    const mail = await f.evaluate(async () => vacEmail.html(await vacEmail.deDoc({ titulo: 'x', blocos: [{ tipo: 'tabela', titulo: 't', cab: ['a', 'b'], linhas: [['LINHA GRAVE', 'y']], destaque: ['hl3'] }] }, { img: false })));
    assert.ok(!/background:#(c22a2a|bf3b3a)[^"]*"[^>]*>LINHA GRAVE/i.test(mail), 'Outlook sem fundo vermelho cheio');
    assert.deepEqual(erros, []); console.log('paradas-area: ok');
  } catch (e) { console.error('FALHA paradas-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
