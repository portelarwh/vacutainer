// SESSAO-SEM-FIM (01/01/2027). Nada trava nem volta ao login por tempo: a sessão só acaba em Sair ou Trocar usuário, e a edição do cadastro só em Bloquear, Sair ou Trocar usuário.
// Na virada do turno a barra do topo pergunta "Você ainda é Fulano?" sem cobrir nem impedir nada. E uma máquina parada ou desligada, com a edição liberada, não prende as outras.
// Relógio adiantado no navegador, clique real, pasta e pessoas fictícias, sem internet.
process.env.FIXTURE_ADM_EDITA = '1';   /* perfil que edita o cadastro com a senha de edição (o Administrador edita sem ela) */
const assert = require('assert/strict'), crypto = require('crypto'), comLogin = require('./login-util.cjs'), { senha } = comLogin, { caso, fim } = comLogin.casos('sessao-sem-fim');
const SENHA = 'senha-ficticia-1', HASH = crypto.createHash('sha256').update('sal' + SENHA).digest('hex'), H = 3600e3;
const turno = (codigo, inicio, f) => ({ codigo, nome: codigo, ativo: true, vigencias: [{ de: '2020-01-01', ate: null, inicio, fim: f, dias: [0, 1, 2, 3, 4, 5, 6] }] });
const segura = c => { c.seguranca = { ...c.seguranca, salt: 'sal', senhaHash: HASH, trocar: false, editores: c.usuarios.map(u => u.nome) }; };
const muda = B => { const c = B.cad, p = (codigo, nome) => ({ codigo, nome, perfil: 'ADMIN_TESTE', ativo: true, senha: senha('4829') }); c.usuarios.push(p('7101', 'Ana Clara Fictícia'), p('7102', 'Bia Fictícia')); c.turnos = [turno('T1', '06:00', '14:30'), turno('T2', '14:30', '23:00'), turno('T3', '23:00', '06:00')]; segura(c); };
(async () => {
  /* terça, 10:00 */
  await comLogin(async X => {
    const { p, ctx, id, pin, sessao, entrou } = X; let f = await X.adm();
    const faixa = (q = p) => q.locator('.turno-faixa:visible'), passa = async ms => { await ctx.clock.fastForward(ms); await p.waitForTimeout(700); };
    /* a casca ainda pode estar posicionando a aba da Administração, o que fecha a janela: pede de novo até ela ficar */
    const pede = async g => { for (let i = 0; i < 5; i++) { await g.evaluate(() => { document.activeElement.blur(); Modal.close(true); App.show('cad'); App.render(); cadDesbloquear(); }); await p.waitForTimeout(700); if (await g.locator('#pwS').isVisible()) return; } assert.fail('a janela da senha de edição não abriu'); };
    const livre = async () => { f = await X.quadro(); await f.waitForFunction(() => Store.mode === 'pasta' && Cad.fonte === 'pasta', null, { timeout: 30000 }); await pede(f); await f.fill('#pwS', SENHA); await f.click('#pwOk'); await f.waitForFunction(() => Lock.ok(), null, { timeout: 10000 }); };
    /* entrou outra pessoa: a Administração recomeça num quadro novo (troca-pessoa) */
    const novo = async () => { await p.waitForTimeout(1500); const g = await X.quadro(); await g.waitForFunction(() => typeof Cad !== 'undefined' && Cad.fonte === 'pasta' && vacLogin.sessao(), null, { timeout: 30000 }); return g; };
    const travada = g => g.evaluate(() => !Lock.ok());
    const dentro = async m => { assert.equal(await sessao(), '7101', m); assert.equal(await p.locator('.porta').count(), 0, m); for (const q of p.frames()) assert.equal(await q.locator('.vlog').count().catch(() => 0), 0, m + ': o login voltou'); };
    await id(f, '7101'); await pin(f, '#vlP1', '4829'); await entrou('7101'); await p.evaluate(() => { location.hash = '#/portal?tab=cadastros'; }); await livre();

    await caso('no mesmo turno: sem pergunta', async () => { await passa(4 * H); await dentro('14:00'); assert.equal(await faixa().count(), 0); assert.equal(await travada(f), false); });
    await caso('virou o turno: a pergunta aparece na barra, sem cobrir, empurrar nem impedir nada; a edição continua liberada', async () => {
      const topo = () => p.evaluate(() => document.querySelector('main').getBoundingClientRect().top), antes = await topo(); await passa(H); await faixa().waitFor({ timeout: 8000 }); await dentro('15:00');
      assert.equal((await faixa().innerText()).replace(/\s+/g, ' ').trim(), 'Você ainda é Ana Fictícia? Sim Trocar'); assert.equal(await topo(), antes, 'empurrou a página'); assert.equal(await travada(f), false);
      /* título comprido na barra (Relatórios e formulários) e larguras dos dois lados do ponto em que a pergunta passa para a tira */
      for (const [w, rota] of [[1280, '#/relatorios'], [1251, '#/relatorios'], [1250, '#/relatorios'], [1024, '#/portal?tab=cadastros'], [1366, '#/portal?tab=cadastros']]) { await p.setViewportSize({ width: w, height: 768 }); await p.evaluate(h => { location.hash = h; }, rota); await p.waitForTimeout(500);
        const s = await p.evaluate(() => { const t = [...document.querySelectorAll('.turno-faixa')].find(e => e.offsetParent), a = t.getBoundingClientRect(), cruza = b => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, corta = e => e.scrollWidth > e.clientWidth + 1; return { onde: t.className.split('-').pop(), cobre: [...document.querySelectorAll('.breadcrumb,.search-trigger,.top-actions,main')].filter(e => cruza(e.getBoundingClientRect())).map(e => e.className), corta: [t, ...t.querySelectorAll('span,button,strong')].filter(e => corta(e)).map(e => e.tagName), busca: document.querySelector('.search-trigger').getBoundingClientRect().height <= 44, rola: document.documentElement.scrollWidth > innerWidth }; }); assert.deepEqual(s, { onde: w > 1250 ? 'barra' : 'tira', cobre: [], corta: [], busca: true, rola: false }, 'largura ' + w);
        if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/faixa-' + w + '.png' }); }
      f = await X.quadro();
      await p.click('.search-trigger'); await p.locator('.search-field input').waitFor({ timeout: 5000 }); await p.keyboard.press('Escape'); });
    await caso('tela estreita: uma tira abaixo da barra, botões de 44 px, sem passar da largura', async () => {
      await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(400); const r = await p.evaluate(() => { const t = document.querySelector('.turno-tira'), a = t.getBoundingClientRect(), b = document.querySelector('.topbar').getBoundingClientRect(), m = document.querySelector('main').getBoundingClientRect(); return { dentro: a.left >= 0 && a.right <= innerWidth && t.scrollWidth <= t.clientWidth, abaixo: a.top >= b.bottom - 1, antes: a.bottom <= m.top + 1, botoes: [...t.querySelectorAll('button')].map(x => { const c = x.getBoundingClientRect(); return c.width >= 44 && c.height >= 44; }) }; });
      assert.deepEqual(r, { dentro: true, abaixo: true, antes: true, botoes: [true, true] }); assert.equal(await faixa().count(), 1); if (process.env.FOTOS) await p.screenshot({ path: process.env.FOTOS + '/faixa-390.png' }); await p.setViewportSize({ width: 1366, height: 768 }); });
    await caso('Sim: some, continua fora depois de recarregar e só volta na virada seguinte', async () => {
      await faixa().getByRole('button', { name: 'Sim' }).click(); assert.equal(await faixa().count(), 0); await passa(2 * H); assert.equal(await faixa().count(), 0); await p.reload(); await entrou('7101'); f = await X.quadro(); await p.waitForTimeout(6000); assert.equal(await faixa().count(), 0, 'voltou ao recarregar'); await passa(6.5 * H); await faixa().waitFor({ timeout: 8000 }); await dentro('23:30'); });
    await caso('três dias sem nenhum toque: a mesma pessoa, a edição do cadastro ainda liberada, e ela grava', async () => {
      await passa(72 * H); await dentro('três dias depois'); f = await X.quadro(); await f.waitForFunction(() => Store.mode === 'pasta' && Cad.fonte === 'pasta', null, { timeout: 30000 }); assert.equal(await travada(f), false); await f.evaluate(() => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { zzSemPrazo: { antes: null, depois: 'sim' } }, motivo: null })); await f.waitForFunction(() => Cad.status === 'salvo' && !Cad.fila.length, null, { timeout: 30000 }); const c = await X.cad(); assert.equal(c.parametros.zzSemPrazo, 'sim'); assert.equal(c.auditoria.at(-1).por, 'Ana Clara Fictícia'); });
    await caso('Trocar: abre o login pedindo o ID; Cancelar deixa tudo como estava', async () => { await faixa().getByRole('button', { name: 'Trocar' }).click(); f = await X.quadro(); await f.locator('#vlId').waitFor({ timeout: 10000 }); await f.getByRole('button', { name: 'Cancelar' }).click(); await dentro('cancelou'); assert.equal(await travada(f), false); });
    await caso('Bloquear: bloqueia na hora, também na outra aba; a sessão continua', async () => {
      const q = await X.aba(); await entrou('7101', q); await q.evaluate(() => { location.hash = '#/portal?tab=cadastros'; }); const g = await X.quadro('Administração', q); await g.waitForFunction(() => Cad.fonte === 'pasta' && Lock.ok(), null, { timeout: 30000 });
      await f.evaluate(() => { App.show('cad'); App.render(); }); await f.locator('#cadLock').first().click(); assert.equal(await travada(f), true); await g.waitForFunction(() => !Lock.ok(), null, { timeout: 5000 }); await dentro('bloqueou'); await q.close(); });
    await caso('Trocar usuário e voltar, ou Sair e entrar de novo: a edição não volta liberada', async () => {
      await livre(); await p.click('.avatar'); f = await X.quadro(); await f.locator('#vlTroca').click(); await id(f, '7102'); await pin(f, '#vlP1', '4829'); await entrou('7102'); f = await novo(); assert.equal(await travada(f), true, 'outra pessoa');
      await livre(); await p.click('.avatar'); f = await X.quadro(); await f.locator('#vlSair').click(); await p.waitForFunction(() => !window.vacAppHost.usuario); f = await X.adm(); assert.equal(await travada(f), true, 'saiu'); await id(f, '7102'); await pin(f, '#vlP1', '4829'); await entrou('7102'); f = await novo(); assert.equal(await travada(f), true, 'a mesma pessoa entrou de novo'); });
    await caso('sessão gravada por versão anterior: vale até o prazo dela e, vencida, não volta a valer', async () => {
      const poe = ate => p.evaluate(ate => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao', s = JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify({ ...s, ate: Date.now() + ate })); }, ate);
      await poe(H); await p.reload(); await entrou('7102'); await poe(-1000); await p.reload(); await X.adm(); assert.equal(await sessao(), ''); });
    assert.deepEqual(X.erros, []);
  }, { muda, hora: '2026-11-17T10:00:00Z' });

  await caso('máquina parada, e depois desligada, com a edição liberada: a outra edita e grava o cadastro na hora, sem nada preso na pasta', async () => {
    await require('./duas-estacoes.cjs')('portal', 'Módulo Administração', async (A, B) => {
      for (const x of [A, B]) { await x.f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); await x.p.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao', s = JSON.parse(localStorage.getItem(k)); delete s.ate; localStorage.setItem(k, JSON.stringify({ ...s, em: '2026-11-14T08:00:00' })); }); await x.f.evaluate(() => { document.activeElement.blur(); cadDesbloquear(); }); await x.f.fill('#pwS', SENHA); await x.f.click('#pwOk'); await x.f.waitForFunction(() => Lock.ok() && !Cad.fila.length && Cad.status === 'salvo', null, { timeout: 20000 }); }
      const grava = async (x, v) => { await x.f.evaluate(v => Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { zzOutra: { antes: Cad.D.parametros.zzOutra ?? null, depois: v } }, motivo: null }), v); await x.f.waitForFunction(() => Cad.status === 'salvo' && !Cad.fila.length, null, { timeout: 20000 }); assert.equal((await x.p.evaluate(() => __ler('vacutainer-cadastros.json'))).parametros.zzOutra, v); };
      await grava(A, 'da A'); await B.f.evaluate(() => Cad.ler()); await grava(B, 'com a A parada');
      const nomes = await B.p.evaluate(async () => { const L = []; for await (const e of fixtureDir.values()) L.push(e.name); return L; }); assert.deepEqual(nomes.filter(n => /lock|trava|reserva|\.tmp$/i.test(n)), [], 'arquivo de trava na pasta');
      await A.p.close(); await grava(B, 'com a A desligada'); assert.deepEqual(B.erros, []);
    }, ['A', 'B'], { bases: b => segura(b.cad) }); });
  fim();
})().catch(e => { console.error(e); process.exit(1); });
