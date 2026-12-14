// ADM da Gestão no Linha (Linha 2.16.0, 14/12/2026, pedido do responsável): quem é ADMIN na plataforma vira ADM no app digitando o próprio ID.
// A lista de IDs vem no cadastro (meta.adms); sem token de gravação (QR privado) não liga; ID fora da lista é recusado; tirado de ADMIN no
// cadastro, perde o ADM no próximo cadastro. Sem senha fixa (a página é pública). Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-adm-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.addInitScript(() => localStorage.setItem('linha.instalado', '1'));
    const m = await ctx.newPage(); m.on('pageerror', e => erros.push(e.message));
    const abreDrive = async () => { await m.goto(base); await m.click('[data-m="ges"]'); await m.click('#gesCfg'); await m.locator('#gcAdmId').waitFor(); };
    const entra = async id => { await m.fill('#gcAdmId', id); await m.click('#gcAdmOk'); await m.locator('#gcAdmMsg:not(:empty)').waitFor(); return m.locator('#gcAdmMsg').innerText(); };
    const META = adms => JSON.stringify({ linha: 'Linha Fictícia', geradoEm: new Date(Date.now() + 1000).toISOString(), adms });
    const BK = JSON.stringify({ url: 'https://script.google.com/macros/s/TESTE-ADM/exec', token: 'grava-ficticio', auto: false });

    // sem checkbox solta: o ADM só liga pelo ID
    await abreDrive(); assert.equal(await m.locator('#gcAdm').count(), 0, 'não há checkbox de ADM');
    assert.match(await entra('7001'), /cadastro/i, 'sem lista de ADM no cadastro: pede o cadastro');
    console.log('ok sem cadastro com ADMs: o ID não liga o ADM');

    await m.evaluate(([me, bk]) => { localStorage.setItem('linha.meta', me); localStorage.setItem('linha.backup', bk); }, [META(['7001']), BK]);
    await abreDrive(); assert.match(await entra('7003'), /não é ADM/i); assert.equal(await m.evaluate(() => VAC_GESTAO.drive().adm), false);
    assert.match(await entra('7001'), /ADM ligado/i); assert.equal(await m.evaluate(() => VAC_GESTAO.drive().adm), true);
    await m.goto(base); await m.click('[data-m="ges"]'); await m.click('#gesCfg');
    assert.match(await m.locator('#gcAdmEst').innerText(), /ADM ligado.*7001/); await m.click('#gcAdmSair');
    assert.equal(await m.evaluate(() => VAC_GESTAO.drive().adm), false);
    console.log('ok ID de ADMIN liga o ADM; outro ID é recusado; Sair do ADM desliga');

    await m.evaluate(() => localStorage.removeItem('linha.backup'));
    await abreDrive(); assert.match(await entra('7001'), /QR privado/i); assert.equal(await m.evaluate(() => VAC_GESTAO.drive().adm), false);
    console.log('ok sem token de gravação (QR privado) o ADM não liga');

    await m.evaluate(bk => localStorage.setItem('linha.backup', bk), BK); await abreDrive(); assert.match(await entra('7001'), /ADM ligado/i);
    await m.evaluate(me => localStorage.setItem('linha.meta', me), META(['7009']));
    assert.equal(await m.evaluate(() => VAC_GESTAO.drive().adm), false, 'tirado de ADMIN no cadastro, perde o ADM');
    console.log('ok tirado de ADMIN no cadastro novo, o celular perde o ADM');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos.filter(u => !/TESTE-ADM/.test(u)), [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
