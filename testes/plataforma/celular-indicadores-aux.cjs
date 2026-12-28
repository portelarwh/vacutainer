// Ajuda de cor-celular e meta-hoje-celular: a página publicada do Linha (scripts/celular-site.mjs) num celular do mesmo navegador do teste. Só dados fictícios.
const { devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
module.exports = async (browser, agora, fn) => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'cel-ind-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(site, u === '/' ? 'index.html' : u.slice(1)); if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', f.endsWith('.html') ? 'text/html; charset=utf-8' : 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const erros = [];
  const cel = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
  try {
    await cel.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} });
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { erros.push('pedido externo ' + r.request().url()); r.abort(); });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept()); await m.clock.setFixedTime(new Date(agora));
    const casa = async () => { await m.goto('http://127.0.0.1:' + srv.address().port + '/'); await m.waitForFunction(() => window.VAC_GESTAO && window.VAC_LINHA_QR); };
    await casa(); return await fn(m, casa, erros);
  } finally { await cel.close(); srv.close(); fs.rmSync(site, { recursive: true, force: true }); }
};
/* sorteio que se repete: a mesma semente dá sempre os mesmos cenários */
module.exports.sorteio = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
