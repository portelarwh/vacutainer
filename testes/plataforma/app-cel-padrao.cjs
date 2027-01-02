// Linha 2.27.0 · Drive automático (pedido do responsável, 15/12/2026; design docs/superpowers/specs/2026-12-15-linha-drive-automatico-design.md).
// Entrega 9 (01/01/2027): a página pública não leva NENHUMA chave, nem a de leitura: só o endereço do receptor, que o convite usa. Valores fictícios.
//  P1. sem as variáveis, a página sai sem VAC_LINHA_PADRAO;
//  P2. com o link, o index.html traz window.VAC_LINHA_PADRAO {url}; os dois tokens, se vierem, são ignorados e nunca aparecem na página nem no log;
//  P3. link fora do Google ou com ?token=: o build falha com mensagem clara, sem publicar;
//  P4. --arquivo (HTML avulso) nunca recebe o padrão;
//  A1. celular sem configuração começa pelo convite e não recebe chave; o que já lia os Indicadores pela página antiga continua lendo;
//  A2. celular já configurado (ADM com token próprio) não muda;
//  A3. quem desligou o backup continua desligado depois de reabrir;
//  A4. celular que adotou o token da página antiga (origem 'pagina') perde esse token; link e leitura ficam.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { spawnSync } = require('child_process');
const SITE = path.resolve(__dirname, '../../scripts/celular-site.mjs');
const URL_RX = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOK = 'tok-ficticio-123', LEIT = 'leit-ficticio-456';
const ok = m => console.log('ok ' + m);
const limpo = { ...process.env }; delete limpo.LINHA_DRIVE_URL; delete limpo.LINHA_DRIVE_TOKEN; delete limpo.LINHA_DRIVE_TOKEN_LEITURA;
const montar = (env, ...args) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'cel-padrao-')), alvo = args.includes('--arquivo') ? path.join(d, 'Linha.html') : d;
  const r = spawnSync(process.execPath, [SITE, ...args, alvo], { env: { ...limpo, ...env }, encoding: 'utf8' });
  return { r, html: r.status === 0 ? fs.readFileSync(args.includes('--arquivo') ? alvo : path.join(d, 'index.html'), 'utf8') : '', dir: d }; };
const TRES = { LINHA_DRIVE_URL: URL_RX, LINHA_DRIVE_TOKEN_LEITURA: LEIT, LINHA_DRIVE_TOKEN: TOK };

const a = montar({}); assert.equal(a.r.status, 0, a.r.stderr); assert.ok(!a.html.includes('window.VAC_LINHA_PADRAO='), 'sem variáveis: sem padrão');
ok('P1 sem as variáveis, a página sai sem Drive padrão');

const b = montar(TRES); assert.equal(b.r.status, 0, b.r.stderr);
const m = b.html.match(/window\.VAC_LINHA_PADRAO=(\{[^<]*?\})<\/script>/); assert.ok(m, 'padrão injetado');
assert.deepEqual(JSON.parse(m[1]), { url: URL_RX });
assert.ok(!b.html.includes(TOK) && !b.html.includes(LEIT), 'nenhum token vai para a página');
assert.match(b.r.stdout, /LINHA_DRIVE_TOKEN ignorado/); assert.match(b.r.stdout, /LINHA_DRIVE_TOKEN_LEITURA ignorado/);
{ const b2 = montar({ LINHA_DRIVE_URL: URL_RX }); assert.equal(b2.r.status, 0, b2.r.stderr); assert.equal(b2.html, b.html, 'com ou sem os tokens, a mesma página'); }
assert.ok(b.html.indexOf('window.VAC_LINHA_PADRAO=') < b.html.indexOf('LINHA_DRIVE_PRIVADO'), 'o padrão vem antes do código do lançador');
assert.ok(!(b.r.stdout + b.r.stderr).includes(TOK) && !(b.r.stdout + b.r.stderr).includes(LEIT), 'o log não mostra o token');
assert.match(b.r.stdout, /com o endereço do receptor, sem chave/);
ok('P2 index.html traz só o endereço do receptor; os tokens são ignorados e não aparecem na página nem no log');

