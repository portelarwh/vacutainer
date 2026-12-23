// Passagem de turno na Manutenção (Linha 2.21.0, 15/12/2026): na tela inicial, o técnico vê o que o outro turno fez nas últimas 24 h,
// só leitura, com os dados da Gestão (Drive): atendimentos e rotinas dos colegas (os dele ficam de fora, comparação pelo ID) e a
// produção/paradas da Operação. Pendente primeiro. Toque abre a ficha; o Voltar fecha a ficha. Sem dados: diz como ligar. Dados fictícios.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const SAIDA = path.resolve(__dirname, '../saida'); fs.mkdirSync(SAIDA, { recursive: true });
(async () => {
  let app = '';
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.startsWith('/Linha') ? app : html); });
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
    const [dl] = await Promise.all([page.waitForEvent('download'), f.click('#linhaGerar')]); app = fs.readFileSync(await dl.path(), 'utf8');

    const cel = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await cel.addInitScript(() => { try { localStorage.setItem('linha.eu.depois', '1'); } catch (e) {} }); // "Quem usa este celular?" respondida com Agora não (teste próprio: celular-perfis)
    await cel.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await cel.clock.install({ time: new Date('2026-11-20T10:20:00-03:00') });
    const m = await cel.newPage(); m.on('pageerror', e => erros.push('celular: ' + e.message)); m.on('dialog', d => d.accept());
    await m.goto(base + '/Linha.html'); await m.locator('[data-m="man"]').waitFor();

    // sem dados da Gestão: diz como ligar
    await m.click('[data-m="man"]'); await m.locator('#novo').waitFor(); await m.locator('#ttAnt').waitFor();
    assert.match(await m.locator('#ttAnt').innerText(), /ligue o Drive nos Indicadores/);
    console.log('ok sem dados: o cartão diz como ver o outro turno');

    await m.evaluate(async () => {
      localStorage.setItem('mm.tec', JSON.stringify('João')); localStorage.setItem('mm.tecId', JSON.stringify('9002'));
      await VAC_GESTAO._gravar({ dia: '2026-11-20', equipeEm: '2026-11-20T11:00:00Z', equipe: {
        mt: [{ id: 't3', d: '2026-11-20', t: 'T3', op: 'Bia', opId: '9003', u: 'mil', s: [['22:00', '23:00', 40], ['23:00', '00:00', 45]], p: [['22:00', 15, 'F1', 'Falha', 'EQ1', 'Seladora', 'trava do selo']], st: 120, f: true }],
        mm: [{ id: 'a1', eq: 'EQ2', eqn: 'Rotuladora', ini: '2026-11-20T03:10', sit: 'pendente', tec: 'Caio', tecId: '9004', tipo: 'corretiva', causa: 'Rolamento', motivoPend: 'aguarda peça', obs: 'Rodando devagar' },
             { id: 'a3', eq: 'EQ3', eqn: 'Montadora', ini: '2026-11-20T01:00', fim: '2026-11-20T01:30', dur: 30, sit: 'concluida', tec: 'Caio', tecId: '9004', tipo: 'corretiva' },
             { id: 'a2', eq: 'EQ4', eqn: 'Envasadora', ini: '2026-11-20T07:00', dur: 20, sit: 'concluida', tec: 'João', tecId: '9002', tipo: 'preventiva' }],
        rt: [{ id: 'r1', d: '2026-11-20', tec: 'Caio', tecId: '9004', tot: 120, fechada: true, l: [{ eq: 'EQ2', eqn: 'Rotuladora', tipo: 'corretiva', min: 120 }] }] } });
      await VAC_GESTAO._gravar({ dia: '2026-11-18', equipeEm: '2026-11-18T11:00:00Z', equipe: { mt: [], mm: [{ id: 'a0', eq: 'EQ5', eqn: 'Velha', ini: '2026-11-18T03:00', sit: 'concluida', tec: 'Caio', tecId: '9004' }], rt: [] } });
      localStorage.setItem('linha.gestao.at', JSON.stringify({ em: '2026-11-20T12:00:00Z', origem: 'drive' }));
    });
    await m.evaluate(() => VAC_LINHA.trocar()); await m.click('[data-m="man"]'); await m.locator('#ttAnt [data-pt]').first().waitFor();
    const t = await m.locator('#ttAnt').innerText();
    for (const r of [/Últimos atendimentos da equipe/i, /T3 · Bia/, /85/, /15 min/, /Rotuladora/, /Caio/, /pendente/i, /Montadora/, /120 min|2h/, /Só leitura/, /Drive/]) assert.match(t, r);
    assert.doesNotMatch(t, /Envasadora/, 'o meu atendimento fica de fora (pelo ID)'); assert.doesNotMatch(t, /Velha/, 'mais de 24 h fica de fora');
    assert.doesNotMatch(t, /NaN|undefined|null/);
    const ordem = await m.locator('#ttAnt [data-pt^="mm:"]').evaluateAll(b => b.map(x => x.dataset.pt)); assert.deepEqual(ordem, ['mm:a1', 'mm:a3'], 'pendente primeiro');
    // Linha 2.35.0: Equipe e Histórico lado a lado; a equipe vem DEPOIS dos meus atendimentos; título recolhe; pendência em vermelho leve; sem Rotina do dia nem Trocar de módulo
    const lay = await m.evaluate(() => { const r = id => document.querySelector(id).getBoundingClientRect(), e = r('#eqBt'), h = r('#histBt'), cards = [...document.querySelectorAll('main .card')], at = cards.findIndex(c => /^\s*Atendimentos/.test((c.querySelector('h2') || {}).textContent || '')), tt = cards.findIndex(c => c.id === 'ttAnt');
      const x = document.createElement('button'); x.className = 'btn blk pdlinha'; document.body.appendChild(x); const cor = getComputedStyle(x).borderTopColor; x.remove(); const y = document.createElement('i'); y.style.color = 'var(--crit)'; document.body.appendChild(y); const ref = getComputedStyle(y).color; y.remove();
      return { mesmaLinha: Math.abs(e.top - h.top) < 4, ladoALado: e.right <= h.left, at, tt, cor, ref, rotina: document.querySelectorAll('#rotina').length, troca: document.querySelectorAll('#trocaMod').length }; });
    assert.ok(lay.mesmaLinha && lay.ladoALado, 'Equipe e Histórico lado a lado'); assert.ok(lay.at >= 0 && lay.tt > lay.at, 'Últimos atendimentos da equipe vem depois dos meus atendimentos: ' + JSON.stringify(lay));
    assert.equal(lay.cor, lay.ref, 'pendência em vermelho (a cor de crítico do tema, hoje ' + lay.ref + ')'); assert.equal(lay.rotina + lay.troca, 0, 'sem botão Rotina do dia nem Trocar de módulo');
    assert.ok(await m.locator('#ttAnt [data-pt]').first().isVisible()); await m.click('#ttAnt .ptcab');
    assert.ok(await m.locator('#ttAnt.rec').count() === 1 && !(await m.locator('#ttAnt [data-pt]').first().isVisible()) && await m.locator('#ttAnt .ptcab').isVisible(), 'tocar no título recolhe o card e deixa só o título');
    assert.equal(await m.evaluate(() => localStorage.getItem('mm.ptRec')), 'true', 'o estado recolhido fica neste celular');
    await m.evaluate(() => VAC_LINHA.trocar()); await m.click('[data-m="man"]'); await m.locator('#ttAnt.rec .ptcab').waitFor(); assert.ok(!(await m.locator('#ttAnt [data-pt]').first().isVisible()), 'continua recolhido depois de reabrir');
    await m.click('#ttAnt .ptcab'); await m.locator('#ttAnt [data-pt]').first().waitFor(); assert.equal(await m.locator('#ttAnt.rec').count(), 0, 'tocar de novo abre');
    console.log('ok Linha 2.35.0: Equipe e Histórico lado a lado, equipe abaixo dos meus atendimentos, título recolhe e lembra, pendência em vermelho');
    await m.screenshot({ path: path.join(SAIDA, 'man-passagem.png'), fullPage: true });
    console.log('ok passagem: turno da Operação (produção, paradas), atendimentos e rotina dos colegas; pendente primeiro; o meu e o antigo ficam de fora');

    await m.click('[data-pt="mm:a1"]'); await m.locator('#ptFicha').waitFor(); const fa = await m.locator('#ptFicha').innerText();
    for (const r of [/Caio · ID 9004/, /aguarda peça/, /Rolamento/, /Rodando devagar/, /Rotuladora/]) assert.match(fa, r);
    await m.evaluate(() => VAC_LINHA.voltar()); await m.waitForTimeout(100); assert.equal(await m.locator('#ptFicha').count(), 0, 'Voltar fecha a ficha'); assert.ok(await m.locator('#novo').isVisible());
    await m.click('[data-pt="mt:t3"]'); const ft = await m.locator('#ptFicha').innerText(); for (const r of [/Bia · ID 9003/, /Seladora/, /Falha/, /trava do selo/, /22:00/]) assert.match(ft, r);
    await m.click('#ptFecha'); assert.equal(await m.locator('#ptFicha').count(), 0);
    console.log('ok toque abre a ficha (pendência, causa, observação; paradas do turno); Voltar/Fechar fecham');
    assert.deepEqual(externos, [], 'sem internet'); assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
