// MENU-FUNCAO (aprovado pelo responsável em 26/12/2026) · o menu e a faixa de abas mostram só o que a função usa: Operador (OPER), Liderança (LIDER) e Supervisor (SUP).
// É filtro de menu, não segurança: o que saiu do menu abre por cartão, busca, avatar e endereço, com a página e a aba abertas à vista. "Ver todas as páginas" traz o menu de antes,
// por pessoa, neste navegador. Os outros perfis, ADMIN e quem está sem sessão continuam iguais. Modo normal (não a demonstração), pasta e pessoas fictícias, clique real, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const RAIZ = path.resolve(__dirname, '../..'), SHOTS = process.env.SHOTS || '';
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const MODS = ['portal', 'oee', 'perdas', 'gel', 'paradas', 'equip', 'inic', 'projetos'], FN = ['ver', 'lancar', 'fechar', 'importar', 'exportar', 'excluir', 'configurar'];
const perm = (ver, lancar) => Object.fromEntries(MODS.map(m => [m, Object.fromEntries(FN.map(f => [f, f === 'ver' ? ver.includes(m) : lancar.includes(m) && f === 'lancar']))]));
const perfil = (codigo, paginaInicial, ver, lancar, mais) => ({ codigo, nome: 'Perfil ' + codigo, paginaInicial, permissoes: perm(ver, lancar), ativo: true, ...mais });
const PERFIS = () => [perfil('OPER', 'Produção › Tela do operador', ['portal', 'oee', 'paradas', 'inic'], ['oee', 'paradas', 'inic']), perfil('LIDER', 'Produção', MODS, ['oee', 'paradas', 'inic']), perfil('SUP', 'Portal', MODS, ['oee', 'paradas', 'inic']),
  perfil('CONSULTA', 'Portal', MODS, []), perfil('OPER2', 'Produção', MODS, ['oee'])];
