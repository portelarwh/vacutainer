// REP-09 (21/12/2026, decisão do responsável "Token só da plataforma") · modelos assinados pela plataforma, ponta a ponta, dados fictícios.
// A chave dos modelos fica só na plataforma (Administração › Parâmetros) e no receptor do Drive v6 (MODELOS_CHAVE); o celular ADM só repassa a assinatura.
//  S1. pacote adulterado no celular ADM é recusado pelo receptor com chave; o Drive fica com o oficial e o Indicadores continua publicando (falha antes do REP-09);
//  S2. Administração › Parâmetros grava a chave (mínimo 16, sem espaço) e a auditoria mostra "(oculto)";
//  S3. Linha 360° assina o pacote (HMAC-SHA256 sobre o JSON canônico, conferido aqui em Node) e o diálogo diz que está assinado; QR e arquivo levam a assinatura;
//  S4. celular ADM aplica e publica; o receptor com chave aceita; o leitor baixa com a assinatura;
//  S5. sem chave na plataforma: aviso no diálogo, pacote sem assinatura; o receptor com chave recusa e o sem chave aceita (como v5);
//  S6. em file:// (como o produto abre) o Chromium assina igual (crypto.subtle).
// Receptor v6 em Node (testes/receptor-sim.cjs); a assinatura esperada é calculada aqui com node:crypto, sem usar o código do produto.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), crypto = require('crypto'), { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-ASSINA/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio', CHAVE = 'chave-ficticia-modelos-2026';
const ok = m => console.log('ok ' + m);
const canon = v => Array.isArray(v) ? '[' + v.map(x => (x === undefined ? 'null' : canon(x))).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}' : JSON.stringify(v === undefined ? null : v);
const hmac = (o, k) => { const { assinatura: _a, ...c } = o; return crypto.createHmac('sha256', k).update(canon(JSON.parse(JSON.stringify(c)))).digest('hex'); };
const pac = (id, rev, em, texto) => ({ a: 'linha-modelos', v: 1, id, rev, geradoEm: em, semente: '1.4', aprovadas: [], cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }],
  itens: [{ id: 'SEG-01', cat: 'SEG', o: texto || 'Paramentação e EPI', como: 'Colocar EPI', crit: 'EPI completo', resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia' }], centerline: [] }, form: { modelos: [] } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-assina-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const ARQ_P = path.resolve(__dirname, '../../Plataforma.html'), PLAT = fs.readFileSync(ARQ_P);
  const srvL = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }), srvP = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(PLAT); }); let browser;
  try {
    await new Promise(r => srvL.listen(0, '127.0.0.1', r)); await new Promise(r => srvP.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const baseL = 'http://127.0.0.1:' + srvL.address().port + '/Linha.html', baseP = 'http://127.0.0.1:' + srvP.address().port, erros = [], externos = [];
    const celular = async (R, corpos, ini) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); corpos.push(o); j = R.post(o); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, { url: URL_RX, le: LE, grava: GRAVA });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(baseL); await p.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR && window.VAC_LINHA_MODELOS, null, { timeout: 30000 }); return { ctx, p };
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const aplicar = (p, o) => p.evaluate(m => VAC_LINHA_QR.aplicar(m), o), atualizar = p => p.evaluate(() => VAC_GESTAO.atualizar());

    // S1 · adulterado recusado (o pacote oficial é assinado aqui com a mesma chave do receptor, como a plataforma faz)
    {
      const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x', MODELOS_CHAVE: CHAVE }), cA = [];
      const A = await celular(R, cA, admIni), oficial = pac('s1', 1, '2026-12-20T10:00:00.000Z'); oficial.assinatura = hmac(oficial, CHAVE);
      await aplicar(A.p, oficial); const r1 = await atualizar(A.p); assert.equal(r1.ok, true, JSON.stringify(r1));
      assert.equal(R.json('Gestao/modelos.json').assinatura, oficial.assinatura, 'o oficial assinado é aceito');
      const adult = { ...pac('s1x', 1, '2026-12-20T11:00:00.000Z', 'Pular a paramentação'), assinatura: oficial.assinatura };   // texto trocado, assinatura copiada do oficial
      await aplicar(A.p, adult); const r2 = await atualizar(A.p);
      const pub = R.json('Gestao/modelos.json'); assert.equal(pub.cil.itens[0].o, 'Paramentação e EPI', 'o receptor recusou o adulterado: o Drive fica com o oficial');
      const post = cA.filter(o => o.nome === 'modelos.json' && o.conteudo).pop(); assert.equal(JSON.parse(post.conteudo).assinatura, oficial.assinatura, 'o celular repassou a assinatura no POST');
      assert.match(String(r2.aviso || ''), /recusou os modelos v1 \(assinatura dos modelos não confere\)/, 'Atualizar avisa: ' + JSON.stringify(r2));
      assert.equal(r2.ok, true, 'a recusa dos modelos não derruba o resto da publicação');
      assert.match(await A.p.evaluate(() => VAC_LINHA_MODELOS.erro()), /pacote novo, gerado com a chave/);
      assert.equal(await A.p.evaluate(() => localStorage.getItem('linha.gestao.mdPend')), '', 'o recusado sai da fila (não tenta de novo a cada 15 min)');
      const n = cA.filter(o => o.nome === 'modelos.json' && o.conteudo).length; await atualizar(A.p); assert.equal(cA.filter(o => o.nome === 'modelos.json' && o.conteudo).length, n, 'não reenvia o recusado');
      await A.p.click('[data-m="chk"]'); await A.p.waitForSelector('#ckErro'); assert.match(await A.p.locator('#ckErro').innerText(), /recusou os modelos/);
      await A.ctx.close();
      ok('S1 pacote adulterado (assinatura copiada) é recusado pelo receptor v6; o Drive fica com o oficial; o ADM vê o motivo e a publicação segue');
    }

    // S2 · chave na Administração › Parâmetros
    const ctxP = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), pg = await ctxP.newPage(); pg.on('pageerror', e => erros.push('plataforma: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.goto(baseP + '/?demo=1'); await pg.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    const adm = async () => { await pg.evaluate(() => { location.hash = '#/portal'; }); const f = await (await pg.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
      await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D); await f.evaluate(() => { location.hash = '#cadastros/parametros'; }); await f.waitForSelector('#sGerOk'); return f; };
    let f = await adm();
    assert.equal(await f.getAttribute('#sChave', 'type'), 'password', 'campo de senha');
    await f.fill('#sChave', 'curta'); await f.click('#sGerOk'); assert.match(await f.locator('#sGerOkMsg').innerText(), /pelo menos 16/);
    assert.equal(await f.evaluate(() => Cad.D.parametros.chaveModelos ?? null), null, 'chave curta não grava');
    await f.click('#sChaveGera'); assert.match(await f.inputValue('#sChave'), /^[0-9a-f]{32}$/, 'Gerar chave: 32 caracteres aleatórios');
    await f.fill('#sChave', CHAVE); await f.click('#sGerOk'); await f.waitForFunction(k => Cad.D.parametros.chaveModelos === k, CHAVE);
    f = await adm(); assert.equal(await f.inputValue('#sChave'), '', 'a chave salva não volta para a tela');
    assert.ok(!(await f.content()).includes(CHAVE), 'a chave não fica no DOM da página');
    assert.match(await f.getAttribute('#sChave', 'placeholder'), /definida/);
    await f.click('#sGerOk'); await f.waitForTimeout(200); assert.equal(await f.evaluate(() => Cad.D.parametros.chaveModelos), CHAVE, 'campo vazio mantém a chave');
    const aud = await f.evaluate(() => JSON.stringify((Cad.D.auditoria || []).filter(a => a.campo === 'chaveModelos')));
    assert.ok(aud.includes('(oculto)') && !aud.includes('chave-ficticia'), 'a auditoria não guarda a chave: ' + aud);
    ok('S2 Administração › Parâmetros grava a Chave dos modelos (curta recusada, Gerar chave, não volta para a tela, vazio mantém) e a auditoria mostra "(oculto)"');

    // S3 · Linha 360° assina
    const linha = async () => { await pg.evaluate(() => { location.hash = '#/linha'; }); const l = await (await pg.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
      await l.waitForSelector('#ficha'); await l.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); return l; };
    let lin = await linha();
    const pk = await lin.evaluate(async () => JSON.parse(JSON.stringify(await ModelosEnv.assinado())));
    assert.match(pk.assinatura || '', /^[0-9a-f]{64}$/, 'pacote com assinatura'); assert.equal(pk.assinatura, hmac(pk, CHAVE), 'HMAC-SHA256 sobre o JSON canônico, igual ao de Node');
    assert.ok(!JSON.stringify(pk).includes(CHAVE), 'a chave não vai no pacote');
    await lin.evaluate(() => ModelosEnv.abrir()); await lin.waitForSelector('#modelosAssin'); assert.match(await lin.locator('#modelosAssin').innerText(), /Assinado com a chave dos modelos/);
    const [dl] = await Promise.all([lin.page().waitForEvent('download'), lin.click('#modelosArq')]); const arqJ = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(arqJ.assinatura, hmac(arqJ, CHAVE), 'o arquivo modelos-linha.json leva a assinatura certa'); await lin.click('#modelosFecha');
    ok('S3 Linha 360° assina o pacote (HMAC conferido em Node); o diálogo diz "Assinado" e o arquivo leva a assinatura, sem a chave');

    // S4 · ADM publica, receptor com chave aceita, leitor baixa
    {
      const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x', MODELOS_CHAVE: CHAVE }), cA = [];
      const A = await celular(R, cA, admIni); assert.match(JSON.stringify(await aplicar(A.p, arqJ)), /Modelos v0/);
      assert.equal(await A.p.evaluate(() => VAC_LINHA_MODELOS.oficial().assinatura), arqJ.assinatura, 'o celular guarda a assinatura');
      const r = await atualizar(A.p); assert.equal(r.ok, true, JSON.stringify(r)); assert.ok(!r.aviso, 'sem aviso');
      assert.equal(R.json('Gestao/modelos.json').assinatura, arqJ.assinatura, 'receptor com chave aceitou');
      const L = await celular(R, [], leitor); await atualizar(L.p); const og = await L.p.evaluate(() => VAC_LINHA_MODELOS.oficial());
      assert.equal(og.rev, 0); assert.equal(og.assinatura, arqJ.assinatura); assert.equal(og.cil.itens.length, arqJ.cil.itens.length);
      assert.ok(!JSON.stringify(cA).includes(CHAVE), 'a chave nunca passou pelo celular');
      await A.ctx.close(); await L.ctx.close();
      ok('S4 celular ADM publica o pacote da plataforma; o receptor com chave aceita; o leitor baixa ' + og.cil.itens.length + ' perguntas com a assinatura');
    }

    // S5 · sem chave na plataforma
    f = await adm(); await f.check('#sChaveTira'); await f.click('#sGerOk'); await f.waitForFunction(() => !Cad.D.parametros.chaveModelos);
    lin = await linha(); const pk0 = await lin.evaluate(async () => JSON.parse(JSON.stringify(await ModelosEnv.assinado())));
    assert.equal(pk0.assinatura, undefined, 'sem chave: pacote sem assinatura');
    await lin.evaluate(() => ModelosEnv.abrir()); await lin.waitForSelector('#modelosAssin'); assert.match(await lin.locator('#modelosAssin').innerText(), /Sem chave dos modelos: o receptor do Drive com chave recusará este pacote/); await lin.click('#modelosFecha');
    {
      const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x', MODELOS_CHAVE: CHAVE }), A = await celular(R, [], admIni);
      await aplicar(A.p, pk0); const r = await atualizar(A.p); assert.match(String(r.aviso), /sem assinatura da plataforma/); assert.equal(R.json('Gestao/modelos.json'), null);
      const R5 = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' }), B = await celular(R5, [], admIni);
      await aplicar(B.p, pk0); assert.equal((await atualizar(B.p)).ok, true); assert.equal(R5.json('Gestao/modelos.json').rev, 0, 'receptor sem MODELOS_CHAVE aceita como v5');
      await A.ctx.close(); await B.ctx.close();
    }
    ok('S5 sem chave: aviso no diálogo e pacote sem assinatura; receptor com chave recusa, sem chave aceita');
    await ctxP.close();

    // S6 · file:// (como o produto abre no Chrome/Edge)
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(); p.on('pageerror', e => erros.push('file: ' + e.message));
      await p.goto(pathToFileURL(ARQ_P).href + '?demo=1#/linha'); const l = await (await p.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
      await l.waitForFunction(() => typeof MOD_ASSINA !== 'undefined' && window.vacPagina?.pronto(), null, { timeout: 60000 });
      const o = pac('f1', 3, '2026-12-21T09:00:00.000Z', 'Ação — ç ã 🚀'), s = await l.evaluate(async ([o, k]) => ({ seguro: isSecureContext, a: (await MOD_ASSINA.assinar(o, k)).assinatura }), [o, CHAVE]);
      assert.equal(s.seguro, true, 'file:// é contexto seguro'); assert.equal(s.a, hmac(o, CHAVE), 'mesma assinatura em file://, com acento e emoji');
      await ctx.close();
      ok('S6 em file:// o Chromium assina igual (crypto.subtle; acentos e emoji em UTF-8)');
    }
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | ')); assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srvL.close(); srvP.close(); }
})().catch(e => { console.error(e); process.exit(1); });
