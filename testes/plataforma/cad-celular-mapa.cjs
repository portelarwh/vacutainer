// Árvore de equipamentos · Entrega 5a · Task 5 (23/12/2026): Cadastro no celular, o mapa por nível com contornos (bloco celular/cadastro).
// Serve o módulo avulso com o mapa já limpo em linha.mapa e a planta (window.VAC_LINHA_PLANTA, como o lançador entrega), tudo fictício. Prova:
//  K1 "Ver no mapa" do EQ03 (nível 3) abre com zoom ≥ 3 e o pino marcado; em zoom 1 os pinos de nível 2 e 3 somem e o marcado fica;
//  K2 filho sem pino: marca o pino do pai, com a faixa "EQ05 está dentro de EQ01";
//  K3 tocar no contorno do EQ01 enquadra (o zoom sobe e o centro fica na caixa); a pinça vai de 1 a 6; arrastar move o mapa e não abre folha;
//  K4 tocar no pino abre a folha com os nomes da árvore; "Ver na árvore" abre #eq=;
//  K5 sem planta: a mensagem diz o motivo (VAC_LINHA_PLANTA_ESTADO) e a árvore continua; sem internet e com a planta guardada, o mapa abre;
//  K6 o Voltar do Android fecha a folha, depois o mapa, depois a ficha; Escape fecha o mapa mesmo depois de tocar no fundo da planta (foco no body);
//  K7 nenhum pedido externo; o módulo não grava nada; 360×640 com a DejaVu sem corte nem rolagem lateral, alvos ≥ 44 px; 313 equipamentos e 40 contornos: o mapa abre em menos de 1 s;
//  K8 dentro do Linha (celular-site --arquivo), com o VAC_LINHA_PLANTA de verdade: sem planta e sem Drive, o motivo; com a planta guardada no aparelho, o mapa abre
//     sem internet, e o Voltar fecha o mapa, a ficha, a lista e volta ao menu;
//  K9 (fix round 1) foco pela regra da Linha 360° (enquadrarPonto + scrollIntoView do pino): filho de nível 3 e de nível 4 sob contornos grandes abrem
//     com o zoom da plataforma e o pino marcado inteiro na tela, no Pixel 7, em 360×640 e em 390×844 (sem rolagem lateral, alvos ≥ 44 px);
//  K10 (devolução 1 do juiz, P3-2) a folha do ponto com 35 equipamentos mostra 30 e "e mais 5";
//  K11 (revisão visual) o contorno (normal e marcado) tem a mesma espessura na tela em zoom 1 e 6; o rótulo não fica embaixo do pino do próprio ponto.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process'), { chromium, devices } = require('playwright');
const H = require('../../scripts/html.cjs').current();
let MOD = H.text('celular/cadastro');
const ok = m => console.log('ok ' + m), DEJAVU = ':root{--f:"DejaVu Sans",sans-serif!important}';
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ02', n: 'Esteira fictícia', p: 'EQ01' }, { c: 'EQ03', n: 'Sensor fictício', p: 'EQ02' },
  { c: 'EQ04', n: 'Motor fictício', p: 'EQ02' }, { c: 'EQ05', n: 'Bomba fictícia', p: 'EQ01' }, { c: 'EQ10', n: 'Área fictícia de inspeção' },
  { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }, { c: 'EQ12', n: 'Painel fictício' }];
const MAPA = { a: 'linha-mapa', v: 1, id: 'mk5', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1, pol: '5,10 45,10 45,60 5,60' },
  { id: '8', n: '2', nome: 'Esteira fictícia', x: 30, y: 40, eqs: ['EQ02'], niv: 2, pol: '25,35 40,35 40,48 25,48' },
  { id: '7', n: '3', nome: 'Inspeção fictícia', x: 35, y: 45, eqs: ['EQ03', 'XX9', 'LINHA'], niv: 3 },
  { id: '5', n: '4', nome: 'Motor fictício', x: 38, y: 38, eqs: ['EQ04'], niv: 3 },
  { id: '6', n: '5', nome: 'Inspeção de saída fictícia', x: 75, y: 50, eqs: ['EQ10'], niv: 1, pol: '60,30 95,30 95,80 60,80' }] };
