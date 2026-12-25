// Árvore de equipamentos · Entrega 5b · Task 7 (24/12/2026): Cadastro no celular, envio da proposta do ADM (blocos celular/cadastro e celular/linha).
// Linha de celular-site --arquivo com a ponte de verdade (VAC_LINHA_CAD.cap/enviar/listar/compartilhar). O receptor v8 real ainda não existe: V2, V3 e V5 rodam
// contra o receptor v8 real (testes/receptor-cad-sim.cjs acrescenta só a queda de rede; contrato docs/receptor-v8-cadastro.md),
// e dizem isso em voz alta. Prova:
//  V1 receptor v6 (GET sem cadastro): Enviar consulta o receptor de novo (bkCap(true)) e diz que precisa da versão 8, sem mandar nada a Cadastro/;
//     sem resposta: "Não sei se o Drive aceita…"; Testar conexão do ADM mostra "Cadastro: precisa da versão 8"; Baixar ou compartilhar entrega
//     proposta.json mais 3 JPEGs com os nomes certos num share só (Web Share simulado), a proposta passa no vacCadProp.valida e fica congelada (fim 'arquivo');
//  V2 receptor v8: Testar conexão mostra "Cadastro: aceita (v8)"; os arquivos vão para Cadastro/<id>/ com proposta.json por último; a proposta fica congelada (fim 'drive');
//  V3 a rede cai depois da 2ª foto: recomeça pela 3ª; se a 2ª gravou e só a resposta se perdeu, a 2ª reenviada responde ja:true, sem arquivo em dobro;
//  V4 60 fotos: envio completo, contagem certa; celular não-ADM: nenhum botão de envio e VAC_LINHA_CAD.enviar/listar recusam;
//  V5 outro arquivo com o mesmo nome no Drive: para e manda Baixar ou compartilhar (sem congelar); foto que chega diferente é reenviada uma vez;
//     resposta da proposta.json perdida: o rascunho não aceita mudança até terminar o envio, e o reenvio (ja:true) congela; a 6ª enviada avisa e não corta;
//  V6 rodada 1 da revisão: (a) durante o envio nada muda no rascunho (chamada direta e botões travados) e congela exatamente o que foi ao Drive;
//     (b) o que o rascunho ganhar entre a montagem e o congelar vai para um rascunho novo, com outro id e a foto copiada, e fica depois do aprovadas;
//     (c) envio parcial, tirar da lista e refazer: o nome da foto não volta e o Drive termina sem "outro conteúdo"; (d) proposta.json de 0 bytes no Drive
//     com foto faltando: o reenvio confere as fotos e termina; (e) corpo que não é JSON explica o receptor; código que o Drive recusa (-X): recusa antes de enviar;
//     (f, rodada 2) Editar e Desfazer do mapa, Refazer e Tirar da lista desenhados durante o envio ficam travados e voltam no fim;
//     (g, rodada 2) memória cheia ao gravar o rascunho novo no congelar: o rascunho com a diferença fica guardado à parte, não é sobrescrito.
//  V7 Task 8 (pendências da revisão da Task 7): (a) o número da foto não recomeça depois que a enviada aprovada sai (mesmo código e dia);
//     (b) rascunho guardado à parte com o id da enviada: aprovar ou descartar não apaga as fotos a mais, e a mensagem de memória cheia diz que saíram da tela;
//     (c) proposta pendente: Editar do mapa desligado com o motivo (título e nota, 360 px); (d) envio que falhou com o mapa aberto: Editar e Desfazer voltam;
//     (e) telas do ADM a 360 e 390 px com a DejaVu: sem rolagem lateral e alvos de 44 px.
// Exclusivamente dados fictícios; sem internet (pedido externo reprova).
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto');
const { execFileSync } = require('child_process'), { chromium, devices } = require('playwright');
const { receptorCad } = require('../receptor-cad-sim.cjs');
const H = require('../../scripts/html.cjs').current(), BASES = H.text('comum/bases');
const ok = m => console.log('ok ' + m);
const CADPROP = (() => { const i = BASES.indexOf('const vacCadProp = Object.freeze({'), f = BASES.indexOf('\n});', i); assert.ok(i >= 0 && f > i, 'achar vacCadProp'); return new Function(BASES.slice(i, f + 4) + '\nreturn vacCadProp;')(); })();
const URL_RX = 'https://script.google.com/macros/s/TESTE-CADENV/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio', PROPS = { TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' };
const ARV = [{ c: 'EQ01', n: 'Área fictícia de envase' }, { c: 'EQ10', n: 'Área Trayloader' }, { c: 'EQ11', n: 'Câmera fictícia', p: 'EQ10' }, { c: '-X', n: 'Hífen fictício', p: 'EQ01' }];
const MAPA = { a: 'linha-mapa', v: 1, id: 'mk6', geradoEm: '2026-12-23T10:00:00.000Z', vb: [1000, 600], arv: ARV, pontos: [
  { id: '9', n: '1', nome: 'Envase fictício', x: 20, y: 30, eqs: ['EQ01'], niv: 1 }, { id: '6', n: '2', nome: 'Inspeção fictícia', x: 75, y: 50, eqs: ['EQ10'], niv: 1 }] };
const SUBST = 'roda contra o receptor v8 real (CELULAR/receptor-drive.gs)';
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cad-envio-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq, 'utf8'); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  let browser; const erros = [], externos = [];
  /* S: o receptor da vez e o que passou pela rede (GETs, pedidos e respostas); semGet = o GET não responde; mexe = altera um pedido antes de chegar */
  const S = { R: null, gets: 0, semGet: false, resps: [], mexe: null, espera: null, html: false };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html';
    const linha = async ({ adm = true, ls = {} } = {}) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', async r => { const q = r.request(); let j;
        try { if (q.method() === 'GET') { S.gets++; if (S.semGet) return r.abort('failed'); j = S.R.get(); }
          else { if (S.html) return r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>Fazer login (fictício)</body></html>' });
            let o = JSON.parse(q.postData()); if (S.mexe) o = S.mexe(o) || o; if (S.espera) await S.espera(o); j = S.R.post(o); S.resps.push({ acao: o.acao, nome: o.nome, j }); } }
        catch (e) { return r.abort('failed'); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(([u, adm, m, ls]) => {
        window.__share = []; navigator.canShare = () => true;
        navigator.share = async d => { const L = []; for (const f of d.files) { const u8 = new Uint8Array(await f.arrayBuffer()); let s = ''; for (const x of u8) s += String.fromCharCode(x); L.push({ nome: f.name, tipo: f.type, b64: btoa(s) }); } window.__share.push(L); };
        if (localStorage.getItem('teste.ini')) return; localStorage.setItem('teste.ini', '1'); localStorage.setItem('linha.instalado', '1');
        localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
        if (adm) { localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); }
        localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] }));
        localStorage.setItem('linha.mapa', JSON.stringify(m)); for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, [{ url: URL_RX, grava: GRAVA }, adm, MAPA, ls]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_LINHA_CAD && window.VAC_LINHA_QR); return { ctx, p }; };
    const menu = async p => { await p.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }); if (await p.locator('#bkDepois').count()) await p.click('#bkDepois'); };
    const abreCad = async p => { await menu(p); await p.click('[data-m="cad"]'); await p.locator('#cadCab').waitFor({ timeout: 8000 }); await p.evaluate(() => window.VAC_CAD_RASC.pronto); };
    const testar = async p => { await menu(p); await p.click('#dados'); await p.click('#bkCfg'); await p.waitForSelector('#bkTesta'); await p.click('#bkTesta');
      await p.waitForFunction(() => /Pontos do mapa/.test(document.querySelector('#bkMsg').textContent)); return p.locator('#bkMsg').innerText(); };
    const rasc = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null'));
    const enviadas = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]'));
    /* rascunho com uma posição, N1 e n fotos (EQ10 e N1), cada uma um JPEG de verdade com sha256 e bytes do arquivo */
    const monta = (p, n, cor = '#3a6') => p.evaluate(async ([n, cor]) => { const RV = window.VAC_CAD_RASC; RV.mover('6', 70, 55); const nk = RV.novo('Esteira nova fictícia', 'EQ10'), id = RV.ler().id;
      for (let i = 1; i <= n; i++) { const c = document.createElement('canvas'); c.width = 48; c.height = 36; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 48, 36); g.fillStyle = '#fff'; g.fillText(String(i), 4, 20);
        const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8)), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
        const eq = i % 3 === 0 ? nk : 'EQ10', nome = (eq === nk ? nk + '_Esteira-nova-ficticia' : 'EQ10_Area-Trayloader') + '_20261224_' + String(i).padStart(2, '0') + '.jpg';
        await RV.idb.poe(id, nome, b); RV.foto({ nome, eq, w: 48, h: 36, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() }); }
      return RV.ler(); }, [n, cor]);
    const paraInicio = async p => { await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor(); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); };
    const status = p => p.locator('#cadEnvSt').innerText();
    const espera = (p, re, t = 30000) => p.waitForFunction(s => new RegExp(s).test((document.querySelector('#cadEnvSt') || {}).textContent || ''), re.source, { timeout: t });
    const enviar = async (p, re, t) => { await p.locator('#cadEnviar:not([disabled])').waitFor(); await p.click('#cadEnviar'); await espera(p, re, t); return status(p); };
    const pasta = id => { const P = S.R.pasta('Cadastro/' + id); return P ? P.arquivos.filter(a => !a.lixo).map(a => a.nome) : []; };
    const fotosPedidas = (de = 0) => S.resps.slice(de).filter(x => x.acao === 'cadEnviar').map(x => x.nome);

    // V1 · receptor v6
    { S.R = receptorCad(PROPS, { sem: ['cadastro'] }); S.resps = []; const { ctx, p } = await linha();
      assert.match(await testar(p), /⚠ Cadastro: precisa da versão 8/, 'Testar conexão do ADM: precisa da versão 8');
      await p.reload(); await abreCad(p); const r = await monta(p, 3); await paraInicio(p);
      const g0 = S.gets; await p.evaluate(() => localStorage.setItem('linha.bk.cap', JSON.stringify({ url: JSON.parse(localStorage.getItem('linha.backup')).url, em: new Date().toISOString(), ok: true, v: 6, sub: true, cad: false })));
      const m = await enviar(p, /precisa da versão 8/);
      assert.equal(m, 'O receptor do Drive ainda não aceita o Cadastro (precisa da versão 8). Use Baixar ou compartilhar.');
      assert.equal(S.gets - g0, 1, 'com cad:false no cache, o Enviar consulta o receptor de novo (bkCap(true))');
      assert.deepEqual(S.resps.filter(x => x.acao === 'cadEnviar' || /Cadastro/.test(JSON.stringify(x))), [], 'nada vai a Cadastro/'); assert.equal(S.R.pasta('Cadastro'), null);
      await p.evaluate(() => localStorage.removeItem('linha.bk.cap')); S.semGet = true;
      assert.equal(await enviar(p, /Não sei se o Drive aceita/), 'Não sei se o Drive aceita: sem resposta do receptor.'); S.semGet = false;
      assert.deepEqual(await rasc(p), r, 'o rascunho fica');
      await p.click('#cadBaixar'); await espera(p, /compartilhad/); const sh = await p.evaluate(() => window.__share);
      assert.equal(sh.length, 1, 'um share só'); const nomes = sh[0].map(f => f.nome);
      assert.deepEqual(nomes, ['proposta.json', ...r.mudancas.fotos.map(f => f.nome)], 'proposta.json mais as 3 fotos, com os nomes da pasta do Drive');
      assert.deepEqual(nomes.slice(1), ['EQ10_Area-Trayloader_20261224_01.jpg', 'EQ10_Area-Trayloader_20261224_02.jpg', 'N1_Esteira-nova-ficticia_20261224_03.jpg']);
      const P = JSON.parse(Buffer.from(sh[0][0].b64, 'base64').toString('utf8')); assert.doesNotThrow(() => CADPROP.valida(P), 'a proposta baixada passa no vacCadProp.valida'); assert.equal(sh[0][0].tipo, 'application/json');
      for (const f of sh[0].slice(1)) { const b = Buffer.from(f.b64, 'base64'), m1 = P.mudancas.fotos.find(x => x.nome === f.nome); assert.equal(f.tipo, 'image/jpeg'); assert.equal(sha(b), m1.sha256); assert.equal(b.length, m1.bytes); }
      assert.equal(await rasc(p), null, 'congelada'); const E = await enviadas(p); assert.equal(E.length, 1); assert.equal(E[0].fim, 'arquivo'); assert.deepEqual(E[0].prop, P, 'a enviada é a proposta baixada');
      assert.match(await p.locator('#cadEnviadas').innerText(), new RegExp(P.id + '[\\s\\S]*aguardando aprovação'), 'a tela foi redesenhada');
      await ctx.close(); ok('V1 receptor v6: o Drive explica que precisa do v8 (e sem resposta, "Não sei se o Drive aceita"); Baixar ou compartilhar entrega proposta.json + 3 JPEGs e congela'); }

    // V2 · receptor v8
    console.log('V2 ' + SUBST);
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha();
      assert.match(await testar(p), /✅ Cadastro: aceita \(v8\)/, 'Testar conexão do ADM: aceita (v8)');
      await p.reload(); await abreCad(p); const r = await monta(p, 3); await paraInicio(p);
      const m = await enviar(p, /Enviado ao Drive/); assert.match(m, /3 fotos/);
      const N = pasta(r.id); assert.deepEqual(N, [...r.mudancas.fotos.map(f => f.nome), 'proposta.json'], 'Cadastro/<id>/ com proposta.json por último');
      assert.deepEqual(fotosPedidas(), N, 'um pedido por arquivo, proposta.json por último');
      const P = S.R.json('Cadastro/' + r.id + '/proposta.json'); assert.doesNotThrow(() => CADPROP.valida(P));
      for (const f of P.mudancas.fotos) { const b = S.R.bytes('Cadastro/' + r.id + '/' + f.nome); assert.equal(sha(b), f.sha256); assert.equal(b.length, f.bytes); }
      assert.equal(await rasc(p), null, 'congelada'); const E = await enviadas(p); assert.equal(E.length, 1); assert.equal(E[0].fim, 'drive'); assert.deepEqual(E[0].prop, P);
      assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.envios')), '1'); assert.equal(await p.evaluate(() => localStorage.getItem('linha.cad.enviando')), null);
      await ctx.close(); ok('V2 receptor v8: Cadastro/<id>/ com as fotos e proposta.json por último; a proposta fica congelada'); }

    // V3 · a rede cai
    console.log('V3 ' + SUBST);
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      /* a) cai antes da 3ª foto (listar, 1ª e 2ª passam): recomeça pela 3ª */
      let r = await monta(p, 3); await paraInicio(p);
      S.R.cair({ apos: 3 }); assert.match(await enviar(p, /Não enviou/), /^Não enviou, tente de novo\./);
      assert.deepEqual(await rasc(p), r, 'o rascunho fica, sem congelar'); assert.deepEqual(pasta(r.id), r.mudancas.fotos.slice(0, 2).map(f => f.nome));
      assert.deepEqual((await p.evaluate(() => JSON.parse(localStorage.getItem('linha.cad.enviando')))).feitos, r.mudancas.fotos.slice(0, 2).map(f => f.nome), 'enviando.feitos guarda as aceitas');
      S.R.voltar(); let de = S.resps.length; assert.match(await enviar(p, /Enviado ao Drive/), /3 fotos/);
      assert.deepEqual(fotosPedidas(de), [r.mudancas.fotos[2].nome, 'proposta.json'], 'recomeça pela 3ª');
      assert.deepEqual(pasta(r.id), [...r.mudancas.fotos.map(f => f.nome), 'proposta.json']); assert.equal(await rasc(p), null);
      /* b) a 2ª gravou e a resposta se perdeu: a 2ª reenviada responde ja:true, sem arquivo em dobro */
      r = await monta(p, 3, '#a36'); await paraInicio(p);
      S.R.cair({ apos: 2, depois: true }); assert.match(await enviar(p, /Não enviou/), /^Não enviou, tente de novo\./);
      assert.deepEqual(pasta(r.id), r.mudancas.fotos.slice(0, 2).map(f => f.nome), 'a 2ª chegou ao Drive');
      S.R.voltar(); de = S.resps.length; assert.match(await enviar(p, /Enviado ao Drive/), /3 fotos/);
      assert.deepEqual(fotosPedidas(de), [...r.mudancas.fotos.slice(1).map(f => f.nome), 'proposta.json']);
      assert.equal(S.resps.slice(de).find(x => x.nome === r.mudancas.fotos[1].nome).j.ja, true, 'a 2ª reenviada responde ja:true');
      assert.deepEqual(pasta(r.id), [...r.mudancas.fotos.map(f => f.nome), 'proposta.json'], 'sem arquivo em dobro');
      assert.equal((await enviadas(p)).length, 2); await ctx.close();
      ok('V3 rede cai depois da 2ª foto: recomeça pela 3ª; a 2ª que gravou sem resposta volta com ja:true, sem arquivo em dobro'); }

    // V4 · 60 fotos e celular não-ADM
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      const r = await monta(p, 60); assert.equal(r.mudancas.fotos.length, 60); await paraInicio(p);
      assert.match(await enviar(p, /Enviado ao Drive/, 120000), /60 fotos/);
      const N = pasta(r.id); assert.equal(N.length, 61); assert.equal(N.at(-1), 'proposta.json'); assert.equal(new Set(N).size, 61);
      assert.equal(S.R.json('Cadastro/' + r.id + '/proposta.json').mudancas.fotos.length, 60); assert.equal((await enviadas(p))[0].nomes.length, 60);
      await ctx.close();
      S.resps = []; const B = await linha({ adm: false }); await abreCad(B.p);
      assert.equal(await B.p.locator('#cadEnviar, #cadBaixar, #cadRasc, #cadFoto').count(), 0, 'celular não-ADM: nenhum botão de envio');
      const x = await B.p.evaluate(async () => [await VAC_LINHA_CAD.enviar('20261224-7001-1-abcd', 'proposta.json', '{}', false), await VAC_LINHA_CAD.listar('20261224-7001-1-abcd')]);
      for (const y of x) assert.deepEqual(y, { ok: false, erro: 'Só o celular ADM envia o cadastro.' });
      assert.deepEqual(S.resps, [], 'nada sai do celular não-ADM'); await B.ctx.close();
      ok('V4 60 fotos: envio completo (61 arquivos, proposta.json por último); celular não-ADM: sem botão e VAC_LINHA_CAD.enviar/listar recusam'); }

    // V5 · outro conteúdo, foto que chega diferente, resposta da proposta perdida, 6ª enviada
    console.log('V5 ' + SUBST);
    { S.R = receptorCad(PROPS); S.resps = [];
      const velhas = Array.from({ length: 5 }, (_, i) => ({ id: '20261220-7001-' + (i + 1) + '-aaa' + i, em: '2026-12-20T10:00:00.000Z', nomes: [], fim: 'drive',
        prop: { a: 'linha-cadastro-proposta', v: 1, id: '20261220-7001-' + (i + 1) + '-aaa' + i, baseMapa: 'mk6', geradoEm: '2026-12-20T10:00:00.000Z', porId: '7001', mudancas: { posicoes: [{ ponto: '9', de: { x: 20, y: 30 }, para: { x: 21, y: 31 } }], novos: [], fotos: [] } } }));
      const { ctx, p } = await linha({ ls: { 'linha.cad.enviadas': velhas, 'linha.cad.envios': '5' } }); await abreCad(p);
      let r = await monta(p, 2); await paraInicio(p);
      S.R.criar('Cadastro/' + r.id + '/' + r.mudancas.fotos[0].nome, Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]));
      assert.equal(await enviar(p, /Já há outro arquivo/), 'Já há outro arquivo com esse nome no Drive. Use Baixar ou compartilhar.');
      assert.deepEqual(await rasc(p), r, 'não congela'); assert.equal((await enviadas(p)).length, 5);
      /* foto que chega diferente: o 1º pedido dessa foto vai com o conteúdo trocado; o celular reenvia uma vez */
      S.R = receptorCad(PROPS); let trocou = 0;   /* outro Drive, sem o arquivo plantado */
      S.mexe = o => { if (o.acao === 'cadEnviar' && o.nome === r.mudancas.fotos[1].nome && !trocou++) return { ...o, sha256: 'f'.repeat(64) }; };
      const de = S.resps.length;
      /* resposta da proposta.json perdida: listar, 1ª, 2ª (não confere), 2ª de novo e a proposta, que grava sem resposta */
      S.R.cair({ apos: 4, depois: true }); assert.match(await enviar(p, /Não enviou/), /^Não enviou, tente de novo\./); S.mexe = null;
      assert.deepEqual(S.R.pedidos.filter(o => o.acao === 'cadEnviar').map(o => o.nome), [r.mudancas.fotos[0].nome, r.mudancas.fotos[1].nome, r.mudancas.fotos[1].nome, 'proposta.json'], 'a foto que chegou diferente foi reenviada uma vez');
      assert.equal(S.resps.slice(de).filter(x => x.j && x.j.erro === 'cadastro: foto não confere').length, 1);
      assert.deepEqual(pasta(r.id), [...r.mudancas.fotos.map(f => f.nome), 'proposta.json'], 'a proposta gravou no Drive');
      assert.ok(await rasc(p), 'sem resposta, não congela'); assert.match((await p.evaluate(() => { try { window.VAC_CAD_RASC.mover('9', 50, 50); return ''; } catch (e) { return e.message; } })), /pode já ter chegado ao Drive/, 'o rascunho não aceita mudança até terminar o envio');
      assert.match(await p.locator('#cadPend').innerText(), /pode já ter chegado ao Drive/);
      S.R.voltar(); const de2 = S.resps.length; assert.match(await enviar(p, /Já recebido no Drive|Enviado ao Drive/), /2 fotos/);
      assert.deepEqual(fotosPedidas(de2), ['proposta.json'], 'a pasta já tem a proposta: vai direto a ela'); assert.equal(S.resps.at(-1).j.ja, true);
      assert.equal(await rasc(p), null, 'congelada depois do ja:true'); const E = await enviadas(p); assert.equal(E.length, 6, 'a 6ª não corta nenhuma');
      assert.match(await p.locator('#cadRasc').innerText(), /Mais de 5 propostas aguardando aprovação/, 'a 6ª avisa');
      await p.evaluate(() => window.VAC_CAD_RASC.mover('9', 40, 40)); r = await rasc(p); assert.notEqual(r.id, E.at(-1).id, 'depois de congelar, a edição abre outro rascunho');
      await ctx.close(); ok('V5 outro arquivo com o mesmo nome para; foto diferente é reenviada uma vez; resposta da proposta perdida trava a edição até o ja:true; a 6ª enviada avisa'); }

    // V6 · rodada 1 da revisão (C1, I2, M2, M10)
    console.log('V6 ' + SUBST);
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      /* a) envio parado na resposta da 2ª foto: nenhuma mudança passa, nem pela tela; depois, congela exatamente o que foi ao Drive */
      let r = await monta(p, 3); await paraInicio(p); let solta; const parou = new Promise(ok2 => { S.espera = o => (o.acao === 'cadEnviar' && o.nome === r.mudancas.fotos[1].nome ? new Promise(res => { solta = res; ok2(); }) : null); });
      await p.click('#cadEnviar'); await parou;
      const tenta = await p.evaluate(async () => { const RV = window.VAC_CAD_RASC, out = {}, f0 = RV.ler().mudancas.fotos[0].nome;
        for (const [f, a] of [['mover', ['9', 50, 50]], ['novo', ['Outra fictícia', 'EQ10']], ['pino', ['EQ11', 40, 40]], ['desfazer', []], ['tiraFoto', [f0]],
          ['fotoNova', [new Blob([new Uint8Array([255, 216, 255, 1])], { type: 'image/jpeg' }), { nome: 'EQ10_Area-Trayloader_20261224_09.jpg', eq: 'EQ10', w: 4, h: 4, bytes: 4, sha256: 'a'.repeat(64), marcas: [], em: new Date().toISOString() }]]])
          try { await RV[f](...a); out[f] = ''; } catch (e) { out[f] = e.message; } return out; });
      for (const [f, m] of Object.entries(tenta)) assert.equal(m, 'Envio em andamento: espere terminar para mexer no rascunho.', 'durante o envio, ' + f + ' recusa');
      assert.ok(await p.locator('#cadDesfazer').isDisabled(), 'Desfazer travado'); assert.ok(await p.locator('#cadEnviar').isDisabled() && await p.locator('#cadBaixar').isDisabled());
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor();
      for (const b of ['#cadFoto', '#cadGaleria', '#cadFilho']) assert.ok(await p.locator(b).isDisabled(), b + ' travado durante o envio');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); assert.ok(await p.locator('#cadDesfazer').isDisabled(), 'Desfazer travado no redesenho');
      assert.deepEqual(await rasc(p), r, 'nada mudou no rascunho');
      S.espera = null; solta(); await espera(p, /Enviado ao Drive/);
      let E = await enviadas(p); assert.deepEqual(E.at(-1).prop, S.R.json('Cadastro/' + r.id + '/proposta.json'), 'congela exatamente o que foi ao Drive'); assert.equal(await rasc(p), null);
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor();
      for (const b of ['#cadFoto', '#cadGaleria', '#cadFilho']) assert.ok(!(await p.locator(b).isDisabled()), b + ' volta depois do envio');
      /* b) o rascunho ganha uma posição e uma foto entre a montagem da proposta e o congelar (sem passar pela tela): elas vão para um rascunho novo */
      r = await monta(p, 2, '#a36'); await paraInicio(p); const extra = 'EQ10_Area-Trayloader_20261224_77.jpg';
      S.espera = async o => { if (o.acao !== 'cadEnviar' || o.nome !== 'proposta.json') return; S.espera = null;
        await p.evaluate(async nome => { const RV = window.VAC_CAD_RASC, x = JSON.parse(localStorage.getItem('linha.cad.rascunho')), c = document.createElement('canvas'); c.width = 20; c.height = 20;
          const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8)), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
          await RV.idb.poe(x.id, nome, b); x.mudancas.fotos.push({ nome, eq: 'EQ10', w: 20, h: 20, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() });
          x.mudancas.posicoes.push({ ponto: '9', de: { x: 20, y: 30 }, para: { x: 33, y: 44 } }); x.ordem.push('f:' + nome, 'p:9'); x.em = new Date().toISOString();
          localStorage.setItem('linha.cad.rascunho', JSON.stringify(x)); }, extra); };
      assert.match(await enviar(p, /Enviado ao Drive/), /2 fotos/);
      const P2 = S.R.json('Cadastro/' + r.id + '/proposta.json'); E = await enviadas(p);
      assert.deepEqual(E.at(-1).prop, P2, 'congela o que foi ao Drive, não o rascunho mexido'); assert.deepEqual(E.at(-1).nomes, r.mudancas.fotos.map(f => f.nome));
      const resto = await rasc(p); assert.ok(resto, 'a diferença fica num rascunho'); assert.notEqual(resto.id, r.id, 'com outro id');
      assert.deepEqual(resto.mudancas.posicoes, [{ ponto: '9', de: { x: 20, y: 30 }, para: { x: 33, y: 44 } }]); assert.deepEqual(resto.mudancas.novos, []);
      assert.deepEqual(resto.mudancas.fotos.map(f => f.nome), [extra]); assert.deepEqual(resto.ordem, ['f:' + extra, 'p:9']);
      await p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, id: 'mk7', geradoEm: '2026-12-24T09:00:00.000Z', aprovadas: [r.id] });
      await p.reload(); await abreCad(p);
      assert.ok(!(await enviadas(p)).some(x => x.id === r.id), 'a aprovada saiu'); assert.deepEqual(await rasc(p), resto, 'o rascunho com a diferença ficou');
      const ch = await p.evaluate(() => window.VAC_CAD_RASC.idb.chaves()); assert.ok(ch.includes(resto.id + '/' + extra), 'a foto da diferença ficou no IndexedDB');
      assert.ok(!ch.some(k => k.startsWith(r.id + '/')), 'as fotos da aprovada saíram'); await ctx.close();
      ok('V6a/b durante o envio nada muda (chamada direta e botões); congela o que foi ao Drive; o que entrou no rascunho antes do congelar vai para um rascunho novo e sobrevive ao aprovadas'); }
    /* h) CAD-CONGELAR-ABAS (25/12/2026): outra aba mexe no rascunho enquanto o congelar copia as fotos: a mudança dela também fica, e o que depende de um N<k> enviado espera */
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p); const r = await monta(p, 1, '#a63'), P = await p.evaluate(() => window.VAC_CAD_RASC.proposta()), b = await ctx.newPage(); b.on('pageerror', e => erros.push(e.message)); await b.goto(base); await b.waitForFunction(() => window.VAC_LINHA_CAD && window.VAC_LINHA_QR); await abreCad(b);
      /* a foto a mais entra antes; a cópia dela no congelar espera a outra aba gravar uma posição e um pino do N1 enviado */
      await p.evaluate(async () => { const RV = window.VAC_CAD_RASC, x = RV.ler(), f = x.mudancas.fotos[0], nome = f.nome.replace(/_\d+\.jpg$/, '_88.jpg'); await RV.idb.poe(x.id, nome, await RV.idb.le(x.id, f.nome)); x.mudancas.fotos.push({ ...f, nome }); x.ordem.push('f:' + nome); localStorage.setItem('linha.cad.rascunho', JSON.stringify(x)); });
      await p.evaluate(P => { const I = window.VAC_CAD_RASC.idb, le = I.le; I.le = async function (...a) { I.le = le; await new Promise(ok => { window.__segue = ok; }); return le.apply(I, a); }; window.__cong = window.VAC_CAD_RASC.congelar('drive', P); }, P);
      await p.waitForFunction(() => window.__segue); await b.evaluate(() => { window.VAC_CAD_RASC.mover('9', 41, 42); window.VAC_CAD_RASC.pino('N1', 11, 12); }); await p.waitForFunction(() => /"x":41/.test(localStorage.getItem('linha.cad.rascunho'))); await p.evaluate(async () => { window.__segue(); await window.__cong; });
      const n = await rasc(p); assert.notEqual(n.id, r.id); assert.deepEqual(n.mudancas.posicoes.map(q => [q.ponto || q.eq, q.para.x]), [['9', 41], ['N1', 11]], 'o que a outra aba mudou durante a cópia fica'); assert.deepEqual(n.mudancas.fotos.map(f => /_88\.jpg$/.test(f.nome)), [true]);
      assert.ok((await p.evaluate(() => window.VAC_CAD_RASC.idb.chaves())).includes(n.id + '/' + n.mudancas.fotos[0].nome), 'com a foto'); assert.match(await p.evaluate(() => { try { window.VAC_CAD_RASC.proposta(); return 'saiu'; } catch (e) { return e.message; } }), /espere a aprovação de N1/); await b.evaluate(() => window.VAC_CAD_RASC.desfazer()); assert.equal(await b.evaluate(() => window.VAC_CAD_RASC.bloqueio()), '', 'sem o pino do N1, pode enviar');
      await ctx.close(); ok('V6h outra aba mexe no rascunho durante o congelar: nada é sobrescrito; o que depende de um N enviado espera a aprovação'); }
    /* i) o N1 da proposta que saiu (aprovada: virou outro código; ou descartada) deixa pino e foto soltos no rascunho novo: o texto diz a verdade e só esses itens saem, um a um; o N2 fica */
    for (const como of ['aprovada', 'descartada']) { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p); const r = await monta(p, 1, '#c33');
      await p.evaluate(async () => { const RV = window.VAC_CAD_RASC, P = RV.proposta(), x = RV.ler(), f = x.mudancas.fotos.find(f => f.eq === 'N1') || x.mudancas.fotos[0], nome = 'N1_20261224_88.jpg'; await RV.idb.poe(x.id, nome, await RV.idb.le(x.id, f.nome)); RV.pino('N1', 11, 12); const y = RV.ler(); y.mudancas.fotos.push({ ...f, eq: 'N1', nome }); y.ordem.push('f:' + nome); localStorage.setItem('linha.cad.rascunho', JSON.stringify(y)); RV.novo('Mesa que não depende', 'EQ01'); await RV.congelar('drive', P); });
      if (como === 'aprovada') { await p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, id: 'mk10', geradoEm: '2026-12-24T13:00:00.000Z', arv: [...ARV, { c: 'EQ99', n: 'Esteira nova fictícia', p: 'EQ10' }], aprovadas: [r.id] }); await p.reload(); await abreCad(p); } else await p.evaluate(id => window.VAC_CAD_RASC.descartar(id), r.id);
      await p.waitForFunction(() => !JSON.parse(localStorage.getItem('linha.cad.enviadas') || '[]').length); await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadBloq').waitFor();
      const b = await p.locator('#cadBloq').innerText(); assert.match(b, /N1 não está mais neste rascunho nem nas propostas enviadas/); assert.match(b, /aprovado com outro código, descartado ou desfeito/); assert.doesNotMatch(b, /desfaça a mudança/); assert.ok(await p.locator('#cadEnviar').isDisabled());
      assert.deepEqual((await p.locator('[data-tiraitem]').allInnerTexts()).map(x => x.trim()), ['Tirar só: Pino novo de N1', 'Tirar só: Foto N1_20261224_88.jpg']); for (const x of await p.locator('[data-tiraitem]').all()) assert.ok((await x.boundingBox()).height >= 44);
      await p.locator('[data-tiraitem]').first().click(); assert.equal(await p.locator('[data-tiraitem]').count(), 1); await p.locator('[data-tiraitem]').click(); await p.locator('#cadBloq').waitFor({ state: 'detached' });
      const n = await rasc(p); assert.deepEqual([n.mudancas.novos.map(v => v.nome), n.mudancas.posicoes.length, n.mudancas.fotos.length, n.ordem], [['Mesa que não depende'], 0, 0, ['n:N2']], 'o N2 fica'); await p.waitForFunction(id => window.VAC_CAD_RASC.idb.chaves().then(L => !L.includes(id + '/N1_20261224_88.jpg')), n.id); assert.ok(!(await p.locator('#cadEnviar').isDisabled())); await ctx.close();
      ok('V6i proposta ' + como + ': o que era do N1 sai item a item, sem perder o N2'); }
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      /* c) envio parcial (1ª e 2ª no Drive), tira a 2ª e a 3ª, tira outra foto e refaz a 1ª (perdida): nomes novos, o Drive termina */
      const tira = async () => { await p.locator('#cadGaleria').click(); };
      const tirarUI = async (cor, refaz) => { const b64 = await p.evaluate(async cor => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 64, 48);
          const u = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9))).arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, cor);
        const n0 = JSON.stringify((await rasc(p) || { mudancas: { fotos: [] } }).mudancas.fotos.map(f => f.nome));
        const ch = p.waitForEvent('filechooser'); if (refaz) await p.click(`[data-refaz="${refaz}"]`); else { await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor(); await tira(); }
        await (await ch).setFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }); await p.locator('#cadMk #cadMkImg').waitFor(); await p.click('#cadMkOk');
        await p.waitForFunction(n => JSON.stringify((JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null') || { mudancas: { fotos: [] } }).mudancas.fotos.map(f => f.nome)) !== n, n0);
        return rasc(p); };
      for (const c of ['#c11', '#c22', '#c33']) await tirarUI(c); let r = await rasc(p); const [f1, f2, f3] = r.mudancas.fotos.map(f => f.nome);
      assert.deepEqual([f1, f2, f3].map(n => n.slice(-6)), ['01.jpg', '02.jpg', '03.jpg']);
      await paraInicio(p); S.R.cair({ apos: 3 }); assert.match(await enviar(p, /Não enviou/), /^Não enviou/); S.R.voltar();
      assert.deepEqual(pasta(r.id), [f1, f2], '1ª e 2ª no Drive');
      for (const n of [f2, f3]) assert.equal(await p.evaluate(n => window.VAC_CAD_RASC.tiraFoto(n), n), true);
      r = await tirarUI('#c44'); const f4 = r.mudancas.fotos.at(-1).nome; assert.ok(![f1, f2, f3].includes(f4), 'a foto nova não repete nome que já foi ao Drive: ' + f4);
      await p.evaluate(([id, n]) => window.VAC_CAD_RASC.idb.tira1(id, n), [r.id, f1]); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator(`[data-refaz="${f1}"]`).waitFor();
      r = await tirarUI('#c55', f1); const f5 = r.mudancas.fotos[0].nome; assert.ok(![f1, f2, f3, f4].includes(f5), 'Refazer dá nome novo: ' + f5);
      await paraInicio(p); const de = S.resps.length; assert.match(await enviar(p, /Enviado ao Drive/), /2 fotos/);
      assert.ok(!S.resps.slice(de).some(x => x.j && x.j.erro), 'sem recusa (nem "outro conteúdo")');
      assert.deepEqual(S.R.json('Cadastro/' + r.id + '/proposta.json').mudancas.fotos.map(f => f.nome), [f5, f4]);
      ok('V6c envio parcial, tirar da lista e refazer: o nome da foto não volta e o Drive termina sem "outro conteúdo"');
      /* d) proposta.json de 0 bytes no Drive (cortada) e a foto faltando: o reenvio confere as fotos e termina */
      r = await monta(p, 2, '#36a'); await paraInicio(p); S.R.criar('Cadastro/' + r.id + '/proposta.json', '');
      assert.match(await enviar(p, /Enviado ao Drive/), /2 fotos/); assert.ok(pasta(r.id).some(n => /^proposta\.cortado-\d{14}\.json$/.test(n)), 'o cortado foi renomeado');
      ok('V6d proposta.json de 0 bytes no Drive: o celular confere as fotos e o envio termina');
      /* e) corpo que não é JSON (página de login do Google): explica; código que o Drive recusa: recusa antes de enviar e manda Baixar */
      r = await monta(p, 1, '#6a3'); await paraInicio(p); S.html = true;
      assert.match(await enviar(p, /Não enviou/), /resposta inválida do receptor: confira se ele está publicado para Qualquer pessoa/); S.html = false;
      const de2 = S.resps.length;
      for (const nome of ['-X_Hifen-ficticio_20261224_01.jpg']) {
        const eq = nome.startsWith('-X') ? '-X' : 'EQ10';
        await p.evaluate(async ([nome, eq]) => { const RV = window.VAC_CAD_RASC, c = document.createElement('canvas'); c.width = 8; c.height = 8; const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8));
          const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
          await RV.fotoNova(b, { nome, eq, w: 8, h: 8, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() }); }, [nome, eq]);
        await paraInicio(p); assert.equal(await enviar(p, /recusou o nome/), 'O Drive recusou o nome da foto ' + nome + '. Use Baixar ou compartilhar.', nome);
        await p.evaluate(n => window.VAC_CAD_RASC.tiraFoto(n), nome); }
      assert.deepEqual(S.resps.slice(de2), [], 'nada foi mandado'); await ctx.close();
      ok('V6e corpo que não é JSON explica o receptor; nome que o Drive recusa (código -X) para antes de enviar e manda Baixar ou compartilhar'); }

    // V6f/g · rodada 2 (M3, M1)
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      /* f) envio parado na 2ª foto; a 3ª some do IndexedDB; o redesenho põe Refazer e Tirar da lista travados; o mapa abre com Editar travado */
      await p.evaluate(() => { window.VAC_LINHA_PLANTA = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>'; });   /* planta local para o mapa abrir */
      let r = await monta(p, 3); await paraInicio(p); let solta; const parou = new Promise(ok2 => { S.espera = o => (o.acao === 'cadEnviar' && o.nome === r.mudancas.fotos[1].nome ? new Promise(res => { solta = res; ok2(); }) : null); });
      await p.click('#cadEnviar'); await parou;
      await p.evaluate(([id, n]) => window.VAC_CAD_RASC.idb.tira1(id, n), [r.id, r.mudancas.fotos[2].nome]);
      await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor(); await p.evaluate(() => { location.hash = '#inicio'; });
      const f3 = r.mudancas.fotos[2].nome; await p.locator(`[data-refaz="${f3}"]`).waitFor();
      assert.ok(await p.locator(`[data-refaz="${f3}"]`).isDisabled() && await p.locator(`[data-tirafoto="${f3}"]`).isDisabled(), 'Refazer e Tirar da lista travados durante o envio');
      await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor();
      await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled);
      assert.ok(await p.locator('#cadMapaEd').isDisabled(), 'Editar do mapa travado durante o envio');
      S.espera = null; solta(); await p.waitForFunction(() => !document.querySelector('#cadMapaEd').disabled, null, { timeout: 30000 });
      await p.click('#cadMapaEd'); await p.locator('#cadMapaDesf').waitFor(); assert.ok(!(await p.locator('#cadMapaDesf').isDisabled()), 'Desfazer do mapa solto depois do envio');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator(`[data-refaz="${f3}"]`).waitFor(); assert.ok(!(await p.locator(`[data-tirafoto="${f3}"]`).isDisabled()), 'Tirar da lista solto depois');
      await p.click(`[data-tirafoto="${f3}"]`); await p.locator(`[data-foto="${f3}"]`).waitFor({ state: 'detached' });
      /* Desfazer do mapa durante o envio: começa o envio com o mapa em edição */
      r = await rasc(p); solta = null; const parou2 = new Promise(ok2 => { S.espera = o => (o.acao === 'cadEnviar' && o.nome === 'proposta.json' ? new Promise(res => { solta = res; ok2(); }) : null); });
      await p.click('#cadEnviar'); await parou2; await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor();
      await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled); assert.ok(await p.locator('#cadMapaEd').isDisabled());
      S.espera = null; solta(); await p.waitForFunction(() => !document.querySelector('#cadMapaEd').disabled, null, { timeout: 30000 }); await p.evaluate(() => { location.hash = '#inicio'; });
      ok('V6f Editar do mapa, Refazer e Tirar da lista desenhados durante o envio ficam travados e voltam no fim');
      /* g) memória cheia ao gravar o rascunho novo no congelar */
      r = await monta(p, 1, '#9a3'); await paraInicio(p); const extra = 'EQ10_Area-Trayloader_20261224_66.jpg';
      S.espera = async o => { if (o.acao !== 'cadEnviar' || o.nome !== 'proposta.json') return; S.espera = null;
        await p.evaluate(async nome => { const RV = window.VAC_CAD_RASC, x = JSON.parse(localStorage.getItem('linha.cad.rascunho')), c = document.createElement('canvas'); c.width = 20; c.height = 20;
          const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8)), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
          await RV.idb.poe(x.id, nome, b); x.mudancas.fotos.push({ nome, eq: 'EQ10', w: 20, h: 20, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() }); x.ordem.push('f:' + nome);
          localStorage.setItem('linha.cad.rascunho', JSON.stringify(x));
          const o = Storage.prototype.setItem; window.__cheio = true; Storage.prototype.setItem = function (k, v) { if (window.__cheio && String(k).startsWith('linha.cad.rascunho')) { const e = new Error('cheio (simulado)'); e.name = 'QuotaExceededError'; throw e; } return o.call(this, k, v); };
        }, extra); };
      assert.match(await enviar(p, /memória cheia|Enviado/), /memória cheia/);
      await p.evaluate(() => { window.__cheio = false; });
      assert.ok((await enviadas(p)).some(x => x.id === r.id), 'a enviada congelou');
      await p.evaluate(() => window.VAC_CAD_RASC.mover('9', 44, 44));
      const guard = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad.rascunho.defeito-')).map(k => JSON.parse(localStorage.getItem(k))));
      assert.ok(guard.some(x => x && x.id === r.id && x.mudancas.fotos.some(f => f.nome === extra)), 'o rascunho com a diferença ficou guardado à parte');
      assert.notEqual((await rasc(p)).id, r.id, 'a edição abriu outro rascunho'); await ctx.close();
      ok('V6g memória cheia no congelar: o rascunho com a diferença fica guardado à parte (não é sobrescrito)'); }
    // V7 · Task 8 (pendências da revisão da Task 7)
    { S.R = receptorCad(PROPS); S.resps = []; const { ctx, p } = await linha(); await abreCad(p);
      const planta = () => p.evaluate(() => { window.VAC_LINHA_PLANTA = async () => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600"/>'; });   /* planta local; refeita depois de cada reload */
      const dia = await p.evaluate(() => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()); });
      const jpgEm = (id, nome, eq) => p.evaluate(async ([id, nome, eq]) => { const RV = window.VAC_CAD_RASC, c = document.createElement('canvas'); c.width = 16; c.height = 12; c.getContext('2d').fillRect(0, 0, 8, 8);
        const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8)), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
        await RV.idb.poe(id, nome, b); return { nome, eq, w: 16, h: 12, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() }; }, [id, nome, eq]);
      const fotoUI = async cor => { const b64 = await p.evaluate(async cor => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const g = c.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 64, 48);
          const u = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9))).arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, cor);
        const n0 = JSON.stringify((await rasc(p) || { mudancas: { fotos: [] } }).mudancas.fotos.map(f => f.nome));
        await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor(); const ch = p.waitForEvent('filechooser'); await p.locator('#cadGaleria').click();
        await (await ch).setFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }); await p.locator('#cadMk #cadMkImg').waitFor(); await p.click('#cadMkOk');
        await p.waitForFunction(n => JSON.stringify((JSON.parse(localStorage.getItem('linha.cad.rascunho') || 'null') || { mudancas: { fotos: [] } }).mudancas.fotos.map(f => f.nome)) !== n, n0);
        return (await rasc(p)).mudancas.fotos.at(-1).nome; };
      /* a) M4: a enviada aprovada sai da lista e o número da foto do mesmo código, no mesmo dia, não recomeça */
      await p.evaluate(() => window.VAC_CAD_RASC.mover('6', 61, 51)); let r = await rasc(p);
      for (let i = 1; i <= 3; i++) { const f = await jpgEm(r.id, 'EQ10_Area-Trayloader_' + dia + '_0' + i + '.jpg', 'EQ10'); await p.evaluate(f => window.VAC_CAD_RASC.foto(f), f); }
      await p.evaluate(() => window.VAC_CAD_RASC.congelar('arquivo')); assert.equal(await rasc(p), null);
      await p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, id: 'mk8', geradoEm: '2026-12-24T11:00:00.000Z', aprovadas: [r.id] });
      await p.reload(); await abreCad(p); assert.deepEqual(await enviadas(p), [], 'a aprovada saiu');
      assert.equal(await fotoUI('#c71'), 'EQ10_Area-Trayloader_' + dia + '_04.jpg', 'o número continua depois da aprovada sair');
      ok('V7a número da foto não recomeça depois que a enviada aprovada sai da lista (mesmo código, mesmo dia)');
      /* b) rascunho guardado à parte (defeito-, mesmo id da enviada): aprovar ou descartar a enviada não apaga as fotos a mais; a mensagem de memória cheia diz que saíram da tela */
      for (const modo of ['aprovar', 'descartar']) {
        await p.evaluate(() => { localStorage.removeItem('linha.cad.rascunho'); for (const k of Object.keys(localStorage)) if (k.startsWith('linha.cad.rascunho.defeito-')) localStorage.removeItem(k); });
        r = await monta(p, 1, '#7a3'); await paraInicio(p); const extra = 'EQ10_Area-Trayloader_' + dia + '_8' + (modo === 'aprovar' ? 1 : 2) + '.jpg';
        S.espera = async o => { if (o.acao !== 'cadEnviar' || o.nome !== 'proposta.json') return; S.espera = null;
          await p.evaluate(async nome => { const RV = window.VAC_CAD_RASC, x = JSON.parse(localStorage.getItem('linha.cad.rascunho')), c = document.createElement('canvas'); c.width = 20; c.height = 20;
            const b = await new Promise(res => c.toBlob(res, 'image/jpeg', 0.8)), h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await b.arrayBuffer()))].map(v => v.toString(16).padStart(2, '0')).join('');
            await RV.idb.poe(x.id, nome, b); x.mudancas.fotos.push({ nome, eq: 'EQ10', w: 20, h: 20, bytes: b.size, sha256: h, marcas: [], em: new Date().toISOString() }); x.ordem.push('f:' + nome);
            localStorage.setItem('linha.cad.rascunho', JSON.stringify(x));
            const o = Storage.prototype.setItem; window.__cheio = true; Storage.prototype.setItem = function (k, v) { if (window.__cheio && String(k).startsWith('linha.cad.rascunho')) { const e = new Error('cheio (simulado)'); e.name = 'QuotaExceededError'; throw e; } return o.call(this, k, v); };
          }, extra); };
        const m = await enviar(p, /memória cheia|Enviado/); await p.evaluate(() => { window.__cheio = false; });
        assert.match(m, /à parte/, 'a mensagem diz que as mudanças ficaram guardadas à parte: ' + m); assert.match(m, /saíram da tela/, m);
        await p.evaluate(() => window.VAC_CAD_RASC.mover('9', 44, 44));   /* a edição seguinte guarda à parte o rascunho com a diferença */
        const guard = await p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('linha.cad.rascunho.defeito-')).map(k => JSON.parse(localStorage.getItem(k))));
        assert.ok(guard.some(x => x && x.id === r.id && x.mudancas.fotos.some(f => f.nome === extra)), 'guardado à parte, com o mesmo id da enviada');
        if (modo === 'aprovar') { await p.evaluate(m => VAC_LINHA_QR.aplicar(m), { ...MAPA, id: 'mk9', geradoEm: '2026-12-24T12:00:00.000Z', aprovadas: [r.id] }); await p.reload(); await abreCad(p); }
        else assert.equal(await p.evaluate(id => window.VAC_CAD_RASC.descartar(id), r.id), true);
        assert.ok(!(await enviadas(p)).some(x => x.id === r.id), modo + ': a enviada saiu');
        const ch = await p.evaluate(() => window.VAC_CAD_RASC.idb.chaves()); assert.ok(ch.includes(r.id + '/' + extra), modo + ': a foto a mais do rascunho guardado à parte ficou no IndexedDB');
      }
      ok('V7b aprovar ou descartar a enviada não apaga as fotos do rascunho guardado à parte; a mensagem de memória cheia diz que as mudanças ficaram à parte e saíram da tela');
      /* c) proposta pendente (resposta da proposta.json perdida): Editar do mapa desligado, com o motivo */
      await p.evaluate(() => { localStorage.removeItem('linha.cad.rascunho'); for (const k of Object.keys(localStorage)) if (k.startsWith('linha.cad.rascunho.defeito-')) localStorage.removeItem(k); });
      r = await monta(p, 1, '#3a7'); await paraInicio(p); S.R.cair({ apos: 2, depois: true }); assert.match(await enviar(p, /Não enviou/), /^Não enviou/); S.R.voltar();
      assert.equal(await p.evaluate(() => window.VAC_CAD_RASC.pendente()), true, 'pendente');
      await p.setViewportSize({ width: 360, height: 640 });
      await planta();
      await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor();
      await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled);
      assert.ok(await p.locator('#cadMapaEd').isDisabled(), 'Editar desligado com a proposta pendente');
      assert.match(await p.locator('#cadMapaEd').getAttribute('title') || '', /pode já ter chegado ao Drive/, 'o botão diz por quê');
      assert.equal(await p.locator('#cadMapaEd').getAttribute('aria-describedby'), 'cadMapaPend');
      assert.match(await p.locator('#cadMapaPend').innerText(), /pode já ter chegado ao Drive[\s\S]*Enviar ao Drive/, 'nota visível no mapa');
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sem rolagem lateral a 360 px');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor();
      assert.match(await enviar(p, /Já recebido no Drive|Enviado ao Drive/), /1 foto/);
      await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor();
      await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled);
      assert.ok(!(await p.locator('#cadMapaEd').isDisabled()) && !(await p.locator('#cadMapaPend').count()), 'depois do envio, Editar volta e a nota sai');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor({ state: 'attached' });
      ok('V7c com a proposta pendente, Editar do mapa fica desligado e diz por quê (título e nota visível, 360 px)');
      /* d) envio que FALHA com o mapa aberto: Editar e Desfazer do mapa voltam */
      r = await monta(p, 2, '#a73'); await paraInicio(p); let solta; const parou = new Promise(ok2 => { S.espera = o => (o.acao === 'cadEnviar' && o.nome === r.mudancas.fotos[1].nome ? new Promise((res, rej) => { solta = rej; ok2(); }) : null); });
      await p.click('#cadEnviar'); await parou; await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor();
      await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled); assert.ok(await p.locator('#cadMapaEd').isDisabled(), 'travado durante o envio');
      S.espera = null; solta(new Error('rede caiu (simulado)')); await p.waitForFunction(() => !document.querySelector('#cadMapaEd').disabled, null, { timeout: 30000 });
      await p.click('#cadMapaEd'); await p.locator('#cadMapaDesf').waitFor(); assert.ok(!(await p.locator('#cadMapaDesf').isDisabled()), 'Desfazer do mapa solto depois do envio que falhou');
      assert.ok(await rasc(p), 'o envio falhou: o rascunho continua'); assert.ok(!(await enviadas(p)).some(x => x.id === r.id), 'nada congelou');
      await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); assert.match(await status(p), /^Não enviou/);
      ok('V7d envio que falhou com o mapa aberto: Editar e Desfazer do mapa voltam');
      /* e) telas do ADM a 360 e 390 px com a DejaVu: sem rolagem lateral e alvos de 44 px (início com rascunho e enviada, ficha com fotos, + Filho, marcas e mapa em edição) */
      const mede = n => p.evaluate(n => { const vis = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        return { n, lat: document.documentElement.scrollWidth - innerWidth, alvos: [...document.querySelectorAll('button,a,input:not([type=file]),select')].filter(vis).filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).map(e => (e.id || e.textContent).trim().slice(0, 24) + ':' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height)) }; }, n);
      const Rm = [];
      for (const w of [360, 390]) { await p.setViewportSize({ width: w, height: w === 360 ? 640 : 844 }); await p.addStyleTag({ content: ':root{--f:"DejaVu Sans",sans-serif!important}' });
        await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); Rm.push(await mede(w + ' início'));
        await p.evaluate(() => { location.hash = '#eq=EQ10'; }); await p.locator('#cadCod').waitFor(); Rm.push(await mede(w + ' ficha com fotos'));
        await p.click('#cadFilho'); await p.locator('#cadFilhoF').waitFor(); Rm.push(await mede(w + ' + Filho')); await p.click('#cadFilhoX');
        const ch = p.waitForEvent('filechooser'); await p.locator('#cadGaleria').click(); const b64 = await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 48; const u = new Uint8Array(await (await new Promise(res => c.toBlob(res, 'image/jpeg', 0.9))).arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); });
        await (await ch).setFiles({ name: 'IMG.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(b64, 'base64') }); await p.locator('#cadMk #cadMkImg').waitFor(); Rm.push(await mede(w + ' marcas'));
        await p.click('#cadMkX'); await p.locator('#cadMk').waitFor({ state: 'detached' });
        await planta(); await p.evaluate(() => { location.hash = '#mapa'; }); await p.locator('#cadMapaEd').waitFor(); await p.waitForFunction(() => document.querySelector('#cadMapaMais') && !document.querySelector('#cadMapaMais').disabled);
        await p.click('#cadMapaEd'); await p.locator('#cadMapaDesf').waitFor(); Rm.push(await mede(w + ' mapa em edição')); await p.evaluate(() => { location.hash = '#inicio'; }); await p.locator('#cadRasc').waitFor(); }
      for (const r of Rm) { assert.ok(r.lat <= 0, r.n + ': rolagem lateral ' + r.lat); assert.deepEqual(r.alvos, [], r.n + ': alvos < 44 px'); }
      await ctx.close(); ok('V7e telas do ADM a 360 e 390 px com a DejaVu: sem rolagem lateral, alvos de 44 px'); }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
  assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  console.log('ok cad-celular-envio');
})().catch(e => { console.error(e.message ? e.message.slice(0, 5000) : e); process.exit(1); });
