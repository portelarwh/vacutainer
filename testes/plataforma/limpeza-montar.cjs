// Limpeza e organização · Montar checklist: escolher por equipamento e nível, reordenar, salvar, reusar, duplicar, desativar e imprimir.
// Dados fictícios, cliques reais. Demonstração (tela, ordem, A4, larguras, permissão) e pasta fictícia em OPFS (gravação, conflito, pasta fora, base sem o bloco).
//  1. METRO N1+N2 = 16 atividades (7 + 9 da base fixa), 2h15 somadas, 45 min com 3 pessoas; base fixa entra sozinha e não tem Retirar;
//  2. ordem por botão, teclado (setas, Home, End), arrasto com mouse e com o dedo, bloco inteiro, Desfazer; avisos de N1 de fora, gerais, SEG-04 e bloqueio antes do SEG-02;
//  3. A4 na ordem montada, sem perda, com nome, equipamentos, níveis, cadeado e "Parcial" em toda página;
//  4. "Salvo" só com a base confirmada; recarregar e reusar; duplicar; desativar; conflito vira cópia; pasta fora fica na fila; sem permissão nada é guardado;
//  5. atividade desativada fica marcada e fora do papel; atividade nova do catálogo é oferecida; nada de Executar nesta entrega.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), pasta = require('./pasta-ficticia.cjs');
const BASE = ['SEG-01', 'SEG-02', 'SEG-03', 'GMP-01', 'GMP-02', 'GMP-03', 'GMP-04', 'GMP-05', 'REG-01'], METRO = ['MET-02', 'MET-03', 'MET-04', 'LUR-01', 'MET-05', 'LUR-02', 'MET-01'];
const lista = f => f.$$eval('#cilMt [data-mtl]', L => L.map(x => x.dataset.mtl)), txt = (f, s) => f.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim());
// a aba abre pela rota da casca, como no uso real: ela é quem manda na aba do quadro
const abrir = async (f, page) => { await f.waitForSelector('#ficha,.cil-subs'); await f.evaluate(() => { window.print = () => {}; }); for (let i = 0; i < 8 && !(await f.isVisible('.cil-subs')); i++) { await page.evaluate(k => { location.hash = k ? '#/linha?tab=mapa' : '#/linha?tab=cil'; }, i % 2); await page.waitForTimeout(500); } await f.click('[data-cilsub="montar"]'); await f.waitForSelector('#cilMt'); };
const metro = async f => { await f.click('[data-mtc="metro|1"]'); await f.click('[data-mtc="metro|2"]'); };
const papel = f => f.evaluate(() => [...document.querySelectorAll('#fmPrint .fm-pg')].map(p => { const pr = document.querySelector('#fmPrint'); pr.style.display = 'block'; const r = { t: p.textContent.replace(/\s+/g, ' '), ids: [...p.querySelectorAll('.cil-fl .cil-cod')].map(x => x.textContent), larg: p.scrollWidth <= p.clientWidth, corpo: p.querySelector('.fm-corpo').scrollHeight <= p.querySelector('.fm-corpo').clientHeight + 1, cad: p.querySelectorAll('.cil-cad').length, cort: [...p.querySelectorAll('.fm-reg,.fm-c,.fm-c b,.cil-dg')].filter(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map(x => x.textContent) }; pr.style.display = ''; return r; }));

async function demonstracao() {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const nova = async (op = {}) => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...op }), page = await ctx.newPage(), erros = [], dlg = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => { dlg.push(d.message()); d.accept(); });
      await page.clock.setFixedTime(new Date('2026-12-07T02:30:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
      const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await abrir(f, page); return { page, f, erros, dlg }; };
    const { page, f, erros, dlg } = await nova();
    const antes = await f.evaluate(() => JSON.stringify(Store.data));

    // 1) escolher
    assert.match(await txt(f, '#cilMt'), /Lista vazia/); assert.deepEqual(await lista(f), []);
    await f.click('[data-mtc="metro|1"]'); assert.deepEqual((await lista(f)).filter(i => BASE.includes(i)), BASE, 'a base fixa entra sozinha no 1º bloco'); assert.equal((await lista(f)).length, 13);
    await f.click('[data-mtc="metro|2"]'); assert.deepEqual(await lista(f), [...BASE.slice(0, 3), ...METRO, ...BASE.slice(3)], 'N1 e depois N2, entre a abertura e o fechamento');
    assert.equal(await txt(f, '#cilMtTot'), '2h15'); assert.equal(await txt(f, '#cilMtEq'), '45 min'); assert.equal(await txt(f, '#cilMtN'), '16'); assert.equal(await f.inputValue('#cilMtNome'), 'METRO · N1+N2', 'nome sugerido');
    for (const b of BASE) assert.equal(await f.locator(`[data-mtrm="${b}"]`).count(), 0, b + ' da base fixa não tem Retirar'); assert.equal(await f.locator('[data-mtrm]').count(), 7);
    assert.equal(await f.locator('#cilMt button', { hasText: 'Executar' }).count(), 1, 'Executar na montagem (limpeza-montar-executar)');
    assert.equal(await f.getAttribute('[data-mtc="metro|1"]', 'aria-pressed'), 'true'); assert.match(await txt(f, '#cilMt'), /nada/);
    assert.match(await txt(f, '[data-mtav="gerais"]'), /\d+ atividades gerais/); await f.click('[data-mtaz="gerais"]'); await f.waitForSelector('[data-mtit="LIM-01"]');
    assert.equal(await f.locator('[data-mtit="SEG-01"]').count(), 0, 'base fixa não é opção solta'); assert.equal(await f.evaluate(() => { const ids = new Set(); for (const b of document.querySelectorAll('[data-mtab]')) ids.add(b.dataset.mtab); return ids.size; }), 12, '11 equipamentos e os gerais: nada some');
    await f.click('[data-mtpes="1"]'); assert.equal(await txt(f, '#cilMtEq'), '2h15'); assert.match(await txt(f, '#cilMtCabe'), /Passa 15 min/); await f.click('[data-mtpes="3"]'); assert.match(await txt(f, '#cilMtCabe'), /sobram 1h15/);
    // N2 sozinho avisa do N1 e completa; SEG-04 sugerido com energia pneumática
    await f.click('[data-mtc="metro|1"]'); assert.match(await txt(f, '[data-mtav="n1"]'), /METRO.*N1/); await f.click('[data-mtaz="n1"]'); assert.equal(await f.locator('[data-mtav="n1"]').count(), 0); assert.equal((await lista(f)).length, 16);
    assert.equal(await f.locator('[data-mtav="seg4"]').count(), 0, 'METRO não tem pneumática'); await f.click('[data-mtc="sprays|1"]'); await f.click('[data-mtaz="seg4"]'); assert.equal((await lista(f)).indexOf('SEG-04'), 3, 'SEG-04 entra depois do SEG-03'); assert.equal(await f.locator('[data-mtrm="SEG-04"]').count(), 1, 'e pode sair');
    await f.click('[data-mtrm="SEG-04"]'); await f.click('[data-mtc="sprays|1"]'); await f.click('[data-mtc="metro|1"]'); await f.click('[data-mtc="metro|2"]'); assert.deepEqual(await lista(f), [], 'sem escolha, a base fixa sai junto');
    await f.fill('#cilMtQ', 'dinoss'); assert.ok(await f.evaluate(() => document.activeElement.id === 'cilMtQ')); await f.check('[data-mtit="LUR-02"]'); assert.equal((await lista(f)).length, 10); await f.fill('#cilMtQ', ''); await f.click('[data-mtrm="LUR-02"]');
    await metro(f);

    // 2) ordem
    await f.click('[data-mtdn="MET-02"]'); assert.deepEqual((await lista(f)).slice(3, 5), ['MET-03', 'MET-02']); await f.click('#cilMtDesf'); assert.deepEqual((await lista(f)).slice(3, 5), ['MET-02', 'MET-03'], 'Desfazer');
    await f.focus('[data-mtal="MET-02"]'); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowDown'); assert.equal((await lista(f)).indexOf('MET-02'), 5); assert.equal(await f.evaluate(() => document.activeElement.dataset.mtal), 'MET-02', 'o foco acompanha');
    await page.keyboard.press('End'); assert.equal((await lista(f)).at(-1), 'MET-02'); await page.keyboard.press('Home'); assert.equal((await lista(f))[0], 'MET-02');
    assert.match(await txt(f, '[data-mtav="ordem"]'), /SEG-02/); await f.click('[data-mtaz="ordem"]'); assert.equal(await f.locator('[data-mtav="ordem"]').count(), 0); assert.deepEqual((await lista(f)).slice(0, 2), ['SEG-02', 'MET-02']);
    await f.click('#cilMtLimpar'); await metro(f); const caixa = async s => (await (await f.$(s)).boundingBox());
    await f.$eval('[data-mtal="LUR-02"]', e => e.scrollIntoView({ block: 'center' })); let a = await caixa('[data-mtal="LUR-02"]'), b = await caixa('[data-mtl="MET-03"]');
    await page.mouse.move(a.x + 10, a.y + 10); await page.mouse.down(); await page.mouse.move(a.x + 10, a.y - 20, { steps: 3 }); await page.mouse.move(a.x + 10, b.y + 4, { steps: 6 }); await page.mouse.up();
    assert.deepEqual((await lista(f)).slice(3, 6), ['MET-02', 'LUR-02', 'MET-03'], 'arrasto com o mouse');
    await f.click('[data-mtbl="1|1"]'); assert.deepEqual((await lista(f)).slice(0, 9), [...BASE.slice(0, 3), ...BASE.slice(3)], 'bloco inteiro desce'); await f.click('#cilMtDesf');
    const ordem = await lista(f);
    // trocar de subaba e de aba não perde a lista
    await f.click('[data-cilsub="exec"]'); await f.click('[data-cilsub="montar"]'); assert.deepEqual(await lista(f), ordem); await f.evaluate(() => { ir('mapa'); ir('cil'); }); await f.waitForSelector('#cilMt'); assert.deepEqual(await lista(f), ordem, 'a lista fica na memória');
    assert.equal(await f.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; }), true, 'fechar com lista não salva avisa');
    assert.equal(await f.evaluate(() => JSON.stringify(Store.data)), antes, 'montar não grava nada');

    // 3) A4
    await f.click('#cilMtImp'); let P = await papel(f); assert.deepEqual(P.flatMap(p => p.ids), ordem, 'A4 na ordem montada, todas as atividades');
    for (const p of P) { assert.match(p.t, /Parcial: não cumpre o Nível 1 nem o Nível 2 da linha/); assert.match(p.t, /METRO · N1\+N2/); assert.ok(p.larg && p.corpo, 'cabe na folha'); assert.deepEqual(p.cort, [], 'nada cortado'); }
    assert.match(P[0].t, /METRO · EQ04/); assert.match(P[0].t, /N1 \+ N2/); assert.equal(P[0].cad, 1, 'cadeado no papel'); assert.match(P[0].t, /2h15/); assert.match(P[0].t, /45 min com 3 pessoas/);
    const ped = dlg.length; await f.click('[data-cilsub="exec"]'); await f.click('[data-cilniv="2"]'); await f.selectOption('#cilGrupoN', 'equip'); await f.click('[data-cilmontar="metro"]'); await f.waitForSelector('#cilMt');
    assert.equal(dlg.length, ped + 1, 'trocar lista não salva pede confirmação'); assert.deepEqual(await lista(f), [...BASE.slice(0, 3), ...METRO, ...BASE.slice(3)], '"Montar só este" já vem com a METRO do Nível 2'); assert.equal(await f.locator('[data-cilmontar]').count(), 0);
    // linha inteira: 91 no papel, sem perda
    for (const n of [1, 2, 3]) await f.click(`[data-mtc="*|${n}"]`); if ((await lista(f)).length < 91) for (const n of [1, 2]) if (await f.getAttribute(`[data-mtc="*|${n}"]`, 'aria-pressed') !== 'true') await f.click(`[data-mtc="*|${n}"]`);
    assert.equal((await lista(f)).length, 91); await f.click('#cilMtImp'); P = await papel(f); assert.deepEqual(P.flatMap(p => p.ids), await lista(f)); for (const p of P) { assert.ok(p.larg && p.corpo); assert.deepEqual(p.cort, []); assert.match(p.t, /Tem todas as atividades do Nível 3\. Para contar como nível, use Nova execução\./); assert.doesNotMatch(p.t, /não cumpre/); assert.match(p.t, /11 equipamentos · N1\+N2\+N3/, 'o nome sugerido acompanha a lista'); }
    await f.click('[data-mtrm="LIM-13"]'); assert.match(await txt(f, '.cil-mparc'), /^Tem todas as atividades do Nível 2\. .* Parcial: não cumpre o Nível 3 da linha\.$/); await f.click('#cilMtImp'); for (const p of await papel(f)) assert.deepEqual(p.cort, []);
    await f.click('[data-mtrm="LIM-01"]'); assert.match(await txt(f, '.cil-mparc'), /^Parcial: não cumpre o Nível 1, o Nível 2 nem o Nível 3 da linha\.$/);
    console.log('ok montar: METRO N1+N2 = 16, 2h15, 45 min; ordem por botão, teclado e arrasto; A4 completa e na ordem');

    // tocar não volta a página ao topo, na montagem e na execução do nível; a barra do pé acompanha a janela
    await page.setViewportSize({ width: 768, height: 700 }); await f.click('[data-cilsub="exec"]'); await f.click('[data-cilsub="montar"]'); await f.evaluate(() => { cilMtAbrir([]); cilMtDesenha(); }); await f.$eval('[data-mtc="tullip|1"]', e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(200); const y0 = await page.evaluate(() => scrollY); assert.ok(y0 > 100, 'rolou: ' + y0); await f.click('[data-mtc="tullip|1"]'); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => scrollY), y0, 'montar fica no lugar');
    if (await f.locator('.cil-mpe').count() === 0) await f.click('[data-mtc="tullip|1"]'); await page.waitForTimeout(150); const pe = await f.$eval('.cil-mpe', e => e.getBoundingClientRect().bottom + window.frameElement.getBoundingClientRect().top - parent.innerHeight); assert.ok(pe < 3, 'barra visível no pé: ' + pe);
    await f.click('[data-cilsub="exec"]'); await f.click('#cilNova'); await f.$eval('[data-cili="MET-02"]', e => e.scrollIntoView({ block: 'center' })); await page.waitForTimeout(200); const alto = () => f.$eval('[data-cili="MET-02"]', e => e.getBoundingClientRect().top + window.frameElement.getBoundingClientRect().top), y1 = await alto(); await f.click('[data-cilav="MET-02"][data-v="nok"]'); await page.waitForTimeout(400); assert.ok(Math.abs(await alto() - y1) < 3, 'o item avaliado fica no lugar'); assert.equal(await f.evaluate(() => document.activeElement.dataset.cilav), 'MET-02'); await f.evaluate(() => { App.cil.e = null; App.cil.sujo = false; App.cil.sub = 'montar'; cilMtAbrir([]); render(); }); await page.setViewportSize({ width: 1440, height: 900 }); await metro(f);
    // demonstração: salvar diz a verdade; larguras e alvos
    await f.click('#cilMtLimpar'); await metro(f); await f.click('#cilMtSalvar'); assert.match(await txt(f, '#cilMtSt'), /demonstração/i); assert.doesNotMatch(await txt(f, '#cilMtSt'), /base|fila/);
    // depois de salvar, a sugestão continua acompanhando a lista; nome digitado não muda sozinho
    await f.click('[data-mtc="sprays|2"]'); assert.equal(await f.inputValue('#cilMtNome'), 'METRO + SPRAYS · N1+N2'); await f.fill('#cilMtNome', 'Meu nome'); await f.click('[data-mtc="sprays|2"]'); assert.equal(await f.inputValue('#cilMtNome'), 'Meu nome'); await f.fill('#cilMtNome', 'METRO · N1+N2');
    for (const w of [1440, 1024, 768, 390]) for (const v of ['montar', 'salvos']) for (const lado of v === 'montar' ? ['mapa', 'lista'] : ['']) { await page.setViewportSize({ width: w, height: 1000 }); await page.waitForTimeout(120); await f.click(`[data-mtv="${v}"]`); if (lado && await f.isVisible(`[data-mtlado="${lado}"]`)) await f.click(`[data-mtlado="${lado}"]`);
      const m = await f.evaluate(() => ({ l: [document.documentElement.scrollWidth, document.documentElement.clientWidth], p: [...document.querySelectorAll('#cilMt button,#cilMt input:not([type=checkbox]),#cilMt label.cil-mit')].filter(x => x.offsetParent).map(x => [x.getBoundingClientRect(), x.outerHTML.slice(0, 90)]).filter(([r]) => r.height < 43.5 || r.width < 43.5).map(x => x[1]) }));
      assert.ok(m.l[0] <= m.l[1], `${w} ${v} ${lado}: sem rolagem horizontal ${m.l}`); assert.deepEqual(m.p, [], `${w} ${v} ${lado}: alvo menor que 44 px`); }
    assert.deepEqual(erros, []);
    // sem permissão de configurar: monta e imprime, não salva; só consulta: não monta
    await page.setViewportSize({ width: 1440, height: 1000 }); await f.click('[data-mtv="montar"]'); await f.click('#cilMtLimpar');
    await f.evaluate(() => { window.__o = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar' && window.__o(fn); render(); vacTravas.aplicar(); }); await metro(f); assert.equal((await lista(f)).length, 16); await f.waitForFunction(() => document.querySelector('#cilMtSalvar').disabled);
    const n0 = await f.evaluate(() => cilMontados().length); assert.equal(await f.evaluate(() => cilMtSalvar()), false); assert.equal(await f.evaluate(() => cilMontados().length), n0, 'sem configurar nada é guardado'); assert.doesNotMatch(await txt(f, '#cilMtSt'), /Salvo|fila/);
    await f.click('#cilMtImp'); assert.equal((await papel(f)).flatMap(p => p.ids).length, 16, 'imprime na hora sem salvar');
    await f.evaluate(() => { window.vacPodeAqui = fn => !['configurar', 'lancar'].includes(fn) && window.__o(fn); render(); vacTravas.aplicar(); }); const l0 = await lista(f); await f.evaluate(() => cilMtBloco('tullip', 1)); assert.deepEqual(await lista(f), l0, 'só consulta não monta');

    // dedo
    const T = await nova({ viewport: { width: 768, height: 1024 }, hasTouch: true }); await T.f.tap('[data-mtc="metro|1"]'); if (await T.f.isVisible('[data-mtlado="lista"]')) await T.f.tap('[data-mtlado="lista"]');
    await T.f.$eval('[data-mtal="LUR-01"]', e => e.scrollIntoView({ block: 'center' })); await T.page.waitForTimeout(100); a = await (await T.f.$('[data-mtal="LUR-01"]')).boundingBox(); b = await (await T.f.$('[data-mtl="MET-02"]')).boundingBox();
    const cdp = await T.page.context().newCDPSession(T.page), tq = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: a.x + 15, y }] });
    await tq('touchStart', a.y + 15); for (let k = 1; k <= 8; k++) await tq('touchMove', a.y + 15 + (b.y + 4 - a.y - 15) * k / 8); await tq('touchEnd'); await T.page.waitForTimeout(100);
    assert.equal((await lista(T.f)).indexOf('LUR-01'), 3, 'arrasto com o dedo'); assert.deepEqual(T.erros, []);
    console.log('ok montar: larguras, alvos de 44 px, dedo e permissões');
  } finally { if (browser) await browser.close(); srv.close(); }
}

