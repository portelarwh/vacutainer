// Entrega 4 · Ficha do equipamento › Mapa · Task 3 (22/12/2026): no Equipamentos, o botão Mapa (ficha e gaveta) abre a Linha 360° por cima
// (casca, #foco=COD&sobre=1); ao fechar, a ficha continua na mesma aba, seção e rolagem, o foco volta ao botão que abriu e o local vem do
// export relido. A ficha mostra o caminho na árvore (pai do cadastro) e a galeria (capa do cadastro + fotos do export da Linha 360°, com a
// chave "incluir filhos"). Condições: 1 (nada digitado se perde), 4 (gravação pendente não aparece como certa), 7 (a abertura não lê as
// 1.000 fotos; tempo medido contra a main com EQ_MAPA_TEMPO=1) e 360x640 com DejaVu. Demonstração e pasta fictícia (OPFS); dados
// fictícios; sem internet.
//   node testes/plataforma/equip-mapa.cjs                       → teste
//   EQ_MAPA_TEMPO=1 EQ_MAPA_HTML=<Plataforma.html> node …        → só a medição do tempo de abertura (3 vezes), para comparar com a main
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs');
const HTML = process.env.EQ_MAPA_HTML ? path.resolve(process.env.EQ_MAPA_HTML) : path.resolve(__dirname, '../../Plataforma.html');
const html = fs.readFileSync(HTML);
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos';
const ok = m => console.log('ok ' + m);
/* na janela, não no documento: sob carga o script roda no documento em branco do quadro, que é trocado em seguida */
const DEJAVU = () => window.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = "*{font-family:'DejaVu Sans'!important}"; document.head.appendChild(s); });
const menu = (page, nome) => page.locator('nav[aria-label="Navegação principal"] button[aria-label="' + nome + '"]').click();
const aberta = (f, cod) => f.waitForFunction(c => typeof App !== 'undefined' && App.sobre === c && !!document.querySelector('#l3Sobre'), cod, { timeout: 20000 });
const fechada = page => page.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 10000 });
const fecharBotao = page => page.locator('.module-sobre .sobre-fechar').click();
const sobreLinha = async page => (await page.locator('.module-sobre iframe[title="' + LINHA + '"]').elementHandle({ timeout: 30000 })).contentFrame();
/* foco de volta: a casca devolve o foco depois da releitura (até 2 s); confere de novo 1 s depois (um redesenho tardio não passa) */
const focoEm = async (page, fe, sel) => { for (const [ms, timeout] of [[0, 8000], [1000, 50]]) { if (ms) await page.waitForTimeout(ms);
  await page.waitForFunction(([s]) => { const fr = document.querySelector('iframe[title="Módulo Equipamentos"]'), d = fr && fr.contentDocument;
  return document.activeElement === fr && !!d && !!d.activeElement && d.activeElement.matches(s); }, [sel], { timeout }).catch(async e => {
  const onde = await page.evaluate(() => { const fr = document.querySelector('iframe[title="Módulo Equipamentos"]'), a = document.activeElement, d = fr && fr.contentDocument.activeElement;
    return (a.tagName + '.' + a.className + '[' + (a.title || '') + ']') + ' / ' + (d ? d.outerHTML.slice(0, 160) : '-') + ' / quadros: ' + [...document.querySelectorAll('iframe')].map(i => i.title).join(', '); });
  throw new Error('foco esperado em ' + sel + (ms ? ' (1 s depois)' : '') + '; está em ' + onde); }); } };
const vazio = f => f.evaluate(() => { const v = document.querySelector('.l3-vp').getBoundingClientRect(), pins = [...document.querySelectorAll('#cv [data-pin],#cv [data-foto],#cv .l3-fg')].map(b => b.getBoundingClientRect());
  for (let y = Math.max(v.top, 0) + 40; y < Math.min(v.bottom, innerHeight) - 40; y += 23) for (let x = v.left + 40; x < v.right - 40; x += 31) if (pins.every(r => Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) > 60)) return { x, y };
  return null; });
const noQuadro = async (page, p) => { const r = await page.locator('.module-sobre iframe').boundingBox(); return { x: r.x + p.x, y: r.y + p.y }; };
async function arrastar(page, f, sel, dx, dy) {
  const b = await f.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 5 }); await page.mouse.up();
}
const regiao = fe => fe.locator('[data-eqmapa="topo"]').innerText();

/* cenário da demonstração (feito na Linha 360°): EQ01 > EQ02 (ponto 7), EQ03; EQ04 sem local; capa da EQ02 no cadastro; dono das fotos */
async function cenarioDemo(page) {
  await page.goto(page.__base + '/?demo=1#/linha');
  const f = await quadro(page, LINHA); await f.waitForSelector('#ficha');
  const F = await f.evaluate(async () => {
    const c = JSON.parse(JSON.stringify(vacCad())), eq = (codigo, nome, pai, mais) => ({ codigo, nome, tipo: 'equipamento', ativo: true, pai, ...mais });
    c.equipamentos = [eq('EQ01', 'Elevador fictício'), eq('EQ02', 'Talha fictícia', 'EQ01', { foto: 'Equipamentos/EQ02/capa-ficticia.jpg' }), eq('EQ03', 'Sensor fictício', 'EQ01'), eq('EQ04', 'Bomba fictícia'), eq('EQ06', 'Forno fictício')];
    vacDemo.salvar('cad', c);
    for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: [] } }, { silencio: true });
    for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ06', '2']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] }, { silencio: true });
    await lerFotos(true); const it = Fotos.r.itens.map(i => i.caminho);
    [['EQ02', 0], ['EQ03', 1], ['EQ01', 2], ['EQ02', 3]].forEach(([eq, i]) => Store.commit({ k: 'fotoDono', it: { id: it[i], arq: it[i], eq } }, { silencio: true }));
    App.sel = '1'; ir('mapa'); return it.slice(0, 4);
  });
  return { f, F };
}

