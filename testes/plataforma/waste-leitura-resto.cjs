// Waste (WASTE-LEITURA-RESTO): as leituras que não mexem em número da base também ficam presas à leitura mais nova e à pasta em que começaram.
// 1) Pasta de entrada (renderEntrada): a lista da pasta anterior que chega depois da troca não aparece; "Interpretar" com a pasta trocada não lê.
// 2) Importar arquivo (readFile): o arquivo escolhido antes, que termina de ler depois, não troca a prévia do escolhido por último.
// 3) Logo (Logo.load): a logo da pasta anterior que chega depois não fica.
// 4) Ações de Iniciativas (WAc.ler): a leitura mais antiga que termina por último, ou a de outra pasta, não troca as ações.
// Pastas fictícias no próprio quadro (demonstração); nada é gravado.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [], externos = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Waste');
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length && typeof renderEntrada === 'function' && document.getElementById('entradaBox'));
    await f.evaluate(() => {
      const nf = () => { const e = new Error('não existe'); e.name = 'NotFoundError'; throw e; };
      window.__segura = () => { const s = {}; s.p = new Promise(r => { s.solta = r; }); return s; };
      window.__espera = ms => new Promise(r => setTimeout(r, ms || 40));
      // pasta fictícia: a pasta de entrada tem um arquivo com o nome da pasta; Logo.png com o nome da pasta; a listagem e a logo podem ser seguradas
      window.__removidos = []; window.__escritos = [];
      window.__pasta = (nome, seg = {}) => { const arq = 'kkbc-pasta-' + nome + '.csv', falha = seg.falha;
        const grava = (pre, seg2) => ({ getFileHandle: async n => ({ createWritable: async () => ({ write: async () => {}, close: async () => { __escritos.push(nome + ':' + pre + n); if (seg2) await seg2.p; } }) }), removeEntry: async n => { __removidos.push(nome + ':' + pre + n); } });
        const feito = grava('feito/'), orig = grava('orig/', seg.orig);
        const ent = { entries: async function* () { if (falha) nf(); if (seg.lista) await seg.lista.p; yield [arq, { kind: 'file', name: arq, getFile: async () => new File(['x'], arq) }]; },
          removeEntry: async n => { __removidos.push(nome + ':' + n); }, getDirectoryHandle: async n => n === DIR_DONE.split('/')[1] ? feito : nf(), getFileHandle: async () => nf() };
        return { nome, name: nome, kind: 'directory', isSameEntry: async o => !!o && o.nome === nome, getDirectoryHandle: async n => { if (n === DIR_IN && window.__trocaEnt) { window.__trocaEnt = 0; ST.dir = __pasta('B'); } return n === DIR_IN ? ent : n === DIR_ORIG ? orig : nf(); },
          getFileHandle: async n => { if (n !== 'Logo.png') nf(); return { getFile: async () => { if (seg.logo) await seg.logo.p; return new File(['logo-' + nome], 'Logo.png', { type: 'image/png' }); } }; } }; };
      window.__av = []; const t0 = toast; toast = (...x) => { __av.push(String(x[0])); return t0(...x); };
      window.__S0 = { mode: ST.mode, dir: ST.dir }; window.__volta = () => Object.assign(ST, __S0);
    });

    await caso('pasta de entrada: a lista da pasta anterior que chega depois da troca não aparece', async () => {
      const r = await f.evaluate(async () => { const s = __segura(); ST.mode = 'pasta'; ST.dir = __pasta('A', { lista: s }); const p = renderEntrada(); await __espera();
        ST.dir = __pasta('B'); await renderEntrada(); s.solta(); await p; await __espera(); const t = document.getElementById('entradaBox').innerHTML; __volta(); return t; });
      assert.match(r, /pasta-B/, 'a lista da pasta conectada: ' + r); assert.doesNotMatch(r, /pasta-A/, 'a lista da pasta anterior apareceu');
    });

    await caso('pasta de entrada: "Interpretar" com a pasta trocada não lê o arquivo da pasta anterior', async () => {
      const r = await f.evaluate(async () => { const rf = readFile, lidos = []; readFile = async (fl, e) => { lidos.push(fl.name); };
        try { ST.mode = 'pasta'; ST.dir = __pasta('A'); await renderEntrada(); ST.dir = __pasta('B'); document.getElementById('entGo').click(); await __espera(80); return lidos; } finally { readFile = rf; __volta(); } });
      assert.deepEqual(r, [], 'leu o arquivo da pasta anterior: ' + r);
    });

    await caso('importar: o arquivo escolhido antes, que termina de ler depois, não troca a prévia do último', async () => {
      const r = await f.evaluate(async () => { const s = __segura(), csv = 'Ordem;Componente\n1;2\n';
        const lento = { name: 'a-antes.csv', size: csv.length, lastModified: 1, text: async () => { await s.p; return csv; } }, rapido = new File([csv], 'b-depois.csv');
        const p = readFile(lento); await __espera(); await readFile(rapido); const depois = document.getElementById('impSrc').textContent; s.solta(); await p; await __espera();
        return [depois, document.getElementById('impSrc').textContent]; });
      assert.equal(r[0], 'Arquivo: b-depois.csv'); assert.equal(r[1], 'Arquivo: b-depois.csv', 'a leitura antiga trocou a prévia');
    });

    await caso('importar da pasta de entrada: o arquivo lido depois da troca de pasta não entra na prévia', async () => {
      const r = await f.evaluate(async () => { const s = __segura(), csv = 'Ordem;Componente\n1;2\n', antes = document.getElementById('impSrc').textContent;
        ST.mode = 'pasta'; ST.dir = __pasta('A'); const lento = { name: 'pasta-A.csv', size: csv.length, lastModified: 1, text: async () => { await s.p; return csv; } };
        const p = readFile(lento, true); await __espera(); ST.dir = __pasta('B'); s.solta(); await p; await __espera(); const t = document.getElementById('impSrc').textContent; __volta(); return [antes, t]; });
      assert.equal(r[1], r[0], 'entrou na prévia o arquivo da pasta anterior: ' + r[1]);
    });

    await caso('logo: a da pasta anterior que chega depois da troca não fica', async () => {
      const r = await f.evaluate(async () => { const s = __segura(); ST.mode = 'pasta'; ST.dir = __pasta('A', { logo: s }); const p = Logo.load(); await __espera();
        ST.dir = __pasta('B'); await Logo.load(); s.solta(); await p; await __espera(); const t = Logo.url ? await (await fetch(Logo.url)).text() : null; __volta(); return t; });
      assert.equal(r, 'logo-B');
    });

    await caso('ações: a leitura mais antiga que termina por último, ou a de outra pasta, não troca as ações', async () => {
      const r = await f.evaluate(async () => { const cu = vacFicha.carregarUma, da = vacFicha.dados, x0 = WAc.x, l0 = WAc.lidoEm; let cur = null; const out = {};
        const pede = (v, s) => () => (async () => { if (s) await s.p; cur = { estado: 'pasta', d: { v } }; })();
        try { ST.mode = 'pasta'; ST.dir = __pasta('A'); vacFicha.dados = () => cur;
          let s = __segura(), seq = [pede('velha', s), pede('nova')]; vacFicha.carregarUma = () => seq.shift()();
          const p1 = WAc.ler(1); await __espera(); await WAc.ler(2); s.solta(); await p1; await __espera(); out.ordem = WAc.x && WAc.x.d.v;
          s = __segura(); seq = [pede('pasta-A', s)]; const p2 = WAc.ler(3); await __espera(); const lido = WAc.lidoEm; ST.dir = __pasta('B'); s.solta(); await p2; await __espera();
          out.pasta = WAc.x && WAc.x.d.v; out.lidoEmMudou = WAc.lidoEm !== lido; return out;
        } finally { vacFicha.carregarUma = cu; vacFicha.dados = da; WAc.x = x0; WAc.lidoEm = l0; __volta(); } });
      assert.equal(r.ordem, 'nova', 'a leitura antiga trocou as ações'); assert.equal(r.pasta, 'nova', 'entraram as ações da pasta anterior'); assert.equal(r.lidoEmMudou, false, 'a leitura da pasta anterior contou como lida');
    });

    // r2 (juiz): a prévia montada com o arquivo da pasta de entrada fica presa à pasta; leitura que some avisa; mesma pasta reconectada não é troca
    const LISTA = fs.readFileSync(path.resolve(__dirname, '../amostras/kkbc_lista_grupos.txt'), 'utf8').replace(/USD/g, 'BRL');
    const importa = (entrada, conf) => f.evaluate(async ({ L, entrada, conf }) => { const c0 = commit, cf = window.confirm, pr = window.prompt, gravou = []; __removidos.length = 0; __av.length = 0; let pediu = null;
      commit = async (l) => { gravou.push(l); }; window.confirm = m => { pediu = m; return conf; }; window.prompt = () => 'Pessoa Teste';
      try { ST.mode = 'pasta'; ST.dir = __pasta('A'); document.getElementById('impPer').value = '2026-11'; await readFile(new File([L], 'kkbc-pasta-A.txt'), entrada); for (let i = 0; i < 50 && !(IMP && IMP._impacto); i++) await __espera(50);
        const montou = !!(IMP && IMP.R && IMP.R.recs.length) && !document.getElementById('btnDoImp').disabled; ST.dir = __pasta('B'); await renderEntrada(); await doImport(); await __espera(80);
        return { montou, gravou, removidos: [...__removidos], pediu, av: __av.join(' | '), previa: !!IMP };
      } finally { commit = c0; window.confirm = cf; window.prompt = pr; IMP = null; __volta(); } }, { L: LISTA, entrada, conf });
    await caso('r2 prévia da pasta de entrada: trocou a pasta, a prévia sai com aviso e a importação não grava nem tira arquivo da entrada', async () => {
      const r = await importa(true, true); assert.ok(r.montou, 'a prévia não montou');
      assert.deepEqual([r.gravou, r.removidos], [[], []], 'gravou na outra pasta: ' + JSON.stringify(r)); assert.equal(r.previa, false, 'a prévia da pasta anterior ficou'); assert.match(r.av, /A pasta mudou\. Escolha o arquivo de novo\./);
    });
    await caso('r2 prévia de arquivo do computador: com a pasta trocada, a confirmação mostra a pasta que recebe e nada sai da entrada', async () => {
      let r = await importa(false, false); assert.ok(r.montou); assert.match(r.pediu || '', /"B"/, 'não pediu confirmação com a pasta: ' + JSON.stringify(r)); assert.deepEqual([r.gravou, r.removidos], [[], []]);
      r = await importa(false, true); assert.equal(r.gravou.length, 1, 'confirmado, importa: ' + JSON.stringify(r)); assert.deepEqual(r.removidos, []);
    });
    await caso('r2 "Interpretar": pasta trocada durante a leitura avisa; a mesma pasta reconectada não é troca', async () => {
      const r = await f.evaluate(async () => { const csv = 'Ordem;Componente\n1;2\n', out = {}; const lento = (n, s) => ({ name: n, size: csv.length, lastModified: 1, text: async () => { await s.p; return csv; } });
        try { ST.mode = 'pasta'; __av.length = 0; let s = __segura(); ST.dir = __pasta('A'); let p = readFile(lento('outra.csv', s), true); await __espera(); ST.dir = __pasta('B'); s.solta(); await p; await __espera(); out.troca = __av.join(' | ');
          s = __segura(); ST.dir = __pasta('A'); p = readFile(lento('mesma-pasta.csv', s), true); await __espera(); ST.dir = __pasta('A'); s.solta(); await p; await __espera(); out.mesma = document.getElementById('impSrc').textContent; return out; } finally { __volta(); } });
      assert.match(r.troca, /A pasta mudou\. Escolha o arquivo de novo\./); assert.equal(r.mesma, 'Arquivo: mesma-pasta.csv', 'a mesma pasta reconectada foi tratada como troca');
    });
    await caso('r2 Limpar ou colar durante uma leitura lenta: a leitura antiga não volta com a prévia', async () => {
      const r = await f.evaluate(async () => { const csv = 'Ordem;Componente\n1;2\n', out = {};
        for (const k of ['limpar', 'colar']) { const s = __segura(), p = readFile({ name: 'lenta-' + k + '.csv', size: csv.length, lastModified: 1, text: async () => { await s.p; return csv; } }); await __espera();
          if (k === 'limpar') document.getElementById('btnLimparImp').click(); else { document.getElementById('impTxt').value = 'Ordem;Componente\n9;9\n'; interpretPaste(); }
          s.solta(); await p; await __espera(); out[k] = document.getElementById('impSrc').textContent; }
        document.getElementById('btnLimparImp').click(); return out; });
      assert.equal(r.limpar, '', 'voltou depois de Limpar: ' + r.limpar); assert.equal(r.colar, 'Fonte: texto colado', 'trocou o texto colado: ' + r.colar);
    });
    await caso('r2 contador da aba Importar: zera quando a pasta de entrada não pode ser lida', async () => {
      const r = await f.evaluate(async () => { const nav = () => document.querySelector('#nav [data-t=importar]').textContent.trim();
        try { ST.mode = 'pasta'; ST.dir = __pasta('A'); await renderEntrada(); const antes = nav(); ST.dir = __pasta('C', { falha: true }); await renderEntrada(); return [antes, nav()]; } finally { __volta(); } });
      assert.equal(r[0], 'Importar 1'); assert.equal(r[1], 'Importar', 'o contador ficou com a pasta anterior');
    });

    // r3 (juiz): texto colado também pergunta pela pasta; a pasta é conferida de novo dentro da trava; a retirada da entrada usa a pasta da prévia
    await caso('r3 texto colado em A, pasta trocada para B: Importar pergunta pela pasta e, sem confirmar, não grava', async () => {
      const r = await f.evaluate(async L => { const c0 = commit, cf = window.confirm, pr = window.prompt, gravou = []; let pediu = null;
        commit = async l => { gravou.push(l); }; window.confirm = m => { pediu = m; return false; }; window.prompt = () => 'Pessoa Teste';
        try { ST.mode = 'pasta'; ST.dir = __pasta('A'); document.getElementById('impPer').value = '2026-11'; document.getElementById('impTxt').value = L; interpretPaste();
          for (let i = 0; i < 50 && !(IMP && IMP._impacto); i++) await __espera(50); ST.dir = __pasta('B'); await doImport(); return { pediu, gravou };
        } finally { commit = c0; window.confirm = cf; window.prompt = pr; IMP = null; document.getElementById('btnLimparImp').click(); __volta(); } }, LISTA);
      assert.match(r.pediu || '', /"B"/, 'não pediu confirmação: ' + JSON.stringify(r)); assert.deepEqual(r.gravou, []);
    });
    await caso('r3 pasta trocada enquanto a cópia do original grava: nada é aplicado e só a cópia criada é apagada', async () => {
      const r = await f.evaluate(async L => { const cb = commitBase, pr = window.prompt, aplicou = []; __removidos.length = 0; __escritos.length = 0; __av.length = 0;
        commitBase = async l => { aplicou.push(l); }; window.prompt = () => 'Pessoa Teste';
        try { const s = __segura(); ST.mode = 'pasta'; ST.dir = __pasta('A', { orig: s }); document.getElementById('impPer').value = '2026-11'; await readFile(new File([L], 'do-computador.txt'), false);
          for (let i = 0; i < 50 && !(IMP && IMP._impacto); i++) await __espera(50); const p = doImport(); await __espera(80); ST.dir = __pasta('B'); s.solta(); await p; await __espera(80);
          return { aplicou, escritos: [...__escritos], removidos: [...__removidos], av: __av.join(' | ') };
        } finally { commitBase = cb; window.prompt = pr; IMP = null; __volta(); } }, LISTA);
      assert.equal(r.escritos.filter(x => /^A:orig\//.test(x)).length, 1, 'a cópia do original não foi criada em A: ' + JSON.stringify(r));
      assert.deepEqual(r.aplicou, [], 'aplicou na outra pasta: ' + JSON.stringify(r)); assert.deepEqual(r.removidos, r.escritos.filter(x => /^A:orig\//.test(x)), 'não apagou só a cópia criada: ' + JSON.stringify(r));
      assert.match(r.av, /A pasta mudou/);
    });
    await caso('r3 retirada da entrada: a cópia em Processados vai para a pasta da prévia, mesmo que a pasta mude no meio', async () => {
      const r = await f.evaluate(async L => { const c0 = commit, pr = window.prompt; __removidos.length = 0; __escritos.length = 0;
        commit = async () => { window.__trocaEnt = 1; }; window.prompt = () => 'Pessoa Teste';
        try { ST.mode = 'pasta'; ST.dir = __pasta('A'); document.getElementById('impPer').value = '2026-11'; await readFile(new File([L], 'kkbc-pasta-A.txt'), true);
          for (let i = 0; i < 50 && !(IMP && IMP._impacto); i++) await __espera(50); await doImport(); await __espera(80); return { escritos: __escritos.filter(x => /feito\//.test(x)), removidos: [...__removidos] };
        } finally { commit = c0; window.prompt = pr; window.__trocaEnt = 0; IMP = null; __volta(); } }, LISTA);
      assert.deepEqual(r.escritos.filter(x => !/^A:/.test(x)), [], 'Processados foi para outra pasta: ' + JSON.stringify(r));
    });
    assert.deepEqual(erros, [], 'erro na página: ' + erros.join(' | ')); assert.deepEqual(externos, [], 'pedido externo');
  } catch (e) { falhas.push('geral: ' + e.message); } finally { if (browser) await browser.close(); srv.close(); }
  if (falhas.length) { console.error(falhas.length + ' falha(s):\n' + falhas.join('\n')); process.exit(1); }
  console.log('ok waste-leitura-resto');
})();
