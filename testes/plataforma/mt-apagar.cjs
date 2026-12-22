// Operação 1.4 · Linha 0.17 · plataforma 3.2.46 (pedido do responsável, 08/12/2026): apagar turno no celular e aviso de "verificar
// manualmente" na plataforma. Dados fictícios. Prova:
//  1. Histórico: cada turno tem ⋮ e abre a mesma folha ao segurar o dedo (toque normal continua abrindo o relatório);
//  2. apagar: confirma, some da lista, Desfazer devolve; turno já enviado avisa que a plataforma NÃO é alterada e entra em `alteracoes`;
//  3. turno aberto: "Descartar este turno"; reabrir vale para qualquer dia; turno enviado e reaberto volta a ser enviado, marcado como alterado;
//  4. Linha: Enviar lista o aviso do turno apagado e o turno alterado; o pacote leva `alteracoes` e `alt`; só marca como avisado no "leu tudo";
//  5. plataforma: Importações mostra "Verificar manualmente" (apagado e corrigido), sem gravar base nenhuma; "Já conferi" tira o aviso;
//  6. iPhone: ajuste da data só dentro de @supports; sem erro de JavaScript e sem internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mt-apagar-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u.startsWith('/plataforma')) { r.setHeader('Content-Type', 'text/html; charset=utf-8'); return r.end(html); }
    const f = path.join(dir, u === '/' ? 'index.html' : u.slice(1));
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], hoje = new Date('2026-12-08T15:00:00-03:00');
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }],
      maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const slots = [{ de: '06:00', ate: '07:00', real: 41, par: [] }, { de: '07:00', ate: '08:00', real: 38, par: [] }];
    const turno = (id, dia, fechado, extra) => ({ id, data: dia, turno: 'T1', operador: 'Técnico Fictício', operadorId: '', cat: '360060', lote: '6264985', op: '19457510', fechado, fechadoEm: fechado ? dia + 'T17:05:00.000Z' : null,
      slots, scrapModo: 'total', scrapTotal: 230, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: '', ...extra });
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Técnico Fictício',
      'mt.turnos': [turno('tlivre', '2026-12-05', true), turno('tenv', '2026-12-06', true, { enviadoEm: '2026-12-06T18:00:00.000Z' }), turno('tenv2', '2026-12-04', true, { enviadoEm: '2026-12-04T18:00:00.000Z' }), turno('taberto', '2026-12-08', false)] };
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive (2.5.0) vem ligado de fábrica; este teste não trata dele */
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.addInitScript(s => { try { delete Navigator.prototype.canShare; } catch (e) {} if (!localStorage.getItem('ma.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('ma.semente', '1'); } }, semente);
    const cel = await ctx.newPage(); cel.on('pageerror', e => erros.push('celular: ' + e.message)); cel.on('dialog', d => d.accept());
    await cel.addInitScript(() => (window.VAC_TUDO = true)); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await cel.clock.setFixedTime(hoje); await cel.goto(base);
    const semToast = () => cel.evaluate(() => document.querySelectorAll('.toast').forEach(e => e.remove()));
    const lista = () => cel.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).map(t => t.id));
    const abreHist = async () => { await cel.evaluate(() => { location.hash = '#historico'; }); await cel.waitForSelector('#hde'); await cel.fill('#hde', '2026-12-01'); await cel.locator('#hde').dispatchEvent('change'); await cel.waitForSelector('[data-rel="tenv2"]'); };
    await cel.click('[data-m="op"]'); await cel.waitForSelector('#lancar');
    const VER = String(html).match(/VERSAO='(\d+\.\d+\.\d+)'/)[1]; assert.ok((await cel.textContent('body')).includes('versão ' + VER), 'versão ' + VER); await abreHist();

    // ---------- 1) ⋮ e segurar ----------
    assert.equal(await cel.locator('[data-mais]').count(), 3, 'um ⋮ em cada turno fechado');
    await cel.click('[data-mais="tlivre"]'); await cel.waitForSelector('.sheet .acao');
    assert.deepEqual(await cel.locator('.sheet .acao').allTextContents(), ['Prévia do relatório', 'Reabrir para corrigir', 'Apagar turno', 'Cancelar']); await cel.click('#fFecha'); assert.equal(await cel.locator('.sheet').count(), 0);
    const bb = await cel.locator('[data-rel="tlivre"]').boundingBox(); await cel.mouse.move(bb.x + 40, bb.y + 20); await cel.mouse.down(); await cel.waitForTimeout(800); await cel.mouse.up();
    await cel.waitForSelector('.sheet .acao'); assert.match(await cel.locator('.sheet h3').textContent(), /05\/12\/2026/); assert.match(await cel.evaluate(() => location.hash), /historico/, 'segurar não abriu o relatório'); await cel.click('#fFecha');
    await cel.click('[data-rel="tlivre"]'); await cel.waitForSelector('#waPdf'); await cel.evaluate(() => { location.hash = '#historico'; }); await cel.waitForSelector('[data-rel="tenv"]');
    ok('Histórico: ⋮ em cada turno e a mesma folha ao segurar o dedo; toque normal abre o relatório');

    // ---------- 2) apagar ----------
    let msg = ''; cel.removeAllListeners('dialog'); cel.on('dialog', d => { msg = d.message(); d.accept(); });
    await cel.evaluate(() => {
      window.setItemOriginal = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === 'mt.alteracoes') throw new DOMException('Quota', 'QuotaExceededError');
        return window.setItemOriginal.call(this, key, value);
      };
    });
    await cel.click('[data-mais="tenv"]'); await cel.click('#fApagar');
    assert.ok((await lista()).includes('tenv'), 'turno enviado fica salvo se não for possível gravar o aviso');
    assert.equal(await cel.locator('.toast .tact').count(), 0);
    await cel.evaluate(() => { Storage.prototype.setItem = window.setItemOriginal; });
    await semToast();
    await cel.click('[data-mais="tlivre"]'); await cel.click('#fApagar'); await cel.waitForFunction(() => !document.querySelector('[data-rel="tlivre"]'));
    assert.match(msg, /Apagar este turno do celular\?[\s\S]*05\/12\/2026/); assert.doesNotMatch(msg, /Já foi enviado/); assert.deepEqual(await lista(), ['tenv', 'tenv2', 'taberto']);
    assert.equal(await cel.evaluate(() => localStorage.getItem('mt.alteracoes')), null, 'turno que nunca foi enviado não gera aviso');
    await cel.click('.toast .tact'); await cel.waitForSelector('[data-rel="tlivre"]'); await semToast(); assert.deepEqual((await lista()).sort(), ['taberto', 'tenv', 'tenv2', 'tlivre'], 'Desfazer devolve');
    await cel.click('[data-mais="tenv"]'); await cel.click('#fApagar'); await cel.waitForFunction(() => !document.querySelector('[data-rel="tenv"]'));
    assert.match(msg, /Já foi enviado à plataforma em 06\/12\/2026\. Apagar aqui NÃO apaga os apontamentos de lá/);
    let alt = await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.alteracoes'))); assert.equal(alt.length, 1); assert.deepEqual([alt[0].id, alt[0].tipo, alt[0].d, alt[0].t], ['tenv', 'apagado', '2026-12-06', 'T1']);
    await cel.click('.toast .tact'); await cel.waitForSelector('[data-rel="tenv"]'); await semToast(); assert.equal(await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.alteracoes')).length), 0, 'Desfazer também tira o aviso');
    await cel.click('[data-mais="tenv"]'); await cel.click('#fApagar'); await cel.waitForFunction(() => !document.querySelector('[data-rel="tenv"]')); await cel.waitForTimeout(100);
    assert.equal(await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.alteracoes')).length), 1);
    ok('apagar: confirma com o resumo do turno, Desfazer devolve; já enviado avisa que a plataforma não é alterada e entra em alteracoes');

    await semToast();
    // ---------- 3) descartar aberto e reabrir em qualquer dia ----------
    /* #inicio dentro do Linha volta ao topo com history.go (assíncrono): espera o topo (vacD 0) antes de tocar em Lançar, senão a volta cai por cima do turno aberto (mesma causa do imp-celular) */
    await cel.evaluate(() => { location.hash = '#inicio'; }); await cel.waitForSelector('#lancar'); await cel.waitForFunction(() => history.state && history.state.vacD === 0); await cel.click('#lancar'); await cel.waitForSelector('#descartar');
    await cel.click('#descartar'); await cel.waitForSelector('#lancar'); assert.ok(!(await lista()).includes('taberto'), 'turno aberto descartado'); await cel.click('.toast .tact'); await semToast(); assert.ok((await lista()).includes('taberto'));
    await abreHist(); await cel.click('[data-mais="tenv2"]'); await cel.click('#fReab'); await cel.waitForSelector('#fechar');
    assert.match(msg, /já foi enviado à plataforma\. Se você corrigir/); const t2 = await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).find(x => x.id === 'tenv2'));
    assert.equal(t2.fechado, false, 'reabre turno de outro dia'); assert.ok(t2.alteradoEm && t2.alteradoEm > t2.enviadoEm);
    await cel.click('#fechar'); await cel.click('#fok'); await cel.waitForSelector('#waPdf'); await abreHist();
    assert.match(await cel.locator('[data-rel="tenv2"]').innerText(), /alterado após envio/, 'selo no Histórico');
    ok('turno aberto pode ser descartado; reabrir vale para qualquer dia; turno enviado e corrigido ganha o selo "alterado após envio"');

    // ---------- 4) Linha: enviar ----------
    await cel.evaluate(() => localStorage.setItem('mt.turnos', JSON.stringify(JSON.parse(localStorage.getItem('mt.turnos')).filter(x => x.id !== 'tlivre'))));   // tira o único turno nunca enviado: só ficam o corrigido e o aviso
    await cel.evaluate(() => { document.querySelector('[data-rel]'); VAC_LINHA.trocar(); }).catch(() => {});
    await cel.waitForSelector('#dados'); await cel.click('#dados'); assert.match(await cel.locator('#envp').innerText(), /2 novo\(s\)/, 'o turno alterado e o aviso do apagado contam como novos');
    await cel.click('#envp'); assert.match(await cel.locator('#vl').innerText(), /Avisos · 1 turno\(s\) apagado\(s\) depois de enviado[\s\S]*06\/12\/2026[\s\S]*conferir os apontamentos desse turno manualmente/i);
    assert.match(await cel.locator('[data-env="mt:tenv2"]').locator('xpath=..').innerText(), /alterado após o envio/);
    assert.match(await cel.locator('#envQR').innerText(), /Gerar QR \(2\)[\s\S]*1 turno\(s\), 0 atendimento\(s\) e 0 rotina\(s\) · 1 aviso\(s\) de turno apagado/);
    await cel.click('#envQR'); await cel.waitForFunction(() => /^Parte/.test(document.getElementById('qrk').textContent));
    const [dl] = await Promise.all([cel.waitForEvent('download'), cel.click('#txArq')]); const arq = fs.readFileSync(await dl.path(), 'utf8'), P = JSON.parse(arq);
    assert.deepEqual(P.mt.map(x => x.id), ['tenv2']); assert.equal(P.mt[0].alt.tipo, 'reaberto'); assert.ok(P.mt[0].alt.em && P.mt[0].alt.enviadoEm);
    assert.equal(P.alteracoes.length, 1); assert.deepEqual([P.alteracoes[0].id, P.alteracoes[0].tipo, P.alteracoes[0].d, P.alteracoes[0].t, P.alteracoes[0].enviadoEm.slice(0, 10)], ['tenv', 'apagado', '2026-12-06', 'T1', '2026-12-06']);
    assert.equal(await cel.evaluate(() => JSON.parse(localStorage.getItem('mt.alteracoes'))[0].avisadoEm || null), null, 'gerar o QR não marca o aviso');
    await cel.click('#envOk'); await cel.locator('#envfim').waitFor();
    const dep = await cel.evaluate(() => ({ x: JSON.parse(localStorage.getItem('mt.alteracoes')), t: JSON.parse(localStorage.getItem('mt.turnos')).find(y => y.id === 'tenv2') }));
    assert.ok(dep.x[0].avisadoEm, 'avisado depois do "leu tudo"'); assert.ok(!(dep.t.alteradoEm > dep.t.enviadoEm), 'o turno corrigido voltou a ficar enviado (relógio fixo: mesmo instante)');
    await cel.click('#volta'); await cel.click('#dados'); assert.doesNotMatch(await cel.locator('#envp').innerText(), /novo\(s\)/, 'nada novo depois de avisar');
    ok('Linha: Enviar lista o turno corrigido e o aviso do apagado; o pacote leva `alt` e `alteracoes`; só marca no "A plataforma leu tudo"');

    // ---------- 5) plataforma ----------
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(hoje); await page.goto(base + 'plataforma?demo=1'); await page.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await page.evaluate(() => { location.hash = '#/importacoes'; }); await page.locator('.import-row').first().waitFor();
    await page.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await page.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
    assert.equal(await adm.locator('#icAvisos').count(), 0, 'sem aviso antes de receber');
    const antes = await adm.evaluate(() => JSON.stringify(Store.data));
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(arq) });
    await adm.waitForSelector('#icOk'); assert.match(await adm.locator('#icOk').innerText(), /2 aviso\(s\) em Verificar manualmente/);
    const av = adm.locator('#icAvisos'); assert.match(await av.innerText(), /Verificar manualmente \(2\)/);
    assert.match(await av.innerText(), /06\/12\/2026 · turno T1[\s\S]*apagado no celular[\s\S]*depois de enviado/); assert.match(await av.innerText(), /04\/12\/2026 · turno T1[\s\S]*corrigido no celular/);
    assert.equal(await adm.evaluate(() => JSON.stringify(Store.data)), antes, 'o aviso não grava base nenhuma');
    await adm.setInputFiles('#icArq', { name: 'linha.json', mimeType: 'application/json', buffer: Buffer.from(arq) }); await adm.waitForFunction(() => /já estava/.test((document.getElementById('icOk') || {}).innerText || ''));
    assert.equal(await adm.locator('#icAvisos li').count(), 2, 'receber de novo não duplica o aviso');
    await adm.click('[data-icvisto="apagado:tenv"]'); await adm.waitForFunction(() => document.querySelectorAll('#icAvisos li').length === 1); await adm.click('[data-icvisto]'); await adm.waitForFunction(() => !document.querySelector('#icAvisos'));
    ok('plataforma: Importações mostra "Verificar manualmente" (apagado e corrigido), não grava base, não duplica; "Já conferi" tira o aviso');

    // ---------- 6) iPhone, erros e internet ----------
    const fonte = require('../../scripts/html.cjs').current().text('celular/meu-turno');
    assert.ok(fonte.includes('@supports (-webkit-touch-callout:none){input[type=date].in'), 'ajuste da data só para iPhone');
    assert.equal(await cel.evaluate(() => 1), 1);
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem internet');
    ok('iPhone: ajuste só dentro de @supports; sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
