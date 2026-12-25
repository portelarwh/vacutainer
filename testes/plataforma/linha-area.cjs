// EQ-ARV-06 · Linha 360°: gargalo, limitante, espera e maior tempo produzindo comparam só equipamentos sem pai; os
// valores dos pontos nas camadas não mudam com a árvore. 60 cenários sorteados contra a conta feita aqui, metade sem árvore (tudo como antes). Dados fictícios.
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
    let comEsp = 0;
    for (let k = 0; k < 60; k++) {
      const arv = k % 2, E = [];
      for (let r = 0; r < 4; r++) { const p = 'R' + r; E.push({ codigo: p }); for (let i = 0; i < 1 + rnd(2); i++) { const c = p + 'F' + i; E.push({ codigo: c, pai: p }); if (rnd(2)) E.push({ codigo: c + 'N', pai: c }); } }
      const pai = arv ? Object.fromEntries(E.map(e => [e.codigo, e.pai])) : {}, onde = Object.fromEntries(E.map(e => [e.codigo, rnd(6) ? ids[rnd(5)] : null]));
      const it = E.filter(() => rnd(8)).map(e => ({ dia: '2026-11-10', equipamento: e.codigo, prodMin: 1 + rnd(400), paradaMin: rnd(60), bloqMin: rnd(200), ociosaMin: rnd(80), limitouMin: rnd(200) }));
      const r = await f.evaluate(({ E, it, onde, arv }) => { const c = JSON.parse(JSON.stringify(vacCad())); c.equipamentos = E.map(e => ({ nome: e.codigo, linha: 'VAC', tipo: 'equipamento', ativo: true, codigo: e.codigo, ...(arv && e.pai ? { pai: e.pai } : {}) })); vacDemo.salvar('cad', c);
        for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: Object.keys(onde).filter(c => onde[c] === p.id) } }, { silencio: true });
        Ext.oee = { ...Ext.oee, estadosEquipamento: { dias: 14, itens: it } }; const n = estadosNum(); return { g: n.ge, l: n.le, R: Object.fromEntries(Object.entries(n.R).map(([k, r]) => [k, [r.P, r.D, r.B, r.O, r.L]])), esp: Object.keys(n.R).filter(k => n.R[k].espera).sort(), html: faixaEst(), nomes: Object.fromEntries(pontos().map(p => [p.id, numeroPonto(p) + ' · ' + p.nome])) }; }, { E, it, onde, arv });
      const K = it.map(i => ({ c: i.equipamento, P: i.prodMin, D: i.paradaMin, B: i.bloqMin, O: i.ociosaMin, L: i.limitouMin })), noMapa = K.filter(x => onde[x.c]), pr = noMapa.filter(x => !pai[x.c]);
      const itp = x => x.P / (x.P + x.D), tot = x => x.P + x.D + x.B + x.O;
      const g = pr.filter(x => (x.P + x.D) / tot(x) >= .5).sort((a, b) => itp(a) - itp(b) || b.D - a.D)[0], l = pr.filter(x => x.L > 0).sort((a, b) => b.L - a.L)[0], R = {};
      for (const id of ids) { const fica = noMapa.filter(x => onde[x.c] === id); if (!fica.length) continue;
        const o = fica.reduce((t, x) => ({ P: t.P + x.P, D: t.D + x.D, B: t.B + x.B, O: t.O + x.O, L: t.L + x.L }), { P: 0, D: 0, B: 0, O: 0, L: 0 }); R[id] = [o.P, o.D, o.B, o.O, o.L]; }
      /* respostas por ponto: só os principais dele; com um principal por ponto é a mesma resposta do Equipamentos, que compara máquina a máquina */
      const S = {}; for (const id of ids) { const L = pr.filter(x => onde[x.c] === id); if (L.length) S[id] = L.reduce((t, x) => ({ P: t.P + x.P, D: t.D + x.D, B: t.B + x.B, O: t.O + x.O }), { P: 0, D: 0, B: 0, O: 0 }); }
      const esp = Object.keys(S).filter(id => itp(S[id]) >= .92 && S[id].P / tot(S[id]) < .9).sort(), top = Object.keys(S).sort((a, b) => S[b].P / tot(S[b]) - S[a].P / tot(S[a]))[0];
      assert.deepEqual([r.g, r.l, r.R, r.esp], [g ? g.c : null, l ? l.c : null, R, esp], 'cenário ' + k + (arv ? ' com árvore' : ' sem árvore'));
      const texto = r.html.replace(/<[^>]+>/g, '|');
      if (top) { assert.ok(texto.includes('Mais tempo produzindo||' + r.nomes[top].replace(/&/g, '&amp;') + '|'), 'mais tempo produzindo, cenário ' + k + ': ' + r.nomes[top]); assert.ok(texto.includes('utilização ' + (S[top].P / tot(S[top]) * 100).toFixed(1).replace('.', ',') + '%'), 'com o número dos principais'); }
      assert.ok(texto.includes(esp.length + ' ponto(s)'), 'espera na faixa, cenário ' + k); if (esp.length) comEsp++;
    }
    assert.ok(comEsp > 5, 'sorteio com espera: ' + comEsp);
    /* o caso do juiz: pai sempre produzindo e filho travado no mesmo ponto → a soma do ponto não decide */
    const j = await f.evaluate(() => { const c = JSON.parse(JSON.stringify(vacCad())); c.equipamentos = [['PAI'], ['FILHO', 'PAI'], ['OUTRA']].map(([codigo, pai]) => ({ codigo, nome: codigo, tipo: 'equipamento', ativo: true, ...(pai ? { pai } : {}) })); vacDemo.salvar('cad', c); const [a, b] = pontos();
      for (const p of pontos()) Store.commit({ k: 'ponto', it: { id: p.id, equipamentos: p === a || p.id === a.id ? ['PAI', 'FILHO'] : p.id === b.id ? ['OUTRA'] : [] } }, { silencio: true });
      const i = (equipamento, prodMin, bloqMin) => ({ dia: '2026-11-10', equipamento, prodMin, bloqMin, paradaMin: 0, ociosaMin: 0, limitouMin: 0 }); Ext.oee = { ...Ext.oee, estadosEquipamento: { dias: 14, itens: [i('PAI', 480, 0), i('FILHO', 10, 470), i('OUTRA', 450, 30)] } };
      const n = estadosNum(); return { esp: n.R[a.id].espera, util: n.R[a.id].util, top: faixaEst().includes(esc(numeroPonto(P(a.id)) + ' · ' + P(a.id).nome) + '</span><span class="s">utilização 100,0%') }; });
    assert.deepEqual(j, { esp: false, util: 490 / 960, top: true }, 'pai e filho no mesmo ponto: responde pelo pai; a camada segue com a soma');
    assert.deepEqual(erros, []); console.log('linha-area: ok (60 cenários)');
  } catch (e) { console.error('FALHA linha-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
