// Módulos do Linha por perfil, entrega 1 (23/12/2026): o celular. Página gerada pela Administração (MT_APP.gerarLinha), celular de 390x844,
// relógio fixo, dados fictícios, sem internet. O que este teste prova:
//  1. linha.gente: vale a mais nova (embutida ou recebida); pacote sem gente mantém a guardada; a transmissão entre celulares repassa; nada vai ao Drive;
//  2. "Quem usa este celular?": aparece ao abrir, agrupa por turno, busca sem acento, sugere o operador ou técnico, confirma; Agora não mostra tudo e
//     só volta com cadastro novo; quem saiu do cadastro é perguntado de novo; o Voltar do Android fecha por camada; 150 pessoas em 360 px;
//  3. Dados e envio: Quem usa e Trocar, sem tocar em mt. e mm.;
//  4. módulos visíveis: cartões, último módulo, linha.ir, linha.receber e aviso de falta de cadastro; perfil sem módulo e perfil fora do cadastro;
//  5. módulo escondido com dado não enviado: aviso, bolinha, Enviar e Drive continuam;
//  6. um módulo só abre direto uma vez por abertura; Home fica no menu.
// CAPTURAS=<pasta> grava as telas em claro e escuro.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', DIA = '2026-11-20';
const cel = (op, man, ges, chk, enviar = false) => ({ op, man, ges, chk, enviar });
const PERFIS = [
  { codigo: 'OPER2', nome: 'Operador II', celular: cel(false, false, false, true), ativo: true }, { codigo: 'OPER', nome: 'Operador', celular: cel(true, false, false, true), ativo: true },
  { codigo: 'LIDER', nome: 'Líder', ativo: true }, { codigo: 'NADA', nome: 'Visitante', celular: cel(false, false, false, false), ativo: true }, { codigo: 'VELHO', nome: 'Perfil antigo', ativo: false }];
const u = (codigo, nome, perfil, turno) => ({ codigo, nome, perfil, turno, email: codigo + '@ficticio.teste', ativo: true });
const PESSOAS = [u('0701', 'Bia Fictícia', 'OPER2', 'T1'), u('0702', 'Átila Fictício', 'OPER', 'T1'), u('0703', 'Lia Fictícia', 'LIDER', 'T2'), u('0704', 'Nei Fictício', 'NADA', null), u('0705', 'Rui Fictício', 'VELHO', 'T3'),
  u('0706', 'José Homônimo Fictício', 'OPER', 'T1'), u('0707', 'José Homônimo Fictício', 'LIDER', 'T2')];
