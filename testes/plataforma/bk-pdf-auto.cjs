// bk-pdf-auto — celular 2.9.0: o PDF de cada ordem completa e de cada turno fechado é gerado em segundo plano e vai para a pasta do Drive,
// sem o usuário apertar PDF, imagem ou texto. Receptor v2 simulado. Prova:
//  P1. Manutenção aberta no Linha: o atendimento completo gera PDF sozinho → POST b64 com sub Técnicos/<nome> e nome DATA_EQUIPAMENTO_OS em maiúsculo; o incompleto não;
//  P2. Operação: o turno fechado gera PDF sozinho → sub Operação/<nome>, nome DATA_TURNO-<T>; o turno aberto não;
//  P3. uma vez por conteúdo: reabrir o módulo não reenvia; mudar o atendimento gera de novo, com o mesmo nome (o receptor substitui);
//  P1b. a rotina fechada também vira PDF sozinha (2026-12-11_ROTINA.pdf) e a tela da rotina tem o botão PDF com o mesmo nome;
//  P4. arquivos desligados (arq:false): nada é gerado nem enviado; P5. celular novo (sem linha.backup): backup, automático e pasta já ligados.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN = 'token-fictício-de-teste', HOJE = '2026-12-11';
const ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-pdf-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(path.join(site, 'index.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [], pedidos = [];
    const pdfs = () => pedidos.filter(p => p.m === 'POST').map(p => JSON.parse(p.corpo)).filter(j => j.b64);
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.route(URL_RX, async r => { const q = r.request(); pedidos.push({ m: q.method(), corpo: q.postData() });
      const j = q.method() === 'GET' ? { ok: true, msg: 'Receptor ativo', v: 2, pdf: true, sub: true } : { ok: true };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    await ctx.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const slots = [{ de: '06:00', ate: '07:00', real: 41, par: [] }];
    const tn = (id, fechado) => ({ id, data: HOJE, turno: 'T1', operador: 'Operador Fictício', operadorId: '', cat: '360060', lote: 'L1', op: 'O1', fechado, fechadoEm: fechado ? HOJE + 'T17:00:00.000Z' : null, slots, scrapModo: 'total', scrapTotal: 5, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: '' });
    const am = (id, o) => ({ id, tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: true, tipo: 'corretiva', cond: 'linha', ini: HOJE + 'T08:00', fim: HOJE + 'T08:40', sint: 'ruído', causa: 'rolamento', acao: 'troca', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: HOJE + 'T11:00:00.000Z', enviado: false, ...o });
    const rot = (id, data, fechada) => ({ id, data, tec: 'Técnico Fictício', tecId: '', linhas: [{ id: 'a', eq: 'EQ01', tipo: 'corretiva', min: 45 }, { id: 'b', eq: '', eqn: 'Geral', tipo: 'outros', min: 30 }], fechada, enviado: false, criadoEm: HOJE + 'T11:00:00.000Z' });
    const semente = bk => ({ 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Operador Fictício', 'mm.tec': 'Técnico Fictício',
      'mt.turnos': [tn('a-fech', true), tn('a-aberto', false)], 'mm.atend': [am('a-ok', {}), am('a-inc', { acao: '' })], 'mm.rotinas': [rot('r-ok', HOJE, true), rot('r-aberta', '2026-12-12', false)], 'linha.backup': { url: URL_RX, token: TOKEN, ap: 'linha-1', ...bk } });
    let sem = semente({});
    await ctx.addInitScript(([s, f]) => { if (!localStorage.getItem('bk.semente' + f)) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('bk.semente' + f, '1'); } }, [sem, 'A']);
    const L = await ctx.newPage(); L.on('pageerror', e => erros.push(e.message)); L.on('dialog', d => d.accept());
    const ate = async (fn, rot, ms) => { for (let i = 0; i < (ms || 200); i++) { if (fn()) return; await L.waitForTimeout(100); } assert.fail('não aconteceu: ' + rot); };

    // P1: Manutenção
    await L.goto(base + '/linha/'); await L.waitForSelector('#dados'); await L.click('[data-m="man"]'); await L.waitForSelector('#novo');
    await ate(() => pdfs().some(j => /OS|CHAMADO/.test(j.nome)), 'PDF da ordem gerado sozinho');
    const p1 = pdfs().filter(j => j.sub.startsWith('Técnicos') && !/ROTINA/.test(j.nome));
    assert.equal(p1.length, 1, 'só o atendimento completo gera PDF'); assert.equal(p1[0].sub, 'Técnicos/Técnico Fictício'); assert.match(p1[0].nome, /^2026-12-11_TULLIP-A_CHAMADO-[A-Z0-9]+\.pdf$|^2026-12-11_TULLIP-A_OS-/);
    assert.ok(Buffer.from(p1[0].conteudo, 'base64').toString('latin1').startsWith('%PDF'), 'é um PDF de verdade'); assert.equal(p1[0].tipo, 'application/pdf');
    ok('Manutenção: o atendimento completo vira PDF sozinho na pasta do técnico (nome DATA_EQUIPAMENTO_OS em maiúsculo); o incompleto não');
    await ate(() => pdfs().some(j => /ROTINA/.test(j.nome)), 'PDF da rotina gerado sozinho');
    const pr = pdfs().filter(j => /ROTINA/.test(j.nome)); assert.equal(pr.length, 1, 'só a rotina fechada (a aberta de hoje ou futura não)'); assert.equal(pr[0].nome, '2026-12-11_ROTINA.pdf'); assert.equal(pr[0].sub, 'Técnicos/Técnico Fictício');
    assert.ok(Buffer.from(pr[0].conteudo, 'base64').toString('latin1').startsWith('%PDF'));
    ok('Rotina: a rotina fechada vira PDF sozinha na pasta do técnico (2026-12-11_ROTINA.pdf)');
    await L.click('#rotina'); await L.waitForSelector('#rPdf'); const [dl] = await Promise.all([L.waitForEvent('download'), L.click('#rPdf')]);
    assert.equal(dl.suggestedFilename(), '2026-12-11_ROTINA.pdf'); ok('Rotina: botão PDF na tela baixa o arquivo com o mesmo nome padrão');
    await L.goto(base + '/linha/'); await L.click('[data-m="man"]'); await L.waitForSelector('#novo');
    // P3: uma vez por conteúdo
    /* o botão PDF da rotina também manda ao Drive (o receptor substitui); espera a fila esvaziar antes de contar */
    await L.waitForTimeout(9000); const n1 = pdfs().length; await L.goto(base + '/linha/'); await L.click('[data-m="man"]'); await L.waitForSelector('#novo'); await L.waitForTimeout(9000);
    assert.equal(pdfs().length, n1, 'reabrir não reenvia o que não mudou');
    await L.evaluate(() => { const A = JSON.parse(localStorage.getItem('mm.atend')); A.find(a => a.id === 'a-ok').acao = 'troca do rolamento e limpeza'; localStorage.setItem('mm.atend', JSON.stringify(A)); });
    await L.goto(base + '/linha/'); await L.click('[data-m="man"]'); await L.waitForSelector('#novo'); await ate(() => pdfs().length === n1 + 1, 'mudou: gera de novo');
    assert.equal(pdfs().pop().nome, p1[0].nome, 'mesmo nome: o receptor substitui o arquivo');
    ok('uma vez por conteúdo: reabrir não reenvia; mudar o atendimento gera de novo com o mesmo nome (substitui no Drive)');
    // P2: Operação
    await L.goto(base + '/linha/'); await L.waitForSelector('#dados'); await L.click('[data-m="op"]'); await L.waitForSelector('#lancar');
    await ate(() => pdfs().some(j => j.sub.startsWith('Operação')), 'PDF do turno gerado sozinho', 250);
    const p2 = pdfs().filter(j => j.sub.startsWith('Operação')); assert.equal(p2.length, 1, 'só o turno fechado'); assert.equal(p2[0].sub, 'Operação/Operador Fictício'); assert.equal(p2[0].nome, '2026-12-11_TURNO-T1.pdf');
    assert.ok(Buffer.from(p2[0].conteudo, 'base64').toString('latin1').startsWith('%PDF'));
    ok('Operação: o turno fechado vira PDF sozinho na pasta do operador (2026-12-11_TURNO-T1.pdf); o aberto não');
    // P4: arquivos desligados
    const ctx2 = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx2.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx2.route(URL_RX, async r => { const q = r.request(); pedidos.push({ m: q.method(), corpo: q.postData(), x: 2 }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 2, pdf: true, sub: true }) }); });
    await ctx2.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    await ctx2.addInitScript(s => { if (!localStorage.getItem('bk.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('bk.semente', '1'); } }, semente({ arq: false }));
    const M = await ctx2.newPage(); M.on('pageerror', e => erros.push(e.message)); const antes = pedidos.length;
    await M.goto(base + '/linha/'); await M.click('[data-m="man"]'); await M.waitForSelector('#novo'); await M.waitForTimeout(9000);
    assert.equal(pedidos.slice(antes).filter(p => p.x === 2 && p.m === 'POST' && JSON.parse(p.corpo).b64).length, 0, 'com "Salvar na pasta" desmarcado nenhum PDF é enviado');
    ok('com "Salvar na pasta do Drive" desmarcado nenhum PDF é gerado nem enviado');
    // P5: celular novo (sem linha.backup): backup, automático e salvar na pasta já vêm ligados
    const ctx3 = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), ped3 = [];
    await ctx3.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, async r => { const q = r.request(); if (!/^https:\/\/script\.google\.com\//.test(q.url())) { externos.push(q.url()); return r.abort(); } ped3.push({ m: q.method(), corpo: q.postData() });
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(q.method() === 'GET' ? { ok: true, v: 2, pdf: true, sub: true } : { ok: true }) }); });
    await ctx3.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const sn = semente({}); delete sn['linha.backup'];
    await ctx3.addInitScript(s => { if (!localStorage.getItem('bk.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('bk.semente', '1'); } }, sn);
    const N = await ctx3.newPage(); N.on('pageerror', e => erros.push(e.message)); await N.goto(base + '/linha/'); await N.waitForSelector('#dados');
    assert.equal(await N.locator('#bkm').count(), 0, 'sem popup: o automático vem ligado'); await N.click('[data-m="man"]'); await N.waitForSelector('#novo');
    for (let i = 0; i < 200 && !(ped3.filter(p => p.m === 'POST').some(p => JSON.parse(p.corpo).b64) && ped3.filter(p => p.m === 'POST').some(p => /^backup-linha/.test(JSON.parse(p.corpo).nome))); i++) await N.waitForTimeout(100);
    const p3 = ped3.filter(p => p.m === 'POST').map(p => JSON.parse(p.corpo)); assert.ok(p3.some(j => /^backup-linha/.test(j.nome)), 'backup automático de celular novo'); assert.ok(p3.some(j => j.b64 && /ROTINA|CHAMADO|OS-/.test(j.nome)), 'PDF para a pasta de celular novo');
    ok('celular novo: backup automático e "Salvar na pasta do Drive" já vêm ligados (sem configurar nada)');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('sem erro de JavaScript e sem pedido além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