const PESSOAS = { OPER: 'M-OPER', LIDER: 'M-LIDER', SUP: 'M-SUP', CONSULTA: 'M-CONSULTA', OPER2: 'M-OPER2', ADMIN: '9001' };
const HOJE = ['Visão da linha', 'Produção', 'Waste', 'Paradas', 'Linha 360°', 'Equipamentos', 'Iniciativas / Ações', 'Importações', 'Relatórios e formulários'];
const OEE_V1 = ['overview', 'launch', 'pend', 'stops', 'history', 'plan', 'sqdcp'], INI_V1 = ['resultado', 'pendencias', 'reuniao'];
// função → [menu, abas da Visão da linha, { página: abas }]; [] = uma aba só, sem faixa
const FUNCAO = {
  OPER: [['Visão da linha', 'Produção'], [], { 'Produção': ['overview', 'launch'] }],
  LIDER: [['Visão da linha', 'Produção'], ['resultado', 'pendencias', 'reuniao'], { 'Produção': ['overview', 'launch', 'pend'] }],
  SUP: [['Visão da linha', 'Iniciativas / Ações'], ['resultado', 'reuniao'], { 'Iniciativas / Ações': [] }]
};
const NAV = 'nav[aria-label="Navegação principal"]';
(async () => {
  // 0 · a tabela de páginas iniciais da casca é a do kit, e a lista por função só tem o que a V1 mostra
  const bloco = id => execFileSync(process.execPath, ['scripts/bloco.mjs', id], { cwd: RAIZ, maxBuffer: 1e9 }).toString(), app = bloco('modulo/App'), bases = bloco('comum/bases');
  const obj = (src, nome) => { const m = new RegExp('const ' + nome + ' = (\\{[\\s\\S]*?\\n\\});').exec(src); assert.ok(m, 'existe ' + nome); return new Function('return ' + m[1])(); };
  const lista = obj(app, 'MENU_FUNCAO'), v1 = obj(app, 'VISAO_V1'), onde = obj(app, 'INICIAL_ONDE'), kit = obj(bases, 'VAC_INICIAL_ALVO');
  assert.deepEqual(Object.keys(lista), ['OPER', 'LIDER', 'SUP']);
  for (const [f, L] of Object.entries(lista)) for (const [pg, abas] of Object.entries(L)) for (const a of abas) assert.ok(v1[pg].includes(a), f + ': ' + pg + ' › ' + a + ' está na V1');
  assert.deepEqual(onde, Object.fromEntries(Object.entries(kit).map(([k, [m, h]]) => [k, [m === 'portal' ? 'inicio' : m, ...(h.startsWith('aba=') ? [h.slice(4)] : [])]])), 'páginas iniciais iguais às do kit (VAC_INICIAL_ALVO)');
  console.log('ok lista por função dentro da V1; páginas iniciais iguais às do kit');

  const cache = await require('./generate-fixtures.cjs')(), html = fs.readFileSync(path.join(RAIZ, 'Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  const cad = structuredClone(cache.bases.cad), novos = PERFIS();
  cad.perfis = [...cad.perfis.filter(p => !novos.some(n => n.codigo === p.codigo)), ...novos];
  for (const [pf, codigo] of Object.entries(PESSOAS)) if (pf !== 'ADMIN') cad.usuarios.push({ codigo, nome: 'Fictício ' + pf, perfil: pf, ativo: true, paginaInicial: '(do perfil)' });
  let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1366, height: 768 } }), p = await ctx.newPage(), erros = [], url = 'http://127.0.0.1:' + srv.address().port + '/';
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.type() === 'beforeunload' ? d.accept() : d.dismiss());
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
    await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: { ...cache.bases, cad }, files });
    await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    const scope = await p.evaluate(() => vacAppHost.scope);

    const menu = () => p.$$eval(NAV + ' .nav-item', e => e.map(x => x.title));
    const faixa = () => p.$$eval('.module-tabs button', e => e.map(x => x.dataset.tabId));
    const ativo = () => p.$$eval(NAV + ' .nav-item.active', e => e.map(x => x.title).join());
    const abaAtiva = () => p.$$eval('.module-tabs button.active', e => e.map(x => x.dataset.tabId).join());
    const ate = async (ler, quer, msg) => { const q = JSON.stringify(quer); let v; for (let i = 0; i < 150; i++) { v = await ler(); if (JSON.stringify(v) === q) return; await p.waitForTimeout(100); } assert.deepEqual(v, quer, msg); };
    const pronta = nome => require('./quadro-pronto.cjs')(p, 'Módulo ' + nome);
    const ir = async nome => { await p.click(NAV + ' .nav-item[title="' + nome + '"]'); if (!['Visão da linha', 'Importações', 'Relatórios e formulários'].includes(nome)) await pronta(nome); };
    /* a pessoa entra: a sessão muda no navegador e a casca percebe em até 1 s, sem recarregar */
    const entra = async id => { await p.evaluate(([s, i]) => { const k = 'vac.app.' + s + '.'; if (!i) { localStorage.removeItem(k + 'vac.sessao'); localStorage.removeItem(k + 'vac.userId'); return; }
      localStorage.setItem(k + 'vac.userId', i); localStorage.setItem(k + 'vac.user', 'Fictício'); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id: i, ate: Date.now() + 36e5 })); }, [scope, id]);
      await p.waitForFunction(i => (window.vacAppHost.usuario?.codigo || '') === i, id, { timeout: 15000 }); await p.waitForTimeout(1300); };
    const recarrega = async (rota = '#/inicio') => { await p.evaluate(h => { history.replaceState(null, '', h); }, rota); await p.reload(); await p.waitForSelector(NAV); if (await p.locator('.porta-card').count()) await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio'); };
    const gravaCad = async (muda) => { const c = structuredClone(cad); muda(c); await p.evaluate(async t => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle('vacutainer-cadastros.json')).createWritable(); await w.write(t); await w.close(); }, JSON.stringify(c)); };
    const TODAS = '.nav-todas button', foto = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, n + '.png') }); };

    // 1 · quem não muda: sem sessão, um perfil fora dos três, um personalizado (OPER2) e ADMIN
    await entra(''); await ate(menu, [...HOJE.slice(0, 7), 'Administração', ...HOJE.slice(7)], 'sem sessão: igual a hoje'); await ate(faixa, INI_V1); assert.equal(await p.locator(TODAS).count(), 0);
    for (const pf of ['CONSULTA', 'OPER2']) { await entra(PESSOAS[pf]); await ate(menu, HOJE, pf + ': igual a hoje'); await ate(faixa, INI_V1); assert.equal(await p.locator(TODAS).count(), 0, pf + ': sem o botão'); await ir('Produção'); await ate(faixa, OEE_V1, pf + ': Produção igual a hoje'); await ir('Visão da linha'); }
    await entra(PESSOAS.ADMIN); await ate(menu, ['Visão da linha', 'Produção', 'Waste', 'Gestão de Gel', 'Paradas', 'Linha 360°', 'Equipamentos', 'Iniciativas / Ações', 'Projetos', 'Administração', 'Importações', 'Relatórios e formulários', 'Saúde dos dados'], 'ADMIN vê tudo'); assert.equal(await p.locator(TODAS).count(), 0);
    console.log('ok sem sessão, CONSULTA, perfil personalizado e ADMIN: menu igual a hoje, sem botão novo');

    // 2 · os três perfis: menu, abas e clique em cada item
    for (const [pf, [itens, ini, abas]] of Object.entries(FUNCAO)) {
      await entra(PESSOAS[pf]); await ate(menu, itens, pf + ': menu da função'); await ate(faixa, ini, pf + ': abas da Visão da linha'); await foto('1366-' + pf);
      assert.equal(await p.$$eval(NAV + ' .nav-group', g => g.filter(x => !x.querySelector('.nav-item')).length), 0, pf + ': nenhum grupo vazio');
      for (const [pg, L] of Object.entries(abas)) { await ir(pg); await ate(faixa, L, pf + ': abas de ' + pg); assert.equal(await ativo(), pg); for (const a of L) { await p.click('.module-tabs button[data-tab-id="' + a + '"]'); await ate(abaAtiva, a); assert.deepEqual(await faixa(), L, 'trocar entre abas da função não muda a faixa'); } }
      await ir('Visão da linha');
    }
    console.log('ok OPER, LIDER e SUP: menu e abas da função; cada item e aba abre com clique');

    // 3 · o que saiu do menu continua abrindo, com a página e a aba à vista
    await entra(PESSOAS.LIDER); await ate(menu, FUNCAO.LIDER[0]);
    await p.keyboard.press('Control+k'); await p.fill('.search-field input', 'waste'); await p.click('.search-results button:has-text("Waste")'); await pronta('Waste');
    await ate(menu, ['Visão da linha', 'Produção', 'Waste'], 'pela busca: a página aberta aparece no menu'); assert.equal(await ativo(), 'Waste'); await ate(faixa, ['painel', 'comp'], 'página fora do menu mostra as abas de hoje'); await foto('1366-LIDER-na-Waste');
    await ir('Visão da linha'); await ate(menu, FUNCAO.LIDER[0], 'ao sair, o menu volta ao da função');
    const alvo = await p.evaluate(() => { const c = [...document.querySelectorAll('#conteudo button, #conteudo a')].filter(e => e.getClientRects().length && /parada/i.test(e.textContent + ' ' + (e.getAttribute('aria-label') || ''))); if (c[0]) c[0].dataset.alvo = '1'; return c.length; });
    assert.ok(alvo, 'a Visão da linha tem cartão de Paradas'); await p.click('[data-alvo]'); await pronta('Paradas'); await ate(ativo, 'Paradas', 'pelo cartão');
    await p.goBack(); await ate(menu, FUNCAO.LIDER[0], 'Voltar do navegador');
    for (const [rota, item, aba] of [['#/gel', 'Gestão de Gel', ''], ['#/equip?tab=os', 'Equipamentos', 'os'], ['#/oee?tab=history', 'Produção', 'history'], ['#/oee?tab=config', 'Produção', 'config'], ['#/inicio?tab=pendencias', 'Visão da linha', 'pendencias'], ['#/relatorios?tab=formularios', 'Relatórios e formulários', 'formularios'], ['#/importacoes', 'Importações', ''], ['#/saude', 'Saúde dos dados', '']]) {
      await p.evaluate(h => { location.hash = h; }, rota); await ate(ativo, item, rota + ': o menu diz onde a pessoa está'); if (aba) await ate(abaAtiva, aba, rota + ': a faixa diz em que aba'); }
    await p.evaluate(() => { location.hash = '#/oee?tab=history'; }); await ate(faixa, ['overview', 'launch', 'pend', 'history']); await p.click('.module-tabs button[data-tab-id="launch"]'); await ate(faixa, FUNCAO.LIDER[2]['Produção'], 'ao sair da aba, ela deixa a faixa');
    await recarrega('#/paradas?tab=pareto'); await ate(ativo, 'Paradas', 'recarregar numa página fora do menu'); await ate(abaAtiva, 'pareto');
    await p.click('.avatar'); await ate(ativo, 'Administração', 'avatar: login e conta própria continuam abrindo'); await recarrega();
    console.log('ok busca, cartão, Voltar, endereço, recarregar e avatar abrem o que saiu do menu, com o lugar à vista');

    // 4 · "Ver todas as páginas": teclado, por pessoa, fica ao recarregar, e volta
    await ate(menu, FUNCAO.LIDER[0]); assert.equal((await p.textContent(TODAS)).trim(), 'Ver todas as páginas'); assert.ok(await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && r.height >= 40; }, TODAS), 'botão à vista');
    await p.focus(NAV + ' .nav-item:last-child'); await p.locator(NAV + ' .nav-item').last().focus(); await p.keyboard.press('Tab'); assert.ok(await p.evaluate(s => document.activeElement === document.querySelector(s), TODAS), 'o Tab chega ao botão depois do último item');
    await p.keyboard.press('Enter'); await ate(menu, HOJE, 'menu de hoje, inteiro'); await ate(faixa, INI_V1); assert.ok(await p.evaluate(s => document.activeElement === document.querySelector(s), TODAS), 'o foco fica no botão'); assert.equal((await p.textContent(TODAS)).trim(), 'Ver só a minha função');
    assert.ok(await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.bottom <= innerHeight; }, TODAS), 'botão à vista também com o menu cheio'); await foto('1366-LIDER-todas');
    await recarrega(); await ate(menu, HOJE, 'a escolha fica ao recarregar'); await ir('Produção'); await ate(faixa, OEE_V1); await ir('Visão da linha');
    await entra(PESSOAS.SUP); await ate(menu, FUNCAO.SUP[0], 'outra pessoa no mesmo navegador: o menu da função dela');
    await entra(PESSOAS.LIDER); await ate(menu, HOJE, 'a escolha era da primeira'); await p.click(TODAS); await ate(menu, FUNCAO.LIDER[0]); await recarrega(); await ate(menu, FUNCAO.LIDER[0], 'voltou e ficou');
    await p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (/menuTodas/.test(k)) throw new DOMException('cheio', 'QuotaExceededError'); return s.call(this, k, v); }; });
    await p.click(TODAS); await ate(menu, HOJE, 'navegador que recusa guardar: vale nesta tela'); await recarrega(); await ate(menu, FUNCAO.LIDER[0]);
    console.log('ok Ver todas as páginas: teclado, recarregar, troca de pessoa e navegador que recusa guardar');

    // 5 · permissão, página inicial da pessoa, quem edita o cadastro e visão completa
    await gravaCad(c => { const u = c.usuarios.find(x => x.codigo === 'M-LIDER'), o = c.perfis.find(x => x.codigo === 'OPER'), s = c.perfis.find(x => x.codigo === 'SUP'); u.paginaInicial = 'Gestão de Gel › Operação'; o.permissoes.oee.ver = false; s.assuntos = { turnos: 'editar' }; });
    await recarrega(); await ate(menu, ['Visão da linha', 'Produção', 'Gestão de Gel'], 'a página inicial da pessoa sempre aparece'); await ir('Gestão de Gel'); await ate(async () => (await faixa()).includes('op'), true, 'com a aba inicial dela');
    // com "todas" ligada nada do menu curto some: a página inicial, a aberta e a aba aberta continuam à vista
    const comGel = [...HOJE.slice(0, 3), 'Gestão de Gel', ...HOJE.slice(3)]; await p.click(TODAS); await ate(menu, comGel, '"todas" mantém a página inicial, aberta'); assert.equal(await ativo(), 'Gestão de Gel'); await ate(async () => (await faixa()).includes('op'), true, '"todas" mantém a aba inicial');
    await ir('Visão da linha'); await ate(menu, comGel, '"todas" mantém a página inicial, fechada');
    await p.evaluate(() => { location.hash = '#/saude'; }); await ate(menu, [...comGel, 'Saúde dos dados'], '"todas" mostra a página aberta fora da V1');
    await p.evaluate(() => { location.hash = '#/oee?tab=config'; }); await ate(faixa, [...OEE_V1.slice(0, 6), 'config', 'sqdcp'], '"todas" mostra a aba aberta fora da V1'); await ate(abaAtiva, 'config');
    await ir('Visão da linha'); await p.click(TODAS); await ate(menu, ['Visão da linha', 'Produção', 'Gestão de Gel']);
    await entra(PESSOAS.OPER); await ate(menu, ['Visão da linha'], 'página sem permissão não aparece, nem sendo a inicial');
    await entra(PESSOAS.SUP); await ate(menu, ['Visão da linha', 'Iniciativas / Ações', 'Administração'], 'quem edita o cadastro continua com a Administração');
    await gravaCad(c => { c.perfis.find(x => x.codigo === 'SUP').visao = 'completa'; c.usuarios.find(x => x.codigo === 'M-LIDER').paginaInicial = 'Produção › Plano do mês'; });
    await recarrega(); await ate(async () => (await menu()).length, 13, 'perfil com visao completa continua vendo tudo');
    await entra(PESSOAS.LIDER); await ir('Produção'); await ate(faixa, ['overview', 'launch', 'pend', 'plan'], 'a aba inicial da pessoa sempre aparece');
    await gravaCad(() => { }); console.log('ok permissão, página inicial, edição do cadastro e visão completa');

    // 6 · menu recolhido, 360 px e tema escuro
    await recarrega(); await p.click('.sidebar-collapse'); await p.waitForTimeout(400); const rec = await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(); return { l: r.left, d: r.right, nome: e.getAttribute('aria-label'), icone: !!e.querySelector('svg')?.getClientRects().length }; }, TODAS);
    assert.ok(rec.l >= 0 && rec.d <= 64 && rec.nome === 'Ver todas as páginas' && rec.icone, 'recolhido: só o ícone, com nome: ' + JSON.stringify(rec)); await foto('1366-recolhido'); await p.click(TODAS); await ate(menu, HOJE); await p.click(TODAS); await p.click('.sidebar-collapse');
    await p.click('[aria-label="Alternar tema"]'); await p.waitForTimeout(400); await foto('1366-LIDER-escuro');
    await p.setViewportSize({ width: 360, height: 740 }); await p.click('[aria-label="Abrir menu"]'); await p.waitForTimeout(400); await foto('360-LIDER-escuro');
    const cel = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { l: r.left, d: r.right, b: r.bottom, h: r.height, sobra: document.documentElement.scrollWidth - innerWidth }; }, TODAS); assert.ok(cel.l >= 0 && cel.d <= 360 && cel.b <= 740 && cel.h >= 44 && cel.sobra <= 0, '360 px: ' + JSON.stringify(cel));
    await p.click(TODAS); await ate(menu, HOJE); assert.ok(await p.locator('.sidebar.open').count(), 'o menu continua aberto depois do toque'); await foto('360-LIDER-todas'); await p.click(TODAS); await p.click(NAV + ' .nav-item[title="Produção"]'); await ate(faixa, FUNCAO.LIDER[2]['Produção']); await foto('360-LIDER-producao');
    console.log('ok menu recolhido, 360 px e tema escuro');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('menu-funcao: ok');
  } catch (e) { console.error('FALHA menu-funcao:', e.stack || e); process.exitCode = 1; }
  finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error('FALHA menu-funcao:', e.stack || e); process.exitCode = 1; });
