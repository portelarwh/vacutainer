// Árvore de equipamentos · Entrega 5b · Task 7 (24/12/2026): Cadastro no celular, foto com marcas do ADM (bloco celular/cadastro).
// Serve o módulo avulso com a ponte VAC_LINHA_CAD simulada e o bloco comum/marcas injetado como o lançador faz (window.VAC_MARCAS). Prova:
//  F1 foto de 4000x3000 (com EXIF e GPS fictícios) pela galeria → 1280x960, JPEG sem EXIF, nome EQ10_Area-Trayloader_20261223_01.jpg, bytes e sha256 do
//     arquivo guardado no IndexedDB linha-cadastro; a 2ª do dia → _02;
//  F2 seta vermelha (Emergência) no editor de marcas → o pixel sob a seta é vermelho no JPEG guardado; marcas no JSON com 1 item;
//  F3 foto de N1 → N1_…; foto listada sem o arquivo no IndexedDB → "foto perdida", Enviar e Baixar ficam bloqueados (também na chamada direta) até
//     tirar da lista ou refazer (Refazer guarda com um nome novo, no mesmo lugar, e o arquivo antigo sai: rodada 1, I2);
//  F5 rascunho cujo id já foi aprovado sem ter congelado fica guardado à parte antes de a edição abrir outro (achado a da revisão da Task 6);
//  F4 nomeFoto do celular igual ao vacCadProp.nomeFoto (comum/bases) numa tabela de 20 nomes; os nomes gerados passam na expressão fechada do receptor v8.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), http = require('http'), crypto = require('crypto');
const { chromium, devices } = require('playwright');
const NOME_RX = require('vm').runInContext('CAD_FOTO', require('../receptor-cad-sim.cjs').receptorCad({}).ctx);   // a expressão do .gs
const H = require('../../scripts/html.cjs').current();
const MOD = H.text('celular/cadastro'), BASES = H.text('comum/bases'), MARCAS = H.text('comum/marcas');
const ok = m => console.log('ok ' + m);
const CADPROP = (() => { const i = BASES.indexOf('const vacCadProp = Object.freeze({'), f = BASES.indexOf('\n});', i); assert.ok(i >= 0 && f > i, 'achar vacCadProp'); return new Function(BASES.slice(i, f + 4) + '\nreturn vacCadProp;')(); })();
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ02', n: 'Esteira fictícia', p: 'EQ01' }, { c: 'EQ..5', n: 'Dois pontos', p: 'EQ01' }, { c: '.X', n: 'Ponto', p: 'EQ01' },
  { c: '-X', n: 'Hífen', p: 'EQ01' }, { c: '_X', n: 'Sublinhado', p: 'EQ01' }, { c: 'E' + 'Q'.repeat(95), n: 'Longo', p: 'EQ01' }, { c: 'EQ10', n: 'Área Trayloader' }, { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }];
