// Gestão do Linha (Linha 2.15.0, 14/12/2026): 3º módulo do Linha, só leitura. Tela inicial com os cartões do dia (OEE, produção,
// scrap, Waste, paradas, OS, ações, plano), ◀ dia ▶, detalhe por turno e a aba Equipe (turnos e atendimentos de todos). Ausência
// = "—"; verde/vermelho só com meta. Sem Drive configurado, nenhum pedido à internet. Página publicada (scripts/celular-site.mjs)
// e Linha gerado pela Administração têm os 3 módulos. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const SAIDA = path.resolve(__dirname, '../saida'); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-tela-'));
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(site, u === '/' ? 'index.html' : u.slice(1));
    if (!fs.existsSync(f)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', tipos[path.extname(f)] || 'application/octet-stream'); r.end(fs.readFileSync(f)); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [], externos = [];
    const cel = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.instalado', '1'); } catch (e) {} });
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.clock.install({ time: new Date('2026-12-14T09:00:00-03:00') });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push(e.message)); m.on('dialog', d => d.accept());
    await m.goto(base); await m.waitForFunction(() => window.VAC_GESTAO);

    // sem dados: botão Gestão ligado mesmo sem cadastro; tela vazia explica o que fazer
    assert.ok(!(await m.locator('[data-m="ges"]').isDisabled()), 'Gestão não depende do cadastro');
    await m.click('[data-m="ges"]'); await m.locator('#gesVazio').waitFor();
    assert.match(await m.locator('#gesVazio').innerText(), /Receba os indicadores pelo QR da plataforma ou configure o Drive/);
    console.log('ok sem dados: Gestão abre sem cadastro e explica como receber');

    // dados: 13/12 com plataforma (OEE abaixo da meta), 12/12 só com equipe
    await m.evaluate(async () => {
      const T0 = d => d + 'T08:00:00Z';
      await VAC_GESTAO._gravar({ dia: '2026-12-13', plataformaEm: T0('2026-12-14'), estadoEm: T0('2026-12-14'), equipeEm: T0('2026-12-14'),
        plataforma: { oee: 0.71, oeeMeta: 0.75, boa: 1120000, metaOp: 1200000, scrap: 24000, turnos: [{ turno: 'T1', oee: 0.78, oeeMeta: 0.75, boa: 600000, metaOp: 600000, scrap: 10000 }, { turno: 'T2', oee: 0.64, oeeMeta: 0.75, boa: 520000, metaOp: 600000, scrap: 14000 }], paradas: { min: 185, quebras: 2, top: [{ motivo: 'Setup', min: 90 }, { motivo: 'Falha', min: 60 }] } },
        estado: { waste: { per: '2026-12', valor: 4300.5, meta: 5000, tipo: 'muv' }, os: { abertas: 6, urgentes: 2 }, acoes: { abertas: 14, atrasadas: 3 }, plano: { mes: '2026-12', atual: 18750000, realizado: 9000000, ritmo: 0.96 } },
        equipe: { mt: [{ id: 't1', d: '2026-12-13', t: 'T1', op: 'Ana', opId: '9001', s: [['06:00', '07:00', 50], ['07:00', '08:00', 52]], p: [['06:00', 12, 'S1', 'Setup', 'EQ1', 'Seladora', '']], st: 300, f: true }], mm: [{ id: 'a1', eq: 'EQ1', eqn: 'Seladora', ini: '2026-12-13T06:10', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva' }], rt: [] } });
      await VAC_GESTAO._gravar({ dia: '2026-12-12', equipeEm: T0('2026-12-13'), equipe: { mt: [{ id: 't0', d: '2026-12-12', t: 'T3', op: 'Bia', opId: '9003', s: [['22:00', '23:00', 40]], p: [], f: true }], mm: [], rt: [] } });
      localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-12-14T10:42:00Z', origem: 'qr' })); localStorage.setItem('linha.gestao.linha', 'Linha Fictícia');
    });
    await m.evaluate(() => VAC_LINHA.trocar()); await m.waitForFunction(() => window.VAC_GESTAO); await m.click('[data-m="ges"]'); await m.locator('[data-card="oee"]').waitFor();
    const cab = await m.locator('header').first().innerText();
    assert.match(cab, /INDICADORES/); assert.doesNotMatch(cab, /GESTÃO/, '2.42.0: o título fala a mesma língua do menu (Indicadores)'); assert.match(cab, /Linha Fictícia/); assert.match(cab, /dados até 13\/12/); assert.match(cab, /Atualizado .*(QR)/);
    const card = async k => ({ t: (await m.locator(`[data-card="${k}"]`).innerText()).replace(/\s+/g, ' '), c: await m.locator(`[data-card="${k}"]`).getAttribute('class') });
    const oee = await card('oee'); assert.match(oee.t, /71%/); assert.match(oee.t, /meta 75%/); assert.match(oee.c, /ruim/);
    const prod = await card('prod'); assert.match(prod.t, /1\.120\.000/); assert.match(prod.t, /1\.200\.000/); assert.match(prod.c, /ruim/);
    const sc = await card('scrap'); assert.match(sc.t, /2,1%/);   // 24.000 ÷ (1.120.000 + 24.000)
    const wa = await card('waste'); assert.match(wa.t, /R\$\s?4\.300,50 MUV total do mês · meta R\$\s?5\.000,00/, 'o valor é o total do mês em R$, não por milhão · ' + wa.t); assert.match(wa.c, /bom/); assert.match((await card('par')).t, /185 min.*Setup/);
    assert.match((await card('os')).t, /6.*2 urgentes/); assert.match((await card('acoes')).t, /14.*3 atrasadas/); assert.match((await card('plano')).t, /9\.000\.000.*18\.750\.000.*ritmo 96%/);
    await m.screenshot({ path: path.join(SAIDA, 'gestao-inicio.png'), fullPage: true });
    console.log('ok tela inicial: OEE 71% (meta 75%, vermelho), produção, scrap 2,1%, Waste, paradas, OS, ações e plano (realizado × plano, ritmo)');

    // MUV igual à meta, com sobra menor que um centavo na meta: dentro; um centavo acima: fora (WASTE-LEITURA)
    for (const [meta, cor, h] of [[4300.4999999, /bom/, '09'], [4300.49, /ruim/, '10'], [5000, /bom/, '11']]) {
      await m.evaluate(async ([meta, h]) => VAC_GESTAO._gravar({ dia: '2026-12-13', estadoEm: `2026-12-14T${h}:00:00Z`, estado: { waste: { per: '2026-12', valor: 4300.5, meta, tipo: 'muv' }, os: { abertas: 6, urgentes: 2 }, acoes: { abertas: 14, atrasadas: 3 }, plano: { mes: '2026-12', atual: 18750000, realizado: 9000000, ritmo: 0.96 } } }), [meta, h]);
      await m.evaluate(() => VAC_LINHA.trocar()); await m.waitForFunction(() => window.VAC_GESTAO); await m.click('[data-m="ges"]'); await m.locator('[data-card="waste"]').waitFor(); const w = await card('waste'); assert.match(w.c, cor, 'meta ' + meta + ' · ' + w.t);
    }
    console.log('ok Waste igual à meta: verde; um centavo acima: vermelho');

    // detalhe por turno
    await m.click('[data-card="oee"]'); const det = await m.locator('#gesDet').innerText();
    assert.match(det, /T1[\s\S]*78%/); assert.match(det, /T2[\s\S]*64%/); await m.click('#gesDetFecha');
    // ◀ 12/12: só equipe → cartões "—" sem cor, Equipe com o turno
    await m.click('#gesAnt'); await m.waitForFunction(() => /12\/12/.test(document.querySelector('#gesDia').textContent));
    const o12 = await card('oee'); assert.match(o12.t, /—/); assert.doesNotMatch(o12.c, /bom|ruim/);
    assert.doesNotMatch(await m.locator('main').innerText(), /NaN|undefined|null/);
    await m.click('#gesTabEquipe'); const eq12 = await m.locator('#gesEquipe').innerText(); assert.match(eq12, /Bia/); assert.match(eq12, /T3/);
    await m.click('#gesProx'); await m.waitForFunction(() => /13\/12/.test(document.querySelector('#gesDia').textContent));
    const eq13 = await m.locator('#gesEquipe').innerText(); assert.match(eq13, /Ana/); assert.match(eq13, /102/); assert.match(eq13, /João/); assert.match(eq13, /Seladora/);
    await m.screenshot({ path: path.join(SAIDA, 'gestao-equipe.png'), fullPage: true });
    console.log('ok detalhe por turno; ◀ ▶ trocam o dia; dia só com equipe: cartões "—" sem cor; Equipe mostra turnos e atendimentos');

    // sem Drive configurado, oferecer configuração e QR sem tentar sincronizar
    await m.click('#gesTabResumo'); assert.equal(await m.locator('#gesAtu').count(), 0);
    assert.equal(await m.innerText('#gesQr'), 'Receber por QR');
    await m.click('#gesCfg'); await m.waitForSelector('#gcUrl');
    assert.deepEqual(externos, [], 'sem pedido à internet');
    console.log('ok sem Drive: configuração e QR sem pedir nada à internet');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(site, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
