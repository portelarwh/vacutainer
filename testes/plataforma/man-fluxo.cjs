// man-fluxo — Linha 2.33.0 (pedido do responsável, 17/12/2026): fluxo claro para o técnico. Dois botões na tela inicial: Atendimento na máquina
// (⚡ Rápido ou 🛠 Com intervenção) e Atividade fora da máquina (categoria + horário + minutos). O horário é obrigatório e conflito de horário é avisado.
//  F1. tela inicial: Atendimento na máquina e Atividade fora da máquina; o segundo abre a Rotina já no modo "fora da máquina" (categorias, sem tipo/equipamento);
//  F2. fora da máquina: sem categoria ou sem hora não cria; com os dois vira linha (cat, ini, min, sem equipamento) e entra na barra do dia como "Fora";
//  F3. conflito: atividade que bate com um atendimento do dia pergunta antes; cancelar não cria, aceitar cria;
//  F4. atendimento ⚡ Rápido: esconde modo de falha, causa, peças e situação; só equipamento, início, duração em minutos, parada e "o que foi feito"; fica completo;
//  F5. rápido que bate com outra atividade: aviso de conflito ao salvar; F6. rápido vai à plataforma (porte 'rapido', sem OS); F7. 2.42.0: a Rotina só registra fora da máquina; "Foi na máquina?" abre um atendimento.
const { chromium, devices } = require('playwright'), http = require('http'), assert = require('assert/strict');
const app = require('../../scripts/html.cjs').current().text('celular/manutencao');
const ok = m => console.log('ok ' + m);
const CFG = { linha: 'Linha 3', maqs: [{ c: 'EQ1', n: 'Seladora 2' }, { c: 'EQ2', n: 'Encaixadora' }], modos: [{ c: 'M1', n: 'Desgaste' }], pessoas: [] };
const at = (id, o) => ({ id, tec: 'João', tecId: '', eq: 'EQ1', mf: 'M1', mfTxt: '', parou: false, ini: '2026-12-08T08:30', fim: '2026-12-08T09:10', sint: 'Falha', causa: 'x', acao: 'y', pecas: '', sit: 'concluida', obs: '', fotos: [], tipo: 'corretiva', cond: 'linha', criadoEm: '2026-12-08T11:30:00Z', ...o });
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
    await ctx.addInitScript(([cfg, ats]) => { if (!localStorage.getItem('mm.cfg')) { localStorage.setItem('mm.cfg', JSON.stringify(cfg)); localStorage.setItem('mm.atend', JSON.stringify(ats)); localStorage.setItem('mm.tec', JSON.stringify('João')); } }, [CFG, [at('a1')]]);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); let dlg = null; p.on('dialog', async d => { dlg = d.message(); await (global.__aceita === false ? d.dismiss() : d.accept()); });
    await p.addInitScript(() => (window.VAC_TUDO = true)); // formulário numa tela só (os passos têm teste próprio: man-passos)
    await p.goto(base + '/');
    const linhas = () => p.evaluate(() => (rotAchar(hojeIso()) || { linhas: [] }).linhas);

    // F1
    assert.match(await p.locator('#novo').innerText(), /Atendimento na máquina/); assert.match(await p.locator('#novoFora').innerText(), /Atividade fora da máquina/);
    await p.click('#novoFora'); await p.locator('#rcats').waitFor(); assert.match(await p.textContent('h1'), /Rotina do dia/);
    assert.equal(await p.locator('#rtipos').count(), 0, 'sem tipo OSM no modo fora'); assert.equal(await p.locator('#reSel').count(), 0, 'sem equipamento no modo fora');
    assert.ok((await p.locator('[data-rcat]').count()) >= 6); ok('F1 tela inicial com os dois botões; fora da máquina abre categorias, sem tipo nem equipamento');

    // F2 · obrigatórios e criação
    await p.click('[data-rm="30"]'); assert.match(await p.locator('.toast').last().innerText(), /atividade/i); assert.equal((await linhas()).length, 0);
    await p.click('[data-rcat="limpeza"]'); await p.fill('#rIni', ''); await p.click('[data-rm="30"]'); assert.match(await p.locator('.toast').last().innerText(), /horário é obrigatório/i); assert.equal((await linhas()).length, 0);
    await p.fill('#rTxt', 'bancada e ferramentas'); await p.fill('#rIni', '07:00'); await p.click('[data-rm="60"]');
    const L = await linhas(); assert.equal(L.length, 1); assert.deepEqual([L[0].cat, L[0].ini, L[0].min, L[0].eq, L[0].tipo, L[0].txt], ['limpeza', '07:00', 60, '', 'outros', 'bancada e ferramentas']);
    assert.match(await p.locator('.dleg').first().innerText(), /Fora/); assert.match(await p.locator('.rlin').first().innerText(), /Limpeza e organização/);
    ok('F2 sem categoria ou sem hora não cria; com os dois vira linha (cat, ini, min) e entra no resumo como Fora');

    // F3 · conflito com o atendimento das 08:30–09:10
    global.__aceita = false; dlg = null; await p.click('[data-rcat="oficina"]'); await p.fill('#rIni', '08:00'); await p.click('[data-rm="60"]');
    assert.match(dlg || '', /Conflito de horário/); assert.match(dlg, /08:30–09:10/); assert.equal((await linhas()).length, 1, 'cancelar não cria');
    global.__aceita = true; dlg = null; await p.click('[data-rm="60"]'); assert.match(dlg || '', /Conflito de horário/); assert.equal((await linhas()).length, 2, 'aceitar cria');
    await p.fill('#rIni', '10:00'); await p.click('[data-rcat="oficina"]'); dlg = null; await p.click('[data-rm="45"]'); assert.equal(dlg, null, 'sem conflito não pergunta'); assert.equal((await linhas()).length, 3);
    ok('F3 conflito de horário pergunta antes (cancelar não cria, aceitar cria); sem conflito não pergunta');

    // F4 · atendimento rápido
    await p.evaluate(() => ir('inicio')); await p.click('#novo'); await p.locator('#porte').waitFor();
    assert.equal(await p.locator('#mf').isVisible(), true); await p.click('[data-porte="rapido"]');
    for (const sel of ['#mf', '#osId', '#causa', '#sit3', '#troca']) assert.equal(await p.locator(sel).isVisible(), false, sel + ' escondido no rápido');
    for (const sel of ['#eq', '#ini', '#feito', '#cond']) assert.equal(await p.locator(sel).isVisible(), true, sel + ' visível no rápido');
    await p.selectOption('#eq', 'EQ2'); await p.click('[data-cond="equip"]'); await p.fill('#ini', '2026-12-08T13:00'); await p.dispatchEvent('#ini', 'change'); await p.click('[data-dur="5"]'); await p.click('[data-feito="Reset / rearme"]');
    const r = await p.evaluate(() => { const a = AT[AT.length - 1]; return { f: MM.faltas(a), porte: a.porte, sit: a.sit, dur: MM.duracao(a), acao: a.acao, pacote: pacote(a).porte }; });
    assert.deepEqual([r.f.length, r.porte, r.sit, r.dur, r.acao, r.pacote], [0, 'rapido', 'concluida', 5, 'Reset / rearme', 'rapido'], JSON.stringify(r));
    await p.fill('#durMin', '1'); await p.dispatchEvent('#durMin', 'change'); assert.equal(await p.evaluate(() => MM.duracao(AT[AT.length - 1])), 1, '1 minuto é a menor duração (sem segundos)'); await p.click('[data-dur="5"]');
    ok('F4 ⚡ Rápido: esconde modo de falha, causa, peças e situação; equipamento + início + minutos + parada + o que foi feito já completa');
    await p.click('[data-porte=""]'); assert.equal(await p.locator('#mf').isVisible(), true, 'Virou intervenção: os campos voltam'); await p.click('[data-porte="rapido"]');

    // F5 · conflito ao salvar o rápido (a atividade de 08:00 sobrepõe um rápido das 08:50)
    await p.fill('#ini', '2026-12-08T08:50'); await p.dispatchEvent('#ini', 'change'); await p.click('[data-dur="5"]'); await p.click('#bSalvar');
    await p.locator('.toast').last().waitFor(); assert.match(await p.locator('.toast').last().innerText(), /Conflito de horário/); ok('F5 rápido que bate com outra atividade: aviso ao salvar');

    // F6 · o rápido vai à plataforma (arquivo, backup e QR) como atendimento com porte 'rapido', sem OS/OSM/modo de falha
    const bk = await p.evaluate(() => bkConteudo().mm.map(x => [x.id, x.porte || '', x.mf, x.osm || '', x.dur, x.acao])); const idRap = await p.evaluate(() => AT[AT.length - 1].id);
    const rr = bk.find(x => x[0] === idRap); assert.ok(rr && rr[1] === 'rapido' && rr[2] === '' && rr[3] === '' && rr[4] === 5 && rr[5] === 'Reset / rearme', JSON.stringify(bk)); assert.ok(bk.some(x => x[0] === 'a1' && x[1] === ''), 'o atendimento com intervenção segue igual');
    await p.evaluate(id => { location.hash = 'env/' + id; }, idRap); await p.locator('#qr svg').waitFor({ timeout: 15000 }); assert.doesNotMatch(await p.locator('body').innerText(), /fica só no Linha/);
    ok('F6 o rápido vai à plataforma (arquivo, backup e QR) com porte rapido, sem OS nem modo de falha; o atendimento com intervenção segue igual');

    // F7 · Rotina só fora da máquina
    // 2.42.0 (pedido do responsável, 21/12/2026): a Rotina registra só fora da máquina; "Foi na máquina?" abre um atendimento novo
    await p.evaluate(() => { ir('rot'); }); await p.locator('#rNaMaq').waitFor(); assert.equal(await p.locator('#rModoMaq').count(), 0, 'sem o alternador Na máquina'); assert.equal(await p.locator('#rtipos').count(), 0);
    const nAt = await p.evaluate(() => AT.length); await p.click('#rNaMaq'); await p.waitForFunction(() => location.hash.startsWith('#at/')); await p.locator('#tec').waitFor();
    assert.equal(await p.evaluate(() => AT.length), nAt + 1, 'abre um atendimento novo na máquina');
    ok('F7 a Rotina não registra na máquina; "Foi na máquina? Abrir atendimento na máquina" abre um atendimento novo');
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido à internet'); ok('sem erro de JavaScript e sem pedido à internet');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
