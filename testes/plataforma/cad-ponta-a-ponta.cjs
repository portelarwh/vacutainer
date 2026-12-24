// Árvore de equipamentos · Entrega 5b · Task 8 (24/12/2026): cadastro de campo pelo celular ADM, de ponta a ponta, na pasta fictícia.
// Plataforma (Linha 360° e Administração) e dois celulares (ADM e técnico, Linha de celular-site --arquivo, Pixel 7). O receptor v8 real ainda não está
// na main: o envio ao Drive roda contra testes/receptor-cad-sim.cjs, o substituto do contrato docs/receptor-v8-cadastro.md (por cima do receptor v6 real,
// testes/receptor-sim.cjs, que guarda também Gestao/). Prova:
//  P1 a Linha 360° gera o mapa e o ADM recebe;
//  P2 o ADM move um pino, propõe N1 com o "+ Filho", põe o pino do N1, tira 2 fotos (pai e N1) e envia ao Drive (Cadastro/<id>/);
//  P3 os arquivos do Drive entram na plataforma por Importações › 07 › Abrir pasta;
//  P4 passo 1 (Administração cria o equipamento) e passo 2 (Linha 360° aplica o ponto movido, o pino e as fotos, em IMAGENS/Linha/<COD Nome>/);
//  P5 o mapa seguinte leva aprovadas;
//  P6 o ADM recebe, o rascunho enviado sai com as fotos e o Atualizar publica Gestao/mapa.json;
//  P7 o técnico baixa e vê o código novo na árvore, sob o pai, com o pino;
//  P8 variante sem receptor novo (GET sem cadastro): Enviar diz que precisa da v8; Baixar ou compartilhar → Abrir arquivos → mesmo resultado;
//  P9 juiz P3.1: o pai do N<k> sai do cadastro antes do passo 1; o passo 1 o deixa de fora; o passo 2 fecha com a confirmação; o mapa leva fora:{id:[N<k>]}
//     (não aprovadas) e o ADM recebe o N<k>, o pino e a foto de volta no rascunho, com o aviso; Desfazer tira.
//  P10 juiz 2: a resposta da proposta.json se perde e a plataforma fecha com o N<k> de fora: ele volta com pino e foto; o aviso diz que o de cima saiu do
//      cadastro e o ADM escolhe outro; a reenviada (mesmo N<k>, outro id) passa nos passos 1 e 2 sem equipamento, pino ou foto repetidos; a foto de
//      equipamento fora do cadastro fica no celular, com aviso (fotosFora);
//  P11 juiz 2: aprovada com foto de equipamento fora do cadastro: o celular guarda a foto, avisa, Baixar entrega e Apagar (com confirmação) tira.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process'), { devices } = require('playwright');
const abrirPasta = require('./pasta-ficticia.cjs');
const { receptorCad } = require('../receptor-cad-sim.cjs');
const { sha, arquivos, baseLinha, cadastro, portal, linha, cadNaLinha, propostas } = require('./cad-passo2-ajuda.cjs');
const quadro = require('./quadro-pronto.cjs');
const ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-CADPAP/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const RVn = r => r ? r.mudancas.posicoes.length + r.mudancas.novos.length + r.mudancas.fotos.length : 0;
const SUBST = 'roda contra o substituto testes/receptor-cad-sim.cjs (contrato docs/receptor-v8-cadastro.md): o receptor v8 real ainda não está na main';

