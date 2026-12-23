// Linha 2.11.0 · provisionamento offline com dados fictícios, sem acesso ao receptor.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const URL1 = 'https://script.google.com/macros/s/TESTE-FICTICIO/exec', TOKEN1 = 'token-ficticio-1', URL2 = 'https://script.google.com/macros/s/TESTE-FICTICIO-2/exec', TOKEN2 = 'token-ficticio-2';
const ok = m => console.log('ok ' + m);
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push('plataforma: ' + e.message)); let codigo='';page.on('dialog', d => {if(d.type()==='alert')codigo=d.message().split('\n')[2];return d.accept()});
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    const abrir = async () => { await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#bkAdm'); };
    const gerar = async () => { const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); return fs.readFileSync(await dl.path(), 'utf8'); };
    const meta = h => JSON.parse(h.match(/const VAC_MODS=\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//)[1]).meta;

    // A1
    await abrir(); assert.match(await f.locator('#bkAdm').innerText(), /Backup diário para o Drive.*desligado/s);
    assert.equal(await f.locator('#bkAdmU').inputValue(), ''); assert.equal(await f.locator('#bkAdmT').getAttribute('type'), 'password');
    app = await gerar(); assert.equal(meta(app).bk, undefined, 'sem link e token, o Linha.html sai sem backup'); assert.ok(!app.includes('TESTE-FICTICIO'));
    ok('Administração › Apps de celular tem o campo do backup, desligado, e o Linha.html sai sem backup');

    // A2
    await f.fill('#bkAdmU', 'https://exemplo.com/exec'); await f.fill('#bkAdmT', TOKEN1); await f.click('#bkAdmOk');
    assert.match(await f.locator('#bkAdmOkMsg').innerText(), /script\.google\.com/); assert.equal(await f.evaluate(() => localStorage.getItem('vac.celBackup')), null, 'link inválido não grava');
    await f.fill('#bkAdmU', URL1); await f.fill('#bkAdmT', ''); await f.click('#bkAdmOk'); assert.match(await f.locator('#bkAdmOkMsg').innerText(), /Falta o token/);
    await f.fill('#bkAdmT', TOKEN1); await f.click('#bkAdmOk'); await f.waitForSelector('#bkAdmOkMsg:has-text("Salvo")');
    assert.match(await f.locator('#bkAdm').innerText(), /ligado neste navegador/); assert.deepEqual(await f.evaluate(() => JSON.parse(localStorage.getItem('vac.celBackup'))), { url: URL1, token: TOKEN1 });
    await abrir(); assert.equal(await f.locator('#bkAdmU').inputValue(), URL1, 'persiste ao reabrir a tela'); assert.equal(await f.locator('#bkAdmT').inputValue(), '', 'o token não volta escrito na tela');
    await f.fill('#bkAdmU',URL2);await f.click('#bkAdmOk');
    assert.match(await f.innerText('#bkAdmOkMsg'),/Falta o token/);
    await abrir();app=await gerar();
    assert.equal(meta(app).bk,undefined);assert.ok(!app.includes(TOKEN1)&&!app.includes(URL1));
    const comum=await f.evaluate(()=>MT_APP.pacoteCad(Cad.D));
    assert.equal(comum.meta.bk,undefined);
    ok('HTML e cadastro comum sem credencial, troca de link exige novo token');
    // Captura as partes efetivamente enviadas pelo botão, antes da conversão para SVG.
    await f.evaluate(()=>{const partes=MT_APP.partes;MT_APP.partes=async function(...a){return window.partesTeste=await partes.apply(this,a)}});
    await f.click('#bkPrivado');await f.waitForSelector('#cqQr svg');
    const partes=await f.evaluate(()=>window.partesTeste);
    assert.equal(codigo.length,19);
    const [dl]=await Promise.all([page.waitForEvent('download'),f.click('#cqArq')]);
    const texto=fs.readFileSync(await dl.path(),'utf8');
    assert.ok(!texto.includes(TOKEN1)&&!texto.includes(URL1)&&!texto.includes('drivePrivado'));
    const cel=await browser.newContext({...devices['Pixel 7'],locale:'pt-BR'});
    await cel.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/,r=>r.abort());
    const c=await cel.newPage();c.on('pageerror',e=>erros.push(e.message));
    let entrada='ERRADO';
    c.on('dialog',d=>d.type()==='prompt'?d.accept(entrada):d.type()==='alert'?(codigo=d.message().split('\n')[2],d.accept()):d.accept());
    await c.goto(base+'/Linha.html');await c.waitForSelector('#dados');
    const priv=await c.evaluate(async partes=>{const q=VAC_LINHA_QR,e={};partes.forEach(t=>q.juntar(e,t));return q.pacote(e)},partes);
    assert.ok(priv.drivePrivado&&!JSON.stringify(priv).includes(TOKEN1)&&!JSON.stringify(priv).includes(URL1));
    const enviar=o=>c.setInputFiles('#arq',{name:'teste.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(o))});
    await c.click('#dados');await c.click('#atu');await enviar(priv);
    await c.waitForSelector('#st:has-text("Código incorreto")');
    assert.equal(await c.evaluate(()=>localStorage.getItem('linha.backup')),null);
    entrada=codigo;await c.click('#canc');await c.click('#dados');await c.click('#atu');await enviar(priv);
    await c.waitForSelector('text=Configuração do Drive salva neste aparelho.');
    assert.equal(await c.evaluate(()=>JSON.parse(localStorage.getItem('linha.backup')).token),TOKEN1);
    assert.ok(await c.evaluate(()=>!JSON.parse(localStorage.getItem('linha.meta')).bk));
    ok('QR privado da Administração, código incorreto sem gravação, código correto ativa o Drive, JSON sem segredo');
    await c.click('#volta');await c.click('#canc');await c.click('#dados');await c.click('#tx');await c.click('#txEnv');   // cadastro novo pergunta quem usa o celular: Agora não
    await c.click('#txDrive');await c.waitForSelector('#qr svg');
    const A=c, B=await browser.newPage({...devices['Pixel 7']});
    await B.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await B.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/,r=>r.abort());
    B.on('dialog',d=>d.type()==='prompt'?d.accept(codigo):d.accept());
    await B.goto(base+'/Linha.html');await B.click('#dados');await B.click('#tx');await B.click('#txRec');
    if (await A.locator('#qrp').isEnabled()) await A.click('#qrp');
    const n=+((await A.innerText('#qrk')).match(/de (\d+)/)||[0,1])[1],svgs=[];
    for(let i=0;i<n;i++){svgs.push(await A.locator('#qr').innerHTML());if(n>1)await A.click('#qrn')}
    const fotos = await A.evaluate(async svgs => { const out = []; for (const s of svgs) { const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await img.decode();
        const cv = document.createElement('canvas'); cv.width = 1400; cv.height = 1400; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 1400, 1400); g.drawImage(img, 100, 100, 1200, 1200);
        out.push(Array.from(new Uint8Array(await new Promise(r => cv.toBlob(r, 'image/png')).then(b => b.arrayBuffer())))); } return out; }, svgs);
    await B.setInputFiles('#fotoArq',fotos.map((b,i)=>({name:'qr'+i+'.png',mimeType:'image/png',buffer:Buffer.from(b)})).reverse());
    await B.waitForSelector('#txok:has-text("Configuração do Drive salva")');
    assert.equal(await B.evaluate(()=>JSON.parse(localStorage.getItem('linha.backup')).token),TOKEN1);
    ok('transferência entre celulares pelo leitor de fotos do QR privado, sem acesso à rede externa');
    await f.evaluate(()=>Modal.close());
    // A6
    await abrir(); await f.click('#bkAdmLimpa'); await f.waitForSelector('#bkAdm:has-text("desligado")'); assert.equal(await f.evaluate(() => localStorage.getItem('vac.celBackup')), null);
    app = await gerar(); assert.equal(meta(app).bk, undefined); assert.equal((await f.evaluate(() => MT_APP.pacoteCad(Cad.D))).meta.bk, undefined);
    assert.ok(!html.toString('utf8').includes('TESTE-FICTICIO') && !html.toString('utf8').includes(TOKEN1), 'Plataforma.html não carrega o link nem o token digitados na tela');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
    ok('Limpar tira o backup dos novos arquivos; sem erro de JavaScript, sem pedido externo, nada digitado na tela vai para o código');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
