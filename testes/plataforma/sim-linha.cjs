// Plataforma 3.2.130 · SIM-LIN-01: simulador do Linha na Administração › Apps de celular (pedido do responsável, 21/12/2026).
// Dados fictícios. Prova:
//  caixa: o envio do celular simulado vai para uma caixa própria (vac.celCaixa.sim), que nunca entra na caixa real, nos contadores
//         nem nos caminhos de gravação; Importações › 07 mostra o cartão "Simulador · fictício" sem botão de gravar; o Limpar da caixa
//         real não apaga a do simulador.
//  montagem: o Linha do simulador é o mesmo de "Gerar Linha.html" mais um prelúdio que prefixa localStorage, sessionStorage, IndexedDB e
//         Cache Storage com vac.sim.linha.<modo>.; nada fora desse prefixo muda; Zerar apaga só o prefixo.
//  tela: o cartão fica fechado até abrir (nada montado antes); Android/iPhone/tablet e girar; a moldura cabe na tela; Demonstração
//         monta o Linha com o cadastro fictício já preenchido (turnos, atendimentos, rotinas, dia, OS); trocar de modo pede confirmação
//         (aceitar zera, cancelar mantém); sem cadastro só a Demonstração; ADM fora nesta versão.
//  transmissão: o arquivo que o celular simulado compartilha em Enviar para a plataforma cai na caixa do simulador (nunca na real);
//         o dia e um arquivo (mapa) chegam ao celular simulado pelo QR.aplicar; o QR do último envio aparece; Linha.html antigo da
//         pasta abre para comparar, com a transmissão desabilitada e sem erro; sem Linha.html na pasta, a opção não aparece.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { if (!/^\/(plataforma)?(\?|$)/.test(q.url)) { r.statusCode = 404; return r.end('não existe'); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });   // outro caminho dá 404, como numa pasta de verdade (ex.: …/srcdoc)
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = []; let dlg = 'accept';
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => dlg === 'dismiss' ? d.dismiss() : d.accept());
    // no celular simulado, "Quem usa este celular?" já respondida com Agora não (teste próprio: celular-perfis); grava pelo armazenamento com prefixo, assim que o prelúdio o cria
    await page.addInitScript(() => Object.defineProperty(window, 'VAC_SIM_LINHA', { configurable: true, get() { return undefined; }, set(v) { Object.defineProperty(window, 'VAC_SIM_LINHA', { configurable: true, writable: true, value: v }); localStorage.setItem('linha.eu.depois', '1'); } }));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + 'plataforma?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });

    // ---------- caixa ----------
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await adm.waitForSelector('#impCel', { timeout: 30000 });
    const pacote = { a: 'linha-plataforma', v: 1, origem: { n: 'Celular simulado' },
      mt: [{ a: 'meu-turno', v: 1, id: 'sim-t1', d: '2026-11-20', t: 'T1', c: '360060', op: 'Operador Fictício', opId: '', u: 'mil', s: [['06:00', '07:00', 40]], p: [], f: [] }],
      mm: [{ a: 'manutencao', v: 1, id: 'sim-a1', tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', eqn: 'Máquina fictícia', ini: '2026-11-20T08:00', fim: '2026-11-20T08:30', tipo: 'corretiva', sint: 'ruído', acao: 'ajuste' }] };
    const antes = await adm.evaluate(() => JSON.stringify({ l: vacCelCaixa.lista(), mt: vacCelCaixa.pendentes('mt').length, mm: vacCelCaixa.pendentes('mm').length }));
    const r = await adm.evaluate(P => { const r = vacCelCaixa.sim.receber(P); return { r, n: vacCelCaixa.sim.lista().length, fict: vacCelCaixa.sim.lista().every(i => i.ficticio === true), k: vacCelCaixa.sim.K }; }, pacote);
    assert.equal(r.n, 2, 'a caixa do simulador recebe o turno e o atendimento'); assert.equal(r.r.n, 2); assert.ok(r.fict, 'itens marcados como fictícios'); assert.equal(r.k, 'vac.celCaixa.sim');
    assert.equal(await adm.evaluate(() => JSON.stringify({ l: vacCelCaixa.lista(), mt: vacCelCaixa.pendentes('mt').length, mm: vacCelCaixa.pendentes('mm').length })), antes, 'caixa real e contadores não mudam');
    await adm.evaluate(() => App.render()); await adm.waitForSelector('#icSim');
    const card = await adm.locator('#icSim').innerText();
    assert.match(card, /Simulador · fictício/); assert.match(card, /Não gravam nas bases/);
    assert.equal(await adm.locator('#icSim tr[data-simk]').count(), 2, 'duas linhas no cartão do simulador');
    assert.equal(await adm.locator('#icSim [data-impir], #icSim [data-icval], #icSim a[href]').count(), 0, 'nenhum link ou botão de gravar no cartão do simulador');
    assert.equal(await adm.locator('#icTab tr[data-k^="meu-turno:sim-"], #icTab tr[data-k^="manutencao:sim-"]').count(), 0, 'itens do simulador fora da caixa real');
    await adm.click('#icLimpar'); assert.equal(await adm.evaluate(() => vacCelCaixa.sim.lista().length), 2, 'o Limpar da caixa real não apaga a do simulador');
    await adm.click('#icSimLimpar'); await adm.waitForFunction(() => !document.getElementById('icSim'));
    assert.equal(await adm.evaluate(() => vacCelCaixa.sim.lista().length), 0, 'Limpar simulador esvazia a caixa do simulador');
    assert.match(await adm.evaluate(() => { try { vacCelCaixa.sim.receber({ a: 'linha-dados', mt: [], mm: [] }); return 'aceitou'; } catch (e) { return e.message; } }), /Transmissão entre celulares/, 'valida o pacote como a caixa real');
    console.log('ok caixa: envio do simulador vai para vac.celCaixa.sim, fora da caixa real e dos contadores; cartão fictício sem gravar; Limpar separado');

    // ---------- montagem ----------
    await page.evaluate(() => { location.hash = '#/portal'; });
    const adm2 = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await adm2.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await adm2.waitForSelector('#linhaDia');
    const ig = await adm2.evaluate(() => { const p = SimLinha.prelude('hoje'), h = SimLinha.html(Cad.D, 'hoje'); return { pre: SimLinha.PREFIXO, tem: h.indexOf(p) > 0 && h.indexOf(p) < h.indexOf('<script', h.indexOf(p) + p.length), igual: h.replace(p, '') === MT_APP.gerarLinha(Cad.D) }; });
    assert.equal(ig.pre, 'vac.sim.linha.'); assert.ok(ig.tem, 'prelúdio antes dos scripts do Linha'); assert.ok(ig.igual, 'sem o prelúdio, o Linha é o mesmo de Gerar Linha.html');
    // armazenamento real (sem o proxy da demonstração): um quadro about:blank da mesma origem
    const realLS = () => adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const ls = fr.contentWindow.localStorage, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); } fr.remove(); return o; });
    const quieto = async (...F) => { for (const f of F) await f.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };   // 2 quadros antes de agir: no CI o clique logo depois de abrir a folha se perdia
    // Clique no celular simulado, com o mouse, conferindo cada camada no ponto do clique (página, Administração, celular).
    // Causa provada no CI (e80038f): a página da plataforma rola e o #envp ficava sob o cabeçalho fixo dela (elementFromPoint da página = svg do cabeçalho).
    // O Playwright confere o alvo só dentro do quadro do celular e não vê o que cobre o quadro na página de fora; o clique ia para o cabeçalho.
    // Um operador rolaria a página: aqui, se algo cobre o botão, rola a página até o botão ficar no meio da tela. Sem clique pelo DOM.
    const camadas = async (adm, f, sel) => { const b = await f.locator(sel).boundingBox(); if (!b) return { sel, caixa: null }; const x = b.x + b.width / 2, y = b.y + b.height / 2;
      const quem = el => el ? (el.id ? '#' + el.id : el.tagName) + (el.title ? '[' + el.title + ']' : '') + (!el.id && el.closest && el.closest('[id]') ? ' em #' + el.closest('[id]').id : '') : null;
      const topo = await page.evaluate(([x, y, q]) => { const fn = new Function('return ' + q)(), el = document.elementFromPoint(x, y), fr = document.querySelector('iframe[title="Módulo Administração"]'), r = fr.getBoundingClientRect();
        return { el: fn(el), fr: [r.left + fr.clientLeft, r.top + fr.clientTop], scrollY, ih: innerHeight }; }, [x, y, quem.toString()]);
      const ax = x - topo.fr[0], ay = y - topo.fr[1];
      const meio = await adm.evaluate(([x, y, q]) => { const fn = new Function('return ' + q)(), el = document.elementFromPoint(x, y), fr = document.getElementById('simLinhaFrame'), r = fr.getBoundingClientRect(), mol = document.getElementById('simMoldura');
        return { el: fn(el), escala: SimLinha.escala, transform: mol && mol.style.transform, fr: [r.left, r.top, r.width, fr.offsetWidth, fr.clientLeft, fr.clientTop], pe: getComputedStyle(fr).pointerEvents, scrollY, ih: innerHeight }; }, [ax, ay, quem.toString()]);
      const k = meio.fr[2] / meio.fr[3], fx = (ax - meio.fr[0]) / k - meio.fr[4], fy = (ay - meio.fr[1]) / k - meio.fr[5];
      const dentro = await f.evaluate(([x, y, s, q]) => { const fn = new Function('return ' + q)(), el = document.elementFromPoint(x, y), alvo = document.querySelector(s); return { el: fn(el), contem: !!(el && alvo && (alvo === el || alvo.contains(el))), pe: alvo && getComputedStyle(alvo).pointerEvents, ih: innerHeight, foco: document.hasFocus() }; }, [fx, fy, sel, quem.toString()]);
      return { sel, ponto: [Math.round(x), Math.round(y)], topo, adm: [Math.round(ax), Math.round(ay)], meio, cel: [Math.round(fx), Math.round(fy)], dentro }; };
    const livre = c => !!(c.topo && /^IFRAME\[Módulo Administração\]/.test(c.topo.el) && c.meio && /^#simLinhaFrame/.test(c.meio.el) && c.dentro && c.dentro.contem);
    const toque = async (adm, f, sel) => { await quieto(adm, f); await f.evaluate(s => { window.__toque = 0; document.querySelector(s).addEventListener('click', () => { window.__toque = 1; }, { once: true, capture: true }); }, sel);
      await f.locator(sel).scrollIntoViewIfNeeded(); let c = await camadas(adm, f, sel);
      if (!livre(c)) { await page.evaluate(([y, ih]) => scrollBy(0, y - ih / 2), [c.ponto[1], c.topo.ih]); await quieto(adm, f); c = await camadas(adm, f, sel); }
      assert.ok(livre(c), sel + ' coberto no ponto do clique: ' + JSON.stringify(c));
      await f.click(sel); for (let t = 0; t < 10 && !(await f.evaluate(() => window.__toque).catch(() => 1)); t++) await new Promise(r => setTimeout(r, 100));
      assert.ok(await f.evaluate(() => window.__toque).catch(() => 1), 'o clique do mouse em ' + sel + ' não chegou ao celular simulado: ' + JSON.stringify({ antes: c, depois: await camadas(adm, f, sel).catch(e => ({ erro: e.message })) })); };
    const realIDB = () => adm2.evaluate(async () => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const L = (await fr.contentWindow.indexedDB.databases()).map(d => d.name); fr.remove(); return L; });
    await adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; document.body.appendChild(fr); fr.contentWindow.localStorage.setItem('linha.dia', 'REAL'); fr.remove(); });
    const fora = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('vac.sim.') && !k.startsWith('vac.demo.')).sort()));
    const lsAntes = fora(await realLS());
    await adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.id = 'simTeste'; fr.style.cssText = 'width:390px;height:844px'; fr.srcdoc = SimLinha.html(Cad.D, 'hoje'); document.body.appendChild(fr); });
    const lin = await (await adm2.locator('#simTeste').elementHandle()).contentFrame(); await lin.waitForSelector('[data-m="op"]', { timeout: 30000 });
    const dentro = await lin.evaluate(async () => { localStorage.setItem('mt.rascunho', '{"x":1}'); sessionStorage.setItem('linha.s', '1'); await new Promise((ok, no) => { const r = indexedDB.open('fotos-teste', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = no; });
      await (await caches.open('linha-teste')).put('/x', new Response('x'));
      return { le: localStorage.getItem('mt.rascunho'), linhaDia: localStorage.getItem('linha.dia'), chaves: Object.keys(localStorage), n: localStorage.length, cs: await caches.keys() }; });
    assert.equal(dentro.le, '{"x":1}'); assert.equal(dentro.linhaDia, null, 'o Linha simulado não vê a chave real linha.dia');
    assert.ok(dentro.chaves.includes('mt.rascunho') && dentro.chaves.every(k => !k.startsWith('vac.sim.')), 'dentro do quadro as chaves aparecem sem prefixo'); assert.equal(dentro.n, dentro.chaves.length);
    assert.ok(dentro.cs.includes('linha-teste') && dentro.cs.every(k => !k.startsWith('vac.sim.')), 'Cache Storage sem prefixo visível dentro do quadro');
    const lsDepois = await realLS();
    assert.equal(fora(lsDepois), lsAntes, 'nada fora de vac.sim.linha. mudou no localStorage real');
    assert.equal(lsDepois['vac.sim.linha.hoje.mt.rascunho'], '{"x":1}', 'o Linha grava com o prefixo vac.sim.linha.hoje.');
    assert.ok((await realIDB()).includes('vac.sim.linha.hoje.fotos-teste'), 'IndexedDB com o prefixo');
    await adm2.evaluate(() => document.getElementById('simTeste').remove());
    await adm2.evaluate(() => SimLinha.zerar('hoje'));
    const lsZ = await realLS();
    assert.deepEqual(Object.keys(lsZ).filter(k => k.startsWith('vac.sim.linha.hoje.')), [], 'Zerar apaga as chaves do prefixo');
    assert.deepEqual((await realIDB()).filter(n => n.startsWith('vac.sim.linha.hoje.')), [], 'Zerar apaga os bancos do prefixo');
    assert.equal(lsZ['linha.dia'], 'REAL', 'a chave real continua'); assert.equal(fora(lsZ), lsAntes, 'Zerar não mexe fora do prefixo');
    assert.deepEqual(await adm2.evaluate(async () => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const k = (await fr.contentWindow.caches.keys()).filter(n => n.startsWith('vac.sim.linha.hoje.')); fr.remove(); return k; }), [], 'Zerar apaga o Cache Storage do prefixo');
    console.log('ok montagem: mesmo Linha de Gerar Linha.html; localStorage, sessionStorage, IndexedDB e Cache Storage com prefixo; Zerar só no prefixo');

    // ---------- tela ----------
    await adm2.evaluate(() => App.show('cad')); await adm2.waitForSelector('#simLinha');
    assert.equal(await adm2.locator('#simLinha iframe').count(), 0, 'nada montado antes de abrir o simulador');
    await adm2.click('#simAbrir'); await adm2.waitForSelector('#simLinhaFrame'); await adm2.evaluate(() => SimLinha.pronto);
    const tam = () => adm2.evaluate(() => { const f = document.getElementById('simLinhaFrame'); return { w: f.offsetWidth, h: f.offsetHeight, s: SimLinha.escala }; });
    for (const [ap, w, h] of [['android', 360, 800], ['iphone', 390, 844], ['tablet', 800, 1280]]) {
      await adm2.click('[data-simap="' + ap + '"]'); await adm2.evaluate(() => SimLinha.pronto);
      const t = await tam(); assert.deepEqual([t.w, t.h], [w, h], ap + ': tela ' + w + '×' + h + ' (veio ' + t.w + '×' + t.h + ')'); assert.ok(t.s > 0 && t.s <= 1, ap + ': escala até 1');
      const bb = await adm2.locator('#simLinhaFrame').boundingBox(); assert.ok(bb.height <= 900 && bb.width <= 1440, ap + ': a moldura cabe em 1440×900 (' + Math.round(bb.width) + '×' + Math.round(bb.height) + ')');
    }
    await adm2.click('#simGirar'); await adm2.evaluate(() => SimLinha.pronto); assert.deepEqual(Object.values(await tam()).slice(0, 2), [1280, 800], 'girar troca largura e altura');
    await adm2.click('#simGirar'); await adm2.click('[data-simap="android"]'); await adm2.evaluate(() => SimLinha.pronto);
    assert.match(await adm2.locator('#simLinha').innerText(), /ADM precisa do Drive configurado: fora do simulador nesta versão/); assert.ok(await adm2.locator('[data-simperfil="adm"]').isDisabled(), 'ADM desabilitado');
    // Demonstração: cadastro fictício já preenchido
    assert.equal(await adm2.evaluate(() => SimLinha.estado.modo), 'hoje', 'abre com o cadastro de hoje');
    await adm2.click('[data-simmodo="demo"]'); await adm2.waitForFunction(() => SimLinha.estado.modo === 'demo'); await adm2.evaluate(() => SimLinha.pronto);
    const dm = await adm2.evaluate(() => SimLinha.ultimoDemo);
    assert.ok(dm && dm.turnos >= 3 && dm.atend >= 6 && dm.rotinas >= 2, 'dados de demonstração: ' + JSON.stringify(dm));
    let lin2 = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame(); await lin2.waitForSelector('[data-m="op"]');
    const guard = await lin2.evaluate(() => { const j = k => JSON.parse(localStorage.getItem(k) || '[]'); return { T: j('mt.turnos').map(t => !!t.fechado), A: [...new Set(j('mm.atend').map(a => a.sit))], R: j('mm.rotinas').length, os: (JSON.parse(localStorage.getItem('linha.os') || '{}').os || []).length, pre: VAC_SIM_LINHA.prefixo }; });
    assert.ok(guard.T.includes(true) && guard.T.includes(false), 'turno fechado e aberto'); assert.ok(guard.A.length >= 2, 'atendimentos em 2 situações: ' + guard.A); assert.ok(guard.R >= 2); assert.ok(guard.os >= 3, 'OS abertas'); assert.equal(guard.pre, 'vac.sim.linha.demo.');
    assert.match(await lin2.evaluate(() => { document.getElementById('dia').click(); return document.getElementById('vl').innerText; }), /Dia \d\d\/\d\d\/\d{4}/, 'o dia chegou ao celular simulado');
    // trocar de modo: cancelar mantém, aceitar zera
    dlg = 'dismiss'; await adm2.click('[data-simmodo="hoje"]'); await adm2.waitForTimeout(300);
    assert.equal(await adm2.evaluate(() => SimLinha.estado.modo), 'demo', 'cancelar mantém o modo');
    assert.ok((await realLS())['vac.sim.linha.demo.mt.turnos'], 'cancelar mantém os dados');
    dlg = 'accept'; await adm2.click('[data-simmodo="hoje"]'); await adm2.waitForFunction(() => SimLinha.estado.modo === 'hoje'); await adm2.evaluate(() => SimLinha.pronto);
    assert.deepEqual(Object.keys(await realLS()).filter(k => k.startsWith('vac.sim.linha.demo.')), [], 'aceitar zera o celular simulado');
    // sem cadastro: só a Demonstração
    await adm2.evaluate(() => { window.__D = Cad.D; Cad.D = { ...Cad.D, turnos: [], equipamentos: [] }; App.show('cad'); }); await adm2.waitForSelector('#simLinha');
    assert.ok(await adm2.locator('[data-simmodo="hoje"]').isDisabled(), 'sem cadastro: Cadastro de hoje desabilitado');
    assert.match(await adm2.locator('#simLinha').innerText(), /Sem cadastro: use a demonstração/);
    await adm2.evaluate(async () => { Cad.D = window.__D; App.show('cad'); await SimLinha.pronto; await SimLinha.fechar(); await SimLinha.zerar('hoje'); await SimLinha.zerar('demo'); });
    console.log('ok tela: fechado até abrir; Android, iPhone, tablet e girar cabem na tela; demonstração preenchida; troca de modo confirma; sem cadastro só demonstração');

    // ---------- transmissão ----------
    await adm2.evaluate(() => { SimLinha.estado.modo = 'demo'; SimLinha.estado.perfil = ''; SimLinha.guardar(); App.show('cad'); }); await adm2.waitForSelector('#simAbrir');
    await adm2.click('#simAbrir'); await adm2.waitForSelector('#simLinhaFrame'); await adm2.evaluate(() => SimLinha.pronto);
    assert.match(await adm2.locator('#simTx').innerText(), /Celular → plataforma/);
    const realAntes = await adm2.evaluate(() => JSON.stringify(vacCelCaixa.lista()));
    let lt = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame();
    await lt.evaluate(() => { window.__doc = 1; window.__log = []; const t0 = performance.now(), vl = document.getElementById('vl');   // diagnóstico: cada troca de tela, com o tempo
      new MutationObserver(() => window.__log.push([Math.round(performance.now() - t0), vl.querySelector('.mods2') ? 'menu' : ((vl.querySelector('h1') || {}).textContent || vl.textContent.slice(0, 30)), !!document.getElementById('bkm')])).observe(document.body, { childList: true, subtree: true });
      addEventListener('click', e => window.__log.push([Math.round(performance.now() - t0), 'clique', (e.target.closest('[id]') || {}).id || e.target.tagName, e.clientX, e.clientY, e.isTrusted]), true); });
    await toque(adm2, lt, '#dados'); await lt.waitForSelector('#envp'); await toque(adm2, lt, '#envp');
    await lt.waitForSelector('#envQR', { timeout: 30000 }).catch(async e => {   // diagnóstico: o que o celular simulado mostra quando o QR não aparece
      const d = await lt.evaluate(() => ({ envp: (b => b && [JSON.stringify(b.getBoundingClientRect()), (document.elementFromPoint(b.getBoundingClientRect().x + 20, b.getBoundingClientRect().y + 20) || {}).id, innerWidth, innerHeight])(document.getElementById('envp')), mesmoDoc: window.__doc === 1, log: (window.__log || []).slice(0, 40), url: location.href, vl: (document.getElementById('vl') || {}).innerText?.slice(0, 300), turnos: (JSON.parse(localStorage.getItem('mt.turnos') || '[]')).map(t => [t.id, !!t.fechado, t.enviadoEm || '']) })).catch(x => 'quadro: ' + x.message);
      console.error('diagnóstico #envQR:', JSON.stringify(d), JSON.stringify(await adm2.evaluate(() => ({ modo: SimLinha.estado.modo, msg: document.getElementById('simMsg').innerText })))); throw e; });
    await toque(adm2, lt, '#envQR'); await lt.waitForSelector('#txArq'); await toque(adm2, lt, '#txArq');
    await adm2.waitForFunction(() => vacCelCaixa.sim.lista().length > 0, null, { timeout: 15000 });
    assert.equal(await adm2.evaluate(() => JSON.stringify(vacCelCaixa.lista())), realAntes, 'o envio do simulador não entra na caixa real');
    assert.ok(await adm2.evaluate(() => vacCelCaixa.sim.lista().every(i => i.ficticio)), 'itens fictícios');
    assert.match(await adm2.locator('#simMsg').innerText(), /caixa do simulador/i);
    // plataforma → celular: o dia e um arquivo
    await adm2.click('#simDia'); await adm2.waitForFunction(() => /Dia/.test(document.getElementById('simMsg').innerText));
    lt = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame();
    assert.equal(await lt.evaluate(() => JSON.parse(localStorage.getItem('linha.dia')).dia), await adm2.evaluate(() => todayISO()), 'o dia chegou ao celular simulado');
    const mapa = { a: 'linha-mapa', v: 1, id: 'mapa-sim-1', geradoEm: new Date(Date.now() + 60000).toISOString(), vb: [1000, 500], pontos: [{ id: 'p1', n: '1', nome: 'Ponto fictício', x: 20, y: 30, eqs: ['EQ01'] }] };
    await adm2.setInputFiles('#simArq', { name: 'mapa.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mapa)) });
    await adm2.waitForFunction(() => /Mapa da planta/.test(document.getElementById('simMsg').innerText));
    assert.equal(await lt.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')).id), 'mapa-sim-1', 'o mapa chegou ao celular simulado');
    await adm2.click('#simQR'); await adm2.waitForSelector('#simQRBox svg');
    console.log('ok transmissão: envio do celular cai na caixa do simulador; dia e mapa chegam ao celular simulado; QR do último envio');
    // Home e Voltar do próprio Linha ficam no celular simulado; o envio continua na caixa do simulador depois de recarregar e de trocar o Perfil
    const vivo = () => adm2.waitForFunction(() => { const f = document.getElementById('simLinhaFrame'); try { return !!(f && !f.contentWindow.__velho && f.contentDocument && f.contentDocument.querySelector('[data-m="op"]')); } catch (e) { return false; } }, null, { timeout: 15000 });
    const hashPlat = await page.evaluate(() => location.hash);
    await adm2.evaluate(async () => { await SimLinha.montar(); await SimLinha.pronto; }); await vivo();
    lt = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame(); await lt.click('[data-m="op"]'); await lt.waitForSelector('#vacHome', { timeout: 15000 });
    await lt.evaluate(() => { window.__velho = 1; }); await lt.click('#vacHome'); await vivo();
    const histTopo = await page.evaluate(() => history.length);
    lt = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame(); await lt.click('[data-m="op"]'); await lt.waitForSelector('#vacVoltar', { timeout: 15000 });
    // tela por hash (⚙ da Operação): Voltar volta uma tela, sem recarregar o Linha
    await lt.evaluate(() => { window.__fica = 1; }); await lt.locator('a[href="#config"]:visible').first().click(); await lt.waitForFunction(() => location.hash === '#config');
    await lt.click('#vacVoltar'); await lt.waitForFunction(() => location.hash !== '#config');
    assert.equal(await lt.evaluate(() => window.__fica), 1, 'Voltar numa tela do módulo não recarrega o Linha');
    await lt.evaluate(() => { window.__velho = 1; }); await lt.click('#vacVoltar'); await vivo();
    assert.equal(await page.evaluate(() => location.hash), hashPlat, 'Voltar do Linha não muda a página da plataforma');
    assert.equal(await page.evaluate(() => history.length), histTopo, 'as telas do celular simulado não entram no histórico do navegador da plataforma');
    assert.ok(await adm2.locator('#simLinhaFrame').isVisible(), 'a Administração continua aberta');
    const envia = async () => { const n0 = await adm2.evaluate(() => vacCelCaixa.sim.lista().length); const f = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame();
      await toque(adm2, f, '#dados'); await f.waitForSelector('#envp'); await toque(adm2, f, '#envp'); await f.waitForSelector('#envQR'); await toque(adm2, f, '#envQR'); await f.waitForSelector('#txArq'); await toque(adm2, f, '#txArq');
      await adm2.waitForFunction(n => vacCelCaixa.sim.lista().length > n || /caixa do simulador/i.test(document.getElementById('simMsg').innerText), n0, { timeout: 15000 }); return n0; };
    await adm2.evaluate(() => { document.getElementById('simMsg').textContent = ''; }); await envia();
    assert.match(await adm2.locator('#simMsg').innerText(), /caixa do simulador/i, 'depois do Home o envio vai para a caixa do simulador');
    await adm2.click('[data-simperfil="op"]'); await adm2.evaluate(() => SimLinha.pronto);
    await adm2.click('[data-simperfil="op"]'); await adm2.evaluate(() => SimLinha.pronto); await vivo();
    await adm2.evaluate(() => { document.getElementById('simMsg').textContent = ''; }); await envia();
    assert.match(await adm2.locator('#simMsg').innerText(), /caixa do simulador/i, 'depois de trocar o Perfil o envio vai para a caixa do simulador');
    assert.equal(await adm2.evaluate(() => JSON.stringify(vacCelCaixa.lista())), realAntes, 'a caixa real continua igual');
    // Zerar limpa também a caixa do simulador
    assert.ok(await adm2.evaluate(() => vacCelCaixa.sim.lista().length > 0));
    await adm2.click('#simZerar'); await adm2.waitForFunction(() => /zerados/.test(document.getElementById('simMsg').innerText), null, { timeout: 15000 }); await adm2.evaluate(() => SimLinha.pronto);   // o clique é assíncrono: espera o aviso, não a montagem anterior
    assert.equal(await adm2.evaluate(() => vacCelCaixa.sim.lista().length), 0, 'Zerar limpa a caixa do simulador');
    console.log('ok navegação: Home e Voltar do Linha ficam no celular simulado; envio na caixa do simulador depois de recarregar e de trocar o Perfil; Zerar limpa a caixa');
    // Linha.html da pasta: antigo (sem os ganchos) abre para comparar, transmissão desabilitada, sem erro
    const antigo = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Linha</title></head><body><div id="vl">Linha antigo · versão 2.0.0</div><script>localStorage.setItem("linha.velho","1")<\/script></body></html>';
    await adm2.evaluate(async t => { await SimLinha.fechar(); window.__dir = Store.dir; Store.dir = { kind: 'directory', name: 'Pasta fictícia', getFileHandle: async n => { if (n !== 'Linha.html') throw new DOMException('não existe', 'NotFoundError'); return { getFile: async () => new File([t], 'Linha.html', { type: 'text/html' }) }; } }; App.show('cad'); }, antigo);
    await adm2.click('#simAbrir'); await adm2.waitForSelector('[data-simqual="pasta"]', { timeout: 15000 });
    await adm2.click('[data-simqual="pasta"]'); await adm2.waitForFunction(() => SimLinha.estado.qual === 'pasta', null, { timeout: 15000 }); await adm2.evaluate(() => SimLinha.pronto);   // o clique é assíncrono: antes da troca, pronto ainda é o da montagem anterior
    const lp = await (await adm2.locator('#simLinhaFrame').elementHandle()).contentFrame(); assert.match(await lp.locator('#vl').innerText(), /Linha antigo/);
    assert.ok(await adm2.locator('#simDia').isDisabled() && await adm2.locator('#simArq').isDisabled(), 'transmissão desabilitada no Linha antigo');
    assert.match(await adm2.locator('#simTx').innerText(), /Este Linha é antigo: transmissão só pelo QR real/);
    assert.equal((await realLS())['vac.sim.linha.pasta.linha.velho'], '1', 'o Linha da pasta também grava só no espaço do simulador');
    await adm2.evaluate(async () => { await SimLinha.fechar(); await SimLinha.zerar('pasta'); Store.dir = { kind: 'directory', getFileHandle: async () => { throw new DOMException('não existe', 'NotFoundError'); } }; SimLinha.estado.qual = 'plat'; App.show('cad'); });
    await adm2.click('#simAbrir'); await adm2.evaluate(() => SimLinha.pronto); await adm2.evaluate(() => SimLinha.pasta);
    assert.equal(await adm2.locator('[data-simqual="pasta"]').count(), 0, 'sem Linha.html na pasta, a opção não aparece');
    await adm2.evaluate(async () => { Store.dir = window.__dir; await SimLinha.fechar(); for (const m of ['hoje', 'demo', 'pasta']) await SimLinha.zerar(m); vacCelCaixa.sim.limpar(); });
    console.log('ok Linha.html da pasta: antigo abre para comparar, transmissão desabilitada, sem erro; sem o arquivo, a opção não aparece');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    console.log('ok sem erro de JavaScript nem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
