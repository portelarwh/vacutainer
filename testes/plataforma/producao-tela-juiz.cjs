// PROD-CONF (juiz da coordenação, 22/12/2026, 2ª devolução): duas estações, por teclado e colagem, na Produção › Lançamento.
// (1) colar várias horas com uma hora digitada: hora que a outra mudou não é gravada sem confirmação; numa estação só, o colado vale.
// (2) depois do aviso, o campo fica marcado na hora e o Enter confirma (scrap do dia, responsável do turno); texto visível junto do campo.
// (3) terceiro valor: o que a outra grava depois do aviso avisa de novo.
// (5) foco esquecido: a tela se redesenha 15 s depois da última digitação, com o digitado reposto e marcado.
// (7) trocar de dia com um campo marcado avisa que o digitado não foi gravado. (8) aviso do scrap do dia em peças; "na hora".
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const turnosNaTela = require('./turnos-na-tela.cjs');   /* espera o primeiro turno desenhado antes de ler */
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(700); };
  const base = () => arquivo('oee-vacutainer-base.json');
  const dDia = async () => (await base()).productionDays.find(d => d.id === dia);
  const hora = async id => (await dDia()).shifts.flatMap(s => s.intervals).find(i => i.id === id).good;
  const avisos = p => p.f.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent));
  const ultimoAviso = async p => (await avisos(p)).filter(x => /Outra estação gravou|não foi gravad/.test(x)).pop() || '';
  const limpa = p => p.f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
  const solta = async p => { await p.keyboard.press('Escape'); await p.f.click('body', { position: { x: 5, y: 5 } }); await p.f.waitForTimeout(300); };
  const abrirTurno = async (p, t) => { for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } };
  const colar = (p, sel, txt) => p.f.evaluate(([s, t]) => { const inp = document.querySelector(s), dt = new DataTransfer(); dt.setData('text/plain', t); inp.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); }, [sel, txt]);
  await A.bringToFront();
  const t = (await turnosNaTela(A.f))[0];
  await abrirTurno(A, t); await abrirTurno(B, t);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  assert.ok(ids.length >= 8, 'horas do turno: ' + ids.length);
  const g = id => `input[data-good="${id}"]`, dia = await A.f.evaluate(() => curDay().id);

  // (1) uma estação só: digitar 2 e colar 31/32/33 grava 31 na 1ª hora
  await A.f.click(g(ids[0])); await A.keyboard.press('Control+A'); await A.keyboard.type('2');
  await colar(A, g(ids[0]), '31\n32\n33'); await A.f.waitForTimeout(600); await solta(A); await grava(A);
  assert.deepEqual([await hora(ids[0]), await hora(ids[1]), await hora(ids[2])], [31000, 32000, 33000], 'uma estação: o colado vale, o digitado dá lugar');
  console.log('ok colar numa estação só: o colado vale na hora que estava digitada');

  // (1) duas estações: A digita 7 na 1ª; B grava 58 e 59 na 2ª e 3ª; A cola 41/42/43
  await reler(B); await reler(A); await limpa(A);
  await A.f.click(g(ids[0])); await A.keyboard.press('Control+A'); await A.keyboard.type('7');
  await B.f.evaluate(([d, a, b]) => { Actions.setIv(d, a, 'good', 58000); Actions.setIv(d, b, 'good', 59000); }, [dia, ids[1], ids[2]]); await grava(B); await reler(A);
  await colar(A, g(ids[0]), '41\n42\n43'); await A.f.waitForTimeout(700); await grava(A);
  let av = await ultimoAviso(A);
  assert.deepEqual([await hora(ids[0]), await hora(ids[1]), await hora(ids[2])], [41000, 58000, 59000], 'só a hora que a outra não mudou é gravada');
  assert.match(av, /58/, 'aviso com as horas da outra: ' + av); assert.match(av, /59/, 'aviso com as horas da outra: ' + av);
  assert.equal(await A.f.inputValue(g(ids[1])), '58', 'a tela mostra o que a outra gravou');
  await colar(A, g(ids[0]), '41\n42\n43'); await A.f.waitForTimeout(700); await grava(A);
  assert.deepEqual([await hora(ids[1]), await hora(ids[2])], [42000, 43000], 'colar de novo grava');
  await solta(A);
  console.log('ok colar com a outra estação: as horas que ela mudou avisam e só gravam colando de novo');

  // (2)(6)(8) scrap do dia: aviso em peças, campo marcado na hora com texto visível; Enter confirma
  await B.f.evaluate(d => Actions.setScrapMode(d, 'day'), dia); await grava(B); await reler(A); await A.f.waitForTimeout(400);
  const sd = A.f.locator('[data-dayscrap]').first(); await limpa(A);
  await sd.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('250');
  await B.f.evaluate(d => Actions.setDayField(d, 'scrapDay', 400), dia); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  av = await ultimoAviso(A);
  assert.match(av, /400 peças/, 'aviso em peças, como o campo: ' + av); assert.match(av, /250 peças/, 'aviso em peças: ' + av);
  const marca = await sd.evaluate(e => { const n = document.getElementById(e.getAttribute('aria-describedby') || '-'); return { cls: e.classList.contains('nao-gravado'), txt: n ? n.textContent : '', v: e.value }; });
  assert.deepEqual(marca, { cls: true, txt: 'Não gravado · Enter grava · Esc desfaz', v: '250' }, 'campo marcado na hora, com texto visível ligado por aria-describedby');
  await sd.click(); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal((await dDia()).scrapDay, 250, 'Enter confirma o scrap do dia');
  assert.equal(await sd.evaluate(e => e.classList.contains('nao-gravado') || !!document.querySelector('.ng-aviso')), false, 'gravado, a marca sai');
  await solta(A);
  await B.f.evaluate(d => Actions.setScrapMode(d, 'shift'), dia); await grava(B); await reler(A);
  console.log('ok scrap do dia: aviso em peças, campo marcado com texto visível, Enter confirma');

  // (2) responsável do turno
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  const psId = await A.f.evaluate(() => curDay().shifts[0].id), rs = A.f.locator(`[data-psf="${psId}|responsible"]`).first();
  if (!(await rs.isVisible())) { const ab = A.f.locator(`[data-pscard="${psId}"], [data-turnocard="${psId}"]`).first(); if (await ab.count()) await ab.click(); }
  assert.ok(await rs.isVisible(), 'responsável do turno na tela');
  await rs.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('Pessoa A');
  await B.f.evaluate(([d, p]) => Actions.setShiftField(d, p, 'responsible', 'Pessoa B'), [dia, psId]); await grava(B); await reler(A);
  await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);   /* "Confirme de novo": Enter e Enter, sem sair do campo */
  av = await ultimoAviso(A); assert.match(av, /Pessoa B/, 'aviso no responsável do turno: ' + av);
  assert.equal((await dDia()).shifts.find(p => p.id === psId).responsible, 'Pessoa B', 'nada por cima');
  assert.equal(await rs.evaluate(e => e.classList.contains('nao-gravado')), true, 'marcado na hora do aviso');
  await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal((await dDia()).shifts.find(p => p.id === psId).responsible, 'Pessoa A', 'Enter confirma o responsável do turno');
  await solta(A);
  console.log('ok responsável do turno: Enter avisa, o Enter seguinte confirma');

  // (3)(8) terceiro valor: A 36, B 45 (aviso), B 46 → avisa de novo; o Enter seguinte grava 36
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  const h3 = ids[3];
  await A.f.click(g(h3)); await A.keyboard.press('Control+A'); await A.keyboard.type('36');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 45000), [dia, h3]); await grava(B); await reler(A);
  await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  av = await ultimoAviso(A); assert.match(av, /45 na hora/, 'aviso com "na hora": ' + av);
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 46000), [dia, h3]); await grava(B); await reler(A); await limpa(A);
  await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  av = await ultimoAviso(A); assert.match(av, /46/, 'o terceiro valor avisa de novo: ' + av);
  assert.equal(await hora(h3), 46000, 'o terceiro valor não é apagado calado');
  await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(h3), 36000, 'confirmado sobre o terceiro, grava o digitado');
  await solta(A);
  console.log('ok terceiro valor depois do aviso: avisa de novo antes de gravar por cima');

  // (5) foco esquecido: 15 s depois da última digitação a tela se redesenha, com o digitado reposto e marcado
  await reler(B); await reler(A); await abrirTurno(A, t);
  const h4 = ids[4], h5 = ids[5];
  await A.f.click(g(h4)); await A.keyboard.press('Control+A'); await A.keyboard.type('5');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 12000), [dia, h5]); await grava(B); await reler(A);
  assert.equal(await A.f.evaluate(() => App.renderAdiado), true, 'logo depois, a tela espera');
  await A.f.waitForTimeout(16000);
  assert.equal(await A.f.evaluate(() => App.renderAdiado), false, 'passado o prazo, a tela se redesenha');
  assert.equal(await A.f.inputValue(g(h5)), '12', 'mostra o que a outra gravou');
  assert.equal(await A.f.inputValue(g(h4)), '5', 'o digitado fica no campo');
  assert.equal(await A.f.evaluate(id => document.activeElement.dataset.good === id && document.activeElement.classList.contains('nao-gravado'), h4), true, 'com o foco e marcado');
  await A.keyboard.type('5'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(h4), 55000, 'continuar digitando e Enter grava');
  await solta(A);
  console.log('ok foco esquecido: a tela se redesenha em 15 s e o digitado continua no campo');

  // (7) trocar de dia com um campo marcado avisa que o digitado não foi gravado
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  const h6 = ids[6];
  await A.f.click(g(h6)); await A.keyboard.press('Control+A'); await A.keyboard.type('8');
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 9000), [dia, h6]); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(600);
  await A.f.evaluate(() => { const d0 = App.sel.date; App.sel.date = new Date(Date.parse(d0 + 'T12:00:00') - 864e5).toISOString().slice(0, 10); renderNow(); window.__d0 = d0; });
  av = await ultimoAviso(A); assert.match(av, /não foi gravado/, 'aviso ao trocar de dia: ' + av);
  await A.f.evaluate(() => { App.sel.date = window.__d0; renderNow(); });
  assert.equal(await A.f.inputValue(g(h6)), '9', 'de volta ao dia, a tela mostra o gravado');
  console.log('ok trocar de dia com um campo marcado: aviso de que o digitado não foi gravado');

  // (9) campo vazio, 15 s parado, continuar digitando: a ordem do que se digitou fica (antes, o cursor voltava ao início: 3…8 virava 83)
  let n15 = 0;   /* a cada espera, outro valor na 2ª hora (valor igual não muda a base e a tela não se redesenharia) */
  const espera15 = async () => { n15++; await B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, ids[1], 14000 + n15 * 1000]); await grava(B); await reler(A); await A.f.waitForTimeout(16000); assert.equal(await A.f.evaluate(() => App.renderAdiado), false, 'a tela se redesenhou'); };
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  const h7 = ids[7];
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', null), [dia, h7]); await grava(B); await reler(A); await abrirTurno(A, t);
  assert.equal(await A.f.inputValue(g(h7)), '', 'hora vazia');
  await A.f.click(g(h7)); await A.keyboard.type('3');
  await espera15();
  assert.equal(await hora(h7), null, 'o redesenho não grava sozinho');
  await A.keyboard.type('8'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(h7), 38000, 'hora: 3, pausa, 8 grava 38');
  await solta(A);
  const nota = '[data-dayf="note"]';
  await B.f.evaluate(d => Actions.setDayField(d, 'note', ''), dia); await grava(B); await reler(A); await limpa(A);
  await A.f.click(nota); await A.keyboard.type('Falta de ro');
  await espera15();
  await A.keyboard.type('lha'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal((await dDia()).note, 'Falta de rolha', 'texto: "Falta de ro", pausa, "lha"');
  await solta(A);
  console.log('ok foco esquecido com o campo vazio: continuar digitando mantém a ordem (hora e texto)');

  // (10) depois dos 15 s, sair com Tab grava se o arquivo não mudou naquele campo; se mudou, continua marcado com aviso
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  const hT = ids[3];
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 56000), [dia, hT]); await grava(B); await reler(A); await abrirTurno(A, t);
  await A.f.click(g(hT)); await A.keyboard.press('Control+A'); await A.keyboard.type('37');
  await espera15();
  assert.equal(await hora(hT), 56000, 'o redesenho não grava sozinho');
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(hT), 37000, 'Tab grava: o arquivo não mudou naquela hora');
  assert.equal(await A.f.evaluate(id => document.querySelector(`input[data-good="${id}"]`).classList.contains('nao-gravado'), hT), false, 'sem marca depois de gravar');
  await solta(A);
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  await A.f.click(g(hT)); await A.keyboard.press('Control+A'); await A.keyboard.type('41');
  await espera15();
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 66000), [dia, hT]); await grava(B); await reler(A);
  await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(hT), 66000, 'a outra estação mudou a hora: nada por cima');
  av = await ultimoAviso(A); assert.match(av, /66/, 'aviso com o valor da outra: ' + av);
  assert.equal(await A.f.evaluate(id => document.querySelector(`input[data-good="${id}"]`).classList.contains('nao-gravado'), hT), true, 'continua marcado');
  await A.f.click(g(hT)); await A.keyboard.press('Escape'); await solta(A);
  console.log('ok depois dos 15 s: Tab grava se a hora não mudou no arquivo; se mudou, aviso e marca');
  // (10b) depois dos 15 s, sair clicando noutra hora grava como o Tab
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  await A.f.click(g(hT)); await A.keyboard.press('Control+A'); await A.keyboard.type('44');
  await espera15();
  await A.f.click(g(ids[5])); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(hT), 44000, 'clicar noutra hora grava: o arquivo não mudou naquela hora');
  await solta(A);
  // (10c) depois dos 15 s, sair clicando noutra aba também grava
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  await A.f.click(g(hT)); await A.keyboard.press('Control+A'); await A.keyboard.type('45');
  await espera15();
  /* as abas visíveis são as da casca (.module-tabs na página); a barra do módulo fica escondida dentro da plataforma */
  const abaAtual = await A.f.evaluate(() => App.route);
  await A.locator('.module-tabs [data-tab-id="history"]').click(); await A.f.waitForTimeout(600); await grava(A);
  assert.equal(await hora(hT), 45000, 'clicar noutra aba grava: o arquivo não mudou naquela hora');
  assert.equal((await avisos(A)).filter(x => /não foi gravad/.test(x)).length, 0, 'sem aviso de não gravado ao trocar de aba');
  await A.locator(`.module-tabs [data-tab-id="${abaAtual}"]`).click(); await A.f.waitForTimeout(600); await abrirTurno(A, t);
  console.log('ok depois dos 15 s: clicar noutra hora ou noutra aba grava como o Tab');

  // (11) redigitar o valor gravado e Enter limpa a marca (nada a gravar, nenhum aviso de "não foi gravado" depois)
  await reler(B);   /* a B vê o que a A gravou em (10b)/(10c); sem isso a gravação dela é conflito de mesmo campo */
  await B.f.evaluate(([d, id]) => Actions.setIv(d, id, 'good', 66000), [dia, hT]); await grava(B);
  await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
  await A.f.click(g(hT)); await A.keyboard.press('Control+A'); await A.keyboard.type('29');
  await espera15();
  assert.equal(await A.f.evaluate(id => document.querySelector(`input[data-good="${id}"]`).classList.contains('nao-gravado'), hT), true, 'marcado depois do redesenho');
  await A.keyboard.press('Control+A'); await A.keyboard.type('66'); await A.keyboard.press('Enter'); await A.f.waitForTimeout(600);
  assert.equal(await A.f.evaluate(id => document.querySelector(`input[data-good="${id}"]`).classList.contains('nao-gravado'), hT), false, 'redigitar o gravado limpa a marca');
  assert.equal(await A.f.evaluate(() => App.digitadoTela ? App.digitadoTela.size : 0), 0, 'nada guardado como não gravado');
  await A.f.evaluate(() => { const d0 = App.sel.date; App.sel.date = new Date(Date.parse(d0 + 'T12:00:00') - 864e5).toISOString().slice(0, 10); renderNow(); App.sel.date = d0; renderNow(); });
  assert.equal((await avisos(A)).filter(x => /não foi gravad/.test(x)).length, 0, 'sem aviso de não gravado');
  assert.equal(await hora(hT), 66000, 'a hora continua com o gravado');
  console.log('ok redigitar o gravado e Enter limpa a marca');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
