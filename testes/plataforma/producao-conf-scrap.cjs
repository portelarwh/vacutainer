// PROD-CONF-SCRAP (regressão, 24/12/2026): o scrap do turno lançado em duas estações nunca grava por cima, sem aviso, o que a outra gravou.
// O popup guarda o que mostrou ao abrir e avisa com os dois totais (3.2.176, PROD-REDESENHO-OUTROS); sem a base relida, a fila acha o
// conflito por campo ao reaplicar. Seis cenários; a outra estação (B) grava depois que o quadro de A abriu:
//   1  total do turno, A sem reler: nada por cima; o conflito tem o valor de B e o digitado.
//   2  total do turno, A releu: o quadro avisa com os dois totais e fica aberto; Gravar de novo grava o digitado.
//   3  A já tinha gravado o scrap antes; B grava; A sem reler: nada por cima; conflito.
//   4  scrap por catálogo, mesmo catálogo, A sem reler: nada por cima; conflito.
//   5  B grava por máquina (total e máquinas); A grava só o total sem reler: nada por cima; conflito.
//   6  B grava outros descartes; A grava o total sem reler: os descartes de B ficam e o total de A é gravado.
// Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  let falhas = 0; const caso = (c, t, x) => { if (c) console.log('ok ' + t); else { console.log('VERMELHO ' + t + ' · ' + x); falhas++; } };
  const quieto = p => p.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }).catch(() => { });
  const grava = async p => { await p.f.evaluate(() => Store.flush().catch(() => { })); await quieto(p); };
  const psB = async (dia, ps) => (await arquivo('oee-vacutainer-base.json')).productionDays.find(d => d.id === dia).shifts.find(s => s.id === ps);
  const { dia, ps } = await A.f.evaluate(() => { const d = curDay(); return { dia: d.id, ps: d.shifts[0].id }; });
  const reset = async () => { for (const p of [A, B]) await p.f.evaluate(async () => { document.querySelectorAll('.overlay').forEach(x => x.remove()); if (Store.S.conflict) await Store.resolveReload(); await Store.checkExternal(); }); await A.f.waitForTimeout(900); };
  const abre = c => A.f.evaluate(([d, p, c]) => { document.querySelectorAll('.overlay').forEach(x => x.remove()); TurnoCard.abrir({ id: d }, p, c == null ? undefined : c); }, [dia, ps, c]);
  const clica = v => A.f.evaluate(async v => { const el = [...document.querySelectorAll('.overlay')].pop(), so = el.querySelector('#scSo'); if (so && !so.checked) { so.checked = true; so.onchange(); } if (v != null) el.querySelector('#scTot').value = String(v);
    el.querySelector('#scOk').click(); await new Promise(r => setTimeout(r, 300)); await Store.flush().catch(() => { }); await new Promise(r => setTimeout(r, 1500));
    return { aberto: !!document.querySelector('#scOk'), choques: (Store.S.conflict && Store.S.conflict.choques) || null, toasts: [...document.querySelectorAll('.toast')].map(x => x.innerText).join(' | ').slice(0, 400) }; }, v);
  const bGrava = async (fn, ...a) => { await B.f.evaluate(([fn, d, p, a]) => Actions[fn](d, p, ...a), [fn, dia, ps, a]); await grava(B); };
  /* 1 */ await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 50);
  const r1 = await clica(30), b1 = await psB(dia, ps);
  caso(b1.scrap === 50 && r1.choques && r1.choques.some(c => c.agora === '50' && c.voce === '30'), '1 total, A sem reler: nada por cima; o conflito tem o valor de B e o digitado', JSON.stringify({ b: b1.scrap, r1 }));
  /* 2 */ await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 51); await A.f.evaluate(() => Store.checkExternal()); await A.f.waitForTimeout(900);
  const r2 = await clica(32), b2 = (await psB(dia, ps)).scrap, r2b = await clica(null), b2b = (await psB(dia, ps)).scrap;
  caso(b2 === 51 && r2.aberto && /51/.test(r2.toasts) && /50/.test(r2.toasts) && b2b === 32, '2 total, A releu: aviso com os dois totais; Gravar de novo grava o digitado', JSON.stringify({ b2, r2, b2b }));
  /* 3 */ await reset(); await A.f.evaluate(([d, p]) => Actions.setShiftField(d, p, 'scrap', 11), [dia, ps]); await grava(A); await reset(); await abre(null); await bGrava('setShiftField', 'scrap', 52);
  const r3 = await clica(33), b3 = (await psB(dia, ps)).scrap;
  caso(b3 === 52 && r3.choques && r3.choques.some(c => c.agora === '52' && c.voce === '33'), '3 A já tinha gravado; B grava; A sem reler: nada por cima; conflito', JSON.stringify({ b3, r3 }));
  /* 4 */ await reset(); await abre('CAT-FICT'); await bGrava('setScrapCatalogo', 'CAT-FICT', 70, null);
  const r4 = await clica(40), c4 = ((await psB(dia, ps)).scrapCat || {})['CAT-FICT'];
  caso(c4 && c4.total === 70 && r4.choques && r4.choques.length > 0, '4 mesmo catálogo, A sem reler: nada por cima; conflito', JSON.stringify({ c4, ch: r4.choques && r4.choques.length }));
  /* 5 */ await reset(); await abre(null); await B.f.evaluate(([d, p]) => { Actions.setShiftField(d, p, 'scrap', 9); Actions.setShiftField(d, p, 'scrapMaq', { 'M-FICT': 9 }); }, [dia, ps]); await grava(B);
  const r5 = await clica(34), p5 = await psB(dia, ps);
  caso(p5.scrap === 9 && p5.scrapMaq && p5.scrapMaq['M-FICT'] === 9 && r5.choques && r5.choques.some(c => c.agora === '9' && c.voce === '34'), '5 B por máquina; A só o total sem reler: nada por cima; conflito', JSON.stringify({ s: p5.scrap, m: p5.scrapMaq, r5 }));
  /* 6 */ await reset(); await abre(null); await bGrava('setScrapDescartes', '', { 'D-FICT': 5 });
  const r6 = await clica(35), p6 = await psB(dia, ps);
  caso(p6.scrap === 35 && p6.scrapDesc && p6.scrapDesc['']['D-FICT'] === 5 && !r6.choques, '6 B grava outros descartes; A grava o total sem reler: os dois ficam', JSON.stringify({ s: p6.scrap, d: p6.scrapDesc, r6 }));
  assert.deepEqual(erros, { A: [], B: [] }, 'sem erro de JavaScript');
  assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)');
});
