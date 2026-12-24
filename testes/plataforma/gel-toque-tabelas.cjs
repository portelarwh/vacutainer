// Gestão de Gel: área de toque de pelo menos 24 px no "i" e no botão de recolher, tabelas com título e cabeçalho para leitor de tela (sem mudar o
// desenho nem a impressão) e o selo "liberação não gravada" na tabela de lotes, na TV e na planilha (GEL-PRESO 7). Dados fictícios.
const assert = require('assert/strict'), src = require('../../scripts/html.cjs').load().text('motor/gel');
/* vale para todas, inclusive as das janelas: nenhuma tabela sem título e nenhum cabeçalho sem scope */
assert.equal((src.match(/<table\b/g) || []).length, (src.match(/<table\b[^>]*><caption class="cv"><span>/g) || []).length); assert.deepEqual(src.match(/<th(?![\w])(?! scope="col")[^>]{0,40}/g), null);
require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  await f.waitForFunction(() => S.mode === 'file' && FS.on && !FS.busy);
  const abas = await f.evaluate(() => TABS.map(t => t[0])), falhas = [];
  for (const larg of [1366, 390]) {
    await p.setViewportSize({ width: larg, height: 900 });
    for (const a of abas) {
      const r = await f.evaluate(async a => {
        ui.tab = a; if (a === 'lotes') ui.lotView = 'lp'; render(); await new Promise(r => setTimeout(r, 60)); const P = document.querySelector('#panel'), o = { alvo: [], tab: [], n: 0, t: 0 };
        for (const b of P.querySelectorAll('.colbtn,button.ib')) { b.scrollIntoView({ block: 'center', inline: 'center' }); const q = b.getBoundingClientRect(); if (!q.width || b.closest('.vac-dup')) continue;   /* título repetido que a casca esconde */ o.n++; const cx = q.x + q.width / 2, cy = q.y + q.height / 2, W = document.documentElement.clientWidth;
          /* nos quatro lados a 11,5 px do centro o clique ainda é do botão; o ponto que cai fora da tela não conta */
          for (const [dx, dy] of [[-11.5, 0], [11.5, 0], [0, -11.5], [0, 11.5]]) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= W || y >= innerHeight) continue; const e = document.elementFromPoint(x, y); if (e !== b) { o.alvo.push([b.className, b.dataset.info || b.dataset.colkey, dx, dy, e && (e.id || e.className || e.tagName)]); break; } } }
        for (const t of P.querySelectorAll('table')) { o.t++; const c = t.caption, q = c && c.getBoundingClientRect(); if (!c || !c.textContent.trim() || q.height > 0 || [...t.tHead ? t.tHead.querySelectorAll('th') : []].some(h => h.scope !== 'col')) o.tab.push([c && c.textContent, t.innerText.slice(0, 60)]); }
        return o; }, a);
      if (r.alvo.length) falhas.push([larg, a, 'alvo', r.alvo.slice(0, 4)]); if (r.tab.length) falhas.push([larg, a, 'tabela', r.tab]);
      if (larg === 1366 && a === 'painel') assert.ok(r.n > 5, 'botões medidos na Visão Geral: ' + r.n);
    }
  }
  assert.deepEqual(falhas, []);
  // impressão: o "i" some da área extra e o título continua fora do papel
  await p.setViewportSize({ width: 1366, height: 900 }); await p.emulateMedia({ media: 'print' });
  assert.deepEqual(await f.evaluate(() => { ui.tab = 'pend'; render(); return [...document.querySelectorAll('caption')].filter(c => c.getBoundingClientRect().height > 0).length; }), 0); await p.emulateMedia({ media: 'screen' });
  // títulos vêm da seção que a pessoa vê
  assert.ok(await f.evaluate(() => [...document.querySelectorAll('#panel caption')].some(c => c.textContent === 'Baixa registrada, LP ainda no relatório')));

  assert.match(await f.locator('#panel').ariaSnapshot(), /table "Baixa registrada, LP ainda no relatório"/, 'o leitor de tela anuncia o título');

  // GEL-PRESO 7: liberação só na fila
  const r = await f.evaluate(async () => {
    const lp = D.act.find(l => l._elig && !l.inUse).lp, tela = v => { ui.tab = 'lotes'; ui.lotView = v; render(); return (document.querySelector('#panel').innerText.match(/liberação não gravada/g) || []).length; }, csv = () => { let x = ''; const o = offerFile; offerFile = (n, d) => { x = d; }; try { exportFifo(); } finally { offerFile = o; } return (x.match(/Liberação não gravada na pasta/g) || []).length; }, tv = () => (tvFila().match(/liberação não gravada/g) || []).length;
    const zero = [tela('lp'), tela('lote'), csv(), tv()]; const w = fsWriteBase; fsWriteBase = async () => { throw new Error('pasta fora'); };
    const ch = newCh(); ch.lps.set.push({ ...S.lps.get(lp) }); ch.events.push({ id: uid(), type: 'liberacao', at: nowDT(), lp, resp: 'Pessoa X', text: 'Liberado para a fila' }); await backend.commit(ch); const fila = [tela('lp'), tela('lote'), csv(), tv()];
    /* GEL-PRESO 7: observação antiga impeditiva só editada não tira o selo; bloqueado de novo, ainda na fila, tira */
    const ce = newCh(); ce.events.push({ id: 'obsVelha', type: 'obs', at: nowDT(), lp, resp: 'Pessoa X', text: 'só editada', blocking: true }); FS.pending.push(ce); const editada = libNaFila(lp); FS.pending.splice(FS.pending.indexOf(ce), 1);
    const cb = newCh(); cb.lps.set.push({ ...S.lps.get(lp), manualBlock: true }); cb.events.push({ id: uid(), type: 'bloqueio', at: nowDT(), lp, resp: 'Pessoa X', text: 'de novo' }); await backend.commit(cb); const deNovo = [tela('lp'), tela('lote'), csv(), tv(), !!S.lps.get(lp).manualBlock];
    fsWriteBase = w; await fsFlush(); for (let i = 0; i < 100 && (FS.busy || FS.pending.length); i++) await new Promise(r => setTimeout(r, 50)); return { zero, fila, editada, deNovo, fim: [tela('lp'), tela('lote'), csv(), tv()] }; });
  assert.deepEqual(r.zero, [0, 0, 0, 0]); assert.deepEqual(r.fila.slice(0, 3), [1, 1, 1]); assert.equal(r.fila[3], 1, 'selo na TV'); assert.equal(r.editada, true, 'observação antiga editada não tira o selo'); assert.deepEqual(r.deNovo, [0, 0, 0, 0, true], 'bloqueado de novo na fila: sem o selo de liberação'); assert.deepEqual(r.fim, [0, 0, 0, 0], 'gravou, o selo sai');
  assert.deepEqual(erros, []); console.log('ok Gel: alvos de toque de 24 px, tabelas com título e cabeçalho, e selo da liberação que ainda não foi gravada');
}).catch(e => { console.error(e); process.exit(1); });
