// Plataforma 3.2.61 (Linha 360° 3.6.0) · CIL: (1) impressão do Plano do dia escolhida no topo: "Tudo no mesmo papel" ou "Um papel por pessoa (N)";
// (2) baixar a lista completa dos 91 itens do catálogo em CSV e enviar de volta atualizações e itens novos, com prévia antes de gravar.
// Demonstração, dados fictícios (nada é gravado em pasta). Prova:
//  1. o CSV baixado tem os 91 itens, BOM e as colunas do catálogo; tempo/níveis iguais ao catálogo;
//  2. arquivo sem mudança: 0 alterados, 0 novos, 91 sem mudança (nada grava);
//  3. arquivo editado: tempo e Ativo mudam o item da semente (de → para no histórico); texto da semente é ignorado e avisado; linha sem código cria
//     item novo (código <CAT>-101); atividade repetida, categoria inexistente e tempo inválido viram erro e ficam de fora; só "Aplicar" grava;
//  4. reenviar o mesmo arquivo depois de aplicar não duplica (o novo vira "já existe");
//  5. perfil sem "configurar" só baixa (sem botão de enviar);
//  6. impressão do plano: "Um papel por pessoa (3)" gera 3 papéis (Checklist k de 3), "Tudo no mesmo papel" gera uma folha sem divisão; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cilcsv-'));
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilCatBaixar');

    // 1) baixar
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilCatBaixar')]);
    const bruto = fs.readFileSync(await dl.path(), 'utf8'); assert.ok(bruto.startsWith('﻿'), 'CSV com BOM (Excel)');
    const L = await f.evaluate(t => cilCsvLer(t), bruto), cab = L[0];
    assert.equal(L.length - 1, 91, 'os 91 itens atuais');
    for (const c of ['Código', 'Categoria (código)', 'O que fazer', 'Tempo (min)', 'Nível mínimo', 'Ativo', 'Equipamento', 'Frequência (dias)', 'Pessoas', 'Bloqueio (separar por |)']) assert.ok(cab.includes(c), 'coluna ' + c);
    const somaCsv = L.slice(1).reduce((s, l) => s + (+l[cab.indexOf('Tempo (min)')] || 0), 0);
    assert.equal(somaCsv, await f.evaluate(() => cilItens(null, true).reduce((s, i) => s + (+i.min || 0), 0)), 'soma dos tempos = catálogo');
    console.log('ok baixar: 91 itens, BOM, colunas do catálogo, soma de tempo igual');

    // 2) arquivo sem mudança
    const arq0 = path.join(tmp, 'igual.csv'); fs.writeFileSync(arq0, bruto);
    await f.setInputFiles('#cilCatSubir', arq0); await f.waitForSelector('#cilPrev');
    assert.deepEqual(await f.evaluate(() => App.cil.prev.res), { alterado: 0, novo: 0, igual: 91, erro: 0 });
    assert.equal(await f.locator('#cilPrevAplicar').count(), 0, 'nada para aplicar'); await f.click('#cilPrevCanc'); await f.waitForFunction(() => !document.querySelector('#cilPrev'));
    console.log('ok arquivo sem mudança: 91 sem mudança, nada para aplicar');

    // 3) arquivo editado
    const col = k => cab.indexOf(k), rows = L.slice(1).map(l => l.slice());
    const r1 = rows[0], r2 = rows[1], r3 = rows[2], antes = await f.evaluate(([a, b]) => ({ a: cilItens(null, true).find(i => i.id === a).min, b: cilItens(null, true).find(i => i.id === b).ativo !== false }), [r1[0], r2[0]]);
    r1[col('Tempo (min)')] = String(antes.a + 5); r2[col('Ativo')] = 'não'; r3[col('O que fazer')] = 'Texto trocado na semente (deve ser ignorado)';
    const nova = (cat, o, extra) => { const x = new Array(cab.length).fill(''); x[col('Categoria (código)')] = cat; x[col('O que fazer')] = o; x[col('Tempo (min)')] = '9'; x[col('Nível mínimo')] = '2'; x[col('Equipamento')] = 'KALLFASS'; x[col('Pessoas')] = '2'; return Object.assign(x, extra || {}) };
    const novos = [nova('LIM', 'Limpar a calha nova da KALLFASS (veio do arquivo)'), nova('XXX', 'Categoria inexistente'), nova('INS', 'Tempo ruim', { [col('Tempo (min)')]: 'abc' }), nova('LIM', 'Limpar a calha nova da KALLFASS (veio do arquivo)')];
    const dup = nova(rows[3][col('Categoria (código)')], rows[3][col('O que fazer')]);
    const arq1 = path.join(tmp, 'editado.csv'); const cel = v => /[;"\n\r]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : String(v);
    fs.writeFileSync(arq1, '\ufeff' + [cab, ...rows, ...novos, dup].map(r => r.map(cel).join(';')).join('\r\n'));
    const hist0 = await f.evaluate(() => (cilBloco(Store.data).historico || []).length);
    await f.setInputFiles('#cilCatSubir', arq1); await f.waitForSelector('#cilPrev');
    const pv = await f.evaluate(() => ({ res: App.cil.prev.res, tipos: App.cil.prev.L.filter(l => l.tipo !== 'igual' || l.ign.length).map(l => [l.tipo, l.id, l.erros.join('|'), l.ign.join(',')]), hist: (cilBloco(Store.data).historico || []).length }));
    assert.deepEqual(pv.res, { alterado: 2, novo: 1, igual: 89, erro: 4 }, JSON.stringify(pv));
    assert.equal(pv.hist, hist0, 'a prévia não grava');
    assert.ok(pv.tipos.some(t => t[0] === 'igual' && t[1] === r3[0] && t[3] === 'o'), 'texto da semente aparece como ignorado: ' + JSON.stringify(pv.tipos));
    assert.ok(pv.tipos.filter(t => t[0] === 'erro').some(t => /categoria/.test(t[2])) && pv.tipos.filter(t => t[0] === 'erro').some(t => /número inválido/.test(t[2])) && pv.tipos.filter(t => t[0] === 'erro').some(t => /já existe|repetido/.test(t[2])), 'erros explicados: ' + JSON.stringify(pv.tipos));
    await f.click('#cilPrevAplicar'); await f.waitForFunction(() => !document.querySelector('#cilPrev'));
    const dep = await f.evaluate(([a, b, c]) => { const I = cilItens(null, true), n = I.find(i => i.o && i.o.startsWith('Limpar a calha nova da KALLFASS')); return { a: I.find(i => i.id === a).min, b: I.find(i => i.id === b).ativo, c: I.find(i => i.id === c).o, n: n && [n.id, n.cat, n.min, n.nivel, n.equip, n.pessoas, n.criado], total: I.length, hist: cilBloco(Store.data).historico.slice(-4).map(h => [h.tipo, h.alvo]) }; }, [r1[0], r2[0], r3[0]]);
    assert.equal(dep.a, antes.a + 5); assert.equal(dep.b, false); assert.notEqual(dep.c, 'Texto trocado na semente (deve ser ignorado)', 'texto da semente não muda');
    assert.deepEqual(dep.n, ['LIM-101', 'LIM', 9, 2, 'KALLFASS', 2, true]); assert.equal(dep.total, 92);
    assert.ok(dep.hist.some(h => h[0] === 'novo') && dep.hist.filter(h => h[0] === 'item').length >= 2, 'histórico de → para: ' + JSON.stringify(dep.hist));
    console.log('ok arquivo editado: tempo e Ativo mudam, texto da semente ignorado, item novo LIM-101, 4 erros ficam de fora, histórico gravado');

    // 4) reenviar não duplica
    await f.setInputFiles('#cilCatSubir', arq1); await f.waitForSelector('#cilPrev');
    const re = await f.evaluate(() => App.cil.prev.res); assert.equal(re.novo, 0, 'reenviar não cria de novo'); assert.equal(re.alterado, 0); await f.click('#cilPrevCanc');
    console.log('ok reenviar o mesmo arquivo: 0 novos, 0 alterados');

    // 5) sem permissão de configurar
    const sem = await f.evaluate(() => { const orig = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar';
      try { render(); const M = VAC_PODE_MAPA.linha; return { baixa: !!document.querySelector('#cilCatBaixar'), sobe: !!document.querySelector('#cilCatSubir'), mapa: ['#cilCatSubirL', '#cilPrevAplicar'].every(x => M.configurar.includes(x)), grava: cilCatalogoAplicar({ L: [{ tipo: 'novo', x: { cat: 'LIM', o: 'Sem permissão', min: 1, nivel: 1, gmp: false } }] }) };
      } finally { window.vacPodeAqui = orig; render(); } });
    assert.deepEqual(sem, { baixa: true, sobe: false, mapa: true, grava: false }); console.log('ok sem "configurar": só baixa');

    // 6) impressão do plano
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlImpModo');
    await f.evaluate(() => { window.__imp = []; window.imprimirFolhas = (h, n) => { window.__imp.push([h, n]) } });
    assert.equal(await f.locator('#cilPlImpModo').inputValue(), 'junto');
    await f.click('#cilPlImp'); await f.selectOption('#cilPlImpModo', 'pessoas'); await f.waitForFunction(() => App.cil.plano.impModo === 'pessoas'); await f.waitForSelector('#cilPlImp');
    await f.click('#cilPlImp');
    const im = await f.evaluate(() => window.__imp.map(([h, n]) => ({ n, por: [1, 2, 3].map(k => h.includes(`<b>${k} de 3</b>`)), pg: (h.match(/class="fm-pg/g) || []).length })));
    assert.ok(!im[0].por.some(Boolean) && im[0].n.endsWith(String(await f.evaluate(() => App.cil.plano.data))), 'tudo no mesmo papel: sem divisão ' + JSON.stringify(im[0]));
    assert.ok(im[1].por.every(Boolean) && /um papel por pessoa/.test(im[1].n) && im[1].pg >= 3, 'um papel por pessoa: ' + JSON.stringify(im[1]));
    assert.match(await f.locator('#cilPlImpModo option[value=pessoas]').textContent(), /\(3\)/);
    console.log('ok impressão: tudo no mesmo papel = 1 folha sem divisão; um papel por pessoa = Checklist 1, 2 e 3 de 3');

    assert.deepEqual(erros, []); console.log('ok catálogo CSV e impressão: sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
