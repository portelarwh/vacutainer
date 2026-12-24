// Entrega 4 · Ficha do equipamento › Mapa · Task 2 (22/12/2026): a Linha 360° no modo sobre (#foco=COD&sobre=1), aberta pela casca por cima
// do Equipamentos. Faixa do equipamento (código, nome, caminho na árvore, local), Mover ponto, Colocar no mapa, fotos (com as dos filhos),
// Esc um passo por vez, saída que devolve aba, filtros e o digitado (condição 1), base que não serve fecha dizendo o motivo (condição 2),
// colocar com clique duplo e com duas estações (condição 3), fila que fica ao fechar (condição 4), 10 ciclos sem acumular (condição 5) e
// 360x640 com DejaVu (condição 6). Demonstração e pasta fictícia (OPFS); dados fictícios; sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const SO = process.env.LINHA_SOBRE_SO;   /* só uma parte (depuração): demonstracao, plano, pequena, vista, sem, pasta ou versao */
const faz = p => !SO || SO === p;
const LINHA = 'Módulo Linha 360°', EQUIP = 'Módulo Equipamentos';
const ok = m => console.log('ok ' + m);
/* na janela, não no documento: sob carga o script roda no documento em branco do quadro, que é trocado em seguida */
const DEJAVU = () => window.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = "*{font-family:'DejaVu Sans'!important}"; document.head.appendChild(s); });

/* comuns às partes */
const menu = (page, nome) => page.locator('nav[aria-label="Navegação principal"] button[aria-label="' + nome + '"]').click();
const sobrepor = (page, hash) => page.evaluate(h => window.vacAppHost.sobrepor('linha', h, 'equip'), hash);
const aberta = (f, cod) => f.waitForFunction(c => typeof App !== 'undefined' && App.sobre === c && !!document.querySelector('#l3Sobre'), cod, { timeout: 20000 });
const fechada = page => page.waitForFunction(() => !document.querySelector('.module-sobre') && !window.vacAppHost.sobre(), null, { timeout: 10000 });
const fecharBotao = page => page.locator('.module-sobre .sobre-fechar').click();
const limparToasts = f => f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
const toasts = f => f.locator('#toasts .toast').allInnerTexts();
async function arrastar(page, f, sel, dx, dy) {
  const b = await f.locator(sel).boundingBox();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + dx, b.y + b.height / 2 + dy, { steps: 5 }); await page.mouse.up();
}
/* ponto do mapa longe de qualquer pino, dentro da parte visível da planta (coordenadas da página) */
const vazio = f => f.evaluate(() => { const v = document.querySelector('.l3-vp').getBoundingClientRect(), pins = [...document.querySelectorAll('#cv [data-pin],#cv [data-foto],#cv .l3-fg')].map(b => b.getBoundingClientRect());
  for (let y = Math.max(v.top, 0) + 40; y < Math.min(v.bottom, innerHeight) - 40; y += 23) for (let x = v.left + 40; x < v.right - 40; x += 31) if (pins.every(r => Math.hypot(r.left + r.width / 2 - x, r.top + r.height / 2 - y) > 60)) return { x, y };
  return null; });
const noQuadro = async (page, f, p) => { const r = await page.locator('.module-sobre iframe').boundingBox(); return { x: r.x + p.x, y: r.y + p.y }; };