async function demonstracao(browser, base) {
  const erros = [], externos = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage(); page.__base = base; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  const { f, F } = await cenarioDemo(page);
  await menu(page, 'Equipamentos'); const fe = await quadro(page, EQUIP);
  await fe.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function' && !!Ext.lin, null, { timeout: 60000 });

  // A · gaveta e ficha: botão Mapa (também sem local); "Ver na planta" não aparece mais nelas
  await fe.evaluate(() => { App.tab = 'saude'; App.viz = 'quadro'; App.gav = 'EQ02'; render(); });
  assert.equal(await fe.locator('.gav button[data-mapa="EQ02"][data-mapa-de="gav"]').innerText(), 'Mapa');
  assert.doesNotMatch(await fe.locator('.gav .gv-a').innerText(), /Ver na planta/);
  await fe.evaluate(() => { App.gav = 'EQ04'; render(); });
  assert.equal(await fe.locator('.gav button[data-mapa="EQ04"][data-mapa-de="gav"]').count(), 1, 'gaveta de equipamento sem local também tem Mapa');
  await fe.evaluate(() => { App.gav = null; App.eq = 'EQ02'; App.fsub = 'visao'; ir('equip'); });
  assert.equal(await fe.locator('.ficha button[data-mapa="EQ02"][data-mapa-de="ficha"]').innerText(), 'Mapa');
  /* o "Ver na planta" do equipamento saiu (é o Mapa); fica só o da camada ITP, na linha do período (como na main) */
  const vp = await fe.evaluate(() => [...document.querySelectorAll('.ficha a')].filter(a => /Ver na planta/.test(a.textContent)).map(a => decodeURIComponent(a.getAttribute('href'))));
  assert.equal(vp.length, 1, 'um "Ver na planta" na ficha: ' + JSON.stringify(vp)); assert.match(vp[0], /camada=itp/); assert.doesNotMatch(vp[0], /foco=|ponto=/);
  await fe.evaluate(() => { App.eq = 'EQ04'; render(); });
  assert.equal(await fe.locator('.ficha button[data-mapa="EQ04"][data-mapa-de="ficha"]').count(), 1, 'ficha de equipamento sem local também tem Mapa');
  assert.match(await regiao(fe), /sem local no mapa/);
  /* rodada final (E4): no papel, a ficha fica como na main: sem o botão Mapa, a galeria, o caminho e o local */
  await fe.evaluate(() => { App.eq = 'EQ02'; App.fsub = 'visao'; render(); }); await fe.locator('#eqGal').waitFor();
  await page.emulateMedia({ media: 'print' });
  const imp = await fe.evaluate(() => ['.ficha [data-mapa]', '#eqGal', '[data-eqmapa]'].map(q => [q, [...document.querySelectorAll(q)].filter(e => e.getClientRects().length).length]));
  await page.emulateMedia({ media: 'screen' });
  assert.deepEqual(imp, [['.ficha [data-mapa]', 0], ['#eqGal', 0], ['[data-eqmapa]', 0]], 'na impressão: sem Mapa, galeria nem caminho');
  ok('A botão Mapa na gaveta e na ficha (com e sem local); "Ver na planta" do equipamento saiu das duas; o da camada ITP fica na ficha');

  // B · caminho na árvore (pai do cadastro); sem pai, só o próprio; local pelo export
  await fe.evaluate(() => { App.eq = 'EQ02'; render(); });
  assert.equal(await fe.locator('[data-eqcaminho]').innerText(), 'Elevador fictício › Talha fictícia');
  assert.match(await regiao(fe), /Ponto 7\b/);
  await fe.evaluate(() => { App.eq = 'EQ06'; render(); });
  assert.equal(await fe.locator('[data-eqcaminho]').innerText(), 'Forno fictício', 'sem pai: só o próprio');
  ok('B caminho na árvore pelo pai do cadastro (sem pai, só o próprio) e local pelo export');

  // C · galeria: capa do cadastro primeiro, depois as fotos do export com o mesmo código; chave "incluir filhos"; contagem com a pasta lida
  await fe.evaluate(() => { App.eq = 'EQ02'; render(); });
  const exp = await fe.evaluate(() => Ext.lin.fotos.filter(x => x.eq === 'EQ02').map(x => x.arq));
  assert.deepEqual(exp.slice().sort(), [F[0], F[3]].sort(), 'cenário: duas fotos da EQ02 no export');
  const tiles = () => fe.locator('#eqGal [data-eqgal-item]').evaluateAll(L => L.map(b => b.dataset.eqcapa != null ? 'capa:' + b.dataset.eqcapa : b.dataset.mapaFoto));
  assert.deepEqual(await tiles(), ['capa:Equipamentos/EQ02/capa-ficticia.jpg', ...exp]);
  assert.match(await fe.locator('[data-eqgal-n]').innerText(), /2 fotos/);
  await fe.waitForFunction(a => { const im = document.querySelector('#eqGal img[data-vac-img="' + a + '"]'); return im && im.getAttribute('src'); }, exp[0], { timeout: 10000 });
  assert.equal(await fe.locator('#eqGalFilhos').count(), 0, 'EQ02 não tem filhos: sem a chave');
  await fe.evaluate(() => { App.eq = 'EQ01'; render(); });
  const so01 = await tiles();
  await fe.locator('#eqGalFilhos').check();
  const todos = await tiles(), daArvore = await fe.evaluate(() => Ext.lin.fotos.filter(x => ['EQ01', 'EQ02', 'EQ03'].includes(x.eq)).map(x => x.arq));
  assert.deepEqual(so01, await fe.evaluate(() => Ext.lin.fotos.filter(x => x.eq === 'EQ01').map(x => x.arq)));
  assert.deepEqual(todos.slice().sort(), daArvore.slice().sort(), 'com a chave, as dos filhos');
  for (const a of todos) assert.match(await fe.locator(`#eqGal [data-mapa-foto="${a}"]`).innerText(), /EQ0[123]/, 'cada foto diz o código');
  await fe.locator('#eqGalFilhos').uncheck();
  ok('C galeria: capa do cadastro primeiro, fotos do export do equipamento, chave dos filhos e contagem');

  // D · clicar numa foto abre o Mapa com a foto
  await fe.evaluate(() => { App.eq = 'EQ02'; render(); });
  await fe.locator(`#eqGal [data-mapa-foto="${exp[0]}"]`).click();
  await aberta(f, 'EQ02');
  assert.equal(await page.evaluate(() => window.vacAppHost.sobre().hash), 'foco=EQ02&sobre=1&foto=' + encodeURIComponent(exp[0]));
  await f.waitForFunction(a => { const m = document.querySelector('#l3FotoModal'); return !!m && m.getClientRects().length && m.textContent.includes(a); }, exp[0], { timeout: 10000 })
    .catch(async () => { throw new Error('a foto não abriu na Linha 360°: ' + await f.evaluate(() => (document.querySelector('#l3FotoModal') || {}).outerHTML || 'sem #l3FotoModal')); });
  assert.equal(await f.evaluate(() => App.sobre), 'EQ02', 'focada no equipamento, com a foto por cima');
  await page.keyboard.press('Escape');   /* o 1º Esc fecha a foto; a sobreposição continua */
  await f.waitForFunction(() => !document.querySelector('#l3FotoModal'), null, { timeout: 5000 });
  assert.ok(await page.evaluate(() => !!window.vacAppHost.sobre()), 'a sobreposição continua aberta depois do 1º Esc');
  await page.keyboard.press('Escape'); await fechada(page);   /* o 2º fecha a sobreposição */
  await focoEm(page, fe, `[data-mapa-foto="${exp[0]}"]`);
  /* foto que não está na pasta: abre focada no equipamento, com um aviso curto */
  await page.evaluate(() => window.vacAppHost.sobrepor('linha', 'foco=EQ02&sobre=1&foto=' + encodeURIComponent('Linha/nao-existe-ficticia.jpg'), 'equip'));
  await aberta(f, 'EQ02');
  await f.waitForFunction(() => /Foto não encontrada/.test(document.body.innerText), null, { timeout: 8000 });
  assert.equal(await f.locator('#l3FotoModal').count(), 0);
  await fecharBotao(page); await fechada(page);
  ok('D foto da galeria abre o Mapa com a foto aberta (foco=COD&sobre=1&foto=…); 1º Esc fecha a foto, 2º a sobreposição; o foco volta à foto; foto ausente: aviso');

  // E · Mapa da ficha: mover o ponto e fechar; mesma aba, seção e rolagem; foco no Mapa; clique duplo abre uma vez
  await fe.evaluate(() => { App.eq = 'EQ02'; App.fsub = 'falhas'; render(); });
  await page.waitForTimeout(1500);   /* a casca acerta a altura do quadro ao conteúdo */
  await page.evaluate(() => window.scrollTo(0, 180)); const y0 = await page.evaluate(() => scrollY); assert.ok(y0 > 0, 'a página rola: ' + y0);
  /* pelo teclado (o clique do Playwright rolaria a página para mostrar o botão); Enter duas vezes = uma sobreposição */
  await fe.evaluate(() => document.querySelector('.ficha [data-mapa-de="ficha"]').focus({ preventScroll: true }));
  await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await aberta(f, 'EQ02');
  assert.deepEqual(await page.evaluate(() => window.vacAppHost.sobre()), { id: 'linha', hash: 'foco=EQ02&sobre=1', origem: 'equip' }, 'uma sobreposição, focada na EQ02');
  /* rodada final: o local diz o mesmo na faixa da Linha 360° e na ficha */
  const locF = await fe.evaluate(() => document.querySelector('[data-eqlocal] b')?.textContent), locL = await f.evaluate(() => document.querySelector('[data-sobre-onde] b')?.textContent);
  assert.match(locF, /^Ponto \d+ · /, 'ficha: ' + locF); assert.equal(locL, locF, 'faixa e ficha com o mesmo local');
  await f.click('[data-sobre-mover]'); await arrastar(page, f, '#cv [data-pin="7"]', 50, 30);
  if (await f.evaluate(() => App.sobreMov)) await f.click('[data-sobre-mover]');
  await fecharBotao(page); await fechada(page);
  await focoEm(page, fe, '.ficha button[data-mapa="EQ02"][data-mapa-de="ficha"]');
  assert.deepEqual(await fe.evaluate(() => [App.tab, App.eq, App.fsub, App.gav]), ['equip', 'EQ02', 'falhas', null]);
  assert.equal(await page.evaluate(() => scrollY), y0, 'mesma rolagem');
  ok('E Mapa da ficha (Enter duas vezes: uma sobreposição): abre a Linha 360° focada; fechar volta à mesma aba, seção e rolagem com o foco no Mapa');

  // F · o local vem do export relido ao fechar (Colocar no mapa de um equipamento sem local)
  await fe.evaluate(() => { App.eq = 'EQ04'; App.fsub = 'visao'; render(); });
  await fe.locator('.ficha [data-mapa-de="ficha"]').click(); await aberta(f, 'EQ04');
  await f.click('[data-sobre-colocar]'); const alvo = await noQuadro(page, await vazio(f)); await page.mouse.click(alvo.x, alvo.y);
  const novo = await f.evaluate(() => pontoDoEq('EQ04')); assert.ok(novo, 'EQ04 ganhou um ponto');
  assert.match(await regiao(fe), /sem local no mapa/, 'com a sobreposição aberta a ficha não é redesenhada');
  await fecharBotao(page); await fechada(page);
  await fe.waitForFunction(() => !/sem local/.test(document.querySelector('[data-eqmapa="topo"]').innerText), null, { timeout: 8000 });
  const nomeNovo = await fe.evaluate(id => Ext.lin.pontos.find(p => p.id === id).nome, novo);
  assert.match(await regiao(fe), new RegExp(nomeNovo), 'local do export relido: ' + nomeNovo);
  await focoEm(page, fe, '.ficha button[data-mapa="EQ04"][data-mapa-de="ficha"]');
  ok('F o local mostrado na ficha vem do export relido ao fechar');

  // G · Mapa da gaveta: o foco volta ao botão da gaveta (não ao da ficha)
  await fe.evaluate(() => { App.tab = 'saude'; App.viz = 'quadro'; App.gav = 'EQ02'; render(); }); await page.evaluate(() => window.scrollTo(0, 0));
  /* pelo teclado: a barra de comandos da casca (.engine-commands) fica por cima do topo do quadro e intercepta o clique do Playwright */
  await fe.locator('.gav [data-mapa-de="gav"]').focus(); await page.keyboard.press('Enter'); await aberta(f, 'EQ02');
  await page.keyboard.press('Escape'); await fechada(page);
  await focoEm(page, fe, '.gav button[data-mapa="EQ02"][data-mapa-de="gav"]');
  assert.deepEqual(await fe.evaluate(() => [App.tab, App.gav]), ['saude', 'EQ02']);
  ok('G Mapa da gaveta: Esc fecha e o foco volta ao Mapa da gaveta, com a gaveta aberta');
  /* rodada final (M3): fechar o Mapa da gaveta não leva a gaveta ao topo (renderGuardando, não render) */
  await fe.evaluate(() => { const st = document.createElement('style'); st.id = 'tGav'; st.textContent = '.gav{max-height:300px!important;overflow:auto!important}'; document.head.appendChild(st); });   /* gaveta com rolagem própria (tela baixa) */
  await fe.locator('.gav [data-mapa-de="gav"]').focus(); await page.keyboard.press('Enter'); await aberta(f, 'EQ02');
  const topo = await fe.evaluate(() => { const g = document.querySelector('.gav'); g.scrollTop = 120; return g.scrollTop; });
  assert.ok(topo > 50, 'a gaveta rola: ' + topo);
  await page.keyboard.press('Escape'); await fechada(page); await page.waitForTimeout(400);
  assert.equal(await fe.evaluate(() => document.querySelector('.gav').scrollTop), topo, 'a rolagem da gaveta fica ao fechar o Mapa');
  await fe.evaluate(() => document.getElementById('tGav').remove());
  ok('G rolagem da gaveta mantida ao fechar o Mapa');

  // H · condição 1 · nada digitado se perde: OS em preenchimento (foco no campo) e o filtro digitado
  await fe.evaluate(() => { App.gav = null; App.eq = 'EQ02'; App.fsub = 'visao'; ir('equip'); });
  await fe.fill('#eqQ', 'EQ0'); await fe.waitForTimeout(400);
  await fe.click('#eqOS'); await fe.fill('#oT', 'Trocar correia fictícia'); await fe.fill('#oD', 'Rascunho do detalhe');
  await fe.evaluate(() => { const d = document.querySelector('#oD'); d.focus(); d.setSelectionRange(3, 3); });
  await fe.evaluate(() => document.querySelector('.ficha [data-mapa-de="ficha"]').click());   /* o foco fica no campo */
  await aberta(f, 'EQ02');
  await f.click('[data-sobre-mover]'); await arrastar(page, f, '#cv [data-pin="7"]', -40, 20);   /* gravação na Linha 360° com a sobreposição aberta */
  if (await f.evaluate(() => App.sobreMov)) await f.click('[data-sobre-mover]');
  await fecharBotao(page); await fechada(page);
  await focoEm(page, fe, '#oD');
  assert.deepEqual(await fe.evaluate(() => [document.querySelector('#oT').value, document.querySelector('#oD').value, document.querySelector('#oD').selectionStart, document.querySelector('#eqQ').value]),
    ['Trocar correia fictícia', 'Rascunho do detalhe', 3, 'EQ0'], 'texto, cursor e filtro continuam');
  await fe.evaluate(() => document.querySelector('.mod-bg [data-x]').click());
  /* campo da ficha em edição (filtro com texto ainda não aplicado): a releitura não troca o campo */
  await fe.evaluate(() => { const q = document.querySelector('#eqQ'); window.__no = q; q.focus(); q.value = 'EQ02 fict'; q.setSelectionRange(4, 4); document.querySelector('.ficha [data-mapa-de="ficha"]').click(); });
  await aberta(f, 'EQ02'); await fecharBotao(page); await fechada(page);
  await focoEm(page, fe, '#eqQ');
  assert.deepEqual(await fe.evaluate(() => [document.querySelector('#eqQ') === window.__no, document.querySelector('#eqQ').value, document.querySelector('#eqQ').selectionStart]), [true, 'EQ02 fict', 4], 'o mesmo campo, com o texto e o cursor');
  await fe.evaluate(() => { App.f.q = ''; render(); });
  ok('H condição 1: OS em preenchimento e campo da ficha em edição continuam com o texto, o cursor e o foco');

  // N · casca: aba trocada por dentro do módulo e Mapa em menos de 1 s; fechar não reentrega a rota (mesma aba, ficha sem redesenho)
  //     e o endereço da casca guarda a aba; uma aba da casca clicada 0,5–1,5 s depois do fechamento funciona
  await fe.evaluate(() => { App.f.q = ''; App.eq = null; App.tab = 'saude'; App.viz = 'quadro'; App.gav = 'EQ02'; render(); }); await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(2500);   /* a casca já acompanhou a aba Quadro */
  await fe.locator('.gav [data-eqficha="EQ02"]').focus(); await page.keyboard.press('Enter');   /* Ficha completa: troca de aba por dentro (ir) */
  await fe.locator('.ficha [data-mapa-de="ficha"]').waitFor();
  await fe.evaluate(() => { window.__ficha = document.querySelector('.ficha'); window.__nr = 0; window.__r0 = render; render = function () { window.__nr++; return window.__r0.apply(this, arguments); }; });
  await fe.locator('.ficha [data-mapa-de="ficha"]').focus(); await page.keyboard.press('Enter'); await aberta(f, 'EQ02');
  await page.waitForTimeout(2500);   /* a casca acompanha a aba Equipamentos com a sobreposição aberta */
  await fecharBotao(page); await fechada(page);
  await focoEm(page, fe, '.ficha button[data-mapa="EQ02"][data-mapa-de="ficha"]'); await page.waitForTimeout(1000);
  assert.deepEqual(await fe.evaluate(() => [App.tab, document.querySelector('.ficha') === window.__ficha, window.__nr]), ['equip', true, 0], 'mesma aba e a ficha não foi redesenhada');
  assert.match(await page.evaluate(() => location.hash), /^#\/equip\?tab=equip\b/, 'o endereço da casca guarda a aba');
  await fe.locator('.ficha [data-mapa-de="ficha"]').focus(); await page.keyboard.press('Enter'); await aberta(f, 'EQ02');
  await fecharBotao(page); await fechada(page); await page.waitForTimeout(700);
  await page.locator('.module-tabs [data-tab-id="os"]').click();
  await fe.waitForFunction(() => App.tab === 'os', null, { timeout: 5000 }).catch(async () => { throw new Error('a aba da casca clicada 0,7 s depois do fechamento não abriu: ' + await fe.evaluate(() => App.tab)); });
  await fe.evaluate(() => { render = window.__r0; });
  ok('N casca: aba trocada por dentro e Mapa logo depois; fechar não reentrega a rota e guarda a aba no endereço; aba da casca logo depois funciona');

  // I · pasta de fotos não lida: "pasta não lida", sem número; export sem fotos: "não sei"; mapa indisponível: sem "sem local"
  const gal = () => fe.locator('#eqGal').innerText();
  await fe.evaluate(() => { window.__lin = Ext.lin; Ext.lin = { ...Ext.lin, fotosPasta: false }; App.tab = 'equip'; App.eq = 'EQ02'; render(); });
  assert.match(await gal(), /pasta não lida/); assert.doesNotMatch(await gal(), /\d+ fotos?\b/, 'sem contagem');
  await fe.evaluate(() => { const { fotos, fotosPasta, ...r } = window.__lin; Ext.lin = r; render(); });
  assert.match(await gal(), /não sei/i); assert.doesNotMatch(await gal(), /\d+ fotos?\b/);
  await fe.evaluate(() => { Ext.lin = null; Ext.linErr = 'Dados de Linha 360° em versão anterior'; render(); });
  assert.match(await regiao(fe), /Mapa indisponível/); assert.doesNotMatch(await fe.locator('.ficha').innerText(), /sem local/);
  assert.equal(await fe.locator('.ficha [data-mapa-de="ficha"]').count(), 1, 'o botão Mapa continua');
  await fe.evaluate(() => { Ext.lin = window.__lin; Ext.linErr = ''; render(); });
  ok('I pasta não lida sem número; export sem fotos "não sei"; mapa indisponível sem "sem local"');

  assert.deepEqual(erros, [], 'erros de JavaScript: ' + erros.join(' | '));
  assert.deepEqual(externos, []);
  await ctx.close();
}

// J · fora da casca: o Mapa é um link para a Linha 360° (sem sobreposição)
async function foraDaCasca(browser) {
  const srv = require('../../scripts/servidor-testes.cjs').server(); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message));
  try {
    await page.goto('http://127.0.0.1:' + srv.address().port + '/__modulos__/Equipamentos.html?demo=1#aba=equip');
    await page.waitForFunction(() => typeof App !== 'undefined' && !!document.querySelector('.ficha'), null, { timeout: 30000 });
    const cod = await page.evaluate(() => App.eq);
    const a = page.locator(`.ficha a[data-mapa="${cod}"][data-mapa-de="ficha"]`);
    assert.equal(await a.innerText(), 'Mapa'); assert.equal(await page.locator('.ficha button[data-mapa]').count(), 0);
    assert.match(decodeURIComponent(await a.getAttribute('href')), /Linha-360\.html.*#(foco=|camada=)/, 'link para a Linha 360°');
    assert.deepEqual(erros, []);
    ok('J fora da casca: Mapa é um link para a Linha 360°');
  } finally { await ctx.close(); srv.close(); }
}

