// Plataforma 3.2.66 · ROT-01, Rotina do dia do app Manutenção chega à plataforma (pedido do responsável, 11/12/2026). Dados fictícios.
//  1. Importações › 07: o pacote 'linha-plataforma' com `rt` (e a rotina sozinha) entra na caixa como tipo 'rt'; receber de novo não duplica;
//     o cartão "Rotinas do dia" mostra as pendentes;
//  2. Equipamentos: a caixa grava cada rotina (ou todas) em `rotinas`, bloco aditivo da base (schemaVersion não muda); NÃO cria OS; regravar
//     o mesmo id troca o registro (sem duplicar);
//  3. aba Rotinas do dia: soma por tipo, equipamento, dia e técnico só das linhas da rotina; filtro de técnico; ausência não vira zero.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], hoje = new Date('2026-12-07T15:00:00-03:00');
    const rotA = { a: 'rotina', v: 1, id: 'rA', d: '2026-12-07', tec: 'Técnico Fictício', tecId: '', fechada: true, cr: 7, cadRev: 5, tot: 135,
      l: [{ id: 'l1', eq: 'EQ01', eqn: 'Tullip A', tipo: 'corretiva', min: 60, atId: 'a1' }, { id: 'l2', eq: 'EQ01', eqn: 'Tullip A', tipo: 'preventiva', min: 30, atId: '' }, { id: 'l3', eq: '', eqn: 'Geral', tipo: 'outros', min: 45, atId: '' }] };
    const rotB = { a: 'rotina', v: 1, id: 'rB', d: '2026-12-06', tec: 'Outro Técnico', tecId: '', fechada: false, cr: 7, cadRev: 5, tot: 60,
      l: [{ id: 'l1', eq: 'EQ01', eqn: 'Tullip A', tipo: 'emergencia', min: 20, atId: '' }, { id: 'l2', eq: 'EQ02', eqn: 'Outra máquina', tipo: 'melhoria', min: 40, atId: '' }] };
    const pacote = { a: 'linha-plataforma', v: 1, id: 'p1', geradoEm: '2026-12-07T18:00:00Z', origem: { n: 'Técnico Fictício' }, linha: 'Linha Fictícia', mt: [], mm: [], rt: [rotA, rotB], alteracoes: [] };

    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(hoje); await page.goto(base + '?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));

    // 1) caixa
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote)) });
    await adm.waitForSelector('#icOk'); assert.match(await adm.locator('#icOk').innerText(), /0 turno\(s\) e 0 atendimento\(s\), 2 rotina\(s\) · 2 novo\(s\)/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2); assert.match(await adm.locator('#icTab').innerText(), /Manutenção · rotina[\s\S]*2 ação\(ões\) · 1h00[\s\S]*Outro Técnico/);
    assert.match(await adm.locator('#icRotinas').innerText(), /2 rotina\(s\) pendente\(s\)/); assert.match(await adm.locator('[data-impir="cel-rotina"]').innerText(), /Gravar rotinas \(2\)/);
    assert.match(await adm.locator('[data-impir="cel-equip"]').innerText(), /Gravar em Equipamentos \(0\)/, 'atendimentos e rotinas são contados à parte');
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote)) });
    await adm.waitForFunction(() => /2 já estava/.test((document.getElementById('icOk') || {}).innerText || '')); assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2, 'receber de novo não duplica');
    const so = await adm.evaluate(rot => { const r = vacCelCaixa.receber(rot); return [r.rt, r.mm, r.novos, vacCelCaixa.lista('rt').length]; }, { ...rotA, id: 'rC' });
    assert.deepEqual(so, [1, 0, 1, 3], 'a rotina sozinha (a: rotina) também entra'); await adm.evaluate(() => vacCelCaixa.remover('rotina:rC'));
    const ruim = await adm.evaluate(() => { try { vacCelCaixa.receber({ a: 'rotina', id: 'x' }); return 'aceitou'; } catch (e) { return e.message; } });
    assert.match(ruim, /não é do app Linha/, 'rotina sem linhas é recusada');
    console.log('ok Importações 07: a rotina entra na caixa (no pacote ou sozinha), sem duplicar, contada à parte dos atendimentos');

    // 2) Equipamentos grava
    await adm.click('[data-impir="cel-rotina"]');
    const eq = await require('./quadro-pronto.cjs')(page, 'Módulo Equipamentos');
    await eq.waitForSelector('#cxRot', { timeout: 30000 });
    const nOS = await eq.evaluate(() => Store.data.os.length);
    assert.equal(await eq.evaluate(() => 'rotinas' in Store.data), false, 'base sem a chave até gravar a primeira rotina');
    await eq.click('#cxRot [data-rtg="rotina:rA"]'); await eq.waitForFunction(() => Store.data.rotinas.length === 1);
    assert.equal(await eq.locator('#cxRot [data-rtg="rotina:rA"]').isDisabled(), true, 'gravada: o botão fecha');
    await eq.click('#rtTodos'); await eq.waitForFunction(() => Store.data.rotinas.length === 2);
    const b = await eq.evaluate(() => ({ sv: Store.data.schemaVersion, os: Store.data.os.length, r: Store.data.rotinas.map(x => [x.id, x.d, x.tot, x.l.length, !!x.gravadaEm]).sort(), cx: vacCelCaixa.lista('rt').map(i => i.st) }));
    assert.equal(b.sv, 2, 'schemaVersion não muda (bloco aditivo)'); assert.equal(b.os, nOS, 'a rotina não cria OS');
    assert.deepEqual(b.r, [['rA', '2026-12-07', 135, 3, true], ['rB', '2026-12-06', 60, 2, true]]); assert.deepEqual(b.cx, ['gravado', 'gravado']);
    // regravar o mesmo id troca o registro (o técnico corrigiu o tempo e reenviou)
    await page.clock.setFixedTime(new Date('2026-12-07T18:31:00.000Z')); await adm.evaluate(rot => vacCelCaixa.receber({ ...rot, editadoEm: '2026-12-07T18:30:00.000Z', l: rot.l.map(x => x.id === 'l1' ? { ...x, min: 75 } : x), tot: 150 }), rotA);
    /* o quadro da Administração, escondido, recebe o aviso do que a outra página gravou logo depois */
    await adm.waitForFunction(() => vacCelCaixa.item('rotina:rB').st === 'gravado', null, { timeout: 10000 }); assert.equal(await adm.evaluate(() => vacCelCaixa.pendentes('rt').length), 1, 'rotina corrigida volta a pendente');
    /* o aviso entre as páginas leva um instante: sem esperar, o teste gravava a versão que a página Equipamentos ainda tinha (falhava 1 em 5 com a máquina cheia) */
    await eq.waitForFunction(() => vacCelCaixa.item('rotina:rA').p.tot === 150, null, { timeout: 10000 }); await eq.evaluate(() => { const i = vacCelCaixa.item('rotina:rA'); EqImp.gravarRotina(i.p); vacCelCaixa.gravado(i.k, 1, null, i.p.id, i.p); });
    assert.deepEqual(await eq.evaluate(() => Store.data.rotinas.filter(x => x.id === 'rA').map(x => [x.tot, x.l[0].min])), [[150, 75]], 'mesmo id: troca, não duplica');
    assert.match(await eq.evaluate(() => { try { EqImp.gravarRotina({a:'rotina',id:'sem-tecnico',d:'2026-12-07',tec:'  ',l:[{min:20}]});return 'gravou'; } catch(e){return e.message} }),/Informe o técnico/);
    assert.match(await eq.evaluate(() => { try { EqImp.gravarRotina({ a: 'rotina', id: 'z', d: '2026-12-07', tec: 'Técnico Fictício', l: [{ id: '1', eq: 'EQ01', tipo: 'corretiva', min: 0 }] }); return 'gravou'; } catch (e) { return e.message; } }), /nenhuma ação com tempo/);
    console.log('ok Equipamentos: a caixa grava a rotina (uma ou todas) em `rotinas`, sem criar OS e sem mudar a versão da base; regravar troca');

    // 3) aba Rotinas do dia
    await eq.locator('.mod-bg [data-x]').first().click(); await eq.evaluate(() => ir('rot'));
    await eq.waitForSelector('#rtDia'); assert.equal(await eq.locator('#rtDia tr').count(), 3, 'cabeçalho + 2 dias');
    const txt = await eq.locator('#main').innerText(); assert.match(txt, /Tempo registrado\s*3h30/, 'soma 150 + 60 min');
    const eq1 = await eq.locator('#rtEq tr', { hasText: 'EQ01' }).innerText(); assert.match(eq1, /2h05/, 'EQ01: 75 + 30 + 20 = 125 min');
    assert.match(await eq.locator('#rtDia tr', { hasText: 'Outro Técnico' }).innerText(), /dia aberto/);
    await eq.selectOption('#rtTec', { label: 'Outro Técnico' }); await eq.waitForFunction(() => document.querySelectorAll('#rtDia tr').length === 2);
    assert.match(await eq.locator('#main').innerText(), /Tempo registrado\s*1h00/);
    await eq.fill('#rtDe', '2026-12-01'); await eq.fill('#rtAte', '2026-12-02'); await eq.dispatchEvent('#rtAte', 'change');
    await eq.waitForSelector('#rtVazia'); assert.match(await eq.locator('#rtVazia').innerText(), /Nenhuma rotina gravada/, 'sem rotina no período: mensagem, não zero');
    console.log('ok aba Rotinas do dia: totais por tipo, equipamento e dia/técnico; filtro de técnico e de período; período vazio avisa');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
