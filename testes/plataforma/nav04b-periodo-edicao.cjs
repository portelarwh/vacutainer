// NAV-04-B (coordenação, 22/12/2026): o período novo da casca chega com um campo de lançamento da Produção em edição (número digitado e
// não confirmado). O período fica pendente: a tela não muda de dia no meio da digitação e o número é gravado no dia que estava na tela.
// Quando a edição acaba (Tab ou Escape), o período novo é aplicado. Ações por clique e teclado; a virada do dia vem do relógio, com a
// casca reagindo sozinha. Pasta fictícia em OPFS, dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, arquivo, erros }) => {
  const f = A.f;
  const base = () => arquivo('oee-vacutainer-base.json');
  const hora = async (dia, id) => { const d = (await base()).productionDays.find(x => x.date === dia); return d ? d.shifts.flatMap(s => s.intervals).find(i => i.id === id)?.good : undefined; };
  const quieto = () => f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async () => { await f.evaluate(() => Store.flush().catch(() => { })); await quieto(); };
  const estado = () => f.evaluate(() => ({ rota: App.route, dia: App.sel.date, ate: App.filters.to, foco: document.activeElement?.dataset?.good || '', valor: document.activeElement?.value }));
  /* a casca vê o dia novo no próximo redesenho dela (a releitura de 60 s ou outro evento: o pulo da meia-noite não muda) e manda o período.
     O teste só observa a chegada (vacPagina.periodo), sem mexer no período da Produção. */
  await f.evaluate(() => { const o = vacPagina.periodo; vacPagina.periodo = c => { window.__periodoCasca = c; return o(c); }; });
  const virar = async (iso, dia) => { await A.clock.setFixedTime(new Date(iso)); await f.waitForFunction(d => window.__periodoCasca?.to === d, dia, { timeout: 90000 }); await A.waitForTimeout(500); };

  await A.bringToFront();
  const hoje = await f.evaluate(() => vacHoje()); assert.equal(hoje, '2026-11-15', 'o dia da planta no começo: ' + hoje);
  const t = await f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  for (let i = 0; i < 3; i++) { if (await f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t)) break; await f.click(`[data-trturno="${t}"]`); await f.waitForTimeout(300); }
  const ids = await f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const dia = await f.evaluate(() => App.sel.date), g = id => `input[data-good="${id}"]`;
  const voltarAoDia = async () => {   /* "Dia anterior" do Lançamento até o dia 15 e o turno aberto */
    for (let i = 0; i < 6 && await f.evaluate(() => App.sel.date) !== dia; i++) { await f.locator('[data-dnav="-1"]:visible').first().click(); await f.waitForTimeout(400); }
    assert.equal(await f.evaluate(() => App.sel.date), dia, 'de volta ao dia ' + dia);
    for (let i = 0; i < 3; i++) { if (await f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t)) break; await f.click(`[data-trturno="${t}"]`); await f.waitForTimeout(300); }
  };
  assert.equal(dia, '2026-11-15');

  // 1. digitando quando o dia vira: a tela fica no dia; Tab grava no dia da tela; depois o período novo é aplicado
  await f.click(g(ids[0])); await A.keyboard.press('Control+A'); await A.keyboard.type('17');
  await virar('2026-11-16T00:00:40-03:00', '2026-11-16');
  const durante = await estado();
  assert.deepEqual([durante.rota, durante.dia, durante.foco, durante.valor], ['launch', dia, ids[0], '17'], 'durante a digitação a tela não muda de dia: ' + JSON.stringify(durante));
  await A.keyboard.press('Tab'); await A.waitForTimeout(800); await grava();
  assert.equal(await hora(dia, ids[0]), 17000, 'o número digitado foi gravado no dia que estava na tela (' + dia + ')');
  await f.waitForFunction(() => App.sel.date === '2026-11-16', null, { timeout: 10000 });
  const depois = await estado();
  assert.deepEqual([depois.rota, depois.dia, depois.ate], ['launch', '2026-11-16', '2026-11-16'], 'ao sair do campo, o período novo é aplicado: ' + JSON.stringify(depois));
  console.log('ok digitando na virada do dia: a tela fica no dia; Tab grava no dia da tela; depois o período novo chega');

  // 2. Escape: o digitado é desfeito e o período novo é aplicado; nada gravado
  await voltarAoDia();
  const h1 = await hora(dia, ids[1]);
  await f.click(g(ids[1])); await A.keyboard.press('Control+A'); await A.keyboard.type('29');
  await virar('2026-11-17T00:00:40-03:00', '2026-11-17');
  const d2 = await estado();
  assert.deepEqual([d2.dia, d2.foco, d2.valor], [dia, ids[1], '29'], 'durante a digitação a tela não muda de dia: ' + JSON.stringify(d2));
  await A.keyboard.press('Escape'); await f.waitForFunction(() => App.sel.date === '2026-11-17', null, { timeout: 10000 }); await grava();
  assert.equal(await hora(dia, ids[1]), h1, 'Escape: nada gravado');
  console.log('ok Escape: o digitado é desfeito, nada é gravado e o período novo chega');
  // 3. período pendente e outro período escolhido na Visão da linha: o escolhido vale; o pendente, mais velho, não volta ao sair do campo
  await voltarAoDia();
  await f.click(g(ids[2])); await A.keyboard.press('Control+A'); await A.keyboard.type('33');
  await virar('2026-11-18T00:00:40-03:00', '2026-11-18');
  assert.equal((await estado()).dia, dia, 'pendente durante a digitação');
  await A.click('a.brand'); await A.waitForTimeout(2500);
  await A.locator('.period-presets button', { hasText: 'Ontem' }).click(); await A.waitForTimeout(1000);
  await A.locator('nav a, nav button', { hasText: 'Produção' }).first().click(); await A.waitForTimeout(4000);
  await A.locator('.module-tabs button', { hasText: 'Lançamento' }).first().click(); await A.waitForTimeout(4000);
  const d3 = await estado();
  assert.deepEqual([d3.rota, d3.dia, d3.ate], ['launch', '2026-11-17', '2026-11-17'], 'volta com o período Ontem: ' + JSON.stringify(d3));
  await f.click('body', { position: { x: 5, y: 5 } }); await A.keyboard.press('Tab'); await A.waitForTimeout(1500);
  const d3b = await estado();
  assert.deepEqual([d3b.dia, d3b.ate], ['2026-11-17', '2026-11-17'], 'o período pendente da virada não passa por cima do escolhido: ' + JSON.stringify(d3b));
  await A.waitForTimeout(15500);
  assert.deepEqual(Object.values(await estado()).slice(1, 3), ['2026-11-17', '2026-11-17'], 'nem 15 s depois');
  console.log('ok período escolhido depois de um pendente: vale o escolhido, o pendente não volta');
  assert.deepEqual(erros.A, []);
  console.log('sem erro de JavaScript');
}, { relogio: '2026-11-15T23:58:30-03:00' }   /* fuso da planta no cadastro fictício: America/Sao_Paulo */);
