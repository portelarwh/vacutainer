// ADM-PORTAL-AUSENTE-2X e PRIMEIRO-USO-PERGUNTA (25/12/2026): pasta nova, sem cadastro. Antes de alguém entrar, a Administração não pergunta se cria portal-base.json
// (sem sessão nada seria criado, e recusar soltava a pasta e impedia o cadastro inicial). Depois do cadastro e da entrada, a pergunta aparece uma vez só. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [], perg = []; let entrou = false;
    p.on('pageerror', e => erros.push(e.message));
    /* quem ainda não entrou recusa, na dúvida; depois da entrada, aceita */
    p.on('dialog', d => { if (d.type() === 'beforeunload') return d.accept(); perg.push([entrou, /portal-base\.json/.test(d.message())]); return entrou ? d.accept() : d.dismiss(); });
    await ctx.addInitScript(() => { try { localStorage.setItem('vac.login.forcar', '1'); } catch (e) { } });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/#/inicio'); const con = p.locator('.porta-card').getByRole('button', { name: 'Conectar pasta da linha' }); await con.waitFor({ timeout: 30000 });
    await p.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia', { create: true }); await root.getDirectoryHandle('00. Bases', { create: true }); window.showDirectoryPicker = async () => root; }); await con.click();
    const criar = p.locator('.porta-card').getByRole('button', { name: /Criar o cadastro inicial/ }); await criar.waitFor({ timeout: 30000 });
    await p.evaluate(() => localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1')); await criar.click();
    const quadro = async () => (await p.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 30000 })).contentFrame(); let f = await quadro();
    await f.waitForSelector('#cnId', { timeout: 30000 }); await p.waitForTimeout(4000); assert.deepEqual(perg, [], 'sem sessão, nenhuma pergunta');
    await f.evaluate(() => { document.querySelector('#cnId').value = '9001'; document.querySelector('#cnNome').value = 'Admin Fictício'; document.querySelector('#cnS1').value = '482915'; document.querySelector('#cnS2').value = '482915'; document.querySelector('#cadNovoVazio').click(); });
    await p.waitForFunction(() => document.querySelector('.porta-login'), null, { timeout: 30000 }); console.log('ok sem sessão: nenhuma pergunta, e o cadastro inicial é criado');
    f = await quadro(); await p.waitForTimeout(500); assert.deepEqual(perg, []); entrou = true;
    await f.waitForSelector('#vlId', { timeout: 30000 }); await f.fill('#vlId', '9001'); await f.click('#vlOk'); await f.waitForSelector('#vlP1 input'); for (let i = 0; i < 6; i++) await f.locator('#vlP1 input').nth(i).fill('482915'[i]);
    await p.waitForFunction(() => !document.querySelector('.porta'), null, { timeout: 30000 });
    if (!/portal/.test(await p.evaluate(() => location.hash))) await p.evaluate(() => { location.hash = '#/portal?tab=cadastros'; });
    f = await quadro(); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado() && Store.mode === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(3000);
    assert.deepEqual(perg, [[true, true]], 'uma pergunta, depois da entrada: ' + JSON.stringify(perg));
    const base = await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'), d = await r.getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle('portal-base.json')).getFile()).text()).schemaVersion; }); assert.equal(base, 1);
    assert.deepEqual(erros, []); console.log('ok depois da entrada: uma pergunta só, e a base é criada');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
