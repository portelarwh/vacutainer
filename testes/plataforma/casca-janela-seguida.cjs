// Casca (C-JAN, juiz da coordenação, 22/12/2026): uma janela do módulo fecha e outra abre logo em seguida (cartão do turno → scrap, por
// exemplo). A volta da rolagem da janela que fechou não pode desfazer a rolagem da que abriu: o quadro fica no alto da tela e o botão do
// rodapé da janela (Gravar) fica à vista. Antes, sob carga, o quadro ficava ~200 px abaixo e o Gravar fora da tela. Demonstração, fictício.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/oee?tab=launch');
    const fh = await page.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 }), o = await fh.contentFrame();
    await o.waitForFunction(() => window.vacPagina?.pronto()); await page.waitForTimeout(800);
    const topo = () => page.evaluate(() => Math.round(document.querySelector('iframe[title="Módulo Produção"]').getBoundingClientRect().top));
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
    const t0 = await topo(); assert.ok(t0 > 150, 'o quadro começa abaixo do cabeçalho: ' + t0);
    const abre = () => { const ov = document.createElement('div'); ov.className = 'overlay'; ov.innerHTML = '<div class="modal" style="height:85vh"><footer style="margin-top:auto"><button id="jOk">Gravar</button></footer></div>'; document.body.appendChild(ov); };
    // 0) janela que abre com o quadro ainda baixo (página curta): a rolagem é feita depois de o quadro ganhar a altura da janela
    await page.evaluate(abre0 => { scrollTo(0, 0); const f = document.querySelector('iframe[title="Módulo Produção"]'), w = f.contentWindow; f.style.height = '120px';
      w.eval('(' + abre0 + ')()'); w.dispatchEvent(new w.Event('resize')); }, abre.toString()); await page.waitForTimeout(700);   /* na mesma volta: o quadro ainda curto quando a janela abre */
    const tc = await topo(); assert.ok(tc >= 80 && tc <= 100, 'com a página curta, a janela leva o quadro ao alto: ' + tc);
    await o.evaluate(() => document.querySelectorAll('.overlay').forEach(x => x.remove())); await page.waitForTimeout(1500); await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(300);
    console.log('ok janela aberta com a página curta: o quadro vai ao alto');
    // 1ª janela: abre e a página rola até o quadro
    await o.evaluate(`(${abre})()`); await page.waitForTimeout(600);
    const ta = await topo(); assert.ok(ta >= 80 && ta <= 100, 'a janela aberta leva o quadro ao alto (88 px, ou o fim da página): ' + ta);
    // fecha e, logo depois da medida do fechamento, abre a 2ª (antes da volta da rolagem)
    await o.evaluate(async src => { document.querySelectorAll('.overlay').forEach(x => x.remove()); await new Promise(r => requestAnimationFrame(r)); await new Promise(r => setTimeout(r, 0)); eval('(' + src + ')()'); dispatchEvent(new Event('resize')); }, abre.toString());
    await page.waitForTimeout(900);
    const t1 = await topo(), b = await o.evaluate(() => document.getElementById('jOk').getBoundingClientRect().bottom);
    assert.ok(Math.abs(t1 - ta) <= 2, 'a 2ª janela mantém o quadro no alto (a volta da 1ª não desfaz): ' + t1);
    assert.ok(t1 + b <= 1000, 'o Gravar da 2ª janela fica à vista: ' + (t1 + b));
    console.log('ok janela que abre logo depois de outra fechar: o quadro fica no alto e o Gravar à vista');
    // fechar a 2ª devolve a posição de antes da 1ª
    await o.evaluate(() => document.querySelectorAll('.overlay').forEach(x => x.remove())); await page.waitForTimeout(1200);
    assert.equal(await page.evaluate(() => Math.round(scrollY)), 0, 'ao fechar tudo, a página volta para onde estava antes da 1ª janela');
    console.log('ok ao fechar, a página volta para a posição de antes da primeira janela');
    assert.deepEqual(erros, []);
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
