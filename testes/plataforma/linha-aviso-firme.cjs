// FILA-AVISO-FIRME (juiz do #399, 23/12/2026): o aviso da fila da Linha 360° (#l3Fila) só é reescrito quando muda. Antes, cada tentativa de
// gravar redesenhava o topo e recriava o botão "Descartar as que esperam o ponto": o toque dado no meio de uma gravação caía num botão que
// já tinha saído da tela e não fazia nada. Pasta fictícia (OPFS), sessão real e relógio fixo; dados fictícios; sem internet.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const conectar = require('./conectar-pasta.cjs'), quadro = require('./quadro-pronto.cjs');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'), 'utf8');
const ok = m => console.log('ok ' + m);
const ARQUIVOS = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const INICIO = '<textarea data-vac-source="dados/cenario" spellcheck="false">', i0 = html.indexOf(INICIO) + INICIO.length, { bases } = JSON.parse(html.slice(i0, html.indexOf('</textarea>', i0)).replace(/&lt;/g, '<').replace(/&amp;/g, '&'));
const quem = { ADM: ['9001', 'Pessoa de demonstração'], TEC: ['9203', 'Técnico Fictício'] };
bases.cad.usuarios.push({ codigo: '9203', nome: 'Técnico Fictício', perfil: 'TEC', turno: 'T1', ativo: true, paginaInicial: '(do perfil)' });
const LINHA = 'Módulo Linha 360°';
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(q.url.split('?')[0] === '/' ? html : ''); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/`, browser = await chromium.launch(require('./chromium.cjs')()), erros = [], externos = [];
  const entrar = (pg, p) => pg.evaluate(([id, nome]) => { const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); }, quem[p]);
  async function linha(pg) { await pg.goto(base + '#/linha'); const f = await quadro(pg, LINHA); await f.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.dir && Store.baseFound, null, { timeout: 60000 }); return f; }
  async function abrir(p, largura) {
    const c = await browser.newContext({ viewport: { width: largura, height: largura > 500 ? 1000 : 844 }, timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' }), pg = await c.newPage(), dialogos = [];
    await c.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    await pg.clock.setFixedTime(new Date('2026-12-09T14:00:00-03:00')); pg.on('pageerror', e => erros.push(e.message)); pg.on('dialog', d => { dialogos.push(d.message()); d.accept(); });
    await pg.addInitScript(() => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }); }); await pg.goto(base);
    await pg.evaluate(async B => { const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await raiz.getDirectoryHandle('00. Bases', { create: true }); for (const [n, t] of B) { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } }, Object.entries(ARQUIVOS).filter(([k]) => bases[k]).map(([k, n]) => [n, JSON.stringify(bases[k])]));
    await pg.goto(base + '#/oee'); await conectar(pg, 'Somente-Ficticio'); await entrar(pg, p); return { c, pg, dialogos };
  }
  /* uma alteração de um ponto criado que não está na base (outra estação gravou por cima e quem criou não voltou): espera o ponto */
  const espera = async (f, id, nome) => { await f.evaluate(([id, nome]) => { Store.commit({ k: 'ponto', it: { id, nome } }, { silencio: true }); clearTimeout(Store.t); return Store.save(); }, [id, nome]);
    await f.waitForFunction(() => !Store.saving && Store.lastErr === PONTO_ESPERA, null, { timeout: 20000 }); };
  const botao = async (f, pg, largura) => { const b = f.locator('#l3Fila #l3DescEspera'); await b.waitFor({ state: 'visible', timeout: 10000 }); await b.scrollIntoViewIfNeeded();
    const caixa = await b.boundingBox(); assert.ok(caixa && caixa.width > 0 && caixa.x >= 0 && caixa.x + caixa.width <= largura + 1, `botão dentro da tela em ${largura} px: ${JSON.stringify(caixa)}`); return b; };
  const fila = f => f.evaluate(() => Store.queue.map(o => o.it && o.it.nome));
  try {
    const { c, pg } = await abrir('ADM', 1440); const f = await linha(pg);
    await espera(f, 'pt-fantasma-a', 'Do ADM');
    const b = await f.waitForSelector('#l3Fila #l3DescEspera', { state: 'visible', timeout: 10000 });
    // nova tentativa de gravar (a que acontece sozinha): termina de novo esperando o ponto e redesenha o topo
    await f.evaluate(() => { clearTimeout(Store.t); return Store.save(); }); await f.waitForFunction(() => !Store.saving && Store.lastErr === PONTO_ESPERA, null, { timeout: 20000 });
    assert.equal(await b.evaluate(x => x.isConnected), true, 'o botão foi recriado: o toque dado no meio da gravação cai num botão que saiu da tela');
    await b.click(); await f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 20000 });
    ok('o toque no botão dado durante uma nova tentativa de gravar descarta as que esperam o ponto');
    await c.close();
    /* LINHA-R01-VELHA: outra estação grava por cima e, no mesmo ponto, um nome mais novo. O desta estação não volta: a mesma faixa diz o que
       não entrou e quem gravou depois, continua depois do F5 e sai no botão; a fila fica vazia e a base não muda */
    for (const largura of [1440, 390]) {
      const { c, pg } = await abrir('ADM', largura); let f = await linha(pg);
      const grava = (id, nome) => f.evaluate(([id, nome]) => { Store.commit({ k: 'ponto', it: { id, nome } }, { silencio: true }); clearTimeout(Store.t); return Store.save(); }, [id, nome]);
      await grava('1', 'Um'); await f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
      await f.evaluate(async () => { window.velha = JSON.parse(JSON.stringify(await Store.ler())); });
      await grava('4', 'Nome desta estação'); await f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
      await f.evaluate(async () => { const b = window.velha; b.rev += 1; b.revId = 'r-outra'; b.pontos = b.pontos.filter(p => p.id !== '4').concat([{ ...(b.pontos.find(p => p.id === '4') || { id: '4' }), nome: 'Nome mais novo' }]);
        b.auditoria.push({ em: new Date(Date.now() + 60000).toISOString(), por: 'Bia Fictícia', k: 'ponto', id: 'op-bia', ref: '4' }); await Store.escrever(b); await Store.reload(); await Store.save(); render(); });
      await f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 });
      const naBase = () => f.evaluate(async () => { const b = await Store.ler(); return [b.pontos.find(p => p.id === '4').nome, JSON.stringify(b).includes('_viu')]; });
      assert.deepEqual(await naBase(), ['Nome mais novo', false], 'fica o mais novo');
      const linhaAviso = () => f.locator('#l3Fila [data-velha]');
      await linhaAviso().waitFor({ state: 'visible', timeout: 10000 });
      assert.match(await linhaAviso().textContent(), /Ponto 4, nome: “Nome desta estação” \(.*\) não foi gravado\. Vale “Nome mais novo”, de Bia Fictícia/);
      if (process.env.PRINT) await pg.screenshot({ path: process.env.PRINT + '-' + largura + '.png' });
      await pg.reload(); f = await linha(pg); await linhaAviso().waitFor({ state: 'visible', timeout: 10000 });
      const bt = f.locator('#l3Fila #l3VelhaOk'); await bt.scrollIntoViewIfNeeded(); const cx = await bt.boundingBox(); assert.ok(cx && cx.x >= 0 && cx.x + cx.width <= largura + 1, 'botão dentro da tela em ' + largura + ' px');
      await bt.click(); await f.waitForSelector('#l3Fila', { state: 'detached', timeout: 10000 }); assert.deepEqual(await naBase(), ['Nome mais novo', false]);
      await c.close(); ok('mais velha não volta por cima da mais nova; a faixa diz o que não entrou, fica no F5 e sai no botão (' + largura + ' px)');
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('linha-aviso-firme');
  } catch (e) { console.error('FALHA linha-aviso-firme:', e); process.exitCode = 1; }
  finally { await browser.close(); srv.close(); }
})();
