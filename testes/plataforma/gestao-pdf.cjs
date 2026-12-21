// gestao-pdf — Linha 2.31.0 (pedido do responsável, 17/12/2026): na ficha da Equipe o gestor abre o PDF do atendimento (e da rotina) que o
// celular do técnico já manda para Técnicos/<ID> <nome> no Drive. Só o token de leitura (receptor v5, testes/receptor-sim.cjs).
//  F1. atendimento com OS: acha pelo AT-<id em hexa> do nome, baixa e entrega o PDF (compartilhar e abrir/baixar);  F2. chamado sem OS: acha por data + CHAMADO-<id curto>;
//  F3. rotina: DATA_ROTINA.pdf;  F4. PDF que ainda não chegou ao Drive: aviso claro, sem erro;  F5. receptor antigo (v4): aviso para atualizar o receptor.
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
      if (relogio) await ctx.clock.install({ time: new Date() });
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
    const PDF = Buffer.from('%PDF-1.4 fictício\n%%EOF');
    const hex = id => Array.from(id, c => c.codePointAt(0).toString(16).padStart(2, '0')).join('').toUpperCase();
    const pdf = nome => R.post({ token: GRAVA, nome, conteudo: PDF.toString('base64'), b64: true, tipo: 'application/pdf', sub: 'Técnicos/9002 João' });
    const rot = (id, d) => ({ a: 'rotina', v: 1, id, editadoEm: d + 'T15:00:00Z', d, tec: 'João', tecId: '9002', l: [{ eq: 'EQ1', eqn: 'Seladora', tipo: 'preventiva', min: 60 }], tot: 60, fechada: true });
    const itemRt = (x, dia) => ({ token: GRAVA, nome: 'item-rt-' + x.id + '.json', sub: 'Técnicos/9002 João', tipo: 'application/json',
      conteudo: JSON.stringify({ a: 'linha-plataforma', v: 1, id: 'item-rt-' + x.id, mt: [], mm: [], rt: [x], alteracoes: [], item: { k: 'rt', id: x.id, dia, editadoEm: x.editadoEm, completo: true } }), item: { k: 'rt', id: x.id, dia, editadoEm: x.editadoEm } });
    assert.equal(R.post(item(atend('os1', HOJE, HOJE + 'T09:00:00Z', { osId: '4501', eqn: 'Seladora Norte' }), HOJE, true)).ok, true);
    assert.equal(R.post(item(atend('ch1', HOJE, HOJE + 'T09:10:00Z', { eqn: 'Envasadora Sul' }), HOJE, true)).ok, true);
    assert.equal(R.post(item(atend('sem1', HOJE, HOJE + 'T09:20:00Z', { eqn: 'Esteira Leste' }), HOJE, true)).ok, true);
    assert.equal(R.post(itemRt({ ...rot('r1', HOJE), l: [{ eq: '', eqn: 'Limpeza e organização', tipo: 'outros', cat: 'limpeza', ini: '07:00', txt: 'bancada', min: 60 }] }, HOJE)).ok, true);
    assert.equal(R.post(item(atend('rp1', HOJE, HOJE + 'T09:30:00Z', { eqn: 'Esteira Norte', porte: 'rapido' }), HOJE, true)).ok, true);
    assert.equal(pdf(HOJE + '_SELADORA-NORTE_AT-' + hex('os1') + '_OS-4501.pdf').ok, true);
    assert.equal(pdf(HOJE + '_ENVASADORA-SUL_CHAMADO-CH1.pdf').ok, true);
    assert.equal(pdf(HOJE + '_ROTINA.pdf').ok, true);
    const cB = [];
    const compart = () => { window.__share = []; navigator.canShare = () => true; navigator.share = async d => { const f = d.files[0]; window.__share.push({ nome: f.name, tipo: f.type, bytes: Array.from(new Uint8Array(await f.arrayBuffer())).slice(0, 8) }); }; };
    const B = await novo(R, cB, leitor, U);
    await B.click('[data-m="ges"]'); await B.click('#gesAtu'); await B.click('#gesTabEquipe');
    await B.locator('#gesEquipe', { hasText: 'Seladora Norte' }).waitFor({ timeout: 10000 });
    await B.evaluate(compart);

    // F1 · atendimento com OS
    await B.click('[data-ficha="mm:os1"]'); await B.locator('#gesPdf').waitFor();
    cB.length = 0; await B.click('#gesPdf'); await B.locator('#gesPdfShare').waitFor({ timeout: 10000 });
    const acs = cB.filter(o => o.acao);
    assert.deepEqual(acs.map(o => [o.acao, o.sub, o.token]), [['listar', 'Técnicos/9002 João', LE], ['ler', 'Técnicos/9002 João', LE]], 'lista a pasta da pessoa e lê só o arquivo, com o token de leitura');
    assert.match(acs[1].nome, /AT-/);
    await B.click('#gesPdfShare'); await B.waitForFunction(() => window.__share.length === 1);
    const sh = await B.evaluate(() => window.__share);
    assert.equal(sh.length, 1); assert.equal(sh[0].nome, HOJE + '_SELADORA-NORTE_AT-' + hex('os1') + '_OS-4501.pdf'); assert.equal(sh[0].tipo, 'application/pdf'); assert.equal(Buffer.from(sh[0].bytes).toString(), '%PDF-1.4');
    ok('F1 atendimento com OS: acha o PDF pelo ID, baixa com o token de leitura e entrega ao compartilhar (WhatsApp, e-mail…)');
    const [dl] = await Promise.all([B.waitForEvent('download'), B.click('#gesPdfAbrir')]);
    assert.match(dl.suggestedFilename(), /_AT-.*\.pdf$/); ok('F1 o botão Abrir/baixar entrega o mesmo arquivo');
    await B.click('#gesFichaFecha');

    // F2 · chamado sem OS
    await B.click('[data-ficha="mm:ch1"]'); await B.click('#gesPdf'); await B.locator('#gesPdfShare').waitFor({ timeout: 10000 });
    await B.click('#gesPdfShare'); await B.waitForFunction(() => window.__share.length === 2); assert.match((await B.evaluate(() => window.__share)).pop().nome, /ENVASADORA-SUL_CHAMADO-CH1\.pdf$/);
    ok('F2 chamado sem OS: acha por data + código curto do chamado'); await B.click('#gesFichaFecha');

    // F4 · ainda não chegou ao Drive
    await B.click('[data-ficha="mm:sem1"]'); await B.click('#gesPdf'); await B.locator('#gesPdfMsg', { hasText: 'ainda não chegou' }).waitFor({ timeout: 10000 });
    assert.equal(await B.locator('#gesPdfShare').isVisible(), false); assert.equal(await B.locator('#gesPdf').isDisabled(), false, 'pode tentar de novo');
    ok('F4 PDF que ainda não está no Drive: aviso claro e dá para tentar de novo'); await B.click('#gesFichaFecha');

    // F3 · rotina
    await B.click('[data-ficha="rt:r1"]'); await B.click('#gesPdf'); await B.locator('#gesPdfShare').waitFor({ timeout: 10000 });
    await B.click('#gesPdfShare'); await B.waitForFunction(() => window.__share.length === 3); assert.equal((await B.evaluate(() => window.__share)).pop().nome, HOJE + '_ROTINA.pdf'); ok('F3 rotina: abre o PDF da rotina do dia'); await B.click('#gesFichaFecha');

    // F6 · rápido: selo e sem botão de PDF; rotina fora da máquina: horário e categoria na ficha
    await B.click('[data-ficha="mm:rp1"]'); await B.locator('#gesFicha').waitFor(); assert.match(await B.locator('#gesFicha').innerText(), /Porte\s*Rápido/); assert.equal(await B.locator('#gesPdf').count(), 0, 'rápido não tem PDF'); await B.click('#gesFichaFecha');
    await B.click('[data-ficha="rt:r1"]'); await B.locator('#gesFicha').waitFor(); const fr = (await B.locator('#gesFicha').innerText()).replace(/\s+/g, ' '); assert.match(fr, /07:00 · Limpeza e organização · fora da máquina/); assert.match(fr, /bancada/); await B.click('#gesFichaFecha');
    ok('F6 rápido mostra o selo e não tem PDF; a rotina fora da máquina mostra horário, categoria e o que fez');

    // F5 · receptor v4 (não conhece listar em Técnicos para o token de leitura)
    const R4 = receptor({ TOKEN: GRAVA, TOKEN_LEITURA: LE, PASTA_ID: 'x' });
    R4.post(item(atend('os1', HOJE, HOJE + 'T09:00:00Z', { osId: '4501' }), HOJE, true));
    const v4 = { post: o => { if (o.token === LE && /^Técnicos/.test(o.sub || '')) return { ok: false, erro: 'token' }; return R4.post(o); }, get: () => R4.get() };
    const C = await novo(v4, [], leitor, U); await C.click('[data-m="ges"]'); await C.click('#gesAtu'); await C.click('#gesTabEquipe');
    await C.click('[data-ficha="mm:os1"]'); await C.click('#gesPdf'); await C.locator('#gesPdfMsg', { hasText: 'receptor' }).waitFor({ timeout: 10000 });
    assert.match(await C.locator('#gesPdfMsg').innerText(), /versão 5/); ok('F5 receptor sem a v5: o aviso manda atualizar o receptor');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet além do receptor simulado');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