async function demonstracao(browser, base) {
  const erros = [], externos = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  if (process.env.LINHA_SOBRE_DEJAVU) await ctx.addInitScript(DEJAVU);   /* rodada final: a demonstração também passa com a fonte DejaVu */
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
  const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.goto(base + '/?demo=1#/linha');
  const f = await quadro(page, LINHA); await f.waitForSelector('#ficha');
  // EQ01 (ponto 9) > EQ02 (ponto 7), EQ03 (sem pino); EQ04 sem local; EQ05 desativado; EQ06 (ponto 2). Fotos: a 1ª de EQ02 (na planta), a 2ª de EQ03, a 3ª de EQ01.
  await f.evaluate(async () => {
    const c = JSON.parse(JSON.stringify(vacCad())), eq = (codigo, nome, pai, mais) => ({ codigo, nome, tipo: 'equipamento', ativo: true, pai, ...mais });
    c.equipamentos = [eq('EQ01', 'Elevador fictício'), eq('EQ02', 'Talha fictícia', 'EQ01'), eq('EQ03', 'Sensor fictício', 'EQ01'), eq('EQ04', 'Bomba fictícia'), eq('EQ05', 'Antigo fictício', undefined, { ativo: false }), eq('EQ06', 'Forno fictício')];
    vacDemo.salvar('cad', c);
    for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: [] } }, { silencio: true });
    for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ05', '1'], ['EQ06', '2']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] }, { silencio: true });
    await lerFotos(true); const it = Fotos.r.itens.map(i => i.caminho);
    [['EQ02', 0], ['EQ03', 1], ['EQ01', 2]].forEach(([eq, i]) => Store.commit({ k: 'fotoDono', it: { id: it[i], arq: it[i], eq } }, { silencio: true }));
    const p7 = P('7'); Store.commit({ k: 'foto', it: { id: it[0], arq: it[0], nome: vacImagens.nomeDe(it[0]), x: +p7.x + 3, y: +p7.y + 3, ativo: true } }, { silencio: true });
    window.__fotos = it.slice(0, 3); App.sel = '1'; ir('mapa');
  });
  const F = await f.evaluate(() => window.__fotos);

  // condição 1 · formulário em preenchimento na Linha 360°, com filtros: a sobreposição não passa por cima
  await page.locator('main').getByText('Formulários', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'form');
  await f.click('#fmNovo'); await f.fill('#fmTitulo', 'Rascunho do formulário');
  const fluxoAntes = await f.evaluate(() => { App.f.per = '30'; App.fluxo = P('7').fluxo === 'edta' ? 'sst' : 'edta'; return App.fluxo; });
  await menu(page, 'Equipamentos'); const fe = await quadro(page, EQUIP);
  await fe.waitForFunction(() => typeof App !== 'undefined' && typeof render === 'function', null, { timeout: 60000 });

  // A · faixa, ponto selecionado e enquadrado, saídas escondidas, começo no topo do quadro
  const hist0 = await f.evaluate(() => history.length);
  assert.equal(await sobrepor(page, 'foco=EQ02&sobre=1'), true);
  await aberta(f, 'EQ02');
  const tx = await f.locator('#l3Sobre').innerText();
  for (const t of [/EQ02/, /Talha fictícia/, /Elevador fictício › Talha fictícia/, /Ponto 7\b/]) assert.match(tx, t);
  assert.deepEqual(await f.evaluate(() => [App.tab, App.sel, App.zoom >= 1.5]), ['mapa', '7', true]);
  assert.ok(await f.evaluate(() => { const b = document.querySelector('#cv [data-pin="7"]').getBoundingClientRect(), v = document.querySelector('.l3-vp').getBoundingClientRect();
    return b.top >= Math.max(0, v.top) && b.bottom <= Math.min(innerHeight, v.bottom) && b.left >= v.left && b.right <= v.right; }), 'o pino 7 está na parte visível da planta');
  assert.ok(await f.evaluate(() => scrollY < 40 && document.querySelector('#l3Sobre').getBoundingClientRect().top < 40), 'faixa e planta começam no topo do quadro');
  assert.deepEqual(await f.evaluate(() => [...document.querySelectorAll('a[href]')].filter(a => !a.getAttribute('href').startsWith('#') && a.getClientRects().length).map(a => a.textContent.trim())), [], 'links que saem da Linha 360° escondidos');
  assert.equal(await f.locator('#nav [data-t]').evaluateAll(L => L.filter(b => b.getClientRects().length).length), 0, 'abas escondidas');
  assert.equal(await f.evaluate(() => history.length), hist0 + 1, 'só a entrada da casca (vacSobre): o modo sobre não cria histórico no quadro');
  assert.equal(await f.evaluate(() => App.fluxo), '', 'o fluxo que escondia o ponto sai durante o foco');
  await f.evaluate(() => escolherEq([50, 50], null, null));
  assert.equal(await f.locator('#eqEscolha [data-esc="criar"]').isVisible(), false, '"Criar novo" escondido');
  await f.locator('#eqEscolha input').focus(); await page.keyboard.press('Escape');
  assert.equal(await f.locator('#eqEscolha').count(), 0); assert.ok(await page.evaluate(() => !!window.vacAppHost.sobre()), 'Esc fechou só a escolha');
  ok('A faixa com código, nome, caminho e local; ponto 7 selecionado e enquadrado no topo; saídas, abas e "Criar novo" escondidos');

  // B · Mover ponto (com configurar): só o ponto focado; clique duplo não grava
  await f.evaluate(() => { window.__ops = []; const c = Store.commit; Store.commit = function (op, o) { window.__ops.push(JSON.parse(JSON.stringify(op))); return c.call(this, op, o); }; });
  const ops = () => f.evaluate(() => window.__ops.map(o => o.k + ':' + (o.it ? o.it.id : o.cod) + (o.viaSobre ? ':sobre' : '')));
  await arrastar(page, f, '#cv [data-pin="7"]', 50, 30);
  assert.deepEqual(await ops(), [], 'sem Mover ponto o pino não arrasta');
  await f.click('[data-sobre-mover]');
  assert.equal(await f.evaluate(() => App.sobreMov), true);
  await limparToasts(f);
  await arrastar(page, f, '#cv [data-pin="7"]', 50, 30);
  assert.deepEqual(await ops(), ['ponto:7:sobre'], 'arrastar grava {k:"ponto"} do ponto focado');
  assert.match((await toasts(f)).join(' | '), /Ponto 7 movido/);
  await arrastar(page, f, '#cv [data-pin="9"]', 40, 20);
  assert.deepEqual(await ops(), ['ponto:7:sobre'], 'os outros pinos não arrastam');
  /* arrasto interrompido (pointercancel): o pino volta e nada é gravado */
  const esq7 = await f.evaluate(() => document.querySelector('#cv [data-pin="7"]').style.left);
  { const b = await f.locator('#cv [data-pin="7"]').boundingBox(); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down();
    await page.mouse.move(b.x + b.width / 2 + 60, b.y + b.height / 2 + 30, { steps: 5 });
    assert.notEqual(await f.evaluate(() => document.querySelector('#cv [data-pin="7"]').style.left), esq7, 'o pino acompanha o arrasto');
    await f.evaluate(() => document.querySelector('#cv [data-pin="7"]').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true, pointerId: 1 })));
    await page.mouse.up(); }
  assert.deepEqual(await ops(), ['ponto:7:sobre'], 'pointercancel não grava');
  assert.equal(await f.evaluate(() => document.querySelector('#cv [data-pin="7"]').style.left), esq7, 'o pino volta ao lugar');
  await f.dblclick('[data-sobre-mover]');
  assert.deepEqual(await ops(), ['ponto:7:sobre'], 'clique duplo em Mover ponto não grava');
  if (await f.evaluate(() => App.sobreMov)) await f.click('[data-sobre-mover]');
  assert.equal(await f.evaluate(() => App.sobreMov), false);
  ok('B Mover ponto arrasta só o ponto focado e grava uma op; pointercancel não grava; clique duplo não duplica');

  // C · sem configurar: sem botões; arrasto e clique forçados recusados; a aplicação da fila também recusa
  await f.evaluate(() => { window.__pode = window.vacPodeAqui; window.vacPodeAqui = () => false; window.__ops = []; render(); });
  assert.equal(await f.locator('[data-sobre-mover],[data-sobre-colocar]').count(), 0, 'sem Mover ponto nem Colocar no mapa');
  await limparToasts(f); await f.evaluate(() => sobreMover());
  assert.match((await toasts(f)).join(' '), /não permite/); assert.equal(await f.evaluate(() => App.sobreMov), false);
  await f.evaluate(() => { App.sobreMov = true; render(); }); await limparToasts(f);
  await arrastar(page, f, '#cv [data-pin="7"]', 50, 30);
  assert.match((await toasts(f)).join(' '), /não permite/, 'arrasto forçado recusado');
  await f.evaluate(() => { App.sobreMov = false; sobreColocar(); });
  assert.equal(await f.evaluate(() => App.sobreCol), false, 'Colocar forçado recusado');
  assert.deepEqual(await ops(), [], 'nada na fila');
  assert.equal(await f.evaluate(() => applyOp(JSON.parse(JSON.stringify(Store.data)), { k: 'ponto', it: { id: '7', x: 1, y: 1 }, viaSobre: 1 })), false, 'applyOp recusa sem configurar');
  await f.evaluate(() => { window.vacPodeAqui = window.__pode; render(); });
  assert.equal(await f.locator('[data-sobre-mover]').count(), 1);
  ok('C sem configurar: consulta; arrasto, sobreMover() e sobreColocar() forçados recusados com fmSemPerm; applyOp recusa');

  // D · fotos do equipamento, dos filhos, janela da foto, Esc um passo, Localizar na planta, pasta não lida
  assert.deepEqual(await f.locator('[data-sobre-foto]').evaluateAll(L => L.map(b => b.dataset.sobreFoto)), [F[0]]);
  assert.equal(await f.locator('[data-sobre-filhos]').count(), 0, 'EQ02 não tem filhos');
  await f.click(`[data-sobre-foto="${F[0]}"]`); await f.locator('#l3FotoModal').waitFor();
  const H = () => page.evaluate(() => !!window.vacAppHost.sobre());
  await page.keyboard.press('Escape');
  assert.equal(await f.locator('#l3FotoModal').count(), 0, 'Esc fecha a janela da foto'); assert.ok(await H(), 'e só ela');
  await f.click(`[data-sobre-local="${F[0]}"]`);
  assert.ok(await f.evaluate(a => { const b = document.querySelector(`#cv [data-foto="${CSS.escape(a)}"]`), v = document.querySelector('.l3-vp').getBoundingClientRect(); if (!b) return false; const r = b.getBoundingClientRect();
    return App.zoom >= 2 && r.top >= Math.max(0, v.top) && r.bottom <= Math.min(innerHeight, v.bottom) && r.left >= v.left && r.right <= v.right; }, F[0]), 'Localizar na planta enquadra a foto');
  // pela janela da foto também
  await f.evaluate(() => { App.zoom = 1; App.camada = 'min'; render(); });
  await f.click(`[data-sobre-foto="${F[0]}"]`); await f.locator('#l3FotoModal [data-flocal]').click();
  assert.ok(await f.evaluate(a => !!document.querySelector(`#cv [data-foto="${CSS.escape(a)}"]`) && App.zoom >= 2, F[0]), 'Localizar na planta (janela) mostra a foto');
  /* link interno #aba=… (ex.: "Configuração › Fotos" com a camada Fotos): no modo sobre vira texto, e a frase fica inteira */
  const texto = await f.evaluate(() => ({ links: document.querySelectorAll('#main a[href^="#aba="]').length, rot: [...document.querySelectorAll('#main .l3-sobre-rot')].map(x => x.textContent), main: document.querySelector('#main').innerText }));
  assert.equal(texto.links, 0, 'sem link #aba= no modo sobre'); assert.ok(texto.rot.includes('Configuração › Fotos'), 'o rótulo fica como texto: ' + JSON.stringify(texto.rot));
  assert.match(texto.main, /use Configuração › Fotos\./);
  assert.doesNotMatch(texto.main, /\s(use|em|na|no|de|pela|pelo|para)\s*[.,;:]/, 'nenhuma frase cortada');
  /* um #aba= que apareça por redesenho parcial, clicado: não tira o modo sobre nem a aba guardada */
  await f.evaluate(() => { const a = document.createElement('a'); a.href = '#aba=config'; a.id = 'tAba'; a.textContent = 'Configuração'; a.onclick = () => ir('config'); document.querySelector('.l3-lay').appendChild(a); a.click(); a.remove(); });
  assert.deepEqual(await f.evaluate(() => [App.sobre, !!document.querySelector('#l3Sobre'), App.tab, App.sobreAntes.app.tab, location.hash.includes('sobre=1') || location.hash === '#aba=mapa']), ['EQ02', true, 'mapa', 'form', true], 'link interno não tira o modo sobre');
  /* "Ficha do ponto" no cartão do ponto (link #ficha com onclick próprio) continua funcionando no modo sobre */
  await f.evaluate(() => { App.camada = 'itp'; render(); });
  await f.click('#cv [data-pin="7"]'); await f.locator('[data-fficha]').waitFor();
  assert.equal(await f.evaluate(() => App.cart), '7', 'o cartão do ponto abriu');
  await f.click('[data-fficha]');
  assert.deepEqual(await f.evaluate(() => { const x = document.querySelector('#ficha'); return [App.cart, App.sobre, !!x && !!x.getClientRects().length, (x && x.textContent.match(/Ponto 7\b/i) || [''])[0].toLowerCase()]; }), [null, 'EQ02', true, 'ponto 7'], 'Ficha do ponto fecha o cartão e mostra a ficha');
  await f.evaluate(() => { App.camada = 'fotos'; render(); });
  assert.equal(await sobrepor(page, 'foco=EQ01&sobre=1'), true); await aberta(f, 'EQ01');
  assert.deepEqual(await f.locator('[data-sobre-foto]').evaluateAll(L => L.map(b => b.dataset.sobreFoto)), [F[2]]);
  await f.click('[data-sobre-filhos]');
  const filhos = await f.locator('[data-sobre-foto]').evaluateAll(L => L.map(b => [b.dataset.sobreFoto, b.innerText]));
  assert.deepEqual(filhos.map(x => x[0]).sort(), [F[0], F[1], F[2]].sort(), 'com a chave, as fotos dos filhos');
  for (const [a, t] of filhos) assert.match(t, new RegExp(a === F[0] ? 'EQ02' : a === F[1] ? 'EQ03' : 'EQ01'), 'cada foto diz o código');
  await f.click(`[data-sobre-foto="${F[1]}"]`); await f.locator('#l3FotoModal').waitFor();
  assert.equal(await f.locator('#l3FotoModal [data-flocal]').count(), 0, 'foto fora da planta: sem Localizar');
  await page.keyboard.press('Escape'); assert.equal(await f.locator('#l3FotoModal').count(), 0); assert.ok(await H());
  await f.evaluate(() => { window.__r = Fotos.r; Fotos.r = { ok: false, itens: [], pasta: 'IMAGENS/Linha', motivo: 'Pasta fora do ar (teste).' }; render(); });
  const semPasta = await f.locator('#l3Sobre').innerText();
  assert.match(semPasta, /pasta não lida/); assert.doesNotMatch(semPasta, /\d+ foto/, 'sem contagem');
  /* Task 4 · com a pasta de fotos fora do ar, o mapa e o Mover ponto continuam */
  await f.evaluate(() => { window.__ops2 = []; window.__c2 = Store.commit; Store.commit = function (op, o) { window.__ops2.push(op.k + ':' + (op.it ? op.it.id : '') + (op.viaSobre ? ':sobre' : '')); return window.__c2.call(this, op, o); }; });
  if (!(await f.evaluate(() => App.sobreMov))) await f.click('[data-sobre-mover]');
  const pf = await f.evaluate(() => sobrePonto());   /* o ponto do equipamento em foco (EQ01, Ponto 9) */
  await arrastar(page, f, `#cv [data-pin="${pf}"]`, 20, 10);
  assert.deepEqual(await f.evaluate(() => window.__ops2), ['ponto:' + pf + ':sobre'], 'pasta de fotos não lida: Mover ponto continua');
  await f.evaluate(() => { Store.commit = window.__c2; if (App.sobreMov) sobreMover(); });
  await f.evaluate(() => { Fotos.r = window.__r; render(); });
  ok('D fotos do equipamento e, com a chave, dos filhos (com o código); janela da foto; Localizar enquadra; pasta não lida sem contagem, com o Mover ponto funcionando');

  // E · equipamento sem local: Colocar no mapa; Esc cancela; clique duplo no mapa cria um ponto só
  assert.equal(await sobrepor(page, 'foco=EQ04&sobre=1'), true); await aberta(f, 'EQ04');
  assert.match(await f.locator('#l3Sobre').innerText(), /sem local/);
  /* Task 4: o ponto que estava selecionado antes (Ponto 1) não fica marcado, como se fosse o local do EQ04 */
  assert.deepEqual(await f.evaluate(() => [App.sel, document.querySelectorAll('#cv .l3-pin.on').length]), [null, 0], 'sem local: nenhum ponto selecionado no mapa');
  assert.equal(await f.locator('[data-sobre-mover]').count(), 0);
  await f.click('[data-sobre-colocar]'); assert.equal(await f.evaluate(() => App.sobreCol), true);
  await page.keyboard.press('Escape');
  assert.equal(await f.evaluate(() => App.sobreCol), false, 'Esc cancela o modo colocar'); assert.ok(await H(), 'sem fechar a sobreposição');
  const n0 = await f.evaluate(() => { window.__ops = []; return pontos().length; });
  await f.click('[data-sobre-colocar]');
  const alvo = await noQuadro(page, f, await vazio(f));
  await page.mouse.dblclick(alvo.x, alvo.y);
  const novo = await f.evaluate(() => pontoDoEq('EQ04'));
  assert.ok(novo, 'EQ04 ganhou um ponto');
  assert.deepEqual((await ops()).map(x => x.split(':')[0]), ['local', 'vinculo'], 'uma op de ponto e uma de vínculo');
  assert.equal(await f.evaluate(() => pontos().length), n0 + 1, 'um ponto só');
  assert.deepEqual(await f.evaluate(id => P(id).equipamentos, novo), ['EQ04']);
  assert.match(await f.locator('#l3Sobre').innerText(), /Ponto \d+/); assert.equal(await f.evaluate(() => App.sobreCol), false);
  ok('E sem local: aviso, nenhum ponto marcado e Colocar no mapa; Esc cancela; clique duplo cria um ponto só com o equipamento');

  // Esc com nada aberto: pede à casca para fechar, uma vez
  /* conta as chamadas a fecharSobre: o objeto vacAppHost pode ser refeito pela casca a cada redesenho, então o embrulho e o Esc vão no mesmo passo */
  await fe.evaluate(() => { window.__fechou = []; window.__vacAoFechar = window.vacAoFecharSobre; window.vacAoFecharSobre = id => { window.__fechou.push(id); return window.__vacAoFechar?.(id); }; });
  await f.locator('#l3Sobre h3').focus();
  const chamadas = await f.evaluate(() => { const H = parent.vacAppHost, o = H.fecharSobre, L = []; H.fecharSobre = m => { L.push(m === undefined ? '' : String(m)); return o(m); };
    const k = () => document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    k(); k(); H.fecharSobre = o; return L; });
  assert.deepEqual(chamadas, [''], 'fecharSobre chamado uma vez, sem motivo (o 2º Esc já não acha a sobreposição)');
  await fechada(page); await page.keyboard.press('Escape'); await page.waitForTimeout(400);
  assert.deepEqual(await fe.evaluate(() => { window.vacAoFecharSobre = window.__vacAoFechar; return window.__fechou; }), ['linha'], 'um fechamento');
  ok('Esc com nada aberto fecha a sobreposição (uma chamada a fecharSobre)');

  // F · ao sair: aba, filtros, o digitado e o painel voltam; nada do modo sobre fica
  assert.deepEqual(await f.evaluate(() => [App.sobre, !!document.querySelector('#l3Sobre'), document.body.classList.contains('l3-sobre'), App.tab, App.f.per, Fotos.eq, App.eqPainel]), [null, false, false, 'form', '30', '', false]);
  assert.equal(await f.evaluate(() => App.fluxo), fluxoAntes, 'o filtro de fluxo volta');
  assert.equal(await f.evaluate(() => App.fm.d.titulo), 'Rascunho do formulário');
  await menu(page, 'Linha 360°'); await page.waitForFunction(() => location.hash.startsWith('#/linha')); await page.waitForTimeout(600);
  /* pelo menu a casca abre a Linha 360° na aba dela (Visão da linha), como sem a sobreposição; o formulário continua guardado */
  await page.locator('main').getByText('Formulários', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'form');
  assert.equal(await f.inputValue('#fmTitulo'), 'Rascunho do formulário', 'pelo menu depois, o formulário continua com o texto');
  ok('F ao fechar: aba Formulários, filtros e o texto digitado de volta (e pelo menu depois); sem faixa nem Fotos.eq');

  // G · checklist digitado (só na tela) volta igual
  await page.locator('main').getByText('Checklists', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'checklists');
  await f.fill('#fChk [name="titulo"]', 'Verificação em rascunho');
  await menu(page, 'Equipamentos'); await quadro(page, EQUIP);
  await sobrepor(page, 'foco=EQ02&sobre=1'); await aberta(f, 'EQ02');
  assert.equal(await f.evaluate(() => App.tab), 'mapa');
  await fecharBotao(page); await fechada(page);
  assert.equal(await f.evaluate(() => App.tab), 'checklists');
  assert.equal(await f.inputValue('#fChk [name="titulo"]'), 'Verificação em rascunho', 'o texto do checklist volta');
  ok('G checklist em preenchimento: aba e texto de volta ao fechar');

  // H · rota direta da casca e depois a rota normal pelo menu: sem faixa, App.sobre null, Fotos.eq e painel como antes
  await f.evaluate(() => { App.eqPainel = false; Fotos.eq = ''; ir('mapa'); });
  await page.evaluate(() => { location.hash = '#/linha?rota=' + encodeURIComponent('foco=EQ02&sobre=1'); });
  await aberta(f, 'EQ02');
  await f.evaluate(() => { Fotos.eq = 'EQ02'; });   /* o que o foco ligar não pode vazar */
  await page.locator('main').getByText('Visão da linha', { exact: true }).first().click();
  await f.waitForFunction(() => App.sobre === null && !document.querySelector('#l3Sobre'), null, { timeout: 8000 });
  assert.deepEqual(await f.evaluate(() => [App.tab, Fotos.eq, App.eqPainel, document.body.classList.contains('l3-sobre')]), ['mapa', '', false, false]);
  ok('H rota direta com sobre=1 mostra a faixa; a rota normal tira tudo e devolve o painel');

  // I · 10 ciclos: o quadro não acumula histórico nem ouvintes
  await menu(page, 'Equipamentos'); await quadro(page, EQUIP);
  await f.evaluate(() => { const add = EventTarget.prototype.addEventListener, rem = EventTarget.prototype.removeEventListener; window.__ouv = 0;
    EventTarget.prototype.addEventListener = function (...a) { if (this === window || this === document) window.__ouv++; return add.apply(this, a); };
    EventTarget.prototype.removeEventListener = function (...a) { if (this === window || this === document) window.__ouv--; return rem.apply(this, a); }; });
  const ciclo = async i => { await sobrepor(page, 'foco=EQ0' + (i % 2 ? 1 : 2) + '&sobre=1'); await aberta(f, 'EQ0' + (i % 2 ? 1 : 2)); if (i % 3 === 0) await f.click(`[data-sobre-foto]`).catch(() => {}); await fecharBotao(page); await fechada(page); await f.waitForFunction(() => App.sobre === null); };
  await ciclo(0); await page.waitForTimeout(500);
  /* a janela da foto solta os ouvintes de rolagem no evento seguinte (l3Visivel): um resize antes de contar */
  const conta = () => f.evaluate(() => { dispatchEvent(new Event('resize')); return { h: history.length, o: window.__ouv, m: document.querySelectorAll('#l3FotoModal').length }; });
  const ref = await conta();
  for (let i = 1; i <= 10; i++) await ciclo(i);
  await page.waitForTimeout(500);
  assert.deepEqual(await conta(), ref, '10 ciclos: histórico, ouvintes e janelas estáveis');
  ok('I 10 ciclos sem acumular histórico, ouvinte nem janela no quadro');

  // O · código com & (rodada final, E1): com TQ e TQ&2 no cadastro, a rota de TQ&2 abre TQ&2 e o Colocar no mapa grava em TQ&2
  await f.evaluate(() => { vacCad().equipamentos.push({ codigo: 'TQ', nome: 'Fictício T', ativo: true }, { codigo: 'TQ&2', nome: 'Fictício T e 2', ativo: true }); });
  assert.equal(await sobrepor(page, 'foco=' + encodeURIComponent('TQ&2') + '&sobre=1'), true);
  await f.waitForFunction(() => typeof App !== 'undefined' && !!App.sobre && !!document.querySelector('#l3Sobre'), null, { timeout: 20000 });
  assert.equal(await f.evaluate(() => App.sobre), 'TQ&2', 'a rota abre o código com &, não o TQ');
  await f.click('[data-sobre-colocar]');
  { const alvo = await noQuadro(page, f, await vazio(f)); await page.mouse.click(alvo.x, alvo.y); }
  await f.waitForFunction(() => !!pontoDoEq('TQ&2'), null, { timeout: 10000 });
  assert.equal(await f.evaluate(() => pontoDoEq('TQ')), null, 'nada gravado no TQ');
  await fecharBotao(page); await fechada(page);
  ok('O código com &: a rota abre o código certo e o Colocar no mapa grava nele');

  assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  await ctx.close();
}

