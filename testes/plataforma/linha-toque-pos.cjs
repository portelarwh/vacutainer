// Linha · toque repetido em botão que liga e desliga, atalhos do resumo do turno e dias futuros do Histórico. Dados fictícios, sem internet.
const assert = require('assert/strict'), B = require('./avisos-base.cjs'), so = process.env.PARTE || '', falhas = [];
(async () => {
  const T = await B.montar();
  const caso = async (n, abre, f) => { if (so && !n.includes(so)) return; let p; try { p = await abre(); await f(p); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHOU ' + n + ': ' + String(e.message).split('\n').slice(0, 6).join(' | ')); } finally { if (p) await p.context().close(); } };
  try {
    const lido = (p, k) => p.evaluate(k => JSON.parse(localStorage.getItem(k) || '[]'), k), at = async p => (await lido(p, 'mm.atend'))[0], anda = async (p, ms = 900) => { await p.clock.runFor(ms); await p.waitForTimeout(60); };
    const homem = (o = {}, tudo = true) => async () => { const p = await T.abrir({ ls: { 'mm.atend': [B.at('a1', { tipo: '', cond: '', comPend: false, ...o })], 'mm.tempoModo': '"dur"' } }); await T.man(p); await p.evaluate(() => { location.hash = '#at/a1'; }); await p.locator('#passosTog').waitFor(); if (tudo) await p.locator('#passosTog').click(); await anda(p); return p; };
    const TURNO = (o = {}, etapas = false) => async () => { const p = await T.abrir({ hora: '2026-12-14T13:20', ls: { 'mt.cfg': { ...B.CFGO, cats: [{ ...B.CFGO.cats[0], gel: 1.2 }] } }, ...o }); await p.evaluate(e => { window.VAC_TUDO = !e; }, etapas); await p.click('[data-m="op"]'); await p.locator('#lancar').click(); await p.locator('#etTog,[data-real="0"]').first().waitFor(); await anda(p); return p; };
    // cada toque procura o botão de novo, porque a tela é refeita entre um e outro
    const poe = (p, q) => p.locator(q).first().evaluate(e => { for (let d = e.parentElement; d; d = d.parentElement) if (d.tagName === 'DETAILS' && !(e.closest('summary') && d === e.closest('details'))) d.open = true; e.scrollIntoView({ block: 'center', behavior: 'instant' }); }), toca = async (p, q) => { const b = await p.locator(q).first().boundingBox(); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
    const vezes = async (p, q, n, pausa) => { await poe(p, q); for (let i = 0; i < n; i++) { if (i) await p.waitForTimeout(pausa); if (pausa > 300) await poe(p, q); await toca(p, q); } await p.waitForTimeout(80); };

    // dois toques rápidos no mesmo botão marcam; três também; com pausa, o segundo desliga
    for (const [n, o, q0, le, vale, sem] of [
      ['tipo Preventiva', {}, '[data-tipo="preventiva"]', a => a.tipo, 'preventiva', ''], ['condição da máquina', {}, '[data-cond]:not(.on)', a => !!a.cond, true, false],
      ['conserto Tudo', {}, '[data-cons="tudo"]', a => a.conserto, 'tudo', undefined], ['motivo da pendência', { sit: 'pendente' }, '[data-mot]', a => !!a.motivoPend, true, false]])
      await caso('dois toques rápidos: ' + n, homem(o), async p => { let q = q0; if (q.includes(':not')) q = '[data-cond="' + await p.locator(q).first().getAttribute('data-cond') + '"]'; await vezes(p, q, 2, 60); assert.equal(le(await at(p)), vale, 'dois'); await p.waitForTimeout(500); await vezes(p, q, 1, 0); assert.equal(le(await at(p)), sem, 'depois da pausa desliga');
        await p.waitForTimeout(500); await vezes(p, q, 3, 60); assert.equal(le(await at(p)), vale, 'três'); await p.waitForTimeout(500); await vezes(p, q, 2, 500); assert.equal(le(await at(p)), vale, 'dois com pausa: desliga e liga'); });
    await caso('dois toques rápidos: Pendente fica marcado', homem(), async p => { await vezes(p, '[data-s3="pend"]', 2, 60); assert.equal((await at(p)).sit, 'pendente'); });
    await caso('dois toques rápidos: Ver tudo numa tela e Houve troca, no passo a passo', homem({}, false), async p => { await vezes(p, '#passosTog', 2, 60); assert.match(await p.locator('#passosTog').textContent(), /passo a passo/); await p.waitForTimeout(500); await vezes(p, '#passosTog', 1, 0); assert.match(await p.locator('#passosTog').textContent(), /numa tela/);
      await p.locator('[data-passoir="3"]').click(); await anda(p); const q = '#pchips [data-troca]'; await vezes(p, q, 2, 60); assert.equal((await at(p)).troca, true, 'houve troca'); await p.waitForTimeout(500); await vezes(p, q, 1, 0); assert.equal((await at(p)).troca, false, 'depois da pausa'); });
    await caso('outro botão vale na hora', homem(), async p => { await poe(p, '[data-tipo="preventiva"]'); await toca(p, '[data-tipo="preventiva"]'); await toca(p, '[data-tipo="corretiva"]'); await p.waitForTimeout(60); assert.equal((await at(p)).tipo, 'corretiva'); await p.waitForTimeout(500);
      await toca(p, '[data-tipo="preventiva"]'); await toca(p, '[data-tipo="corretiva"]'); await toca(p, '[data-tipo="preventiva"]'); await p.waitForTimeout(60); assert.equal((await at(p)).tipo, 'preventiva', 'volta ao primeiro'); });
    const rotina = async () => { const p = await T.abrir({ ls: { 'mm.rotinas': [B.rot('r1')] } }); await T.man(p); await p.evaluate(() => { location.hash = '#rot'; }); await p.locator('[data-rcat]').first().waitFor(); await anda(p); return p; };
    await caso('Rotina: a atividade marcada fica e o contador de tempo aceita toque rápido', rotina, async p => { const q = '[data-rcat]', on = () => p.locator('[data-rcat][aria-pressed="true"]').count(); await vezes(p, q, 2, 60); assert.equal(await on(), 1, 'marcada');
      const min = async () => (await lido(p, 'mm.rotinas'))[0].linhas[0].min; await vezes(p, '[data-rmp]', 4, 40); assert.equal(await min(), 90, 'quatro vezes mais 15'); await vezes(p, '[data-rmn]', 2, 40); assert.equal(await min(), 60, 'duas vezes menos 15'); });
    await caso('Operação: blocos, dia do Histórico e Ver tudo', TURNO(), async p => { const q = 'details.rec[data-rec]>summary', aberto = () => p.locator('details.rec').first().evaluate(d => d.open), a = await aberto(); await vezes(p, q, 2, 60); assert.equal(await aberto(), !a, 'bloco'); await p.waitForTimeout(500); await vezes(p, q, 1, 0); assert.equal(await aberto(), a, 'depois da pausa');
      await p.evaluate(() => { location.hash = '#historico'; }); await p.locator('[data-mdia="2026-12-10"]').waitFor(); await anda(p); await vezes(p, '[data-mdia="2026-12-10"]', 2, 60); assert.equal(await p.locator('[data-mdia="2026-12-10"].on').count(), 1, 'dia');
      await vezes(p, '#mAnt', 3, 40); assert.match(await p.locator('.mes').textContent(), /Setembro/, 'três meses para trás'); });

    await caso('sem erro de JavaScript e sem pedido à internet', async () => null, async () => { assert.deepEqual(T.erros, []); assert.deepEqual(T.externos, []); });
  } finally { await T.fim(); }
  if (falhas.length) { console.error(falhas.length + ' caso(s) com falha'); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
