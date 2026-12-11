// Celular 2.4.0 (plataforma 3.2.54, pedido do responsável, 11/12/2026): backup diário para o Drive. Serve CELULAR/index.html (Operação) e
// CELULAR/manutencao.html (Manutenção) e a Plataforma.html. O receptor (Google Apps Script) é simulado; link e token do teste são fictícios.
// O que prova:
//  B1. sem link e token o recurso fica desligado: nada de popup, nenhum pedido; o botão Enviar backup leva à configuração, que recusa link fora do Google;
//  B2. com link e token (guardados só no aparelho, em linha.backup): popup na primeira abertura do dia; Enviar agora mostra "Enviando…" e só diz
//      "Seus dados foram enviados com sucesso" quando o receptor responde ok:true; o pedido é POST text/plain com {token, nome, conteudo};
//  B3. o arquivo tem o nome backup-<app>-<linha>-<aparelho>-<data>.json e o pacote linha-plataforma com só os últimos 3 dias (turno aberto,
//      atendimento incompleto e dias antigos ficam de fora); depois de enviado, o popup não volta no dia, mas o botão reenvia;
//  B4. erro (token recusado, sem rede, resposta que não é do receptor): "Não enviou, tente de novo." e o dia NÃO conta como enviado: o popup volta;
//      "Depois" adia até a próxima abertura;
//  B5. Manutenção faz o mesmo com os atendimentos completos;
//  B6. plataforma (Importações › 07): o mesmo arquivo recebido de novo não duplica, nem quando só o cadastro (cr/cadRev) mudou depois de gravado;
//  B7. nenhum erro de JavaScript e nenhum pedido à internet que não seja o receptor simulado; link e token não estão no código.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const arq = n => fs.readFileSync(path.resolve(__dirname, '../../' + n));
const OP = arq('CELULAR/index.html'), MAN = arq('CELULAR/manutencao.html'), PLAT = arq('Plataforma.html');
const ok = m => console.log('ok ' + m);
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN = 'token-fictício-de-teste';
const HOJE = '2026-12-11';
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: 'M1', mfTxt: '', parou: false, ini: HOJE + 'T06:10', fim: HOJE + 'T06:55', sint: 'Sensor sujo', causa: 'Resíduo', acao: 'Limpeza', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'equip', criadoEm: HOJE + 'T06:10:00Z', enviado: false, ...o });
const CFG_MAN = { linha: 'Linha Fictícia 3', maqs: [{ c: 'EQ1', n: 'Seladora' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
(async () => {
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0]; r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(u.startsWith('/man') ? MAN : u.startsWith('/plataforma') ? PLAT : OP); }); let browser;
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
    const turnos = () => { const mk = (id, data, fechado) => { const t = novoTurno('T1', data); t.id = id; t.fechado = fechado; if (fechado) { t.fechadoEm = data + 'T15:00:00Z'; t.lote = 'L' + id; } return t; };
      TURNOS.length = 0; TURNOS.push(mk('t-hoje', '2026-12-11', true), mk('t-ontem', '2026-12-10', true), mk('t-ante', '2026-12-09', true), mk('t-velho', '2026-12-08', true), mk('t-aberto', '2026-12-11', false)); salvarT(); };
    // B1 · desligado
    let p = await abrir('/', turnos); await p.reload(); await p.waitForSelector('#bkEnv');
    assert.equal(await popup(p).count(), 0, 'sem link e token não há popup'); assert.match(await p.locator('#bkst').innerText(), /Desligado/);
    await p.click('#bkEnv'); await p.waitForSelector('#bkU'); assert.match(await popup(p).innerText(), /desligado/i, 'o botão leva à configuração');
    await p.fill('#bkU', 'https://exemplo.com/exec'); await p.fill('#bkT', 'abc'); await p.click('#bkSalva');
    assert.match(await p.locator('#bkMsg').innerText(), /https:\/\/script\.google\.com\//, 'link fora do Google é recusado');
    assert.equal(await p.evaluate(() => localStorage.getItem('linha.backup')), null); assert.equal(pedidos.length, 0, 'nada saiu');
    await p.fill('#bkU', URL_RX); await p.fill('#bkT', TOKEN); await p.fill('#bkA', 'Celular 1'); await p.click('#bkSalva'); await p.waitForFunction(() => !document.getElementById('bkm'));
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup'))), { url: URL_RX, token: TOKEN, ap: 'Celular-1' });
    assert.match(await p.locator('#bkst').innerText(), /Ainda não enviado/);
    ok('Operação: desligado sem link e token (sem popup nem pedido); configuração recusa link fora do Google e guarda link, token e nome do aparelho no celular');

    // B2/B3 · popup do dia, loading, sucesso
    gate = new Promise(r => { global.__liberar = r; });
    await p.reload(); await popup(p).waitFor(); assert.match(await popup(p).innerText(), /Enviar backup para a plataforma\?\s*3 turnos dos últimos 3 dias.*1 item ainda aberto ou incompleto ficou de fora/s);
    await p.click('#bkSim'); await p.waitForSelector('.bkspin'); assert.match(await popup(p).innerText(), /Enviando/); assert.doesNotMatch(await popup(p).innerText(), /sucesso/, 'antes da resposta não diz sucesso');
    while (!pedidos.length) await new Promise(r => setTimeout(r, 30)); global.__liberar(); gate = null;
    await p.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); assert.match(await popup(p).innerText(), /Seus dados foram enviados com sucesso\s*3 turnos/);
    const q = pedidos[0], corpo = JSON.parse(q.corpo), P = JSON.parse(corpo.conteudo);
    assert.equal(q.m, 'POST'); assert.match(q.ct, /^text\/plain;\s*charset=utf-8$/i, 'text/plain evita o preflight de CORS'); assert.deepEqual(Object.keys(corpo).sort(), ['conteudo', 'nome', 'token']); assert.equal(corpo.token, TOKEN);
    assert.equal(corpo.nome, 'backup-operacao-Linha-Vacutainer-Celular-1-2026-12-11.json', 'nome: backup-<app>-<linha>-<aparelho>-<data>.json');
    assert.equal(P.a, 'linha-plataforma'); assert.deepEqual(P.mt.map(x => x.id).sort(), ['t-ante', 't-hoje', 't-ontem'], 'só turnos fechados dos últimos 3 dias'); assert.deepEqual(P.mm, []);
    assert.ok(P.mt.every(x => x.a === 'meu-turno' && x.f === true)); assert.equal(P.backup.app, 'operacao'); assert.equal(P.backup.de, '2026-12-09'); assert.equal(P.backup.ate, HOJE);
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).filter(t => t.enviadoEm).length), 0, 'o backup não marca nada como enviado à plataforma');
    assert.equal((await p.evaluate(() => JSON.parse(localStorage.getItem('mt.bk')))).ok, HOJE);
    await p.click('#bkOk'); assert.match(await p.locator('#bkst').innerText(), /Enviado hoje às 09:00\./, 'mostra a hora local do envio (relógio do teste: 09:00 em São Paulo)');
    await p.reload(); await p.waitForSelector('#bkEnv'); assert.equal(await popup(p).count(), 0, 'enviado hoje: o popup não volta');
    await p.click('#bkEnv'); await p.waitForFunction(() => /sucesso/.test((document.getElementById('bkm') || {}).innerText || '')); assert.equal(pedidos.length, 2, 'o botão reenvia a qualquer hora (mesmo nome: o receptor sobrescreve)');
    assert.equal(JSON.parse(pedidos[1].corpo).nome, corpo.nome); await p.click('#bkOk');
    ok('Operação: popup do dia → Enviando… → sucesso só com ok:true; POST text/plain com nome e pacote linha-plataforma dos últimos 3 dias (aberto e antigo de fora); sem popup depois, mas o botão reenvia');
    const arquivoOp = corpo.conteudo;

    // B4 · erros: o dia não conta e o popup volta
    for (const [m, esperado] of [['token', /não aceitou o token/], ['rede', /sem conexão com o receptor/], ['html', /resposta inválida/]]) {
      modo = m; await p.evaluate(() => localStorage.removeItem('mt.bk')); await p.reload(); await popup(p).waitFor(); await p.click('#bkSim');
      await p.waitForFunction(() => /Não enviou/.test(document.getElementById('bkm').innerText)); const t = await popup(p).innerText();
      assert.match(t, /Não enviou, tente de novo\./); assert.match(t, esperado); assert.doesNotMatch(t, /sucesso/);
      assert.equal(await p.evaluate(() => localStorage.getItem('mt.bk')), null, 'erro não marca o dia como enviado');
      await p.click('#bkOk'); await p.reload(); await popup(p).waitFor(); assert.match(await popup(p).innerText(), /Enviar backup para a plataforma\?/, 'depois do erro o popup volta na próxima abertura');
    }
    modo = 'ok'; await p.reload(); await popup(p).waitFor(); await p.click('#bkDepois'); assert.equal(await popup(p).count(), 0);
    assert.equal(await p.evaluate(() => localStorage.getItem('mt.bk')), null, 'Depois não marca o dia');
    await p.reload(); await popup(p).waitFor(); await p.click('#bkSim'); await p.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText));
    ok('Operação: token recusado, sem rede e resposta que não é do receptor → "Não enviou, tente de novo."; o dia não conta e o popup volta; Depois adia até a próxima abertura');
    await p.evaluate(() => { localStorage.removeItem('mt.turnos'); localStorage.removeItem('mt.bk'); }); await p.reload(); await p.waitForSelector('#bkEnv'); assert.equal(await popup(p).count(), 0, 'nada para enviar: sem popup');
    await p.click('#bkEnv'); await p.waitForSelector('.toast'); assert.match(await p.locator('.toast').innerText(), /Nada para enviar/);

    // ---------- Manutenção ----------
    const mm = [at('m-hoje'), at('m-ante', { ini: '2026-12-09T08:00', fim: '2026-12-09T08:30', criadoEm: '2026-12-09T08:00:00Z' }), at('m-velho', { ini: '2026-12-08T08:00', fim: '2026-12-08T08:30', criadoEm: '2026-12-08T08:00:00Z' }), at('m-incompleto', { tec: '' })];
    const pm = await ctx.newPage(); pm.on('pageerror', e => erros.push('man: ' + e.message)); pm.on('dialog', d => d.accept());
    await pm.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG_MAN, mm]);
    await pm.goto(base + '/man'); await pm.waitForSelector('#bkEnv');   // o link e o token são do aparelho (linha.backup): já valem na Manutenção
    pedidos.length = 0; await pm.reload(); await popup(pm).waitFor(); assert.match(await popup(pm).innerText(), /2 atendimentos dos últimos 3 dias.*1 item/s);
    await pm.click('#bkSim'); await pm.waitForFunction(() => /sucesso/.test(document.getElementById('bkm').innerText)); const cm = JSON.parse(pedidos[0].corpo), Pm = JSON.parse(cm.conteudo);
    assert.equal(cm.nome, 'backup-manutencao-Linha-Ficticia-3-Celular-1-2026-12-11.json'); assert.deepEqual(Pm.mm.map(x => x.id).sort(), ['m-ante', 'm-hoje'], 'só atendimentos completos dos últimos 3 dias');
    assert.deepEqual(Pm.mt, []); assert.ok(Pm.mm.every(x => x.a === 'manutencao')); assert.equal(await pm.evaluate(() => JSON.parse(localStorage.getItem('mm.atend')).filter(a => a.enviado).length), 0, 'não marca como enviado');
    assert.equal((await pm.evaluate(() => JSON.parse(localStorage.getItem('mm.bk')))).ok, HOJE); await pm.click('#bkOk'); await pm.reload(); await pm.waitForSelector('#bkEnv'); assert.equal(await popup(pm).count(), 0);
    ok('Manutenção: mesmo fluxo; arquivo backup-manutencao-…, só atendimentos completos dos últimos 3 dias, sem marcar como enviado');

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
    ok('plataforma: Importações › 07 lê o arquivo do backup, não duplica ao receber de novo (3 dias de sobreposição) e não repõe como pendente o item gravado quando só cr/cadRev mudou');

    // ---------- código ----------
    for (const [n, t] of [['Operação', OP], ['Manutenção', MAN], ['Plataforma', PLAT]]) { const s = t.toString('utf8'); assert.ok(!s.includes(TOKEN) && !s.includes('TESTE-FICTICIO') && !/AKfycb/.test(s), n + ': link e token não estão no código'); }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    ok('sem erro de JavaScript, sem pedido à internet além do receptor simulado, link e token fora do código');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
