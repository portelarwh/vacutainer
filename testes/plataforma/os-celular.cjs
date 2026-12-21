// Plataforma 3.2.42 · MAN-FOTOS-B (pedido do responsável, 07/12/2026): a OS e o celular se encontram pelo osId/apId.
//  B1 · importação: apontamento do celular com osId vai para a OS que já existe (sem criar OS nova, sem duplicar, sem mexer no status);
//       sem osId (ou osId que não existe) continua criando a OS como antes.
//  B2 · envio: Equipamentos gera o pacote 'linha-os' (OS abertas) em QR/arquivo.
//  B3 · celular: o Linha recebe o pacote e a Manutenção oferece "Já existe OS aberta".
// Dados fictícios (demonstração).
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = t => console.log('ok ' + t);
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto(base + '?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });

    // ---------- B1 · importação na OS existente ----------
    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'apA1', apId: 'apA1', eq: 'EQ03', eqn: 'Tullip', mf: '', mfn: '', parou: false, ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Mola quebrada', causa: 'Fadiga', acao: 'Troca da mola', pecas: ['Mola 12 mm'], sit: 'concluida', tec: 'Técnico Fictício', tecId: '', obs: '', osId: 'OS-T-0091', fotos: [{ etq: 'Antes', leg: 'mola solta' }, { etq: 'Depois', leg: '' }], ...o });
    const est = () => f.evaluate(() => ({ n: Store.data.os.length, o: JSON.parse(JSON.stringify(Store.data.os.find(o => o.id === 'OS-T-0091'))) }));
    const e0 = await est();
    // plano: aponta para a OS existente
    const pl = await f.evaluate(P => { const X = EqImp.plano(P); return { alvo: X.alvo && X.alvo.id, ja: !!X.ja, e: !!X.e, av: X.av }; }, pac());
    assert.equal(pl.alvo, 'OS-T-0091'); assert.equal(pl.ja, false); assert.deepEqual(pl.av, []);
    const prev = await f.evaluate(P => EqImp.prevHtml(EqImp.plano(P)), pac()); assert.match(prev, /OS-T-0091/); assert.match(prev, /2 fotos/);
    const id = await f.evaluate(P => EqImp.aplicar(P), pac()); assert.equal(id, 'OS-T-0091', 'devolve a OS que recebeu o apontamento');
    const e1 = await est(); assert.equal(e1.n, e0.n, 'não criou OS nova');
    assert.equal(e1.o.status, e0.o.status, 'o status da OS não muda'); assert.equal(e1.o.titulo, e0.o.titulo, 'a OS existente não é reescrita');
    const ap = e1.o.apontamentos.find(x => x.id === 'ap-apA1'); assert.ok(ap, 'apontamento ap-<apId> na OS');
    assert.match(ap.txt, /Troca da mola/); assert.match(ap.txt, /Mola 12 mm/); assert.deepEqual(ap.cel.fotos, [{ etq: 'Antes', leg: 'mola solta' }, { etq: 'Depois', leg: '' }]);
    assert.equal(ap.cel.apId, 'apA1'); assert.equal(ap.cel.sit, 'concluida'); assert.equal(ap.cel.duracaoMin, 40);
    assert.equal(e1.o.apontamentos.length, e0.o.apontamentos.length + 1);
    // reimportar o mesmo apId: não duplica, avisa "já importado"
    const pl2 = await f.evaluate(P => { const X = EqImp.plano(P); return { ja: X.ja && X.ja.id }; }, pac()); assert.equal(pl2.ja, 'OS-T-0091');
    assert.equal(await f.evaluate(P => EqImp.aplicar(P), pac()), 'OS-T-0091'); const e2 = await est(); assert.equal(e2.o.apontamentos.length, e1.o.apontamentos.length, 'reimportar não duplica'); assert.equal(e2.n, e0.n);
    ok('B1: osId existente recebe o apontamento (ap-<apId>) com o bloco cel; sem OS nova, sem mudar status; reimportar não duplica');
    // osId de outro equipamento: recusa; osId inexistente: avisa e cria a OS como antes
    const errEq = await f.evaluate(P => { try { EqImp.aplicar(P); return ''; } catch (e) { return e.message; } }, pac({ id: 'apB2', apId: 'apB2', osId: 'OS-T-0070' }));
    assert.match(errEq, /OS-T-0070.*EQ05|outro equipamento/i, 'OS de outro equipamento não recebe'); assert.equal((await est()).n, e0.n);
    const plX = await f.evaluate(P => EqImp.plano(P).av.join(' | '), pac({ id: 'apC3', apId: 'apC3', osId: 'OS-NAO-EXISTE' })); assert.match(plX, /OS-NAO-EXISTE.*não existe|não encontrada/i);
    const idN = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apC3', apId: 'apC3', osId: 'OS-NAO-EXISTE' })); assert.notEqual(idN, 'OS-T-0091'); assert.equal((await est()).n, e0.n + 1, 'osId que não existe: cria a OS como antes');
    const idS = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apD4', apId: undefined, osId: '' })); assert.match(idS, /^OS-/); assert.equal((await est()).n, e0.n + 2, 'sem osId: cria a OS como antes');
    ok('B1: OS de outro equipamento é recusada; osId inexistente e atendimento sem osId criam a OS como antes');
    // detalhe da OS mostra o apontamento do celular com as fotos
    await f.evaluate(() => { App.osSel = 'OS-T-0091'; render(); }); await f.waitForSelector('#apNovo');
    assert.match(await f.locator('.sec2', { hasText: 'Apontamentos' }).innerText(), /Troca da mola[\s\S]*2 fotos/, 'detalhe da OS lembra que há fotos no PDF');
    ok('B1: o detalhe da OS mostra o apontamento do celular e "2 fotos (no PDF)"');

    // ---------- B2 · Equipamentos envia as OS abertas ----------
    await f.evaluate(() => { App.osSel = null; render(); }); await f.waitForSelector('#osEnvCel');
    const pk = await f.evaluate(() => JSON.parse(JSON.stringify(EqEnv.pacote())));
    assert.equal(pk.a, 'linha-os'); assert.equal(pk.v, 1); assert.ok(pk.id && pk.geradoEm);
    const abertas = await f.evaluate(() => Store.data.os.filter(o => OS_ABERTA.includes(o.status)).map(o => o.id).sort());
    assert.deepEqual(pk.os.map(o => o.id).sort(), abertas, 'só as OS abertas (aberta, programada, em execução)');
    assert.ok(!pk.os.some(o => o.id === 'OS-T-0070'), 'OS concluída não vai');
    const o91 = pk.os.find(o => o.id === 'OS-T-0091'); assert.equal(o91.eq, 'EQ03'); assert.equal(o91.sint, 'Trocar mola do batente'); assert.equal(o91.status, 'aberta'); assert.equal(o91.resp, await f.evaluate(() => nomeOS(Store.data.os.find(o => o.id === 'OS-T-0091'))), 'responsável pelo nome atual do cadastro');
    ok('B2: pacote linha-os v1 traz só as OS abertas, com id, equipamento, descrição, status e responsável');
    await f.click('#osEnvCel'); await f.waitForSelector('#cqQr svg'); assert.match(await f.locator('#cqSt, .mod-bg').first().innerText(), /./);
    const partes = await f.evaluate(() => EqEnv.partes(EqEnv.pacote()).then(p => p));
    assert.match(partes[0], /^MT1:[a-z0-9]+:1\/\d+:Z/, 'partes no mesmo formato do cadastro (MT1, deflate-raw)');
    const zlib = require('zlib'), junta = partes.map(x => x.split(':').slice(3).join(':')).join(''); const dec = JSON.parse(zlib.inflateRawSync(Buffer.from(junta.slice(1), 'base64')).toString());
    assert.equal(dec.a, 'linha-os'); assert.equal(dec.os.length, abertas.length, 'o QR leva o mesmo conteúdo do arquivo');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#cqArq')]); assert.equal(dl.suggestedFilename(), 'os-linha.json');
    const arq = JSON.parse(fs.readFileSync(await dl.path(), 'utf8')); assert.equal(arq.a, 'linha-os'); assert.equal(arq.os.length, abertas.length);
    ok('B2: botão "Enviar OS ao celular" abre o QR em partes e o arquivo os-linha.json com o mesmo conteúdo');
    await f.click('.mod-bg [data-ok]');

    // ---------- B3 · celular: o Linha recebe a lista e a Manutenção usa ----------
    const site = fs.mkdtempSync(path.join(os.tmpdir(), 'os-cel-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
    const srv2 = http.createServer((q, r) => { const f2 = path.join(site, q.url.split('?')[0] === '/' ? 'index.html' : q.url.split('?')[0].slice(1)); if (!f2.startsWith(site) || !fs.existsSync(f2)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(f2)); });
    await new Promise(r => srv2.listen(0, '127.0.0.1', r));
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
    await ctx.addInitScript(() => { localStorage.setItem('linha.instalado','1'); if (!localStorage.getItem('mm.cfg')) localStorage.setItem('mm.cfg', JSON.stringify({ linha: 'Linha', maqs: [{ c: 'EQ03', n: 'Tullip' }, { c: 'EQ01', n: 'Outra' }], modos: [{ c: 'F1', n: 'Desgaste' }], pessoas: [], rev: 1 })); });
    const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push('celular: ' + e.message)); cel.on('dialog', d => d.accept());
    await cel.goto('http://127.0.0.1:' + srv2.address().port + '/'); await cel.waitForSelector('[data-m="man"]');
    const ret = await cel.evaluate(P => window.VAC_LINHA_QR.aplicar(P), pk); assert.deepEqual(ret, ['OS abertas (' + pk.os.length + ')']);
    assert.equal(await cel.evaluate(() => JSON.parse(localStorage.getItem('linha.os')).os.length), pk.os.length, 'a lista fica guardada no celular (funciona sem sinal)');
    assert.ok(await cel.evaluate(() => { try { window.VAC_LINHA_QR.aplicar({ a: 'linha-os', v: 1, os: 'x' }); return false; } catch (e) { return /OS/.test(e.message); } }), 'pacote malformado é recusado');
    await cel.click('[data-m="man"]'); await cel.locator('#novo').waitFor(); await cel.click('#novo'); await cel.waitForSelector('#eq');
    await cel.selectOption('#eq', 'EQ03'); await cel.waitForSelector('#folhaOS');
    assert.match(await cel.locator('#folhaOS').innerText(), /OS-T-0091[\s\S]*Trocar mola do batente/); assert.match(await cel.locator('#folhaOS').innerText(), /Lista de OS de/);
    await cel.click('#osSim'); await cel.waitForSelector('#vinculo'); assert.match(await cel.locator("#vinculo").innerText(), /Vinculado à OS-T-0091/); assert.doesNotMatch(await cel.locator("#vinculo").innerText(), /OS OS-/, "sem prefixo duplicado (ANX-13)");
    assert.equal(await cel.evaluate(() => AT[0].osId), 'OS-T-0091'); assert.equal(await cel.evaluate(() => pacote(AT[0]).osId), 'OS-T-0091', 'o pacote enviado leva o osId');
    await cel.selectOption('#eq', 'EQ01'); await cel.waitForFunction(() => AT[0].osId === ''); ok('B3: o Linha guarda a lista; a Manutenção avisa "Já existe OS aberta", vincula o osId e solta ao trocar de equipamento');
    await ctx.close(); srv2.close(); fs.rmSync(site, { recursive: true, force: true });

    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('os-celular: ok');
  } catch (e) { console.error('FALHA os-celular:', e.message); process.exitCode = 1; }
  finally { if (browser) await browser.close(); srv.close(); }
})();
