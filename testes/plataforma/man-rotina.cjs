// Manutenção 2.7.0 (plataforma 3.2.65) · Rotina do dia (pedido do responsável, 11/12/2026): resumo macro do turno do técnico, sem foto nem detalhe.
// Cada linha = onde atuou (equipamento ou Geral) + tipo (Emergência, Corretiva, Preventiva, Melhoria, Outros) + minutos. Dados fictícios. Prova:
//  R1. botão Rotina na tela inicial; 2.42.0 (pedido do responsável, 21/12/2026): a Rotina registra só fora da máquina (sem tipo nem equipamento);
//      "Foi na máquina?" abre um atendimento novo; as linhas "na máquina" gravadas antes continuam na lista, editáveis, e vão à plataforma como antes;
//  R2. o botão redondo da linha troca o tipo (cor) em ciclo; − e + mexem de 15 em 15 min (mínimo 15); × apaga e Desfazer devolve;
//  R3. "Outro…" aceita minutos (na atividade fora da máquina); atendimento do dia entra pela lista "+ Rotina" (liga atId, tipo e duração do atendimento) e sai da lista;
//  R4. resumo: total e por tipo; Fechar trava a edição, Reabrir libera; navegar para o dia anterior e voltar;
//  R5. pacote `rotina` (v1): só linhas com minutos > 0, nome do equipamento do cadastro, total; rotinaPronta = fechada ou de dia que já passou;
//  R6. backup (avulso): leva rotina fechada de hoje e a aberta de ontem; a aberta de hoje fica de fora e conta como item aberto;
//  R7. WhatsApp: texto com total, tipos e linhas; sem erro de JavaScript e sem pedido externo.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [], rev: 3 };
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ2', mf: 'M1', mfTxt: '', parou: false, ini: '2026-12-08T06:10', fim: '2026-12-08T06:50', sint: 'Falha', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', obs: '', fotos: [], osId: '', tipo: 'corretiva', cond: 'linha', criadoEm: '2026-12-08T09:10:00Z', enviado: false, ...o });
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(app); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port, erros = [], externos = [], pedidos = [];
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await ctx.clock.install({ time: new Date('2026-12-08T16:00:00-03:00') });
    await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); localStorage.setItem('mm.tec', JSON.stringify('João')); localStorage.setItem('linha.backup', JSON.stringify({ url: '', token: '', ap: '' })); } }, [CFG, [at('a1')]]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); const dialogos = []; p.on('dialog', d => { dialogos.push(d.message()); d.accept('20'); });
    await p.goto(base + '/'); await p.waitForSelector('#rotCard');
    const tela = async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('mm.rotinas') || '[]')));
    const rr = () => p.evaluate(() => JSON.parse(localStorage.getItem('mm.rotinas')).find(x => x.data === '2026-12-08'));

    // R1
    await p.click('#rotCard'); await p.waitForSelector('#rReg'); assert.match(await p.textContent('h1'), /Rotina do dia/);
    for (const s of ['#rModo', '#rModoMaq', '#rtipos', '#reSel', '[data-rt]', '[data-re]']) assert.equal(await p.locator(s).count(), 0, s + ': a Rotina não registra mais "na máquina"');
    await p.click('[data-rm="30"]'); assert.match(await p.locator('.toast').first().innerText(), /atividade/); assert.equal((await tela()).length, 0, 'sem atividade não cria');
    // linhas "na máquina" gravadas antes da 2.42.0 (mesmo formato de sempre)
    await p.evaluate(() => { const r = rotGarantir('2026-12-08'); rotMut(r, x => x.linhas.push({ id: 'l1', eq: '', eqn: 'Geral', tipo: 'corretiva', min: 90, ini: '14:30' }, { id: 'l2', eq: 'EQ1', tipo: 'emergencia', min: 45, ini: '15:15' })); render(); });
    let r = await rr(); assert.deepEqual(r.linhas.map(l => [l.eq, l.tipo, l.min]), [['', 'corretiva', 90], ['EQ1', 'emergencia', 45]]); assert.equal(r.tec, 'João');
    assert.equal(await p.locator('.rrow .rdot').count(), 2, 'as linhas antigas aparecem');
    assert.match(await p.textContent('#rNaMaq'), /Foi na máquina\? Abrir atendimento na máquina/);
    ok('R1 a Rotina registra só fora da máquina (sem atividade não cria); linhas "na máquina" antigas aparecem');

    // R2
    await p.evaluate(()=>{ROT[0].linhas[1].min=10});
    await p.click('[data-rmn="'+r.linhas[1].id+'"]');
    assert.equal((await rr()).linhas[1].min,10,'diminuir não eleva um tempo personalizado inferior a 15 min');
    await p.evaluate(()=>{ROT[0].linhas[1].min=45});
    const id1 = r.linhas[1].id;
    await p.click(`[data-rc="${id1}"]`); assert.equal((await rr()).linhas[1].tipo, 'corretiva', 'o botão redondo troca o tipo em ciclo');
    for (let k = 0; k < 4; k++) await p.click(`[data-rc="${id1}"]`); assert.equal((await rr()).linhas[1].tipo, 'emergencia', 'volta ao início depois de cinco toques (Emerg., Corret., Prev., Melhoria, Outros)');
    await p.click(`[data-rmp="${id1}"]`); assert.equal((await rr()).linhas[1].min, 60);
    for (let k = 0; k < 4; k++) await p.click(`[data-rmn="${id1}"]`); assert.equal((await rr()).linhas[1].min, 15, 'mínimo 15 min');
    await p.click(`[data-rx="${id1}"]`); assert.equal((await rr()).linhas.length, 1); await p.click('.toast .tact'); await p.waitForSelector(`[data-rc="${id1}"]`);
    assert.deepEqual((await rr()).linhas.map(l => l.min), [90, 15], 'Desfazer devolve a linha');
    ok('R2 o botão redondo troca o tipo (cor); − e + de 15 em 15 (mínimo 15); × apaga e Desfazer devolve');

    // R3
    await p.click('[data-rcat="oficina"]'); await p.fill('#rIni', '16:00'); await p.click('[data-rm="x"]');
    assert.deepEqual((await rr()).linhas[2].min, 20, '"Outro…" aceita minutos'); assert.deepEqual([(await rr()).linhas[2].tipo, (await rr()).linhas[2].cat, (await rr()).linhas[2].ini], ['outros', 'oficina', '16:00']);
    assert.equal(await p.locator('[data-rat="a1"]').count(), 1, 'atendimento do dia na lista'); await p.click('[data-rat="a1"]');
    const la = (await rr()).linhas[3]; assert.deepEqual([la.eq, la.tipo, la.min, la.atId], ['EQ2', 'corretiva', 40, 'a1'], 'duração, tipo e equipamento vêm do atendimento');
    assert.equal(await p.locator('[data-rat="a1"]').count(), 0, 'o atendimento sai da lista depois de entrar');
    ok('R3 Outro… aceita minutos; atendimento do dia entra pela lista (liga atId) e sai dela');

    // R4
    assert.match(await p.locator('.rtot').innerText(), /2h45 registrados de 8h/); assert.match(await p.locator('.rp.t-corretiva').innerText(), /2h10/);
    dialogos.length = 0; await p.click('#rFechar'); assert.equal((await rr()).fechada, true);
    assert.match(dialogos.join('\n'), /^Antes de fechar a rotina:[\s\S]*⚠ Registrado [^\n]* de 8h[\s\S]*Fechar assim mesmo\?$/, 'Fase 2: lista do que falta antes de fechar a rotina (só aviso)'); assert.equal(await p.locator('#rcats').count(), 0, 'fechada: sem registrar'); assert.ok(await p.locator('[data-rmp]').first().isDisabled());
    await p.click('#rReabrir'); await p.waitForSelector('#rcats'); assert.equal((await rr()).fechada, false);
    await p.click('#rdAnt'); assert.match(await p.textContent('.rdia'), /07\/12\/2026/); assert.equal(await p.locator('.rrow .rdot').count(), 0); await p.click('#rdProx'); assert.equal(await p.locator('.rrow .rdot').count(), 4);
    assert.ok(await p.locator('#rdProx').isDisabled(), 'não passa de hoje');
    ok('R4 resumo (2h45 de 8h, por tipo); Fechar trava e Reabrir libera; dia anterior e volta');

    // R5
    const pk = await p.evaluate(() => { const r = ROT[0]; r.linhas.push({ id: 'z', eq: 'EQ1', tipo: 'outros', min: 0 }); const k = MM.pacoteRotina(r, CFG); const hoje = '2026-12-08'; return { k, aberta: MM.rotPronta(r, hoje), fechada: MM.rotPronta({ ...r, fechada: true }, hoje), ontem: MM.rotPronta({ ...r, data: '2026-12-07' }, hoje), vazia: MM.rotPronta({ id: 'v', data: '2026-12-01', linhas: [] }, hoje) }; });
    assert.equal(pk.k.a, 'rotina'); assert.equal(pk.k.l.length, 4, 'linha com 0 min fica de fora'); assert.equal(pk.k.tot, 165); assert.equal(pk.k.tec, 'João');
    assert.deepEqual(pk.k.l.map(l => l.eqn), ['Geral', 'Seladora 2', 'Oficina e fabricação', 'Encaixadora']); assert.equal(pk.k.l[3].atId, 'a1'); assert.equal(pk.k.cr, 3);
    assert.deepEqual([pk.aberta, pk.fechada, pk.ontem, pk.vazia], [false, true, true, false], 'pronta = fechada ou de dia que já passou; sem linhas nunca');
    ok('R5 pacote rotina v1 (só minutos > 0, nome do cadastro, total); pronta = fechada ou dia passado');

    // R6
    await p.evaluate(() => { const R = ROT; R.push({ id: 'ont', data: '2026-12-07', tec: 'João', tecId: '', linhas: [{ id: 'q', eq: 'EQ1', tipo: 'preventiva', min: 60 }], fechada: false, enviado: false }, { id: 'mar', data: '2026-12-08', tec: 'Maria', tecId: '', linhas: [{ id: 'w', eq: 'EQ1', tipo: 'outros', min: 30 }], fechada: false, enviado: false }); R[0].fechada = true; });
    const bk = await p.evaluate(() => { const c = bkConteudo(); return { rt: c.rt.map(x => x.id).sort(), ign: c.ign, t: bkContar(0, 1, 2), pac: JSON.parse(JSON.stringify(bkPacote().rt.length)) }; });
    assert.equal(bk.rt.length, 2); assert.ok(bk.rt.includes('ont'), 'rotina aberta de ontem entra (o dia passou)'); assert.ok(!bk.rt.includes('mar'), 'rotina aberta de hoje fica de fora');
    assert.equal(bk.ign, 1, 'a aberta de hoje conta como item aberto'); assert.equal(bk.t, '1 atendimento e 2 rotinas'); assert.equal(bk.pac, 2);
    ok('R6 backup leva a rotina fechada e a aberta de dia passado; a aberta de hoje fica de fora');

    // R7
    const tx = await p.evaluate(() => rotTexto(ROT[0]));
    assert.match(tx, /ROTINA 08\/12 · João/); assert.match(tx, /Total 2h45 de 8h/); assert.match(tx, /🟠 Corretiva 2h10/); assert.match(tx, /🟠 Geral · 1h30/); assert.match(tx, /🔴 Seladora 2 · 15 min/);
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('R7 texto do WhatsApp com total, tipos e linhas; sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
