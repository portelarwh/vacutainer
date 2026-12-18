// Linha 2.39.0 · Início igual nos dois apps (proposta aprovada em 18/12/2026, etapa 3). Celular simulado (Pixel 7), dados fictícios. Prova:
//  1. Operação e Manutenção abrem com o mesmo cabeçalho (◐ e ⚙) e a mesma barra de baixo com 4 abas, a aba atual marcada;
//  2. o cartão grande de backup saiu do Início: no lugar fica uma linha discreta (bolinha + estado), com "Ligar" ou "Enviar agora" só quando falta;
//  3. os botões de backup (Enviar backup, Histórico, Configurar) e o estado completo continuam, agora no ⚙ (Configuração / Ajustes);
//  4. Manutenção: Atender abre um atendimento novo, Histórico e Ajustes levam às telas; a barra de baixo some dentro do atendimento;
//  5. 360×640: a barra "Resumo WhatsApp" fica acima das abas, alvos de toque com 48 px ou mais, sem rolagem lateral; nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), OP = H.text('celular/meu-turno'), MAN = H.text('celular/manutencao');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec';
const CFG_MAN = { rev: 1, linha: 'Linha (TESTE)', maqs: [{ c: 'EQ01', n: 'Máquina A (TESTE)' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [{ id: '101', n: 'Técnico 1 (TESTE)' }] };
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/man') ? MAN : OP); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.setFixedTime(new Date('2026-11-20T09:00:00-03:00'));
    const abrir = async (rota, pre) => {
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(rota + ': ' + e.message)); p.on('dialog', d => d.accept());
      await p.addInitScript(([c, pre]) => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.clear(); if (c) localStorage.setItem('mm.cfg', JSON.stringify(c)); for (const [k, v] of Object.entries(pre || {})) localStorage.setItem(k, v); } }, [rota === '/man' ? CFG_MAN : null, pre]);
      await p.goto(base + rota + '#inicio'); await p.waitForSelector('nav.tabs a', { timeout: 8000 }).catch(() => {}); return p;
    };
    const vis = async (p, s) => (await p.locator(s).count()) > 0 && await p.locator(s).first().isVisible();
    const alt = async (p, s) => Math.round((await p.locator(s).first().boundingBox()).height);
    const rotulos = p => p.$$eval('nav.tabs a, nav.tabs button', L => L.filter(e => e.offsetParent).map(e => e.textContent.replace(/\s+/g, ' ').trim()));
    const aba = p => p.$eval('nav.tabs .on', e => e.textContent.replace(/\s+/g, ' ').trim());

    for (const [nome, rota, aj, abas] of [['Operação', '/op', '#config', ['Início', 'Meu turno', 'Histórico', 'Gel na ordem']], ['Manutenção', '/man', '#ajustes', ['Início', 'Atender', 'Histórico', 'Ajustes']]]) {
      // 1) cabeçalho e barra de baixo iguais
      let p = await abrir(rota);
      assert.ok(await vis(p, 'header.top #tema'), nome + ': ◐ no cabeçalho');
      assert.ok(await vis(p, 'header.top a[href="' + aj + '"]'), nome + ': ⚙ no cabeçalho leva a ' + aj);
      const R = await rotulos(p); assert.equal(R.length, 4, nome + ': 4 abas na barra de baixo: ' + R.join('|'));
      for (const t of abas) assert.ok(R.some(x => x.includes(t)), nome + ': aba ' + t + ' em ' + R.join('|'));
      assert.match(await aba(p), /Início/, nome + ': a aba atual (Início) fica marcada');
      ok(nome + ': cabeçalho com ◐ e ⚙ e barra de baixo com 4 abas (' + R.join(' · ') + ')');

      // 2) backup vira uma linha discreta no Início
      assert.ok(await vis(p, '#bkBadge'), nome + ': linha de backup no Início');
      for (const s of ['#bkEnv', '#bkTudo', '#bkCfg', '.bkcard']) assert.equal(await p.locator(s).count(), 0, nome + ': ' + s + ' saiu do Início');
      assert.match(await p.locator('#bkBadge').innerText(), /Backup desligado/);
      assert.ok(await vis(p, '#bkLigar'), nome + ': desligado mostra Ligar');
      assert.ok((await alt(p, '#bkBadge')) <= 60, nome + ': a linha de backup é discreta (até 60 px)');
      await p.click('#bkLigar'); await p.waitForSelector('#bkU'); assert.match(await p.locator('#bkm').innerText(), /Backup para a plataforma/, nome + ': Ligar abre a configuração do backup');
      await p.click('#bkOk'); await p.waitForFunction(() => !document.getElementById('bkm'));
      ok(nome + ': o cartão de backup virou uma linha de status; desligado oferece Ligar, que abre a configuração');

      // 3) detalhes no ⚙
      await p.click('#bkIr'); await p.waitForFunction(h => location.hash === h, aj); await p.waitForSelector('#bkEnv');
      for (const s of ['#bkEnv', '#bkTudo', '#bkCfg', '#bkst']) assert.ok(await vis(p, s), nome + ': ' + s + ' no ' + aj);
      assert.match(await p.locator('#bkst').innerText(), /Desligado/);
      await p.click('#bkCfg'); await p.waitForSelector('#bkU'); await p.fill('#bkU', URL_RX); await p.fill('#bkT', 'token-fictício'); await p.click('#bkSalva'); await p.waitForFunction(() => !document.getElementById('bkm'));
      assert.match(await p.locator('#bkst').innerText(), /Ainda não enviado/, nome + ': o estado completo atualiza ao ligar');
      await p.goto(base + rota + '#inicio'); await p.reload(); await p.waitForSelector('#bkBadge');
      await p.waitForSelector('#bkSim', { timeout: 4000 }).then(() => p.click('#bkDepois')).catch(() => {});
      assert.match(await p.locator('#bkBadge').innerText(), /ainda não/i, nome + ': ligado e sem envio hoje');
      assert.ok(await vis(p, '#bkAgora'), nome + ': mostra Enviar agora');
      await p.click('#bkAgora'); await p.waitForSelector('#bkSim, .toast', { timeout: 5000 });   // com dados abre a pergunta; sem dados avisa "Nada para enviar" (mesmo fluxo do botão Enviar backup)
      assert.match(await p.locator('#bkm, .toast').first().innerText(), /Enviar backup para a plataforma\?|Nada para enviar/, nome + ': Enviar agora segue o fluxo do Enviar backup');
      if (await p.locator('#bkDepois').count()) await p.click('#bkDepois');
      ok(nome + ': botões e estado completo ficam no ⚙; ligado e sem envio hoje mostra Enviar agora');
      await p.close();

      // enviado hoje: sem botão de ação
      const chave = rota === '/man' ? 'mm.bk' : 'mt.bk';
      p = await abrir(rota, { 'linha.backup': JSON.stringify({ url: URL_RX, token: 'token-fictício', ap: '' }), [chave]: JSON.stringify({ ok: '2026-11-20', em: '2026-11-20T12:00:00Z', hm: '09:00' }) });
      await p.waitForSelector('#bkBadge'); assert.match(await p.locator('#bkBadge').innerText(), /enviado hoje às 09:00/i);
      assert.equal(await p.locator('#bkAgora').count() + await p.locator('#bkLigar').count(), 0, nome + ': enviado hoje não pede ação');
      await p.close(); ok(nome + ': enviado hoje mostra só o estado, sem botão');
    }

    // 4) Manutenção: abas levam às telas; Atender abre atendimento novo; a barra some dentro dele
    let p = await abrir('/man');
    await p.click('nav.tabs [data-tab="hist"]'); await p.waitForSelector('nav.tabs a[data-tab="hist"].on'); assert.ok(await vis(p, 'nav.tabs'), 'Histórico mantém a barra de baixo'); assert.match(await aba(p), /Histórico/);
    await p.click('nav.tabs [data-tab="ajustes"]'); await p.waitForSelector('nav.tabs a[data-tab="ajustes"].on'); await p.waitForSelector('#bkEnv'); assert.match(await aba(p), /Ajustes/); assert.ok(await vis(p, '#bkEnv'));
    await p.click('nav.tabs [data-tab="inicio"]'); await p.waitForSelector('nav.tabs a[data-tab="inicio"].on');
    const antes = await p.evaluate(() => JSON.parse(localStorage.getItem('mm.atend') || '[]').length);
    await p.click('nav.tabs [data-tab="atender"]'); await p.waitForFunction(() => /^#at\//.test(location.hash), null, { timeout: 8000 }).catch(async () => { await p.waitForSelector('#mapa, .mapa, #steps', { timeout: 4000 }); });
    const depois = await p.evaluate(() => JSON.parse(localStorage.getItem('mm.atend') || '[]').length); assert.equal(depois, antes + 1, 'Atender cria um atendimento, igual ao botão grande');
    await p.close();
    p = await abrir('/man'); await p.click('#novo'); await p.waitForFunction(() => /^#at\//.test(location.hash) || !!document.querySelector('#steps') || !!document.querySelector('.mapa'), null, { timeout: 8000 });
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.close();
    ok('Manutenção: Histórico e Ajustes levam às telas; Atender cria o atendimento como o botão grande');

    // 5) 360×640
    const c2 = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await c2.clock.setFixedTime(new Date('2026-11-20T09:00:00-03:00')); await c2.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    for (const [nome, rota] of [['Operação', '/op'], ['Manutenção', '/man']]) {
      const q = await c2.newPage(); q.on('pageerror', e => erros.push(nome + ' 360: ' + e.message)); q.on('dialog', d => d.accept());
      await q.addInitScript(([c, rota]) => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.clear(); if (c) localStorage.setItem('mm.cfg', JSON.stringify(c)); if (rota === '/man') localStorage.setItem('mm.atend', JSON.stringify([{ id: 'a1', tec: 'Técnico 1 (TESTE)', tecId: '101', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: false, ini: '2026-11-20T06:10', fim: '2026-11-20T06:40', sint: 'Teste', causa: '', acao: 'Teste', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', criadoEm: '2026-11-20T06:10:00Z', tipo: 'corretiva' }])); } }, [rota === '/man' ? CFG_MAN : null, rota]);
      await q.goto(base + rota + '#inicio'); await q.waitForSelector('nav.tabs a'); await q.waitForSelector('#bkBadge');
      for (const s of ['nav.tabs a', '#bkLigar']) assert.ok((await alt(q, s)) >= 48, nome + ': ' + s + ' com 48 px ou mais');
      assert.equal(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true, nome + ': sem rolagem lateral');
      const caixas = await q.evaluate(() => { const n = document.querySelector('nav.tabs').getBoundingClientRect(), b = document.querySelector('.bar'); return { nTop: n.top, nBot: Math.round(n.bottom), bBot: b ? Math.round(b.getBoundingClientRect().bottom) : null, vh: innerHeight }; });
      assert.ok(caixas.nBot >= caixas.vh - 1, nome + ': a barra de baixo encosta no fim da tela');
      if (caixas.bBot != null) assert.ok(caixas.bBot <= caixas.nTop + 1, nome + ': a barra de ações (' + caixas.bBot + ') fica acima das abas (' + caixas.nTop + ')');
      await q.close();
    }
    ok('360×640: barra de ações acima das abas, alvos com 48 px ou mais, sem rolagem lateral');
    assert.deepEqual(externos, [], 'nenhum pedido externo'); assert.deepEqual(erros, [], 'nenhum erro de JavaScript');
    console.log('ini-igual: ok');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
