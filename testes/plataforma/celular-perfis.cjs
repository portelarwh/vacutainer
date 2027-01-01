// Módulos do Linha por perfil, entrega 1 (23/12/2026): o celular. Página gerada pela Administração (MT_APP.gerarLinha), celular de 390x844,
// relógio fixo, dados fictícios, sem internet. O que este teste prova:
//  1. linha.gente: vale a mais nova (embutida ou recebida); pacote sem gente mantém a guardada; a transmissão entre celulares repassa; nada vai ao Drive;
//  2. "Quem usa este celular?": aparece ao abrir, agrupa por turno, busca sem acento, sugere o operador ou técnico, confirma; Agora não mostra tudo e
//     só volta com cadastro novo; quem saiu do cadastro é perguntado de novo; o Voltar do Android fecha por camada; 150 pessoas em 360 px;
//  3. Dados e envio: Quem usa e Trocar; ao confirmar, os registros NOVOS saem em nome da pessoa (mt.operador, mm.tec), o que já foi lançado não muda;
//  4. módulos visíveis: cartões, último módulo, linha.ir, linha.receber e aviso de falta de cadastro; perfil sem módulo e perfil fora do cadastro;
//  5. módulo escondido com dado não enviado: aviso, bolinha, Enviar e Drive continuam;
//  6. um módulo só abre direto uma vez por abertura; Home fica no menu.
// CAPTURAS=<pasta> grava as telas em claro e escuro.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', DIA = '2026-11-20';
const cel = (op, man, ges, chk, enviar = false, cad = false) => ({ par: false, op, man, ges, chk, cad, enviar });   // Paradas (coberto em par-painel.cjs) e Cadastro (Entrega 5a): escondidos nestes perfis; o perfil sem o campo o mostra
const PERFIS = [
  { codigo: 'OPER2', nome: 'Operador II', celular: cel(false, false, false, true), ativo: true }, { codigo: 'OPER', nome: 'Operador', celular: cel(true, false, false, true), ativo: true },
  { codigo: 'LIDER', nome: 'Líder', ativo: true }, { codigo: 'NADA', nome: 'Visitante', celular: cel(false, false, false, false), ativo: true }, { codigo: 'VELHO', nome: 'Perfil antigo', ativo: false }];
const u = (codigo, nome, perfil, turno) => ({ codigo, nome, perfil, turno, email: codigo + '@ficticio.teste', ativo: true });
const PESSOAS = [u('0701', 'Bia Fictícia', 'OPER2', 'T1'), u('0702', 'Átila Fictício', 'OPER', 'T1'), u('0703', 'Lia Fictícia', 'LIDER', 'T2'), u('0704', 'Nei Fictício', 'NADA', null), u('0705', 'Rui Fictício', 'VELHO', 'T3'),
  u('0706', 'José Homônimo Fictício', 'OPER', 'T1'), u('0707', 'José Homônimo Fictício', 'LIDER', 'T2')];
