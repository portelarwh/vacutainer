// LOGIN-PEDIDO (27/12/2026) · quem entrou "só para consulta" e pede o login por um botão de dentro de um módulo (Entrar com o ID, Minha área › Entrar) digitava o ID e a janela fechava
// sozinha em até 20 s: só o avatar marcava o login como pedido pela pessoa. Agora todo pedido fica aberto até a pessoa entrar ou tocar em Cancelar, inclusive em pasta sem cadastro.
// A janela pedida só vale enquanto ninguém entrou: sessão que chega (outra aba, avatar) fecha a janela, e quem tinha texto não salvo gera o aviso. Cancelar em todos os passos, com o foco de volta.
// A conferência automática do login se desliga em navegador de teste (navigator.webdriver): aqui ele se apresenta como o de uma pessoa. Clique real, pasta e pessoas fictícias, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
const FILES = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json' };
const PIN = '4825', SAL = 'sal-ficticio-0001', ITER = 150000;
(async () => {
  const { bases } = await require('./generate-fixtures.cjs')(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  const senha = { alg: 'PBKDF2-SHA256', tam: 4, iter: ITER, sal: SAL, hash: crypto.pbkdf2Sync(PIN, SAL, ITER, 32, 'sha256').toString('hex'), provisoria: false, em: '2026-11-01T08:00:00', por: 'teste' };
  bases.cad.usuarios.push({ codigo: '7101', nome: 'Pessoa Fictícia de Entrada', perfil: 'ADMIN', ativo: true, senha }, { codigo: '7102', nome: 'Outra Fictícia', perfil: 'ADMIN', ativo: true, senha }, { codigo: '7103', nome: 'Fictícia sem Senha', perfil: 'ADMIN', ativo: true });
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

    const sessao = p => p.evaluate(() => window.vacAppHost.usuario?.codigo || ''), minha = async p => { await p.evaluate(() => { location.hash = '#/inic?tab=eu'; }); const f = await quadro(p, 'Iniciativas / Ações'); await f.getByRole('button', { name: 'Entrar', exact: true }).first().click(); return f; };
    const adm = async p => { await p.evaluate(() => { location.hash = '#/inicio?tab=situacao'; }); const f = await quadro(p, 'Administração'); await f.getByRole('button', { name: 'Entrar com o ID', exact: true }).first().click(); return f; };
    const pin = async f => { await f.locator('#vlP1 input').first().waitFor(); for (let i = 0; i < 4; i++) await f.locator('#vlP1 input').nth(i).fill(PIN[i]); }, id = async (f, v) => { await f.locator('#vlId').fill(v); await f.locator('#vlOk').click(); };
    const some = (f, n) => f.locator('.vlog').waitFor({ state: 'detached', timeout: 5000 }).catch(e => { if (!f.isDetached()) throw Error(n + ': a janela continua aberta sobre a pessoa que entrou'); });
    const foco = f => f.evaluate(() => (document.hasFocus() ? document.activeElement : parent.document.activeElement).textContent.trim().slice(0, 60));
    const avatar = async p => { await p.evaluate(() => { location.hash = '#/inicio'; }); await p.click('.avatar'); return quadro(p, 'Administração'); };
    const aba = async v => { const q = await ctx.newPage(); q.on('pageerror', e => erros.push(e.message)); await q.goto(url); let g; if (await sessao(p)) { g = await avatar(q); await g.locator('#vlTroca').click(); } else { await q.locator('.porta-login').waitFor({ timeout: 40000 }); g = await quadro(q, 'Administração'); } await id(g, v); await pin(g); await q.waitForFunction(v => vacAppHost.usuario?.codigo === v, v, { timeout: 20000 }); return q; };
    const semSessao = p => p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; for (const k of ['vac.sessao', 'vac.user', 'vac.userId', 'vac.perfil']) localStorage.removeItem(x + k); });

    // 2 · Cancelar em todos os passos, com o foco de volta no botão; cancelar enquanto a senha é conferida não entra
    { let f = await minha(p); await f.getByRole('button', { name: 'Cancelar' }).click(); assert.equal(await foco(f), 'Entrar', 'o foco volta ao botão que abriu');
      f = await minha(p); await id(f, '7101'); await f.locator('#vlP1').waitFor(); await f.getByRole('button', { name: 'Cancelar' }).click({ timeout: 5000 }); assert.equal(await f.locator('.vlog').count(), 0); assert.equal(await foco(f), 'Entrar');
      f = await minha(p); await id(f, '7101'); await f.locator('#vlP1').waitFor(); await f.evaluate(() => { const d = SubtleCrypto.prototype.deriveBits; SubtleCrypto.prototype.deriveBits = async function (...a) { const v = await d.apply(this, a); await new Promise(r => setTimeout(r, 800)); window.__fim = 1; return v; }; });
      await pin(f); await f.getByText('Conferindo').waitFor(); await f.getByRole('button', { name: 'Cancelar' }).click(); await f.waitForFunction(() => window.__fim); await p.waitForTimeout(300); assert.equal(await sessao(p), '', 'cancelou durante a conferência: não entra');
      for (const [v, passo] of [['7103', 'crie a sua senha'], ['9988', 'Informe seus dados']]) { f = await adm(p); await id(f, v); await f.getByText(passo).waitFor(); await f.getByRole('button', { name: 'Cancelar' }).click({ timeout: 5000 }); assert.equal(await f.locator('.vlog').count(), 0); assert.equal(await foco(f), 'Entrar com o ID'); }
      f = await avatar(p); await f.getByRole('button', { name: 'Cancelar' }).click(); assert.equal(await p.evaluate(() => document.activeElement.classList.contains('avatar')), true, 'pedido pelo avatar: o foco volta a ele'); }
    console.log('ok Cancelar nos passos do ID, da senha, da senha nova e do primeiro acesso, com o foco de volta');

    // 2b · o módulo redesenha a tela entre apertar e soltar o botão (acontece ao ligar a pasta, logo depois de abrir, às vezes com um aviso que empurra o botão): o navegador não emite o clique, e o pedido se perdia. E redesenho com a janela aberta: Cancelar volta ao botão novo
    for (const [rota, nome, botao] of [['#/inicio?tab=situacao', 'Administração', 'Entrar com o ID'], ['#/inic?tab=eu', 'Iniciativas / Ações', 'Entrar']]) {
      await p.evaluate(h => { location.hash = h; }, rota); const f = await quadro(p, nome), redesenha = empurra => f.evaluate(empurra => { const b = document.querySelector('#main button[onclick*="Entrar.abrir"]'); typeof App !== 'undefined' && App.render ? App.render() : render(); document.querySelector('#main').insertAdjacentHTML('beforebegin', '<div class="_aviso" style="height:' + (empurra || 0) + 'px"></div>'); return b.isConnected; }, empurra);
      const B = f.getByRole('button', { name: botao, exact: true }).first(); await B.scrollIntoViewIfNeeded(); await B.hover(); await p.mouse.down(); assert.equal(await redesenha(), false, nome + ': o ensaio troca o botão'); await p.mouse.up();
      await f.locator('#vlId').waitFor({ timeout: 5000 }).catch(() => { throw Error(nome + ': o clique em ' + botao + ' se perdeu no redesenho'); }); assert.equal(await f.locator('.vlog').count(), 1);
      await redesenha(); await f.getByRole('button', { name: 'Cancelar' }).click(); assert.equal(await foco(f), botao, nome + ': o foco volta ao botão redesenhado');
      await B.hover(); await p.mouse.down(); await redesenha(90); await p.mouse.up(); await f.locator('#vlId').waitFor({ timeout: 5000 }).catch(() => { throw Error(nome + ': o clique se perdeu quando um aviso empurrou o botão'); }); await f.getByRole('button', { name: 'Cancelar' }).click();
      await B.hover(); await p.mouse.down(); await redesenha(); await p.mouse.move(5, 5); await p.mouse.up(); await p.waitForTimeout(300); assert.equal(await f.locator('.vlog').count(), 0, nome + ': soltou fora do botão: não abre'); }
    console.log('ok redesenho no meio do clique: o login abre, e o foco volta ao botão');

    // 3 · autocadastro pedido na consulta: grava, entra e fecha
    { const f = await adm(p); await id(f, '7103'); await pin(f); for (let i = 0; i < 4; i++) await f.locator('#vlP2 input').nth(i).fill(PIN[i]); 
      /* SENHA-PASTA-TRAVADA (01/01/2027): a sessão e a janela esperam a senha confirmada na pasta (gravarConta): ninguém entra antes. O prazo de 'some' conta do fim da gravação, não da entrada. Aqui a pasta fica presa até o teste soltar */
      await f.evaluate(() => { const P = FileSystemFileHandle.prototype, c = P.createWritable, solta = new Promise(r => { window.__solta = r; }); P.createWritable = async function (...a) { window.__presa = 1; await solta; return c.apply(this, a); }; });
      await f.click('#vlOk'); await f.waitForFunction(() => window.__presa, null, { timeout: 30000 }); assert.equal(await sessao(p), '', 'a pasta ainda não confirmou: ninguém entrou');
      assert.deepEqual(await f.evaluate(() => [vacLogin.gravando, document.querySelector('#vlMsg').textContent, [...document.querySelectorAll('.vlog .vl-a button')].filter(b => !b.disabled).map(b => b.textContent)]), [true, 'Gravando na pasta da linha. Aguarde terminar.', []], 'pasta lenta: a janela diz que está gravando, sem botão que não responde');
      await f.evaluate(() => __solta()); await f.waitForFunction(() => !vacLogin.gravando, null, { timeout: 60000 }); await some(f, 'senha criada'); assert.equal(await sessao(p), '7103');
      const c = await p.evaluate(async () => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases')).getFileHandle('vacutainer-cadastros.json')).getFile()).text())); assert.ok(c.usuarios.find(u => u.codigo === '7103').senha?.hash, 'a senha foi para a pasta'); }
    console.log('ok primeiro acesso pedido na consulta: cria a senha, entra e fecha');

    // 4 · duas janelas abertas e a pessoa entra pelo avatar, na mesma aba, ou por outra aba: todas fecham, e ela continua sendo a pessoa
    const consulta = async () => { await semSessao(p); await p.reload(); await quadro(p, 'Administração'); await p.waitForFunction(() => !window.vacAppHost.usuario); if (await p.locator('.porta-consulta').isVisible()) await p.locator('.porta-consulta').click(); };
    await consulta(); { const f = await minha(p); await f.locator('#vlId').fill('7102'); const g = await avatar(p); await id(g, '7101'); await pin(g); await p.waitForFunction(() => window.vacAppHost.usuario?.codigo === '7101', null, { timeout: 20000 }); await some(g, 'avatar'); await some(f, 'Minha área'); assert.equal(await sessao(p), '7101'); }
    console.log('ok entrou pelo avatar: a janela aberta em outro módulo fecha');
    await consulta(); { const f = await minha(p); await f.locator('#vlId').fill('7102'); const g = await adm(p); await g.locator('#vlId').fill('7102'); const q = await aba('7101'); await some(f, 'Minha área'); await some(g, 'Administração'); assert.equal(await sessao(p), '7101'); await q.close(); }
    await consulta(); { const g = await avatar(p); await g.locator('#vlId').fill('7102'); const q = await aba('7101'); await some(g, 'avatar'); assert.equal(await sessao(p), '7101'); await q.close(); }
    console.log('ok outra aba entrou: as janelas dos dois módulos e a do avatar fecham');

    // 5 · texto não salvo e "Trocar usuário" aberto: outra pessoa entra por outra aba. A janela fecha e o aviso aparece
    { await p.evaluate(() => { location.hash = '#/gel'; }); const f = await quadro(p, 'Gestão de Gel'); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 });
      await f.evaluate(() => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); }); await f.locator('[data-rg="obs"]:enabled').first().fill('texto fictício'); assert.equal(await f.evaluate(() => vacPagina.temDigitado()), true);
      const g = await avatar(p); await g.locator('#vlTroca').click(); await g.getByText('Há texto não salvo').waitFor(); await g.locator('#vlDescarta').click(); await g.locator('#vlId').waitFor(); assert.equal(await sessao(p), '7101');
      await p.evaluate(() => { window.__av = []; new MutationObserver(() => { const t = document.querySelector('.toast')?.innerText; if (t) __av.push(t); }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
      const q = await aba('7102'); await some(g, 'Trocar usuário'); await p.waitForFunction(() => __av.some(t => t.includes('O texto que outra pessoa não salvou foi descartado')), null, { timeout: 10000 }); assert.equal(await sessao(p), '7102'); await q.close(); }
    console.log('ok texto não salvo: outra pessoa entra com Trocar usuário aberto, a janela fecha e o aviso aparece'); await ctx.close();

    // 6 · pasta nova, sem cadastro: o login pedido também tem saída
    const n = await abre({}); await n.p.click('.avatar'); const g = await quadro(n.p, 'Administração'); await g.getByText('ainda não tem o cadastro de usuários').waitFor(); await g.getByRole('button', { name: 'Cancelar' }).click({ timeout: 5000 }); assert.equal(await g.locator('.vlog').count(), 0); await n.ctx.close();
    console.log('ok pasta nova: o login pedido tem Cancelar');
    assert.deepEqual(erros, []); console.log('login-pedido-consulta: ok');
  } catch (e) { console.error('FALHA login-pedido-consulta:', e.stack || e); process.exitCode = 1; }
  finally { if (b) await b.close(); srv.close(); }
})();