// K · 360x640 com DejaVu: Mapa e galeria cabem, alvos de 44 px, sem rolagem lateral
async function telaPequena(browser, base, width = 360, height = 640) {
  const erros = [], ctx = await browser.newContext({ viewport: { width, height } }); await ctx.addInitScript(DEJAVU);
  const page = await ctx.newPage(); page.__base = base; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await cenarioDemo(page);
  await page.evaluate(() => { location.hash = '#/equip'; }); const fe = await quadro(page, EQUIP);
  await fe.waitForFunction(() => typeof App !== 'undefined' && !!Ext.lin, null, { timeout: 60000 });
  await fe.evaluate(() => { App.eq = 'EQ01'; App.fsub = 'visao'; ir('equip'); });
  await fe.locator('#eqGalFilhos').check();
  const m = await fe.evaluate(() => { const B = [...document.querySelectorAll('.ficha [data-mapa], #eqGal [data-eqgal-item], #eqGal label')].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect());
    return { dsw: document.documentElement.scrollWidth, w: innerWidth, fonte: getComputedStyle(document.querySelector('#eqGal')).fontFamily, n: B.length, minH: Math.min(...B.map(b => b.height)), minW: Math.min(...B.map(b => b.width)), dentro: B.every(b => b.left >= 0 && b.right <= innerWidth + .5) }; });
  assert.match(m.fonte, /DejaVu/);
  assert.ok(m.dsw <= m.w, 'sem rolagem lateral: ' + JSON.stringify(m));
  assert.ok(m.n >= 4 && m.minH >= 44 && m.minW >= 44 && m.dentro, 'Mapa, fotos e chave com 44 px e dentro da tela: ' + JSON.stringify(m));
  await fe.evaluate(() => { App.tab = 'saude'; App.viz = 'quadro'; App.gav = 'EQ02'; render(); });
  /* só a gaveta: a barra de filtros do Quadro já passa 4 px da tela em 360 px com DejaVu na main e9ef5cd (fora desta entrega) */
  const g = await fe.evaluate(() => { const b = document.querySelector('.gav [data-mapa-de="gav"]').getBoundingClientRect(), v = document.querySelector('.gav'); return { h: b.height, l: b.left, r: b.right, w: innerWidth, sw: v.scrollWidth, cw: v.clientWidth }; });
  assert.ok(g.h >= 44 && g.l >= 0 && g.r <= g.w && g.sw <= g.cw, 'Mapa da gaveta: ' + JSON.stringify(g));
  /* Task 4 · a sobreposição aberta pela gaveta: barra e faixa cabem, sem rolagem lateral, alvos de 44 px */
  await fe.locator('.gav [data-mapa-de="gav"]').focus(); await page.keyboard.press('Enter');
  const fl = await (await page.locator('.module-sobre iframe[title="' + LINHA + '"]:not(.abrindo)').elementHandle({ timeout: 60000 })).contentFrame();
  await aberta(fl, 'EQ02'); await page.waitForTimeout(800);
  const c = await page.evaluate(() => { const b = document.querySelector('.module-sobre .sobre-fechar').getBoundingClientRect(); return { dsw: document.documentElement.scrollWidth, w: innerWidth, h: b.height, r: b.right }; });
  assert.ok(c.dsw <= c.w && c.h >= 44 && c.r <= c.w, 'barra da sobreposição: ' + JSON.stringify(c));
  const fx = await fl.evaluate(() => { const x = document.querySelector('#l3Sobre'), B = [...x.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect());
    return { fonte: getComputedStyle(x).fontFamily, dsw: document.documentElement.scrollWidth, w: innerWidth, sw: x.scrollWidth, cw: x.clientWidth, minH: Math.min(...B.map(b => b.height)), dentro: B.every(b => b.left >= 0 && b.right <= innerWidth + .5) }; });
  assert.match(fx.fonte, /DejaVu/);
  assert.ok(fx.dsw <= fx.w && fx.sw <= fx.cw && fx.minH >= 44 && fx.dentro, 'faixa da Linha 360°: ' + JSON.stringify(fx));
  await page.locator('.module-sobre .sobre-fechar').click(); await fechada(page);
  assert.deepEqual(erros, []);
  ok('K ' + width + 'x' + height + ' com DejaVu: Mapa, galeria, chave, gaveta e a sobreposição (barra e faixa) cabem, alvos de 44 px, sem rolagem lateral');
  await ctx.close();
}

