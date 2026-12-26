// Carga por planilha que desativa um equipamento pai (25/12/2026): a prévia e a confirmação dizem quais filhos continuam ativos, como no Inativar. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } }), erros = [], dial = []; let aceita = false;
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => { dial.push(d.message()); return aceita ? d.accept() : d.dismiss(); });
    await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof CargaTab === 'object');
    await f.evaluate(() => { location.hash = '#cadastros/equipamentos'; }); await f.waitForSelector('#cgMod');
    const cria = (codigo, pai) => ({ acao: 'criação', tipo: 'equipamentos', codigo, item: { codigo, nome: 'Fictício ' + codigo, tipo: 'equipamento', pai, ativo: true, posicao: 900 } });
    await f.evaluate(L => { const ln = Cad.D.linhas[0].codigo; for (const o of L) { o.item.linha = ln; o.item = { ...cadModelo('equipamentos'), ...o.item }; } Cad.ops(L); }, [cria('PAI1', null), cria('FILHO1', 'PAI1'), cria('FILHO2', 'PAI1'), cria('SOLTO', null)]);
    const abre = rows => f.evaluate(rows => { CargaTab.prev(CargaTab.plano('equipamentos', Cad.D, [['codigo', 'ativo'], ...rows], 'carga.xlsx'), () => {}); return document.querySelector('#cgBox').textContent; }, rows);
    const ativo = c => f.evaluate(c => Cad.D.equipamentos.find(x => x.codigo === c).ativo !== false, c);
    // 1. só o pai: a prévia e a pergunta citam os dois filhos; dizer não mantém tudo
    let t = await abre([['PAI1', 'NÃO']]); assert.match(t, /pai de: FILHO1[^,]*, FILHO2/, 'a prévia cita os filhos'); assert.match(t, /continuam ativos/);
    await f.click('#cgOk'); assert.equal(dial.length, 1, 'pergunta antes de gravar'); assert.match(dial[0], /PAI1.*FILHO1.*FILHO2/s); assert.equal(await ativo('PAI1'), true, 'cancelar não grava'); assert.equal(await f.locator('#cgBox').count(), 1, 'a prévia continua aberta');
    // 2. um filho sai na mesma planilha: só o que fica ativo é citado; desmarcar a linha do filho refaz o aviso
    t = await abre([['PAI1', 'NÃO'], ['FILHO1', 'NÃO']]); assert.match(t, /pai de: FILHO2/); assert.doesNotMatch(t, /pai de: FILHO1/);
    await f.locator('#cgBox tr', { hasText: 'FILHO1' }).last().locator('[data-cg]').uncheck(); assert.match(await f.locator('#cgBox').innerText(), /pai de: FILHO1[^,]*, FILHO2/);
    // 3. aceitar grava; sem filho ativo não há pergunta
    aceita = true; await f.click('#cgOk'); assert.equal(dial.length, 2); assert.equal(await ativo('PAI1'), false); assert.equal(await ativo('FILHO1'), true, 'os filhos não mudam');
    t = await abre([['SOLTO', 'NÃO']]); assert.doesNotMatch(t, /pai de/); await f.click('#cgOk'); assert.equal(dial.length, 2, 'sem filho, sem pergunta'); assert.equal(await ativo('SOLTO'), false);
    assert.deepEqual(erros, []); console.log('ok carga por planilha avisa os filhos do pai desativado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
