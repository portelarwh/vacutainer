// ABERTURA-TEMA (26/12/2026): o navegador que recusa guardar (escrita negada ou cota cheia) ou ler (leitura negada) uma preferência não derruba a
// tela. Modo normal, com a pasta fictícia (OPFS): a demonstração não usa o armazenamento real dos módulos. Cada caso abre a casca sem nada guardado,
// troca o tema, abre todos os módulos e abas, recarrega e compara com o controle; o Gel salva o dia com a preferência recusada. Dados fictícios.
// Uso: node armazenamento-recusado.cjs [caso]; PLATAFORMA_HTML aponta outro HTML.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict'), generate = require('./generate-fixtures.cjs');
const H0 = '2026-11-15T12:00:00Z', ORDEM = ['inicio', 'oee', 'perdas', 'gel', 'paradas', 'equip', 'inic', 'linha', 'projetos', 'relatorios', 'importacoes', 'portal'];
const CASCA = ['inicio', 'relatorios', 'importacoes'];
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
/* escrita negada: toda gravação no localStorage falha, em qualquer quadro. Apagar continua funcionando, como no navegador */
const ESCRITA = () => { Storage.prototype.setItem = function (k) { throw new DOMException('escrita negada: ' + k, 'QuotaExceededError'); }; };
/* leitura negada: nem o objeto existe (cookies e dados do site bloqueados) */
const LEITURA = () => { Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('leitura negada', 'SecurityError'); } }); };
/* cota cheia de verdade: ocupa até não caber mais um caractere */
const ENCHE = () => { const k = 'zz.carga'; let v = localStorage.getItem(k) || ''; for (let z = 2 ** 22; z >= 1; z = z >> 1) for (; ;) try { localStorage.setItem(k, v + 'x'.repeat(z)); v += 'x'.repeat(z); } catch (e) { break; } };
const letras = p => p.evaluate(() => document.body.innerText.trim().length), tema = p => p.evaluate(() => document.documentElement.dataset.theme || '');

async function trocaTema(p, t) {
  const a = await tema(p); await p.locator('button[aria-label*="tema" i],button[title*="tema" i]').first().click({ timeout: 8000 }).catch(() => assert.fail(t + ': tela em branco, sem o botão do tema'));
  await p.waitForFunction(a => document.documentElement.dataset.theme !== a, a, { timeout: 5000 }).catch(() => { });
  assert.notEqual(await tema(p), a, t + ': o tema não trocou'); assert.ok(await letras(p) > 200, t + ': tela em branco depois de trocar o tema');
}
/* todas as páginas e abas, o controle e os casos lado a lado: cada caso tem até 3 s para mostrar o mesmo texto que o controle. Devolve as diferenças */
const visivel = '[...document.querySelectorAll("iframe")].find(f => f.offsetParent && f.getBoundingClientRect().height > 50)';
const ABAS = '[...document.querySelectorAll(".module-tabs button,.page-tabs button")].filter(b => b.offsetParent)';
async function vai(E, pg) {
  await E.p.evaluate(h => { location.hash = '#/' + h; }, pg);
  await E.p.waitForFunction(`(() => { const f = ${visivel}; return ${CASCA.includes(pg)} ? !!document.querySelector('.page-tabs button') : !!f && !f.classList.contains('abrindo') && !!f.contentWindow.vacPagina?.pronto(); })()`, null, { timeout: 30000 }).catch(() => assert.fail(E.caso + ': ' + pg + ' não abriu (' + (E.er[0] || 'sem erro') + ')'));
}
/* Situação da linha: com a mesma urgência e data, as próximas decisões saem na ordem em que cada base terminou de ser lida (já era assim); ali valem os títulos.
   Nas outras telas, as mesmas palavras em qualquer ordem */
