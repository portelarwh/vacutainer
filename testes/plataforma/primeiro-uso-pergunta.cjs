// ADM-PORTAL-AUSENTE-2X e PRIMEIRO-USO-PERGUNTA (25/12/2026): pasta nova, sem cadastro. Antes de alguém entrar, a Administração não pergunta se cria portal-base.json
// (sem sessão nada seria criado, e recusar soltava a pasta e impedia o cadastro inicial). Depois do cadastro e da entrada, a pergunta aparece uma vez só. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(q.url === '/vazio' ? '' : html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [], perg = []; let entrou = false;
    p.on('pageerror', e => erros.push(e.message));
    /* quem ainda não entrou recusa, na dúvida; depois da entrada, aceita */
    p.on('dialog', d => { if (d.type() === 'beforeunload') return d.accept(); perg.push([!!entrou, /portal-base\.json/.test(d.message())]); return entrou === true ? d.accept() : d.dismiss(); });
    await ctx.addInitScript(() => { try { localStorage.setItem('vac.login.forcar', '1'); } catch (e) { } });
    const origem = 'http://127.0.0.1:' + srv.address().port; await p.goto(origem + '/#/inicio'); const con = p.locator('.porta-card').getByRole('button', { name: 'Conectar pasta da linha' }); await con.waitFor({ timeout: 30000 });
    await p.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia', { create: true }); await root.getDirectoryHandle('00. Bases', { create: true }); window.showDirectoryPicker = async () => root; }); await con.click(); await p.waitForTimeout(3000);
      await p.evaluate(() => localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1')); await p.reload(); await p.waitForTimeout(3000);   /* o navegador automático dispensa o login; aqui ele vale */
    const criar = p.locator('.porta-card').getByRole('button', { name: /Criar o cadastro inicial/ }); await criar.waitFor({ timeout: 30000 });
    await p.evaluate(() => localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1')); await criar.click();
    const quadro = async () => (await p.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 30000 })).contentFrame(); let f = await quadro();
    await f.waitForSelector('#cnId', { timeout: 30000 }); await p.waitForTimeout(4000); assert.deepEqual(perg, [], 'sem sessão, nenhuma pergunta');
    await f.evaluate(() => { document.querySelector('#cnId').value = '9001'; document.querySelector('#cnNome').value = 'Admin Fictício'; document.querySelector('#cnS1').value = '4825'; document.querySelector('#cnS2').value = '4825'; document.querySelector('#cadNovoVazio').click(); });
    await p.waitForFunction(() => document.querySelector('.porta-login'), null, { timeout: 30000 }); console.log('ok sem sessão: nenhuma pergunta, e o cadastro inicial é criado');
    f = await quadro(); await p.waitForTimeout(500); assert.deepEqual(perg, []); entrou = true;
    await f.waitForSelector('#vlId', { timeout: 30000 }); await f.fill('#vlId', '9001'); await f.click('#vlOk'); await f.waitForSelector('#vlP1 input'); for (let i = 0; i < 4; i++) await f.locator('#vlP1 input').nth(i).fill('4825'[i]);
    await p.waitForFunction(() => !document.querySelector('.porta') && !document.body.classList.contains('vac-porta'), null, { timeout: 30000 });
    if (!/portal/.test(await p.evaluate(() => location.hash))) await p.evaluate(() => { location.hash = '#/portal?tab=cadastros'; });
    f = await quadro(); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado() && Store.mode === 'pasta', null, { timeout: 30000 }); await p.waitForTimeout(3000);
    assert.deepEqual(perg, [[true, true]], 'uma pergunta, depois da entrada: ' + JSON.stringify(perg));
    const base = await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'), d = await r.getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle('portal-base.json')).getFile()).text()).schemaVersion; }); assert.equal(base, 2);
    console.log('ok depois da entrada: uma pergunta só, e a base é criada');

    /* outro computador (sem cópia local), pasta com cadastro e sem portal-base.json */
    const novoComputador = async () => { await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'), d = await r.getDirectoryHandle('00. Bases'); await d.removeEntry('portal-base.json').catch(() => { }); await r.removeEntry('00. Backups', { recursive: true }).catch(() => { }); });
      await p.goto('about:blank'); await p.goto(origem + '/vazio'); await p.evaluate(async () => { localStorage.clear(); sessionStorage.clear(); for (const x of await indexedDB.databases()) await new Promise(r => { const q = indexedDB.deleteDatabase(x.name); q.onsuccess = q.onerror = q.onblocked = r; }); });
      perg.length = 0; await p.goto(origem + '/#/portal?tab=cadastros'); await con.waitFor({ timeout: 30000 }); await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'); window.showDirectoryPicker = async () => r; }); await con.click(); await p.waitForTimeout(3000);
      await p.evaluate(() => localStorage.setItem('vac.app.' + vacAppHost.scope + '.vac.login.forcar', '1')); await p.reload(); await p.waitForTimeout(3000);   /* o navegador automático dispensa o login; aqui ele vale */
      f = await quadro(); await f.waitForFunction(() => window.vacPagina?.pronto()); await p.waitForTimeout(4000); f = await quadro(); assert.deepEqual(perg, [], 'antes da entrada, nenhuma pergunta'); assert.equal(await f.locator('#cnId').count(), 0, 'há cadastro: o formulário do 1º administrador não pode estar montado'); };
    const entra = async (id = '9001') => { await f.waitForSelector('#vlId', { timeout: 30000 }); await f.fill('#vlId', id); await f.click('#vlOk'); await f.waitForSelector('#vlP1 input'); for (let i = 0; i < 4; i++) await f.locator('#vlP1 input').nth(i).fill('4825'[i]); await p.waitForFunction(() => !document.querySelector('.porta') && !document.body.classList.contains('vac-porta'), null, { timeout: 30000 }); };
    const espera = async (q, m) => { for (let i = 0; i < 60; i++) { if (await q()) return; await p.waitForTimeout(250); } assert.fail(m); }, temBase = () => p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'), d = await r.getDirectoryHandle('00. Bases'); try { return (await (await d.getFileHandle('portal-base.json')).getFile()).size > 0; } catch (e) { return false; } });
    await novoComputador(); assert.equal(await temBase(), false);
    /* a mesma pasta não é troca de pasta: logo depois da entrada, salvar no cadastro não pode ser recusado */
    await f.evaluate(() => { let v = Store.troca; const d0 = Store.dir; window.__recusa = []; Object.defineProperty(Store, 'troca', { configurable: true, get: () => v, set: x => { v = x; if (x) __recusa.push('troca'); } }); window.__mesmo = () => Store.dir === d0; });
    await entra(); await espera(() => perg.length > 0, 'depois da entrada a pergunta não veio sozinha'); f = await quadro(); await espera(temBase, 'a base não foi criada');
    await p.waitForTimeout(3000); assert.deepEqual(perg, [[true, true]], 'uma pergunta só: ' + JSON.stringify(perg)); assert.equal(await p.locator('.inline-alert:visible', { hasText: /entre com o seu ID|Tentar conexão/i }).count(), 0, 'o aviso não pede para entrar de novo'); assert.equal(await f.locator('#cnId').count(), 0); assert.equal(await f.evaluate(() => vacPagina.conectado() && !!Cad.D), true);
    assert.deepEqual(await f.evaluate(() => [window.__recusa, window.__mesmo?.()]), [[], true], 'a criação da base recusou edições do cadastro');
    console.log('ok pasta com cadastro e sem a base da Administração: a pergunta vem sozinha depois da entrada, sem o formulário do 1º administrador');
    entrou = 'recusa'; await novoComputador(); await entra(); await espera(() => perg.length > 0, 'a pergunta não veio'); await p.waitForTimeout(5000); assert.equal(perg.length, 1, 'recusou: não pergunta de novo sozinha'); assert.equal(await temBase(), false, 'recusou: nada é criado'); assert.equal(await (await quadro()).locator('#cnId').count(), 0);
    console.log('ok recusar a pergunta: nada é criado e ela não se repete');
    /* quem entra sem poder gravar na Administração (OPER) consulta, sem pergunta; depois entra o administrador e a pergunta vem uma vez */
    await p.evaluate(async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Nova-Ficticia'), d = await r.getDirectoryHandle('00. Bases'), h = await d.getFileHandle('vacutainer-cadastros.json'), c = JSON.parse(await (await h.getFile()).text()); c.usuarios.push({ ...c.usuarios[0], codigo: '9002', nome: 'Operador Fictício', perfil: 'OPER' }); c.rev++; const w = await h.createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    entrou = true; await novoComputador(); await entra('9002'); await p.waitForTimeout(1500);
    /* recarrega já com a sessão do OPER: a pasta é aberta por quem tem sessão e não pode gravar */
    await p.reload(); await p.evaluate(() => { location.hash = '#/portal'; }); await p.waitForTimeout(3000); f = await quadro(); await f.waitForFunction(() => window.vacPagina?.pronto()); await p.waitForTimeout(4000);
    assert.deepEqual(await f.evaluate(() => [String(vacLogin.sessao()?.id), parent.vacAppHost.canWrite('portal')]), ['9002', false]); assert.deepEqual(perg, [], 'OPER não vê a pergunta'); assert.equal(await temBase(), false); assert.equal(await f.evaluate(() => vacPagina.conectado() && !!Cad.D), true, 'a pasta fica conectada, em consulta');
    await f.evaluate(() => vacLogin.sair()); await p.waitForTimeout(1500); f = await quadro(); await entra(); await p.evaluate(() => { location.hash = '#/portal'; }); await espera(() => perg.length > 0, 'o administrador entrou e a pergunta não veio'); await espera(temBase, 'a base não foi criada'); await p.waitForTimeout(3000); assert.deepEqual(perg, [[true, true]]);
    assert.deepEqual(erros, []); console.log('ok OPER conecta em consulta, sem pergunta e sem gravar; o administrador entra em seguida e responde uma vez');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
