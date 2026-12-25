// EQ-ARV-06 · análise por área no Equipamentos (demonstração, dados fictícios e sorteados; sem internet).
// 1) árvore vazia: sem filtro, sem seção e gargalo, limitante e espera iguais à conta de antes, refeita aqui;
// 2) 30 cenários sorteados com árvore de 3 níveis: quadro, respostas e seção Área batem com a conta feita à parte (Node, subindo pelo campo pai);
// 3) sem o resumo do Paradas ou de Iniciativas: "sem dado", nunca 0; ciclo e pai ausente não travam;
// 4) filtro Área no Quadro, na Linha do tempo e em Falhas; OS da área; export aditivo; 1366x768, tablet e impressão sem rolagem lateral.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.VAC_HTML || path.resolve(__dirname, '../../Plataforma.html'));
let s = 61225; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 2147483648 * n));
const dur = m => { m = Math.round(m); const h = Math.floor(m / 60), r = m % 60; return h ? (r ? h + ' h ' + String(r).padStart(2, '0') : h + ' h') : r + ' min'; };
const HOJE = '2026-11-10', DIA = n => new Date(Date.parse(HOJE + 'T12:00:00Z') - n * 864e5).toISOString().slice(0, 10);
function sorteio(arvore) {
  const E = [];
  for (let r = 0; r < 4; r++) { const p = 'EQ' + (r + 1) + '0'; E.push({ codigo: p, nome: 'Principal ' + r });
    if (!arvore) continue;
    for (let f = 0; f < (r ? rnd(4) : 1 + rnd(3)); f++) { const c = 'EQ' + (r + 1) + (f + 1); E.push({ codigo: c, nome: 'Sub ' + c, pai: p }); for (let g = 0; g < (r || f ? rnd(3) : 1 + rnd(2)); g++) E.push({ codigo: c + 'N' + g, nome: 'Peça ' + c + g, pai: c }); } }
  const eq = () => E[rnd(E.length)].codigo;
  return { E: E.map(e => ({ linha: 'VAC', tipo: 'equipamento', ativo: true, ...e })),
    ev: Array.from({ length: 60 }, (_, i) => ({ id: 'EV' + i, dia: DIA(rnd(12)), turno: 'T1', equipamento: rnd(10) ? eq() : 'LINHA', codigo: ['FME', 'SNS', 'AJP', 'ENR'][rnd(4)], classe: rnd(12) ? 'operacional' : 'velocidade', minutos: 1 + rnd(60), ocorrencias: 1 + rnd(3), descricao: 'fictícia' })),
    est: E.flatMap(e => [0, 1, 2].filter(() => rnd(5)).map(d => ({ dia: DIA(d), equipamento: e.codigo, prodMin: rnd(400), paradaMin: rnd(40), bloqMin: rnd(200), ociosaMin: rnd(60), limitouMin: rnd(3) ? rnd(200) : 0 }))),
    os: Array.from({ length: 12 }, (_, i) => ({ id: 'OS-' + i, equipamento: eq(), titulo: 'OS fictícia ' + i, tipo: 'corretiva', status: rnd(4) ? 'aberta' : 'concluída', programadaPara: DIA(rnd(6) - 3), criadaEm: DIA(5) + 'T10:00:00Z', apontamentos: [] })),
    ac: Array.from({ length: 10 }, (_, i) => ({ id: 'AC-' + i, titulo: 'Ação fictícia ' + i, status: rnd(4) ? 'a fazer' : 'concluída', responsavel: 'Pessoa', prazo: DIA(-5), atrasada: false, vinculos: [{ tipo: 'equipamento', cod: eq() }] })) };
}
/* conta à parte: nada daqui vem da página */
function oraculo(C, de = DIA(6), ate = HOJE) {
  const pai = Object.fromEntries(C.E.map(e => [e.codigo, e.pai])), dentro = (a, c) => { for (let x = c; x; x = pai[x]) if (x === a) return true; return false; };
  const R = {}; for (const i of C.est) { if (i.dia < de || i.dia > ate) continue; const o = R[i.equipamento] = R[i.equipamento] || { P: 0, D: 0, B: 0, O: 0, L: 0 }; o.P += i.prodMin; o.D += i.paradaMin; o.B += i.bloqMin; o.O += i.ociosaMin; o.L += i.limitouMin; }
  const K = Object.entries(R).map(([c, o]) => { const at = o.P + o.D, tot = at + o.B + o.O; return { c, ...o, tot, itp: at ? o.P / at : null, util: tot ? o.P / tot : null, ativo: tot ? at / tot : null }; }).filter(k => k.tot > 0 && !pai[k.c]);
  const g = K.filter(k => k.ativo >= .5 && k.itp != null).sort((a, b) => a.itp - b.itp || b.D - a.D)[0], l = K.filter(k => k.L > 0).sort((a, b) => b.L - a.L)[0];
  const areas = {};
  for (const a of C.E.filter(e => C.E.some(x => x.pai === e.codigo)).map(e => e.codigo)) {
    const V = C.ev.filter(e => e.dia >= de && e.dia <= ate && !['velocidade', 'qualidade', 'utilizacao'].includes(e.classe) && dentro(a, e.equipamento)), S = {}, M = {};
    for (const e of V) { const k = e.equipamento === a ? a : C.E.find(x => x.pai === a && dentro(x.codigo, e.equipamento)).codigo; S[k] = (S[k] || 0) + e.minutos; M[e.codigo] = (M[e.codigo] || 0) + e.minutos; }
    areas[a] = { min: V.reduce((t, e) => t + e.minutos, 0), n: V.reduce((t, e) => t + e.ocorrencias, 0), S, M, os: C.os.filter(o => o.status === 'aberta' && dentro(a, o.equipamento)).map(o => o.id).sort(), ac: C.ac.filter(x => x.status !== 'concluída' && dentro(a, x.vinculos[0].cod)).length };
  }
  return { g: g ? g.c : null, l: l ? l.c : null, top: K.filter(k => k.util != null).sort((a, b) => b.util - a.util)[0], esp: K.filter(k => k.itp >= .92 && k.itp != null && k.util < .9).map(k => k.c).sort(), R, areas };
}
const poe = (f, C) => f.evaluate(C => { const c = JSON.parse(JSON.stringify(vacCad())); c.equipamentos = C.E; vacDemo.salvar('cad', c);
  Ext.par = { exportsVersion: 1, eventos: C.ev, porEquipamentoMes: [], porComponente: [] }; Ext.parErr = ''; Ext.oee = { ...Ext.oee, estadosEquipamento: { ...Ext.oee.estadosEquipamento, dias: 14, itens: C.est } };
  Ext.ini = { ...Ext.ini, acoes: C.ac }; Store.data.os = C.os; Object.assign(App, { tab: 'saude', viz: 'quadro', sp: '7', fq: 'todas', agr: 'saude', gav: null, area: '', eq: 'EQ10' }); if (App.areaAb) App.areaAb.clear(); render(); }, C);
