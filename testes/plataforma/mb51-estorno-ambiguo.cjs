// Plataforma 3.2.32 · MB51-102 (auditoria dos motores, 07/12/2026): estorno (102) com quantidade positiva e sem Cód. débito/crédito não tem sinal
// determinável: não entra no saldo e a ordem fica pendente de conferência. Com D/C "H" (ou quantidade já negativa) o estorno desconta e a ordem
// sai estornada; com "S" o sinal é positivo por definição. Dados fictícios, em memória.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/oee'; });
    const f = await (await page.locator('iframe[title="Módulo Produção"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof OrdensSAP !== 'undefined' && typeof Engine !== 'undefined' && typeof db === 'function', null, { timeout: 20000 });
    const r = await f.evaluate(() => {
      const cab = ['Ordem', 'Material', 'Tipo de movimento', 'Data de lançamento', 'Qtd. UM registro', 'UM registro', 'Doc. material', 'Cód. débito/crédito'];
      const mk = (tipo, q, dc, i, material = '1234', ordem = '900000001') => [ordem, material, tipo, '2026-11-10', q, 'UN', '0000' + i, dc];
      const run = (movs, comDC = true) => { const rows = [comDC ? cab : cab.slice(0, 7), ...movs.map(r => comDC ? r : r.slice(0, 7))]; const L = OrdensSAP.lerMB51(rows); if (L.erro) return { erro: L.erro };
        const P = OrdensSAP.processarMB51(L, { comp: '2026-11', planta: '' }), o = P.ordens[0];
        const gravado = { ...P, unidades: { UN: { qtd: 9999, ordens: 99, combos: 99 } } };
        const tela = new DOMParser().parseFromString(App.views.ordens.resultadoMB(gravado, ''), 'text/html');
        const totaisTela = [...tela.querySelectorAll('table tr:nth-child(2)')][0]?.querySelectorAll('td');
        return { status: o.status, produzida: o.produzida, saldos: o.saldos.map(s => s.qtd), pend: o.pend, produzidas: P.kpi.ordensProduzidas, amb: P.kpi.estornosAmbiguos || 0, aviso: P.avisos.length, unidades: P.unidades, coois: OrdensSAP.listaCOOIS(P), totaisTela: Array.from(totaisTela || [], td => td.textContent) }; };
      return {
        semDC: run([mk('101', 1000, 'S', 1), mk('102', 1000, 'H', 2)], false),   // sem a coluna D/C: 102 positivo
        vazioDC: run([mk('101', 1000, 'S', 1), mk('102', 1000, '', 2)]),            // coluna D/C vazia
        comH: run([mk('101', 1000, 'S', 1), mk('102', 1000, 'H', 2)]),
        negativo: run([mk('101', 1000, 'S', 1), mk('102', -1000, '', 2)]),
        comS: run([mk('101', 1000, 'S', 1), mk('102', 1000, 'S', 2)]),
        so101: run([mk('101', 1000, 'S', 1)]),
        outrosMateriais: run([mk('101', 1000, 'S', 1), mk('102', 1000, '', 2), mk('101', 2000, 'S', 3, '4321'), mk('101', 3000, 'S', 4, '4321', '900000002')]),
      };
    });
    assert.equal(r.semDC.status, 'pendencia', 'sem coluna D/C: ' + JSON.stringify(r.semDC));
    assert.ok(!r.semDC.produzida && r.semDC.produzidas === 0 && r.semDC.amb === 1 && r.semDC.pend.some(x => /sinal indeterminável/.test(x)) && r.semDC.aviso >= 1 && r.semDC.saldos.length === 0, 'não vira produzida nem soma 2.000: ' + JSON.stringify(r.semDC));
    assert.equal(r.vazioDC.status, 'pendencia', 'D/C vazio: ' + JSON.stringify(r.vazioDC));
    console.log('ok 102 positivo sem D/C (coluna ausente ou vazia): ordem pendente de conferência, fora das produzidas, sem somar 2.000');
    assert.deepEqual([r.comH.status, r.comH.produzida], ['estornada', false], 'com H: ' + JSON.stringify(r.comH));
    assert.deepEqual([r.negativo.status, r.negativo.produzida], ['estornada', false], 'quantidade negativa: ' + JSON.stringify(r.negativo));
    console.log('ok 102 com D/C "H" ou quantidade negativa: saldo zero, ordem estornada');
    assert.deepEqual([r.comS.status, r.comS.saldos[0]], ['valida', 2000], 'com S: ' + JSON.stringify(r.comS));
    assert.deepEqual([r.so101.status, r.so101.saldos[0]], ['valida', 1000]);
    assert.deepEqual(r.outrosMateriais.saldos, [2000], 'saldo da combinação válida permanece no detalhe da ordem pendente');
    assert.deepEqual(r.outrosMateriais.unidades, { UN: { qtd: 3000, ordens: 1, combos: 1 } }, 'somente saldo de ordens produzidas nos totais por unidade');
    assert.deepEqual(r.outrosMateriais.coois, ['900000002']);
    assert.deepEqual(r.outrosMateriais.totaisTela, ['UN', '3.000', '1'], 'a tela reconcilia totais derivados anteriormente');
    console.log('ok 102 com D/C "S" soma por definição; só 101 continua válida');
    assert.ok(!erros.length, erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
