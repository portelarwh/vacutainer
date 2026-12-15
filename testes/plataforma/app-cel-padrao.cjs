// Linha 2.27.0 · Drive automático (pedido do responsável, 15/12/2026; design docs/superpowers/specs/2026-12-15-linha-drive-automatico-design.md).
// A página publicada traz o Drive padrão vindo dos segredos do GitHub (LINHA_DRIVE_URL/TOKEN/TOKEN_LEITURA), só pelo ambiente do build. Valores fictícios.
//  P1. sem as variáveis, a página sai igual à de hoje (sem VAC_LINHA_PADRAO);
//  P2. com as três, o index.html traz window.VAC_LINHA_PADRAO com os três valores;
//  P3. variável faltando ou link fora do Google: o build falha com mensagem clara, sem publicar pela metade; o log nunca mostra o token;
//  P4. --arquivo (HTML avulso) nunca recebe o padrão;
//  A1. celular sem configuração adota o padrão (link, token e leitura; backup automático ligado; origem 'pagina');
//  A2. celular já configurado (ADM com token próprio) não muda; só completa a leitura que faltava no mesmo link;
//  A3. quem desligou o backup continua desligado depois de reabrir.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawnSync } = require('child_process');
const SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOK = 'tok-ficticio-123', LEIT = 'leit-ficticio-456';
const ok = m => console.log('ok ' + m);
const limpo = { ...process.env }; delete limpo.LINHA_DRIVE_URL; delete limpo.LINHA_DRIVE_TOKEN; delete limpo.LINHA_DRIVE_TOKEN_LEITURA;
const montar = (env, ...args) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cel-padrao-')), alvo = args.includes('--arquivo') ? path.join(d, 'Linha.html') : d;
  const r = spawnSync(process.execPath, [SITE, ...args, alvo], { env: { ...limpo, ...env }, encoding: 'utf8' });
  return { r, html: r.status === 0 ? fs.readFileSync(args.includes('--arquivo') ? alvo : path.join(d, 'index.html'), 'utf8') : '', dir: d }; };
const TRES = { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN: TOK, LINHA_DRIVE_TOKEN_LEITURA: LEIT };

const a = montar({}); assert.equal(a.r.status, 0, a.r.stderr); assert.ok(!a.html.includes('window.VAC_LINHA_PADRAO='), 'sem variáveis: sem padrão');
ok('P1 sem as variáveis, a página sai sem Drive padrão');

const b = montar(TRES); assert.equal(b.r.status, 0, b.r.stderr);
const m = b.html.match(/window\.VAC_LINHA_PADRAO=(\{[^<]*?\})<\/script>/); assert.ok(m, 'padrão injetado');
assert.deepEqual(JSON.parse(m[1]), { url: URL_RX, token: TOK, leitura: LEIT });
assert.ok(b.html.indexOf('window.VAC_LINHA_PADRAO=') < b.html.indexOf('LINHA_DRIVE_PRIVADO'), 'o padrão vem antes do código do lançador');
assert.ok(!(b.r.stdout + b.r.stderr).includes(TOK) && !(b.r.stdout + b.r.stderr).includes(LEIT), 'o log não mostra o token');
assert.match(b.r.stdout, /com Drive padrão/);
ok('P2 com as três variáveis, index.html traz VAC_LINHA_PADRAO {url, token, leitura}; o log não mostra os valores');

for (const [nome, env, rx] of [['só o link', { LINHA_DRIVE_URL: URL_RX }, /LINHA_DRIVE_TOKEN/], ['sem leitura', { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN: TOK }, /LINHA_DRIVE_TOKEN_LEITURA/],
  ['link fora do Google', { ...TRES, LINHA_DRIVE_URL: 'https://exemplo.com/exec' }, /script\.google\.com/]]) {
  const c = montar(env); assert.notEqual(c.r.status, 0, nome + ': deveria falhar'); assert.match(c.r.stderr, rx, nome); assert.ok(!c.r.stderr.includes(TOK), nome + ': erro sem o token');
  assert.ok(!fs.existsSync(path.join(c.dir, 'index.html')), nome + ': nada publicado');
}
ok('P3 variável faltando ou link fora do Google: o build falha com mensagem clara e nada é publicado');

const d = montar(TRES, '--arquivo'); assert.equal(d.r.status, 0, d.r.stderr); assert.ok(!d.html.includes('window.VAC_LINHA_PADRAO='), '--arquivo sem padrão');
ok('P4 o HTML avulso (--arquivo) nunca recebe o padrão');

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(b.html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
    const cel = async (semente) => { const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.request().url().startsWith(URL_RX) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, arquivos: [], v: 3 }) }) : r.abort());
      await ctx.addInitScript(s => { if (!sessionStorage.getItem('semeado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('semeado', '1'); } }, semente || {});
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base); await p.waitForSelector('[data-m]'); return p; };
    const bk = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup') || 'null'));

    const p1 = await cel({ 'mm.tec': 'José da Silva' });
    assert.deepEqual(await bk(p1), { url: URL_RX, token: TOK, leitura: LEIT, auto: true, arq: true, ap: '', origem: 'pagina' }, 'adotou o padrão');
    { const t = await p1.innerText('body'), mm = t.match(/.{0,80}(não configurad|desligado).{0,80}/i); assert.equal(mm && mm[0], null, 'nada de "não configurado"'); }
    { const t = await p1.innerText('body'); assert.match(t, /Indicadores/, 'menu mostra Indicadores'); assert.doesNotMatch(t, /Gestão/, 'sem "Gestão" visível'); }
    await p1.reload(); await p1.waitForSelector('[data-m]'); assert.equal((await bk(p1)).token, TOK, 'continua depois de reabrir');
    ok('A1 celular sem configuração adota o padrão (link, token, leitura, automático ligado) e mostra o Drive ligado');

    const URL2 = 'https://script.google.com/macros/s/OUTRO-ADM/exec';
    const p2 = await cel({ 'linha.backup': { url: URL2, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true } });
    assert.deepEqual(await bk(p2), { url: URL2, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true }, 'outro link: nada muda');
    const p3 = await cel({ 'linha.backup': { url: URL_RX, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true } });
    assert.deepEqual(await bk(p3), { url: URL_RX, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true, leitura: LEIT }, 'mesmo link: só completa a leitura');
    ok('A2 celular já configurado não muda; no mesmo link só completa a leitura que faltava');

    const p4 = await cel({ 'linha.backup': { url: '', token: '', ap: '', auto: true, arq: true, padraoRecusado: true } });
    assert.equal((await bk(p4)).token, '', 'quem desligou continua desligado');
    const p5 = await cel({}); await p5.evaluate(() => { document.querySelector('#dados').click(); }); await p5.click('#bkCfg'); await p5.click('#bkLimpa');
    await p5.reload(); await p5.waitForSelector('[data-m]'); const d5 = await bk(p5);
    assert.deepEqual([d5.token, d5.padraoRecusado], ['', true], 'Desligar marca padraoRecusado e não religa ao reabrir');
    ok('A3 quem desliga o backup continua desligado depois de reabrir');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
