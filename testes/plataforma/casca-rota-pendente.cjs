// Casca: rota pedida pelo endereço (Voltar, link, favorito) enquanto a página está ocupada não se perde (23/12/2026). Demonstração, dados fictícios.
// O navegador avisa a troca de endereço depois (hashchange); nesse intervalo o acompanhamento da aba do módulo escrevia o endereço antigo por cima.
// O aviso é segurado de propósito, para não depender da sorte. Sem pedido pendente, o endereço continua acompanhando a aba que o módulo abriu sozinho.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); }); let b;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); b = await chromium.launch(require('./chromium.cjs')()); const p = await b.newPage({ viewport: { width: 1440, height: 1000 } }), erros = []; p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => { if (window !== top) return; window.presos = []; for (const t of ['hashchange', 'popstate']) addEventListener(t, e => { if (!window.segura) return; e.stopImmediatePropagation(); presos.push(e); }, true); window.solta = () => { window.segura = false; for (const e of presos.splice(0)) dispatchEvent(e instanceof PopStateEvent ? new PopStateEvent('popstate', { state: e.state }) : new HashChangeEvent('hashchange', { oldURL: e.oldURL, newURL: e.newURL })); }; });
    await p.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha'); const f = await require('./quadro-pronto.cjs')(p, 'Módulo Linha 360°'); await f.waitForSelector('#ficha');
    const hash = () => p.evaluate(() => location.hash), ate = async (g, m) => { for (let i = 0; i < 200; i++) { if (await g()) return; await p.waitForTimeout(25); } assert.fail(m + ': ' + await hash()); };
    for (const [volta, nome] of [['mapa', 'o módulo voltou à aba da casca'], ['equip', 'o módulo foi para outra aba']]) {
      await p.evaluate(() => { location.hash = '#/linha'; }); await ate(async () => await hash() === '#/linha' && await f.isVisible('#ficha'), 'mapa'); await p.waitForTimeout(300);
      const aba = await f.evaluate(v => { const L = [...document.querySelectorAll('nav [data-aba],nav [data-tab],.tabs [data-tab]')].map(x => x.dataset.aba || x.dataset.tab); return v === 'mapa' ? 'mapa' : L.find(x => !['mapa', 'form', 'cil'].includes(x)) || 'cfg'; }, volta);
      await f.evaluate(() => ir('form')); await ate(async () => await hash() === '#/linha?tab=form', 'o endereço acompanha a aba do módulo');
      await p.evaluate(() => { window.segura = true; location.hash = '#/linha?tab=cil'; }); await f.evaluate(v => ir(v), aba); await p.waitForTimeout(2500); assert.equal(await hash(), '#/linha?tab=cil', nome + ': o endereço pedido continua');
      await p.evaluate(() => solta()); await ate(() => f.isVisible('.cil-subs'), nome + ': abre a aba pedida'); await p.waitForTimeout(600); assert.equal(await hash(), '#/linha?tab=cil'); assert.ok(await f.isVisible('.cil-subs')); }
    // depois disso o acompanhamento continua valendo, ida e volta. A casca só acompanha depois que o módulo confirma a aba pedida (até 1,8 s, NAV-04)
    await p.waitForTimeout(2500); await f.evaluate(() => ir('form')); await ate(async () => await hash() === '#/linha?tab=form', 'acompanha de novo'); await f.evaluate(() => ir('cil')); await ate(async () => await hash() === '#/linha?tab=cil', 'e volta');
    // Voltar para uma aba que o módulo tinha aberto por atalho: o endereço dela foi escrito pelo próprio acompanhamento, mas agora é um pedido da pessoa. Em três módulos
    const R = []; for (const [pg, titulo, mesma] of [['linha', 'Linha 360°'], ['equip', 'Equipamentos'], ['paradas', 'Paradas'], ['linha', 'Linha 360°', 1]]) {   // o último: o clique é na própria aba da casca, de onde o módulo saiu sozinho
      await p.evaluate(h => { location.hash = h; }, '#/' + pg); const q = await require('./quadro-pronto.cjs')(p, 'Módulo ' + titulo); const [atalho, clique, outra] = (await q.evaluate(() => vacPagina.abas().map(x => x.id))).slice(1, 4); assert.ok(outra, titulo + ': três abas além da primeira');
      const na = x => q.evaluate(v => vacPagina.info().aba === v, x), vai = x => q.evaluate(v => { vacPagina.ir(v, ''); }, x), end = x => '#/' + pg + '?tab=' + x;
      await p.waitForTimeout(2500); await vai(atalho); await ate(async () => await hash() === end(atalho), titulo + ': o endereço acompanha o atalho'); const n = await p.evaluate(() => history.length);
      await p.evaluate(h => { location.hash = h; }, mesma ? '#/' + pg : end(clique)); if (!mesma) await ate(() => na(clique), titulo + ': abre a aba clicada'); await p.waitForTimeout(2500); assert.equal(await p.evaluate(() => history.length), n + 1);
      await p.evaluate(() => { window.segura = true; history.back(); }); await ate(async () => await hash() === end(atalho), titulo + ': voltou'); await vai(outra); await p.waitForTimeout(2500);
      const h = await hash(); await p.evaluate(() => solta()); await p.waitForTimeout(2500); R.push([titulo, h === end(atalho), await na(atalho), await hash() === end(atalho)]); }
    assert.deepEqual(R, R.map(r => [r[0], true, true, true]), 'Voltar para a aba aberta por atalho');
    assert.deepEqual(erros, []); console.log('ok a rota pedida pelo endereço não se perde enquanto a página está ocupada');
  } finally { if (b) await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
