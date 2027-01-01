// PROD-ABRE, 2ª devolução do juiz da coordenação (22/12/2026). Exclusivamente dados fictícios. Cada caso falha no código anterior.
// 10 criar base nova não apaga a pendência de ontem (oferece); 11 digitado em modo local + conexão recusada: a pendência guarda o digitado
// (não a base em espera) e o aviso lista data, linha e turno; 12 o período escolhido por clique continua quando a pasta volta;
// 12b voltar do Waste aplica o período da casca; 13 contrato 10: cópia de versão anterior não vira a base criada; 14 a 19 leitor único "base já conhecida que sumiu = erro":
// Ordens (gravar e carregar; 14b 0 byte na 1ª leitura e falha 1 vez ao gravar; 14c criar com cópia local pede confirmação; 14d também quando o arquivo já lido sumiu), importar JSON, backup manual, restaurar, criar relê como a abertura, cadastro recusado;
// 20 sem sessão ao criar o motivo é a sessão; 21 um diálogo só para criar; 22 duas conexões: a mais recente vence;
// 23 duas abas; 24 pasta nova com cópia local; 25 base de versão anterior já na pasta; 26 avisos novos em 360/390 px, DejaVu, CPU 4x;
// 27 0 byte em 3 e 6 leituras seguidas na abertura e em Conectar.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const PASTA = 'Pasta-Abre-Juiz-B', PASTA2 = 'Pasta-Abre-Juiz-B2', TITULO = 'Módulo Produção';
(async () => {
  const cache = await generate();
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 1000 } });
  const erros = [];
  try {
    await ctx.addInitScript(() => {
      if (window === top) return;
      /* cada quadro que abre recebe as N recusas (a casca pode abrir e descartar um quadro antes do que fica na tela) */
      const ss = k => { try { return +sessionStorage.getItem(k) || 0; } catch (e) { return 0; } };
      window.__restaOee = ss('__falhasOee'); window.__vazioOee = ss('__vazioOee'); window.__invalidoOee = ss('__invalidoOee'); window.__atrasoOee = ss('__atrasoOee');
      const vigia = setInterval(() => { try { if (Store.S.mode === 'local' && Store.S.status !== 'iniciando') IDB.get('dirHandle').then(h => { if (h) top.__viuLocal = (top.__viuLocal || 0) + 1; }, () => { }); } catch (e) { } }, 20); setTimeout(() => clearInterval(vigia), 120000);
      const g = FileSystemFileHandle.prototype.getFile;
      FileSystemFileHandle.prototype.getFile = function () {
        try {
          if (this.name === 'oee-vacutainer-base.json') {
            if (window.__restaOee > 0) { window.__restaOee--; top.__recusadas = (top.__recusadas || 0) + 1; const ms = window.__atrasoOee; return new Promise((_, j) => setTimeout(() => j(new DOMException('O arquivo mudou entre pegar e ler (teste).', 'NotReadableError')), ms)); }
            if (window.__vazioOee > 0) { window.__vazioOee--; top.__vazios = (top.__vazios || 0) + 1; return Promise.resolve(new File([], this.name)); }
            if (window.__invalidoOee > 0) { window.__invalidoOee--; return Promise.resolve(new File(['{"base": '], this.name)); }
          }
          if (this.name === 'ordens-base.json' && window.__vazioOrd > 0) { window.__vazioOrd--; return Promise.resolve(new File([], this.name)); }
          if (this.name === 'vacutainer-cadastros.json' && window.__recusaCad > 0) { window.__recusaCad--; return Promise.reject(new DOMException('Leitura recusada (teste).', 'NotReadableError')); }
        } catch (e) { }
        return g.apply(this, arguments);
      };
    });
    const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
    await p.clock.setFixedTime(new Date('2026-11-15T12:00:00Z'));
    await p.goto(base);
    await p.evaluate(async ({ bases, files, PASTA }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA, { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } }, { bases: cache.bases, files, PASTA });
    const seletor = () => p.evaluate(async PASTA => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA); window.showDirectoryPicker = async () => root; }, PASTA);
    const sessao = () => p.evaluate(() => { const pre = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(pre + 'vac.userId', '9099'); localStorage.setItem(pre + 'vac.user', 'Pessoa Fictícia'); localStorage.setItem(pre + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    /* quadro do módulo pronto e novo (o anterior leva a marca __velho) */
    const quadroNovo = async (ms = 45000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        const h = await p.$('iframe[title="' + TITULO + '"]:not(.abrindo)');
        const fr = h && await h.contentFrame();
        if (fr && await fr.evaluate(() => !window.__velho && !!(window.vacPagina && window.vacPagina.pronto())).catch(() => false)) return fr;
        await p.waitForTimeout(250);
      }
      const n = JSON.stringify(await p.evaluate(() => ({ quadros: [...document.querySelectorAll('iframe')].map(i => { let w; try { w = { velho: !!i.contentWindow.__velho, pronto: !!(i.contentWindow.vacPagina && i.contentWindow.vacPagina.pronto()) }; } catch (e) { w = e.message; } return [i.title, i.className, w]; }), dialogos: [...document.querySelectorAll('[role=dialog],dialog[open]')].map(d => d.innerText.slice(0, 200)), pasta: (document.querySelector('.folder-info') || {}).innerText })));
      throw new Error('o módulo não apareceu em ' + ms + ' ms (' + n + ') · erros de JavaScript: ' + JSON.stringify(erros).slice(0, 800));
    };
    const marcaVelho = fr => fr.evaluate(() => { window.__velho = 1; });
    /* um clique só, com o módulo sem pendência (com pendência, a casca mostra o aviso de troca, o que o caso 4 quer) */
    const semPendencia = () => p.evaluate(t => [...document.querySelectorAll('iframe[title="' + t + '"]')].every(i => { try { return !i.contentWindow.vacPagina.pendente(); } catch (e) { return false; } }), TITULO);
    const escolherDeNovo = async ({ comPendencia = false } = {}) => {
      if (!comPendencia) { const t0 = Date.now(); while (!(await semPendencia())) { if (Date.now() - t0 > 30000) throw new Error('o módulo continuou com pendência por 30 s'); await p.waitForTimeout(100); } }
      await p.locator('.heading-actions [data-act="connect"]').click();
    };
    const arquivo = () => p.evaluate(async ({ PASTA, n }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); return JSON.parse(await (await (await d.getFileHandle(n)).getFile()).text()); }, { PASTA, n: files.oee });



    /* apaga a cópia do navegador ('cache') da Produção sem nenhum quadro aberto (o quadro aberto a regravaria) */
    const semCopia = async () => {
      await p.goto(base + '#/'); await p.waitForTimeout(800);
      const n = await p.evaluate(async () => { let n = 0; for (const d of await indexedDB.databases()) { if (!/oee-vacutainer-app/.test(d.name)) continue;
        const db = await new Promise((r, j) => { const q = indexedDB.open(d.name); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error); });
        if (db.objectStoreNames.contains('kv')) { const ks = await new Promise(r => { const q = db.transaction('kv').objectStore('kv').getAllKeys(); q.onsuccess = () => r(q.result); });
          for (const k of ks) if (/(^|\.)cache$|(^|\.)pending$/.test(String(k))) { await new Promise(r => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = r; }); n++; } }
        db.close(); } return n; });
      return n;
    };
    const abrirCom = async (falhas, o = {}) => { await p.evaluate(([n, o]) => { sessionStorage.setItem('__falhasOee', String(n)); sessionStorage.setItem('__vazioOee', String(o.vazio || 0)); sessionStorage.setItem('__invalidoOee', String(o.invalido || 0)); sessionStorage.setItem('__atrasoOee', String(o.atraso || 0)); window.__recusadas = 0; }, [falhas, o]); await p.goto(base + '#/oee'); await p.reload(); return quadroNovo(); };
    const estado = fr => fr.evaluate(() => ({ modo: Store.S.mode, dias: (Store.S.db && Store.S.db.productionDays || []).length, status: Store.S.status, texto: document.body.innerText }));


    const fail = [];   /* cada caso registra o vermelho e segue (VERMELHO = defeito presente) */
    const caso = (ok, msg) => { if (!ok) { fail.push(msg); console.log('VERMELHO ' + msg); } else console.log('ok ' + msg); };
    /* se o defeito regravou o arquivo, ele volta ao original para os casos seguintes */
    const intacto = async rot => { const a = await arquivo(), ok = a.productionDays.length === dias0 && JSON.stringify(a).length === tamanho0; caso(ok, rot + ': o arquivo da pasta continua o mesmo (dias ' + a.productionDays.length + '/' + dias0 + ', versão ' + a.databaseVersion + ')');
      if (!ok) await p.evaluate(async ({ PASTA, n, t }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, { PASTA, n: files.oee, t: texto0 }); };
    const edita = fr => fr.evaluate(() => { try { Store.mutate(d => { d.settings.testeJuiz = 'x'; }); return true; } catch (er) { return false; } });
    const espera = (fr, fn, ms = 60000) => fr.waitForFunction(fn, null, { timeout: ms }).then(() => true, () => false);
    // 0 primeira conexão
    await p.goto(base + '#/oee'); await seletor();
    await require('./conectar-pasta.cjs')(p, PASTA); await sessao();
    let f = await quadroNovo();
    /* pronto() vem antes do fim da conexão: os casos usam a pasta lembrada (IDB dirHandle), gravada no fim do connectFolder.
       Com a máquina carregada, o caso 10 chegou a começar antes dela (dir undefined em ausenteJa). Espera a conexão terminar. */
    for (const t0 = Date.now(); !(await f.evaluate(async () => Store.S.mode === 'pasta' && !!(await IDB.get('dirHandle').catch(() => null)))); await p.waitForTimeout(200))
      if (Date.now() - t0 > 45000) throw new Error('a Produção não terminou de conectar a pasta em 45 s: ' + JSON.stringify(await estado(f)).slice(0, 300));
    const dias0 = (await arquivo()).productionDays.length; let tamanho0 = JSON.stringify(await arquivo()).length, texto0 = JSON.stringify(await arquivo());
    assert.ok(dias0 > 0, 'a base fictícia tem dias de produção: ' + dias0);
    const SV = JSON.parse(texto0).schemaVersion;
    await p.evaluate(async ({ PASTA, PASTA2, n }) => { const raiz = await navigator.storage.getDirectory(), d1 = await (await raiz.getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'), d2 = await (await raiz.getDirectoryHandle(PASTA2, { create: true })).getDirectoryHandle('00. Bases', { create: true });
      for await (const [nome, h] of d1.entries()) { if (h.kind !== 'file') continue; let t = await (await h.getFile()).text(); if (nome === n) { const j = JSON.parse(t); j.lastModifiedBy = 'Pessoa da Pasta Dois'; t = JSON.stringify(j); } const w = await (await d2.getFileHandle(nome, { create: true })).createWritable(); await w.write(t); await w.close(); } }, { PASTA, PASTA2, n: files.oee });
    /* volta ao estado de partida: arquivo original, página lendo da pasta, sem aviso nem pendência */
    const restaura = async rot => {
      await p.evaluate(async ({ PASTA, n, t }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }, { PASTA, n: files.oee, t: texto0 });
      const m = await f.evaluate(async () => { window.__restaOee = 0; window.__vazioOee = 0; window.__atrasoOee = 0; clearTimeout(Religa.t); document.querySelectorAll('.overlay').forEach(o => o.remove()); await IDB.troca([], (await IDB.chaves('pend:')).concat(['pending', 'pending.outras']));   /* 3.2.231: limpa todas as guardadas (uma chave por pendência) */
        const dir = await IDB.get('dirHandle'); try { await connectFolder(dir, false); } catch (e) { return 'erro ' + e.message; } document.querySelectorAll('.overlay').forEach(o => o.remove()); await IDB.troca([], (await IDB.chaves('pend:')).concat(['pending', 'pending.outras']));   /* 3.2.231: limpa todas as guardadas (uma chave por pendência) */ return Store.S.mode; });
      if (m !== 'pasta') console.log('aviso: ' + rot + ' restaurou em ' + m);
    };
    /* página em "aguardando" com o arquivo ausente (como na abertura sem o arquivo) */
    const ausenteJa = `async (db) => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases');
      await Store.startAwaiting(db || Model.emptyBase(Store.S.user), dir); await bd.removeEntry('oee-vacutainer-base.json').catch(() => {});
      Religa.n = 0; Religa.falhou(Object.assign(new Error('O arquivo não está na pasta (teste).'), { ausente: true }), dir); clearTimeout(Religa.t); render(); return bd; }`;
    const outra = async () => p.evaluate(async ({ PASTA, n }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); const fh = await d.getFileHandle(n); const j = JSON.parse(await (await fh.getFile()).text());
      j.databaseVersion += 1; j.lastModifiedBy = 'Outra Estação Fictícia'; j.saveId = 'sv-outra-' + j.databaseVersion; const w = await fh.createWritable(); await w.write(JSON.stringify(j)); await w.close(); return j.databaseVersion; }, { PASTA, n: files.oee });

    // 10 criar base nova com pendência de ontem: a pendência não some, é oferecida
    const r10 = await f.evaluate(async aus => { const ausente = eval(aus);
      const pd = JSON.parse(Store.serialize(Store.S.db)); pd.settings.digitadoOntem = 'ontem';
      await ausente();
      await IDB.set('pending', { db: pd, baseVersion: pd.databaseVersion, at: U.nowIso(), mode: 'pasta', baseId: pd.baseId });
      let erro = ''; try { await Religa.tenta({ criar: true }); } catch (e) { erro = e.message; }
      await new Promise(r => setTimeout(r, 300));
      const pend = (await Promise.all((await IDB.chaves('pend:')).map(k => IDB.get(k)))).concat([await IDB.get('pending')]).find(x => x && x.db && x.db.settings && x.db.settings.digitadoOntem === 'ontem');   /* 3.2.231: uma chave por pendência */
      return { erro, modo: Store.S.mode, pend: !!pend, oferta: [...document.querySelectorAll('.overlay')].some(o => /Alterações não gravadas encontradas/.test(o.innerText)) };
    }, ausenteJa);
    caso(r10.pend && r10.oferta && r10.modo === 'pasta', '10 criar base nova: a pendência de ontem continua guardada e é oferecida (' + JSON.stringify(r10) + ')');
    await restaura('10');

    // 11 digitado em modo local e conexão recusada em menos de 1,2 s: a pendência guarda o digitado; o aviso lista data, linha e turno
    const r11 = await f.evaluate(async () => {
      const dir = await IDB.get('dirHandle');
      Store.S.mode = 'local';   /* emula a página em modo local (pasta sem permissão), como no achado do juiz */
      const dia = Store.S.db.productionDays.find(d => !d.deleted && d.shifts && d.shifts.length);
      Store.mutate(d => { const x = d.productionDays.find(y => y.id === dia.id); x.shifts[0].obsJuiz = 'digitado-local'; });
      window.__restaOee = 999;
      try { await connectFolder(dir, false); } catch (e) { }
      await new Promise(r => setTimeout(r, 2500));
      const tem = (await Promise.all((await IDB.chaves('pend:')).map(k => IDB.get(k)))).concat([await IDB.get('pending')]).some(pend => pend && pend.db && pend.db.productionDays.some(d => d.shifts && d.shifts.some(s => s.obsJuiz === 'digitado-local')));
      window.__restaOee = 0; clearTimeout(Religa.t);
      await Religa.tenta(); await new Promise(r => setTimeout(r, 400));
      const ov = [...document.querySelectorAll('.overlay')].map(o => o.innerText).join(' | ');
      return { tem, modo: Store.S.mode, oferta: /Alterações não gravadas encontradas/.test(ov), local: !!document.querySelector('[data-vac-pend-local]'), itens: [...document.querySelectorAll('[data-vac-pend-itens] li')].map(l => l.innerText), dia: dia.date.slice(8, 10) + '/' + dia.date.slice(5, 7) + '/' + dia.date.slice(0, 4) };
    });
    caso(r11.tem, '11 digitado em modo local e conexão recusada: a pendência guarda o digitado, não a base em espera');
    caso(r11.oferta && r11.local && r11.itens.some(t => t.includes(r11.dia)), '11 ao ler a pasta: o aviso oferece e lista o que foi digitado (' + JSON.stringify(r11.itens) + ', ' + r11.dia + ')');
    await restaura('11');

    // 12 o período escolhido por clique continua quando a pasta volta (a casca chama de novo com o mesmo contexto)
    let r12 = null;
    if (await f.$('#gFilters [data-qp="7"]')) {
      await f.locator('#gFilters [data-qp="7"]').click(); await p.waitForTimeout(500);
      const de = await f.evaluate(() => ({ from: App.filters.from, to: App.filters.to }));
      await f.evaluate(async () => { const dir = await IDB.get('dirHandle'); await Store.startAwaiting(Store.S.db, dir); Religa.n = 0; Religa.falhou(new DOMException('Leitura recusada (teste).', 'NotReadableError'), dir); clearTimeout(Religa.t); render(); });
      await p.waitForTimeout(2000);
      await f.evaluate(() => Religa.tenta()); await p.waitForTimeout(4500);
      const depois = await f.evaluate(() => ({ from: App.filters.from, to: App.filters.to, modo: Store.S.mode }));
      r12 = { de, depois };
    }
    caso(r12 && r12.de.from === '2026-11-09' && r12.depois.from === r12.de.from && r12.depois.to === r12.de.to && r12.depois.modo === 'pasta', '12 "7 dias" por clique continua depois que a pasta volta (' + JSON.stringify(r12) + ')');
    // 12b clique da pessoa: voltar de outro módulo (Waste) aplica de novo o período da casca, como na main (só a reconexão automática mantém).
    // o período da casca é o mês corrente (QP3) no relógio fixo do teste. Antes ele era lido da Produção antes do caso 12, que pode não estar nele: PERIODO-RECONEXAO, medido em periodo-reconexao
    const CASCA = { from: '2026-11-01', to: '2026-11-15' };
    let r12b = null;
    if (r12) {
      await p.evaluate(() => { location.hash = '#/perdas'; }); await p.locator('iframe[title="Módulo Waste"]:not(.abrindo)').waitFor({ timeout: 60000 }); await p.waitForTimeout(2500);
      const saiu = await f.evaluate(() => ({ from: App.filters.from, to: App.filters.to }));
      caso(saiu.from === r12.de.from && saiu.to === r12.de.to, '12b no Waste, a Produção ainda está nos "7 dias" (' + JSON.stringify(saiu) + ')');
      await p.evaluate(() => { location.hash = '#/oee'; }); await f.waitForFunction(c => App.filters.from === c.from && App.filters.to === c.to, CASCA, { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(2500);
      r12b = await f.evaluate(() => ({ from: App.filters.from, to: App.filters.to }));
    }
    caso(r12b && r12b.from === CASCA.from && r12b.to === CASCA.to, '12b voltar do Waste aplica o período da casca (' + JSON.stringify({ CASCA, r12b }) + ')');
    await restaura('12');

    // 13 contrato 10: cópia do navegador de versão anterior (schemaVersion 1), arquivo ausente, criar: nasce vazia e atual
    const r13 = await f.evaluate(async aus => { const ausente = eval(aus);
      const velha = JSON.parse(Store.serialize(Store.S.db)); velha.schemaVersion = 1;
      const bd = await ausente(velha); const fmt = Store.S.formato;
      let erro = ''; try { await Religa.tenta({ criar: true }); } catch (e) { erro = e.message; }
      let j = null; try { j = JSON.parse(await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text()); } catch (e) { }
      return { erro, fmt: !!fmt, sv: j && j.schemaVersion, dias: j ? (j.productionDays || []).filter(d => !d.deleted).length : null };
    }, ausenteJa);
    caso(r13.fmt && r13.sv === SV && r13.dias === 0, '13 contrato 10: a cópia de versão anterior não vira a base criada (esquema ' + r13.sv + '/' + SV + ', dias ' + r13.dias + ', ' + r13.erro + ')');
    await restaura('13');

    // 14 Ordens: arquivo já lido aparece com 0 byte uma vez ao gravar: não apaga a competência que outra estação gravou
    const r14 = await f.evaluate(async () => {
      const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases');
      { const v = Ord.vazio(); v.baseId = 'base-teste'; v.rev = 1; v.revId = 'r-inicial'; const w = await (await bd.getFileHandle('ordens-base.json', { create: true })).createWritable(); await w.write(JSON.stringify(v)); await w.close(); }
      await Ord.carregar(true);
      const fh = await bd.getFileHandle('ordens-base.json'), R = JSON.parse(await (await fh.getFile()).text());
      R.competencias = R.competencias || {}; R.competencias['2026-08'] = { outraEstacao: true }; R.rev = (R.rev || 0) + 1; R.revId = 'r-outra'; R.revBy = 'Outra Estação Fictícia';
      { const w = await fh.createWritable(); await w.write(JSON.stringify(R)); await w.close(); }
      Ord.B.competencias['2026-07'] = { minha: true };
      window.__vazioOrd = 1;
      let erro = ''; try { await Ord.gravar(['2026-07'], 'teste'); } catch (e) { erro = e.message; }
      window.__vazioOrd = 0;
      const C = JSON.parse(await (await (await bd.getFileHandle('ordens-base.json')).getFile()).text());
      return { erro, outra: !!(C.competencias && C.competencias['2026-08']), minha: !!(C.competencias && C.competencias['2026-07']) };
    });
    caso(r14.outra && r14.minha, '14 Ordens com 0 byte uma vez: grava a minha competência sem apagar a da outra estação (' + JSON.stringify(r14) + ')');

    // 14b Ordens: arquivo com 06 e 07; a 1ª leitura da página vem com 0 byte (nunca lido nesta pasta) e a do gravar falha 1 vez: a 06 fica
    const r14b = await f.evaluate(async () => {
      const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'), fh = await bd.getFileHandle('ordens-base.json');
      const R = JSON.parse(await (await fh.getFile()).text()); R.competencias['2026-06'] = { outraEstacao06: true }; R.competencias['2026-07'] = { outraEstacao07: true }; R.rev++; R.revId = 'r-06-07';
      { const w = await fh.createWritable(); await w.write(JSON.stringify(R)); await w.close(); }
      Ord.lidaEm = ''; window.__vazioOrd = 1; await Ord.carregar(true); window.__vazioOrd = 0; const fonte = Ord.fonte;
      Ord.B.competencias['2026-07'] = { minha07: true };
      window.__vazioOrd = 1; let erro = ''; try { await Ord.gravar(['2026-07'], 'teste'); } catch (e) { erro = e.message; } window.__vazioOrd = 0;
      const C = JSON.parse(await (await (await bd.getFileHandle('ordens-base.json')).getFile()).text());
      return { fonte, erro, c06: !!C.competencias['2026-06'], minha: !!(C.competencias['2026-07'] || {}).minha07 };
    });
    caso(r14b.c06 && r14b.minha, '14b Ordens: 1ª leitura da página com 0 byte e a do gravar falha 1 vez: a 06 da outra estação fica (' + JSON.stringify(r14b) + ')');

    // 14c Ordens ausentes de verdade, nunca lidas nesta pasta, com a cópia deste navegador na tela: criar pede confirmação (cancelar não cria)
    await f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); await bd.removeEntry('ordens-base.json'); Ord.lidaEm = ''; await Ord.carregar(true);
      Ord.B.competencias['2026-05'] = { minha05: true }; window.__g14c = Ord.gravar(['2026-05'], 'teste').then(() => 'gravou', e => e.message); });
    const dlg14c = await f.locator('#cOk').waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (dlg14c) await f.locator('[data-close]').last().click();
    const r14c = await f.evaluate(async () => { const fim = await window.__g14c; const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); let existe = true; try { await bd.getFileHandle('ordens-base.json'); } catch (e) { existe = false; }
      return { fim, existe, fonte: Ord.fonte }; });
    let r14c2 = null;
    if (dlg14c) {
      await f.evaluate(() => { window.__g14c = Ord.gravar(['2026-05'], 'teste').then(() => 'gravou', e => e.message); });
      await f.locator('#cOk').waitFor({ timeout: 8000 }); await f.locator('#cOk').click();
      r14c2 = await f.evaluate(async () => { const fim = await window.__g14c; const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); const C = JSON.parse(await (await (await bd.getFileHandle('ordens-base.json')).getFile()).text()); return { fim, c05: !!C.competencias['2026-05'] }; });
    }
    caso(dlg14c && !r14c.existe && r14c2 && r14c2.fim === 'gravou' && r14c2.c05, '14c Ordens ausentes com cópia local: pede confirmação; cancelar não cria, confirmar cria (' + JSON.stringify({ dlg14c, r14c, r14c2 }) + ')');

    // 14d Ordens já lidas que somem (conferido pelo carregar) com a cópia deste navegador: recriar também pergunta; cancelar não cria
    await f.evaluate(async () => { const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); await Ord.carregar(true); const lida = Ord.conhecida();
      await bd.removeEntry('ordens-base.json'); await Ord.carregar(true); window.__lida14d = { lida, sumiu: Ord.sumiu, fonte: Ord.fonte };
      Ord.B.competencias['2026-04'] = { minha04: true }; window.__g14d = Ord.gravar(['2026-04'], 'teste').then(() => 'gravou', e => e.message); });
    const dlg14d = await f.locator('#cOk').waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (dlg14d) await f.locator('[data-close]').last().click();
    const r14d = await f.evaluate(async () => { const fim = await window.__g14d; const dir = await IDB.get('dirHandle'), bd = await dir.getDirectoryHandle('00. Bases'); let existe = true; try { await bd.getFileHandle('ordens-base.json'); } catch (e) { existe = false; }
      return { ...window.__lida14d, fim, existe }; });
    if (dlg14d) { await f.evaluate(() => { window.__g14d = Ord.gravar(['2026-04'], 'teste').then(() => 'gravou', e => e.message); }); await f.locator('#cOk').waitFor({ timeout: 8000 }); await f.locator('#cOk').click(); await f.evaluate(() => window.__g14d); }
    caso(dlg14d && r14d.lida && r14d.sumiu && !r14d.existe, '14d Ordens já lidas que sumiram, com cópia local: recriar pergunta; cancelar não cria (' + JSON.stringify({ dlg14d, r14d }) + ')');

    // 19b Ordens já lidas que somem: "não consegui ler", não "ainda não existe"
    const r19o = await f.evaluate(async () => { window.__vazioOrd = 999; await Ord.carregar(true); const err = Ord.err; window.__vazioOrd = 0; await Ord.carregar(true); return err; });
    caso(/Não consegui ler|não está na pasta ou está vazio/.test(r19o) && !/ainda não existe/.test(r19o), '19 Ordens já lidas e ausentes: avisa que não conseguiu ler ou que sumiu, não que não existe (' + r19o.slice(0, 90) + ')');

    // 15 importar base JSON com 0 byte uma vez: guarda o backup da versão da outra estação e grava sobre ela
    let vOutra = await outra();
    const r15 = await f.evaluate(async () => { window.__vazioOee = 1; const t = Store.serialize(Store.S.db); let erro = ''; try { await Store.replaceWithImported(t, 'teste do juiz'); } catch (e) { erro = e.message; } window.__vazioOee = 0;
      const bks = await Store.listBackups(); const nomes = bks.map(b => b.name || b).filter(Boolean); let daOutra = false;
      for (const nm of nomes) { try { const tx = await Store.S.backend.readBackup(nm); if (/Outra Estação Fictícia/.test(tx)) { daOutra = true; break; } } catch (e) { } }
      return { erro, daOutra }; });
    let a15 = await arquivo();
    caso(a15.databaseVersion === vOutra + 1 && r15.daOutra, '15 importar JSON com 0 byte uma vez: backup da versão da outra estação e versão ' + a15.databaseVersion + ' (esperada ' + (vOutra + 1) + ', ' + r15.erro + ')');
    /* 0 byte que continua: recusa e o arquivo da outra estação fica */
    vOutra = await outra();
    const r15b = await f.evaluate(async () => { window.__vazioOee = 999; const t = Store.serialize(Store.S.db); let erro = ''; try { await Store.replaceWithImported(t, 'teste do juiz'); } catch (e) { erro = e.message; } window.__vazioOee = 0; return erro; });
    a15 = await arquivo();
    caso(!!r15b && a15.databaseVersion === vOutra && a15.lastModifiedBy === 'Outra Estação Fictícia', '15 importar JSON com 0 byte que continua: recusa e a versão da outra fica (' + a15.databaseVersion + '/' + vOutra + ', ' + r15b.slice(0, 60) + ')');
    await restaura('15'); texto0 = JSON.stringify(await arquivo());

    // 16 backup manual com o arquivo ausente: não guarda a memória como se fosse a pasta
    const r16 = await f.evaluate(async () => { const n0 = (await Store.listBackups()).length; window.__vazioOee = 999; let erro = ''; try { await Store.manualBackup('teste'); } catch (e) { erro = e.message; } window.__vazioOee = 0; return { erro, n0, n1: (await Store.listBackups()).length }; });
    caso(!!r16.erro && r16.n1 === r16.n0, '16 backup manual com o arquivo ausente: recusa, nenhum backup da memória (' + r16.n0 + '→' + r16.n1 + ', ' + r16.erro.slice(0, 70) + ')');

    // 17 restaurar com o arquivo ausente: o "antes" não sai da memória e nada é gravado
    const r17 = await f.evaluate(async () => { const l = await Store.listBackups(), nm = l.map(b => b.name || b).filter(n => /\.json$/.test(n))[0]; if (!nm) return { erro: 'sem backup', n0: 0, n1: 0 };
      const n0 = l.length; window.__vazioOee = 999; let erro = ''; try { await Store.restoreBackup(nm, 'teste'); } catch (e) { erro = e.message; } window.__vazioOee = 0; return { erro, n0, n1: (await Store.listBackups()).length }; });
    caso(!!r17.erro && r17.n1 === r17.n0, '17 restaurar com o arquivo ausente: recusa, sem "antes" da memória (' + r17.n0 + '→' + r17.n1 + ', ' + r17.erro.slice(0, 70) + ')');
    await intacto('16/17');

    // 18 criar relê como a abertura: o arquivo que volta em 0,6 s é o que vale (nada é criado)
    const vAtual = JSON.parse(texto0).databaseVersion;
    const r18 = await f.evaluate(async ({ aus, texto }) => { const ausente = eval(aus); const bd = await ausente(Store.S.db);
      setTimeout(async () => { const w = await (await bd.getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(texto); await w.close(); }, 600);
      let erro = ''; try { await Religa.tenta({ criar: true }); } catch (e) { erro = e.message; } await new Promise(r => setTimeout(r, 700));
      return { erro, v: Store.S.baseVersion, modo: Store.S.mode }; }, { aus: ausenteJa, texto: texto0 });
    caso(r18.v === vAtual && r18.modo === 'pasta', '18 criar relê 3 vezes: o arquivo que volta é lido, não substituído (versão ' + r18.v + '/' + vAtual + ', ' + r18.erro + ')');
    await restaura('18');

    // 19 cadastro recusado: erro de leitura, não "não encontrado"
    const r19 = await f.evaluate(async () => { window.__recusaCad = 999; await Store.readCadastro(); const est = Store.S.cadastroEstado; window.__recusaCad = 0; await Store.readCadastro(); return { est, depois: Store.S.cadastroEstado }; });
    /* a recusa não vira "não encontrado": o cadastro já lido continua valendo (ok) ou, sem ele, "ilegível" (erro) */
    caso(r19.est !== 'ausente' && r19.depois === 'ok', '19 cadastro recusado: nunca "não encontrado"; volta ao ler (' + JSON.stringify(r19) + ')');

    // 20 sem sessão ao criar: o aviso continua de arquivo ausente e a mensagem diz o motivo (sessão)
    const r20 = await f.evaluate(async aus => { const ausente = eval(aus); await ausente(Store.S.db);
      const FB = FolderBackend; window.FolderBackend = d => { const b = FB(d); b.write = b.writeSeIgual = async () => { throw new DOMException('Sessão ou perfil não permite gravar.', 'NotAllowedError'); }; return b; };
      let erro = ''; try { await Religa.tenta({ criar: true }); } catch (e) { erro = e.message; } finally { window.FolderBackend = FB; }
      clearTimeout(Religa.t); return { erro, tipo: Store.S.erroTipo }; }, ausenteJa);
    caso(r20.tipo === 'ausente' && /Sess/.test(r20.erro), '20 sem sessão ao criar: o aviso continua de arquivo ausente e o erro diz sessão (' + JSON.stringify(r20) + ')');

    // 21 um diálogo só: Conectar pasta com o arquivo ausente mostra o mesmo alerta de pasta já usada e os backups
    const r21 = await f.evaluate(async () => { const dir = await IDB.get('dirHandle'); document.querySelectorAll('.overlay').forEach(o => o.remove());
      const pr = connectFolder(dir, false).catch(() => { }); let t = ''; for (let i = 0; i < 40 && !t; i++) { await new Promise(r => setTimeout(r, 100)); const o = [...document.querySelectorAll('.overlay')].find(x => /Criar base/.test(x.innerText)); if (o) { t = o.innerText; o.querySelector('[data-close]').click(); } }
      await pr; return t; });
    caso(/já foi usada/.test(r21) && /Criar base nova nesta pasta/.test(r21), '21 Conectar pasta com o arquivo ausente: o mesmo diálogo, com o alerta de pasta já usada (' + r21.slice(0, 90).replace(/\s+/g, ' ') + ')');
    await restaura('20/21');

    // 21b com o diálogo de criar aberto, a releitura automática roda: confirmar continua criando (a automática não passa à frente da pessoa)
    const r21b = await f.evaluate(async aus => { const ausente = eval(aus); await ausente(Store.S.db); const dir = await IDB.get('dirHandle'); document.querySelectorAll('.overlay').forEach(o => o.remove());
      const pr = connectFolder(dir, false).catch(e => 'erro ' + e.message); let o = null; for (let i = 0; i < 80 && !o; i++) { await new Promise(r => setTimeout(r, 100)); o = [...document.querySelectorAll('.overlay')].find(x => /Criar base/.test(x.innerText)); }
      await Religa.tenta().catch(() => { }); clearTimeout(Religa.t);
      if (o) o.querySelector('#cOk').click(); await pr; await new Promise(r => setTimeout(r, 300));
      return { dialogo: !!o, modo: Store.S.mode, versao: Store.S.baseVersion }; }, ausenteJa);
    caso(r21b.dialogo && r21b.modo === 'pasta' && r21b.versao === 1, '21b diálogo aberto e releitura automática: confirmar cria a base (' + JSON.stringify(r21b) + ')');
    await restaura('21b');

    // 22 duas conexões ao mesmo tempo: a mais recente vence (pasta e pasta lembrada iguais)
    const r22 = await f.evaluate(async P2 => { const raiz = await navigator.storage.getDirectory(); const d1 = await IDB.get('dirHandle'), d2 = await raiz.getDirectoryHandle(P2);
      /* a pasta 1 lê devagar (1,5 s por leitura); a pasta 2, escolhida 1 s depois, lê na hora */
      const FB = FolderBackend; window.FolderBackend = d => { const b = FB(d); if (d.name !== P2) { const r0 = b.read; b.read = async (...x) => { await new Promise(r => setTimeout(r, 1500)); return r0.apply(b, x); }; } return b; };
      let a, b; try {
        a = connectFolder(d1, false).catch(e => 'erro ' + e.message);
        await new Promise(r => setTimeout(r, 1000));
        b = connectFolder(d2, false).catch(e => 'erro ' + e.message);
        await Promise.all([a, b]);
      } finally { window.FolderBackend = FB; }
      const h = await IDB.get('dirHandle'); return { quem: Store.S.db.lastModifiedBy, lembrada: h && h.name, modo: Store.S.mode }; }, PASTA2);
    caso(r22.quem === 'Pessoa da Pasta Dois' && r22.lembrada === PASTA2, '22 duas conexões: a mais recente vence, sem pasta diferente da lembrada (' + JSON.stringify(r22) + ')');
    await f.evaluate(async P => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(P); await connectFolder(d, false); }, PASTA);
    await restaura('22');

    // 23 duas abas: a 2ª grava com 0 byte uma vez e o que a 1ª gravou continua
    const p2 = await ctx.newPage(); p2.on('pageerror', e => erros.push('aba 2: ' + e.message)); p2.on('dialog', d => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}));
    await p2.clock.setFixedTime(new Date('2026-11-15T12:00:00Z')); await p2.goto(base + '#/oee');
    await p2.evaluate(async PASTA => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA); window.showDirectoryPicker = async () => root; }, PASTA);
    await require('./conectar-pasta.cjs')(p2, PASTA);
    let f2 = null; for (let i = 0; i < 180 && !f2; i++) { const h = await p2.$('iframe[title="' + TITULO + '"]:not(.abrindo)'); const fr = h && await h.contentFrame(); if (fr && await fr.evaluate(() => !!(window.vacPagina && window.vacPagina.pronto()) && Store.S.mode === 'pasta').catch(() => false)) f2 = fr; else await p2.waitForTimeout(250); }
    let r23 = null;
    if (f2) {
      const v0 = (await arquivo()).databaseVersion;
      await f.evaluate(async () => { Store.mutate(d => { d.settings.abaUm = 'um'; }); await Store.flush(); });
      await f2.evaluate(async () => { window.__vazioOee = 1; Store.mutate(d => { d.settings.abaDois = 'dois'; }); try { await Store.flush(); } catch (e) { } });
      const a23 = await arquivo(); r23 = { v0, v: a23.databaseVersion, um: a23.settings.abaUm, dois: a23.settings.abaDois };
    }
    caso(r23 && r23.um === 'um' && r23.dois === 'dois' && r23.v === r23.v0 + 2, '23 duas abas, a 2ª com 0 byte uma vez: as duas gravações ficam (' + JSON.stringify(r23) + ')');
    await p2.close(); await restaura('23');

    // 24 pasta nova com cópia local: a pessoa confirma e a base nasce com os dados deste navegador
    const r24 = await f.evaluate(async () => { const raiz = await navigator.storage.getDirectory(), nova = await raiz.getDirectoryHandle('Pasta-Abre-Juiz-Nova-24', { create: true }); await nova.getDirectoryHandle('00. Bases', { create: true });
      const n = Store.S.db.productionDays.filter(d => !d.deleted).length; document.querySelectorAll('.overlay').forEach(o => o.remove());
      const pr = connectFolder(nova, false).catch(e => 'erro ' + e.message); let t = '';
      for (let i = 0; i < 40 && !t; i++) { await new Promise(r => setTimeout(r, 100)); const o = [...document.querySelectorAll('.overlay')].find(x => /Criar base/.test(x.innerText)); if (o) { t = o.innerText; o.querySelector('#cOk').click(); } }
      await pr; const j = JSON.parse(await (await (await (await nova.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text());
      return { t, n, dias: j.productionDays.filter(d => !d.deleted).length, v: j.databaseVersion, modo: Store.S.mode }; });
    caso(/dados guardados neste navegador/.test(r24.t) && !/já foi usada/.test(r24.t) && r24.dias === r24.n && r24.v === 1 && r24.modo === 'pasta', '24 pasta nova com cópia local: pergunta e cria com os dados deste navegador (' + r24.dias + '/' + r24.n + ', versão ' + r24.v + ')');
    await f.evaluate(async P => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(P); await connectFolder(d, false); }, PASTA);
    await restaura('24');

    // 25 base de versão anterior já na pasta: abre só para consulta e nada é gravado
    const r25 = await f.evaluate(async t => { const raiz = await navigator.storage.getDirectory(), pv = await raiz.getDirectoryHandle('Pasta-Abre-Juiz-Antiga-25', { create: true }), bd = await pv.getDirectoryHandle('00. Bases', { create: true });
      const j = JSON.parse(t); j.schemaVersion = 1; const txt = JSON.stringify(j); { const w = await (await bd.getFileHandle('oee-vacutainer-base.json', { create: true })).createWritable(); await w.write(txt); await w.close(); }
      let erro = ''; try { await connectFolder(pv, false); } catch (e) { erro = e.message; }
      const st = Store.S.status, fmt = Store.S.formato; try { Store.mutate(d => { d.settings.naoDeve = 1; }); await Store.flush(); } catch (e) { }
      await new Promise(r => setTimeout(r, 1500));
      const depois = await (await (await bd.getFileHandle('oee-vacutainer-base.json')).getFile()).text();
      return { erro, st, fmt: !!fmt, igual: depois === txt }; }, texto0);
    caso(r25.fmt && r25.st === 'somente-leitura' && r25.igual, '25 base de versão anterior já na pasta: só consulta, o arquivo não muda (' + JSON.stringify(r25) + ')');
    await f.evaluate(async P => { document.querySelectorAll('.overlay').forEach(o => o.remove()); const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(P); await connectFolder(d, false); }, PASTA);
    await restaura('25');

    // 27 0 byte em 3 e em 6 leituras seguidas na abertura (pasta lembrada; a Religa relê) e em Conectar: nada é criado nem regravado
    for (const n of [3, 6]) {
      f = await abrirCom(0, { vazio: n }); await p.waitForTimeout(9000);
      const e27 = await estado(f);
      caso(['pasta', 'aguardando'].includes(e27.modo), '27 abertura com ' + n + ' leituras de 0 byte: lê ou aguarda (' + e27.modo + ', ' + e27.status + ')');
      await intacto('27 abertura com ' + n + ' leituras de 0 byte');
    }
    f = await abrirCom(0); await espera(f, () => Store.S.mode === 'pasta', 60000);
    const r27 = await f.evaluate(async () => { const dir = await IDB.get('dirHandle'); window.__vazioOee = 6; document.querySelectorAll('.overlay').forEach(o => o.remove());
      const pr = connectFolder(dir, false).catch(() => { }); let t = ''; for (let i = 0; i < 80 && !t; i++) { await new Promise(r => setTimeout(r, 100)); const o = [...document.querySelectorAll('.overlay')].find(x => /Criar base/.test(x.innerText)); if (o) { t = o.innerText; o.querySelector('[data-close]').click(); } }
      await pr; window.__vazioOee = 0; return { t, modo: Store.S.mode }; });
    caso(/já foi usada/.test(r27.t) && r27.modo === 'pasta', '27 Conectar com 6 leituras de 0 byte: só pergunta, com o alerta de pasta já usada; cancelado, nada muda (' + r27.modo + ')');
    await intacto('27 Conectar com 6 leituras de 0 byte');

    // 26 avisos novos em 360 e 390 px, fonte DejaVu, CPU 4x mais lenta: cabem na tela e criar grava uma vez só
    const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    for (const w of [360, 390]) {
      await p.setViewportSize({ width: w, height: 760 }); await p.waitForTimeout(800);
      const r26 = await f.evaluate(async aus => { const ausente = eval(aus);
        if (!document.getElementById('dejavu')) { const s = document.createElement('style'); s.id = 'dejavu'; s.textContent = '*{font-family:"DejaVu Sans",sans-serif!important}'; document.head.appendChild(s); }
        await ausente(Store.S.db); await new Promise(r => setTimeout(r, 400));
        const W = document.documentElement.clientWidth, fora = el => { if (!el) return 'ausente'; const r = el.getBoundingClientRect(); return r.right > W + 1 || r.left < -1 ? 'fora ' + Math.round(r.left) + '..' + Math.round(r.right) + '/' + W : ''; };
        const av = document.querySelector('[data-vac-leitura]'), bt = document.querySelector('[data-act="criarbase"]');
        const res = { aviso: fora(av), botao: fora(bt), rola: document.documentElement.scrollWidth > W + 1 ? 'rola ' + document.documentElement.scrollWidth + '/' + W : '' };
        /* diálogo de criar */
        const pr = Religa.criar(); let o = null; for (let i = 0; i < 40 && !o; i++) { await new Promise(r => setTimeout(r, 100)); o = [...document.querySelectorAll('.overlay')].find(x => /Criar base/.test(x.innerText)); }
        res.dialogo = o ? fora(o.querySelector('.modal, [role="dialog"], .dlg') || o.firstElementChild) : 'ausente'; res.ok = o ? fora(o.querySelector('#cOk')) : 'ausente';
        if (o) o.querySelector('#cOk').click(); await pr.catch(() => { }); await new Promise(r => setTimeout(r, 500));
        res.modo = Store.S.mode; res.versao = Store.S.baseVersion; res.criacoes = (Store.S.db.auditLog || []).filter(a => a.action === 'criação' && a.entity === 'base').length;
        /* aviso de pendência digitada fora da pasta, com a lista */
        const pd = JSON.parse(Store.serialize(Store.S.db)); const d0 = pd.productionDays.find(d => !d.deleted && d.shifts && d.shifts.length); if (d0) d0.shifts[0].obsJuiz = 'x';
        offerPending({ db: pd, baseVersion: 1, at: U.nowIso(), mode: 'local', baseId: pd.baseId }); await new Promise(r => setTimeout(r, 300));
        const op = [...document.querySelectorAll('.overlay')].find(x => /Alterações não gravadas/.test(x.innerText));
        res.pend = op ? fora(op.querySelector('.modal, [role="dialog"], .dlg') || op.firstElementChild) : 'ausente'; res.pendBotao = op ? fora(op.querySelector('#pDisc')) : 'ausente';
        document.querySelectorAll('.overlay').forEach(x => x.remove());
        return res; }, ausenteJa);
      caso(!r26.aviso && !r26.botao && !r26.rola && !r26.dialogo && !r26.ok && !r26.pend && !r26.pendBotao, '26 ' + w + ' px, DejaVu, CPU 4x: aviso, botão, diálogo e lista cabem (' + JSON.stringify(r26) + ')');
      caso(r26.modo === 'pasta' && r26.versao === 1 && r26.criacoes === 1, '26 ' + w + ' px, CPU 4x: criar grava uma vez só (' + r26.modo + ', versão ' + r26.versao + ', criações ' + r26.criacoes + ')');
      await restaura('26 ' + w);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await p.setViewportSize({ width: 1440, height: 1000 });

    caso(JSON.stringify(erros) === '[]', 'sem erro de JavaScript (' + JSON.stringify(erros).slice(0, 300) + ')');
    if (fail.length) throw new Error(fail.length + ' caso(s) vermelho(s):\n- ' + fail.join('\n- '));
    console.log('ok producao-abre-juiz-2');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