abrirPasta('portal', 'Módulo Administração', async (_adm, p, erros) => {
  p.removeAllListeners('dialog'); p.on('dialog', d => d.accept());
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-pap-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq, 'utf8');
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const R = receptorCad({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), S = { v6: false, perde: false }, errC = [], externos = [], ctxs = [];
  /* um celular: ADM (grava) ou técnico (só lê o Gestao/); S.v6 = o receptor responde como o v6 (sem Cadastro/) */
  const celular = async adm => {
    const ctx = await p.context().browser().newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); ctxs.push(ctx);
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
    await ctx.route(URL_RX + '*', async r => { const q = r.request(); let j;
      try { if (q.method() === 'GET') { j = R.get(); if (S.v6) { j = { ...j, v: 6 }; delete j.cadastro; } }
        else { const o = JSON.parse(q.postData()); j = S.v6 && o.acao === 'cadEnviar' ? { ok: false, erro: 'ação desconhecida' } : R.post(o);
          if (S.perde && o.nome === 'proposta.json') return r.abort('failed'); } }   /* S.perde: a proposta.json chega ao Drive e a resposta se perde */
      catch (e) { return r.abort('failed'); }
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    await ctx.addInitScript(([u, adm]) => {
      window.__share = []; navigator.canShare = () => true;
      navigator.share = async d => { const L = []; for (const f of d.files) { const u8 = new Uint8Array(await f.arrayBuffer()); let s = ''; for (const x of u8) s += String.fromCharCode(x); L.push({ nome: f.name, tipo: f.type, b64: btoa(s) }); } window.__share.push(L); };
      window.VAC_LINHA_PLANTA = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>';
      if (localStorage.getItem('teste.ini')) return; localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.instalado', '1');
      localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-11-14T00:00:00Z', adms: ['9099'] }));
      if (adm) { localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true })); localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '9099'); }
      else { localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); }
    }, [{ url: URL_RX, grava: GRAVA, le: LE }, adm]);
    const c = await ctx.newPage(); c.on('pageerror', e => errC.push(e.message)); c.on('dialog', d => d.accept());
    await c.goto('http://127.0.0.1:' + srv.address().port + '/Linha.html'); await c.waitForFunction(() => window.VAC_LINHA_QR && window.VAC_GESTAO); return c; };
  const abreCad = async c => { await c.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await c.locator('#bkDepois').count()) await c.click('#bkDepois');
    await c.click('[data-m="cad"]'); await c.locator('#cadCab').waitFor({ timeout: 8000 }); await c.evaluate(() => window.VAC_CAD_RASC && window.VAC_CAD_RASC.pronto); };
  const ficha = async (c, cod) => { await c.evaluate(cod => { location.hash = '#eq=' + encodeURIComponent(cod); }, cod); await c.locator('#cadCod').waitFor(); await c.waitForFunction(cod => document.querySelector('#cadCod').textContent.trim() === cod, cod); };
  const rasc = c => c.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'));
  const enviadas = c => c.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]'));
  const fotoUI = async (c, cod, cor) => { await ficha(c, cod);
    const b64 = await c.evaluate(async cor => { const v = document.createElement('canvas'); v.width = 96; v.height = 72; const g = v.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 96, 72); g.fillStyle = '#fff'; g.fillRect(8, 8, 30, 20);
      const u = new Uint8Array(await (await new Promise(res => v.toBlob(res, 'image/jpeg', 0.9))).arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, cor);
    const n0 = ((await rasc(c)) || { mudancas: { fotos: [] } }).mudancas.fotos.length, ch = c.waitForEvent('filechooser'); await c.locator('#cadGaleria').click();
    await (await ch).setFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }); await c.locator('#cadMk #cadMkImg').waitFor(); await c.click('#cadMkOk');
    await c.waitForFunction(n => ((JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null') || { mudancas: { fotos: [] } }).mudancas.fotos.length) === n + 1, n0);
    return (await rasc(c)).mudancas.fotos.at(-1); };
  const filhoUI = async (c, pai, nome) => { await ficha(c, pai); await c.click('#cadFilho'); await c.locator('#cadFilhoF').waitFor(); assert.equal(await c.locator('#cadFilhoP').inputValue(), pai);
    await c.fill('#cadFilhoN', nome); await c.click('#cadFilhoOk'); await c.locator('#cadFilhoF').waitFor({ state: 'detached' }); return (await rasc(c)).mudancas.novos.at(-1).prov; };
  const inicio = async c => { await c.evaluate(() => { location.hash = '#inicio'; }); await c.locator('#cadRasc').waitFor(); };
  const envSt = (c, re) => c.waitForFunction(s => new RegExp(s).test((document.querySelector('#cadEnvSt') || {}).textContent || ''), re.source, { timeout: 60000 }).then(() => c.locator('#cadEnvSt').innerText());
  /* Importações › 07 (Administração) pelo caminho de quem usa; permissão do assunto como em cad-passo2-ajuda (a permissão real do passo 1 é provada em cad-aprovar-adm) */
  const imp07 = async () => { await p.evaluate(() => { location.hash = '#/importacoes'; }); await p.locator('.import-row').first().waitFor({ timeout: 30000 });
    await p.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const f = await quadro(p, 'Módulo Administração'); await f.waitForSelector('#impCel', { timeout: 30000 });
    await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.podeEditarAssunto = s => Cad.podeEditar(typeof s === 'boolean' ? s : true); Cad.nivelAssunto = () => 'editar'; Lock.ok = () => true; ImpCel.msg = ''; App.render(); }); return f; };
  const passo1UI = async (f, id) => { const k = 'linha-cadastro-proposta:' + id; await f.locator(`[data-iccad="${k}"]`).waitFor(); await f.click(`[data-iccad="${k}"]`); await f.waitForSelector('#cp1Tab');
    await f.click('#cp1Ok'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cp1Res').innerText), null, { timeout: 30000 });
    await f.locator('#coreModal.on').getByRole('button', { name: /^(×|Fechar)/ }).first().click(); await f.locator('#coreModal.on').waitFor({ state: 'detached' });   /* fecha como quem usa */
    const c = await cadastro(p); return c.equipamentos.filter(e => e.propostaCel && e.propostaCel.id === id); };
  /* passo 2 em Configuração › Propostas de cadastro: Revisar a proposta (quando a lista aparece), Aprovar e Fechar */
  const passo2UI = async (id, n) => { const f = await linha(p); await cadNaLinha(f, id, n); await propostas(p, f);
    const k = 'linha-cadastro-proposta:' + id; await f.waitForFunction(k => !!document.getElementById('cdLinhas') || !!document.querySelector(`[data-cdrev="${k}"]`), k, { timeout: 30000 });
    if (await f.locator(`[data-cdrev="${k}"]`).count()) await f.click(`[data-cdrev="${k}"]`);
    await f.waitForFunction(id => !!document.getElementById('cdLinhas') && document.querySelector('#cdCaixa h3').textContent.includes(id), id, { timeout: 30000 });
    await f.click('#cdAprovar'); await f.waitForFunction(() => /Gravado/.test(document.getElementById('cdRes').innerText), null, { timeout: 60000 });
    await f.click('#cdCaixa [data-cdfecha]'); await f.locator('#cdCaixa').waitFor({ state: 'detached' }); return f; };
  /* o relógio da plataforma anda poucos minutos: a sessão fictícia da pasta-ficticia vale 1 h a partir das 12:00 */
  const mapaNovo = async quando => { await p.clock.setFixedTime(new Date(quando)); const f = await linha(p); return f.evaluate(() => JSON.parse(JSON.stringify(MapaEnv.pacote()))); };
  try {
    // P1 · a Linha 360° gera o mapa; o ADM recebe
    const M1 = await mapaNovo('2026-11-15T12:00:00Z');
    assert.equal(M1.a, 'linha-mapa'); assert.ok(M1.arv && M1.arv.length && M1.pontos.length, 'mapa com árvore e pontos'); assert.ok(!('aprovadas' in M1), 'nenhuma aprovada ainda');
    const pt = M1.pontos.find(q => q.eqs.length), pai = pt.eqs[0], nomePai = M1.arv.find(a => a.c === pai).n;
    const A = await celular(true); await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M1); await abreCad(A);
    assert.equal((await A.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')))).id, M1.id);
    ok('P1 a Linha 360° gera o mapa (' + M1.pontos.length + ' pontos, ' + M1.arv.length + ' equipamentos) e o ADM recebe');

    // P2 · o ADM mexe e envia ao Drive
    console.log('P2 ' + SUBST);
    await A.evaluate(([id, x, y]) => window.VAC_CAD_RASC.mover(id, x, y), [pt.id, +(pt.x + 2).toFixed(2), +(pt.y + 2).toFixed(2)]);
    const N1 = await filhoUI(A, pai, 'Esteira fictícia de campo'); assert.equal(N1, 'N1');
    await A.evaluate(() => window.VAC_CAD_RASC.pino('N1', 62.5, 41.25));
    const F1 = await fotoUI(A, pai, '#1f6fe0'), F2 = await fotoUI(A, 'N1', '#14804a');
    assert.ok(F1.nome.startsWith(pai.replace(/[^\p{L}\p{N}_.\-]+/gu, '-') + '_') && F2.nome.startsWith('N1_Esteira-ficticia-de-campo_'), 'nomes do nomeFoto: ' + F1.nome + ' · ' + F2.nome);
    const r1 = await rasc(A); await inicio(A); await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar');
    assert.match(await envSt(A, /Enviado ao Drive|Não|não/), /^Enviado ao Drive: 2 fotos e a proposta /);
    const pastaDrive = R.pasta('Cadastro/' + r1.id), nomesDrive = pastaDrive.arquivos.filter(a => !a.lixo).map(a => a.nome);
    assert.deepEqual(nomesDrive, [F1.nome, F2.nome, 'proposta.json'], 'Cadastro/<id>/ com proposta.json por último');
    assert.equal(await rasc(A), null, 'congelada'); assert.equal((await enviadas(A))[0].id, r1.id);
    ok('P2 o ADM move o pino, propõe N1, põe o pino dele, tira 2 fotos e envia ao Drive');

    // P3 · Importações › 07 › Abrir pasta com a pasta do Drive
    const dir = path.join(tmp, 'Cadastro', r1.id); fs.mkdirSync(dir, { recursive: true });
    for (const n of nomesDrive) fs.writeFileSync(path.join(dir, n), R.bytes('Cadastro/' + r1.id + '/' + n));
    let f = await imp07(); await f.setInputFiles('#icPasta', path.join(tmp, 'Cadastro')); await f.waitForSelector('#icOk');
    assert.match(await f.locator('#icTab').innerText(), /Cadastro · proposta[\s\S]*1 novos · 2 posições · 2 fotos \(faltam 0\)/i);
    ok('P3 a pasta do Drive entra pela Importações › 07 › Abrir pasta: 1 novo, 2 posições, 2 fotos, nenhuma faltando');

    // P4 · passo 1 e passo 2
    const novos1 = await passo1UI(f, r1.id); assert.equal(novos1.length, 1); const COD = novos1[0].codigo;
    assert.deepEqual([novos1[0].pai, novos1[0].nome, novos1[0].papel, novos1[0].ativo, novos1[0].propostaCel], [pai, 'Esteira fictícia de campo', 'equipamento', true, { id: r1.id, prov: 'N1' }]);
    await passo2UI(r1.id, 1);
    const b = await baseLinha(p), mov = b.pontos.find(q => String(q.id) === String(pt.id)), comCod = b.pontos.filter(q => q.ativo !== false && (q.equipamentos || []).map(String).includes(COD));
    assert.deepEqual([+mov.x, +mov.y].map(v => +v.toFixed(2)), [+(pt.x + 2).toFixed(2), +(pt.y + 2).toFixed(2)].map(v => +(+v).toFixed(2)), 'o ponto movido');
    assert.equal(comCod.length, 1, 'um ponto com o código novo'); assert.deepEqual([+comCod[0].x, +comCod[0].y], [62.5, 41.25]);
    const IM = await arquivos(p), ks = Object.keys(IM);
    assert.ok(ks.some(k => k.endsWith('/' + F1.nome) && IM[k] === F1.sha256), 'a foto do pai em IMAGENS/Linha: ' + ks.join(' | '));
    const F2dest = F2.nome.replace(/^N1_/, COD + '_'); assert.ok(ks.some(k => k.startsWith(COD + ' ') && k.endsWith('/' + F2dest) && IM[k] === F2.sha256), 'a foto do N1 chega como ' + F2dest + ': ' + ks.join(' | '));
    ok('P4 passo 1 cria ' + COD + ' sob ' + pai + '; passo 2 aplica o ponto movido, o pino e as 2 fotos (N1_ vira ' + COD + '_)');

    // P5 · o mapa seguinte leva aprovadas
    const M2 = await mapaNovo('2026-11-15T12:05:00Z');
    assert.deepEqual(M2.aprovadas, [r1.id]); assert.ok(M2.arv.some(a => a.c === COD && a.p === pai), 'a árvore leva o código novo sob o pai');
    assert.ok(M2.pontos.some(q => q.eqs.includes(COD)), 'o pino do código novo no mapa');
    ok('P5 o mapa seguinte leva aprovadas [' + r1.id + '] e o ' + COD + ' com o pino');

    // P6 · o ADM recebe, limpa a enviada e publica
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M2); await A.reload(); await abreCad(A);
    await A.waitForFunction(() => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').length);
    await A.waitForFunction(id => window.VAC_CAD_RASC.idb.chaves().then(k => !k.some(x => x.startsWith(id + '/'))), r1.id);
    await A.evaluate(() => VAC_GESTAO.atualizar()); const pub = R.json('Gestao/mapa.json');
    assert.equal(pub.id, M2.id, 'Gestao/mapa.json publicado'); assert.ok(pub.arv.some(a => a.c === COD), 'com o código novo');
    ok('P6 o ADM recebe o mapa: a enviada aprovada sai com as fotos; Atualizar publica Gestao/mapa.json');

    // P7 · o técnico baixa e vê o código novo
    const T = await celular(false); await T.evaluate(() => VAC_GESTAO.atualizar());
    assert.equal((await T.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa') || 'null'))).id, M2.id, 'o técnico baixou o mapa');
    await abreCad(T); await ficha(T, COD); const tx = await T.locator('main, body').first().innerText();
    assert.match(tx, /Esteira fictícia de campo/); assert.match(tx, /Ponto \d+/, 'com o pino: ' + tx.slice(0, 400));
    assert.equal(await T.locator('#cadFilho, #cadFoto, #cadEnviar').count(), 0, 'o técnico só consulta');
    await ficha(T, pai); assert.match(await T.locator('#cadFilhos').innerText(), new RegExp(COD), 'o filho aparece sob o pai');
    ok('P7 o técnico baixa o mapa e vê ' + COD + ' na árvore, sob ' + pai + ', com o pino');

    // P8 · variante sem receptor novo
    S.v6 = true; await A.evaluate(() => localStorage.removeItem('linha.bk.cap'));
    const N2 = await filhoUI(A, COD, 'Motor fictício de campo'); assert.ok(/^N\d+$/.test(N2));
    await A.evaluate(p => window.VAC_CAD_RASC.pino(p, 70, 70), N2); const F3 = await fotoUI(A, N2, '#b26f00');
    const r2 = await rasc(A); await inicio(A); await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar');
    assert.match(await envSt(A, /versão 8|Não/), /precisa da versão 8/); assert.equal(R.pasta('Cadastro/' + r2.id), null, 'nada no Drive');
    await A.click('#cadBaixar'); await envSt(A, /compartilhad/); const sh = (await A.evaluate(() => window.__share)).at(-1);
    assert.deepEqual(sh.map(x => x.nome), ['proposta.json', F3.nome]); assert.equal(await rasc(A), null, 'congelada');
    f = await imp07(); await f.setInputFiles('#icArq', sh.map(x => ({ name: x.nome, mimeType: x.tipo, buffer: Buffer.from(x.b64, 'base64') })));
    await f.waitForFunction(() => document.getElementById('icRes').innerText.trim());
    assert.match(await f.locator('#icTab').innerText(), /1 novos · 1 posições · 1 fotos \(faltam 0\)/i);
    const novos2 = await passo1UI(f, r2.id); assert.equal(novos2.length, 1); const COD2 = novos2[0].codigo; assert.equal(novos2[0].pai, COD, 'neto sob o código do passo anterior');
    await passo2UI(r2.id, 1);
    const IM2 = await arquivos(p), F3dest = F3.nome.replace(new RegExp('^' + N2 + '_'), COD2 + '_');
    assert.ok(Object.keys(IM2).some(k => k.startsWith(COD2 + ' ') && k.endsWith('/' + F3dest) && IM2[k] === sha(Buffer.from(sh[1].b64, 'base64'))), 'a foto chega como ' + F3dest);
    const M3 = await mapaNovo('2026-11-15T12:10:00Z'); assert.ok(M3.aprovadas.includes(r2.id)); assert.ok(M3.arv.some(a => a.c === COD2 && a.p === COD));
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M3); await A.reload(); await abreCad(A);
    await A.waitForFunction(() => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').length);
    await A.evaluate(() => VAC_GESTAO.atualizar()); await T.evaluate(() => VAC_GESTAO.atualizar()); await T.reload(); await abreCad(T); await ficha(T, COD2);
    const tx2 = await T.locator('main, body').first().innerText(); assert.match(tx2, /Motor fictício de campo/); assert.match(tx2, /Ponto \d+/);
    ok('P8 sem o receptor novo: Enviar diz que precisa da versão 8; Baixar ou compartilhar → Abrir arquivos → passo 1 e 2 → o técnico vê ' + COD2);

    // P9 · juiz P3.1: o passo 1 deixa de fora o N<k> cujo pai saiu do cadastro; a plataforma fecha sem ele (com confirmação) e o celular o recebe de volta
    S.v6 = false;
    const Q = M3.arv.find(a => ![pai, COD, COD2].includes(a.c) && !M3.arv.some(b => b.p === a.c) && !/^LINHA$/.test(a.c)).c;
    const N3 = await filhoUI(A, Q, 'Bomba fictícia sem pai'); await A.evaluate(p => window.VAC_CAD_RASC.pino(p, 22.5, 33.75), N3); const F4 = await fotoUI(A, N3, '#6b4fbb');
    const r3 = await rasc(A); await inicio(A); await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar');
    assert.match(await envSt(A, /Enviado ao Drive|Não|não/), /^Enviado ao Drive: 1 foto/);
    const dir3 = path.join(tmp, 'Cadastro3', r3.id); fs.mkdirSync(dir3, { recursive: true });
    for (const n of R.pasta('Cadastro/' + r3.id).arquivos.filter(a => !a.lixo).map(a => a.nome)) fs.writeFileSync(path.join(dir3, n), R.bytes('Cadastro/' + r3.id + '/' + n));
    f = await imp07();
    await f.evaluate(async q => { Cad.mod = 0; await Cad.ler(); return Cad.confirmar(Cad.ops([{ acao: 'inativação', tipo: 'equipamentos', codigo: q, mudancas: { ativo: { antes: true, depois: false } }, motivo: 'teste: o pai sai do cadastro' }]), 'ok'); }, Q);
    assert.equal((await cadastro(p)).equipamentos.find(e => e.codigo === Q).ativo, false, Q + ' desativado');
    await f.setInputFiles('#icPasta', path.join(tmp, 'Cadastro3')); await f.waitForSelector('#icOk');
    { const k = 'linha-cadastro-proposta:' + r3.id; await f.locator(`[data-iccad="${k}"]`).waitFor(); await f.click(`[data-iccad="${k}"]`); await f.waitForSelector('#cp1Tab');
      assert.match(await f.locator('#cp1Tab').innerText(), new RegExp(N3 + '[\\s\\S]*De fora[\\s\\S]*pai desativado', 'i'));
      await f.click('#cp1Ok'); await f.waitForFunction(() => /Passo 1 gravado/.test(document.getElementById('cp1Res').innerText), null, { timeout: 30000 });
      assert.match(await f.locator('#cp1Res').innerText(), new RegExp('Ficaram de fora: ' + N3));
      await f.locator('#coreModal.on').getByRole('button', { name: /^(×|Fechar)/ }).first().click(); await f.locator('#coreModal.on').waitFor({ state: 'detached' });
      assert.deepEqual((await cadastro(p)).equipamentos.filter(e => e.propostaCel && e.propostaCel.id === r3.id), [], 'o passo 1 não cria nada'); }
    { const g = await linha(p); await propostas(p, g); const k = 'linha-cadastro-proposta:' + r3.id;
      await g.waitForFunction(k => !!document.getElementById('cdLinhas') || !!document.querySelector(`[data-cdrev="${k}"]`), k, { timeout: 30000 });
      if (await g.locator(`[data-cdrev="${k}"]`).count()) await g.click(`[data-cdrev="${k}"]`);
      await g.waitForSelector('#cdFora1'); assert.match(await g.locator('#cdLinhas tr[data-cdl="novo:0"]').innerText(), new RegExp('o passo 1 deixou ' + N3 + ' de fora: pai desativado'));
      await g.check('#cdSemFora1'); await g.click('#cdAprovar'); await g.waitForFunction(() => /Gravado\./.test(document.getElementById('cdRes').innerText), null, { timeout: 60000 });
      await g.click('#cdCaixa [data-cdfecha]'); await g.locator('#cdCaixa').waitFor({ state: 'detached' }); }
    const M4 = await mapaNovo('2026-11-15T12:15:00Z');
    assert.deepEqual(M4.fora, { [r3.id]: [N3] }, 'o mapa leva o que ficou de fora'); assert.ok(!M4.aprovadas.includes(r3.id), 'e não a põe em aprovadas');
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M4);
    assert.deepEqual((await A.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')))).fora, { [r3.id]: [N3] }, 'o celular guarda o fora do mapa');
    await A.reload(); await abreCad(A);
    await A.waitForFunction(id => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === id), r3.id);
    const r4 = await rasc(A); assert.ok(r4 && r4.id !== r3.id, 'um rascunho com outro id');
    assert.deepEqual(r4.mudancas.novos.map(v => [v.prov, v.nome, v.pai]), [[N3, 'Bomba fictícia sem pai', Q]], N3 + ' volta ao rascunho');
    assert.deepEqual(r4.mudancas.posicoes, [{ eq: N3, para: { x: 22.5, y: 33.75 } }], 'com o pino'); assert.deepEqual(r4.mudancas.fotos.map(f => f.nome), [F4.nome], 'e a foto');
    const ch4 = await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves());
    assert.ok(ch4.includes(r4.id + '/' + F4.nome) && !ch4.some(k => k.startsWith(r3.id + '/')), 'o arquivo da foto passa para o rascunho: ' + ch4.join(' | '));
    await inicio(A); assert.match(await A.locator('#cadRasc [data-voltou]').innerText(), new RegExp(N3 + ' · Bomba fictícia sem pai: a plataforma fechou a proposta ' + r3.id + ' sem ele'));
    await A.click('#cadDesfazer'); await A.click('#cadDesfazer'); await A.click('#cadDesfazer');
    assert.equal(RVn(await rasc(A)), 0, 'Desfazer tira o que voltou'); assert.equal(await A.locator('#cadRasc [data-voltou]').count(), 0, 'e o aviso sai');
    ok('P9 o passo 1 deixa ' + N3 + ' de fora (pai ' + Q + ' desativado); a plataforma fecha com confirmação; o mapa leva fora e o ADM recebe ' + N3 + ', o pino e a foto de volta no rascunho');

    // P10 · juiz 2 (P3-1, P3-2, P2): a resposta da proposta.json se perde; a plataforma fecha com o N<k> de fora (pai desativado) e uma foto de equipamento
    // fora do cadastro; o celular devolve o N<k> com pino e foto, avisa que o de cima saiu, o ADM escolhe outro e reenvia; a foto fora fica com aviso
    const folhas = M4.arv.filter(a => ![pai, COD, COD2, Q].includes(a.c) && !M4.arv.some(b => b.p === a.c) && !/^LINHA$/.test(a.c)).map(a => a.c);
    const Q2 = folhas[0]; assert.ok(Q2, 'uma folha no cadastro fictício');
    /* dois códigos que o mapa do celular ainda tem e o cadastro não (saíram do cadastro depois do mapa): as fotos deles a plataforma não guarda */
    const Q3 = 'EQX91', Q5 = 'EQX92';
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...M4, id: M4.id + 'x', arv: [...M4.arv, { c: Q3, n: 'Peça fictícia que saiu do cadastro', p: pai }, { c: Q5, n: 'Outra peça fictícia que saiu', p: pai }] });
    await A.reload(); await abreCad(A);
    const N5 = await filhoUI(A, Q2, 'Válvula fictícia reenviada'); await A.evaluate(p => window.VAC_CAD_RASC.pino(p, 44.5, 55.25), N5);
    const F5 = await fotoUI(A, N5, '#0b7285'), F6 = await fotoUI(A, Q3, '#c2255c'), r5 = await rasc(A);
    S.perde = true; await inicio(A); await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar');
    assert.match(await envSt(A, /Não enviou|Enviado/), /^Não enviou, tente de novo/); S.perde = false;
    assert.equal((await rasc(A)).id, r5.id, 'sem a resposta o rascunho não congela'); assert.equal((await enviadas(A)).length, 0);
    assert.equal((await A.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviando')))).proposta, true, 'a proposta.json ficou sem resposta');
    const dir5 = path.join(tmp, 'Cadastro5', r5.id); fs.mkdirSync(dir5, { recursive: true });
    const nomes5 = R.pasta('Cadastro/' + r5.id).arquivos.filter(a => !a.lixo).map(a => a.nome); assert.ok(nomes5.includes('proposta.json'), 'mas a proposta chegou ao Drive');
    for (const n of nomes5) fs.writeFileSync(path.join(dir5, n), R.bytes('Cadastro/' + r5.id + '/' + n));
    f = await imp07();
    await f.evaluate(async Q => { Cad.mod = 0; await Cad.ler(); return Cad.confirmar(Cad.ops(Q.map(q => ({ acao: 'inativação', tipo: 'equipamentos', codigo: q, mudancas: { ativo: { antes: true, depois: false } }, motivo: 'teste: sai do cadastro' }))), 'ok'); }, [Q2]);
    await f.setInputFiles('#icPasta', path.join(tmp, 'Cadastro5')); await f.waitForSelector('#icOk');
    { const k = 'linha-cadastro-proposta:' + r5.id; await f.locator(`[data-iccad="${k}"]`).waitFor(); await f.click(`[data-iccad="${k}"]`); await f.waitForSelector('#cp1Tab');
      await f.click('#cp1Ok'); await f.waitForFunction(() => /Passo 1 gravado/.test(document.getElementById('cp1Res').innerText), null, { timeout: 30000 });
      await f.locator('#coreModal.on').getByRole('button', { name: /^(×|Fechar)/ }).first().click(); await f.locator('#coreModal.on').waitFor({ state: 'detached' }); }
    { const g = await linha(p); await propostas(p, g); const k = 'linha-cadastro-proposta:' + r5.id;
      await g.waitForFunction(k => !!document.getElementById('cdLinhas') || !!document.querySelector(`[data-cdrev="${k}"]`), k, { timeout: 30000 });
      if (await g.locator(`[data-cdrev="${k}"]`).count()) await g.click(`[data-cdrev="${k}"]`);
      await g.waitForSelector('#cdFora1'); await g.check('#cdSemFora1'); await g.click('#cdAprovar'); await g.waitForFunction(() => /Gravado\./.test(document.getElementById('cdRes').innerText), null, { timeout: 60000 });
      await g.click('#cdCaixa [data-cdfecha]'); await g.locator('#cdCaixa').waitFor({ state: 'detached' }); }
    const M5 = await mapaNovo('2026-11-15T12:20:00Z'); 
    assert.deepEqual(M5.fora[r5.id], [N5], 'fora leva o N<k>'); assert.deepEqual(M5.fotosFora[r5.id], [F6.nome], 'fotosFora leva só a foto do equipamento fora do cadastro');
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M5); assert.deepEqual((await A.evaluate(() => JSON.parse(localStorage.getItem('linha.mapa')))).fotosFora, { [r5.id]: [F6.nome] }, 'o celular guarda fotosFora');
    await A.reload(); await abreCad(A);
    const r6 = await rasc(A); assert.ok(r6 && r6.id !== r5.id, 'a proposta sem resposta virou enviada e o N<k> volta num rascunho novo');
    assert.deepEqual(r6.mudancas.novos.map(v => [v.prov, v.pai]), [[N5, Q2]]); assert.deepEqual(r6.mudancas.posicoes, [{ eq: N5, para: { x: 44.5, y: 55.25 } }]);
    assert.deepEqual(r6.mudancas.fotos.map(x => x.nome), [F5.nome], 'com a foto dele (a do ' + Q3 + ' não volta)');
    assert.equal(await A.evaluate(() => localStorage.getItem('linha.cad.enviando')), null, 'o envio pendente sai'); assert.deepEqual(await enviadas(A), []);
    let ch = await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves());
    assert.deepEqual(ch.filter(k => k.startsWith(r5.id + '/')), [r5.id + '/' + F6.nome], 'a foto que a plataforma não guardou fica no celular'); assert.ok(ch.includes(r6.id + '/' + F5.nome));
    await inicio(A);
    assert.match(await A.locator(`#cadRasc [data-fotofora="${r5.id}"]`).innerText(), new RegExp('1 foto que a plataforma não guardou na proposta ' + r5.id + '[\\s\\S]*' + F6.nome.replace(/\./g, '\\.')));
    assert.match(await A.locator('#cadRascLista').innerText(), new RegExp(N5 + ' · Válvula fictícia reenviada \\(abaixo de ' + Q2 + '\\) · o equipamento de cima \\(' + Q2 + '\\) não está mais no cadastro'));
    assert.match(await A.locator('#cadBloq').innerText(), new RegExp('Antes de enviar, escolha outro equipamento de cima para ' + N5 + ' \\(Válvula fictícia reenviada\\): o equipamento de cima \\(' + Q2 + '\\) não está mais no cadastro'));
    assert.ok(await A.locator('#cadEnviar').isDisabled() && await A.locator('#cadBaixar').isDisabled(), 'juiz 3: o envio espera a troca do pai');
    await ficha(A, N5); await A.locator('#cadPaiFora').waitFor(); assert.match(await A.locator('#cadPaiFora').innerText(), new RegExp('O equipamento de cima \\(' + Q2 + '\\) não está mais no cadastro'));
    const opc = await A.locator('#cadPaiP option').evaluateAll(o => o.map(x => x.value)); assert.ok(!opc.includes(Q2) && !opc.includes(N5) && opc.includes(pai), 'escolhe na árvore, sem o que saiu nem ele mesmo');
    await A.selectOption('#cadPaiP', pai); await A.click('#cadPaiOk'); await A.locator('#cadPaiFora').waitFor({ state: 'detached' });
    assert.deepEqual((await rasc(A)).mudancas.novos.map(v => [v.prov, v.pai]), [[N5, pai]], 'o ADM trocou o de cima sem Desfazer');
    await inicio(A); assert.doesNotMatch(await A.locator('#cadRascLista').innerText(), /não está mais no cadastro/);
    await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar'); assert.match(await envSt(A, /Enviado ao Drive|Não|não/), /^Enviado ao Drive: 1 foto/);
    const dir6 = path.join(tmp, 'Cadastro6', r6.id); fs.mkdirSync(dir6, { recursive: true });
    for (const n of R.pasta('Cadastro/' + r6.id).arquivos.filter(a => !a.lixo).map(a => a.nome)) fs.writeFileSync(path.join(dir6, n), R.bytes('Cadastro/' + r6.id + '/' + n));
    f = await imp07(); await f.setInputFiles('#icPasta', path.join(tmp, 'Cadastro6')); await f.waitForSelector('#icOk');
    const novos6 = await passo1UI(f, r6.id); assert.deepEqual(novos6.map(e => [e.pai, e.nome, e.propostaCel]), [[pai, 'Válvula fictícia reenviada', { id: r6.id, prov: N5 }]], 'o passo 1 da reenviada cria sob o de cima novo');
    const c6 = await cadastro(p); assert.equal(c6.equipamentos.filter(e => e.nome === 'Válvula fictícia reenviada').length, 1, 'sem equipamento repetido'); const COD5 = novos6[0].codigo;
    await passo2UI(r6.id, 1);
    const IM6 = await arquivos(p); assert.equal(Object.values(IM6).filter(s => s === F5.sha256).length, 1, 'a foto do ' + N5 + ' entra uma vez: ' + Object.keys(IM6).join(' | '));
    assert.ok(Object.keys(IM6).some(k => k.startsWith(COD5 + ' ') && IM6[k] === F5.sha256)); assert.ok(!Object.values(IM6).includes(F6.sha256), 'a do equipamento fora do cadastro não entra');
    assert.equal((await baseLinha(p)).pontos.filter(q => q.ativo !== false && (q.equipamentos || []).map(String).includes(COD5)).length, 1, 'um pino só');
    ok('P10 resposta perdida e fechada com ' + N5 + ' de fora: o celular devolve ' + N5 + ' com pino e foto, avisa que ' + Q2 + ' saiu; o ADM escolhe ' + pai + ' e reenvia; passo 1 e 2 sem repetir; a foto do ' + Q3 + ' fica no celular com aviso');

    // P11 · juiz 2 (P2): proposta aprovada com uma foto de equipamento fora do cadastro (só o mapa do celular ainda tem o código): o celular guarda, avisa, Baixar entrega e Apagar (com confirmação) tira
    const M6 = await mapaNovo('2026-11-15T12:22:00Z'); assert.ok(M6.aprovadas.includes(r6.id)); assert.ok(!(M6.fotosFora || {})[r6.id], 'a reenviada não tem foto de fora');
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...M6, arv: [...M6.arv, { c: Q5, n: 'Outra peça fictícia que saiu', p: pai }] }); await A.reload(); await abreCad(A);
    await A.waitForFunction(id => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === id), r6.id);
    assert.ok((await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves())).includes(r5.id + '/' + F6.nome), 'a foto fora da outra proposta continua');
    const F7 = await fotoUI(A, Q5, '#5f3dc4'), r7 = await rasc(A); await inicio(A); await A.locator('#cadEnviar:not([disabled])').waitFor(); await A.click('#cadEnviar');
    assert.match(await envSt(A, /Enviado ao Drive|Não|não/), /^Enviado ao Drive: 1 foto/);
    const dir7 = path.join(tmp, 'Cadastro7', r7.id); fs.mkdirSync(dir7, { recursive: true });
    for (const n of R.pasta('Cadastro/' + r7.id).arquivos.filter(a => !a.lixo).map(a => a.nome)) fs.writeFileSync(path.join(dir7, n), R.bytes('Cadastro/' + r7.id + '/' + n));
    f = await imp07(); await f.setInputFiles('#icPasta', path.join(tmp, 'Cadastro7')); await f.waitForSelector('#icOk');
    { const k = 'linha-cadastro-proposta:' + r7.id; await f.locator(`[data-iccad="${k}"]`).waitFor(); await f.click(`[data-iccad="${k}"]`); await f.waitForSelector('#cp1Tab');
      await f.click('#cp1Ok'); await f.waitForFunction(() => /Passo 1 gravado/.test(document.getElementById('cp1Res').innerText), null, { timeout: 30000 });
      await f.locator('#coreModal.on').getByRole('button', { name: /^(×|Fechar)/ }).first().click(); await f.locator('#coreModal.on').waitFor({ state: 'detached' }); }
    { const g = await linha(p); await cadNaLinha(g, r7.id, 0); await propostas(p, g); const k = 'linha-cadastro-proposta:' + r7.id;
      await g.waitForFunction(k => !!document.getElementById('cdLinhas') || !!document.querySelector(`[data-cdrev="${k}"]`), k, { timeout: 30000 });
      if (await g.locator(`[data-cdrev="${k}"]`).count()) await g.click(`[data-cdrev="${k}"]`);
      await g.waitForSelector('#cdLinhas'); assert.match(await g.locator('#cdLinhas').innerText(), new RegExp(F7.nome.replace(/\./g, '\\.'))); await g.click('#cdAprovar');
      await g.waitForFunction(() => /Gravado\./.test(document.getElementById('cdRes').innerText), null, { timeout: 60000 });
      assert.match(await g.locator('#cdLinhas').innerText(), /equipamento fora do cadastro/);
      await g.click('#cdCaixa [data-cdfecha]'); await g.locator('#cdCaixa').waitFor({ state: 'detached' }); }
    const M7 = await mapaNovo('2026-11-15T12:25:00Z'); assert.ok(M7.aprovadas.includes(r7.id)); assert.deepEqual(M7.fotosFora[r7.id], [F7.nome]);
    await A.evaluate(m => VAC_LINHA_QR.aplicar(m), M7); await A.reload(); await abreCad(A);
    await A.waitForFunction(id => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').some(x => x.id === id), r7.id);
    ch = await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves()); assert.ok(ch.includes(r7.id + '/' + F7.nome), 'aprovada: a foto fora do cadastro fica no celular');
    await inicio(A); const av = A.locator(`#cadRasc [data-fotofora="${r7.id}"]`); assert.match(await av.innerText(), new RegExp(F7.nome.replace(/\./g, '\\.')));
    await av.locator('[data-ffbaixa]').click(); await A.waitForFunction(n => (window.__share.at(-1) || []).some(x => x.nome === n), F7.nome);
    const sh7 = (await A.evaluate(() => window.__share)).at(-1); assert.deepEqual(sh7.map(x => x.nome), [F7.nome]); assert.equal(sha(Buffer.from(sh7[0].b64, 'base64')), F7.sha256, 'Baixar entrega a foto');
    let perg = ''; A.removeAllListeners('dialog'); A.once('dialog', d => { perg = d.message(); d.dismiss(); });
    await A.locator(`#cadRasc [data-fotofora="${r7.id}"] [data-ffapaga]`).click(); await A.waitForTimeout(200);
    assert.match(perg, /Apagar deste celular as fotos que a plataforma não guardou/); assert.ok((await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves())).includes(r7.id + '/' + F7.nome), 'sem confirmar, nada sai');
    A.on('dialog', d => d.accept()); await A.locator(`#cadRasc [data-fotofora="${r7.id}"] [data-ffapaga]`).click();
    await A.locator(`#cadRasc [data-fotofora="${r7.id}"]`).waitFor({ state: 'detached' });
    assert.ok(!(await A.evaluate(() => window.VAC_CAD_RASC.idb.chaves())).some(k => k.startsWith(r7.id + '/')), 'confirmado, a foto sai');
    assert.equal(await A.locator(`#cadRasc [data-fotofora="${r5.id}"]`).count(), 1, 'o aviso da outra proposta fica');
    ok('P11 aprovada com foto de ' + Q5 + ' (fora do cadastro): o celular guarda ' + F7.nome + ' com aviso; Baixar entrega; Apagar pede confirmação e tira');

    assert.deepEqual(errC, [], 'sem erro de JavaScript nos celulares: ' + errC.join(' | '));
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { for (const c of ctxs) await c.close().catch(() => {}); srv.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript na plataforma: ' + erros.join(' | '));
  console.log('ok cad-ponta-a-ponta');
}).catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); if (process.env.DBG) console.error(e.stack); process.exit(1); });
