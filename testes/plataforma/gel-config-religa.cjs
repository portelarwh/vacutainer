// CASCA-ABA-RELIGA no Gel (25/12/2026): a casca pôs a aba Configuração (uma janela); quando só a conexão com a pasta muda, a janela fechada não reabre e a aberta não
// perde o que foi digitado. Clicar de novo em Configuração abre. Texto digitado e já sem foco no Simulador e no Resumo do dia continua depois da reconexão. Dados fictícios.
const assert = require('assert/strict');
require('./pasta-ficticia.cjs')('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
  await f.waitForFunction(() => S.mode === 'file' && vacPagina.conectado()); await p.waitForTimeout(3000);
  const r = await f.evaluate(async () => {
    const w = ms => new Promise(r => setTimeout(r, ms)), c = { from: '2026-11-01', to: '2026-11-15', turno: '' }, casca = vacPagina.ir, aberta = () => !!document.querySelector('#modal .cfgnav'), o = {}; vacPagina.ir = () => { };
    casca('config', '', c); await w(200); o.abriu = aberta(); casca('config', '', c, { religou: true }); await w(200); o.intacta = aberta();
    const i = document.querySelector('#cC'); i.value = '41'; i.dispatchEvent(new Event('input', { bubbles: true })); i.blur(); casca('config', '', c, { religou: true }); await w(200); o.digitado = document.querySelector('#cC')?.value;
    closeModal(); casca('config', '', c, { religou: true }); await w(200); o.fechada = aberta(); casca('config', '', c); await w(200); o.clique = aberta(); closeModal();
    const poe = async (t, s, v, faz) => { ui.tab = t; render({ aba: true }); await w(50); const e = document.querySelector(s); e.focus(); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); document.activeElement.blur(); await w(50); casca(t, '', c); await w(100); casca(t, '', c, { religou: true }); await w(200); await fsUse(await parent.vacAppHost.safeFolder('gel')); await w(200); return document.querySelector(s)?.value; };
    S.config.pcp = { ...pcpCfg(), lots: [{ id: 'L1', lot: '9000001', size: 5000000, cat: '', start: '2026-11-14' }] }; o.obs = await poe('prod', '[data-rg="obs"]', 'nota fictícia'); S.config.pcp = { ...pcpCfg(), lots: [{ id: 'L1', lot: '9000001', size: 5000000, cat: '', start: '2026-11-14' }] }; ui.tab = 'sim'; const pl = document.querySelector('#pl-2026-11-16') ? '#pl-2026-11-16' : '[id^="pl-"]'; o.sim = await poe('sim', pl, '3');
    return o;
  });
  assert.deepEqual(r, { abriu: true, intacta: true, digitado: '41', fechada: false, clique: true, obs: 'nota fictícia', sim: '3' }); assert.deepEqual(erros, []); console.log('ok gel-config-religa: a janela fechada não reabre na reconexão, e o digitado fica');
}).catch(e => { console.error(e.message); process.exit(1); });
