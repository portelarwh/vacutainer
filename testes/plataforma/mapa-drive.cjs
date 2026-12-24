// Linha 2.30.0 · plataforma 3.2.93 (A6 e A7: Linha 2.30.2 · plataforma 3.2.97) · MAPA-01 (Entrega 2): o celular ADM recebe o pacote `linha-mapa` (QR/arquivo), publica Gestao/mapa.json e
// todo celular com leitura baixa; a planta (Gestao/planta_baixa.svg, colocada à mão no Drive) é baixada uma vez e guardada no aparelho.
// Receptor v4 em Node (testes/receptor-sim.cjs); celular simulado (Pixel 7), planta e pontos fictícios.
//  A1. ADM aplica o mapa → fica em linha.mapa e Atualizar publica Gestao/mapa.json com mp.h no índice;  A2. outro celular baixa o mesmo mapa;
//  A3. mapa mais antigo e mapa sem pontos são recusados;  A4. mapa novo no ADM é publicado de novo e o leitor troca;
//  A5. planta: baixa uma vez, não repete com a mesma data, baixa de novo com data nova, offline devolve a guardada, sem arquivo devolve null.
// Entrega 5a da árvore: A8. arv, pol e niv passam pelo ADM, pelo Drive e pelo leitor;  A9. mapa sem arv continua aceito e sem a chave arv;
//  A10. arv, pol e niv sujos são cortados ou descartados, sem mexer no resto do ponto;
//  A11 (devolução 1 do juiz) x, sug e os 35 códigos de um ponto chegam ao leitor pelo Drive;
//  A12 (devolução 1 do juiz, P3-5) memória cheia: pelo QR, mensagem em português; pelo Drive, o mapa não fica marcado como recebido.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-MAPA/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const ok = m => console.log('ok ' + m);
const mapa = (id, em, extra) => ({ a: 'linha-mapa', v: 1, id, geradoEm: em, vb: [1000, 500], pontos: [{ id: '1', n: '1', nome: 'Tullip A', x: 20, y: 30, eqs: ['EQ01'] }, { id: '2', n: '2', nome: 'Seladora', x: 70, y: 60, eqs: ['EQ02', 'EQ03'] }], ...extra });
const svg = cor => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 500"><rect width="1000" height="500" fill="${cor}"/></svg>`;
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mapa-drive-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async (R, corpos, ini) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); corpos.push(o); j = R.post(o); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, { url: URL_RX, le: LE, grava: GRAVA });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR); return { ctx, p };
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), cA = [], cL = [];
    const lerMapa = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa') || 'null'));

    // A1
    const A = await novo(R, cA, admIni);
    const r1 = await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), mapa('m1', '2026-12-16T10:00:00Z'));
    assert.ok(/Mapa/i.test(JSON.stringify(r1)), 'aplicar devolve o resumo: ' + JSON.stringify(r1));
    const gA = await lerMapa(A.p); assert.equal(gA.id, 'm1'); assert.equal(gA.pontos.length, 2);
    await A.p.evaluate(() => VAC_GESTAO.atualizar());
    const pub = R.json('Gestao/mapa.json'); assert.ok(pub, 'Gestao/mapa.json publicado'); assert.equal(pub.a, 'linha-mapa'); assert.equal(pub.id, 'm1'); assert.equal(pub.pontos[1].eqs.length, 2);
    const idx = R.json('Gestao/indice.json'); assert.ok(idx && idx.mp && idx.mp.h, 'índice leva mp.h');
    ok('A1 ADM aplica o mapa e Atualizar publica Gestao/mapa.json com o hash no índice');

    // A2
    const L = await novo(R, cL, leitor);
    await L.p.evaluate(() => VAC_GESTAO.atualizar());
    const gL = await lerMapa(L.p); assert.ok(gL && gL.id === 'm1' && gL.pontos.length === 2, 'leitor baixou o mapa');
    const lerMp = () => cL.filter(o => o.acao === 'ler' && o.nome === 'mapa.json').length, n0 = lerMp();
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(lerMp(), n0, 'mesmo hash: não baixa de novo');
    ok('A2 outro celular baixa o mapa pelo índice e não repete com o mesmo hash');

    // A3
    const velho = await A.p.evaluate(async m => { try { await VAC_LINHA_QR.aplicar(m); return 'aceitou'; } catch (e) { return e.message; } }, mapa('m0', '2026-12-15T10:00:00Z'));
    assert.match(velho, /anterior/); assert.equal((await lerMapa(A.p)).id, 'm1', 'o mais novo continua');
    const vazio = await A.p.evaluate(async m => { try { await VAC_LINHA_QR.aplicar(m); return 'aceitou'; } catch (e) { return e.message; } }, mapa('mx', '2026-12-17T10:00:00Z', { pontos: [], vb: [0, 0] }));
    assert.match(vazio, /inválido/); assert.equal((await lerMapa(A.p)).id, 'm1');
    ok('A3 mapa mais antigo e mapa sem pontos ou sem medida são recusados; nada é trocado');

    // A4
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), mapa('m2', '2026-12-17T10:00:00Z', { pontos: [{ id: '9', n: '9', nome: 'Nova', x: 50, y: 50, eqs: [] }] }));
    await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/mapa.json').id, 'm2');
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); const g2 = await lerMapa(L.p); assert.equal(g2.id, 'm2'); assert.equal(g2.pontos.length, 1);
    ok('A4 mapa novo no ADM é publicado de novo e o leitor troca');

    // A5 · planta
    const lerPl = () => cL.filter(o => o.acao === 'ler' && /^planta_baixa\.svg$/i.test(o.nome || '')).length;
    assert.equal(await L.p.evaluate(() => VAC_LINHA_PLANTA(true)), null, 'sem arquivo no Drive: null, sem erro');
    R.post({ token: GRAVA, nome: 'planta_baixa.svg', sub: 'Gestao', conteudo: svg('#abc'), tipo: 'image/svg+xml' });
    const t1 = await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.ok(t1 && t1.includes('<svg') && t1.includes('#abc'), 'baixou a planta'); assert.equal(lerPl(), 1);
    const t2 = await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.equal(t2, t1); assert.equal(lerPl(), 1, 'mesma data: não baixa de novo');
    const t2b = await L.p.evaluate(() => VAC_LINHA_PLANTA()); assert.equal(t2b, t1); assert.equal(lerPl(), 1, 'sem forçar, dentro de 15 min nem confere');
    R.post({ token: GRAVA, nome: 'planta_baixa.svg', sub: 'Gestao', conteudo: svg('#def'), tipo: 'image/svg+xml' });
    const t3 = await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.ok(t3.includes('#def'), 'planta nova substitui'); assert.equal(lerPl(), 2);
    const antesSo = cL.length, tSo = await L.p.evaluate(() => VAC_LINHA_PLANTA(true, true)); assert.equal(tSo, t3, 'só guardada devolve a planta'); assert.equal(cL.length, antesSo, 'só guardada não fala com o Drive');
    await L.ctx.setOffline(true);
    const t4 = await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.equal(t4, t3, 'sem rede devolve a guardada');
    await L.ctx.setOffline(false);
    const so = await novo(R, [], u => { localStorage.setItem('linha.instalado', '1'); });
    assert.equal(await so.p.evaluate(() => VAC_LINHA_PLANTA(true)), null, 'aparelho sem Drive configurado: null'); await so.ctx.close();
    ok('A5 planta: baixa uma vez, não repete com a mesma data, troca com data nova, offline usa a guardada, sem arquivo ou sem Drive devolve null');

    // A6 · a planta diz por que não veio (motivo guardado em linha.mapa.est; texto em VAC_LINHA_PLANTA_ESTADO)
    const est = p => p.evaluate(() => VAC_LINHA_PLANTA_ESTADO());
    await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.equal((await est(L.p)).s, 'ok', 'com sinal e arquivo, a tentativa dá certo');
    await L.ctx.setOffline(true); await L.p.evaluate(() => VAC_LINHA_PLANTA(true));
    const eOff = await est(L.p); assert.equal(eOff.s, 'offline'); assert.match(eOff.txt, /sem internet/); await L.ctx.setOffline(false);
    await L.p.evaluate(() => VAC_LINHA_PLANTA(true)); assert.equal((await est(L.p)).s, 'ok', 'voltou o sinal: o motivo some');
    const semDrive = await novo(R, [], u => { localStorage.setItem('linha.instalado', '1'); }); await semDrive.p.evaluate(() => VAC_LINHA_PLANTA(true));
    const eCfg = await est(semDrive.p); assert.equal(eCfg.s, 'config'); assert.match(eCfg.txt, /não tem o link e o token do Drive/); await semDrive.ctx.close();
    const velhoTok = await novo(R, [], u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: 'token-antigo' })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); });
    assert.equal(await velhoTok.p.evaluate(() => VAC_LINHA_PLANTA(true)), null);
    const eTok = await est(velhoTok.p); assert.equal(eTok.s, 'token'); assert.match(eTok.txt, /o receptor não aceitou o token deste celular/); assert.match(eTok.txt, /Testar conexão/); await velhoTok.ctx.close();
    const R2 = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), v2 = await novo(R2, [], leitor);
    assert.equal(await v2.p.evaluate(() => VAC_LINHA_PLANTA(true)), null); const eSem = await est(v2.p); assert.equal(eSem.s, 'sem-arquivo'); assert.match(eSem.txt, /planta_baixa\.svg não está na pasta Gestao/);
    R2.post({ token: GRAVA, nome: 'planta_baixa.svg', sub: 'Gestao', conteudo: '<html>não é planta</html>' });
    assert.equal(await v2.p.evaluate(() => VAC_LINHA_PLANTA(true)), null); const eInv = await est(v2.p); assert.equal(eInv.s, 'invalido'); assert.match(eInv.txt, /não é um SVG válido/); await v2.ctx.close();
    ok('A6 sem internet, sem Drive configurado, token recusado, arquivo ausente e arquivo inválido: cada um tem o seu motivo; o motivo some quando dá certo');

    // A7 · Dados e envio › Configurar backup › Testar conexão confere receptor, token, planta e pontos do mapa, uma linha para cada
    const msgBk = async () => (await A.p.locator('#bkMsg').innerText()).replace(/\s+/g, ' ');
    await A.p.click('#dados'); await A.p.click('#bkCfg'); await A.p.waitForSelector('#bkTesta');
    await A.p.click('#bkTesta'); await A.p.waitForFunction(() => /Pontos do mapa/.test(document.querySelector('#bkMsg').textContent));
    let m7 = await msgBk(); assert.match(m7, /✅ Receptor v\d+ respondeu/); assert.match(m7, /✅ Token de gravação aceito/); assert.match(m7, /✅ Planta: planta_baixa\.svg encontrada/); assert.match(m7, /✅ Pontos do mapa: 1/);
    await A.p.fill('#bkT', 'token-errado'); await A.p.click('#bkTesta'); await A.p.waitForFunction(() => /NÃO aceitou/.test(document.querySelector('#bkMsg').textContent));
    m7 = await msgBk(); assert.match(m7, /✅ Receptor/); assert.match(m7, /❌ O receptor NÃO aceitou este token/); assert.doesNotMatch(m7, /Planta:/, 'token recusado: não adianta conferir a planta');
    await A.p.fill('#bkT', LE); await A.p.click('#bkTesta'); await A.p.waitForFunction(() => /Pontos do mapa/.test(document.querySelector('#bkMsg').textContent));
    m7 = await msgBk(); assert.match(m7, /token de LEITURA/); assert.match(m7, /✅ Planta/);
    ok('A7 Testar conexão: receptor, token (gravação, só leitura ou recusado), planta e pontos do mapa, uma linha para cada');

    // A8 · árvore, contorno e nível: do QR/arquivo no ADM até o leitor, pelo Drive
    const arv = [{ c: 'EQ01', n: 'Máquina fictícia' }, { c: 'EQ02', n: 'Conjunto fictício', p: 'EQ01' }];
    const comArv = (id, em) => { const m = mapa(id, em, { arv }); m.pontos[0] = { ...m.pontos[0], niv: 2, pol: '10,10 30,10 30,40' }; m.pontos[1] = { ...m.pontos[1], niv: 1 }; return m; };
    const confere = (g, id, onde) => { assert.equal(g.id, id, onde); assert.deepEqual(g.arv, arv, onde + ': arv');
      assert.deepEqual(g.pontos.map(p => p.niv), [2, 1], onde + ': niv'); assert.equal(g.pontos[0].pol, '10,10 30,10 30,40', onde + ': pol'); assert.equal('pol' in g.pontos[1], false, onde + ': sem contorno, sem pol'); };
    const publicaEbaixa = async () => { await A.p.evaluate(() => VAC_GESTAO.atualizar()); await L.p.evaluate(() => VAC_GESTAO.atualizar()); };
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), comArv('m3', '2026-12-18T10:00:00Z'));
    confere(await lerMapa(A.p), 'm3', 'ADM'); await publicaEbaixa();
    confere(R.json('Gestao/mapa.json'), 'm3', 'Drive'); confere(await lerMapa(L.p), 'm3', 'leitor');
    ok('A8 arv, pol e niv ficam no ADM, vão em Gestao/mapa.json e chegam ao leitor');

    // A9 · mapa no formato antigo (sem arv): aceito, sem a chave; o seguinte com arv substitui
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), mapa('m4', '2026-12-19T10:00:00Z')); await publicaEbaixa();
    for (const [onde, g] of [['ADM', await lerMapa(A.p)], ['Drive', R.json('Gestao/mapa.json')], ['leitor', await lerMapa(L.p)]]) { assert.equal(g.id, 'm4', onde); assert.equal('arv' in g, false, onde + ': sem a chave arv'); }
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), mapa('m4b', '2026-12-19T11:00:00Z', { arv: 'não é lista' })); assert.equal('arv' in await lerMapa(A.p), false, 'arv que não é lista fica ausente');
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), comArv('m5', '2026-12-20T10:00:00Z')); await publicaEbaixa();
    confere(await lerMapa(A.p), 'm5', 'ADM'); confere(await lerMapa(L.p), 'm5', 'leitor');
    ok('A9 mapa sem arv continua aceito e sem a chave; o mapa mais novo com arv substitui no ADM e no leitor');

    // A10 · arquivo editado à mão
    const longo = 'x'.repeat(500), sujo = mapa('m6', '2026-12-21T10:00:00Z'), base2 = sujo.pontos;
    sujo.arv = [null, 'texto', { n: 'sem código' }, { c: '', n: 'vazio' }, { c: 'C'.repeat(60), n: longo, p: 'P'.repeat(60) }, { c: 'EQ09', n: 'é o próprio pai', p: 'EQ09' }, { c: 7, p: 8 },
      ...Array.from({ length: 2500 }, (_, i) => ({ c: 'F' + i, n: 'Fictício ' + i }))];
    const tri = '1,1 2,1 2,2', pols = ['10,10 20,20', '10,10 NaN,20 30,30', '10,10 20, 30,30', Array(201).fill('5,5').join(' '), 12345, '-5,10 120,10 50,200', Array(200).fill('5,5').join(' '), tri];
    const nivs = [0, 'x', 10, 2.5, undefined, 9, '3', 1];
    sujo.pontos = pols.map((pol, i) => ({ ...base2[i % 2], id: 'p' + i, pol, niv: nivs[i] }));
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), sujo);
    const g6 = await lerMapa(A.p);
    assert.equal(g6.arv.length, 2000, 'arv cortada em 2000');
    assert.deepEqual(g6.arv[0], { c: 'C'.repeat(40), n: 'x'.repeat(80), p: 'P'.repeat(40) }, 'textos cortados');
    assert.deepEqual(g6.arv[1], { c: 'EQ09', n: 'é o próprio pai' }, 'p igual a c sai');
    assert.deepEqual(g6.arv[2], { c: '7', n: '', p: '8' }, 'código sempre texto');
    assert.deepEqual(g6.pontos.map(p => p.niv), [1, 1, 1, 1, 1, 9, 3, 1]);
    assert.deepEqual(g6.pontos.map(p => p.pol), [undefined, undefined, undefined, undefined, undefined, '0,10 100,10 50,100', Array(200).fill('5,5').join(' '), tri]);
    assert.deepEqual(g6.pontos.map(({ id, niv, pol, ...p }) => p), pols.map((_, i) => { const { id, ...p } = gA.pontos[i % 2]; delete p.niv; return p; }), 'o resto do ponto é o de A1');
    ok('A10 arv, pol e niv sujos são cortados ou descartados; os pontos continuam iguais');

    // A11 · devolução 1 do juiz (P2, P3-1, P3-2): x, sug e os 35 códigos de um ponto passam pelo ADM, pelo Drive e pelo leitor
    const Q = Array.from({ length: 35 }, (_, i) => 'Q' + String(i + 1).padStart(2, '0'));
    const m11 = mapa('m11', '2026-12-22T10:00:00Z', { arv: [{ c: 'Q01', n: 'Fictício Q01' }, { c: 'ZK2', n: 'Órfão fictício', x: 1 }, { c: 'ZJ2', n: 'Neto fictício', p: 'Q01', x: 2 }] });
    m11.pontos[0] = { ...m11.pontos[0], eqs: Q }; m11.pontos[1] = { ...m11.pontos[1], sug: 1 };
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), m11); await publicaEbaixa();
    for (const [onde, g] of [['ADM', await lerMapa(A.p)], ['Drive', R.json('Gestao/mapa.json')], ['leitor', await lerMapa(L.p)]]) {
      assert.equal(g.id, 'm11', onde); assert.deepEqual(g.pontos[0].eqs, Q, onde + ': os 35 códigos do ponto'); assert.equal(g.pontos[1].sug, 1, onde + ': sug');
      assert.equal('sug' in g.pontos[0], false, onde + ': sem sug no ponto gravado'); assert.deepEqual(g.arv.map(e => e.x), [undefined, 1, 2], onde + ': x'); }
    ok('A11 x, sug e os 35 códigos de um ponto chegam ao leitor pelo Drive');

    // A12 · devolução 1 do juiz, P3-5: memória cheia ao guardar o mapa. Pelo QR/arquivo, a mensagem é em português e nada é trocado; pelo Drive, o mapa
    //       não fica marcado como recebido (o hash do índice não é guardado) e a próxima atualização com espaço baixa de novo
    const cheio = p => p.evaluate(() => { const o = Storage.prototype.setItem; window.__setOrig = o;
      Storage.prototype.setItem = function (k, v) { if (k === 'linha.mapa') throw new DOMException("Failed to execute 'setItem' on 'Storage': Setting the value of 'linha.mapa' exceeded the quota.", 'QuotaExceededError'); return o.call(this, k, v); }; });
    const livre = p => p.evaluate(() => { Storage.prototype.setItem = window.__setOrig; });
    await cheio(A.p);
    const msgQ = await A.p.evaluate(async m => { try { await VAC_LINHA_QR.aplicar(m); return 'aceitou'; } catch (e) { return e.message; } }, mapa('m12', '2026-12-23T10:00:00Z'));
    assert.match(msgQ, /memória cheia/, 'mensagem em português: ' + msgQ); assert.doesNotMatch(msgQ, /quota|setItem|Storage/i, 'sem o texto do navegador');
    await livre(A.p); assert.equal((await lerMapa(A.p)).id, 'm11', 'QR: nada foi trocado');
    await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), mapa('m12', '2026-12-23T10:00:00Z')); await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/mapa.json').id, 'm12');
    const mph = () => L.p.evaluate(() => localStorage.getItem('linha.gestao.mph')), h0 = await mph();
    await cheio(L.p); await L.p.evaluate(() => VAC_GESTAO.atualizar()); await livre(L.p);
    assert.equal((await lerMapa(L.p)).id, 'm11', 'Drive: o mapa não coube'); assert.equal(await mph(), h0, 'Drive: o mapa não fica marcado como recebido');
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal((await lerMapa(L.p)).id, 'm12', 'Drive: com espaço, a próxima atualização baixa'); assert.notEqual(await mph(), h0);
    ok('A12 memória cheia: pelo QR, mensagem em português e nada trocado; pelo Drive, o mapa não fica marcado e é baixado na próxima vez');

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('sem erro de JavaScript e sem pedido além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
