// CASCA-ABA-PRESA · a pessoa clica numa aba da casca e, logo em seguida, o módulo troca de aba por dentro: endereço e destaque acompanham o módulo, e o clique seguinte volta à aba.
// CASCA-ABA-PORTAL · nas páginas da casca que mostram uma tela de módulo (Situação da linha, Formulários), clicar na aba já marcada traz o módulo de volta a ela.
// O instante é forçado dentro da própria chamada da casca (vacPagina.ir). Dados fictícios.
const assert = require('assert/strict'), quadro = require('./quadro-pronto.cjs'), falhas = [];
const M = [['linha', 'Módulo Linha 360°'], ['equip', 'Módulo Equipamentos'], ['inic', 'Módulo Iniciativas / Ações'], ['paradas', 'Módulo Paradas'], ['gel', 'Módulo Gestão de Gel'], ['perdas', 'Módulo Waste'], ['oee', 'Módulo Produção']];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 300).replace(/\s+/g, ' ')); } };
require('./pasta-ficticia.cjs')('oee', 'Módulo Produção', async (f0, p, erros) => {
  const url = p.url().split('#')[0]; let n = 0;
  const atual = f => f.evaluate(() => vacPagina.aba()), espera = async (f, q, m, ms = 6000) => { const t = Date.now(); let v; for (;;) { v = await f(); if (q(v)) return v; if (Date.now() - t > ms) throw new Error(m + ': ' + JSON.stringify(v)); await p.waitForTimeout(60); } };
  const tela = () => p.evaluate(() => [location.hash, (document.querySelector('.module-tabs button[aria-selected=true], .module-tabs button.active, .module-tabs [aria-current]') || {}).textContent || '']);
  const abre = async (rota, titulo) => { await p.goto(url + '?n=' + ++n + '#/' + rota); const f = await quadro(p, titulo); await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado(), null, { timeout: 30000 }); await p.waitForTimeout(2300);
    await f.evaluate(() => { window.__dentro = a => { switch (PAGE.id) { case 'oee': App.route = a; renderNow(); break; case 'gel': ui.tab = a; render({ aba: true }); break; case 'perdas': showTab(a); break; case 'paradas': App.go(a); break; case 'portal': App.show(a); break; default: ir(a); } }; }); return f; };
  for (const [mod, titulo] of M) for (const volta of [false, true]) await caso(mod + ': clique na casca e, 50 ms depois, o módulo ' + (volta ? 'volta à aba de antes' : 'abre outra aba') + ': o endereço acompanha e o clique funciona', async () => {
    const f = await abre(mod, titulo), de = await atual(f), abas = await f.evaluate(() => vacPagina.abas().map(t => [t.id, t.label])), nomes = await p.evaluate(() => [...document.querySelectorAll('.module-tabs button')].map(b => b.textContent.trim()));
    const usa = abas.filter(([id, l]) => id !== de && !['config', 'relatorios'].includes(id) && nomes.includes(l.trim())), [T, X] = [usa[0], volta ? abas.find(a => a[0] === de) : usa[1]]; assert.ok(T && X, 'faltam abas');
    await f.evaluate(x => { const o = vacPagina.ir; vacPagina.ir = function (...a) { const r = o.apply(this, a); vacPagina.ir = o; setTimeout(() => { __dentro(x); window.__foi = 1; }, 50); return r; }; }, X[0]);
    const clica = l => p.locator('.module-tabs button').filter({ hasText: new RegExp('^\\s*' + l.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$') }).first().click();
    await clica(T[1]); await f.waitForFunction(() => window.__foi); await espera(tela, v => v[0].endsWith('tab=' + X[0]) || (volta && v[0] === '#/' + mod), 'o endereço ficou na aba do clique'); assert.equal(await atual(f), X[0]); await p.waitForTimeout(2300); assert.equal(await atual(f), X[0]);
    await clica(T[1]); await espera(() => atual(f), v => v === T[0], 'o clique seguinte não voltou à aba'); await espera(tela, v => v[0].endsWith('tab=' + T[0]), 'endereço depois do clique'); });
  /* juiz de 24/12/2026: a casca perguntava uma vez só, aos 700 ms; a troca um pouco depois ficava presa */
  for (const ms of [300, 650, 800, 1000, 1200, 1600]) for (const volta of [false, true]) await caso('equip: o módulo ' + (volta ? 'volta à aba de antes ' : 'abre outra aba ') + ms + ' ms depois do clique: o endereço acompanha', async () => {
    const f = await abre('equip', 'Módulo Equipamentos'), de = await atual(f), abas = await f.evaluate(() => vacPagina.abas().map(t => [t.id, t.label])), usa = abas.filter(([id]) => id !== de && !['config', 'relatorios'].includes(id)), [T, X] = [usa[0], volta ? abas.find(a => a[0] === de) : usa[1]];
    /* o módulo só informa a aba depois da troca (na página, a cada 1,8 s): força o pior instante */
    await f.evaluate(([x, ms]) => { const i = vacPagina.info, v = i.call(vacPagina); vacPagina.info = function (...a) { return window.__foi ? i.apply(this, a) : v; }; const o = vacPagina.ir; vacPagina.ir = function (...a) { const r = o.apply(this, a); vacPagina.ir = o; setTimeout(() => { __dentro(x); window.__foi = 1; }, ms); return r; }; }, [X[0], ms]);
    await p.locator('.module-tabs button').filter({ hasText: new RegExp('^\\s*' + T[1].trim() + '\\s*$') }).first().click(); await f.waitForFunction(() => window.__foi);
    await espera(tela, v => v[0].endsWith('tab=' + X[0]) || (volta && v[0] === '#/equip'), 'o endereço ficou na aba do clique'); assert.equal(await atual(f), X[0]); });
  for (const [rota, titulo, aba, dentro, nome] of [['inicio?tab=situacao', 'Módulo Administração', 'geral', 'config', 'Situação da linha'], ['relatorios?tab=formularios', 'Módulo Linha 360°', 'form', 'pessoas', 'Formulários']]) await caso(nome + ': clicar na aba já marcada traz o módulo de volta', async () => {
    const f = await abre(rota, titulo); assert.equal(await atual(f), aba); const h = await p.evaluate(() => location.hash);
    await p.evaluate(([t, d, nome]) => { document.querySelector(`iframe[title="${t}"]`).contentWindow.__dentro(d); [...document.querySelectorAll('.page-tabs button')].find(b => b.textContent.trim() === nome).click(); }, [titulo, dentro, nome]);
    await espera(() => atual(f), v => v === aba, 'o módulo não voltou'); await p.waitForTimeout(2300); assert.deepEqual([await atual(f), await p.evaluate(() => location.hash)], [aba, h]); });
  await caso('sem erros na página', async () => assert.deepEqual(erros, []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok casca-aba-presa');
}).catch(e => { console.error('FALHA casca-aba-presa:', e.message); process.exit(1); });