for (const [nome, env, rx] of [['link fora do Google', { ...TRES, LINHA_DRIVE_URL: 'https://exemplo.com/exec' }, /script\.google\.com/], ['token no link', { LINHA_DRIVE_URL: URL_RX + '?token=' + TOK }, /sem \? nem #/]]) {
  const c = montar(env); assert.notEqual(c.r.status, 0, nome + ': deveria falhar'); assert.match(c.r.stderr, rx, nome); assert.ok(!c.r.stderr.includes(TOK) && !c.r.stderr.includes(LEIT), nome + ': erro sem o token');
  assert.ok(!fs.existsSync(path.join(c.dir, 'index.html')), nome + ': nada publicado');
}
ok('P3 link fora do Google ou com token dentro: o build falha com mensagem clara e nada é publicado');

const d = montar(TRES, '--arquivo'); assert.equal(d.r.status, 0, d.r.stderr); assert.ok(!d.html.includes('window.VAC_LINHA_PADRAO='), '--arquivo sem padrão');
ok('P4 o HTML avulso (--arquivo) nunca recebe o padrão');

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(b.html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], corpos = [];
    const cel = async (semente) => { const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => (r.request().url().startsWith(URL_RX) && corpos.push(r.request().postData() || ''), r.request().url().startsWith(URL_RX)) ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, arquivos: [], v: 3 }) }) : r.abort());
      await ctx.addInitScript(s => { if (!sessionStorage.getItem('semeado')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); sessionStorage.setItem('semeado', '1'); } }, semente || {});
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.goto(base); await p.waitForSelector('[data-m],#canc'); if (await p.locator('#canc').count()) { p.convite = true; await p.click('#canc'); await p.waitForSelector('[data-m]'); } return p; };
    const bk = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.backup') || 'null'));
    const ges = p => p.evaluate(() => JSON.parse(localStorage.getItem('linha.gestao.cfg') || 'null'));

    const p0 = await cel(); assert.equal(p0.convite, true, 'celular vazio começa pelo convite'); assert.deepEqual([await bk(p0), await ges(p0)], [null, null], 'nenhuma chave vem da página');
    await p0.reload(); await p0.waitForSelector('[data-m]'); assert.ok(await p0.locator('#acIr').isVisible(), '"Agora não" não abre de novo; o botão fica no menu');
    const ANT = { url: URL_RX, leitura: LEIT, origem: 'pagina' }, p1 = await cel({ 'mm.tec': 'José da Silva', 'linha.gestao.cfg': ANT }); assert.ok(!p1.convite); assert.equal(await bk(p1), null);
    { const t = await p1.innerText('body'); assert.match(t, /Indicadores/, 'menu mostra Indicadores'); assert.doesNotMatch(t, /Gestão/, 'sem "Gestão" visível'); }
    await p1.click('[data-m="ges"]'); await p1.waitForFunction(() => document.body.innerText.length > 50);
    { const t0 = Date.now(); while (!corpos.some(c => c.includes(LEIT)) && Date.now() - t0 < 8000) await p1.waitForTimeout(200); }
    assert.ok(corpos.some(c => c.includes('"token":"' + LEIT + '"')), 'Indicadores continuam com a leitura já guardada'); assert.ok(!corpos.some(c => c.includes(TOK)), 'nenhum pedido com o token de gravação');
    await p1.goto(base); await p1.waitForSelector('[data-m]'); assert.deepEqual(await ges(p1), ANT, 'continua depois de reabrir');
    { const p1b = await cel({ 'linha.gestao.cfg': { url: 'https://script.google.com/macros/s/MEU/exec', leitura: 'minha' } });
      assert.deepEqual(await ges(p1b), { url: 'https://script.google.com/macros/s/MEU/exec', leitura: 'minha' }, 'Indicadores já configurado: nada muda'); }
    ok('A1 celular vazio começa pelo convite, sem chave nenhuma; o que já lia os Indicadores continua');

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

    const p6 = await cel({ 'linha.backup': { url: URL_RX, token: 'tok-antigo-da-pagina', leitura: LEIT, auto: true, arq: true, ap: '', origem: 'pagina' } });
    assert.deepEqual(await bk(p6), { url: URL_RX, token: '', leitura: LEIT, auto: true, arq: true, ap: '', origem: 'pagina' }, 'token da página antiga sai; link e leitura ficam');
    assert.equal(await p6.evaluate(() => JSON.stringify(localStorage).includes('tok-antigo-da-pagina')), false, 'token antigo fora do aparelho');
    const p7 = await cel({ 'linha.backup': { url: URL_RX, token: 'meu-token-qr', leitura: LEIT, auto: true, arq: true, ap: 'x' } });
    assert.equal((await bk(p7)).token, 'meu-token-qr', 'token do QR privado (sem origem página) fica');
    ok('A4 o token adotado da página antiga é retirado do aparelho; o do QR privado fica');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); ok('sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
