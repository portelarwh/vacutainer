// gestao-abertas — Linha 2.32.0 (pedido do responsável, 17/12/2026): o ADM vê quantas ordens estão em aberto na equipe (em andamento ou pendentes),
// e quais estão atrasadas: de um dia para o outro ou há mais de 12 h. Receptor v5 simulado (testes/receptor-sim.cjs). Dados fictícios.
//  A1. cartão "Atendimentos abertos" com o total e quantos atrasados (vermelho);  A2. a lista agrupa por técnico, mostra a idade e abre a ficha;
//  A3. fechada sai da conta na atualização seguinte;  A4. sem nada aberto o cartão diz 0 e não fica vermelho;  A5. turno aberto de ontem também entra.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const { receptor } = require('../receptor-sim.cjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-EQUIPE/exec', GRAVA = 'grava-ficticio', LE = 'le-ficticio';
const HOJE = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const ONTEM = new Date(Date.parse(HOJE + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
const ok = m => console.log('ok ' + m);
const atend = (id, d, ed, extra) => ({ a: 'manutencao', v: 1, id, editadoEm: ed, eq: 'EQ1', eqn: 'Seladora', mf: 'M1', mfn: 'Desgaste', ini: d + 'T06:10', fim: d + 'T06:55', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva', ...(extra || {}) });
const item = (x, dia, completo) => ({ token: GRAVA, nome: 'item-mm-' + x.id + '.json', sub: 'Técnicos/9002 João', tipo: 'application/json',
  conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mm-' + x.id, mt: [], mm: [x], rt: [], alteracoes: [], item: { k: 'mm', id: x.id, dia, editadoEm: x.editadoEm, completo } }),
  item: { k: 'mm', id: x.id, dia, editadoEm: x.editadoEm } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'eq-resumo-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const novo = async (R, corpos, ini, arg, relogio) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      if (relogio) await ctx.clock.install({ time: relogio === true ? new Date() : relogio });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fallback(); externos.push(r.request().url()); return r.abort(); });
      await ctx.route(URL_RX + '*', r => { const q = r.request(); let j; if (q.method() === 'GET') j = R.get(); else { const o = JSON.parse(q.postData()); corpos.push(o); j = R.post(o); }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(j) }); });
      await ctx.addInitScript(ini, arg);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return p;
    };
    const leitor = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.gestao.cfg', JSON.stringify({ url: u.url, leitura: u.le })); localStorage.setItem('mm.tecId', JSON.stringify('9003')); };
    const admIni = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: ['7001'] })); };
    const U = { url: URL_RX, le: LE, grava: GRAVA };

    const R = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' });
    /* o relógio é fixo (15 h em São Paulo, hoje): "2 h atrás" tem de cair no mesmo dia e "13 h atrás" passar de 12 h em qualquer hora em que a CI rode. Com o relógio real, de 0 h às 2 h
       em São Paulo as 2 h atrás viram "de um dia para o outro" e o teste contava 4 atrasados em vez de 3. O app e as fichas plantadas usam este mesmo instante. */
    const agora = new Date(HOJE + 'T15:00:00-03:00'), loc = d => d.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replace(' ', 'T').slice(0, 16);
    const horas = h => loc(new Date(agora.getTime() - h * 36e5)), dia = h => horas(h).slice(0, 10);
    const hojeSP = loc(agora).slice(0, 10);
    const mm = (id, h, extra) => atend(id, dia(h), agora.toISOString(), { ini: horas(h), fim: undefined, ...extra });
    const envia = (x, completo) => { const d = x.ini.slice(0, 10); return R.post(item(x, d, completo)); };
    // abertas: ontem à noite (atrasada, de um dia para o outro), 13 h atrás (atrasada), 2 h atrás (em dia), pendente de 3 dias, e uma fechada
    const abertaOntem = mm('ab1', 26, { tec: 'João', tecId: '9002', eqn: 'Seladora Norte' }), aberta13 = mm('ab2', 13, { tec: 'João', tecId: '9002', eqn: 'Envasadora Sul' });
    const aberta2 = mm('ab3', 2, { tec: 'Maria', tecId: '9004', eqn: 'Esteira Leste' }), pend3 = mm('ab4', 72, { tec: 'Maria', tecId: '9004', eqn: 'Seladora Norte', sit: 'pendente', fim: undefined });
    const fechada = atend('fe1', hojeSP, agora.toISOString(), { eqn: 'Tullip A', ini: horas(1), fim: horas(0.5) });
    for (const x of [abertaOntem, aberta13, aberta2]) assert.equal(envia(x, false).ok, true);
    assert.equal(envia(pend3, true).ok, true); assert.equal(envia(fechada, true).ok, true);
    const cB = [];
    const adm = await novo(R, cB, admIni, U, agora);
    await adm.click('[data-m="ges"]'); await adm.click('#gesAtu'); await adm.locator('[data-card="abertas"]').waitFor({ timeout: 10000 });
    const c = (await adm.locator('[data-card="abertas"]').innerText()).replace(/\s+/g, ' ');
    assert.match(c, /\b4\b/); assert.match(c, /3 atrasados/);
    assert.match(await adm.locator('[data-card="abertas"]').getAttribute('class'), /ruim/);
    ok('A1 cartão Atendimentos abertos: 4 abertos, 3 atrasados (ontem, 13 h e pendente de 3 dias), em vermelho');

    await adm.click('[data-card="abertas"]'); await adm.locator('#gesDet').waitFor();
    const lista = (await adm.locator('#gesDet').innerText()).replace(/\s+/g, ' ');
    assert.match(lista, /João · 2/i); assert.match(lista, /Maria · 2/i); assert.match(lista, /Seladora Norte/); assert.match(lista, /há 3 dias|há 72 h|3 dias/);
    assert.match(lista, /atrasad/i); assert.doesNotMatch(lista, /Tullip A/);
    await adm.click('[data-ficha="mm:ab1"]'); await adm.locator('#gesFicha').waitFor(); assert.match(await adm.locator('#gesFicha').innerText(), /Seladora Norte/);
    ok('A2 a lista agrupa por técnico, mostra a idade e abre a ficha; a fechada não entra'); await adm.click('#gesFichaFecha'); await adm.click('#gesDetFecha');

    // A3 · o técnico fecha a ordem de ontem → sai da conta na atualização seguinte
    assert.equal(envia({ ...abertaOntem, editadoEm: new Date(agora.getTime() + 60000).toISOString(), fim: horas(25), sit: 'concluida' }, true).ok, true);
    await adm.click('#gesAtu'); await adm.waitForFunction(() => /\b3\b/.test(document.querySelector('[data-card="abertas"]').innerText) && /2 atrasados/.test(document.querySelector('[data-card="abertas"]').innerText), null, { timeout: 10000 });
    ok('A3 ordem fechada sai da conta na atualização seguinte (3 abertos, 2 atrasados)');

    // A4 · nada aberto
    for (const x of [aberta13, aberta2, pend3]) assert.equal(envia({ ...x, editadoEm: new Date(agora.getTime() + 120000).toISOString(), fim: horas(1), sit: 'concluida' }, true).ok, true);
    await adm.click('#gesAtu'); await adm.waitForFunction(() => /\b0\b/.test(document.querySelector('[data-card="abertas"]').innerText), null, { timeout: 10000 });
    assert.doesNotMatch(await adm.locator('[data-card="abertas"]').getAttribute('class'), /ruim/); ok('A4 sem nada aberto: 0 e sem vermelho');

    // A5 · turno de Operação aberto desde ontem também conta
    const turno = (f, ed) => ({ a: 'meu-turno', v: 1, id: 'tn1', editadoEm: ed, d: dia(30), t: 'T3', c: 'C1', op: 'Ana', opId: '9001', s: [['22:00', '23:00', 40]], p: [], f });
    const itemMt = (x, completo) => ({ token: GRAVA, nome: 'item-mt-' + x.id + '.json', sub: 'Operação/9001 Ana', tipo: 'application/json',
      conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-mt-' + x.id, mt: [x], mm: [], rt: [], alteracoes: [], item: { k: 'mt', id: x.id, dia: x.d, editadoEm: x.editadoEm, completo } }), item: { k: 'mt', id: x.id, dia: x.d, editadoEm: x.editadoEm } });
    assert.equal(R.post(itemMt(turno(false, new Date(agora.getTime() + 180000).toISOString()), false)).ok, true);
    await adm.click('#gesAtu'); await adm.waitForFunction(() => /1 atrasado/.test(document.querySelector('[data-card="abertas"]').innerText), null, { timeout: 10000 });
    await adm.click('[data-card="abertas"]'); assert.match(await adm.locator('#gesDet').innerText(), /Operação/); assert.match(await adm.locator('#gesDet').innerText(), /ATRASADO/); await adm.click('#gesDetFecha');
    ok('A5 turno de Operação aberto desde ontem entra como atrasado');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
