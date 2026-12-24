// ABA-ABERTURA · a sessão chega com o módulo já aberto e a aba padrão muda (na Linha 360°, de Limpeza para o Mapa). O endereço não pode mostrar a aba de
// antes, e o link para ela, pedido nesse instante, abre. Em todos os módulos com abas; onde a aba padrão não depende do perfil, o link abre do mesmo jeito. Dados fictícios.
const assert = require('assert/strict'), quadro = require('./quadro-pronto.cjs'), falhas = [];
const M = [['linha', 'Módulo Linha 360°'], ['equip', 'Módulo Equipamentos'], ['inic', 'Módulo Iniciativas / Ações'], ['paradas', 'Módulo Paradas'], ['gel', 'Módulo Gestão de Gel'], ['perdas', 'Módulo Waste'], ['oee', 'Módulo Produção']];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
require('./pasta-ficticia.cjs')('oee', 'Módulo Produção', async (f0, p, erros) => {
  const url = p.url().split('#')[0], chave = await p.evaluate(() => 'vac.app.' + vacAppHost.scope + '.vac.sessao'), sessao = await p.evaluate(k => localStorage.getItem(k), chave);
  const atual = f => f.evaluate(() => PAGE.id === 'oee' ? App.route : PAGE.id === 'gel' ? ui.tab : PAGE.id === 'perdas' ? document.querySelector('#nav button.on').dataset.t : App.tab);
  const espera = async (f, q, m, ms = 8000) => { const t = Date.now(); let v; for (;;) { v = await f(); if (q(v)) return v; if (Date.now() - t > ms) throw new Error(m + ': ' + JSON.stringify(v)); await p.waitForTimeout(60); } };
  let n = 0, mudaram = 0;
  /* abre o módulo sem sessão e espera a casca assentar a aba de quem não foi identificado */
  const semSessao = async (mod, titulo) => { await p.evaluate(k => localStorage.removeItem(k), chave); await p.goto(url + '?n=' + ++n + '#/' + mod); const f = await quadro(p, titulo); await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado(), null, { timeout: 30000 }); await p.waitForTimeout(1500);
    await p.evaluate(() => { window.__h = []; for (const k of ['pushState', 'replaceState']) { const o = history[k]; history[k] = function (...a) { const r = o.apply(this, a); __h.push(location.hash); return r; }; } }); return [f, await atual(f)]; };
  const entra = () => p.evaluate(([k, v]) => localStorage.setItem(k, v), [chave, sessao]), entrou = () => p.waitForFunction(() => { const a = document.querySelector('.avatar'); return !!a && a.textContent !== 'VC'; }, null, { timeout: 15000 });
  for (const [mod, titulo] of M) await caso(mod + ': a sessão chega e o link para a aba de antes, pedido logo em seguida, abre', async () => {
    let [f, antes] = await semSessao(mod, titulo); await entra(); await entrou(); await p.waitForTimeout(2500); const depois = await atual(f), end = await p.evaluate(() => [location.hash, __h]);
    assert.equal(end[0], '#/' + mod, 'endereço no fim'); assert.deepEqual(end[1].filter(h => h !== '#/' + mod), [], 'a chegada da sessão escreveu uma aba no endereço');
    if (antes !== depois) mudaram++;
    for (const ms of [0, 60, 250, 700]) { [f, antes] = await semSessao(mod, titulo); if (antes !== depois) await f.evaluate(([alvo, ms]) => { const o = vacPagina.ir; vacPagina.ir = function (...a) { const r = o.apply(this, a); vacPagina.ir = o; setTimeout(() => { parent.location.hash = '#/' + parent.location.hash.slice(2).split('?')[0] + '?tab=' + alvo; }, ms); return r; }; }, [antes, ms]);
      await entra(); await entrou(); if (antes === depois) { await p.waitForTimeout(ms); await p.evaluate(h => { location.hash = h; }, '#/' + mod + '?tab=' + antes); }
      await p.waitForTimeout(2500); assert.deepEqual([await atual(f), await p.evaluate(() => location.hash)], [antes, '#/' + mod + '?tab=' + antes], 'link ' + ms + ' ms depois da mudança'); }
    if (antes !== depois) { await p.goBack(); await espera(() => atual(f), v => v === depois, 'Voltar não abriu a aba padrão'); assert.equal(await p.evaluate(() => location.hash), '#/' + mod); await p.goForward(); await espera(() => atual(f), v => v === antes, 'Avançar não abriu a aba do link'); }
  });
  /* juiz de 24/12/2026 (P2): atalho interno logo depois de a aba padrão mudar, antes de a casca confirmar a nova */
  for (const ms of [0, 80, 600, 1500]) await caso('linha: atalho interno para Pessoas ' + ms + ' ms depois da mudança da aba padrão: endereço e destaque acompanham, e a aba de antes volta a funcionar', async () => {
    const [f, antes] = await semSessao('linha', 'Módulo Linha 360°'); await f.evaluate(ms => { const o = vacPagina.ir; vacPagina.ir = function (...a) { const r = o.apply(this, a); vacPagina.ir = o; window.__padrao = App.tab; setTimeout(() => { ir('pessoas'); window.__foi = 1; }, ms); return r; }; }, ms);
    await entra(); await entrou(); await f.waitForFunction(() => window.__foi, null, { timeout: 15000 }); const padrao = await f.evaluate(() => __padrao); assert.notEqual(padrao, antes); await espera(() => p.evaluate(() => location.hash), h => h === '#/linha?tab=pessoas', 'o endereço não acompanhou'); await p.waitForTimeout(1500);
    assert.deepEqual([await atual(f), await p.evaluate(() => location.hash)], ['pessoas', '#/linha?tab=pessoas']);
    const ativa = () => p.locator('.module-tabs .active').first().innerText(), nome = await ativa(); assert.match(nome, /Pessoas/, 'destaque: ' + nome);
    await p.locator('.module-tabs button').first().click(); await espera(() => atual(f), v => v === padrao, 'clicar na aba padrão não levou o módulo de volta'); });
  await caso('linha: atalho interno para a aba padrão de antes, logo depois da mudança: clicar na aba da rota leva o módulo de volta', async () => {
    const [f, antes] = await semSessao('linha', 'Módulo Linha 360°'); await f.evaluate(a => { const o = vacPagina.ir; vacPagina.ir = function (...x) { const r = o.apply(this, x); vacPagina.ir = o; window.__padrao = App.tab; setTimeout(() => { ir(a); window.__foi = 1; }, 80); return r; }; }, antes);
    await entra(); await entrou(); await f.waitForFunction(() => window.__foi, null, { timeout: 15000 }); const padrao = await f.evaluate(() => __padrao); assert.notEqual(padrao, antes); await p.waitForTimeout(2500); assert.equal(await atual(f), antes);
    await p.locator('.module-tabs button').first().click(); await espera(() => atual(f), v => v === padrao, 'o clique na aba da rota não mudou a tela'); });
  await caso('CASCA-ROTA-MESMA: link repetido para a aba da rota, depois de sair dela por dentro, volta a ela', async () => { await entra(); await p.goto(url + '?n=' + ++n + '#/linha?tab=cil'); const f = await quadro(p, 'Módulo Linha 360°'); await entrou(); await espera(() => atual(f), v => v === 'cil', 'não abriu a Limpeza'); await p.waitForTimeout(2000);
    await f.evaluate(() => ir('pessoas')); await espera(() => p.evaluate(() => location.hash), h => h === '#/linha?tab=pessoas', 'o endereço não acompanhou'); await p.evaluate(() => { location.hash = '#/linha?tab=cil'; }); await espera(() => atual(f), v => v === 'cil', 'o link repetido não mudou a tela'); await p.waitForTimeout(2000); assert.deepEqual([await atual(f), await p.evaluate(() => location.hash)], ['cil', '#/linha?tab=cil']); });
  await caso('ao menos um módulo muda de aba padrão com a sessão (senão o teste não prova nada)', async () => assert.ok(mudaram > 0));
  await caso('aba aberta por atalho dentro do módulo continua no endereço', async () => { await entra(); await p.goto(url + '?n=' + ++n + '#/equip'); const f = await quadro(p, 'Módulo Equipamentos'); await entrou(); await p.waitForTimeout(2500); await f.evaluate(() => ir('tags')); await espera(() => p.evaluate(() => location.hash), h => h === '#/equip?tab=tags', 'o endereço não acompanhou'); assert.equal(await atual(f), 'tags'); });
  await caso('sem erros na página', async () => assert.deepEqual(erros, []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok casca-aba-abertura');
}).catch(e => { console.error('FALHA casca-aba-abertura:', e.message); process.exit(1); });
