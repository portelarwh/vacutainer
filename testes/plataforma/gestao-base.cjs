// Gestão do Linha (Linha 2.15.0, 14/12/2026): o lançador recebe o pacote linha-gestao (QR ou arquivo) e guarda os dias numa base
// do aparelho (IndexedDB linha-gestao). Cada parte do dia (plataforma, estado, equipe) só é trocada por uma versão mais nova; ficam
// os 90 dias mais recentes. Linha montado por scripts/celular-site.mjs. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const dia = (d, o) => ({ dia: d, oee: 0.7, oeeMeta: 0.75, boa: 800000, metaOp: 900000, scrap: 1000, turnos: [], paradas: null, ...o });
const add = (iso, n) => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const pacote = (ate, n, em, o) => ({ a: 'linha-gestao', v: 1, id: 'g' + n, linha: 'Linha Fictícia', geradoEm: em, ate, dias: Array.from({ length: n }, (_, i) => dia(add(ate, i - n + 1), o)), estado: { acoes: { abertas: 4, atrasadas: 1 }, os: null, plano: null, waste: null } });
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-base-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' }), erros = [];
    await ctx.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); } catch (e) {} });
    const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept());
    await m.goto('http://127.0.0.1:' + srv.address().port + '/Linha.html'); await m.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR);

    // 1. pacote de 7 dias: 7 dias guardados, o retrato só no último
    const r1 = await m.evaluate(async p => ({ ok: await VAC_LINHA_QR.aplicar(p), dias: await VAC_GESTAO.dias(), em: VAC_GESTAO.atualizadoEm(), origem: VAC_GESTAO.origem() }), pacote('2026-12-13', 7, '2026-12-14T08:00:00Z'));
    assert.deepEqual(r1.ok, ['Indicadores: 7 dias recebidos']);
    assert.deepEqual(r1.dias.map(d => d.dia), ['2026-12-13', '2026-12-12', '2026-12-11', '2026-12-10', '2026-12-09', '2026-12-08', '2026-12-07']);
    assert.equal(r1.dias[0].plataforma.boa, 800000); assert.deepEqual(r1.dias[0].estado.acoes, { abertas: 4, atrasadas: 1 }); assert.equal(r1.dias[1].estado, null);
    assert.deepEqual(r1.dias[0].equipe, { mt: [], mm: [], rt: [] }); assert.equal(r1.origem, 'qr'); assert.ok(r1.em);
    console.log('ok 7 dias recebidos e guardados; retrato do momento só no último dia');

    // 2. o mesmo pacote mais velho não troca nada; um mais novo troca
    const r2 = await m.evaluate(async p => { try { await VAC_LINHA_QR.aplicar(p); return 'aceitou'; } catch (e) { return e.message; } }, pacote('2026-12-13', 7, '2026-12-13T08:00:00Z', { boa: 1 }));
    assert.match(r2, /anterior ao que já está no aparelho/);
    assert.equal((await m.evaluate(() => VAC_GESTAO.dias()))[0].plataforma.boa, 800000, 'pacote velho não trocou o dia');
    await m.evaluate(p => VAC_LINHA_QR.aplicar(p), pacote('2026-12-13', 2, '2026-12-14T09:00:00Z', { boa: 810000 }));
    const d2 = await m.evaluate(() => VAC_GESTAO.dias());
    assert.equal(d2[0].plataforma.boa, 810000); assert.equal(d2[2].plataforma.boa, 800000, 'dia fora do pacote novo continua');
    console.log('ok pacote anterior recusado sem trocar nada; o mais novo troca só os dias que traz');

    // 3. a parte equipe não é apagada por um pacote da plataforma; ficam 90 dias
    await m.evaluate(() => VAC_GESTAO._gravar({ dia: '2026-12-13', equipe: { mt: [{ id: 't1' }], mm: [], rt: [] }, equipeEm: '2026-12-14T09:30:00Z' }));
    await m.evaluate(p => VAC_LINHA_QR.aplicar(p), pacote('2026-12-13', 1, '2026-12-14T10:00:00Z'));
    assert.deepEqual((await m.evaluate(() => VAC_GESTAO.dias()))[0].equipe.mt, [{ id: 't1' }], 'equipe continua');
    await m.evaluate(p => VAC_LINHA_QR.aplicar(p), pacote('2026-12-13', 95, '2026-12-14T11:00:00Z'));
    const d3 = await m.evaluate(() => VAC_GESTAO.dias());
    assert.equal(d3.length, 90); assert.equal(d3[0].dia, '2026-12-13'); assert.equal(d3[89].dia, add('2026-12-13', -89));
    console.log('ok equipe preservada; base com no máximo 90 dias (os mais recentes)');

    // 4. pelo arquivo, com a tela de confirmação
    await m.reload(); await m.waitForFunction(() => window.VAC_GESTAO);
    await m.click('#dados'); await m.click('#atu'); await m.setInputFiles('#arq', { name: 'gestao-linha.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(pacote('2026-12-14', 1, '2026-12-15T08:00:00Z'))) });
    await m.locator('h1', { hasText: 'Indicadores recebidos' }).waitFor({ timeout: 10000 });
    assert.equal((await m.evaluate(() => VAC_GESTAO.dias()))[0].dia, '2026-12-14');
    console.log('ok arquivo gestao-linha.json recebido pela tela Atualizar cadastro ou dia');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
