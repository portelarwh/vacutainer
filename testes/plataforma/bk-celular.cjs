// Celular 2.4.0 (plataforma 3.2.57, pedido do responsável, 11/12/2026): backup diário para o Drive. Serve CELULAR/index.html (Operação) e
// CELULAR/manutencao.html (Manutenção) e a Plataforma.html. O receptor (Google Apps Script) é simulado; link e token do teste são fictícios.
// O que prova:
//  B1. sem link e token o recurso fica desligado: nada de popup, nenhum pedido; o botão Enviar backup leva à configuração, que recusa link fora do Google;
//  B2. com link e token (guardados só no aparelho, em linha.backup): popup na primeira abertura do dia; Enviar agora mostra "Enviando…" e só diz
//      "Seus dados foram enviados com sucesso" quando o receptor responde ok:true; o pedido é POST text/plain com {token, nome, conteudo};
//  B3. o arquivo tem o nome backup-<app>-<linha>-<aparelho>-<data>.json e o pacote linha-plataforma com só os últimos 7 dias (turno aberto,
//      atendimento incompleto e dias antigos ficam de fora); depois de enviado, o popup não volta no dia, mas o botão reenvia;
//  B4. erro (token recusado, sem rede, resposta que não é do receptor): "Não enviou, tente de novo." e o dia NÃO conta como enviado: o popup volta;
//      "Depois" adia até a próxima abertura;
//  B5. Manutenção faz o mesmo com os atendimentos completos;
//  B5b. LINHA (home): UM botão/popup envia tudo de todos os módulos num arquivo só (backup-linha-…); dentro do Linha os módulos ficam quietos; com o backup do dia por
//      fazer o menu abre antes do módulo lembrado; depois de enviado, abre direto; erro não conta o dia;
//  B6. plataforma (Importações › 07): o mesmo arquivo recebido de novo não duplica, nem quando só o cadastro (cr/cadRev) mudou depois de gravado;
//  B7. nenhum erro de JavaScript e nenhum pedido à internet além do receptor simulado; B8 (2.5.0): o link e o token do receptor estão no código (BK_PADRAO, iguais nos três apps, por pedido do responsável em 11/12/2026) e um celular novo já vem com o backup ligado; Desligar no aparelho vale.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const arq = n => fs.readFileSync(path.resolve(__dirname, '../../' + n));
const OP = arq('CELULAR/index.html'), MAN = arq('CELULAR/manutencao.html'), PLAT = arq('Plataforma.html');
const ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN = 'token-fictício-de-teste';
const HOJE = '2026-12-11';
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: 'M1', mfTxt: '', parou: false, ini: HOJE + 'T06:10', fim: HOJE + 'T06:55', sint: 'Sensor sujo', causa: 'Resíduo', acao: 'Limpeza', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'equip', criadoEm: HOJE + 'T06:10:00Z', enviado: false, ...o });
const CFG_MAN = { linha: 'Linha Fictícia 3', maqs: [{ c: 'EQ1', n: 'Seladora' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'bk-cel-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(path.join(site, 'index.html'));   // o Linha gerado, com Operação e Manutenção dentro
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(u.startsWith('/linha') ? LINHA : u.startsWith('/man') ? MAN : u.startsWith('/plataforma') ? PLAT : OP); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [], pedidos = [];
    let modo = 'ok', gate = null;
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    // o receptor simulado (registrado depois: tem precedência sobre a recusa geral)
    await ctx.route(URL_RX, async r => {
      const q = r.request(); pedidos.push({ m: q.method(), ct: q.headers()['content-type'] || '', corpo: q.postData() });
      if (gate) await gate; if (modo === 'rede') return r.abort('failed');
      const j = modo === 'ok' ? { ok: true, nome: 'x' } : modo === 'token' ? { ok: false, erro: 'token' } : null;
      return r.fulfill({ status: 200, contentType: j ? 'application/json' : 'text/html', body: j ? JSON.stringify(j) : '<html>Entrar</html>' });
    });
    await ctx.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const abrir = async (rota, ini) => { const p = await ctx.newPage(); p.on('pageerror', e => erros.push(rota + ': ' + e.message)); p.on('dialog', d => d.accept()); await p.goto(base + rota); if (ini) await p.evaluate(ini); return p; };
    const salvarCfg = p => p.evaluate(([u, t]) => localStorage.setItem('linha.backup', JSON.stringify({ url: u, token: t, ap: 'celular-1' })), [URL_RX, TOKEN]);
    const popup = p => p.locator('#bkm');

    // ---------- Operação ----------
    const turnos = () => { localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); const mk = (id, data, fechado) => { const t = novoTurno('T1', data); t.id = id; t.fechado = fechado; if (fechado) { t.fechadoEm = data + 'T15:00:00Z'; t.lote = 'L' + id; } return t; };
      TURNOS.length = 0; TURNOS.push(mk('t-hoje', '2026-12-11', true), mk('t-ontem', '2026-12-10', true), mk('t-ante', '2026-12-09', true), mk('t-velho', '2026-12-03', true), mk('t-aberto', '2026-12-11', false)); salvarT(); };
    // B1 · desligado
    let p = await abrir('/', turnos); await p.reload(); await p.waitForSelector('#bkEnv');
    assert.equal(await popup(p).count(), 0, 'sem link e token não há popup'); assert.match(await p.locator('#bkst').innerText(), /Desligado/);
    await p.click('#bkEnv'); await p.waitForSelector('#bkU'); assert.match(await popup(p).innerText(), /desligado/i, 'o botão leva à configuração');
    await p.fill('#bkU', 'https://exemplo.com/exec'); await p.fill('#bkT', 'abc'); await p.click('#bkSalva');
    assert.match(await p.locator('#bkMsg').innerText(), /https:\/\/script\.google\.com\//, 'link fora do Google é recusado');
    assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup')))).url, '', 'link recusado não grava'); assert.equal(pedidos.length, 0, 'nada saiu');
    await p.fill('#bkU', URL_RX); await p.fill('#bkT', TOKEN); await p.fill('#bkA', 'Celular 1'); await p.click('#bkSalva'); await p.waitForFunction(() => !document.getElementById('bkm'));
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup'))), { url: URL_RX, token: TOKEN, ap: 'Celular-1' });
    assert.match(await p.locator('#bkst').innerText(), /Ainda não enviado/);
    ok('Operação: desligado sem link e token (sem popup nem pedido); configuração recusa link fora do Google e guarda link, token e nome do aparelho no celular');

    // B2/B3 · popup do dia, loading, sucesso
    gate = new Promise(r => { global.__liberar = r; });
    await p.reload(); await popup(p).waitFor(); assert.match(await popup(p).innerText(), /Enviar backup para a plataforma\?\s*3 turnos dos últimos 7 dias.*1 item ainda aberto ou incompleto ficou de fora/s);
    await p.click('#bkSim'); await p.waitForSelector('.bkspin'); assert.match(await popup(p).innerText(), /Enviando/); assert.doesNotMatch(await popup(p).innerText(), /sucesso/, 'antes da resposta não diz sucesso');
    while (!pedidos.length) await new Promise(r => setTimeout(r, 30)); global.__liberar(); gate = null;
    await p.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); assert.match(await popup(p).innerText(), /Seus dados foram enviados com sucesso\s*3 turnos/);
    const q = pedidos[0], corpo = JSON.parse(q.corpo), P = JSON.parse(corpo.conteudo);
    assert.equal(q.m, 'POST'); assert.match(q.ct, /^text\/plain;\s*charset=utf-8$/i, 'text/plain evita o preflight de CORS'); assert.deepEqual(Object.keys(corpo).sort(), ['conteudo', 'nome', 'token']); assert.equal(corpo.token, TOKEN);
    assert.equal(corpo.nome, 'backup-operacao-Linha-Vacutainer-Celular-1-2026-12-11.json', 'nome: backup-<app>-<linha>-<aparelho>-<data>.json');
    assert.equal(P.a, 'linha-plataforma'); assert.deepEqual(P.mt.map(x => x.id).sort(), ['t-ante', 't-hoje', 't-ontem'], 'só turnos fechados dos últimos 7 dias'); assert.deepEqual(P.mm, []);
    assert.ok(P.mt.every(x => x.a === 'meu-turno' && x.f === true)); assert.equal(P.backup.app, 'operacao'); assert.equal(P.backup.de, '2026-12-05'); assert.equal(P.backup.ate, HOJE);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).filter(t => t.enviadoEm).length), 0, 'o backup não marca nada como enviado à plataforma');
    assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('mt.bk')))).ok, HOJE);
    await p.click('#bkOk'); assert.match(await p.locator('#bkst').innerText(), /Enviado hoje às 09:00\./, 'mostra a hora local do envio (relógio do teste: 09:00 em São Paulo)');
    await p.reload(); await p.waitForSelector('#bkEnv'); assert.equal(await popup(p).count(), 0, 'enviado hoje: o popup não volta');
    await p.click('#bkEnv'); await p.waitForFunction(() => /sucesso/.test((document.getElementById('bkm') || {}).innerText || '')); assert.equal(pedidos.length, 2, 'o botão reenvia a qualquer hora (mesmo nome: o receptor sobrescreve)');
    assert.equal(JSON.parse(pedidos[1].corpo).nome, corpo.nome); await p.click('#bkOk');
    ok('Operação: popup do dia → Enviando… → sucesso só com ok:true; POST text/plain com nome e pacote linha-plataforma dos últimos 7 dias (aberto e antigo de fora); sem popup depois, mas o botão reenvia');
    const arquivoOp = corpo.conteudo;

    // B4 · erros: o dia não conta e o popup volta
    for (const [m, esperado] of [['token', /não aceitou o token/], ['rede', /sem conexão com o receptor/], ['html', /resposta inválida/]]) {
      modo = m; await p.evaluate(() => localStorage.removeItem('mt.bk')); await p.reload(); await popup(p).waitFor(); await p.click('#bkSim');
      await p.waitForFunction(() => /Não enviou/.test(document.getElementById('bkm').innerText)); const t = await popup(p).innerText();
      assert.match(t, /Não enviou, tente de novo\./); assert.match(t, esperado); assert.doesNotMatch(t, /sucesso/);
      assert.equal(await p.evaluate(() => localStorage.getItem('mt.bk')), null, 'erro não marca o dia como enviado');
      await p.click('#bkOk'); await p.reload(); await popup(p).waitFor(); assert.match(await popup(p).innerText(), /Enviar backup para a plataforma\?/, 'depois do erro o popup volta na próxima abertura');
    }
    // corpo da resposta que trava depois dos cabeçalhos: o prazo de 30 s também vale para ler o corpo (não fica preso em "Enviando…")
    await p.evaluate(() => {
      localStorage.removeItem('mt.bk'); const f0 = window.fetch, st0 = window.setTimeout;
      window.fetch = (u, o) => f0(u, o).then(() => ({ json: () => new Promise((_, rej) => o.signal.addEventListener('abort', () => rej(Object.assign(new Error('abort'), { name: 'AbortError' })))) }));   // cabeçalhos chegam; o corpo nunca termina
      window.setTimeout = (fn, ms, ...a) => st0(fn, ms === 30000 ? 300 : ms, ...a);   // o prazo de 30 s do envio vira 0,3 s
    });
    await p.evaluate(() => bkTela('pergunta', { mt: 1, mm: 0, ign: 0 })); await p.click('#bkSim');
    await p.waitForFunction(() => /Não enviou/.test(document.getElementById('bkm').innerText), null, { timeout: 5000 }); assert.match(await popup(p).innerText(), /demorou demais/, 'corpo travado: vira erro por tempo, não fica em "Enviando…"');
    assert.equal(await p.evaluate(() => BKS.ocupado), false, 'e dá para tentar de novo'); await p.reload();
    modo = 'ok'; await p.reload(); await popup(p).waitFor(); await p.click('#bkDepois'); assert.equal(await popup(p).count(), 0);
    assert.equal(await p.evaluate(() => localStorage.getItem('mt.bk')), null, 'Depois não marca o dia');
    await p.reload(); await popup(p).waitFor(); await p.click('#bkSim'); await p.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText));
    ok('Operação: token recusado, sem rede e resposta que não é do receptor → "Não enviou, tente de novo."; o dia não conta e o popup volta; Depois adia até a próxima abertura');
    await p.evaluate(() => { localStorage.removeItem('mt.turnos'); localStorage.removeItem('mt.bk'); }); await p.reload(); await p.waitForSelector('#bkEnv'); assert.equal(await popup(p).count(), 0, 'nada para enviar: sem popup');
    await p.click('#bkEnv'); await p.waitForSelector('.toast'); assert.match(await p.locator('.toast').innerText(), /Nada para enviar/);

    // ---------- Manutenção ----------
    const mm = [at('m-hoje'), at('m-ante', { ini: '2026-12-09T08:00', fim: '2026-12-09T08:30', criadoEm: '2026-12-09T08:00:00Z' }), at('m-velho', { ini: '2026-12-03T08:00', fim: '2026-12-03T08:30', criadoEm: '2026-12-03T08:00:00Z' }), at('m-incompleto', { tec: '' })];
    const pm = await ctx.newPage(); pm.on('pageerror', e => erros.push('man: ' + e.message)); pm.on('dialog', d => d.accept());
    await pm.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG_MAN, mm]);
    await pm.goto(base + '/man'); await pm.waitForSelector('#bkEnv');   // o link e o token são do aparelho (linha.backup): já valem na Manutenção
    pedidos.length = 0; await pm.reload(); await popup(pm).waitFor(); assert.match(await popup(pm).innerText(), /2 atendimentos dos últimos 7 dias.*1 item/s);
    await pm.click('#bkSim'); await pm.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); const cm = JSON.parse(pedidos[0].corpo), Pm = JSON.parse(cm.conteudo);
    assert.equal(cm.nome, 'backup-manutencao-Linha-Ficticia-3-Celular-1-2026-12-11.json'); assert.deepEqual(Pm.mm.map(x => x.id).sort(), ['m-ante', 'm-hoje'], 'só atendimentos completos dos últimos 7 dias');
    assert.deepEqual(Pm.mt, []); assert.ok(Pm.mm.every(x => x.a === 'manutencao')); assert.equal(await pm.evaluate(() => JSON.parse(localStorage.getItem('mm.atend')).filter(a => a.enviado).length), 0, 'não marca como enviado');
    assert.equal((await pm.evaluate(() => JSON.parse(localStorage.getItem('mm.bk')))).ok, HOJE); await pm.click('#bkOk'); await pm.reload(); await pm.waitForSelector('#bkEnv'); assert.equal(await popup(pm).count(), 0);
    ok('Manutenção: mesmo fluxo; arquivo backup-manutencao-…, só atendimentos completos dos últimos 7 dias, sem marcar como enviado');


    // ---------- Linha (home): um envio só, de todos os módulos ----------
    const ctx2 = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx2.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx2.route(URL_RX, async r => { const q = r.request(); pedidos.push({ m: q.method(), ct: q.headers()['content-type'] || '', corpo: q.postData() });
      if (modo === 'rede') return r.abort('failed'); const j = modo === 'ok' ? { ok: true } : { ok: false, erro: 'token' }; return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
    await ctx2.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const slots = [{ de: '06:00', ate: '07:00', real: 41, par: [] }, { de: '07:00', ate: '08:00', real: 38, par: [] }];
    const tn = (id, data, fechado) => ({ id, data, turno: 'T1', operador: 'Técnico Fictício', operadorId: '', cat: '360060', lote: 'L1', op: 'O1', fechado, fechadoEm: fechado ? data + 'T17:00:00.000Z' : null, slots, scrapModo: 'total', scrapTotal: 5, scrapMaq: {}, gel: { aplicadoKg: null, itens: {} }, obs: '' });
    const am = (id, o) => ({ id, tec: 'Técnico Fictício', tecId: '', eq: 'EQ01', mf: 'MF01', mfTxt: '', parou: true, tipo: 'corretiva', cond: 'linha', ini: HOJE + 'T08:00', fim: HOJE + 'T08:40', sint: 'ruído', causa: 'rolamento', acao: 'troca', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: HOJE + 'T11:00:00.000Z', enviado: false, ...o });
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Técnico Fictício', 'mm.tec': 'Técnico Fictício',
      'mt.turnos': [tn('l-hoje', HOJE, true), tn('l-ontem', '2026-12-10', true), tn('l-velho', '2026-12-03', true), tn('l-aberto', HOJE, false)], 'mm.atend': [am('l-at'), am('l-inc', { tec: '' })], 'mm.rotinas': [{ id: 'l-rot', data: HOJE, tec: 'Técnico Fictício', tecId: '', linhas: [{ id: 'a', eq: 'EQ01', tipo: 'corretiva', min: 45 }, { id: 'b', eq: '', eqn: 'Geral', tipo: 'outros', min: 30 }], fechada: true, enviado: false }, { id: 'l-rot2', data: '2026-12-10', tec: 'Técnico Fictício', tecId: '', linhas: [{ id: 'c', eq: 'EQ01', tipo: 'preventiva', min: 60 }], fechada: false, enviado: false }, { id: 'l-rot-velha', data: '2026-12-03', tec: 'Técnico Fictício', tecId: '', linhas: [{ id: 'd', eq: 'EQ01', tipo: 'melhoria', min: 20 }], fechada: true, enviado: false }], 'linha.backup': { url: URL_RX, token: TOKEN, ap: 'linha-1', auto: false } };
    await ctx2.addInitScript(s => { if (!localStorage.getItem('bk.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('bk.semente', '1'); } }, semente);
    const L = await ctx2.newPage(); L.on('pageerror', e => erros.push('linha: ' + e.message)); L.on('dialog', d => d.accept());
    pedidos.length = 0; await L.goto(base + '/linha/'); await popup(L).waitFor();
    assert.match(await popup(L).innerText(), /Enviar backup para a plataforma\?\s*2 turnos, 1 atendimento e 2 rotinas dos últimos 7 dias, de todos os módulos.*2 itens ainda abertos ou incompletos ficaram de fora/s, 'o popup está na home e conta os dois módulos');
    await L.click('#bkSim'); await L.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); assert.match(await popup(L).innerText(), /2 turnos, 1 atendimento e 2 rotinas/);
    const cl = JSON.parse(pedidos[0].corpo), Pl = JSON.parse(cl.conteudo);
    assert.equal(cl.nome, 'backup-linha-Linha-Ficticia-linha-1-2026-12-11.json', 'um arquivo só: backup-linha-…'); assert.equal(pedidos[0].m, 'POST'); assert.match(pedidos[0].ct, /^text\/plain;\s*charset=utf-8$/i);
    assert.deepEqual(Pl.mt.map(x => x.id).sort(), ['l-hoje', 'l-ontem'], 'turnos fechados dos 3 dias (aberto e antigo de fora)'); assert.deepEqual(Pl.mm.map(x => x.id), ['l-at'], 'atendimento completo (o incompleto fica de fora)'); assert.deepEqual(Pl.rt.map(x => x.id).sort(), ['l-rot', 'l-rot2'], 'rotina fechada e a aberta de dia passado; a velha fica de fora'); assert.equal(Pl.rt.find(x => x.id === 'l-rot').tot, 75);
    assert.ok(Pl.mt.every(x => x.a === 'meu-turno') && Pl.mm.every(x => x.a === 'manutencao')); assert.equal(Pl.a, 'linha-plataforma'); assert.equal(Pl.backup.app, 'linha');
    assert.equal(await L.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).filter(x => x.enviadoEm).length + JSON.parse(localStorage.getItem('mm.atend')).filter(x => x.enviado).length), 0, 'não marca nada como enviado à plataforma');
    assert.equal((await L.evaluate(() => JSON.parse(localStorage.getItem('linha.bk')))).ok, HOJE);
    await L.click('#bkOk'); assert.match(await L.locator('#dados').innerText(), /backup de hoje feito/);
    await L.reload(); await L.waitForSelector('#dados'); assert.equal(await popup(L).count(), 0, 'enviado hoje: o popup não volta');
    await L.click('#dados'); await L.click('#bkEnv'); await L.waitForFunction(() => /sucesso/.test((document.getElementById('bkm') || {}).innerText || '')); assert.equal(pedidos.length, 2, 'o botão da home reenvia a qualquer hora'); await L.click('#bkOk');
    ok('Linha: popup e botão na home enviam tudo de todos os módulos num arquivo só (backup-linha-…); não marca nada como enviado; sem popup depois de enviado');
    // histórico completo (a pedido): confirma, manda tudo o que está no celular e não adia o backup diário
    pedidos.length = 0; await L.click('#dados'); await L.click('#bkTudo'); await L.waitForSelector('#bkSim');
    assert.match(await popup(L).innerText(), /todo o histórico/); assert.equal(await L.locator('#bkDepois').innerText(), 'Cancelar');
    await L.click('#bkDepois'); assert.equal(pedidos.length, 0, 'Cancelar não envia'); assert.equal(await L.evaluate(() => window.VAC_LINHA ? 1 : 1), 1);
    await L.click('#dados'); await L.click('#bkTudo'); await L.click('#bkSim'); await L.waitForFunction(() => /sucesso/.test((document.getElementById('bkm') || {}).innerText || ''));
    const ct = JSON.parse(pedidos[0].corpo), Pt = JSON.parse(ct.conteudo);
    assert.equal(ct.nome, 'backup-linha-Linha-Ficticia-linha-1-2026-12-11-completo.json'); assert.equal(Pt.backup.completo, true);
    assert.deepEqual(Pt.mt.map(x => x.id).sort(), ['l-hoje', 'l-ontem', 'l-velho'], 'o completo leva também o turno antigo (o aberto continua de fora)'); assert.deepEqual(Pt.rt.map(x => x.id).sort(), ['l-rot', 'l-rot-velha', 'l-rot2'], 'e a rotina antiga');
    await L.click('#bkOk'); pedidos.length = 0; await L.click('#dados'); await L.click('#bkEnv'); await L.waitForFunction(() => /sucesso/.test((document.getElementById('bkm') || {}).innerText || ''));
    const c7 = JSON.parse(pedidos[0].corpo); assert.ok(!/completo/.test(c7.nome), 'o envio normal volta a ser de 7 dias'); assert.equal(JSON.parse(c7.conteudo).backup.completo, false); await L.click('#bkOk');
    ok('Linha: Backup do histórico completo pede confirmação, leva o turno antigo e o arquivo termina em -completo; o envio normal segue de 7 dias');
    // Rotinas no "Enviar para a plataforma" (QR): lista as prontas, entra no pacote e marca como enviada
    await L.click('#dados'); await L.click('#envp'); await L.waitForSelector('[data-env^="rt:"]');
    assert.deepEqual(await L.locator('[data-env^="rt:"]').evaluateAll(l => l.map(x => x.dataset.env).sort()), ['rt:l-rot', 'rt:l-rot-velha', 'rt:l-rot2'], 'rotina fechada, a antiga ainda não enviada e a aberta de dia passado');
    await L.click('#envQR'); await L.waitForSelector('#envOk'); assert.match(await L.locator('#envres').innerText(), /3 rotina\(s\)/);
    await L.click('#envOk'); await L.waitForSelector('#envfim'); assert.match(await L.locator('.sub').first().innerText(), /3 rotina\(s\) marcados como enviados/);
    assert.deepEqual(await L.evaluate(() => JSON.parse(localStorage.getItem('mm.rotinas')).map(x => [x.id, !!x.enviado])), [['l-rot', true], ['l-rot2', true], ['l-rot-velha', true]]);
    await L.click('#volta'); await L.waitForSelector('#dados');
    ok('Linha: Enviar para a plataforma lista as rotinas prontas, leva no pacote (rt) e marca como enviadas');
    // menu numa tela só (360×640) e Manutenção com os 3 últimos atendimentos
    await L.setViewportSize({ width: 360, height: 640 });
    assert.ok(await L.evaluate(() => document.documentElement.scrollHeight <= innerHeight), 'menu do Linha sem rolagem');
    for (const id of ['#envp', '#bkEnv', '#tx', '#atu', '#bkCfg', '#bkTudo']) { await L.click('#dados'); assert.ok(await L.locator(id).isVisible(), id + ' na folha Dados e envio'); const f = await L.evaluate(() => { const c = document.querySelector('.pwa-c').getBoundingClientRect(); return c.bottom <= innerHeight + 1 && c.top >= 0; }); assert.ok(f, 'a folha cabe na tela sem rolagem'); await L.click('#dFecha'); }
    await L.evaluate(h => { const A = JSON.parse(localStorage.getItem('mm.atend')); for (let i = 0; i < 4; i++) A.push({ ...A[0], id: 'x' + i, ini: h + 'T0' + (3 + i) + ':00', fim: h + 'T0' + (3 + i) + ':30', criadoEm: h + 'T0' + (3 + i) + ':00:00.000Z' }); localStorage.setItem('mm.atend', JSON.stringify(A)); }, HOJE);
    await L.click('[data-m="man"]'); await L.waitForSelector('#novo');
    assert.equal(await L.locator('[data-at]').count(), 3, 'só os 3 últimos atendimentos na tela inicial'); await L.click('#verTodos'); assert.ok(await L.locator('[data-at]').count() > 3, 'Ver todos mostra a lista inteira');
    await L.click('#verTodos'); assert.equal(await L.locator('[data-at]').count(), 3);
    await L.click('#trocaMod'); await L.waitForSelector('[data-m="op"]');
    ok('Linha: menu e folha Dados e envio cabem em 360×640 sem rolagem; Manutenção mostra os 3 últimos atendimentos e Ver todos');
    // módulo dentro do Linha: quieto
    await L.click('[data-m="op"]'); await L.waitForSelector('#lancar'); assert.equal(await L.locator('#bkEnv').count(), 0, 'dentro do Linha, a Operação não mostra o backup'); assert.equal(await popup(L).count(), 0);
    await L.evaluate(() => localStorage.removeItem('linha.bk')); await L.click('#trocaMod'); await popup(L).waitFor(); await L.click('#bkDepois');
    await L.click('[data-m="man"]'); await L.waitForSelector('#novo'); assert.equal(await popup(L).count(), 0, 'nem popup dentro da Manutenção'); assert.equal(await L.locator('#bkEnv').count(), 0, 'nem cartão');
    ok('Linha: Operação dentro do Linha não mostra cartão nem popup de backup');
    // "abrir direto no último módulo": com o backup do dia por fazer, o menu vem antes
    await L.evaluate(() => { localStorage.setItem('linha.modulo', 'op'); localStorage.setItem('linha.modulo.lembrar', '1'); localStorage.removeItem('linha.bk'); }); await L.goto(base + '/linha/'); await popup(L).waitFor(); assert.ok(await L.locator('#dados').count(), 'abriu a home, não a Operação');
    modo = 'token'; await L.click('#bkSim'); await L.waitForFunction(() => /Não enviou/.test(document.getElementById('bkm').innerText)); assert.match(await popup(L).innerText(), /não aceitou o token/); assert.equal(await L.evaluate(() => localStorage.getItem('linha.bk')), null, 'erro não conta o dia');
    await L.click('#bkOk'); modo = 'ok'; await L.goto(base + '/linha/'); await popup(L).waitFor(); await L.click('#bkDepois'); assert.equal(await popup(L).count(), 0);
    await L.goto(base + '/linha/'); await popup(L).waitFor(); await L.click('#bkSim'); await L.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); await L.click('#bkOk');
    await L.goto(base + '/linha/'); await L.waitForSelector('#lancar'); assert.equal(await L.evaluate(() => window.VAC_LINHA.modulo), 'op', 'enviado hoje: volta a abrir direto no módulo lembrado');
    ok('Linha: com o backup por fazer o menu abre antes do módulo lembrado; erro não conta o dia; Depois adia; depois de enviado abre direto');
    // configuração na home
    await L.evaluate(() => { localStorage.setItem('linha.modulo.lembrar', ''); }); await L.goto(base + '/linha/'); await L.waitForSelector('#dados'); await L.click('#dados'); await L.click('#bkCfg'); await L.waitForSelector('#bkU');
    assert.equal(await L.inputValue('#bkU'), URL_RX); assert.equal(await L.inputValue('#bkT'), '', 'o token não volta para a tela'); await L.fill('#bkU', 'https://exemplo.com/x'); await L.click('#bkSalva'); assert.match(await L.locator('#bkMsg').innerText(), /script\.google\.com/);
    await L.click('#bkLimpa'); await L.waitForSelector('#dados'); assert.deepEqual(await L.evaluate(() => { const c = JSON.parse(localStorage.getItem('linha.backup')); return [c.url, c.token]; }), ['', '']); assert.match(await L.locator('#dados').innerText(), /backup desligado/);
    ok('Linha: Configurar na home (link validado, token não volta para a tela) e Desligar apaga link e token do aparelho');
    {   const s = LINHA.toString('utf8'); assert.ok(!s.includes(TOKEN) && !s.includes('TESTE-FICTICIO'), 'link e token não estão no Linha gerado'); }

    // ---------- plataforma: Importações › 07 ----------
    const plat = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    await plat.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    plat.on('pageerror', e => erros.push('plataforma: ' + e.message)); plat.on('dialog', d => d.accept());
    await plat.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00')); await plat.goto(base + '/plataforma?demo=1'); await plat.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await plat.evaluate(() => { location.hash = '#/importacoes'; }); await plat.locator('.import-row').first().waitFor();
    await plat.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await plat.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
    const r1 = await adm.evaluate(c => vacCelCaixa.receber(JSON.parse(c)), arquivoOp); assert.deepEqual([r1.novos, r1.iguais, r1.mt], [3, 0, 3], 'o backup entra na caixa como turnos pendentes');
    const r2 = await adm.evaluate(c => vacCelCaixa.receber(JSON.parse(c)), arquivoOp); assert.deepEqual([r2.novos, r2.atualizados, r2.iguais], [0, 0, 3], 'receber o mesmo backup de novo não duplica');
    const r3 = await adm.evaluate(c => { const P = JSON.parse(c); const k = 'meu-turno:' + P.mt[0].id; vacCelCaixa.marcar(k, 'gravado'); P.mt.forEach(t => { t.cr = (t.cr || 0) + 1; t.cadRev = (t.cadRev || 0) + 1; });
      const r = vacCelCaixa.receber(P); return { r, st: vacCelCaixa.ler().itens.find(i => i.k === k).st, n: vacCelCaixa.ler().itens.length }; }, arquivoOp);
    assert.equal(r3.st, 'gravado', 'item já gravado não volta a pendente só porque o cadastro (cr/cadRev) mudou'); assert.equal(r3.n, 3); assert.deepEqual([r3.r.iguais, r3.r.atualizados], [1, 2], 'o gravado conta como igual; os dois ainda pendentes só recebem o conteúdo novo');
    const r4 = await adm.evaluate(c => { const P = JSON.parse(c); const t = P.mt[0]; t.l = 'OUTRO-LOTE'; const r = vacCelCaixa.receber(P); return { r, st: vacCelCaixa.ler().itens.find(i => i.k === 'meu-turno:' + t.id).st }; }, arquivoOp);
    assert.ok(r4.r.atualizados >= 1); assert.equal(r4.st, 'pendente', 'mudança de conteúdo de verdade continua voltando a pendente (regra existente)');
    const rm = await adm.evaluate(c => vacCelCaixa.receber(JSON.parse(c)), JSON.stringify(Pm)); assert.deepEqual([rm.novos, rm.mm], [2, 2], 'o backup da Manutenção também entra na caixa');
    const rl = await adm.evaluate(c => vacCelCaixa.receber(JSON.parse(c)), cl.conteudo); assert.deepEqual([rl.mt, rl.mm], [2, 1], 'o backup do Linha (turnos e atendimentos num arquivo) entra na caixa');
    ok('plataforma: Importações › 07 lê o arquivo do backup, não duplica ao receber de novo (3 dias de sobreposição) e não repõe como pendente o item gravado quando só cr/cadRev mudou');

    // ---------- padrão no código (11/12/2026: o responsável mandou incluir o link e o token no repositório) ----------
    const pad = t => { const m = t.toString('utf8').match(/const BK_PADRAO=(\{url:"https:\/\/script\.google\.com\/[^"]+",token:"[^"]+"\});/); assert.ok(m, 'BK_PADRAO no código'); return m[1]; };
    assert.equal(pad(OP), pad(MAN), 'Operação e Manutenção com o mesmo padrão'); assert.equal(pad(OP), pad(LINHA), 'e o Linha também'); assert.equal(pad(OP), pad(fs.readFileSync(path.resolve(__dirname, '../../CELULAR/linha.html'))), 'e o modelo do Linha');
    const PAD = new Function('return ' + pad(OP).replace(/^\{url:/, '({url:').replace(/\}$/, '})'))();
    assert.equal(pad(PLAT), pad(OP), 'os modelos dentro da plataforma têm o mesmo padrão');
    const ctx3 = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }); const pad3 = [];
    await ctx3.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx3.route(PAD.url, r => { const q = r.request(); pad3.push({ m: q.method(), j: q.postData() }); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) }); });
    await ctx3.clock.setFixedTime(new Date(HOJE + 'T09:00:00-03:00'));
    const n = await ctx3.newPage(); n.on('pageerror', e => erros.push('novo: ' + e.message)); n.on('dialog', d => d.accept());
    await n.goto(base + '/'); await n.evaluate(turnos); await n.evaluate(() => localStorage.removeItem('linha.backup')); await n.reload(); await n.waitForSelector('#bkEnv');
    assert.match(await n.locator('#bkst').innerText(), /Ainda não enviado|Enviado/, 'celular novo, sem configurar nada, já vem com o backup ligado');
    await popup(n).waitFor(); await n.click('#bkSim'); await n.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText));
    assert.equal(pad3.length, 1); assert.equal(pad3[0].m, 'POST'); assert.equal(JSON.parse(pad3[0].j).token, PAD.token, 'enviou com o token do padrão');
    ok('o link e o token estão no código (iguais nos três apps) e um celular novo já envia o backup sem digitar nada');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    ok('sem erro de JavaScript, sem pedido à internet além do receptor simulado');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