const texto = (E, k) => E.p.evaluate(`(() => { const f = ${visivel}, b = f ? f.contentDocument.body : document.querySelector('main'); return (${k === 'inicio/situacao'} ? [...b.querySelectorAll('h1,h2,h3,h4')].filter(h => h.offsetParent).map(h => h.innerText).join(' ') : b.innerText).replace(/\\s+/g, ' ').trim(); })()`).catch(() => '');
/* telas do Portal (Visão da linha), vale a cada comparação: os cartões entram quando ele termina de ler as bases. Com a máquina ocupada, a leitura de uma das páginas passava dos 3 s e faltava o "Agora na linha" */
const leu = E => E.p.waitForFunction(`(() => { const f = ${visivel}; if (!f || f.title !== 'Módulo Administração') return true; return f.contentWindow.eval('typeof MOD !== "undefined" && !!MOD.at && !MOD.busy'); })()`, null, { timeout: 30000 }).catch(() => assert.fail(E.caso + ': o Portal não terminou de ler as bases em 30 s'));
const igual = (a, b) => a === b || a.length === b.length && a.split(' ').sort().join(' ') === b.split(' ').sort().join(' ');
async function visita(Es) {
  const C = Es[0], dif = []; let n = 0;
  /* caso que não abriu ou já tem 5 telas diferentes sai da volta: a falha aparece em pouco tempo */
  const anota = (E, m) => { E.n = (E.n || 0) + 1; dif.push(m); if (E.n >= 5 || / não abriu /.test(m)) Es = Es.filter(x => x !== E || E === C); };
  for (const pg of ORDEM) {
    for (const E of Es) if (E.antes) await E.antes();
    await Promise.all(Es.map(E => vai(E, pg).catch(e => anota(E, e.message))));
    const abas = await C.p.evaluate(ABAS + '.map(b => b.dataset.tabId)');
    for (const aba of abas.length ? abas : ['']) {
      n++;
      await Promise.all(Es.map(async E => {
        if (E.antes) await E.antes();
        if (await E.p.evaluate(() => location.hash.split(/[/?]/)[1]) !== pg) await vai(E, pg).catch(e => anota(E, e.message));   /* uma aba pode levar a outra página (Produção › Equipamentos) */
        if (aba) await E.p.evaluate(`${ABAS}.find(b => b.dataset.tabId === ${JSON.stringify(aba)})?.click()`);
      }));
      await C.p.waitForTimeout(120); let T = []; let fim = Date.now() + 3000;
      do { const t0 = Date.now(); await Promise.all(Es.filter(E => !E.semLer).map(E => leu(E).catch(e => { E.semLer = true; anota(E, e.message); }))); fim += Date.now() - t0;   /* o tempo de leitura não conta nos 3 s */
        T = await Promise.all(Es.map(E => texto(E, pg + '/' + aba))); if (T[0] && T.every(t => igual(t, T[0]))) break; await C.p.waitForTimeout(60); } while (Date.now() < fim);
      assert.ok(T[0], 'controle sem texto em ' + pg + '/' + aba);
      Es.slice(1).forEach((E, i) => { const c = T[0], t = T[i + 1]; if (igual(c, t)) return; let k = 0; while (c[k] === t[k]) k++; anota(E, `${E.caso} · ${pg}/${aba}: "${c.slice(Math.max(0, k - 30), k + 50)}" virou "${t.slice(Math.max(0, k - 30), k + 50)}" ${E.er[0] || ''}`); });
    }
  }
  return { n, dif };
}
/* a escolha vale na tela mesmo sem guardar, e a mensagem não diz "salva" quando não guardou */
async function preferenciaWaste(p, caso, guarda) {
  await p.evaluate(() => { location.hash = '#/perdas'; });
  const f = await require('./quadro-pronto.cjs')(p, 'Módulo Waste');
  const r = await f.evaluate(() => { showTab('config'); let t = ''; const real = toast; toast = (m, ...x) => { t = m; return real(m, ...x); }; const e = document.querySelector('#cfgCents'), a = centsOn(); e.value = a ? '0' : '1'; e.dispatchEvent(new Event('change')); const b = centsOn(), dito = t; toast = real; e.value = a ? '1' : '0'; e.dispatchEvent(new Event('change')); return { mudou: a !== b, voltou: centsOn() === a, t: dito }; });
  assert.deepEqual(r, { mudou: true, voltou: true, t: guarda ? 'Preferência salva.' : 'Vale só nesta tela: o navegador não deixou guardar a preferência.' }, caso + ': centavos do Waste');
}
/* Configuração › Módulos: a lista vai para a base e a confirmação aparece, mesmo sem a cópia neste navegador; a tela usa a lista salva */
async function salvaModulos(p, caso) {
  await p.evaluate(() => { location.hash = '#/portal'; });
  const f = await require('./quadro-pronto.cjs')(p, 'Módulo Administração'); await f.waitForFunction(() => Store.mode === 'pasta', null, { timeout: 30000 });
  const r = await f.evaluate(async () => { const real = Store.confirmar; let t = ''; Store.confirmar = function (m) { t = m; return real.apply(this, arguments); }; viewConfig($('#main')); $('#mSave').click(); for (let i = 0; i < 100 && !t; i++) await new Promise(r => setTimeout(r, 50)); Store.confirmar = real; App.render(); return { t, base: (Store.B.config.sistemas || []).length > 5, tela: systems().length === Store.B.config.sistemas.length }; });
  assert.deepEqual(r, { t: 'Módulos salvos.', base: true, tela: true }, caso + ': salvar os módulos na Administração');
}
async function salvaDiaGel(p, caso) {
  await p.evaluate(() => { location.hash = '#/gel'; });
  const f = await require('./quadro-pronto.cjs')(p, 'Módulo Gestão de Gel');
  await f.waitForFunction(() => S.mode === 'file' && FS.on && backend === fileBackend && !FS.busy, null, { timeout: 30000 });
  const dia = await f.evaluate(() => { let d = todayISO(); while (GelProd.resumo(d) || S.prodlog[d]) d = addDays(d, -1); ui.rgDate = d; ui.rgDraft = null; ui.tab = 'prod'; render(); return d; });
  await f.waitForSelector('[data-rg="resp"]');
  await f.evaluate(async () => { const e = document.querySelector('[data-rg="resp"]'); e.value = 'Pessoa do Dia'; for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); const q = document.querySelector('[data-rg="t"]'); q.value = '1234'; for (const t of ['input', 'change']) q.dispatchEvent(new Event(t, { bubbles: true })); });
  await f.evaluate(() => rgSave()).catch(e => assert.fail(caso + ': o Gel não salvou o dia: ' + e.message.split('\n')[0]));
  const lido = await p.evaluate(async d => { const r = await navigator.storage.getDirectory(), x = await (await r.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); for (let i = 0; i < 50; i++) { const b = JSON.parse(await (await (await x.getFileHandle('fifo-base.json')).getFile()).text()), L = [].concat(b.prodlog || [], (b.data || {}).prodlog || []), v = Array.isArray(b.prodlog) ? L.find(z => z.date === d) : (b.prodlog || {})[d]; if (v) return v; await new Promise(r => setTimeout(r, 100)); } return null; }, dia);
  assert.ok(lido, caso + ': o dia ' + dia + ' não chegou à base do Gel'); assert.equal(lido.resp, 'Pessoa do Dia');
  /* a última pessoa usada vale na tela, mesmo sem guardar */
  assert.equal(await f.evaluate(() => pesPar().n), 'Pessoa do Dia', caso + ': o próximo registro não lembra a última pessoa');
}

