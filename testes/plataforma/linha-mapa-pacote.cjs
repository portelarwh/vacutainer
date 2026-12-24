// Linha 360° 3.7.2 · plataforma 3.2.93 · MAPA-01 (Entrega 2): a Linha 360° gera o pacote `linha-mapa` (pontos da planta em % + equipamentos de cada
// ponto) para o celular ADM, em QR por partes (MT1) ou arquivo. Dados fictícios (demonstração). Prova: o conteúdo do pacote, o botão em
// Configuração, o QR e o arquivo iguais ao pacote, e nenhuma gravação na base.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage(), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-19T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha'); await f.evaluate(() => { App.tab = 'config'; render(); }); await f.waitForSelector('tr[data-pt]');

    // M1 · conteúdo do pacote
    const P = await f.evaluate(() => JSON.parse(JSON.stringify(MapaEnv.pacote())));
    assert.equal(P.a, 'linha-mapa'); assert.equal(P.v, 1); assert.match(P.id, /^[a-z0-9]{4,}$/); assert.ok(Date.parse(P.geradoEm));
    assert.ok(Array.isArray(P.vb) && P.vb.length === 2 && P.vb[0] > 0 && P.vb[1] > 0, 'vb com a medida da planta');
    assert.ok(P.pontos.length >= 10, 'pontos da demonstração: ' + P.pontos.length);
    for (const p of P.pontos) {
      assert.equal(typeof p.id, 'string'); assert.equal(typeof p.n, 'string'); assert.equal(typeof p.nome, 'string');
      assert.ok(p.x >= 0 && p.x <= 100 && p.y >= 0 && p.y <= 100, 'x,y em %: ' + JSON.stringify(p));
      assert.ok(Array.isArray(p.eqs) && p.eqs.every(c => typeof c === 'string'), 'eqs texto');
    }
    assert.ok(P.pontos.some(p => p.eqs.length), 'algum ponto com equipamento');
    ok('M1 pacote linha-mapa v1: vb, pontos em % com número, nome e equipamentos');

    // M3 · botão abre o QR e o arquivo é o mesmo pacote
    await f.click('#mapaEnv'); await f.waitForSelector('#mapaQr svg');
    assert.match(await f.locator('#mapaSt').innerText(), /Parte 1 de \d+/);
    const baixou = new Promise(r => page.once('download', r)); await f.click('#mapaArq'); const dl = await baixou;
    assert.equal(dl.suggestedFilename(), 'mapa-linha.json');
    const arq = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(arq.a, 'linha-mapa'); assert.deepEqual(arq.pontos.map(p => p.id), P.pontos.map(p => p.id)); assert.deepEqual(arq.vb, P.vb);
    const n0 = await f.evaluate(() => Store.data.rev);
    await f.click('#mapaFecha'); assert.equal(await f.locator('#mapaQr').count(), 0, 'janela fechada');
    assert.equal(await f.evaluate(() => Store.data.rev), n0, 'nada é gravado na base');
    ok('M3 botão Enviar mapa ao celular: QR por partes e arquivo mapa-linha.json iguais ao pacote; nada gravado');

    // M2 · ponto sem coordenada fica de fora (a base da demonstração é de teste: pode gravar)
    const fora = await f.evaluate(async () => { const antes = MapaEnv.pacote().pontos.length, id = pontos()[0].id; await Store.commit({ k: 'ponto', it: { id, x: null, y: null } }); return [antes, MapaEnv.pacote().pontos.length, MapaEnv.pacote().pontos.some(p => p.id === id)]; });
    assert.equal(fora[1], fora[0] - 1, 'ponto sem coordenada fora do pacote: ' + JSON.stringify(fora)); assert.equal(fora[2], false);
    ok('M2 ponto sem coordenada não entra no pacote');

    // M4 · árvore de equipamentos (cadastro fictício): EQ01 > EQ02 > EQ03 nos pontos 9, 7 e 10; um pai desativado com filho ativo
    await f.evaluate(async () => {
      const c = JSON.parse(JSON.stringify(vacCad()));
      for (const e of c.equipamentos) delete e.pai;
      const novos = [['EQ01'], ['EQ02', 'EQ01'], ['EQ03', 'EQ02'], ['EQ90', '', false], ['EQ91', 'EQ90'], ['EQ99'], ['EQ100']];
      c.equipamentos = c.equipamentos.filter(e => e.codigo !== 'LINHA' && !novos.some(n => n[0] === e.codigo)).concat(
        novos.map(([codigo, pai, ativo]) => ({ codigo, nome: codigo === 'EQ99' ? 'N'.repeat(120) : 'Fictício ' + codigo, tipo: 'equipamento', ativo: ativo !== false, ...(pai ? { pai } : {}) })),
        { codigo: 'LINHA', nome: 'Linha fictícia sem tipo', ativo: true }, { codigo: 'LN-B', nome: 'Outra linha fictícia', tipo: 'linha', ativo: true });   // a linha sai pelo código (como no vacArvore) e pelo tipo
      vacDemo.salvar('cad', c);
      for (const id of ['9', '7', '10']) await Store.commit({ k: 'ponto', it: { id, equipamentos: [] } });
      for (const [cod, ponto] of [['EQ01', '9'], ['EQ02', '7'], ['EQ03', '10']]) await Store.commit({ k: 'vinculo', cod, ponto, base: [] });
      await Store.commit({ k: 'ponto', it: { id: '9', pol: '40,40 60,40 60,60 40,60' } });
      await Store.commit({ k: 'ponto', it: { id: '7', pol: '10,10 20,20' } });   // 2 vértices: não é contorno
    });
    const rev4 = await f.evaluate(() => Store.data.rev);
    const A = await f.evaluate(() => JSON.parse(JSON.stringify(MapaEnv.pacote())));
    assert.ok(Array.isArray(A.arv), 'pacote leva a árvore (arv)');
    const no = c => A.arv.find(e => e.c === c);
    assert.deepEqual(no('EQ01'), { c: 'EQ01', n: 'Fictício EQ01' });
    assert.deepEqual(no('EQ02'), { c: 'EQ02', n: 'Fictício EQ02', p: 'EQ01' });
    assert.deepEqual(no('EQ03'), { c: 'EQ03', n: 'Fictício EQ03', p: 'EQ02' });
    for (const e of A.arv) for (const [k, v] of Object.entries(e)) assert.equal(typeof v, k === 'x' ? 'number' : 'string', 'c, n e p são texto; x é número');
    assert.equal(no('LINHA'), undefined, 'a linha (código LINHA) fica de fora'); assert.equal(no('LN-B'), undefined, 'a linha (tipo linha) fica de fora');
    assert.equal(no('EQ90'), undefined, 'desativado fica de fora');
    assert.deepEqual(no('EQ91'), { c: 'EQ91', n: 'Fictício EQ91', x: 1 }, 'filho de pai desativado sem ancestral ativo: sem p, com x 1 (o pai não foi)');
    assert.equal(no('EQ99').n, 'N'.repeat(80), 'nome cortado em 80');
    const cods = A.arv.map(e => e.c);
    assert.deepEqual(cods, [...cods].sort((a, b) => a.localeCompare(b, 'pt-BR', { numeric: true })), 'ordem de código');
    assert.ok(cods.indexOf('EQ99') < cods.indexOf('EQ100'), 'ordem numérica');
    ok('M4 árvore: equipamentos ativos em ordem de código, pai só quando ele também vai; texto e nome até 80');

    // M4b · nível e contorno por ponto, iguais aos do export
    const ponto = id => A.pontos.find(p => p.id === id);
    assert.equal(ponto('9').niv, 1); assert.equal(ponto('9').pol, '40,40 60,40 60,60 40,60');
    assert.equal(ponto('7').niv, 2); assert.equal(ponto('10').niv, 3);
    assert.equal('pol' in ponto('7'), false, 'menos de 3 vértices: sem pol');
    assert.equal('pol' in ponto('10'), false, 'sem contorno: sem a chave pol');
    const X = await f.evaluate(() => JSON.parse(JSON.stringify(calcExports(Store.data).pontos)));
    for (const p of A.pontos) {
      const x = X.find(q => q.id === p.id);
      assert.equal(p.niv, x.nivel, 'niv igual ao do export: ponto ' + p.id);
      if ('pol' in p) assert.equal(p.pol, x.pol);
    }
    ok('M4b niv e pol iguais ao export; pol só com contorno de 3 ou mais vértices');

    // M5 · aditivo: sem arv, aprovadas, niv, pol e sug, o pacote é o de antes
    const { arv, aprovadas, ...resto } = A;
    assert.equal('aprovadas' in A, false, 'sem aprovação: sem a chave');
    assert.deepEqual(Object.keys(resto), ['a', 'v', 'id', 'geradoEm', 'vb', 'pontos']); assert.equal(A.v, 1); assert.equal(A.a, 'linha-mapa');
    for (const { niv, pol, sug, ...p } of A.pontos) {
      assert.ok(sug === undefined || sug === 1, 'sug (aditivo, ponto só com sugestão): 1 ou ausente');
      assert.deepEqual(Object.keys(p), ['id', 'n', 'nome', 'x', 'y', 'eqs']);
      assert.deepEqual([typeof p.id, typeof p.n, typeof p.nome, typeof p.x, typeof p.y], ['string', 'string', 'string', 'number', 'number']);
    }
    const esperado = await f.evaluate(() => pontos().filter(p => p.x !== '' && p.y !== '' && p.x != null && p.y != null).map(p => [String(p.id), eqDoPonto(p).lista.map(String)]));
    assert.deepEqual(A.pontos.map(p => [p.id, p.eqs]), esperado, 'mesmos pontos, com os mesmos equipamentos (inclusive sugeridos)');
    assert.equal(await f.evaluate(() => Store.data.rev), rev4, 'gerar não grava');
    ok('M5 aditivo: chaves e tipos de antes intactos, v continua 1');

    // M6 · tamanho real: 313 equipamentos em 4 níveis e 40 contornos
    await f.evaluate(() => {
      const c = JSON.parse(JSON.stringify(vacCad())), cod = i => 'EQF' + String(i).padStart(3, '0');
      c.equipamentos = Array.from({ length: 313 }, (_, k) => {
        const i = k + 1, pai = i <= 10 ? '' : i <= 50 ? cod((i - 11) % 10 + 1) : i <= 150 ? cod((i - 51) % 40 + 11) : cod((i - 151) % 100 + 51);
        return { codigo: cod(i), nome: 'Equipamento fictício ' + i + ' da demonstração', tipo: 'equipamento', ativo: true, ...(pai ? { pai } : {}) };
      });
      vacDemo.salvar('cad', c);
      // direto na memória da demonstração: um commit por ponto redesenharia a tela dezenas de vezes
      const L = pontos().filter(temXY).map(p => ({ ...p }));
      for (let i = L.length + 1; i <= 40; i++) L.push({ id: 'F' + i, nome: 'Ponto fictício ' + i, x: (i * 7) % 90, y: (i * 13) % 89, chaves: [] });
      for (const [n, p] of L.entries()) {
        const eqsP = Array.from({ length: 313 }, (_, k) => k).filter(k => Math.floor(k * L.length / 313) === n).map(k => cod(k + 1));   // em blocos: há ponto em cada nível
        const pol = n < 40 ? [[-2, -2], [0, -3], [2, -2], [3, 0], [2, 2], [0, 3], [-2, 2], [-3, 0]].map(([dx, dy]) => (+p.x + dx + 3.25).toFixed(2) + ',' + (+p.y + dy + 3.75).toFixed(2)).join(' ') : '';
        const it = { ...p, equipamentos: eqsP, pol }, q = Store.data.pontos.find(o => String(o.id) === String(p.id));
        if (q) Object.assign(q, it); else Store.data.pontos.push(it);
      }
      const o = MapaEnv.pacote; MapaEnv.pacote = function () { return window.__P = o.call(this); };
    });
    const rev6 = await f.evaluate(() => Store.data.rev);
    await f.click('#mapaEnv'); await f.waitForSelector('#mapaQr svg');
    const G = await f.evaluate(() => JSON.parse(JSON.stringify(window.__P)));
    assert.equal(G.arv.length, 313); assert.equal(G.pontos.filter(p => p.pol).length, 40);
    assert.equal(Math.max(...G.pontos.map(p => p.niv)), 4, '4 níveis');
    const N = await f.evaluate(async () => (await MapaEnv.partes(window.__P)).length);
    assert.equal(await f.locator('#mapaSt').innerText(), 'Parte 1 de ' + N);
    const baixou6 = new Promise(r => page.once('download', r)); await f.click('#mapaArq');
    assert.deepEqual(JSON.parse(fs.readFileSync(await (await baixou6).path(), 'utf8')), G, 'arquivo com o mesmo conteúdo do QR');
    await f.click('#mapaFecha');
    assert.equal(await f.evaluate(() => Store.data.rev), rev6, 'nada é gravado na base');
    assert.ok(N <= 60, 'partes do QR: ' + N);
    ok('M6 313 equipamentos e 40 contornos: ' + N + ' partes de QR, ' + JSON.stringify(G).length + ' bytes de JSON');

    // M7 · volta da proposta do celular (Entrega 5b): o pacote leva os ids aprovados
    const M7 = '20261223-7001-1-ab12';
    const q = await f.evaluate(async id => {
      const op = { k: 'cadProp', it: { id, em: '2026-11-19T12:00:00.000Z', porId: '7001', por: 'Fictício', propostoPorId: '7001', n: { posicoes: 0, pinos: 0, fotos: 0 }, fotos: [] } };
      Store.commit(op);
      const antes = MapaEnv.pacote(), naFila = [CadProp.naFila(id), CadProp.aprovada(id), 'aprovadas' in antes];   // na mesma volta: ainda não confirmada
      return { naFila, conf: await CadProp.gravar([op.qid]), depois: CadProp.naFila(id) };
    }, M7);
    assert.deepEqual(q.naFila, [true, true, false], 'na fila: aplicada na tela, fora do pacote');
    assert.deepEqual([q.conf, q.depois], ['gravado', false], 'confirmada');
    ok('M7a aprovação ainda na fila não vai em aprovadas');
    await f.click('#mapaEnv'); await f.waitForSelector('#mapaQr svg');
    const V = await f.evaluate(() => JSON.parse(JSON.stringify(window.__P)));
    assert.deepEqual(V.aprovadas, [M7]); assert.equal(V.v, 1);
    const baixou7 = new Promise(r => page.once('download', r)); await f.click('#mapaArq');
    assert.deepEqual(JSON.parse(fs.readFileSync(await (await baixou7).path(), 'utf8')).aprovadas, [M7], 'o arquivo baixado também leva');
    await f.click('#mapaFecha');
    ok('M7 aprovação confirmada vai em aprovadas, no QR e no arquivo');

    // M7b · só as 50 mais recentes, pela data da aprovação (não pela ordem da lista); id sempre texto
    const R = await f.evaluate(() => {
      // direto na memória da demonstração, da mais nova para a mais antiga
      Store.data.cadPropostas = Array.from({ length: 60 }, (_, k) => ({ id: k === 0 ? 990059 : 'F-' + String(59 - k).padStart(2, '0'), em: new Date(Date.UTC(2026, 10, 1, 0, 59 - k)).toISOString() }));
      return JSON.parse(JSON.stringify(MapaEnv.pacote())).aprovadas;
    });
    assert.equal(R.length, 50);
    assert.deepEqual(R, [...Array.from({ length: 49 }, (_, k) => 'F-' + String(k + 10).padStart(2, '0')), '990059'], 'as 10 mais antigas ficam de fora');
    ok('M7b com 60 aprovações vão só as 50 mais recentes, como texto');

    // M7c · juiz: 50 aprovadas com o id real (27 caracteres) no tamanho do M6 (313 equipamentos, 40 contornos): o QR continua em até 60 partes e as
    // partes, juntadas, dão o pacote inteiro (as 50 e o fora); com fora, as 50 mais recentes contam juntas
    const zlib = require('zlib');
    const junta = L => { const b = L.map(x => x.split(':').slice(3).join(':')).join(''); return JSON.parse(b[0] === 'Z' ? zlib.inflateRawSync(Buffer.from(b.slice(1), 'base64')).toString('utf8') : Buffer.from(b.slice(1), 'base64').toString('utf8')); };
    for (const [nome, nFora] of [['50 aprovadas', 0], ['45 aprovadas e 5 com fora (3 fotos fora cada)', 5]]) {
      const Q = await f.evaluate(async nFora => {
        const id = k => '20261224-ADM9099XY-' + (1000 + k) + '-' + (k.toString(36) + 'abcd').slice(0, 4);   /* 30 caracteres, perto do maior id */
        Store.data.cadPropostas = Array.from({ length: 55 }, (_, k) => ({ id: id(k), em: new Date(Date.UTC(2026, 11, 1, 0, k)).toISOString(), fotos: [],
          ...(k >= 55 - nFora ? { fora: [{ k: 'novo:0', tipo: 'novo', ref: 'N1', motivo: 'pai desativado', passo1: 1 }, { k: 'novo:1', tipo: 'novo', ref: 'N12', motivo: 'o pai N1 ficou de fora', passo1: 1 }, { k: 'foto:0', tipo: 'foto', ref: 'N1', motivo: 'x', passo1: 1, de: 'N1_x_20261224_01.jpg' },
            /* juiz 2: 3 fotos de equipamento fora do cadastro, com nomes do tamanho real, vão em fotosFora */
            ...[1, 2, 3].map(j => ({ k: 'foto:' + j, tipo: 'foto', ref: 'EQ-FORA-' + j, motivo: 'equipamento fora do cadastro', de: 'EQ-FORA-' + j + '_Equipamento-ficticio-fora-do-cadastro_20261224_0' + j + '.jpg' }))] } : {}) }));
        const P = JSON.parse(JSON.stringify(MapaEnv.pacote())); return { P, L: await MapaEnv.partes(P) };
      }, nFora);
      assert.equal(Q.P.arv.length, 313, 'no tamanho do M6');
      assert.equal(Q.P.aprovadas.length, 50 - nFora); assert.equal(Object.keys(Q.P.fora || {}).length, nFora);
      assert.ok(Q.P.aprovadas.every(x => /^\d{8}-[A-Za-z0-9]{1,20}-\d{1,4}-[a-z0-9]{4}$/.test(x)), 'ids no formato do vacCadProp');
      if (nFora) assert.ok(Object.values(Q.P.fora).every(v => JSON.stringify(v) === JSON.stringify(['N1', 'N12'])), 'fora só com os N<k> do passo 1');
      if (nFora) assert.ok(Object.keys(Q.P.fotosFora).length === nFora && Object.values(Q.P.fotosFora).every(v => v.length === 3 && v.every(n => n.startsWith('EQ-FORA-'))), 'fotosFora só com as fotos que não voltam com um N<k>');
      assert.ok(Q.L.length <= 60, nome + ': partes do QR: ' + Q.L.length);
      assert.ok(Q.L.every((x, i) => x.startsWith('MT1:' + Q.P.id + ':' + (i + 1) + '/' + Q.L.length + ':')), 'partes numeradas');
      assert.deepEqual(junta(Q.L), Q.P, nome + ': as partes juntadas dão o pacote inteiro');
      ok('M7c ' + nome + ' no tamanho do M6: ' + Q.L.length + ' partes de QR (limite 60), ' + JSON.stringify(Q.P).length + ' bytes; as partes juntadas dão o pacote');
    }

    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
