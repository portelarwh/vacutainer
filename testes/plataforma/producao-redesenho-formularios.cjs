// PROD-REDESENHO-OUTROS (juiz da coordenação, 22/12/2026; plataforma 3.2.173): campos sem data-fk e type=number perdiam o foco e o
// digitado quando a outra estação gravava e a tela se redesenhava; o quadro de scrap gravava por cima do scrap que a outra estação gravou.
//   1 Hora extra, minutos (type=number): "4", a outra estação grava, "5" → campo com 45 e o foco nele
//   2 Segurança e qualidade, quantidade (type=number): "Sim", "3", a outra estação grava, troca forçada da tela → 3 e "Sim" continuam
//   3 Quadro de scrap: abre com o scrap gravado, a outra estação grava outro, Gravar avisa e não grava; Gravar de novo grava o do quadro
//   4 Plano do mês, quantidade real da ordem: "1", a outra estação grava, "2" + Tab → 12 mil; nada gravado no meio da digitação
// Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const reler = async p => { await p.f.evaluate(() => Store.checkExternal()); await p.f.waitForTimeout(800); };
  const abrirTurno = async (p, t) => { for (let i = 0; i < 3; i++) { const vis = await p.f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t); if (vis) return; await p.f.click(`[data-trturno="${t}"]`).catch(() => { }); await p.f.waitForTimeout(300); } };
  const base = () => arquivo('oee-vacutainer-base.json');
  const fail = [], caso = (ok, m) => { console.log((ok ? 'ok ' : 'VERMELHO ') + m); if (!ok) fail.push(m); };
  await A.bringToFront();
  const dia = await A.f.evaluate(() => curDay().id);
  const outras = await B.f.evaluate(() => curDay().shifts.flatMap(s => s.intervals).filter(i => i.kind !== 'extra').map(i => i.id));
  let n = 0;
  const outraGrava = async () => { n++; await B.f.evaluate(([d, id, v]) => Actions.setIv(d, id, 'good', v), [dia, outras[outras.length - 1], 20000 + n * 1000]); await grava(B); await reler(A); };
  const foco = sel => A.f.evaluate(s => { const e = document.activeElement; return { no: !!(e && e.matches && e.matches(s)), v: e && e.value }; }, sel);
  const lancamento = async () => { await A.f.evaluate(() => { App.route = 'launch'; renderNow(); }); await A.f.waitForTimeout(400); };
  await lancamento();
  const turnos = await A.f.evaluate(() => [...document.querySelectorAll('[data-trturno]')].map(b => b.dataset.trturno));

  // 1 Hora extra: minutos
  let hx = null;
  for (const t of turnos) { await abrirTurno(A, t); hx = await A.f.evaluate(t => { const i = document.querySelector(`section.tl[data-tl="${t}"] [data-hxmin]`); return i && !i.disabled ? i.dataset.hxmin : null; }, t); if (hx) break; }
  if (hx) {
    const sel = `[data-hxmin="${hx}"]`;
    await A.f.locator(sel).click(); await A.keyboard.press('Control+A'); await A.keyboard.type('4');
    await outraGrava(); await A.f.waitForTimeout(300);
    await A.keyboard.type('5');
    const f = await foco(sel);
    caso(f.no && f.v === '45', '1 hora extra: "4", a outra estação grava, "5" → 45 com o foco no campo (' + JSON.stringify(f) + ')');
    await A.f.evaluate(() => { App.forcarTela = true; renderNow(); }); await A.f.waitForTimeout(300);
    const f2 = await foco(sel);
    caso(f2.no && f2.v === '45', '1b hora extra: troca forçada da tela (15 s parado) mantém 45 e o foco (' + JSON.stringify(f2) + ')');
    await A.f.evaluate(s => { const i = document.querySelector(s); i.value = i.defaultValue; i.blur(); }, sel);
  } else console.log('aviso: nenhum turno com hora extra possível na fixture; caso 1 não roda');

  // 2 Segurança e qualidade: resposta e quantidade
  await lancamento();
  let sq = null;
  for (const t of turnos) { await abrirTurno(A, t); sq = await A.f.evaluate(t => { const b = document.querySelector(`section.tl[data-tl="${t}"] .sq-ocorrencias`); const r = b && b.querySelector('[data-sq-resp]'); return r && !r.disabled ? { t, k: r.dataset.sqResp } : null; }, t); if (sq) break; }
  if (sq) {
    const box = `section.tl[data-tl="${sq.t}"] .sq-ocorrencias`;
    await A.f.selectOption(`${box} [data-sq-resp="${sq.k}"]`, 'sim');
    const q = `${box} [data-sq-qtd="${sq.k}"]`;
    await A.f.locator(q).click(); await A.keyboard.press('Control+A'); await A.keyboard.type('3');
    await outraGrava();
    await A.f.evaluate(() => { App.forcarTela = true; renderNow(); }); await A.f.waitForTimeout(300);
    const r = await A.f.evaluate(([b, k]) => { const x = document.querySelector(b), e = document.activeElement; return x && { resp: x.querySelector(`[data-sq-resp="${k}"]`).value, qtd: x.querySelector(`[data-sq-qtd="${k}"]`).value, aberto: !x.querySelector(`[data-sq-detalhe="${k}"]`).hidden, foco: !!(e && e.dataset && e.dataset.sqQtd === k) }; }, [box, sq.k]);
    caso(r && r.resp === 'sim' && r.qtd === '3' && r.aberto && r.foco, '2 segurança e qualidade: "Sim" e 3, a outra estação grava e a tela é refeita: continuam, com o foco (' + JSON.stringify(r) + ')');
    await A.f.evaluate(() => { document.activeElement && document.activeElement.blur(); App.route = 'overview'; renderNow(); });
  } else console.log('aviso: sem formulário de segurança e qualidade na fixture; caso 2 não roda');

  // 3 Quadro de scrap
  await lancamento();
  let sc = null;
  for (const t of turnos) { await abrirTurno(A, t); sc = await A.f.evaluate(t => { const b = document.querySelector(`section.tl[data-tl="${t}"] [data-scrapturno]`); return b && !b.disabled ? b.dataset.scrapturno : null; }, t); if (sc) break; }
  if (sc) {
    const psId = sc, scrapDe = async () => (await base()).productionDays.find(d => d.id === dia).shifts.find(p => p.id === psId).scrap;
    await A.f.click(`[data-scrapturno="${psId}"]`); await A.f.waitForSelector('#scOk');
    await A.f.evaluate(() => { const s = document.querySelector('#scSo'); if (s && !s.checked) s.click(); });
    await A.f.fill('#scTot', '700');
    await B.f.evaluate(([d, p]) => Actions.setShiftField(d, p, 'scrap', 333), [dia, psId]); await grava(B); await reler(A);
    await A.f.click('#scOk'); await A.f.waitForTimeout(800); await grava(A);
    const v1 = await scrapDe(), aviso = await A.f.evaluate(() => [...document.querySelectorAll('.toast,#toast,[role="alert"]')].map(e => e.textContent).join(' | '));
    caso(v1 === 333 && /Outra estação gravou o scrap/.test(aviso), '3 quadro de scrap: a outra estação grava 333 depois de o quadro abrir; Gravar avisa e não grava 700 (' + JSON.stringify({ v1, aviso: aviso.slice(0, 160) }) + ')');
    if (await A.f.$('#scOk')) { await A.f.click('#scOk'); await A.f.waitForTimeout(800); await grava(A); }
    const v2 = await scrapDe();
    caso(v2 === 700, '3b quadro de scrap: Gravar de novo grava 700 (' + v2 + ')');
    await A.f.evaluate(() => document.querySelectorAll('[data-close]').forEach(b => b.click()));
  } else console.log('aviso: sem botão de scrap do turno na fixture; caso 3 não roda');

  // 4 Plano do mês: quantidade real da ordem
  const mes = (await A.f.evaluate(() => curDay().date)).slice(0, 7);
  await A.f.evaluate(m => { App.planMonth = m; App.route = 'plan'; renderNow(); }, mes); await A.f.waitForTimeout(400);
  let ord = await A.f.$('[data-ord][data-f="qtyReal"]');
  if (!ord) {
    await B.f.evaluate(m => { const c = db().catalogs.find(x => x.active !== false); Actions.savePlan(m, PLAN_LINE, [{ catalogId: c.id, qty: 10000 }], 'teste', [{ order: '9000001', lot: 'LT-FICT-01', catalogId: c.id, code: c.code, qty: 10000 }]); }, mes);
    await grava(B); await reler(A); await A.f.evaluate(m => { App.planMonth = m; App.route = 'plan'; renderNow(); }, mes); await A.f.waitForTimeout(400);
    ord = await A.f.$('[data-ord][data-f="qtyReal"]');
  }
  assert.ok(ord, 'quantidade real da ordem na tela de A');
  const ordId = await ord.evaluate(e => e.dataset.ord);
  const qReal = async () => { const d = await base(); for (const p of d.monthPlans || []) for (const o of p.orders || []) if (o.id === ordId) return o.qtyReal; return undefined; };
  const q0 = await qReal();
  await ord.click(); await A.keyboard.press('Control+A'); await A.keyboard.type('1');
  await outraGrava(); await grava(A);
  const meio = await qReal();
  await A.keyboard.type('2'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  const fim = await qReal();
  caso(meio === q0 && fim === 12000, '4 ordem: "1", a outra estação grava, "2" + Tab → 12 mil, sem gravar 1 mil no meio (' + JSON.stringify({ q0, meio, fim }) + ')');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
