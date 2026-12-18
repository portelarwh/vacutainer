// Checklist e formulários · fase 1 · Task 5: a proposta de modelos do celular ADM entra pela caixa 07 (Importações) e é aprovada na Linha 360°.
// Demonstração, dados fictícios. Prova: o 07 aceita o arquivo da proposta (sem gravar base), lista, não duplica; o pacote oficial e o de outro tipo são recusados com o motivo;
// a Linha 360° mostra "Propostas na caixa (n)", o modal lista as mudanças, o conflito pede escolha, aprovar sobe a versão, marca a caixa e oferece o envio ao celular.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));

    const prop = (id, mud, extra) => ({ a: 'linha-modelos-proposta', v: 1, id, base: 0, baseEm: '2026-12-02T01:00:00.000Z', geradoEm: '2026-12-02T09:30:00.000Z', porId: 'ADM', mudancas: mud, ...extra });
    const nova = { alvo: 'cil.item', tipo: 'novo', ref: 'kx1', chave: 'kx1', campos: { cat: [null, 'LIM'], o: [null, 'Pergunta nova do celular'], como: [null, 'Como'], crit: [null, 'Critério'], resp: [null, 'Operador'], min: [null, 4], nivel: [null, 1], gmp: [null, false] } };
    const edit = { alvo: 'cil.item', tipo: 'item', ref: 'LIM-03', campos: { min: [5, 9] } };
    const P = prop('PX1', [nova, edit]);
    const file = (p, n = 'p.json') => ({ name: n, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(p)) });

    // 1) pacote oficial e outro tipo são recusados com o motivo
    await adm.setInputFiles('#icArq', file({ a: 'linha-modelos', v: 1, id: 'x', rev: 0 }));
    await adm.waitForFunction(() => /pacote oficial de modelos/.test(document.getElementById('icRes').innerText));
    await adm.setInputFiles('#icArq', file({ a: 'linha-modelos-proposta', id: 'x' }));
    await adm.waitForFunction(() => /veio incompleta/.test(document.getElementById('icRes').innerText));
    ok('1 pacote oficial e proposta incompleta recusados com o motivo');

    // 2) a proposta entra na caixa, sem gravar base, sem duplicar
    const antes = await adm.evaluate(() => JSON.stringify(Store.data));
    await adm.setInputFiles('#icArq', file(P)); await adm.waitForSelector('#icOk');
    assert.match(await adm.locator('#icOk').innerText(), /1 proposta\(s\) de modelos · 1 novo\(s\)/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 1); assert.match(await adm.locator('#icTab').innerText(), /Modelos · proposta[\s\S]*2 mudança\(s\)/);
    assert.equal(await adm.evaluate(() => JSON.stringify(Store.data)), antes, 'a leitura não grava a base');
    await adm.setInputFiles('#icArq', file(P)); await adm.waitForFunction(() => /1 já estava/.test(document.getElementById('icOk')?.innerText || ''));
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 1, 'receber de novo não duplica');
    assert.match(await adm.locator('[data-impir="cel-linha"]').innerText(), /Aprovar na Linha 360° \(1\)/);
    ok('2 proposta na caixa 07: lista, não grava base, não duplica; atalho "Aprovar na Linha 360° (1)"');

    // 3) Linha 360°: o atalho abre a aprovação
    await adm.click('[data-impir="cel-linha"]');
    const lin = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await lin.waitForSelector('#mdCaixa', { timeout: 30000 }); await lin.waitForSelector('#mdLinhas');
    assert.equal(await lin.locator('#mdLinhas tr[data-mdl]').count(), 2);
    assert.match(await lin.locator('#mdLinhas').innerText(), /Pergunta nova · .*Limpeza.* · Pergunta nova do celular[\s\S]*LIM-03 · min: 5 → 9/);
    assert.equal(await lin.locator('[data-mdesc]').count(), 0, 'sem conflito, sem escolha');
    ok('3 o atalho abre a revisão da proposta na Linha 360° com as duas mudanças');

    // 4) conflito pede escolha; aprovar sobe a versão e marca a caixa
    await lin.evaluate(() => { applyOp(Store.data, { k: 'cil', t: 'item', it: { id: 'LIM-03', min: 40, atualizadoEm: '2026-12-02T12:00:00.000Z', atualizadoPorId: 'PLAT' } }); });
    await lin.click('#mdVolta'); await lin.click('[data-mdrev]');
    await lin.waitForSelector('[data-mdesc]'); assert.match(await lin.locator('#mdLinhas').innerText(), /Mudou aqui depois[\s\S]*Aqui hoje: min: 40/);
    await lin.click('#mdAprovar'); await lin.waitForSelector('#mdOk');
    assert.match(await lin.locator('#mdOk').innerText(), /1 mudança\(s\) aplicada\(s\), 1 de fora\. Versão dos modelos: 1/);
    const dep = await lin.evaluate(() => ({ rev: Store.data.cil.rev, props: Store.data.cil.propostas, min: cilItens(null, true).find(i => i.id === 'LIM-03').min, novo: !!cilItens(null, true).find(i => i.chave === 'kx1') }));
    assert.deepEqual(dep, { rev: 1, props: ['PX1'], min: 40, novo: true }, 'conflito sem escolha manteve 40; a pergunta nova entrou');
    const cx = await lin.evaluate(() => vacCelCaixa.ler().itens.map(i => [i.k, i.st, i.ref]));
    assert.deepEqual(cx, [['linha-modelos-proposta:PX1', 'gravado', 'Versão 1']]);
    ok('4 conflito mantém a plataforma sem escolha; aprovar grava rev 1, a pergunta nova e marca a caixa como gravada');

    // 5) oferece enviar ao celular; "Propostas na caixa (0)" na Configuração
    await lin.click('#mdEnviar'); await lin.waitForSelector('#modelosQr svg');
    assert.match(await lin.locator('.l3-mapamod').innerText(), /Versão 1/);
    await lin.click('#modelosFecha');
    await lin.evaluate(() => { App.tab = 'config'; render(); }); await lin.waitForSelector('#modelosProp');
    assert.match(await lin.locator('#modelosProp').innerText(), /Propostas na caixa \(0\)/);
    await lin.click('#modelosProp'); await lin.waitForSelector('#mdVazia'); await lin.click('[data-mdfecha]');
    ok('5 oferece o envio ao celular (QR da versão 1); caixa zerada na Configuração');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
