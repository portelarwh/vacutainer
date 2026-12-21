// Linha 2.30.0 · plataforma 3.2.93 · MAPA-01 (Entrega 2): o mapa da linha abre ao criar um atendimento e ao adicionar uma linha da Rotina. O técnico
// toca onde está; o ponto mais próximo e os equipamentos dele aparecem como sugestão. Serve o módulo Manutenção avulso com o mapa (linha.mapa) e a
// planta (window.VAC_LINHA_PLANTA, como o lançador entrega) fictícios. Dados fictícios.
//  P1 abrir e confirmar · P2 arrastar e pinça não põem marcador · P3 Pular · P4 Mesmo local de antes · P5 equipamento sugerido
//  P6 botão 📍 e atendimento salvo não reabre · P7 sem mapa ou sem planta nada bloqueia · P8 pacote (local só quando existe)
//  P9–P13 Rotina (2.42.0: só fora da máquina, sem mapa ao criar; linha antiga: local e o que fez editáveis; sem mapa; pacote da rotina)
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs').current(), app = H.text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const MAPA = { a: 'linha-mapa', v: 1, id: 'm1', geradoEm: '2026-12-16T10:00:00Z', vb: [1000, 500], pontos: [
  { id: '1', n: '1', nome: 'Tullip A', x: 20, y: 30, eqs: ['EQ01'] }, { id: '2', n: '2', nome: 'Seladora', x: 70, y: 60, eqs: ['EQ02', 'EQ03'] }, { id: '3', n: '3', nome: 'Esteira', x: 90, y: 10, eqs: [] }] };
