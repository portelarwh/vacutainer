// Contrato 5 (CLAUDE.md): sev 1 = urgente e sev 2 = atenção, também na Qualidade dos dados do Waste (auditoria A2, 22/12/2026).
// Demonstração, dados fictícios, relógio fixo, sem internet. O que este teste prova:
//  1. todo item da Qualidade dos dados usa a escala do contrato: 1 (urgente, vermelho "note e"), 2 (atenção, amarelo "note w")
//     ou 0 (só informativo, sem cor);
//  2. a gravidade de cada item continua a mesma de antes (o que era vermelho continua vermelho);
//  3. a lista começa pelos urgentes, depois atenção, depois os informativos;
//  4. o contador da aba (#bdQ) conta os urgentes e some quando não há nenhum;
//  5. nenhum erro de JavaScript.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
// cor que cada item já tinha antes da correção: vermelho = urgente, amarelo = atenção
const URGENTE = ['Validação oficial do Waste Report', 'Linhas em moeda diferente de BRL', 'Moeda padrão antiga ignorada', 'Consumo sem base teórica',
  'Componente com mais de uma unidade', 'Ordens altas/críticas sem causa'];
const ATENCAO = ['Sinal do SAP invertido', 'Ordens sem quantidade entregue', 'Ordens sem material produzido', 'Ordens abertas', 'Linhas rejeitadas na importação',
  'Importação atrasada', 'Perda sem causa registrada', 'Meta de perda cadastrada'];
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.dismiss());
    await page.clock.setFixedTime(new Date('2026-11-27T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/perdas');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Waste');
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length, null, { timeout: 60000 });

    const ler = () => f.evaluate(() => {
      const q = qualityIssues().map(x => ({ sev: x.sev, tit: x.tit }));
      renderQualidade();
      const notas = [...document.querySelectorAll('#qList .note')].map(n => ({ cls: n.className.replace(/^note\s*/, ''), tit: (n.querySelector('b') || {}).textContent }));
      return { q, notas };
    });
    const cor = (r, t) => (r.notas.find(n => n.tit === t) || {}).cls;
    const confere = (r, quando) => {
      assert.ok(r.q.length, quando + ': cenário sem itens de qualidade');
      for (const x of r.q) {
        assert.ok([0, 1, 2].includes(x.sev), quando + ': sev fora da escala: ' + JSON.stringify(x));
        assert.equal(cor(r, x.tit), x.sev === 1 ? 'e' : x.sev === 2 ? 'w' : '', quando + ': cor de ' + x.tit + ' (sev ' + x.sev + ')');
        if (URGENTE.includes(x.tit)) assert.equal(x.sev, 1, quando + ': ' + x.tit + ' é urgente (sev 1)');
        if (ATENCAO.includes(x.tit)) assert.equal(x.sev, 2, quando + ': ' + x.tit + ' é atenção (sev 2)');
      }
      const ordem = r.q.map(x => x.sev === 0 ? 3 : x.sev);
      assert.deepEqual(ordem, ordem.slice().sort((a, b) => a - b), quando + ': urgentes primeiro, depois atenção, depois informativos: ' + JSON.stringify(r.q));
    };
    const aba = () => f.evaluate(() => { renderAll(); const b = document.querySelector('#bdQ'); return { hidden: b.hidden, n: b.hidden ? 0 : +b.textContent, urg: qualityIssues().filter(x => x.sev === 1).length }; });

    // todos os itens, inclusive os que não aparecem nesta demonstração: a gravidade escrita no código de qualityIssues
    const fonte = await f.evaluate(() => String(qualityIssues)), achados = {};
    for (const m of fonte.matchAll(/add\((\d),\s*['"`]([^'"`]+)['"`]/g)) achados[m[2]] = +m[1];
    for (const t of URGENTE) assert.equal(achados[t], 1, 'código: ' + t + ' é urgente (sev 1): ' + JSON.stringify(achados));
    for (const t of ATENCAO) assert.equal(achados[t], 2, 'código: ' + t + ' é atenção (sev 2): ' + JSON.stringify(achados));
    assert.equal(Object.keys(achados).length, URGENTE.length + ATENCAO.length + 1, 'todo item de qualityIssues está numa das listas: ' + JSON.stringify(achados));
    console.log('ok código: ' + URGENTE.length + ' itens urgentes (sev 1), ' + ATENCAO.length + ' de atenção (sev 2) e 1 informativo');

    // cenário da demonstração: só itens de atenção (perda sem causa, meta)
    const r0 = await ler(); confere(r0, 'demonstração');
    const a0 = await aba();
    assert.equal(a0.urg, 0, 'demonstração sem urgente: ' + JSON.stringify(r0.q));
    assert.equal(a0.hidden, true, 'contador some sem urgente');
    console.log('ok demonstração: ' + r0.q.map(x => x.tit + ' = sev ' + x.sev + ' (' + (cor(r0, x.tit) || 'sem cor') + ')').join('; ') + '; contador escondido');

    // um componente com duas unidades (urgente) entra no topo e o contador mostra 1
    const comp = await f.evaluate(() => { const L = vigRows(), n = new Map(); for (const r of L) if (r.comp) n.set(r.comp, (n.get(r.comp) || 0) + 1);
      const c = [...n].find(([, k]) => k >= 2)[0], r = L.find(x => x.comp === c); r.un = (r.un || '') + 'X'; return c; });
    const r1 = await ler(); confere(r1, 'com unidade dupla');
    assert.deepEqual(r1.q.filter(x => x.sev === 1).map(x => x.tit), ['Componente com mais de uma unidade'], 'urgente: ' + JSON.stringify(r1.q));
    assert.equal(r1.q[0].sev, 1, 'urgente no topo');
    const a1 = await aba();
    assert.equal(a1.hidden, false); assert.equal(a1.n, 1, 'contador = urgentes: ' + JSON.stringify(a1));
    console.log('ok componente ' + comp + ' com duas unidades: urgente vermelho e no topo; contador da aba = 1');

    assert.deepEqual(erros, []);
    console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
