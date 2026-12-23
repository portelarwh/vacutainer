// PROD-CONF (juiz da coordenação, 22/12/2026, 4ª devolução): o redesenho dos 15 s não pode gravar sozinho um valor que ninguém digitou.
// Campo já marcado "Não gravado" (a outra estação gravou outro valor), redigitado e deixado parado: antes, o redesenho repunha no campo
// em foco o valor gravado antes de trocar a tela, o navegador disparava um "change" verdadeiro com esse valor e a confirmação o gravava
// por cima da outra estação (hora: 56 → A 23, B 43, aviso → A 24, B 44, Enter avisa → 17 s parado: o arquivo voltava a 43 e o 24 sumia).
// Variante sem o Enter: nada era gravado, mas o 24 sumia e o aviso pedia para confirmar um valor que A não digitou.
// Casos: hora, scrap do dia e responsável do turno, com e sem o Enter. Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const turnosNaTela = require('./turnos-na-tela.cjs');   /* espera o primeiro turno desenhado antes de ler */
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(700); };
  const dDia = async () => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia);
  const avisos = p => p.f.evaluate(() => [...document.querySelectorAll('#toasts .toast')].map(t => t.textContent));
  const limpa = p => p.f.evaluate(() => document.querySelectorAll('#toasts .toast').forEach(t => t.remove()));
  const solta = async p => { await p.keyboard.press('Escape'); await p.f.click('body', { position: { x: 5, y: 5 } }); await p.f.waitForTimeout(300); };
  const abrirTurno = async (p, t) => { for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return; await p.f.click(`[data-trturno="${t}"]`); await p.f.waitForTimeout(300); } };
  await A.bringToFront();
  const t = (await turnosNaTela(A.f))[0];
  await abrirTurno(A, t); await abrirTurno(B, t);
  const dia = await A.f.evaluate(() => curDay().id);
  const ids = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t);
  const psId = await A.f.evaluate(() => curDay().shifts[0].id);

  /* um caso: B grava ini; A digita a1, B grava b1, A sai com Tab (aviso e marca); A volta, digita a2, B grava b2, [Enter]; 17 s parado */
  const caso = async ({ nome, sel, poe, le, ini, a1, b1, a2, b2, comEnter }) => {
    await reler(B); await reler(A); await abrirTurno(A, t); await limpa(A);
    await poe(ini); await grava(B); await reler(A); await abrirTurno(A, t);
    const campo = A.f.locator(sel).first();
    if (!(await campo.isVisible())) { const ab = A.f.locator(`[data-pscard="${psId}"], [data-turnocard="${psId}"]`).first(); if (await ab.count()) await ab.click(); }
    await campo.click(); await A.keyboard.press('Control+A'); await A.keyboard.type(a1.txt);
    await poe(b1); await grava(B); await reler(A);
    await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
    assert.equal(await le(), b1.v, nome + ': o Tab não grava por cima do que a outra gravou');
    assert.equal(await campo.evaluate(e => e.classList.contains('nao-gravado')), true, nome + ': marcado depois do aviso');
    await campo.click(); await A.keyboard.press('Control+A'); await A.keyboard.type(a2.txt);
    await poe(b2); await grava(B); await reler(A);
    if (comEnter) { await A.keyboard.press('Enter'); await A.f.waitForTimeout(600); await grava(A); assert.equal(await le(), b2.v, nome + ': o Enter avisa de novo, sem gravar'); }
    await limpa(A);
    await A.f.waitForTimeout(17000); await grava(A);
    assert.equal(await A.f.evaluate(() => App.renderAdiado), false, nome + ': a tela se redesenhou');
    assert.equal(await le(), b2.v, nome + ': o redesenho não grava sozinho (' + JSON.stringify(await le()) + ')');
    assert.equal(await campo.inputValue(), a2.txt, nome + ': o que A digitou continua no campo');
    const av = (await avisos(A)).filter(x => x.includes('gravar ' + b1.txt) || x.includes('gravar ' + a1.txt));
    assert.deepEqual(av, [], nome + ': nenhum aviso pede para confirmar um valor que A não digitou');
    await campo.click(); await A.keyboard.press('Escape'); await solta(A);
    console.log('ok ' + nome + (comEnter ? ' com Enter' : ' sem Enter') + ': 17 s parado não grava nem troca o digitado');
  };
  const h = ids[3], hora = async () => (await dDia()).shifts.flatMap(s => s.intervals).find(i => i.id === h).good;
  const poeHora = v => B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, h, v.v]);
  const n = (x, txt) => ({ v: x, txt });
  for (const comEnter of [true, false])
    await caso({ nome: 'hora', sel: `input[data-good="${h}"]`, poe: poeHora, le: hora, ini: n(56000), a1: n(null, '23'), b1: n(43000, '43'), a2: n(null, '24'), b2: n(44000, '44'), comEnter });

  await B.f.evaluate(d => Actions.setScrapMode(d, 'day'), dia); await grava(B); await reler(A);
  const poeScrap = v => B.f.evaluate(([d, v]) => Actions.setDayField(d, 'scrapDay', v), [dia, v.v]);
  for (const comEnter of [true, false])
    await caso({ nome: 'scrap do dia', sel: '[data-dayscrap]', poe: poeScrap, le: async () => (await dDia()).scrapDay, ini: n(560), a1: n(null, '230'), b1: n(430, '430'), a2: n(null, '240'), b2: n(440, '440'), comEnter });
  await B.f.evaluate(d => Actions.setScrapMode(d, 'shift'), dia); await grava(B); await reler(A);

  const poeResp = v => B.f.evaluate(([d, p, v]) => Actions.setShiftField(d, p, 'responsible', v), [dia, psId, v.v]);
  for (const comEnter of [true, false])
    await caso({ nome: 'responsável do turno', sel: `[data-psf="${psId}|responsible"]`, poe: poeResp, le: async () => (await dDia()).shifts.find(p => p.id === psId).responsible,
      ini: n('Pessoa Início'), a1: n(null, 'Pessoa A1'), b1: n('Pessoa B1', 'Pessoa B1'), a2: n(null, 'Pessoa A2'), b2: n('Pessoa B2', 'Pessoa B2'), comEnter });

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
