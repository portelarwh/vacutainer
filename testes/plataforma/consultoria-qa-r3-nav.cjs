// Consultoria de QA, rodada 3 (21/12/2026), frente "nav": navegação, transição e ícones da casca (IDs NAV-xx e ICO-xx do relatório).
// Dados fictícios (demonstração), sem internet, relógio fixo, America/Sao_Paulo. Cada caso falhava na versão anterior (3.2.128).
// Uso: node testes/plataforma/consultoria-qa-r3-nav.cjs [prefixo-do-caso ...]
const { chromium } = require('playwright'), path = require('path'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '../..');
process.chdir(ROOT);
const espera = ms => new Promise(r => setTimeout(r, ms));
const TZ = 'America/Sao_Paulo';
const semRuido = erros => erros.filter(e => !/404|Failed to load/.test(e));

// Casca aberta direto na rota, esperando o módulo (título do iframe) ficar pronto.
async function abrir(browser, porta, hash, titulo, op = {}) {
  const ctx = await browser.newContext({ viewport: { width: op.largura || 1440, height: op.altura || 900 }, timezoneId: TZ });
  if (op.v1) await ctx.addInitScript(() => { try { localStorage.setItem('vac.visao', 'V1'); } catch (e) { } });
  const page = await ctx.newPage(), erros = [];
  page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  if (op.cpu) { const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: op.cpu }); }
  await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1' + hash);
  await page.waitForSelector('.app-shell', { timeout: 60000 });
  if (titulo) await pronto(page, titulo);
  await espera(op.espera ?? 1500);
  return { page, erros, ctx };
}
const pronto = (page, titulo) => page.waitForFunction(n => { const f = document.querySelector('iframe[title="Módulo ' + n + '"]'); try { const w = f && f.contentWindow; return !!(w && w.vacPagina && w.vacPagina.pronto && w.vacPagina.pronto()); } catch (e) { return false; } }, titulo, { timeout: 60000 });
const quadro = async (page, titulo) => (await page.locator('iframe[title="Módulo ' + titulo + '"]').elementHandle()).contentFrame();
const y = page => page.evaluate(() => Math.round(scrollY));
const menu = (page, t) => page.click('.sidebar .nav-item[title="' + t + '"]');