// devolução da Entrega 2: uma pessoa só não gera conflito, renumeração, fila, nomes, versão não vista e conflito tardio
async function devolvidos() {
  const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome); console.error('FALHOU ' + nome + ': ' + e.message.split('\n').slice(0, 12).join(' ')); } };
  await pasta('linha', 'Módulo Linha 360°', async (f, p, erros) => {
    const arq = () => p.evaluate(async () => JSON.parse(await (await (await window.fixtureDir.getFileHandle('linha360-base.json')).getFile()).text())), escrever = o => p.evaluate(async o => { const w = await (await window.fixtureDir.getFileHandle('linha360-base.json')).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, o);
    const st = re => f.waitForFunction(re => new RegExp(re).test(document.querySelector('#cilMtSt')?.textContent || ''), re, { timeout: 8000 }), salvos = () => f.click('[data-mtv="salvos"]'), mont = async () => (await arq()).cil.montados, zera = async () => { await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); cilMtAbrir([]); cilMt().inat = false; cilMtDesenha(); }); };
    const outra = async fn => { const b = await arq(); fn(b); b.rev++; b.revId = 'o' + Math.random(); await escrever(b); }, relê = () => f.evaluate(async () => { await Store.reload(); await Store.save(); render(); });
    const novo = async nome => { await zera(); await metro(f); await f.fill('#cilMtNome', nome); await f.click('#cilMtSalvar'); await st('Salvo na base'); return (await mont()).find(m => m.nome === nome).id; };
    await abrir(f, p);
    await caso('1 desativar e reativar o próprio checklist não vira conflito', async () => {
      const id = await novo('Um só'); await salvos(); await f.click(`[data-mtat="${id}"]`); await st('Desativado na base'); await f.click('#cilMtInat'); await f.click(`[data-mtat="${id}"]`); await st('Reativado na base'); await f.click('#cilMtInat'); await f.click('[data-mtv="montar"]'); assert.equal(await f.locator('[data-mtav="mudou"]').count(), 0);
      await f.click('[data-mtdn="MET-02"]'); await f.click('#cilMtSalvar'); await st('Salvo na base'); assert.equal((await mont()).length, 1); await salvos(); await f.click(`[data-mtat="${id}"]`); await st('Desativado na base'); await f.click('[data-mtv="montar"]'); await f.click('[data-mtdn="MET-02"]'); await f.click('#cilMtSalvar'); await st('Salvo na base'); assert.equal((await mont()).length, 1);
    });
    await caso('2 item criado e renumerado: a lista em edição segue a atividade, também no Desfazer', async () => {
      await zera(); await f.evaluate(() => { Store.perm = false; }); const cria = o => f.evaluate(o => { const k = cilCriarItem({ cat: 'LIM', o, como: 'Pano', crit: 'Limpo', resp: 'Operador', min: 5, nivel: 1, gmp: false, equip: 'METRO' }); render(); return [k, cilItens().find(i => i.chave === k).id]; }, o); const [k, id] = await cria('Item daqui'); await metro(f); assert.ok((await lista(f)).includes(id)); await f.click(`[data-mtdn="${id}"]`);
      await outra(b => { b.cil.itens.push({ id, chave: 'k-outra', cat: 'LIM', o: 'Item da outra estação', como: 'Pano', crit: 'Limpo', resp: 'Operador', min: 9, nivel: 1, gmp: false, equip: 'GERAL', ativo: true, criado: true }); b.cil.seq = { LIM: +id.split('-')[1] }; }); await f.evaluate(() => { Store.perm = true; }); await relê();
      const id2 = await f.evaluate(k => cilItens().find(i => i.chave === k).id, k); assert.notEqual(id2, id); let L = await lista(f); assert.ok(L.includes(id2) && !L.includes(id), 'lista: ' + L); assert.match(await txt(f, `[data-mtl="${id2}"]`), /Item daqui/); await f.click('#cilMtDesf'); L = await lista(f); assert.ok(L.includes(id2) && !L.includes(id), 'desfazer');
      await f.fill('#cilMtNome', 'Renumerado'); await f.click('#cilMtSalvar'); await st('Salvo na base'); assert.deepEqual((await mont()).find(m => m.nome === 'Renumerado').itens.find(i => i.chave), { id: id2, chave: k });
    });
    await caso('3 reaberto com a gravação na fila diz que está na fila', async () => {
      const id = await novo('Da fila'); await f.evaluate(() => { Store.perm = false; }); await f.click('[data-mtdn="MET-02"]'); await f.click('#cilMtSalvar'); await st('fila'); await f.click('#cilMtLimpar'); await salvos(); await f.click(`[data-mts="${id}"] [data-mtsa="editar"]`); assert.match(await txt(f, '#cilMtSt'), /fila/); assert.equal(await f.getAttribute('#cilMtSt', 'class'), 'cil-mst warn');
      await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); }); await st('Salvo na base');
    });
    await caso('4 nome sugerido continua sugestão depois de salvar e reabrir; Desfazer não mexe no digitado', async () => {
      await zera(); await metro(f); await f.click('#cilMtSalvar'); await st('Salvo na base'); const id = (await mont()).find(m => m.nome === 'METRO · N1+N2').id; await f.click('#cilMtLimpar'); await salvos(); await f.click(`[data-mts="${id}"] [data-mtsa="editar"]`); await f.click('[data-mtc="sprays|2"]'); assert.equal(await f.inputValue('#cilMtNome'), 'METRO + SPRAYS · N1+N2');
      await f.fill('#cilMtNome', 'Meu nome à mão'); await f.click('#cilMtDesf'); assert.equal(await f.inputValue('#cilMtNome'), 'Meu nome à mão'); assert.ok(!(await lista(f)).includes('SPR-02'));
    });
    await caso('5 desativar uma versão que a pessoa não viu não desativa: avisa e mostra a atual', async () => {
      const id = await novo('Não vista'); await salvos(); await outra(b => { const m = b.cil.montados.find(m => m.id === id); m.itens = m.itens.slice(0, 12); m.atualizadoEm = '2026-12-20T10:00:00.000Z'; m.atualizadoPor = 'Pessoa Dois (TESTE)'; m.atualizadoPorId = ''; m.versoes = [...m.versoes, 'x5']; });
      await f.click(`[data-mtat="${id}"]`); await st('Nada foi desativado'); assert.match(await txt(f, '#cilMtSt'), /Pessoa Dois/); let m = (await mont()).find(m => m.id === id); assert.equal(m.ativo, true); assert.equal(m.itens.length, 12); assert.match(await txt(f, `[data-mts="${id}"]`), /12 atividades/); await f.click(`[data-mtat="${id}"]`); await st('Desativado na base'); assert.equal((await mont()).find(m => m.id === id).ativo, false, 'depois de ver, desativa');
    });
    await caso('7 nome de 60 letras: cópia e conflito cabem no limite e regravam', async () => {
      const N = 'Limpeza completa da METRO e do Cap Placer no 3º turno sábado'.padEnd(60, 'x'), id = await novo(N); await f.click('#cilMtNovo'); await st('Salvo na base'); let L = await mont(); assert.ok(L.some(m => / \(cópia\)$/.test(m.nome) && m.nome.length === 60)); await salvos(); await f.click(`[data-mts="${id}"] [data-mtsa="duplicar"]`); assert.match(await f.inputValue('#cilMtNome'), /^.{52} \(cópia\)$/); await zera(); await salvos(); await f.click(`[data-mts="${id}"] [data-mtsa="editar"]`);
      await outra(b => { const m = b.cil.montados.find(m => m.id === id); m.atualizadoEm = '2026-12-20T11:00:00.000Z'; m.versoes = [...m.versoes, 'x7']; }); await f.click('[data-mtdn="MET-03"]'); await f.click('#cilMtSalvar'); await st('\\(conflito\\)'); const c = (await mont()).find(m => m.conflitoDe === id); assert.match(c.nome, / \(conflito\)$/); assert.ok(c.nome.length <= 60); await f.click('[data-mtdn="MET-02"]'); await f.click('#cilMtSalvar'); await st('Salvo na base'); assert.equal((await mont()).filter(m => m.conflitoDe === id).length, 1);
    });
    await caso('8 gravação simultânea: confirmada e depois virada em conflito, a tela diz', async () => {
      const id = await novo('Ao mesmo tempo'), antes = await arq(); await f.click('[data-mtdn="MET-02"]'); const minha = await lista(f); await f.click('#cilMtSalvar'); await st('Salvo na base');
      const m = antes.cil.montados.find(m => m.id === id); m.itens = m.itens.slice(0, 13); m.atualizadoEm = '2026-12-20T12:00:00.000Z'; m.versoes = [...m.versoes, 'x8']; antes.rev = (await arq()).rev; antes.revId = 'x8'; await escrever(antes); await relê(); await relê();
      const L = await mont(), c = L.find(m => m.conflitoDe === id); assert.ok(c, 'a minha versão volta como cópia'); assert.deepEqual(c.itens.map(i => i.id), minha); assert.equal(L.find(m => m.id === id).itens.length, 13); await st('conflito'); assert.match(await txt(f, '#cilMtSt'), /Ao mesmo tempo \(conflito\)/);
    });
    await caso('9 sem sessão, Desfazer não muda a lista; nome largo cabe na A4', async () => {
      await zera(); await metro(f); await f.fill('#cilMtNome', 'W'.repeat(60)); await f.click('#cilMtImp'); for (const x of await papel(f)) assert.deepEqual(x.cort, []);
      const fora = await f.evaluate(() => { const pr = document.querySelector('#fmPrint'); pr.style.display = 'block'; const r = [...pr.querySelectorAll('.fm-pg')].flatMap(g => { const w = g.getBoundingClientRect(); return [...g.querySelectorAll('.fm-reg,.fm-reg>*,.fm-cont,.fm-cont *')].filter(x => { const q = x.getBoundingClientRect(), a = x.closest('.fm-reg,.fm-cont').getBoundingClientRect(); return q.right > w.right - 30 || q.right > a.right + 1 || q.bottom > a.bottom + 1.5 || q.top < a.top - 1.5; }).map(x => x.textContent.slice(0, 60)); }); pr.style.display = ''; return r; }); assert.deepEqual(fora, []);
      const n = (await lista(f)).length; await f.evaluate(() => { window.__p = window.vacPodeAqui; window.vacPodeAqui = () => false; document.querySelector('#cilMtDesf').disabled = false; document.querySelector('#cilMtDesf').click(); }); const n2 = (await lista(f)).length; await f.evaluate(() => { window.vacPodeAqui = window.__p; }); assert.equal(n2, n); assert.ok(await f.$eval('#cilMtDesf', e => e.matches('[data-mt-ed]')), 'travado sem sessão');
    });
    assert.deepEqual(erros, [], erros.join(' | '));
  }); assert.deepEqual(falhas, []);
}

