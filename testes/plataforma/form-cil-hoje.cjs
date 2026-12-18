// Plataforma 3.2.108 (Linha 360° 3.9.0) · CIL-03 nos Formulários A4: "+ Trazer o que vence hoje (Limpeza e organização)".
// Demonstração, dados fictícios (nada é gravado em pasta). Prova: (1) o botão traz exatamente o que cilVencemHoje devolve para a data de
// abertura, na mesma ordem, uma tarefa por atividade com o código em `cil`; (2) tocar de novo não repete; (3) remover uma tarefa e tocar de novo
// só devolve a removida; (4) salva e reabre com o código; (5) a data de abertura manda (outro dia, outra lista); (6) formulário executado não
// tem o botão; (7) nada da Limpeza e organização é gravado (bloco `cil` e `feitos` iguais antes e depois).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1500, height: 950 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    // segunda-feira, 07/12/2026, 10:00
    await page.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('form')); await f.waitForSelector('#fmNovo');
    const cilAntes = await f.evaluate(() => JSON.stringify(Store.data.cil || null));

    // 1) o botão traz o que vence na data de abertura, na ordem de cilVencemHoje
    await f.click('#fmNovo'); await f.fill('#fmTitulo', 'Limpeza do dia (teste)'); await f.fill('#fmEmissao', '2026-12-07');
    await f.waitForSelector('#fmCilHoje');
    const esp = await f.evaluate(() => cilVencemHoje('2026-12-07', Store.data).map(i => i.id));
    assert.ok(esp.length > 5, 'há atividades que vencem na segunda-feira: ' + esp.length);
    await f.click('#fmCilHoje');
    const a = await f.evaluate(() => App.fm.d.tarefas.map(t => ({ cil: t.cil, txt: t.txt, sub: !!t.sub })));
    assert.deepEqual(a.map(t => t.cil), esp, 'mesmas atividades, mesma ordem');
    assert.ok(a.every(t => t.txt.startsWith(t.cil + ' · ') && t.txt.length <= 200 && !t.sub), 'texto "CÓDIGO · o que fazer — critério", tarefa (não subtarefa), até 200 caracteres');
    assert.equal(await f.locator('[data-tar]').count(), esp.length, 'cada atividade é uma linha na lista de tarefas');
    console.log('ok traz as ' + esp.length + ' atividades que vencem em 07/12, na ordem do plano');

    // 2) tocar de novo não repete
    await f.click('#fmCilHoje');
    assert.equal(await f.evaluate(() => App.fm.d.tarefas.length), esp.length, 'sem duplicar');
    console.log('ok tocar de novo não repete');

    // 3) tarefa à mão fica; remover uma e tocar de novo devolve só a removida
    await f.click('#fmTarNova'); await f.locator('[data-tar]').last().fill('Tarefa digitada (teste)');
    const id0 = await f.evaluate(() => App.fm.d.tarefas[0].id), cod0 = esp[0];
    await f.click('[data-tardel="' + id0 + '"]');
    assert.equal(await f.evaluate(() => App.fm.d.tarefas.length), esp.length, 'removeu 1, digitou 1');
    await f.click('#fmCilHoje');
    const b = await f.evaluate(() => App.fm.d.tarefas.map(t => t.cil || t.txt));
    assert.equal(b.length, esp.length + 1, 'só a removida volta (' + cod0 + ')');
    assert.equal(b.filter(x => x === cod0).length, 1);
    assert.ok(b.includes('Tarefa digitada (teste)'), 'a tarefa digitada continua');
    console.log('ok remover e tocar de novo devolve só a removida; tarefa digitada fica');

    // 4) salva e reabre com o código
    await f.click('#fmSalvar'); await page.waitForTimeout(300);
    const g = await f.evaluate(() => { const x = Store.data.formularios[0]; return { n: Store.data.formularios.length, cil: x.tarefas.filter(t => t.cil).length, total: x.tarefas.length }; });
    assert.deepEqual(g, { n: 1, cil: esp.length, total: esp.length + 1 });
    await f.evaluate(id => fmAbrir(id), await f.evaluate(() => Store.data.formularios[0].id));
    assert.equal(await f.evaluate(() => App.fm.d.tarefas.filter(t => t.cil).length), esp.length, 'o código `cil` sobrevive à gravação');
    console.log('ok grava e reabre com o código da atividade');

    // 5) a data de abertura manda
    const outro = await f.evaluate(() => { const d = (cilVencemHoje('2026-12-08', Store.data).map(i => i.id)); return d; });
    await f.fill('#fmEmissao', '2026-12-08'); await f.click('#fmCilHoje');
    const c = await f.evaluate(() => App.fm.d.tarefas.filter(t => t.cil).map(t => t.cil));
    assert.deepEqual([...new Set(c)].sort(), [...new Set([...esp, ...outro])].sort(), 'acrescenta só o que 08/12 tem a mais; não tira nada');
    console.log('ok a data de abertura define o que vence');

    // 6) sem pedir nada à Limpeza e organização: nada gravado lá
    const cilDepois = await f.evaluate(() => JSON.stringify(Store.data.cil || null));
    assert.equal(cilDepois, cilAntes, 'bloco cil intacto');
    console.log('ok a Limpeza e organização não foi alterada');

    // 6b) Nova emissão renova as tarefas do CIL para hoje e mantém as digitadas
    await f.evaluate(() => { const d = App.fm.d; d.tarefas = d.tarefas.filter(t => t.cil); d.tarefas.splice(2, 0, { id: 'tf-manual', txt: 'Tarefa digitada (teste)' }); d.tarefas.push({ id: 'tf-velha', txt: 'ZZZ-99 · atividade velha', cil: 'ZZZ-99' }); d.status = 'aberto'; });
    await f.click('#fmSalvar'); await page.waitForTimeout(300);
    await f.click('#fmDup');
    const nv = await f.evaluate(() => ({ hoje: hoje(), esp: cilVencemHoje(hoje(), Store.data).map(i => i.id), t: App.fm.d.tarefas.map(t => t.cil || t.txt), dup: App.fm.d.novo }));
    assert.equal(nv.dup, true);
    assert.ok(!nv.t.includes('ZZZ-99'), 'tarefa CIL antiga que não vence mais sai');
    assert.deepEqual(nv.t.filter(x => x !== 'Tarefa digitada (teste)'), nv.esp, 'entram as que vencem hoje');
    assert.equal(nv.t.filter(x => x === 'Tarefa digitada (teste)').length, 1, 'a digitada fica');
    assert.equal(await f.evaluate(() => App.fm.d.tarefas[0].sub === true), false);
    console.log('ok Nova emissão renova as tarefas do CIL para hoje e mantém as digitadas');
    await f.evaluate(() => fmAbrir(Store.data.formularios[0].id));

    // 7) formulário executado: sem o botão
    await f.evaluate(() => { App.fm.d.status = 'concluido'; render(); });
    assert.equal(await f.locator('fieldset[disabled] #fmCilHoje').count(), 1, 'botão travado (fieldset desabilitado) com o formulário fechado');
    console.log('ok formulário executado não recebe tarefas');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
