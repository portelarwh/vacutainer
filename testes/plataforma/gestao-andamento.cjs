// gestao-andamento — Linha 2.34.1 (pedido do responsável, 17/12/2026): a ficha da Equipe não pode dizer "concluida" e "Em andamento" ao mesmo tempo.
// O técnico deixa a Situação como "concluída" (padrão do formulário) mas ainda não informou o fim: o item está incompleto no celular (`_andamento`).
//  S1. em andamento: a linha Situação diz "Em andamento" (e que falta completar no celular), nunca "concluida";
//  S2. concluído de verdade: "Concluída" (com acento e maiúscula); S3. pendente continua "Pendente"; (a ficha da Manutenção › Equipe fica coberta em man-equipe, Q4).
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
      if (relogio) await ctx.clock.install({ time: relogio });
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
    /* relógio fixo ao meio-dia de hoje (São Paulo): perto da meia-noite "2 h atrás" caía em ontem e o atendimento sumia da aba Equipe de hoje */
    const agora = new Date(HOJE + 'T12:00:00-03:00'), loc = d => d.toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).replace(' ', 'T').slice(0, 16);
    const horas = h => loc(new Date(agora.getTime() - h * 36e5)), hojeSP = loc(agora).slice(0, 10);
    const mm = (id, h, extra) => atend(id, hojeSP, agora.toISOString(), { ini: horas(h), ...extra });
    const envia = (x, completo) => R.post(item(x, x.ini.slice(0, 10), completo));
    const andando = mm('an1', 2, { eqn: 'SPRAY SILICA', tipo: 'melhoria', mf: '', mfn: '', fim: undefined, dur: undefined, sit: 'concluida' });
    const feita = mm('fe1', 1, { eqn: 'Tullip A', fim: horas(0.5), sit: 'concluida' });
    const pend = mm('pe1', 3, { eqn: 'Seladora Norte', fim: undefined, sit: 'pendente' });
    assert.equal(envia(andando, false).ok, true); assert.equal(envia(feita, true).ok, true); assert.equal(envia(pend, false).ok, true);
    const adm = await novo(R, [], admIni, U, agora);
    await adm.click('[data-m="ges"]'); await adm.click('#gesAtu'); await adm.click('#gesTabEquipe');
    const sit = async id => { await adm.click('[data-ficha="mm:' + id + '"]'); await adm.locator('#gesFicha').waitFor(); const t = (await adm.locator('#gesFicha').innerText()).replace(/\s+/g, ' '); await adm.click('#gesFichaFecha'); return t; };

    const a = await sit('an1');
    assert.match(a, /Situação Em andamento/); assert.match(a, /ainda não completado no celular/i); assert.doesNotMatch(a, /concluida|Concluída/i);
    ok('S1 em andamento: a Situação diz Em andamento (ainda não completado no celular), sem "concluida"');
    const f = await sit('fe1'); assert.match(f, /Situação Concluída/); assert.doesNotMatch(f, /concluida\b/); assert.doesNotMatch(f, /Em andamento/);
    ok('S2 concluído de verdade: Concluída, sem selo de andamento');
    const p = await sit('pe1'); assert.match(p, /Situação (Em andamento|Pendente)/);
    ok('S3 pendente não vira "concluída"');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
