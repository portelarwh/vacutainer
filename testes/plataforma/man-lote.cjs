// Linha 2.26.0 · pedido do responsável (15/12/2026): seleção em lote na lista de atendimentos da Manutenção. Linha montado (celular-site),
// celular simulado (Pixel 7), dados fictícios, sem internet. Prova:
//  L1. sem marcar nada, a barra é a de hoje ("Resumo WhatsApp · hoje (N)");
//  L2. com marcados: "N selecionados", ✕ Limpar, Enviar (abre a tela Enviar com os marcados), Plataforma e 🗑, na largura do celular (2.42.0: sem emoji decorativo);
//  L3. 🗑 apaga só os marcados, avisa os já enviados à plataforma e Desfazer devolve os dois na mesma ordem;
//  L4. Plataforma volta ao menu e abre o Enviar só com os marcados (incompleto aparece com o que falta e fica fora do QR); trocar de aba volta ao normal;
//  L5. nenhum erro de JavaScript.
const { chromium, devices } = require('playwright'), http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert/strict'), { execFileSync } = require('child_process');
const HOJE = '2026-12-11', ok = m => console.log('ok ' + m);
(async () => {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'man-lote-')); execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), site], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(path.join(site, 'index.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ ...devices['Pixel 7'], timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), erros = [];
    await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => r.abort());
    await ctx.clock.install({ time: new Date(HOJE + 'T15:00:00-03:00') });
    const cfgOp = { linha: 'Linha Fictícia', unidade: 'mil', junta: 45, turnos: [{ c: 'T1', n: '1º Turno', i: '06:00', f: '14:00' }], cats: [{ c: '360060', n: 'Produto fictício', meta: 40, gel: 0 }], maqs: ['Tullip A'], maqsCod: { 'Tullip A': 'EQ01' }, motivos: ['Falha mecânica'], motivosCod: { 'Falha mecânica': 'FME' }, scrapGel: [], fonte: { cadRev: 5 }, rev: 7 };
    const cfgMan = { linha: 'Linha Fictícia', maqs: [{ c: 'EQ01', n: 'Tullip A' }, { c: 'EQ02', n: 'Rotuladora' }, { c: 'EQ03', n: 'Encaixotadora' }], modos: [{ c: 'MF01', n: 'Desgaste' }], pessoas: [], fonte: { cadRev: 5 }, rev: 8 };
    const am = (id, eq, h, o) => ({ id, tec: 'Técnico Fictício', tecId: '', eq, mf: 'MF01', mfTxt: '', parou: true, tipo: 'corretiva', cond: 'linha', ini: HOJE + 'T' + h, fim: HOJE + 'T' + h.slice(0, 3) + '50', sint: 'ruído', causa: 'rolamento', acao: 'troca', pecas: '', sit: 'concluida', obs: '', fotos: [], criadoEm: HOJE + 'T' + h + ':00.000Z', enviado: false, ...o });
    const semente = { 'linha.instalado': '1', 'mt.cfg': cfgOp, 'mm.cfg': cfgMan, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-06T10:00:00.000Z', cadRev: 5 }, 'mm.tec': 'Técnico Fictício',
      'mm.atend': [am('a1', 'EQ01', '06:10'), am('a2', 'EQ02', '07:10', { enviado: true }), am('a3', 'EQ03', '08:10', { acao: '' }), am('a4', 'EQ01', '09:10')], 'linha.bk': { dia: HOJE, em: HOJE + 'T10:00:00.000Z', ok: true } };
    await ctx.addInitScript(s => { if (!localStorage.getItem('lote.semente')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, k === 'linha.instalado' ? v : JSON.stringify(v)); localStorage.setItem('lote.semente', '1'); } }, semente);
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
    const base = 'http://127.0.0.1:' + srv.address().port + '/';
    await p.goto(base); await p.click('[data-m="man"]'); await p.waitForSelector('#novo');
    const ids = () => p.evaluate(() => AT.map(a => a.id));

    // L1
    assert.match(await p.textContent('.bar'), /Resumo WhatsApp · hoje \(4\)/); assert.equal(await p.locator('#barSel').count(), 0); ok('L1 sem marcar: barra de hoje');

    // L2
    await p.click('#verTodos'); await p.check('[data-sel="a2"]'); await p.check('[data-sel="a4"]');
    const bar = await p.evaluate(() => { const b = document.querySelector('#barSel'); return { txt: b.querySelector('.selk b').textContent, bts: [...b.querySelectorAll('.selb .btn')].map(x => x.textContent.trim()), cabe: b.scrollWidth <= b.clientWidth, alt: Math.min(...[...b.querySelectorAll('.btn')].map(x => x.getBoundingClientRect().height)) }; });
    assert.deepEqual({ ...bar, alt: bar.alt >= 48 }, { txt: '2 selecionados', bts: ['Enviar', 'Plataforma', '🗑'], cabe: true, alt: true });
    await p.screenshot({ path: path.resolve(__dirname, '../saida/man-lote-barra.png') });
    await p.click('#selLimpa'); assert.equal(await p.locator('#barSel').count(), 0, 'Limpar volta à barra normal');
    await p.check('[data-sel="a2"]'); await p.check('[data-sel="a4"]');
    await p.click('#bRes'); await p.waitForSelector('#rPdf'); assert.deepEqual(await p.evaluate(() => RES.ids), ['a2', 'a4'], 'Enviar com os marcados');
    await p.evaluate(() => { location.hash = '#inicio'; }); await p.waitForSelector('#barSel');
    ok('L2 com marcados: N selecionados, Limpar, Enviar (tela com os marcados), Plataforma e Apagar, 48 px, sem passar da largura');

    // L3
    const msgs = []; p.removeAllListeners('dialog'); p.on('dialog', d => { msgs.push(d.message()); d.accept(); });
    await p.click('#bDelSel'); await p.waitForFunction(() => AT.length === 2);
    assert.match(msgs[0], /Apagar 2 atendimentos deste celular\?/); assert.match(msgs[0], /1 já foi para a plataforma/);
    assert.deepEqual(await ids(), ['a1', 'a3']); assert.equal(JSON.parse(await p.evaluate(() => localStorage.getItem('mm.atend'))).length, 2, 'gravado');
    assert.equal(await p.locator('#barSel').count(), 0, 'seleção limpa');
    await p.locator('.toast .tact').last().click(); await p.waitForFunction(() => AT.length === 4);
    assert.deepEqual(await ids(), ['a1', 'a2', 'a3', 'a4'], 'Desfazer na mesma ordem');
    ok('L3 Apagar: só os marcados, aviso do já enviado, Desfazer devolve na mesma ordem');

    // L4
    await p.click('#verTodos').catch(() => {}); await p.check('[data-sel="a3"]'); await p.check('[data-sel="a4"]');
    await p.click('#bPlat'); await p.waitForSelector('#envso');
    assert.match(await p.textContent('#envso'), /Só os 2 atendimento\(s\) selecionado\(s\)/);
    const lista = await p.evaluate(() => [...document.querySelectorAll('[data-env]')].map(c => [c.dataset.env, c.disabled]));
    assert.deepEqual(lista, [['mm:a3', true], ['mm:a4', false]], 'só os marcados; incompleto desabilitado');
    assert.match(await p.textContent('#vl'), /Falta na Manutenção: ação feita/); assert.match(await p.textContent('#envQR'), /Gerar QR \(1\)/);
    await p.click('[data-ev="novos"]'); assert.equal(await p.locator('#envso').count(), 0, 'trocar de aba volta ao envio normal');
    ok('L4 Plataforma: Enviar do Linha só com os marcados (incompleto com o que falta, fora do QR); a aba normal volta');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); ok('L5 sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
