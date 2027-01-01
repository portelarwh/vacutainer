// PROD-CONF (juiz da coordenação, 22/12/2026, 5ª devolução): a trava do redesenho (App.desenhando) vale só para o campo de lançamento em
// edição. Os campos fora de CAMPOS_LANC não esperam o redesenho: quem salvava o digitado neles era o "change" que o navegador dispara quando
// a tela é trocada; engolir esse "change" perdia ou embaralhava o digitado. Aqui a outra estação grava OUTRA hora no meio da digitação e a
// tela de A se relê; o resultado:
//   Lançar meu turno, scrap: "12", releitura, "34" + Tab → 1234 · observação: "Falta de ro", redesenho, "lha" + Tab → nada se perde
//   Plano do mês, quantidade real da ordem: "12", releitura, Tab → 12 mil · Lotes, observação do lote: "Obser", releitura, Tab → gravado.
// PROD-REDESENHO-OUTROS (3.2.173): scrap do Lançar meu turno, quantidade da ordem e observação do lote passaram a esperar a confirmação
// (como as horas): nada é gravado no meio da digitação; Tab ou Enter grava o valor inteiro.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const base = () => arquivo('oee-vacutainer-base.json');
  await A.bringToFront();
  const dia = await A.f.evaluate(() => curDay().id);
  const outras = await B.f.evaluate(() => curDay().shifts.flatMap(s => s.intervals).filter(i => i.kind !== 'extra').map(i => i.id));
  let n = 0;
  /* B grava outra hora (valor sempre novo) e A relê: a tela de A se redesenha no meio da digitação */
  const outraGrava = async () => { n++; await B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, outras[outras.length - 1], 20000 + n * 1000]); await grava(B); await reler(A);
    assert.equal(await A.f.evaluate(() => Store.S.db.databaseVersion === Store.S.dbTela.databaseVersion || App.renderAdiado), true, 'A leu a gravação de B (redesenho feito ou à espera da confirmação)'); };
  const vaiPara = async (p, rota, extra) => { await p.f.evaluate(([r, x]) => { if (x) Object.assign(App, x); App.route = r; renderNow(); }, [rota, extra || null]); await p.f.waitForTimeout(400); };

  // Lançar meu turno: scrap do turno e observação do turno
  const diaData = await A.f.evaluate(() => curDay().date), sh0 = await A.f.evaluate(() => curDay().shifts[0].shiftId);
  await vaiPara(A, 'shift', { opSel: { date: diaData, shiftId: sh0 } });
  assert.ok(await A.f.$('#opNote'), 'Lançar meu turno na tela de A (observação do turno): ' + (await A.f.evaluate(() => document.getElementById('main').innerText.slice(0, 300))));
  const psDe = async () => (await base()).productionDays.find(d => d.id === dia).shifts;
  if (await A.f.$('#opScrap')) {
    await A.f.click('#opScrap'); await A.keyboard.press('Control+A'); await A.keyboard.type('12');
    await outraGrava();
    await A.keyboard.type('34'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
    const sc = (await psDe()).map(p => p.scrap).filter(v => v != null);
    assert.ok(sc.includes(1234), 'scrap do turno: "12", redesenho, "34" grava 1234 (como na main): ' + JSON.stringify(sc));
    console.log('ok Lançar meu turno, scrap: "12", redesenho, "34" grava 1234');
  } else console.log('aviso: o turno está com scrap do dia; caso do scrap do turno não se aplica');
  await A.f.click('#opNote'); await A.keyboard.press('Control+A'); await A.keyboard.type('Falta de ro');
  await outraGrava();
  await A.keyboard.type('lha'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  const notas = (await psDe()).map(p => p.note).filter(Boolean);
  /* como na main: nada do digitado se perde (a ordem pode trocar, "lhaFalta de ro": limite da main, PROD-REDESENHO-OUTROS em PENDENCIAS) */
  assert.ok(notas.some(x => x.includes('Falta de ro') && x.includes('lha')), 'observação do turno: "Falta de ro", redesenho, "lha" não perde nada: ' + JSON.stringify(notas));
  console.log('ok Lançar meu turno, observação: "Falta de ro", redesenho, "lha" não perde o digitado (' + JSON.stringify(notas.find(x => x.includes('lha'))) + ')');

  // Plano do mês: quantidade real da ordem
  const mes = diaData.slice(0, 7);
  await vaiPara(A, 'plan', { planMonth: mes });
  let ord = await A.f.$('[data-ord][data-f="qtyReal"]');
  if (!ord) {   /* sem ordem no plano da fixture: B cria uma ordem fictícia no plano do mês */
    await B.f.evaluate(m => { const c = db().catalogs.find(x => x.active !== false); Actions.savePlan(m, PLAN_LINE, [{ catalogId: c.id, qty: 10000 }], 'teste', [{ order: '9000001', lot: 'LT-FICT-01', catalogId: c.id, code: c.code, qty: 10000 }]); }, mes);
    await grava(B); await reler(A); await vaiPara(A, 'plan', { planMonth: mes });
    ord = await A.f.$('[data-ord][data-f="qtyReal"]');
  }
  assert.ok(ord, 'quantidade real da ordem na tela de A');
  const ordId = await ord.evaluate(e => e.dataset.ord);
  await A.f.click('[data-ord="' + ordId + '"][data-f="qtyReal"]');   /* pelo seletor: a tela pode se redesenhar entre achar o campo e clicar */ await A.keyboard.press('Control+A'); await A.keyboard.type('12');
  await outraGrava(); await A.f.waitForTimeout(600); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  const qReal = async () => { const d = await base(); for (const p of d.monthPlans || []) for (const o of p.orders || []) if (o.id === ordId) return o.qtyReal; return undefined; };
  assert.equal(await qReal(), 12000, 'Plano do mês: "12" (mil peças), releitura e Tab gravam a quantidade real');
  console.log('ok Plano do mês, quantidade real: "12", releitura e Tab gravam 12 mil');

  // Lotes: observação do lote
  await vaiPara(A, 'lots');
  const ln = await A.f.$('[data-lnote]');
  if (ln) {
    const lote = await ln.evaluate(e => e.dataset.lnote);
    await A.f.click('[data-lnote="' + lote + '"]'); await A.keyboard.press('Control+A'); await A.keyboard.type('Obser');
    await outraGrava(); await A.f.waitForTimeout(600); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
    const t = (((await base()).server || {}).lotNotes || {})[lote];
    const diag = await A.f.evaluate(l => ({ v: (document.querySelector(`[data-lnote="${CSS.escape(l)}"]`) || {}).value, ae: document.activeElement && document.activeElement.outerHTML.slice(0, 80), adiado: App.renderAdiado, mem: ((db().server || {}).lotNotes || {})[l], toasts: [...document.querySelectorAll('.toast,#toast')].map(e => e.textContent).join('|').slice(0, 200) }), lote);
    assert.equal(t && t.text, 'Obser', 'Lotes: "Obser", releitura e Tab gravam a observação do lote ' + JSON.stringify(diag));
    console.log('ok Lotes, observação: "Obser", releitura e Tab gravam');
  } else console.log('aviso: a fixture não tem lote do servidor; caso dos Lotes não roda aqui');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
}).catch(e => { console.error(e); process.exit(1); });
