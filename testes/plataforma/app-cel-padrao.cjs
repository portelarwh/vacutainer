// AJUSTES (01/01/2027): o Drive só é lido com o QR privado. A página publicada não traz link nem token, nem o de leitura. Valores fictícios.
//  P1. sem as variáveis, a página sai sem Drive; P2. com os segredos antigos ainda no ambiente, a página é a mesma e o log só diz o nome deles;
//  P4. --arquivo (HTML avulso) também não; A1. celular sem configuração não chama o Drive, nem com um padrão na página;
//  A2. link e token próprios (QR privado ou digitados) não mudam; A3. quem desligou o backup continua desligado;
//  A4. o que o celular adotou da página antiga (origem 'pagina': gravação e leitura) sai do aparelho; o do QR privado fica.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawnSync } = require('child_process');
const SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOK = 'tok-ficticio-123', LEIT = 'leit-ficticio-456';
const ok = m => console.log('ok ' + m);
const limpo = { ...process.env }; delete limpo.LINHA_DRIVE_URL; delete limpo.LINHA_DRIVE_TOKEN; delete limpo.LINHA_DRIVE_TOKEN_LEITURA;
const montar = (env, ...args) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cel-padrao-')), alvo = args.includes('--arquivo') ? path.join(d, 'Linha.html') : d;
  const r = spawnSync(process.execPath, [SITE, ...args, alvo], { env: { ...limpo, ...env }, encoding: 'utf8' });
  return { r, html: r.status === 0 ? fs.readFileSync(args.includes('--arquivo') ? alvo : path.join(d, 'index.html'), 'utf8') : '', dir: d }; };
const DOIS = { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN_LEITURA: LEIT }, TRES = { ...DOIS, LINHA_DRIVE_TOKEN: TOK };

const a = montar({}); assert.equal(a.r.status, 0, a.r.stderr); assert.ok(!a.html.includes('window.VAC_LINHA_PADRAO='), 'sem variáveis: sem padrão');
ok('P1 sem as variáveis, a página sai sem Drive padrão');

for (const env of [TRES, DOIS, { LINHA_DRIVE_URL: URL_RX }]) { const x = montar(env); assert.equal(x.r.status, 0, x.r.stderr); assert.equal(x.html, a.html, 'segredo antigo não muda a página');
  for (const v of [URL_RX, TOK, LEIT]) { assert.ok(!x.html.includes(v), 'nada do Drive na página'); assert.ok(!(x.r.stdout + x.r.stderr).includes(v), 'nem no log'); } assert.match(x.r.stdout, /LINHA_DRIVE_URL.*ignorado/); }
assert.doesNotMatch(fs.readFileSync(path.resolve(__dirname, '../../.github/workflows/app-linha.yml'), 'utf8'), /LINHA_DRIVE/, 'a publicação não recebe os segredos');
ok('P2 a página publicada não leva link nem token do Drive, nem o de leitura');

const d = montar(TRES, '--arquivo'); assert.equal(d.r.status, 0, d.r.stderr); assert.ok(!d.html.includes('window.VAC_LINHA_PADRAO='), '--arquivo sem padrão');
ok('P4 o HTML avulso (--arquivo) nunca recebe o padrão');

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(a.html.replace('<script', '<script>window.VAC_LINHA_PADRAO=' + JSON.stringify({ url: URL_RX, leitura: LEIT }) + '</script>\n<script')); });   /* pior caso: página antiga, ainda com o padrão */ let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], corpos = [];
    const cel = async (semente) => { const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => (r.request().url().startsWith(URL_RX) && corpos.push(r.request().postData() || ''), r.request().url().startsWith(URL_RX)) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, arquivos: [], v: 3 }) }) : r.abort());
      await ctx.addInitScript(s => { if (!sessionStorage.getItem('semeado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('semeado', '1'); } }, semente || {});
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base); await p.waitForSelector('[data-m]'); return p; };
    const bk = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup') || 'null'));
    const ges = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.gestao.cfg') || 'null'));

    const p1 = await cel({ 'mm.tec': 'José da Silva' });
    assert.equal(await bk(p1), null, 'backup sem configuração'); assert.equal(await ges(p1), null, 'nenhuma leitura adotada');
    assert.match(await p1.innerText('body'), /Indicadores/); await p1.click('[data-m="ges"]'); await p1.waitForFunction(() => document.body.innerText.length > 50); await p1.waitForTimeout(1500);
    assert.equal(corpos.length, 0, 'sem QR privado, nenhum pedido ao Drive');
    { const MEU = { url: 'https://script.google.com/macros/s/MEU/exec', leitura: 'minha' }, p1b = await cel({ 'linha.gestao.cfg': MEU }); assert.deepEqual(await ges(p1b), MEU, 'leitura própria não muda'); }
    ok('A1 celular sem QR privado não lê o Drive');

    const URL2 = 'https://script.google.com/macros/s/OUTRO-ADM/exec';
    const p2 = await cel({ 'linha.backup': { url: URL2, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true } });
    assert.deepEqual(await bk(p2), { url: URL2, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true }, 'outro link: nada muda');
    const p3 = await cel({ 'linha.backup': { url: URL_RX, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true } });
    assert.deepEqual(await bk(p3), { url: URL_RX, token: 'meu-token-adm', ap: 'adm', auto: true, arq: true }, 'mesmo link: nada muda');
    ok('A2 celular já configurado não muda');

    const p4 = await cel({ 'linha.backup': { url: '', token: '', ap: '', auto: true, arq: true, padraoRecusado: true } });
    assert.equal((await bk(p4)).token, '', 'quem desligou continua desligado');
    const p5 = await cel({}); await p5.evaluate(() => { document.querySelector('#dados').click(); }); await p5.click('#bkCfg'); await p5.click('#bkLimpa');
    await p5.reload(); await p5.waitForSelector('[data-m]'); const d5 = await bk(p5);
    assert.deepEqual([d5.token, d5.padraoRecusado], ['', true], 'Desligar marca padraoRecusado e não religa ao reabrir');
    ok('A3 quem desliga o backup continua desligado depois de reabrir');

    const p6 = await cel({ 'linha.gestao.cfg': { url: URL_RX, leitura: LEIT, origem: 'pagina' }, 'linha.backup': { url: URL_RX, token: 'tok-antigo-da-pagina', leitura: LEIT, auto: true, arq: true, ap: '', origem: 'pagina' } });
    assert.deepEqual(await bk(p6), { url: URL_RX, token: '', leitura: '', auto: true, arq: true, ap: '', origem: 'pagina' }, 'gravação e leitura da página antiga saem'); assert.equal(await ges(p6), null, 'e a leitura dos Indicadores também');
    assert.equal(await p6.evaluate(() => JSON.stringify(localStorage).match(/tok-antigo-da-pagina|leit-ficticio/)), null, 'token antigo fora do aparelho');
    const p7 = await cel({ 'linha.backup': { url: URL_RX, token: 'meu-token-qr', leitura: LEIT, auto: true, arq: true, ap: 'x' } });
    assert.equal((await bk(p7)).token, 'meu-token-qr', 'token do QR privado (sem origem página) fica');
    ok('A4 o que veio da página antiga sai do aparelho; o do QR privado fica');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
