// Linha 2.29.0 · plataforma 3.2.92 · MARCAS-01 (Manutenção): o técnico marca a foto com o dedo (seta, círculo, retângulo, número) nas
// cores dos tipos de atendimento. Serve o módulo avulso (cadastro de teste) com o bloco comum/marcas injetado como o lançador faz
// (window.VAC_MARCAS). Prova: botão Marcar só com o bloco; desenho e numeração; cor padrão pelo tipo do atendimento; texto, desfazer,
// apagar e descartar; gravação em f.marcas (vetores em %, imagem intacta) e envio pendente; miniatura com as marcas; pointercancel
// não deixa marca pela metade; trocar a foto limpa as marcas; foto sem marcas fica como antes; pacote e PDF (tarefas 5 e 6). Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), app = H.text('celular/manutencao'), MARCAS = H.text('comum/marcas');
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');
const ok = m => console.log('ok ' + m);
const MK = `window.__mk=(w,h,cor,nome)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w*.1,h*.1,w*.3,h*.3);c.toBlob(b=>r(new File([b],nome||'f.jpg',{type:'image/jpeg'})),'image/jpeg',.9)})`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const novoCel = async ({ marcas = true, tipo = '', jspdf = false } = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-16T14:10:00-03:00') });
      await ctx.addInitScript(MK); if (jspdf) await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}'); if (marcas) await ctx.addInitScript('(0,eval)(' + JSON.stringify(MARCAS) + ')');
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/'); await p.click('#novo'); await p.waitForSelector('#eq');
      await p.evaluate(async t => { const a = AT[0]; a.tipo = t; await anexarFotos(a, [await __mk(800, 600, '#456')]); salvar(); render(); }, tipo);
      return { ctx, p };
    };
    // desenha um arrasto sobre a foto (coordenadas em % da foto, não da tela)
    const arrasta = async (p, x1, y1, x2, y2) => {
      const r = await p.evaluate(() => { const b = document.querySelector('#mkImg').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      const X = v => r.x + r.w * v / 100, Y = v => r.y + r.h * v / 100;
      await p.mouse.move(X(x1), Y(y1)); await p.mouse.down(); await p.mouse.move(X(x2), Y(y2), { steps: 6 }); await p.mouse.up(); await p.waitForTimeout(60);
    };
    const abre = async p => { await p.click('.fth'); await p.waitForSelector('#vw'); await p.click('#vMarcar'); await p.waitForSelector('#mk #mkSv'); await p.waitForFunction(() => { const i = document.querySelector('#mkImg'); return i && i.getBoundingClientRect().width > 50; }); };

    // ---------- M1 · só aparece com o bloco comum/marcas ----------
    const { ctx, p: m } = await novoCel({ tipo: 'melhoria' });
    await m.click('.fth'); await m.waitForSelector('#vw');
    assert.equal(await m.locator('#vMarcar').count(), 1, 'botão Marcar no visualizador');
    assert.equal(await m.locator('.fth svg').count(), 0, 'M9 foto sem marcas: miniatura sem desenho');
    ok('M1 botão ✏️ Marcar no visualizador da foto; M9 foto sem marcas fica como antes (miniatura sem desenho)');

    // ---------- M2/M3 · desenho, numeração, cor padrão pelo tipo ----------
    await m.click('#vMarcar'); await m.waitForSelector('#mk #mkSv');
    assert.equal(await m.evaluate(() => getComputedStyle(document.querySelector('#mkSv')).touchAction), 'none', 'o dedo desenha, não rola a tela');
    assert.equal(await m.locator('[data-mkcor].on').getAttribute('data-mkcor'), 'melhoria', 'M3 cor padrão = tipo do atendimento (Melhoria)');
    assert.deepEqual(await m.evaluate(() => [...document.querySelectorAll('[data-mkcor]')].map(b => b.dataset.mkcor)), ['emergencia', 'corretiva', 'preventiva', 'melhoria', 'info-preto', 'info-branco']);
    assert.deepEqual(await m.evaluate(() => [...document.querySelectorAll('[data-mkferr]')].map(b => b.dataset.mkferr)), ['seta', 'circulo', 'retangulo', 'numero']);
    await m.waitForFunction(() => { const i = document.querySelector('#mkImg'); return i && i.getBoundingClientRect().width > 50; });
    await arrasta(m, 20, 20, 50, 40);
    await m.click('[data-mkferr="retangulo"]'); await m.click('[data-mkcor="corretiva"]'); await arrasta(m, 55, 55, 85, 85);
    let e = await m.evaluate(() => ({ marcas: MK.marcas.map(x => [x.t, x.tp, x.c, x.x1 >= 0 && x.x1 <= 100 && x.y2 >= 0 && x.y2 <= 100]), nums: [...document.querySelectorAll('#mkSv .fm-nbg text')].map(t => +t.textContent) }));
    assert.deepEqual(e.marcas, [['seta', 'melhoria', '#2f9e6e', true], ['retangulo', 'corretiva', '#d9822b', true]], 'ferramenta e cor de cada marca ' + JSON.stringify(e));
    assert.deepEqual(e.nums, [1, 2]);
    ok('M2 seta e retângulo desenhados com o dedo, numerados 1 e 2, em % da foto; M3 cor padrão = tipo Melhoria (#2f9e6e), troca de cor vale para a próxima marca');

    // ---------- M4 · texto, desfazer, apagar, descartar ----------
    await m.click('[data-mkferr="numero"]'); const bi = await m.evaluate(() => { const b = document.querySelector('#mkImg').getBoundingClientRect(); return { x: b.x + b.width * .8, y: b.y + b.height * .2 }; });
    await m.mouse.click(bi.x, bi.y); await m.waitForSelector('#mkTxt:visible'); await m.fill('#mkTxt', 'Trocar o selo ' + 'x'.repeat(90));
    e = await m.evaluate(() => ({ n: MK.marcas.length, txt: MK.marcas[2].txt, t: MK.marcas[2].t, sel: MK.sel === MK.marcas[2].id }));
    assert.equal(e.n, 3); assert.equal(e.t, 'numero'); assert.equal(e.txt.length, 80, 'texto da marca limitado a 80'); assert.ok(e.sel);
    await m.click('#mkDesf'); assert.equal(await m.evaluate(() => MK.marcas.length), 2, 'desfazer tira a última');
    await m.click('[data-mkferr="seta"]'); await m.locator('#mkSv [data-mk]').first().click({ force: true }); assert.equal(await m.evaluate(() => MK.sel), await m.evaluate(() => MK.marcas[0].id), 'toque na marca seleciona');
    await m.click('[data-mkcor="preventiva"]'); assert.deepEqual(await m.evaluate(() => [MK.marcas[0].tp, MK.marcas[0].c, MK.marcas[1].tp]), ['preventiva', '#2f6fd6', 'corretiva'], 'cor escolhida com a marca tocada recolore só ela');
    await m.click('#mkApagar'); assert.deepEqual(await m.evaluate(() => MK.marcas.map(x => x.t)), ['retangulo'], 'apagar tira a selecionada'); assert.equal(await m.locator('#mkTxt:visible').count(), 0);
    ok('M4 texto curto (80), desfazer, selecionar por toque e apagar');

    // ---------- M5 · Concluir grava; miniatura mostra as marcas; envio fica pendente ----------
    await m.click('[data-mkferr="seta"]'); await m.click('[data-mkcor="emergencia"]'); await arrasta(m, 10, 70, 30, 90);
    await m.evaluate(() => { AT[0].enviado = true; });   // simula um atendimento já enviado
    await m.click('#mkOk'); await m.waitForSelector('#mk', { state: 'detached' });
    const g = await m.evaluate(() => { const f = AT[0].fotos[0], w = f.w, h = f.h; return { marcas: f.marcas.map(x => [x.t, x.tp, x.c]), sv: document.querySelectorAll('.fth svg').length, nb: document.querySelectorAll('.fth svg .fm-nbg').length, env: AT[0].enviado, wh: [w, h], salvo: JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k => /atend/i.test(k)) || '[]') || '[]').length >= 0 }; });
    assert.deepEqual(g.marcas, [['retangulo', 'corretiva', '#d9822b'], ['seta', 'emergencia', '#c93c3c']]);
    assert.equal(g.sv, 1, 'miniatura com o desenho'); assert.equal(g.nb, 2, 'duas marcas na miniatura'); assert.equal(g.env, false, 'mudou o conteúdo: volta a "não enviado"');
    assert.ok(await m.locator('#vw').count() === 1, 'volta ao visualizador'); assert.equal(await m.locator('#vw #vOv .fm-nbg').count(), 2, 'visualizador mostra as marcas por cima da foto');
    ok('M5 Concluir grava f.marcas, a miniatura e o visualizador mostram as marcas e o atendimento volta a "não enviado"');

    // ---------- M10/M11 · pacote leva as marcas (vetores em %, sem imagem); foto sem marcas fica {etq,leg} ----------
    const pk = await m.evaluate(() => { const a = AT[0], k = pacote(a); return { f: JSON.parse(JSON.stringify(k.fotos)), marcas: a.fotos[0].marcas.map(x => x.id) }; });
    assert.equal(pk.f.length, 1); assert.deepEqual(Object.keys(pk.f[0]).sort(), ['etq', 'leg', 'marcas']);
    assert.deepEqual(pk.f[0].marcas.map(x => x.id), pk.marcas);
    assert.deepEqual(Object.keys(pk.f[0].marcas[0]).sort(), ['c', 'id', 't', 'tp', 'txt', 'x1', 'x2', 'y1', 'y2'], 'só os campos do vetor');
    assert.deepEqual(pk.f[0].marcas.map(x => [x.t, x.tp, x.c]), [['retangulo', 'corretiva', '#d9822b'], ['seta', 'emergencia', '#c93c3c']]);
    assert.ok(!JSON.stringify(pk.f).includes('data:image'), 'o pacote não carrega a imagem');
    ok('M10 pacote da Manutenção leva as marcas das fotos (vetores, sem imagem)');
    const sem = await m.evaluate(async () => { const a = AT[0]; a.fotos.push({ id: 'semmarca', etq: 'Sem marca', leg: 'x', w: 4, h: 3 }); return JSON.parse(JSON.stringify(pacote(a).fotos[1])); });
    assert.deepEqual(sem, { etq: 'Sem marca', leg: 'x' }, 'foto sem marcas continua exatamente {etq,leg}');
    await m.evaluate(() => { AT[0].fotos.pop(); });
    ok('M11 foto sem marcas: pacote idêntico ao de antes');

    // descartar não grava
    await m.click('#vMarcar'); await m.waitForSelector('#mkSv'); await m.waitForFunction(() => document.querySelector('#mkImg').getBoundingClientRect().width > 50); await arrasta(m, 5, 5, 20, 20);
    assert.equal(await m.evaluate(() => MK.marcas.length), 3); await m.click('#mkCancel'); await m.waitForSelector('#mk', { state: 'detached' });
    assert.equal(await m.evaluate(() => AT[0].fotos[0].marcas.length), 2, 'descartar não grava');
    ok('M4 ✕ descarta o que foi feito na sessão');

    // ---------- M6 · pointercancel no meio do arrasto ----------
    await m.click('#vMarcar'); await m.waitForSelector('#mkSv'); await m.waitForFunction(() => document.querySelector('#mkImg').getBoundingClientRect().width > 50);
    const antes = await m.evaluate(() => MK.marcas.length);
    await m.evaluate(() => { const sv = document.querySelector('#mkSv'), b = document.querySelector('#mkImg').getBoundingClientRect(), o = (t, x, y) => sv.dispatchEvent(new PointerEvent(t, { pointerId: 7, pointerType: 'touch', isPrimary: true, bubbles: true, cancelable: true, clientX: x, clientY: y }));
      o('pointerdown', b.x + b.width * .3, b.y + b.height * .3); o('pointermove', b.x + b.width * .5, b.y + b.height * .5); o('pointercancel', b.x + b.width * .5, b.y + b.height * .5); });
    assert.equal(await m.evaluate(() => MK.marcas.length), antes, 'pointercancel (rolagem/pinça) não deixa marca pela metade');
    ok('M6 pointercancel no meio do arrasto: nenhuma marca fica');
    await m.click('#mkCancel'); await m.waitForSelector('#mk', { state: 'detached' });

    // ---------- M7 · trocar a foto limpa as marcas ----------
    await m.setInputFiles('#vArq', { name: 'nova.png', mimeType: 'image/png', buffer: Buffer.from(await m.evaluate(async () => { const f = await __mk(640, 480, '#321'); return btoa(String.fromCharCode(...new Uint8Array(await f.arrayBuffer()))); }), 'base64') });
    await m.waitForFunction(() => !AT[0].fotos[0].marcas);
    assert.ok((await m.evaluate(() => [...document.querySelectorAll('.toast')].map(t => t.textContent))).some(t => /Marcações removidas/.test(t)), 'aviso ao trocar');
    ok('M7 trocar a foto zera as marcas (apontavam para a imagem antiga) e avisa');
    await ctx.close();

    // ---------- M3b · sem tipo abre em informativa preta; M8 · sem o bloco não há botão nem erro ----------
    const n1 = await novoCel({ tipo: '' }); await abre(n1.p);
    assert.equal(await n1.p.locator('[data-mkcor].on').getAttribute('data-mkcor'), 'info-preto', 'sem tipo: informativa preta');
    await n1.ctx.close();
    const n2 = await novoCel({ marcas: false, tipo: 'melhoria' }); await n2.p.click('.fth'); await n2.p.waitForSelector('#vw');
    assert.equal(await n2.p.locator('#vMarcar').count(), 0, 'sem window.VAC_MARCAS não há botão'); await n2.ctx.close();
    ok('M3 sem tipo = informativa preta; M8 sem o bloco comum/marcas não há botão Marcar e nada dá erro');

    // ---------- M12–M15 · PDF e impressão levam a foto composta com as marcas ----------
    const marca1 = { id: 'm1', t: 'seta', tp: 'melhoria', c: '#2f9e6e', x1: 10, y1: 10, x2: 60, y2: 60, txt: '' };
    const espia = `window.__n=0;{const o=VAC_MARCAS.compor;VAC_MARCAS.compor=async(b,f)=>{__n++;return o(b,f)}}`;
    const t6 = await novoCel({ jspdf: true, tipo: 'melhoria' }), p6 = t6.p;
    await p6.evaluate(espia);
    const tam0 = await p6.evaluate(async () => (await gerarPdf(AT[0])).size);
    assert.equal(await p6.evaluate(() => __n), 0, 'M13 foto sem marcas: compor não é chamado');
    await p6.evaluate(() => { AT[0].fotos[0].marcas = []; });
    assert.equal(await p6.evaluate(async () => (await gerarPdf(AT[0])).size), tam0, 'M13 marcas vazias: PDF igual ao de antes');
    assert.equal(await p6.evaluate(() => __n), 0);
    await p6.evaluate(m => { AT[0].fotos[0].marcas = [m]; }, marca1);
    const r12 = await p6.evaluate(async () => { const b = await gerarPdf(AT[0]); return { tipo: b && b.type, tam: b && b.size, n: __n }; });
    assert.equal(r12.tipo, 'application/pdf'); assert.equal(r12.n, 1, 'M12 compor chamado uma vez'); assert.notEqual(r12.tam, tam0, 'a foto composta muda o PDF');
    ok('M12 PDF leva a foto composta; M13 sem marcas nada muda (compor não é chamado, PDF igual)');
    const r15 = await p6.evaluate(async () => { window.print = () => {}; const antes = __n; await imprimirLista([AT[0]]); const img = document.querySelector('#print img'); return { n: __n - antes, src: img && img.src.slice(0, 22), len: img && img.src.length }; });
    assert.equal(r15.n, 1, 'M15 impressão compõe a foto marcada'); assert.equal(r15.src, 'data:image/jpeg;base64'.slice(0, 22));
    await p6.evaluate(() => { delete AT[0].fotos[0].marcas; });
    const r15b = await p6.evaluate(async () => { const antes = __n; await imprimirLista([AT[0]]); return { n: __n - antes, len: document.querySelector('#print img').src.length }; });
    assert.equal(r15b.n, 0, 'M15 sem marcas a impressão não compõe'); assert.notEqual(r15b.len, r15.len, 'a imagem composta é outra');
    ok('M15 impressão usa a imagem composta quando há marcas');
    await t6.ctx.close();
    const t7 = await novoCel({ jspdf: true, marcas: false, tipo: 'melhoria' }), p7 = t7.p;
    await p7.evaluate(m => { AT[0].fotos[0].marcas = [m]; }, marca1);
    const r14 = await p7.evaluate(async () => { const b = await gerarPdf(AT[0]); window.print = () => {}; await imprimirLista([AT[0]]); return { tipo: b && b.type, img: !!document.querySelector('#print img') }; });
    assert.equal(r14.tipo, 'application/pdf'); assert.ok(r14.img, 'M14 sem VAC_MARCAS: PDF e impressão saem com a foto original, sem erro');
    ok('M14 sem o bloco comum/marcas o PDF e a impressão saem como antes');
    await t7.ctx.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo: ' + externos.join(' | '));
    ok('sem erro de JavaScript e sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
