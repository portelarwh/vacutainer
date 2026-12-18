// Linha no celular 0.10 (plataforma 3.2.36, pedido do responsável em 07/12/2026): PWA com popup de instalação ao abrir o app, se ainda não estiver instalado.
// Prova, na página publicada (scripts/celular-site.mjs): no Android sem o aviso do navegador, o popup ensina o menu; quando o aviso (beforeinstallprompt) chega,
// aparece o botão Instalar e ele usa o aviso; instalado (tela cheia) ou "Já instalei" não mostra; "Agora não" adia por 1 dia; no iPhone, os passos do Safari;
// com "abrir direto no último módulo" o menu e o popup vêm primeiro; o arquivo gerado pela plataforma (sem site) nunca mostra o popup. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'app-linha-pwa-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), dir], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u.slice(1));
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const celular = async (disp, ini) => { const ctx = await browser.newContext({ ...devices[disp], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); }); if (ini) await ctx.addInitScript(ini);
      const p = await ctx.newPage(); await p.addInitScript(() => localStorage.setItem('mt.etapas', 'false')); p.on('pageerror', e => erros.push(disp + ': ' + e.message)); await p.goto(base); await p.locator('#vl .cab').waitFor(); return { ctx, p }; };
    // aviso do navegador simulado: o Chrome entrega um evento com prompt() e userChoice
    const aviso = (resultado) => () => { window.__prompts = 0; const e = new Event('beforeinstallprompt', { cancelable: true }); e.prompt = async () => { window.__prompts++; }; e.userChoice = Promise.resolve({ outcome: window.__resultado || 'accepted' }); window.dispatchEvent(e); return e; };

    // 1. Android sem o aviso: popup com o caminho pelo menu; depois o aviso chega e o botão Instalar aparece
    let { ctx, p } = await celular('Pixel 7');
    await p.locator('#pwa').waitFor({ timeout: 5000 });
    assert.match(await p.locator('#pwa').innerText(), /Instalar o app Linha[\s\S]*Instalar app[\s\S]*Adicionar à tela inicial/); assert.equal(await p.locator('#pwaI').count(), 0);
    assert.equal(await p.locator('#pwa img').count(), 1, 'a logo aparece no popup');
    await p.evaluate(aviso()); await p.locator('#pwaI').waitFor();
    assert.match(await p.locator('#pwa').innerText(), /funciona sem internet/);
    await p.click('#pwaI'); await p.locator('#pwa').waitFor({ state: 'detached' });
    assert.equal(await p.evaluate(() => [window.__prompts, localStorage.getItem('linha.instalado')].join()), '1,1', 'o botão chamou o aviso do navegador e marcou como instalado');
    console.log('ok Android: popup ao abrir; com o aviso do navegador vira o botão Instalar, que usa o aviso e marca instalado');
    await p.reload(); await p.locator('#vl .cab').waitFor(); await p.waitForTimeout(1800); assert.equal(await p.locator('#pwa').count(), 0, 'instalado: não mostra mais'); await ctx.close();

    // 2. recusou no aviso do navegador: some e adia
    ({ ctx, p } = await celular('Pixel 7')); await p.evaluate(() => { window.__resultado = 'dismissed'; }); await p.evaluate(aviso()); await p.locator('#pwaI').waitFor(); await p.click('#pwaI');
    await p.locator('#pwa').waitFor({ state: 'detached' }); assert.ok(await p.evaluate(() => +localStorage.getItem('linha.instalar.adiar') > Date.now()), 'recusar adia');
    await ctx.close();

    // 3. Agora não: adia 1 dia (volta depois do prazo); Já instalei: some de vez
    ({ ctx, p } = await celular('Pixel 7')); await p.locator('#pwa').waitFor({ timeout: 5000 }); await p.click('#pwaN'); await p.locator('#pwa').waitFor({ state: 'detached' });
    const adiar = await p.evaluate(() => +localStorage.getItem('linha.instalar.adiar') - Date.now()); assert.ok(adiar > 23.9 * 3600e3 && adiar <= 24 * 3600e3, 'adia por 1 dia: ' + adiar);
    await p.reload(); await p.locator('#vl .cab').waitFor(); await p.waitForTimeout(1800); assert.equal(await p.locator('#pwa').count(), 0, 'adiado: não mostra');
    await p.evaluate(() => localStorage.setItem('linha.instalar.adiar', String(Date.now() - 1))); await p.reload(); await p.locator('#pwa').waitFor({ timeout: 5000 });
    await p.keyboard.press('Escape'); await p.locator('#pwa').waitFor({ state: 'detached' });
    await p.evaluate(() => localStorage.removeItem('linha.instalar.adiar')); await p.reload(); await p.locator('#pwa').waitFor({ timeout: 5000 }); await p.click('#pwaJ'); await p.locator('#pwa').waitFor({ state: 'detached' });
    await p.reload(); await p.locator('#vl .cab').waitFor(); await p.waitForTimeout(1800); assert.equal(await p.locator('#pwa').count(), 0, 'Já instalei: não mostra mais'); await ctx.close();
    console.log('ok "Agora não" adia 1 dia (e volta depois do prazo), Esc adia, "Já instalei" some de vez');

    // 4. já instalado: tela cheia (iPhone: navigator.standalone) não mostra
    ({ ctx, p } = await celular('Pixel 7', () => { const mm = window.matchMedia.bind(window); window.matchMedia = q => /display-mode: standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} } : mm(q); }));
    await p.waitForTimeout(1800); assert.equal(await p.locator('#pwa').count(), 0, 'aberto como app instalado: sem popup'); assert.equal(await p.evaluate(() => localStorage.getItem('linha.instalado')), '1'); await ctx.close();

    // 5. iPhone: os passos do Safari
    ({ ctx, p } = await celular('iPhone 13')); await p.locator('#pwa').waitFor({ timeout: 5000 });
    assert.match(await p.locator('#pwa').innerText(), /iPhone[\s\S]*Compartilhar[\s\S]*Adicionar à Tela de Início[\s\S]*Adicionar/); await ctx.close();
    console.log('ok instalado (tela cheia) não mostra; iPhone mostra os passos do Safari');

    // 6. com "abrir direto no último módulo", o menu e o popup vêm primeiro
    ({ ctx, p } = await celular('Pixel 7', () => { localStorage.setItem('linha.modulo', 'op'); localStorage.setItem('linha.modulo.lembrar', '1'); localStorage.setItem('mt.cfg', JSON.stringify({ linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: 'Turno 1', i: '06:00', f: '14:00' }], cats: [{ c: 'C1', n: 'Produto', meta: 40, gel: 0 }], maqs: ['M'], motivos: ['S'], scrapGel: [], rev: 1 })); }));
    await p.locator('#pwa').waitFor({ timeout: 5000 }); assert.equal(await p.locator('#lancar').count(), 0, 'o módulo não abriu por baixo do popup');
    await p.click('#pwaN'); await p.reload(); await p.locator('#lancar').waitFor({ timeout: 8000 }); await ctx.close();
    console.log('ok com "abrir direto no último módulo": o popup vem no menu; adiado, o módulo abre direto');

    // 7. o Linha.html gerado pela plataforma (sem a marca de página publicada) nunca mostra o popup
    const gerado = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace('"site":true', '"site":false');
    srv.removeAllListeners('request'); srv.on('request', (q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(gerado); });
    ({ ctx, p } = await celular('Pixel 7')); await p.waitForTimeout(1800); assert.equal(await p.locator('#pwa').count(), 0, 'arquivo gerado: sem popup'); await ctx.close();
    console.log('ok o arquivo gerado pela plataforma não mostra o popup');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