// L · pasta fictícia: export de versão anterior ou ausente → "Mapa indisponível" (a Linha 360° fecha dizendo o motivo dela);
// condição 4: com a gravação da Linha 360° segurada, a ficha não mostra o local novo como certo; depois de gravado, mostra
async function pasta() {
  const duas = require('./duas-estacoes.cjs');
  await duas('equip', EQUIP, async A => {
    const fe = A.f, ler = () => A.p.evaluate(() => window.__ler('linha360-base.json'));
    const regiaoTxt = () => fe.locator('[data-eqmapa="topo"]').innerText();
    /* pelo teclado: a barra de comandos da casca pode ficar por cima do botão e interceptar o clique do Playwright */
    const mapa = async () => { await fe.locator('.ficha [data-mapa-de="ficha"]').focus(); await A.p.keyboard.press('Enter'); };
    const base0 = await ler();
    const X = await fe.evaluate(sl => eqs().map(e => e.codigo).find(c => sl.includes(c)), (base0.exports.semLocal || []).map(String));
    assert.ok(X, 'um equipamento sem local no export');
    /* a casca entrega a rota de novo quando fica sabendo que a pasta conectou (no ciclo de aviso do módulo, alguns segundos depois numa
       máquina carregada): a ficha é aberta pela aba da casca (#/equip?tab=equip), e essa entrega cai na mesma aba. Antes, uma espera fixa de
       1,5 s e ir('equip') por dentro: a entrega atrasada voltava ao Quadro e a ficha não aparecia (Task 4, 1 vez em 8) */
    await fe.waitForFunction(() => App.tab === 'saude' && !!document.querySelector('#nav [data-t="equip"]'), null, { timeout: 15000 });
    await fe.evaluate(c => { App.eq = c; App.fsub = 'visao'; }, X);
    await A.p.evaluate(() => { location.hash = '#/equip?tab=equip'; });
    await fe.locator('.ficha [data-mapa-de="ficha"]').waitFor();
    assert.match(await regiaoTxt(), /sem local no mapa/);
    const indisponivel = async (tipo, re) => {
      await mapa();
      await fechada(A.p);
      await A.p.locator('.toast', { hasText: re }).first().waitFor({ timeout: 8000 });   /* os avisos da casca não são apagados à mão (o React é dono deles) */
      await fe.waitForFunction(() => /Mapa indisponível/.test(document.querySelector('[data-eqmapa="topo"]')?.innerText), null, { timeout: 8000 }).catch(async e => { throw new Error('esperava "Mapa indisponível": ' + JSON.stringify(await fe.evaluate(() => [App.tab, App.eq, App.fsub, document.querySelector('main,#app,body').innerText.slice(0, 300)]))); });
      assert.doesNotMatch(await fe.locator('.ficha').innerText(), /sem local/, 'sem inventar "sem local"');
      assert.equal(await fe.locator('.ficha [data-mapa-de="ficha"]').count(), 1, 'o botão Mapa continua');
      await focoEm(A.p, fe, '.ficha [data-mapa-de="ficha"]');
      ok('L ' + tipo + ': "Mapa indisponível", sem "sem local"; o Mapa abre a Linha 360°, que fecha com o motivo dela');
    };
    const gravar = b => A.p.evaluate(async b => { const w = await (await window.fixtureDir.getFileHandle('linha360-base.json', { create: true })).createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, b);
    // export de versão anterior (a Linha 360° ainda não foi aberta)
    const velha = JSON.parse(JSON.stringify(base0)); delete velha.schemaVersion; delete velha.exports.exportsVersion; await gravar(velha);
    await indisponivel('L1 export de versão anterior', /Linha 360°: base de versão anterior/);
    // condição 4 · gravação da Linha 360° segurada
    await gravar(base0); const lf = await quadro(A.p, LINHA); await lf.evaluate(() => vacAoVoltar()); await lf.waitForFunction(() => Store.baseFound && !Store.readErr, null, { timeout: 15000 });
    await mapa(); await aberta(lf, X);
    await lf.evaluate(() => { window.__save = Store.save; window.__lib = new Promise(r => { window.__libera = r; }); Store.save = async function () { await window.__lib; return window.__save.call(Store); }; });
    await lf.click('[data-sobre-colocar]'); const alvo = await noQuadro(A.p, await vazio(lf)); await A.p.mouse.click(alvo.x, alvo.y);
    await lf.waitForFunction(c => !!pontoDoEq(c) && Store.queue.length > 0, X, { timeout: 10000 });
    await fecharBotao(A.p); await fechada(A.p);
    await focoEm(A.p, fe, '.ficha [data-mapa-de="ficha"]');
    assert.match(await regiaoTxt(), /sem local no mapa/, 'antes da confirmação, a ficha não mostra o local novo');
    assert.equal((await ler()).exports.semLocal.map(String).includes(X), true, 'nada gravado ainda');
    await lf.evaluate(() => { Store.save = window.__save; window.__libera(); return Store.save(); });
    await lf.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
    await mapa(); await aberta(lf, X); await fecharBotao(A.p); await fechada(A.p);
    await fe.waitForFunction(() => !/sem local/.test(document.querySelector('[data-eqmapa="topo"]')?.innerText ?? 'sem local'), null, { timeout: 8000 });
    const pt = (await ler()).exports.pontos.find(p => (p.equipamentos || []).map(String).includes(X));
    assert.ok(pt && (await regiaoTxt()).includes(pt.nome), 'depois de gravado, o local novo: ' + await regiaoTxt());
    ok('L2 condição 4: com a gravação segurada a ficha continua "sem local"; gravado, mostra o ponto novo');
    // P · condição 1 no modo pasta com o relógio andando: fechar devolve o foco à janela do Equipamentos, que relê a pasta (vacAoVoltar);
    //     1 s depois do fechamento, o foco continua no Mapa (ou no campo em digitação), com o texto, o cursor e a rolagem da lista
    await A.p.setViewportSize({ width: 1000, height: 900 });   /* lista com rolagem própria (max-height) */
    const Y = await fe.evaluate(() => { App.f.q = ''; const c = eqs().map(e => e.codigo); App.eq = c[c.length - 1]; App.fsub = 'visao'; render(); return App.eq; });
    await fe.evaluate(() => { window.__voltou = 0; const v = vacAoVoltar; vacAoVoltar = function () { window.__voltou++; return v.apply(this, arguments); }; });
    const andar = () => A.p.evaluate(() => Date.now()).then(t => A.p.clock.setSystemTime(new Date(t + 20000)));   /* relógio andando, 20 s depois */
    const estado = () => fe.evaluate(() => { const l = document.querySelector('.card.lista'), q = document.querySelector('#eqQ'); return { lista: l && l.scrollTop, q: q && q.value, cur: q && q.selectionStart }; });
    await fe.evaluate(() => { const l = document.querySelector('.card.lista'); l.scrollTop = l.scrollHeight; });
    const e0 = await estado(); assert.ok(e0.lista > 40, 'a lista rola: ' + JSON.stringify(e0));
    await andar(); await mapa(); await aberta(lf, Y); await A.p.waitForTimeout(500);
    await fecharBotao(A.p); await fechada(A.p);
    await focoEm(A.p, fe, `.ficha button[data-mapa="${Y}"][data-mapa-de="ficha"]`);
    assert.ok(await fe.evaluate(() => window.__voltou) >= 1, 'a releitura da pasta ao voltar o foco aconteceu (relógio andando)');
    assert.equal((await estado()).lista, e0.lista, 'a lista continua na mesma rolagem');
    /* campo em digitação: o filtro da lista com texto e cursor */
    await fe.locator('#eqQ').fill('EQ'); await A.p.waitForTimeout(500);
    await fe.evaluate(() => { const q = document.querySelector('#eqQ'); q.focus(); q.setSelectionRange(1, 1); window.__voltou = 0; });
    await andar(); await fe.evaluate(() => document.querySelector('.ficha [data-mapa-de="ficha"]').click()); await aberta(lf, Y); await A.p.waitForTimeout(500);
    await fecharBotao(A.p); await fechada(A.p);
    await focoEm(A.p, fe, '#eqQ');
    assert.ok(await fe.evaluate(() => window.__voltou) >= 1, 'releu a pasta de novo');
    const e1 = await estado(); assert.deepEqual([e1.q, e1.cur], ['EQ', 1], 'texto e cursor do campo em digitação');
    /* a ordem que fazia a parte P falhar às vezes (Task 4): a releitura da pasta (vacAoVoltar, disparada pelo foco que a casca devolve ao quadro)
       termina antes da releitura do mapa (vacAoFecharSobre). Com a sobreposição aberta o quadro de baixo é inerte e o campo perde o foco; o
       redesenho troca o campo e a casca focava o campo novo pelo seletor, com o cursor no início. Aqui a ordem é forçada (mapa 600 ms mais lento) */
    await fe.evaluate(() => { const q = document.querySelector('#eqQ'); q.focus(); q.setSelectionRange(1, 1); window.__voltou = 0; window.__ordem = [];
      const rl = relerLinha, rg = renderGuardando; window.__desfaz = () => { relerLinha = rl; renderGuardando = rg; }; relerLinha = function () { window.__ordem.push('mapa'); return new Promise(ok => setTimeout(ok, 600)).then(() => rl.apply(this, arguments)); };
      renderGuardando = function () { window.__ordem.push('pasta'); return rg.apply(this, arguments); }; });
    await andar(); await fe.evaluate(() => document.querySelector('.ficha [data-mapa-de="ficha"]').click()); await aberta(lf, Y); await A.p.waitForTimeout(500);
    await fecharBotao(A.p); await fechada(A.p);
    await focoEm(A.p, fe, '#eqQ');
    assert.deepEqual(await fe.evaluate(() => window.__ordem), ['mapa', 'pasta'], 'a pasta foi relida enquanto o mapa ainda era lido');
    const e2 = await estado(); assert.deepEqual([e2.q, e2.cur], ['EQ', 1], 'texto e cursor do campo, com o campo redesenhado antes de o foco voltar');
    await fe.evaluate(() => window.__desfaz());
    await fe.evaluate(() => { App.f.q = ''; render(); });
    await A.p.setViewportSize({ width: 1440, height: 900 });
    ok('P condição 1 no modo pasta, relógio andando: a releitura ao voltar o foco não tira o foco do Mapa nem do campo, nem o texto, o cursor e a rolagem da lista');
    /* Q · EQUIP-MAPA-FOCO: a casca às vezes só fica sabendo que a pasta conectou (aviso do módulo, a cada 1,8 s) depois de fechar o Mapa, e posiciona o
       módulo de novo (religou): a ficha era redesenhada e o foco caía no corpo da página (3 falhas de L1 no CI). Aqui o aviso é segurado até o foco voltar */
    const aviso = v => fe.evaluate(v => { if (!window.__con) { window.__con = vacPagina.conectado; window.__ir = []; const ir0 = vacPagina.ir; vacPagina.ir = function (a, h, c, o) { window.__ir.push(!!(o && o.religou)); return ir0.apply(this, arguments); }; }
      vacPagina.conectado = v ? window.__con : () => false; window.__ir.length = 0; window.__no = document.activeElement; }, v);
    await A.p.setViewportSize({ width: 1000, height: 900 });
    await aviso(false); await A.p.waitForTimeout(2500);
    await fe.evaluate(() => { const l = document.querySelector('.card.lista'); l.scrollTop = l.scrollHeight; }); const lista0 = (await estado()).lista; assert.ok(lista0 > 40, 'a lista rola');
    await mapa(); await aberta(lf, Y); await fecharBotao(A.p); await fechada(A.p);
    await focoEm(A.p, fe, '.ficha [data-mapa-de="ficha"]');
    const y0 = await A.p.evaluate(() => scrollY);
    await aviso(true);
    await fe.waitForFunction(() => window.__ir.includes(true) && !window.__no.isConnected, null, { timeout: 8000 });
    await focoEm(A.p, fe, '.ficha [data-mapa-de="ficha"]');
    assert.deepEqual([await A.p.evaluate(() => scrollY), (await estado()).lista], [y0, lista0], 'nem a tela nem a lista rolam');
    await A.p.setViewportSize({ width: 1440, height: 900 });
    ok('Q aviso de conexão que chega depois de fechar o Mapa: a ficha é redesenhada e o foco continua no Mapa');
    // export ausente
    await A.p.evaluate(() => window.fixtureDir.removeEntry('linha360-base.json')); await lf.evaluate(() => vacAoVoltar());
    /* 3.2.198: a releitura da Linha 360° termina antes do Mapa (o leitor confere de novo um arquivo que não acha, 50 ms). Sem esperar, o Mapa
       podia abrir ainda com a base de antes na Linha 360° e não fechar: o caso é "export ausente", não a corrida com a releitura */
    await lf.waitForFunction(() => !Store.baseFound, null, { timeout: 10000 });
    await indisponivel('L3 export ausente', /Linha 360°: (esta pasta ainda não tem a base|a base sumiu da pasta)/);
    assert.deepEqual(A.erros, []);
  }, ['A']);
}

/* ---------- condição 7 · 313 equipamentos e 1.000 fotos ---------- */
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const BASES = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
/* bases do cenário fictício, com 313 equipamentos no cadastro e 1.000 fotos no export da Linha 360° (40 delas do equipamento medido) */
async function basesVolume() {
  const cache = process.env.EQ_MAPA_CACHE;   /* só na medição: as mesmas bases para a main e para a branch */
  let bases; try { bases = JSON.parse(fs.readFileSync(cache, 'utf8')); } catch (e) { bases = (await require('./generate-fixtures.cjs')()).bases; if (cache) fs.writeFileSync(cache, JSON.stringify(bases)); }
  const cad = bases.cad, modelo = cad.equipamentos.find(e => e.tipo === 'equipamento' && e.ativo !== false);
  const ja = cad.equipamentos.filter(e => e.tipo === 'equipamento').length;
  for (let i = 0; cad.equipamentos.filter(e => e.tipo === 'equipamento').length < 313; i++) cad.equipamentos.push({ ...JSON.parse(JSON.stringify(modelo)), codigo: 'EQV' + String(i + 1).padStart(3, '0'), nome: 'Equipamento fictício ' + (i + 1), posicao: 1000 + i, codigoMes: null, pai: i > 0 && i % 5 ? 'EQV' + String(i - (i % 5) + 1).padStart(3, '0') : undefined, foto: null });
  const cods = cad.equipamentos.filter(e => e.tipo === 'equipamento').map(e => e.codigo), alvo = 'EQV001';
  const outros = cods.filter(c => c !== alvo), fotos = []; for (let i = 0; i < 1000; i++) { const eq = i < 40 ? alvo : outros[i % outros.length]; fotos.push({ arq: 'IMAGENS/Linha/' + eq + ' fictício/foto-' + String(i).padStart(4, '0') + '.png', eq, origem: 'pasta' }); }
  bases.linha.exports.fotos = fotos.sort((a, b) => a.arq.localeCompare(b.arq)); bases.linha.exports.fotosPasta = true;
  return { bases, alvo, total: ja };
}
async function montarVolume(browser, url, bases) {
  const ctx = await browser.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
  p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
  await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));
  await p.goto(url);
  await p.evaluate(async ({ bases, files, png }) => {
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Volume-Ficticio', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
    for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
    const bin = Uint8Array.from(atob(png), c => c.charCodeAt(0)), img = await (await root.getDirectoryHandle('IMAGENS', { create: true })).getDirectoryHandle('Linha', { create: true });
    for (const f of bases.linha.exports.fotos) { const [, pasta, nome] = f.arq.split('/').slice(1); const d = await img.getDirectoryHandle(pasta, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(bin); await w.close(); }
    window.showDirectoryPicker = async () => root;
  }, { bases, files: BASES, png: PNG.toString('base64') });
  await require('./conectar-pasta.cjs')(p, 'Volume-Ficticio');
  await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', '9099'); localStorage.setItem(x + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
  return { ctx, p, erros };
}
/* do goto até o quadro pronto + a ficha do equipamento aberta (com a galeria preenchida, quando há galeria) */
async function abrirFicha(p, url, alvo) {
  const t0 = Date.now();
  await p.goto(url + '#/equip'); const fe = await quadro(p, EQUIP);
  await fe.waitForFunction(() => window.vacPagina?.pronto() && typeof App !== 'undefined' && !!Ext.lin, null, { timeout: 60000 }).catch(async e => {   /* diz o estado, se não chegar */
    const st = await fe.evaluate(() => [!!window.vacPagina?.pronto(), typeof App, typeof Ext !== 'undefined' && Ext.linErr, typeof Store !== 'undefined' && [Store.perm, !!Store.dir, Store.baseFound, Store.readErr]]).catch(x => x.message);
    throw new Error('quadro do Equipamentos sem o export da Linha 360°: ' + JSON.stringify(st) + ' · ' + e.message); });
  const tQuadro = Date.now() - t0;
  await fe.evaluate(c => { App.eq = c; App.fsub = 'visao'; ir('equip'); }, alvo);
  await fe.waitForFunction(() => { const g = document.querySelector('#eqGal'); if (!document.querySelector('.ficha')) return false; if (!g) return true;
    const L = [...g.querySelectorAll('img[data-vac-img]')]; return L.every(im => im.getAttribute('src') || im.classList.contains('vac-img-falta')); }, null, { timeout: 60000 });
  return { fe, tQuadro, tFicha: Date.now() - t0 };
}
async function volume(browser) {
  const { bases, alvo } = await basesVolume();
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const { ctx, p, erros } = await montarVolume(browser, url, bases);
  try {
    const medidas = []; let contagem = null;
    for (let i = 0; i < 3; i++) {
      if (!process.env.EQ_MAPA_TEMPO) await p.addInitScript(() => {   /* conta as leituras de pasta e arquivo em IMAGENS (só no teste) */
        if (typeof FileSystemDirectoryHandle === 'undefined') return;   /* about:blank */
        const nomes = new WeakMap(), D = FileSystemDirectoryHandle.prototype, g = D.getDirectoryHandle, f = D.getFileHandle, en = D.entries, va = D.values;
        window.__img = { dirs: 0, arqs: 0, listas: 0 };
        D.getDirectoryHandle = async function (n, o) { const h = await g.call(this, n, o); nomes.set(h, (nomes.get(this) || '') + '/' + n); if (/IMAGENS/.test(nomes.get(h))) window.__img.dirs++; return h; };
        D.getFileHandle = async function (n, o) { if (/IMAGENS/.test(nomes.get(this) || '')) window.__img.arqs++; return f.call(this, n, o); };
        D.entries = function () { if (/IMAGENS/.test(nomes.get(this) || '')) window.__img.listas++; return en.call(this); };
        D.values = function () { if (/IMAGENS/.test(nomes.get(this) || '')) window.__img.listas++; return va.call(this); };
      });
      await p.goto('about:blank'); const r = await abrirFicha(p, url, alvo); medidas.push([r.tQuadro, r.tFicha]);
      if (!process.env.EQ_MAPA_TEMPO) {
        const n = await r.fe.evaluate(() => ({ tiles: document.querySelectorAll('#eqGal [data-mapa-foto]').length, total: (document.querySelector('[data-eqgal-n]') || {}).innerText, img: window.__img }));
        assert.ok(n.img && n.img.arqs >= 1, 'contador instalado no quadro do Equipamentos (leu as miniaturas): ' + JSON.stringify(n));
        assert.equal(n.img.listas, 0, 'a abertura não lista a pasta de fotos: ' + JSON.stringify(n));
        assert.ok(n.tiles > 0 && n.tiles <= 12, 'a galeria desenha só as primeiras fotos do equipamento: ' + JSON.stringify(n));
        assert.ok(n.img.arqs <= n.tiles + 1, 'lê só os arquivos das fotos desenhadas (e a capa): ' + JSON.stringify(n));
        assert.match(n.total, /40 fotos/);
        contagem = n;
        await r.fe.locator('[data-eqgal-mais]').click();
        assert.equal(await r.fe.locator('#eqGal [data-mapa-foto]').count(), 40, '"Mostrar todas" desenha as 40');
        /* a rota inicial da casca (aba Quadro) pode chegar depois da ficha aberta pelo teste: espera e abre de novo, com as 40 */
        await p.waitForTimeout(1500); await r.fe.evaluate(c => { App.eq = c; App.fsub = 'visao'; App.galTodas = c; ir('equip'); }, alvo);
        await r.fe.waitForFunction(() => { const L = [...document.querySelectorAll('#eqGal img[data-vac-img]')]; return L.length === 40 && L.every(im => im.getAttribute('src')); }, null, { timeout: 30000 });
        /* trocar de equipamento libera as miniaturas da ficha anterior (URL.revokeObjectURL); Atualizar lê de novo (foto trocada com o mesmo nome) */
        const outro = bases.linha.exports.fotos.find(f => f.eq !== alvo).eq;
        const lib = await r.fe.evaluate(async c => { const rv = URL.revokeObjectURL; let n = 0; URL.revokeObjectURL = u => { n++; return rv.call(URL, u); };
          App.eq = c; render(); await new Promise(ok => setTimeout(ok, 300)); URL.revokeObjectURL = rv; return n; }, outro);
        assert.ok(lib >= 40, 'trocar de equipamento libera as 40 miniaturas da ficha anterior: ' + lib);
        await r.fe.waitForFunction(() => { const L = [...document.querySelectorAll('#eqGal img[data-vac-img]')]; return L.length && L.every(im => im.getAttribute('src')); }, null, { timeout: 30000 });
        const antes = await r.fe.evaluate(() => [...document.querySelectorAll('#eqGal img[data-vac-img]')].map(im => im.getAttribute('src')));
        await r.fe.evaluate(() => vacAoVoltar());   /* o Atualizar da casca chama vacAoVoltar */
        await r.fe.waitForFunction(a => { const L = [...document.querySelectorAll('#eqGal img[data-vac-img]')].map(im => im.getAttribute('src')); return L.length === a.length && L.every((u, i) => u && u !== a[i]); }, antes, { timeout: 30000 })
          .catch(() => { throw new Error('Atualizar não leu as miniaturas de novo'); });
        contagem.liberadas = lib;
        break;
      }
    }
    if (process.env.EQ_MAPA_TEMPO) { console.log('tempo (ms) [quadro pronto, ficha aberta] · ' + HTML + ' · ' + JSON.stringify(medidas)); return; }
    assert.deepEqual(erros, []);
    ok('M condição 7: 313 equipamentos e 1.000 fotos: abrir a ficha não lista a pasta e lê só as fotos desenhadas do equipamento (12 de 40) · ' + JSON.stringify(contagem));
  } finally { await ctx.close(); srv.close(); }
}

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    if (process.env.EQ_MAPA_TEMPO) { await volume(browser); return; }
    const so = process.env.EQ_MAPA_SO;   /* só uma parte: demonstracao, fora, pequena, volume ou pasta (depuração) */
    if (!so || so === 'demonstracao') await demonstracao(browser, base);
    if (!so || so === 'fora') await foraDaCasca(browser);
    if (!so || so === 'pequena') { await telaPequena(browser, base); await telaPequena(browser, base, 390, 844); }
    if (!so || so === 'volume') await volume(browser);
  } finally { if (browser) await browser.close(); srv.close(); }
  if (!process.env.EQ_MAPA_TEMPO && (!process.env.EQ_MAPA_SO || process.env.EQ_MAPA_SO === 'pasta')) await pasta();
  if (!process.env.EQ_MAPA_TEMPO) console.log('equip-mapa: ok');
})().catch(e => { console.error('FALHA equip-mapa:', e); process.exit(1); });