const TURNO = (id, x = {}) => ({ id, data: DIA, turno: 'T1', operador: 'Ana', operadorId: '', cat: 'C1', lote: 'L1', op: '', fechado: false, slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapModo: 'total', scrapTotal: 0, scrapMaq: {}, gel: { itens: {} }, obs: '', ...x });
const ATEND = { id: 'at1', tec: 'Ana', tecId: '', eq: 'EQ1', mf: '_', mfTxt: 'x', parou: false, tipo: 'corretiva', cond: 'linha', ini: DIA + 'T08:00', fim: DIA + 'T08:30', sint: 's', causa: 'c', acao: 'a', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: DIA + 'T11:00:00.000Z', enviado: false };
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
    const TODOS = ['op', 'man', 'ges', 'chk', 'cad'];
    const versao = async m => { await m.click('#ver'); await m.locator('#bkm #verT').waitFor(); const t = await m.locator('#bkm .vinfo').innerText(); await m.click('#verFecha'); return t; };   // LINHA-INICIO: a versão saiu do rodapé para a pílula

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
    assert.deepEqual(Object.keys(JSON.parse(await m.ls('linha.gente'))), ['geradoEm', 'cadRev', 'gente', 'perfis']);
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

    // D) trocar: confirma, não mexe no que já foi lançado; Cancelar não muda nada (quem assina os próximos: caso I1)
    const foto = () => m.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^m[tm]\./.test(k) && !/^(mt\.operador|mm\.tec)(Id)?$/.test(k)).sort())); const antes = await foto();
    await m.click('#dados'); assert.match(await m.locator('.pfq').innerText(), /Quem usa: Átila Fictício/); await m.click('#pfTroca'); assert.match(await m.locator('#bkm').innerText(), /Trocar quem usa este celular\?/);
    await m.click('#bkm #canc'); assert.equal(await m.ls('linha.eu'), '0702');
    await m.click('#dados'); await m.click('#pfTroca'); await m.click('#bkm #pfSim'); await m.pergunta(); assert.equal(await m.locator('.pfs').count(), 0); assert.match(await m.locator('.pfi.on').innerText(), /Átila[\s\S]*Em uso/);
    await m.click('#canc'); await m.menu(); assert.equal(await m.ls('linha.eu'), '0702'); assert.equal(await m.ls('linha.eu.depois'), null, 'Cancelar não é Agora não');
    await m.click('#dados'); await m.click('#pfTroca'); await m.click('#bkm #pfSim'); await m.sou('0703'); await m.menu();
    assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.sub(), 'Lia Fictícia · Líder · 2º Turno'); assert.equal(await m.evaluate(() => VAC_PERF.envia()), true); assert.equal(await foto(), antes, 'turnos, atendimentos e configuração intactos');
    ok('Trocar: pede confirmação, Cancelar não muda, turnos e operador da Operação continuam');

    // E) saiu do cadastro: volta a perguntar, sem travar
    await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G4.pac); m = await m.reabre(); await m.pergunta(); await m.click('#canc'); await m.menu(); assert.deepEqual(await m.mods(), TODOS); await m.context().close();
    ok('quem saiu do cadastro é perguntado de novo');

    // F) perfil fora do cadastro e perfil sem módulo
    m = await celular({ ls: { 'linha.eu': '0705' } }); await m.abre(); await m.menu(); assert.deepEqual(await m.mods(), TODOS); assert.equal(await m.sub(), 'Rui Fictício · Perfil não encontrado · 3º Turno'); assert.equal(await m.evaluate(() => VAC_PERF.envia()), false); await m.context().close();
    m = await celular({ ls: { 'linha.eu': '0704' } }); await m.abre(); await m.menu(); assert.deepEqual(await m.mods(), []); assert.match(await m.locator('#pfAviso').innerText(), /Seu perfil não tem módulo no celular\. Peça à Administração\./);
    assert.equal(await m.sub(), 'Nei Fictício · Visitante'); await m.click('#dados'); await m.locator('#envp').waitFor(); await m.voltar(); assert.equal(await m.locator('#bkm').count(), 0); assert.match(await versao(m), /Linha no celular\s+\d/); await m.context().close();
    ok('perfil fora do cadastro vê tudo e não envia; perfil sem módulo vê o aviso e Dados e envio');

    // G) módulo escondido com dado não enviado: aviso, bolinha, Enviar e Drive; a lista de pessoas nunca sai
    const rede = [], fechado = TURNO('t2', { fechado: true, fechadoEm: DIA + 'T12:00:00.000Z' }), semDrive = { 'linha.eu': '0701', 'mt.turnos': [TURNO('t1')], 'mm.atend': [ATEND, { ...ATEND, id: 'at2' }] };
    m = await celular({ ls: { ...semDrive, 'linha.backup': '{"url":"","token":"","ap":""}' } }); await m.abre(); await m.locator('#vacHome').click(); await m.menu();
    const av = (await m.locator('#pfAviso').innerText()).replace(/\s+/g, ' ');
    assert.match(av, /Há 1 turno aberto de Operação\. Segue guardado neste celular\. Abrir para concluir/); assert.match(av, /Há 2 atendimentos não enviados de Manutenção\. Seguem guardados neste celular\. Use Dados e envio\./); assert.equal(await m.locator('#dados .dbad').innerText(), '2', 'a bolinha conta os mesmos 2 (turno aberto não se envia)'); await m.context().close();
    m = await celular({ rede, ls: { 'linha.eu': '0701', 'mt.turnos': [fechado], 'linha.backup': { url: URL_RX, token: 'token-ficticio', ap: 'cel1' } } }); await m.abre(); await m.locator('#vacHome').click(); await m.menu();
    assert.match(await m.locator('#pfAviso').innerText(), /^Há 1 turno não enviado de Operação\. Ele segue guardado e vai para o Drive\.$/); assert.equal(await m.locator('#dados .dbad').innerText(), '1');
    await m.click('#dados'); await m.click('#envp'); assert.match(await m.locator('#vl').innerText(), /Operação · 1 turno/i); await m.locator('#volta, #canc').first().click();
    for (let i = 0; i < 80 && !(rede.some(x => /backup-linha-/.test(x)) && rede.some(x => /item-mt-/.test(x))); i++) { await m.clock.runFor(1000); await m.waitForTimeout(100); }
    assert.ok(rede.some(x => /backup-linha-/.test(x) && x.includes('t2')) && rede.some(x => /item-mt-/.test(x)), 'turno do módulo escondido foi ao Drive');
    for (const x of rede) assert.ok(!/Fictíci|"gente"|"perfis"/.test(x), 'pessoas não vão ao Drive: ' + x.slice(0, 200));
    await m.reload(); await m.menu(); assert.match(await m.locator('#pfAviso').innerText(), /^Há 1 turno de Operação já no Drive\. Para a plataforma, use Dados e envio\.$/, 'o que já está no Drive não aparece como não enviado'); assert.equal(await m.locator('#dados .dbad').innerText(), '1', 'e a contagem continua a mesma'); await m.context().close();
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
    await m.click('#dados'); await m.locator('#pfTroca').waitFor(); await m.click('#dFecha'); assert.match(await versao(m), /Linha no celular\s+\d/);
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

    // K) revisão de 23/12/2026: cada caso roda até o fim e as falhas saem juntas
    const falhas = [], caso = async (n, fn) => { try { await fn(); ok(n); } catch (e) { falhas.push(n); console.log('FALHA ' + n + ' · ' + String(e.message).split('\n').slice(0, 6).join(' ').slice(0, 400)); } };
    const G6 = await gera('14:00', [...PESSOAS, u('0708', 'Téo Fictício', 'TEC', 'T1')], [...PERFIS, { codigo: 'TEC', nome: 'Técnico', celular: cel(false, true, false, false), ativo: true }], 55), quem = m => m.evaluate(() => ['mt.operador', 'mt.operadorId', 'mm.tec', 'mm.tecId'].map(k => JSON.parse(localStorage.getItem(k))));
    const trocar = async (m, id) => { await m.click('#dados'); await m.click('#pfTroca'); if (await m.locator('#bkm #pfSim').count()) await m.click('#bkm #pfSim'); await m.pergunta(); await m.locator(`#pfLista [data-pf="${id}"]`).click(); return (await m.locator('#bkm').innerText()).replace(/\s+/g, ' '); };
    const aviso = async m => (await m.locator('#pfAviso').count()) ? (await m.locator('#pfAviso').innerText()).replace(/\s+/g, ' ') : '';
    const deAtila = { 'linha.eu.depois': '1', 'mt.operador': '"Átila Fictício"', 'mt.operadorId': '"0702"', 'mm.tec': '"Téo Fictício"', 'mm.tecId': '"0708"', 'linha.modulo': 'op' };

    await caso('I1 quem usa assina os próximos; o que já foi lançado não muda de dono', async () => { app = G6.html;
      const velhos = { 'mt.turnos': [TURNO('t1', { operador: 'Átila Fictício', operadorId: '0702' }), TURNO('t0', { fechado: true, operador: 'Átila Fictício', operadorId: '0702' })], 'mm.atend': [{ ...ATEND, id: 'ab1', fim: '', tec: 'Téo Fictício', tecId: '0708' }], 'mm.rotinas': [{ id: 'r1', data: DIA, tec: 'Téo Fictício', tecId: '0708', linhas: [{ id: 'l1', cat: 'limpeza', min: 10, ini: '08:00' }], fechada: false, enviado: false }] };
      const m = await celular({ ls: { ...deAtila, ...velhos } }); await m.abre(); await m.menu(); const antes = await m.evaluate(() => ['mt.turnos', 'mm.atend', 'mm.rotinas'].map(k => localStorage.getItem(k)));
      const tx = await trocar(m, '0703'); assert.match(tx, /Os próximos registros saem em nome de Lia Fictícia\. O que já foi lançado não muda\./);
      assert.match(tx, /Manutenção vai pedir o nome: Lia Fictícia não está na lista dela\./); assert.match(tx, /Em aberto, de outra pessoa: 1 turno \(Átila Fictício\), 1 atendimento \(Téo Fictício\) e 1 rotina \(Téo Fictício\)\./);
      await m.click('#bkm #canc'); assert.deepEqual(await quem(m), ['Átila Fictício', '0702', 'Téo Fictício', '0708'], 'Voltar não troca'); await m.locator('#pfLista [data-pf="0703"]').click(); await m.click('#bkm #pfSim'); await m.menu();
      assert.deepEqual(await quem(m), ['Lia Fictícia', '0703', '', ''], 'operadora na lista; técnico volta a não escolhido');
      assert.deepEqual(await m.evaluate(() => ['mt.turnos', 'mm.atend', 'mm.rotinas'].map(k => localStorage.getItem(k))), antes, 'registros existentes iguais'); assert.doesNotMatch(await aviso(m), /está com/);
      // a Manutenção trata "não escolhido": abre, e o atendimento novo pede o nome
      await m.click('[data-m="man"]'); await m.click('#novo'); await m.locator('#eq').waitFor({ state: 'attached' }); const at = await m.evaluate(() => { const a = AT.find(x => x.id !== 'ab1'); return [a.tec, a.tecId]; }); assert.deepEqual(at, ['', '']);
      await m.evaluate(() => { location.hash = '#rot'; }); await m.locator('#rtec').waitFor(); assert.match(await m.locator('#rtec').innerText(), /escolha seu nome/); await m.context().close(); });
    await caso('I1 turno novo sai em nome de quem usa; quem não está em lista nenhuma é perguntado', async () => { app = G6.html;
      const m = await celular({ ls: { ...deAtila, 'mt.turnos': [] } }); await m.abre(); await m.menu(); await trocar(m, '0706'); await m.click('#bkm #pfSim'); await m.menu(); await m.click('[data-m="op"]'); await m.click('#lancar'); await m.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos') || '[]').length === 1);
      assert.deepEqual(await m.evaluate(() => { const t = JSON.parse(localStorage.getItem('mt.turnos'))[0]; return [t.operador, t.operadorId]; }), ['José Homônimo Fictício', '0706']);
      // escolher outro operador dentro do módulo é respeitado, e o menu avisa
      await m.evaluate(() => { LS.set('operador', 'Átila Fictício'); LS.set('operadorId', '0702'); }); await m.click('#vacHome'); await m.menu(); assert.match(await aviso(m), /Operação está com Átila Fictício\./);
      const tx = await trocar(m, '0705'); assert.doesNotMatch(tx, /saem em nome/); assert.match(tx, /Operação vai pedir o nome[\s\S]*Manutenção vai pedir o nome/); await m.click('#bkm #pfSim'); await m.menu(); assert.deepEqual(await quem(m), ['', '', '', '']);
      await m.evaluate(() => localStorage.setItem('mt.turnos', '[]')); await m.reload(); await m.menu(); await m.click('[data-m="op"]'); await m.click('#lancar'); await m.waitForFunction(() => JSON.parse(localStorage.getItem('mt.turnos')).length === 1); assert.equal(await m.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos'))[0].operadorId), ''); await m.context().close(); });
    await caso('I1 Agora não não mexe em nada; sem espaço, nada fica pela metade', async () => { app = G6.html; const { 'linha.eu.depois': _, ...semDepois } = deAtila;
      const m = await celular({ ls: semDepois }); await m.abre(); await m.pergunta(); await m.click('#canc'); await m.menu(); assert.deepEqual(await quem(m), ['Átila Fictício', '0702', 'Téo Fictício', '0708']);
      await trocar(m, '0703'); await m.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'linha.eu') throw new DOMException('cheio', 'QuotaExceededError'); return s.call(this, k, v); }; });
      await m.click('#bkm #pfSim'); assert.match(await m.locator('#bkm').innerText(), /Não gravou neste celular/); assert.deepEqual(await quem(m), ['Átila Fictício', '0702', 'Téo Fictício', '0708']); assert.equal(await m.ls('linha.eu'), null); await m.context().close(); });
    await caso('I2 só promete o Drive para o que entra na janela de envio, com o automático ligado', async () => { app = G1.html; const drive = x => ({ url: URL_RX, token: 'token-ficticio', ap: 'cel1', ...x }), fe = (id, data) => TURNO(id, { data, fechado: true, fechadoEm: data + 'T12:00:00.000Z' });
      const ver = async (turnos, cfg) => { const m = await celular({ rede: [], ls: { 'linha.eu': '0702', 'mm.atend': turnos.a || [], 'mt.turnos': [], 'linha.backup': cfg, 'linha.bk.auto': { tent: DIA + 'T13:19:00.000Z' } } }); await m.abre(); await m.menu(); const t = await aviso(m); await m.context().close(); return t; };
      const novo = ATEND, velho = { ...novo, id: 'v1', ini: '2026-11-10T08:00', fim: '2026-11-10T08:30', criadoEm: '2026-11-10T11:30:00.000Z', atualizadoEm: '2026-11-10T11:30:00.000Z' };
      assert.match(await ver({ a: [novo] }, drive({})), /Há 1 atendimento não enviado de Manutenção\. Ele segue guardado e vai para o Drive\./);
      assert.match(await ver({ a: [velho] }, drive({})), /Há 1 atendimento não enviado de Manutenção\. Segue guardado neste celular\. Use Dados e envio\./, 'fora dos 7 dias');
      assert.match(await ver({ a: [{ ...velho, atualizadoEm: DIA + 'T12:00:00.000Z' }] }, drive({})), /Ele segue guardado e vai para o Drive\./, 'dia antigo corrigido agora também vai (entrega 6)');
      assert.match(await ver({ a: [novo] }, drive({ auto: false })), /Segue guardado neste celular\. Use Dados e envio\./, 'automático desligado');
      const dois = await ver({ a: [novo, velho] }, drive({})); assert.match(dois, /vai para o Drive/); assert.match(dois, /Use Dados e envio/); });
    await caso('M1 e M5 Agora não só volta com outra data; a lista segue a regra do cadastro (revisão, depois data)', async () => { app = G1.html;
      const m = await celular(); await m.abre(); await m.pergunta(); await m.click('#canc'); await m.menu(); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G1.pac); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G1.pac);
      assert.equal(await m.ls('linha.eu.depois'), '1', 'o mesmo cadastro de novo não pergunta'); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), G2.pac); assert.equal(await m.ls('linha.eu.depois'), null);
      // revisão maior com relógio atrasado: o cadastro é aceito e a lista também
      const at = JSON.parse(JSON.stringify(G3.pac)); at.meta.geradoEm = DIA + 'T01:00:00.000Z'; at.gente = at.gente.slice(0, 2); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), at); assert.equal(JSON.parse(await m.ls('linha.gente')).gente.length, 2, 'cadRev decide antes da data');
      // lista transmitida mais velha que a daqui, com cadastro mais novo: a lista não volta
      const tx = { ...at, meta: { ...at.meta, cadRev: 60 }, gente: at.gente.slice(0, 1), genteEm: DIA + 'T23:00:00.000Z', genteRev: 40 }; await m.evaluate(o => VAC_LINHA_QR.aplicar(o), tx); assert.equal(JSON.parse(await m.ls('linha.gente')).gente.length, 2); await m.context().close(); });
    await caso('M2 conteúdo ruim guardado nunca impede o app de abrir', async () => { app = ANTIGO;
      for (const [g, x] of [['{"gente":[null,3,{"id":"0702"},{"id":"9","p":"P"}],"perfis":[null,{"c":"P"},{"c":"Q","celular":"x"}]}', { 'linha.eu': '9' }], ['{"gente":{"a":1},"perfis":5}', {}], ['[[', {}], ['"texto"', { 'linha.eu': '{}' }], ['{"gente":[{"id":"9","p":"P"}],"perfis":[{"c":"P","celular":{"op":false,"man":false}}]}', { 'linha.eu': '9', 'mt.turnos': '[{"id":"a"},{"id":"b","fechado":true,"slots":7,"data":5},4]', 'mm.atend': '[{"id":"c","ini":7},{"id":"d","fotos":3}]', 'mm.rotinas': '{"a":1}', 'mt.cfg': '{"turnos":4,"pessoas":{}}' }]]) {
        const m = await celular({ ls: { 'linha.gente': g, ...x } }); await m.abre(); await m.locator('.mods2, #pfBusca').first().waitFor({ state: 'attached', timeout: 8000 }); if (await m.locator('#pfBusca').count()) { await m.click('#canc'); await m.menu(); } await m.locator('#dados').click(); await m.locator('#envp').waitFor(); await m.context().close(); } });
    await caso('M3 pedido de módulo escondido avisa sem sair do módulo', async () => { app = G1.html; const m = await celular({ ls: { 'linha.eu': '0702' } }); await m.abre(); await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor(); await m.evaluate(() => { window.__fica = 1; VAC_LINHA.ir('ges'); }); await m.waitForTimeout(400);
      assert.equal(await m.evaluate(() => window.__fica), 1, 'continua na Operação'); assert.match(await m.locator('.bktoast').first().innerText(), /não mostra Indicadores/); await m.context().close(); });
    await caso('M6 foco, leitor de tela, Esc e rolagem', async () => { app = G5.html; const m = await celular({ w: 360, h: 640, ls: { 'linha.eu.depois': '1' } }); await m.abre(); await m.menu(); await m.click('#dados'); await m.click('#pfTroca'); await m.pergunta();
      assert.equal(await m.evaluate(() => document.activeElement.textContent), 'Quem usa este celular?', 'foco no título'); await m.fill('#pfBusca', 'fontana'); const q = await m.locator('#pfLista [data-pf]').count();
      assert.equal(await m.locator('#vl [role="status"]').innerText(), q + ' pessoas encontradas'); await m.fill('#pfBusca', 'zzz'); assert.equal(await m.locator('#vl [role="status"]').innerText(), 'Nenhuma pessoa encontrada'); await m.fill('#pfBusca', '');
      const cob = await m.evaluate(() => { const L = [...document.querySelectorAll('#pfLista [data-pf]')], c = document.querySelector('.pfp'); return L.slice(0, 40).filter(b => { b.focus(); return b.getBoundingClientRect().bottom > c.getBoundingClientRect().top + 1; }).length; }); assert.equal(cob, 0, 'nome com foco nunca fica atrás do botão fixo');
      await m.locator('#pfLista [data-pf="10003"]').click(); const d = m.locator('#bkm'); assert.equal(await d.evaluate(e => (document.getElementById(e.getAttribute('aria-labelledby')) || {}).textContent), await m.locator('#pfLista [data-pf="10003"] b').innerText(), 'nome acessível');
      await m.keyboard.press('Escape'); assert.equal(await d.count(), 0, 'Esc fecha'); assert.equal(await m.evaluate(() => document.activeElement.dataset.pf), '10003', 'foco volta ao nome'); await m.click('#canc'); await m.menu(); assert.equal(await m.evaluate(() => document.activeElement.id), 'dados', 'e, ao sair, a Dados e envio');
      await m.click('#dados'); assert.equal(await m.locator('#bkm').getAttribute('aria-labelledby'), null, 'as outras folhas continuam como eram'); await m.context().close(); });
    // revisão final de 23/12/2026 (menores 1 a 5)
    await caso('R1 perfil substituído: a pessoa leva o código ativo no fim da cadeia; ciclo e cadeia sem ativo ficam como estão', async () => {
      const inat = (codigo, substituidoPor) => ({ codigo, nome: codigo, ativo: false, substituidoPor }), chk = cel(false, false, false, true), P = [inat('OPER2', 'OPER3'), inat('OPER3', 'OPER4'), { codigo: 'OPER4', nome: 'Operador IV', celular: chk, ativo: true }, inat('CIC1', 'CIC2'), inat('CIC2', 'CIC1'), inat('SOLTO', 'NAOHA')];
      const U = [u('0701', 'Bia Fictícia', 'OPER2', 'T1'), u('0711', 'Ciclo Fictício', 'CIC1', 'T1'), u('0712', 'Solto Fictício', 'SOLTO', 'T1'), u('0713', 'Quatro Fictício', 'OPER4', 'T1')], G = await gera('15:00', U, P, 56);
      assert.deepEqual(Object.fromEntries(G.pac.gente.map(g => [g.id, g.p])), { '0701': 'OPER4', '0711': 'CIC1', '0712': 'SOLTO', '0713': 'OPER4' });
      app = G.html; const m = await celular({ ls: { 'linha.eu': '0701' } }); await m.abre(); await m.locator('#vacHome').click(); await m.menu(); assert.deepEqual(await m.mods(), ['chk']); assert.equal(await m.sub(), 'Bia Fictícia · Operador IV · 1º Turno'); await m.context().close(); });
    await caso('R2 nome repetido leva o ID nos avisos; nome único não', async () => { app = G1.html;
      const m = await celular({ ls: { 'linha.eu': '0707', 'mt.operador': '"José Homônimo Fictício"', 'mt.operadorId': '"0706"', 'mt.turnos': [TURNO('t1', { operador: 'José Homônimo Fictício', operadorId: '0706' })] } }); await m.abre(); await m.menu();
      assert.match(await aviso(m), /Operação está com José Homônimo Fictício · ID 0706\./); assert.match(await trocar(m, '0707'), /1 turno \(José Homônimo Fictício · ID 0706\)/); await m.click('#bkm #canc'); await m.click('#canc'); await m.menu();
      await m.evaluate(() => { localStorage.setItem('mt.operador', '"Átila Fictício"'); localStorage.setItem('mt.operadorId', '"0702"'); }); await m.reload(); await m.menu(); assert.match(await aviso(m), /Operação está com Átila Fictício\./); await m.context().close(); });
    await caso('R3 rascunho do Checklist escondido entra nos avisos', async () => { app = G6.html; const R = { base: 1, baseEm: '', mudancas: [{ alvo: 'cil.item', ref: 'a', tipo: 'campo' }, { alvo: 'cil.item', ref: 'b', tipo: 'campo' }] };
      const ver = async (id, r) => { const m = await celular({ ls: { 'linha.eu': id, 'linha.modelos.rascunho': r } }); await m.abre(); if (id === '0708') await m.locator('#vacHome').click(); await m.menu(); const t = await aviso(m); assert.equal(await m.ls('linha.modelos.rascunho'), typeof r === 'string' ? r : JSON.stringify(r), 'o rascunho não muda'); await m.context().close(); return t; };
      assert.equal(await ver('0708', R), 'Há 2 mudanças no rascunho do Checklist. Seguem guardadas neste celular. Para enviar, troque quem usa em Dados e envio.');
      assert.equal(await ver('0708', { ...R, mudancas: R.mudancas.slice(1), enviada: { id: 'x' } }), 'Há 1 mudança no rascunho do Checklist. Segue guardada neste celular.'); assert.equal(await ver('0708', { ...R, mudancas: [] }), ''); assert.equal(await ver('0708', '{ruim'), ''); assert.equal(await ver('0703', R), '', 'com o Checklist à vista não avisa'); });
    await caso('R4 nome corrigido no cadastro chega à assinatura com o mesmo ID; registros não mudam', async () => { app = G1.html; const novo = await gera('16:00', PESSOAS.map(x => x.codigo === '0702' ? { ...x, nome: 'Átila Corrigido Fictício' } : x), PERFIS, 57), reg = [TURNO('t1', { operador: 'Átila Fictício', operadorId: '0702' })];
      const m = await celular({ ls: { ...deAtila, 'mt.turnos': reg } }); await m.abre(); await m.menu(); const antes = await m.ls('mt.turnos'); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), novo.pac);
      assert.deepEqual(await quem(m), ['Átila Corrigido Fictício', '0702', 'Téo Fictício', '0708'], 'só quem tem o mesmo ID no cadastro'); assert.equal(await m.ls('mt.turnos'), antes); assert.equal(await m.ls('linha.eu'), null, 'não identifica ninguém');
      await m.evaluate(() => { localStorage.setItem('mt.operador', '"Átila Fictício"'); localStorage.setItem('mt.operadorId', '""'); }); await m.evaluate(o => VAC_LINHA_QR.aplicar(o), novo.pac); assert.deepEqual((await quem(m)).slice(0, 2), ['Átila Fictício', ''], 'nome sem ID não é ligado a ninguém'); await m.context().close();
      app = novo.html; const n = await celular({ ls: { ...deAtila, 'linha.gente': { ...G1.pac, geradoEm: G1.pac.meta.geradoEm, cadRev: 50 } } }); await n.abre(); await n.locator('#vl header').waitFor(); assert.equal((await quem(n))[0], 'Átila Corrigido Fictício', 'Linha.html novo também é cadastro recebido'); await n.context().close(); });
    await caso('R5 origem do envio: nome e ID da mesma fonte', async () => { app = G1.html; const rede = [];
      const m = await celular({ rede, ls: { 'linha.eu.depois': '1', 'mt.operador': '"João Fictício"', 'mt.operadorId': '""', 'mm.tec': '"Téo Fictício"', 'mm.tecId': '"0708"', 'mt.turnos': [fechado], 'linha.backup': { url: URL_RX, token: 'token-ficticio', ap: 'cel1' } } }); await m.abre(); await m.menu();
      for (let i = 0; i < 80 && !(rede.some(x => /backup-linha-/.test(x)) && rede.some(x => /item-mt-/.test(x))); i++) { await m.clock.runFor(1000); await m.waitForTimeout(100); }
      const O = rede.flatMap(x => [...x.replace(/\\+"/g, '"').matchAll(/"origem":(\{[^}]*\})/g)].map(y => y[1])); assert.ok(O.length, 'enviou com origem'); for (const o of O) assert.deepEqual(JSON.parse(o), { n: 'João Fictício', id: '' });
      await m.context().close(); });
    assert.deepEqual(falhas, [], falhas.length + ' caso(s) da revisão falharam');

    if (process.env.CAPTURAS) { app = G1.html; fs.mkdirSync(process.env.CAPTURAS, { recursive: true });
      for (const tema of ['light', 'dark']) { const t = tema === 'dark' ? 'escuro' : 'claro', shot = (m, n) => m.screenshot({ path: path.join(process.env.CAPTURAS, n + '-' + t + '.png') });
        m = await celular({ tema, ls: { 'mm.tecId': '"0702"' } }); await m.abre(); await m.pergunta(); await shot(m, 'identificacao'); await m.locator('.pfs [data-pf]').click(); await shot(m, 'confirmacao'); await m.context().close();
        app = G6.html; m = await celular({ tema, ls: { ...deAtila, 'mt.turnos': [TURNO('t1', { operador: 'Átila Fictício', operadorId: '0702' })] } }); await m.abre(); await m.menu(); await trocar(m, '0703'); await shot(m, 'confirmacao-troca'); await m.click('#bkm #pfSim'); await m.menu(); await m.evaluate(() => { localStorage.setItem('mt.operador', '"Átila Fictício"'); localStorage.setItem('mt.operadorId', '"0702"'); }); await m.reload(); await m.menu(); await shot(m, 'menu-outro-nome'); await m.context().close(); app = G1.html;
        for (const [n, id] of [['1', '0701'], ['2', '0702'], ['4', '0703'], ['0', '0704']]) { m = await celular({ tema, ls: { 'linha.eu': id, ...(n === '1' ? { 'mt.turnos': [TURNO('t1')] } : {}) } }); await m.abre(); if (n === '1') await m.locator('#vacHome').click(); await m.menu(); await m.waitForTimeout(300); await shot(m, 'menu-' + n); if (n === '2') { await m.click('#dados'); await m.waitForTimeout(200); await shot(m, 'dados-e-envio'); } await m.context().close(); } } }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