async function comPasta() {
  await pasta('linha', 'Módulo Linha 360°', async (f, p, erros) => {
    const arq = () => p.evaluate(async () => JSON.parse(await (await (await window.fixtureDir.getFileHandle('linha360-base.json')).getFile()).text()));
    const escrever = o => p.evaluate(async o => { const w = await (await window.fixtureDir.getFileHandle('linha360-base.json')).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, o);
    const st = re => f.waitForFunction(re => new RegExp(re).test(document.querySelector('#cilMtSt')?.textContent || ''), re, { timeout: 15000 });
    await abrir(f, p); const b0 = await arq(); assert.ok(!(b0.cil && b0.cil.montados), 'base sem o bloco abre normal');
    await metro(f); await f.click('[data-mtdn="MET-02"]'); const ordem = await lista(f);
    // gravação demorada: enquanto não confirma, não diz "Salvo"
    await f.evaluate(() => { const o = Store.escrever; Store.escrever = async function (...a) { await new Promise(r => { window.__solta = r; }); Store.escrever = o; return o.apply(this, a); }; });
    await f.click('#cilMtSalvar'); await f.waitForFunction(() => window.__solta); assert.match(await txt(f, '#cilMtSt'), /Gravando/); assert.doesNotMatch(await txt(f, '#cilMt'), /Salvo na base/); await f.evaluate(() => window.__solta()); await st('Salvo na base');
    let b = await arq(), m = b.cil.montados[0]; assert.equal(b.cil.montados.length, 1); assert.deepEqual(m.itens.map(i => i.id), ordem); assert.equal(m.nome, 'METRO · N1+N2'); assert.deepEqual(m.equips, ['METRO']); assert.deepEqual(m.niveis, [1, 2]); assert.equal(m.ativo, true); assert.ok(m.criadoPorId && m.atualizadoEm);
    assert.equal(b.schemaVersion, b0.schemaVersion); assert.equal(b.exports.exportsVersion, b0.exports.exportsVersion); assert.ok(!('o' in m.itens[0]), 'guarda o código, não o texto'); assert.ok(!('base' in m) && !('copiaId' in m));
    assert.equal(await f.evaluate(() => { const D = clone(Store.data), h = JSON.stringify(D.cil.montados), op = { k: 'cil', t: 'mont', it: { id: 'mtX', nome: 'X', itens: [{ id: 'MET-02' }], ver: 'v1', base: '', copiaId: 'c1', atualizadoEm: 'a' } }; applyOp(D, op); const u = JSON.stringify(D.cil.montados); applyOp(D, op); return u === JSON.stringify(D.cil.montados) && u !== h; }), true, 'operação idempotente');
    await f.click('#cilMtNome'); await f.fill('#cilMtNome', 'Metro do 3º turno'); assert.match(await txt(f, '#cilMtSt'), /não salvas/); assert.doesNotMatch(await txt(f, '#cilMtSt'), /Salvo na base/); await f.click('#cilMtSalvar'); await st('Salvo na base');
    b = await arq(); assert.equal(b.cil.montados.length, 1); assert.equal(b.cil.montados[0].nome, 'Metro do 3º turno'); const id = m.id;
    // duplicar com o mesmo nome é recusado; com outro nome, grava
    await f.click('[data-mtv="salvos"]'); await f.click(`[data-mts="${id}"] [data-mtsa="duplicar"]`); assert.deepEqual(await lista(f), ordem); await f.fill('#cilMtNome', 'metro do 3º TURNO'); await f.click('#cilMtSalvar'); assert.match(await txt(f, '#cilMtSt'), /Nada foi guardado/); assert.equal((await arq()).cil.montados.length, 1);
    await f.fill('#cilMtNome', 'Metro reserva'); await f.click('#cilMtSalvar'); await st('Salvo na base'); b = await arq(); assert.equal(b.cil.montados.length, 2); assert.deepEqual(b.cil.montados[1].itens.map(i => i.id), ordem); const id2 = b.cil.montados[1].id;
    // desativar e reativar: nada se apaga
    await f.click('[data-mtv="salvos"]'); await f.click(`[data-mtat="${id2}"]`); await st('Desativado'); assert.equal((await arq()).cil.montados.find(x => x.id === id2).ativo, false); assert.equal(await f.locator(`[data-mts="${id2}"]`).count(), 0); await f.click('#cilMtInat'); await f.click(`[data-mtat="${id2}"]`); await st('Reativado'); assert.equal((await arq()).cil.montados.find(x => x.id === id2).itens.length, 16); await f.click('#cilMtInat');
    console.log('ok montar na pasta: "Salvo" só com a base confirmada; editar, duplicar, desativar e reativar');

    // recarregar a página e reusar
    await p.evaluate(() => { history.replaceState(null, '', '#/oee'); }); await p.reload(); await p.waitForFunction(() => window.vacAppHost); await p.evaluate(async () => { const pr = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(pr + 'vac.userId', '9099'); localStorage.setItem(pr + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(pr + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); location.hash = '#/linha?tab=cil'; const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); window.fixtureDir = await root.getDirectoryHandle('00. Bases'); });
    f = await require('./quadro-pronto.cjs')(p, 'Módulo Linha 360°'); await f.waitForFunction(() => window.vacPagina?.pronto()); await abrir(f, p); await f.click('[data-mtv="salvos"]'); await f.click(`[data-mts="${id}"] [data-mtsa="editar"]`); assert.deepEqual(await lista(f), ordem, 'reabre na mesma ordem'); assert.equal(await f.inputValue('#cilMtNome'), 'Metro do 3º turno');

    // conflito: outra estação salvou o mesmo checklist depois da leitura
    b = await arq(); let o = b.cil.montados.find(x => x.id === id); o.nome = 'Nome da outra estação'; o.itens = o.itens.slice(0, 12); o.atualizadoEm = '2026-11-15T12:30:00.000Z'; o.versoes = [...o.versoes, 'outra']; b.rev++; b.revId = 'r-outra'; await escrever(b);
    await f.click('[data-mtup="LUR-02"]'); const minha = await lista(f); await f.click('#cilMtSalvar'); await st('\\(conflito\\)'); const s = await txt(f, '#cilMtSt'); assert.match(s, /outra pessoa/i); b = await arq(); o = b.cil.montados.find(x => x.id === id);
    assert.equal(o.nome, 'Nome da outra estação'); assert.equal(o.itens.length, 12, 'a versão da outra estação fica intacta'); const c = b.cil.montados.find(x => / \(conflito\)$/.test(x.nome)); assert.ok(c); assert.deepEqual(c.itens.map(i => i.id), minha); assert.equal(b.cil.montados.length, 3);
    await f.click('[data-mtdn="LUR-02"]'); await f.click('#cilMtSalvar'); await st('Salvo na base'); assert.equal((await arq()).cil.montados.length, 3, 'depois do conflito, continua na cópia');

    // atividade desativada: marcada, fora do papel, com aviso; atividade nova do catálogo é oferecida
    const chave = await f.evaluate(() => { cilEditarItem('MET-04', { ativo: false }); return cilCriarItem({ cat: 'LIM', o: 'Limpar o trilho novo da Metro', como: 'Pano', crit: 'Limpo', resp: 'Operador', min: 5, nivel: 1, gmp: false, equip: 'METRO' }); }); await f.evaluate(() => render());
    assert.match(await txt(f, '[data-mtav="inativa"]'), /MET-04/); assert.match(await txt(f, '[data-mtl="MET-04"]'), /desativada/i); await f.click('#cilMtImp'); let P = await papel(f); assert.ok(!P.flatMap(x => x.ids).includes('MET-04')); assert.equal(P.flatMap(x => x.ids).length, 15);
    assert.match(await txt(f, '[data-mtav="nova"]'), /1 atividade nova/); await f.click('[data-mtaz="nova"]'); const novo = await f.evaluate(k => cilItens().find(i => i.chave === k).id, chave); assert.ok((await lista(f)).includes(novo)); await f.click('#cilMtSalvar'); await st('Salvo na base');
    b = await arq(); assert.deepEqual(b.cil.montados.find(x => x.id === c.id).itens.find(i => i.id === novo), { id: novo, chave }, 'item criado aqui guarda código e chave'); assert.ok(b.cil.montados.find(x => x.id === c.id).itens.some(i => i.id === 'MET-04'), 'a desativada não some da lista');

    // pasta fora: fica na fila, sem dizer que salvou; quando volta, grava
    await f.evaluate(() => { Store.perm = false; }); await f.click('[data-mtdn="MET-05"]'); const fora = await lista(f); await f.click('#cilMtSalvar'); await st('fila'); assert.doesNotMatch(await txt(f, '#cilMtSt'), /Salvo/); assert.equal(await f.locator('.toast', { hasText: /salvo/i }).count(), 0);
    await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); }); await st('Salvo na base'); assert.deepEqual((await arq()).cil.montados.find(x => x.id === c.id).itens.map(i => i.id), fora);
    // leitura negada: fila com o motivo; nunca as duas mensagens
    await f.evaluate(() => { window.__l = Store.ler; Store.ler = async () => { throw new Error('leitura negada (fictícia)'); }; }); await f.click('[data-mtup="MET-05"]'); await f.click('#cilMtSalvar'); await st('fila.*leitura negada'); assert.doesNotMatch(await txt(f, '#cilMtSt'), /Salvo/); await f.evaluate(async () => { Store.ler = window.__l; await Store.save(); }); await st('Salvo na base');
    assert.deepEqual(erros, [], erros.join(' | ')); console.log('ok montar na pasta: recarregar, conflito em cópia, atividade desativada e nova, pasta fora na fila');
  });
}
// Editar um item lá embaixo no catálogo mostra o título do formulário, abaixo das barras fixas (a página não volta mais ao topo sozinha)
async function editarNoFim() {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    for (const w of [1440, 1024, 390]) {
      const page = await (await browser.newContext({ viewport: { width: w, height: 800 } })).newPage(); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
      const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await abrir(f, page); await f.click('[data-cilsub="exec"]'); await f.evaluate(() => { document.querySelector('#cilCat').open = true; });
      await f.click('[data-cilited="REG-01"]'); await f.waitForSelector('#cilItemForm h3');
      const topo = () => f.evaluate(() => Math.round(document.querySelector('#cilItemForm h3').getBoundingClientRect().top + frameElement.getBoundingClientRect().top));
      await page.waitForFunction(() => { const q = document.querySelector('iframe[title="Módulo Linha 360°"]'), h = q.contentDocument.querySelector('#cilItemForm h3'), t = h.getBoundingClientRect().top + q.getBoundingClientRect().top; return t > 165 && t < 400; }, null, { timeout: 5000 }).catch(async () => assert.fail(`${w}: título "Editar item" fora da vista, em ${await topo()} px`));
      assert.match(await txt(f, '#cilItemForm h3'), /REG-01/); await page.context().close();
    }
    console.log('ok editar no fim do catálogo: título à vista em 1440, 1024 e 390');
  } finally { if (browser) await browser.close(); srv.close(); }
}
(async () => { await editarNoFim(); await demonstracao(); await comPasta(); await devolvidos(); console.log('ok limpeza-montar'); })().catch(e => { console.error(e); process.exit(1); });
