// FILA-DE-QUEM-SAIU (28/12/2026) · Ana altera com a pasta sem gravar e sai; Bia entra: a casca diz quem deixou e em qual módulo, na tela inicial e no topo do módulo. A fila da própria
// pessoa nunca aparece como de outro; o nome é o atual do cadastro; o Gel não guarda quem deixou, e a casca não inventa. Gravada a fila, o nome sai. Nada muda em quem envia nem quando.
// Junto: portal-base.json de versão anterior, dentro da plataforma: a Administração diz por que só consulta. Modo normal, pasta OPFS, dados fictícios; 1 navegador.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), { MOD } = require('./fila-abas-aux.cjs'), falhas = [];
const ANA = ['9099', 'Pessoa Fictícia A'], BIA = ['9089', 'Pessoa Fictícia B'];
const caso = async (n, fn) => { try { await fn(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 900)); } };
const L = MOD.map(([m, tit, , faz]) => [m, tit, faz]).concat([
  ['portal', 'Módulo Administração', async t => { await Store.commit('Teste', B => { B.config.teste = t; }); }],
  ['oee', 'Módulo Produção', t => { const d = db().productionDays.filter(x => !x.deleted && x.shifts.length).pop(); Actions.setShiftField(d.id, d.shifts[0].id, 'note', t); }],
]);
/* a pasta lê e não grava enquanto __fora = '1' na aba; vale nos quadros novos. duas-estacoes separa as estações por prefixo: a lista de bancos também sai sem ele, como no navegador */
const init = () => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = function (...a) { return sessionStorage.getItem('__fora') === '1' ? Promise.reject(new DOMException('pasta fora do ar', 'NotReadableError')) : o.apply(this, a); };
  const l = IDBFactory.prototype.databases, P = window.__est + '::'; IDBFactory.prototype.databases = async function () { return (await l.call(this)).filter(x => x.name.startsWith(P)).map(x => ({ ...x, name: x.name.slice(P.length) })); }; };