// N · Linha 360° já visitada, com o Plano do dia em preenchimento; Equipamentos rolado: abrir, mexer, fechar e redesenhar a Linha escondida
//     não movem a janela da casca (I1); o plano volta com a aba e o digitado (condição 1)
async function rolagemPlano(browser, base) {
  const erros = [], ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.goto(base + '/?demo=1#/linha');
  const f = await quadro(page, LINHA); await f.waitForSelector('#ficha');
  await f.evaluate(() => ir('cil')); await f.waitForSelector('[data-cilsub="plano"]');
  await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm');
  await f.fill('#cilPlPes', '2'); await f.dispatchEvent('#cilPlPes', 'change'); await f.waitForTimeout(300);
  await f.fill('#cilPlTempo', '45');   /* digitado, ainda sem "change" */
  const antes = await f.evaluate(() => [App.tab, document.querySelector('#cilPlPes').value, document.querySelector('#cilPlTempo').value]);
  assert.deepEqual(antes, ['cil', '2', '45']);
  await menu(page, 'Equipamentos'); await quadro(page, EQUIP);
  await page.evaluate(() => window.scrollTo(0, 240)); await page.waitForTimeout(300);
  const y = () => page.evaluate(() => Math.round(scrollY));
  assert.equal(await y(), 240, 'Equipamentos rolado');
  assert.equal(await sobrepor(page, 'foco=EQ10&sobre=1'), true); await aberta(f, 'EQ10');
  assert.equal(await y(), 240, 'abrir não move a janela da casca');
  await f.evaluate(() => { focarEq('EQ10'); scrollTo(0, 0); telaRedesenhar(); });
  await f.waitForSelector('[data-sobre-foto]'); await f.click('[data-sobre-foto]'); await f.locator('#l3FotoModal').waitFor();
  await page.keyboard.press('Escape'); await f.evaluate(() => enquadrarPonto(App.sel));
  assert.equal(await y(), 240, 'mexer na sobreposição não move a janela da casca');
  await fecharBotao(page); await fechada(page); await page.waitForTimeout(300);
  assert.equal(await y(), 240, 'fechar volta à ficha no mesmo ponto');
  /* depois de fechada, a Linha escondida redesenha (gravação confirmada, fotos lidas, outra estação): a janela fica */
  await f.evaluate(() => { telaRedesenhar(); render(); scrollTo(0, 0); }); await page.waitForTimeout(300);
  assert.equal(await y(), 240, 'redesenho da Linha 360° escondida não move a janela da casca');
  assert.deepEqual(await f.evaluate(() => [App.sobre, App.tab, !!document.querySelector('#cilPlForm'), document.querySelector('#cilPlPes').value, document.querySelector('#cilPlTempo').value]), [null, 'cil', true, '2', '45'], 'o plano volta com a aba e o digitado');
  ok('N Linha 360° já visitada: abrir, mexer, fechar e redesenhar escondida não movem a janela (240); Plano do dia volta com o digitado');
  assert.deepEqual(erros, []); await ctx.close();
}

