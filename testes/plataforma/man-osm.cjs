// Manutenção 2.2.0 · plataforma 3.2.51 (pedido do responsável, 09/12/2026): "É uma OSM?" no começo do atendimento. Demonstração, dados fictícios.
//  O1. app: Não é o padrão; Sim mostra o Número da OSM e o envio é recusado sem ele;
//  O2. app: o pacote leva `osm` só quando marcada; trocar para Não limpa o número;
//  O3. app: a OSM aparece na prévia do relatório, no texto do WhatsApp e na lista de atendimentos;
//  O4. plataforma: a OSM entra no detalhe da OS e em origem.dados.osm; nenhuma estrutura de base muda;
//  O5. nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/manutencao.html'));
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [] };
(async () => {
  const srvApp = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  const srvPlat = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srvApp.listen(0, '127.0.0.1', r)); await new Promise(r => srvPlat.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.addInitScript(cfg => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', '[]'); } }, CFG);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:' + srvApp.address().port + '/');
    await p.click('#novo'); await p.waitForSelector('#osmSel');
    assert.equal(await p.locator('#osmSel .on').getAttribute('data-osm'), '0', 'Não é o padrão');
    assert.equal(await p.locator('#osmNum').count(), 0, 'sem OSM, sem campo de número');
    assert.equal((await p.evaluate(() => faltaEnvio(AT[0]))).some(x => /OSM/.test(x)), false);
    await p.click('[data-osm="1"]'); await p.waitForSelector('#osmNum');
    assert.ok((await p.evaluate(() => faltaEnvio(AT[0]))).includes('número da OSM'), 'sem o número, o envio é recusado');
    await p.fill('#osmNum', ' 4500123456 ');
    assert.ok(!(await p.evaluate(() => faltaEnvio(AT[0]))).some(x => /OSM/.test(x)), 'com o número, não falta');
    ok('O1: "É uma OSM?" começa em Não; Sim mostra o Número da OSM e o envio exige o número');

    await p.evaluate(() => { const a = AT[0]; Object.assign(a, { eq: 'EQ1', mf: 'M1', tipo: 'corretiva', cond: 'linha', tec: 'João', ini: '2026-12-08T08:00', fim: '2026-12-08T08:40', acao: 'Trocado', sit: 'concluida' }); salvar(); });
    const P = await p.evaluate(() => pacote(AT[0], CFG, AT)); assert.equal(P.osm, '4500123456', 'o pacote leva o número sem espaços');
    await p.click('[data-osm="0"]'); assert.equal(await p.locator('#osmNum').count(), 0);
    const P0 = await p.evaluate(() => pacote(AT[0], CFG, AT)); assert.equal('osm' in P0, false, 'Não: o pacote não leva osm'); assert.equal(await p.evaluate(() => AT[0].osmNum), '', 'Não limpa o número');
    ok('O2: o pacote leva osm só quando marcada; trocar para Não limpa o número');

    await p.evaluate(() => { AT[0].osm = true; AT[0].osmNum = '4500123456'; salvar(); });
    const rel = await p.evaluate(() => { const a = AT[0]; return { prev: relHtml(relModelo(a), [], true, a.id), wa: txtResumo([a], { fmt: 'completo', org: 'auto', so: '' }).txt }; });
    assert.match(rel.prev, /OSM 4500123456/); assert.match(rel.wa, /OSM 4500123456/);
    await p.goto('http://127.0.0.1:' + srvApp.address().port + '/#inicio'); await p.reload(); await p.waitForSelector('.it');
    assert.match(await p.locator('.it').first().innerText(), /OSM 4500123456/);
    ok('O3: a OSM aparece na prévia do relatório, no texto do WhatsApp e na lista de atendimentos');
    await ctx.close();

    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00'));
    await page.goto('http://127.0.0.1:' + srvPlat.address().port + '/?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });
    const pac = { a: 'manutencao', v: 1, id: 'osm1', apId: 'osm1', osm: '4500123456', eq: 'EQ03', eqn: '', mf: '', mfn: '', tipo: 'corretiva', cond: 'roda', parou: false, ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Vazamento', causa: '', acao: 'Trocada a vedação', pecas: [], sit: 'concluida', tec: 'João', tecId: '' };
    const id = await f.evaluate(P => EqImp.aplicar(P), pac);
    const os = await f.evaluate(i => JSON.parse(JSON.stringify(Store.data.os.find(o => o.id === i))), id);
    assert.match(os.descricao, /OSM: 4500123456/); assert.equal(os.origem.dados.osm, '4500123456');
    assert.match(await f.evaluate(P => EqImp.prevHtml(EqImp.plano(P)), pac), /OSM[\s\S]*4500123456/);
    await f.evaluate(P => vacCelCaixa.receber(P), { ...pac, id: 'osm2', apId: 'osm2' });
    assert.match(await f.evaluate(() => vacCelCaixa.resumo(vacCelCaixa.lista('mm').find(i => i.k === 'manutencao:osm2')).oque), /OSM 4500123456/);
    ok('O4: a OSM entra no detalhe da OS, em origem.dados.osm, na prévia e na caixa do celular');

    assert.deepEqual(erros, [], 'nenhum erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'nenhum pedido à internet');
    ok('O5: nenhum erro de JavaScript e nenhum pedido à internet');
  } finally { if (browser) await browser.close(); srvApp.close(); srvPlat.close(); }
})().catch(e => { console.error(e); process.exit(1); });
