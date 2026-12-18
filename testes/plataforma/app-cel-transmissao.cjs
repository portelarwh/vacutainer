// Linha no celular 0.8 (plataforma 3.2.33, pedido do responsável em 07/12/2026): Transmissão entre colegas, sem internet. Prova, na página
// publicada (scripts/celular-site.mjs): "Transmitir dados" leva só os turnos FECHADOS e os atendimentos do período (último dia = hoje e ontem;
// última semana = 7 dias), em QR (partes) e em arquivo .json; "Receber dados" lê as partes do QR (fotos, em ordem trocada) e junta pelo ID,
// sem duplicar (receber de novo não muda nada; turno fechado de novo depois substitui o antigo); o cadastro recebido da plataforma é exportado
// em .json e abre no celular de outro colega por Atualizar cadastro. Três celulares (contextos separados). Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-linha-tx-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u.slice(1));
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [], hoje = new Date('2026-12-07T15:00:00');
    const iso = n => { const d = new Date(hoje); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
    const celular = async (nome, semente) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive (2.5.0) vem ligado de fábrica; este teste não trata dele */
      await ctx.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); } catch (e) {} });   // sem o popup de instalação (Linha 0.10), que cobre a tela
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      await ctx.addInitScript(s => { try { delete Navigator.prototype.canShare; } catch (e) {} if (s && !localStorage.getItem('tx.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('tx.semente', '1'); } }, semente || null);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(nome + ': ' + e.message)); p.on('dialog', d => d.accept());
      await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
      await p.clock.setFixedTime(hoje); await p.goto(base); return p;
    };
    const turno = (id, data, fechado, fechadoEm, op) => ({ id, data, turno: 'T1', operador: op, operadorId: '9001', cat: 'C1', lote: 'L' + id, op: '', fechado, fechadoEm, slots: [{ de: '06:00', ate: '07:00', real: 40, par: [] }], scrapMaq: {}, gel: { itens: {} }, obs: 'turno fictício ' + id + ' ' + Array.from({ length: 60 }, (_, i) => (i * 7919 + id.length * 104729).toString(36)).join(' ') });
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: 'Turno 1', i: '06:00', f: '14:00' }], cats: [{ c: 'C1', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Máquina fictícia'], motivos: ['Setup'], scrapGel: [], fonte: { cadRev: 5 }, rev: 1 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'MF1', n: 'Máquina fictícia' }], modos: [], pessoas: [], fonte: { cadRev: 5 }, rev: 1 };
    const A = await celular('A', {
      'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mt.operador': 'Ana Fictícia', 'mt.operadorId': '9001',
      'mt.turnos': [turno('hoje1', iso(0), true, iso(0) + 'T14:05:00.000Z', 'Ana Fictícia'), turno('aberto', iso(0), false, null, 'Ana Fictícia'),
        turno('sem5', iso(-5), true, iso(-5) + 'T14:10:00.000Z', 'Ana Fictícia'), turno('velho', iso(-10), true, iso(-10) + 'T14:00:00.000Z', 'Ana Fictícia')],
      'mm.atend': [{ id: 'at1', tec: 'Ana Fictícia', tecId: '9001', eq: 'MF1', mf: '', mfTxt: '', parou: true, ini: iso(0) + 'T08:00', fim: iso(0) + 'T08:30', sint: 's', causa: 'c', acao: 'a', pecas: '', sit: 'concluida', obs: '', criadoEm: iso(0) + 'T11:00:00.000Z', enviado: false },
        { id: 'at9', tec: 'Ana Fictícia', ini: iso(-12) + 'T08:00', fim: '', sit: 'pendente', criadoEm: iso(-12) + 'T11:00:00.000Z' }]
    });
    await A.click('#dados'); await A.click('#tx'); await A.click('#txEnv');
    await A.waitForFunction(() => /preparando|Parte/.test(document.getElementById('qrk').textContent));
    assert.match(await A.locator('#txres').innerText(), /^1 turno\(s\) fechado\(s\) e 1 atendimento\(s\)/, 'último dia: só o turno fechado de hoje e o atendimento de hoje');
    await A.click('[data-p="semana"]');
    await A.waitForFunction(() => /^Parte/.test(document.getElementById('qrk').textContent));
        assert.match(await A.locator('#txres').innerText(), /^2 turno\(s\) fechado\(s\) e 1 atendimento\(s\)/, 'semana: sem o turno aberto e sem os registros de mais de 7 dias');
    console.log('ok transmitir: último dia e última semana levam só turnos fechados e atendimentos do período');
    // as partes do QR, uma por uma (pausado), viram "fotos" para o celular B
    if (await A.locator('#qrp').isEnabled()) await A.click('#qrp'); const n = +((await A.locator('#qrk').innerText()).match(/de (\d+)/) || [0, 1])[1], svgs = [];
    for (let i = 0; i < n; i++) { svgs.push(await A.locator('#qr').innerHTML()); if (n > 1) await A.click('#qrn'); }
    assert.ok(n >= 2, 'a semana do teste vai em mais de uma parte');
    const fotos = await A.evaluate(async svgs => { const out = []; for (const s of svgs) { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await img.decode();
        const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 1400; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1400, 1400); g.drawImage(img, 100, 100, 1200, 1200);
        out.push(Array.from(new Uint8Array(await new Promise(r => cv.toBlob(r, 'image/png')).then(b => b.arrayBuffer())))); } return out; }, svgs);
    const [dl] = await Promise.all([A.waitForEvent('download'), A.click('#txArq')]); const arqDados = fs.readFileSync(await dl.path(), 'utf8');
    assert.match(dl.suggestedFilename(), /^dados-linha-\d{4}-\d\d-\d\d-a-\d{4}-\d\d-\d\d\.json$/);
    const pd = JSON.parse(arqDados); assert.equal(pd.a, 'linha-dados'); assert.deepEqual(pd.mt.map(t => t.id).sort(), ['hoje1', 'sem5']); assert.equal(pd.origem.n, 'Ana Fictícia');
    console.log(`ok QR em ${n} parte(s) e o mesmo conteúdo em arquivo .json`);

    // celular B: já tinha o turno sem5 com fechamento mais antigo (vai ser substituído) e um turno próprio
    const B = await celular('B', { 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'mt.turnos': [{ ...turno('sem5', iso(-5), true, iso(-5) + 'T13:00:00.000Z', 'Ana Fictícia'), obs: 'versão antiga' }, turno('meuB', iso(-1), true, iso(-1) + 'T14:00:00.000Z', 'Bia Fictícia')] });
    await B.click('#dados'); await B.click('#tx'); await B.click('#txRec'); await B.locator('h1', { hasText: 'Receber dados' }).waitFor();
    const lista = fotos.map((b, i) => ({ name: 'qr' + i + '.png', mimeType: 'image/png', buffer: Buffer.from(b) })).reverse();
    await B.setInputFiles('#fotoArq', lista);
    await B.locator('h1', { hasText: 'Dados recebidos' }).waitFor({ timeout: 20000 });
    assert.match(await B.locator('#txok').innerText(), /Turnos: 1 novo\(s\), 1 atualizado\(s\), 0 já.*\n?.*Atendimentos: 1 novo\(s\), 0 atualizado\(s\), 0 já/s);
    assert.match(await B.locator('header .sub').innerText(), /De Ana Fictícia/);
    let est = await B.evaluate(() => ({ t: JSON.parse(localStorage.getItem('mt.turnos')), a: JSON.parse(localStorage.getItem('mm.atend')) }));
    assert.deepEqual(est.t.map(t => t.id).sort(), ['hoje1', 'meuB', 'sem5'], 'sem duplicar; o turno próprio de B continua');
    assert.match(est.t.find(t => t.id === 'sem5').obs, /^turno fictício sem5 /, 'o turno fechado de novo depois substitui o antigo');
    assert.equal(est.t.find(t => t.id === 'hoje1').recebido.de, 'Ana Fictícia'); assert.equal(est.a.length, 1);
    console.log('ok receber pelas fotos do QR (ordem trocada): junta pelo ID, substitui o turno fechado de novo e mantém o turno próprio');
    // receber de novo (pelo arquivo): nada muda
    await B.click('#volta'); await B.click('#dados'); await B.click('#tx'); await B.click('#txRec');
    await B.setInputFiles('#arq', { name: 'dados.json', mimeType: 'application/json', buffer: Buffer.from(arqDados) });
    await B.locator('h1', { hasText: 'Dados recebidos' }).waitFor({ timeout: 10000 });
    assert.match(await B.locator('#txok').innerText(), /Turnos: 0 novo\(s\), 0 atualizado\(s\), 2 já.*Atendimentos: 0 novo\(s\), 0 atualizado\(s\), 1 já/s);
    est = await B.evaluate(() => JSON.parse(localStorage.getItem('mt.turnos')).length); assert.equal(est, 3);
    await B.click('#volta'); await B.click('#dados'); await B.click('#tx'); await B.click('#txRec');
    const corrigido = { ...pd, mt: [], mm: [{ ...pd.mm[0], acao: 'Correção posterior', atualizadoEm: '2026-12-08T16:00:00.000Z' }] };
    await B.setInputFiles('#arq', { name: 'corrigido.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(corrigido)) });
    await B.locator('h1', { hasText: 'Dados recebidos' }).waitFor();
    assert.match(await B.locator('#txok').innerText(), /Atendimentos: 0 novo\(s\), 1 atualizado/);
    assert.equal(await B.evaluate(() => JSON.parse(localStorage.getItem('mm.atend'))[0].acao), 'Correção posterior');
    assert.equal(await B.evaluate(p => VAC_LINHA_QR.aplicar(p).aa, pd), 0, 'pacote antigo não desfaz a revisão');
    // B abre a Operação: o turno recebido aparece no histórico
    await B.click('#volta'); await B.click('[data-m="op"]'); await B.locator('#lancar').waitFor();
    console.log('ok receber de novo não duplica; a Operação abre com os turnos recebidos');

    // cadastro: A exporta o .json e o celular C (sem nada) recebe por Atualizar cadastro
    await A.click('#volta'); await A.click('#txEnv'); await A.click('[data-o="cad"]');
    await A.waitForFunction(() => /^Parte/.test(document.getElementById('qrk').textContent));
    assert.match(await A.locator('#txres').innerText(), /Cadastro da linha \(rev 5\) · Operação e Manutenção/);
    const [dc] = await Promise.all([A.waitForEvent('download'), A.click('#txArq')]); assert.equal(dc.suggestedFilename(), 'cadastro-linha.json');
    const C = await celular('C', null); await C.locator('#semcad').waitFor();
    await C.click('#dados'); await C.click('#atu'); await C.setInputFiles('#arq', { name: 'cadastro-linha.json', mimeType: 'application/json', buffer: fs.readFileSync(await dc.path()) });
    await C.locator('h1', { hasText: 'Cadastro atualizado' }).waitFor({ timeout: 10000 });
    assert.match(await C.locator('header .sub').innerText(), /Operação e Manutenção · cadastro de 06\/12\/2026 \(rev 5\)/);
    await C.click('#volta'); assert.equal(await C.locator('#semcad').count(), 0, 'com o cadastro, os módulos ligam');
    // C sem dados: transmitir avisa que não há nada
    await C.click('#dados'); await C.click('#tx'); await C.click('#txEnv'); assert.match(await C.locator('#txres').innerText(), /Nada para transmitir/);
    console.log('ok cadastro exportado em .json abre no celular de outro colega; celular vazio avisa que não há o que transmitir');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
