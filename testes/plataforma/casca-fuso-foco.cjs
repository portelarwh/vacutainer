// FUSO-FONTES e CTRP-05 (22/12/2026), casca.
// (1) A demonstração abre igual com o aparelho em Brasília, Los Angeles e Tóquio: o cenário da casca anda no dia da planta (fuso do cadastro), como o
//     dos módulos. Antes, em Tóquio depois da meia-noite local, a casca ficava um dia à frente e a Visão da linha mostrava OEE "—" (0 de 69 reportes).
//     "Publicação das fontes", a coluna "Atualização publicada" da Saúde dos dados e o "Gerado em" do resumo exportado usam o dia e a hora da planta.
// (2) Aparelho em Tóquio: saindo da demonstração e trocando de pasta, cadastro sem fuso ou com fuso inválido mostra a hora do aparelho, sem herdar o
//     fuso anterior nem quebrar a tela. O foco relê as bases no máximo a cada 1,5 s, como os módulos; foco dentro da janela vira uma releitura única no
//     fim dela (gravação de outra estação aparece sem esperar o intervalo de 1 min); o botão Atualizar relê na hora.
//     Relógio do computador atrasado depois de aberto não adia a releitura do foco além da janela.
//     O temporizador do foco é limpo na desmontagem (o efeito só desmonta ao fechar a página; conferido no código).
// Pasta fictícia em OPFS e dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
(async () => {
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(require('./chromium.cjs')());
  try {
    // 1) mesmo instante, três fusos do aparelho: 27/11 13:00 em Brasília, 08:00 em Los Angeles e 28/11 01:00 em Tóquio
    const vis = {};
    for (const tz of ['America/Sao_Paulo', 'America/Los_Angeles', 'Asia/Tokyo']) {
      const ctx = await b.newContext({ timezoneId: tz, viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
      p.on('pageerror', e => erros.push(e.message));
      await p.clock.setFixedTime(new Date('2026-11-27T16:00:00Z'));
      await p.goto(base + '?demo=1'); await p.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
      await p.waitForFunction(() => /Publicação das fontes: Produção \d/.test(document.body.innerText), null, { timeout: 30000 });
      const t = (await p.locator('body').innerText()).replace(/\s+/g, ' ');
      vis[tz] = { oee: (t.match(/OEE publicado (\S+)/) || [])[1], reportes: (t.match(/(\d+ de \d+) reportes/) || [])[1], pub: (t.match(/Publicação das fontes: ([^·]+·[^C]+?) Conferir/) || [])[1] };
      /* "Gerado em" do resumo exportado (janela de impressão trocada por uma que só guarda o HTML) */
      await p.evaluate(() => { window.open = () => ({ document: { write: h => { window.__rel = h; }, close() { } }, focus() { }, print() { } }); });
      await p.getByRole('button', { name: 'Exportar resumo' }).click();
      vis[tz].gerado = await p.evaluate(() => (String(window.__rel || '').match(/Gerado em ([^.<]+)\./) || [])[1]);
      /* Saúde dos dados › Fontes e revisões: coluna "Atualização publicada" de cada fonte */
      await p.evaluate(() => { location.hash = '#/saude'; }); await p.getByText('Atualização publicada').first().waitFor({ timeout: 30000 });
      vis[tz].saude = await p.evaluate(() => { const T = [...document.querySelectorAll('table')].find(t => /Atualização publicada/.test(t.innerText)), H = [...T.querySelectorAll('thead th')].map(th => th.innerText.trim()), i = H.indexOf('Atualização publicada');
        return [...T.querySelectorAll('tbody tr')].map(r => r.cells[0].innerText.trim() + ' ' + r.cells[i].innerText.trim()).join(' | '); });
      assert.deepEqual(erros, [], tz + ': sem erro de JavaScript');
      await ctx.close();
    }
    const sp = vis['America/Sao_Paulo'];
    assert.ok(sp.oee && sp.oee !== '—' && sp.reportes, 'Brasília abre com OEE publicado: ' + JSON.stringify(sp));
    for (const tz of ['America/Los_Angeles', 'Asia/Tokyo']) assert.deepEqual(vis[tz], sp, `${tz}: a Visão da linha é a mesma de Brasília (dia e hora da planta): ` + JSON.stringify(vis));
    assert.match(sp.gerado || '', /^27\/11\/2026, 13:00/, 'resumo exportado: "Gerado em" na hora da planta: ' + sp.gerado);
    assert.match(sp.saude || '', /Produção 26\/11\/2026/, 'Saúde dos dados: dia da planta (como o Status): ' + sp.saude);
    console.log(`ok demonstração igual em Brasília, Los Angeles e Tóquio: OEE ${sp.oee}, ${sp.reportes} reportes, publicação ${sp.pub.trim()}, resumo gerado em ${sp.gerado}, Saúde dos dados ${sp.saude.slice(0, 60)}…`);

    // 2) aparelho em Tóquio: saída da demonstração, troca de pasta, cadastro sem fuso ou com fuso inválido, e foco
    const cache = await generate();
    const ctx = await b.newContext({ timezoneId: 'Asia/Tokyo', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => {
      if (window.top !== window) return;   /* conta só as leituras da casca */
      window.__lidasT = []; const orig = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = async function () { if (this.name === 'paradas-base.json' && !window.__gravando) window.__lidasT.push(Date.now()); return orig.call(this); };
    });
    /* pastas fictícias: A com fuso de Brasília, B sem fuso, C com fuso inválido; Paradas publicada em 01/12/2026 15:00 UTC */
    const pastas = { 'Pasta-Fuso-SP': 'America/Sao_Paulo', 'Pasta-Sem-Fuso': null, 'Pasta-Fuso-Invalido': 'Planeta/Inexistente' };
    const prepararPastas = () => p.evaluate(async ({ bases, files, pastas }) => {
      const opfs = await navigator.storage.getDirectory();
      for (const [nome, fuso] of Object.entries(pastas)) {
        const dir = await (await opfs.getDirectoryHandle(nome, { create: true })).getDirectoryHandle('00. Bases', { create: true });
        for (const [id, file] of Object.entries(files)) {
          if (!bases[id]) continue; const o = JSON.parse(JSON.stringify(bases[id]));
          if (id === 'cad') { o.parametros = Object.assign({}, o.parametros); if (fuso) o.parametros.fusoHorario = fuso; else delete o.parametros.fusoHorario; }
          if (id === 'paradas') o.updatedAt = '2026-12-01T15:00:00.000Z';
          const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close();
        }
      }
    }, { bases: cache.bases, files, pastas });
    const usar = nome => p.evaluate(async n => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); window.showDirectoryPicker = async () => h; }, nome);
    const paradasPub = async (esperado, msg) => {
      const ok = await p.waitForFunction(e => (document.body.innerText.match(/Paradas (\d\d\/\d\d\/\d{4}, \d\d:\d\d)/) || [])[1] === e, esperado, { timeout: 30000 }).then(() => true, () => false);
      const visto = (await p.locator('body').innerText()).match(/Paradas (\d\d\/\d\d\/\d{4}, \d\d:\d\d)/);
      assert.ok(ok, `${msg}: Paradas ${esperado} (visto: ${visto && visto[1]})`);
    };
    const abrirPasta = async nome => { await p.goto(base + '#/oee'); await usar(nome); await require('./conectar-pasta.cjs')(p, nome); await p.goto(base + '#/'); };

    // demonstração (fuso do cenário) e saída pelo botão
    await p.goto(base + '?demo=1'); await p.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await p.waitForFunction(() => /Publicação das fontes: Produção \d/.test(document.body.innerText), null, { timeout: 30000 });
    await p.locator('.demo-strip').getByRole('button', { name: /Sair da demonstração/ }).click();
    await p.waitForFunction(() => !/[?&]demo=1/.test(location.search), null, { timeout: 30000 });
    await p.locator('.heading-actions').locator('[data-act="connect"]').waitFor({ timeout: 60000 });
    await prepararPastas();
    // B sem fuso depois da demonstração: hora do aparelho (Tóquio), não a do cenário
    await abrirPasta('Pasta-Sem-Fuso');
    await paradasPub('02/12/2026, 00:00', 'saída da demonstração + cadastro sem fuso: hora do aparelho');
    // A com fuso de Brasília
    await abrirPasta('Pasta-Fuso-SP');
    await paradasPub('01/12/2026, 12:00', 'troca de pasta para cadastro com fuso: hora da planta');
    console.log('ok saída da demonstração e troca de pasta: sem fuso mostra a hora do aparelho; com fuso, a da planta');

    // foco (na pasta A): fora da janela relê na hora; gravação de outra estação no meio da janela aparece no fim dela
    await p.waitForTimeout(2000);
    const lidas = () => p.evaluate(() => window.__lidasT.length), foco = () => p.evaluate(() => window.dispatchEvent(new Event('focus')));
    let n0 = await lidas();
    await foco(); await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 10000 });
    const n1 = await lidas();
    await foco(); await p.waitForTimeout(200);   /* dentro da janela */
    const gravou = await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Fuso-SP')).getDirectoryHandle('00. Bases');
      window.__gravando = true; try { const h = await d.getFileHandle('paradas-base.json'), o = JSON.parse(await (await h.getFile()).text()); o.updatedAt = '2026-12-01T18:30:00.000Z';
        const w = await h.createWritable(); await w.write(JSON.stringify(o)); await w.close(); return Date.now(); } finally { window.__gravando = false; } });   /* outra estação; a leitura do próprio teste não conta */
    for (let i = 0; i < 4; i++) { await foco(); await p.waitForTimeout(100); }
    assert.equal((await lidas()) - n1, 0, 'focos dentro da janela não releem na hora');
    await paradasPub('01/12/2026, 15:30', 'gravação de outra estação no meio da janela aparece no fim dela, sem esperar o intervalo de 1 min');
    const depois = await p.evaluate(() => window.__lidasT.slice());
    assert.equal(depois.length - n1, 1, `focos dentro da janela viram uma releitura única no fim dela (releu ${depois.length - n1})`);
    assert.ok(depois[depois.length - 1] > gravou, 'a releitura do fim da janela vem depois da gravação');
    console.log('ok foco: fora da janela relê na hora; 5 focos dentro de 1,5 s viram 1 releitura no fim da janela e a gravação de outra estação aparece');
    await p.waitForTimeout(2000); await foco(); await p.waitForFunction(n => window.__lidasT.length > n, depois.length, { timeout: 10000 });
    n0 = await lidas();
    await p.locator('.heading-actions').getByRole('button', { name: 'Atualizar' }).click();
    await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 1000 });
    console.log('ok Atualizar relê na hora, mesmo logo depois de um foco');
    // relógio do computador atrasado 1 min depois de aberto: a releitura do foco não fica adiada além da janela de 1,5 s
    await p.waitForTimeout(2000); n0 = await lidas(); await foco(); await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 10000 });
    await p.waitForTimeout(1000); n0 = await lidas();   /* sem releitura pendente */
    await p.evaluate(() => { const real = Date.now.bind(Date); window.__dateNowReal = real; Date.now = () => real() - 60000; });
    try {
      await foco(); await p.waitForTimeout(100); await foco();
      const ok = await p.waitForFunction(n => window.__lidasT.length > n, n0, { timeout: 4000 }).then(() => true, () => false);
      assert.ok(ok, 'relógio atrasado: o foco relê em até 1,5 s, sem esperar o relógio alcançar a última leitura');
    } finally { await p.evaluate(() => { Date.now = window.__dateNowReal; }); }
    console.log('ok relógio do computador atrasado: o foco relê dentro da janela de 1,5 s');

    // C com fuso inválido depois de A: não quebra e não herda o fuso de A
    await abrirPasta('Pasta-Fuso-Invalido');
    await paradasPub('02/12/2026, 00:00', 'troca para cadastro com fuso inválido: hora do aparelho, sem herdar o fuso da pasta anterior');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok fuso inválido: a tela abre com a hora do aparelho, sem herdar o fuso da pasta anterior e sem erro de JavaScript');
    await ctx.close();
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
