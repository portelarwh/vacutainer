// Manutenção 2.3.0 (plataforma 3.2.53, pedido do responsável, 09/12/2026): relatório como imagem PNG. Serve o próprio CELULAR/manutencao.html.
// Demonstração, dados fictícios. O que prova:
//  P1. "WhatsApp · imagens + texto": um toque gera uma imagem PNG por atendimento e compartilha todas de uma vez, com o texto de legenda; o texto é copiado;
//  P2. as imagens são PNG de verdade (assinatura, largura 1080, não ficam em branco); com foto a imagem fica mais alta;
//  P3. "Salvar PNG" baixa uma imagem por atendimento; se o celular pede novo toque, o aviso traz o botão Compartilhar;
//  P4. o PDF continua igual (um arquivo, resumo + uma página por atendimento);
//  P5. nenhum erro de JavaScript e nenhum pedido à internet.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = fs.readFileSync(path.resolve(__dirname, '../../CELULAR/manutencao.html'));
const ok = m => console.log('ok ' + m);
const JSPDF = require('../../scripts/html.cjs').load().text('biblioteca/jspdf');
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Sensor' }], pessoas: [], rev: 1 };
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: '', mfTxt: '', parou: false, ini: '2026-12-08T06:10', fim: '2026-12-08T06:55', sint: 'Sensor de nível sujo', causa: 'Resíduo', acao: 'Limpeza completa do sensor e do suporte', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'equip', criadoEm: '2026-12-08T06:10:00Z', enviado: false, ...o });
const ATS = [at('a1', { mf: 'M1', parou: true, cond: 'linha', tipo: 'emergencia', osId: '4501234', osm: true, osmNum: '778899' }), at('a2', { eq: 'EQ2', ini: '2026-12-08T09:00', fim: '2026-12-08T09:20', sint: 'Guia desalinhada', acao: 'Ajuste', pecas: 'Parafuso\nArruela' })];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', acceptDownloads: true }); await ctx.addInitScript(() => { try { if (!localStorage.getItem('linha.backup')) localStorage.setItem('linha.backup', '{"url":"","token":"","ap":""}'); } catch (e) {} }); /* backup do Drive (2.5.0) vem ligado de fábrica; este teste não trata dele */
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
    await ctx.addInitScript('window.VAC_LINHA_JSPDF=()=>{if(!window.jspdf)(0,eval)(' + JSON.stringify(JSPDF) + ');return window.jspdf&&window.jspdf.jsPDF}');
    await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); } }, [CFG, ATS]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push('celular: ' + e.message)); p.on('dialog', d => d.accept());
    await p.goto(base + '/'); await p.check('[data-sel="a1"]'); await p.check('[data-sel="a2"]'); await p.click('#bRes'); await p.waitForSelector('#rtxt');
    await p.evaluate(() => { window.__cp = []; window.__sh = []; navigator.canShare = () => true; navigator.share = async d => { window.__sh.push({ fs: d.files.map(f => ({ n: f.name, t: f.type, s: f.size })), text: d.text }); window.__files = d.files; };
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__cp.push(t); } }, configurable: true }); });
    // P1 + P2
    assert.ok(await p.locator('#rWaImg').count() && await p.locator('#rPng').count(), 'botões "imagens + texto" e "Salvar PNG" na tela Enviar');
    const txt = await p.inputValue('#rtxt');
    await p.click('#rWaImg'); await p.waitForFunction(() => window.__sh.length === 1);
    const s = await p.evaluate(() => ({ sh: window.__sh[0], cp: window.__cp }));
    assert.equal(s.sh.fs.length, 2, 'uma imagem por atendimento, todas no mesmo compartilhar'); assert.ok(s.sh.fs.every(f => f.t === 'image/png' && /\.png$/.test(f.n) && f.s > 5000), 'PNG com conteúdo: ' + JSON.stringify(s.sh.fs));
    assert.equal(s.sh.text.trim(), txt.trim(), 'o texto vai de legenda'); assert.deepEqual(s.cp, [txt.trim()], 'e fica copiado, como reserva');
    assert.match(s.sh.fs[0].n, /2026-12-08_SELADORA-2_OS-4501234\.png/, 'nome do arquivo como o do PDF, em .png');
    const img = await p.evaluate(async () => { const out = []; for (const f of window.__files) { const u = new Uint8Array(await f.arrayBuffer()), bm = await createImageBitmap(f), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d'); x.drawImage(bm, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let escuro = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 200) escuro++; out.push({ sig: [...u.slice(0, 4)], w: bm.width, h: bm.height, escuro }); } return out; });
    for (const i of img) { assert.deepEqual(i.sig, [137, 80, 78, 71], 'assinatura PNG'); assert.equal(i.w, 1080); assert.ok(i.h > 700 && i.escuro > 2000, 'desenhada, não em branco: ' + JSON.stringify(i)); }
    const comFoto = await p.evaluate(async () => { const cv = document.createElement('canvas'); cv.width = 400; cv.height = 300; const x = cv.getContext('2d'); x.fillStyle = '#c33'; x.fillRect(0, 0, 400, 300);
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg')), ler = FotoDB.ler; FotoDB.ler = async () => blob;
      const a = { ...AT[0], fotos: [1, 2, 3, 4].map(n => ({ id: 'f' + n, etq: 'Antes ' + n, leg: 'sensor', w: 4, h: 3 })) }, b = await pngRelatorio(a), sem = await pngRelatorio({ ...AT[0], fotos: [] }); FotoDB.ler = ler;
      const h = async f => (await createImageBitmap(f)).height; return { com: await h(b), sem: await h(sem) }; });
    assert.ok(comFoto.com > comFoto.sem + 500, 'com 4 fotos a imagem fica mais alta (duas linhas de fotos): ' + JSON.stringify(comFoto));
    ok('imagens + texto: 2 PNGs (1080 px, desenhados) num compartilhar só, texto de legenda e copiado; com fotos a imagem cresce');
    // P3
    const baixados = []; p.on('download', d => baixados.push(d.suggestedFilename())); await p.click('#rPng'); await p.waitForEvent('download', { predicate: () => baixados.length >= 2, timeout: 10000 }); const nomes = baixados.slice().sort();
    assert.deepEqual(nomes.map(n => n.replace(/\.png$/, '')), ['2026-12-08_ENCAIXADORA_CHAMADO-' + ATS[1].id.replace(/[^a-z0-9]/gi, '').slice(-6).toUpperCase(), '2026-12-08_SELADORA-2_OS-4501234'].sort(), 'Salvar PNG baixa uma imagem por atendimento: ' + nomes.join(' | '));
    await p.evaluate(() => { navigator.share = async () => { const e = new Error('precisa de gesto'); e.name = 'NotAllowedError'; throw e; }; }); await p.click('#rWaImg');
    await p.waitForSelector('.toast .tact:text-is("Compartilhar")', { timeout: 8000 });
    ok('Salvar PNG baixa uma imagem por atendimento; se o celular pede novo toque, o aviso oferece Compartilhar');
    // P4
    const pdf = await p.evaluate(async () => { const f = await arquivoPdfLista(AT.slice()), u = new Uint8Array(await f.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return { n: f.name, pg: (s.match(/\/Type\s*\/Page(?![s\w])/g) || []).length }; });
    assert.equal(pdf.pg, 3, 'PDF igual: resumo + 2 atendimentos'); assert.match(pdf.n, /\.pdf$/);
    ok('PDF continua igual: ' + pdf.pg + ' páginas');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
    ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
