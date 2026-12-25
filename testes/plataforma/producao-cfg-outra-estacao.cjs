// Produção › Configurações, revisão do 540e14f (25/12/2026). (1) Abas: "Restaurar padrão (só para mim)" vence o que está mudado e não salvo
// nas colunas da pessoa; a mensagem do estado (vale para todos), digitada e não salva, continua.
// Dados fictícios.
const duas = require('./prod-estacoes.cjs');
duas(async ({ A, B, erros, arquivo }) => {
  let falhas = 0; const caso = (ok, t, x) => { console.log((ok ? 'ok ' : 'VERMELHO ') + t + (ok ? '' : ' · ' + JSON.stringify(x))); if (!ok) falhas++; };
  const abre = async (p, sec) => { await p.evaluate(() => { location.hash = '#/oee?tab=config'; }); await p.f.waitForFunction(() => App.route === 'config'); await p.f.evaluate(s => { document.activeElement.blur(); App.cfgSec = s; render(); }, sec); };
  const digita = async (s, v) => { await A.f.locator(s).click(); await A.keyboard.press('Control+A'); await A.keyboard.type(v); await A.f.evaluate(() => document.activeElement.blur()); await A.waitForTimeout(300); };
  await A.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; }); const avisos = () => A.f.evaluate(() => __av.splice(0).join(' | '));
  const AVISO = /O que você digitou e não salvou não foi levado/;

  await abre(A, 'abas'); await A.f.waitForSelector('#tabReset');
  const ab = await A.f.evaluate(() => ({ v: document.querySelector('[data-tabv]:not(:disabled):checked').dataset.tabv, m: document.querySelector('[data-tabm]:not(:disabled)')?.dataset.tabm })), V = `[data-tabv="${ab.v}"]`, M = `[data-tabm="${ab.m}"]`;
  await A.f.locator(V).uncheck(); await A.f.locator(`[data-tabhl="${ab.v}"]`).check(); await digita(M, 'mensagem fictícia'); await avisos(); await A.f.click('#tabReset'); await A.waitForTimeout(600);
  const r = await A.f.evaluate(([v, h, m]) => ({ v: document.querySelector(v).checked, h: document.querySelector(h).checked, m: document.querySelector(m).value }), [V, `[data-tabhl="${ab.v}"]`, M]), av0 = await avisos();
  caso(r.v && !r.h, 'Abas: Restaurar padrão volta "Mostrar" e "Destaque" ao padrão', r);
  caso(r.m === 'mensagem fictícia' && !AVISO.test(av0), 'Abas: a mensagem do estado (todos), não salva, continua no campo', { r, av0 });

  caso(!erros.A.length && !erros.B.length, 'sem erro de JavaScript', erros);
  if (falhas) throw new Error(falhas + ' caso(s) vermelho(s)'); console.log('ok producao-cfg-outra-estacao');
}).catch(e => { console.error(e.message); process.exit(1); });
