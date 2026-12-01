// Plataforma 3.1.4 · PAR-DUP (pedido do responsável, 01/12/2026): Administração › Códigos de parada ganha "Duplicar". Ele abre a ficha de um código
// novo com os dados do código de origem; a pessoa preenche a diferença e salva. Salvar sem alterar nada acusa erro (código e nº repetidos) e não
// grava. Prova: o botão aparece na ficha de um código gravado; a cópia traz os campos, as máquinas e o guia, sem inativação/substituição; sem
// alterar, "Criar" recusa com "já existe" e "já é de outro código"; trocando código e nº, cria o novo com os mesmos dados e o original fica como
// estava; tudo na auditoria. Demonstração, cadastro fictício.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept().catch(() => {}));
    await page.clock.setFixedTime(new Date('2026-12-01T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof Ficha === 'object', null, { timeout: 60000 });
    await f.evaluate(() => { location.hash = '#cadastros/paradas'; }); await f.waitForSelector('#cadNovo');
    const campo = (p, v) => f.fill(`#fBox [data-p="${p}"]`, v).then(() => f.dispatchEvent(`#fBox [data-p="${p}"]`, 'change'));
    // preparo: o código de origem com nº, máquinas e guia (dados fictícios)
    await f.evaluate(() => Ficha.abrir('paradas', 'FME')); await f.waitForSelector('#fBox #fSalvar');
    await f.evaluate(() => { Ficha.W.numero = '801'; Ficha.W.guia = { quando: 'Quebra mecânica (fictício)' }; Ficha.W.equipamentos = (parMaquinas()[0] ? [parMaquinas()[0].codigo] : null); Ficha.dirty = true; });
    await f.click('#fSalvar'); await f.waitForFunction(() => (Cad.D.paradas.find(x => x.codigo === 'FME') || {}).numero === '801', null, { timeout: 15000 });
    const orig = await f.evaluate(() => JSON.parse(JSON.stringify(Cad.D.paradas.find(x => x.codigo === 'FME'))));
    const n0 = await f.evaluate(() => Cad.D.paradas.length);
    // 1) o botão Duplicar na ficha de um código gravado; a cópia abre como código novo com os dados da origem
    await f.evaluate(() => Ficha.abrir('paradas', 'FME')); await f.waitForSelector('#fBox #fDup');
    await f.click('#fDup'); await f.waitForFunction(() => Ficha.novo === true, null, { timeout: 10000 });
    const c = await f.evaluate(() => ({ W: JSON.parse(JSON.stringify(Ficha.W)), titulo: document.querySelector('#fBox h2').textContent, nota: document.querySelector('#fBox').innerText.replace(/\s+/g, ' ') }));
    assert.match(c.titulo, /Novo código de parada/, 'abre como código novo');
    assert.match(c.nota, /Cópia de FME/, 'avisa de qual código é a cópia');
    for (const k of ['codigo', 'numero', 'nome', 'categoria', 'subcategoria', 'cor', 'planejada', 'descontaPlanejado', 'afetaD', 'afetaP', 'afetaQ', 'pareto'])
      assert.deepEqual(c.W[k], orig[k], 'a cópia traz ' + k);
    assert.deepEqual(c.W.guia, orig.guia, 'a cópia traz o guia'); assert.deepEqual(c.W.equipamentos, orig.equipamentos, 'a cópia traz as máquinas');
    assert.ok(c.W.ativo !== false && !c.W.substitui && !c.W.substituidoPor && !c.W.inativadoEm, 'a cópia nasce ativa, sem substituição nem inativação');
    console.log('ok Duplicar abre um código novo com os dados de FME (campos, máquinas e guia)');
    // 2) sem alterar nada, "Criar" acusa erro e não grava
    await f.click('#fSalvar'); await f.waitForFunction(() => /já existe/.test(document.querySelector('#fErr')?.innerText || ''), null, { timeout: 10000 });
    const err = await f.evaluate(() => document.querySelector('#fErr').innerText);
    assert.match(err, /o código FME já existe/, 'código repetido'); assert.match(err, /o nº 801 já é de outro código/, 'nº repetido');
    assert.equal(await f.evaluate(() => Cad.D.paradas.length), n0, 'nada gravado');
    console.log('ok sem alterar: "Criar" acusa código e nº repetidos e não grava');
    // 3) preenchendo a diferença (código, nº e nome), cria o novo; o original fica igual
    await campo('codigo', 'FMX'); await campo('numero', '802'); await campo('nome', 'Falha mecânica no transportador (fictício)');
    await f.click('#fSalvar'); await f.waitForFunction(() => Cad.D.paradas.some(x => x.codigo === 'FMX'), null, { timeout: 15000 });
    const r = await f.evaluate(() => ({ novo: JSON.parse(JSON.stringify(Cad.D.paradas.find(x => x.codigo === 'FMX'))), orig: JSON.parse(JSON.stringify(Cad.D.paradas.find(x => x.codigo === 'FME'))), aud: (Cad.D.auditoria || []).filter(a => a.codigo === 'FMX').map(a => a.acao) }));
    assert.equal(r.novo.numero, '802'); assert.equal(r.novo.nome, 'Falha mecânica no transportador (fictício)');
    for (const k of ['categoria', 'subcategoria', 'cor', 'planejada', 'descontaPlanejado', 'afetaD', 'afetaP', 'afetaQ', 'pareto']) assert.deepEqual(r.novo[k], orig[k], 'o novo mantém ' + k);
    assert.deepEqual(r.novo.guia, orig.guia); assert.deepEqual(r.novo.equipamentos, orig.equipamentos);
    assert.deepEqual(r.orig, orig, 'o código de origem não muda');
    assert.ok(r.aud.includes('criação'), 'a criação entra na auditoria: ' + JSON.stringify(r.aud));
    console.log('ok trocando código, nº e nome: cria FMX com os demais dados de FME; FME não muda; auditoria registrada');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
