// Plataforma 3.2.38 (Linha 360° 3.5.0) · CIL-02: Plano do dia organizado por categoria, equipamento ou grupo de equipamentos (área) e
// dividido num checklist por pessoa (pedido do responsável, 07/12/2026). Demonstração, dados fictícios (nada é gravado em pasta). Prova:
//  1. a divisão não muda o plano: toda atividade escolhida ou essencial aparece em exatamente min(pessoas da atividade, pessoas do turno)
//     listas; nenhuma fica de fora nem repete à toa;
//  2. equilíbrio: com 3 e com 4 pessoas, a diferença de carga entre a lista mais pesada e a mais leve não passa da maior atividade;
//     com 4 pessoas a carga máxima cai;
//  3. agrupamento: por equipamento, as atividades de 1 pessoa ficam juntas por equipamento (cada lista em ordem de grupo, sem grupo
//     repetido fora de sequência); grupo de equipamentos põe a KALLFASS na área PACKOUT (hierarquia da semente);
//  4. tela: "Um checklist por pessoa" mostra um cartão por pessoa, com "Quem faz" pelo ID do cadastro; mudar as pessoas do turno muda
//     o número de cartões; sem dividir, as tabelas mostram as linhas de grupo;
//  5. folha A4 por pessoa (Checklist k de N e o nome escolhido), CSV com as colunas Checklist e Quem faz (ID e nome), JSON com porPessoa;
//     sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova');
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm');
    await f.fill('#cilPlTempo', '240'); await f.locator('#cilPlTempo').dispatchEvent('change');

    // 1-3) regra da divisão
    const r = await f.evaluate(() => {
      const p = App.cil.plano, R = cilPlanejar(p), T = cilPlanoLista(R), mx = Math.max(...T.map(t => +t.i.min || 0)), out = { total: T.length };
      for (const [org, n] of [['pont', 3], ['equip', 3], ['equip', 4], ['cat', 3], ['grupo', 3]]) {
        const P = cilDividir(R, n, org), cnt = {}; for (const X of P) for (const t of X.L) cnt[t.i.id] = (cnt[t.i.id] || 0) + 1;
        const cg = P.map(X => X.carga), seq = P.map(X => { const g = X.L.map(t => cilOrgChave(t.i, org)); return g.filter((x, k) => k && x !== g[k - 1]).every((x, k, a) => a.indexOf(x) === k) && g.every((x, k) => k === 0 || x === g[k - 1] || !g.slice(0, k - 1).includes(x)); });
        out[org + n] = { cobre: T.every(t => cnt[t.i.id] === Math.min(n, +t.i.pessoas || 1)) && Object.keys(cnt).length === T.length, dif: Math.max(...cg) - Math.min(...cg), max: Math.max(...cg), mx, seq: seq.every(Boolean) };
      }
      out.kall = cilGrupoEq({ equip: 'KALLFASS' }); out.metro = cilGrupoEq({ equip: 'METRO' });
      return out;
    });
    assert.ok(r.total > 10, 'plano com atividades');
    for (const k of ['pont3', 'equip3', 'equip4', 'cat3', 'grupo3']) {
      assert.ok(r[k].cobre, k + ': cada atividade em min(pessoas da atividade, pessoas do turno) listas');
      assert.ok(r[k].dif <= r[k].mx, `${k}: diferença de carga ${r[k].dif} min ≤ maior atividade ${r[k].mx} min`);
    }
    assert.ok(r.equip4.max < r.equip3.max, 'com 4 pessoas a carga máxima cai');
    assert.ok(r.equip3.seq && r.cat3.seq && r.grupo3.seq, 'cada lista em ordem de grupo');
    assert.equal(r.kall, 'PACKOUT'); assert.equal(r.metro, 'METRO');
    console.log(`ok divisão: ${r.total} atividades; 3 pessoas por equipamento ${r.equip3.max} min no máximo (diferença ${r.equip3.dif}), 4 pessoas ${r.equip4.max} min; grupos juntos; KALLFASS na área PACKOUT`);

    // 4) tela
    await f.selectOption('#cilPlOrd', 'equip');
    assert.ok(await f.locator('#cilPlEsc tr.cil-grp').count() > 1, 'sem dividir: linhas de grupo na tabela');
    await f.check('#cilPlDiv'); await f.waitForSelector('[data-cilpessoa]');
    assert.equal(await f.locator('[data-cilpessoa]').count(), 3);
    const u = await f.evaluate(() => vacPessoa.lista().filter(x => x.ativo !== false)[0]);
    await f.selectOption('[data-cilplpes="1"]', String(u.codigo)); await f.waitForFunction(id => App.cil.plano.nomes[1] === id, String(u.codigo));
    assert.equal(await f.locator('[data-cilplpes="1"]').inputValue(), String(u.codigo));
    await f.fill('#cilPlPes', '4'); await f.locator('#cilPlPes').dispatchEvent('change'); await f.waitForFunction(() => document.querySelectorAll('[data-cilpessoa]').length === 4);
    console.log('ok tela: um cartão por pessoa, "Quem faz" pelo ID do cadastro, 4 pessoas = 4 cartões; sem dividir, linhas de grupo');

    // 5) folha, CSV e JSON
    const fo = await f.evaluate(() => { const p = App.cil.plano, h = cilPlanoFolhas(cilPlanejar(p), p); return { pgs: (h.match(/class="fm-pg/g) || []).length, cks: [1, 2, 3, 4].map(k => h.includes(`<b>${k} de 4</b>`)), nome: h.includes(vacPessoa.nome(p.nomes[1], '')) }; });
    assert.ok(fo.pgs >= 4 && fo.cks.every(Boolean) && fo.nome, 'folha por pessoa: ' + JSON.stringify(fo));
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cilPlCsv')]);
    const csv = fs.readFileSync(await dl.path(), 'utf8').replace(/^﻿/, '').split('\r\n'), cab = csv[0].split(';');
    assert.ok(cab.includes('Checklist') && cab.includes('Quem faz (ID)') && cab.includes('Quem faz') && cab.includes('Grupo de equipamentos'), 'CSV: ' + csv[0]);
    assert.ok(csv.some(l => l.includes(';2 de 4;' + u.codigo + ';')), 'CSV com o ID de quem faz o checklist 2');
    const js = await f.evaluate(() => { const p = App.cil.plano, o = cilPlanoObj(cilPlanejar(p), p); return { org: o.organizar, n: o.porPessoa.length, id: o.porPessoa[1].pessoaId, at: o.porPessoa.reduce((a, x) => a + x.atividades.length, 0) }; });
    assert.equal(js.org, 'equip'); assert.equal(js.n, 4); assert.equal(js.id, String(u.codigo)); assert.ok(js.at >= r.total);
    console.log(`ok folha A4 por pessoa (${fo.pgs} página(s)), CSV com Checklist e Quem faz, JSON com porPessoa`);

    assert.deepEqual(erros, []); console.log('ok checklist por pessoa: sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
