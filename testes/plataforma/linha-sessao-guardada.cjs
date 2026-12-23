// 3.2.189 (devolução do juiz do #397, item 4). Sessão JÁ GUARDADA no navegador e perfil de visão completa: ao abrir #/linha a casca conhece a
// pessoa na partida e a Linha 360° abre direto na aba da visão completa (Planta); antes mostrava Limpeza (visão V1, perfil ainda
// desconhecido) e pulava para a Planta quando a consulta de 1 s da casca achava a sessão. E depois de a pessoa clicar em algo, a aba não
// muda sozinha. A sessão é gravada antes de abrir, não pelo atalho da ajuda pasta-ficticia. Pasta e pessoa fictícias; sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const cache = await require('./generate-fixtures.cjs')(), html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')());
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [], url = 'http://127.0.0.1:' + srv.address().port + '/';
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.type() === 'beforeunload' ? d.accept() : d.dismiss());
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p.goto(url);
    await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
      window.showDirectoryPicker = async () => root; }, { bases: cache.bases, files });
    await p.goto(url + '#/oee'); await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    const scope = await p.evaluate(() => vacAppHost.scope);
    // 1 · sessão guardada (como depois de um login anterior nesta pasta) e a plataforma aberta de novo, direto em #/linha
    await p.evaluate(s => { const k = 'vac.app.' + s + '.'; localStorage.setItem(k + 'vac.userId', '9099'); localStorage.setItem(k + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); }, scope);
    await p.evaluate(() => { location.hash = '#/linha'; }); await p.reload();
    if (await p.locator('.porta-card').count()) await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    const ini = Date.now(), visto = [];
    let f = null; while (Date.now() - ini < 30000) { const h = await p.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 200 }).catch(() => null);
      f = h && await h.contentFrame(); if (f && await f.evaluate(() => typeof App !== 'undefined' && window.vacPagina?.pronto() && !frameElement.classList.contains('abrindo')).catch(() => false)) break; f = null; await p.waitForTimeout(50); }
    assert.ok(f, 'Linha 360° abriu');
    for (let i = 0; i < 40; i++) { visto.push(await f.evaluate(() => App.tab)); await p.waitForTimeout(100); }
    const trocas = visto.filter((t, i) => i && t !== visto[i - 1]).length;
    assert.equal(visto[0], 'mapa', 'com a sessão guardada a Linha 360° já aparece na aba da visão completa: ' + [...new Set(visto)].join(' → '));
    assert.equal(trocas, 0, 'a aba não muda sozinha depois de aparecer: ' + visto.join(','));
    assert.notEqual(await p.evaluate(() => document.querySelector('.avatar')?.textContent), 'VC', 'a casca conhece a pessoa');
    console.log('ok sessão guardada: a Linha 360° aparece direto na Planta e fica nela (4 s, ' + visto.length + ' leituras)');
    // 2 · sem sessão (consulta), a pessoa abre a Linha 360° em Limpeza e clica em algo (Montar); depois a sessão chega (entrou em outra aba
    //     ou pela Administração): a aba que ela já usa não muda sozinha e o que ela digitou continua lá
    //     (a sessão guardada aqui está VENCIDA: continua tratada como sem sessão, como antes)
    await p.evaluate(s => { localStorage.setItem('vac.app.' + s + '.vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() - 60000 })); }, scope);
    await p.evaluate(() => { location.hash = '#/oee'; }); await p.reload();
    if (await p.locator('.porta-card').count()) await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    await p.waitForFunction(() => document.querySelector('.avatar')?.textContent === 'VC', null, { timeout: 30000 }); await p.waitForTimeout(2500);
    assert.equal(await p.evaluate(() => document.querySelector('.avatar')?.textContent), 'VC', 'sessão vencida guardada não vale na partida');
    await p.evaluate(() => { location.hash = '#/linha'; });
    f = await require('./quadro-pronto.cjs')(p, 'Módulo Linha 360°'); await f.waitForFunction(() => window.vacPagina?.pronto() && document.querySelector('.cil-subs'), null, { timeout: 60000 });
    assert.equal(await f.evaluate(() => App.tab), 'cil', 'sem sessão a casca usa a visão V1: Limpeza');
    await f.click('[data-cilsub="montar"]'); await f.waitForSelector('#cilMtQ'); await p.waitForTimeout(1200); await f.fill('#cilMtQ', 'dinoss');
    await p.evaluate(s => { const k = 'vac.app.' + s + '.'; localStorage.setItem(k + 'vac.userId', '9099'); localStorage.setItem(k + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); }, scope);
    await p.waitForFunction(() => document.querySelector('.avatar')?.textContent !== 'VC', null, { timeout: 15000 }); await p.waitForTimeout(2500);
    const r = await f.evaluate(() => ({ tab: App.tab, sub: App.cil && App.cil.sub, q: document.querySelector('#cilMtQ')?.value ?? null }));
    assert.deepEqual(r, { tab: 'cil', sub: 'montar', q: 'dinoss' }, 'depois do clique a aba não muda sozinha quando a pessoa entra, e o digitado fica');
    console.log('ok depois de clicar em Limpeza › Montar, a chegada da sessão não troca a aba e a busca digitada continua');
    // 3 · saiu da página e voltou, já com a pessoa de visão completa: vale a aba padrão dela (a aba fixada pelo clique é só daquela visita)
    await p.evaluate(() => { location.hash = '#/oee'; }); await (await require('./quadro-pronto.cjs')(p, 'Módulo Produção')).waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    await p.evaluate(() => { location.hash = '#/linha'; });
    const g = await require('./quadro-pronto.cjs')(p, 'Módulo Linha 360°'); await g.waitForFunction(() => App.tab === 'mapa', null, { timeout: 10000 }).catch(() => {});
    assert.equal(await g.evaluate(() => App.tab), 'mapa', 'ao sair da página e voltar, a aba padrão da pessoa atual vale de novo');
    console.log('ok sair da página e voltar: abre na aba padrão da pessoa atual');
    assert.deepEqual(erros, []);
    console.log('linha-sessao-guardada: ok');
  } catch (e) { console.error('FALHA linha-sessao-guardada:', e.message || e); process.exitCode = 1; }
  finally { if (b) await b.close(); srv.close(); }
})();
