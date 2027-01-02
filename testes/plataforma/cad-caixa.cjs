// Entrega 5b · Task 2: a proposta de cadastro do celular ADM (proposta.json + fotos) entra pela caixa 07 (Importações).
// Demonstração, dados fictícios; as fotos são desenhadas em canvas no próprio teste. Prova: as fotos ficam no IndexedDB (nunca no
// localStorage nem em base), "Abrir pasta" separa por proposta, a mesma linha completa o que faltava, recusas, cota cheia, simulador e Descartar.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), assert = require('assert/strict');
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
    page.on('pageerror', e => erros.push(e.message)); let aceitar = true; const dialogos = []; page.on('dialog', d => { dialogos.push(d.message()); return aceitar ? d.accept() : d.dismiss(); });
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await adm.waitForSelector('#impCel', { timeout: 30000 });
    await adm.evaluate(() => { localStorage.removeItem(vacCelCaixa.chave()); vacCelCaixa.sim.limpar(); });

    const jpg = Buffer.from(await adm.evaluate(() => { const c = document.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d'); g.fillStyle = '#2f6fe0'; g.fillRect(0, 0, 320, 240); g.fillStyle = '#fff'; g.fillRect(20, 20, 90, 60); return c.toDataURL('image/jpeg', 0.7).split(',')[1]; }), 'base64');
    const png = Buffer.from(await adm.evaluate(() => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    const sha = b => crypto.createHash('sha256').update(b).digest('hex');
    const foto = (nome, eq) => ({ nome, eq, w: 320, h: 240, bytes: jpg.length, sha256: sha(jpg), marcas: [], em: '2026-12-02T09:00:00.000Z' });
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
    const ls = await adm.evaluate(() => JSON.stringify([vacCelCaixa.ler(), ...Object.keys(localStorage).filter(k => /celCaixa/.test(k)).map(k => localStorage.getItem(k))])); assert.ok(ls.includes(A));
    assert.doesNotMatch(ls, /base64|blob|\/9j\//, 'nada de foto na caixa nem no localStorage');
    assert.equal(await adm.evaluate(() => JSON.stringify(Store.data)), base, 'a leitura não grava a base');
    assert.ok((await adm.evaluate(async () => (await indexedDB.databases()).map(d => d.name))).some(n => n.endsWith('vacCelArq.demo')), 'a demonstração usa outro banco de fotos');
    ok('C1 um item de cadastro pendente com 3 fotos (faltam 0); fotos só no IndexedDB');

    // C7) Descartar pede confirmação; recusada, nada sai; aceita, o item e os arquivos saem
    aceitar = false; await adm.click(`#icTab [data-icrem="linha-cadastro-proposta:${A}"]`); aceitar = true;
    assert.match(dialogos.at(-1) || '', /fotos[\s\S]*apagadas/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 1); assert.deepEqual(await guardadas(A), nomes().sort());
    await adm.click(`#icTab [data-icrem="linha-cadastro-proposta:${A}"]`);
    await adm.waitForSelector('#icVazia'); await adm.waitForFunction(async id => !(await vacCelArq.nomes(id)).length, A);
    ok('C7 Descartar pede confirmação e tira o item e as fotos');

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
    // C2c (Task 7, rodada 1): o receptor v8 renomeia a foto cortada (<foto>.cortada-<AAAAMMDDhhmmss>) e a proposta cortada (proposta.cortado-…json);
    // "Abrir pasta" e "Abrir arquivos" ignoram os dois; o nome da foto vale em NFC e em NFD (Drive para computador no macOS grava em NFD)
    { await zerar(); const D = '20261202-ADM-5-jk90', acento = 'MÁQ1_Maquina_20261202_01.jpg', nfd = acento.normalize('NFD'), pD = path.join(tmp, 'Cortada', D);
      const P = prop(D, [nomes()[0], acento]); fs.mkdirSync(pD, { recursive: true }); fs.writeFileSync(path.join(pD, 'proposta.json'), JSON.stringify(P));
      const cortadas = [[nomes()[0] + '.cortada-20261202093000', jpg.subarray(0, 100)], ['proposta.cortado-20261202093000.json', Buffer.from('{"a":"linha-cad')]];
      fs.writeFileSync(path.join(pD, nomes()[0]), jpg); for (const [n, b] of cortadas) fs.writeFileSync(path.join(pD, n), b);
      await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.setInputFiles('#icPasta', path.join(tmp, 'Cortada')); await adm.waitForSelector('#icOk');
      assert.equal(await adm.locator('#icBad').count(), 0, 'Abrir pasta: cortadas ignoradas, sem "foto fora da proposta": ' + await adm.evaluate(() => ImpCel.msg));
      assert.deepEqual(await guardadas(D), [nomes()[0]]); assert.deepEqual((await item(D)).faltam, [acento]);   /* em disco só nomes ASCII: o Chromium sem locale UTF-8 não lê arquivo de nome acentuado */
      /* Abrir arquivos, com a foto de acento em NFD (o arquivo vem do Drive no macOS) */
      await zerar(); const t = await abrir([arqJson(P), arqJpg(nomes()[0]), arqJpg(nfd), ...cortadas.map(([n, b]) => ({ name: n, mimeType: 'application/octet-stream', buffer: b }))]);
      assert.equal(await adm.locator('#icBad').count(), 0, 'Abrir arquivos: cortadas ignoradas e NFD = NFC: ' + t);
      assert.deepEqual(await guardadas(D), [nomes()[0], acento].sort(), 'a foto de nome NFD guardada pelo nome NFC da proposta'); assert.deepEqual((await item(D)).faltam, []);
      ok('C2c foto e proposta cortadas pelo receptor v8 ficam de fora em "Abrir pasta" e "Abrir arquivos"; o nome da foto em NFD vale como o NFC da proposta'); }
    await zerar();

    // C3) proposta antes, fotos depois: a mesma linha completa; a proposta de novo não duplica
    const D = '20261202-ADM-4-gh78';
    await abrir([arqJson(prop(D, nomes()))]);
    assert.match(await adm.locator('#icTab').innerText(), /3 fotos \(faltam 3\)/);
    assert.match(await adm.locator('#icOk').innerText(), /1 proposta\(s\) de cadastro/);
    assert.doesNotMatch(await adm.locator('#icOk').innerText(), /Agora grave/, 'só o proposta.json: nada a gravar na Produção');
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

    // C4b) dois ADMs, mesmo nome de arquivo, conteúdo diferente: foto solta nunca troca a que já está guardada
    const H = '20261202-ADM-8-op56', outra = Buffer.from(jpg); outra[outra.length - 3] ^= 0xFF;
    const maior = Buffer.concat([jpg, Buffer.from([0, 0, 0])]), n0 = nomes()[0];
    const conteudo = async (id, n) => Buffer.from(await adm.evaluate(async ([id, n]) => { const b = await vacCelArq.ler(id, n); return b ? [...new Uint8Array(await b.arrayBuffer())] : []; }, [id, n]));
    await abrir([arqJson(prop(H, nomes())), arqJpg(n0)]);
    assert.match(await abrir([arqJpg(n0, maior)]), /foto diferente da proposta[\s\S]*tamanho/);
    assert.match(await abrir([arqJpg(n0, outra)]), /foto diferente da proposta[\s\S]*conteúdo/);
    // mesmo nome, mesmo tamanho, nada guardado ainda: o SHA-256 da proposta recusa
    assert.match(await abrir([arqJpg(nomes()[1], outra)]), /foto diferente da proposta[\s\S]*conteúdo/);
    assert.deepEqual(await guardadas(H), [n0]);
    // e a gravação em si nunca troca uma foto guardada
    assert.match(await adm.evaluate(async ([id, n, b]) => { try { await vacCelArq.por(id, n, new Blob([new Uint8Array(b)])); return ''; } catch (e) { return e.message; } }, [H, n0, [...outra]]), /já há outra foto guardada com esse nome/);
    assert.ok((await conteudo(H, n0)).equals(jpg), 'a foto guardada não mudou');
    assert.match(await abrir([arqJpg(nomes()[1], maior)]), /foto diferente da proposta/);
    assert.deepEqual((await item(H)).faltam, nomes().slice(1));
    assert.doesNotMatch(await abrir([arqJpg(n0)]), /Não entraram|outra foto/, 'a mesma foto de novo não muda nada');
    ok('C4b foto de mesmo nome e outro conteúdo é recusada; a igual entra sem efeito');
    await zerar();

    // C3b) a mesma proposta depois de aprovada: igual não muda nada; com outro conteúdo é recusada
    const J = '20261202-ADM-10-qr78';
    await abrir([arqJson(prop(J, nomes())), ...nomes().map(n => arqJpg(n))]);
    for (const st of ['gravado', 'erro']) {
      await adm.evaluate(([k, st]) => vacCelCaixa.marcar(k, st, { ref: 'R1' }), ['linha-cadastro-proposta:' + J, st]);
      const antesJ = await adm.evaluate(() => localStorage.getItem(vacCelCaixa.chave()));
      assert.match(await abrir([arqJson(prop(J, nomes()))]), /já estava/);
      assert.match(await abrir([arqJson({ ...prop(J, nomes()), baseMapa: 'mapa-2' })]), /já está na caixa com outro conteúdo/);
      assert.equal(await adm.evaluate(() => localStorage.getItem(vacCelCaixa.chave())), antesJ, 'o item ' + st + ' não mudou');
    }
    // a Linha 360° grava a aprovação noutra aba enquanto o passo 1 anota um aviso: o aviso entra e a situação gravada fica
    assert.deepEqual(await adm.evaluate(async ([k, id]) => { const C = vacCelCaixa; await C.marcar(k, 'pendente'); await C.tx(C.mem(), 'readwrite', (S, pede) => pede([S.i.get(k)], x => { S.i.put({ ...x, i: { ...x.i, st: 'gravado', ref: 'Linha 360°' } }); })); CadPasso1.ocupado({ codigo: 'EQ99', item: { propostaCel: { id } } }); await C.mem().fila; const i = C.item(k); return [i.st, i.ref, /EQ99/.test(i.aviso)]; }, ['linha-cadastro-proposta:' + J, J]), ['gravado', 'Linha 360°', true]);
    // na pasta: proposta recusada não entrega as fotos dela, mesmo com o nome da pasta igual ao id
    const muda = path.join(tmp, 'Muda'); fs.mkdirSync(path.join(muda, J), { recursive: true });
    fs.writeFileSync(path.join(muda, J, 'proposta.json'), JSON.stringify({ ...prop(J, nomes()), baseMapa: 'mapa-2' })); fs.writeFileSync(path.join(muda, J, n0), jpg);
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.setInputFiles('#icPasta', muda); await adm.waitForSelector('#icBad');
    assert.match(await adm.locator('#icBad').innerText(), /foto fora da proposta/);
    ok('C3b reimportar não volta item aprovado a pendente; id com outro conteúdo é recusado');
    await zerar();

    // C8) "Arquivar e limpar" só apaga as fotos dos itens que de fato saem
    const K = '20261202-ADM-11-st90', L = '20261202-ADM-12-uv12';
    for (const id of [K, L]) { await abrir([arqJson(prop(id, nomes())), ...nomes().map(n => arqJpg(n))]); await adm.evaluate(k => vacCelCaixa.marcar(k, 'gravado', { em: '2026-10-01T10:00:00.000Z', arquivado: { em: '2026-10-01T11:00:00.000Z', porId: '9099' } }), 'linha-cadastro-proposta:' + id); }
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); });
    const [dl] = await Promise.all([page.waitForEvent('download'), adm.click('#icLimpar')]), copia = fs.readFileSync(await dl.path());
    await adm.evaluate(k => vacCelCaixa.marcar(k, 'gravado', { ref: 'mudou depois da cópia' }), 'linha-cadastro-proposta:' + L);
    await adm.setInputFiles('#icConfere', { name: 'arquivo-caixa.json', mimeType: 'application/json', buffer: copia });
    await adm.waitForFunction(() => document.querySelectorAll('#icTab tr[data-k]').length === 1);
    await adm.waitForFunction(async id => !(await vacCelArq.nomes(id)).length, K);
    assert.deepEqual(await guardadas(L), nomes().sort(), 'o item que ficou continua com as fotos');
    ok('C8 "Arquivar e limpar" apaga só as fotos do que saiu');
    await zerar();

    // C5) cota do navegador esgotada na 2ª foto. A redução de cota do protocolo de depuração não vale neste Chromium, então o espião
    // reproduz a ordem real dos eventos: o pedido falha com transaction.error ainda nulo e o QuotaExceededError só vem no abort.
    const F = '20261202-ADM-6-kl12';
    await adm.evaluate(() => { const P = IDBObjectStore.prototype; window.__add = P.add; let n = 0; P.add = function (...a) {
      const r = window.__add.apply(this, a); if (++n !== 2) return r;
      const t = this.transaction; let fim = false; t.addEventListener('error', () => { fim = true; });
      Object.defineProperty(t, 'error', { get: () => fim ? new DOMException('cheio', 'QuotaExceededError') : null }); t.abort(); return r; }; });
    const t5 = await abrir([arqJson(prop(F, nomes())), ...nomes().map(n => arqJpg(n))]);
    await adm.evaluate(() => { IDBObjectStore.prototype.add = window.__add; });
    assert.match(t5, /Memória do navegador cheia/);
    I = await item(F); assert.deepEqual(I.faltam, [nomes()[1]]); assert.ok(!(nomes()[1] in I.arq));
    assert.deepEqual(await guardadas(F), [nomes()[0], nomes()[2]].sort());
    assert.match(I.oque, /faltam 1/);
    ok('C5 cota cheia: mensagem clara e "faltam" correto');
    await zerar();

    // C10) aprovada na Linha 360° e ainda não arquivada: as fotos só saem pelo "Arquivar e limpar" de lá, que confere cada uma
    const P1 = '20261001-ADM-1-ap01', P2 = '20261001-ADM-2-ar02', P3 = '20261001-ADM-3-pe03';
    for (const id of [P1, P2, P3]) await abrir([arqJson(prop(id, nomes())), ...nomes().map(n => arqJpg(n))].slice(0, 1));
    for (const id of [P1, P2, P3]) for (const n of nomes()) await adm.evaluate(async ([id, n, b64]) => vacCelCaixa.foto(id, n, new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/jpeg' })), [id, n, jpg.toString('base64')]);
    // como a Linha 360° deixa o item (gravado) e como o "Arquivar e limpar" o marca (arquivado); P3 só tem o passo 1
    await adm.evaluate(([a, b, c]) => { const K = id => 'linha-cadastro-proposta:' + id, em = '2026-10-01T10:00:00.000Z';
      vacCelCaixa.gravado(K(a), 3, null, 'Linha 360°'); vacCelCaixa.marcar(K(a), 'gravado', { em });
      vacCelCaixa.gravado(K(b), 3, null, 'Linha 360°'); vacCelCaixa.marcar(K(b), 'gravado', { em, arquivado: { em, porId: '9099' } });
      vacCelCaixa.marcar(K(c), 'pendente', { passo1: { em } }); ImpCel.msg = ''; App.render(); }, [P1, P2, P3]);
    const chaves = () => adm.evaluate(() => vacCelCaixa.lista().map(i => i.p.id).sort());
    const baixou = new Promise(r => page.once('download', r)); await adm.click('#icLimpar'); const c8 = fs.readFileSync(await (await baixou).path());
    assert.deepEqual(JSON.parse(c8).itens.map(i => i.p.id), [P2], 'a cópia leva só a arquivada');
    assert.match(await adm.locator('#icRes').innerText(), /1 proposta\(s\) de cadastro[\s\S]*aprovadas e ainda não arquivadas na Linha 360°/);
    await adm.setInputFiles('#icConfere', { name: 'arquivo-caixa.json', mimeType: 'application/json', buffer: c8 });
    await adm.waitForFunction(() => vacCelCaixa.lista().length === 2);
    await adm.waitForFunction(async id => !(await vacCelArq.nomes(id)).length, P2);
    assert.deepEqual(await chaves(), [P1, P3]); assert.deepEqual(await guardadas(P1), nomes().sort());
    assert.match(await adm.locator('#icRes').innerText(), /aprovadas e ainda não arquivadas na Linha 360°/, 'o motivo continua na tela');
    // só sobra a aprovada: nada a arquivar, com o motivo
    await adm.evaluate(() => { ImpCel.msg = ''; App.render(); }); await adm.click('#icLimpar'); await adm.locator('#icRes .note').waitFor();   /* o botão espera a caixa (4.0.30) antes de responder */
    assert.match(await adm.locator('#icRes').innerText(), /Nenhum item antigo pronto[\s\S]*1 proposta\(s\) de cadastro[\s\S]*aprovadas e ainda não arquivadas na Linha 360°/);
    assert.equal(await adm.locator('#icConfere').count(), 0);
    ok('C10 "Arquivar itens antigos" deixa a aprovada não arquivada (com o motivo) e leva a arquivada');
    // Descartar a aprovada não apaga nada e manda para a Linha 360°
    const perguntas = dialogos.length;
    await adm.click(`#icTab [data-icrem="linha-cadastro-proposta:${P1}"]`);
    await adm.waitForFunction(() => /Linha 360° › Configuração › Propostas de cadastro › Arquivar e limpar. Nada foi apagado/.test(document.body.innerText));
    assert.equal(dialogos.length, perguntas, 'sem pergunta de descarte');
    assert.deepEqual(await chaves(), [P1, P3]); assert.deepEqual(await guardadas(P1), nomes().sort());
    // a que só tem o passo 1 não está aprovada: Descartar como antes
    await adm.click(`#icTab [data-icrem="linha-cadastro-proposta:${P3}"]`);
    await adm.waitForFunction(async id => !(await vacCelArq.nomes(id)).length, P3);
    assert.match(dialogos.at(-1), /apagadas/); assert.deepEqual(await chaves(), [P1]);
    ok('C11 Descartar a aprovada não apaga e aponta "Arquivar e limpar"; a não aprovada sai como antes');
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
