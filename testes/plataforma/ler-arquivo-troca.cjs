// LEITOR-ARQUIVO (prova, 24/12/2026): o leitor comum dos testes (testes/ler-arquivo.cjs) aguenta o arquivo trocado no meio da leitura;
// a leitura crua (getFileHandle + getFile + text, como no pendente-fantasma antes) não. Três trocas forçadas, sem depender de sorte:
//   troca  o arquivo é regravado entre o getFile e o text: a crua dá NotReadableError; o leitor relê e devolve o valor novo.
//   some   o arquivo some por um instante (apagado e recriado 120 ms depois): a crua dá NotFoundError; o leitor espera e lê.
//   corte  o arquivo está cortado (JSON pela metade) e se completa 120 ms depois: a crua dá SyntaxError; o __lerArquivo relê.
// Pasta fictícia (OPFS). Sem rede.
const assert = require('assert/strict'), http = require('http'), { chromium } = require('playwright');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end('<!DOCTYPE html><title>t</title>'); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext(); await require('../ler-arquivo.cjs').instalar(ctx);
  try {
    const p = await ctx.newPage(); await p.goto('http://127.0.0.1:' + srv.address().port + '/');
    const r = await p.evaluate(async () => {
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio-ler', { create: true }), N = 'base.json', dorme = ms => new Promise(x => setTimeout(x, ms));
      const grava = async t => { const w = await (await dir.getFileHandle(N, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const crua = async fonte => JSON.parse(await (await (await fonte()).getFile()).text());   /* como o ler() antigo */
      const out = {}, tenta = async f => { try { return { v: await f() }; } catch (e) { return { erro: e.name }; } };
      /* troca entre o getFile e o text, só na 1ª vez */
      const trocaUma = v => { let vez = 0; return async () => { const h = await dir.getFileHandle(N); if (vez++) return h; return { getFile: async () => { const f = await h.getFile(); await grava(JSON.stringify({ v })); return f; } }; }; };
      await grava('{"v":1}'); out.trocaCrua = await tenta(() => crua(trocaUma(2)));
      await grava('{"v":1}'); out.trocaLeitor = await tenta(() => __lerArquivo(trocaUma(3), N));
      /* some por 120 ms */
      await grava('{"v":4}'); await dir.removeEntry(N); setTimeout(() => grava('{"v":5}'), 120); out.someCrua = await tenta(() => crua(() => dir.getFileHandle(N))); await dorme(200);
      await dir.removeEntry(N); setTimeout(() => grava('{"v":6}'), 120); out.someLeitor = await tenta(() => __lerArquivo(dir, N)); await dorme(200);
      /* cortado por 120 ms */
      await grava('{"v":'); setTimeout(() => grava('{"v":7}'), 120); out.corteCrua = await tenta(() => crua(() => dir.getFileHandle(N))); await dorme(200);
      await grava('{"v":'); setTimeout(() => grava('{"v":8}'), 120); out.corteLeitor = await tenta(() => __lerArquivo(dir, N));
      return out;
    });
    console.log(JSON.stringify(r));
    assert.equal(r.trocaCrua.erro, 'NotReadableError', 'troca: a leitura crua falha'); assert.equal(r.trocaLeitor.v && r.trocaLeitor.v.v, 3, 'troca: o leitor relê');
    assert.equal(r.someCrua.erro, 'NotFoundError', 'some: a leitura crua falha'); assert.equal(r.someLeitor.v && r.someLeitor.v.v, 6, 'some: o leitor espera');
    assert.equal(r.corteCrua.erro, 'SyntaxError', 'corte: a leitura crua falha'); assert.equal(r.corteLeitor.v && r.corteLeitor.v.v, 8, 'corte: o leitor relê');
    console.log('ok leitor comum: troca, some e corte no meio da leitura');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
