// CASCA-ROTA-MESMA · o módulo saiu sozinho da aba C e a pessoa pede C de novo pelo endereço (link, Voltar, três pedidos seguidos que terminam em C): o módulo volta a C, em qualquer instante
// depois da saída. Se já está em C, nada é redesenhado (a edição da planta e o contorno continuam: ver linha-redesenho). Dados fictícios.
const assert = require('assert/strict'), quadro = require('./quadro-pronto.cjs'), falhas = [];
const M = [['linha', 'Módulo Linha 360°'], ['equip', 'Módulo Equipamentos'], ['paradas', 'Módulo Paradas'], ['perdas', 'Módulo Waste'], ['oee', 'Módulo Produção']];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 300).replace(/\s+/g, ' ')); } };
require('./pasta-ficticia.cjs')('oee', 'Módulo Produção', async (f0, p, erros) => {
  const url = p.url().split('#')[0]; let n = 0;
  const atual = f => f.evaluate(() => vacPagina.aba()), espera = async (f, q, m, ms = 5000) => { const t = Date.now(); let v; for (;;) { v = await f(); if (q(v)) return v; if (Date.now() - t > ms) throw new Error(m + ': ' + JSON.stringify(v)); await p.waitForTimeout(40); } };
  const abre = async (mod, titulo) => { await p.goto(url + '?n=' + ++n + '#/' + mod); const f = await quadro(p, titulo); await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado(), null, { timeout: 30000 }); await p.waitForTimeout(2000);
    await f.evaluate(() => { window.__dentro = a => { switch (PAGE.id) { case 'oee': App.route = a; renderNow(); break; case 'perdas': showTab(a); break; case 'paradas': App.go(a); break; default: ir(a); } }; const o = vacPagina.ir; window.__irs = []; vacPagina.ir = function (t) { __irs.push(t); return o.apply(this, arguments); }; });
    const nomes = await p.evaluate(() => [...document.querySelectorAll('.module-tabs button')].map(b => b.textContent.trim())), de = await atual(f), usa = (await f.evaluate(() => vacPagina.abas().map(t => [t.id, t.label.trim()]))).filter(([id, l]) => id !== de && !['config', 'relatorios'].includes(id) && nomes.includes(l)).map(x => x[0]); assert.ok(usa.length > 2, 'faltam abas');
    const vai = async a => { await p.evaluate(h => { location.hash = h; }, `#/${mod}?tab=${a}`); await espera(() => atual(f), v => v === a, 'não abriu ' + a); await p.waitForTimeout(400); };
    return { f, C: usa[0], X: usa[1], D: usa[2], vai }; };
  const COMO = {
    'três pedidos seguidos': async (mod, { C, X, D }) => p.evaluate(L => { for (const h of L) location.hash = h; }, [X, D, C].map(a => `#/${mod}?tab=${a}`)),
    'Voltar': async () => p.evaluate(() => history.back()),
    'link da plataforma': async (mod, { C }) => p.evaluate(h => window.vacAppHost.ir(h), `#/${mod}?tab=${C}`)
  };
  for (const [mod, titulo] of M) for (const [como, pede] of Object.entries(COMO)) for (const ms of mod === 'linha' ? [0, 120, 2300] : [0]) await caso(`${mod}: ${como}, ${ms} ms depois de o módulo sair da aba`, async () => {
    const a = await abre(mod, titulo), { f, C, X, vai } = a; await vai(C); if (como === 'Voltar') { await p.locator('.module-tabs button.active').first().click(); await p.waitForTimeout(500); }   /* duas entradas da mesma aba no histórico */
    await f.evaluate(x => __dentro(x), X); assert.equal(await atual(f), X); if (ms) await p.waitForTimeout(ms); await pede(mod, a); await espera(() => atual(f), v => v === C, 'a tela ficou na outra aba'); await p.waitForTimeout(2300); assert.equal(await atual(f), C); assert.ok((await p.evaluate(() => location.hash)).endsWith('tab=' + C), 'endereço'); });
  /* ROTA-PEDIDO: o pedido cai no instante em que a casca percebe que o módulo saiu da aba (ela pergunta a cada 200 ms) e antes de ela passar isso para o endereço. O pedido é feito de dentro
     dessa pergunta, então o instante é sempre o mesmo, em qualquer máquina; 20 ms: o destaque já mudou quando o pedido chega */
  for (const [mod, titulo] of M) for (const como of ['três pedidos seguidos', 'link da plataforma']) for (const ms of [0, 20]) await caso(`${mod}: ${como}, ${ms} ms depois de a casca perceber a saída`, async () => {
    const { f, C, X, D, vai } = await abre(mod, titulo); await vai(C);
    await p.evaluate(({ L, X, titulo, link, ms }) => { const w = [...document.querySelectorAll('iframe')].find(q => q.title === titulo).contentWindow, V = w.vacPagina, o = V.aba; window.__pediu = 0;
      const pede = () => { __pediu = 1; if (link) window.vacAppHost.ir(L[2]); else for (const h of L) location.hash = h; };
      V.aba = function () { const a = o.apply(this, arguments); if (a === X && V.aba !== o) { V.aba = o; if (ms) setTimeout(pede, ms); else queueMicrotask(pede); } return a; }; w.__dentro(X); }, { L: [X, D, C].map(a => `#/${mod}?tab=${a}`), X, titulo, link: como !== 'três pedidos seguidos', ms });
    await espera(() => p.evaluate(() => window.__pediu), v => v === 1, 'a casca não percebeu a saída'); await espera(() => atual(f), v => v === C, 'a tela ficou na outra aba'); await p.waitForTimeout(2300); assert.equal(await atual(f), C); assert.ok((await p.evaluate(() => location.hash)).endsWith('tab=' + C), 'endereço');
    const rotulo = await f.evaluate(c => vacPagina.abas().find(t => t.id === c).label.trim(), C); assert.equal(await p.locator('.module-tabs button.active').first().textContent().then(t => t.trim()), rotulo, 'destaque'); });
  await caso('já está na aba pedida: nada é redesenhado', async () => { const a = await abre('linha', 'Módulo Linha 360°'), { f, C, vai } = a; await vai(C); await p.locator('.module-tabs button.active').first().click(); await p.waitForTimeout(500); await f.evaluate(() => { __irs.length = 0; document.querySelector('#main').firstElementChild.dataset.mesmo = '1'; }); for (const k of ['três pedidos seguidos', 'link da plataforma', 'Voltar']) { if (k === 'três pedidos seguidos') await p.evaluate(h => { location.hash = h + '&x=1'; location.hash = h; }, `#/linha?tab=${C}`); else await COMO[k]('linha', a); await p.waitForTimeout(600); } assert.deepEqual(await f.evaluate(() => [__irs, !!document.querySelector('[data-mesmo]')]), [[], true]); });
  await caso('sem erros na página', async () => assert.deepEqual(erros, []));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok casca-rota-mesma');
}).catch(e => { console.error('FALHA casca-rota-mesma:', e.message); process.exit(1); });
