// PROD-ABRE, devolução do juiz da coordenação (22/12/2026). Exclusivamente dados fictícios.
// 1 a Religa e a abertura nunca criam nem substituem a base: 8 recusas e depois 0 byte (1a), 0 byte passageiro na abertura (1b),
//   arquivo ausente que continua (1c: aguarda, avisa com o backup e a pessoa decide criar); 2 clique duplo em "Ler de novo agora";
// 3 o modo não pisca para "pasta" durante a releitura, flush em "aguardando" não grava nem troca a pendência, que volta oferecida;
// 4 primeira conexão e troca de pasta com recusas ficam aguardando, como a abertura; 5 e 6 importar base JSON e MB51/Ordens com a base
// não lida: bloqueados; 7 o período escolhido continua; 8 JSON inválido com aviso de conteúdo; 9 (P0) ao salvar, a base já lida aparece
// ausente ou com 0 byte (uma vez e sem voltar): nunca grava a versão 1 por cima da outra estação; a pasta nova pedida continua criando.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const PASTA = 'Pasta-Abre-Juiz', PASTA2 = 'Pasta-Abre-Juiz-2', TITULO = 'Módulo Produção';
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

    // 0 primeira conexão (sem recusa)
    await p.goto(base + '#/oee'); await seletor();
    await require('./conectar-pasta.cjs')(p, PASTA); await sessao();
    let f = await quadroNovo();
    const dias0 = (await arquivo()).productionDays.length; let tamanho0 = JSON.stringify(await arquivo()).length, texto0 = JSON.stringify(await arquivo());
    assert.ok(dias0 > 0, 'a base fictícia tem dias de produção: ' + dias0);
    /* segunda pasta, gravada por outra pessoa (troca de pasta) */
    await p.evaluate(async ({ PASTA, PASTA2, n }) => { const raiz = await navigator.storage.getDirectory(), d1 = await (await raiz.getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'), d2 = await (await raiz.getDirectoryHandle(PASTA2, { create: true })).getDirectoryHandle('00. Bases', { create: true });
      for await (const [nome, h] of d1.entries()) { if (h.kind !== 'file') continue; let t = await (await h.getFile()).text(); if (nome === n) { const j = JSON.parse(t); j.lastModifiedBy = 'Pessoa da Pasta Dois'; t = JSON.stringify(j); } const w = await (await d2.getFileHandle(nome, { create: true })).createWritable(); await w.write(t); await w.close(); }
      const bk = await (await d1.getDirectoryHandle('00. Backups', { create: true })).getDirectoryHandle('OEE', { create: true }); const w = await (await bk.getFileHandle('oee-backup-teste-juiz.json', { create: true })).createWritable(); await w.write('{}'); await w.close(); }, { PASTA, PASTA2, n: files.oee });

    // 1a Religa: 8 recusas (abertura e 1ª releitura) e depois UMA leitura de 0 byte: nada é criado nem regravado; volta com os dados
    await semCopia();
    f = await abrirCom(8, { vazio: 1 });
    await espera(f, () => Store.S.mode === 'pasta', 60000);
    caso(await p.evaluate(() => window.__vazios || 0) >= 1, '1a a leitura de 0 byte aconteceu');
    await intacto('1a 8 recusas e 0 byte na releitura');
    caso((await estado(f)).modo === 'pasta' && (await estado(f)).dias === dias0, '1a volta à pasta com os dias da base');

    // 1b 0 byte passageiro na 1ª leitura da abertura (pasta lembrada, com cópia do navegador): nada é criado nem regravado
    await f.waitForFunction(() => IDB.get('cache').then(c => !!(c && c.db)), null, { timeout: 20000 }).catch(() => {});
    f = await abrirCom(0, { vazio: 1 });
    await espera(f, () => Store.S.mode === 'pasta', 60000);
    await intacto('1b 0 byte na abertura');

    // 1c arquivo ausente que continua: aguarda, não cria, não edita, avisa (com o backup de 00. Backups) e volta quando o arquivo aparece
    f = await abrirCom(0, { vazio: 999 });
    await espera(f, () => Store.S.mode === 'aguardando', 20000); await p.waitForTimeout(3000);
    let e = await estado(f);
    caso(e.modo === 'aguardando', '1c ausente: fica aguardando a pasta (' + e.modo + ')');
    caso(!(await edita(f)), '1c ausente: nada é editável');
    caso(/não está na pasta ou está vazio/.test(e.texto) && /00\. Backups/.test(e.texto) && !!(await f.$('[data-act="criarbase"]')), '1c ausente: aviso próprio, com o backup e o botão para a pessoa decidir criar');
    caso(!/Sem lançamentos no período/.test(e.texto), '1c sem "Sem lançamentos no período" enquanto aguarda');
    await intacto('1c ausente');
    await f.evaluate(() => { window.__vazioOee = 0; });
    caso(await espera(f, () => Store.S.mode === 'pasta', 40000), '1c o arquivo volta: lê sozinha');

    // 2 clique duplo em "Ler de novo agora": uma execução só, nunca "pasta" com a base vazia editável
    await semCopia();
    f = await abrirCom(40);
    await espera(f, () => Store.S.mode === 'aguardando' && !!document.querySelector('[data-act="relerpasta"]'), 20000);
    /* o clique duplo (ou o clique junto com a releitura automática) chama duas releituras ao mesmo tempo */
    await f.evaluate(async () => { window.__restaOee = 999; while (Religa.rodando) await Religa.rodando; window.__atrasoOee = 300; Religa.n = 0; Religa.tenta(); Religa.tenta(); });   /* as duas falham */
    await p.waitForTimeout(4500);
    e = await estado(f);
    caso(!(e.modo === 'pasta' && e.dias !== dias0), '2 clique duplo: nunca pasta com a base vazia (' + e.modo + ', dias ' + e.dias + ')');
    caso(e.modo === 'pasta' || !(await edita(f)), '2 clique duplo: sem edição enquanto não lê');
    await f.evaluate(() => { window.__restaOee = 0; window.__atrasoOee = 0; });
    await espera(f, () => Store.S.mode === 'pasta', 40000);
    await intacto('2 clique duplo');

    // 3 durante a releitura que falha, o modo não pisca para "pasta"; flush em "aguardando" não grava; a pendência volta oferecida
    f = await abrirCom(40);
    await espera(f, () => Store.S.mode === 'aguardando', 20000);
    const viu = await f.evaluate(async () => { window.__restaOee = 999; while (Religa.rodando) await Religa.rodando; window.__restaOee = 8; window.__atrasoOee = 900;   /* nenhuma releitura em andamento; a próxima falha devagar */ const modos = new Set(); let edit = false; const t = setInterval(() => { modos.add(Store.S.mode); try { if (Store.S.mode === 'pasta') { Store.mutate(d => { d.settings.testePisca = 1; }); edit = true; } } catch (e) { } }, 10);
      Religa.n = 0; await Religa.tenta(); await new Promise(r => setTimeout(r, 300)); clearInterval(t); return { modos: [...modos], edit, pend: !!vacPagina.pendente() }; });
    caso(!viu.modos.includes('pasta') && !viu.edit, '3 a releitura que falha não passa por "pasta" (' + viu.modos.join(',') + (viu.edit ? ', editou' : '') + ')');
    caso(!viu.pend, '3 nada fica pendente preso');
    /* 2ª devolução do juiz: em "aguardando" nada troca a pendência guardada (antes o flush guardava a base em espera por cima dela) */
    const fl = await f.evaluate(async () => { window.__restaOee = 0; window.__atrasoOee = 0;
      const pd = JSON.parse(Store.serialize(Store.S.db)); pd.settings.digitadoAntes = 'antes';
      await IDB.set('pending', { db: pd, baseVersion: pd.databaseVersion, at: U.nowIso(), mode: 'local', baseId: pd.baseId });
      Store.S.dirty = true; try { await Store.flush(); } catch (e) { } const pend = await IDB.get('pending'); Store.S.dirty = false; return { modo: Store.S.mode, pend }; });
    await intacto('3 flush aguardando');
    caso(!!fl.pend && fl.pend.mode === 'local' && fl.pend.db.settings.digitadoAntes === 'antes', '3 flush aguardando: não grava na pasta e não troca a pendência guardada (' + (fl.pend && fl.pend.mode) + ')');
    await f.evaluate(() => { Religa.n = 0; return Religa.tenta(); });
    caso(await espera(f, () => /Alterações não gravadas encontradas/.test(document.body.innerText), 20000) && !(await f.$('#pApply')) && !!(await f.$('#pDl')), '3 a pendência de "aguardando" é oferecida para exportar ou descartar, sem gravar');
    await f.evaluate(async () => { await IDB.troca([], (await IDB.chaves('pend:')).concat(['pending'])); Store.S.dirty = false; document.querySelectorAll('.overlay').forEach(o => o.remove()); });
    await intacto('3 depois de ler');

    // 4 primeira conexão (sem pasta lembrada, base vazia local) e troca de pasta com recusas: aguardando, sem edição; volta sozinha
    await semCopia();
    f = await abrirCom(0);
    await espera(f, () => Store.S.mode === 'pasta', 30000);
    const r4 = await f.evaluate(async PASTA => { await IDB.del('dirHandle'); await Store.startLocal(Model.emptyBase('Pessoa Fictícia')); window.__restaOee = 4;
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA); let erro = ''; try { await connectFolder(raiz, false); } catch (e) { erro = e.message; } document.querySelectorAll('.overlay').forEach(o => o.remove()); return { modo: Store.S.mode, dias: Store.S.db.productionDays.length, erro }; }, PASTA);
    caso(r4.modo === 'aguardando' && !(await edita(f)), '4 primeira conexão com 4 recusas: aguardando, sem edição (' + r4.modo + ')');
    caso(await espera(f, () => Store.S.mode === 'pasta', 40000) && (await estado(f)).dias === dias0, '4 primeira conexão: volta sozinha com os dados');
    const r4b = await f.evaluate(async PASTA2 => { window.__restaOee = 9; const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA2); let erro = ''; try { await connectFolder(raiz, false); } catch (e) { erro = e.message; } document.querySelectorAll('.overlay').forEach(o => o.remove()); return { modo: Store.S.mode, erro }; }, PASTA2);
    caso(r4b.modo === 'aguardando' && !(await edita(f)), '4 troca de pasta com 9 recusas: aguardando a pasta nova, sem edição (' + r4b.modo + ')');
    caso(await espera(f, () => Store.S.mode === 'pasta', 60000) && (await f.evaluate(() => Store.S.db.lastModifiedBy)) === 'Pessoa da Pasta Dois', '4 troca de pasta: volta sozinha com os dados da pasta nova');
    await intacto('4 troca de pasta (pasta antiga)');

    // 5 e 6 importar base JSON e MB51/Ordens com a base não lida: bloqueados, nada gravado
    f = await abrirCom(40);
    await espera(f, () => Store.S.mode === 'aguardando', 20000);
    const r56 = await f.evaluate(async () => { window.__restaOee = 999; clearTimeout(Religa.t); const txt = Store.serialize(Model.emptyBase('Pessoa Fictícia'));
      let imp = 'importou'; try { await Store.replaceWithImported(txt, 'teste do juiz'); } catch (e) { imp = e.message; }
      let ord = 'gravou'; try { Ord.B = Ord.B || Ord.vazio(); await Ord.gravar(['2026-11'], 'importação'); } catch (e) { ord = e.message; }
      return { imp, ord, modo: Store.S.mode }; });
    caso(r56.imp !== 'importou' && /não foi lida/.test(r56.imp), '5 importar base JSON aguardando: bloqueado (' + r56.imp.slice(0, 80) + ')');
    caso(r56.ord !== 'gravou' && /não foi lida/.test(r56.ord), '6 importar MB51/Ordens aguardando: bloqueado (' + r56.ord.slice(0, 80) + ')');

    // 7 o período escolhido continua depois da releitura que falha e depois da que lê
    const r7 = await f.evaluate(async () => { App.filters.from = '2026-11-03'; App.filters.to = '2026-11-09'; render(); window.__restaOee = 4; Religa.n = 0; await Religa.tenta(); const a = [App.filters.from, App.filters.to].join(); window.__restaOee = 0; Religa.n = 0; await Religa.tenta(); return [a, [App.filters.from, App.filters.to].join(), Store.S.mode]; });
    caso(r7[0] === '2026-11-03,2026-11-09' && r7[1] === '2026-11-03,2026-11-09', '7 o período escolhido continua (' + r7.join(' | ') + ')');
    await intacto('5/6/7');

    // 8 JSON inválido: aviso de base que não pôde ser aberta, não "não deixou ler"
    f = await abrirCom(0, { invalido: 999 });
    await espera(f, () => Store.S.mode === 'aguardando', 20000); await p.waitForTimeout(500);
    e = await estado(f);
    caso(/não pôde ser aberta/.test(e.texto) && !/não deixou ler/.test(e.texto), '8 JSON inválido: aviso de conteúdo, não de leitura');
    await f.evaluate(() => { window.__invalidoOee = 0; });
    await espera(f, () => Store.S.mode === 'pasta', 40000);
    await intacto('8 JSON inválido');

    // 9 (P0) ao salvar, a base já lida aparece ausente ou com 0 byte: nunca grava a versão 1 por cima da outra estação
    const outra = async () => p.evaluate(async ({ PASTA, n }) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(PASTA)).getDirectoryHandle('00. Bases'); const fh = await d.getFileHandle(n); const j = JSON.parse(await (await fh.getFile()).text());
      j.databaseVersion += 1; j.lastModifiedBy = 'Outra Estação Fictícia'; j.saveId = 'sv-outra-' + j.databaseVersion; const w = await fh.createWritable(); await w.write(JSON.stringify(j)); await w.close(); return j.databaseVersion; }, { PASTA, n: files.oee });
    await espera(f, () => Store.S.mode === 'pasta', 30000);
    let vOutra = await outra();
    const r9a = await f.evaluate(async () => { window.__vazioOee = 1; Store.mutate(d => { d.settings.autoReloadSec = 61; }); let erro = ''; try { await Store.flush(); } catch (e) { erro = e.message; } return { erro, status: Store.S.status }; });
    let a9 = await arquivo();
    caso(a9.databaseVersion === vOutra + 1 && a9.settings.autoReloadSec === 61, '9 0 byte UMA vez no flush: relê e grava sobre a versão da outra estação (versão ' + a9.databaseVersion + ', esperada ' + (vOutra + 1) + ', ' + r9a.status + ')');
    vOutra = await outra();
    const r9b = await f.evaluate(async () => { window.__vazioOee = 999; Store.mutate(d => { d.settings.autoReloadSec = 62; }); let erro = ''; try { await Store.flush(); } catch (e) { erro = e.message; } return { erro, status: Store.S.status, pend: (await IDB.chaves('pend:')).length > 0, dirty: Store.S.dirty }; });
    a9 = await arquivo();
    caso(a9.databaseVersion === vOutra && a9.lastModifiedBy === 'Outra Estação Fictícia', '9 0 byte que continua: nada é gravado por cima (versão ' + a9.databaseVersion + '/' + vOutra + ', ' + a9.lastModifiedBy + ')');
    caso(r9b.status === 'erro' && /não está na pasta ou está vazio/.test(r9b.erro) && r9b.pend && r9b.dirty, '9 0 byte que continua: avisa e guarda o digitado (' + r9b.status + ', ' + r9b.erro.slice(0, 60) + ')');
    const r9c = await f.evaluate(async () => { window.__vazioOee = 0; let erro = ''; try { await Store.flush(); } catch (e) { erro = e.message; } return { erro, status: Store.S.status }; });
    a9 = await arquivo();
    caso(a9.databaseVersion === vOutra + 1 && a9.settings.autoReloadSec === 62, '9 quando o arquivo volta: grava o digitado sobre a versão da outra (versão ' + a9.databaseVersion + ', ' + r9c.status + ' ' + r9c.erro.slice(0, 60) + ')');
    const r9d = await f.evaluate(async () => { const raiz = await navigator.storage.getDirectory(), nova = await raiz.getDirectoryHandle('Pasta-Juiz-Nova-' + Date.now(), { create: true }); await nova.getDirectoryHandle('00. Bases', { create: true });
      let r = ''; try { r = await Store.connect(FolderBackend(nova), { ask: false, criar: true }); } catch (e) { r = 'erro: ' + e.message; } const t = await (await (await (await nova.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text().catch(() => ''); return { r, v: t ? JSON.parse(t).databaseVersion : null }; });
    caso(r9d.r === 'created' && r9d.v === 1, '9 pasta realmente nova, com o pedido da pessoa: continua criando (' + r9d.r + ', versão ' + r9d.v + ')');
    texto0 = JSON.stringify(await arquivo()); tamanho0 = texto0.length;   /* o arquivo da pasta mudou de propósito no caso 9 */

    caso(JSON.stringify(erros) === '[]', 'sem erro de JavaScript ' + JSON.stringify(erros).slice(0, 300));
    assert.deepEqual(fail, [], 'casos vermelhos: ' + fail.length);
    console.log('ok producao-abre-juiz');
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
