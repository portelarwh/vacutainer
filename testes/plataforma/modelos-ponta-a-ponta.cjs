// Checklist e formulários · fase 1 · Task 11: ponta a ponta, só com a interface e o Drive simulado (receptor v6 sem MODELOS_CHAVE, em Node), dados fictícios.
// Plataforma gera o pacote oficial → celular ADM aplica e publica → celular leitor baixa → ADM edita uma pergunta, cria outra e envia a proposta ao Drive →
// a plataforma recebe a proposta (Importações via celular) e a aprova na Linha 360° → novo pacote oficial (rev 1, `aprovadas`) → ADM aplica, o rascunho se limpa →
// o leitor baixa a versão 1 com as duas perguntas, a nova com o código dado pela plataforma.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-PONTA/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const ok = m => console.log('ok ' + m);
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-ponta-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const PLAT = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
  const srvL = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }), srvP = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(PLAT); }); let browser;
  try {
    await new Promise(r => srvL.listen(0, '127.0.0.1', r)); await new Promise(r => srvP.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const baseL = 'http://127.0.0.1:' + srvL.address().port + '/Linha.html', baseP = 'http://127.0.0.1:' + srvP.address().port, erros = [], externos = [], R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' });
    const celular = async ini => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); const j = q.method() === 'GET' ? R.get() : R.post(JSON.parse(q.postData())); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, { url: URL_RX, le: LE, grava: GRAVA });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(baseL); await p.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR && window.VAC_LINHA_MODELOS, null, { timeout: 30000 }); return { ctx, p };
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const oficial = p => p.evaluate(() => VAC_LINHA_MODELOS.oficial());

    // 1 · plataforma gera o pacote oficial (rev 0)
    const ctxP = await browser.newContext({ viewport: { width: 1440, height: 1000 } }), pg = await ctxP.newPage(); pg.on('pageerror', e => erros.push('plataforma: ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await pg.goto(baseP + '/?demo=1#/linha'); const lin0 = await (await pg.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await lin0.waitForSelector('#ficha'); await lin0.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    const pk0 = await lin0.evaluate(() => JSON.parse(JSON.stringify(ModelosEnv.pacote()))); assert.equal(pk0.rev, 0); const lim03 = pk0.cil.itens.find(i => i.id === 'LIM-03'); assert.ok(lim03, 'a semente tem LIM-03'); const min0 = lim03.min;
    ok('1 a plataforma gera o pacote oficial: rev 0, ' + pk0.cil.itens.length + ' perguntas');

    // 2 · ADM aplica e publica; leitor baixa
    const A = await celular(admIni); const r1 = await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pk0); assert.match(JSON.stringify(r1), /Modelos v0/);
    await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/modelos.json').rev, 0);
    const L = await celular(leitor); await L.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal((await oficial(L.p)).rev, 0); assert.equal(await L.p.evaluate(() => VAC_LINHA_MODELOS.ehAdm()), false);
    ok('2 ADM aplica o pacote e publica Gestao/modelos.json; o leitor baixa a mesma versão');

    // 3 · ADM edita uma pergunta, cria outra e envia a proposta pela tela
    await A.p.click('[data-m="chk"]'); await A.p.waitForSelector('#ckCab'); assert.match(await A.p.locator('#ckRasc').innerText(), /Rascunho \(0\)/);
    await A.p.click('[data-ckit="LIM-03"]'); await A.p.click('#ckEd'); await A.p.waitForSelector('#ckForm'); await A.p.fill('#f_min', String(min0 + 2)); await A.p.click('#fSalvar'); await A.p.waitForSelector('#ckCab');
    await A.p.click('#ckNovaPerg'); await A.p.waitForSelector('#ckForm'); await A.p.selectOption('#f_cat', 'LIM'); await A.p.fill('#f_o', 'Conferir a vedação do coater'); await A.p.fill('#f_como', 'Olhar a junta e passar o pano'); await A.p.fill('#f_crit', 'Sem vazamento'); await A.p.fill('#f_min', '4'); await A.p.click('#fSalvar'); await A.p.waitForSelector('#ckCab');
    assert.match(await A.p.locator('#ckRasc').innerText(), /Rascunho \(2\)/); await A.p.click('#ckRasc'); await A.p.click('#rEnviar'); await A.p.waitForFunction(() => /Enviado:/.test(document.querySelector('#rSt').textContent), null, { timeout: 15000 });
    const nomeP = 'proposta-r0-7001-1.json', prop = R.json('Checklist/' + nomeP); assert.ok(prop, 'a proposta chegou ao Drive'); assert.equal(prop.a, 'linha-modelos-proposta'); assert.equal(prop.base, 0); assert.equal(prop.porId, '7001'); assert.equal(prop.mudancas.length, 2);
    await A.p.click('#ckFecha'); ok('3 o ADM edita LIM-03 (' + min0 + ' → ' + (min0 + 2) + '), cria uma pergunta e envia ' + nomeP + ' ao Drive');

    // 4 · plataforma recebe e aprova
    await pg.evaluate(() => { location.hash = '#/importacoes'; }); await pg.locator('.import-row').first().waitFor();
    await pg.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await pg.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
    await adm.setInputFiles('#icArq', { name: nomeP, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(prop)) }); await adm.waitForSelector('#icOk'); assert.match(await adm.locator('#icOk').innerText(), /1 proposta\(s\) de modelos/);
    await adm.click('[data-impir="cel-linha"]'); const lin = await (await pg.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await lin.waitForSelector('#mdLinhas', { timeout: 30000 }); assert.equal(await lin.locator('#mdLinhas tr[data-mdl]').count(), 2); assert.equal(await lin.locator('[data-mdesc]').count(), 0, 'sem conflito');
    await lin.click('#mdAprovar'); await lin.waitForSelector('#mdOk'); assert.match(await lin.locator('#mdOk').innerText(), /2 mudança\(s\) aplicada\(s\)[\s\S]*Versão dos modelos: 1/);
    const pk1 = await lin.evaluate(() => JSON.parse(JSON.stringify(ModelosEnv.pacote()))); assert.equal(pk1.rev, 1); assert.deepEqual(pk1.aprovadas, [prop.id]);
    assert.equal(pk1.cil.itens.find(i => i.id === 'LIM-03').min, min0 + 2); const nova = pk1.cil.itens.find(i => i.o === 'Conferir a vedação do coater'); assert.ok(nova); assert.match(nova.id, /^LIM-1\d\d$/, 'o código da pergunta nova é dado pela plataforma');
    ok('4 a plataforma recebe a proposta, aprova (rev 1) e dá o código ' + nova.id + ' à pergunta nova');

    // 5 · ADM aplica a versão 1: rascunho se limpa; publica; leitor baixa
    const r5 = await A.p.evaluate(m => VAC_LINHA_QR.aplicar(m), pk1); assert.match(JSON.stringify(r5), /Modelos v1/);
    await A.p.reload(); await A.p.waitForFunction(() => window.VAC_LINHA_MODELOS); await A.p.click('[data-m="chk"]'); await A.p.waitForSelector('#ckCab'); assert.match(await A.p.locator('#ckRasc').innerText(), /Rascunho \(0\)/, 'a aprovação limpou o rascunho');
    assert.equal(await A.p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null); assert.match(await A.p.locator('[data-ckit="' + nova.id + '"]').innerText(), /Conferir a vedação do coater/);
    await A.p.evaluate(() => VAC_GESTAO.atualizar()); assert.equal(R.json('Gestao/modelos.json').rev, 1);
    await L.p.evaluate(() => VAC_GESTAO.atualizar()); const og = await oficial(L.p); assert.equal(og.rev, 1);
    await L.p.evaluate(() => { try { VAC_LINHA.trocar(); } catch (e) {} }); await L.p.reload(); await L.p.waitForSelector('.mods2 .mod'); await L.p.click('[data-m="chk"]'); await L.p.waitForSelector('#ckCab');
    assert.equal(await L.p.locator('[data-ck-adm], #ckRasc').count(), 0, 'o leitor só consulta'); assert.match(await L.p.locator('#ckCab').innerText(), /Versão 1/);
    await L.p.click('[data-ckit="' + nova.id + '"]'); const ficha = await L.p.locator('#ckFicha').innerText(); assert.match(ficha, /Conferir a vedação do coater/); assert.match(ficha, new RegExp(nova.id)); assert.match(ficha, /Sem vazamento/); await L.p.click('#ckFecha');
    await L.p.click('[data-ckit="LIM-03"]'); assert.match(await L.p.locator('#ckFicha').innerText(), new RegExp((min0 + 2) + ' min')); await L.p.click('#ckFecha');
    ok('5 o ADM aplica a versão 1 (rascunho limpo), publica; o leitor baixa a versão 1 e vê as duas perguntas');
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | ')); assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srvL.close(); srvP.close(); }
})().catch(e => { console.error(e); process.exit(1); });
