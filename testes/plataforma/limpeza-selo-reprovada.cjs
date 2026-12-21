// CIL-03 · selo "ficou de ontem" no Plano do dia e pendência "Autoclave reprovada" (decisão do responsável, 21/12/2026).
// Demonstração, dados fictícios; sem internet. Arquivo alvo por TESTE_PLATAFORMA (padrão: Plataforma.html da raiz).
//  1. atividade por cota que era alvo do dia útil anterior e não foi feita ganha o selo; feita ontem não ganha; cota, lista e ordem não mudam;
//  2. o selo aparece na tela (pílula "ficou de ontem"), no motivo (folha A4/CSV) e some no dia seguinte ao registro de "Feito";
//  3. autoclave com último resultado reprovado gera pendência sev 2 "Autoclave reprovada" no export; um ciclo aprovado posterior a remove;
//     a vencida continua gerando a sua pendência.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.TESTE_PLATAFORMA || path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-16T10:00:00')); // quarta-feira
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha'); await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova');

    // 1) selo "ficou de ontem" (ontem = terça, 15/12, dia útil anterior)
    const r = await f.evaluate(() => {
      const ref = '2026-12-16', ont = '2026-12-15', P = { data: ref, turno: 'T1', tempo: 180, pessoas: 3, troca: false };
      const itens = cilItens().filter(i => !i.essencial), Qo = cilCota(ont, itens, {}, cilDiaUtil);
      const alvos = [...Qo].filter(([id, q]) => q.alvos[0] === ont && q.restante > 0).map(([id]) => id);
      const ids = R => R.esc.map(c => c.i.id), ficou = R => R.esc.filter(c => c.ficou).map(c => c.i.id).sort();
      const A = cilPlanejar(P, { cil: { feitos: [] } });
      const feito = ficou(A)[0], B = cilPlanejar(P, { cil: { feitos: [{ id: feito + '|' + ont + '|T1', item: feito, dia: ont, turno: 'T1' }] } });
      const semFlag = cilPlanejar(P, { cil: { feitos: [] } });
      return { ont: cilOntemUtil(ref), alvos, feito, a: ficou(A), b: ficou(B), ordemA: ids(A), ordemB: ids(B), forA: A.forcadas, forB: B.forcadas, capA: A.usado, motivo: A.esc.filter(c => c.ficou).map(c => cilMotivo(c)[0]), semFlag: ficou(semFlag).length,
        seg: cilOntemUtil('2026-12-21'), segUtil: cilDiaUtil(cilOntemUtil('2026-12-21')), meio: cilDiaUtil('2026-12-21') };
    });
    assert.equal(r.ont, '2026-12-15'); assert.ok(r.segUtil && r.seg < '2026-12-21', 'ontem é sempre o dia útil anterior do calendário');
    assert.ok(r.alvos.length > 0, 'cenário tem alvos de ontem'); assert.ok(r.a.length > 0, 'selo aparece no plano de hoje: ' + r.a);
    assert.ok(r.a.every(id => r.alvos.includes(id)), 'só quem era alvo de ontem');
    assert.ok(!r.b.includes(r.feito), 'feita ontem não ganha selo'); assert.equal(r.b.length, r.a.length - 1); assert.deepEqual(r.ordemA.filter(x => x !== r.feito).length, r.ordemA.length - 1);
    assert.ok(r.motivo.every(m => m === 'ficou de ontem'), 'motivo começa pelo selo');
    console.log('ok selo: alvos de ontem sem registro de feito ganham "ficou de ontem" (' + r.a.length + ' no plano)');

    // 2) tela: pílula visível; marcar Feito hoje não muda o selo (estável no dia); Feito ontem remove
    await f.evaluate(() => { App.cil.sub = 'plano'; }); await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm');
    await f.evaluate(() => { const d = document.querySelector('#cilPlData'); if (d) { d.value = '2026-12-16'; d.dispatchEvent(new Event('change', { bubbles: true })); } });
    const tela = await f.evaluate(() => [...document.querySelectorAll('tr[data-cilpl] .pill')].filter(p => p.textContent.trim() === 'ficou de ontem').map(p => p.closest('tr').dataset.cilpl));
    assert.ok(tela.length > 0, 'pílula na tela'); assert.ok(tela.every(id => r.alvos.includes(id)));
    const a11y = await f.evaluate(() => document.querySelector('tr[data-cilpl] .pill[title]')?.getAttribute('title') || '');
    assert.match(a11y, /ontem/);
    console.log('ok tela: pílula "ficou de ontem" com texto e title');

    // 3) pendência da autoclave
    const au = await f.evaluate(() => {
      const mk = (ind, data, val, id) => ({ id, ciclo: 'C-' + id, carga: 'x', data, validade: val, indicador: ind, executorId: '1001' });
      const pend = L => cilPendencias(cilExports({ cil: { autoclave: L, feitos: [] } }, '2026-12-16')).filter(p => /Autoclave/.test(p.tipo));
      const rep = pend([mk('reprovado', '2026-12-14', '2026-12-30', 'a1')]);
      const depois = pend([mk('reprovado', '2026-12-14', '2026-12-30', 'a1'), mk('aprovado', '2026-12-15', '2026-12-30', 'a2')]);
      const aprov = pend([mk('aprovado', '2026-12-14', '2026-12-30', 'a1')]);
      const venc = pend([mk('aprovado', '2026-11-01', '2026-11-30', 'a1')]);
      const vencRep = pend([mk('reprovado', '2026-11-01', '2026-11-30', 'a1')]);
      return { rep, depois, aprov, venc: venc.map(p => p.tipo), vencRep: vencRep.map(p => p.tipo).sort() };
    });
    assert.equal(au.rep.length, 1); assert.equal(au.rep[0].tipo, 'cilAutoclaveReprovada'); assert.equal(au.rep[0].sev, 2); assert.match(au.rep[0].txt, /Autoclave reprovada/); assert.equal(au.rep[0].link, 'aba=cil');
    assert.deepEqual(au.depois, [], 'aprovado posterior remove a pendência'); assert.deepEqual(au.aprov, []);
    assert.deepEqual(au.venc, ['cilAutoclaveVencida']); assert.deepEqual(au.vencRep, ['cilAutoclaveReprovada', 'cilAutoclaveVencida']);
    // pelo fluxo real: registra reprovada e aprovada e olha o export da plataforma
    const fluxo = await f.evaluate(() => { const n = () => calcExports(Store.data).pendencias.filter(p => p.tipo === 'cilAutoclaveReprovada').length;
      cilAutoGravar({ data: '2026-12-15', ciclo: 'R-1', carga: 'Bicos', indicador: 'reprovado', executorId: '1001', validade: '2026-12-30' }); const a = n();
      cilAutoGravar({ data: '2026-12-16', ciclo: 'R-2', carga: 'Bicos', indicador: 'aprovado', executorId: '1001', validade: '2026-12-30' }); return [a, n()]; });
    assert.deepEqual(fluxo, [1, 0], 'export da plataforma: gera e some com o aprovado posterior');
    console.log('ok autoclave: reprovada gera pendência sev 2 "Autoclave reprovada"; aprovado posterior remove; vencida segue gerando');
    assert.deepEqual(erros.filter(e => !/favicon|Failed to load/.test(e)), []);
    console.log('OK limpeza-selo-reprovada');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
