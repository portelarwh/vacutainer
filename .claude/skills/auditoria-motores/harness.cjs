// Harness de auditoria: abre a Plataforma.html (demo) no Chromium, com relógio fixo,
// e devolve o frame de um módulo para rodar cenários em memória. Não grava nada.
// Uso:  const { abrir } = require('./harness.cjs');
//       const { f, page, erros, fechar } = await abrir('#/paradas', 'Módulo Paradas');
//       const r = await f.evaluate(() => /* chama funções do motor */);
// Títulos de iframe conhecidos: "Módulo Waste", "Módulo Produção", "Módulo Paradas".
// Os demais: descubrir com page.locator('iframe').evaluateAll(a => a.map(x => x.title)).
const fs = require('fs'), http = require('http'), path = require('path'), cp = require('child_process');
const raiz = cp.execSync('git rev-parse --show-toplevel', { cwd: __dirname }).toString().trim();
function pw() {
  for (const c of ['playwright', '/opt/node-tools/node_modules/playwright', path.join(raiz, 'node_modules/playwright')]) {
    try { return require(c); } catch (e) {}
  }
  throw new Error('Playwright não encontrado (npm ci na raiz, ou módulo global).');
}
exports.abrir = async (hash, titulo, opcoes = {}) => {
  const { chromium } = pw();
  const html = fs.readFileSync(path.join(raiz, 'Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const exe = ['/usr/bin/chromium', '/opt/pw-browsers/chromium'].find(p => fs.existsSync(p));
  const browser = await chromium.launch({ executablePath: exe, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  page.on('dialog', d => d.accept('Pessoa de teste'));
  await page.clock.setFixedTime(new Date(opcoes.agora || '2026-11-27T13:00:00Z'));
  await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
  await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
  await page.evaluate(h => { location.hash = h; }, hash);
  const f = await (await page.locator('iframe[title="' + titulo + '"]').elementHandle()).contentFrame();
  return { srv, browser, page, f, erros, fechar: async () => { await browser.close(); srv.close(); } };
};