// P · rodada final (E2): o ponto focado fica à vista ao abrir, depois de Mover ponto e depois de arrastar; um redesenho (fotos que chegam,
// outra estação) não puxa a planta depois que a pessoa rolou. 1366x768, 1024x768, 390x844 e 360x640, DejaVu, 3 fotos no equipamento.
async function vista(browser, base) {
  for (const [w, h] of [[1366, 768], [1024, 768], [390, 844], [360, 640]]) {
    const erros = [], ctx = await browser.newContext({ viewport: { width: w, height: h } }); await ctx.addInitScript(DEJAVU);
    const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.goto(base + '/?demo=1#/linha');
    const f = await quadro(page, LINHA); await f.waitForSelector('#ficha');
    await f.evaluate(async () => {
      const c = JSON.parse(JSON.stringify(vacCad())), eq = (codigo, nome) => ({ codigo, nome, tipo: 'equipamento', ativo: true });
      c.equipamentos = [eq('EQ02', 'Talha fictícia'), eq('EQ06', 'Forno fictício')]; vacDemo.salvar('cad', c);
      for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: [] } }, { silencio: true });
      for (const [cod, ponto] of [['EQ02', '7'], ['EQ06', '2']]) Store.commit({ k: 'vinculo', cod, ponto, base: [] }, { silencio: true });
      await lerFotos(true); const it = Fotos.r.itens.map(i => i.caminho);
      it.slice(0, 6).forEach((a, i) => Store.commit({ k: 'fotoDono', it: { id: a, arq: a, eq: i < 3 ? 'EQ02' : 'EQ06' } }, { silencio: true }));
      ir('mapa');
    });
    await page.evaluate(() => { location.hash = '#/equip'; }); await quadro(page, EQUIP);   /* no celular o menu fica recolhido */
    const fl = async () => (await page.locator('.module-sobre iframe[title="' + LINHA + '"]').elementHandle({ timeout: 60000 })).contentFrame();
    const visto = g => g.evaluate(() => { const vp = document.querySelector('.l3-vp'), pin = document.querySelector('#cv [data-pin="' + sobrePonto() + '"]'), r = vp.getBoundingClientRect(), q = pin.getBoundingClientRect(),
      x = q.left + q.width / 2, y = q.top + q.height / 2, top = Math.max(r.top, 0), bot = Math.min(r.bottom, innerHeight); return { ok: x >= r.left && x <= r.right && y >= top && y <= bot, y: Math.round(y), top: Math.round(top), bot: Math.round(bot), vpH: Math.round(r.height), ih: innerHeight }; });
    for (const cod of ['EQ02', 'EQ06']) {
      await sobrepor(page, 'foco=' + cod + '&sobre=1'); const g = await fl(); await aberta(g, cod);
      await g.waitForFunction(() => document.querySelectorAll('[data-sobre-foto]').length === 3, null, { timeout: 20000 }); await page.waitForTimeout(600);
      const a = await visto(g); assert.ok(a.ok, w + 'x' + h + ' ' + cod + ': ponto à vista ao abrir ' + JSON.stringify(a));
      await g.evaluate(() => document.querySelector('[data-sobre-mover]').click()); await page.waitForTimeout(300);
      const m = await visto(g); assert.ok(m.ok, w + 'x' + h + ' ' + cod + ': ponto à vista depois de Mover ponto ' + JSON.stringify(m));
      const b = await g.locator('#cv [data-pin="' + await g.evaluate(() => sobrePonto()) + '"]').boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.down(); await page.mouse.move(b.x + b.width / 2 + 12, b.y + b.height / 2 + 8, { steps: 4 }); await page.mouse.up();
      await page.waitForTimeout(500);
      const d = await visto(g); assert.ok(d.ok, w + 'x' + h + ' ' + cod + ': ponto à vista depois de arrastar ' + JSON.stringify(d));
      if (w === 1366 && cod === 'EQ02') {   /* rodada final (fix-ordem, baixo): redesenho no meio do arrasto não deixa a marca de arrasto ligada */
        if (!(await g.evaluate(() => App.sobreMov))) { await g.evaluate(() => document.querySelector('[data-sobre-mover]').click()); await page.waitForTimeout(300); }
        await g.evaluate(() => { const pin = document.querySelector('#cv [data-pin="' + sobrePonto() + '"]'); pin.dispatchEvent(new PointerEvent('pointerdown', { button: 0, pointerId: 7, bubbles: true })); });
        assert.equal(await g.evaluate(() => App.sobreArrasto), true, 'arrasto começou'); await g.evaluate(() => render());
        assert.equal(await g.evaluate(() => App.sobreArrasto), false, 'redesenho no meio do arrasto: a marca de arrasto não fica ligada');
      }
      // a pessoa rola a planta; um redesenho não puxa de volta
      const vb = await g.evaluate(() => { const r = document.querySelector('.l3-vp').getBoundingClientRect(); return { x: r.left + r.width / 2, y: Math.max(r.top, 0) + 20 }; }), fr = await page.locator('.module-sobre iframe').boundingBox();
      await page.mouse.move(fr.x + vb.x, fr.y + vb.y); await page.mouse.wheel(0, 60);
      const rol = () => g.evaluate(() => [document.querySelector('.l3-vp').scrollTop, scrollY]);
      let r0 = await rol(); for (let i = 0; i < 20; i++) { await page.waitForTimeout(150); const r = await rol(); if (r[0] === r0[0] && r[1] === r0[1]) break; r0 = r; }   /* a rolagem suave terminou */
      await g.evaluate(() => render());
      await page.waitForTimeout(300);
      assert.deepEqual(await g.evaluate(() => [document.querySelector('.l3-vp').scrollTop, scrollY]), r0, w + 'x' + h + ' ' + cod + ': redesenho depois de a pessoa rolar não puxa a planta');
      await fecharBotao(page); await fechada(page);
    }
    assert.deepEqual(erros, []);
    ok('P ' + w + 'x' + h + ' com DejaVu e 3 fotos: o ponto fica à vista ao abrir, depois de Mover ponto e de arrastar; redesenho não puxa depois de rolar');
    await ctx.close();
  }
}

