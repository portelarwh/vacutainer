// INIC-NOVA-3X (23/12/2026): "criar ação" vindo de outra página (link #nova=) abre UM formulário em Iniciativas, com os dados do link.
// A casca entrega o mesmo link várias vezes na abertura (endereço do quadro, entrada do módulo, vacPagina.ir); antes empilhava 3 formulários
// iguais, e criar num deles deixava os outros prontos para criar a mesma ação de novo. Links reais: Waste (window.open do WAc.nova),
// Produção e Portal (botão vacNovaAcaoBotao, clicado). Clique duplo em "Criar ação" cria uma só. Um clique novo no link abre de novo.
// EQUIP-NOVAOS-3X: o mesmo vale para OS nova (#novaOS=) vinda do Paradas, que abre em Equipamentos. A correção é na origem (vacPagina.ir
// não repete a rota que abre formulário). Demonstração, dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const TIT = { perdas: 'Módulo Waste', oee: 'Módulo Produção', portal: 'Módulo Administração', inic: 'Módulo Iniciativas / Ações', paradas: 'Módulo Paradas', equip: 'Módulo Equipamentos' };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 600)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
    browser = await chromium.launch(require('./chromium.cjs')());
    const erros = [], externos = [];
    const abre = async rota => { const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }), p = await ctx.newPage();
      await p.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base + '?demo=1#/' + rota);
      const f = await require('./quadro-pronto.cjs')(p, TIT[rota]); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); return { ctx, p, f }; };
    const dados = (tipo, t) => ({ titulo: t, descricao: 'veio de ' + tipo, origem: { tipo, ref: 'ordem|5550' + t.length, resumo: tipo + ' · ordem 5550' }, vinculos: [{ tipo: 'ordem', cod: '5550' + t.length }] });
    const pelaJanela = (f, d) => f.evaluate(d => window.open(vacNovaAcaoHref(d), '_blank', 'noopener'), d);   // Waste: WAc.nova
    const peloBotao = async (f, d) => { await f.evaluate(d => { const x = document.createElement('div'); x.id = '__bt'; x.innerHTML = vacNovaAcaoBotao(d, 'Criar ação de teste'); document.body.appendChild(x); }, d); await f.locator('#__bt a').click(); };
    const inic = async p => { const f = await (await p.locator('iframe[title="' + TIT.inic + '"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await p.waitForTimeout(2500); return f; };
    const forms = f => f.evaluate(() => [...document.querySelectorAll('.mod-bg')].filter(b => b.querySelector('#aT')).map(b => b.querySelector('#aT').value));

    for (const [org, via, tipo, rot] of [['perdas', pelaJanela, 'waste', 'Waste'], ['oee', peloBotao, 'oee', 'OEE'], ['portal', peloBotao, 'reuniao', 'Reunião diária']]) {
      await caso(`link de ${org}: um formulário só, com os dados do link; criar cria uma ação e não sobra formulário`, async () => {
        const { ctx, p, f } = await abre(org), t = 'Ação vinda de ' + org;
        await via(f, dados(tipo, t)); const fi = await inic(p);
        assert.deepEqual(await forms(fi), [t], 'formulários abertos');
        assert.match(await fi.locator('.mod-bg .mb').innerText(), new RegExp('Origem: ' + rot + ' · ' + tipo + ' · ordem 5550'));
        const n0 = await fi.evaluate(() => Store.data.acoes.length);
        await fi.locator('.mod-bg [data-ok]').dispatchEvent('click'); await p.waitForTimeout(300);
        assert.deepEqual(await forms(fi), [], 'sobrou formulário depois de criar');
        const nov = await fi.evaluate(n => Store.data.acoes.slice(n).map(a => ({ t: a.titulo, o: a.origem.tipo, v: a.vinculos.map(v => v.tipo + ':' + v.cod).join() })), n0);
        assert.deepEqual(nov, [{ t, o: tipo, v: 'ordem:5550' + t.length }]);
        await ctx.close();
      });
    }
    const eqF = async p => { const f = await (await p.locator('iframe[title="' + TIT.equip + '"]').elementHandle({ timeout: 60000 })).contentFrame(); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await p.waitForTimeout(2500); return f; };
    const formsOS = f => f.evaluate(() => [...document.querySelectorAll('.mod-bg')].filter(b => b.querySelector('#oT,#oTit,[id^="o"]') && /OS/.test(b.querySelector('h3')?.textContent || '')).map(b => b.querySelector('h3').textContent));
    const osDe = f => f.evaluate(() => vacSysHref(systems().find(x => x.id === 'equip'), 'novaOS=' + encodeURIComponent(JSON.stringify({ titulo: 'OS vinda de Paradas' }))));
    await caso('OS nova vinda do Paradas: um formulário só em Equipamentos; voltar e clicar de novo abre um outra vez', async () => {
      const { ctx, p, f } = await abre('paradas'), href = await osDe(f);
      await f.evaluate(h => window.open(h, '_blank', 'noopener'), href); let fe = await eqF(p);
      assert.equal((await formsOS(fe)).length, 1, 'formulários de OS abertos: ' + JSON.stringify(await formsOS(fe)));
      await fe.locator('.mod-bg [data-x]').first().dispatchEvent('click'); assert.equal((await formsOS(fe)).length, 0);
      await p.evaluate(() => { location.hash = '#/paradas'; }); const fp = await require('./quadro-pronto.cjs')(p, TIT.paradas); await p.waitForTimeout(500);
      await fp.evaluate(h => window.open(h, '_blank', 'noopener'), href); fe = await eqF(p); assert.equal((await formsOS(fe)).length, 1, 'clique de novo');
      await ctx.close();
    });
    await caso('a casca repõe a mesma rota só porque a pasta conectou: não abre outro formulário; um pedido novo com a mesma rota abre', async () => {
      const { ctx, p, f } = await abre('portal'), t = 'Pasta conectou'; await peloBotao(f, dados('reuniao', t)); const fi = await inic(p);
      assert.deepEqual(await forms(fi), [t]);
      const h = await fi.evaluate(t => vacNovaAcaoHref({ titulo: t, origem: { tipo: 'reuniao', ref: 'r', resumo: 'x' } }).replace(/^[^#]*/, ''), t);
      await fi.evaluate(h => vacPagina.ir('acoes', h, { from: '2026-11-01', to: '2026-11-15', turno: '' }, { religou: true }), h); await p.waitForTimeout(300);
      assert.deepEqual(await forms(fi), [t], 'a reposição pela pasta abriu outro');
      await fi.locator('.mod-bg [data-x]').first().dispatchEvent('click');
      await fi.evaluate(h => vacPagina.ir('acoes', h, { from: '2026-11-01', to: '2026-11-15', turno: '' }), h); await p.waitForTimeout(300);
      assert.deepEqual(await forms(fi), [t], 'o pedido novo não abriu');
      await ctx.close();
    });
    await caso('clique duplo em "Criar ação" cria uma só', async () => {
      const { ctx, p, f } = await abre('portal'), t = 'Clique duplo';
      await peloBotao(f, dados('reuniao', t)); const fi = await inic(p); const n0 = await fi.evaluate(() => Store.data.acoes.length);
      await fi.evaluate(() => { const b = document.querySelector('.mod-bg [data-ok]'); b.click(); b.click(); }); await p.waitForTimeout(300);   // dois cliques seguidos, antes de qualquer redesenho
      assert.equal(await fi.evaluate(n => Store.data.acoes.slice(n).filter(a => a.titulo === 'Clique duplo').length, n0), 1); assert.deepEqual(await forms(fi), []);
      await ctx.close();
    });
    await caso('voltar ao Waste e clicar de novo no mesmo link abre o formulário outra vez (um só)', async () => {
      const { ctx, p, f } = await abre('perdas'), d = dados('waste', 'De novo'); await pelaJanela(f, d); let fi = await inic(p);
      assert.equal((await forms(fi)).length, 1); await fi.locator('.mod-bg [data-x]').first().dispatchEvent('click'); assert.deepEqual(await forms(fi), []);
      await p.evaluate(() => { location.hash = '#/perdas'; }); const fw = await require('./quadro-pronto.cjs')(p, TIT.perdas); await p.waitForTimeout(500);
      await pelaJanela(fw, d); fi = await inic(p); assert.deepEqual(await forms(fi), ['De novo']);
      await ctx.close();
    });
    // juiz do #396: voltar sem fechar e clicar no mesmo link traz o formulário aberto para a frente, com o que foi digitado (antes: 2 iguais)
    await caso('Waste: criar ação, voltar sem fechar e clicar no mesmo link: um formulário só, com o digitado', async () => {
      const { ctx, p, f } = await abre('perdas'), d = dados('waste', 'Sem fechar'); await pelaJanela(f, d); let fi = await inic(p);
      assert.equal((await forms(fi)).length, 1); await fi.evaluate(() => { const x = document.querySelector('.mod-bg #aD'); x.value = 'digitado antes de voltar'; });
      await p.evaluate(() => { location.hash = '#/perdas'; }); const fw = await require('./quadro-pronto.cjs')(p, TIT.perdas); await p.waitForTimeout(500);
      await pelaJanela(fw, d); fi = await inic(p);
      assert.deepEqual(await forms(fi), ['Sem fechar'], 'formulários abertos');
      assert.equal(await fi.evaluate(() => document.querySelector('.mod-bg #aD').value), 'digitado antes de voltar');
      await ctx.close();
    });
    await caso('Paradas: abrir OS, voltar sem fechar e clicar de novo: um formulário só, com o digitado', async () => {
      const { ctx, p, f } = await abre('paradas'), href = await osDe(f);
      await f.evaluate(h => window.open(h, '_blank', 'noopener'), href); let fe = await eqF(p); assert.equal((await formsOS(fe)).length, 1);
      await fe.evaluate(() => { const x = [...document.querySelectorAll('.mod-bg textarea')][0]; x.value = 'digitado na OS'; });
      await p.evaluate(() => { location.hash = '#/paradas'; }); const fp = await require('./quadro-pronto.cjs')(p, TIT.paradas); await p.waitForTimeout(500);
      await fp.evaluate(h => window.open(h, '_blank', 'noopener'), href); fe = await eqF(p);
      assert.equal((await formsOS(fe)).length, 1, 'formulários de OS: ' + JSON.stringify(await formsOS(fe)));
      assert.equal(await fe.evaluate(() => [...document.querySelectorAll('.mod-bg textarea')][0].value), 'digitado na OS');
      await ctx.close();
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok inic-nova-uma');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
