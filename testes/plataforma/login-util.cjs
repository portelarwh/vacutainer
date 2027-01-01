// Ajuda dos testes de login: a plataforma com a pasta fictícia (OPFS), a conferência de entrada ligada (o navegador se apresenta como o de uma pessoa)
// e a tela de entrada pedindo o ID. Dados fictícios, sem internet. Usada por senha-quatro, sessao-sem-fim e memoria-cheia.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const FILES = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json' };
/* senha como o produto grava; sem tam (tam = null) é a antiga, de 6 números */
const senha = (pin, tam = 4, mais = {}) => ({ alg: 'PBKDF2-SHA256', iter: 1000, sal: 'ab', hash: crypto.pbkdf2Sync(pin, 'ab', 1000, 32, 'sha256').toString('hex'), ...(tam ? { tam } : {}), provisoria: false, em: '2026-11-01T08:00:00', por: 'teste', ...mais });
module.exports = async function comLogin(fn, { muda, init, hora, tela = { width: 1366, height: 768 } } = {}) {
  const { bases } = await require('./generate-fixtures.cjs')(hora), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  const B = structuredClone(bases); if (muda) muda(B);
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(require('./chromium.cjs')()), erros = [];
  try {
    const ctx = await b.newContext({ timezoneId: 'UTC', viewport: tela }); await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort()); if (hora) await ctx.clock.install({ time: new Date(hora) });
    await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false }); window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }); });
    if (init) await ctx.addInitScript(init);
    const aba = async () => { const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(url); return p; }, p = await aba();
    await p.evaluate(async ({ B, FILES }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true })).getDirectoryHandle('00. Bases', { create: true });
      for (const [id, f] of Object.entries(FILES)) { if (!B[id]) continue; const w = await (await d.getFileHandle(f, { create: true })).createWritable(); await w.write(JSON.stringify(B[id])); await w.close(); } }, { B, FILES });
    await p.locator('.porta-card').getByRole('button', { name: 'Conectar pasta da linha' }).click();
    const quadro = (nome = 'Administração', q = p) => require('./quadro-pronto.cjs')(q, 'Módulo ' + nome);
    const X = { p, ctx, url, erros, quadro, aba,
      adm: async (q = p) => { await q.locator('.porta-login').waitFor({ timeout: 40000 }); const f = await quadro('Administração', q); await f.locator('#vlId').waitFor({ timeout: 30000 }); return f; },
      id: async (f, v) => { await f.locator('#vlId').fill(v); await f.locator('#vlOk').click(); },
      /* digita número a número, como a pessoa: o cursor anda sozinho de caixa em caixa */
      pin: async (f, sel, v) => { await f.locator(sel + ' input').first().waitFor(); await f.locator(sel + ' input').first().click(); await f.page().keyboard.type(v, { delay: 20 }); },
      caixas: (f, sel) => f.locator(sel + ' input').count(), msg: f => f.locator('#vlMsg').innerText(),
      sessao: (q = p) => q.evaluate(() => window.vacAppHost?.usuario?.codigo || ''),
      guardada: (q = p) => q.evaluate(() => JSON.parse(localStorage.getItem('vac.app.' + vacAppHost.scope + '.vac.sessao') || 'null')),
      /* a tela de entrada sai um instante antes de a casca voltar para a página em que a pessoa estava (o mesmo passo tira a classe vac-porta): quem trocava de página nesse meio tinha a troca desfeita */
      entrou: (v, q = p) => q.waitForFunction(v => window.vacAppHost?.usuario?.codigo === v && !document.querySelector('.porta') && !document.body.classList.contains('vac-porta'), v, { timeout: 30000 }),
      cad: () => p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); for (let i = 0; ; i++) try { return JSON.parse(await (await (await d.getFileHandle('vacutainer-cadastros.json')).getFile()).text()); } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 50)); } }) };
    return await fn(X);
  } finally { await b.close(); srv.close(); }
};
module.exports.senha = senha;
/* os casos seguem um do outro na mesma página: depois de uma falha, os seguintes não rodam (falhariam por causa dela) */
module.exports.casos = nome => { const falhas = []; return { caso: async (n, f) => { if (falhas.length) return console.error('não rodou: ' + n); try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + String(e.stack || e).slice(0, 900)); } }, fim: () => { if (falhas.length) { console.error(falhas.length + ' caso(s) com falha'); process.exitCode = 1; } else console.log(nome + ': ok'); } }; };
