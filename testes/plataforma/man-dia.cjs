// Manutenção 2.14.0 (plataforma 3.2.76) · Tempo do dia, agenda e histórico (pedido do responsável, 14/12/2026). Dados fictícios. Prova:
//  D1. tempo do dia = linhas da Rotina + atendimentos do dia deste técnico; atendimento ligado à Rotina conta uma vez; cartão no Início;
//  D2. Rotina: "Começou às" sugere o fim do último bloco e grava `ini`; 2.42.0: a Rotina registra só fora da máquina, com hora obrigatória (sem hora não cria);
//      o pacote para a plataforma não leva `ini` nas linhas na máquina e leva nas de fora da máquina, como antes;
//  D3. agenda em ordem com "Livre" entre blocos; tocar no livre sugere início e minutos;
//  D4. Histórico › Resumo: atendimentos, horas e pendentes do período; yamazumi por dia;
//  D5. Histórico › Calendário: filtro por tipo deixa em cinza o dia trabalhado sem aquele tipo; tocar no dia mostra o que foi feito e o total.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [], rev: 3 };
const at = (id, d, i, f, tipo, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ2', mf: 'M1', mfTxt: '', parou: false, ini: d + 'T' + i, fim: f ? d + 'T' + f : '', sint: 'x', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo, cond: 'linha', criadoEm: d + 'T09:00:00Z', enviado: false, ...o });
const ATS = [at('a1', '2026-12-08', '06:10', '06:50', 'corretiva'), at('a2', '2026-12-08', '13:00', '14:00', 'emergencia', { sit: 'pendente' }), at('a3', '2026-12-05', '07:00', '09:00', 'corretiva'), at('m1', '2026-12-08', '07:00', '08:00', 'corretiva', { tec: 'Maria' })];
const ROT = [{ id: 'r8', data: '2026-12-08', tec: 'João', tecId: '', linhas: [{ id: 'l1', eq: 'EQ1', eqn: '', tipo: 'preventiva', min: 60, ini: '07:00' }, { id: 'l2', eq: 'EQ2', eqn: '', tipo: 'corretiva', min: 40, atId: 'a1' }], fechada: false, enviado: false },
  { id: 'r4', data: '2026-12-04', tec: 'João', tecId: '', linhas: [{ id: 'l3', eq: 'EQ1', eqn: '', tipo: 'preventiva', min: 240, ini: '06:00' }], fechada: true, enviado: false }];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
    await ctx.addInitScript(([c, a, r]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(c)); localStorage.setItem('mm.atend', JSON.stringify(a)); localStorage.setItem('mm.rotinas', JSON.stringify(r)); localStorage.setItem('mm.tec', JSON.stringify('João')); localStorage.setItem('linha.backup', JSON.stringify({ url: '', token: '', ap: '' })); } }, [CFG, ATS, ROT]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    await p.goto(base + '/'); await p.waitForSelector('#rotCard');
    const rr = () => p.evaluate(() => JSON.parse(localStorage.getItem('mm.rotinas')).find(x => x.data === '2026-12-08'));

    // D1
    const d1 = await p.evaluate(() => { const L = diaItens('2026-12-08'); return { n: L.length, tot: diaTotal(L), k: L.map(x => x.k + ':' + x.id), t: diaTipos(L) }; });
    assert.equal(d1.tot, 160, '60 (rotina) + 40 (linha com a1, uma vez só) + 60 (a2 fora da rotina); o de Maria fica de fora');
    assert.deepEqual(d1.k, ['r:l2', 'r:l1', 'a:a2'], 'em ordem de início; a1 vem pela linha da rotina');
    assert.deepEqual(d1.t, { corretiva: 40, preventiva: 60, emergencia: 60 });
    assert.match(await p.locator('#rotCard').innerText(), /2h40[\s\S]*de 8h/); assert.match(await p.locator('#rotCard .dleg').innerText(), /Livre\s*5h20/);
    ok('D1 tempo do dia soma rotina + atendimentos do técnico, sem contar duas vezes; cartão no Início');

    // D2
    await p.click('#rotCard'); await p.waitForSelector('#rIni');
    assert.equal(await p.inputValue('#rIni'), '14:00', 'sugere o fim do último bloco (a2 até 14:00)');
    await p.click('[data-rcat="limpeza"]'); await p.click('[data-rm="30"]');
    let r = await rr(); assert.equal(r.linhas[2].ini, '14:00'); assert.equal(r.linhas[2].min, 30);
    assert.equal(await p.inputValue('#rIni'), '14:30', 'a próxima sugestão é o fim do bloco novo');
    await p.click('[data-rcat="treino"]'); await p.fill('#rIni', ''); await p.click('[data-rm="45"]');
    assert.match(await p.locator('.toast').last().innerText(), /hora/); assert.equal((await rr()).linhas.length, 3, 'sem hora não cria');
    await p.fill('#rIni', '15:15'); await p.click('[data-rm="45"]');
    r = await rr(); assert.equal(r.linhas[3].ini, '15:15');
    const pk = await p.evaluate(() => MM.pacoteRotina(ROT.find(x => x.id === 'r8'), CFG));
    assert.ok(pk.l.filter(l => !l.cat).every(l => !('ini' in l)) && pk.l.filter(l => l.cat).every(l => l.ini), 'o pacote para a plataforma não muda'); assert.equal(pk.tot, 175);
    ok('D2 Começou às sugere o fim do último bloco e grava ini; sem hora não cria; pacote como antes');

    // D3
    const ag = await p.locator('#ragenda .agl .h').allInnerTexts();
    assert.deepEqual(ag, ['06:10', '06:50', '07:00', '08:00', '13:00', '14:00', '14:30', '15:15'], 'blocos e livres em ordem');
    assert.match(await p.locator('[data-glv="480:300"]').innerText(), /Livre · 5h/);
    await p.click('[data-glv="410:10"]'); assert.equal(await p.inputValue('#rIni'), '06:50'); assert.equal(await p.locator('[data-rm="10"].on').count(), 1, 'sugere os minutos do livre');
    await p.click('[data-rcat="almox"]'); await p.click('[data-rm="10"]');
    r = await rr(); assert.deepEqual([r.linhas[4].ini, r.linhas[4].min], ['06:50', 10]); assert.equal(await p.locator('[data-glv^="410:"]').count(), 0, 'o livre some depois de preenchido');
    assert.match(await p.locator('.rtot').innerText(), /4h05 registrados de 8h/);
    ok('D3 agenda em ordem com Livre entre blocos; tocar no livre sugere início e minutos');

    // D4
    await p.goto(base + '/#hist'); await p.waitForSelector('.kpis');
    assert.deepEqual(await p.locator('.kpis b').allInnerTexts(), ['3', '10h05', '1'], '7 dias: 3 atendimentos de João; horas 4h05 (dia 8) + 2h (dia 5) + 4h (dia 4); 1 pendente');
    assert.equal(await p.locator('#hyam .ycol').count(), 7);
    ok('D4 Resumo: atendimentos, horas e pendentes do período; yamazumi com 7 dias');

    // D5
    await p.click('[data-hab="cal"]'); await p.waitForSelector('.cal'); await p.click('[data-htp="corretiva"]');
    assert.equal(await p.locator('[data-hdia="2026-12-04"].cz').count(), 1, 'dia 4 teve só preventiva: cinza');
    assert.equal(await p.locator('[data-hdia="2026-12-05"].cz').count(), 0);
    await p.click('[data-hdia="2026-12-05"]'); assert.match(await p.locator('#hdet h2').innerText(), /05\/12\/2026 · Corretiva 2h/);
    await p.click('[data-htp="todos"]'); assert.equal(await p.locator('.cdia.cz').count(), 0);
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('D5 Calendário: filtro por tipo deixa em cinza o dia sem ele; tocar no dia mostra o total; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
