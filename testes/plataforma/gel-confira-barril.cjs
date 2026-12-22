// Gestão de Gel › Pendências Almox › "Confira o barril": só lista, só lendo, sem entrar no total. Dados fictícios.
const assert = require('assert/strict');
require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async f => {
  await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy);
  const r = await f.evaluate(async () => {
    const L = D.act.filter(l => !l.manualBlock && !l.blockObs).map(l => l.lp).slice(0, 7), ev = (lp, type, at, o) => ({ id: uid(), type, at: '2026-11-15T' + at, lp, resp: 'Pessoa X', text: type, ...o }), tela = () => { ui.tab = 'pend'; render(); const h = document.querySelector('#bloqConf'); return { n: h ? +h.querySelector('.pill').textContent : 0, txt: h ? h.innerText + ' ' + h.nextElementSibling.innerText : '', botoes: h ? [...h.nextElementSibling.querySelectorAll('button,input')].filter(b => !b.dataset.detail).length : 0, total: pendencias().total }; };
    const antes = tela(), S0 = S.events; let grav = 0; const wb = fsWriteBase; fsWriteBase = (...a) => { grav++; return wb(...a); };
    const E = [ev(L[0], 'bloqueio', '08:00', { text: 'Problema <b>x</b>' }), ev(L[1], 'bloqueio', '08:00'), ev(L[1], 'liberacao', '08:00'), ev(L[2], 'obs', '08:00', { blocking: true, text: 'suspeita' }), ev(L[3], 'obs', '08:00', { blocking: true, deleted: true }), ev(L[4], 'liberacao', '08:00'), ev(L[4], 'bloqueio', '08:10', { text: 'Não localizado' }), ev(L[4], 'audit', '09:00', { found: true }), ev(L[5], 'bloqueio', '08:00'), ev('LP-QUE-SAIU', 'bloqueio', '08:00'), ev(L[6], 'liberacao', '08:00'), ev(L[6], 'bloqueio', '09:00')];
    S.events = S0.concat(E); S.lps.set(L[5], { ...S.lps.get(L[5]), manualBlock: true }); memoClear(); const d = tela(), lps = bloqConferir().map(e => e.lp).sort(); await new Promise(r => setTimeout(r, 300)); return { antes, d, lps, esp: [L[0], L[2], L[6]].sort(), grav };
  });
  assert.equal(r.antes.n, 0, 'sem caso, a seção não aparece'); assert.deepEqual(r.lps, r.esp); assert.equal(r.d.n, 3); assert.equal(r.d.total, r.antes.total, 'não muda o total de pendências'); assert.equal(r.d.botoes, 0, 'nenhum botão que grave'); assert.equal(r.grav, 0);
  assert.match(r.d.txt, /Confira o barril/); assert.match(r.d.txt, /Problema <b>x<\/b>/); assert.doesNotMatch(r.d.txt, /perdid|perdeu/i); console.log('ok Gel: "Confira o barril" lista só bloqueio sem liberação, sem gravar e sem mudar o total');
});
