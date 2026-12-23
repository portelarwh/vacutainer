// Entrega 5b · Task 2: a proposta de cadastro do celular ADM (proposta.json + fotos) entra pela caixa 07 (Importações).
// Demonstração, dados fictícios; as fotos são desenhadas em canvas no próprio teste. Prova: as fotos ficam no IndexedDB (nunca no
// localStorage nem em base), "Abrir pasta" separa por proposta, a mesma linha completa o que faltava, recusas, cota cheia, simulador e Descartar.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-caixa-'));
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await adm.waitForSelector('#impCel', { timeout: 30000 });
    await adm.evaluate(() => { localStorage.removeItem(vacCelCaixa.chave()); vacCelCaixa.sim.limpar(); });

    const jpg = Buffer.from(await adm.evaluate(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.fillRect(20, 20, 90, 60); return c.toDataURL('image/jpeg', 0.7).split(',')[1]; }), 'base64');
    const png = Buffer.from(await adm.evaluate(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    const foto = (nome, eq, bytes = jpg.length) => ({ nome, eq, w: 320, h: 240, bytes, marcas: [], em: '2026-12-02T09:00:00.000Z' });
    const nomes = (dia = '20261202') => [`EQ01_Esteira_${dia}_01.jpg`, `EQ01_Esteira_${dia}_02.jpg`, `N1_Bomba_${dia}_01.jpg`];
    const prop = (id, fotos) => ({ a: 'linha-cadastro-proposta', v: 1, id, baseMapa: 'mapa-1', geradoEm: '2026-12-02T09:30:00.000Z', porId: 'ADM',
      mudancas: { posicoes: [{ eq: 'N1', para: { x: 10, y: 20 } }], novos: [{ prov: 'N1', nome: 'Bomba', pai: 'EQ01', em: '2026-12-02T09:00:00.000Z' }], fotos: fotos.map(n => foto(n, n.split('_')[0])) } });
    const arqJson = (p, n = 'proposta.json') => ({ name: n, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(p)) });
    const arqJpg = (n, buffer = jpg) => ({ name: n, mimeType: 'image/jpeg', buffer });
    const zerar = () => adm.evaluate(async () => { for (const i of vacCelCaixa.lista()) await vacCelCaixa.remover(i.k); ImpCel.msg = ''; App.render(); });
    const abrir = async arqs => { await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.setInputFiles('#icArq', arqs); await adm.waitForFunction(() => document.getElementById('icRes').innerText.trim()); return adm.locator('#icRes').innerText(); };
    const item = id => adm.evaluate(id => { const i = vacCelCaixa.lista('cd').find(i => i.p.id === id); return i && { k: i.k, st: i.st, arq: i.arq, faltam: i.faltam, oque: vacCelCaixa.resumo(i).oque }; }, id);
    const guardadas = id => adm.evaluate(async id => (await vacCelArq.nomes(id)).sort(), id);

    // C1) proposta e 3 fotos de uma vez
    const A = '20261202-ADM-1-ab12', base = await adm.evaluate(() => JSON.stringify(Store.data));
    await abrir([arqJson(prop(A, nomes())), ...nomes().map(n => arqJpg(n))]);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 1);
    assert.match(await adm.locator('#icTab').innerText(), /Cadastro · proposta[\s\S]*1 novos · 1 posições · 3 fotos \(faltam 0\)[\s\S]*Pendente/i);
    let I = await item(A);
    assert.equal(I.k, 'linha-cadastro-proposta:' + A); assert.deepEqual(I.faltam, []); assert.deepEqual(I.arq, Object.fromEntries(nomes().map(n => [n, jpg.length])));
    assert.deepEqual(await guardadas(A), nomes().sort());
    const lido = await adm.evaluate(async ([id, n]) => { const b = await vacCelArq.ler(id, n); return [...new Uint8Array(await b.arrayBuffer())]; }, [A, nomes()[0]]);
    assert.ok(Buffer.from(lido).equals(jpg), 'a foto guardada é a mesma');
    const ls = await adm.evaluate(() => localStorage.getItem(vacCelCaixa.chave()));
    assert.doesNotMatch(ls, /base64|blob|\/9j\//, 'nada de foto no localStorage');
    assert.equal(await adm.evaluate(() => JSON.stringify(Store.data)), base, 'a leitura não grava a base');
    assert.ok((await adm.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).some(n => n.endsWith('vacCelArq.demo')), 'a demonstração usa outro banco de fotos');
    ok('C1 um item de cadastro pendente com 3 fotos (faltam 0); fotos só no IndexedDB');

    // C7) Descartar tira o item e os arquivos
    await adm.click(`#icTab [data-icrem="linha-cadastro-proposta:${A}"]`);
    await adm.waitForSelector('#icVazia'); await adm.waitForFunction(async id => !(await vacCelArq.nomes(id)).length, A);
    ok('C7 Descartar tira o item e as fotos');

    // C2) Abrir pasta com duas subpastas: cada foto vai para a proposta da sua pasta, mesmo com nomes iguais
    const B = '20261202-ADM-2-cd34', C2 = '20261202-ADM-3-ef56', raiz = path.join(tmp, 'Cadastro');
    for (const id of [B, C2]) { fs.mkdirSync(path.join(raiz, id), { recursive: true }); fs.writeFileSync(path.join(raiz, id, 'proposta.json'), JSON.stringify(prop(id, nomes()))); }
    for (const n of nomes()) fs.writeFileSync(path.join(raiz, B, n), jpg);
    fs.writeFileSync(path.join(raiz, C2, nomes()[0]), jpg); fs.writeFileSync(path.join(raiz, 'desktop.ini'), 'x');
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.setInputFiles('#icPasta', raiz); await adm.waitForSelector('#icOk');
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2);
    assert.equal(await adm.locator('#icBad').count(), 0, 'arquivo estranho na pasta não vira erro');
    assert.deepEqual(await guardadas(B), nomes().sort()); assert.deepEqual(await guardadas(C2), [nomes()[0]]);
    assert.deepEqual((await item(C2)).faltam, nomes().slice(1));
    ok('C2 "Abrir pasta": duas propostas, cada uma com as suas fotos');
    // pasta cujo proposta.json foi recusado: as fotos dela não caem em outra proposta que lista o mesmo nome
    const ruim = path.join(tmp, 'Ruim'), pastaRuim = path.join(ruim, '20261202-ADM-9-zz99'); fs.mkdirSync(pastaRuim, { recursive: true });
    fs.writeFileSync(path.join(pastaRuim, 'proposta.json'), '{quebrado'); fs.writeFileSync(path.join(pastaRuim, nomes()[1]), jpg);
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.setInputFiles('#icPasta', ruim); await adm.waitForSelector('#icBad');
    assert.match(await adm.locator('#icBad').innerText(), /foto fora da proposta/);
    assert.deepEqual(await guardadas(C2), [nomes()[0]]);
    ok('C2b proposta recusada: as fotos da pasta dela não entram em outra');
    await zerar();

    // C3) proposta antes, fotos depois: a mesma linha completa; a proposta de novo não duplica
    const D = '20261202-ADM-4-gh78';
    await abrir([arqJson(prop(D, nomes()))]);
    assert.match(await adm.locator('#icTab').innerText(), /3 fotos \(faltam 3\)/);
    await abrir(nomes().slice(0, 2).map(n => arqJpg(n)));
    assert.match(await adm.locator('#icTab').innerText(), /3 fotos \(faltam 1\)/);
    await abrir([arqJpg(nomes()[2])]);
    assert.match(await adm.locator('#icTab').innerText(), /3 fotos \(faltam 0\)/);
    assert.match(await abrir([arqJson(prop(D, nomes()))]), /já estava/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 1); assert.deepEqual((await item(D)).faltam, []);
    ok('C3 fotos depois completam a mesma linha; a mesma proposta "já estava na caixa"');
    await zerar();

    // C4) recusas
    const E = '20261202-ADM-5-ij90', n3 = nomes(), grande = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(9 * 1024 * 1024)]);
    const t4 = await abrir([arqJson(prop(E, n3)), arqJpg('EQ09_Outra_20261202_01.jpg'), arqJpg(n3[0], png), arqJpg(n3[1], grande), arqJpg(n3[2])]);
    assert.match(t4, /foto fora da proposta: EQ09_Outra_20261202_01\.jpg/);
    assert.match(t4, new RegExp(n3[0].replace('.', '\\.') + ': não é uma foto JPEG'));
    assert.match(t4, new RegExp(n3[1].replace('.', '\\.') + ': foto com mais de 8 MB'));
    assert.deepEqual(await guardadas(E), [n3[2]]); assert.deepEqual((await item(E)).faltam, n3.slice(0, 2));
    assert.match(await abrir([arqJson({ a: 'outra-coisa', id: 'x' })]), /não é do app Linha/);
    assert.match(await abrir([arqJson({ ...prop(E, n3), porId: 'OUTRO' })]), /não é de quem enviou/);
    ok('C4 foto fora da proposta, PNG disfarçado, 9 MB e JSON de outro tipo recusados');
    await zerar();

    // C5) cota do IndexedDB esgotada na 2ª foto
    const F = '20261202-ADM-6-kl12';
    await adm.evaluate(() => { const P = IDBObjectStore.prototype; window.__put = P.put; let n = 0; P.put = function (...a) { if (++n === 2) throw new DOMException('cheio', 'QuotaExceededError'); return window.__put.apply(this, a); }; });
    const t5 = await abrir([arqJson(prop(F, nomes())), ...nomes().map(n => arqJpg(n))]);
    await adm.evaluate(() => { IDBObjectStore.prototype.put = window.__put; });
    assert.match(t5, /Memória do navegador cheia/);
    I = await item(F); assert.deepEqual(I.faltam, [nomes()[1]]); assert.ok(!(nomes()[1] in I.arq));
    assert.deepEqual(await guardadas(F), [nomes()[0], nomes()[2]].sort());
    assert.match(I.oque, /faltam 1/);
    ok('C5 cota cheia: mensagem clara e "faltam" correto');
    await zerar();

    // C6) simulador: caixa fictícia, sem botão de aprovar; a real continua vazia
    const G = '20261202-ADM-7-mn34';
    assert.equal(await adm.evaluate(P => SimLinha.receber(P), prop(G, nomes())), true);
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.waitForSelector('#icSim');
    assert.match(await adm.locator('#icSim').innerText(), /Simulador · fictício[\s\S]*Cadastro · proposta[\s\S]*3 fotos \(faltam 3\)/);
    assert.equal(await adm.locator('#icSimTab button, #icSimTab a').count(), 0);
    assert.deepEqual(await adm.evaluate(() => [vacCelCaixa.lista().length, vacCelCaixa.sim.lista()[0].tipo]), [0, 'cd']);
    assert.match(await adm.evaluate(P => { try { vacCelCaixa.sim.receber(P); return ''; } catch (e) { return e.message; } }, { ...prop(G, []), porId: 'OUTRO' }), /não é de quem enviou/);
    assert.equal(await adm.locator('#icVazia').count(), 1);
    ok('C6 simulador: caixa fictícia sem botão; caixa real vazia; valida igual');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
