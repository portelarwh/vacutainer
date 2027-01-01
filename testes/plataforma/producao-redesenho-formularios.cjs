// PROD-REDESENHO-OUTROS (juiz da coordenação, 22/12/2026; plataforma 3.2.173): campos sem data-fk e type=number perdiam o foco e o
// digitado quando a outra estação gravava e a tela se redesenhava; o quadro de scrap gravava por cima do scrap que a outra estação gravou.
//   1 Hora extra, minutos (type=number): "4", a outra estação grava, "5" → campo com 45 e o foco nele
//   2 Segurança e qualidade, quantidade (type=number): "Sim", "3", a outra estação grava, troca forçada da tela → 3 e "Sim" continuam
//   3 Quadro de scrap: abre com o scrap gravado, a outra estação grava outro, Gravar avisa e não grava; Gravar de novo grava o do quadro
//   4 Plano do mês, quantidade real da ordem: "1", a outra estação grava, "2" + Tab → 12 mil; nada gravado no meio da digitação
//   5 e 6 Lançar meu turno, observação e scrap: a outra grava enquanto se digita → o dela fica, o digitado fica no campo, aviso
//   7 Tab depois da hora: o foco fica no botão seguinte quando a gravação termina; 7b também com o arquivo fora (gravação recusada)
//   8 arquivo da base fora: a pergunta "Criar base" fecha sozinha quando o arquivo volta; 8b "Criar" nesse instante não regrava
//   9 troca forçada dos 15 s entre duas teclas (hora extra, segurança e qualidade, op-note): nada se perde nem embaralha, o foco fica
// Exclusivamente dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
const turnosNaTela = require('./turnos-na-tela.cjs');   /* espera o primeiro turno desenhado antes de ler */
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
  const turnos = (await turnosNaTela(A.f));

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
  await A.f.click('[data-ord="' + ordId + '"][data-f="qtyReal"]');   /* pelo seletor: a leitura da base acima dá tempo de a tela se redesenhar e o elemento guardado sair dela */ await A.keyboard.press('Control+A'); await A.keyboard.type('1');
  await outraGrava(); await grava(A);
  const meio = await qReal();
  await A.keyboard.type('2'); await A.keyboard.press('Tab'); await A.f.waitForTimeout(600); await grava(A);
  const fim = await qReal();
  caso(meio === q0 && fim === 12000, '4 ordem: "1", a outra estação grava, "2" + Tab → 12 mil, sem gravar 1 mil no meio (' + JSON.stringify({ q0, meio, fim }) + ')');

  // 5 e 6 Lançar meu turno: observação (op-note) e scrap (op-scrap) não são substituídos sem aviso quando a outra estação grava enquanto se digita
  const dd = await A.f.evaluate(() => curDay().date), sh0 = await A.f.evaluate(() => curDay().shifts[0].shiftId), ps0 = await A.f.evaluate(() => curDay().shifts[0].id);
  const turnoBase = async () => (await base()).productionDays.find(d => d.id === dia).shifts.find(p => p.id === ps0);
  const avisos = () => A.f.evaluate(() => [...document.querySelectorAll('.toast,#toast,[role="alert"]')].map(e => e.textContent).join(' | '));
  const op = async (n, sel, campo, vB, digita, esperaB, rot) => {
    await reler(B); await A.f.evaluate(([d, sh]) => { App.opSel = { date: d, shiftId: sh }; App.route = 'shift'; renderNow(); }, [dd, sh0]); await A.f.waitForTimeout(400);
    if (!(await A.f.$(sel))) { console.log('aviso: ' + sel + ' fora da tela; caso ' + n + ' não roda'); return; }
    await A.f.evaluate(() => document.querySelectorAll('.toast,#toast [role="status"]').forEach(t => t.remove()));
    await A.f.click(sel); await A.keyboard.press('Control+A'); await A.keyboard.type(digita);
    await B.f.evaluate(([d, p, c, v]) => Actions.setShiftField(d, p, c, v), [dia, ps0, campo, vB]); await grava(B); await reler(A);
    await A.keyboard.press('Tab'); await A.f.waitForTimeout(800); await grava(A);
    const v = (await turnoBase())[campo], campoA = await A.f.evaluate(s => document.querySelector(s) && document.querySelector(s).value, sel), av = await avisos();
    caso(v === esperaB && campoA === digita && new RegExp('Outra estação gravou [^|]* em ' + rot).test(av), n + ' Lançar meu turno, ' + campo + ': a outra estação grava ' + JSON.stringify(vB) + ' enquanto se digita ' + JSON.stringify(digita) + ': o dela fica na base, o digitado fica no campo e o aviso pede confirmação (' + JSON.stringify({ v, campoA, av: av.slice(0, 120) }) + ')');
    await A.f.evaluate(s => { const e = document.querySelector(s); if (e) { e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); e.blur(); } }, sel); await A.f.waitForTimeout(300);
  };
  await op(5, '#opNote', 'note', 'Nota da estação B', 'Nota de A', 'Nota da estação B', 'Observação do turno');
  await op(6, '#opScrap', 'scrap', 77, '55', 77, 'Scrap do turno');

  // 7 Tab depois da hora: o foco fica no elemento seguinte (botão Registrar parada) quando a gravação termina, e também quando é recusada com o arquivo fora
  await lancamento();
  const t7 = turnos[0]; await abrirTurno(A, t7);
  const horas = await A.f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good), t7);
  const chaveFoco = () => A.f.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return 'body'; return e.tagName + ':' + JSON.stringify(Object.assign({}, e.dataset)); });
  for (const [n7, fora] of [['7', false], ['7b', true]]) {
    await reler(A); await lancamento(); await abrirTurno(A, t7);
    if (fora) await A.f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); window.__txt7 = await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text(); await bd.removeEntry('oee-vacutainer-base.json'); });
    const h = horas[n7 === '7' ? 2 : 3];
    await A.f.locator(`input[data-good="${h}"]`).click(); await A.keyboard.press('Control+A'); await A.keyboard.type(fora ? '6' : '5'); await A.keyboard.press('Tab');
    const k0 = await chaveFoco();
    await A.f.waitForFunction(f => f ? Store.S.status === 'erro' : !Store.S.dirty && !Store.S.saving, fora, { timeout: 20000 }).catch(() => { });
    await A.f.waitForTimeout(500);
    const k1 = await chaveFoco(), val = await A.f.evaluate(h => document.querySelector(`input[data-good="${h}"]`).value, h), st = await A.f.evaluate(() => Store.S.status);
    caso(k0 !== 'body' && k1 === k0 && val === (fora ? '6' : '5'), n7 + ' Tab depois da hora' + (fora ? ' com o arquivo fora (gravação recusada)' : '') + ': o foco continua no elemento seguinte e o digitado fica (' + JSON.stringify({ k0: k0.slice(0, 80), k1: k1.slice(0, 80), val, st }) + ')');
    if (fora) { await A.f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'), w = await (await bd.getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(window.__txt7); await w.close(); });
      await A.f.evaluate(() => Store.flush().catch(() => { })); await A.f.waitForTimeout(1500); await A.f.evaluate(() => document.activeElement && document.activeElement.blur()); }
  }

  // 8 sem o arquivo da base, a pergunta "Criar base" fecha sozinha quando o arquivo volta; a conexão da casca termina e nada é regravado
  const tiraBase = () => A.f.evaluate(async () => { await Store.flush().catch(() => { }); const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); window.__txt8 = await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text(); await bd.removeEntry('oee-vacutainer-base.json');
    window.__c8 = vacPagina.conectar(dir).then(() => 'terminou', e => 'erro: ' + e.message); });
  const poeBase = () => A.f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'), w = await (await bd.getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(window.__txt8); await w.close(); });
  const lerTxt = () => A.f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); return (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text(); });
  await tiraBase();
  const perg = await A.f.locator('#cOk').waitFor({ timeout: 15000 }).then(() => true, () => false);
  await poeBase();
  const fechou = await A.f.waitForFunction(() => !document.querySelector('#cOk'), null, { timeout: 10000 }).then(() => true, () => false);
  const r8 = await A.f.evaluate(() => Promise.race([window.__c8, new Promise(r => setTimeout(() => r('presa'), 3000))]));
  const con8 = await A.f.evaluate(() => typeof vacPagina.conectado === 'function' ? vacPagina.conectado() : Store.S.mode === 'pasta');
  const igual8 = (await lerTxt()) === (await A.f.evaluate(() => window.__txt8));
  caso(perg && fechou && r8 === 'terminou' && con8 && igual8, '8 arquivo da base fora: a pergunta "Criar base" aparece; o arquivo volta e ela fecha sozinha, a conexão termina e a base não é regravada (' + JSON.stringify({ perg, fechou, r8, con8, igual8 }) + ')');
  if (!fechou) await A.f.evaluate(() => document.querySelectorAll('.overlay [data-close]').forEach(b => b.click()));
  // 8b "Criar" no instante em que o arquivo volta nunca regrava a base
  await A.f.waitForTimeout(500); await tiraBase();
  const perg2 = await A.f.locator('#cOk').waitFor({ timeout: 15000 }).then(() => true, () => false);
  await poeBase(); if (await A.f.$('#cOk')) await A.f.click('#cOk').catch(() => { });
  const r8b = await A.f.evaluate(() => Promise.race([window.__c8, new Promise(r => setTimeout(() => r('presa'), 8000))]));
  const t8b = await lerTxt(), igual8b = t8b === (await A.f.evaluate(() => window.__txt8)), dias8b = JSON.parse(t8b).productionDays.length;
  caso(perg2 && r8b === 'terminou' && igual8b, '8b "Criar" no instante em que o arquivo volta: a base existente é lida, não regravada (' + JSON.stringify({ perg2, r8b, igual8b, dias8b }) + ')');

  // 8c a pergunta fecha sozinha no mesmo instante do clique em "Criar" (o clique da pessoa cai junto com o fechamento automático): a base nunca é regravada
  await A.f.waitForTimeout(500); await tiraBase();
  const perg3 = await A.f.locator('#cOk').waitFor({ timeout: 15000 }).then(() => true, () => false);
  await A.f.evaluate(() => { window.__cliques = 0; window.__junto = e => { if (!e.isTrusted && e.target.closest && e.target.closest('[data-close]')) { const b = document.querySelector('#cOk'); if (b) { window.__cliques++; b.click(); } } }; document.addEventListener('click', window.__junto, true); });
  await poeBase();
  const r8c = await A.f.evaluate(() => Promise.race([window.__c8, new Promise(r => setTimeout(() => r('presa'), 10000))]));
  await A.f.evaluate(() => document.removeEventListener('click', window.__junto, true));
  const t8c = await lerTxt(), igual8c = t8c === (await A.f.evaluate(() => window.__txt8)), con8c = await A.f.evaluate(() => vacPagina.conectado()), aberta8c = !!(await A.f.$('#cOk'));
  caso(perg3 && r8c === 'terminou' && con8c && !aberta8c && igual8c && (await A.f.evaluate(() => window.__cliques)) === 1, '8c "Criar" clicado no mesmo instante em que a pergunta fecha sozinha: a conexão termina, sem pergunta pendurada, e o arquivo devolvido não é regravado (' + JSON.stringify({ perg3, r8c, con8c, aberta8c, igual8c, cliques: await A.f.evaluate(() => window.__cliques), dias: JSON.parse(t8c).productionDays.length }) + ')');

  // 9 troca forçada dos 15 s no meio da digitação (a pessoa digita no segundo 15): o redesenho cai entre duas teclas e nada se perde nem embaralha
  await reler(A);
  const forca = () => A.f.evaluate(() => { App.renderAdiado = true; App.forcarTela = true; renderNow(); });
  const entreTeclas = async (n, abrir, sel, d1, d2, fim) => {
    await abrir(); const tem = await A.f.evaluate(s => { const e = [...document.querySelectorAll(s)].find(e => e.offsetParent && !e.disabled); if (!e) return false; document.querySelectorAll('[data-meio]').forEach(x => x.removeAttribute('data-meio')); e.setAttribute('data-meio', ''); return true; }, sel);
    if (!tem) { console.log('aviso: ' + sel + ' fora da tela; caso ' + n + ' não roda'); return; }
    const k = await A.f.evaluate(s => { const e = document.querySelector('[data-meio]'), L = [...document.querySelectorAll(s)]; return L.indexOf(e); }, sel);
    await A.f.click('[data-meio]'); await A.keyboard.press('Control+A'); await A.keyboard.type(d1);
    await forca(); await A.keyboard.type(d2);
    const r = await A.f.evaluate(([s, k]) => { const e = document.querySelectorAll(s)[k], a = document.activeElement; return { v: e && e.value, foco: a === e }; }, [sel, k]);
    caso(r.v === fim && r.foco, n + ' troca forçada (15 s) entre "' + d1 + '" e "' + d2 + '" em ' + sel + ': fica ' + JSON.stringify(fim) + ' com o foco (' + JSON.stringify(r) + ')');
    await A.f.evaluate(([s, k]) => { const e = document.querySelectorAll(s)[k]; if (e) { e.value = e.tagName === 'SELECT' ? e.value : e.defaultValue; e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); e.blur(); } }, [sel, k]); await A.f.waitForTimeout(400);
  };
  const lancT = async () => { await lancamento(); for (const t of turnos) { await abrirTurno(A, t); if (await A.f.evaluate(t => !!document.querySelector(`section.tl[data-tl="${t}"] [data-hxmin]:not([disabled])`), t)) return; } };
  await entreTeclas('9', lancT, '[data-hxmin]', '3', '7', '37');
  await entreTeclas('9b', async () => { await lancT(); await A.f.evaluate(() => { const s = [...document.querySelectorAll('[data-sq-resp]')].find(e => e.offsetParent && !e.disabled); if (s) { s.value = 'sim'; s.dispatchEvent(new Event('change', { bubbles: true })); } }); }, '[data-sq-qtd]', '5', '6', '56');
  await entreTeclas('9c', async () => { await A.f.evaluate(([d, sh]) => { App.opSel = { date: d, shiftId: sh }; App.route = 'shift'; renderNow(); }, [dd, sh0]); await A.f.waitForTimeout(400); }, '#opNote', 'Troca ', 'de bobina', 'Troca de bobina');

  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.deepEqual(fail, [], fail.length + ' caso(s) vermelho(s)');
}).catch(e => { console.error(e); process.exit(1); });
