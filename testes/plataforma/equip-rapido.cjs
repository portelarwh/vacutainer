// Plataforma 3.2.103 · Atendimento ⚡ rápido do app Manutenção chega à plataforma SEM OS (pedido do responsável, 17/12/2026). Dados fictícios.
//  1. Importações › 07: o atendimento rápido (a: 'manutencao', porte: 'rapido') entra na caixa como os demais; receber de novo não duplica;
//  2. Equipamentos: a caixa tem a seção "Atendimentos rápidos"; Gravar guarda em `rapidos` (bloco aditivo; schemaVersion não muda), NÃO cria OS e NÃO
//     entra na tabela "Criar OS"; regravar o mesmo id troca o registro; equipamento fora do cadastro espera validação; duração mínima 1 min;
//  3. aba Rotinas do dia: cartão "Atendimentos rápidos" (quantidade, minutos, por equipamento e por técnico), filtros de período e técnico; vazio avisa.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], hoje = new Date('2026-12-07T15:00:00-03:00');
    const rap = (id, o) => ({ a: 'manutencao', v: 1, id, apId: id, porte: 'rapido', eq: 'EQ01', eqn: 'Tullip A', mf: '', mfn: '', parou: false, tipo: 'corretiva', cond: 'equip', ini: '2026-12-07T08:00', fim: '2026-12-07T08:05', dur: 5,
      sint: '', causa: '', acao: 'Reset / rearme', pecas: [], pecasT: [], pontos: [], comPend: false, motivoPend: '', sit: 'concluida', tec: 'Técnico Fictício', tecId: '', obs: '', osId: '', fotos: [], cr: 7, cadRev: 5, ...o });
    const R1 = rap('r1'), R2 = rap('r2', { eq: 'EQ02', eqn: 'Outra máquina', ini: '2026-12-06T10:00', fim: '2026-12-06T10:15', dur: 15, tec: 'Outro Técnico', acao: 'Ajuste' });
    const R3 = rap('r3', { eq: '', eqn: 'Máquina nova', eqNovo: { nome: 'Máquina nova', onde: 'Corredor' } });
    const pacote = { a: 'linha-plataforma', v: 1, id: 'p1', geradoEm: '2026-12-07T18:00:00Z', origem: { n: 'Técnico Fictício' }, linha: 'Linha Fictícia', mt: [], mm: [R1, R2, R3], rt: [], alteracoes: [] };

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
    await adm.waitForSelector('#icOk'); assert.match(await adm.locator('#icOk').innerText(), /3 atendimento\(s\)[\s\S]*3 novo\(s\)/);
    assert.match(await adm.locator('#icTab').innerText(), /rápido/i, 'a caixa mostra que é atendimento rápido');
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote)) });
    await adm.waitForFunction(() => /3 já estava/.test((document.getElementById('icOk') || {}).innerText || '')); assert.equal(await adm.locator('#icTab tr[data-k]').count(), 3, 'receber de novo não duplica');
    console.log('ok Importações 07: o atendimento rápido entra na caixa (mostrado como rápido), sem duplicar');

    // 2) Equipamentos grava
    await adm.click('[data-impir="cel-equip"]');
    const eq = await require('./quadro-pronto.cjs')(page, 'Módulo Equipamentos');
    await eq.waitForSelector('#cxRap', { timeout: 30000 });
    assert.equal(await eq.locator('#cxTab tr[data-k]').count(), 0, 'rápido não aparece na tabela "Criar OS"');
    const nOS = await eq.evaluate(() => Store.data.os.length);
    assert.equal(await eq.evaluate(() => 'rapidos' in Store.data), false, 'base sem a chave até gravar o primeiro rápido');
    assert.equal(await eq.locator('#cxRap [data-rpg="manutencao:r3"]').isDisabled(), true, 'equipamento fora do cadastro espera validação do ADM');
    await eq.click('#cxRap [data-rpg="manutencao:r1"]'); await eq.waitForFunction(() => Store.data.rapidos && Store.data.rapidos.length === 1);
    assert.equal(await eq.locator('#cxRap [data-rpg="manutencao:r1"]').isDisabled(), true, 'gravado: o botão fecha');
    await eq.click('#rpTodos'); await eq.waitForFunction(() => Store.data.rapidos.length === 2);
    const b = await eq.evaluate(() => ({ sv: Store.data.schemaVersion, os: Store.data.os.length, r: Store.data.rapidos.map(x => [x.id, x.eq, x.min, x.tec, x.acao, !!x.gravadaEm]).sort(), cx: vacCelCaixa.lista('mm').map(i => [i.k, i.st]).sort() }));
    assert.equal(b.sv, 2, 'schemaVersion não muda (bloco aditivo)'); assert.equal(b.os, nOS, 'o rápido não cria OS');
    assert.deepEqual(b.r, [['r1', 'EQ01', 5, 'Técnico Fictício', 'Reset / rearme', true], ['r2', 'EQ02', 15, 'Outro Técnico', 'Ajuste', true]]);
    assert.deepEqual(b.cx, [['manutencao:r1', 'gravado'], ['manutencao:r2', 'gravado'], ['manutencao:r3', 'pendente']]);
    // regravar o mesmo id troca o registro (o técnico corrigiu a duração e reenviou)
    await page.clock.setFixedTime(new Date('2026-12-07T18:31:00.000Z')); await eq.evaluate(P => EqImp.gravarRapido(P), { ...R1, dur: 8, fim: '2026-12-07T08:08', editadoEm: '2026-12-07T18:30:00.000Z' });
    assert.deepEqual(await eq.evaluate(() => Store.data.rapidos.filter(x => x.id === 'r1').map(x => [x.min, x.fim])), [[8, '2026-12-07T08:08']], 'mesmo id: troca, não duplica');
    const erro = P => eq.evaluate(P => { try { EqImp.gravarRapido(P); return 'gravou'; } catch (e) { return e.message; } }, P);
    assert.match(await erro({ ...R1, id: 'x1', dur: 0, fim: '2026-12-07T08:00' }), /duração/i, 'mínimo 1 minuto');
    assert.match(await erro({ ...R1, id: 'x2', tec: '  ' }), /técnico/i);
    assert.match(await erro({ ...R1, id: 'x3', porte: '' }), /não é um atendimento rápido/i);
    assert.match(await eq.evaluate(P => { try { EqImp.plano(P); return 'planejou'; } catch (e) { return e.message; } }, R1), /não vira OS/i, 'a rota da OS recusa o rápido');
    assert.equal(await eq.evaluate(() => Store.data.os.length), nOS, 'nada disso criou OS');
    console.log('ok Equipamentos: a caixa grava o rápido (um ou todos) em `rapidos`, sem OS e sem mudar a versão da base; regravar troca; exige técnico e ≥ 1 min');

    // 3) aba Rotinas do dia
    await eq.locator('.mod-bg [data-x]').first().click(); await eq.evaluate(() => ir('rot'));
    await eq.waitForSelector('#rpCard'); const txt = await eq.locator('#rpCard').innerText();
    assert.match(txt, /Atendimentos rápidos/); assert.match(txt, /Visitas\s*2\b/); assert.match(txt, /23 min/, '8 + 15 min');
    assert.match(await eq.locator('#rpEq tr', { hasText: 'EQ01' }).innerText(), /1[\s\S]*8 min/); assert.match(await eq.locator('#rpEq tr', { hasText: 'EQ02' }).innerText(), /15 min/);
    await eq.fill('#rtDe', '2026-12-07'); await eq.dispatchEvent('#rtDe', 'change'); await eq.waitForFunction(() => /8 min/.test(document.getElementById('rpCard').innerText) && !/23 min/.test(document.getElementById('rpCard').innerText));
    await eq.fill('#rtDe', '2026-12-01'); await eq.fill('#rtAte', '2026-12-02'); await eq.dispatchEvent('#rtAte', 'change');
    await eq.waitForSelector('#rpVazio'); assert.match(await eq.locator('#rpVazio').innerText(), /Nenhum atendimento rápido/, 'sem rápido no período: mensagem, não zero');
    console.log('ok aba Rotinas do dia: cartão de atendimentos rápidos (visitas e minutos por equipamento), filtro de período; período vazio avisa');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
