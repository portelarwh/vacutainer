// EQ-ARV-06 · Linha 360°: gargalo, limitante, espera e maior tempo produzindo comparam só equipamentos sem pai; no ponto com o pai e o
// subsistema vale o estado do pai. 30 cenários sorteados contra a conta feita aqui, metade sem árvore (tudo como antes). Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs'), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
let s = 77; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 2147483648 * n));
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erros = []; page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await quadro(page, 'Módulo Linha 360°'); await f.waitForSelector('#cv');
    const ids = await f.evaluate(() => pontos().slice(0, 5).map(p => p.id));
    for (let k = 0; k < 30; k++) {
      const arv = k % 2, E = [];
      for (let r = 0; r < 4; r++) { const p = 'R' + r; E.push({ codigo: p }); for (let i = 0; i < 1 + rnd(2); i++) { const c = p + 'F' + i; E.push({ codigo: c, pai: p }); if (rnd(2)) E.push({ codigo: c + 'N', pai: c }); } }
      const pai = arv ? Object.fromEntries(E.map(e => [e.codigo, e.pai])) : {}, onde = Object.fromEntries(E.map(e => [e.codigo, rnd(6) ? ids[rnd(5)] : null]));
      const it = E.filter(() => rnd(8)).map(e => ({ dia: '2026-11-10', equipamento: e.codigo, prodMin: 1 + rnd(400), paradaMin: rnd(60), bloqMin: rnd(200), ociosaMin: rnd(80), limitouMin: rnd(200) }));
      const r = await f.evaluate(({ E, it, onde, arv }) => { const c = JSON.parse(JSON.stringify(vacCad())); c.equipamentos = E.map(e => ({ nome: e.codigo, linha: 'VAC', tipo: 'equipamento', ativo: true, codigo: e.codigo, ...(arv && e.pai ? { pai: e.pai } : {}) })); vacDemo.salvar('cad', c);
        for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: Object.keys(onde).filter(c => onde[c] === p.id) } }, { silencio: true });
        Ext.oee = { ...Ext.oee, estadosEquipamento: { dias: 14, itens: it } }; const n = estadosNum(); return { g: n.ge, l: n.le, R: Object.fromEntries(Object.entries(n.R).map(([k, r]) => [k, [r.P, r.D, r.B, r.O, r.L, r.espera]])), html: faixaEst() }; }, { E, it, onde, arv });
      const K = it.map(i => ({ c: i.equipamento, P: i.prodMin, D: i.paradaMin, B: i.bloqMin, O: i.ociosaMin, L: i.limitouMin })), noMapa = K.filter(x => onde[x.c]), pr = noMapa.filter(x => !pai[x.c]);
      const itp = x => x.P / (x.P + x.D), tot = x => x.P + x.D + x.B + x.O;
      const g = pr.filter(x => (x.P + x.D) / tot(x) >= .5).sort((a, b) => itp(a) - itp(b) || b.D - a.D)[0], l = pr.filter(x => x.L > 0).sort((a, b) => b.L - a.L)[0], R = {};
      for (const id of ids) { const L = noMapa.filter(x => onde[x.c] === id), tem = c => L.some(x => x.c === c), fica = L.filter(x => { for (let p = pai[x.c]; p; p = pai[p]) if (tem(p)) return false; return true; }); if (!fica.length) continue;
        const o = fica.reduce((t, x) => ({ P: t.P + x.P, D: t.D + x.D, B: t.B + x.B, O: t.O + x.O, L: t.L + x.L }), { P: 0, D: 0, B: 0, O: 0, L: 0 }); R[id] = [o.P, o.D, o.B, o.O, o.L, fica.some(x => !pai[x.c]) && itp(o) >= .92 && o.P / tot(o) < .9]; }
      assert.deepEqual([r.g, r.l, r.R], [g ? g.c : null, l ? l.c : null, R], 'cenário ' + k + (arv ? ' com árvore' : ' sem árvore'));
      assert.match(r.html, /Gargalo do período/);
    }
    assert.deepEqual(erros, []); console.log('linha-area: ok (30 cenários)');
  } catch (e) { console.error('FALHA linha-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
