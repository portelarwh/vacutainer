// Plataforma 3.2.32 · REIMPORTAR-BRL: ordens já gravadas em USD (antes do bloqueio) aparecem como "a reimportar"; reimportar em BRL substitui a ordem, sem duplicar,
// e a ordem sai da lista. Dados fictícios (demonstração); nada é gravado na pasta.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const amostra = fs.readFileSync(path.resolve(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8');
const MSG = 'Moeda incorreta para importação de Waste. Exporte a KKBC_ORD em BRL e tente novamente.';
const ORD = '114562781';
// a amostra vem em USD; aqui cada variante troca a coluna Moeda (ou a remove) e o número da ordem
const variante = (moeda, ordem = ORD) => amostra.split('\n').map(l => {
  if (!l.startsWith('|')) return l.replace(ORD, ordem);
  const c = l.split('|'); const j = c.findIndex(x => /^(USD|BRL)$/.test(x.trim()));
  if (j > 0) c[j] = moeda == null ? '     ' : moeda.padEnd(5);
  return c.join('|');
}).join('\n');
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.clock.setFixedTime(new Date('2026-11-27T13:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await (await page.locator('iframe[title="Módulo Waste"]').elementHandle()).contentFrame();
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows);
    await f.waitForFunction(() => ORDX.idx && OEE.src, null, { timeout: 15000 });
    await f.evaluate(() => { const b = [...document.querySelectorAll('[data-tab],button')].find(x => /Importar/.test(x.textContent) && x.offsetParent); if (b) b.click(); });
    await page.waitForTimeout(300);

    const colar = async (txt, per = '2026-11') => {
      await f.evaluate(([t, p]) => { document.querySelector('#impPer').value = p; document.querySelector('#impTxt').value = t; interpretPaste(); }, [txt, per]);
      await page.waitForTimeout(450);
      return f.evaluate(() => { const b = document.querySelector('#btnDoImp'); const pv = document.querySelector('#impPrev').innerText;
        return { dis: !b || b.disabled, msg: pv.includes('Moeda incorreta para importação de Waste'), ok: /Moeda conferida: tudo em BRL/.test(pv), naoId: /Importação inválida: o arquivo não tem a coluna Moeda/.test(pv), ck: !!document.querySelector('#moedaOk'), sk: !!document.querySelector('#substOk'), n: IMP && IMP.R ? IMP.R.recs.length : null, dup: IMP && IMP.R ? IMP.R.dupI : null }; });
    };
    const importar = async () => { await f.evaluate(() => doImport()); await page.waitForTimeout(700); };
    const linhas = ord => f.evaluate(o => B.rows.filter(r => r.ordem === o && !r.sup).map(r => ({ comp: r.comp, moeda: r.moeda, cR: r.cR })), ord);

    // base de partida: 3 ordens em BRL; 2 delas passam a USD (como se tivessem sido importadas antes do bloqueio)
    for (const o of ['555000011', '555000012', '555000013']) { await colar(variante('BRL', o)); await importar(); }
    const antes = await f.evaluate(() => B.rows.filter(r => !r.sup).length), T = await f.evaluate(() => new Set(B.rows.filter(r => !r.sup).map(r => r.ordem)).size);
    await f.evaluate(() => { B.rows.forEach(r => { if (['555000011', '555000012'].includes(r.ordem)) r.moeda = 'USD'; }); renderAll(); });
    await page.waitForTimeout(300);
    const aviso = await f.evaluate(() => ({ av: (document.querySelector('#reimpMoedaAviso') || {}).innerText || '', box: (document.querySelector('#reimpMoedaBox') || {}).innerText || '', q: qualityIssues().some(i => /moeda diferente de BRL/.test(i.t || i.titulo || i.nome || JSON.stringify(i))) }));
    assert.ok(new RegExp('2 de ' + T + ' ordens precisam ser reimportadas em BRL').test(aviso.av), 'aviso no topo: ' + aviso.av);
    assert.ok(new RegExp('2 de ' + T + ' ordens precisam ser reimportadas em BRL').test(aviso.box) && /555000011/.test(aviso.box) && /555000012/.test(aviso.box) && !/555000013 \(/.test(aviso.box), 'lista na aba Importar: ' + aviso.box.slice(0, 300));
    assert.ok(/substitui a ordem que já existe/.test(aviso.box) && /sem duplicar/.test(aviso.box), 'a nota explica que substitui sem duplicar');
    assert.ok(aviso.q, 'Qualidade dos dados continua apontando');
    console.log('ok 1) 2 de 3 ordens gravadas em USD: aviso no topo e lista de "a reimportar" na aba Importar, com a explicação');

    // prévia do arquivo em BRL avisa quantas ordens fora de BRL ele substitui
    const p = await colar(variante('BRL', '555000011') + '\n' + variante('BRL', '555000012').split('\n').slice(1).join('\n'));
    const pv = await f.evaluate(() => document.querySelector('#impPrev').innerText);
    assert.ok(/substitui \d+ ordem\(ns\) que estavam gravadas fora de BRL/.test(pv), 'a prévia avisa a substituição: ' + pv.slice(0, 200));
    console.log('ok 2) a prévia do arquivo em BRL diz quantas ordens em USD ele substitui');

    // reimportar tudo em BRL: substitui, sem duplicar, e a ordem sai da lista
    for (const o of ['555000011', '555000012']) { await colar(variante('BRL', o)); await importar(); }
    const depois = await f.evaluate(() => ({ vig: B.rows.filter(r => !r.sup).length, porOrd: ['555000011', '555000012', '555000013'].map(o => B.rows.filter(r => r.ordem === o && !r.sup).length), moedas: [...new Set(B.rows.filter(r => !r.sup).map(r => r.moeda || 'BRL'))], av: !!document.querySelector('#reimpMoedaAviso'), box: (document.querySelector('#reimpMoedaBox') || {}).innerText || '' }));
    assert.equal(depois.vig, antes, 'mesmo total de linhas vigentes: nada duplicado (' + antes + ' → ' + depois.vig + ')');
    assert.deepEqual(depois.porOrd, [15, 15, 15], 'cada ordem com as suas 15 linhas');
    assert.deepEqual(depois.moedas, ['BRL'], 'tudo em BRL');
    assert.ok(!depois.av && new RegExp('Todas as ' + T + ' ordens da base estão em BRL').test(depois.box), 'o aviso some e a aba confirma: ' + depois.box);
    console.log('ok 3) reimportação em BRL substitui as ordens em USD, sem duplicar; o aviso some sozinho');

    // modo "ordem e mês": a nota pede a mesma competência
    await f.evaluate(() => { B.config.ver = 'ordem+per'; B.rows.forEach(r => { if (r.ordem === '555000013') r.moeda = 'USD'; }); renderAll(); });
    const mes = await f.evaluate(() => (document.querySelector('#reimpMoedaBox') || {}).innerText || '');
    assert.ok(/mesma ordem e mesma competência/.test(mes), 'versão por ordem e mês: ' + mes.slice(0, 200));
    console.log('ok 4) com versão por ordem e mês, a nota pede a mesma competência');

    assert.deepEqual(erros, [], 'sem erro de JavaScript'); console.log('ok sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
