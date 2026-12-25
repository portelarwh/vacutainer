// CASCA-ABA-RELIGA (P3), na Produção (25/12/2026): o que a pessoa digitou e a página recusou gravar (pasta fora do ar, valor impossível) fica
// no campo, já sem o foco. Antes, quando a pasta reconectava e a tela era redesenhada, o texto sumia calado. Agora o campo volta com o
// digitado e a marca "Não gravado"; Enter grava e Esc desfaz. Vale também para Configurações › Parâmetros (só grava no botão).
// O que foi gravado nunca volta marcado. Dados fictícios (pasta OPFS).
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), turnosNaTela = require('./turnos-na-tela.cjs');
(async () => {
  await duas('oee', 'Módulo Produção', async A => {
    let falhas = 0; const caso = (ok, t, x) => { console.log((ok ? 'ok ' : 'VERMELHO ') + t + (ok ? '' : ' · ' + JSON.stringify(x))); if (!ok) falhas++; };
    const f = A.f, C = { from: '2026-11-01', to: '2026-11-15', turno: '' };
    await f.waitForFunction(() => vacPagina.pronto() && vacPagina.conectado() && Store.S.mode === 'pasta', null, { polling: 100 });
    const ir = async (aba, religou) => { await f.evaluate(([a, c, r]) => vacPagina.ir(a, '', c, r ? { religou: true } : undefined), [aba, C, religou]); await f.waitForTimeout(500); };
    const abre = async aba => { await A.p.evaluate(a => { location.hash = '#/oee?tab=' + a; }, aba); await f.waitForFunction(a => App.route === a && document.getElementById('main').dataset.rota === a, aba, { polling: 100 }); await f.waitForTimeout(800); };   /* pela casca: a aba dela é esta */
    const fora = v => f.evaluate(v => { const S = Store.S; if (v) { window.__m = S.mode; S.mode = 'aguardando'; } else S.mode = window.__m; }, v);
    const digita = async (sel, txt) => { await f.locator(sel).first().click(); await A.p.keyboard.press('Control+A'); await A.p.keyboard.type(txt); await f.evaluate(() => document.activeElement.blur()); await f.waitForTimeout(300); };
    const ler = sel => f.evaluate(s => { const e = document.querySelector(s); return e && { v: e.value, marca: e.classList.contains('nao-gravado'), foco: document.activeElement === e }; }, sel);
    const base = fn => f.evaluate(fn);
    await abre('launch');
    for (let i = 0; i < 12; i++) {   /* diálogos de primeiro uso */
      const L = f.locator('.overlay').last(), n = await f.locator('.overlay').count(); if (!n) { if (i > 3) break; await f.waitForTimeout(300); continue; }
      const b = L.locator('button').filter({ hasText: /Fechar|Começar|Entendi|Agora não|OK|Pular/ }).first(); try { if (await b.count()) await b.click({ timeout: 3000 }); else { await f.fill('#uName', 'Pessoa Fictícia A', { timeout: 3000 }); await f.click('#uOk', { timeout: 3000 }); } } catch (e) { /* redesenhado no meio: tenta de novo */ } await f.waitForTimeout(300);
    }
    const t = (await turnosNaTela(f))[0];
    for (let i = 0; i < 3; i++) { if (await f.evaluate(id => { const s = document.querySelector(`section.tl[data-tl="${id}"]`); return s && !s.classList.contains('tr-oculto'); }, t)) break; await f.click(`[data-trturno="${t}"]`); await f.waitForTimeout(300); }
    const hora = await f.evaluate(t => [...document.querySelectorAll(`section.tl[data-tl="${t}"] input[data-good]`)].filter(i => !i.disabled && i.offsetParent).map(i => i.dataset.good)[1], t);

    /* observação do dia com a pasta fora do ar */
    const obs = '[data-dayf="note"]'; await fora(true); await digita(obs, 'observação fictícia'); const o0 = await ler(obs), b0 = await base(() => curDay().note || '');
    await fora(false); await ir('launch', true); const o1 = await ler(obs);
    caso(o0.v === 'observação fictícia' && !o0.foco && b0 !== 'observação fictícia', 'observação: recusada com a pasta fora do ar, continua no campo sem o foco', { o0, b0 });
    caso(o1.v === 'observação fictícia' && o1.marca, 'observação: a reconexão não apaga o digitado, que fica marcado', o1);
    if (o1.marca) { await f.locator(obs).first().click(); await A.p.keyboard.press('Enter'); await f.waitForTimeout(600); const o2 = await ler(obs); caso(await base(() => curDay().note) === 'observação fictícia' && !o2.marca, 'observação: Enter grava e tira a marca', o2); }

    /* hora com valor impossível: recusada; a releitura redesenha; Enter recusa de novo e o digitado continua; Esc desfaz */
    const h = `input[data-good="${hora}"]`, hv = (await ler(h)).v; await digita(h, '9999'); await f.evaluate(() => renderNow()); await f.waitForTimeout(200); const h1 = await ler(h);
    caso(h1.v === '9999' && h1.marca, 'hora impossível: o redesenho não apaga o digitado', h1);
    if (h1.marca) { await f.locator(h).click(); await A.p.keyboard.press('Enter'); await f.waitForTimeout(300); await f.evaluate(() => document.activeElement.blur()); await f.waitForTimeout(200); await f.evaluate(() => renderNow()); const h2 = await ler(h);
      caso(h2.v === '9999' && h2.marca, 'hora impossível: recusada de novo no Enter, continua no campo', h2);
      await f.locator(h).click(); await A.p.keyboard.press('Escape'); await f.evaluate(() => { document.activeElement.blur(); renderNow(); }); const h3 = await ler(h); caso(h3.v === hv && !h3.marca, 'hora impossível: Esc desfaz', { h3, hv }); }

    /* gravado: nunca volta marcado, nem com espaço a mais nem com o ponto de milhar */
    await digita(obs, 'outra observação  '); await f.evaluate(() => renderNow()); const g1 = await ler(obs); await digita(h, '24'); await f.evaluate(() => renderNow()); const g2 = await ler(h);
    await digita(obs, 'outra observação '); await f.evaluate(() => renderNow()); const g3 = await ler(obs);
    caso(!g1.marca && g1.v === 'outra observação' && !g2.marca && !g3.marca && g3.v === 'outra observação', 'gravado: sem marca depois do redesenho', { g1, g2, g3 });

    /* Plano: quantidade real de uma ordem com a pasta fora do ar */
    await f.evaluate(() => { const M = App.planMonth; let p = Engine.planFor(db(), M, PLAN_LINE); if (!p || !(p.orders || []).length) Store.mutate(d => { d.monthPlans = d.monthPlans || []; let q = d.monthPlans.find(x => !x.deleted && x.month === M && x.lineId === PLAN_LINE); if (!q) { q = { id: U.uid('mp'), month: M, lineId: PLAN_LINE, versions: [{ n: 1, items: [] }], orders: [] }; d.monthPlans.push(q); } q.orders = q.orders || []; q.orders.push({ id: U.uid('or'), order: '000123456', lot: 'LFIC01', qty: 100000 }); }); });
    await abre('plan'); const ord = '#main input[data-ord][data-f="qtyReal"]';
    if (await f.locator(ord).first().isVisible().catch(() => false)) { await fora(true); await digita(ord, '33'); await fora(false); await ir('plan', true); const p1 = await ler(ord); caso(p1.v === '33' && p1.marca, 'Plano: quantidade real recusada continua no campo', p1); await f.locator(ord).first().click(); await A.p.keyboard.press('Escape'); }
    else caso(false, 'Plano: sem campo de quantidade real na tela', await f.evaluate(() => document.querySelector('#main').innerText.slice(0, 300)));

    /* Parâmetros: só grava no botão */
    await f.evaluate(() => { document.activeElement.blur(); App.cfgSec = 'parametros'; }); await abre('config'); const par = '#ff_tvRotateSec', pv = (await ler(par)).v; await digita(par, '45'); await ir('config', true); const c1 = await ler(par);
    caso(pv !== '45' && c1.v === '45', 'Parâmetros: digitado e não salvo continua depois da reconexão', { pv, c1 });
    await f.click('#pSave'); await f.waitForTimeout(500); const c2 = await ler(par); caso(c2.v === '45' && await base(() => db().settings.tvRotateSec) === 45, 'Parâmetros: Salvar grava o que está na tela', c2);
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    assert.equal(falhas, 0, falhas + ' caso(s) vermelho(s)');
    console.log('ok producao-recusado-redesenho');
  }, ['A']);
})().catch(e => { console.error(e.message); process.exit(1); });