(async () => {
  const { bases } = await generate(H0), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url === '/semente' ? 'ok' : html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(require('./chromium.cjs')()), falhas = [];
  const abre = async () => { const c = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }); await require('../ler-arquivo.cjs').instalar(c); const p = await c.newPage(), er = []; p.on('pageerror', e => er.push(e.message)); p.on('dialog', d => d.accept()); await p.clock.setFixedTime(new Date(H0)); return { c, p, er }; };
  const semErro = (er, t) => assert.deepEqual([...new Set(er)], [], t + ': erro de JavaScript');
  /* 1) primeiro uso do navegador, sem preferência guardada: abre, troca o tema e recarrega */
  async function primeiroUso(caso, init, enche) {
    const { c, p, er } = await abre();
    try {
      if (enche) { await p.goto(U + 'semente'); await p.evaluate(ENCHE); }
      if (init) await c.addInitScript(init);
      for (const vez of ['abrir', 'recarregar']) {
        await p.goto(U); if (vez === 'recarregar') await p.reload();
        await p.locator('.sidebar').waitFor({ timeout: 15000 }).catch(() => assert.fail(caso + ' · ' + vez + ': tela em branco (' + (er[0] || 'sem erro') + ')'));
        assert.equal(await tema(p), 'light', caso + ' · ' + vez + ': sem preferência guardada, o tema é o claro');
        await trocaTema(p, caso + ' · ' + vez); await trocaTema(p, caso + ' · ' + vez + ' (volta)');
      }
      semErro(er, caso + ' · primeiro uso'); console.log('ok ' + caso + ': abre sem preferência, troca o tema e recarrega');
      if (init === LEITURA) await leituraNegada(p, er);
    } finally { await c.close(); }
  }
  /* sem ler nada, o módulo não separa os dados de cada pasta: a casca abre e navega por todas as páginas dizendo o motivo, e nenhum módulo abre */
  async function leituraNegada(p, er) {
    for (const pg of ORDEM) {
      await p.evaluate(h => { location.hash = '#/' + h; }, pg); await p.waitForTimeout(250);
      const r = await p.evaluate(() => ({ aviso: [...document.querySelectorAll('main [role="alert"]')].some(e => /bloqueou os dados deste site/.test(e.textContent)), quadros: document.querySelectorAll('iframe').length, h1: document.querySelector('h1').textContent.length > 3 }));
      assert.deepEqual(r, { aviso: true, quadros: 0, h1: true }, 'leitura negada · ' + pg);
    }
    await p.locator('[data-act="connect"]').first().click(); await p.locator('.toast').filter({ hasText: 'bloqueou os dados deste site' }).waitFor({ timeout: 3000 });
    semErro(er, 'leitura negada · páginas'); console.log('ok leitura negada: as ' + ORDEM.length + ' páginas abrem com o motivo e sem abrir módulo');
  }
  /* 1b) como a pessoa vê: a tela de entrada fica por cima da casca e não aparece no teste automático (navigator.webdriver); o motivo tem de estar nela, e a consulta segue */
  async function entrada(caso, init, enche) {
    const { c, p, er } = await abre();
    try {
      await c.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false }));
      if (enche) { await p.goto(U + 'semente'); await p.evaluate(ENCHE); }
      if (init) await c.addInitScript(init);
      await p.goto(U); const cartao = p.locator('.porta-card'); await cartao.locator('h1').waitFor({ timeout: 15000 });
      const negada = init === LEITURA;
      assert.equal(await cartao.getByText('bloqueou os dados deste site').count(), negada ? 1 : 0, caso + ': o motivo na tela de entrada');
      assert.equal(await cartao.getByRole('button', { name: 'Conectar pasta da linha' }).count(), negada ? 0 : 1, caso + ': só oferece conectar quando dá para conectar');
      if (negada) { await cartao.getByRole('button', { name: 'Recarregar a página' }).click(); await cartao.getByText('bloqueou os dados deste site').waitFor({ timeout: 15000 }); }
      await p.locator('.porta-consulta').click(); await p.locator('.porta').waitFor({ state: 'detached', timeout: 5000 });
      assert.equal(await p.locator('main [role="alert"]').filter({ hasText: 'bloqueou os dados deste site' }).count(), negada ? 1 : 0, caso + ': o motivo continua na consulta');
      semErro(er, caso + ' · tela de entrada'); console.log('ok ' + caso + ': a tela de entrada diz o que a pessoa pode fazer');
    } finally { await c.close(); }
  }
  /* 1c) entrar com ID e senha certos quando o navegador não guarda a sessão: a janela fica, diz o motivo e nada fica pela metade (antes fechava, sem entrar e sem aviso). No controle, entra */
  async function login(caso, init, enche) {
    const { c, p, er } = await abre(), sal = 'ab', iter = 1000, hash = require('crypto').pbkdf2Sync('4829', sal, iter, 32, 'sha256').toString('hex');
    try {
      await c.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'webdriver', { configurable: true, get: () => false }); window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); });
      const cad = JSON.parse(JSON.stringify(bases.cad)); cad.usuarios.find(u => u.codigo === '9099').senha = { alg: 'PBKDF2-SHA256', tam: 4, iter, sal, hash, em: '2026-11-01T08:00:00' };
      await p.goto(U + 'semente');
      await p.evaluate(async ({ B, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
        for (const [id, n] of Object.entries(files)) { if (!B[id]) continue; const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(B[id])); await w.close(); } }, { B: { ...bases, cad }, files });
      await p.goto(U); await p.locator('.porta-card').getByRole('button', { name: 'Conectar pasta da linha' }).click();
      const f = p.frameLocator('iframe[title="Módulo Administração"]'); await f.locator('#vlId').waitFor({ timeout: 30000 });
      if (init) await p.evaluate(() => { for (const w of [window, ...[...document.querySelectorAll('iframe')].map(x => x.contentWindow)]) w.Storage.prototype.setItem = function (k) { throw new w.DOMException('escrita negada: ' + k, 'QuotaExceededError'); }; });
      if (enche) await p.evaluate(ENCHE);
      await f.locator('#vlId').fill('9099'); await f.locator('#vlOk').click(); await f.locator('#vlP1 input').first().click(); await p.keyboard.type('4829', { delay: 30 });
      const guardado = () => p.evaluate(() => Object.keys(localStorage).filter(k => /vac\.(sessao|userId|user|perfil)$/.test(k)).length);
      if (!init && !enche) { await p.locator('.porta').waitFor({ state: 'detached', timeout: 10000 }); assert.equal(await guardado(), 4, 'controle: entrou'); }
      else { await f.locator('#vlMsg').filter({ hasText: 'sem espaço para guardar a sua entrada' }).waitFor({ timeout: 6000 }).catch(() => assert.fail(caso + ': ID e senha certos não entram e nada avisa')); assert.equal(await guardado(), 0, caso + ': nada da entrada fica pela metade'); assert.equal(await p.locator('.porta-consulta').isVisible(), true, caso + ': a consulta continua à mão'); }
      semErro(er, caso + ' · login'); console.log('ok ' + caso + ': entrar com ID e senha ' + (init || enche ? 'diz por que não entrou' : 'entra'));
    } finally { await c.close(); }
  }
  /* 2) em uso, com a pasta conectada e a pessoa na sessão; o controle e os dois casos abrem as mesmas páginas ao mesmo tempo */
  async function preparar([caso, init, enche]) {
    const { c, p, er } = await abre();
    await p.goto(U);
    await p.evaluate(async ({ bases, files }) => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), d = await r.getDirectoryHandle('00. Bases', { create: true });
      for (const [id, n] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } window.showDirectoryPicker = async () => r; }, { bases, files });
    await p.evaluate(() => { location.hash = '#/oee'; }); await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
    await p.evaluate(() => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', '9099'); localStorage.setItem(x + 'vac.user', 'Pessoa Fictícia de Verificação'); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id: '9099', ate: Date.now() + 3600000 })); });
    await p.waitForFunction(() => { const a = document.querySelector('.avatar'); return !!a && a.textContent !== 'VC'; }, null, { timeout: 30000 });
    /* como num navegador que nunca conseguiu guardar: sem a aba, a lista de páginas e o tema dos módulos */
    await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (/\.(vac\.sistemas|vac\.links|[a-z]+\.tab|oee-route)$/.test(k)) localStorage.removeItem(k); });
    semErro(er, caso + ' · preparo'); if (init) await c.addInitScript(init); if (enche) await p.evaluate(ENCHE);
    await p.reload(); await p.locator('.sidebar').waitFor({ timeout: 15000 }).catch(() => assert.fail(caso + ': tela em branco com a pasta conectada (' + (er[0] || '') + ')'));
    await p.locator('.folder-info strong').filter({ hasText: 'Somente-Ficticio' }).waitFor({ timeout: 30000 });
    return { caso, p, er, antes: enche ? () => p.evaluate(ENCHE) : null };
  }
  const CASOS = [['escrita negada', ESCRITA, false], ['cota cheia', null, true], ['leitura negada', LEITURA, false]], so = process.argv[2], meus = CASOS.filter(x => !so || x[0] === so);
  const roda = async fn => { try { await fn(); } catch (e) { falhas.push(e.message); console.error('FALHA ' + e.message); } };
  try {
    for (const [caso, init, enche] of meus) await roda(() => primeiroUso(caso, init, enche));
    for (const [caso, init, enche] of meus) await roda(() => entrada(caso, init, enche));
    for (const [caso, init, enche] of [['controle', null, false], ...meus.filter(x => x[1] !== LEITURA)]) await roda(() => login(caso, init, enche));
    const uso = meus.filter(x => x[1] !== LEITURA), Es = [];
    if (uso.length) for (const x of [['controle', null, false], ...uso]) await roda(async () => { Es.push(await preparar(x)); });
    if (Es.length > 1) {
      await roda(async () => { const { n, dif } = await visita(Es); for (const d of dif) console.error('DIFERENTE ' + d); assert.deepEqual(dif, [], 'tela diferente do controle'); assert.ok(n >= 70, 'só ' + n + ' abas'); console.log('ok ' + n + ' páginas e abas iguais ao controle em cada caso'); });
      for (const E of Es) await roda(async () => { semErro(E.er, E.caso + ' · abas'); if (E.antes) await E.antes(); await trocaTema(E.p, E.caso + ' · em uso'); if (E.antes) await E.antes(); await preferenciaWaste(E.p, E.caso, E.caso === 'controle'); if (E.antes) await E.antes(); await salvaModulos(E.p, E.caso); if (E.antes) await E.antes(); await salvaDiaGel(E.p, E.caso); semErro(E.er, E.caso + ' · depois de salvar'); console.log('ok ' + E.caso + ': o tema troca, o Waste muda os centavos, a Administração salva os módulos e o Gel salva o dia'); });
    }
  } finally { await b.close(); srv.close(); }
  assert.deepEqual(falhas, []); console.log('ok armazenamento-recusado');
})().catch(e => { console.error(e); process.exit(1); });
