// Gestão consulta completa (Linha 2.20.0, 15/12/2026): tudo o que foi lançado abre a ficha completa, só leitura.
// Equipe: turno (operador com ID, hora a hora, paradas, scrap, observação), atendimento (técnico com ID, tipo, OSM, modo de falha,
// causa, ação, peças, observação) e rotina. Resumo: Paradas e OS abrem a lista do dia; cada item abre a ficha por cima e o Voltar
// fecha uma camada por vez. Aba Histórico: 7/30/90 dias, tipo, busca, agrupado por dia. Ausência = "—". Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const SAIDA = path.resolve(__dirname, '../saida'); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'ges-cons-'));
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
    await m.goto(base); await m.waitForFunction(() => window.VAC_GESTAO); await m.click('[data-m="ges"]'); await m.locator('#gesVazio').waitFor();
    await m.evaluate(async () => {
      const T0 = d => d + 'T08:00:00Z';
      await VAC_GESTAO._gravar({ dia: '2026-12-13', plataformaEm: T0('2026-12-14'), estadoEm: T0('2026-12-14'), equipeEm: T0('2026-12-14'),
        plataforma: { oee: 0.71, oeeMeta: 0.75, boa: 1120000, metaOp: 1200000, scrap: 24000, turnos: [{ turno: 'T1', oee: 0.78, oeeMeta: 0.75, boa: 600000, metaOp: 600000, scrap: 10000 }], paradas: { min: 185, quebras: 2, top: [{ motivo: 'Setup', min: 90 }] } },
        estado: { os: { abertas: 6, urgentes: 2 } },
        equipe: {
          mt: [{ id: 't1', d: '2026-12-13', t: 'T1', o: '4500123', l: 'L77', op: 'Ana', opId: '9001', u: 'mil', s: [['06:00', '07:00', 50], ['07:00', '08:00', null]], p: [['06:00', 12, 'S1', 'Setup', 'EQ1', 'Seladora', 'troca de bobina']], st: 300, sq: [['EQ1', 'Seladora', 300]], n: 'Linha estável após setup', f: true, editadoEm: '2026-12-13T14:05:00Z' }],
          mm: [{ id: 'a1', eq: 'EQ1', eqn: 'Seladora', ini: '2026-12-13T06:10', fim: '2026-12-13T06:55', dur: 45, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'corretiva', osm: '700123', mfn: 'Desgaste', sint: 'Vazamento de vácuo', causa: 'Anel gasto', acao: 'Troca do anel', pecas: ['Anel O-ring 20mm'], obs: 'Testado 3 ciclos', fotos: [{ etq: 'F1', leg: 'antes' }] }],
          rt: [{ id: 'r1', d: '2026-12-13', tec: 'João', tecId: '9002', tot: 60, fechada: true, l: [{ eq: 'EQ1', eqn: 'Seladora', tipo: 'preventiva', min: 60 }] }] } });
      await VAC_GESTAO._gravar({ dia: '2026-12-12', equipeEm: T0('2026-12-13'), equipe: { mt: [{ id: 't0', d: '2026-12-12', t: 'T3', op: 'Bia', opId: '9003', s: [['22:00', '23:00', 40]], p: [], f: true }], mm: [], rt: [] } });
      await VAC_GESTAO._gravar({ dia: '2026-11-30', equipeEm: T0('2026-12-01'), equipe: { mt: [], mm: [{ id: 'a0', eq: 'EQ2', eqn: 'Rotuladora', ini: '2026-11-30T10:00', sit: 'pendente', tec: 'Caio', tipo: 'corretiva' }], rt: [] } });
      localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-12-14T10:42:00Z', origem: 'qr' }));
    });
    await m.evaluate(() => VAC_LINHA.trocar()); await m.waitForFunction(() => window.VAC_GESTAO); await m.click('[data-m="ges"]'); await m.locator('[data-card="oee"]').waitFor();
    const camadas = () => m.locator('[aria-modal="true"]').count();
    const voltar = async () => { await m.evaluate(() => VAC_LINHA.voltar()); await m.waitForTimeout(50); };

    // Equipe → ficha do turno
    await m.click('#gesTabEquipe'); await m.click('[data-ficha="mt:t1"]'); await m.locator('#gesFicha').waitFor();
    let f = await m.locator('#gesFicha').innerText();
    for (const t of [/Ana/, /ID 9001/, /T1/, /4500123/, /L77/, /06:00[\s\S]*50/, /07:00[\s\S]*—/, /Setup/, /Seladora/, /12/, /troca de bobina/, /300/, /Linha estável após setup/, /Fechado/i]) assert.match(f, t);
    assert.doesNotMatch(f, /NaN|undefined|null/);
    await m.screenshot({ path: path.join(SAIDA, 'gestao-ficha-turno.png') });
    await voltar(); assert.equal(await camadas(), 0, 'Voltar fecha a ficha'); assert.ok(await m.locator('#gesEquipe').isVisible(), 'continua na Equipe');
    console.log('ok ficha do turno: operador com ID, ordem, lote, hora a hora (sem valor = —), paradas, scrap, observação; Voltar fecha');

    // Equipe → ficha do atendimento e da rotina
    await m.click('[data-ficha="mm:a1"]'); f = await m.locator('#gesFicha').innerText();
    for (const t of [/João/, /ID 9002/, /corretiva/i, /45 min/, /700123/, /Desgaste/, /Vazamento de vácuo/, /Anel gasto/, /Troca do anel/, /Anel O-ring 20mm/, /Testado 3 ciclos/, /06:10/, /06:55/, /1 foto/]) assert.match(f, t);
    await m.screenshot({ path: path.join(SAIDA, 'gestao-ficha-atendimento.png') });
    await m.click('#gesFichaFecha'); assert.equal(await camadas(), 0);
    await m.click('[data-ficha="rt:r1"]'); f = await m.locator('#gesFicha').innerText();
    for (const t of [/João/, /60 min/, /Seladora/, /preventiva/i]) assert.match(f, t);
    await voltar();
    console.log('ok ficha do atendimento (técnico com ID, OSM, modo de falha, causa, ação, peças, fotos) e da rotina');

    // Resumo: Paradas → lista do dia → ficha por cima; Voltar fecha uma camada por vez
    await m.click('#gesTabResumo'); await m.click('[data-card="par"]'); await m.locator('#gesDet').waitFor();
    const lp = await m.locator('#gesDet').innerText(); assert.match(lp, /Setup[\s\S]*90/); assert.match(lp, /Seladora · Setup/); assert.match(lp, /T1 · 06:00 · Ana/);
    await m.click('#gesDet [data-ficha="mt:t1"]'); await m.locator('#gesFicha').waitFor(); assert.equal(await camadas(), 2);
    await voltar(); assert.equal(await camadas(), 1, 'Voltar fecha só a ficha'); assert.ok(await m.locator('#gesDet').isVisible());
    await voltar(); assert.equal(await camadas(), 0);
    await m.click('[data-card="os"]'); const lo = await m.locator('#gesDet').innerText(); assert.match(lo, /Atendimentos/); assert.match(lo, /Seladora/); assert.match(lo, /João/);
    await m.click('#gesDetFecha');
    console.log('ok Paradas e OS abrem a lista do dia; item abre a ficha; Voltar fecha uma camada por vez');

    // Histórico: 30 dias por padrão, agrupado por dia; filtros de período, tipo e busca
    await m.click('#gesTabHist'); await m.locator('#gesHist').waitFor();
    let h = await m.locator('#gesHist').innerText();
    assert.match(h, /13\/12[\s\S]*12\/12[\s\S]*30\/11/); assert.match(h, /Ana/); assert.match(h, /Bia/); assert.match(h, /Caio/);
    await m.screenshot({ path: path.join(SAIDA, 'gestao-historico.png'), fullPage: true });
    await m.click('[data-per="7"]'); h = await m.locator('#gesHist').innerText(); assert.doesNotMatch(h, /Caio/); assert.match(h, /Bia/);
    await m.click('[data-tipo="mm"]'); h = await m.locator('#gesHist').innerText(); assert.match(h, /João/); assert.doesNotMatch(h, /Ana|Bia/);
    await m.click('[data-tipo="tudo"]'); await m.fill('#gesBusca', 'bia'); await m.waitForTimeout(50);
    h = await m.locator('#gesHist').innerText(); assert.match(h, /Bia/); assert.doesNotMatch(h, /Ana|João/);
    await m.click('#gesHist [data-ficha="mt:t0"]'); assert.match(await m.locator('#gesFicha').innerText(), /ID 9003/); await voltar();
    assert.equal(await m.inputValue('#gesBusca'), 'bia', 'busca continua depois de fechar a ficha');
    await m.fill('#gesBusca', 'zzz'); await m.waitForTimeout(50); assert.match(await m.locator('#gesHist').innerText(), /Nada encontrado/);
    console.log('ok Histórico: agrupado por dia, 7/30/90 dias, tipo, busca; item abre a ficha');

    assert.doesNotMatch(await m.locator('main').innerText(), /NaN|undefined/);
    assert.deepEqual(externos, [], 'sem pedido à internet'); assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); fs.rmSync(site, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exit(1); });