/* K9: a área EQ01 (pino no canto do contorno grande) e o conjunto EQ03 (nível 3, contorno grande) têm filhos sem pino de nível 3 (EQ06) e 4 (EQ07, EQ08) */
const MAPA9 = { ...MAPA, id: 'mk9', arv: [{ c: 'EQ01', n: 'Área fictícia grande' }, { c: 'EQ02', n: 'Máquina fictícia', p: 'EQ01' }, { c: 'EQ03', n: 'Conjunto fictício', p: 'EQ02' },
  { c: 'EQ04', n: 'Peça fictícia com pino', p: 'EQ03' }, { c: 'EQ06', n: 'Conjunto fictício sem pino', p: 'EQ02' }, { c: 'EQ07', n: 'Peça fictícia sem pino', p: 'EQ06' }, { c: 'EQ08', n: 'Peça fictícia do conjunto', p: 'EQ03' }],
  pontos: [{ id: '1', n: '1', nome: 'Área fictícia', x: 7, y: 14, eqs: ['EQ01'], niv: 1, pol: '5,10 45,10 45,60 5,60' },
    { id: '2', n: '2', nome: 'Conjunto fictício', x: 32, y: 42, eqs: ['EQ03'], niv: 3, pol: '30,40 70,40 70,90 30,90' },
    { id: '3', n: '3', nome: 'Peça fictícia', x: 66, y: 86, eqs: ['EQ04'], niv: 4 }] };
/* 313 equipamentos fictícios em 4 níveis e 40 pontos com contorno */
const GRANDE = (() => { const A = [], pad = n => String(n).padStart(3, '0'); let i = 0; const novo = (n, p) => { const c = 'G' + pad(++i); A.push({ c, n: n + ' fictício ' + i, ...(p ? { p } : {}) }); return c; };
  const areas = [...Array(5)].map(() => novo('Área')), maqs = areas.flatMap(a => [...Array(6)].map(() => novo('Máquina', a))), conj = maqs.flatMap(m => [...Array(4)].map(() => novo('Conjunto', m)));
  for (let k = 0; i < 313; k++) novo('Peça', conj[k % conj.length]);
  const pontos = [...Array(40)].map((_, j) => { const x = 3 + (j % 10) * 9.5, y = 8 + Math.floor(j / 10) * 22; return { id: 'p' + j, n: String(j + 1), nome: 'Ponto fictício ' + (j + 1), x: x + 3, y: y + 5, eqs: [j < 5 ? areas[j] : j < 35 ? maqs[j - 5] : conj[j]], niv: j < 5 ? 1 : j < 35 ? 2 : 3, pol: `${x},${y} ${x + 8},${y} ${x + 8},${y + 18} ${x},${y + 18}` }; });
  return { ...MAPA, arv: A, pontos }; })();
const PLANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"><rect width="1000" height="600" fill="#eef"/><rect x="50" y="60" width="400" height="300" fill="#ccd"/></svg>';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(MOD); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    /* planta: a guardada (VAC_LINHA_PLANTA(false,true)); forçar (true) tenta baixar; estado = o motivo que o Linha guarda. Espião de gravação em window.__grav */
    const celular = async ({ planta = true, estado = null, w, h, hash = '', mapa = MAPA } = {}) => {
      const ctx = await browser.newContext({ ...(w ? { viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : devices['Pixel 7']), serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([m, planta, svg, estado]) => { if (!localStorage.getItem('linha.mapa')) localStorage.setItem('linha.mapa', JSON.stringify(m));
        window.__grav = []; for (const f of ['setItem', 'removeItem', 'clear']) { const o = Storage.prototype[f]; Storage.prototype[f] = function (...a) { window.__grav.push(f + ' ' + (a[0] ?? '')); return o.apply(this, a); }; }
        window.__pl = []; window.VAC_LINHA_PLANTA = async (f, so) => { window.__pl.push([!!f, !!so]); return planta ? svg : null; };
        if (estado) window.VAC_LINHA_PLANTA_ESTADO = () => estado; }, [mapa, planta, PLANTA, estado]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); await p.goto(base + '/' + hash); await p.locator('#cadCab').waitFor({ timeout: 8000 }); return p; };
    const semGravar = async (p, n) => assert.deepEqual(await p.evaluate(() => window.__grav), [], n + ': o módulo não grava nada');
    const mapaPronto = async p => { await p.locator('#cadMapa #cadMapaImg').waitFor(); await p.waitForFunction(() => { const i = document.querySelector('#cadMapaImg'); return i && i.complete && i.naturalWidth > 0; }); };
    const est = p => p.evaluate(() => { const c = document.querySelector('#cadMapaC'); return { k: +c.dataset.k, cx: +c.dataset.cx, cy: +c.dataset.cy }; });
    const vis = (p, sel) => p.locator(sel).evaluateAll(L => L.filter(e => e.getClientRects().length > 0).map(e => e.dataset.pt || e.dataset.pol || e.dataset.rot));
    const pinos = p => vis(p, '#cadMapaC [data-pt]'), contornos = p => vis(p, '#cadMapaC [data-pol]');
    const marcado = p => p.locator('#cadMapaC [data-pt][aria-current="true"]').evaluateAll(L => L.map(e => e.dataset.pt));
    const toca = async (p, px, py) => { const r = await p.locator('#cadMapaC').boundingBox(); await p.mouse.click(r.x + r.width * px / 100, r.y + r.height * py / 100); };
    const afasta = async p => { for (let i = 0; i < 20 && !(await p.locator('#cadMapaMenos').isDisabled()); i++) await p.click('#cadMapaMenos'); };
    const verMapa = async (p, c) => { await p.evaluate(c => { location.hash = '#eq=' + c; }, c); await p.locator(`#cadCod:text-is("${c}")`).waitFor(); await p.click('#cadVerMapa'); await mapaPronto(p); };

    // K1 · Ver no mapa do EQ03 (nível 3)
    { const p = await celular();
      await verMapa(p, 'EQ03');
      assert.equal(await p.evaluate(() => location.hash), '#mapa=EQ03');
      const d = p.locator('#cadMapa'); assert.equal(await d.getAttribute('role'), 'dialog'); assert.equal(await d.getAttribute('aria-modal'), 'true');
      assert.ok((await p.evaluate(() => window.__pl)).every(c => !c[0] && c[1]), 'abrir o mapa usa só a planta guardada');
      let s = await est(p); assert.equal(s.k, 5, 'regra da Linha 360° (enquadrarPonto): nível do ponto 3 + 1 = 500 %');
      assert.deepEqual(await marcado(p), ['7'], 'o pino do EQ03 fica marcado');
      assert.ok((await pinos(p)).includes('7'));
      assert.ok(Math.abs(s.cx - 35) < 8 && Math.abs(s.cy - 45) < 8, 'centra no pino: ' + JSON.stringify(s));
      assert.match(await p.locator('#cadMapaFaixa').innerText(), /EQ03[\s\S]*Ponto 3/);
      assert.equal(await p.locator('#cadMapaC [data-pt="7"]').innerText(), '3', 'o pino leva o número do ponto');
      assert.ok((await pinos(p)).includes('5'), 'o outro pino de nível 3 aparece');
      await afasta(p); s = await est(p); assert.equal(s.k, 1, 'o botão − vai até 1');
      assert.deepEqual((await pinos(p)).sort(), ['6', '7', '9'], 'em zoom 1 os pinos de nível 2 e 3 somem; o marcado (nível 3) fica');
      assert.deepEqual((await contornos(p)).sort(), ['6', '9'], 'só os contornos de nível 1');
      assert.ok(await p.locator('#cadMapaC [data-rot="9"]').isVisible()); assert.equal(await p.locator('#cadMapaC [data-rot="9"]').innerText(), 'Área fictícia de envase', 'o contorno leva o nome do equipamento');
      await p.click('#cadMapaMais'); await p.click('#cadMapaMais'); s = await est(p); assert.equal(s.k, 1.5); assert.deepEqual((await pinos(p)).sort(), ['6', '7', '8', '9'], 'em 150 % o nível 2 aparece');
      await semGravar(p, 'K1'); await p.context().close();
      ok('K1 Ver no mapa do EQ03: abre em 500 % (nível 3 + 1, como a Linha 360°) com o pino 3 marcado; em zoom 1 os níveis 2 e 3 somem e o marcado fica; 150 % mostra o nível 2'); }

    // K2 · filho sem pino: marca o pai
    { const p = await celular();
      await verMapa(p, 'EQ05');
      assert.deepEqual(await marcado(p), ['9'], 'o pino do pai (EQ01) fica marcado');
      assert.match(await p.locator('#cadMapaFaixa').innerText(), /EQ05 está dentro de EQ01/);
      await afasta(p); assert.deepEqual(await marcado(p), ['9']); assert.ok((await pinos(p)).includes('9'));
      await p.evaluate(() => { location.hash = '#eq=EQ12'; }); await p.locator('#cadCod:text-is("EQ12")').waitFor();
      await p.click('#cadVerMapa'); await mapaPronto(p); assert.deepEqual(await marcado(p), [], 'sem local: nada marcado');
      assert.match(await p.locator('#cadMapaFaixa').innerText(), /EQ12 está sem local no mapa/);
      await p.evaluate(() => { location.hash = '#mapa=ZZZ'; }); await p.locator('#cadMapaFaixa:has-text("ZZZ")').waitFor();
      assert.equal(await p.locator('#cadMapaFaixa').innerText(), 'O código ZZZ não está no mapa enviado.', 'código desconhecido não vira "sem local"');
      await semGravar(p, 'K2'); await p.context().close();
      ok('K2 filho sem pino: marca o pino do pai com a faixa "EQ05 está dentro de EQ01"; sem local, a faixa diz e nada é marcado'); }

    // K3 · contorno enquadra; pinça de 1 a 6; arrastar não abre folha
    { const p = await celular({ hash: '#mapa' }); await mapaPronto(p);
      let s = await est(p); assert.equal(s.k, 1, 'sem foco abre a planta inteira');
      assert.equal(await p.locator('#cadMapaFaixa').isVisible(), false, 'sem foco, sem faixa');
      await toca(p, 10, 55); s = await est(p);
      assert.equal(s.k, 1.67, 'tocar no contorno aproxima como a Linha 360°: max(1, 1,67, minZoom(2))');
      assert.ok(s.cx >= 5 && s.cx <= 45 && s.cy >= 10 && s.cy <= 60, 'o centro fica na caixa do contorno: ' + JSON.stringify(s));
      assert.equal(await p.locator('#cadFolha').count(), 0, 'contorno não abre folha'); assert.equal(await p.evaluate(() => location.hash), '#mapa');
      assert.ok((await pinos(p)).includes('8'), 'o nível seguinte aparece');
      await afasta(p);
      const c = await p.evaluate(() => { const b = document.querySelector('#cadMapaV').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
      const ev = (id, tipo, x, y) => p.evaluate(([id, tipo, x, y]) => document.querySelector('#cadMapaV').dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true })), [id, tipo, x, y]);
      await ev(1, 'pointerdown', c.x - 20, c.y); await ev(2, 'pointerdown', c.x + 20, c.y);
      await ev(1, 'pointermove', c.x - 200, c.y); await ev(2, 'pointermove', c.x + 200, c.y); await ev(1, 'pointerup', c.x - 200, c.y); await ev(2, 'pointerup', c.x + 200, c.y);
      s = await est(p); assert.equal(s.k, 6, 'a pinça para em 6: ' + s.k);
      assert.deepEqual((await pinos(p)).sort(), ['5', '6', '7', '8', '9'], 'em 6 todos os níveis aparecem');
      assert.equal(await p.locator('#cadMapaMais').isDisabled(), true, '+ para no máximo');
      await ev(1, 'pointerdown', c.x - 200, c.y); await ev(2, 'pointerdown', c.x + 200, c.y);
      await ev(1, 'pointermove', c.x - 5, c.y); await ev(2, 'pointermove', c.x + 5, c.y); await ev(1, 'pointerup', c.x - 5, c.y); await ev(2, 'pointerup', c.x + 5, c.y);
      s = await est(p); assert.equal(s.k, 1, 'a pinça para em 1: ' + s.k);
      await p.click('#cadMapaMais'); await p.click('#cadMapaMais'); await p.click('#cadMapaMais'); await p.click('#cadMapaMais');
      const a = await est(p); const pin = await p.locator('#cadMapaC [data-pt="8"]').boundingBox(); assert.ok(pin.x > 0 && pin.x + pin.width < 412, 'pino 8 na tela: ' + JSON.stringify(pin));
      await p.mouse.move(pin.x + pin.width / 2, pin.y + pin.height / 2); await p.mouse.down(); await p.mouse.move(pin.x + 80, pin.y + 40, { steps: 6 }); await p.mouse.up();
      const b = await est(p); assert.ok(Math.abs(b.cx - a.cx) > 1, 'arrastar move o mapa: ' + JSON.stringify([a, b]));
      assert.equal(await p.locator('#cadFolha').count(), 0, 'arrastar (mesmo começando no pino) não abre folha'); assert.equal(await p.evaluate(() => location.hash), '#mapa');
      await semGravar(p, 'K3'); await p.context().close();
      ok('K3 tocar no contorno enquadra a caixa; a pinça vai de 1 a 6 e volta; arrastar move o mapa e não abre folha'); }

    // K4 · pino abre a folha; Ver na árvore
    { const p = await celular();
      await verMapa(p, 'EQ03');
      await p.click('#cadMapaC [data-pt="7"]'); await p.locator('#cadFolha').waitFor();
      assert.equal(await p.evaluate(() => location.hash), '#mapa=EQ03&p=7');
      const f = p.locator('#cadFolha'); assert.match(await f.innerText(), /Ponto 3 · Inspeção fictícia/);
      assert.match(await f.locator('[data-cod="EQ03"]').innerText(), /EQ03[\s\S]*Sensor fictício[\s\S]*Ver na árvore/);
      assert.match(await f.locator('[data-cod="XX9"]').innerText(), /XX9[\s\S]*fora do cadastro enviado/);
      assert.equal(await f.locator('[data-cod="LINHA"]').count(), 0, 'a linha não é equipamento');
      await f.locator('a[data-cod="EQ03"]').click(); await p.locator('#cadMapa').waitFor({ state: 'detached' }); await p.locator('#cadFicha').waitFor();
      assert.equal(await p.evaluate(() => location.hash), '#eq=EQ03', 'o mapa fecha e mostra a ficha');
      await p.goBack(); await p.locator('#cadFolha').waitFor(); assert.match(await p.locator('#cadFolha').innerText(), /Ponto 3/, 'o Voltar reabre o mapa com a folha');
      await p.goBack(); await p.locator('#cadFolha').waitFor({ state: 'detached' }); await afasta(p);
      await p.click('#cadMapaC [data-pt="6"]'); await p.locator('#cadFolha a[data-cod="EQ10"]').waitFor();
      assert.match(await p.locator('#cadFolha').innerText(), /Área fictícia de inspeção/);
      await semGravar(p, 'K4'); await p.context().close();
      ok('K4 tocar no pino abre a folha com os nomes da árvore (fora do cadastro marcado, sem LINHA); "Ver na árvore" abre #eq=EQ03'); }

    // K5 · sem planta; sem internet
    { const p = await celular({ planta: false, estado: { s: 'offline', txt: 'sem internet. Abra o Linha com sinal e tente de novo.' } });
      await p.evaluate(() => { location.hash = '#eq=EQ03'; }); await p.locator('#cadFicha').waitFor(); await p.click('#cadVerMapa');
      await p.locator('#cadMapaMsg').waitFor(); assert.match(await p.locator('#cadMapaMsg').innerText(), /Mapa sem a planta: sem internet\. Abra o Linha com sinal/);
      assert.deepEqual(await p.evaluate(() => window.__pl), [[false, true], [true, false], [false, true]], 'tenta a guardada, pede o download e confere de novo');
      assert.equal(await p.locator('#cadMapaImg').count(), 0);
      await p.click('#cadMapaVolta'); await p.locator('#cadMapa').waitFor({ state: 'detached' }); assert.equal(await p.evaluate(() => location.hash), '#eq=EQ03');
      await p.goBack(); await p.locator('#cadQ').waitFor(); await p.fill('#cadQ', 'camera'); assert.deepEqual(await p.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['EQ11'], 'a árvore e a busca continuam');
      await semGravar(p, 'K5 sem planta'); await p.context().close();
      const q = await celular({ planta: false }); await q.evaluate(() => { location.hash = '#mapa'; }); await q.locator('#cadMapaMsg').waitFor();
      assert.match(await q.locator('#cadMapaMsg').innerText(), /Mapa sem a planta: a planta ainda não foi baixada/, 'sem o estado do Linha, o motivo padrão'); await q.context().close();
      const o = await celular(); await o.context().setOffline(true);
      await verMapa(o, 'EQ03'); assert.deepEqual(await marcado(o), ['7'], 'sem internet, com a planta guardada, o mapa abre');
      await o.click('#cadMapaC [data-pt="7"]'); await o.locator('#cadFolha').waitFor();
      await o.goBack(); await o.goBack(); await o.locator('#cadFicha').waitFor(); await o.goBack(); await o.locator('#cadQ').waitFor();
      await o.fill('#cadQ', 'esteira'); assert.deepEqual(await o.locator('#cadRes a.it').evaluateAll(L => L.map(a => a.dataset.cod)), ['EQ02']);
      await semGravar(o, 'K5 sem internet'); await o.context().close();
      ok('K5 sem planta: "Mapa sem a planta: <motivo>" e a árvore e a busca continuam; sem internet com a planta guardada, mapa, folha e busca funcionam'); }

    // K6 · Voltar: folha, mapa, ficha
    { const p = await celular();
      await p.fill('#cadQ', 'eq03'); await p.click('#cadRes a.it'); await p.locator('#cadFicha').waitFor(); await p.click('#cadVerMapa'); await mapaPronto(p);
      await p.click('#cadMapaMais'); const s = await est(p);
      await p.click('#cadMapaC [data-pt="7"]'); await p.locator('#cadFolha').waitFor();
      await p.goBack(); await p.locator('#cadFolha').waitFor({ state: 'detached' }); assert.equal(await p.locator('#cadMapa').count(), 1, 'fecha só a folha');
      assert.deepEqual(await est(p), s, 'o mapa fica no mesmo zoom e lugar');
      await p.goBack(); await p.locator('#cadMapa').waitFor({ state: 'detached' }); assert.equal(await p.locator('#cadCod').innerText(), 'EQ03', 'depois fecha o mapa e mostra a ficha');
      await p.goBack(); await p.locator('#cadQ').waitFor(); assert.equal(await p.inputValue('#cadQ'), 'eq03', 'depois fecha a ficha e a busca continua');
      await p.click('#cadMapaBt'); await mapaPronto(p); await p.click('#cadMapaX'); await p.locator('#cadMapa').waitFor({ state: 'detached' }); assert.equal(await p.evaluate(() => location.hash), '', '✕ é o mesmo que Voltar');
      await p.click('#cadMapaBt'); await mapaPronto(p); await p.click('#cadMapaC [data-pt="9"]'); await p.locator('#cadFolha').waitFor(); await p.click('#cadFolhaX');
      await p.locator('#cadFolha').waitFor({ state: 'detached' }); assert.equal(await p.evaluate(() => location.hash), '#mapa', '✕ da folha volta ao mapa');
      await p.goBack(); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), 'cadMapaBt', 'ao fechar, o foco volta ao botão que abriu o mapa');
      await p.evaluate(() => { location.hash = '#eq=EQ03'; }); await p.locator('#cadFicha').waitFor(); await p.click('#cadVerMapa'); await mapaPronto(p);
      assert.equal(await p.evaluate(() => [...document.body.children].filter(e => e.id !== 'cadMapa' && !e.inert).map(e => e.id || e.tagName)).then(L => L.filter(t => t !== 'SCRIPT')).then(L => L.length), 0, 'atrás do mapa nada recebe o teclado');
      /* N1 (Task 6): tocar no fundo da planta tira o foco do ✕ (vai para o body); o Escape continua fechando o mapa */
      const vb = await p.locator('#cadMapaV').boundingBox(); await p.mouse.click(vb.x + 4, vb.y + vb.height - 4);
      assert.ok(await p.evaluate(() => !document.getElementById('cadMapaX').contains(document.activeElement)), 'o toque no fundo tira o foco do ✕');
      await p.keyboard.press('Escape'); await p.locator('#cadMapa').waitFor({ state: 'detached', timeout: 3000 });
      assert.equal(await p.evaluate(() => location.hash), '#eq=EQ03', 'Escape é o mesmo que Voltar, mesmo depois de tocar na planta');
      assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.id), 'cadVerMapa', 'o foco volta ao Ver no mapa');
      await semGravar(p, 'K6'); await p.context().close();
      ok('K6 o Voltar do Android fecha a folha (o mapa fica no mesmo zoom), depois o mapa, depois a ficha; ✕ e Escape são o mesmo que Voltar; o foco volta ao botão'); }

    // K9 · foco: filho de nível 3 e 4 sob contornos grandes; o pino marcado fica inteiro na tela
    for (const [nome, vp] of [['Pixel 7', {}], ['360×640', { w: 360, h: 640 }], ['390×844', { w: 390, h: 844 }]]) {
      const p = await celular({ mapa: MAPA9, ...vp }); await p.addStyleTag({ content: DEJAVU });
      for (const [c, pt, k, faixa] of [['EQ06', '1', 3, /EQ06 está dentro de EQ01/], ['EQ07', '1', 3, /EQ07 está dentro de EQ01/], ['EQ08', '2', 5, /EQ08 está dentro de EQ03/], ['EQ03', '2', 5, /EQ03 · Conjunto fictício · Ponto 2/]]) {
        await verMapa(p, c); const s = await est(p);
        assert.equal(s.k, k, nome + ' ' + c + ': zoom da Linha 360° ' + JSON.stringify(s)); assert.deepEqual(await marcado(p), [pt], nome + ' ' + c);
        assert.match(await p.locator('#cadMapaFaixa').innerText(), faixa);
        const r = await p.evaluate(pt => { const v = document.querySelector('#cadMapaV').getBoundingClientRect(), e = document.querySelector(`#cadMapaC [data-pt="${pt}"]`).getBoundingClientRect();
          return { v: [v.left, v.top, v.right, v.bottom], e: [e.left, e.top, e.right, e.bottom] }; }, pt);
        assert.ok(r.e[0] >= r.v[0] - 0.5 && r.e[1] >= r.v[1] - 0.5 && r.e[2] <= r.v[2] + 0.5 && r.e[3] <= r.v[3] + 0.5, nome + ' ' + c + ': o pino marcado inteiro na tela ' + JSON.stringify(r));
        if (vp.w === 390) { const m = await p.evaluate(() => ({ lat: document.documentElement.scrollWidth - innerWidth, alvos: [...document.querySelectorAll('button,a,input')].filter(e => e.getClientRects().length).filter(e => { const r = e.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(e => e.id || e.dataset.pt) }));
          assert.deepEqual(m, { lat: 0, alvos: [] }, '390 px: sem rolagem lateral, alvos ≥ 44 px'); }
        await p.goBack(); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      }
      await semGravar(p, 'K9 ' + nome); await p.context().close();
    }
    ok('K9 foco pela regra da Linha 360°: EQ06/EQ07 (dentro da área) em 300 %, EQ08/EQ03 (conjunto de nível 3) em 500 %, pino marcado inteiro na tela no Pixel 7, 360×640 e 390×844');

    // K7 · 360×640, nada gravado, nada de rede
    { const q = await celular({ w: 360, h: 640 }); await q.addStyleTag({ content: DEJAVU }); await q.waitForTimeout(100);
      const mede = n => q.evaluate(n => { const vis = e => e.getClientRects().length > 0, W = innerWidth, H = innerHeight;
        const fora = [...document.querySelectorAll('#cadMapa .cmt *, #cadFolha *, #cadMapaFaixa')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.left < -0.5 || r.right > W + 0.5 || r.bottom > H + 0.5 || r.top < -0.5; }).map(e => e.id || e.className || e.tagName);
        return { n, lat: document.documentElement.scrollWidth - W, fora, alvos: [...document.querySelectorAll('button,a,input')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => (e.dataset.pt || e.dataset.cod || e.id || e.textContent).slice(0, 20) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)) }; }, n);
      const R = [await mede('início com Ver o mapa')];
      await q.evaluate(() => { location.hash = '#eq=EQ03'; }); await q.locator('#cadFicha').waitFor(); await q.click('#cadVerMapa'); await mapaPronto(q); R.push(await mede('mapa com foco'));
      await q.click('#cadMapaC [data-pt="7"]'); await q.locator('#cadFolha').waitFor(); R.push(await mede('folha'));
      const fo = await q.locator('#cadFolha').boundingBox(); assert.ok(fo.y + fo.height <= 640.5, 'a folha cabe na tela: ' + JSON.stringify(fo));
      await q.goBack(); await afasta(q); R.push(await mede('mapa em zoom 1'));
      await q.goBack(); await q.goBack(); await q.locator('#cadQ').waitFor();
      for (const r of R) { assert.ok(r.lat <= 0, r.n + ': rolagem lateral ' + r.lat); assert.deepEqual(r.fora, [], r.n + ': cortado'); assert.deepEqual(r.alvos, [], r.n + ': alvos < 44 px'); }
      await semGravar(q, 'K7'); await q.context().close();
      const g = await celular({ mapa: GRANDE }); await g.evaluate(() => { location.hash = '#eq=G120'; }); await g.locator('#cadFicha').waitFor();
      const t0 = Date.now(); await g.click('#cadVerMapa'); await mapaPronto(g); const tM = Date.now() - t0;
      assert.ok(tM < 1000, 'o mapa abre em menos de 1 s: ' + tM + ' ms'); assert.equal(await g.locator('#cadMapaC [data-pol]').count(), 40);
      assert.equal((await marcado(g)).length, 1, 'o pino do ancestral fica marcado');
      await semGravar(g, 'K7 grande'); await g.context().close();
      ok('K7 360×640 com a DejaVu: início, mapa, folha e zoom 1 sem corte nem rolagem lateral, alvos ≥ 44 px; nada gravado; 313 equipamentos e 40 contornos: mapa em ' + tM + ' ms'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));

    // K10 · devolução 1 do juiz, P3-2: a folha do ponto com 35 equipamentos mostra 30 e "e mais 5"
    { const Q = Array.from({ length: 35 }, (_, i) => 'Q' + String(i + 1).padStart(2, '0'));
      const p = await celular({ mapa: { ...MAPA, id: 'mk10', arv: Q.map(c => ({ c, n: 'Fictício ' + c })), pontos: [{ id: '4', n: '4', nome: 'Ponto cheio fictício', x: 40, y: 40, eqs: Q, niv: 1 }] }, hash: '#mapa=Q35' });
      await mapaPronto(p); assert.match(await p.locator('#cadMapaFaixa').innerText(), /Q35 · Fictício Q35 · Ponto 4/);
      await p.click('#cadMapaC [data-pt="4"]'); await p.locator('#cadFolha').waitFor();
      assert.equal(await p.locator('#cadFolha li').count(), 30); assert.equal((await p.locator('#cadFolha [data-mais]').innerText()).trim(), 'e mais 5');
      await semGravar(p, 'K10'); await p.context().close(); ok('K10 P3-2 folha do ponto com 35 equipamentos: 30 e "e mais 5"; o 35º abre marcado no ponto'); }
    // K11 · revisão visual (capturas a 2x): a espessura do contorno na tela não cresce com o zoom (o normal e o marcado, laranja), e o rótulo do contorno
    //       não fica embaixo do pino do próprio ponto (ponto 30, como o Cap Placer: pino perto da borda de cima)
    { const m11 = { ...MAPA, id: 'mk11', pontos: [...MAPA.pontos, { id: '30', n: '30', nome: 'Tampador fictício', x: 40, y: 72, eqs: ['EQ12'], niv: 1, pol: '20,70 60,70 60,90 20,90' }] };
      const p = await celular({ mapa: m11, hash: '#mapa=EQ01' }); await mapaPronto(p);
      const traco = () => p.evaluate(() => { const k = +document.querySelector('#cadMapaC').dataset.k, w = s => parseFloat(getComputedStyle(document.querySelector(s)).strokeWidth) * k;
        return { k, normal: w('#cadMapaC polygon[data-pol="6"]'), on: w('#cadMapaC polygon.on') }; });
      const sobre = () => p.evaluate(() => { const r = e => e.getBoundingClientRect(), L = r(document.querySelector('[data-rot="30"]')), P = r(document.querySelector('[data-pt="30"] span'));
        return !(L.right <= P.left || P.right <= L.left || L.bottom <= P.top || P.bottom <= L.top); });
      const t1 = await traco(); assert.equal(await sobre(), false, 'zoom ' + t1.k + ': rótulo e pino do ponto 30 não se cobrem');
      while (await p.locator('#cadMapaMais').isEnabled()) await p.click('#cadMapaMais');
      const t6 = await traco(); assert.equal(t6.k, 6, 'zoom máximo');
      assert.ok(Math.abs(t6.normal - t1.normal) <= 1, `contorno: ${t1.normal.toFixed(2)} px em ${t1.k} e ${t6.normal.toFixed(2)} px em 6`);
      assert.ok(Math.abs(t6.on - t1.on) <= 1, `contorno marcado: ${t1.on.toFixed(2)} px em ${t1.k} e ${t6.on.toFixed(2)} px em 6`);
      assert.equal(await sobre(), false, 'zoom 6: rótulo e pino do ponto 30 não se cobrem');
      await semGravar(p, 'K11'); await p.context().close();
      ok(`K11 contorno com a mesma espessura na tela em ${t1.k} e 6 (${t1.normal.toFixed(2)} e ${t6.normal.toFixed(2)} px; marcado ${t1.on.toFixed(2)} e ${t6.on.toFixed(2)} px); rótulo fora do pino do ponto`); }
    // K8 · dentro do Linha, com o VAC_LINHA_PLANTA do lançador
    { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-mapa-')), arq = path.join(tmp, 'Linha.html');
      execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
      MOD = fs.readFileSync(arq, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(m => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); }, MAPA);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('Linha: ' + e.message)); await p.goto(base + '/Linha.html');
      const menu = async () => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois'); };
      await menu(); await p.click('[data-m="cad"]'); await p.locator('#cadArvore').waitFor({ timeout: 8000 });
      await p.evaluate(() => { location.hash = '#eq=EQ03'; }); await p.locator('#cadFicha').waitFor(); await p.click('#cadVerMapa');
      await p.locator('#cadMapaMsg').waitFor(); assert.match(await p.locator('#cadMapaMsg').innerText(), /Mapa sem a planta: este celular não tem o link e o token do Drive/);
      await p.click('#cadMapaVolta'); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      await p.evaluate(async svg => { const c = await caches.open('linha-planta'); await c.put('/planta_baixa.svg', new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } })); }, PLANTA);
      await ctx.setOffline(true); await p.click('#cadVerMapa'); await mapaPronto(p); assert.deepEqual(await marcado(p), ['7'], 'com a planta guardada, sem internet, o mapa abre');
      await p.evaluate(() => history.back()); await p.locator('#cadMapa').waitFor({ state: 'detached' }); assert.equal(await p.locator('#cadCod').innerText(), 'EQ03');
      await p.evaluate(() => history.back()); await p.locator('#cadArvore').waitFor();
      await ctx.setOffline(false);   /* o menu recarrega o Linha (no celular, do service worker, que o teste bloqueia) */
      await p.evaluate(() => history.back()); await menu(); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => !!window.VAC_LINHA), false, 'da lista, o Voltar volta ao menu');
      await ctx.close(); ok('K8 dentro do Linha: sem planta e sem Drive, o motivo; com a planta guardada e sem internet, o mapa abre; o Voltar fecha mapa, ficha, lista e volta ao menu'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular-mapa');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
