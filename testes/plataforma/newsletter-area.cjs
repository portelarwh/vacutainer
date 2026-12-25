// EQ-ARV-06 · Newsletter: assunto "Paradas por área" (opção, desligada por padrão, só com árvore no cadastro) e gargalo, limitante e espera
// só entre equipamentos sem pai. 30 cenários sorteados de 3 níveis contra a conta feita aqui. Dados fictícios, sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const quadro = require('./quadro-pronto.cjs'), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
let s = 99; const rnd = n => (s = (s * 1103515245 + 12345) % 2147483648, Math.floor(s / 2147483648 * n)), n0 = v => v.toLocaleString('pt-BR');
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } }), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/relatorios');
    await page.locator('.page-tabs button[data-tab-id="todos"]').click(); const f = await quadro(page, 'Módulo Administração'); await f.waitForSelector('#nwAbrir');
    assert.equal(await f.locator('[data-nws="area"]').count(), 0, 'sem árvore, a opção não aparece');
    let r = await f.evaluate(() => { News.modo = 'mesAtual'; News.secs.area = true; const t = newsDoc().blocos.map(b => b.titulo); News.secs.area = undefined; return { t, padrao: newsDoc().blocos.map(b => b.titulo) }; });
    assert.deepEqual(r.t, r.padrao, 'sem árvore, a Newsletter não muda nem com a opção guardada');
    for (let k = 0; k < 30; k++) {
      const E = []; for (let q = 0; q < 4; q++) { const p = 'P' + q; E.push({ codigo: p }); for (let i = 0; i < (q ? rnd(3) : 2); i++) { const c = p + 'F' + i; E.push({ codigo: c, pai: p }); for (let g = 0; g < rnd(3); g++) E.push({ codigo: c + 'N' + g, pai: c }); } }
      const pai = Object.fromEntries(E.map(e => [e.codigo, e.pai])), raiz = c => { while (pai[c]) c = pai[c]; return c; };
      const V = Array.from({ length: 40 }, () => ({ equipamento: rnd(9) ? E[rnd(E.length)].codigo : 'LINHA', codigo: 'FME', classe: rnd(9) ? 'quebra' : 'qualidade', minutos: 1 + rnd(90), ocorrencias: 1 + rnd(3), dia: '2026-11-' + String(1 + rnd(12)).padStart(2, '0') }));
      const it = E.map(e => ({ dia: '2026-11-05', equipamento: e.codigo, prodMin: 1 + rnd(400), paradaMin: rnd(60), bloqMin: rnd(200), ociosaMin: rnd(80), limitouMin: rnd(200) }));
      r = await f.evaluate(({ E, V, it }) => { Cad.D = { ...Cad.D, equipamentos: E.map(e => ({ nome: 'Nome ' + e.codigo, tipo: 'equipamento', ativo: true, ...e })) }; MOD.data.paradas = { ...MOD.data.paradas, ex: { ...MOD.data.paradas.ex, eventosCobertura: null, eventos: V } };
        News.secs.area = true; const x = newsEstados({ estadosEquipamento: { itens: it } }, '2026-11-01', '2026-11-10'); return { g: x.g?.c, l: x.l?.c, e: x.espera.map(q => q.c).sort(), b: newsDoc().blocos.find(b => /Paradas por área/.test(b.titulo)) }; }, { E, V, it });
      const pr = it.filter(i => !pai[i.equipamento]).map(i => ({ c: i.equipamento, itp: i.prodMin / (i.prodMin + i.paradaMin), D: i.paradaMin, at: i.prodMin + i.paradaMin, tot: i.prodMin + i.paradaMin + i.bloqMin + i.ociosaMin, P: i.prodMin, L: i.limitouMin }));
      assert.deepEqual([r.g, r.l, r.e], [pr.filter(x => x.at / x.tot >= .5).sort((a, b) => a.itp - b.itp || b.D - a.D)[0]?.c, pr.filter(x => x.L > 0).sort((a, b) => b.L - a.L)[0]?.c, pr.filter(x => x.itp >= .92 && x.P / x.tot < .9).map(x => x.c).sort()], 'cenário ' + k);
      const T = {}; for (const v of V) { if (v.classe === 'qualidade' || v.dia > '2026-11-10') continue; const q = raiz(v.equipamento), a = E.some(e => e.pai === q) ? 'Nome ' + q + ' (' + q + ')' : 'Fora de área'; T[a] = T[a] || [0, 0]; T[a][0] += v.minutos; T[a][1] += v.ocorrencias; }
      assert.deepEqual(Object.fromEntries(r.b.linhas.map(l => [l[0], [l[1], l[2]]])), Object.fromEntries(Object.entries(T).map(([a, v]) => [a, v.map(n0)])), 'área a área, cenário ' + k); assert.match(r.b.titulo, /minutos-máquina/);
    }
    /* cadastro editado no lugar (como a Administração faz): a área acompanha */
    assert.deepEqual(await f.evaluate(() => { const E = Cad.D.equipamentos, x = E.find(e => e.codigo === 'P0F0'), a = newsArea().principal('P0F0'); const p = x.pai; x.pai = undefined; const b = newsArea().principal('P0F0'); x.pai = p; return [a, b]; }), [false, true]);
    r = await f.evaluate(() => { MOD.data.paradas.ex = null; const b = newsDoc().blocos.find(b => /Paradas por área/.test(b.titulo)); viewRel(document.querySelector('#main')); return b; });
    assert.equal(r.tipo, 'texto'); assert.match(r.texto, /não foi lido/, 'sem o Paradas, aviso e nunca zero');
    assert.equal(await f.locator('[data-nws="area"]').count(), 1); await f.selectOption('#nwMod', 'ger'); assert.equal(await f.locator('[data-nws="area"]').isChecked(), false, 'os modelos prontos não ligam a opção');
    assert.deepEqual(erros, []); console.log('newsletter-area: ok (30 cenários)');
  } catch (e) { console.error('FALHA newsletter-area:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
