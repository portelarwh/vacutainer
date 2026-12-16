// Linha 2.29.0 · plataforma 3.2.92 · MARCAS-01: o lançador do Linha entrega a paleta e o desenho das marcas (bloco comum/marcas) ao módulo
// Manutenção por window.VAC_MARCAS. Prova: o modelo do repositório tem o marcador; a página publicada e o Linha.html avulso saem com o bloco
// dentro (sem o marcador vazio) e abrem sem pedido externo; a Administração (Gerar Linha.html) usa a mesma fonte. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const H = require('../../scripts/html.cjs'), app = H.current(), ok = m => console.log('ok ' + m);
(async () => {
  // 1) o modelo do repositório e a Administração
  const modelo = app.text('celular/linha');
  assert.ok(modelo.includes('/*MARCAS*/null/*MARCAS*/'), 'o modelo do Linha tem o marcador /*MARCAS*/');
  assert.ok(/VAC_MARCAS_TXT/.test(modelo) && /\(0,eval\)\(VAC_MARCAS_TXT\)/.test(modelo), 'o lançador avalia o bloco no início');
  assert.ok(app.text('modulo/core/runtime').includes("comum: nome => { try { return parent.vacFonte.texto('comum/' + nome); }"), 'vacCodigo.comum devolve o bloco comum/<nome>');
  assert.ok(/vacCodigo\.comum\('marcas'\)/.test(app.text('motor/portal')), 'a Administração (Gerar Linha.html) preenche o marcador com comum/marcas');
  ok('modelo com o marcador; vacCodigo.comum e a Administração usam o bloco');

  // 2) página publicada e Linha.html avulso saem com o bloco dentro
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-linha-marcas-')), avulso = path.join(dir, 'avulso', 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', avulso], { stdio: 'pipe' });
  for (const f of [path.join(dir, 'index.html'), avulso]) {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!t.includes('/*MARCAS*/null/*MARCAS*/'), path.basename(f) + ' sem o marcador vazio');
    assert.ok(t.includes('/*MARCAS*/') && t.includes('const vacMarcas'), path.basename(f) + ' leva o bloco comum/marcas');
  }
  ok('página publicada e Linha.html avulso levam o bloco');

  // 3) no celular: window.VAC_MARCAS existe antes do módulo e a paleta é a única
  const srv = http.createServer((q, r) => { const u = q.url.split('?')[0], f = u === '/avulso' ? avulso : path.join(dir, 'index.html'); r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    for (const rota of ['/', '/avulso']) {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR', serviceWorkers: 'block' });
      await ctx.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); } catch (e) {} });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); await p.goto(base + rota); await p.locator('#semcad').waitFor();
      const r = await p.evaluate(() => ({ t: typeof window.VAC_MARCAS, pal: window.VAC_MARCAS.PALETA.map(x => x.cor), svg: typeof window.VAC_MARCAS.svg, compor: typeof window.VAC_MARCAS.compor }));
      assert.deepEqual(r, { t: 'object', pal: ['#c93c3c', '#d9822b', '#2f6fd6', '#2f9e6e', '#111111', '#ffffff'], svg: 'function', compor: 'function' }, rota + ' ' + JSON.stringify(r));
      await ctx.close();
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo: ' + externos.join(' | '));
    ok('o celular tem window.VAC_MARCAS (6 cores, svg, compor), na página publicada e no avulso, sem erro nem pedido externo');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
