// Ação suspensa não conta como atrasada fora de Iniciativas (regra ST-PRIO de 28/11/2026, regra única MOT-13 em modulo/core/inic-no-dia).
// Dados fictícios (demonstração), relógio fixo em 22/12/2026, America/Sao_Paulo. Mede na tela, antes e depois de suspender a AC-T-0153
// (aguardando, prazo 21/12, ligada ao EQ01):
//  - Produção › SQDCP, cartão "Ações atrasadas — posição atual": 2 → 1 (a AC-T-0152, não suspensa, continua contando);
//  - Equipamentos › Quadro de saúde, EQ01: 1 atrasada → nenhuma;
//  - Linha 360°, "Ações abertas na linha" (soma dos pontos da planta): 1 atrasada → nenhuma.
// Antes da correção, as três telas refaziam "prazo antes de hoje" sobre o export e contavam a suspensa (2, 1 e 1 depois de suspender).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), quadro = require('./quadro-pronto.cjs');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [];
    // cada medição numa sessão nova de demonstração: os módulos leem Iniciativas ao abrir (na demonstração dentro da casca não releem sozinhos)
    const sessao = async suspender => {
      const p = await (await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo' })).newPage();
      p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.clock.setFixedTime(new Date('2026-12-22T10:00:00-03:00'));
      await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/inic');
      const modulo = async (hash, titulo) => {
        await p.evaluate(h => { location.hash = h; }, hash);
        const f = await quadro(p, 'Módulo ' + titulo); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); return f;
      };
      const ini = await quadro(p, 'Módulo Iniciativas / Ações'); await ini.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
      const acoes = await ini.evaluate(() => Object.fromEntries(Store.data.acoes.map(a => [a.id, [a.status, a.prazo, (a.vinculos || []).map(v => v.cod).join(',')]])));
      assert.deepEqual([acoes['AC-T-0152'], acoes['AC-T-0153']], [['a fazer', '2026-12-19', ''], ['aguardando', '2026-12-21', 'EQ01']], 'cenário: as duas vencidas da demonstração em 22/12');
      if (suspender) {
        await ini.evaluate(() => { const a = Store.data.acoes.find(x => x.id === 'AC-T-0153'); return Store.commit({ k: 'campos', ac: a.id, f: { status: 'suspensa' }, ev: { tipo: 'status', de: a.status, para: 'suspensa', motivo: 'teste (fictício)' } }); });
        await ini.waitForFunction(() => (vacDemo.exports('inic')?.acoes || []).some(a => a.id === 'AC-T-0153' && a.status === 'suspensa'), null, { timeout: 30000 });
        assert.equal(await ini.evaluate(() => vacDemo.exports('inic').acoes.find(a => a.id === 'AC-T-0153').atrasada), false, 'Iniciativas já publica a suspensa como não atrasada');
      }
      const sq = await modulo('#/oee?tab=sqdcp', 'Produção');
      const card = sq.locator('article.sqdcp-card', { hasText: 'Ações atrasadas — posição atual' }).first();
      await card.locator('text=Fonte atualizada').waitFor({ timeout: 30000 });
      const sqdcp = +((await card.innerText()).match(/posição atual\s+(\d+)\s+ações/) || [])[1];
      const cardAb = sq.locator('article.sqdcp-card', { hasText: 'Ações abertas — posição atual' }).first();
      const abertas = +((await cardAb.innerText()).match(/posição atual\s+(\d+)\s+ações/) || [])[1];
      const eq = await modulo('#/equip', 'Equipamentos');
      const t = await eq.locator('article.sq-t', { hasText: /^EQ01/ }).first().innerText();
      const m1 = t.match(/(\d+) (?:ação|ações) atrasadas?/), eq01 = m1 ? +m1[1] : 0;
      const li = await modulo('#/linha', 'Linha 360°');
      const r = await li.locator('span.l', { hasText: 'Ações abertas na linha' }).first().locator('xpath=..').innerText();
      const linha = /nenhuma atrasada/.test(r) ? 0 : +(r.match(/(\d+) atrasada\(s\)/) || [])[1];
      const linhaAb = +(r.match(/Ações abertas na linha\s+(\d+)/) || [])[1];
      await p.context().close();
      return { sqdcp, eq01, linha, abertas, linhaAb, texto: { eq01: t.replace(/\n/g, ' '), linha: r.replace(/\n/g, ' ') } };
    };

    const antes = await sessao(false);
    assert.deepEqual([antes.sqdcp, antes.eq01, antes.linha], [2, 1, 1], 'antes de suspender, as não suspensas contam: ' + JSON.stringify(antes));
    console.log('ok antes: SQDCP 2, EQ01 1 atrasada, Linha 360° 1 atrasada (AC-T-0152 e AC-T-0153 vencidas, nenhuma suspensa)');
    const depois = await sessao(true);
    assert.deepEqual([depois.sqdcp, depois.eq01, depois.linha], [1, 0, 0], 'depois de suspender, a suspensa sai das três contagens: ' + JSON.stringify(depois));
    assert.doesNotMatch(depois.texto.eq01, /atrasada/, 'EQ01 sem ação atrasada no Quadro de saúde: ' + depois.texto.eq01);
    assert.deepEqual([antes.abertas, antes.linhaAb, depois.abertas, depois.linhaAb], [6, 3, 6, 3], 'a suspensa continua entre as abertas (SQDCP 6, Linha 360° 3): ' + JSON.stringify({ antes, depois }));
    console.log('ok a suspensa continua aberta: SQDCP "Ações abertas" 6 e Linha 360° 3, antes e depois');
    console.log('ok depois: SQDCP 1 (a AC-T-0152, não suspensa, continua), EQ01 sem atrasada, Linha 360° nenhuma atrasada');
    assert.deepEqual(erros, []);
    console.log('sem erro de JavaScript');
  } finally { await browser?.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
