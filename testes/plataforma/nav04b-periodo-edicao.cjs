// NAV-04-B: o período novo da casca chega com um campo da Produção em uso. Enquanto o foco está num campo (digitado ou não), o período fica
// pendente, sem prazo: a tela não muda de dia, o que se digita é gravado no dia que estava na tela e o período entra quando o foco sai dos
// campos. Casos da devolução do juiz da coordenação (22/12/2026), cada um vermelho no código devolvido (9300296):
//  2. observação do dia pela metade, 20 s parado com o campo aberto: antes o prazo de 15 s trocava o dia, o foco voltava na observação do dia
//     novo (data-fk igual em todos os dias), o dia 15 ficava sem o texto e o dia novo recebia só o fim;
//  3. campo com foco e sem tecla: antes o dia trocava e o que se digitava ia para o dia novo sem aviso;
//  5. dia aberto pelo endereço (#dia=, gráfico da Visão da linha): antes era trocado na virada.
// Ações por clique e teclado; a virada do dia vem do relógio e a casca reage sozinha. Pasta fictícia em OPFS, dados fictícios.
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, arquivo, erros }) => {
  const f = A.f;
  const base = () => arquivo('oee-vacutainer-base.json');
  const diaB = async d => (await base()).productionDays.find(x => x.date === d);
  const hora = async (dia, id) => { const d = await diaB(dia); return d ? d.shifts.flatMap(s => s.intervals).find(i => i.id === id)?.good : undefined; };
  const quieto = () => f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async () => { await f.evaluate(() => Store.flush().catch(() => { })); await quieto(); };
  const estado = () => f.evaluate(() => ({ rota: App.route, dia: App.sel.date, ate: App.filters.to, foco: document.activeElement?.dataset?.good || document.activeElement?.dataset?.dayf || '', valor: document.activeElement?.value }));
  const fora = () => f.click('body', { position: { x: 5, y: 5 } });
  /* a casca vê o dia novo no próximo redesenho dela (a releitura de 60 s ou outro evento: o pulo da meia-noite não muda) e manda o período.
     O teste só observa a chegada (vacPagina.periodo), sem mexer no período da Produção. */
  await f.evaluate(() => { const o = vacPagina.periodo; vacPagina.periodo = (c, h) => { window.__periodoCasca = c; return o(c, h); }; });
  /* virada: por padrão a casca é avisada pelo evento de foco da janela (CTRP-05: relê em até 1,5 s, sem tirar o foco do campo); com real, espera a
     releitura de 1 min de verdade (o caso 1 fica assim, com a virada em tempo real) */
  const virar = async (iso, dia, real) => { await A.clock.setFixedTime(new Date(iso)); if (!real) await A.evaluate(() => window.dispatchEvent(new Event('focus'))); await f.waitForFunction(d => window.__periodoCasca?.to === d, dia, { timeout: 90000 }); await A.waitForTimeout(500); };

  await A.bringToFront();
  /* sessão de teste longa: o relógio anda vários dias (a ajuda prod-estacoes entra com 1 h, como no uso real) */
  await A.evaluate(() => { const k = 'vac.app.' + vacAppHost.scope + '.vac.sessao'; localStorage.setItem(k, JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); });
  await f.evaluate(() => { localStorage.setItem('vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 30 * 864e5 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); });
  const hoje = await f.evaluate(() => vacHoje()); assert.equal(hoje, '2026-11-15', 'o dia da planta no começo: ' + hoje);
  const t = await f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  const turno = () => f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
  const abrirTurno = async () => { const t = await turno(); if (!t) return; for (let i = 0; i < 3; i++) { if (await f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t)) break; await f.click(`[data-trturno="${t}"]`); await f.waitForTimeout(300); } };
  const horas = async () => { const t = await turno(); return f.evaluate(t => [...document.querySelectorAll(t ? `section.tl[data-tl="${t}"] input[data-good]` : 'input[data-good]')].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t); };
  await abrirTurno();
  const ids = await f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const dia = await f.evaluate(() => App.sel.date), g = id => `input[data-good="${id}"]`;
  const irAoDia = async d => {   /* "Dia anterior" / "Próximo dia" do Lançamento até o dia pedido e o turno aberto */
    for (let i = 0; i < 12 && await f.evaluate(() => App.sel.date) !== d; i++) { const s = await f.evaluate(d => App.sel.date > d ? '-1' : '1', d); await A.evaluate(() => window.scrollTo(0, 0));   /* o dia vazio encolhe a página e a rolagem recua: com a máquina lenta, o clique calculado antes caía na barra fixa da casca ("Voltar") e saía do Lançamento */
      await f.locator(`[data-dnav="${s}"]:visible`).first().click(); await f.waitForTimeout(400); }
    assert.equal(await f.evaluate(() => App.sel.date), d, 'no dia ' + d);
    await abrirTurno();
  };
  const nota = async () => { const i = await f.evaluate(() => [...document.querySelectorAll('textarea[data-dayf="note"]')].findIndex(e => e.offsetParent)); assert.ok(i >= 0, 'observação do dia na tela'); return f.locator('textarea[data-dayf="note"]').nth(i); };
  assert.equal(dia, '2026-11-15');

  /* CONTRAPROVA=1: um caso que falha é registrado e o teste segue para o próximo (usado para mostrar cada caso vermelho no código antigo) */
  const falhas = [];
  const SO = (process.env.CASOS || '').split(',').filter(Boolean);   /* CASOS=7,8: só esses casos (o preparo vai junto com o 2) */
  const caso = async (nome, fn) => { const t0 = Date.now(); try { return await caso0(nome, fn); } finally { if (process.env.TEMPOS) console.log('tempo', nome.slice(0, 30), Math.round((Date.now() - t0) / 1000) + ' s'); } };
  const caso0 = async (nome, fn) => { const n = nome === 'preparo' ? '2' : nome.split('.')[0]; if (SO.length && !SO.includes(n)) return; try { await fn(); } catch (e) { if (!process.env.CONTRAPROVA) throw e; falhas.push(nome); console.log('FALHOU ' + nome + ': ' + String(e.message).split('\n')[0]); await A.keyboard.press('Escape').catch(() => { }); await fora().catch(() => { }); await A.waitForTimeout(1500); } };
  // 1. número digitado quando o dia vira: a tela fica no dia; Tab grava no dia da tela; com o foco fora dos campos, o período novo entra
  await caso('1. número digitado quando o dia vira', async () => {
    await f.click(g(ids[0])); await A.keyboard.press('Control+A'); await A.keyboard.type('17');
    await virar('2026-11-16T00:00:40-03:00', '2026-11-16', true);   /* tempo real: a releitura de 1 min da casca */
    const d1 = await estado();
    assert.deepEqual([d1.rota, d1.dia, d1.foco, d1.valor], ['launch', dia, ids[0], '17'], 'durante a digitação a tela não muda de dia: ' + JSON.stringify(d1));
    await A.keyboard.press('Tab'); await A.waitForTimeout(800); await grava();
    assert.equal(await hora(dia, ids[0]), 17000, 'o número digitado foi gravado no dia que estava na tela (' + dia + ')');
    await fora(); await f.waitForFunction(() => App.sel.date === '2026-11-16', null, { timeout: 10000 });
    assert.deepEqual(Object.values(await estado()).slice(0, 3), ['launch', '2026-11-16', '2026-11-16'], 'sem foco num campo, o período novo entra');
    console.log('ok número digitado na virada: a tela fica no dia; Tab grava no dia da tela; o período entra depois');
  });

  // preparo: o dia 17 já existe (o juiz reproduziu com o dia novo criado)
  let nota17 = '';
  await caso('preparo', async () => {
    await irAoDia('2026-11-17');
    await f.locator('#main button:visible', { hasText: 'Criar lançamento do dia' }).first().click(); await f.waitForTimeout(800); await abrirTurno();
    const ids17 = await horas(); assert.ok(ids17.length, 'horas do dia 17: ' + ids17.length);
    await f.click(g(ids17[0])); await A.keyboard.press('Control+A'); await A.keyboard.type('5'); await A.keyboard.press('Enter'); await fora(); await grava();
    assert.ok(await diaB('2026-11-17'), 'dia 17 criado');
    nota17 = (await diaB('2026-11-17')).note || '';
  });

  // 2. observação pela metade, 20 s parado com o campo aberto, depois continua e Tab: o texto inteiro fica no dia da tela
  await caso('2. observação pela metade, 20 s parado com o campo aberto, depois continua e Tab', async () => {
    await irAoDia(dia);
    const n15 = await nota(); await n15.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('Troca de f');
    await virar('2026-11-17T00:00:40-03:00', '2026-11-17');
    await A.waitForTimeout(20000);
    const d2 = await estado();
    assert.deepEqual([d2.dia, d2.foco, d2.valor], [dia, 'note', 'Troca de f'], 'depois de 20 s com o campo aberto a tela continua no dia: ' + JSON.stringify(d2));
    await A.keyboard.type('ormato'); await A.keyboard.press('Tab'); await A.waitForTimeout(800); await grava();
    assert.equal((await diaB(dia)).note, 'Troca de formato', 'o texto inteiro foi gravado no dia que estava na tela');
    assert.equal((await diaB('2026-11-17')).note || '', nota17, 'o dia novo não recebeu parte do texto');
    await fora(); await f.waitForFunction(() => App.sel.date === '2026-11-17', null, { timeout: 10000 });
    console.log('ok observação pela metade, 20 s parado: nada vai para o dia novo; o período entra quando o foco sai');
  });

  // 3. campo com foco e sem tecla quando o dia vira: a tela espera; o que se digita depois vai para o dia da tela
  await caso('3. campo com foco e sem tecla quando o dia vira', async () => {
    await irAoDia(dia);
    await f.click(g(ids[3]));
    await virar('2026-11-18T00:00:40-03:00', '2026-11-18');
    await A.waitForTimeout(2000);
    const d3 = await estado();
    assert.deepEqual([d3.dia, d3.foco], [dia, ids[3]], 'com o foco no campo a tela não muda de dia: ' + JSON.stringify(d3));
    await A.keyboard.press('Control+A'); await A.keyboard.type('44'); await A.keyboard.press('Tab'); await A.waitForTimeout(800); await grava();
    assert.equal(await hora(dia, ids[3]), 44000, 'gravado no dia da tela');
    assert.ok(!(await diaB('2026-11-18')), 'nada criado no dia novo');
    await fora(); await f.waitForFunction(() => App.sel.date === '2026-11-18', null, { timeout: 10000 });
    console.log('ok campo com foco e sem tecla: a tela espera e grava no dia da tela');
  });

  // 4. Escape: o digitado é desfeito; o período entra quando o foco sai; nada gravado
  await caso('4. Escape', async () => {
    await irAoDia(dia);
    const h1 = await hora(dia, ids[1]);
    await f.click(g(ids[1])); await A.keyboard.press('Control+A'); await A.keyboard.type('29');
    await virar('2026-11-19T00:00:40-03:00', '2026-11-19');
    assert.equal((await estado()).dia, dia, 'durante a digitação a tela não muda de dia');
    await A.keyboard.press('Escape'); await fora(); await f.waitForFunction(() => App.sel.date === '2026-11-19', null, { timeout: 10000 }); await grava();
    assert.equal(await hora(dia, ids[1]), h1, 'Escape: nada gravado');
    console.log('ok Escape: nada gravado; o período entra quando o foco sai');
  });

  // 5. dia aberto pelo endereço (gráfico da Visão da linha, #dia=): a virada não o troca
  await caso('5. dia aberto pelo endereço (gráfico da Visão da linha, #dia=)', async () => {
    await A.evaluate(d => { location.hash = '#/oee?rota=' + encodeURIComponent('#dia=' + d); }, dia);
    await f.waitForFunction(d => App.route === 'launch' && App.sel.date === d, dia, { timeout: 20000 }); await A.waitForTimeout(2500);
    await virar('2026-11-20T00:00:40-03:00', '2026-11-20');
    await A.waitForTimeout(1500);
    const d5 = await estado();
    assert.deepEqual([d5.rota, d5.dia, d5.ate], ['launch', dia, '2026-11-20'], 'o dia aberto pelo endereço continua; o período da casca chega: ' + JSON.stringify(d5));
    console.log('ok dia aberto pelo endereço (#dia=) continua na virada');
  });

  // 6. período pendente e outro período escolhido na Visão da linha: vale o escolhido; o pendente, mais velho, não volta
  await caso('6. período pendente e outro período escolhido na Visão da linha', async () => {
    await A.locator('.module-tabs button', { hasText: 'Lançamento' }).first().click(); await A.waitForTimeout(3000);
    await irAoDia(dia);
    await f.click(g(ids[2])); await A.keyboard.press('Control+A'); await A.keyboard.type('33');
    await virar('2026-11-21T00:00:40-03:00', '2026-11-21');
    assert.equal((await estado()).dia, dia, 'pendente durante a digitação');
    await A.click('a.brand'); await A.waitForTimeout(2500);
    await A.locator('.period-presets button', { hasText: 'Ontem' }).click(); await A.waitForTimeout(1000);
    await A.locator('nav a, nav button', { hasText: 'Produção' }).first().click(); await A.waitForTimeout(4000);
    await A.locator('.module-tabs button', { hasText: 'Lançamento' }).first().click(); await A.waitForTimeout(4000);
    const d6 = await estado();
    assert.deepEqual([d6.rota, d6.dia, d6.ate], ['launch', '2026-11-20', '2026-11-20'], 'volta com o período Ontem: ' + JSON.stringify(d6));
    await fora(); await A.keyboard.press('Tab'); await A.waitForTimeout(3000);
    assert.deepEqual(Object.values(await estado()).slice(1, 3), ['2026-11-20', '2026-11-20'], 'o período pendente da virada não passa por cima do escolhido');
    console.log('ok período escolhido depois de um pendente: vale o escolhido, o pendente não volta');
  });

  // 7. a casca repõe a mesma aba com um período novo no meio da digitação (é o que ela faz quando a pasta reconecta): a tela espera
  await caso('7. a casca repõe a mesma aba com um período novo no meio da digitação (é o que ela faz quando a pasta reconecta)', async () => {
    await irAoDia(dia);
    const id7 = ids[5];
    await f.click(g(id7)); await A.keyboard.press('Control+A'); await A.keyboard.type('61');
    await f.evaluate(() => vacPagina.ir('launch', '', { from: '2026-11-01', to: '2026-11-21', turno: '' }));
    await A.waitForTimeout(1000);
    const d7 = await estado();
    assert.deepEqual([d7.dia, d7.foco, d7.valor], [dia, id7, '61'], 'a aba reposta no meio da digitação não troca o dia: ' + JSON.stringify(d7));
    await A.keyboard.press('Tab'); await A.waitForTimeout(800); await grava();
    assert.equal(await hora(dia, id7), 61000, 'gravado no dia da tela');
    await fora(); await f.waitForFunction(() => App.sel.date === '2026-11-21', null, { timeout: 10000 });
    console.log('ok aba reposta pela casca no meio da digitação: a tela espera e grava no dia da tela');
  });

  // 8. volta rápida ao módulo (repetição adiada em 40 ms) seguida de período novo: o período novo vale
  await caso('8. volta rápida ao módulo (repetição adiada em 40 ms) seguida de período novo', async () => {
    await fora();
    const fim = await f.evaluate(async () => {
      const a = { from: '2026-11-01', to: '2026-11-21', turno: '' }, b = { from: '2026-11-01', to: '2026-11-22', turno: '' };
      vacPagina.ir('launch', '', a); vacPagina.ir('launch', '', a); vacPagina.periodo(b);
      await new Promise(r => setTimeout(r, 300)); return [App.filters.to, App.sel.date];
    });
    assert.deepEqual(fim, ['2026-11-22', '2026-11-22'], 'a repetição adiada não devolve o período velho: ' + JSON.stringify(fim));
    console.log('ok repetição adiada de 40 ms não devolve o período velho');
  });

  if (falhas.length) throw new Error('casos vermelhos: ' + falhas.join(' | '));
  assert.deepEqual(erros.A, []);
  console.log('sem erro de JavaScript');
}, { relogio: '2026-11-15T23:58:30-03:00' }   /* fuso da planta no cadastro fictício: America/Sao_Paulo */);
