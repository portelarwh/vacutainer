// APP-CEL fase 2 (plataforma 1.8.102; pedido do responsável em 27/11/2026): um app só no celular, com os módulos Operação (Meu Turno)
// e Manutenção. A Administração › Apps de celular gera o Linha.html com os dois apps já configurados com o cadastro; no celular a pessoa
// escolhe o módulo, cada um funciona como o app separado e guarda os próprios dados; "Trocar de módulo" volta à escolha; "Abrir direto
// no último módulo usado" é opcional. O modelo no repositório (sem módulos) avisa que o arquivo é gerado pela plataforma. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const H = require('../../scripts/html.cjs');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : q.url.startsWith('/Modelo') ? require('../../scripts/html.cjs').current().text('celular/linha') : html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true }), page = await ctx.newPage();
    page.on('pageerror', e => erros.push('plataforma: ' + e.message));
    await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'));
    await page.goto(base + '/?demo=1#/portal');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Administração');
    await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof App !== 'undefined', null, { timeout: 60000 });
    await f.evaluate(() => { Cad.ui.sec = 'apps'; App.show('cad'); }); await f.waitForSelector('#linhaGerar');
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]);
    assert.equal(dl.suggestedFilename(), 'Linha.html'); app = fs.readFileSync(await dl.path(), 'utf8');
    const mods = await page.evaluate(h => { const m = h.match(/const VAC_MODS=\/\*MODS\*\/([\s\S]*?)\/\*MODS\*\//); return JSON.parse(m[1]); }, app);
    assert.ok(/const CFG_EMB=\/\*CFG\*\/\{/.test(mods.op) && /Meu Turno/.test(mods.op), 'módulo Operação = Meu Turno configurado');
    assert.ok(/const CFG_EMB=\/\*CFG\*\/\{/.test(mods.man) && /Manutenção/.test(mods.man), 'módulo Manutenção configurado');
    assert.ok(mods.meta.linha && mods.meta.cadRev != null, 'linha e revisão do cadastro');
    console.log(`ok Administração gera Linha.html (${Math.round(app.length / 1024)} KB) com Operação e Manutenção configurados (cadastro rev ${mods.meta.cadRev})`);

    // no celular
    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept());
    await m.addInitScript(() => (window.VAC_TUDO = true)); // Operação numa tela só (as etapas têm teste próprio: mt-etapas)
    await m.goto(base + '/Linha.html');
    await m.locator('[data-m="op"]').waitFor(); assert.equal(await m.locator('[data-m]').count(), 5, 'escolha entre Operação, Manutenção, Gestão, Checklist e formulários (4º botão, 18/12/2026) e Cadastro (5º, Entrega 5a)'); assert.ok(!(await m.locator('[data-m="ges"]').isDisabled()), 'Gestão sempre ligada');
    const cadVer = async p => { await p.click('#ver'); await p.locator('#bkm #verT').waitFor(); const t = await p.locator('#bkm .vinfo').innerText(); await p.click('#verFecha'); return t; };   // 2.46.0 · LINHA-INICIO: cadastro na folha "Sobre a versão"
    assert.match(await cadVer(m), /Cadastro\s+\d\d\/\d\d\/\d{4} · rev \d+/);
    // 2.17.0 · menu B ajustada (14/12/2026): lista grande, um módulo por linha com faixa de cor da paleta BD; Gestão com ícone de KPI subindo; separador "Dia e dados" antes de Dados e envio
    const L = await m.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)), bs = [...document.querySelectorAll('.mods2 [data-m]')].map(b => b.getBoundingClientRect()), sep = document.querySelector('.sep'), dd = document.getElementById('dados');
      return { larg: bs.map(r => Math.round(r.width)), x: bs.map(r => Math.round(r.left)), op: c('[data-m="op"]').borderLeftColor, man: c('[data-m="man"]').borderLeftColor, ges: c('[data-m="ges"]').borderLeftColor, kpi: !!document.querySelector('[data-m="ges"] i svg.kpi'), sep: sep ? sep.textContent.trim() : '', antes: !!(sep && dd && (sep.compareDocumentPosition(dd) & 4)), cab: c('.cab').borderBottomColor }; });
    assert.ok(L.x.every(x => x === L.x[0]) && L.larg.every(w => w === L.larg[0]), 'um módulo por linha, mesma largura: ' + JSON.stringify(L));
    assert.deepEqual([L.op, L.man, L.ges], ['rgb(4, 78, 215)', 'rgb(255, 110, 0)', 'rgb(25, 122, 74)'], 'faixas na paleta BD (azul, laranja, verde)');
    assert.ok(L.kpi, 'Gestão com ícone de gráfico de KPI'); assert.match(L.sep, /Dia e dados/i); assert.ok(L.antes, 'separador antes de Dados e envio');
    assert.equal(L.cab, 'rgb(255, 110, 0)', 'linha do cabeçalho laranja BD');
    console.log('ok menu B ajustada: lista grande com faixas BD, KPI na Gestão e separador Dia e dados');
    await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    assert.equal(await m.locator('#trocaMod').count(), 1, 'Operação mostra Trocar de módulo');
    await m.click('#lancar'); await m.waitForSelector('[data-real]'); await m.fill('[data-real="0"]', '50'); await m.locator('[data-real="0"]').dispatchEvent('change');
    await m.goto(base + '/Linha.html'); await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    assert.match(await m.locator('#lancar').innerText(), /Lançar \d\d:\d\d|Continuar meu turno/, 'o turno lançado continua no módulo Operação');
    console.log('ok Operação: abre o Meu Turno configurado, lança e o turno continua depois de reabrir');

    await m.click('#trocaMod'); await m.locator('[data-m="man"]').waitFor();
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor();
    assert.equal(await m.locator('#trocaMod').count(), 0, 'Manutenção não tem mais Trocar de módulo (2.35.0)'); assert.equal(await m.locator('#rotina').count(), 0, 'sem o botão Rotina do dia: o card já abre a mesma tela'); assert.equal(await m.locator('#vacHome').count(), 1, 'barra do Linha com Home ao lado do Voltar');
    { const b = await m.evaluate(() => { const v = document.querySelector('#vacVoltar').getBoundingClientRect(), h = document.querySelector('#vacHome').getBoundingClientRect(); return { vr: Math.round(v.right), hl: Math.round(h.left), hy: Math.round(h.top), vy: Math.round(v.top) }; }); assert.ok(b.hl >= b.vr && Math.abs(b.hy - b.vy) < 6, 'Home logo à direita do Voltar: ' + JSON.stringify(b)); }
    await m.click('#novo'); await m.waitForFunction(() => /^#at\//.test(location.hash));
    await m.evaluate(() => { location.hash = '#inicio'; }); await m.locator('[data-at]').first().waitFor();
    console.log('ok Trocar de módulo volta à escolha (Operação); Manutenção abre com Home, sem Trocar de módulo, e registra um atendimento');

    // os dados de cada módulo ficam separados e continuam
    const dados = await m.evaluate(() => Object.keys(localStorage).filter(k => /^(mt|mm)\./.test(k)).map(k => k.split('.')[0]));
    assert.ok(dados.includes('mt') && dados.includes('mm'), 'dados da Operação (mt.) e da Manutenção (mm.) no mesmo celular');
    await m.click('#vacHome'); await m.click('[data-m="op"]'); await m.locator('#lancar').waitFor();
    assert.match(await m.locator('#lancar').innerText(), /Lançar \d\d:\d\d|Continuar meu turno/);
    console.log('ok dados separados por módulo (mt. e mm.) e preservados ao trocar');

    // abrir direto no último módulo usado (opcional)
    await m.click('#trocaMod'); await m.locator('#lem').check(); await m.click('[data-m="man"]'); await m.locator('#novo').waitFor();
    await m.goto(base + '/Linha.html'); await m.locator('#novo').waitFor({ timeout: 10000 });
    assert.equal(await m.locator('[data-m]').count(), 0, 'com "Abrir direto" marcado, abre no último módulo');
    console.log('ok "Abrir direto no último módulo usado" abre a Manutenção sem passar pela escolha');

    // o modelo do repositório (sem módulos) avisa
    const m2 = await (await browser.newContext({ ...devices['Pixel 7'] })).newPage(); m2.on('pageerror', e => erros.push('modelo: ' + e.message));
    await m2.goto(base + '/Modelo.html'); assert.match(await m2.locator('.aviso').innerText(), /Gere o arquivo pela plataforma/);
    console.log('ok o modelo sem módulos avisa que o app é gerado pela Administração');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
