// Plataforma 3.2.130 · SIM-LIN-01: simulador do Linha na Administração › Apps de celular (pedido do responsável, 21/12/2026).
// Dados fictícios. Prova:
//  caixa: o envio do celular simulado vai para uma caixa própria (vac.celCaixa.sim), que nunca entra na caixa real, nos contadores
//         nem nos caminhos de gravação; Importações › 07 mostra o cartão "Simulador · fictício" sem botão de gravar; o Limpar da caixa
//         real não apaga a do simulador.
//  montagem: o Linha do simulador é o mesmo de "Gerar Linha.html" mais um prelúdio que prefixa localStorage, sessionStorage, IndexedDB e
//         Cache Storage com vac.sim.linha.<modo>.; nada fora desse prefixo muda; Zerar apaga só o prefixo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + 'plataforma?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });

    // ---------- caixa ----------
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 });
    const pacote = { a: 'linha-plataforma', v: 1, origem: { n: 'Celular simulado' },
      mt: [{ a: 'meu-turno', v: 1, id: 'sim-t1', d: '2026-11-20', t: 'T1', c: '360060', op: 'Operador Fictício', opId: '', u: 'mil', s: [['06:00', '07:00', 40]], p: [], f: [] }],
      mm: [{ a: 'manutencao', v: 1, id: 'sim-a1', tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', eqn: 'Máquina fictícia', ini: '2026-11-20T08:00', fim: '2026-11-20T08:30', tipo: 'corretiva', sint: 'ruído', acao: 'ajuste' }] };
    const antes = await adm.evaluate(() => JSON.stringify({ l: vacCelCaixa.lista(), mt: vacCelCaixa.pendentes('mt').length, mm: vacCelCaixa.pendentes('mm').length }));
    const r = await adm.evaluate(P => { const r = vacCelCaixa.sim.receber(P); return { r, n: vacCelCaixa.sim.lista().length, fict: vacCelCaixa.sim.lista().every(i => i.ficticio === true), k: vacCelCaixa.sim.K }; }, pacote);
    assert.equal(r.n, 2, 'a caixa do simulador recebe o turno e o atendimento'); assert.equal(r.r.n, 2); assert.ok(r.fict, 'itens marcados como fictícios'); assert.equal(r.k, 'vac.celCaixa.sim');
    assert.equal(await adm.evaluate(() => JSON.stringify({ l: vacCelCaixa.lista(), mt: vacCelCaixa.pendentes('mt').length, mm: vacCelCaixa.pendentes('mm').length })), antes, 'caixa real e contadores não mudam');
    await adm.evaluate(() => App.render()); await adm.waitForSelector('#icSim');
    const card = await adm.locator('#icSim').innerText();
    assert.match(card, /Simulador · fictício/); assert.match(card, /Não gravam nas bases/);
    assert.equal(await adm.locator('#icSim tr[data-simk]').count(), 2, 'duas linhas no cartão do simulador');
    assert.equal(await adm.locator('#icSim [data-impir], #icSim [data-icval], #icSim a[href]').count(), 0, 'nenhum link ou botão de gravar no cartão do simulador');
    assert.equal(await adm.locator('#icTab tr[data-k^="meu-turno:sim-"], #icTab tr[data-k^="manutencao:sim-"]').count(), 0, 'itens do simulador fora da caixa real');
    await adm.click('#icLimpar'); assert.equal(await adm.evaluate(() => vacCelCaixa.sim.lista().length), 2, 'o Limpar da caixa real não apaga a do simulador');
    await adm.click('#icSimLimpar'); await adm.waitForFunction(() => !document.getElementById('icSim'));
    assert.equal(await adm.evaluate(() => vacCelCaixa.sim.lista().length), 0, 'Limpar simulador esvazia a caixa do simulador');
    assert.match(await adm.evaluate(() => { try { vacCelCaixa.sim.receber({ a: 'linha-dados', mt: [], mm: [] }); return 'aceitou'; } catch (e) { return e.message; } }), /Transmissão entre celulares/, 'valida o pacote como a caixa real');
    console.log('ok caixa: envio do simulador vai para vac.celCaixa.sim, fora da caixa real e dos contadores; cartão fictício sem gravar; Limpar separado');

    // ---------- montagem ----------
    await page.evaluate(() => { location.hash = '#/portal'; });
    const adm2 = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm2.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await adm2.waitForSelector('#linhaDia');
    const ig = await adm2.evaluate(() => { const p = SimLinha.prelude('hoje'), h = SimLinha.html(Cad.D, 'hoje'); return { pre: SimLinha.PREFIXO, tem: h.indexOf(p) > 0 && h.indexOf(p) < h.indexOf('<script', h.indexOf(p) + p.length), igual: h.replace(p, '') === MT_APP.gerarLinha(Cad.D) }; });
    assert.equal(ig.pre, 'vac.sim.linha.'); assert.ok(ig.tem, 'prelúdio antes dos scripts do Linha'); assert.ok(ig.igual, 'sem o prelúdio, o Linha é o mesmo de Gerar Linha.html');
    // armazenamento real (sem o proxy da demonstração): um quadro about:blank da mesma origem
    const realLS = () => adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const ls = fr.contentWindow.localStorage, o = {}; for (let i = 0; i < ls.length; i++) { const k = ls.key(i); o[k] = ls.getItem(k); } fr.remove(); return o; });
    const realIDB = () => adm2.evaluate(async () => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const L = (await fr.contentWindow.indexedDB.databases()).map(d => d.name); fr.remove(); return L; });
    await adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; document.body.appendChild(fr); fr.contentWindow.localStorage.setItem('linha.dia', 'REAL'); fr.remove(); });
    const fora = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('vac.sim.') && !k.startsWith('vac.demo.')).sort()));
    const lsAntes = fora(await realLS());
    await adm2.evaluate(() => { const fr = document.createElement('iframe'); fr.id = 'simTeste'; fr.style.cssText = 'width:390px;height:844px'; fr.srcdoc = SimLinha.html(Cad.D, 'hoje'); document.body.appendChild(fr); });
    const lin = await (await adm2.locator('#simTeste').elementHandle()).contentFrame(); await lin.waitForSelector('[data-m="op"]', { timeout: 30000 });
    const dentro = await lin.evaluate(async () => { localStorage.setItem('mt.rascunho', '{"x":1}'); sessionStorage.setItem('linha.s', '1'); await new Promise((ok, no) => { const r = indexedDB.open('fotos-teste', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => { r.result.close(); ok(); }; r.onerror = no; });
      await (await caches.open('linha-teste')).put('/x', new Response('x'));
      return { le: localStorage.getItem('mt.rascunho'), linhaDia: localStorage.getItem('linha.dia'), chaves: Object.keys(localStorage), n: localStorage.length, cs: await caches.keys() }; });
    assert.equal(dentro.le, '{"x":1}'); assert.equal(dentro.linhaDia, null, 'o Linha simulado não vê a chave real linha.dia');
    assert.ok(dentro.chaves.includes('mt.rascunho') && dentro.chaves.every(k => !k.startsWith('vac.sim.')), 'dentro do quadro as chaves aparecem sem prefixo'); assert.equal(dentro.n, dentro.chaves.length);
    assert.ok(dentro.cs.includes('linha-teste') && dentro.cs.every(k => !k.startsWith('vac.sim.')), 'Cache Storage sem prefixo visível dentro do quadro');
    const lsDepois = await realLS();
    assert.equal(fora(lsDepois), lsAntes, 'nada fora de vac.sim.linha. mudou no localStorage real');
    assert.equal(lsDepois['vac.sim.linha.hoje.mt.rascunho'], '{"x":1}', 'o Linha grava com o prefixo vac.sim.linha.hoje.');
    assert.ok((await realIDB()).includes('vac.sim.linha.hoje.fotos-teste'), 'IndexedDB com o prefixo');
    await adm2.evaluate(() => document.getElementById('simTeste').remove());
    await adm2.evaluate(() => SimLinha.zerar('hoje'));
    const lsZ = await realLS();
    assert.deepEqual(Object.keys(lsZ).filter(k => k.startsWith('vac.sim.linha.hoje.')), [], 'Zerar apaga as chaves do prefixo');
    assert.deepEqual((await realIDB()).filter(n => n.startsWith('vac.sim.linha.hoje.')), [], 'Zerar apaga os bancos do prefixo');
    assert.equal(lsZ['linha.dia'], 'REAL', 'a chave real continua'); assert.equal(fora(lsZ), lsAntes, 'Zerar não mexe fora do prefixo');
    assert.deepEqual(await adm2.evaluate(async () => { const fr = document.createElement('iframe'); fr.src = 'about:blank'; fr.hidden = true; document.body.appendChild(fr); const k = (await fr.contentWindow.caches.keys()).filter(n => n.startsWith('vac.sim.linha.hoje.')); fr.remove(); return k; }), [], 'Zerar apaga o Cache Storage do prefixo');
    console.log('ok montagem: mesmo Linha de Gerar Linha.html; localStorage, sessionStorage, IndexedDB e Cache Storage com prefixo; Zerar só no prefixo');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    console.log('ok sem erro de JavaScript nem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
