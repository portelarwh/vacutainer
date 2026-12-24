// LINK-NA-PARTIDA · o endereço muda dentro do módulo e a casca o posiciona antes de o módulo ler a mudança (o aviso hashchange chega depois).
// Antes: a Administração trocava o endereço por #cadastros e a ficha pedida nunca abria. O instante é forçado aqui, na própria chamada da casca.
// A queda do v3-abono-vig no CI da 3.2.220 tem o mesmo sintoma, mas o registro do CI não mostra a ordem dos eventos: a ligação é pelo sintoma.
// Equipamentos, Iniciativas e Linha 360° também trocam o endereço ao serem posicionados. Paradas, Produção, Gel e Waste não trocam: ali o caso é proteção. Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), falhas = [];
/* módulo, título do quadro, dado pronto e link (expressões lidas no módulo), o que tem de estar aberto */
const M = [
  ['portal?tab=cadastros', 'Módulo Administração', "'#cadastros/metasOee/'+encodeURIComponent(Cad.D.metasOee[0].codigo)", "Ficha.aberta()&&Ficha.t==='metasOee'&&Ficha.cod===String(Cad.D.metasOee[0].codigo)"],
  ['equip', 'Módulo Equipamentos', "'#eq='+eqs()[1].codigo", "App.tab==='equip'&&App.eq===eqs()[1].codigo"],
  ['equip', 'Módulo Equipamentos', "'#os='+Store.data.os[0].id", "App.tab==='os'&&App.osSel===Store.data.os[0].id"],
  ['inic?tab=osm', 'Módulo Iniciativas / Ações', "'#acao='+Store.data.acoes[1].id", "App.tab==='acoes'&&App.sel===Store.data.acoes[1].id"],
  ['linha?tab=pessoas', 'Módulo Linha 360°', "'#ponto='+Store.data.pontos[1].id", "App.tab==='mapa'&&App.sel===String(Store.data.pontos[1].id)"],
  ['paradas', 'Módulo Paradas', "'#equipamento='+Store.data.eventos[0].equipamento", "!!document.querySelector('.mod-bg,.modal.on,dialog[open],.ficha')&&document.body.innerText.includes(Store.data.eventos[0].equipamento)"],
  ['oee?tab=overview', 'Módulo Produção', "'#dia='+db().productionDays.find(d=>!d.deleted).date", "App.route==='launch'&&App.sel.date===db().productionDays.find(d=>!d.deleted).date"],
  ['gel', 'Módulo Gestão de Gel', "'#lp='+[...S.lps.keys()][0]", "!!document.querySelector('#ov')&&document.querySelector('#ov').innerText.includes([...S.lps.keys()][0])"],
  ['perdas', 'Módulo Waste', "'#ordem='+Store.B.rows.find(r=>r.ordem).ordem", "CUR_ORD===String(Store.B.rows.find(r=>r.ordem).ordem)"]
];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const u = 'http://127.0.0.1:' + srv.address().port + '/?demo=1'; browser = await chromium.launch(require('./chromium.cjs')());
    /* quando: 'antes' = logo antes de a casca posicionar (o aviso ainda não chegou); 'depois' = logo depois; '' = sem link */
    const abre = async (rota, titulo, quando, link, faz) => {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message));
      await p.addInitScript(([quando, link]) => { if (parent === window) return; const t = setInterval(() => { try { if (typeof vacPagina === 'undefined') return; clearInterval(t);
        const o = vacPagina.ir; vacPagina.ir = function (...a) { const e = a[0] && a[2] && !window.__foi; if (e) window.__foi = 1; const vai = () => { const n = history.length; location.hash = (0, eval)(link); window.__cresceu = history.length - n; };
          if (e && quando === 'antes') vai(); const n = history.length, r = o.apply(this, a); if (e) window.__casca = history.length - n; if (e && quando === 'depois') vai(); return r; }; } catch (e) { } }, 1); }, [quando, link]);
      try { await p.goto(u + '#/' + rota); const f = await (await p.locator(`iframe[title="${titulo}"]`).elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForFunction(() => window.__foi, null, { timeout: 60000 }); await faz(f, p); assert.deepEqual(erros, []); } finally { await ctx.close(); }
    };
    const caso = async (n, ...a) => { try { await abre(...a); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 300)); } };
    const fica = q => async (f, p) => { const n = await f.evaluate(() => history.length); await f.waitForFunction(q, null, { timeout: 10000 }); await p.waitForTimeout(2300); assert.ok(await f.evaluate(q), 'abriu e saiu sozinho'); assert.equal(await f.evaluate(() => __casca), 0, 'a casca criou entrada no histórico'); assert.ok(await f.evaluate(() => history.length) <= n, 'entrada a mais no histórico'); };
    for (const [rota, titulo, link, q] of M) await caso(rota.split('?')[0] + ': link ' + link.slice(1).split("'")[0] + ' pedido logo antes de a casca posicionar abre e fica', rota, titulo, 'antes', link, fica(q));
    const [P, T, L, Q] = M[0];
    await caso('portal: link pedido logo depois de a casca posicionar abre e fica', P, T, 'depois', L, fica(Q));
    await caso('portal: link para outra aba (#config) logo antes de a casca posicionar abre e fica', P, T, 'antes', "'#config'", fica("App.tab==='config'"));
    /* juiz de 24/12/2026: o link já lido, pedido de novo logo depois do clique na casca, abre (o descarte de 1 s vale só para o endereço ainda não lido) */
    for (const como of ['link', 'tela']) await caso('inic: o mesmo link de ação, já aberto pelo ' + (como === 'link' ? 'link' : 'clique na tela') + ', pedido de novo logo depois do clique na casca abre', M[3][0], M[3][1], '', "''", async (f, p) => { await p.waitForTimeout(2300);
      if (como === 'link') await f.evaluate(l => { location.hash = (0, eval)(l); }, M[3][2]); else await f.evaluate(l => { history.replaceState(history.state, '', (0, eval)(l)); rota(); }, M[3][2]); await f.waitForFunction(M[3][3]); await p.waitForTimeout(300);
      await f.evaluate(() => vacPagina.ir('s5', '', { from: '2026-11-01', to: '2026-11-27', turno: '' })); await p.waitForTimeout(300); assert.equal(await f.evaluate(() => App.tab), 's5'); await f.evaluate(l => { location.hash = (0, eval)(l); }, M[3][2]); await f.waitForFunction(M[3][3], null, { timeout: 5000 }); });
    /* já posicionado: a pessoa clica numa aba da casca logo depois do link, antes de o módulo ler o endereço. O clique é o mais novo e vence */
    const C = { from: '2026-11-01', to: '2026-11-27', turno: '' };
    for (const [rota, titulo, link, , outra] of [[...M[0], 'config'], [...M[1], 'tags'], [...M[3], 's5'], [...M[4], 'config'], [...M[5], 'pareto'], [...M[6], 'plan'], [...M[7], 'op'], [...M[8], 'comp']]) await caso(rota.split('?')[0] + ': clique numa aba da casca depois do link vence', rota, titulo, '', "''", async (f, p) => { await p.waitForTimeout(2300);
      const n = await f.evaluate(() => history.length), d = await f.evaluate(([link, outra, C]) => { location.hash = (0, eval)(link); vacPagina.ir(outra, '', C); return history.length; }, [link, outra, C]); await p.waitForTimeout(600);
      assert.equal(await f.evaluate(() => vacPagina.aba()), outra); assert.equal(await f.evaluate(() => !!document.querySelector('.mod-bg,.modal.on,#ov')), false, 'o link abriu por cima'); assert.ok(await f.evaluate(() => history.length) <= d && d <= n + 1, 'entrada a mais no histórico'); });
    /* dois pedidos da casca seguidos (posicionar e, logo atrás, o clique) */
    await caso('portal: link, casca posiciona e clique em outra aba, tudo antes da leitura: o clique vence', P, T, '', "''", async (f, p) => { await p.waitForTimeout(2300);
      await f.evaluate(([l, C]) => { location.hash = (0, eval)(l); vacPagina.ir('cadastros', '', { ...C, from: '2026-11-02' }); vacPagina.ir('config', '', C); }, [L, C]); await p.waitForTimeout(600); assert.equal(await f.evaluate(() => App.tab), 'config'); });
    await caso('portal: ficha com edição não salva continua perguntando antes de trocar, e fica se a pessoa recusa', P, T, 'antes', L, async (f, p) => { await fica(Q)(f, p); const perg = []; p.on('dialog', d => { perg.push(d.message()); d.dismiss(); });
      await f.evaluate(C => { Ficha.dirty = true; window.__n = String(Cad.D.metasOee[0].codigo); const outro = Cad.D.turnos[0].codigo; location.hash = '#cadastros/turnos/' + encodeURIComponent(outro); vacPagina.ir('cadastros', '', { ...C, from: '2026-11-02' }); }, C); await p.waitForTimeout(800);
      assert.deepEqual(perg, ['Descartar as alterações da ficha aberta?']); assert.ok(await f.evaluate(Q), 'a ficha com edição saiu da tela'); assert.equal(await f.evaluate(() => Ficha.dirty), true); });
  } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.error('FALHA casca-link-na-partida: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('casca-link-na-partida: ok');
})().catch(e => { console.error(e); process.exit(1); });
