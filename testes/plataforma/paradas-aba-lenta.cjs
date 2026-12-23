// PAR-ABA-LENTA: Paradas aberta em ?tab=config com a leitura da base demorada continua na Configuração (voltava sozinha à Visão geral, e o endereço
// ia junto). Sem aba no pedido, abre na Visão geral. A leitura da abertura (Store.init) é segurada até a casca conectar a pasta e repor a aba pela última vez: é a ordem que uma pasta ou máquina lenta produz. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
const lenta = () => { if (window === top) return; window.addEventListener('DOMContentLoaded', () => { if (typeof VIEWS === 'undefined' || typeof Store === 'undefined' || !VIEWS.pareto) return;
  const init = Store.init, go = App.go; Store.init = async function () { const r = await init.apply(this, arguments); while (!vacPagina.conectado()) await new Promise(r => setTimeout(r, 50)); await new Promise(r => setTimeout(r, 2500)); return r; };
  App.go = function () { const r = go.apply(this, arguments); setTimeout(() => { window.__abriu = 1; }, 300); return r; }; }, { capture: true, once: true }); };   // App.go é o passo seguinte da abertura
(async () => {
  for (const [rota, aba] of [['paradas?tab=config', 'config'], ['paradas', 'geral']]) await abrir(rota, 'Módulo Paradas', async (f, p, erros) => {
    await f.waitForFunction(() => window.__abriu, null, { timeout: 60000 });
    assert.equal(await f.evaluate(() => App.tab), aba, rota); assert.equal(await f.locator('#cfUser').count(), aba === 'config' ? 1 : 0, rota + ': tela desenhada');
    if (aba === 'config') { await p.waitForTimeout(2500); assert.match(p.url(), /tab=config/, 'o endereço continua na aba pedida'); }
    assert.deepEqual(erros, []); console.log('ok ' + rota + ' com leitura lenta: fica em ' + aba);
  }, { init: lenta });
})().catch(e => { console.error('FALHA paradas-aba-lenta:', e); process.exit(1); });