duas('gel', 'Módulo Gestão de Gel', async A => {
  const p = A.p; p.setDefaultTimeout(30000); await p.addInitScript(init);
  const entra = async ([id, nome]) => { await p.evaluate(([id, nome]) => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', id); localStorage.setItem(x + 'vac.user', nome); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); }, [id, nome]); await p.waitForFunction(id => vacAppHost.usuario?.codigo === id, id); };
  const vai = async (m, tit) => { await p.evaluate(m => { location.hash = '#/' + m; }, m); for (let i = 0; ; i++) try { const f = await require('./quadro-pronto.cjs')(p, tit); await f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 60000 }); return f; } catch (e) { if (i > 5) throw e; await p.waitForTimeout(300); } };
  const casa = () => p.evaluate(() => { location.hash = '#/inicio'; }), aviso = p.locator('.inline-alert', { hasText: 'Há fila pendente nesta pasta' }), topo = p.locator('.engine-status');
  const texto = async (loc, re, n) => { const t0 = Date.now(); let t = ''; while (Date.now() - t0 < 25000) { t = (await loc.allInnerTexts()).join(' | '); if (re.test(t)) return t; await p.waitForTimeout(100); } throw new Error(n + ': ' + JSON.stringify(t)); };
  await p.reload(); await p.waitForFunction(() => window.vacAppHost?.usuario); await p.evaluate(() => sessionStorage.setItem('__fora', '1'));
  await caso('com a própria fila em cada módulo, a Ana não aparece como outra pessoa', async () => {
    for (const [m, tit, faz] of L) { const f = await vai(m, tit); await f.evaluate(faz, 'de-' + m).catch(e => { if (!/fora do ar|gravad/i.test(e.message)) throw e; }); await f.waitForFunction(() => vacPagina.pendente()); }
    await casa(); await p.getByRole('button', { name: 'Atualizar', exact: true }).click(); await texto(aviso, /Há fila pendente/, 'sem o aviso da fila'); await p.waitForTimeout(500); assert.doesNotMatch(await aviso.innerText(), /Quem deixou/); });
  await caso('a Bia entra: a casca diz que foi a Ana e em quais módulos; do Gel, que não guarda quem deixou, nada é dito', async () => {
    await entra(BIA); const t = await texto(aviso, /Quem deixou: .*Produção/, 'não diz quem deixou'); for (const n of ['Paradas', 'Equipamentos', 'Iniciativas / Ações', 'Linha 360°', 'Waste', 'Administração', 'Produção']) assert.ok(/Quem deixou: Pessoa Fictícia A \([^()]*\)\.$/.test(t) && t.includes(n), n + ' em ' + t); assert.ok(!/Gel|outra pessoa|Fictícia B/.test(t), t); });
  await caso('no topo do módulo: "Alterações pendentes de Ana"; com uma da Bia junto, "também de"', async () => {
    for (const [m, tit] of L.filter(x => x[0] !== 'gel' && x[0] !== 'perdas')) { await vai(m, tit); await texto(topo, /^Alterações pendentes de Pessoa Fictícia A$/, m); }
    const f = await vai('gel', L.find(x => x[0] === 'gel')[1]); await f.waitForFunction(() => vacPagina.pendente()); await texto(topo, /^Alterações pendentes$/, 'gel');
    const g = await vai('inic', 'Módulo Iniciativas / Ações'); await g.evaluate(L.find(x => x[0] === 'inic')[2], 'da-bia'); await texto(topo, /^Alterações pendentes, também de Pessoa Fictícia A$/, 'as duas'); });
  await caso('a Ana trocou de nome no cadastro: aparece o nome atual, pelo ID; a que só guarda o nome (Paradas e Equipamentos) não é atribuída', async () => {
    await p.evaluate(async () => { sessionStorage.setItem('__fora', ''); const h = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'), a = await h.getFileHandle('vacutainer-cadastros.json'), d = JSON.parse(await (await a.getFile()).text()); d.usuarios.find(u => u.codigo === '9099').nome = 'Ana Nome Novo'; d.rev++; d.revId = 'r-novo'; const w = await a.createWritable(); sessionStorage.setItem('__fora', '1'); await w.write(JSON.stringify(d)); await w.close(); });
    await casa(); await p.getByRole('button', { name: 'Atualizar', exact: true }).click(); const t = await texto(aviso, /Ana Nome Novo/, 'nome atual'); assert.ok(t.includes('Iniciativas / Ações') && !/Fictícia A|Paradas|Equipamentos/.test(t), t); });
  await caso('a Ana volta: a fila é dela, e a casca aponta só a da Bia', async () => { await entra(['9099', 'Ana Nome Novo']); await casa(); const t = await texto(aviso, /Pessoa Fictícia B/, 'a da Bia'); assert.ok(/Quem deixou: Pessoa Fictícia B \(Iniciativas \/ Ações\)\.$/.test(t), t); });
  await caso('a pasta volta e a fila é gravada: o nome sai', async () => { await p.evaluate(() => sessionStorage.setItem('__fora', '')); const f = await vai('inic', 'Módulo Iniciativas / Ações'); await f.evaluate(() => Store.save()); await f.waitForFunction(() => !vacPagina.pendente()); await texto(topo, /^$/, 'topo'); });
  assert.deepEqual(A.erros, []);
}, ['A'], { bases: B => { const a = B.cad.usuarios.find(u => u.codigo === ANA[0]); B.cad.usuarios.push({ ...a, codigo: BIA[0], nome: BIA[1] }); } })
  .then(() => duas('portal', 'Módulo Administração', async A => {
    await caso('portal-base.json de versão anterior: a Administração diz por que só consulta', async () => {
      const el = A.f.locator('#admFormato'); await el.waitFor({ state: 'visible', timeout: 15000 }); assert.match(await el.innerText(), /^Base de versão anterior\. Comece uma base nova nesta pasta\. .*portal-base\.json.*só para consulta/);
      const b = await A.p.evaluate(() => __ler('portal-base.json')); assert.equal(b.schemaVersion, undefined, 'a base não é convertida'); });
    assert.deepEqual(A.erros, []);
  }, ['A'], { bases: B => { delete B.portal.schemaVersion; } }))
  .then(() => duas('portal', 'Módulo Administração', async A => { await caso('base atual: sem o aviso', async () => { assert.equal(await A.f.locator('#admFormato').count(), 0); }); }, ['A']))
  .then(() => { if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exit(1); } console.log('ok fila-de-quem'); }).catch(e => { console.error(e); process.exit(1); });