// J · 360x640 com DejaVu: faixa e janela da foto cabem; botões com 44 px
async function telaPequena(browser, base) {
  const erros = [], ctx = await browser.newContext({ viewport: { width: 360, height: 640 } }); await ctx.addInitScript(DEJAVU);
  const page = await ctx.newPage(); page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
  await page.goto(base + '/?demo=1#/equip'); await quadro(page, EQUIP);
  await sobrepor(page, 'foco=EQ10&sobre=1');
  const f = await (await page.locator('.module-sobre iframe[title="' + LINHA + '"]').elementHandle({ timeout: 60000 })).contentFrame();
  await aberta(f, 'EQ10'); await f.waitForSelector('[data-sobre-foto]');
  const m = await f.evaluate(() => { const s = document.querySelector('#l3Sobre'), r = s.getBoundingClientRect(), B = [...s.querySelectorAll('button')].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect());
    return { dsw: document.documentElement.scrollWidth, w: innerWidth, sw: s.scrollWidth, cw: s.clientWidth, l: r.left, r: r.right, top: r.top, fonte: getComputedStyle(s).fontFamily, min: Math.min(...B.map(b => b.height)), dentro: B.every(b => b.left >= 0 && b.right <= innerWidth) }; });
  assert.match(m.fonte, /DejaVu/);
  assert.ok(m.dsw <= m.w && m.sw <= m.cw && m.l >= 0 && m.r <= m.w, 'faixa sem corte nem rolagem lateral: ' + JSON.stringify(m));
  assert.ok(m.min >= 44 && m.dentro, 'botões da faixa com 44 px e dentro da tela: ' + JSON.stringify(m));
  assert.ok(m.top < 40, 'a faixa começa no topo do quadro');
  await f.locator('[data-sobre-foto]').first().click(); await f.locator('#l3FotoModal .l3-fver').waitFor();
  const j = await f.evaluate(() => { const r = document.querySelector('#l3FotoModal .l3-fver').getBoundingClientRect(), B = [...document.querySelectorAll('#l3FotoModal button')].filter(b => b.getClientRects().length).map(b => b.getBoundingClientRect());
    return { t: r.top, b: r.bottom, l: r.left, r: r.right, w: innerWidth, h: innerHeight, min: Math.min(...B.map(b => b.height)), dsw: document.documentElement.scrollWidth }; });
  assert.ok(j.t >= 0 && j.b <= j.h && j.l >= 0 && j.r <= j.w && j.dsw <= j.w, 'janela da foto dentro do quadro: ' + JSON.stringify(j));
  assert.ok(j.min >= 44, 'botões da janela da foto com 44 px: ' + JSON.stringify(j));
  const caixa = await f.locator('#l3FotoModal .l3-fver').boundingBox();
  assert.ok(caixa.y >= 0 && caixa.y + caixa.height <= 640 + 0.5, 'janela da foto acima da dobra da tela: ' + JSON.stringify(caixa));
  ok('J 360x640 com DejaVu: faixa sem corte, botões com 44 px, janela da foto dentro da tela');
  assert.deepEqual(erros, []); await ctx.close();
}

