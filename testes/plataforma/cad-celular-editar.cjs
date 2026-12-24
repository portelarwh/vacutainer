// Árvore de equipamentos · Entrega 5b · Task 6 (24/12/2026): Cadastro no celular, edição do ADM e rascunho (blocos celular/cadastro e celular/linha).
// Serve o módulo avulso (como man-mapa e cad-celular-mapa) com a ponte VAC_LINHA_CAD simulada e, nos casos E7 e E8, o Linha de celular-site --arquivo
// com a ponte de verdade e o receptor simulado (testes/receptor-sim.cjs). Prova:
//  E1 celular não-ADM: sem Editar, sem + Filho e sem rascunho; segurar e arrastar o pino só move o mapa; a chamada forçada recusa;
//  E2 ADM: segurar e arrastar o pino do Ponto 7 grava posicoes[0] = {ponto:'7', de, para}; Desfazer devolve o pino ao lugar do mapa recebido e o
//     próximo arrasto grava o de do mapa recebido (rodada 1: o mapa recebido não muda na memória); arrastar de novo mantém o de; arrasto rápido
//     (< 400 ms, também segurando 250 ms) move o mapa e não o pino; a pinça (antes ou depois de o arrasto ligar) não move pino; Desfazer volta um
//     arrasto de cada vez (juiz P3.2: depois de dois arrastos, o 1º Desfazer volta ao 1º e o 2º ao mapa recebido); persist() no 1º rascunho;
//  E3 + Filho sob EQ10 = N1; + Filho sob N1 = N2 com pai N1; desfazer N2 e criar outro = N3 (o número não volta); a árvore mostra "Novo no rascunho";
//  E4 tocar em N1 (Pôr no mapa) e depois no mapa grava {eq:'N1', para} e mostra o pino provisório;
//  E5 o id casa com o ID_RX do vacCadProp (comum/bases), com o IDadm do vacCadProp.idAdm, e não muda nas edições seguintes;
//  E6 depois de congelar (enviada), a edição abre um rascunho novo com outro id; N1 da enviada não aceita filho, pino nem foto ("aguardando aprovação");
//     arrastar o Ponto 7 no rascunho novo grava o de do mapa recebido; a proposta e a enviada passam no vacCadProp.valida;
//  E7 recarregar, editar sem sinal e trocar o Linha por um gerado de novo mantêm o rascunho e as fotos (IndexedDB linha-cadastro);
//     rascunho com v:2 mostra "Rascunho de versão mais nova: atualize o app" e não é apagado;
//  E8 mapa com aprovadas (pelo QR e pelo Drive) tira de enviadas a proposta aprovada, com as fotos dela no IndexedDB; o rascunho atual fica;
//     o id de outro ADM em aprovadas não mexe em nada; mapaLimpo guarda até 50 ids válidos (ID_RX igual ao do vacCadProp).
//  Rodada 1 (revisão): rascunho de outro ADM recusa; rascunho com id já aprovado não é reaberto; lista de enviadas ilegível fica guardada à parte;
//     gravar e idb.poe forçados recusam; foto conferida como no valida.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process'), { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const H = require('../../scripts/html.cjs').current();
const MOD = H.text('celular/cadastro'), BASES = H.text('comum/bases'), LINHA_SRC = H.text('celular/linha');
const ok = m => console.log('ok ' + m);
const rx = (txt, re, n) => { const m = re.exec(txt); assert.ok(m, 'achar ' + n); return new RegExp(m[1].slice(1, -1)); };
const ID_RX = rx(BASES, /ID_RX:(\/\^[^\n]*?\$\/),/, 'vacCadProp.ID_RX em comum/bases');
/* o vacCadProp inteiro (comum/bases), para passar a proposta do celular pelo valida da plataforma */
const CADPROP = (() => { const i = BASES.indexOf('const vacCadProp = Object.freeze({'), f = BASES.indexOf('\n});', i); assert.ok(i >= 0 && f > i, 'achar vacCadProp'); return new Function(BASES.slice(i, f + 4) + '\nreturn vacCadProp;')(); })();
const idAdm = v => String(v ?? '').replace(/[^A-Za-z0-9]/g, '').slice(0, 20);
assert.equal(new Function('porId', /idAdm\(porId\)\{([^}]*)\}/.exec(BASES)[1])('7-0.0_1'), idAdm('7-0.0_1'), 'idAdm do teste igual ao do vacCadProp');
const URL_RX = 'https://script.google.com/macros/s/TESTE-CAD/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ02', n: 'Esteira fictícia', p: 'EQ01' }, { c: 'EQ03', n: 'Sensor fictício', p: 'EQ02' },
  { c: 'EQ04', n: 'Motor fictício', p: 'EQ02' }, { c: 'EQ05', n: 'Bomba fictícia', p: 'EQ01' }, { c: 'EQ10', n: 'Área fictícia de inspeção' },
  { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }, { c: 'EQ12', n: 'Painel fictício' }];