const TURNO = (id, x = {}) => ({ id, data: DIA, turno: 'T1', operador: 'Ana', operadorId: '', cat: 'C1', lote: 'L1', op: '', fechado: false, slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {} }, obs: '', ...x });
const ATEND = { id: 'at1', tec: 'Ana', tecId: '', eq: 'EQ1', mf: '', mfTxt: 'x', parou: false, tipo: 'corretiva', cond: 'linha', ini: DIA + 'T08:00', fim: DIA + 'T08:30', sint: 's', causa: 'c', acao: 'a', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: DIA + 'T11:00:00.000Z', enviado: false };
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 1000 } })).newPage(); page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date(DIA + 'T09:00:00Z')); await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
    // app gerado e pacote do mesmo cadastro, na hora pedida
    const gera = async (hora, pessoas = PESSOAS, perfis = PERFIS, rev = 50) => { await page.clock.setFixedTime(new Date(DIA + 'T' + hora + ':00Z'));
      return f.evaluate(([U, P, rev]) => { const D = JSON.parse(JSON.stringify(Cad.D)); D.usuarios = U; D.perfis = P; D.rev = rev; return { html: MT_APP.gerarLinha(D), pac: MT_APP.pacoteCad(D) }; }, [pessoas, perfis, rev]); };
    const sem = o => { const { gente, perfis, ...r } = o; return r; };
    const mods = (h, fn) => { const M = '/*MODS*/', i = h.indexOf(M) + M.length, j = h.indexOf(M, i); return h.slice(0, i) + JSON.stringify(fn(JSON.parse(h.slice(i, j)))).replace(/</g, '\\u003c') + h.slice(j); };
    const G1 = await gera('09:00'), ANTIGO = mods(G1.html, sem);
    assert.equal(G1.pac.gente.length, 7, 'pacote com as pessoas do teste');

    const celular = async ({ ls = {}, tema = 'light', w = 390, h = 844, rede } = {}) => {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, colorScheme: tema, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (rede && r.request().url() === URL_RX) { rede.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, v: 6, pdf: true, sub: true }) }); } externos.push(r.request().url()); return r.abort(); });
      await ctx.clock.install({ time: new Date(DIA + 'T10:20:00-03:00') });
      await ctx.addInitScript(s => { if (localStorage.getItem('teste.semente')) return; localStorage.setItem('teste.semente', '1'); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, ls);
      const m = await ctx.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept());
      return Object.assign(m, fabrica(m, ctx));
    };
    const fabrica = (m, ctx) => ({ abre: () => m.goto(base + '/Linha.html'), mods: () => m.locator('[data-m]').evaluateAll(L => L.map(b => b.dataset.m)), sub: () => m.locator('.cab .sub').innerText(), ls: k => m.evaluate(k => localStorage.getItem(k), k),
      menu: () => m.locator('.mods2').waitFor({ state: 'attached', timeout: 8000 }), pergunta: () => m.locator('#pfBusca').waitFor({ timeout: 8000 }),
      sou: async id => { await m.locator(`#pfLista [data-pf="${id}"]`).click(); await m.locator('#bkm #pfSim').click(); }, voltar: async () => { await m.evaluate(() => history.back()); await m.waitForTimeout(400); },
      reabre: async () => { const n = await ctx.newPage(); n.on('pageerror', e => erros.push('celular: ' + e.message)); n.on('dialog', d => d.accept()); await m.close(); Object.assign(n, fabrica(n, ctx)); await n.abre(); return n; } });
    const TODOS = ['op', 'man', 'ges', 'chk'];

    // A) app gerado por plataforma antiga (sem gente): igual a hoje; o cadastro novo recebido pela tela traz as pessoas e pergunta
    app = ANTIGO; let m = await celular(); await m.abre(); await m.menu();
    assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.sub(), 'Escolha o módulo'); assert.equal(await m.locator('#pfAviso').count(), 0);
    await m.click('#dados'); assert.equal(await m.locator('#pfTroca').count(), 0, 'sem gente, Dados e envio não fala de quem usa'); await m.click('#dFecha');
    assert.equal(await m.evaluate(() => typeof VAC_PERF), 'object', 'VAC_PERF publicado');
    assert.deepEqual(await m.evaluate(() => [VAC_PERF.eu(), VAC_PERF.ve('op'), VAC_PERF.envia(), VAC_PERF.gente(), VAC_PERF.turno('T1')]), [null, true, false, [], []]);
    ok('sem gente no cadastro: tudo como hoje');
    const G2 = await gera('10:00', PESSOAS, PERFIS, 51);
    G2.pac.gente[0].email = 'intruso@ficticio.teste';
    await m.click('#dados'); await m.click('#atu'); await m.setInputFiles('#arq', { name: 'cadastro-linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(G2.pac)) });
    await m.locator('#volta').click(); await m.pergunta();
    assert.ok(!/email|intruso/.test(await m.ls('linha.gente')), 'só ID, nome, turno e perfil ficam guardados');
    assert.deepEqual(Object.keys(JSON.parse(await m.ls('linha.gente'))), ['geradoEm', 'gente', 'perfis']);
    // Agora não: todos os módulos, sem insistir; cadastro sem gente mantém a lista e não pergunta; cadastro novo pergunta
    await m.click('#canc'); await m.menu(); assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.ls('linha.eu.depois'), '1');
    m = await m.reabre(); await m.menu(); assert.equal(await m.locator('#pfBusca').count(), 0, 'Agora não não insiste');
    const guardada = await m.ls('linha.gente'), G3 = await gera('11:00', PESSOAS, PERFIS, 52);
    await m.evaluate(o => VAC_LINHA_QR.aplicar(o), sem(G3.pac)); assert.equal(await m.ls('linha.gente'), guardada, 'pacote sem gente mantém a guardada'); assert.equal(await m.ls('linha.eu.depois'), '1');
    // transmissão entre celulares: leva a gente com a data dela, não a do cadastro sem gente
    await m.click('#dados'); await m.click('#tx'); await m.click('#txEnv'); await m.click('[data-o="cad"]');
    const [dl] = await Promise.all([m.waitForEvent('download'), m.click('#txArq')]), tx = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
    assert.equal(tx.gente.length, 7); assert.equal(tx.perfis.length, 4); assert.equal(tx.genteEm, JSON.parse(guardada).geradoEm); assert.notEqual(tx.genteEm, tx.meta.geradoEm);
    const col = await celular(); await col.abre(); await col.menu(); await col.evaluate(o => VAC_LINHA_QR.aplicar(o), tx);
    assert.deepEqual(JSON.parse(await col.ls('linha.gente')), JSON.parse(guardada), 'o colega recebe a mesma lista, com a mesma data'); await col.context().close();
    await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G3.pac); m = await m.reabre(); await m.pergunta();
    ok('linha.gente: guarda só o necessário, mantém sem gente no pacote, transmite ao colega; Agora não vale até o próximo cadastro');

    // B) embutida x guardada: vale a mais nova
    app = G1.html; m = await m.reabre(); await m.pergunta(); assert.equal(JSON.parse(await m.ls('linha.gente')).geradoEm, G3.pac.meta.geradoEm, 'embutida mais velha não troca a guardada');
    const G4 = await gera('12:00', PESSOAS.filter(x => x.codigo !== '0703'), PERFIS, 53); app = G4.html; m = await m.reabre(); await m.pergunta();
    assert.equal(await m.locator('#pfLista [data-pf]').count(), 6, 'Linha.html mais novo traz a lista nova'); await m.context().close();
    ok('vale a gente mais nova entre a embutida e a recebida');

    // C) tela de identificação
    app = G1.html; m = await celular({ ls: { 'mt.operadorId': '"0702"', 'mt.operador': '"Átila Fictício"', 'mt.turnos': [TURNO('t1', { operador: 'Átila Fictício', operadorId: '0702' })] } }); await m.abre(); await m.pergunta();
    assert.equal(await m.locator('h1').innerText(), 'Quem usa este celular?');
    assert.deepEqual(await m.locator('#pfLista section').evaluateAll(L => L.map(s => [s.querySelector('h2').textContent, s.querySelectorAll('[data-pf]').length])), [['1º Turno', 3], ['2º Turno', 2], ['3º Turno', 1], ['Sem turno', 1]], 'agrupada por turno');
    assert.match(await m.locator('.pfs').innerText(), /É você\?[\s\S]*Átila Fictício/, 'sugere o operador deste celular');
    await m.fill('#pfBusca', 'JOSE homon'); const J = await m.locator('#pfLista [data-pf]').allInnerTexts();
    assert.equal(J.length, 2, 'busca sem acento'); assert.match(J[0], /Operador · 1º Turno/); assert.match(J[1], /Líder · 2º Turno/);
    await m.fill('#pfBusca', 'zzz'); assert.match(await m.locator('#pfLista').innerText(), /Nenhum nome encontrado/); await m.fill('#pfBusca', '');
    // Voltar do Android: fecha a confirmação, depois a pergunta (como Agora não)
    await m.locator('.pfs [data-pf]').click(); await m.locator('#bkm #pfSim').waitFor(); assert.equal(await m.ls('linha.eu'), null, 'tocar no nome ainda não grava');
    await m.voltar(); assert.equal(await m.locator('#bkm').count(), 0); await m.pergunta();
    await m.voltar(); await m.menu(); assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.ls('linha.eu.depois'), '1');
    // informar por Dados e envio
    await m.click('#dados'); assert.match(await m.locator('.pfq').innerText(), /Quem usa: não informado/); await m.click('#pfTroca'); await m.pergunta();
    await m.locator('.pfs [data-pf]').click(); await m.click('#bkm #pfSim'); await m.menu();
    assert.equal(await m.sub(), 'Átila Fictício · Operador · 1º Turno'); assert.deepEqual(await m.mods(), ['op', 'chk']); assert.equal(await m.ls('linha.eu'), '0702'); assert.equal(await m.ls('linha.eu.depois'), null);
    assert.deepEqual(await m.evaluate(() => { const { perfil, ...e } = VAC_PERF.eu(); return [e, perfil.c, VAC_PERF.envia(), VAC_PERF.turno('T1').map(x => x.id).sort()]; }), [{ id: '0702', n: 'Átila Fictício', t: 'T1', p: 'OPER' }, 'OPER', false, ['0701', '0702', '0706']]);
    ok('identificação: turnos, busca sem acento, homônimos, sugestão, confirmação e Voltar do Android');

    // D) trocar: confirma, não mexe em mt. nem mm.; Cancelar não muda nada
    const foto = () => m.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^m[tm]\./.test(k)).sort())); const antes = await foto();
    await m.click('#dados'); assert.match(await m.locator('.pfq').innerText(), /Quem usa: Átila Fictício/); await m.click('#pfTroca'); assert.match(await m.locator('#bkm').innerText(), /Trocar quem usa este celular\?/);
    await m.click('#bkm #canc'); assert.equal(await m.ls('linha.eu'), '0702');
    await m.click('#dados'); await m.click('#pfTroca'); await m.click('#bkm #pfSim'); await m.pergunta(); assert.equal(await m.locator('.pfs').count(), 0); assert.match(await m.locator('.pfi.on').innerText(), /Átila[\s\S]*Em uso/);
    await m.click('#canc'); await m.menu(); assert.equal(await m.ls('linha.eu'), '0702'); assert.equal(await m.ls('linha.eu.depois'), null, 'Cancelar não é Agora não');
    await m.click('#dados'); await m.click('#pfTroca'); await m.click('#bkm #pfSim'); await m.sou('0703'); await m.menu();
    assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.sub(), 'Lia Fictícia · Líder · 2º Turno'); assert.equal(await m.evaluate(() => VAC_PERF.envia()), true); assert.equal(await foto(), antes, 'mt. e mm. intactos');
    ok('Trocar: pede confirmação, Cancelar não muda, turnos e operador da Operação continuam');

    // E) saiu do cadastro: volta a perguntar, sem travar
    await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G4.pac); m = await m.reabre(); await m.pergunta(); await m.click('#canc'); await m.menu(); assert.deepEqual(await m.mods(), TODOS); await m.context().close();
    ok('quem saiu do cadastro é perguntado de novo');

    // F) perfil fora do cadastro e perfil sem módulo
    m = await celular({ ls: { 'linha.eu': '0705' } }); await m.abre(); await m.menu(); assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.sub(), 'Rui Fictício · Perfil não encontrado · 3º Turno'); assert.equal(await m.evaluate(() => VAC_PERF.envia()), false); await m.context().close();
    m = await celular({ ls: { 'linha.eu': '0704' } }); await m.abre(); await m.menu(); assert.deepEqual(await m.mods(), []); assert.match(await m.locator('#pfAviso').innerText(), /Seu perfil não tem módulo no celular\. Peça à Administração\./);
    assert.equal(await m.sub(), 'Nei Fictício · Visitante'); await m.click('#dados'); await m.locator('#envp').waitFor(); await m.voltar(); assert.equal(await m.locator('#bkm').count(), 0); assert.match(await m.locator('.rod').innerText(), /Linha no celular \d/); await m.context().close();
    ok('perfil fora do cadastro vê tudo e não envia; perfil sem módulo vê o aviso e Dados e envio');

    // G) módulo escondido com dado não enviado: aviso, bolinha, Enviar e Drive; a lista de pessoas nunca sai
    const rede = [], fechado = TURNO('t2', { fechado: true, fechadoEm: DIA + 'T12:00:00.000Z' }), semDrive = { 'linha.eu': '0701', 'mt.turnos': [TURNO('t1')], 'mm.atend': [ATEND, { ...ATEND, id: 'at2' }] };
    m = await celular({ ls: { ...semDrive, 'linha.backup': '{"url":"","token":"","ap":""}' } }); await m.abre(); await m.locator('#vacHome').click(); await m.menu();
    const av = (await m.locator('#pfAviso').innerText()).replace(/\s+/g, ' ');
    assert.match(av, /Há 1 turno não enviado de Operação\. Ele segue guardado neste celular\. O backup do Drive está desligado\./); assert.match(av, /Há 2 atendimentos não enviados de Manutenção\. Eles seguem guardados neste celular\./); await m.context().close();
    m = await celular({ rede, ls: { 'linha.eu': '0701', 'mt.turnos': [fechado], 'linha.backup': { url: URL_RX, token: 'token-ficticio', ap: 'cel1' } } }); await m.abre(); await m.locator('#vacHome').click(); await m.menu();
    assert.match(await m.locator('#pfAviso').innerText(), /^Há 1 turno não enviado de Operação\. Ele segue guardado e vai para o Drive\.$/); assert.equal(await m.locator('#dados .dbad').innerText(), '1');
    await m.click('#dados'); await m.click('#envp'); assert.match(await m.locator('#vl').innerText(), /Operação · 1 turno/i); await m.locator('#volta, #canc').first().click();
    for (let i = 0; i < 80 && !(rede.some(x => /backup-linha-/.test(x)) && rede.some(x => /item-mt-/.test(x))); i++) { await m.clock.runFor(1000); await m.waitForTimeout(100); }
    assert.ok(rede.some(x => /backup-linha-/.test(x) && x.includes('t2')) && rede.some(x => /item-mt-/.test(x)), 'turno do módulo escondido foi ao Drive');
    for (const x of rede) assert.ok(!/Fictíci|"gente"|"perfis"/.test(x), 'pessoas não vão ao Drive: ' + x.slice(0, 200)); await m.context().close();
    ok('módulo escondido: aviso, pendentes, Enviar e Drive continuam; a lista de pessoas não sai do celular');

    // H) último módulo, linha.ir, linha.receber e falta de cadastro respeitam o perfil
    m = await celular({ ls: { 'linha.eu': '0702', 'linha.modulo': 'man', 'linha.modulo.lembrar': '1' } }); await m.abre(); await m.menu(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'último módulo escondido não abre');
    for (const [k, v] of [['linha.ir', 'ges'], ['linha.receber', 'ges']]) { await m.evaluate(([k, v]) => sessionStorage.setItem(k, v), [k, v]); await m.reload(); await m.menu(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false); assert.match(await m.locator('.bktoast').first().innerText(), /Seu perfil não mostra Indicadores/); }
    await m.evaluate(() => sessionStorage.setItem('linha.ir', 'chk')); await m.reload(); await m.locator('#vacHome').waitFor(); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), 'chk'); await m.context().close();
    m = await celular({ ls: { 'linha.eu': '0702', 'linha.modulo': 'op', 'linha.modulo.lembrar': '1' } }); await m.abre(); await m.locator('#vacHome').waitFor(); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), 'op', 'último módulo visível abre'); await m.context().close();
    app = mods(G1.html, x => ({ ...x, meta: { ...x.meta, exigeCadastro: true } })); m = await celular({ ls: { 'linha.eu': '0702', 'mt.cfg': G1.pac.op } }); await m.abre(); await m.menu(); assert.equal(await m.locator('#semcad').count(), 0, 'falta de cadastro só da Manutenção, escondida: sem aviso');
    await m.evaluate(() => localStorage.setItem('linha.eu', '0703')); await m.reload(); await m.locator('#semcad').waitFor(); await m.context().close(); app = G1.html;
    ok('último módulo, abrir outro módulo, receber e falta de cadastro respeitam o perfil');

    // I) um módulo só: abre direto uma vez por abertura; Home e recarga ficam no menu
    m = await celular({ ls: { 'linha.eu': '0701', 'linha.modulo.lembrar': '1' } }); await m.abre(); await m.locator('#vacHome').waitFor(); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), 'chk');
    await m.click('#vacHome'); await m.menu(); await m.waitForTimeout(500); assert.deepEqual(await m.mods(), ['chk']); assert.equal(await m.sub(), 'Bia Fictícia · Operador II · 1º Turno');
    await m.click('#dados'); await m.locator('#pfTroca').waitFor(); await m.click('#dFecha'); assert.match(await m.locator('.rod').innerText(), /Linha no celular \d/);
    await m.reload(); await m.menu(); await m.waitForTimeout(400); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'recarregar não reabre');
    await m.click('[data-m="chk"]'); await m.locator('#vacHome').waitFor(); await m.voltar(); await m.menu(); await m.waitForTimeout(400); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'Voltar do Android fica no menu');
    m = await m.reabre(); await m.locator('#vacHome').waitFor(); await m.context().close();
    // backup do dia por fazer vem antes; e, ao se identificar na abertura, abre direto e o Voltar cai no menu
    m = await celular({ rede: [], ls: { 'linha.eu': '0701', 'mt.turnos': [fechado], 'linha.backup': { url: URL_RX, token: 'token-ficticio', ap: 'cel1', auto: false, arq: false } } }); await m.abre(); await m.locator('#bkSim').waitFor(); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'o popup do backup vem antes');
    await m.click('#bkDepois'); await m.click('[data-m="chk"]'); await m.locator('#vacHome').click(); await m.menu(); await m.waitForTimeout(400); assert.equal(await m.evaluate(() => !!window.VAC_LINHA), false, 'depois de aberto pelo cartão, Home não reabre'); await m.context().close();
    m = await celular(); await m.abre(); await m.pergunta(); await m.sou('0701'); await m.locator('#vacHome').waitFor(); assert.equal(await m.evaluate(() => VAC_LINHA.modulo), 'chk'); await m.voltar(); await m.menu(); assert.deepEqual(await m.mods(), ['chk']); await m.context().close();
    ok('um módulo só abre direto, uma vez por abertura; Home, Voltar e recarga ficam no menu');

    // J) 150 pessoas em 360 px, claro e escuro: alvos de 44 px, sem rolagem lateral, busca e botão sempre à mão
    const N = 'Ana Bruno Cláudia Diego Elisângela Fábio Gisele Hugo Íris Jonas'.split(' '), S = 'Almada Brandão Cordeiro Dantas Esteves Fontana-Albuquerque Guedes'.split(' ');
    const G5 = await gera('13:00', Array.from({ length: 150 }, (_, i) => u(String(10000 + i), N[i % 10] + ' ' + S[i % 7] + ' ' + S[(i * 3) % 7] + ' Fictício ' + i, ['OPER', 'OPER2', 'LIDER'][i % 3], ['T1', 'T2', 'T3'][i % 3])), PERFIS, 54); app = G5.html;
    for (const tema of ['light', 'dark']) { m = await celular({ tema, w: 360, h: 640 }); await m.abre(); await m.pergunta(); assert.equal(await m.locator('#pfLista [data-pf]').count(), 150);
      const r = await m.evaluate(() => ({ lado: document.documentElement.scrollWidth - innerWidth, min: Math.min(...[...document.querySelectorAll('#vl button,#vl input')].map(b => b.getBoundingClientRect().height)), fim: document.querySelector('#canc').getBoundingClientRect().bottom <= innerHeight + 1, tema: document.documentElement.dataset.tema }));
      assert.ok(r.lado <= 0, 'sem rolagem lateral: ' + r.lado); assert.ok(r.min >= 44, 'alvo mínimo: ' + r.min); assert.ok(r.fim, 'Agora não visível sem rolar'); assert.equal(r.tema, tema === 'dark' ? 'escuro' : 'claro');
      await m.fill('#pfBusca', 'elisangela 14'); assert.equal(await m.locator('#pfLista [data-pf]').count(), (await m.locator('#pfLista [data-pf] b').allInnerTexts()).filter(x => /Elisângela/.test(x)).length); assert.ok(await m.locator('#pfLista [data-pf]').count() > 0); await m.context().close(); }
    ok('150 pessoas em 360 px, claro e escuro');

    if (process.env.CAPTURAS) { app = G1.html; fs.mkdirSync(process.env.CAPTURAS, { recursive: true });
      for (const tema of ['light', 'dark']) { const t = tema === 'dark' ? 'escuro' : 'claro', shot = (m, n) => m.screenshot({ path: path.join(process.env.CAPTURAS, n + '-' + t + '.png') });
        m = await celular({ tema, ls: { 'mm.tecId': '"0702"' } }); await m.abre(); await m.pergunta(); await shot(m, 'identificacao'); await m.locator('.pfs [data-pf]').click(); await shot(m, 'confirmacao'); await m.context().close();
        for (const [n, id] of [['1', '0701'], ['2', '0702'], ['4', '0703'], ['0', '0704']]) { m = await celular({ tema, ls: { 'linha.eu': id, ...(n === '1' ? { 'mt.turnos': [TURNO('t1')] } : {}) } }); await m.abre(); if (n === '1') await m.locator('#vacHome').click(); await m.menu(); await m.waitForTimeout(300); await shot(m, 'menu-' + n); if (n === '2') { await m.click('#dados'); await m.waitForTimeout(200); await shot(m, 'dados-e-envio'); } await m.context().close(); } } }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