// K · sem pasta (fora da demonstração): a sobreposição diz o motivo e fecha
async function semPastaConectada(browser, base) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), page = await ctx.newPage(); page.on('dialog', d => d.accept());
  await page.goto(base + '/#/equip'); await quadro(page, EQUIP);
  assert.equal(await sobrepor(page, 'foco=EQ02&sobre=1'), true);
  await fechada(page);
  assert.match(await page.locator('.toast').first().textContent({ timeout: 8000 }), /Linha 360°: sem a pasta conectada/);
  ok('K sem pasta: fecha e diz o motivo');
  await ctx.close();
}

// L · pasta fictícia, duas estações: gravado, outra estação move, colocar ao mesmo tempo, falha de gravação, fila ao fechar, permissão na fila
async function pasta() {
  await duas('linha', LINHA, async (A, B) => {
    const quieto = f => f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
    /* avisos registrados (o toast some sozinho depois de alguns segundos) */
    for (const E of [A, B]) await E.f.evaluate(() => { window.__avisos = []; const t = window.toast; window.toast = (m, e) => { window.__avisos.push(String(m)); return t(m, e); }; });
    const avisos = f => f.evaluate(() => window.__avisos.join(' | ')), zera = f => f.evaluate(() => { window.__avisos = []; });
    const espera = (f, re) => f.waitForFunction(r => new RegExp(r).test(window.__avisos.join(' | ')), re.source, { timeout: 20000 }).catch(async e => { throw new Error(e.message + ' · avisos: ' + await avisos(f)); });
    const ler = p => p.evaluate(() => window.__ler('linha360-base.json'));
    // três equipamentos do cadastro: X com ponto próprio; Y e Z sem local
    const [X, Y, Z, PX] = await A.f.evaluate(async () => { const L = eqs().filter(e => e.tipo === 'equipamento').map(e => e.codigo).slice(0, 3), px = pontos()[3].id;
      Store.commit({ k: 'vinculo', cod: L[0], ponto: px }, { silencio: true }); for (const c of L.slice(1)) Store.commit({ k: 'vinculo', cod: c, ponto: null }, { silencio: true });
      await Store.save(); return [...L, px]; });
    await quieto(A.f); await B.f.evaluate(() => vacAoVoltar()); await B.f.waitForTimeout(800);
    assert.ok(Y && Z && X, 'três equipamentos no cadastro fictício');
    await A.p.evaluate(() => { location.hash = '#/equip'; }); await quadro(A.p, EQUIP);
    assert.equal(await sobrepor(A.p, 'foco=' + X + '&sobre=1'), true); await aberta(A.f, X);
    // gravado depois da confirmação
    await A.f.click('[data-sobre-mover]'); await zera(A.f);
    await arrastar(A.p, A.f, `#cv [data-pin="${PX}"]`, 40, 25);
    await espera(A.f, /Gravado\./);
    const tA = await avisos(A.f);
    assert.ok(/Aguardando gravação/.test(tA) && tA.indexOf('Aguardando gravação') < tA.indexOf('Gravado.'), 'aguardando e depois gravado: ' + tA);
    const p1 = (await ler(A.p)).pontos.find(p => p.id === PX);
    assert.ok(p1 && p1.x != null, 'posição gravada na base');
    await A.f.click('[data-sobre-mover]');
    ok('L1 Mover ponto: "aguardando gravação" e depois "gravado", na base');
    // outra estação move o mesmo ponto: depois da releitura a posição nova aparece com a faixa aberta
    await B.f.evaluate(id => Store.commit({ k: 'ponto', it: { id, x: 12.5, y: 15.5 } }), PX); await quieto(B.f);
    await A.f.evaluate(() => vacAoVoltar());
    await A.f.waitForFunction(id => { const b = document.querySelector(`#cv [data-pin="${id}"]`); return b && b.style.left === '12.5%'; }, PX, { timeout: 15000 });
    assert.ok(await A.f.evaluate(c => App.sobre === c && !!document.querySelector('#l3Sobre'), X), 'a faixa continua');
    ok('L2 outra estação move o ponto: a posição nova aparece com a faixa aberta');
    // colocar ao mesmo tempo nas duas estações: um ponto só, sem vínculo perdido
    const n0 = (await ler(A.p)).pontos.length;
    assert.equal(await sobrepor(A.p, 'foco=' + Y + '&sobre=1'), true); await aberta(A.f, Y);
    await B.f.evaluate(c => { location.hash = 'foco=' + c + '&sobre=1'; }, Y); await aberta(B.f, Y);
    /* B coloca primeiro, mas a gravação dele espera (como uma estação lenta); A coloca e grava; depois B grava sobre a base de A */
    await B.f.evaluate(() => { window.__save = Store.save; window.__lib = new Promise(r => { window.__libera = r; }); Store.save = async function () { await window.__lib; return window.__save.call(Store); }; });
    await B.f.click('[data-sobre-colocar]'); const bv = await vazio(B.f), bb = await B.p.locator('iframe[title="' + LINHA + '"]').boundingBox(); await B.p.mouse.click(bb.x + bv.x, bb.y + bv.y);
    await espera(B.f, /colocado no Ponto \S+\. Aguardando gravação\./);
    await zera(A.f); await A.f.click('[data-sobre-colocar]'); const a1 = await noQuadro(A.p, A.f, await vazio(A.f)); await A.p.mouse.dblclick(a1.x, a1.y);
    await espera(A.f, /colocado no Ponto \S+\. Gravado\./);
    await B.f.evaluate(() => { Store.save = window.__save; window.__libera(); });
    await espera(B.f, /outra estação/);
    await quieto(B.f);
    const base2 = await ler(A.p), comY = base2.pontos.filter(p => (p.equipamentos || []).map(String).includes(Y));
    assert.equal(comY.length, 1, 'Y num ponto só'); assert.equal(base2.pontos.length, n0 + 1, 'um ponto novo, não dois');
    assert.equal(await B.f.evaluate(c => pontoDoEq(c), Y), comY[0].id, 'a outra estação mostra o ponto que valeu');
    ok('L3 colocar ao mesmo tempo nas duas estações: um ponto só, vínculo no ponto que valeu, aviso na outra');
    // falha de gravação: avisa e fica pendente; fechar não perde a fila; depois grava
    assert.equal(await sobrepor(A.p, 'foco=' + Z + '&sobre=1'), true); await aberta(A.f, Z);
    await A.f.evaluate(() => { window.__esc = Store.escrever; Store.escrever = async () => { throw new Error('disco fictício cheio'); }; }); await zera(A.f);
    await A.f.click('[data-sobre-colocar]'); const z1 = await noQuadro(A.p, A.f, await vazio(A.f)); await A.p.mouse.click(z1.x, z1.y);
    await espera(A.f, /Ainda não gravado/); assert.match(await avisos(A.f), /Gravação pendente: .*disco fictício cheio/);
    assert.match(await A.f.locator('#l3Sobre').innerText(), /aguardando gravação/i, 'a faixa diz aguardando gravação');
    assert.equal(await A.f.evaluate(() => Store.queue.length), 2);
    await fecharBotao(A.p); await fechada(A.p);
    assert.equal(await A.f.evaluate(() => Store.queue.length), 2, 'fechar não perde a fila');
    await A.f.evaluate(async () => { Store.escrever = window.__esc; await Store.save(); }); await quieto(A.f);
    assert.equal((await ler(A.p)).pontos.filter(p => (p.equipamentos || []).map(String).includes(Z)).length, 1, 'gravado depois');
    ok('L4 falha de gravação: avisa, fica pendente, fechar não perde a fila e grava depois');
    // permissão conferida também na aplicação da fila (rodada final, E3): sem "configurar", o Mover ponto ESPERA na fila quem pode; o resto grava;
    // a auditoria não registra o que não valeu; com "configurar", grava
    const antes = JSON.stringify((await ler(A.p)).pontos.find(p => p.id === PX)), aud0 = (await ler(A.p)).auditoria.length;
    await A.f.evaluate(async id => { Store.commit({ k: 'ponto', it: { id, x: 77, y: 77 }, viaSobre: 1 }, { silencio: true }); Store.commit({ k: 'ponto', it: { id: pontos().find(p => p.id !== id).id, nome: 'Renomeado na espera' } }, { silencio: true });   /* outro ponto: independente (a do mesmo ponto espera junto: linha-sobre-colisao d) */ clearTimeout(Store.t); window.__pode = window.vacPodeAqui; window.vacPodeAqui = fn => fn === 'configurar' ? false : window.__pode(fn);
      window.__avisos = []; await Store.save(); }, PX);
    const b1 = await ler(A.p), q1 = b1.pontos.find(p => p.id === PX);
    assert.deepEqual([q1.x, q1.y], [JSON.parse(antes).x, JSON.parse(antes).y], 'o Mover ponto não entra sem configurar');
    assert.ok(b1.pontos.some(p => p.id !== PX && p.nome === 'Renomeado na espera'), 'o resto da fila grava');
    assert.ok(!b1.auditoria.slice(aud0).some(a => a.k === 'ponto' && /77/.test(JSON.stringify(a))) && b1.auditoria.length === aud0 + 1, 'a auditoria registra só o que valeu: ' + JSON.stringify(b1.auditoria.slice(aud0)));
    assert.deepEqual(await A.f.evaluate(() => Store.queue.map(o => [o.k, o.it.x, !!o.viaSobre])), [['ponto', 77, true]], 'o Mover ponto continua na fila');
    assert.match(await avisos(A.f), /aguardando/); assert.doesNotMatch(await avisos(A.f), /não permite/);
    await A.f.evaluate(async () => { await Store.save(); }); assert.equal(await A.f.evaluate(() => Store.queue.length), 1, 'outra gravação sem configurar: continua esperando');
    await A.f.evaluate(async () => { window.vacPodeAqui = window.__pode; await Store.save(); });
    const p2 = (await ler(A.p)).pontos.find(p => p.id === PX);
    assert.deepEqual([p2.x, p2.y, await A.f.evaluate(() => Store.queue.length)], [77, 77, 0], 'quem pode configurar grava o que esperava');
    // rodada final (Minor 3): a espera acabou; uma espera nova com a mesma contagem avisa de novo; a própria espera não tem o selo vermelho
    await A.f.evaluate(async id => { Store.commit({ k: 'ponto', it: { id, x: 78, y: 78 }, viaSobre: 1 }, { silencio: true }); clearTimeout(Store.t); window.vacPodeAqui = fn => fn === 'configurar' ? false : window.__pode(fn); window.__avisos = []; await Store.save(); }, PX);
    assert.match(await avisos(A.f), /aguardando/, 'espera nova com a mesma contagem: avisa de novo');
    assert.equal(await A.f.evaluate(() => /gravação pendente/.test(document.querySelector('#stBase').textContent)), false, 'espera prevista, sem o selo vermelho');
    await A.f.evaluate(async () => { window.vacPodeAqui = window.__pode; await Store.save(); }); assert.equal(await A.f.evaluate(() => Store.queue.length), 0);
    ok('L5 sem configurar na hora de gravar: o Mover ponto espera na fila (aviso), o resto grava, a auditoria só registra o que valeu; com configurar, grava');
    assert.deepEqual(A.erros.concat(B.erros), []);
  });
}

