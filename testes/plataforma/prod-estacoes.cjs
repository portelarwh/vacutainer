// Ajuda dos testes da Produção (PROD-CONF): duas estações na mesma pasta OPFS, no mesmo navegador, com IndexedDB (nas janelas dos módulos),
// localStorage, Web Locks e BroadcastChannel separados por estação. Abre a Produção › Lançamento nas duas. Exclusivamente dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const separar = () => {
  let est = 'A'; try { est = new URL(top.location.href).searchParams.get('est') || 'A'; } catch (e) { }
  const sx = n => String(n) + '@' + est;
  if (window.top !== window) { /* só nas janelas dos módulos: a casca guarda só a pasta, que é a mesma nas duas estações */
  const io = IDBFactory.prototype.open, idel = IDBFactory.prototype.deleteDatabase;
  IDBFactory.prototype.open = function (n, v) { return v === undefined ? io.call(this, sx(n)) : io.call(this, sx(n), v); };
  IDBFactory.prototype.deleteDatabase = function (n) { return idel.call(this, sx(n)); };
  }
  const g = Storage.prototype.getItem, s = Storage.prototype.setItem, r = Storage.prototype.removeItem, k = Storage.prototype.key, len = Object.getOwnPropertyDescriptor(Storage.prototype, 'length').get;
  const pre = est + ':';
  Storage.prototype.getItem = function (n) { return g.call(this, pre + n); };
  Storage.prototype.setItem = function (n, v) { return s.call(this, pre + n, v); };
  Storage.prototype.removeItem = function (n) { return r.call(this, pre + n); };
  const minhas = st => { const o = []; for (let i = 0; i < len.call(st); i++) { const c = k.call(st, i); if (c && c.startsWith(pre)) o.push(c.slice(pre.length)); } return o; };
  Storage.prototype.key = function (i) { return minhas(this)[i] ?? null; };
  Object.defineProperty(Storage.prototype, 'length', { get() { return minhas(this).length; }, configurable: true });
  if (navigator.locks) { const rq = navigator.locks.request.bind(navigator.locks); navigator.locks.request = (n, ...a) => rq(sx(n), ...a); }
  if (window.BroadcastChannel) { const BC = window.BroadcastChannel; window.BroadcastChannel = class extends BC { constructor(n) { super(sx(n)); } }; }
  window.__estacao = est;
};
module.exports = async function duasEstacoes(fn, { relogio = '2026-11-15T12:00:00Z', antesDeConectar = null, pessoas = [] } = {}) {
  const { bases: B0 } = await generate(), bases = structuredClone(B0), ID = { A: '9099', B: '9089' }, eu = bases.cad.usuarios.find(u => u.codigo === ID.A);
  /* cada estação tem a sua pessoa no cadastro (nome e ID): com sessão, o nome vem do ID (SESSAO-NOME) */
  bases.cad.usuarios.push({ ...eu, codigo: ID.B, nome: 'Pessoa Fictícia B' }); eu.nome = 'Pessoa Fictícia A';
  /* pessoas: [ID, nome] de quem o teste põe na sessão. Fora do cadastro da pasta, a casca encerra a sessão quando o relê (SESSAO-CONFERIDA) */
  for (const [codigo, nome] of pessoas) bases.cad.usuarios.push({ ...eu, codigo, nome });
  const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 1000 } });
  await ctx.addInitScript(separar);
  const erros = { A: [], B: [] };
  try {
    const abrir = async est => {
      const p = await ctx.newPage(); p.on('pageerror', e => erros[est].push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
      if (relogio) await p.clock.setFixedTime(new Date(relogio));
      await p.goto(base + '?est=' + est);
      if (est === 'A') await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
        for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } }, { bases, files });
      await p.goto(base + '?est=' + est + '#/oee');
      await p.evaluate(async () => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes'); window.showDirectoryPicker = async () => root; });
      if (antesDeConectar) await antesDeConectar(p, est);   /* opcional: o teste mexe no quadro aberto antes da pasta (casca-relato-quadro-antigo) */
      try { await require('./conectar-pasta.cjs')(p, 'Pasta-Duas-Estacoes'); } catch (e) { e.message += ' · erros de JavaScript: ' + JSON.stringify(erros[est]).slice(0, 1500); throw e; }
      await p.evaluate(([e, id]) => { const prefix = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(prefix + 'vac.userId', id); localStorage.setItem(prefix + 'vac.user', 'Pessoa Fictícia ' + e); localStorage.setItem(prefix + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); }, [est, ID[est]]);
      await p.evaluate(() => { location.hash = '#/oee?tab=launch'; });
      const f = await require('./quadro-pronto.cjs')(p, 'Módulo Produção'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); p.f = f;
      /* sessão fictícia também no armazenamento do módulo (o prefixo do módulo pode diferir do da casca nesta montagem) */
      await f.evaluate(id => { localStorage.setItem('vac.userId', id); localStorage.setItem('vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); if (typeof vacTravas !== 'undefined' && vacTravas.aplicar) vacTravas.aplicar(); }, ID[est]);
      for (let i = 0; i < 20; i++) {   /* diálogos de primeiro uso: nome de quem usa e primeira configuração */
        const t = await f.evaluate(() => [...document.querySelectorAll('.overlay')].map(o => o.innerText.replace(/\s+/g, ' ')).join(' || '));
        if (!t) { if (i > 3) break; await f.waitForTimeout(400); continue; }
        if (/Quem está usando|Usuário atual/.test(t)) { try { await f.fill('#uName', 'Pessoa Fictícia ' + est, { timeout: 8000 }); await f.click('#uOk', { timeout: 8000 }); } catch (e) { continue; } }   /* o diálogo pode ser redesenhado no meio do clique: tenta de novo */
        else { const fechar = f.locator('.overlay').last().locator('button').filter({ hasText: /Fechar|Começar|Entendi|Agora não|OK|Pular/ }).first(); try { if (await fechar.count()) await fechar.click({ timeout: 8000 }); else await f.keyboard.press('Escape'); } catch (e) { continue; } }
        await f.waitForTimeout(400);
      }
      return p;
    };
    const A = await abrir('A'), B = await abrir('B');
    const arquivo = async nome => JSON.parse(await A.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-Duas-Estacoes')).getDirectoryHandle('00. Bases'); return (await (await d.getFileHandle(n)).getFile()).text(); }, nome));
    return await fn({ A, B, erros, arquivo, base });
  } finally { await b.close(); srv.close(); }
};
