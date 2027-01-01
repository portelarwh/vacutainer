// Plataforma 3.2.63 (Linha 360° 3.7.0) · CIL-04: a impressão do nível (N1/N2/N3) pode sair um papel por pessoa da equipe.
// Demonstração, dados fictícios. Prova:
//  1. "Um papel por pessoa (N)": gera N papéis "Checklist k de N"; cada atividade do nível sai em min(pessoas da atividade, N) papéis;
//     nenhuma fica de fora; o tempo previsto de cada papel é o da sua lista;
//  2. Center Line só no 1º papel; fechamento (liberação GMP) em todos;
//  3. "Tudo no mesmo papel" segue como antes (sem "Checklist k de N");
//  4. a execução gravada não muda (nada de soIds/pessoaK gravado); seletor aparece na lista e na execução; sem erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T02:30:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°');
    await f.waitForSelector('#ficha');
    await f.evaluate(() => ir('cil')); await f.waitForSelector('#cilNova'); await f.click('[data-cilsub="exec"]'); await f.waitForSelector('#cilImpModoE');/* a impressão dos níveis fica com as execuções */
    assert.equal(await f.locator('#cilImpModoE').count(), 1, 'seletor Impressão na lista dos níveis');

    const r = await f.evaluate(() => {
      const out = {};
      for (const nivel of [1, 2, 3]) {
        const e = { nivel, itens: {}, cl: {}, equipe: 3 }, L = cilItensExec(e), n = 3;
        const html = cilFolhasNivelPessoas(e, n), d = document.createElement('div'); d.innerHTML = html;
        const papeis = [...d.querySelectorAll('.fm-pg')], cod = {};
        for (const li of d.querySelectorAll('.cil-fl li .cil-cod')) cod[li.textContent] = (cod[li.textContent] || 0) + 1;
        const ck = [...new Set([...d.querySelectorAll('.fm-reg')].map(x => (x.textContent.match(/Checklist\s*(\d+) de (\d+)/) || [])[0]))];
        out[nivel] = {
          itens: L.length, cobre: L.every(i => cod[i.id] === Math.min(n, +i.pessoas || 1)) && Object.keys(cod).length === L.length,
          ck, cl: d.querySelectorAll('.cil-clt').length, fech: d.querySelectorAll('.fm-fech').length,
          junto: (() => { const j = document.createElement('div'); j.innerHTML = cilFolhas(e); return /Checklist\s*\d+ de \d+/.test(j.textContent); })()
        };
      }
      return out;
    });
    for (const nivel of [1, 2, 3]) {
      const x = r[nivel];
      assert.ok(x.itens > 5, `N${nivel}: itens`);
      assert.ok(x.cobre, `N${nivel}: cada atividade em min(pessoas, 3) papéis, nenhuma de fora`);
      assert.equal(x.ck.length, 3, `N${nivel}: 3 papéis Checklist k de 3 (${x.ck})`);
      assert.ok(x.cl <= 1, `N${nivel}: Center Line só no 1º papel`);
      assert.ok(x.fech >= 3, `N${nivel}: fechamento em todos os papéis`);
      assert.equal(x.junto, false, `N${nivel}: papel único sem "Checklist k de N"`);
    }
    console.log(`ok N1 ${r[1].itens} · N2 ${r[2].itens} · N3 ${r[3].itens} atividades divididas em 3 papéis; Center Line no 1º; papel único inalterado`);

    // imprimir de verdade: modo por pessoa gera os papéis no #fmPrint
    await f.selectOption('#cilImpModoE', 'pessoas');
    await f.waitForFunction(() => cilImpModo() === 'pessoas');
    await f.evaluate(() => { window.print = () => {}; });
    await f.evaluate(() => cilImprimir({ nivel: 2, itens: {}, cl: {}, equipe: 3 }));
    const imp = await f.evaluate(() => { const p = document.querySelector('#fmPrint'); return p ? [...p.querySelectorAll('.fm-pg')].length + '|' + /Checklist\s*3 de 3/.test(p.textContent) : 'sem'; });
    assert.ok(imp.endsWith('|true'), 'impressão por pessoa gera os papéis: ' + imp);
    await f.selectOption('#cilImpModoE', 'junto');
    await f.evaluate(() => cilImprimir({ nivel: 2, itens: {}, cl: {}, equipe: 3 }));
    assert.equal(await f.evaluate(() => /Checklist\s*\d+ de \d+/.test(document.querySelector('#fmPrint').textContent)), false, 'junto: papel único');

    // execução: seletor presente e execução gravada intacta
    await f.click('#cilNova'); await f.waitForSelector('#cilImpE');
    assert.equal(await f.locator('#cilImpModoE').count(), 1, 'seletor na execução');
    const g = await f.evaluate(() => JSON.stringify(cilBloco(Store.data)));
    assert.ok(!/soIds|pessoaK|pessoaN/.test(g), 'nada de campos de impressão gravado');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
    console.log('ok limpeza-nivel-pessoa');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
