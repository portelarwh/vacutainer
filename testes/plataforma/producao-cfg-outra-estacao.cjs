// Produção › Configurações, revisão do 540e14f (25/12/2026). (1) Abas: "Restaurar padrão (só para mim)" vence o que está mudado e não salvo
// nas colunas da pessoa; a mensagem do estado (vale para todos), digitada e não salva, continua. (2) Parâmetros: A digita e não salva e B
// grava outro valor no mesmo parâmetro: fica o de B, com aviso do que A digitou; B grava outra coisa: o digitado de A continua, sem aviso;
// o Salvar da própria página não avisa. Dados fictícios.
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

  const P = '#ff_tvRotateSec', valor = () => A.f.locator(P).inputValue(), grava = async (k, v) => { await B.f.evaluate(([k, v]) => { Actions.setSettings({ [k]: v }); return Store.flush(); }, [k, v]);
    for (let i = 0; i < 60 && (await arquivo('oee-vacutainer-base.json')).settings[k] !== v; i++) await A.waitForTimeout(100); await A.f.evaluate(() => Store.checkExternal()); await A.waitForTimeout(500); };
  await abre(A, 'parametros'); await A.f.waitForSelector(P);
  await digita(P, '45'); await avisos(); await grava('autoReloadSec', 77); const a1 = await avisos();
  caso(await valor() === '45' && !AVISO.test(a1), 'Parâmetros: B grava outro parâmetro: o digitado de A continua, sem aviso', { v: await valor(), a1 });
  await grava('tvRotateSec', 33); const v2 = await valor(), a2 = await avisos();
  caso(v2 === '33' && AVISO.test(a2) && /"45"/.test(a2), 'Parâmetros: B grava o mesmo parâmetro: fica o de B e A vê o que digitou', { v2, a2 });
  await A.f.evaluate(() => { render(); }); await A.waitForTimeout(300); caso(!AVISO.test(await avisos()), 'Parâmetros: o aviso não se repete');
  await grava('tvRotateSec', 34); const a3 = await avisos(); caso(await valor() === '34' && !AVISO.test(a3), 'Parâmetros: sem nada digitado, B grava e A não é avisada', { v: await valor(), a3 });
  await A.f.locator(P).click(); await A.keyboard.press('Control+A'); await A.keyboard.type('50'); await grava('tvRotateSec', 36); await A.f.evaluate(() => document.activeElement.blur()); await A.waitForTimeout(500); await A.f.evaluate(() => { render(); }); await A.waitForTimeout(300);
  const a4 = await avisos(); caso(await valor() === '36' && /"50"/.test(a4), 'Parâmetros: com o cursor no campo quando B grava, o aviso também aparece', { v: await valor(), a4 });
  await digita(P, ' 046'); await A.f.click('#pSave'); await A.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving); await A.waitForTimeout(600); const a5 = await avisos();
  caso(+await valor() === 46 && !AVISO.test(a5), 'Parâmetros: o Salvar da própria página não avisa', { v: await valor(), a5 });
  caso(!erros.A.length && !erros.B.length, 'sem erro de JavaScript', erros);
  if (falhas) throw new Error(falhas + ' caso(s) vermelho(s)'); console.log('ok producao-cfg-outra-estacao');
}).catch(e => { console.error(e.message); process.exit(1); });
