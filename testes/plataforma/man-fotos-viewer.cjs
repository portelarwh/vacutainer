// Manutenção (plataforma 3.2.96) · foto ampliada no iPhone: a imagem cobria os botões Antes/Peça/Depois/Outro (e a Legenda, Marcar, Trocar,
// Remover). No Safari do iPhone o max-height em % da <img> não resolve dentro do espaço flexível e a foto saía do quadro; como o quadro
// é posicionado, ela pintava por cima do painel. Ao reduzir o zoom com os dedos os botões apareciam e voltavam a ser cobertos.
// Este teste serve o próprio CELULAR/manutencao.html. Dados fictícios. Prova, num celular estreito (390×844) e depois com a imagem
// forçada ao tamanho natural (o que o Safari fazia):
//  V1. a foto fica inteira dentro do quadro e acima do painel; todos os botões do painel recebem o toque (elementFromPoint);
//  V2. com a imagem no tamanho natural a foto é cortada no quadro e o painel continua livre;
//  V3. o editor Marcar também não deixa o desenho sair do quadro nem cobrir o painel.
const { chromium } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), app = H.text('celular/manutencao'), MARCAS = H.text('comum/marcas');
const ok = m => console.log('ok ' + m);
const MK = `window.__mk=(w,h,cor)=>new Promise(r=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=cor;g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w/4,h/4,w/2,h/2);c.toBlob(b=>r(new File([b],'f.jpg',{type:'image/jpeg'})),'image/jpeg',0.92)})`;
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.install({ time: new Date('2026-12-16T14:10:00-03:00') });
    await ctx.addInitScript(MK); await ctx.addInitScript('(0,eval)(' + JSON.stringify(MARCAS) + ')');   /* o Linha entrega as marcas ao módulo */
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.click('#novo'); await p.waitForSelector('#eq');
    await p.evaluate(async () => { const a = AT[0], f = await Promise.all([__mk(4032, 3024, '#a33'), __mk(3024, 4032, '#33a')]); await anexarFotos(a, f); render(); });
    await p.waitForFunction(() => document.querySelectorAll('#fotos .fth').length === 2);

    // quem aparece no ponto central de cada controle do painel
    const livres = sel => p.evaluate(sel => [...document.querySelectorAll(sel)].map(b => { const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { id: b.id || b.dataset.etq || b.className, ok: !!t && (t === b || b.contains(t)), w: r.width, h: r.height }; }), sel);
    const geom = () => p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), i = q('#vImg'), w = q('.vwi'), pn = q('.vwp'); return { i: [i.left, i.top, i.right, i.bottom].map(Math.round), w: [w.left, w.top, w.right, w.bottom].map(Math.round), pTop: Math.round(pn.top), ov: getComputedStyle(document.querySelector('.vwi')).overflow }; });

    for (const [idx, forma] of [[0, 'paisagem'], [1, 'retrato']]) {
      await p.click('#fotos .fth[data-i="' + idx + '"]'); await p.waitForSelector('#vw #vImg');
      await p.waitForFunction(() => { const im = document.querySelector('#vImg'); return im && im.complete && im.naturalWidth > 0; });
      // V1 · foto de verdade (paisagem e retrato): inteira no quadro, acima do painel, botões livres
      let g = await geom();
      assert.ok(g.i[0] >= g.w[0] - 1 && g.i[2] <= g.w[2] + 1 && g.i[1] >= g.w[1] - 1 && g.i[3] <= g.w[3] + 1, 'foto ' + forma + ' dentro do quadro: ' + JSON.stringify(g));
      assert.ok(g.i[3] <= g.pTop + 1, 'foto ' + forma + ' acaba antes do painel: ' + JSON.stringify(g));
      let L = await livres('.vwp .chip, .vwp .btn, .vwp .in, #vFecha');
      assert.ok(L.length >= 8 && L.every(x => x.ok && x.w > 0), 'botões do painel recebem o toque (' + forma + '): ' + JSON.stringify(L.filter(x => !x.ok)));
      ok('V1 foto ' + forma + ': dentro do quadro, acima do painel, todos os botões livres');

      // V2 · o Safari deixava a imagem no tamanho natural: o quadro corta e o painel segue livre
      await p.evaluate(() => { const im = document.querySelector('#vImg'); im.style.setProperty('max-width', 'none', 'important'); im.style.setProperty('max-height', 'none', 'important'); im.style.setProperty('width', im.naturalWidth + 'px', 'important'); im.style.setProperty('height', im.naturalHeight + 'px', 'important'); });
      g = await geom(); assert.equal(g.ov, 'hidden', 'o quadro da foto corta o que passa');
      L = await livres('.vwp .chip, .vwp .btn, .vwp .in, #vFecha');
      assert.ok(L.every(x => x.ok), 'com a imagem em tamanho natural os botões continuam livres (' + forma + '): ' + JSON.stringify(L.filter(x => !x.ok)));
      ok('V2 imagem forçada ao tamanho natural (' + forma + '): cortada no quadro, botões livres');

      // a etiqueta escolhida pelo toque vale
      await p.tap('#vw .chip[data-etq="Peça"]'); await p.waitForSelector('#vw .chip.on[data-etq="Peça"]');
      assert.equal(await p.evaluate(i => AT[0].fotos[i].etq, idx), 'Peça'); ok('toque em Peça etiqueta a foto ' + forma);
      await p.tap('#vFecha');
    }

    // V3 · editor Marcar
    await p.click('#fotos .fth[data-i="0"]'); await p.waitForSelector('#vw #vMarcar'); await p.click('#vMarcar'); await p.waitForSelector('#mk .mki svg');
    const mk = await p.evaluate(() => { const q = s => document.querySelector(s).getBoundingClientRect(), s = q('#mk .mki svg'), w = q('#mk .mki'), pn = q('#mk .mkp'); return { s: [s.left, s.top, s.right, s.bottom].map(Math.round), w: [w.left, w.top, w.right, w.bottom].map(Math.round), pTop: Math.round(pn.top), ov: getComputedStyle(document.querySelector('#mk .mki')).overflow }; });
    assert.ok(mk.s[3] <= mk.pTop + 1 && mk.s[1] >= mk.w[1] - 1, 'desenho do editor dentro do quadro e acima do painel: ' + JSON.stringify(mk));
    assert.equal(mk.ov, 'hidden', 'quadro do editor corta o que passa');
    const Lm = await livres('#mk .mkp button, #mk .mkt button');
    const Lv = Lm.filter(x => x.w > 0 && x.h > 0);   /* botões escondidos (ex.: Apagar sem seleção) ficam de fora */
    assert.ok(Lv.length >= 6 && Lv.every(x => x.ok), 'botões do editor livres: ' + JSON.stringify(Lv.filter(x => !x.ok)));
    ok('V3 editor Marcar: desenho dentro do quadro, botões livres');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