const CASOS = {
  // NAV-02: Voltar e Avançar devolvem cada página à posição em que estava (antes: a posição da última página em todas)
  async 'NAV-02 voltar e avançar restauram a posição'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/oee', 'Produção');
    await page.evaluate(() => scrollTo(0, 800)); await espera(300); const yOee = await y(page);
    await menu(page, 'Paradas'); await pronto(page, 'Paradas'); await espera(1500);
    await page.evaluate(() => scrollTo(0, 300)); await espera(300); const yPar = await y(page);
    await menu(page, 'Waste'); await pronto(page, 'Waste'); await espera(1500);
    await page.evaluate(() => scrollTo(0, 1500)); await espera(300); const yWas = await y(page);
    assert.ok(yOee > 500 && yPar > 100 && yWas > yPar + 300, 'posições distintas · ' + [yOee, yPar, yWas]);
    const L = [];
    await page.goBack(); await espera(2000); L.push(['voltar Paradas', yPar, await y(page)]);
    await page.goBack(); await espera(2000); L.push(['voltar Produção', yOee, await y(page)]);
    await page.goForward(); await espera(2000); L.push(['avançar Paradas', yPar, await y(page)]);
    await page.goForward(); await espera(2000); L.push(['avançar Waste', yWas, await y(page)]);
    for (const [n, esp, obt] of L) assert.ok(Math.abs(esp - obt) <= 2, n + ': esperado ' + esp + ', obtido ' + obt + ' · ' + JSON.stringify(L));
    // página nova pelo menu continua no topo (NAV-01)
    await menu(page, 'Gestão de Gel'); await pronto(page, 'Gestão de Gel'); await espera(800);
    assert.equal(await y(page), 0, 'página nova abre no topo');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-02 (revisão): restauração substituída por navegação rápida não deixa ouvintes de rolagem presos na janela
  async 'NAV-02 restauração interrompida não vaza ouvintes'(b, porta) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: TZ });
    await ctx.addInitScript(() => {
      if (window !== window.top) return;
      const vivos = new Set(), add = window.addEventListener, rem = window.removeEventListener;
      window.__ouvintesWheel = () => vivos.size;
      window.addEventListener = function (t, f, o) { if (t === 'wheel' && o && (o === true || o.capture)) vivos.add(f); return add.call(this, t, f, o); };
      window.removeEventListener = function (t, f, o) { if (t === 'wheel' && o && (o === true || o.capture)) vivos.delete(f); return rem.call(this, t, f, o); };
    });
    const page = await ctx.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1#/oee'); await page.waitForSelector('.app-shell', { timeout: 60000 }); await pronto(page, 'Produção'); await espera(1500);
    await page.evaluate(() => scrollTo(0, 600)); await espera(300);
    await menu(page, 'Paradas'); await pronto(page, 'Paradas'); await espera(1500);
    await page.evaluate(() => scrollTo(0, 300)); await espera(300);
    const base = await page.evaluate(() => window.__ouvintesWheel());
    for (let i = 0; i < 3; i++) { await page.goBack(); await espera(80); await page.goForward(); await espera(80); }   // sem clique nem tecla: uma restauração substitui a outra
    await espera(3000);   // a última restauração termina (relógio fixo do teste não pode prendê-la)
    const fim = await page.evaluate(() => window.__ouvintesWheel());
    assert.ok(fim <= base, 'ouvintes de rolagem presos: antes ' + base + ', depois ' + fim);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-04: Gel e Waste informam a aba aberta por atalho interno: o destaque da casca e o endereço acompanham
  async 'NAV-04 gel e waste informam a aba'(b, porta) {
    for (const [hash, titulo, de, para, clique] of [
      ['#/gel?tab=painel', 'Gestão de Gel', 'painel', 'cons', '#panel [data-vk-go="cons"]'],
      ['#/perdas', 'Waste', null, null, null]]) {
      const { page, erros, ctx } = await abrir(b, porta, hash, titulo);
      const f = await quadro(page, titulo);
      let alvo = para;
      if (clique) { await f.click(clique); }
      else {   // Waste: o próprio módulo troca de aba (como um atalho interno)
        alvo = await f.evaluate(() => { const bs = [...document.querySelectorAll('#nav [data-t]')].map(x => x.dataset.t), atual = document.querySelector('#nav button.on')?.dataset.t; const a = bs.find(x => x !== atual && x !== 'importar'); showTab(a); return a; });
      }
      await page.waitForFunction(a => document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId === a, alvo, { timeout: 8000 }).catch(() => {});
      const r = await page.evaluate(() => ({ destaque: document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId, hash: location.hash }));
      assert.equal(r.destaque, alvo, titulo + ': destaque na aba aberta · ' + JSON.stringify(r));
      assert.match(r.hash, new RegExp('tab=' + alvo + '(&|$)'), titulo + ': endereço com a aba aberta · ' + r.hash);
      // recarregar abre a mesma aba
      await page.reload(); await page.waitForSelector('.app-shell'); await pronto(page, titulo); await espera(1500);
      const r2 = await page.evaluate(() => document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId);
      assert.equal(r2, alvo, titulo + ': recarregar abre a aba vista');
      assert.deepEqual(semRuido(erros), []); await ctx.close();
    }
  },
  // NAV-04 (CI 21/12): atalho clicado logo que o módulo fica pronto, com CPU lenta: o destaque acompanha (antes ficava na aba de antes,
  // porque o 1º aviso de aba do módulo chegava antes de a casca posicioná-lo e o seguinte só depois do clique)
  async 'NAV-04 atalho logo na abertura'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/gel?tab=painel', 'Gestão de Gel', { cpu: 4, espera: 0 });
    const f = await quadro(page, 'Gestão de Gel');
    await f.click('#panel [data-vk-go="cons"]');
    await page.waitForFunction(() => document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId === 'cons', null, { timeout: 10000 }).catch(() => {});
    const r = await page.evaluate(() => ({ destaque: document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId, hash: location.hash }));
    assert.deepEqual(r, { destaque: 'cons', hash: '#/gel?tab=cons' }, 'destaque e endereço na aba do atalho');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-ABA-MESMA: atalho interno para uma aba que o perfil não mostra na faixa (Paradas › Recorrência na visão V1): a de antes não fica destacada, e clicar nela volta
  async 'NAV-ABA-MESMA atalho para aba fora da faixa'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/paradas', 'Paradas', { v1: true });
    const f = await quadro(page, 'Paradas'), faixa = () => page.evaluate(() => ({ abas: [...document.querySelectorAll('.module-tabs [data-tab-id]')].map(x => x.dataset.tabId), destaque: document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId || '', hash: location.hash }));
    const antes = await faixa(); assert.ok(antes.abas.includes('geral') && !antes.abas.includes('recor'), 'o teste precisa da visão V1 · ' + JSON.stringify(antes)); assert.equal(antes.destaque, 'geral');
    await f.evaluate(() => App.go('recor')); await page.waitForFunction(() => !document.querySelector('.module-tabs [aria-current="page"]'), null, { timeout: 8000 }).catch(() => {});
    const r = await faixa(); assert.equal(await f.evaluate(() => App.tab), 'recor');
    await page.click('.module-tabs [data-tab-id="geral"]'); await f.waitForFunction(() => App.tab === 'geral', null, { timeout: 8000 }).catch(() => {});
    assert.equal(await f.evaluate(() => App.tab), 'geral', 'clicar na aba de antes volta a ela'); assert.equal(r.destaque, '', 'a aba de antes não fica destacada · ' + JSON.stringify(r)); assert.match(r.hash, /tab=recor/, 'o endereço acompanha');
    await page.waitForFunction(() => document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId === 'geral', null, { timeout: 8000 }); assert.doesNotMatch((await faixa()).hash, /recor/);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-04 (revisão): depois de um atalho interno, clicar na aba de antes (a mesma da rota) leva o módulo de volta a ela (antes não fazia nada)
  async 'NAV-04 volta à aba da rota depois do atalho'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/oee?tab=overview', 'Produção', { espera: 2500 });
    const f = await quadro(page, 'Produção');
    await f.click('[data-vgl-go="stops"]');
    await page.waitForFunction(() => document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId === 'stops', null, { timeout: 8000 });
    assert.match(await page.evaluate(() => location.hash), /tab=stops/, 'endereço acompanha o atalho');
    await page.click('.module-tabs [data-tab-id="overview"]'); await espera(2500);
    const r = await page.evaluate(() => ({ mod: document.querySelector('iframe[title="Módulo Produção"]').contentWindow.vacPagina.info().aba, hl: document.querySelector('.module-tabs [aria-current="page"]')?.dataset.tabId, hash: location.hash }));
    assert.deepEqual(r, { mod: 'overview', hl: 'overview', hash: '#/oee?tab=overview' }, 'módulo, destaque e endereço na Visão geral');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-06/NAV-07/NAV-10: 1ª abertura com CPU lenta: o quadro só aparece já no período da casca (Mês, não "Hoje"), com aviso enquanto prepara,
  // e a casca não desce quando as abas chegam (CLS da casca < 0,02; antes 0,03 a 0,08)
  async 'NAV-10 primeira abertura sem trocar o período'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/inicio', null, { cpu: 4, espera: 3000 });
    await page.evaluate(() => { window.__cls = 0; new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift' }); });
    const r = await page.evaluate(() => new Promise(ok => {
      document.querySelector('.sidebar .nav-item[title="Produção"]').click(); const t0 = performance.now(); let aviso = false;
      const passo = () => { const f = document.querySelector('iframe[title="Módulo Produção"]'); aviso = aviso || /Preparando/.test(document.querySelector('.frames-area')?.innerText || '');
        let vis = false, per = '';
        try { vis = !!f && getComputedStyle(f).visibility === 'visible' && f.contentDocument.body.innerText.length > 200; if (vis) { const g = f.contentDocument.querySelector('#gFilters'); per = [...g.querySelectorAll('input')].slice(0, 1).map(i => i.value).join() + '|' + [...g.querySelectorAll('button.on,button[aria-pressed="true"],.on')].map(x => x.textContent.trim()).filter(Boolean)[0]; } } catch (e) { }
        if (vis) return ok({ per, aviso, t: Math.round(performance.now() - t0) });
        if (performance.now() - t0 > 30000) return ok({ per: 'nunca visível', aviso }); requestAnimationFrame(passo); };
      requestAnimationFrame(passo); }));
    await espera(2500);
    const cls = await page.evaluate(() => window.__cls);
    assert.equal(r.per, '01/11/2026|Mês', 'o primeiro quadro visível já está no Mês · ' + JSON.stringify(r));
    assert.ok(r.aviso, 'aviso "Preparando…" enquanto o módulo abre');
    assert.ok(cls < 0.02, 'casca sem salto de layout · CLS ' + cls);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-09: com a fonte da marca demorando (pasta lenta), o texto aparece com a fonte reserva em vez de ficar invisível
  async 'NAV-09 texto visível enquanto a fonte carrega'(b, porta) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: TZ }), page = await ctx.newPage();
    await page.route(/\.otf(\?|$)/, async r => { await espera(4000); r.fulfill({ status: 404, body: '' }); });
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + porta + '/Plataforma.html?demo=1#/inicio');
    const h = page.locator('.page-heading h1').first(); await h.waitFor({ timeout: 30000 }); await espera(600);
    // captura direta pelo CDP: o screenshot do Playwright espera as fontes carregarem e esconderia o problema
    const bb = await h.boundingBox(), cdp = await ctx.newCDPSession(page);
    const png = (await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: bb.x, y: bb.y, width: bb.width, height: bb.height, scale: 1 } })).data;
    const escuros = await page.evaluate(async src => { const i = new Image(); await new Promise(r => { i.onload = r; i.src = 'data:image/png;base64,' + src; }); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let n = 0; for (let k = 0; k < d.length; k += 4) if (d[k] + d[k + 1] + d[k + 2] < 300) n++; return n; }, png);
    assert.ok(escuros > 100, 'título desenhado com a fonte reserva · pixels escuros ' + escuros);
    await ctx.close();
  },
  // ICO-05: o símbolo de texto vira ícone antes da próxima pintura depois de um redesenho (antes: 120 ms depois, botão piscando)
  async 'ICO-05 símbolos trocados antes da pintura'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/gel', 'Gestão de Gel', { espera: 2500 });
    const f = await quadro(page, 'Gestão de Gel');
    const n = await f.evaluate(async () => { const crus = () => [...document.querySelectorAll('main button, main a.b, nav.vtabs button, .modal button')].filter(b => b.firstChild && b.firstChild.nodeType === 3 && /^\s*[⇩⤓⬇↻⟳✓✔▶⛁▣⏸✗✕✖↪↶✎⎙←＋⚙⌕]/u.test(b.firstChild.textContent)).length;
      render({ aba: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return crus(); });
    assert.equal(n, 0, 'nenhum botão com o símbolo cru no quadro seguinte ao redesenho');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-11: o título da aba do navegador acompanha a página e a aba
  async 'NAV-11 título da aba do navegador'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/inicio', null);
    await page.waitForFunction(() => /Visão da linha/.test(document.title), null, { timeout: 15000 }).catch(() => {});
    const t1 = await page.title();
    await page.evaluate(() => { location.hash = '#/oee?tab=sqdcp'; }); await pronto(page, 'Produção'); await espera(1500);
    const t2 = await page.title();
    await page.evaluate(() => { location.hash = '#/relatorios'; }); await espera(1200);
    const t3 = await page.title();
    assert.match(t1, /^Visão da linha/, 'início · ' + t1);
    assert.match(t2, /^Produção · SQDCP/, 'Produção › SQDCP · ' + t2);
    assert.match(t3, /^Relatórios e formulários/, 'Relatórios · ' + t3);
    assert.ok([t1, t2, t3].every(t => /Vacutainer$/.test(t)), 'marca no fim · ' + [t1, t2, t3]);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-12: abrir um módulo pelo cartão da Visão da linha não deixa o foco no BODY
  async 'NAV-12 foco vai para o conteúdo'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/inicio', null, { espera: 2500 });
    const bt = page.locator('.safety-item').first(); await bt.waitFor({ timeout: 20000 }); await bt.focus(); await page.keyboard.press('Enter');
    await pronto(page, 'Produção'); await espera(800);
    const foco = await page.evaluate(() => { const a = document.activeElement; return a ? a.tagName + '#' + a.id : ''; });
    assert.equal(foco, 'MAIN#conteudo', 'foco no conteúdo · ' + foco);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-14: link que abre outra página corrige o endereço (antes só o caso do Portal)
  async 'NAV-14 endereço corrigido no redirecionamento'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/oee?tab=equip', 'Equipamentos');
    assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip/, 'endereço passa a ser o do Equipamentos');
    await page.evaluate(() => { location.hash = '#/oee?tab=equip'; }); await espera(1200);
    assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip/, 'idem ao digitar o endereço');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // ICO-02/03/04: barra de comandos com ícone em todos os botões; Backup ≠ Conectar pasta; Sincronizar ≠ Atualizar; menu com ícones distintos
  async 'ICO-02 ícones da barra e do menu'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/oee', 'Produção');
    const menuIc = await page.evaluate(() => [...document.querySelectorAll('.sidebar nav .nav-item')].map(b => ({ t: b.title, d: b.querySelector('svg')?.innerHTML })));
    const d = n => menuIc.find(m => m.t === n)?.d;
    assert.ok(d('Produção') && d('Linha 360°') && d('Produção') !== d('Linha 360°'), 'Produção e Linha 360° com ícones diferentes no menu');
    assert.equal(new Set(menuIc.map(m => m.d)).size, menuIc.length, 'cada página com o seu ícone · ' + menuIc.map(m => m.t));
    const barra = () => page.evaluate(() => [...document.querySelectorAll('.engine-commands button')].map(b => ({ id: b.dataset.cmd || '', t: b.textContent.trim(), ic: b.querySelector('svg')?.dataset.icone || '' })));
    const oee = await barra(), ic = id => oee.find(c => c.id === id)?.ic;
    assert.equal(ic('btnBackup'), 'salvar', 'Backup com o disquete · ' + JSON.stringify(oee));
    assert.notEqual(ic('btnSync'), 'refresh', 'Sincronizar não usa o ícone de Atualizar');
    const pasta = await page.evaluate(() => [...document.querySelectorAll('button')].filter(b => /Conectar pasta/.test(b.textContent)).map(b => b.querySelector('svg')?.dataset.icone));
    assert.ok(!pasta.includes(ic('btnBackup')), 'Conectar pasta e Backup diferentes');
    for (const [hash, titulo] of [['#/gel', 'Gestão de Gel'], ['#/paradas', 'Paradas'], ['#/equip', 'Equipamentos'], ['#/inic', 'Iniciativas / Ações'], ['#/linha', 'Linha 360°']]) {
      await page.evaluate(h => { location.hash = h; }, hash); await pronto(page, titulo); await espera(2500);
      const L = await barra(), sem = L.filter(c => !c.ic);
      assert.deepEqual(sem, [], titulo + ': todos os comandos com ícone');
      assert.ok(!L.some(c => /^\+/.test(c.t)), titulo + ': sem "+" digitado no rótulo · ' + L.map(c => c.t));
    }
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
  // NAV-13: barra de abas fixa abaixo do cabeçalho em tela larga; atalho interno e scrollIntoView param abaixo dela; janela do módulo e impressão sem barra fixa
  async 'NAV-13 barra de abas fixa'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/oee?tab=overview', 'Produção', { largura: 1366, altura: 768, espera: 2500 });
    const med = () => page.evaluate(() => { const t = document.querySelector('.module-toolbar'), r = t.getBoundingClientRect(); return { pos: getComputedStyle(t).position, top: Math.round(r.top), bot: Math.round(r.bottom), topo: Math.round(document.querySelector('.topbar').getBoundingClientRect().bottom), fa: Math.round(document.querySelector('.frames-area').getBoundingClientRect().top) }; });
    await page.evaluate(() => scrollTo(0, 1500)); await espera(300);
    const a = await med(); assert.ok(a.top === a.topo && a.fa < 0, 'barra presa logo abaixo do cabeçalho · ' + JSON.stringify(a));
    const f = await quadro(page, 'Produção'), bt = await f.waitForSelector('[data-vgl-go="stops"]'); await bt.scrollIntoViewIfNeeded(); await espera(200); await bt.click(); await espera(1800);
    const c = await med(); assert.ok(c.fa >= c.bot - 1 && c.fa <= c.bot + 24, 'Explorar dados: começo do módulo logo abaixo da barra · ' + JSON.stringify(c));
    const s = await f.evaluate(() => { const els = [...document.querySelectorAll('h2,h3')].filter(e => e.getClientRects().length); const e = els[Math.floor(els.length / 2)]; e.scrollIntoView({ block: 'start' }); return e.getBoundingClientRect().top; });
    await espera(300); const d = await med(), alvo = await page.evaluate(t => Math.round(document.querySelector('iframe[title="Módulo Produção"]').getBoundingClientRect().top) + 0, null);
    const topoAlvo = alvo + await f.evaluate(() => { const els = [...document.querySelectorAll('h2,h3')].filter(e => e.getClientRects().length); return Math.round(els[Math.floor(els.length / 2)].getBoundingClientRect().top); });
    assert.ok(topoAlvo >= d.bot, 'scrollIntoView do módulo não fica embaixo da barra · alvo ' + topoAlvo + ' barra ' + d.bot);
    await f.evaluate(() => { const o = document.createElement('div'); o.className = 'overlay'; o.id = 'tOv'; o.style.cssText = 'position:fixed;inset:0'; o.textContent = 'Janela fictícia'; document.body.appendChild(o); }); await espera(900);
    assert.equal((await med()).pos, 'static', 'janela do módulo aberta: barra volta ao lugar');
    await f.evaluate(() => document.getElementById('tOv').remove()); await espera(900);
    await page.emulateMedia({ media: 'print' }); assert.equal((await med()).pos, 'static', 'impressão sem barra fixa'); await page.emulateMedia({ media: 'screen' });
    // celular: a barra rola com a página, como antes
    await page.setViewportSize({ width: 390, height: 844 }); await espera(500); assert.notEqual((await med()).pos, 'sticky', 'celular sem barra fixa');
    assert.deepEqual(semRuido(erros), []); await ctx.close();
    // SQDCP continua uma A4 paisagem (regra de impressão do quadro intacta)
    const n = await abrir(b, porta, '#/oee?tab=sqdcp', 'Produção', { espera: 2500 }), fq = await quadro(n.page, 'Produção');
    const a4 = await fq.evaluate(() => [...document.styleSheets].some(sh => { try { return [...sh.cssRules].some(r => /@page/.test(r.cssText) && /a4 landscape/i.test(r.cssText)); } catch (e) { return false; } }));
    assert.ok(a4, 'SQDCP com @page A4 paisagem'); await n.ctx.close();
  },
  // ICO-01: Exportar e Imprimir com o mesmo desenho também onde não havia ícone (Gel, Linha 360°)
  async 'ICO-01 exportar e imprimir com ícone'(b, porta) {
    const { page, erros, ctx } = await abrir(b, porta, '#/gel?tab=pend', 'Gestão de Gel', { espera: 2500 });
    const f = await quadro(page, 'Gestão de Gel');
    const g = await f.evaluate(() => [...document.querySelectorAll('button')].filter(b => /^\s*Exportar/.test(b.textContent) && b.getClientRects().length).map(b => { const t = document.createElement('div'); t.innerHTML = vacIcone('baixar'); return b.querySelector('svg.vi')?.innerHTML === t.firstChild.innerHTML; }));
    assert.ok(g.length && g.every(Boolean), 'Gel: Exportar com o ícone baixar · ' + JSON.stringify(g));
    await page.evaluate(() => { location.hash = '#/gel?tab=painel'; }); await espera(1500);
    const cal = await f.evaluate(() => { const t = document.createElement('div'); t.innerHTML = vacIcone('calendario'); const L = [...document.querySelectorAll('.vdf-b')].filter(b => b.getClientRects().length); return { n: L.length, iguais: L.every(b => b.querySelector('svg')?.innerHTML === t.firstChild.innerHTML) }; });
    assert.ok(cal.n > 0 && cal.iguais, 'campo de data com o mesmo calendário do vacIcone · ' + JSON.stringify(cal));
    await page.evaluate(() => { location.hash = '#/linha?tab=cil'; }); await pronto(page, 'Linha 360°'); await espera(2500);
    const fl = await quadro(page, 'Linha 360°');
    const l = await fl.evaluate(() => [...document.querySelectorAll('button')].filter(b => /^\s*Imprimir/.test(b.textContent) && b.getClientRects().length).map(b => !!b.querySelector('svg')));
    assert.ok(l.length && l.every(Boolean), 'Linha 360°: Imprimir com ícone · ' + JSON.stringify(l));
    const casca = await page.evaluate(() => [...document.querySelectorAll('.engine-commands button')].filter(b => /Imprimir/.test(b.textContent)).map(b => b.querySelector('svg')?.dataset.icone));
    assert.ok(casca.every(n => n === 'imprimir'), 'barra: Imprimir com o mesmo ícone · ' + casca);
    assert.deepEqual(semRuido(erros), []); await ctx.close();
  },
};

(async () => {
  const srv = require(ROOT + '/scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch(require('./chromium.cjs')()), porta = srv.address().port;
  const so = process.argv.slice(2), falhas = [];
  try {
    for (const [nome, fn] of Object.entries(CASOS)) {
      if (so.length && !so.some(s => nome.startsWith(s))) continue;
      try { await fn(browser, porta); console.log('ok  ', nome); } catch (e) { falhas.push(nome); console.log('FALHA', nome, '·', String(e.message).split('\n')[0]); }
    }
  } finally { await browser.close(); srv.close(); }
  if (falhas.length) { console.log(falhas.length + ' caso(s) falharam'); process.exit(1); }
  console.log('consultoria-qa-r3-nav: todos os casos passaram');
})().catch(e => { console.error(e); process.exit(1); });
