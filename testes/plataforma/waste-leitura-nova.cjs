// Waste: só a leitura mais nova vale (WASTE-LEITURA). Duas leituras da mesma base em voo (ex.: a do botão e a da sincronização): a mais antiga,
// se terminar por último, não pode trocar o dado novo pelo velho nem apagar com o seu erro. Ordens da Produção (loadOrdens), Produção (loadOEE)
// e Gel (loadGel). A primeira leitura é atrasada de propósito; a segunda lê o arquivo novo. Dados fictícios; pasta fictícia no próprio quadro.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [], externos = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Waste');
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length && typeof loadOrdens === 'function');

    // pasta fictícia: cada arquivo tem um conteúdo e uma data; a próxima leitura de um arquivo pode ser segurada até o teste soltar
    await f.evaluate(() => {
      const arq = {}, segura = {}; let t = 1;
      window.__pasta = { arq, segura, grava: (n, txt) => { arq[n] = { txt, mod: ++t }; } };
      window.__dirTeste = { getFileHandle: async n => {
        const a = arq[n]; if (!a) { const e = new Error('não existe'); e.name = 'NotFoundError'; throw e; }
        const fixo = { txt: a.txt, mod: a.mod }, s = segura[n]; delete segura[n];
        return { getFile: async () => { if (s) await s; if (fixo.txt === null) { const e = new Error('leitura falhou'); throw e; }
          return { lastModified: fixo.mod, size: fixo.txt.length, text: async () => fixo.txt }; } }; } };
      window.__S0 = { mode: ST.mode, dir: ST.dir };
    });
    // roda: grava a versão velha, começa a leitura 1 (segurada), grava a nova, leitura 2 termina, solta a 1
    const corrida = (fn, nome, velho, novo, ler) => f.evaluate(async ({ fn, nome, velho, novo, ler }) => {
      const P = window.__pasta; ST.dir = window.__dirTeste;
      P.grava(nome, velho); let solta; P.segura[nome] = new Promise(r => { solta = r; });
      const l1 = window[fn](true);
      await new Promise(r => setTimeout(r, 30));
      P.grava(nome, novo); await window[fn](true); const depois2 = new Function('return ' + ler)();
      solta(); await l1; const fim = new Function('return ' + ler)();
      ST.dir = window.__S0.dir; return { depois2, fim };
    }, { fn, nome, velho, novo, ler });
    const ordens = tipo => JSON.stringify({ exports: { exportsVersion: 1, porOrdem: [{ ordem: '930000001', competencia: '2026-09', coois: { tipo } }] } });
    const oee = n => JSON.stringify({ exports: { exportsVersion: 1, ordens: [{ ordem: '9300000' + n }] }, monthPlans: [] });
    const gel = n => JSON.stringify({ exports: { exportsVersion: 1, ordens: [{ ordem: '9300000' + n, consumoKg: n }] } });

    await caso('Ordens: a leitura antiga que termina por último não volta o tipo da ordem (ZPRW × ZNOV)', async () => {
      const r = await corrida('loadOrdens', 'ordens-base.json', ordens('ZPRW'), ordens('ZNOV'), "(ordX('930000001')||{}).tipo");
      assert.equal(r.depois2, 'ZNOV'); assert.equal(r.fim, 'ZNOV', 'depois de a leitura antiga terminar, ficou ' + r.fim);
    });
    await caso('Produção: a leitura antiga que termina por último não volta o exports velho', async () => {
      const r = await corrida('loadOEE', 'oee-vacutainer-base.json', oee(1), oee(2), "OEE.src&&OEE.src.exports.ordens[0].ordem");
      assert.equal(r.depois2, '93000002'); assert.equal(r.fim, '93000002', 'ficou ' + r.fim);
    });
    await caso('Gel: a leitura antiga que termina por último não volta o exports velho', async () => {
      const r = await corrida('loadGel', await f.evaluate(() => GEL.fn), gel(1), gel(2), "GEL.src&&GEL.src.exports.ordens[0].ordem");
      assert.equal(r.depois2, '93000002'); assert.equal(r.fim, '93000002', 'ficou ' + r.fim);
    });
    await caso('Ordens: o erro da leitura antiga não apaga o índice novo', async () => {
      const r = await f.evaluate(async ({ novo }) => {
        const P = window.__pasta; ST.dir = window.__dirTeste;
        P.grava('ordens-base.json', null); let solta; P.segura['ordens-base.json'] = new Promise(r => { solta = r; });
        const l1 = loadOrdens(true); await new Promise(r => setTimeout(r, 30));
        P.grava('ordens-base.json', novo); await loadOrdens(true); solta(); await l1;
        ST.dir = window.__S0.dir; return { tipo: (ordX('930000001') || {}).tipo, err: ORDX.err };
      }, { novo: ordens('ZNOV') });
      assert.equal(r.tipo, 'ZNOV', 'o índice foi apagado: ' + JSON.stringify(r)); assert.equal(r.err, '');
    });
    // EXPORT-LEITURA-FIRME (23/12/2026): a falha da leitura nova mantém o que estava valendo, com o aviso "mostrando a leitura anterior"; a leitura antiga
    // que termina depois continua sem voltar (antes deste contrato, a tela ficava sem dado)
    await caso('a leitura nova que falha depois de uma antiga que deu certo: mostra o erro, não volta o dado velho em silêncio', async () => {
      const r = await f.evaluate(async ({ velho }) => {
        const P = window.__pasta; ST.dir = window.__dirTeste; const valia = (ordX('930000001') || {}).tipo;
        P.grava('ordens-base.json', velho); let solta; P.segura['ordens-base.json'] = new Promise(r => { solta = r; });
        const l1 = loadOrdens(true); await new Promise(r => setTimeout(r, 30));
        P.grava('ordens-base.json', null); await loadOrdens(true); solta(); await l1;
        ST.dir = window.__S0.dir; return { valia, idx: !!ORDX.idx, tipo: (ordX('930000001') || {}).tipo, err: ORDX.err };
      }, { velho: ordens('ZPRW') });
      assert.match(r.err, /leitura falhou/, 'o erro da leitura mais nova aparece: ' + JSON.stringify(r));
      assert.notEqual(r.tipo, 'ZPRW', 'a leitura antiga voltou o dado velho: ' + JSON.stringify(r));
      if (r.idx) { assert.equal(r.tipo, r.valia, 'fica o que estava valendo: ' + JSON.stringify(r)); assert.match(r.err, /mostrando a leitura anterior/, 'dado anterior sem o aviso: ' + JSON.stringify(r)); }
    });
    await caso('troca de pasta: a leitura em andamento da pasta anterior não grava na pasta nova', async () => {
      const r = await f.evaluate(async ({ a, b }) => {
        const P = window.__pasta; ST.dir = window.__dirTeste; P.grava('ordens-base.json', b); await loadOrdens(true);   // o que está valendo
        const antes = (ordX('930000001') || {}).tipo;
        P.grava('ordens-base.json', a); let solta; P.segura['ordens-base.json'] = new Promise(r => { solta = r; });
        const l1 = loadOrdens(true); await new Promise(r => setTimeout(r, 30));
        ST.dir = { getFileHandle: window.__dirTeste.getFileHandle };   // outra pasta conectada, ainda sem leitura dela
        solta(); await l1; const depois = (ordX('930000001') || {}).tipo;
        ST.dir = window.__S0.dir; return { antes, depois };
      }, { a: ordens('ZPASTA_A'), b: ordens('ZNOV') });
      assert.equal(r.depois, r.antes, 'a pasta anterior gravou o dado dela: ' + JSON.stringify(r));
    });
    await caso('uma leitura só continua valendo (sem corrida)', async () => {
      const r = await f.evaluate(async ({ n }) => { ST.dir = window.__dirTeste; window.__pasta.grava('ordens-base.json', n); await loadOrdens(true); ST.dir = window.__S0.dir; return (ordX('930000001') || {}).tipo; }, { n: ordens('ZTST') });
      assert.equal(r, 'ZTST');
    });
    await f.evaluate(() => { Object.assign(ST, window.__S0); });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-leitura-nova');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