const MAPA = { a: 'linha-mapa', v: 1, id: 'mk6', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1 }, { id: '6', n: '2', nome: 'Inspeção fictícia', x: 75, y: 50, eqs: ['EQ10'], niv: 1 }] };
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
(async () => {
  // F4 (sem navegador): a cópia do celular contra o comum/bases
  { const i = MOD.indexOf('/*cad-nomefoto:inicio*/'), f = MOD.indexOf('/*cad-nomefoto:fim*/'); assert.ok(i >= 0 && f > i, 'marcadores cad-nomefoto no celular/cadastro');
    const cel = new Function(MOD.slice(i, f) + '\nreturn cadNomeFoto;')();
    const T = [['EQ10', 'Área Trayloader', '20261223', 1], ['EQ10', 'Área Trayloader', '2026-12-23', 2], ['N1', 'Esteira nova fictícia', '20261224', 1], ['N12', '', '20261224', 3],
      ['EQ45', 'Esteira 2', '20261224', 10], ['EQ7', 'Ação · Ç ã õ é', '20261201', 99], ['EQ8', '  espaços   demais  ', '20261202', 4], ['EQ9', '---traços---', '20261203', 5],
      ['EQ100', 'x'.repeat(70), '20261204', 6], ['EQ101', 'Nome/com\\barras', '20261205', 7], ['EQ102', 'Ünïcödé Ñandú', '20261206', 8], ['EQ103', 'Ponto.final.', '20261207', 9],
      ['EQ104', '123 números 456', '20261208', 11], ['EQ105', 'a'.repeat(39) + 'çb', '20261209', 12], ['EQ106', null, '20261210', 13], ['EQ107', 'Emoji 😀 fim', '20261211', 14],
      ['EQ108', 'Tab\tE\nLinha', '20261212', 15], ['EQ109', 'Só-um', '20261213', 16], ['EQ-11', 'Código com hífen', '20261214', 17], ['EQ_12', 'Sublinhado', '20261215', 18],
      /* rodada 1 (I1): códigos legais no cadastro com acento, ponto e comprimento grande */
      ['MÁQ1', 'Máquina fictícia', '20261216', 1], ['EQ.01', 'Ponto no código', '20261217', 2], ['Ção-ÿ.2', 'Acentos', '20261218', 3], ['E' + 'Q'.repeat(59), 'Código longo', '20261219', 4],
      ['MA\u0301Q2', 'Código em NFD', '20261220', 5]];
    assert.equal(T.length, 25);
    for (const a of T) { const n = CADPROP.nomeFoto(...a); assert.equal(cel(...a), n, 'nomeFoto ' + JSON.stringify(a)); assert.ok(NOME_RX.test(n), 'expressão fechada do receptor: ' + n);
      assert.equal(n, n.normalize('NFC'), 'nome em NFC: ' + n); }
    /* o que ainda não passa (código começando por - ou _, longo demais): o celular recusa antes de enviar e manda Baixar ou compartilhar (V6 do cad-celular-envio) */
    for (const a of [['-X', 'Hífen no início', '20261221', 1], ['_X', 'Sublinhado no início', '20261221', 2], ['E' + 'Q'.repeat(100), 'Longo demais', '20261221', 3]]) {
      const n = CADPROP.nomeFoto(...a); assert.equal(cel(...a), n); assert.ok(!NOME_RX.test(n), 'fora da expressão: ' + n); }
    /* a mesma expressão no celular/cadastro (NOME_RX), no celular/linha (CAD_NOME_RX) e no receptor */
    const rx = (txt, nome) => { const m = new RegExp(nome + '=(/(?:\\\\.|[^/\\n])+/[a-z]*)').exec(txt); assert.ok(m, nome); return new Function('return ' + m[1])(); };
    for (const [b, nome] of [['celular/cadastro', 'NOME_RX'], ['celular/linha', 'CAD_NOME_RX']]) { const r = rx(H.text(b), nome); assert.equal(r.source, NOME_RX.source, b + ' ' + nome); assert.equal(r.flags, NOME_RX.flags, b + ' ' + nome + ' (flags)'); }
    for (const a of [['EQ1', 'x', '2026-1-1', 1], ['EQ1', 'x', '20261223', 0], ['EQ1', 'x', '20261223', 1.5]]) assert.throws(() => cel(...a), /inválid/, 'recusa ' + JSON.stringify(a));
    ok('F4 nomeFoto do celular = vacCadProp.nomeFoto em 25 nomes (acento, ponto, código longo); todos passam na expressão fechada do receptor v8, em NFC; -X, _X e longo demais não'); }

  let atual = MOD; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(atual); });
  let browser; const erros = [], externos = [];
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port;
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.clock.setFixedTime(new Date('2026-12-23T14:00:00-03:00'));
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
    await ctx.addInitScript(([m, marcas]) => {
      if (!localStorage.getItem('teste.ini')) { localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); }
      (0, eval)(marcas); window.__share = 0;
      window.VAC_LINHA_PLANTA = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>';
      window.VAC_LINHA_CAD = { ehAdm: () => true, admId: () => '7001', mapa: () => JSON.parse(localStorage.getItem('linha.mapa') || 'null'),
        cap: async () => ({ cad: true }), listar: async () => ({ ok: true, arquivos: [] }), enviar: async () => ({ ok: false, erro: 'não devia enviar' }), compartilhar: async () => { window.__share++; return 'Arquivo compartilhado'; } };
    }, [MAPA, MARCAS]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); const DLG = { sim: true, msgs: [] }; p.on('dialog', d => { DLG.msgs.push(d.message()); return DLG.sim ? d.accept() : d.dismiss(); });
    await p.goto(base + '/'); await p.locator('#cadCab').waitFor();
    const rasc = () => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'));
    /* JPEG de w x h por canvas, com um segmento APP1 Exif (GPS fictício) logo depois do SOI */
    const jpeg = async (w, h, cor) => Buffer.from(await p.evaluate(async ([w, h, cor]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, w, h);
      const b = new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9))).arrayBuffer());
      const ex = new TextEncoder().encode('Exif\0\0GPS-ficticio-23.5S-46.6W'), seg = new Uint8Array(4 + ex.length); seg.set([0xff, 0xe1, (ex.length + 2) >> 8, (ex.length + 2) & 255]); seg.set(ex, 4);
      const o = new Uint8Array(b.length + seg.length); o.set(b.slice(0, 2)); o.set(seg, 2); o.set(b.slice(2), 2 + seg.length); let s = ''; for (const x of o) s += String.fromCharCode(x); return btoa(s); }, [w, h, cor]), 'base64');
    const guardado = (id, nome) => p.evaluate(async ([id, nome]) => { const b = await window.VAC_CAD_RASC.idb.le(id, nome); if (!b) return null; const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x);
      const im = await createImageBitmap(b); return { tipo: b.type, w: im.width, h: im.height, b64: btoa(s) }; }, [id, nome]);
    const ficha = async c => { await p.evaluate(c => { location.hash = '#eq=' + c; }, c); await p.locator(`#cadCod:text-is("${c}")`).waitFor(); };
    const tirar = async (sel, buf, marca) => { const n0 = ((await rasc()) || { mudancas: { fotos: [] } }).mudancas.fotos.length;
      await p.locator(sel).setInputFiles({ name: 'IMG_0001.jpg', mimeType: 'image/jpeg', buffer: buf }); await p.locator('#cadMk #cadMkImg').waitFor();
      await p.waitForFunction(() => { const i = document.querySelector('#cadMkImg'); return i && i.getBoundingClientRect().width > 50; });
      if (marca) await marca(); await p.click('#cadMkOk'); await p.locator('#cadMk').waitFor({ state: 'detached' });
      await p.waitForFunction(n => { const r = JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'); return r && r.mudancas.fotos.length > n; }, n0); return (await rasc()).mudancas.fotos.at(-1); };

    // F1
    await ficha('EQ10'); assert.equal(await p.locator('#cadFoto').count(), 1, 'botão Tirar foto na ficha do ADM'); assert.equal(await p.locator('#cadGaleria').count(), 1, 'botão Da galeria');
    assert.equal(await p.locator('#cadFotoCam').getAttribute('capture'), 'environment', 'a câmera abre a traseira');
    const grande = await jpeg(4000, 3000, '#3a6'); assert.ok(grande.includes(Buffer.from('Exif')), 'a foto de teste leva EXIF');
    const f1 = await tirar('#cadFotoGal', grande); let r = await rasc();
    assert.equal(f1.nome, 'EQ10_Area-Trayloader_20261223_01.jpg'); assert.equal(f1.eq, 'EQ10'); assert.deepEqual([f1.w, f1.h], [1280, 960]); assert.deepEqual(f1.marcas, []); assert.ok(Date.parse(f1.em));
    let g = await guardado(r.id, f1.nome); assert.ok(g, 'o arquivo está no IndexedDB linha-cadastro'); const b1 = Buffer.from(g.b64, 'base64');
    assert.equal(g.tipo, 'image/jpeg'); assert.deepEqual([g.w, g.h], [1280, 960]); assert.deepEqual([...b1.slice(0, 3)], [0xff, 0xd8, 0xff]); assert.ok(!b1.includes(Buffer.from('Exif')) && !b1.includes(Buffer.from('GPS-ficticio')), 'sem EXIF nem GPS');
    assert.equal(f1.bytes, b1.length, 'bytes do arquivo guardado'); assert.equal(f1.sha256, sha(b1), 'sha256 do arquivo guardado');
    assert.ok(!(await p.evaluate(() => Object.values(localStorage).some(v => v.length > 20000))), 'nada de foto no localStorage');
    assert.match(await p.locator('#cadFotoMsg').innerText(), /EQ10_Area-Trayloader_20261223_01\.jpg/); assert.match(await p.locator('#cadFotos').innerText(), /_01\.jpg/);
    const f2 = await tirar('#cadFotoCam', await jpeg(800, 600, '#36a')); assert.equal(f2.nome, 'EQ10_Area-Trayloader_20261223_02.jpg', 'a 2ª do dia'); assert.deepEqual([f2.w, f2.h], [800, 600], 'menor que 1280 fica do tamanho');
    ok('F1 4000x3000 → 1280x960 JPEG sem EXIF, nome EQ10_Area-Trayloader_20261223_01.jpg, bytes e sha256 do arquivo guardado; a 2ª do dia → _02');

    // F2
    const f3 = await tirar('#cadFotoGal', await jpeg(1600, 1200, '#888'), async () => {
      assert.deepEqual(await p.locator('[data-mkferr]').evaluateAll(L => L.map(b => b.dataset.mkferr)), ['seta', 'circulo', 'retangulo', 'numero'], 'as ferramentas do VAC_MARCAS');
      assert.equal(await p.locator('[data-mkcor]').count(), 6, 'as cores do VAC_MARCAS');
      await p.click('[data-mkferr="seta"]'); await p.click('[data-mkcor="emergencia"]');
      const b = await p.locator('#cadMkImg').boundingBox(), y = b.y + b.height * 0.5;
      await p.mouse.move(b.x + b.width * 0.2, y); await p.mouse.down(); await p.mouse.move(b.x + b.width * 0.8, y, { steps: 6 }); await p.mouse.up();
      assert.equal(await p.locator('#cadMkG g.fm-mk').count(), 1, 'a seta aparece no editor'); });
    assert.equal(f3.nome, 'EQ10_Area-Trayloader_20261223_03.jpg'); assert.equal(f3.marcas.length, 1); assert.equal(f3.marcas[0].t, 'seta'); assert.equal(f3.marcas[0].tp, 'emergencia');
    r = await rasc(); g = await guardado(r.id, f3.nome); const b3 = Buffer.from(g.b64, 'base64'); assert.equal(f3.sha256, sha(b3), 'sha256 do arquivo já com as marcas'); assert.equal(f3.bytes, b3.length);
    const px = await p.evaluate(async ([id, nome]) => { const b = await window.VAC_CAD_RASC.idb.le(id, nome), im = await createImageBitmap(b), c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const x = c.getContext('2d'); x.drawImage(im, 0, 0); const q = (a, b) => [...x.getImageData(Math.round(im.width * a), Math.round(im.height * b), 1, 1).data].slice(0, 3); return { meio: q(0.5, 0.5), fora: q(0.5, 0.2), w: im.width }; }, [r.id, f3.nome]);
    assert.equal(px.w, 1280); assert.ok(px.meio[0] > 150 && px.meio[1] < 110 && px.meio[2] < 110, 'pixel sob a seta vermelho: ' + px.meio); assert.ok(Math.abs(px.fora[0] - px.fora[1]) < 20, 'fora da seta, o cinza da foto: ' + px.fora);
    ok('F2 seta vermelha gravada na imagem (pixel sob a seta vermelho) e marcas no JSON com 1 item');

    // F3
    const n1 = await p.evaluate(() => window.VAC_CAD_RASC.novo('Esteira nova fictícia', 'EQ10')); assert.equal(n1, 'N1');
    await ficha('N1'); const f4 = await tirar('#cadFotoGal', await jpeg(640, 480, '#a63')); assert.equal(f4.nome, 'N1_Esteira-nova-ficticia_20261223_01.jpg'); assert.equal(f4.eq, 'N1');
    r = await rasc(); assert.doesNotThrow(() => CADPROP.valida({ a: 'linha-cadastro-proposta', v: 1, id: r.id, baseMapa: r.baseMapa, geradoEm: r.em, porId: r.porId, mudancas: r.mudancas }), 'a proposta com as fotos passa no valida');
    await p.evaluate(([id, a, b]) => Promise.all([window.VAC_CAD_RASC.idb.tira1(id, a), window.VAC_CAD_RASC.idb.tira1(id, b)]), [r.id, f4.nome, f1.nome]);   /* despejo de memória */
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor();
    await p.locator(`[data-foto="${f4.nome}"] .perd`).waitFor(); assert.match(await p.locator(`[data-foto="${f4.nome}"]`).innerText(), /foto perdida/);
    assert.match(await p.locator(`[data-foto="${f1.nome}"]`).innerText(), /foto perdida/); assert.doesNotMatch(await p.locator(`[data-foto="${f2.nome}"]`).innerText(), /foto perdida/);
    assert.ok(await p.locator('#cadEnviar').isDisabled(), 'Enviar bloqueado'); assert.ok(await p.locator('#cadBaixar').isDisabled(), 'Baixar bloqueado');
    assert.match(await p.locator('#cadPerdida').innerText(), /Foto perdida/);
    for (const f of ['drive', 'baixar']) assert.match(await p.evaluate(f => window.VAC_CAD_ENVIO[f](), f), /Foto perdida: .*N1_Esteira-nova-ficticia_20261223_01\.jpg/, 'chamada direta ' + f + ' também recusa');
    assert.equal(await p.evaluate(() => window.__share), 0, 'nada compartilhado'); assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').length), 0, 'nada congelado');
    await p.click(`[data-tirafoto="${f4.nome}"]`); await p.locator(`[data-foto="${f4.nome}"]`).waitFor({ state: 'detached' });
    assert.ok(!(await rasc()).mudancas.fotos.some(f => f.nome === f4.nome), 'tirada da lista');
    await p.locator(`[data-refaz="${f1.nome}"]`).waitFor(); assert.ok(await p.locator('#cadEnviar').isDisabled(), 'ainda falta a outra'); const i1 = (await rasc()).mudancas.fotos.findIndex(x => x.nome === f1.nome), n0 = (await rasc()).mudancas.fotos.length; await p.click(`[data-refaz="${f1.nome}"]`);
    const novo = await (async () => { await p.locator('#cadFotoRef').setInputFiles({ name: 'IMG_0002.jpg', mimeType: 'image/jpeg', buffer: await jpeg(1280, 960, '#159') }); await p.locator('#cadMk #cadMkImg').waitFor();
      await p.waitForFunction(() => { const i = document.querySelector('#cadMkImg'); return i && i.getBoundingClientRect().width > 50; }); await p.click('#cadMkOk'); await p.locator('#cadMk').waitFor({ state: 'detached' });
      await p.waitForFunction(n => { const r = JSON.parse(localStorage.getItem('linha.cad.rascunho')); return !r.mudancas.fotos.some(x => x.nome === n); }, f1.nome);
      const r1 = await rasc(); return { r1, f: r1.mudancas.fotos[i1] }; })();
    /* rodada 1 (I2): Refazer dá um nome novo (o antigo pode já estar no Drive), no mesmo lugar da lista; o arquivo antigo sai */
    assert.equal(novo.f.nome, 'EQ10_Area-Trayloader_20261223_04.jpg', 'Refazer guarda com um nome novo'); r = novo.r1; g = await guardado(r.id, novo.f.nome); assert.equal(novo.f.sha256, sha(Buffer.from(g.b64, 'base64')));
    assert.equal(r.mudancas.fotos.length, n0, 'sem foto em dobro'); assert.equal(await guardado(r.id, f1.nome), null, 'o arquivo antigo saiu');
    assert.ok(!r.ordem.includes('f:' + f1.nome) && r.ordem.at(-1) === 'f:' + novo.f.nome, 'o Desfazer conhece o nome novo');
    await p.locator('#cadEnviar:not([disabled])').waitFor(); assert.equal(await p.locator('#cadPerdida').isVisible(), false);
    ok('F3 foto de N1 → N1_…; foto sem o arquivo → "foto perdida", Enviar e Baixar bloqueados até tirar da lista ou refazer');
    // F6 · rodada 1: nome que o receptor recusaria (código com "..", começando por ".", "-" ou "_", ou a 100ª foto do código no dia): avisa antes da câmera,
    // com o motivo e a saída (Baixar ou compartilhar); desistir não abre a câmera; tirar assim mesmo guarda a foto e o Enviar ao Drive recusa antes de mandar
    { const abre = async () => { let aberta = false; const h = () => { aberta = true; }; p.on('filechooser', h); await p.click('#cadFoto'); await p.waitForTimeout(300); p.off('filechooser', h); return aberta; };
      for (const [c, mot] of [['EQ..5', 'tem ".."'], ['.X', 'começa com "."'], ['-X', 'começa com "-"'], ['_X', 'começa com "_"']]) {
        await ficha(c); DLG.msgs = []; DLG.sim = false;
        assert.equal(await abre(), false, c + ': desistir não abre a câmera'); DLG.sim = true;
        assert.equal(DLG.msgs.length, 1, c + ': um aviso'); assert.match(DLG.msgs[0], new RegExp('O Drive não aceita o nome desta foto: o código ' + c.replace(/\./g, '\\.') + ' ' + mot + '\\..*só por Baixar ou compartilhar'), c);
        DLG.msgs = []; assert.equal(await abre(), true, c + ': tirar assim mesmo abre a câmera'); }
      await ficha('EQ10'); DLG.msgs = []; assert.equal(await abre(), true); assert.deepEqual(DLG.msgs, [], 'código bom: sem aviso');
      /* longo demais: o motivo certo (não um genérico) */
      const longo = 'E' + 'Q'.repeat(95); await ficha(longo); DLG.msgs = []; DLG.sim = false; assert.equal(await abre(), false); DLG.sim = true;
      assert.match(DLG.msgs[0] || '', new RegExp('o código ' + longo + ' é longo demais para o nome da foto \\(até 100 letras com o nome do equipamento\\)'), 'longo demais');
      /* a 100ª foto de EQ11 no dia: 99 nas enviadas deste celular */
      const nomes99 = Array.from({ length: 99 }, (_, i) => 'EQ11_Camera-ficticia_20261223_' + String(i + 1).padStart(2, '0') + '.jpg');
      await p.evaluate(L => localStorage.setItem('linha.cad.enviadas', JSON.stringify([...JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]'),
        { id: '20261223-7001-90-zz99', em: '2026-12-23T12:00:00.000Z', nomes: L, fim: 'arquivo', prop: { a: 'linha-cadastro-proposta', v: 1, id: '20261223-7001-90-zz99', baseMapa: 'mk6', geradoEm: '2026-12-23T12:00:00.000Z', porId: '7001', mudancas: { posicoes: [], novos: [], fotos: [] } } }])), nomes99);
      await ficha('EQ11'); DLG.msgs = []; DLG.sim = false; assert.equal(await abre(), false); DLG.sim = true;
      assert.match(DLG.msgs[0] || '', /já há 99 fotos de EQ11 hoje neste celular \(o número da foto tem 2 dígitos\)\..*Baixar ou compartilhar/, '100ª foto');
      const f100 = await tirar('#cadFotoCam', await jpeg(320, 240, '#5a5')); assert.equal(f100.nome, 'EQ11_Camera-ficticia_20261223_100.jpg', 'tirada assim mesmo');
      assert.match(await p.evaluate(() => window.VAC_CAD_ENVIO.drive()), /^O Drive recusou o nome da foto .+\. Use Baixar ou compartilhar\.$/, 'o Enviar ao Drive recusa antes de mandar');
      await p.evaluate(n => window.VAC_CAD_RASC.tiraFoto(n), f100.nome);
      ok('F6 código com "..", ".", "-" ou "_" no início e a 100ª foto do dia: aviso antes da câmera com o motivo e Baixar ou compartilhar; desistir não abre a câmera'); }

    await ctx.close();


    // F5 · achado (a) da revisão da Task 6: rascunho cujo id já foi aprovado sem ter congelado (a resposta da proposta.json se perdeu) não é sobrescrito
    { const apr = { v: 1, id: '20261223-7001-1-abcd', baseMapa: 'mk6', criadoEm: '2026-12-23T10:00:00.000Z', em: '2026-12-23T10:00:00.000Z', porId: '7001', prox: 1, ordem: ['p:9'],
        mudancas: { posicoes: [{ ponto: '9', de: { x: 20, y: 30 }, para: { x: 25, y: 35 } }], novos: [], fotos: [] } };
      const c2 = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }); await c2.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); return r.abort(); });
      await c2.addInitScript(([m, a]) => { if (localStorage.getItem('teste.ini')) return; localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.mapa', JSON.stringify(m)); localStorage.setItem('linha.cad.rascunho', JSON.stringify(a));
        window.VAC_LINHA_CAD = { ehAdm: () => true, admId: () => '7001', mapa: () => m }; }, [{ ...MAPA, aprovadas: [apr.id] }, apr]);
      const q = await c2.newPage(); q.on('pageerror', e => erros.push(e.message)); await q.goto(base + '/'); await q.locator('#cadCab').waitFor();
      await q.evaluate(() => window.VAC_CAD_RASC.mover('6', 70, 60)); const r2 = await q.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho')));
      assert.notEqual(r2.id, apr.id, 'a edição abre outro rascunho');
      const guardados = await q.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad.rascunho.defeito-')).map(k => JSON.parse(localStorage.getItem(k))));
      assert.deepEqual(guardados, [apr], 'o rascunho escondido fica guardado à parte, inteiro');
      await q.evaluate(() => window.VAC_CAD_RASC.mover('6', 71, 61)); assert.equal(await q.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad.rascunho.defeito-')).length), 1, 'uma cópia só');
      await c2.close(); ok('F5 rascunho já aprovado e não congelado: guardado à parte antes de abrir outro (nunca por cima)'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular-fotos');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