const semLateral = (p, m) => p.evaluate(() => document.documentElement.scrollWidth - innerWidth).then(d => assert.ok(d <= 1, m + ': rolagem lateral de ' + d + ' px'));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date(HOJE + 'T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/equip');
    const f = await quadro(page, 'Módulo Equipamentos'); await f.waitForSelector('.sq-fq');

    // 1) árvore vazia
    for (let k = 0; k < 10; k++) {
      const C = sorteio(false), O = oraculo(C); await poe(f, C);
      const r = await f.evaluate(() => { const e = estEq(); return { g: e.ge, l: e.le, esp: Object.keys(e.R).filter(c => e.R[c].espera).sort(), n: document.querySelectorAll('.sq-t').length, area: document.querySelectorAll('#fArea,[data-areaab],.sq-af').length, areas: calcExports(Store.data).areas }; });
      assert.deepEqual([r.g, r.l, r.esp, r.n, r.area, r.areas], [O.g, O.l, O.esp, C.E.length, 0, []], 'árvore vazia ' + k);
    }
    await f.evaluate(() => ir('equip')); assert.equal(await f.locator('[data-fsub="area"],#fArea,#eqFalArea').count(), 0, 'sem área: ficha como antes');
    console.log('ok árvore vazia: 10 cenários com os números de antes e nenhum controle novo');

    // 2) 30 cenários com 3 níveis
    let areas = 0;
    for (let k = 0; k < 30; k++) {
      const C = sorteio(true), O = oraculo(C); await poe(f, C);
      const r = await f.evaluate(() => { const e = estEq(), t = {}; document.querySelectorAll('.sq-t[data-area]').forEach(x => { t[x.dataset.area] = { par: x.querySelector('[data-area-par]').innerText, os: x.querySelector('[data-area-os]').innerText, ac: x.querySelector('[data-area-ac]').innerText, itp: x.querySelector('.sq-n dd.g').innerText }; });
        return { top: [...document.querySelectorAll('.sq-resp .sq-c')].find(x => /Mais tempo produzindo/i.test(x.innerText)).innerText, links: [...document.querySelectorAll('.sq-t[data-area] [data-area-par] a')].map(a => decodeURIComponent(decodeURIComponent(a.getAttribute('href')))), g: e.ge, l: e.le, esp: Object.keys(e.R).filter(c => e.R[c].espera).sort(), pecas: [...document.querySelectorAll('.sq-t .code:first-child')].map(x => x.textContent).sort(), t, exp: calcExports(Store.data).areas }; });
      assert.deepEqual([r.g, r.l, r.esp], [O.g, O.l, O.esp], 'respostas só entre os principais, cenário ' + k);
      assert.deepEqual(r.pecas, C.E.filter(e => !e.pai).map(e => e.codigo).sort(), 'o quadro mostra só os principais');
      if (O.top) { assert.ok(r.top.includes(C.E.find(e => e.codigo === O.top.c).nome), 'mais tempo produzindo só entre os principais, cenário ' + k + ': ' + r.top); }
      for (const [a, o] of Object.entries(O.areas)) if (!C.E.find(e => e.codigo === a).pai && o.n) assert.ok(r.links.some(h => h.includes('janela=area:' + a + '|')), 'a peça de área abre o Paradas na área ' + a);
      const O14 = oraculo(C, DIA(13));
      assert.deepEqual(r.exp.map(x => x.pai).sort(), Object.keys(O.areas).sort());
      for (const x of r.exp) { const o = O14.areas[x.pai]; assert.deepEqual([x.paradasMin, x.paradasN, Object.fromEntries(x.porSubsistema.map(q => [q.cod, q.min]))], [o.min, o.n, o.S], 'export ' + x.pai); }
      for (const [a, o] of Object.entries(O.areas)) {
        areas++; const pai = C.E.find(e => e.codigo === a).pai;
        if (!pai) { const t = r.t[a], k0 = O.R[a], at = k0 ? k0.P + k0.D : 0;
          assert.equal(t.par, o.n ? `Paradas da área ${o.n} · ${dur(o.min)} (minutos-máquina)` : 'Sem paradas na área', a);
          assert.match(t.os, new RegExp('^OS da área ' + o.os.length + '\\b')); assert.match(t.ac, new RegExp('^Ações da área ' + o.ac + '\\b'));
          assert.equal(t.itp, at ? (k0.P / at * 100).toFixed(1).replace('.', ',') + '%' : '—', 'ITP da área = o do pai'); }
        const q = await f.evaluate(a => { App.eq = a; App.fsub = 'area'; App.tab = 'equip'; render(); const L = s => Object.fromEntries([...document.querySelectorAll(s + ' tr[data-k]')].map(x => [x.dataset.k, +x.dataset.min]));
          const r = { S: L('[data-area-sub]'), M: L('[data-area-mot]'), os: [...document.querySelectorAll('[data-area-osl] tr[data-os]')].map(x => x.dataset.os).sort(), ac: document.querySelectorAll('[data-area-acl] tr[data-ac]').length, txt: document.querySelector('.ficha').innerText }; App.tab = 'saude'; return r; }, a);
        assert.deepEqual([q.S, q.M, q.os, q.ac], [o.S, o.M, o.os, o.ac], 'seção Área de ' + a + ', cenário ' + k); assert.match(q.txt, /minutos-máquina/);
      }
    }
    assert.ok(areas > 60, 'sorteio com áreas: ' + areas);
    console.log('ok 30 cenários de 3 níveis: ' + areas + ' áreas conferidas (quadro, ficha e export)');

    // 3) ausência e cadastro com defeito
    const C = sorteio(true), O = oraculo(C); await poe(f, C);
    let r = await f.evaluate(() => { const p = Ext.par, i = Ext.ini; Ext.par = null; Ext.ini = null; render(); const t = document.querySelector('.sq-t[data-area="EQ10"]').innerText, x = calcExports(Store.data).areas.find(a => a.pai === 'EQ10'); App.eq = 'EQ10'; App.fsub = 'area'; App.tab = 'equip'; render(); const fi = document.querySelector('.ficha').innerText; Ext.par = p; Ext.ini = i; return { t, x, fi }; });
    assert.match(r.t, /Paradas da área: sem dado/); assert.match(r.t, /Ações da área sem dado/); assert.deepEqual([r.x.paradasMin, r.x.paradasN, r.x.porSubsistema], [null, null, null]); assert.match(r.fi, /Paradas: sem dado/);
    await poe(f, { ...C, E: [{ codigo: 'A', nome: 'A', pai: 'B', ativo: true }, { codigo: 'B', nome: 'B', pai: 'A', ativo: true }, { codigo: 'C', nome: 'C', pai: 'ZZ', ativo: true }] });
    assert.equal(await f.locator('.sq-t').count(), 3, 'ciclo e pai ausente: as três peças na tela'); assert.equal(await f.locator('#fArea').count(), 0);
    console.log('ok ausência = sem dado; ciclo e pai ausente não travam');

    // paradas sem minutos: fora da soma, com aviso
    await poe(f, { ...C, ev: C.ev.concat([{ ...C.ev[0], id: 'SM1', dia: HOJE, equipamento: 'EQ11', classe: 'operacional', minutos: null }, { ...C.ev[0], id: 'SM2', dia: HOJE, equipamento: 'EQ10', classe: 'operacional', minutos: null }]) });
    r = await f.evaluate(() => { App.eq = 'EQ10'; App.fsub = 'area'; App.tab = 'equip'; render(); return document.querySelector('.ficha').innerText; });
    assert.match(r, /2 parada\(s\) sem minutos, fora da soma/); assert.ok(r.includes(dur(O.areas.EQ10.min) + ' (minutos-máquina)'), 'a soma não muda');
    // motivo com o nome do Paradas (catálogo publicado), mesmo fora do cadastro; o cadastro vence
    r = await f.evaluate(C => { const c = JSON.parse(JSON.stringify(vacCad())); c.paradas = [{ codigo: 'FME', nome: 'Nome do cadastro' }]; vacDemo.salvar('cad', c); Ext.par = { ...Ext.par, cadastros: { paradas: [{ codigo: 'FME', nome: 'x' }, { codigo: 'SNS', nome: 'Sensor fictício' }] } }; return [motNome('FME'), motNome('SNS'), motNome('NADA')]; }, C);
    assert.deepEqual(r, ['Nome do cadastro', 'Sensor fictício', '']);
    // 4) uso: abrir a área, filtro, alerta do filho, Linha do tempo, Falhas, OS
    await poe(f, C); const cod = 'EQ10', noA = c => { for (let x = C.E.find(e => e.codigo === c); x; x = C.E.find(e => e.codigo === x.pai)) if (x.codigo === cod) return true; return false; }, dentro = C.E.filter(e => noA(e.codigo)).map(e => e.codigo).sort();
    await f.click('[data-areaab="EQ10"]'); assert.equal(await f.locator('[data-areaab="EQ10"]').getAttribute('aria-expanded'), 'true');
    assert.deepEqual(await f.locator('.sq-af[data-de="EQ10"] > .sq-g > .sq-t > header .code').allInnerTexts(), C.E.filter(e => e.pai === cod).map(e => e.codigo).sort(), 'abre nos filhos diretos');
    await semLateral(page, 'quadro 1366'); const dir = process.env.VAC_PRINTS; if (dir) await page.screenshot({ path: dir + '/teste-quadro.png' });
    await f.click('[data-areaab="EQ10"]'); assert.equal(await f.locator('.sq-af').count(), 0, 'fecha');
    const antes = await f.locator('.sq-resp').innerText();
    await f.selectOption('#fArea', cod); assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('.sq-t')].map(x => x.querySelector('.code').textContent).filter((c, i, L) => L.indexOf(c) === i).length > 1), true);
    assert.equal(await f.locator('.sq-resp').innerText(), antes, 'as respostas continuam as da linha inteira');
    assert.equal(+await f.locator('[data-fq="todas"] b').innerText(), dentro.length, 'contagem da área');
    const nCrit = +await f.locator('[data-fq="crit"] b').innerText(); await f.click('[data-fq="crit"]'); assert.equal(await f.locator('.sq-t').count(), nCrit, 'filtro de saúde mostra pai e filhos lado a lado'); await f.click('[data-fq="todas"]');
    r = await f.evaluate(() => { Ext.oee.estadosEquipamento.trechos = vacCad().equipamentos.map(e => ({ dia: '2026-11-10', equipamento: e.codigo, estado: 'prod', ini: '2026-11-10T07:00', fim: '2026-11-10T08:00', min: 60 })); Ext.oee.estadosEquipamento.turnos = []; App.viz = 'tempo'; render(); const L = () => [...document.querySelectorAll('.tl-l .code')].map(x => x.textContent).sort(); const a = L(); App.area = ''; render(); const b = L(); App.viz = 'quadro'; App.area = 'EQ10'; render(); return { a, b }; });
    assert.deepEqual(r.a, dentro, 'Linha do tempo só com a área'); assert.equal(r.b.length, C.E.length, 'sem filtro, todas');
    await f.evaluate(() => { App.eq = 'EQ10'; App.fsub = 'falhas'; ir('equip'); });
    assert.deepEqual((await f.locator('.lista [data-eq] .code').allInnerTexts()).sort(), dentro, 'lista de equipamentos só com a área');
    assert.equal(await f.locator('#eqFalArea').isChecked(), true, 'com o filtro na área, Falhas soma os subsistemas');
    const tot = async () => +(await f.locator('.ficha .t').first().locator('tr').nth(1).locator('td').nth(2).innerText()).replace(/\./g, '');
    assert.equal(await tot(), O.areas[cod].min); await f.click('#eqFalArea'); assert.equal(await tot(), O.areas[cod].S[cod] || 0, 'só a máquina');
    await f.click('[data-fsub="area"]'); await semLateral(page, 'ficha 1366');
    await page.emulateMedia({ media: 'print' }); assert.ok(await f.locator('[data-area-sub]').isVisible(), 'a seção Área sai na impressão'); await page.emulateMedia({ media: 'screen' });
    await f.locator('[data-eqos="area:EQ10"]').first().click(); assert.equal(await f.locator('#fEq').inputValue(), 'area:EQ10');
    assert.deepEqual((await f.locator('tr[data-os]').evaluateAll(L => L.map(x => x.dataset.os))).sort(), O.areas[cod].os, 'OS da área');
    // etiqueta de alerta com nome e código
    await poe(f, { ...C, os: [{ ...C.os[0], id: 'OS-AT', equipamento: 'EQ11', status: 'aberta', programadaPara: DIA(3) }] }); assert.match(await f.locator('.sq-t[data-area="EQ10"] .sq-ch [data-eqgav="EQ11"]').innerText(), /Sub EQ11.*EQ11/s);
    // OS de área que deixou de existir: seletor e lista dizem a mesma coisa
    r = await f.evaluate(() => { const c = JSON.parse(JSON.stringify(vacCad())); c.equipamentos = c.equipamentos.map(e => ({ ...e, pai: undefined })); vacDemo.salvar('cad', c); App.f.eq = 'area:EQ10'; App.f.st = ''; ir('os'); return [document.querySelector('#fEq').value, document.querySelectorAll('tr[data-os]').length, Store.data.os.length]; });
    assert.equal(r[0], ''); assert.equal(r[1], r[2], 'sem a área, a lista é a de todos');
    await poe(f, C);
    // A4 retrato (794 px e janela estreita): a tabela de OS cabe na ficha e na aba geral, com a data e o tipo inteiros
    for (const width of [794, 600]) {
      await page.setViewportSize({ width, height: 1000 }); await page.emulateMedia({ media: 'print' });
      for (const sub of ['area', 'os', 'geral']) {
        r = await f.evaluate(s => { App.eq = 'EQ10'; Store.data.os.forEach(o => { o.equipamento = 'EQ10'; o.status = 'programada'; o.tipo = 'corretiva'; o.responsavel = 'Pessoa Fictícia Comprida'; o.sapNota = '10045678'; o.titulo = 'Trocar o rolamento do acionamento'; });
          if (s === 'geral') { App.f.eq = ''; App.f.st = ''; ir('os'); } else { App.fsub = s; ir('equip'); }
          const t = document.querySelector('tr[data-os]').closest('table'), w = t.closest('.tw'), n = t.querySelectorAll('th').length;
          const quebra = n === 8 ? [...t.querySelectorAll('tr[data-os] td:is(:first-child,:nth-child(4),:nth-child(6),:nth-child(8))')].filter(c => getComputedStyle(c).whiteSpace !== 'nowrap' || c.scrollWidth > c.clientWidth + 1).length : 0;
          return { sobra: t.offsetWidth - w.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, larg: t.offsetWidth, cabe: w.clientWidth, n, quebra, nota: n !== 8 || t.querySelector('tr[data-os] td:last-child').textContent }; }, sub);
        assert.ok((sub === 'os' || r.n === 8) && r.sobra <= 1 && r.doc <= 1 && !r.quebra && (r.nota === true || r.nota === '10045678'), 'OS em A4 retrato ' + width + ', ' + sub + ': ' + JSON.stringify(r)); }
    }
    await page.emulateMedia({ media: 'screen' }); await poe(f, C);
    await page.setViewportSize({ width: 800, height: 1280 }); await f.evaluate(() => { App.eq = 'EQ10'; App.fsub = 'area'; ir('equip'); }); await page.waitForTimeout(300); await semLateral(page, 'ficha tablet');
    await f.evaluate(() => { App.areaAb.add('EQ10'); ir('saude'); }); await page.waitForTimeout(300); await semLateral(page, 'quadro tablet');
    assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
    console.log('equip-area: ok');
  } catch (e) { console.error('FALHA equip-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
