// PROD-CONF-SCRAP (regressão, 24/12/2026): o scrap do turno lançado em duas estações nunca grava por cima, sem aviso, o que a outra gravou.
// O popup guarda o que mostrou ao abrir e avisa com os dois totais (3.2.176, PROD-REDESENHO-OUTROS); sem a base relida, a fila acha o
// conflito por campo ao reaplicar. Cenários; a outra estação (B) grava depois que o quadro de A abriu:
//   1  total do turno, A sem reler: nada por cima; o conflito tem o valor de B e o digitado.
//   2  total do turno, A releu: o quadro avisa com os dois totais e fica aberto; Gravar de novo grava o digitado.
//   3  A já tinha gravado o scrap antes; B grava; A sem reler: nada por cima; conflito.
//   4  scrap por catálogo, mesmo catálogo, A sem reler: nada por cima; conflito.
//   5  B grava por máquina (total e máquinas); A grava só o total sem reler: nada por cima; conflito.
//   6  B grava outros descartes; A grava o total sem reler: os descartes de B ficam e o total de A é gravado.
// PROD-CONF-SCRAP-CAT (25/12/2026): por catálogo, o choque é do catálogo, não do turno inteiro, e o aviso mostra peças:
//   7  catálogos diferentes do mesmo turno, A sem reler (duas alterações na fila): os dois ficam, o total é a soma, sem conflito.
//   8  mesmo catálogo: um conflito só, com o nome do catálogo e os valores em peças (sem JSON).
//   9  B gravou o total do turno; A um catálogo: conflito (somar daria um valor que ninguém digitou).
//   10 A grava só o total sobre um turno por catálogo em que B gravou outro catálogo: conflito; o detalhe de B fica.
//   11 A apaga o seu catálogo (era o único); B gravou outro: fica só o de B, sem conflito.
//   12 A viu só o total; B trocou o total por catálogos de mesma soma; A grava outro total: conflito; o detalhe de B fica.
//   14 A grava o quadro do catálogo sem mudar o total (só os descartes); B mudou o total do mesmo catálogo: conflito, o de B fica.
//   13 outros descartes do mesmo catálogo: conflito legível (sem JSON).
// PROD-CONF-SCRAP-RELER (25/12/2026): "A sem reler" é garantido pelo teste. Cerca de 2,5 s depois de gravar, A relê a base sozinha; quando isso
// caía entre a gravação de B e a de A, A já conhecia o valor de B e gravar por cima estava certo (o 8 falhava conforme a velocidade da máquina).
// E a releitura sozinha é provada na tela, com o quadro do catálogo aberto, nas duas ordens:
//   15 o quadro mostra 45, B grava 71, A relê sozinha, A grava 1.240: avisa e não grava; Gravar de novo grava.
//   16 o mesmo sem reler: conflito com os dois valores.
//   17 a releitura chegou e a tela ainda não se redesenhou: o quadro aberto nesse instante já mostra o valor da outra estação.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  let falhas = 0; const caso = (c, t, x) => { if (c) console.log('ok ' + t); else { console.log('VERMELHO ' + t + ' · ' + (typeof x === 'string' ? x : JSON.stringify(x))); falhas++; } };
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }).catch(() => { });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const psB = async (dia, ps) => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia).shifts.find(s => s.id === ps);
  const { dia, ps } = await A.f.evaluate(() => { const d = curDay(); return { dia: d.id, ps: d.shifts[0].id }; });
  const reset = async () => { for (const p of [A, B]) await p.f.evaluate(async () => { window.__seg = null; document.querySelectorAll('.overlay').forEach(x => x.remove()); if (Store.S.conflict) await Store.resolveReload(); await Store.checkExternal(); }); await A.f.waitForTimeout(900); };
  /* segura: a base que esta estação lê do disco fica a de agora (as releituras sozinhas não acham novidade) até ela gravar */
  const segura = p => p.f.evaluate(async () => { if (window.__seg) return; const P = FileSystemFileHandle.prototype; if (!P.__gfS) { P.__gfS = P.getFile; P.getFile = async function () { return this.name === 'oee-vacutainer-base.json' && window.__seg ? window.__seg : P.__gfS.call(this); }; }
    const f = await P.__gfS.call(await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')); window.__seg = new File([await f.text()], f.name, { lastModified: f.lastModified }); });
  const solta = p => p.f.evaluate(() => { window.__seg = null; });
  const abre = (c, p = A) => p.f.evaluate(([d, p, c]) => { document.querySelectorAll('.overlay').forEach(x => x.remove()); TurnoCard.abrir({ id: d }, p, c == null ? undefined : c); }, [dia, ps, c]);
  const clica = (v, p = A) => p.f.evaluate(async v => { window.__seg = null; document.querySelectorAll('.toast').forEach(x => x.remove()); const el = [...document.querySelectorAll('.overlay')].pop(), so = el.querySelector('#scSo'); if (so && !so.checked) { so.checked = true; so.onchange(); } if (v != null) el.querySelector('#scTot').value = String(v);
    el.querySelector('#scOk').click(); await new Promise(r => setTimeout(r, 300)); await Store.flush().catch(() => { }); await new Promise(r => setTimeout(r, 1500));
    return { aberto: !!document.querySelector('#scOk'), choques: (Store.S.conflict && Store.S.conflict.choques) || null, toasts: [...document.querySelectorAll('.toast')].map(x => x.innerText).join(' | ').slice(0, 400) }; }, v);
  const bGrava = async (fn, ...a) => { await segura(A); await B.f.evaluate(([fn, d, p, a]) => Actions[fn](d, p, ...a), [fn, dia, ps, a]); await grava(B); };
  /* 1 */ await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 50);
  const r1 = await clica(30), b1 = await psB(dia, ps);
  caso(b1.scrap === 50 && r1.choques && r1.choques.some(c => c.agora === '50' && c.voce === '30'), '1 total, A sem reler: nada por cima; o conflito tem o valor de B e o digitado', JSON.stringify({ b: b1.scrap, r1 }));
  /* 2 */ await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 51); await solta(A); await A.f.evaluate(() => Store.checkExternal()); await A.f.waitForTimeout(900);
  const r2 = await clica(32), b2 = (await psB(dia, ps)).scrap, r2b = await clica(null), b2b = (await psB(dia, ps)).scrap;
  caso(b2 === 51 && r2.aberto && /51/.test(r2.toasts) && /50/.test(r2.toasts) && b2b === 32, '2 total, A releu: aviso com os dois totais; Gravar de novo grava o digitado', JSON.stringify({ b2, r2, b2b }));
  /* 3 */ await reset(); await A.f.evaluate(([d, p]) => Actions.setShiftField(d, p, 'scrap', 11), [dia, ps]); await grava(A); await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 52);
  const r3 = await clica(33), b3 = (await psB(dia, ps)).scrap;
  caso(b3 === 52 && r3.choques && r3.choques.some(c => c.agora === '52' && c.voce === '33'), '3 A já tinha gravado; B grava; A sem reler: nada por cima; conflito', JSON.stringify({ b3, r3 }));
  /* 4 */ await reset(); await abre('CAT-FICT'); await bGrava('setScrapCatalogo', 'CAT-FICT', 70, null);
  const r4 = await clica(40), c4 = ((await psB(dia, ps)).scrapCat || {})['CAT-FICT'];
  caso(c4 && c4.total === 70 && r4.choques && r4.choques.length > 0, '4 mesmo catálogo, A sem reler: nada por cima; conflito', JSON.stringify({ c4, ch: r4.choques && r4.choques.length }));
  /* 5 */ await reset(); await abre(null); await segura(A); await B.f.evaluate(([d, p]) => { Actions.setShiftField(d, p, 'scrap', 9); Actions.setShiftField(d, p, 'scrapMaq', { 'M-FICT': 9 }); }, [dia, ps]); await grava(B);
  const r5 = await clica(34), p5 = await psB(dia, ps);
  caso(p5.scrap === 9 && p5.scrapMaq && p5.scrapMaq['M-FICT'] === 9 && r5.choques && r5.choques.some(c => c.agora === '9' && c.voce === '34'), '5 B por máquina; A só o total sem reler: nada por cima; conflito', JSON.stringify({ s: p5.scrap, m: p5.scrapMaq, r5 }));
  /* 6 */ await reset(); await abre(null); await bGrava('setScrapDescartes', '', { 'D-FICT': 5 });
  const r6 = await clica(35), p6 = await psB(dia, ps);
  caso(p6.scrap === 35 && p6.scrapDesc && p6.scrapDesc['']['D-FICT'] === 5 && !r6.choques, '6 B grava outros descartes; A grava o total sem reler: os dois ficam', JSON.stringify({ s: p6.scrap, d: p6.scrapDesc, r6 }));
  const setA = (fn, ...a) => A.f.evaluate(([fn, d, p, a]) => { window.__seg = null; Actions[fn](d, p, ...a); }, [fn, dia, ps, a]);
  const tenta = () => A.f.evaluate(async () => { await Store.flush().catch(() => { }); await new Promise(r => setTimeout(r, 1500)); return { ch: (Store.S.conflict && Store.S.conflict.choques) || null, falha: (Store.S.conflict && Store.S.conflict.falha) || null, texto: Store.S.conflict ? (conflictModal(), [...document.querySelectorAll('.overlay')].pop().innerText) : '' }; });
  const zera = async () => { await reset(); await A.f.evaluate(([d, p]) => { Actions.setShiftField(d, p, 'scrap', null); Actions.setScrapDescartes(d, p, '', {}); }, [dia, ps]); await grava(A); await reset(); };
  const v = (p, c) => ((p.scrapCat || {})[c] || {}).total, res = p => ({ s: p.scrap, c: p.scrapCat });
  /* 7 */ await zera(); await bGrava('setScrapCatalogo', 'CAT-B', 70, null); await setA('setScrapCatalogo', 'CAT-A', 40, null); await setA('setScrapCatalogo', 'CAT-A', 45, { 'M-FICT': 45 });
  const r7 = await tenta(), p7 = await psB(dia, ps);
  caso(!r7.ch && !r7.falha && v(p7, 'CAT-A') === 45 && v(p7, 'CAT-B') === 70 && p7.scrap === 115 && p7.scrapCat['CAT-A'].maq['M-FICT'] === 45, '7 catálogos diferentes do mesmo turno: os dois ficam e o total é a soma', { ...res(p7), r7 });
  /* 8 */ await reset(); await bGrava('setScrapCatalogo', 'CAT-A', 71, null); await setA('setScrapCatalogo', 'CAT-A', 1240, null);
  const r8 = await tenta(), p8 = await psB(dia, ps), c8 = (r8.ch || [])[0] || {};
  caso(v(p8, 'CAT-A') === 71 && (r8.ch || []).length === 1 && /CAT-A/.test(c8.onde) && c8.agora === '71 peças' && c8.voce === '1.240 peças' && /^45 peças/.test(c8.antes) && !/[{}]/.test(r8.texto) && c8.por === 'Pessoa Fictícia B', '8 mesmo catálogo: um conflito, com o catálogo e os valores em peças', { ...res(p8), r8 });
  /* 9 */ await zera(); await setA('setShiftField', 'scrap', 50); await grava(A); await reset(); await bGrava('setShiftField', 'scrap', 60); await setA('setScrapCatalogo', 'CAT-A', 40, null);
  const r9 = await tenta(), p9 = await psB(dia, ps);
  caso(p9.scrap === 60 && !p9.scrapCat && (r9.ch || []).length === 1 && r9.ch[0].agora === '60 peças' && r9.ch[0].antes === '50 peças' && /CAT-A 40 peças/.test(r9.ch[0].voce), '9 B gravou o total, A um catálogo: conflito', { ...res(p9), r9 });
  /* 10 */ await zera(); await setA('setScrapCatalogo', 'CAT-A', 10, null); await grava(A); await reset(); await bGrava('setScrapCatalogo', 'CAT-B', 70, null); await setA('setShiftField', 'scrap', 30);
  const r10 = await tenta(), p10 = await psB(dia, ps);
  caso(p10.scrap === 80 && v(p10, 'CAT-B') === 70 && (r10.ch || []).length === 1 && !/[{}]/.test(r10.texto) && /CAT-B 70 peças/.test(r10.ch[0].agora) && /30 peças/.test(r10.ch[0].voce), '10 A grava só o total e B outro catálogo: conflito; o detalhe de B fica', { ...res(p10), r10 });
  /* 11 */ await zera(); await setA('setScrapCatalogo', 'CAT-A', 10, null); await grava(A); await reset(); await bGrava('setScrapCatalogo', 'CAT-B', 70, null); await setA('setScrapCatalogo', 'CAT-A', null, null);
  const r11 = await tenta(), p11 = await psB(dia, ps);
  caso(!r11.ch && p11.scrap === 70 && v(p11, 'CAT-B') === 70 && !('CAT-A' in p11.scrapCat), '11 A apaga o seu catálogo, B gravou outro: fica o de B, sem conflito', { ...res(p11), r11 });
  /* 12 */ await zera(); await setA('setShiftField', 'scrap', 50); await grava(A); await reset(); await bGrava('setScrapCatalogo', 'CAT-B', 50, null); await bGrava('setScrapCatalogo', '', null, null); await setA('setShiftField', 'scrap', 35);
  const r12 = await tenta(), p12 = await psB(dia, ps);
  caso(v(p12, 'CAT-B') === 50 && (r12.ch || []).length === 1 && /CAT-B 50 peças/.test(r12.ch[0].agora), '12 B detalhou por catálogo com a mesma soma; A grava outro total: conflito', { ...res(p12), r12 });
  /* 13 */ await zera(); await bGrava('setScrapDescartes', 'CAT-A', { 'D-FICT': 5 }); await setA('setScrapDescartes', 'CAT-A', { 'D-FICT': 7 });
  const r13 = await tenta(), p13 = await psB(dia, ps);
  caso(p13.scrapDesc['CAT-A']['D-FICT'] === 5 && (r13.ch || []).length === 1 && !/[{}]/.test(r13.texto) && r13.ch[0].agora === 'D-FICT 5' && r13.ch[0].voce === 'D-FICT 7', '13 outros descartes: conflito legível', r13);
  /* 14 */ await zera(); await setA('setScrapCatalogo', 'CAT-A', 10, null); await grava(A); await reset(); await bGrava('setScrapCatalogo', 'CAT-A', 20, null); await setA('setScrapDescartes', 'CAT-A', { 'D-FICT': 9 }); await setA('setScrapCatalogo', 'CAT-A', 10, null);
  const r14 = await tenta(), p14 = await psB(dia, ps);
  caso(v(p14, 'CAT-A') === 20 && (r14.ch || []).length === 1 && r14.ch[0].agora === '20 peças' && r14.ch[0].voce === '10 peças', '14 A regrava o total que via e B mudou o mesmo catálogo: conflito, nada por cima', { ...res(p14), r14 });
  /* 15 a 17, nas duas ordens: X tem o quadro aberto e Y grava o mesmo catálogo */
  for (const [X, Y, o] of [[A, B, 'A no quadro, B grava'], [B, A, 'B no quadro, A grava']]) {
    const yGrava = async n => { await Y.f.evaluate(([d, p, n]) => { window.__seg = null; Actions.setScrapCatalogo(d, p, 'CAT-A', n, null); }, [dia, ps, n]); await grava(Y); };
    const pre = async () => { await zera(); await setA('setScrapCatalogo', 'CAT-A', 45, null); await grava(A); await reset(); await X.bringToFront(); };
    await pre(); await abre('CAT-A', X); await yGrava(71); await X.f.waitForFunction(([d, p]) => { if (!window.__rl) { window.__rl = 1; setTimeout(() => { window.__rl = 0; Store.checkExternal(); }, 500); } return Store.S.db.productionDays.find(x => x.id === d).shifts.find(x => x.id === p).scrapCat['CAT-A'].total === 71; }, [dia, ps], { polling: 100 });
    const q = await clica(1240, X), m1 = v(await psB(dia, ps), 'CAT-A'), q2 = await clica(null, X), m2 = v(await psB(dia, ps), 'CAT-A');
    caso(m1 === 71 && q.aberto && /Outra estação gravou/.test(q.toasts) && /71/.test(q.toasts) && /45/.test(q.toasts) && m2 === 1240 && !q2.aberto, `15 ${o}, releitura sozinha: avisa, não grava por cima; de novo grava`, { m1, q, m2, q2 });
    await pre(); await abre('CAT-A', X); await segura(X); await yGrava(72); const w = await clica(1240, X), m3 = v(await psB(dia, ps), 'CAT-A');
    caso(m3 === 72 && (w.choques || []).length === 1 && w.choques[0].agora === '72 peças' && w.choques[0].voce === '1.240 peças', `16 ${o}, sem reler: conflito, nada por cima`, { m3, w });
    await pre(); await segura(X); await yGrava(73);
    const z = await X.f.evaluate(async ([d, p]) => { let r = null; Store.on(w => { if (w === 'reloaded' && !r) { const velha = Store.S.dbTela !== Store.S.db; TurnoCard.abrir({ id: d }, p, 'CAT-A'); r = { velha, total: [...document.querySelectorAll('.overlay')].pop().querySelector('#scTot').value }; } }); window.__seg = null; await Store.checkExternal(); return r; }, [dia, ps]);
    caso(z && z.velha && z.total === '73', `17 ${o}, antes do redesenho: o quadro já abre com o valor da outra`, z);
  }
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)');
});
