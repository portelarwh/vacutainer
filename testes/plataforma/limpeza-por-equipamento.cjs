// Limpeza e organização · "Agrupar por" (Categoria, Equipamento, Frequência, Responsável) em toda escolha de nível.
// Demonstração, dados fictícios, cliques reais. Prova:
//  1. tela inicial: seletor ao lado de N1/N2/N3; N2 por equipamento traz a METRO num bloco único de 7 itens, com quantidade e minutos;
//  2. nos 4 agrupamentos o N2 tem os mesmos 65 itens, sem perda nem repetição: lista, catálogo, execução, folha A4, papel por pessoa e CSV;
//  3. por equipamento: abertura (SEG-01 a 04), equipamentos, demais gerais e fechamento (GMP-01 a 05 e REG-01);
//  4. trocar o agrupamento no meio da execução preserva resposta, observação digitada e foco, e não grava nada na base;
//  5. cadeado pessoal em toda folha de pessoa com bloqueio (nível e Plano do dia, papel e tela), sem somar minutos nem repetir o SEG-02;
//  6. folha A4 do Plano do dia dentro da largura e sem título de grupo sozinho no pé; o Plano do dia mantém a ordem dele;
//  7. padrão Categoria como antes; sem rolagem horizontal em 1440, 1024 e 390 px; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const METRO = ['MET-02', 'MET-03', 'MET-04', 'LUR-01', 'MET-05', 'LUR-02', 'MET-01'];
const ABERTURA = ['SEG-01', 'SEG-02', 'SEG-03', 'SEG-04'], FECHAMENTO = ['GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'];
const ord = L => [...L].sort(), OPCOES = [['cat', 'Categoria'], ['equip', 'Equipamento'], ['freq', 'Frequência'], ['resp', 'Responsável']];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha');
    await f.evaluate(() => { window.print = () => {}; ir('cil'); }); await f.click('[data-cilsub="exec"]'); await f.waitForSelector('#cilNova');
    const opcoes = s => f.$$eval(s + ' option', L => L.map(o => [o.value, o.textContent]));
    const base = () => f.evaluate(() => JSON.stringify(Store.data));
    const larg = async onde => { for (const w of [1440, 1024, 390]) { await page.setViewportSize({ width: w, height: 1000 }); await page.waitForTimeout(150);
      const m = await f.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]); assert.ok(m[0] <= m[1], `${onde} em ${w} px sem rolagem horizontal: ${m}`); }
      await page.setViewportSize({ width: 1440, height: 1000 }); };

    // 1) tela inicial
    assert.equal(await f.locator('#cilGrupoN').count(), 1, 'seletor Agrupar por junto dos níveis');
    assert.deepEqual(await opcoes('#cilGrupoN'), OPCOES); assert.equal(await f.inputValue('#cilGrupoN'), 'cat', 'padrão Categoria');
    assert.ok(await f.evaluate(() => { const a = document.querySelector('[data-cilniv="2"]').getBoundingClientRect(), b = document.querySelector('#cilGrupoN').getBoundingClientRect(); return Math.abs(a.top + a.height / 2 - b.top - b.height / 2) < 12; }), 'na mesma linha de N1/N2/N3');
    const antes = await base();
    await f.click('[data-cilniv="2"]'); await f.selectOption('#cilGrupoN', 'equip');
    const lista = () => f.$$eval('#cilNivLista .cil-g', G => G.map(g => ({ t: g.querySelector('h4').textContent.replace(/\s+/g, ' ').trim(), ids: [...g.querySelectorAll('li .code')].map(c => c.textContent) })));
    await f.waitForFunction(() => document.querySelector('#cilNivLista').open);
    let G = await lista(), M = G.filter(g => /^METRO/.test(g.t));
    assert.equal(M.length, 1, 'METRO num bloco único'); assert.deepEqual(ord(M[0].ids), ord(METRO));
    assert.match(M[0].t, /EQ04/, 'código do cadastro no rótulo'); assert.match(M[0].t, /7 itens · 1h30/, 'quantidade e minutos: ' + M[0].t);
    assert.deepEqual(G[0].ids, ABERTURA, 'abertura primeiro'); assert.deepEqual(G.at(-1).ids, FECHAMENTO, 'fechamento por último');
    assert.match(G.at(-2).t, /gerais/i, 'demais gerais antes do fechamento'); assert.ok(G.at(-2).ids.includes('LIM-01') && !G.at(-2).ids.includes('SEG-04'));
    const cod = await f.evaluate(() => Object.fromEntries(cilItens().map((i, k) => [i.id, k])));
    for (const g of G) assert.deepEqual(g.ids, [...g.ids].sort((a, b) => cod[a] - cod[b]), 'dentro do grupo, a ordem do catálogo: ' + g.t);
    await f.click('[data-cilniv="1"]'); G = await lista(); assert.deepEqual(ord(G.find(g => /^METRO/.test(g.t)).ids), ['LUR-01', 'MET-02', 'MET-03', 'MET-04'], 'N1 por equipamento');
    await f.click('[data-cilniv="3"]'); G = await lista(); assert.equal(G.flatMap(g => g.ids).length, 91);
    await f.click('[data-cilniv="2"]');
    const N2 = await f.evaluate(() => cilDoNivel(cilItens(), 2).map(i => i.id)); assert.equal(N2.length, 65);

    // 2) os 4 agrupamentos: lista, catálogo, folha em branco e papel por pessoa
    const folhas = () => f.evaluate(() => [...document.querySelectorAll('#fmPrint .fm-pg')].map(p => ({ larg: [p.scrollWidth, p.clientWidth], ids: [...p.querySelectorAll('.cil-fl .cil-cod')].map(c => c.textContent), secs: [...p.querySelectorAll('.fm-sec h2')].map(h => h.textContent),
      ck: ((p.querySelector('.fm-reg') || {}).textContent || '').match(/Checklist\s*(\d+) de/)?.[1] || '', cad: [...p.querySelectorAll('.cil-cad')].map(c => c.textContent), prev: (p.textContent.match(/(\d+) min × ______/) || [])[1] })));
    for (const [g, nome] of OPCOES) {
      await f.selectOption('#cilGrupoN', g); G = await lista();
      assert.deepEqual(ord(G.flatMap(x => x.ids)), ord(N2), nome + ': lista com os 65 itens, sem perda nem repetição');
      assert.equal(await f.inputValue('#cilCatGrupo'), g, 'o catálogo segue a mesma escolha'); assert.deepEqual(await opcoes('#cilCatGrupo'), OPCOES);
      const cat = await f.evaluate(() => [document.querySelectorAll('#cilCat tr[data-cilit]').length, new Set([...document.querySelectorAll('#cilCat tr[data-cilit]')].map(t => t.dataset.cilit)).size, cilItens(null, true).length, document.querySelectorAll('#cilCat tr.cil-grp').length]);
      assert.equal(cat[0], cat[2]); assert.equal(cat[1], cat[2], nome + ': catálogo inteiro'); assert.equal(cat[3] > 0, g !== 'cat', 'faixa de grupo no catálogo, menos em Categoria (como antes)');
      await f.selectOption('#cilImpModoE', 'junto'); await f.click('#cilBranco'); let P = await folhas();
      assert.deepEqual(P.flatMap(p => p.ids), G.flatMap(x => x.ids), nome + ': folha A4 na mesma ordem da lista'); for (const p of P) assert.ok(p.larg[0] <= p.larg[1], 'folha na largura');
      assert.equal(P.flatMap(p => p.cad).length, 0, 'folha única não leva cadeado pessoal');
      if (g === 'equip') assert.equal(P.flatMap(p => p.secs).filter(s => /^METRO/.test(s)).length, 1, 'uma seção METRO na folha');
      await f.selectOption('#cilImpModoE', 'pessoas'); await f.click('#cilBranco'); P = await folhas();
      assert.deepEqual(ord([...new Set(P.flatMap(p => p.ids))]), ord(N2), nome + ': por pessoa, nenhuma atividade de fora'); assert.equal(P.flatMap(p => p.ids).length, 65, 'nem repetida (N2 só tem atividade de 1 pessoa)');
      // 5) cadeado
      const prev = await f.evaluate(() => Object.fromEntries(cilItens().map(i => [i.id, { min: i.min, b: i.req.bloqueio.length }])));
      const pes = []; for (const p of P) { if (p.ck) pes.push({ ids: [], cad: [], prev: +p.prev }); pes.at(-1).ids.push(...p.ids); pes.at(-1).cad.push(...p.cad); }
      assert.equal(pes.length, 3); assert.equal(pes.filter(p => p.ids.includes('SEG-02')).length, 1);
      for (const p of pes) { const lig = p.ids.filter(i => prev[i].b); assert.equal(p.cad.length, lig.length && !p.ids.includes('SEG-02') ? 1 : 0, nome + ': cadeado só em quem tem bloqueio e não tem o SEG-02');
        if (p.cad.length) { assert.match(p.cad[0], /SEG-02/); for (const i of lig) assert.ok(p.cad[0].includes(i), 'cadeado cita ' + i); }
        assert.equal(p.prev, p.ids.reduce((s, i) => s + prev[i].min, 0), 'o cadeado não soma minutos'); }
      assert.ok(pes.some(p => p.cad.length), 'há folha com cadeado para provar');
      if (g === 'cat') assert.deepEqual(pes.map(p => p.ids), await f.evaluate(() => cilDividir({ ess: cilItensExec({ nivel: 2 }), esc: [] }, 3, 'pont').map(X => cilItensExec({ nivel: 2 }).filter(i => X.L.some(t => t.i.id === i.id)).map(i => i.id))), 'Categoria: divisão de antes');
    }
    // 7) padrão Categoria como antes
    await f.selectOption('#cilGrupoN', 'cat'); G = await lista(); assert.deepEqual(G.flatMap(g => g.ids), N2, 'Categoria: ordem do catálogo, como antes');
    await f.selectOption('#cilImpModoE', 'junto'); await f.click('#cilBranco');
    assert.deepEqual((await folhas()).flatMap(p => p.secs).slice(0, 7), await f.evaluate(() => cilCats().filter(c => cilDoNivel(cilItens(), 2).some(i => i.cat === c.id)).map(c => c.nome.replace(/^\d+\s*·\s*/, '')).slice(0, 7)), 'seções por categoria');
    assert.equal(await base(), antes, 'agrupar e imprimir não gravam nada na base');
    await f.selectOption('#cilGrupoN', 'equip'); await larg('tela inicial por equipamento');
    console.log('ok N2 por equipamento: METRO com 7 itens; 65 itens nos 4 agrupamentos em lista, folha e papel por pessoa; cadeado por pessoa');

    // 6) o que foi digitado e não salvo fica em qualquer redesenho da aba; salvar ou cancelar é que descarta
    const min = '[data-cilit="MET-02"] [data-c="min"]', pend = () => f.$eval('#cilCatNs', e => e.textContent); await f.click('#cilCat summary'); await f.fill(min, '77');
    for (const [s, v] of [['#cilGrupoN', 'resp'], ['#cilCatGrupo', 'equip'], ['#cilImpModoE', 'pessoas']]) { await f.selectOption(s, v); assert.equal(await f.inputValue(min), '77', s + ' não perde o tempo digitado'); assert.match(await pend(), /1 campo alterado e não salvo/); }
    await f.click('#cilNovoItem'); await f.fill('#cilNfO', 'Item digitado'); await f.selectOption('#cilNfPor', 'dias'); await f.check('[data-cilnfbl]');
    await f.selectOption('#cilGrupoN', 'equip'); await f.click('[data-cilniv="1"]'); await f.click('[data-cilsub="tempos"]'); await f.click('[data-cilsub="exec"]'); await f.click('[data-cilniv="2"]');
    assert.deepEqual(await f.evaluate(m => [document.querySelector('#cilNfO').value, document.querySelector('#cilNfPor').value, document.querySelector('#cilNfFreqL').style.display, document.querySelector('[data-cilnfbl]').checked, document.querySelector(m).value], min), ['Item digitado', 'dias', '', true, '77'], 'novo item, nível e subaba');
    await f.click('#cilItemCanc'); await f.click('#cilNovoItem'); assert.equal(await f.inputValue('#cilNfO'), '', 'cancelar descarta'); await f.click('#cilItemCanc'); assert.equal(await base(), antes);
    await f.click('#cilCatSalvar'); assert.equal(await f.inputValue(min), '77'); assert.equal(await pend(), '', 'salvo não fica pendente'); await f.fill(min, '10'); await f.click('#cilCatSalvar'); assert.equal(await f.evaluate(() => cilItens().find(i => i.id === 'MET-02').min), 10); await f.click('#cilCat summary');
    await f.click('[data-cilsub="val"]'); await f.fill('#cilVaComp', 'Seringa'); await f.fill('#cilAuCiclo', 'C-9'); await f.fill('#cilAuCarga', 'Bicos'); await f.fill('#cilVaIni', '2026-12-01'); await f.fill('#cilVaVal', '2027-01-01'); await f.click('#cilValSalvar');
    assert.deepEqual(await f.evaluate(() => [document.querySelector('#cilVaComp').value, document.querySelector('#cilAuCiclo').value]), ['', 'C-9'], 'salvar a validade não apaga a autoclave digitada'); await f.click('[data-cilsub="exec"]'); await f.selectOption('#cilImpModoE', 'junto');
    console.log('ok digitado e não salvo fica ao redesenhar');

    // 8) grupo não parte entre colunas; o grande (gerais) vira faixa própria
    for (const w of [1440, 1024]) for (const n of [1, 2, 3]) { await page.setViewportSize({ width: w, height: 1000 }); await f.click(`[data-cilniv="${n}"]`);
      assert.deepEqual(await f.$$eval('#cilNivLista .cil-g:not(.larga)', L => L.filter(x => { const h = x.querySelector('h4').getBoundingClientRect(); return [...x.querySelectorAll('li')].some(l => Math.abs(l.getBoundingClientRect().left - h.left) > 2); }).map(x => x.querySelector('h4').textContent)), [], `${w} N${n}: grupo partido`);
      assert.ok(await f.$$eval('#cilNivLista .cil-g', L => L.every(x => x.classList.contains('larga') === (x.querySelectorAll('li').length > 10))));
      assert.ok(await f.$$eval('#cilNivLista .cil-g.larga', L => L.every(x => x.getBoundingClientRect().width > document.querySelector('#cilNivLista .cil-gs').clientWidth - 2)), 'faixa na largura toda'); }
    await page.setViewportSize({ width: 1440, height: 1000 }); await f.click('[data-cilniv="2"]');

    // 9) equipamento escrito como código do cadastro cai no grupo do texto, sem mudar o dado; dois textos no mesmo código: não junta
    const codg = await f.evaluate(() => { const D = Store.data, a = clone(D), g = () => cilAgrupar(cilItens(), 'equip').filter(x => /METRO|EQ04/.test(x.rot)).map(x => [x.rot, x.L.map(i => i.id)]); const x = { cat: 'LIM', como: 'Pano', crit: 'Limpo', resp: 'Operador', min: 5, nivel: 1, gmp: false };
      const k = cilCriarItem({ ...x, o: 'Pelo código', equip: 'EQ04' }), it = cilItens().find(i => i.chave === k), um = g(), eq = it.equip; const n = eqs().find(e => e.codigo === 'EQ04').nome; let dois = null; if (norm(n) !== 'metro') { cilCriarItem({ ...x, o: 'Pelo nome', equip: n }); dois = g(); } Store.data = a; cilEqM = null; render(); return { um, id: it.id, eq, dois }; });
    assert.equal(codg.um.length, 1); assert.match(codg.um[0][0], /^METRO · EQ04$/); assert.ok(codg.um[0][1].includes(codg.id)); assert.equal(codg.eq, 'EQ04', 'o dado gravado não muda'); if (codg.dois) assert.ok(codg.dois.some(x => /^EQ04/.test(x[0])), 'sem correspondência única, fica separado');

    // 10) papel por pessoa: equipamento com mais de uma pessoa diz a parte e com quem
    const dv = await f.evaluate(() => { App.cil.catGrupo = 'equip'; const r = []; for (const [n, q] of [[2, 4], [3, 3], [2, 3]]) { const e = { nivel: n, itens: {}, cl: {}, equipe: q }, P = cilDividir({ ess: cilItensExec(e), esc: [] }, q, 'equip'), d = document.createElement('div'); d.innerHTML = cilFolhasNivelPessoas(e, q);
      const tit = []; for (const pg of d.querySelectorAll('.fm-pg')) { if (pg.querySelector('.fm-dados')) tit.push([]); tit.at(-1).push(...[...pg.querySelectorAll('.fm-sec')].map(x => x.textContent.replace(/\s+/g, ' '))); }
      const de = {}; P.forEach((X, k) => new Set(X.L.map(t => t.i.equip)).forEach(q => { if (q !== 'GERAL') (de[q] = de[q] || []).push(k); })); r.push({ tit, de }); } return r; });
    let part = 0; for (const { tit, de } of dv) for (const [q, L] of Object.entries(de)) L.forEach((k, j) => { const t = tit[k].find(x => x.includes(q + ' ·') || x.includes(q)); if (L.length < 2) return assert.doesNotMatch(t, /parte/); part++; assert.ok(t.includes(`parte ${j + 1} de ${L.length}, com `), t); for (const o of L) if (o !== k) assert.ok(t.includes('Pessoa ' + (o + 1)), t); });
    assert.ok(part >= 4, 'há equipamento dividido para provar'); assert.ok(dv[0].de.METRO.length > 1, 'METRO dividida no N2 com 4 pessoas');
    console.log('ok colunas, código do cadastro e parte de cada pessoa');

    // 4) execução: trocar no meio
    await f.click('#cilNova'); await f.waitForSelector('#cilItens');
    assert.equal(await f.inputValue('#cilGrupoE'), 'equip', 'a execução abre no agrupamento escolhido'); assert.deepEqual(await opcoes('#cilGrupoE'), OPCOES);
    const b0 = await base(), telaIds = () => f.$$eval('#cilItens [data-cili]', L => L.map(x => x.dataset.cili));
    await f.click('[data-cilav="MET-02"][data-v="ok"]'); await f.click('[data-cilav="LUR-01"][data-v="nok"]');
    await f.click('[data-cilobs="LUR-01"]'); await page.keyboard.type('Graxa vencida'); await f.click('[data-cilobs="INS-01"]'); await page.keyboard.type('Rascunho sem sair do campo');
    await f.fill('[data-cilqv="QUA-02"]', '1,5');
    for (const [g, nome] of [...OPCOES, OPCOES[1]]) {
      await f.focus('#cilGrupoE'); await f.selectOption('#cilGrupoE', g);
      assert.deepEqual(ord(await telaIds()), ord(N2), nome + ': execução com os 65 itens');
      const s = await f.evaluate(() => ({ ok: document.querySelector('[data-cilav="MET-02"][data-v="ok"]').getAttribute('aria-checked'), nok: document.querySelector('[data-cilav="LUR-01"][data-v="nok"]').getAttribute('aria-checked'),
        o1: document.querySelector('[data-cilobs="LUR-01"]').value, o2: document.querySelector('[data-cilobs="INS-01"]').value, q: document.querySelector('[data-cilqv="QUA-02"]').value, foco: document.activeElement.id }));
      assert.deepEqual(s, { ok: 'true', nok: 'true', o1: 'Graxa vencida', o2: 'Rascunho sem sair do campo', q: '1,5', foco: 'cilGrupoE' }, nome + ': resposta, observação e foco preservados');
    }
    assert.equal(await base(), b0, 'trocar o agrupamento não grava nada');
    const cab = await f.$$eval('#cilItens .cil-h4', L => L.map(x => x.textContent.replace(/\s+/g, ' ').trim())); assert.equal(cab.filter(t => /^METRO/.test(t)).length, 1); assert.match(cab.find(t => /^METRO/.test(t)), /7 itens · 1h30/);
    const T = await telaIds(), k0 = T.findIndex(i => METRO.includes(i)); assert.deepEqual(ord(T.slice(k0, k0 + 7)), ord(METRO), 'METRO em sequência na execução');
    await larg('execução por equipamento');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilCsv')]), csv = fs.readFileSync(await dl.path(), 'utf8');
    const csvIds = csv.split(/\r?\n/).map(l => (l.match(/;"?(?:Item|Desafio)"?;"?([A-Z]+-[A-Z]?\d+)/) || [])[1]).filter(Boolean); assert.deepEqual(csvIds, T, 'CSV na ordem da tela, com os 65 itens');
    await f.selectOption('#cilImpModoE', 'junto'); await f.click('#cilImpE'); const cheia = await folhas(); assert.deepEqual(cheia.flatMap(p => p.ids), T, 'folha preenchida na ordem da tela');
    assert.ok(await f.evaluate(() => document.querySelector('#fmPrint').textContent.includes('Graxa vencida')));
    // execução concluída guarda um instantâneo sem frequência nem bloqueio: agrupa e avisa do cadeado pelo catálogo atual
    const hist = await f.evaluate(() => { const e = { nivel: 2, id: 'X', status: 'concluida', itens: {}, cl: {}, equipe: 3, catalogo: cilFoto({ nivel: 2 }) }; const g = cilAgrupar(cilItensExec(e), 'freq').map(x => x.rot); const d = document.createElement('div'); d.innerHTML = cilFolhasNivelPessoas(e, 3); return { g, cad: d.querySelectorAll('.cil-cad').length }; });
    assert.deepEqual(hist.g, await f.evaluate(() => cilAgrupar(cilDoNivel(cilItens(), 2), 'freq').map(x => x.rot)), 'concluída por frequência'); assert.ok(hist.cad > 0, 'cadeado na folha da concluída');
    // trocar a Impressão também lê a tela: observação digitada e ainda não lida fica
    await f.click('[data-cilobs="INS-02"]'); await page.keyboard.type('Digitada antes da Impressão'); await f.selectOption('#cilImpModoE', 'pessoas');
    assert.equal(await f.inputValue('[data-cilobs="INS-02"]'), 'Digitada antes da Impressão', 'trocar a Impressão não perde a observação'); await f.selectOption('#cilImpModoE', 'junto');
    // bloqueio só térmico: aguardar esfriar, sem falar em cadeado
    const term = await f.evaluate(() => { const L = cilItens(), g = ids => cilCadTit(cilCadeado(L.filter(i => ids.includes(i.id)))) + '. ' + cilCadTxt(cilCadeado(L.filter(i => ids.includes(i.id)))); return { so: g(['SIL-05']), mix: g(['KAL-02', 'MET-02']) }; });
    assert.match(term.so, /Aguarde esfriar antes de SIL-05/); assert.doesNotMatch(term.so, /cadeado/i); assert.match(term.mix, /cadeado antes de MET-02, KAL-02|cadeado antes de KAL-02, MET-02/); assert.match(term.mix, /esfriar antes de KAL-02/);
    await f.selectOption('#cilGrupoE', 'cat'); assert.deepEqual(await telaIds(), N2, 'execução por Categoria como antes');
    await f.click('#cilVolta'); await f.waitForSelector('#cilNova');
    console.log('ok execução: troca de agrupamento preserva resposta, observação e foco; CSV e folha na ordem da tela');

    // 5 e 6) Plano do dia: cadeado e folha A4
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm');
    for (const org of ['pont', 'cat', 'equip', 'grupo']) {
      await f.selectOption('#cilPlOrd', org); await f.selectOption('#cilPlImpModo', 'junto'); await f.click('#cilPlImp');
      const r = await f.evaluate(org => { const p = App.cil.plano, R = cilPlanejar(p), d = document.querySelector('#fmPrint'); d.style.cssText = 'display:block'; const o = [...d.querySelectorAll('.fm-pg')].map(pg => { const b = pg.getBoundingClientRect(), dir = Math.max(...[...pg.querySelectorAll('*')].map(x => x.getBoundingClientRect().right)); const c = pg.querySelector('.fm-corpo').lastElementChild;
          return { larg: [pg.scrollWidth, pg.clientWidth], dir: dir <= b.right, cort: [...pg.querySelectorAll('.fm-reg,.fm-c')].filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), ult: c ? c.className + '|' + c.textContent.slice(0, 40) : '', corpo: pg.querySelector('.fm-corpo').scrollHeight - pg.querySelector('.fm-corpo').clientHeight }; }); d.style.cssText = '';
        return { pgs: o, t: d.textContent, ids: [...d.querySelectorAll('.cil-cod')].map(x => x.textContent).slice(0, R.ess.length), esp: cilOrdenar(R.ess.map(i => ({ i })), org).map(t => t.i.id), resumo: cilPlanoResumo(R) }; }, org);
      for (const p of r.pgs) { assert.ok(p.larg[0] <= p.larg[1] && p.dir, `folha do plano (${org}) na largura: ${p.larg}`); assert.deepEqual(p.cort, [], 'cabeçalho sem corte'); assert.ok(!/fm-sec|cil-a4g/.test(p.ult), 'título sozinho no fim da página: ' + p.ult); assert.ok(p.corpo <= 1, 'corpo cabe na página'); }
      assert.ok(r.t.includes('Vencidas que ficaram de fora') && r.t.includes('Verificador GMP') && r.t.includes('Capacidade') && r.t.includes(r.resumo)); assert.deepEqual(r.ids, r.esp, 'ordem do Plano do dia não muda');
      await f.selectOption('#cilPlImpModo', 'pessoas'); await f.click('#cilPlImp');
      const papel = await f.evaluate(() => { const p = App.cil.plano, P = cilDividir(cilPlanejar(p), p.pessoas, p.org), pg = [...document.querySelectorAll('#fmPrint .fm-pg')], f = []; for (const x of pg) { if (x.querySelector('.fm-reg')) f.push({ cad: 0, t: '' }); f.at(-1).cad += x.querySelectorAll('.cil-cad').length; f.at(-1).t += x.textContent; } return P.map((X, k) => ({ cad: f[k].cad, seg: X.L.some(t => t.i.id === 'SEG-02'), blq: X.L.some(t => t.i.req.bloqueio.length), min: f[k].t.includes(cilHm(X.carga)) })); });
      assert.equal(papel.length, 3); for (const p of papel) { assert.equal(p.cad, p.blq && !p.seg ? 1 : 0, org + ': cadeado no papel do plano'); assert.ok(p.min, 'tempo da lista sem o cadeado'); }
    }
    await f.check('#cilPlDiv'); await f.waitForSelector('[data-cilpessoa="2"]');
    const tela = await f.evaluate(() => { const p = App.cil.plano; return cilDividir(cilPlanejar(p), p.pessoas, p.org).map(X => { const c = document.querySelector(`[data-cilpessoa="${X.k}"]`); return { cad: c.querySelectorAll('[data-cilcad]').length, seg: X.L.some(t => t.i.id === 'SEG-02'), blq: X.L.some(t => t.i.req.bloqueio.length), min: c.textContent.includes(X.L.length + ' atividades · ' + cilHm(X.carga)) }; }); });
    for (const p of tela) { assert.equal(p.cad, p.blq && !p.seg ? 1 : 0, 'cadeado na tela por pessoa'); assert.ok(p.min); } assert.ok(tela.some(p => p.cad));
    await larg('Plano do dia por pessoa');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('ok limpeza-por-equipamento: cadeado e folha A4 do Plano do dia');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