const MAPA = { a: 'linha-mapa', v: 1, id: 'mk6', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1, pol: '5,10 45,10 45,60 5,60' },
  { id: '8', n: '2', nome: 'Esteira fictícia', x: 30, y: 40, eqs: ['EQ02'], niv: 2, pol: '25,35 40,35 40,48 25,48' },
  { id: '7', n: '3', nome: 'Inspeção fictícia', x: 35, y: 45, eqs: ['EQ03'], niv: 3 },
  { id: '5', n: '4', nome: 'Motor fictício', x: 38, y: 38, eqs: ['EQ04'], niv: 3 },
  { id: '6', n: '5', nome: 'Inspeção de saída fictícia', x: 75, y: 50, eqs: ['EQ10'], niv: 1, pol: '60,30 95,30 95,80 60,80' }] };
const PLANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"><rect width="1000" height="600" fill="#eef"/><rect x="50" y="60" width="400" height="300" fill="#ccd"/></svg>';
const SO_ADM = /Só o celular ADM edita o cadastro\./;
(async () => {
  let atual = MOD; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(atual); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    /* módulo avulso: o mapa em linha.mapa, a planta e a ponte VAC_LINHA_CAD como o lançador entrega; __persist conta navigator.storage.persist() */
    const celular = async ({ adm = true, ls = {}, hash = '' } = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([m, adm, svg, ls]) => {
        if (!localStorage.getItem('teste.ini')) { localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }
        window.VAC_LINHA_PLANTA = async () => svg;
        window.__persist = 0; try { Object.defineProperty(navigator.storage, 'persist', { configurable: true, value: async () => { window.__persist++; return true; } }); } catch (e) {}
        window.VAC_LINHA_CAD = { ehAdm: () => adm, admId: () => adm ? '7001' : '', mapa: () => JSON.parse(localStorage.getItem('linha.mapa') || 'null') };
      }, [MAPA, adm, PLANTA, ls]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/' + hash); await p.locator('#cadCab').waitFor({ timeout: 8000 }); return p; };
    const rasc = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'));
    const RV = (p, f, ...a) => p.evaluate(async ([f, a]) => { try { return { v: await window.VAC_CAD_RASC[f](...a) }; } catch (e) { return { erro: e.message }; } }, [f, a]);
    const mapaPronto = async p => { await p.locator('#cadMapa #cadMapaImg').waitFor(); await p.waitForFunction(() => { const i = document.querySelector('#cadMapaImg'); return i && i.complete && i.naturalWidth > 0; }); };
    const est = p => p.evaluate(() => { const c = document.querySelector('#cadMapaC'); return { k: +c.dataset.k, cx: +c.dataset.cx, cy: +c.dataset.cy }; });
    const verMapa = async (p, c) => { await p.evaluate(c => { location.hash = '#eq=' + c; }, c); await p.locator(`#cadCod:text-is("${c}")`).waitFor(); await p.click('#cadVerMapa'); await mapaPronto(p); };
    const centro = (p, sel) => p.locator(sel).evaluate(e => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    const posPino = p => p.locator('#cadMapaC [data-pt="7"]').evaluate(e => [e.style.left, e.style.top]);
    /* segura (ms) e arrasta (dx, dy) com o mouse, em passos */
    const arrasta = async (p, sel, dx, dy, ms) => { const c = await centro(p, sel); await p.mouse.move(c.x, c.y); await p.mouse.down(); if (ms) await p.waitForTimeout(ms);
      await p.mouse.move(c.x + dx, c.y + dy, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(120); };
    const afasta = async p => { for (let i = 0; i < 20 && !(await p.locator('#cadMapaMenos').isDisabled()); i++) await p.click('#cadMapaMenos'); };
    const toca = async (p, px, py) => { const r = await p.locator('#cadMapaC').boundingBox(); await p.mouse.click(r.x + r.width * px / 100, r.y + r.height * py / 100); };

    // E1 · celular não-ADM
    { const p = await celular({ adm: false });
      assert.equal(await p.locator('#cadCab h1').innerText(), 'Cadastro · só consulta'); assert.equal(await p.locator('#cadRasc').count(), 0, 'sem rascunho na tela inicial');
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadFicha').waitFor();
      assert.equal(await p.locator('#cadFilho, #cadPor, #cadEd').count(), 0, 'sem + Filho e sem Pôr no mapa na ficha');
      await verMapa(p, 'EQ03'); assert.equal(await p.locator('#cadMapaEd').count(), 0, 'sem Editar no mapa');
      const s0 = await est(p), pos0 = await posPino(p);
      await arrasta(p, '#cadMapaC [data-pt="7"]', 80, 50, 500);
      const s1 = await est(p); assert.deepEqual(await posPino(p), pos0, 'o pino não sai do lugar'); assert.ok(Math.abs(s1.cx - s0.cx) > 0.5 || Math.abs(s1.cy - s0.cy) > 0.5, 'o mapa se move: ' + JSON.stringify([s0, s1]));
      assert.equal(await rasc(p), null, 'sem rascunho');
      for (const [f, a] of [['mover', ['7', 50, 50]], ['novo', ['Fictício', 'EQ10']], ['pino', ['EQ11', 50, 50]], ['desfazer', []], ['congelar', ['arquivo']]]) assert.match((await RV(p, f, ...a)).erro || '', SO_ADM, 'chamada forçada ' + f);
      assert.equal(await p.evaluate(() => window.__persist), 0, 'sem pedido de armazenamento persistente');
      assert.deepEqual(await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad'))), [], 'nada gravado');
      await p.context().close(); ok('E1 não-ADM: sem Editar, sem + Filho; segurar e arrastar o pino move o mapa; a chamada forçada diz "Só o celular ADM edita o cadastro."'); }

    // E2 a E6 · ADM
    { const p = await celular();
      assert.equal(await p.locator('#cadCab h1').innerText(), 'Cadastro · ADM'); assert.match(await p.locator('#cadRasc').innerText(), /Nenhuma mudança/);
      assert.equal(await p.evaluate(() => window.__persist), 0, 'só pede persistência quando o rascunho nasce');
      // E2
      await verMapa(p, 'EQ03'); assert.equal(await p.locator('#cadMapaEd').getAttribute('aria-pressed'), 'false');
      await p.click('#cadMapaEd'); assert.equal(await p.locator('#cadMapaEd').getAttribute('aria-pressed'), 'true'); await p.locator('#cadEdBar').waitFor();
      const pos0 = await posPino(p); assert.deepEqual(pos0, ['35%', '45%']);
      await arrasta(p, '#cadMapaC [data-pt="7"]', 60, 30, 500);
      let r = await rasc(p); assert.ok(r, 'o rascunho nasceu'); const id1 = r.id;
      assert.equal(r.mudancas.posicoes.length, 1); const q = r.mudancas.posicoes[0];
      assert.deepEqual(Object.keys(q), ['ponto', 'de', 'para']); assert.equal(q.ponto, '7'); assert.deepEqual(q.de, { x: 35, y: 45 }, 'de = posição do mapa recebido');
      assert.ok(q.para.x > 35 && q.para.y > 45, 'para: ' + JSON.stringify(q.para)); assert.deepEqual(await posPino(p), [q.para.x + '%', q.para.y + '%'], 'o pino fica onde foi solto');
      assert.ok(await p.evaluate(() => window.__persist) >= 1, 'navigator.storage.persist() no 1º rascunho');
      await p.click('#cadMapaDesf'); r = await rasc(p); assert.deepEqual(r.mudancas.posicoes, [], 'Desfazer esvazia o rascunho'); assert.equal(r.id, id1);
      assert.deepEqual(await posPino(p), ['35%', '45%'], 'Desfazer devolve o pino ao lugar do mapa recebido');
      await arrasta(p, '#cadMapaC [data-pt="7"]', 50, 20, 500);
      r = await rasc(p); assert.deepEqual(r.mudancas.posicoes[0].de, { x: 35, y: 45 }, 'depois do Desfazer, o de é o do mapa recebido'); assert.ok(r.mudancas.posicoes[0].para.x > 35);
      const para1 = r.mudancas.posicoes[0].para;
      await arrasta(p, '#cadMapaC [data-pt="7"]', -20, 25, 500);
      r = await rasc(p); assert.equal(r.mudancas.posicoes.length, 1, 'mover de novo não cria outra posição'); assert.deepEqual(r.mudancas.posicoes[0].de, { x: 35, y: 45 }, 'mover de novo mantém o de');
      const para2 = r.mudancas.posicoes[0].para; assert.notDeepEqual(para2, q.para);
      const s0 = await est(p); await arrasta(p, '#cadMapaC [data-pt="7"]', 70, 40, 0);
      r = await rasc(p); assert.deepEqual(r.mudancas.posicoes[0].para, para2, 'arrasto rápido não move o pino'); assert.deepEqual(await posPino(p), [para2.x + '%', para2.y + '%']);
      const s1 = await est(p); assert.ok(Math.abs(s1.cx - s0.cx) > 0.5 || Math.abs(s1.cy - s0.cy) > 0.5, 'arrasto rápido move o mapa');
      await arrasta(p, '#cadMapaC [data-pt="7"]', -40, -30, 250); assert.deepEqual((await rasc(p)).mudancas.posicoes[0].para, para2, 'segurar 250 ms e arrastar move o mapa, não o pino');
      const s2 = await est(p); assert.ok(Math.abs(s2.cx - s1.cx) > 0.5 || Math.abs(s2.cy - s1.cy) > 0.5, 'segurar 250 ms e arrastar move o mapa');
      { const c = await centro(p, '#cadMapaC [data-pt="7"]'), k0 = (await est(p)).k;
        const ev = (id, tipo, x, y) => p.evaluate(([id, tipo, x, y]) => document.querySelector('#cadMapaV').dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true })), [id, tipo, x, y]);
        await ev(1, 'pointerdown', c.x, c.y); await p.waitForTimeout(60); await ev(2, 'pointerdown', c.x + 60, c.y + 10); await p.waitForTimeout(500);
        for (let i = 1; i <= 5; i++) { await ev(1, 'pointermove', c.x - i * 6, c.y); await ev(2, 'pointermove', c.x + 60 + i * 6, c.y + 10); }
        await ev(1, 'pointerup', c.x - 30, c.y); await ev(2, 'pointerup', c.x + 90, c.y + 10); await p.waitForTimeout(100);
        assert.notEqual((await est(p)).k, k0, 'a pinça mexe no zoom'); assert.deepEqual((await rasc(p)).mudancas.posicoes[0].para, para2, 'a pinça não move o pino');
        /* 2º dedo depois de o arrasto ligar: o arrasto é desfeito e vira pinça */
        await afasta(p); const c2 = await centro(p, '#cadMapaC [data-pt="7"]'), k1 = (await est(p)).k;
        await ev(1, 'pointerdown', c2.x, c2.y); await p.waitForTimeout(500); await ev(1, 'pointermove', c2.x + 20, c2.y + 10); await ev(2, 'pointerdown', c2.x + 80, c2.y + 10);
        for (let i = 1; i <= 5; i++) { await ev(1, 'pointermove', c2.x + 20 - i * 8, c2.y + 10); await ev(2, 'pointermove', c2.x + 80 + i * 8, c2.y + 10); }
        await ev(1, 'pointerup', c2.x - 20, c2.y + 10); await ev(2, 'pointerup', c2.x + 120, c2.y + 10); await p.waitForTimeout(100);
        assert.notEqual((await est(p)).k, k1, 'a pinça depois do arrasto mexe no zoom'); assert.deepEqual((await rasc(p)).mudancas.posicoes[0].para, para2, 'a pinça depois do arrasto não move o pino');
        assert.deepEqual(await posPino(p), [para2.x + '%', para2.y + '%'], 'o pino volta ao lugar do rascunho'); }
      assert.match(await p.locator('#cadEdTxt').innerText(), /1 mudança/);
      /* juiz P3.2: Desfazer volta um arrasto de cada vez; o de continua o do mapa recebido */
      await p.click('#cadMapaDesf'); r = await rasc(p);
      assert.deepEqual(r.mudancas.posicoes, [{ ponto: '7', de: { x: 35, y: 45 }, para: para1 }], '1º Desfazer: volta ao 1º arrasto'); assert.deepEqual(await posPino(p), [para1.x + '%', para1.y + '%']);
      assert.match(await p.locator('#cadEdTxt').innerText(), /1 mudança/);
      await p.click('#cadMapaDesf'); r = await rasc(p);
      assert.deepEqual(r.mudancas.posicoes, [], '2º Desfazer: volta ao mapa recebido'); assert.deepEqual(await posPino(p), ['35%', '45%']);
      await arrasta(p, '#cadMapaC [data-pt="7"]', 50, 20, 500); assert.deepEqual((await rasc(p)).mudancas.posicoes[0].de, { x: 35, y: 45 });
      await p.evaluate(() => history.back()); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      ok('E2 ADM: segurar e arrastar grava {ponto, de, para}; de novo mantém o de; arrasto rápido e pinça não movem o pino; Desfazer volta um arrasto de cada vez; persist() no 1º rascunho');

      // E3
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod:text-is("EQ10")').waitFor();
      const filho = async (nome, pai) => { await p.click('#cadFilho'); await p.locator('#cadFilhoF').waitFor(); assert.equal(await p.locator('#cadFilhoP').inputValue(), pai, 'o pai vem marcado');
        await p.fill('#cadFilhoN', nome); await p.click('#cadFilhoOk'); await p.locator('#cadFilhoF').waitFor({ state: 'detached' }); };
      await filho('Esteira nova fictícia', 'EQ10');
      r = await rasc(p); assert.deepEqual(r.mudancas.novos.map(n => [n.prov, n.nome, n.pai]), [['N1', 'Esteira nova fictícia', 'EQ10']]); assert.ok(Date.parse(r.mudancas.novos[0].em));
      assert.match(await p.locator('#cadFilhos').innerText(), /N1[\s\S]*Esteira nova fictícia[\s\S]*Novo no rascunho/, 'o filho aparece abaixo, marcado');
      await p.evaluate(() => { location.hash = '#eq=N1'; }); await p.locator('#cadCod:text-is("N1")').waitFor();
      assert.match(await p.locator('#cadNovoRasc').innerText(), /Novo no rascunho/); assert.match(await p.locator('#cadCaminho').innerText(), /Área fictícia de inspeção › N1/);
      await filho('Sensor novo fictício', 'N1');
      r = await rasc(p); assert.deepEqual(r.mudancas.novos.map(n => [n.prov, n.pai]), [['N1', 'EQ10'], ['N2', 'N1']]);
      const d = await RV(p, 'desfazer'); assert.equal(d.v.prov, 'N2', 'desfazer tira a última mudança');
      await filho('Sensor trocado fictício', 'N1');
      r = await rasc(p); assert.deepEqual(r.mudancas.novos.map(n => [n.prov, n.pai]), [['N1', 'EQ10'], ['N3', 'N1']], 'o número provisório nunca volta');
      assert.match((await RV(p, 'novo', '', 'EQ10')).erro, /nome/i); assert.match((await RV(p, 'novo', 'x'.repeat(61), 'EQ10')).erro, /60/); assert.match((await RV(p, 'novo', 'Fictício', 'XX99')).erro, /pai/i);
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadArvore').waitFor();
      await p.click('[data-ab="EQ10"]'); assert.match(await p.locator('#cadArvore li[data-cod="N1"]').first().innerText(), /N1[\s\S]*Esteira nova fictícia[\s\S]*Novo no rascunho/);
      assert.match(await p.locator('#cadRascN').innerText(), /3 mudanças/);
      ok('E3 + Filho: N1 sob EQ10, N2 sob N1; desfazer N2 e criar outro dá N3; a árvore mostra "Novo no rascunho"');

      // E4
      await p.evaluate(() => { location.hash = '#eq=N1'; }); await p.locator('#cadCod:text-is("N1")').waitFor();
      await p.click('#cadPor'); await mapaPronto(p); assert.equal(await p.locator('#cadMapaEd').getAttribute('aria-pressed'), 'true', 'abre já em Editar');
      assert.match(await p.locator('#cadEdTxt').innerText(), /Toque no mapa onde fica N1/);
      await afasta(p); await toca(p, 82, 18);
      r = await rasc(p); const pn = r.mudancas.posicoes.find(x => x.eq === 'N1'); assert.ok(pn, 'pino de N1 no rascunho'); assert.deepEqual(Object.keys(pn), ['eq', 'para']);
      assert.ok(Math.abs(pn.para.x - 82) < 1.5 && Math.abs(pn.para.y - 18) < 1.5, 'onde tocou: ' + JSON.stringify(pn.para));
      const prov = p.locator('#cadMapaC .cmp.prov[data-eq="N1"]'); assert.equal(await prov.count(), 1, 'pino provisório'); assert.ok(await prov.isVisible());
      assert.match((await RV(p, 'pino', 'EQ03', 10, 10)).erro, /já tem pino/, 'quem tem pino próprio é movido pelo pino');
      await p.evaluate(() => history.back()); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      assert.match(await p.locator('#cadPinoRasc').innerText(), /Pino novo no rascunho/);
      ok('E4 Pôr no mapa e tocar grava {eq:"N1", para} e mostra o pino provisório');

      // E5
      r = await rasc(p); assert.equal(r.id, id1, 'o id não muda nas edições seguintes'); assert.match(r.id, ID_RX, 'id no formato do vacCadProp.ID_RX');
      const hoje = await p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); });
      const [dia, adm, n, r4] = r.id.split('-'); assert.equal(dia, hoje); assert.equal(adm, idAdm('7001')); assert.equal(n, '1'); assert.match(r4, /^[a-z0-9]{4}$/);
      assert.equal(r.v, 1); assert.equal(r.porId, '7001', 'porId é o ID do ADM'); assert.equal(r.baseMapa, 'mk6'); assert.ok(Date.parse(r.criadoEm) && Date.parse(r.em)); assert.equal(r.prox, 4);
      const P1 = (await RV(p, 'proposta')).v; assert.equal(P1.a, 'linha-cadastro-proposta'); assert.equal(P1.id, id1); assert.equal(P1.porId, '7001'); assert.equal(P1.geradoEm, r.em);
      assert.deepEqual(P1.mudancas, r.mudancas, 'a proposta leva as mudanças do rascunho');
      assert.doesNotThrow(() => CADPROP.valida(P1), 'a proposta do celular passa no vacCadProp.valida da plataforma');
      ok('E5 id ' + r.id + ' no formato do vacCadProp.ID_RX, estável nas edições');

      // E6
      const fotoN1 = { nome: 'N1_Esteira-nova-ficticia_20261224_01.jpg', eq: 'N1', w: 1280, h: 960, bytes: 1000, sha256: 'a'.repeat(64), marcas: [], em: new Date().toISOString() };
      assert.ok((await RV(p, 'foto', fotoN1)).v, 'antes de enviar, N1 aceita foto');
      const env = (await RV(p, 'congelar', 'arquivo')).v; assert.equal(env.id, id1); assert.equal(env.fim, 'arquivo'); assert.deepEqual(env.nomes, [fotoN1.nome]);
      assert.equal(await rasc(p), null, 'o rascunho enviado sai do rascunho'); assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.envios')), '1');
      const E = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas'))); assert.equal(E.length, 1); assert.equal(E[0].prop.id, id1); assert.equal(E[0].prop.mudancas.novos.length, 2);
      assert.doesNotThrow(() => CADPROP.valida(E[0].prop), 'a enviada (com foto) passa no vacCadProp.valida');
      for (const [f, a] of [['novo', ['Fictício', 'N1']], ['pino', ['N1', 40, 40]], ['foto', [{ ...fotoN1, nome: 'N1_Esteira-nova-ficticia_20261224_02.jpg' }]], ['novo', ['Fictício', 'N3']]])
        assert.match((await RV(p, f, ...a)).erro || '', /aguardando aprovação/, 'enviada congelada: ' + f + ' ' + a[0]);
      assert.equal(await rasc(p), null, 'a recusa não abre rascunho');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadArvore').waitFor(); await p.evaluate(() => { location.hash = '#eq=N1'; }); await p.locator('#cadCod:text-is("N1")').waitFor();
      assert.match(await p.locator('#cadCongelado').innerText(), /aguardando aprovação/); assert.ok(await p.locator('#cadFilho').isDisabled()); assert.equal(await p.locator('#cadNovoRasc').count(), 0);
      await RV(p, 'mover', '8', 33, 44); r = await rasc(p);
      assert.notEqual(r.id, id1, 'editar depois do envio abre um rascunho com outro id'); assert.match(r.id, ID_RX); assert.equal(r.id.split('-')[2], '2'); assert.equal(r.prox, 4, 'o rascunho novo não repete os N da enviada');
      assert.deepEqual(r.mudancas.posicoes, [{ ponto: '8', de: { x: 30, y: 40 }, para: { x: 33, y: 44 } }]);
      const n4 = (await RV(p, 'novo', 'Peça fictícia', 'EQ11')).v; assert.equal(n4, 'N4');
      for (const [f, re] of [[{ nome: 'EQ12_Foto_20261224_01.jpg', eq: 'EQ11' }, /não bate/], [{ nome: 'EQ11_Foto_20261224_01.jpg', eq: 'EQ11', sha256: 'XYZ' }, /incompleta/], [{ nome: 'EQ11_Foto_20261224_01.jpg', eq: 'EQ11', bytes: 0 }, /incompleta/]])
        assert.match((await RV(p, 'foto', { ...fotoN1, ...f })).erro || '', re, 'foto conferida como no valida: ' + JSON.stringify(f));
      await verMapa(p, 'EQ03'); await p.click('#cadMapaEd'); await arrasta(p, '#cadMapaC [data-pt="7"]', 40, 20, 500);
      r = await rasc(p); const p7 = r.mudancas.posicoes.find(x => x.ponto === '7'); assert.ok(p7, 'arrasto no rascunho novo');
      assert.deepEqual(p7.de, { x: 35, y: 45 }, 'depois de congelar, o de continua o do mapa recebido');
      await p.evaluate(() => history.back()); await p.locator('#cadMapa').waitFor({ state: 'detached' });
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor();
      assert.match(await p.locator('#cadEnviadas').innerText(), new RegExp(id1 + '[\\s\\S]*aguardando aprovação'));
      await p.click(`[data-desc="${id1}"]`); await p.locator('#cadEnviadas').waitFor({ state: 'detached' });   /* confirm aceito pelo teste */
      assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas'))), [], 'Descartar proposta enviada (com confirmação)');
      await p.context().close(); ok('E6 enviada congelada: rascunho novo com outro id; N1 da enviada não aceita filho, pino nem foto ("aguardando aprovação")'); }

    // E7 (parte do módulo avulso) · rascunho de versão mais nova
    { const v2 = JSON.stringify({ v: 2, id: 'x', mudancas: {} }), p = await celular({ ls: { 'linha.cad.rascunho': v2 } });
      assert.match(await p.locator('#cadRascFuturo').innerText(), /Rascunho de versão mais nova: atualize o app/);
      assert.match((await RV(p, 'mover', '7', 50, 50)).erro, /Rascunho de versão mais nova: atualize o app/);
      await verMapa(p, 'EQ03'); assert.ok(await p.locator('#cadMapaEd').isDisabled(), 'Editar desligado');
      assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.rascunho')), v2, 'não apaga o rascunho');
      await p.context().close(); }
    // rodada 1 (achados menores da revisão): rascunho de outro ADM, rascunho já aprovado, lista de enviadas ilegível, escrita forçada
    { const vazio = { posicoes: [], novos: [], fotos: [] }, outro = { v: 1, id: '20261224-7009-1-abcd', baseMapa: 'mk6', criadoEm: '2026-12-24T10:00:00.000Z', em: '2026-12-24T10:00:00.000Z', porId: '7009', prox: 1, ordem: [], mudancas: vazio };
      let p = await celular({ ls: { 'linha.cad.rascunho': outro } });
      assert.match((await RV(p, 'mover', '7', 50, 50)).erro, /é do ADM 7009/, 'o rascunho de outro ADM não é editado com o ID de agora');
      await p.context().close();
      const apr = { ...outro, id: '20261224-7001-1-abcd', porId: '7001', ordem: ['p:7'], mudancas: { ...vazio, posicoes: [{ ponto: '7', de: { x: 35, y: 45 }, para: { x: 40, y: 50 } }] } };
      p = await celular({ ls: { 'linha.cad.rascunho': apr, 'linha.mapa': { ...MAPA, aprovadas: [apr.id] }, 'linha.cad.enviadas': '{ruim' } });
      assert.equal(await RV(p, 'ler').then(x => x.v), null, 'rascunho com id já aprovado conta como sem rascunho');
      await RV(p, 'mover', '8', 31, 41); const r = await rasc(p); assert.notEqual(r.id, apr.id, 'a edição abre outro id'); assert.deepEqual(r.mudancas.posicoes[0].de, { x: 30, y: 40 });
      assert.ok((await RV(p, 'congelar', 'arquivo')).v);
      const ks = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad.enviadas.defeito-')).map(k => localStorage.getItem(k)));
      assert.deepEqual(ks, ['{ruim'], 'a lista de enviadas ilegível fica guardada à parte antes de regravar');
      await p.context().close();
      p = await celular({ adm: false });
      assert.match((await RV(p, 'gravar', { ...outro })).erro || '', SO_ADM, 'gravar forçado recusa'); assert.equal(await rasc(p), null);
      assert.match(await p.evaluate(() => window.VAC_CAD_RASC.idb.poe('x', 'y.jpg', new Blob(['z'])).then(() => '', e => e.message)), SO_ADM, 'idb.poe forçado recusa');
      await p.context().close(); ok('rodada 1: rascunho de outro ADM recusa; rascunho já aprovado não é reaberto; enviadas ilegível guardada à parte; gravar e idb.poe forçados recusam'); }

    // E7 e E8 · dentro do Linha gerado (celular-site --arquivo), com a ponte de verdade
    const gerar = () => { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-editar-')), arq = path.join(tmp, 'Linha.html');
      execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' }); const t = fs.readFileSync(arq, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true }); return t; };
    const LINHA1 = gerar(); assert.ok(/VAC_LINHA_CAD/.test(LINHA1), 'o Linha leva a ponte');
    const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' });
    const linha = async (admId, ls = {}) => {
      atual = LINHA1; const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); const j = q.method() === 'GET' ? R.get() : R.post(JSON.parse(q.postData())); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(([u, id, ls]) => { if (localStorage.getItem('teste.ini')) return; localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.instalado', '1');
        localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', id);
        localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001', '7002'] }));
        for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [{ url: URL_RX, grava: GRAVA }, admId, ls]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('Linha: ' + e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/Linha.html'); await p.waitForFunction(() => window.VAC_LINHA_QR && window.VAC_LINHA_CAD && window.VAC_GESTAO); return { ctx, p }; };
    const menu = async p => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois'); };
    const abreCad = async p => { await menu(p); await p.click('[data-m="cad"]'); await p.locator('#cadCab').waitFor({ timeout: 8000 }); await p.evaluate(() => window.VAC_CAD_RASC.pronto); };
    const chaves = p => p.evaluate(() => window.VAC_CAD_RASC.idb.chaves());
    const foto = (p, id, nome) => p.evaluate(async ([id, nome]) => { const c = document.createElement('canvas'); c.width = 40; c.height = 30; c.getContext('2d').fillRect(0, 0, 20, 20);
      const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8)); await window.VAC_CAD_RASC.idb.poe(id, nome, b); return b.size; }, [id, nome]);

    // E7
    { const { ctx, p } = await linha('7001', { 'linha.mapa': MAPA });
      await p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, geradoEm: '2026-12-23T11:00:00.000Z' });
      assert.deepEqual(await p.evaluate(() => ({ adm: VAC_LINHA_CAD.ehAdm(), id: VAC_LINHA_CAD.admId(), m: VAC_LINHA_CAD.mapa().id })), { adm: true, id: '7001', m: 'mk6' }, 'ponte VAC_LINHA_CAD');
      await abreCad(p); assert.equal(await p.locator('#cadCab h1').innerText(), 'Cadastro · ADM');
      const n1 = (await RV(p, 'novo', 'Esteira nova fictícia', 'EQ10')).v; assert.equal(n1, 'N1');
      const r0 = await rasc(p), nome = 'N1_Esteira-nova-ficticia_20261224_01.jpg', bytes = await foto(p, r0.id, nome);
      await RV(p, 'foto', { nome, eq: 'N1', w: 40, h: 30, bytes, sha256: 'b'.repeat(64), marcas: [], em: new Date().toISOString() });
      const r1 = await rasc(p); assert.deepEqual(await chaves(p), [r0.id + '/' + nome]);
      await p.reload(); await abreCad(p); assert.deepEqual(await rasc(p), r1, 'recarregar mantém o rascunho'); assert.deepEqual(await chaves(p), [r0.id + '/' + nome], 'e a foto');
      await ctx.setOffline(true); await RV(p, 'mover', '7', 60, 60); const r2 = await rasc(p); assert.equal(r2.id, r0.id); assert.equal(r2.mudancas.posicoes.length, 1, 'sem sinal, a edição grava');
      await ctx.setOffline(false);
      atual = gerar(); await p.reload(); await abreCad(p);
      assert.deepEqual(await rasc(p), r2, 'Linha gerado de novo: o rascunho continua'); assert.deepEqual(await chaves(p), [r0.id + '/' + nome], 'e a foto continua');
      assert.equal(await p.evaluate(async k => (await window.VAC_CAD_RASC.idb.le(...k.split('/'))).size, r0.id + '/' + nome), bytes);
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod:text-is("EQ10")').waitFor(); assert.match(await p.locator('#cadFilhos').innerText(), /N1[\s\S]*Novo no rascunho/);
      await ctx.close(); ok('E7 recarregar, editar sem sinal e trocar o Linha por um gerado de novo mantêm rascunho e fotos; rascunho v:2 avisa e não é apagado'); }

    // E8
    { const dia = '20261223', IDA = dia + '-7001-1-abcd', IDA2 = dia + '-7001-2-efgh', IDB = dia + '-7002-1-wxyz', IDB2 = dia + '-7002-2-qrst';
      const enviada = (id, porId) => ({ id, em: '2026-12-23T12:00:00.000Z', nomes: [id.split('-')[2] === '1' ? 'EQ10_Foto-ficticia_20261223_01.jpg' : 'EQ11_Foto-ficticia_20261223_01.jpg'], fim: 'drive',
        prop: { a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mk6', geradoEm: '2026-12-23T11:59:00.000Z', porId, mudancas: { posicoes: [], novos: [{ prov: 'N1', nome: 'Fictício', pai: 'EQ10', em: '2026-12-23T11:00:00.000Z' }], fotos: [] } } });
      /* ADM 7001: duas enviadas (uma aprovada), um rascunho atual; o mapa chega pelo QR */
      const A = await linha('7001', { 'linha.mapa': MAPA, 'linha.cad.enviadas': [enviada(IDA, '7001'), enviada(IDA2, '7001')] });
      await abreCad(A.p); for (const id of [IDA, IDA2]) await foto(A.p, id, enviada(id).nomes[0]);
      await RV(A.p, 'mover', '7', 50, 50); const rA = await rasc(A.p); await foto(A.p, rA.id, 'EQ12_Rascunho_20261224_01.jpg');
      const lixo = ['../fora', 7, 'abc', IDA.toUpperCase(), ...Array.from({ length: 60 }, (_, i) => dia + '-9999-' + (i + 1) + '-zzzz')];
      await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, id: 'mk7', geradoEm: '2026-12-24T09:00:00.000Z', aprovadas: [IDA, IDB, ...lixo] });
      const gA = await A.p.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')));
      assert.deepEqual(gA.aprovadas.slice(0, 2), [IDA, IDB]); assert.equal(gA.aprovadas.length, 50, 'até 50'); assert.ok(gA.aprovadas.every(x => ID_RX.test(x)), 'só ids válidos');
      await A.p.reload(); await abreCad(A.p);
      assert.deepEqual((await A.p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas')))).map(x => x.id), [IDA2], 'a aprovada sai de enviadas; a outra fica');
      assert.deepEqual((await chaves(A.p)).sort(), [IDA2 + '/' + enviada(IDA2).nomes[0], rA.id + '/EQ12_Rascunho_20261224_01.jpg'].sort(), 'as fotos da aprovada saem do IndexedDB');
      assert.deepEqual(await rasc(A.p), rA, 'o rascunho atual fica');
      /* o ADM publica o mapa (com aprovadas) no Drive; o ADM 7002 baixa e limpa a dele */
      await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.deepEqual(R.json('Gestao/mapa.json').aprovadas.slice(0, 2), [IDA, IDB], 'aprovadas vai ao Drive');
      const B = await linha('7002', { 'linha.mapa': MAPA, 'linha.cad.enviadas': [enviada(IDB, '7002'), enviada(IDB2, '7002')] });
      await abreCad(B.p); for (const id of [IDB, IDB2]) await foto(B.p, id, enviada(id).nomes[0]);
      await B.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(await B.p.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')).id), 'mk7', 'o 7002 baixou o mapa do Drive');
      await B.p.reload(); await abreCad(B.p);
      assert.deepEqual((await B.p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas')))).map(x => x.id), [IDB2]);
      assert.deepEqual(await chaves(B.p), [IDB2 + '/' + enviada(IDB2).nomes[0]]);
      /* ID_RX do celular/linha (mapaLimpo) igual ao do vacCadProp */
      assert.equal(rx(LINHA_SRC, /CAD_ID_RX=(\/\^[^\n]*?\$\/);/, 'CAD_ID_RX em celular/linha').source, ID_RX.source); assert.equal(rx(MOD, /CAD_ID_RX=(\/\^[^\n]*?\$\/);/, 'CAD_ID_RX em celular/cadastro').source, ID_RX.source);
      await A.ctx.close(); await B.ctx.close(); ok('E8 aprovadas pelo QR e pelo Drive limpa só a enviada aprovada (e as fotos dela); o rascunho fica; id de outro ADM não mexe; mapaLimpo guarda até 50 ids válidos'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular-editar');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
