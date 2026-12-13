// Plataforma 3.2.58 / Linha 2.5.0 (pedido do responsável, 11/12/2026): o link e o token do backup diário vêm da Administração.
// Administração › Apps de celular › "Backup diário para o Drive": campos Link e Token, guardados SÓ no navegador de quem administra
// (localStorage vac.celBackup; nenhuma base). Preenchidos, vão no meta do Linha.html gerado e do cadastro por QR/arquivo (meta.bk) e o
// celular liga o backup sozinho, uma vez por cadastro. Link e token do teste são FICTÍCIOS; nada disso existe no código.
// O que prova:
//  A1. o campo existe, começa desligado e o Linha.html gerado sai sem backup (meta sem bk);
//  A2. recusa link fora de https://script.google.com/ e salva sem token; com os dois, fica ligado e persiste ao reabrir a tela;
//  A3. Linha.html gerado e pacote do cadastro (pacoteCad) levam meta.bk;
//  A4. o celular que abre esse Linha.html fica com o backup ligado (linha.backup) sem digitar nada, mantendo o nome do aparelho;
//  A5. quem desliga no celular não é religado ao reabrir; um cadastro mais novo (QR/arquivo) com outro token substitui;
//  A6. Limpar na Administração: o arquivo gerado depois sai sem bk; sem erro de JavaScript e sem pedido externo; nada digitado na tela vai para o código.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const URL1 = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN1 = 'token-ficticio-1', URL2 = 'https://script.google.com/macros/s/TESTE-FICTICIO-2/exec', TOKEN2 = 'token-ficticio-2';
const ok = m => console.log('ok ' + m);
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    const abrir = async () => { await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#bkAdm'); };
    const gerar = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); return fs.readFileSync(await dl.path(), 'utf8'); };
    const meta = h => JSON.parse(h.match(/const VAC_MODS=\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//)[1]).meta;

    // A1
    await abrir(); assert.match(await f.locator('#bkAdm').innerText(), /Backup diário para o Drive.*desligado/s);
    assert.equal(await f.locator('#bkAdmU').inputValue(), ''); assert.equal(await f.locator('#bkAdmT').getAttribute('type'), 'password');
    app = await gerar(); assert.equal(meta(app).bk, undefined, 'sem link e token, o Linha.html sai sem backup'); assert.ok(!app.includes('TESTE-FICTICIO'));
    ok('Administração › Apps de celular tem o campo do backup, desligado, e o Linha.html sai sem backup');

    // A2
    await f.fill('#bkAdmU', 'https://exemplo.com/exec'); await f.fill('#bkAdmT', TOKEN1); await f.click('#bkAdmOk');
    assert.match(await f.locator('#bkAdmOkMsg').innerText(), /script\.google\.com/); assert.equal(await f.evaluate(() => localStorage.getItem('vac.celBackup')), null, 'link inválido não grava');
    await f.fill('#bkAdmU', URL1); await f.fill('#bkAdmT', ''); await f.click('#bkAdmOk'); assert.match(await f.locator('#bkAdmOkMsg').innerText(), /Falta o token/);
    await f.fill('#bkAdmT', TOKEN1); await f.click('#bkAdmOk'); await f.waitForSelector('#bkAdmOkMsg:has-text("Salvo")');
    assert.match(await f.locator('#bkAdm').innerText(), /ligado neste navegador/); assert.deepEqual(await f.evaluate(() => JSON.parse(localStorage.getItem('vac.celBackup'))), { url: URL1, token: TOKEN1 });
    await abrir(); assert.equal(await f.locator('#bkAdmU').inputValue(), URL1, 'persiste ao reabrir a tela'); assert.equal(await f.locator('#bkAdmT').inputValue(), '', 'o token não volta escrito na tela');
    await f.fill('#bkAdmU', URL2); await f.click('#bkAdmOk'); await f.waitForSelector('#bkAdmOkMsg:has-text("Salvo")');
    assert.deepEqual(await f.evaluate(() => JSON.parse(localStorage.getItem('vac.celBackup'))), { url: URL2, token: TOKEN1 }, 'token vazio mantém o salvo'); await f.fill('#bkAdmU', URL1); await f.click('#bkAdmOk'); await f.waitForSelector('#bkAdmOkMsg:has-text("Salvo")');
    ok('recusa link fora do Google, exige token, salva só neste navegador e persiste');

    // A3
    app = await gerar(); const m = meta(app); assert.deepEqual(m.bk, { url: URL1, token: TOKEN1 }); assert.ok(m.linha && m.geradoEm);
    const pac = await f.evaluate(() => MT_APP.pacoteCad(Cad.D)); assert.equal(pac.a, 'linha-cadastro'); assert.deepEqual(pac.meta.bk, { url: URL1, token: TOKEN1 });
    ok('o Linha.html gerado e o cadastro por QR/arquivo levam o backup (meta.bk)');

    // A4
    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
    const c = await cel.newPage(); c.on('pageerror', e => erros.push('celular: ' + e.message)); c.on('dialog', d => d.accept());
    const bk = () => c.evaluate(() => JSON.parse(localStorage.getItem('linha.backup') || 'null'));
    await c.goto(base + '/Linha.html'); await c.locator('[data-m="op"]').waitFor();
    let b = await bk(); assert.equal(b.url, URL1); assert.equal(b.token, TOKEN1); assert.equal(b.metaEm, m.geradoEm);
    await c.click('#dados'); await c.click('#bkCfg'); await c.waitForSelector('#bkU'); assert.equal(await c.locator('#bkU').inputValue(), URL1, 'a configuração já vem preenchida'); await c.fill('#bkA', 'celular-9'); await c.click('#bkSalva');
    await c.locator('[data-m="op"]').waitFor(); b = await bk(); assert.deepEqual([b.url, b.token, b.ap, b.metaEm], [URL1, TOKEN1, 'celular-9', m.geradoEm]);
    await c.reload(); await c.locator('[data-m="op"]').waitFor(); b = await bk(); assert.equal(b.ap, 'celular-9', 'o nome do aparelho não é perdido ao reaplicar');
    ok('o celular liga o backup sozinho com o Linha.html gerado e mantém o nome do aparelho');

    // A5
    await c.click('#dados'); await c.click('#bkCfg'); await c.waitForSelector('#bkLimpa'); await c.click('#bkLimpa'); await c.locator('[data-m="op"]').waitFor();
    b = await bk(); assert.deepEqual([b.url, b.token], ['', '']); await c.reload(); await c.locator('[data-m="op"]').waitFor();
    b = await bk(); assert.deepEqual([b.url, b.token], ['', ''], 'desligado no celular continua desligado ao reabrir o mesmo cadastro');
    const novo = await c.evaluate(([p, u, t]) => { const o = { ...p, meta: { ...p.meta, geradoEm: '2026-11-21T10:00:00.000Z', bk: { url: u, token: t } } };
      window.VAC_LINHA_QR.aplicar(o); return o.meta.geradoEm; }, [pac, URL2, TOKEN2]);
    await c.reload(); await c.locator('[data-m="op"]').waitFor(); b = await bk(); assert.deepEqual([b.url, b.token, b.metaEm], [URL2, TOKEN2, novo], 'cadastro mais novo religa com o token novo');
    ok('desligar no celular vale até chegar um cadastro mais novo; ele troca o link e o token');
    // A5b · pela tela (Dados e envio › Atualizar cadastro › arquivo): a mensagem confirma o backup e ele fica ligado ao voltar ao menu
    const pelaTela = { ...pac, meta: { ...pac.meta, geradoEm: '2026-11-22T10:00:00.000Z', bk: { url: URL1, token: TOKEN1 } } };
    await c.click('#dados'); await c.click('#atu'); await c.setInputFiles('#arq', { name: 'cadastro-linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pelaTela)) });
    await c.waitForSelector('text=O backup diário para o Drive veio junto e já está ligado.');
    await c.click('#volta'); await c.locator('[data-m="op"]').waitFor(); b = await bk(); assert.deepEqual([b.url, b.token, b.metaEm], [URL1, TOKEN1, pelaTela.meta.geradoEm], 'a mensagem corresponde ao backup ligado');
    ok('pela tela: o cadastro com o backup mostra "veio junto e já está ligado" e o backup fica ligado');

    // A6
    await abrir(); await f.click('#bkAdmLimpa'); await f.waitForSelector('#bkAdm:has-text("desligado")'); assert.equal(await f.evaluate(() => localStorage.getItem('vac.celBackup')), null);
    app = await gerar(); assert.equal(meta(app).bk, undefined); assert.equal((await f.evaluate(() => MT_APP.pacoteCad(Cad.D))).meta.bk, undefined);
    assert.ok(!html.toString('utf8').includes('TESTE-FICTICIO') && !html.toString('utf8').includes(TOKEN1), 'Plataforma.html não carrega o link nem o token digitados na tela');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
    ok('Limpar tira o backup dos novos arquivos; sem erro de JavaScript, sem pedido externo, nada digitado na tela vai para o código');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
