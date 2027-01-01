// MAPA-PULA (01/01/2027) · clicar num ponto da planta não joga a tela para o topo, e a ficha do ponto fica à vista. Clique e toque em 360, 768,
// 1366, 1440 e 1920 px, teclado, zoom e volta. Quem rola é a página da casca. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\n+/g, ' ').slice(0, 300)); } };
abrir('linha', 'Módulo Linha 360°', async (f, p, erros) => {
  await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store.saving); await p.waitForTimeout(1200);
  await p.emulateMedia({ reducedMotion: 'reduce' });
  /* ponto 3 sem filhos; EQ do ponto 1 é pai do EQ do ponto 2 (clicar no 1 aproxima) */
  await f.evaluate(() => { const c = JSON.parse(JSON.stringify(vacCad())), e = (codigo, pai) => ({ codigo, nome: 'Fictício ' + codigo, tipo: 'equipamento', ativo: true, pai }); c.equipamentos = [e('EQ-A'), e('EQ-B', 'EQ-A'), e('EQ-C')]; window.vacCad = () => c;
    for (const q of pontos()) q.equipamentos = []; window.__sel = '3'; });
  const cdp = await p.context().newCDPSession(p);
  /* medidas na janela da casca: topo e base do elemento, a parte útil (abaixo das barras fixas) e a rolagem */
  const mede = s => p.evaluate(s => { const q = [...document.querySelectorAll('iframe')].find(x => /Linha 360/.test(x.title)), y = q.getBoundingClientRect().top, e = q.contentDocument.querySelector(s), r = e && e.getBoundingClientRect();
    const t = Math.max(0, ...[...document.querySelectorAll('.topbar,.module-toolbar')].map(x => { const b = x.getBoundingClientRect(); return ['sticky', 'fixed'].includes(getComputedStyle(x).position) && b.top <= 60 && b.height ? b.bottom : 0; }));
    return { sy: Math.round(scrollY), a: r && Math.round(r.top + y), b: r && Math.round(r.bottom + y), t: Math.round(t), h: innerHeight, n: !!e && e.getBoundingClientRect().width > 0 }; }, s);
  const poe = async (s, alvo) => { const m = await mede(s); await p.evaluate(d => scrollBy(0, d), m.a - alvo(m)); await p.waitForTimeout(80); };
  let id = '3', pino = '#cv [data-pin="3"]';
  const comeca = async (cam = 'min') => { await f.evaluate(c => { App.camada = c; App.cart = null; App.zoom = 1; App.sel = '1'; App.zona = null; App.eqPainel = false; App.tab = 'mapa'; render(); }, cam); await p.waitForTimeout(150); await poe(pino, m => m.t + (m.h - m.t) * .6); };
  /* ponto cujo centro não fica embaixo de outro nesta largura (a planta pequena encavala pontos vizinhos) */
  const livre = async () => { id = await f.evaluate(() => { const b = [...document.querySelectorAll('#cv [data-pin]')].filter(b => b.dataset.pin !== '1').find(b => { const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e && e.closest('[data-pin]') === b; }); return b && b.dataset.pin; }); assert.ok(id, 'há ponto livre'); pino = `#cv [data-pin="${id}"]`; };
  const aperta = async (s, modo) => { const b = await f.locator(s).boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    if (modo === 'toque') { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else if (modo === 'teclado') { await f.evaluate(s => document.querySelector(s).focus({ preventScroll: true }), s); await p.keyboard.press('Enter'); } else await p.mouse.click(x, y);
    await p.waitForTimeout(350); };
  const fichaAVista = (m, n) => assert.ok(m.n && m.a >= m.t - 2 && Math.min(m.b, m.h) - m.a >= 150, n + ': ficha fora da vista ' + JSON.stringify(m));
  for (const [w, h] of [[360, 740], [768, 1024], [1366, 768], [1440, 900], [1920, 1080]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(600); const estreita = w < 1900; await comeca(); await livre();
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    for (const modo of ['clique', 'toque', 'teclado']) await caso(`${w} px, ${modo} no ponto: a ficha dele fica à vista e a tela não vai para o topo`, async () => {
      await comeca(); const a = await mede(pino), m0 = await mede('#ficha'); await aperta(pino, modo); const d = await mede('#ficha');
      assert.equal(await f.evaluate(() => App.sel), id); assert.ok((await f.locator('#ficha .eb').innerText()).toUpperCase().startsWith('PONTO ' + id + ' ')); fichaAVista(d, w + ' ' + modo);
      if (!estreita && m0.a >= m0.t && m0.a + 200 <= m0.h) assert.ok(Math.abs(d.sy - a.sy) <= 2, `a tela andou sem precisar: ${a.sy} → ${d.sy}`);
      if (estreita) { assert.ok(d.sy >= a.sy - 2, `subiu: ${a.sy} → ${d.sy}`); assert.ok(d.a > d.t + 40, 'a planta continua à vista acima da ficha'); } });
    if (estreita) await caso(`${w} px: Voltar ao mapa traz o ponto de volta, com o foco nele, e o botão tem 44 px`, async () => {
      await comeca(); await aperta(pino, 'toque'); const b = await f.locator('[data-volta]').boundingBox(); assert.ok(b.height >= 44, 'altura ' + b.height);
      await aperta('[data-volta]', 'toque'); const m = await mede(pino); assert.ok(m.a >= m.t && m.b <= m.h, JSON.stringify(m)); assert.equal(await f.evaluate(() => document.activeElement.dataset.pin), id); });
    else await caso(`${w} px: a ficha fica ao lado da planta, sem o botão de voltar`, async () => { await comeca(); const a = await mede('.l3-map'), b = await mede('#ficha'); assert.ok(Math.abs(a.a - b.a) < 3, JSON.stringify([a, b])); assert.equal(await f.locator('[data-volta]').isVisible(), false); });
    await caso(`${w} px: o zoom, a camada e a área não movem a tela`, async () => { await comeca(); await poe('#zMais', m => m.t + 60); const y = (await mede('#zMais')).sy;
      for (const s of ['#zMais', '#zMais', '#zMenos', '[data-cam="oc"]', '#cZonas']) { await aperta(s, 'clique'); const d = await mede(s); assert.ok(Math.abs(d.sy - y) <= 2, `${s}: ${y} → ${d.sy}`); } await f.evaluate(() => { App.zonas = false; }); });
    await caso(`${w} px: com a planta aproximada, clicar no ponto mostra a ficha; Voltar e Afastar funcionam`, async () => { await comeca(); await f.evaluate(i => { App.sel = i; const q = P(i); focar(q.x, q.y, 2); }, id); await p.waitForTimeout(150); await poe(pino, m => m.t + (m.h - m.t) * .5);
      await aperta(pino, 'clique'); fichaAVista(await mede('#ficha'), 'zoom'); assert.equal(await f.evaluate(() => App.zoom), 2); if (estreita) { await aperta('[data-volta]', 'clique'); const m = await mede(pino); assert.ok(m.a >= m.t && m.b <= m.h, JSON.stringify(m)); } });
    if (estreita) await caso(`${w} px: zoom 4 e planta rolada para longe: Voltar ao mapa traz o ponto para dentro da planta`, async () => { await comeca(); await f.evaluate(i => { App.sel = i; const q = P(i); focar(q.x, q.y, 4); const v = document.querySelector('.l3-vp'), z = P(i); v.scrollLeft = z.x > 50 ? 0 : v.scrollWidth; v.scrollTop = z.y > 50 ? 0 : v.scrollHeight; }, id); await p.waitForTimeout(150); await poe('[data-volta]', m => m.h * .6); await aperta('[data-volta]', 'toque');
      const m = await mede(pino), d = await f.evaluate(i => { const a = document.querySelector('.l3-vp').getBoundingClientRect(), b = document.querySelector(`#cv [data-pin="${i}"]`).getBoundingClientRect(); return b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1; }, id); assert.ok(d, 'ponto fora da planta'); assert.ok(m.a >= m.t && m.b <= m.h, JSON.stringify(m)); });
    await caso(`${w} px: clicar na barra do ponto, no fim da página, mostra a ficha`, async () => { const k = await f.evaluate(() => { App.sel = '1'; render(); const b = [...document.querySelectorAll('#gPonto .bar')].pop(); if (!b) return null; b.id = 'barT'; return b.dataset.bar; }); assert.ok(k, 'há barra no gráfico'); await poe('#barT', m => m.h * .6); await aperta('#barT', 'clique'); assert.equal(await f.evaluate(() => App.sel), k); fichaAVista(await mede('#ficha'), 'barra'); });
  }
  await caso('ponto com filhos: o 1º clique aproxima e o ponto fica à vista; o 2º mostra a ficha', async () => { await p.setViewportSize({ width: 768, height: 1024 }); await p.waitForTimeout(500); id = '3'; pino = '#cv [data-pin="3"]';
    await f.evaluate(() => { window.eqDoPonto0 = eqDoPonto; eqDoPonto = q => q.id === '3' ? { lista: ['EQ-A'], sugerido: false } : q.id === '4' ? { lista: ['EQ-B'], sugerido: false } : { lista: [], sugerido: false }; });
    await comeca(); await aperta(pino, 'toque'); const z = await f.evaluate(() => App.zoom), m = await mede(pino); assert.ok(z > 1, 'aproximou: ' + z); assert.ok(m.a >= m.t && m.b <= m.h, 'ponto à vista ' + JSON.stringify(m)); await aperta(pino, 'toque'); assert.equal(await f.evaluate(() => App.zoom), z); fichaAVista(await mede('#ficha'), '2º clique'); });
  await caso('trocar de aba continua abrindo no começo', async () => { await p.setViewportSize({ width: 1440, height: 900 }); await p.waitForTimeout(400); await comeca(); await p.evaluate(() => scrollTo(0, 900)); await f.evaluate(() => ir('pessoas')); await p.waitForTimeout(300); assert.ok((await mede('#main')).sy < 300); });
  await caso('sem erro de JavaScript', async () => assert.deepEqual(erros, []));
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok linha-mapa-pula');
}).catch(e => { console.error(e); process.exit(1); });