// M · base mais nova que o motor ou de versão anterior: a sobreposição diz o motivo e fecha
// 'sem-lento': o fechamento demora e a casca conecta o módulo com a sobreposição ainda aberta (às vezes ela chega antes do módulo): não pode perguntar se cria a base, só fechar com o motivo
async function versao(caso, tarde) {
  const tipo = caso.split('-')[0];
  await duas('equip', EQUIP, async A => {
    const perguntas = []; A.p.on('dialog', d => perguntas.push(d.message()));
    if (caso === 'sem-lento') await A.p.evaluate(() => {   // a casca refaz o vacAppHost: a trava do fechar acompanha
      let solto = false, H = window.vacAppHost; const pend = [], trava = x => { const f = x.fecharSobre; x.fecharSobre = m => { if (solto) f(m); else pend.push(() => f(m)); }; return x; }; trava(H);
      Object.defineProperty(window, 'vacAppHost', { configurable: true, get: () => H, set: x => { H = trava(x); } }); window.__soltaFechar = () => { solto = true; pend[0]?.(); }; });
    await A.p.evaluate(async t => { const h = await window.fixtureDir.getFileHandle('linha360-base.json'), b = JSON.parse(await (await h.getFile()).text());
      if (t === 'sem') return window.fixtureDir.removeEntry('linha360-base.json');
      if (t === 'nova') b.appVersion = '99.0.0'; else delete b.schemaVersion;
      const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); }, tipo);
    /* SOBRE-CRIA · 'tarde': a casca conecta a pasta antes de o módulo achar a pasta guardada (IndexedDB lento, CI de 23/12/2026): perguntava se criava a base e a sobreposição ficava aberta */
    if (tarde) await A.p.context().addInitScript(() => { if (window === top) return; window.addEventListener('DOMContentLoaded', () => { if (typeof sobreConferir === 'undefined') return;
      const g = IDB.get; IDB.get = async function (k) { if (k === 'pasta') await new Promise(r => setTimeout(r, 6000)); return g.apply(this, arguments); }; }, { capture: true, once: true }); });
    const t0 = Date.now();
    assert.equal(await sobrepor(A.p, 'foco=EQ01&sobre=1'), true);
    let q; if (caso === 'sem-lento') { q = await (await A.p.waitForSelector('iframe[title="Módulo Linha 360°"]', { state: 'attached' })).contentFrame(); await q.waitForFunction(() => window.vacPagina?.pronto() && App.sobre && Store.lidoDir && Store.perm && !vacPagina.pendente()); await q.evaluate(async () => { await vacPagina.conectar(await parent.vacAppHost.safeFolder('linha')); }); await A.p.evaluate(() => window.__soltaFechar()); }
    await fechada(A.p);
    await A.p.locator('.toast', { hasText: { nova: /Linha 360°: base mais nova que esta versão/, anterior: /Linha 360°: base de versão anterior/, sem: /Linha 360°: esta pasta ainda não tem a base da Linha 360°/ }[tipo] }).first().waitFor({ timeout: 8000 });   // o aviso de antes pode estar ainda na tela
    assert.ok(Date.now() - t0 < 8000, 'fecha logo, sem esperar o tempo esgotado: ' + (Date.now() - t0) + ' ms');
    if (tarde) await A.p.waitForTimeout(1500);
    if (caso === 'sem-lento') await q.evaluate(async () => { await vacPagina.conectar(await parent.vacAppHost.safeFolder('linha')); });   // a casca conecta de novo com a página já escondida: também não pergunta
    assert.deepEqual(perguntas, [], 'a sobreposição não pergunta se cria a base');
    if (tipo === 'sem') assert.equal(await A.p.evaluate(() => window.fixtureDir.getFileHandle('linha360-base.json').then(() => true, () => false)), false, 'nenhuma base criada');
    if (caso === 'sem-lento') {   // aberta pelo menu, a Linha 360° pergunta e cria
      await A.p.evaluate(() => { location.hash = '#/linha'; }); const t = Date.now(), n = () => perguntas.filter(x => /Criar a base/.test(x)).length; while (!n() && Date.now() - t < 20000) await A.p.waitForTimeout(100);
      assert.equal(n(), 1, 'pelo menu, pergunta uma vez'); const l = await require('./quadro-pronto.cjs')(A.p, 'Módulo Linha 360°'); await l.waitForFunction(() => Store.baseFound && vacPagina.conectado());
      assert.equal((await A.p.evaluate(() => window.__ler('linha360-base.json'))).schemaVersion > 0, true);
    }
    ok('M ' + { nova: 'base mais nova que o motor', anterior: 'base de versão anterior', sem: 'pasta sem a base da Linha 360°' }[tipo] + (tarde ? ', conectada pela casca' : caso === tipo ? '' : ', com o fechamento atrasado') + ': fecha logo e diz o motivo');
  }, ['A']);
}

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    if (faz('demonstracao')) await demonstracao(browser, base);
    if (faz('plano')) await rolagemPlano(browser, base);
    if (faz('pequena')) await telaPequena(browser, base);
    if (faz('vista')) await vista(browser, base);
    if (faz('sem')) await semPastaConectada(browser, base);
  } finally { if (browser) await browser.close(); srv.close(); }
  if (faz('pasta')) await pasta();
  if (faz('versao')) { await versao('nova'); await versao('anterior'); await versao('sem'); await versao('sem', true); await versao('sem-lento'); }
})().catch(e => { console.error(e); process.exit(1); });
