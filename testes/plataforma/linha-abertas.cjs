// linha-abertas — Linha 2.32.0 (pedido do responsável, 17/12/2026): o técnico e o operador veem no próprio celular o que ficou aberto para fechar.
//  T1. lançador: Manutenção mostra "N para fechar" (pendentes + em andamento sem fim) e quantos estão atrasados; Operação avisa turno aberto de ontem;
//  T2. Manutenção: o cartão de pendências inclui o atendimento em andamento (com "Completar") e mostra a idade em horas ou dias;
//  T3. sem nada aberto: nenhum aviso; T4. aviso no ícone do app (setAppBadge) com o total, e limpo quando zera.
// Celular simulado (Pixel 7), relógio fixo 2026-12-14 16:00 (São Paulo), dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [] };
const at = (id, o) => ({ id, tec: 'João', tecId: '9002', eq: 'EQ1', mf: 'M1', mfTxt: '', parou: false, ini: '2026-12-14T08:00', fim: '2026-12-14T08:40', sint: 'Falha', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', obs: '', fotos: [], tipo: 'corretiva', cond: 'linha', criadoEm: '2026-12-14T11:00:00Z', ...o });
const ATS = [
  at('pe1', { sit: 'pendente', ini: '2026-12-12T08:00', fim: '', motivoPend: 'peca', criadoEm: '2026-12-12T11:00:00Z' }),            // pendente há 2 dias
  at('an1', { ini: '2026-12-13T22:00', fim: '', criadoEm: '2026-12-14T01:00:00Z' }),                                                     // em andamento desde ontem à noite (18 h)
  at('an2', { ini: '2026-12-14T14:00', fim: '', criadoEm: '2026-12-14T17:00:00Z' }),                                                     // em andamento há 2 h (em dia)
  at('ok1'),                                                                                                                            // completo: não entra
];
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'lin-abertas-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(site, u === '/' ? 'index.html' : u.slice(1));
    if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const novo = async (atends, turnos) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.clock.install({ time: new Date('2026-12-14T16:00:00-03:00') });
      await ctx.addInitScript(([cfg, a, t]) => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(a)); localStorage.setItem('mt.turnos', JSON.stringify(t));
        window.__badge = []; navigator.setAppBadge = async n => { window.__badge.push(n === undefined ? 'x' : n); }; navigator.clearAppBadge = async () => { window.__badge.push(0); }; }, [CFG, atends, turnos]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForFunction(() => window.VAC_GESTAO); return { ctx, p };
    };
    const turno = (data, fechado) => ({ id: 'tn1', data, turno: 'T3', operador: 'Ana', operadorId: '9001', slots: [{ de: '22:00', ate: '23:00', real: 40, par: [] }, { de: '23:00', ate: '00:00', real: null, par: [] }], fechado, criadoEm: data + 'T20:00:00Z' });

    // T1/T2 · técnico com 3 abertas (1 pendente de 2 dias, 1 em andamento desde ontem, 1 em andamento de hoje) e turno aberto de ontem
    const { p } = await novo(ATS, [turno('2026-12-13', false)]);
    const mod = k => p.locator('[data-m="' + k + '"] span').innerText();
    assert.match(await mod('man'), /3 para fechar/); assert.match(await mod('man'), /2 atrasad/);
    assert.match(await mod('op'), /Turno aberto de ontem/i);
    ok('T1 lançador: Manutenção "3 para fechar · 2 atrasados"; Operação avisa o turno aberto de ontem');
    await p.click('[data-m="man"]'); await p.locator('#pendsTg').waitFor();
    assert.match(await p.locator('#pendsTg').innerText(), /3 pendências para retomar/);
    await p.click('#pendsTg'); await p.locator('#pends').waitFor();
    const t = (await p.locator('#pends').innerText()).replace(/\s+/g, ' ');
    assert.match(t, /em andamento/i); assert.match(t, /há 18 h/); assert.match(t, /há 2 h/); assert.match(t, /há 2 dias/); assert.doesNotMatch(t, /há 8 h/);
    assert.ok(await p.locator('#pends [data-ret="an1"]').count() === 1, 'Completar/Retomar abre o atendimento');
    ok('T2 Manutenção: pendentes e em andamento na mesma lista, com a idade (18 h, 2 h, 2 dias)');
    await p.waitForFunction(() => window.__badge.length > 0);
    assert.equal(await p.evaluate(() => window.__badge.pop()), 4); ok('T4 ícone do app com o número 4 (3 atendimentos + 1 turno aberto)');

    // T3 · nada aberto
    const v = await novo([at('ok1')], [turno('2026-12-14', true)]);
    assert.equal((await v.p.locator('[data-m="man"] span').innerText()).trim().includes('para fechar'), false);
    assert.doesNotMatch(await v.p.locator('[data-m="op"] span').innerText(), /aberto/i);
    await v.p.waitForTimeout(300); assert.ok(!(await v.p.evaluate(() => window.__badge.some(n => n > 0))), 'sem número no ícone');
    ok('T3 sem nada aberto: sem aviso e sem número no ícone');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(site, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
