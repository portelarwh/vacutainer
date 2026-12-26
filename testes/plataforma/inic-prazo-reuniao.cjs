// MOT-13 (25/12/2026): ação da Reunião diária com prazo em data que não existe (2026-13-45, 31/02). Iniciativas cria a ação sem prazo e guarda o texto do prazo na
// descrição; prazo assim já gravado na base não derruba o resumo publicado e sai como sem prazo; a Reunião diária recusa a data. Dados fictícios.
const assert = require('assert/strict');
(async () => {
  await require('./pasta-ficticia.cjs')('inic', 'Módulo Iniciativas / Ações', async (f, p, erros) => {
    const r = await f.evaluate(() => {
      const c = (id, prazo) => ImpReuniao.conv({ id, ref: 'reuniao|x|' + id, titulo: 'Ação ' + id, descricao: 'Item de pauta: teste', prazo }, '2026-11-15T12:00:00Z'), L = [c('a', '2026-13-45'), c('b', '2026-02-31'), c('c', '2026-11-20'), c('d', null)];
      let ex = null, erro = ''; const velha = { ...c('e', '2026-11-20'), prazo: '2026-13-45', prazoOriginal: '2026-13-45' };
      try { ex = calcExports({ acoes: [...L, velha], projetos: [], kas: [], importacoes: [] }); } catch (e) { erro = String(e); }
      return { L: L.map(a => [a.prazo, a.prazoOriginal, a.descricao]), erro, velha: velha.prazo, prazos: ex && ex.acoes.map(a => a.prazo), kpis: ex && ex.kpis.slice(0, 2).map(k => k.slice(0, 3)), pend: ex && ex.pendencias.filter(x => /venc/i.test(x.tipo)).map(x => x.id) };
    });
    assert.equal(r.erro, '', 'o resumo não quebra');
    assert.deepEqual(r.L[0].slice(0, 2), [null, null]); assert.match(r.L[0][2], /^Item de pauta: teste\n.*2026-13-45/, 'o texto do prazo fica'); assert.equal(r.L[1][0], null); assert.match(r.L[1][2], /2026-02-31/);
    assert.deepEqual(r.L[2], ['2026-11-20', '2026-11-20', 'Item de pauta: teste']); assert.deepEqual(r.L[3], [null, null, 'Item de pauta: teste']);
    assert.equal(r.velha, '2026-13-45', 'a base não é mexida'); assert.deepEqual(r.prazos, [null, null, '2026-11-20', null, null]); assert.deepEqual(r.kpis, [['Ações abertas', '5', '0 atrasada(s)'], ['Vencem em 7 dias', '1', 'abertas com prazo']]); assert.deepEqual([...new Set(r.pend)], ['AC-R-c']);
    console.log('ok ação da reunião com data que não existe: sem prazo, com o texto guardado; o resumo continua');
    // Reunião diária: a data que não existe é recusada, com aviso, e o que foi digitado fica
    await p.evaluate(() => { location.hash = '#/portal'; }); const a = await require('./quadro-pronto.cjs')(p, 'Módulo Administração'); await a.waitForFunction(() => window.vacPagina?.pronto() && Store.mode === 'pasta');
    await a.evaluate(() => { location.hash = '#reuniao=2026-11-14'; }); await a.waitForSelector('#rNovo'); await a.evaluate(() => { window.__av = []; const t = toast; toast = (...x) => { __av.push(String(x[0])); return t(...x); }; });
    await a.fill('#rNovo', 'Item de teste'); await a.click('#rAdd'); await a.waitForSelector('[data-nac]'); await a.fill('.reu-aq', 'Ação com data errada');
    // valor e clique no mesmo passo: um redesenho no meio trocaria o campo e o prazo digitado se perderia
    await a.evaluate(() => { const i = document.querySelector('.reu-ap'); i.type = 'text'; i.value = '2026-02-31'; document.querySelector('[data-nac]').click(); }); await a.waitForFunction(() => __av.some(t => /Prazo inválido/.test(t)));
    assert.ok(await a.evaluate(() => __av.some(t => /Prazo inválido/.test(t))), 'recusa com aviso'); assert.equal(await a.inputValue('.reu-aq'), 'Ação com data errada'); assert.equal(await a.locator('.reu-ac').count(), 0);
    await a.evaluate(() => { const i = document.querySelector('.reu-ap'); i.type = 'date'; i.value = '2026-02-28'; document.querySelector('[data-nac]').click(); }); await a.waitForSelector('.reu-ac'); assert.match(await a.locator('.reu-ac').innerText(), /28\/02\/2026/);
    console.log('ok a Reunião diária recusa prazo em data que não existe');
    assert.deepEqual(erros, []);
  });
})().catch(e => { console.error(e); process.exit(1); });
