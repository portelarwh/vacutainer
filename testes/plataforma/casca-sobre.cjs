// Entrega 4 · Ficha do equipamento › Mapa · Task 1 (22/12/2026): a casca mostra o quadro já existente de um módulo (Linha 360°)
// fixo por cima do módulo ativo (Equipamentos), sem segundo iframe e sem mover o iframe no DOM. Confere abrir, fechar (botão, Esc,
// Voltar do navegador, menu, motivo pedido pelo módulo), clique duplo, redesenho por baixo, perfil sem acesso, falha e demora do
// quadro (condição 2), histórico/ouvintes/quadros estáveis em 10 ciclos (condição 5), foco preso, título acessível, Fechar com 44 px
// e 360x640 com DejaVu (condição 6). Dados fictícios (demonstração); sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos', HASH = 'foco=EQ02&sobre=1';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novo = async (viewport, init) => {
      const ctx = await browser.newContext({ viewport });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      /* ouvintes da janela da casca: conta os que entram e saem (condição 5) */
      await ctx.addInitScript(() => { if (window !== top) return; const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener; window.__ouv = 0;
        EventTarget.prototype.addEventListener = function (...a) { if (this === window || this === document) window.__ouv++; return add.apply(this, a); };
        EventTarget.prototype.removeEventListener = function (...a) { if (this === window || this === document) window.__ouv--; return rem.apply(this, a); }; });
      if (init) await ctx.addInitScript(init);
      const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
      await page.goto(base + '/?demo=1#/equip');
      const f = await require('./quadro-pronto.cjs')(page, EQUIP);
      await f.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function', null, { timeout: 60000 });
      await f.evaluate(() => { window.__fechou = []; window.vacAoFecharSobre = id => window.__fechou.push(id); });
      return { ctx, page, f };
    };
    const sobre = p => p.evaluate(() => window.vacAppHost.sobre());
    const abrir = (p, hash = HASH) => p.evaluate(h => window.vacAppHost.sobrepor('linha', h, 'equip'), hash);
    const quadros = p => p.locator('iframe[title^="Módulo"]').count();
    const linhaPronta = async p => (await p.locator('.module-sobre iframe[title="' + LINHA + '"]:not(.abrindo)').elementHandle({ timeout: 60000 })).contentFrame();
    const fechada = async p => { await p.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 8000 }); };
    const equipInerte = p => p.evaluate(t => { const s = document.querySelector('iframe[title="' + t + '"]').closest('section'); return { inert: s.inert, hidden: s.hidden }; }, EQUIP);
    const toast = p => p.locator('.toast').textContent({ timeout: 8000 });

    // 1) abrir: o quadro da Linha 360° fica fixo por cima da área de conteúdo, abaixo do topo; o Equipamentos continua no DOM, inerte
    let { ctx, page, f } = await novo({ width: 1440, height: 1000 });
    const h0 = await page.evaluate(() => history.length);
    await page.evaluate(() => window.scrollTo(0, 240)); await page.waitForTimeout(300);
    const y0 = await page.evaluate(() => Math.round(scrollY));
    /* botão de origem com atributo data-* (sobrevive ao render() do passo 4 pelo seletor, como o botão Mapa) */
    await f.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.offsetParent && !x.id && [...x.attributes].some(a => a.name.startsWith('data-')));
      window.__sel = 'button' + [...b.attributes].filter(a => a.name.startsWith('data-')).map(a => '[' + a.name + '="' + CSS.escape(a.value) + '"]').join(''); b.focus(); });
    assert.equal(await abrir(page), true, 'sobrepor devolve true');
    const fl = await linhaPronta(page);
    await fl.waitForFunction(() => typeof App !== 'undefined' && App.tab === 'mapa' && App.eqDest === 'EQ02', null, { timeout: 15000 });   /* a Linha 360° recebeu a rota de foco */
    assert.deepEqual(await sobre(page), { id: 'linha', hash: HASH, origem: 'equip' }, 'vacAppHost.sobre()');
    const geo = await page.evaluate(() => { const s = document.querySelector('.module-sobre'), r = s.getBoundingClientRect(), t = document.querySelector('.topbar').getBoundingClientRect(), m = document.querySelector('.main-shell').getBoundingClientRect(), i = s.querySelector('iframe').getBoundingClientRect();
      return { pos: getComputedStyle(s).position, top: r.top, left: r.left, right: r.right, bottom: r.bottom, tb: t.bottom, ml: m.left, w: t.right, h: innerHeight, ih: i.height, role: s.getAttribute('role'), modal: s.getAttribute('aria-modal'), rotulo: document.getElementById(s.getAttribute('aria-labelledby') || '-')?.textContent || '' }; });
    assert.equal(geo.pos, 'fixed', 'quadro sobreposto é fixo');
    assert.ok(Math.abs(geo.top - geo.tb) <= 1 && Math.abs(geo.left - geo.ml) <= 1 && Math.abs(geo.right - geo.w) <= 1 && Math.abs(geo.bottom - geo.h) <= 1, 'cobre a área de conteúdo abaixo do topo: ' + JSON.stringify(geo));
    assert.ok(geo.ih > geo.h * 0.6, 'o quadro ocupa a altura: ' + geo.ih);
    assert.equal(geo.role, 'dialog'); assert.equal(geo.modal, 'true'); assert.match(geo.rotulo, /Mapa/, 'título acessível (aria-labelledby) diz Mapa');
    assert.deepEqual(await equipInerte(page), { inert: true, hidden: false }, 'Equipamentos no DOM, inerte e sem hidden');
    assert.equal(await quadros(page), 2, 'um quadro por módulo: Equipamentos e Linha 360°');
    const fechar = page.locator('.module-sobre .sobre-fechar');
    assert.match(await fechar.textContent(), /Fechar/);
    const bf = await fechar.boundingBox(); assert.ok(bf.width >= 44 && bf.height >= 44, 'Fechar com 44 px: ' + JSON.stringify(bf));
    console.log('ok abrir: Linha 360° fixa por cima, abaixo do topo; Equipamentos inerte; um quadro por módulo');

    // 2) sobrepor de novo com o mesmo hash: uma sobreposição só
    assert.equal(await abrir(page), false, 'mesmo id e hash: false');
    assert.equal(await page.locator('.module-sobre').count(), 1); assert.equal(await quadros(page), 2);
    console.log('ok sobrepor repetido: uma sobreposição');

    // 3) foco preso: Tab do Fechar vai ao quadro; Shift+Tab do Fechar vai ao quadro (sentinela); sair do quadro pelo fim volta ao Fechar
    await fechar.focus(); await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.title), LINHA, 'Shift+Tab no Fechar fica no quadro');
    await fechar.focus(); await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.title), LINHA, 'Tab no Fechar vai ao quadro');
    await page.evaluate(() => document.querySelector('.module-sobre .sobre-sentinela:last-of-type').focus());
    assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('sobre-fechar')), 'saindo do quadro pelo fim, volta ao Fechar');
    console.log('ok foco preso na sobreposição (barra e quadro)');

    // 4) redesenho do Equipamentos por baixo: a sobreposição continua aberta e o foco não vai para trás dela
    await fechar.focus(); await f.evaluate(() => render()); await page.waitForTimeout(400);
    assert.ok(await sobre(page), 'continua aberta depois do render()');
    assert.ok(await page.evaluate(() => !!document.activeElement?.closest('.module-sobre')), 'foco continua na sobreposição');
    console.log('ok redesenho do Equipamentos não fecha a sobreposição');

    // 5) clique duplo em Fechar: um fechamento; volta ao Equipamentos no mesmo ponto, com o foco no botão que abriu
    await fechar.dblclick(); await fechada(page); await page.waitForTimeout(500);
    assert.deepEqual(await f.evaluate(() => window.__fechou), ['linha'], 'vacAoFecharSobre chamado uma vez');
    assert.deepEqual(await equipInerte(page), { inert: false, hidden: false }, 'Equipamentos volta sem inert');
    assert.match(await page.evaluate(() => location.hash), /^#\/equip/, 'continua em #/equip');
    assert.equal(await page.evaluate(() => Math.round(scrollY)), y0, 'rolagem da janela é a de antes');
    assert.ok(await f.evaluate(() => !!document.activeElement?.matches(window.__sel)), 'foco volta ao botão que abriu (redesenhado: pelo seletor)');
    assert.ok(await page.locator('iframe[title="' + LINHA + '"]').evaluate(i => !!i.closest('section').hidden), 'quadro da Linha 360° volta a ficar escondido');
    assert.equal(await quadros(page), 2, 'o quadro da Linha 360° é reaproveitado');
    assert.ok(await page.evaluate(() => history.length) <= h0 + 1, 'fechar tira a entrada da sobreposição (no máximo uma a mais que ao abrir a página)');
    console.log('ok clique duplo em Fechar: um fechamento, mesmo ponto, foco no botão de origem');

    // 6) Esc na barra fecha; Esc pedido pela Linha 360° (fecharSobre) fecha; motivo vira aviso
    await abrir(page); await linhaPronta(page); await fechar.focus(); await page.keyboard.press('Escape'); await fechada(page);
    console.log('ok Esc na barra fecha');
    await abrir(page); let fl2 = await linhaPronta(page); await fl2.evaluate(() => parent.vacAppHost.fecharSobre()); await fechada(page);
    console.log('ok Esc pedido pela Linha 360° (fecharSobre) fecha');
    await abrir(page); fl2 = await linhaPronta(page); await fl2.evaluate(() => parent.vacAppHost.fecharSobre('Base da Linha 360° mais nova que este aplicativo.')); await fechada(page);
    assert.match(await toast(page), /mais nova que este aplicativo/, 'o motivo aparece no aviso');
    console.log('ok fecharSobre(motivo): fecha e mostra o motivo');

    // 7) Voltar do navegador com a sobreposição aberta: fecha e continua no Equipamentos (um passo só)
    await abrir(page); await linhaPronta(page);
    await page.evaluate(() => history.back()); await fechada(page); await page.waitForTimeout(300);
    assert.match(await page.evaluate(() => location.hash), /^#\/equip/, 'Voltar fecha e fica no Equipamentos');
    assert.ok(await page.locator('iframe[title="' + EQUIP + '"]').isVisible(), 'Equipamentos visível');
    console.log('ok Voltar do navegador fecha a sobreposição e fica no Equipamentos');

    // 7b) o Equipamentos redesenha dentro de vacAoFecharSobre (síncrono e por promessa): o foco volta ao botão que abriu, depois do redesenho
    const focoNoBotao = () => f.evaluate(() => !!document.activeElement?.matches(window.__sel) && document.activeElement.isConnected);
    for (const modo of ['sincrono', 'promessa']) {
      await f.evaluate(m => { window.__redesenhou = 0; window.vacAoFecharSobre = id => { window.__fechou.push(id);
        if (m === 'sincrono') { render(); window.__redesenhou++; return; }
        return new Promise(ok => setTimeout(() => { render(); window.__redesenhou++; ok(); }, 300)); }; document.querySelector(window.__sel).focus(); }, modo);
      await abrir(page); await linhaPronta(page); await fechar.click(); await fechada(page);
      await f.waitForFunction(() => window.__redesenhou === 1, null, { timeout: 5000 }); await page.waitForTimeout(400);
      assert.ok(await focoNoBotao(), 'foco no botão que abriu depois do redesenho (' + modo + ')');
      assert.equal(await page.evaluate(t => document.activeElement?.title, EQUIP), EQUIP);
      console.log('ok foco devolvido depois do redesenho em vacAoFecharSobre (' + modo + ')');
    }
    await f.evaluate(() => { window.vacAoFecharSobre = id => window.__fechou.push(id); });

    // 7c) com a sobreposição aberta, conexão ou período que mudam não reentregam a rota; hash novo entrega uma vez; ao fechar, vacAoSairSobre() uma vez no quadro sobreposto
    await abrir(page); let fs = await linhaPronta(page); await page.waitForTimeout(400);
    await fs.evaluate(() => { window.__ir = []; window.__saiu = 0; const o = window.vacPagina.ir; window.vacPagina.ir = (...a) => { window.__ir.push(a[1] || ''); return o.apply(window.vacPagina, a); }; window.vacAoSairSobre = () => { window.__saiu++; }; });
    for (const c of [true, false, true]) { await page.evaluate(c => window.vacAppHost.status('linha', { ready: true, pending: false, connected: c }), c); await page.waitForTimeout(150); }
    await page.waitForTimeout(2200);   /* o módulo também se informa a cada 1,8 s */
    assert.deepEqual(await fs.evaluate(() => window.__ir), [], 'conexão que muda não reentrega a rota');
    assert.equal(await page.evaluate(() => window.vacAppHost.sobrepor('linha', 'foco=EQ03&sobre=1', 'equip')), true, 'hash novo troca a rota');
    await fs.waitForFunction(() => window.__ir.length === 1, null, { timeout: 5000 }); await page.waitForTimeout(400);
    assert.deepEqual(await fs.evaluate(() => window.__ir), ['#foco=EQ03&sobre=1'], 'hash novo entregue uma vez');
    await fechar.dblclick(); await fechada(page); await page.waitForTimeout(400);
    assert.equal(await fs.evaluate(() => window.__saiu), 1, 'vacAoSairSobre uma vez no quadro sobreposto');
    console.log('ok rota entregue uma vez por hash; vacAoSairSobre ao fechar');

    // 7d) entrada criada dentro do quadro (location.hash na Linha 360°): Fechar e Voltar continuam um passo por vez, sem sair de #/equip nem pular módulo
    await abrir(page); fs = await linhaPronta(page);
    await fs.evaluate(() => { location.hash = '#aba=config'; }); await page.waitForTimeout(300);
    await fechar.click(); await fechada(page); await page.waitForTimeout(500);
    assert.match(await page.evaluate(() => location.hash), /^#\/equip/, 'Fechar com entrada do quadro fica em #/equip');
    assert.equal(await page.evaluate(() => !!history.state?.vacSobre), false, 'a entrada da sobreposição saiu');
    await abrir(page); fs = await linhaPronta(page);
    await fs.evaluate(() => { location.hash = '#aba=config'; }); await page.waitForTimeout(300);
    await page.evaluate(() => history.back()); await page.waitForTimeout(600);
    assert.ok(await sobre(page), '1º Voltar desfaz só a entrada do quadro');
    await page.evaluate(() => history.back()); await fechada(page); await page.waitForTimeout(300);
    assert.match(await page.evaluate(() => location.hash), /^#\/equip/, '2º Voltar fecha e fica em #/equip');
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Paradas"]').click(); await page.waitForFunction(() => location.hash.startsWith('#/paradas'), null, { timeout: 5000 });
    await page.evaluate(() => history.back()); await page.waitForFunction(() => location.hash.startsWith('#/equip'), null, { timeout: 5000 });
    assert.equal(await page.locator('.module-sobre').count(), 0);
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Equipamentos"]').click(); await page.waitForTimeout(300);
    console.log('ok entrada criada dentro do quadro: Fechar e Voltar um passo por vez, sem pular módulo');

    // 8) 10 ciclos de abrir e fechar: histórico, quadros e ouvintes não acumulam; cada fechamento avisa uma vez
    await f.evaluate(() => { window.__fechou = []; });
    const h1 = await page.evaluate(() => history.length), q1 = await quadros(page);
    await abrir(page); await linhaPronta(page); await fechar.click(); await fechada(page); await page.waitForTimeout(2000);   /* o Voltar repõe a rolagem por até 1,5 s (ouvintes temporários) */
    const ref = await page.evaluate(() => ({ h: history.length, o: window.__ouv }));
    for (let i = 0; i < 10; i++) { await abrir(page); await page.locator('.module-sobre').waitFor(); if (i % 2) await fechar.click(); else await page.evaluate(() => history.back()); await fechada(page); }
    await page.waitForTimeout(2000);
    const dep = await page.evaluate(() => ({ h: history.length, o: window.__ouv }));
    assert.equal(dep.h, ref.h, 'history.length estável');
    assert.ok(dep.h <= h1 + 1, 'no máximo uma entrada a mais que antes dos ciclos: ' + h1 + ' → ' + dep.h);
    assert.equal(dep.o, ref.o, 'ouvintes da janela não acumulam');
    assert.equal(await quadros(page), q1, 'quadros não acumulam');
    assert.equal((await f.evaluate(() => window.__fechou)).length, 11, 'um aviso por fechamento');
    assert.match(await page.evaluate(() => location.hash), /^#\/equip/);
    console.log('ok 10 ciclos: histórico, ouvintes e quadros estáveis');

    // 9) navegar pelo menu com a sobreposição aberta: fecha e a página nova abre normal; Voltar volta ao Equipamentos (não pula módulo)
    await abrir(page); await linhaPronta(page);
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Paradas"]').click();
    await fechada(page); await page.waitForFunction(() => location.hash.startsWith('#/paradas'));
    await require('./quadro-pronto.cjs')(page, 'Módulo Paradas');
    assert.ok(await page.locator('iframe[title="Módulo Paradas"]').isVisible(), 'Paradas aberta normal');
    await page.evaluate(() => history.back()); await page.waitForFunction(() => location.hash.startsWith('#/equip'), null, { timeout: 8000 });
    assert.equal(await page.locator('.module-sobre').count(), 0, 'Voltar não reabre a sobreposição');
    console.log('ok menu fecha a sobreposição; Voltar volta ao Equipamentos');

    // 10) abrir a Linha 360° pelo menu depois de fechar: página normal, sem barra da sobreposição
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Linha 360°"]').click();
    await page.waitForFunction(() => location.hash.startsWith('#/linha'));
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.module-sobre, .sobre-barra').count(), 0, 'sem barra de sobreposição');
    assert.notEqual(await page.locator('iframe[title="' + LINHA + '"]').evaluate(i => getComputedStyle(i.closest('section')).position), 'fixed', 'quadro normal (não fixo)');
    console.log('ok Linha 360° pelo menu: página normal');

    // 11) falha do quadro (erro informado pelo módulo): diz o motivo e fecha
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Equipamentos"]').click(); await page.waitForFunction(() => location.hash.startsWith('#/equip'));
    await abrir(page); await linhaPronta(page);
    await page.evaluate(() => window.vacAppHost.status('linha', { ready: true, pending: false, connected: false, error: 'O módulo não respondeu.' }));
    await fechada(page); assert.match(await toast(page), /não respondeu/, 'motivo do erro no aviso');
    console.log('ok erro do quadro: a sobreposição diz o motivo e fecha');

    // 12) perfil sem acesso à Linha 360°: false, nada aparece e o aviso diz por quê
    await page.evaluate(() => { const st = window.vacDemoHost.storage, k = [...Array(st.length).keys()].map(i => st.key(i)).find(x => /base\.\w+$/.test(x)), pre = k ? k.replace(/base\.\w+$/, '') : 'vac.demo.';
      const c = JSON.parse(JSON.stringify(window.vacAppHost.cadastro)); for (const p of c.perfis) p.permissoes = { ...p.permissoes, linha: { ver: false } }; st.setItem(pre + 'base.cad', JSON.stringify(c)); });
    await page.waitForFunction(() => !document.querySelector('nav[aria-label="Navegação principal"] button[aria-label="Linha 360°"]'), null, { timeout: 8000 });
    assert.equal(await abrir(page), false, 'perfil sem a Linha 360°: false');
    assert.equal(await page.locator('.module-sobre').count(), 0, 'nada aparece');
    assert.match(await toast(page), /perfil/i, 'o aviso diz por quê');
    console.log('ok perfil sem acesso: sobrepor devolve false e nada aparece');
    await ctx.close();

    // 12b) sem a API Navigation: Fechar com entrada criada dentro do quadro não trava a navegação da casca (guarda de 1 s)
    ({ ctx, page, f } = await novo({ width: 1280, height: 900 }, () => { if (window === top) Object.defineProperty(window, 'navigation', { value: undefined, configurable: true }); }));
    assert.equal(await page.evaluate(() => window.navigation), undefined);
    await abrir(page); let fn = await linhaPronta(page);
    await fn.evaluate(() => { location.hash = '#aba=config'; }); await page.waitForTimeout(300);
    await page.locator('.module-sobre .sobre-fechar').click(); await fechada(page);
    await page.locator('nav[aria-label="Navegação principal"] button[aria-label="Paradas"]').click();
    await page.waitForFunction(() => location.hash.startsWith('#/paradas'), null, { timeout: 4000 });
    await page.evaluate(() => history.back()); await page.waitForFunction(() => location.hash.startsWith('#/equip'), null, { timeout: 5000 });
    assert.equal(await page.locator('.module-sobre').count(), 0);
    console.log('ok sem a API Navigation: a navegação da casca segue depois de fechar');
    await ctx.close();

    // 13) 360x640 com DejaVu: a barra cabe sem rolagem lateral, Fechar com 44 px; a sobreposição cobre a largura
    ({ ctx, page, f } = await novo({ width: 360, height: 640 }, () => { if (window !== top) return; document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = "*{font-family:'DejaVu Sans'!important}"; document.head.appendChild(s); }); }));
    await abrir(page); await linhaPronta(page);
    const m = await page.evaluate(() => { const s = document.querySelector('.module-sobre'), b = s.querySelector('.sobre-barra'), x = s.querySelector('.sobre-fechar').getBoundingClientRect(), r = s.getBoundingClientRect();
      return { bsw: b.scrollWidth, bcw: b.clientWidth, dsw: document.documentElement.scrollWidth, w: innerWidth, fx: x.right, fw: x.width, fh: x.height, l: r.left, rr: r.right, fonte: getComputedStyle(b.querySelector('h2')).fontFamily, tr: document.querySelector('.topbar').getBoundingClientRect().right }; });
    assert.match(m.fonte, /DejaVu/); assert.ok(m.bsw <= m.bcw, 'barra sem rolagem lateral: ' + JSON.stringify(m));
    assert.ok(m.dsw <= m.w, 'página sem rolagem lateral'); assert.ok(m.fx <= m.w && m.fw >= 44 && m.fh >= 44, 'Fechar visível e com 44 px');
    assert.ok(m.l <= 0.5 && Math.abs(m.rr - m.tr) <= 1, 'cobre a largura da tela (até a borda do topo): ' + JSON.stringify(m));
    await page.locator('.module-sobre .sobre-fechar').click(); await fechada(page);
    console.log('ok 360x640 com DejaVu: barra cabe, Fechar com 44 px');
    await ctx.close();

    // 14) quadro que não abre (condição 2): enquanto abre, diz "Preparando"; passado o prazo, fecha e diz o motivo
    ({ ctx, page, f } = await novo({ width: 1280, height: 900 }, () => { try { if (window !== top && window.frameElement?.title === 'Módulo Linha 360°') Object.defineProperty(window, 'vacPagina', { configurable: false, get: () => undefined, set: () => {} }); } catch (e) { } }));
    await abrir(page); await page.locator('.module-sobre').waitFor();
    assert.match(await page.locator('.module-sobre').textContent(), /Preparando/, 'não fica em branco enquanto abre');
    await fechada(page).catch(() => {}); await page.waitForFunction(() => !document.querySelector('.module-sobre'), null, { timeout: 25000 });
    assert.match(await toast(page), /não abriu/, 'motivo da demora no aviso');
    assert.deepEqual(await equipInerte(page), { inert: false, hidden: false }, 'Equipamentos volta a responder');
    console.log('ok quadro que não abre: a sobreposição diz o motivo e fecha');
    await ctx.close();

    // rodada final (D): em 1440 px, com e sem barra de rolagem visível, o topo e a sobreposição vão até a borda e nada embaixo muda de largura
    for (const barra of [false, true]) {
      const b2 = barra ? await chromium.launch(require('./chromium.cjs')({ ignoreDefaultArgs: ['--hide-scrollbars'] })) : browser;
      const ctx = await b2.newContext({ viewport: { width: 1440, height: barra ? 500 : 1000 } });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message));
      await page.goto(base + '/?demo=1#/equip?tab=equip');
      const f = await require('./quadro-pronto.cjs')(page, EQUIP);
      await f.waitForFunction(() => typeof App !== 'undefined' && App.tab === 'equip' && !!document.querySelector('.ficha'), null, { timeout: 60000 });
      await page.waitForTimeout(1500);
      const med = () => page.evaluate(() => { const R = e => e ? e.getBoundingClientRect() : null, tb = document.querySelector('.topbar'), so = document.querySelector('.module-sobre');
        return { w: innerWidth, barra: innerWidth - document.documentElement.clientWidth, topo: Math.round(R(tb).right), conteudo: [...tb.children].map(c => Math.round(R(c).right)).join(','),
          equip: Math.round(R(document.querySelector('iframe[title="Módulo Equipamentos"]')).width), sobre: so ? Math.round(R(so).right) : null }; });
      const m0 = await med();
      if (barra) assert.ok(m0.barra > 0, 'a página tem barra de rolagem visível: ' + JSON.stringify(m0));
      await abrir(page); await page.locator('.module-sobre iframe:not(.abrindo)').waitFor({ timeout: 60000 }); await page.waitForTimeout(800);
      const m1 = await med();
      assert.equal(m1.sobre, m1.w, 'a sobreposição vai até a borda: ' + JSON.stringify(m1));
      assert.equal(m1.topo, m1.w, 'o topo vai até a borda: ' + JSON.stringify(m1));
      assert.deepEqual([m1.conteudo, m1.equip], [m0.conteudo, m0.equip], 'busca, botões do topo e o Equipamentos não mudam de lugar nem de largura');
      await page.locator('.module-sobre .sobre-fechar').click(); await fechada(page); await page.waitForTimeout(300);
      const m2 = await med();
      assert.deepEqual([m2.topo, m2.conteudo, m2.equip, m2.barra], [m0.topo, m0.conteudo, m0.equip, m0.barra], 'ao fechar, tudo como antes');
      console.log('ok 1440 px ' + (barra ? 'com' : 'sem') + ' barra de rolagem: topo e sobreposição até a borda, sem faixa vazia nem salto de largura');
      await ctx.close(); if (barra) await b2.close();
    }

    assert.deepEqual(erros.filter(e => !/vacPagina/.test(e)), [], 'sem erro de JavaScript');
    assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
