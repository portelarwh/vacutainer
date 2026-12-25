// Classe da fila (#386) · "Descartar as que esperam o ponto" dentro da casca. Pasta fictícia (OPFS), sessão real e relógio fixo; dados fictícios;
// sem internet. A casca esconde o cabeçalho da Linha 360° (#stBase), então o botão também fica no aviso da fila (#l3Fila), em 1440 e 390 px.
// O descarte confere a sessão (contrato 8, pelo ID): cada um descarta as suas; as de outra pessoa pedem "configurar"; a confirmação mostra o
// autor de cada uma (nome atual).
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
  const entrar = (pg, p) => pg.evaluate(([id, nome]) => { /* o quadro continua (_vacDono): a casca o refaz quando entra outra pessoa (teste troca-pessoa) */ for (const q of document.querySelectorAll('iframe')) q._vacDono = id; const k = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(k + 'vac.userId', id); localStorage.setItem(k + 'vac.user', nome); localStorage.setItem(k + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); }, quem[p]);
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
  const botao = async (f, pg, largura) => { const b = f.locator('#l3Fila #l3DescEspera'); await b.waitFor({ state: 'visible', timeout: 10000 }); /* a página pode redesenhar o aviso no meio da rolagem: procura o botão de novo */
    let caixa = null; for (let i = 0; !caixa; i++) try { await b.scrollIntoViewIfNeeded({ timeout: 5000 }); caixa = await b.boundingBox(); if (!caixa && i > 9) break; } catch (e) { if (i > 9 || !/not attached/.test(e.message)) throw e; }
    assert.ok(caixa && caixa.width > 0 && caixa.x >= 0 && caixa.x + caixa.width <= largura + 1, `botão dentro da tela em ${largura} px: ${JSON.stringify(caixa)}`); return b; };
  const fila = f => f.evaluate(() => Store.queue.map(o => o.it && o.it.nome));
  try {
    { // 1440 px: ADM e Técnico no mesmo navegador
      const { c, pg, dialogos } = await abrir('ADM', 1440); let f = await linha(pg);
      assert.equal(await f.evaluate(() => fmPode('configurar')), true, 'ADM configura');
      await espera(f, 'pt-fantasma-a', 'Do ADM');
      assert.equal(await f.evaluate(() => getComputedStyle(document.querySelector('#stBase') || document.body).display === 'none' || !document.querySelector('#stBase')?.offsetParent), true, 'a casca esconde o cabeçalho da Linha 360°');
      await botao(f, pg, 1440); ok('1440 px: o botão aparece no aviso da fila (o cabeçalho fica oculto na casca)');
      await entrar(pg, 'TEC'); f = await linha(pg);
      assert.equal(await f.evaluate(() => fmPode('configurar')), false, 'Técnico não configura');
      await espera(f, 'pt-fantasma-t', 'Do Técnico'); assert.deepEqual((await fila(f)).sort(), ['Do ADM', 'Do Técnico']);
      { // sessão vencida: o ID continua no navegador, mas ninguém está na sessão, então nada é descartado
        const guardada = await f.evaluate(() => { const v = localStorage.getItem('vac.sessao'); localStorage.setItem('vac.sessao', JSON.stringify({ ...JSON.parse(v), ate: Date.now() - 1000 })); return v; });
        assert.equal(await f.evaluate(() => { const D = [...esperaPonto(Store.data, Store.queue)].filter(opMinha).length; const c = window.confirm; let pediu = 0; window.confirm = () => { pediu++; return true; }; Store.descartarAsQueEsperam(); window.confirm = c; return D + pediu; }), 0, 'sessão vencida ainda conta como dono');
        assert.equal((await fila(f)).length, 2, 'descartou com a sessão vencida'); await f.evaluate(v => localStorage.setItem('vac.sessao', v), guardada); ok('sessão vencida: não descarta nada, nem as próprias');
      }
      await (await botao(f, pg, 1440)).click(); await f.waitForFunction(() => Store.queue.length === 1 && !Store.saving, null, { timeout: 20000 });
      assert.deepEqual(await fila(f), ['Do ADM'], 'o Técnico descarta só a dele');
      const d = dialogos.pop() || '';
      assert.match(d, /Técnico Fictício/, 'a confirmação diz de quem é a dele: ' + d); assert.match(d, /Pessoa de demonstração/, 'e de quem são as que ficam: ' + d); assert.match(d, /configurar/, d);
      ok('Técnico: descarta só a dele; a do ADM fica e a confirmação diz de quem são');
      await entrar(pg, 'ADM'); f = await linha(pg); await f.waitForFunction(() => !Store.saving && Store.lastErr === PONTO_ESPERA, null, { timeout: 20000 });
      await (await botao(f, pg, 1440)).click(); await f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 20000 });
      assert.match(dialogos.pop() || '', /Pessoa de demonstração/); await f.waitForSelector('#l3Fila', { state: 'detached', timeout: 10000 });
      ok('com configurar descarta todas; o aviso da fila some');
      await c.close();
    }
    { // 390 px
      const { c, pg } = await abrir('ADM', 390); const f = await linha(pg); await espera(f, 'pt-fantasma-c', 'No celular');
      await (await botao(f, pg, 390)).click(); await f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 20000 });
      ok('390 px: o botão aparece no aviso da fila e funciona'); await c.close();
    }
    assert.deepEqual(erros, []); assert.deepEqual(externos, []);
    console.log('linha-descartar-espera: ok');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA linha-descartar-espera:', e); process.exitCode = 1; });