const PLANTA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500"><rect width="1000" height="500" fill="#dde"/><rect x="100" y="100" width="300" height="200" fill="#99a"/></svg>';
const CFG = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }, { c: 'EQ02', n: 'Seladora' }, { c: 'EQ03', n: 'Envasadora' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], rev: 1 };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const novoCel = async ({ mapa = true, planta = true, estado = null, soForcada = false } = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-16T14:10:00-03:00') });
      await ctx.addInitScript(([cfg, mapa, planta, svg, estado, soForcada]) => {
        if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); if (mapa) localStorage.setItem('linha.mapa', JSON.stringify(mapa)); }
        window.__pl = { chamadas: [] }; window.VAC_LINHA_PLANTA = async (f, so) => { window.__pl.chamadas.push([!!f, !!so]); if (f) window.__pl.baixou = true; return planta && (!soForcada || window.__pl.baixou) ? svg : null; };   /* soForcada: só depois de baixar (forçado) a planta fica guardada */
        if (estado) window.VAC_LINHA_PLANTA_ESTADO = () => estado;   /* o Linha guarda o motivo da última tentativa */
      }, [CFG, mapa ? MAPA : null, planta, PLANTA, estado, soForcada]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
      await p.goto(base + '/'); await p.waitForSelector('#novo');
      return { ctx, p };
    };
    // toque em (px, py) = % do conteúdo do mapa
    const toca = async (p, px, py) => {
      const r = await p.evaluate(() => { const b = document.querySelector('#mpC').getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
      await p.mouse.click(r.x + r.w * px / 100, r.y + r.h * py / 100);
    };
    const mp = p => p.evaluate(() => ({ loc: MP && MP.loc, k: MP && MP.S.k, tx: MP && MP.S.tx, ok: !document.querySelector('#mpOk').disabled, info: document.querySelector('#mpInfo').textContent, eqs: [...document.querySelectorAll('[data-mpeq]')].map(b => [b.dataset.mpeq, b.classList.contains('on')]) }));

    // ---------- P1 · "+ Novo" abre o mapa; toque; Confirmar ----------
    const { ctx, p } = await novoCel();
    await p.evaluate(() => { window.__pl.chamadas.length = 0; });
    await p.click('#novo'); await p.waitForSelector('#mp #mpC img');
    assert.equal(await p.locator('#mpOk').isDisabled(), true, 'Confirmar só depois do toque');
    assert.equal(await p.locator('#mpPts [data-mpp]').count(), 3, 'três bolinhas numeradas');
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#mpPts [data-mpp]')].map(b => b.textContent)), ['1', '2', '3']);
    assert.ok((await p.evaluate(() => window.__pl.chamadas)).every(c => c[1]), 'abrir o mapa usa só a planta guardada (sem rede)');
    await p.waitForFunction(() => { const i = document.querySelector('#mpImg'); return i && i.complete && i.naturalWidth > 0; });
    await toca(p, 68, 58);
    let s = await mp(p); assert.equal(s.ok, true); assert.match(s.info, /Ponto 2/); assert.match(s.info, /Seladora/);
    assert.deepEqual(s.eqs.map(e => e[0]), ['EQ02', 'EQ03'], 'equipamentos do ponto como sugestão'); assert.ok(Math.abs(s.loc.x - 68) < 1.6 && Math.abs(s.loc.y - 58) < 1.6, 'x,y em % da planta: ' + JSON.stringify(s.loc));
    await p.click('#mpOk'); await p.waitForSelector('#mp', { state: 'detached' }); await p.waitForSelector('#eq');
    const a1 = await p.evaluate(() => JSON.parse(JSON.stringify(AT[0])));
    assert.equal(a1.local.ponto, '2'); assert.equal(a1.local.mapaRev, 'm1'); assert.ok(Math.abs(a1.local.x - 68) < 1.6); assert.equal(a1.eq, '', 'dois equipamentos no ponto: o técnico escolhe, nada é preenchido sozinho');
    assert.match(await p.evaluate(() => location.hash), /^#at\//);
    ok('P1 "+ Novo" abre o mapa: bolinhas numeradas, toque mostra Ponto 2 e os equipamentos, Confirmar grava local {x,y,ponto,mapaRev} e vai para o atendimento');

    // ---------- P3 · Pular ----------
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#novo');
    await p.click('#novo'); await p.waitForSelector('#mp #mpC img'); await p.click('#mpPular'); await p.waitForSelector('#eq');
    const a2 = await p.evaluate(() => ({ n: AT.length, local: AT[AT.length - 1].local })); assert.equal(a2.n, 2); assert.equal(a2.local, undefined, 'Pular não grava local');
    ok('P3 Pular: o atendimento existe, sem local');

    // ---------- P4 · Mesmo local de antes ----------
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#novo');
    await p.click('#novo'); await p.waitForSelector('#mp #mpC img'); assert.equal(await p.locator('#mpUlt').isVisible(), true);
    await p.click('#mpUlt'); await p.waitForSelector('#eq');
    const a3 = await p.evaluate(() => JSON.parse(JSON.stringify(AT[AT.length - 1].local))); assert.deepEqual(a3, a1.local);
    ok('P4 Mesmo local de antes repete o último');

    // ---------- P5 · um equipamento no ponto: preenche; já escolhido: não troca ----------
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#novo');
    await p.click('#novo'); await p.waitForSelector('#mp #mpC img'); await toca(p, 21, 31);
    s = await mp(p); assert.deepEqual(s.eqs, [['EQ01', true]], 'um equipamento só: já vem marcado');
    await p.click('#mpOk'); await p.waitForSelector('#eq'); assert.equal(await p.evaluate(() => AT[AT.length - 1].eq), 'EQ01'); assert.equal(await p.inputValue('#eq'), 'EQ01');
    await p.evaluate(() => { AT[AT.length - 1].eq = 'EQ03'; salvar(); render(); }); await p.waitForSelector('#mpBt');
    await p.click('#mpBt'); await p.waitForSelector('#mp #mpC img');
    assert.equal(await p.locator('#mpC').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(255, 255, 255)', 'a planta (traço escuro) vai sobre uma folha branca, não sobre o fundo escuro do mapa');
    await toca(p, 21, 31); await p.click('#mpOk'); await p.waitForSelector('#eq');
    assert.equal(await p.evaluate(() => AT[AT.length - 1].eq), 'EQ03', 'equipamento já escolhido não é trocado pela sugestão');
    assert.equal(await p.evaluate(() => AT[AT.length - 1].local.ponto), '1');
    ok('P5 ponto com um equipamento preenche o vazio; o já escolhido continua; 📍 muda o local (P6)');

    // ---------- P6 · atendimento salvo aberto pela lista não reabre o mapa ----------
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#novo');
    await p.evaluate(() => { location.hash = '#at/' + AT[0].id; }); await p.waitForSelector('#eq');
    await p.waitForTimeout(400); assert.equal(await p.locator('#mp').count(), 0, 'não abre sozinho');
    assert.match(await p.locator('#mpBt').innerText(), /Ponto 2/);
    ok('P6 atendimento já salvo abre sem mapa; o botão mostra o ponto');

    // ---------- P2 · arrastar e pinça não põem marcador ----------
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#novo'); await p.click('#novo'); await p.waitForSelector('#mp #mpC img');
    const c = await p.evaluate(() => { const b = document.querySelector('#mpV').getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    const ev = (id, tipo, x, y) => p.evaluate(([id, tipo, x, y]) => document.querySelector('#mpV').dispatchEvent(new PointerEvent(tipo, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: x, clientY: y, bubbles: true })), [id, tipo, x, y]);
    await ev(1, 'pointerdown', c.x - 40, c.y); await ev(2, 'pointerdown', c.x + 40, c.y);
    await ev(1, 'pointermove', c.x - 100, c.y); await ev(2, 'pointermove', c.x + 100, c.y); await ev(1, 'pointerup', c.x - 100, c.y); await ev(2, 'pointerup', c.x + 100, c.y);
    s = await mp(p); assert.ok(s.k > 1.8, 'pinça deu zoom: ' + s.k); assert.equal(s.loc, null, 'pinça não põe marcador'); assert.equal(s.ok, false);
    await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.move(c.x + 60, c.y + 20, { steps: 6 }); await p.mouse.up();
    const s2 = await mp(p); assert.notEqual(s2.tx, s.tx, 'arrastar move a planta'); assert.equal(s2.loc, null, 'arrastar não põe marcador'); assert.equal(s2.ok, false);
    await toca(p, 50, 50); assert.equal((await mp(p)).ok, true, 'um toque simples depois do arrasto põe o marcador');
    await p.click('#mpX'); await p.waitForSelector('#eq'); assert.equal(await p.evaluate(() => AT[AT.length - 1].local), undefined, '✕ fecha sem local e o atendimento fica');
    ok('P2 arrastar e pinça (dois dedos) não põem marcador; zoom e pan funcionam; um toque põe');
    await ctx.close();

    // ---------- P7 · sem mapa ou sem planta nada bloqueia ----------
    const s1 = await novoCel({ mapa: false }); await s1.p.click('#novo'); await s1.p.waitForSelector('#eq');
    assert.equal(await s1.p.locator('#mp').count(), 0); assert.equal(await s1.p.locator('#mpBt').isVisible(), false, 'sem mapa o campo não aparece (sem aviso de erro em cada atendimento)');
    assert.doesNotMatch(await s1.p.locator('body').innerText(), /Mapa indispon/);
    await s1.p.evaluate(() => { location.hash = '#ajustes'; }); await s1.p.waitForSelector('#mapaSt'); assert.match(await s1.p.locator('#mapaSt').innerText(), /pontos do mapa ainda não chegaram/, 'o motivo fica em Ajustes');
    await s1.ctx.close();
    const s3 = await novoCel({ planta: false, estado: { s: 'token', txt: 'o receptor não aceitou o token deste celular. Abra Dados e envio › Configurar backup, digite o token atual e toque em Testar conexão.' } }); await s3.p.click('#novo'); await s3.p.waitForSelector('#eq');
    assert.equal(await s3.p.locator('#mp').count(), 0, 'sem planta o mapa não abre e o atendimento segue');
    await s3.p.click('#mpBt'); await s3.p.waitForFunction(() => [...document.querySelectorAll('.toast')].some(t => /Mapa sem a planta/.test(t.textContent)));
    assert.match(await s3.p.locator('.toast', { hasText: 'Mapa sem a planta' }).first().innerText(), /o receptor não aceitou o token deste celular/);
    assert.equal(await s3.p.locator('#mp').count(), 0);
    assert.ok((await s3.p.evaluate(() => window.__pl.chamadas)).some(c => c[0] === true && c[1] === false), 'ao tocar, tenta baixar a planta na hora (forçando)');
    const s4 = await novoCel({ soForcada: true }); await s4.p.click('#novo'); await s4.p.waitForSelector('#eq');
    await s4.p.click('#mpBt'); await s4.p.waitForSelector('#mp #mpC img'); assert.equal(await s4.p.locator('#mp').count(), 1, 'baixou na hora e abriu o mapa no mesmo toque');
    await s4.ctx.close();
    ok('P7 sem pontos: o botão explica; sem planta: tenta baixar na hora e diz o motivo (ex.: token recusado); se baixa, abre o mapa; nada bloqueia');

    // ---------- P8 · pacote ----------
    const pk = await s3.p.evaluate(() => { const a = AT[0]; const sem = JSON.parse(JSON.stringify(pacote(a))); a.local = { x: 12.3, y: 45.6, ponto: '2', mapaRev: 'm1' }; const com = JSON.parse(JSON.stringify(pacote(a))); delete a.local; return { sem, com, de: JSON.parse(JSON.stringify(pacote(a))) }; });
    assert.equal('local' in pk.sem, false, 'sem local o pacote não tem o campo'); assert.deepEqual(pk.com.local, { x: 12.3, y: 45.6, ponto: '2', mapaRev: 'm1' });
    const { local, ...resto } = pk.com; assert.deepEqual(resto, pk.sem, 'fora o local, o pacote é idêntico'); assert.deepEqual(pk.de, pk.sem);
    ok('P8 pacote do atendimento leva local só quando existe; sem local fica idêntico ao de antes');
    await s3.ctx.close();
    await s3.ctx.close();

    // ---------- Rotina · P9–P13 ----------
    const rot = async (op = {}) => {
      const c = await novoCel(op); await c.p.evaluate(() => { LS.set('tec', 'Técnico Fictício'); location.hash = '#rot'; }); await c.p.waitForSelector('[data-rm]');
      return c;
    };
    // 2.42.0 (pedido do responsável, 21/12/2026): a Rotina registra só fora da máquina; as linhas "na máquina" já gravadas continuam, com o local editável
    const addLinha = (p, eq, min) => p.evaluate(([eq, min, id]) => { const r = rotGarantir(hojeIso()); rotMut(r, x => x.linhas.push({ id, eq, eqn: '', tipo: 'corretiva', min })); render(); return null; }, [eq, min, 'v' + eq]);
    const linhas = p => p.evaluate(() => JSON.parse(JSON.stringify(ROT.flatMap(r => r.linhas))));
    const r1 = await rot();
    assert.equal(await r1.p.locator('#rtipos').count(), 0, 'a Rotina não cria linha "na máquina" (não abre o mapa para isso)');
    await r1.p.click('[data-rcat="oficina"]'); await r1.p.fill('#rIni', '06:00'); await r1.p.click('[data-rm="30"]'); await r1.p.waitForSelector('.rlin');
    assert.equal(await r1.p.locator('#mp').count(), 0, 'atividade fora da máquina nasce sem abrir o mapa, como antes'); assert.equal((await linhas(r1.p)).length, 1);
    await r1.p.evaluate(() => { rotMut(rotAchar(hojeIso()), x => { x.linhas.length = 0; }); render(); });
    await addLinha(r1.p, 'EQ01', 30); await addLinha(r1.p, 'EQ02', 15); await r1.p.waitForSelector('[data-rl="vEQ01"]');
    ok('P9/P10 a Rotina só cria atividade fora da máquina (sem mapa); linhas "na máquina" gravadas antes aparecem com o botão de local');

    await r1.p.click('[data-rl="vEQ01"]'); await r1.p.waitForSelector('#mp #mpC img');
    await r1.p.waitForFunction(() => { const i = document.querySelector('#mpImg'); return i && i.complete && i.naturalWidth > 0; });
    await toca(r1.p, 21, 31); await r1.p.fill('#mpTxt', 'Troquei o selo da Tullip'); await r1.p.click('#mpOk'); await r1.p.waitForSelector('#mp', { state: 'detached' });
    let L1 = await linhas(r1.p); assert.equal(L1[0].local.ponto, '1'); assert.equal(L1[0].local.mapaRev, 'm1'); assert.equal(L1[0].txt, 'Troquei o selo da Tullip');
    assert.match(await r1.p.locator('.rlin').first().innerText(), /Ponto 1/); assert.match(await r1.p.locator('.rlin').first().innerText(), /Troquei o selo/);
    await r1.p.click('[data-rl="vEQ01"]'); await r1.p.waitForSelector('#mp #mpC img');
    assert.equal(await r1.p.locator('#mpTxt').inputValue(), 'Troquei o selo da Tullip'); assert.equal((await mp(r1.p)).ok, true, 'o local atual já vem marcado');
    await toca(r1.p, 68, 58); await r1.p.fill('#mpTxt', 'Ajuste na seladora'); await r1.p.click('#mpOk'); await r1.p.waitForSelector('#mp', { state: 'detached' });
    L1 = await linhas(r1.p); assert.equal(L1[0].local.ponto, '2'); assert.equal(L1[0].txt, 'Ajuste na seladora'); assert.equal(L1[0].eq, 'EQ01', 'o equipamento da linha não muda');
    await r1.p.click('[data-rl="vEQ01"]'); await r1.p.waitForSelector('#mp #mpC img'); await r1.p.click('#mpX'); await r1.p.waitForSelector('#mp', { state: 'detached' });
    assert.equal((await linhas(r1.p))[0].local.ponto, '2', '✕ na edição não muda nada');
    ok('P11 o 📍 da linha reabre o mapa com o local e o texto atuais; muda o local e o texto; ✕ não muda nada');

    const pr = await r1.p.evaluate(() => { const r = ROT[0], c = JSON.parse(JSON.stringify(MM.pacoteRotina(r, CFG))); return { l: c.l }; });
    assert.deepEqual(pr.l[0].local && Object.keys(pr.l[0].local).sort(), ['mapaRev', 'ponto', 'x', 'y']); assert.equal(pr.l[0].txt, 'Ajuste na seladora');
    assert.equal('local' in pr.l[1], false); assert.equal('txt' in pr.l[1], false, 'linha sem local nem texto: pacote idêntico ao de antes');
    assert.deepEqual(Object.keys(pr.l[1]).sort(), ['atId', 'eq', 'eqn', 'id', 'min', 'tipo']);
    ok('P13 pacote da rotina leva local e txt só nas linhas que têm');
    await r1.ctx.close();

    const r2 = await rot({ mapa: false });
    await addLinha(r2.p, 'EQ01', 30); await r2.p.waitForFunction(() => ROT.flatMap(r => r.linhas).length === 1);
    assert.equal(await r2.p.locator('#mp').count(), 0); assert.equal(await r2.p.locator('[data-rl]').count(), 0, 'sem mapa não há botão de local');
    ok('P12 sem mapa não há botão de local na linha da Rotina, como antes');
    await r2.ctx.close();

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo: ' + externos.join(' | '));
    ok('sem erro de JavaScript e sem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
