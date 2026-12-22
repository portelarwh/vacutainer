// Árvore de equipamentos · Entrega 2 (22/12/2026): redesenho no meio do desenho de um contorno. O canto marcado vai para onde a pessoa
// mirou, mesmo que a tela se redesenhe entre mirar e clicar; o redesenho adiado (ex.: gravação de outra estação) espera o contorno
// ser salvo ou cancelado. Pasta fictícia (OPFS), sessão real, relógio fixo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const conectar = require('./conectar-pasta.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
const ok = m => console.log('ok ' + m);
const ARQUIVOS = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">';
const i0 = html.indexOf(INICIO) + INICIO.length, { bases } = JSON.parse(html.slice(i0, html.indexOf('</textarea>', i0)).replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
// PROC configura; LIDER não grava na Linha 360°; TEC grava (lança) mas não configura. Todos com a visão completa, para ver o mapa.
const quem = { PROC: { id: '9101', nome: 'Processo Fictício' }, LIDER: { id: '9102', nome: 'Líder Fictício' }, TEC: { id: '9103', nome: 'Técnico Fictício' }, PROC2: { id: '9104', nome: 'Outro Processo Fictício' } };
for (const [perfil, p] of Object.entries(quem)) {
  bases.cad.perfis.find(x => x.codigo === perfil.replace(/\d+$/, '')).visao = 'completa';
  bases.cad.usuarios.push({ codigo: p.id, nome: p.nome, perfil: perfil.replace(/\d+$/, ''), turno: 'T1', ativo: true, paginaInicial: '(do perfil)' });
}
bases.cad.equipamentos.push({ codigo: 'EQ90', nome: 'Aparelho fictício', tipo: 'equipamento', ativo: true });

(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`;
  const browser = await chromium.launch(require('./chromium.cjs')()), erros = [];
  const entrar = (pg, p) => pg.evaluate(([id, nome]) => {
    const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 }));
  }, [p.id, p.nome]);
  const quieto = f => f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
  async function abrir(p) {
    const c = await browser.newContext({ viewport: { width: 1440, height: 1000 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
    const pg = await c.newPage(); await pg.clock.setFixedTime(new Date('2026-12-07T08:00:00-03:00'));
    pg.on('pageerror', e => erros.push(e.message)); pg.on('dialog', d => d.accept());
    await pg.goto(base);
    await pg.evaluate(async B => {
      const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true });
      for (const [nome, texto] of B) { const w = await (await dir.getFileHandle(nome, { create: true })).createWritable(); await w.write(texto); await w.close(); }
      window.showDirectoryPicker = async () => raiz;
    }, Object.entries(ARQUIVOS).filter(([id]) => bases[id]).map(([id, nome]) => [nome, JSON.stringify(bases[id])]));
    await pg.goto(base + '#/oee'); await conectar(pg, 'Somente-Ficticio');
    await entrar(pg, p); await pg.evaluate(() => { location.hash = '#/linha'; });
    const f = await quadro(pg, 'Módulo Linha 360°');
    await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.dir && !Store.saving && Store.baseFound && App.tab === 'mapa', null, { timeout: 60000 });
    await f.locator('#cv [data-pin]').first().waitFor();
    return { c, pg, f };
  }
  // a aba pela casca, como a pessoa faz (a casca reaplica a aba dela quando o quadro é trocado só por dentro)
  const config = async (pg, f) => { await pg.locator('main').getByText('Configuração', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'config'); await f.waitForTimeout(1500); await quieto(f); };
  // mira um canto (x%, y% da planta), roda o redesenho e clica onde tinha mirado, sem esperar quadro nenhum
  const canto = (f, xy, redesenho) => f.evaluate(async ([x, y, r]) => {
    const q = () => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(ok)));
    document.querySelector('#cv').scrollIntoView({ block: 'center' }); await q();
    const a = document.querySelector('#cv').getBoundingClientRect(), mx = a.left + a.width * x / 100, my = a.top + a.height * y / 100, topo = a.top;
    if (r === 'qualquer') render();
    if (r === 'adiado') telaRedesenhar();
    if (r === 'estacao') { await Store.reload(); telaRedesenhar(); }
    const cv = document.querySelector('#cv'), salto = Math.round(cv.getBoundingClientRect().top - topo);
    cv.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: mx, clientY: my }));
    return { salto, ponto: App.desenho.pts.at(-1) };
  }, [...xy, redesenho]);
  const perto = (r, xy, msg) => { assert.ok(Math.abs(r.salto) <= 1, msg + ': a planta saltou ' + r.salto + ' px'); assert.ok(Math.abs(r.ponto[0] - xy[0]) < .5 && Math.abs(r.ponto[1] - xy[1]) < .5, msg + ': canto em ' + r.ponto + ', mirado ' + xy); };
  const gravarOutra = (pg, nome) => pg.evaluate(async nome => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), fh = await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json');
    const b = JSON.parse(await (await fh.getFile()).text()); b.rev++; b.revId = 'r-' + nome; const p = b.pontos.find(p => p.id === '3'); if (p) p.nome = nome; else b.pontos.push({ id: '3', nome });
    const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close();
  }, nome);
  const desenhar = f => f.evaluate(() => iniciarContorno(P('1'), false, 'ponto'));
  const nomeNaTela = f => f.evaluate(() => document.querySelector('tr[data-pt="3"] [data-c=nome]').value);
  try {
    const { c, pg, f } = await abrir(quem.PROC);
    await config(pg, f);
    await desenhar(f);
    perto(await canto(f, [30, 30], 'qualquer'), [30, 30], 'redesenho qualquer');
    ok('um redesenho no meio do desenho não move a planta: o canto vai para onde se mirou');

    perto(await canto(f, [60, 30], 'adiado'), [60, 30], 'redesenho adiado');
    ok('redesenho adiado forçado no meio do desenho: canto no lugar');

    const original = await nomeNaTela(f);
    await gravarOutra(pg, 'Outra estação');
    perto(await canto(f, [60, 60], 'estacao'), [60, 60], 'releitura de outra estação');
    assert.equal(await f.evaluate(() => P('3').nome), 'Outra estação', 'a base nova foi lida');
    await f.evaluate(() => { window.__r = App._renders; telaRedesenhar(); });
    await f.waitForTimeout(1500);
    assert.equal(await f.evaluate(() => App._renders - window.__r), 0, 'o redesenho adiado espera o contorno terminar');
    assert.equal(await f.evaluate(() => App.desenho.pts.length), 3);
    await f.click('#cfDesCanc');
    await f.waitForFunction(() => document.querySelector('tr[data-pt="3"] [data-c=nome]').value === 'Outra estação', null, { timeout: 5000 });
    assert.notEqual(original, 'Outra estação');
    ok('com o contorno em desenho, o redesenho adiado espera; cancelado, a tela se atualiza');

    // salvar o contorno também libera; a faixa de "aguardando" não entra no meio do desenho
    await desenhar(f);
    for (const xy of [[30, 30], [60, 30], [60, 60]]) perto(await canto(f, xy, 'adiado'), xy, 'salvar');
    await f.evaluate(() => { Store.lastErr = 'falha fictícia'; Store.queue.push({ k: 'x', por: 'Ninguém' }); topo(); });
    assert.equal(await f.locator('#l3Fila').count(), 0, 'a faixa não empurra a planta durante o desenho');
    await f.evaluate(() => { Store.lastErr = ''; Store.queue.pop(); });
    await f.click('#cfDesFim'); await quieto(f);
    assert.equal(await f.evaluate(() => vacMapa.vertices(P('1').pol).length), 3);
    ok('salvar grava os cantos mirados; a faixa de fila não aparece durante o desenho');

    // o caminho real: a casca devolve o foco ao módulo com o desenho aberto e base nova na pasta
    await desenhar(f); await gravarOutra(pg, 'Mais uma');
    await pg.clock.setFixedTime(new Date('2026-12-07T08:05:00-03:00'));
    await pg.locator('main').getByText('Configuração', { exact: true }).first().click(); await f.locator('#cv').click({ position: { x: 5, y: 5 } });
    await f.waitForFunction(() => P('3').nome === 'Mais uma', null, { timeout: 5000 });
    await f.waitForTimeout(1500);
    assert.equal(await f.evaluate(() => !!App.desenho), true, 'o desenho continua');
    perto(await canto(f, [40, 40], 'nenhum'), [40, 40], 'depois da volta ao módulo');
    ok('voltar ao módulo com base nova não derruba nem desloca o desenho');
    await c.close();
    assert.deepEqual(erros, []);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
