// Árvore de equipamentos · Entrega 2 (22/12/2026), revisão do #354 (B1): o ponto que outra estação desativou não recebe vínculo nem contorno.
// O equipamento fica onde estava e a tela diz. "Outra estação" grava o arquivo da pasta direto. Pasta fictícia (OPFS), sessão real, relógio fixo.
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
// EQ90 está no ponto 1; EQ91 sem local; EQ92 e EQ93 só sugeridos (pelo cadastro) nos pontos 16 e 15
for (const [codigo, pontoLinha360] of [['EQ90'], ['EQ91'], ['EQ92', '16'], ['EQ93', '15']]) bases.cad.equipamentos.push({ codigo, nome: 'Aparelho fictício ' + codigo, tipo: 'equipamento', ativo: true, ...(pontoLinha360 ? { pontoLinha360 } : {}) });
for (const [id, equipamentos] of [['1', ['EQ90']], ['15'], ['16'], ['17', []]]) {
  let p = bases.linha.pontos.find(q => q.id === id); if (!p) bases.linha.pontos.push(p = { id });
  delete p.equipamentos; delete p.pol; if (equipamentos) p.equipamentos = equipamentos;
}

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
    // guarda todo aviso mostrado, na casca ou no quadro, para conferir depois que ele some
    // lê de tempo em tempo (um aviso dura pelo menos 3,8 s): um observador ligado cedo demais ficaria no documento anterior do quadro
    await c.addInitScript(() => { const vistos = new WeakSet(); window.__avisos = []; setInterval(() => { for (const t of document.querySelectorAll('#toasts .toast')) if (!vistos.has(t)) { vistos.add(t); window.__avisos.push(t.textContent); } }, 200); });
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
  const arquivo = pg => pg.evaluate(async () => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
    return JSON.parse(await (await (await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json')).getFile()).text());
  });
  // a aba pela casca, como a pessoa faz (a casca reaplica a aba dela quando o quadro é trocado só por dentro)
  const config = async (pg, f) => { await pg.locator('main').getByText('Configuração', { exact: true }).first().click(); await f.waitForFunction(() => App.tab === 'config'); await f.waitForTimeout(1500); await quieto(f); };
  // os já guardados e os que estão na tela agora (o coletor pode ainda não ter passado)
  const avisos = async pg => (await Promise.all(pg.frames().map(fr => fr.evaluate(() => (window.__avisos || []).concat([...document.querySelectorAll('#toasts .toast')].map(t => t.textContent))).catch(() => [])))).flat();
  const desativar = (pg, id) => pg.evaluate(async id => {
    const raiz = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'), fh = await (await raiz.getDirectoryHandle('00. Bases')).getFileHandle('linha360-base.json');
    const b = JSON.parse(await (await fh.getFile()).text()); b.rev++; b.revId = 'r-outra-' + id; const p = b.pontos.find(p => p.id === id); if (p) p.ativo = false; else b.pontos.push({ id, ativo: false });
    const w = await fh.createWritable(); await w.write(JSON.stringify(b)); await w.close();
  }, id);
  const pontosDe = (b, cod) => b.pontos.filter(p => (p.equipamentos || []).includes(cod)).map(p => p.id);
  // espera o aviso aparecer (com prazo) e a gravação assentar; só então os avisos são lidos
  const conferir = async (pg, f, texto, { gravado = false } = {}) => {
    const prazo = Date.now() + 30000; let L = [];
    while (!(L = await avisos(pg)).some(t => t.includes(texto))) {
      assert.ok(Date.now() < prazo, 'falta o aviso "' + texto + '": ' + L.join(' | '));
      await f.waitForTimeout(100);
    }
    await quieto(f); L = await avisos(pg);
    assert.equal(L.some(t => /Gravado\.$/.test(t)), gravado, (gravado ? 'diz' : 'não diz') + ' "Gravado": ' + L.join(' | '));
    return L;
  };
  const limpar = async pg => { for (const fr of pg.frames()) await fr.evaluate(() => { window.__avisos = []; }).catch(() => { }); };
  try {
    // caso 1: sem a pasta, A leva o EQ90 do ponto 1 para o 17; B desativa o 17; a fila é reaplicada (com e sem F5)
    for (const f5 of [true, false]) {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await f.evaluate(() => { Store.perm = false; return vincularEq('EQ90', '17'); });
      assert.equal(await f.evaluate(() => Store.queue.length), 1, 'a alteração fica na fila');
      await desativar(pg, '17'); await limpar(pg);
      let q = f;
      if (f5) { await pg.reload(); q = await quadro(pg, 'Módulo Linha 360°'); await q.waitForFunction(() => window.vacPagina?.pronto() && Store.perm && Store.baseFound, null, { timeout: 60000 }); }
      else await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); });
      await conferir(pg, q, 'Ponto 17 desativado: EQ90 continua no Ponto 1.');
      const b = await arquivo(pg);
      assert.deepEqual(pontosDe(b, 'EQ90'), ['1'], 'o EQ90 continua no ponto 1');
      assert.equal(b.pontos.find(p => p.id === '17').ativo, false);
      assert.equal(await q.evaluate(() => pontoDoEq('EQ90')), '1');
      ok('fila reaplicada ' + (f5 ? 'depois do F5' : 'ao reconectar') + ': ponto desativado não recebe o equipamento, que fica onde estava, com aviso');
      await c.close();
    }

    // a mesma gravação tira o EQ90 do ponto 1 e o leva ao 17, que B desativou: ele ficou sem local por causa dela
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await f.evaluate(async () => { Store.perm = false; await desvincularEq('EQ90', '1'); await vincularEq('EQ90', '17'); });
      assert.equal(await f.evaluate(() => Store.queue.length), 2);
      await desativar(pg, '17'); await limpar(pg);
      await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); });
      await conferir(pg, f, 'Ponto 17 desativado: EQ90 ficou sem local.');
      assert.deepEqual(pontosDe(await arquivo(pg), 'EQ90'), []);
      assert.ok(!(await avisos(pg)).some(t => /continua sem local/.test(t)), 'não diz "continua"');
      ok('tirado e recusado na mesma gravação: "ficou sem local"');
      await c.close();
    }

    // caso 2: pasta normal. A abre a escolha no ponto 17, B desativa o 17, A escolhe o EQ91
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await f.evaluate(() => { const p = P('17'); escolherEq([p.x, p.y], null, p, 10, 10); });
      await desativar(pg, '17'); await limpar(pg);
      await f.locator('#eqEscolha [data-escod="EQ91"]').click();
      await conferir(pg, f, 'Ponto 17 desativado: EQ91 continua sem local.');
      assert.deepEqual(pontosDe(await arquivo(pg), 'EQ91'), [], 'o EQ91 continua sem local');
      assert.equal(await f.locator('#cv [data-pin="17"]').count(), 0, 'a tela é redesenhada sem o pino');
      // separar a partir de um menu aberto antes de o ponto sumir desta tela
      const antes = await f.evaluate(() => pontos().length); await limpar(pg);
      await f.evaluate(() => separarEq('EQ90', { id: '17', x: 50, y: 50 }, null));
      await conferir(pg, f, 'Ponto 17 desativado: EQ90 continua no Ponto 1.');
      assert.equal(await f.evaluate(() => pontos().length), antes, 'não cria ponto');
      assert.deepEqual(pontosDe(await arquivo(pg), 'EQ90'), ['1']);
      ok('escolha aberta e separar sobre ponto desativado não movem o equipamento e avisam');
      await c.close();
    }

    // contorno em desenho enquanto B desativa o ponto
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await f.evaluate(() => { iniciarContorno(P('17'), false, 'ponto'); App.desenho.pts = [[10, 10], [20, 10], [20, 20]]; render(); });
      await desativar(pg, '17'); await limpar(pg);
      await f.click('#cfDesFim');
      await conferir(pg, f, 'Ponto 17 desativado: o contorno não foi gravado.');
      const p = (await arquivo(pg)).pontos.find(p => p.id === '17');
      assert.deepEqual([p.ativo, p.pol], [false, undefined], 'o contorno não é gravado no ponto desativado');
      ok('contorno de ponto desativado não é gravado e a tela diz');
      await c.close();
    }

    // lote: "Gravar vínculos sugeridos" pula o ponto desativado e diz qual
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await desativar(pg, '16'); await limpar(pg);
      await f.click('#cfGravarSug');
      await conferir(pg, f, 'As demais alterações foram gravadas');
      await conferir(pg, f, 'Ponto 16 desativado: EQ92 continua sem local.');
      const b = await arquivo(pg);
      assert.deepEqual([pontosDe(b, 'EQ92'), pontosDe(b, 'EQ93')], [[], ['15']]);
      ok('gravar os sugeridos pula o ponto desativado, diz qual e grava os demais');
      await c.close();
    }
    // a mesma estação vincula ao 17 e desativa o 17 na sequência, no mesmo lote: o vínculo entrou, então não há aviso e diz "Gravado"
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f); await limpar(pg);
      await f.evaluate(() => { const r = vincularEq('EQ90', '17'); Store.commit({ k: 'ponto', it: { id: '17', ativo: false } }); return r; });
      const L = await conferir(pg, f, 'Gravado.', { gravado: true });
      const b = await arquivo(pg);
      assert.deepEqual([pontosDe(b, 'EQ90'), b.pontos.find(p => p.id === '17').ativo], [['17'], false]);
      assert.ok(!L.some(t => /desativado:/.test(t)), 'sem aviso de recusa: ' + L.join(' | '));
      ok('desativação posterior da própria estação não vira recusa do vínculo já aplicado');
      await c.close();
    }

    // duas escolhas na fila, a primeira para o ponto que B desativou: vale a segunda, sem dizer que "continua" onde nunca esteve
    {
      const { c, pg, f } = await abrir(quem.PROC);
      await config(pg, f);
      await f.evaluate(async () => { Store.perm = false; await vincularEq('EQ90', '17'); await vincularEq('EQ90', '15'); });
      await desativar(pg, '17'); await limpar(pg);
      await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); });
      await quieto(f);
      assert.deepEqual(pontosDe(await arquivo(pg), 'EQ90'), ['15']);
      assert.ok(!(await avisos(pg)).some(t => /desativado:/.test(t)), 'a escolha posterior substitui a recusada');
      ok('vínculo recusado e substituído por outro da mesma fila não gera aviso falso');
      await c.close();
    }
    assert.deepEqual(erros, []);
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
