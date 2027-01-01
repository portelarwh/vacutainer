// Duas estações de verdade na mesma pasta fictícia (OPFS): duas páginas do mesmo navegador, com IndexedDB, localStorage, Web Locks e canais separados
// por prefixo. O código do produto roda sem alteração; só o armazenamento de cada estação é isolado. Dados fictícios.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), generate = require('./generate-fixtures.cjs');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const isola = E => {
  if (window.__est) return; window.__est = E; const P = E + '::', S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem, k = S.key, len = Object.getOwnPropertyDescriptor(S, 'length').get;
  // data do arquivo no relógio fixo do teste: cada mudança de hora vira [hora real, hora do teste] e o arquivo usa a que valia quando foi gravado
  let cru = null; try { cru = window.localStorage; } catch (e) { /* quadro sem armazenamento */ }   // o módulo troca o localStorage pelo dele: guarda o do navegador
  const lm = Object.getOwnPropertyDescriptor(File.prototype, 'lastModified').get; Object.defineProperty(File.prototype, 'lastModified', { configurable: true, get() { const m = lm.call(this), h = JSON.parse((cru && g.call(cru, '__horas')) || '[]').filter(x => x[0] <= m).pop(); return h ? h[1] + m - h[0] : m; } });
  window.__hora = (real, t) => { const h = JSON.parse(g.call(cru, '__horas') || '[]'); if (!h.length || h.at(-1)[1] !== t) s.call(cru, '__horas', JSON.stringify(h.concat([[real, t]]))); };
  const L = x => { const o = []; for (let i = 0; i < len.call(x); i++) { const c = k.call(x, i); if (c.startsWith(P)) o.push(c); } return o; };
  S.getItem = function (c) { return g.call(this, P + c); }; S.setItem = function (c, v) { return s.call(this, P + c, v); }; S.removeItem = function (c) { return r.call(this, P + c); };
  S.key = function (i) { const c = L(this)[i]; return c == null ? null : c.slice(P.length); };
  // Object.keys(localStorage) (usado pelo quadro de cada módulo para length, key e chaves) também vê só as chaves desta estação, sem o prefixo.
  // Antes via as chaves cruas ("A::…"): no quadro, localStorage.length era 0 e vacFila(…).reservas() voltava vazia.
  const ok = Object.keys; Object.keys = function (o) { return o instanceof Storage ? L(o).map(c => c.slice(P.length)) : ok(o); }; Object.defineProperty(S, 'length', { get() { return L(this).length; }, configurable: true }); S.clear = function () { L(this).forEach(c => r.call(this, c)); };
  const o = IDBFactory.prototype.open, d = IDBFactory.prototype.deleteDatabase; IDBFactory.prototype.open = function (n, ...x) { return o.call(this, P + n, ...x); }; IDBFactory.prototype.deleteDatabase = function (n) { return d.call(this, P + n); };
  if (typeof LockManager !== 'undefined') {   /* about:blank (aba fechada no teste) não tem Web Locks */
  const q = LockManager.prototype.request; LockManager.prototype.request = function (n, ...x) { return q.call(this, P + n, ...x); };
  // a consulta das travas vê só as desta estação, com o nome sem o prefixo (a aba viva, vista por navigator.locks.query, também é testada)
  const qq = LockManager.prototype.query; LockManager.prototype.query = async function () { const r = await qq.call(this), so = L => (L || []).filter(x => x && String(x.name).startsWith(P)).map(x => Object.assign({}, x, { name: String(x.name).slice(P.length) })); return { held: so(r.held), pending: so(r.pending) }; };
  }
  const B = window.BroadcastChannel; window.BroadcastChannel = class extends B { constructor(n) { super(P + n); } };
};
module.exports = async function duas(rota, titulo, fn, nomes = ['A', 'B'], opc = {}) {   // nomes iguais = duas abas do mesmo computador; três nomes = três estações; opc.hora: outro instante do relógio fixo (o padrão, 15/11/2026, é domingo)
  const H0 = opc.hora || '2026-11-15T12:00:00Z';
  const { bases: B0 } = await generate(H0), bases = structuredClone(B0), html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html')), srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  // cada estação tem a sua pessoa no cadastro (nome e ID): com sessão, o nome vem do ID (SESSAO-NOME). Nomes iguais = a mesma pessoa.
  const pessoas = [...new Set(nomes)], id = n => String(9099 - 10 * pessoas.indexOf(n)), eu = bases.cad.usuarios.find(u => u.codigo === '9099');
  for (const n of pessoas) if (id(n) !== '9099') bases.cad.usuarios.push({ ...eu, codigo: id(n), nome: 'Pessoa Fictícia ' + n }); eu.nome = 'Pessoa Fictícia ' + pessoas[0];
  if (opc.bases) opc.bases(bases);   // o teste completa as bases (ex.: senha no cadastro)
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const url = 'http://127.0.0.1:' + srv.address().port + '/', b = await chromium.launch(require('./chromium.cjs')()), ctx = await b.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), E = []; if (opc.init) await ctx.addInitScript(opc.init); await require('../ler-arquivo.cjs').instalar(ctx);   /* LEITOR-ARQUIVO */
  try {
    for (const [ix, nome] of nomes.entries()) {
      const p = await ctx.newPage(), erros = []; p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept()); await p.addInitScript(isola, nome);
      const fixa = p.clock.soDaPagina = p.clock.setFixedTime.bind(p.clock);   /* soDaPagina: relógio de um computador, sem mudar o da pasta */ let aberta = false; p.clock.setFixedTime = async t => { await fixa(t); if (aberta) await p.evaluate(([r, t]) => __hora(r, t), [Date.now(), +new Date(t)]); };
      await p.clock.setFixedTime(new Date(H0)); await p.goto(url); aberta = true; await p.evaluate(([r, t]) => __hora(r, t), [Date.now(), Date.parse(H0)]);
      await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
        if (bases) for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const w = await (await dir.getFileHandle(file, { create: true })).createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); }
        window.fixtureDir = dir; window.showDirectoryPicker = async () => root;
        // a outra página pode trocar o arquivo no meio da leitura (NotReadableError, ou NotFoundError por um instante): pega o arquivo de novo e relê.
        // Outro erro, ilegível por 5 s ou ausente por meio segundo passa adiante, como antes
        window.__ler = async n => { for (const ini = performance.now(), max = { NotReadableError: 5000, NotFoundError: 500 }; ;) try { return JSON.parse(await (await (await dir.getFileHandle(n)).getFile()).text()); } catch (e) { if (!(performance.now() - ini < max[e.name])) throw e; await new Promise(r => setTimeout(r, 20)); } }; }, { bases: ix === 0 ? bases : null, files });
      await p.evaluate(() => { location.hash = '#/oee'; }); await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
      await p.evaluate(([n, id]) => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', id); localStorage.setItem(x + 'vac.user', 'Pessoa Fictícia ' + n); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); }, [nome, id(nome)]);
      await p.evaluate(r => { location.hash = '#/' + r; }, rota); const f = await require('./quadro-pronto.cjs')(p, titulo); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
      E.push({ nome, p, f, erros });
    }
    return await fn(...E);
  } finally { await b.close(); srv.close(); }
};
module.exports.isola = isola;   /* prod-pend-juiz: estação sem pasta na casca */
