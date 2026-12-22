// PROD-CONF (juiz da coordenação, 22/12/2026): campo de lançamento em edição em duas estações, por teclado e clique.
// Enter: três horas seguidas, o foco desce a cada Enter e nenhum aviso de "outra estação" aparece sem outra estação.
// (A) número pela metade: a tela não se redesenha enquanto se digita; nada é gravado até a pessoa confirmar.
// (B) a outra estação gravou no mesmo campo: confirmar não passa por cima em silêncio; aviso com os dois valores.
// (C) sair com Tab num campo mudado pela outra: aviso e a tela volta ao gravado; Enter de novo grava o digitado.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(700); };
  const base = () => arquivo('oee-vacutainer-base.json');
  const hora = async id => (await base()).productionDays.flatMap(d => d.shifts.flatMap(s => s.intervals)).find(i => i.id === id).good;
  const avisos = p => p.f.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent));
  const limpaAvisos = p => p.f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
  const abrirTurno = async p => { const t = await p.f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno)[0]);
    for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return t; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } return t; };
  await A.bringToFront();
  const t = await abrirTurno(A); await abrirTurno(B);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  assert.ok(ids.length >= 8, 'horas do turno: ' + ids.length);
  const g = id => `input[data-good="${id}"]`, dia = await A.f.evaluate(() => curDay().id);

  // Enter: três horas seguidas
  await limpaAvisos(A); await A.f.click(g(ids[0]));
  const focos = [];
  for (const v of ['21', '22', '23']) { await A.keyboard.press('Control+A'); await A.keyboard.type(v); await A.keyboard.press('Enter'); await A.f.waitForTimeout(700); focos.push(await A.f.evaluate(() => document.activeElement.dataset.good || '')); }
  assert.deepEqual(focos, [ids[1], ids[2], ids[3]], 'o foco desce uma hora a cada Enter');
  assert.deepEqual((await avisos(A)).filter(x => /Outra estação|enquanto você digitava/.test(x)), [], 'nenhum aviso de outra estação sem outra estação');
  await A.keyboard.press('Escape'); await A.f.click('body', { position: { x: 5, y: 5 } }); await grava(A);
  assert.deepEqual([await hora(ids[0]), await hora(ids[1]), await hora(ids[2])], [21000, 22000, 23000], 'as três horas gravadas');
  console.log('ok Enter em três horas seguidas: foco desce, nenhum aviso falso');

  // (A) número pela metade: A digita "3" (ia digitar 38); B muda OUTRA hora; A relê
  await reler(B); await reler(A);
  const x = ids[4], x0 = await hora(x);
  await A.f.click(g(x)); await A.keyboard.press('Control+A'); await A.keyboard.type('3');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 31000), [dia, ids[5]]); await grava(B);
  await reler(A);
  assert.equal(await A.f.evaluate(id => curDay().shifts.flatMap(s => s.intervals).find(i => i.id === id).good, ids[5]), 31000, 'A releu a mudança de B');
  assert.equal(await A.f.inputValue(g(x)), '3', 'o campo continua com o que está sendo digitado');
  await grava(A); assert.equal(await hora(x), x0, 'o número pela metade não foi gravado');
  await A.keyboard.type('8'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(500); await grava(A);
  assert.equal(await hora(x), 38000, 'confirmado, grava o número inteiro');
  console.log('ok número pela metade: a releitura não redesenha nem grava; o Enter grava o número inteiro');

  // (A) observação do dia pela metade
  await reler(B); await reler(A);
  const nota = 'textarea[data-dayf="note"]';
  const nVis = await A.f.evaluate(s => [...document.querySelectorAll(s)].findIndex(e => e.offsetParent), nota); assert.ok(nVis >= 0, 'observação do dia na tela');
  const notaA = A.f.locator(nota).nth(nVis), nota0 = (await base()).productionDays.find(d => d.id === dia).note || '';
  await notaA.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('Troca de f');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 32000), [dia, ids[5]]); await grava(B); await reler(A);
  assert.equal(await notaA.inputValue(), 'Troca de f', 'a observação continua com o que está sendo digitado');
  await grava(A); assert.equal((await base()).productionDays.find(d => d.id === dia).note || '', nota0, 'a observação pela metade não foi gravada');
  await A.keyboard.type('ormato'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(500); await grava(A);
  assert.equal((await base()).productionDays.find(d => d.id === dia).note, 'Troca de formato', 'ao sair, grava o texto inteiro');
  console.log('ok observação do dia pela metade: nada gravado até sair do campo');

  // (B) observação do dia mudada pela outra estação enquanto A digita
  await reler(B); await reler(A); await limpaAvisos(A);
  await notaA.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('nota de A');
  await B.f.evaluate(d => Actions.setDayField(d, 'note', 'nota de B'), dia); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
  let av = (await avisos(A)).filter(x => /Outra estação gravou/.test(x)).pop() || '';
  assert.match(av, /nota de B/, 'aviso com o valor da outra estação: ' + av); assert.match(av, /nota de A/, 'aviso com o valor digitado: ' + av);
  assert.equal((await base()).productionDays.find(d => d.id === dia).note, 'nota de B', 'nada gravado por cima');
  await A.f.waitForTimeout(7500); await reler(A);   /* o aviso já sumiu e a tela se redesenhou */
  assert.equal((await avisos(A)).filter(x => /Outra estação gravou/.test(x)).length, 0, 'o aviso já sumiu');
  assert.equal(await notaA.inputValue(), 'nota de A', 'o digitado continua no campo depois que o aviso some');
  assert.ok(await notaA.evaluate(e => e.classList.contains('nao-gravado')), 'marcado como não gravado');
  assert.equal((await base()).productionDays.find(d => d.id === dia).note, 'nota de B', 'e nada foi gravado');
  await notaA.click(); await A.keyboard.press('Escape'); await A.f.waitForTimeout(300);
  assert.equal(await notaA.inputValue(), 'nota de B', 'Esc volta ao gravado');
  await A.f.click('body', { position: { x: 5, y: 5 } }); await reler(A);
  assert.equal(await notaA.inputValue(), 'nota de B', 'depois do Esc, o redesenho não repõe o digitado');
  console.log('ok observação do dia: aviso com os dois valores, nada por cima; o digitado fica no campo até Esc');

  // (B) scrap do dia
  await B.f.evaluate(d => Actions.setScrapMode(d, 'day'), dia); await grava(B); await reler(A); await A.f.waitForTimeout(400);
  const sd = '[data-dayscrap]'; assert.ok(await A.f.locator(sd).first().isVisible(), 'scrap do dia na tela');
  await limpaAvisos(A); await A.f.locator(sd).first().click(); await A.keyboard.press('Control+A'); await A.keyboard.type('250');
  await B.f.evaluate(d => Actions.setDayField(d, 'scrapDay', 400), dia); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
  av = (await avisos(A)).filter(x => /Outra estação gravou/.test(x)).pop() || '';
  assert.match(av, /Scrap do dia/, 'aviso no scrap do dia: ' + av);
  assert.equal((await base()).productionDays.find(d => d.id === dia).scrapDay, 400, 'scrap do dia de B fica');
  await A.f.waitForTimeout(7500); await reler(A);
  assert.equal(await A.f.locator(sd).first().inputValue(), '250', 'o digitado continua no campo depois que o aviso some');
  await A.f.locator(sd).first().click(); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal((await base()).productionDays.find(d => d.id === dia).scrapDay, 250, 'Enter no campo reposto grava o digitado');
  console.log('ok scrap do dia: aviso com os dois valores, o de B fica; o digitado fica no campo e o Enter grava');
  await B.f.evaluate(d => Actions.setScrapMode(d, 'shift'), dia); await grava(B); await reler(A);

  // (C) hora mudada pela outra: sair com Tab avisa e volta ao gravado
  await reler(B); await reler(A); await abrirTurno(A); await limpaAvisos(A);
  const y = ids[6];
  await A.f.click(g(y)); await A.keyboard.press('Control+A'); await A.keyboard.type('7');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 44000), [dia, y]); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
  av = (await avisos(A)).filter(x => /Outra estação gravou/.test(x)).pop() || '';
  assert.match(av, /44/, 'aviso com o valor de B: ' + av); assert.match(av, /\b7\b/, 'aviso com o digitado: ' + av);
  assert.equal(await hora(y), 44000, 'sair com Tab não grava por cima');
  await A.f.waitForTimeout(7500); await reler(A);
  assert.equal(await A.f.inputValue(g(y)), '7', 'o digitado continua no campo depois que o aviso some');
  assert.ok(await A.f.locator(g(y)).evaluate(e => e.classList.contains('nao-gravado')), 'marcado como não gravado');
  assert.equal(await hora(y), 44000, 'e nada foi gravado');
  await A.f.click(g(y)); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(y), 7000, 'Enter no campo reposto grava o digitado');
  await reler(A); assert.equal(await A.f.locator(g(y)).evaluate(e => e.classList.contains('nao-gravado')), false, 'gravado, deixa de ser marcado');
  await A.keyboard.press('Escape'); await A.f.click('body', { position: { x: 5, y: 5 } });
  console.log('ok sair com Tab de uma hora mudada pela outra: aviso; o digitado fica no campo e o Enter grava');

  // (C) Enter avisa; Enter de novo grava o digitado (aviso não é suprimido na 2ª vez)
  for (const [k, vB, vA] of [[7, 55000, '9'], [7, 66000, '8']]) {
    const z = ids[k]; await reler(B); await reler(A); await limpaAvisos(A);
    await A.f.click(g(z)); await A.keyboard.press('Control+A'); await A.keyboard.type(vA);
    await B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, z, vB]); await grava(B); await reler(A);
    await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
    av = (await avisos(A)).filter(x => /Outra estação gravou/.test(x)).pop() || '';
    assert.match(av, new RegExp(String(vB / 1000)), 'aviso no 1º Enter: ' + av);
    assert.equal(await hora(z), vB, 'o 1º Enter não grava por cima');
    assert.equal(await A.f.evaluate(() => document.activeElement.dataset.good), z, 'o foco fica no campo');
    await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
    assert.equal(await hora(z), +vA * 1000, 'o 2º Enter grava o digitado');
  }
  console.log('ok Enter com a hora mudada pela outra: avisa; o 2º Enter grava; o aviso volta na vez seguinte');
  // // juiz por clique (2ª rodada)
  // (Enter com o mesmo valor que a outra gravou) o foco desce e a tela se atualiza
  { const z = ids[1], z2 = ids[2]; await reler(B); await reler(A); await limpaAvisos(A);
    await A.f.click(g(z)); await A.keyboard.press('Control+A'); await A.keyboard.type('47');
    await B.f.evaluate(([d, a, b]) => { Actions.setIv(d, a, 'good', 47000); Actions.setIv(d, b, 'good', 46000); }, [dia, z, z2]); await grava(B); await reler(A);
    await A.keyboard.press('Enter'); await A.f.waitForTimeout(700);
    assert.equal(await A.f.evaluate(() => document.activeElement.dataset.good || ''), z2, 'o Enter com o mesmo valor desce para a hora seguinte');
    assert.equal(await A.f.inputValue(g(z2)), '46', 'a tela se atualiza com o que a outra gravou');
    assert.deepEqual((await avisos(A)).filter(x => /Outra estação/.test(x)), [], 'sem aviso: o valor é o mesmo');
    await A.keyboard.press('Escape'); await A.f.click('body', { position: { x: 5, y: 5 } });
    console.log('ok Enter com o mesmo valor que a outra estação gravou: o foco desce e a tela se atualiza'); }

  // (campo que não é de lançamento) com foco e texto, a releitura redesenha na hora
  { await reler(B); await reler(A);
    const outro = await A.f.evaluate(() => { const e = [...document.querySelectorAll('#main input')].find(i => i.offsetParent && !i.disabled && (!i.checkVisibility || i.checkVisibility({ visibilityProperty: true })) && i.getBoundingClientRect().width > 0 && i.getBoundingClientRect().height > 0 && /^(text|search|)$/.test(i.getAttribute('type') || '') && !i.matches('[data-good],[data-tttot],[data-lancdia],[data-dayf],[data-psf],[data-dayscrap]' + (typeof CAMPOS_RASCUNHO === 'undefined' ? '' : ',' + CAMPOS_LANC + ',' + CAMPOS_RASCUNHO))); if (!e) { /* 3.2.173: os campos de formulário da tela (hora extra, segurança e qualidade) também esperam; sem outro campo visível, um campo
      de busca simples no topo da tela faz o papel (o redesenho o recria vazio) */ const t = document.createElement('input'); t.type = 'search'; t.dataset.juiz = '1'; t.setAttribute('aria-label', 'busca'); document.getElementById('main').prepend(t); return '[data-juiz="1"]'; } e.dataset.juiz = '1'; return '[data-juiz="1"]'; });
    assert.ok(outro, 'há um campo que não é de lançamento na tela');
    await A.f.click(outro); await A.keyboard.press('End'); await A.keyboard.type('9');
    await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 33000), [dia, ids[5]]); await grava(B); await reler(A);
    assert.equal(await A.f.evaluate(() => App.renderAdiado), false, 'o redesenho não fica preso');
    assert.equal(await A.f.inputValue(g(ids[5])), '33', 'a tela mostra o que a outra gravou');
    await A.keyboard.press('Escape'); await A.f.click('body', { position: { x: 5, y: 5 } }); await A.f.waitForTimeout(300);
    console.log('ok campo que não é de lançamento com foco: a releitura redesenha na hora'); }

  // (troca de dia com uma hora digitada) a tela vai para o outro dia
  { await reler(A); await A.f.click(g(ids[3])); await A.keyboard.press('Control+A'); await A.keyboard.type('5');
    const r = await A.f.evaluate(id => { const d0 = App.sel.date, ant = new Date(Date.parse(d0 + 'T12:00:00') - 864e5).toISOString().slice(0, 10); App.sel.date = ant; renderNow(); const res = { adiado: App.renderAdiado, ficou: !!document.querySelector(`input[data-good="${id}"]`) }; App.sel.date = d0; renderNow(); return res; }, ids[3]);
    assert.deepEqual(r, { adiado: false, ficou: false }, 'trocar o dia redesenha mesmo com uma hora digitada');
    console.log('ok troca de dia com uma hora digitada: a tela vai para o outro dia'); }

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
