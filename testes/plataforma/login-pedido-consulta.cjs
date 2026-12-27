// LOGIN-PEDIDO (27/12/2026) · quem entrou "só para consulta" e pede o login por um botão de dentro de um módulo (Entrar com o ID, Minha área › Entrar) digitava o ID e a janela fechava
// sozinha em até 20 s: só o avatar marcava o login como pedido pela pessoa. Agora todo pedido fica aberto até a pessoa entrar ou tocar em Cancelar, inclusive em pasta sem cadastro.
// A conferência automática do login se desliga em navegador de teste (navigator.webdriver): aqui ele se apresenta como o de uma pessoa. Clique real, pasta e pessoas fictícias, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const FILES = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json' };
const PIN = '482915', SAL = 'sal-ficticio-0001', ITER = 150000;
(async () => {
  const { bases } = await require('./generate-fixtures.cjs')(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  bases.cad.usuarios.push({ codigo: '7101', nome: 'Pessoa Fictícia de Entrada', perfil: 'ADMIN', ativo: true, senha: { alg: 'PBKDF2-SHA256', iter: ITER, sal: SAL, hash: crypto.pbkdf2Sync(PIN, SAL, ITER, 32, 'sha256').toString('hex'), provisoria: false, em: '2026-11-01T08:00:00', por: 'teste' } });
  let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')()); const url = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
    const abre = async (B) => { const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }); await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
      await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false }); window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }); });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.type() === 'beforeunload' ? d.accept() : d.dismiss()); await p.goto(url);
      await p.evaluate(async ({ B, FILES }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true })).getDirectoryHandle('00. Bases', { create: true });
        for (const [id, f] of Object.entries(FILES)) { if (!B[id]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(B[id])); await w.close(); } }, { B, FILES });
      await p.locator('.porta-card').getByRole('button', { name: 'Conectar pasta da linha' }).click(); await (B.cad ? p.locator('.porta-login') : p.locator('.porta-card', { hasText: 'Criar o cadastro inicial' })).waitFor({ timeout: 40000 });
      await p.locator('.porta-consulta').click(); await p.waitForFunction(() => !document.querySelector('.porta') && !document.body.classList.contains('vac-porta')); return { ctx, p }; };
    const quadro = (p, nome) => require('./quadro-pronto.cjs')(p, 'Módulo ' + nome);
    const { ctx, p } = await abre(bases);

    // 1 · dois botões de dentro dos módulos: o ID digitado e a janela continuam depois da conferência automática (a cada 20 s); Cancelar fecha e ela não volta
    for (const [rota, nome, botao] of [['#/inicio?tab=situacao', 'Administração', 'Entrar com o ID'], ['#/inic?tab=eu', 'Iniciativas / Ações', 'Entrar']]) {
      await p.evaluate(h => { location.hash = h; }, rota); const f = await quadro(p, nome); await f.getByRole('button', { name: botao, exact: true }).first().click(); await f.locator('#vlId').fill('7101');
      await p.waitForTimeout(21000); assert.equal(await f.locator('#vlId').inputValue({ timeout: 1000 }).catch(() => 'fechou sozinha'), '7101', nome + ': a janela pedida fica aberta, com o digitado');
      await f.getByRole('button', { name: 'Cancelar' }).click(); await p.waitForTimeout(700); assert.equal(await f.locator('.vlog').count(), 0, nome + ': Cancelar fecha, e ela não volta sozinha'); assert.equal(await p.evaluate(() => vacAppHost.consulta), true, 'continua em consulta');
      console.log('ok ' + nome + ' › ' + botao + ': fica aberta com o digitado; Cancelar volta à consulta'); }

    // 2 · avatar: abre, fica e entra
    await p.evaluate(() => { location.hash = '#/inicio'; }); await p.click('.avatar'); const f = await quadro(p, 'Administração'); await f.locator('#vlId').fill('7101'); await f.click('#vlOk'); await f.waitForSelector('#vlP1 input');
    for (let i = 0; i < 6; i++) await f.locator('#vlP1 input').nth(i).fill(PIN[i]);
    await p.waitForFunction(() => window.vacAppHost.usuario?.codigo === '7101', null, { timeout: 20000 }); console.log('ok avatar em consulta: abre, fica e entra'); await ctx.close();

    // 3 · pasta nova, sem cadastro: o login pedido também tem saída
    const n = await abre({}); await n.p.click('.avatar'); const g = await quadro(n.p, 'Administração'); await g.getByText('ainda não tem o cadastro de usuários').waitFor(); await g.getByRole('button', { name: 'Cancelar' }).click({ timeout: 5000 }); assert.equal(await g.locator('.vlog').count(), 0); await n.ctx.close();
    console.log('ok pasta nova: o login pedido tem Cancelar');
    assert.deepEqual(erros, []); console.log('login-pedido-consulta: ok');
  } catch (e) { console.error('FALHA login-pedido-consulta:', e.stack || e); process.exitCode = 1; }
  finally { if (b) await b.close(); srv.close(); }
})();
