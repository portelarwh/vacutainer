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
    /* LINHA-R01-VELHA, 2ª rodada: editor aberto com rascunho; outra estação grava o mesmo registro e a página relê a base antes de salvar. O que a
       pessoa não mexeu fica como a outra deixou; o campo que as duas mexeram entra com aviso. O "visto" é o que o editor mostrava ao abrir */
    {
      const { c, pg } = await abrir('ADM', 1440), f = await linha(pg);
      const quieta = async () => { await f.evaluate(() => { clearTimeout(Store.t); return Store.save(); }); await f.waitForFunction(() => !Store.saving && !Store.queue.length, null, { timeout: 20000 }); };
      const aba = t => f.evaluate(t => { App.tab = t; render(); }, t);
      let n = 0; const bia = async (k, lista, id, campos) => { await f.evaluate(async ([k, lista, id, campos, n]) => { const b = await Store.ler(), L = lista.split('.').reduce((o, x) => o[x] = o[x] || (x === 'cil' ? {} : []), b), x = L.find(y => y.id === id); if (x) Object.assign(x, campos); else L.push({ id, ...campos });
        b.rev += 1; b.revId = 'r-bia-' + n; b.auditoria.push({ em: new Date(Date.now() - 1000).toISOString(), por: 'Bia Fictícia', k, id: 'op-bia-' + n, ref: id }); await Store.escrever(b); await Store.reload(); telaRedesenhar(); }, [k, lista, id, campos, ++n]); };
      const reg = (lista, id) => f.evaluate(async ([lista, id]) => lista.split('.').reduce((o, x) => (o || {})[x], await Store.ler()).find(y => y.id === id), [lista, id]);
      const notas = () => f.evaluate(() => velhaLer(Store.origem).map(x => x.txt)), limpa = () => f.evaluate(() => velhaAnotar(Store.origem, [], new Set(velhaLer(Store.origem).map(x => x.op + x.g))));
      // posto: a nota é da pessoa, a área é da outra estação
      await f.evaluate(() => { Store.commit({ k: 'posto', it: { id: 'OP1-A', nota: 'de antes' } }); }); await quieta();
      await aba('pessoas'); await f.evaluate(() => { App.posto = 'OP1-A'; render(); }); await f.fill('#fPosto [name=nota]', 'da pessoa');
      await bia('posto', 'postos', 'OP1-A', { area: 'Área da Bia' }); assert.equal(await f.inputValue('#fPosto [name=nota]'), 'da pessoa', 'o rascunho fica');
      await f.click('#fPosto [type=submit]'); await quieta(); let x = await reg('postos', 'OP1-A'); assert.deepEqual([x.nota, x.area], ['da pessoa', 'Área da Bia']); assert.deepEqual(await notas(), []);
      // o mesmo campo: entra a mais nova, com aviso (antes, a releitura contava como vista e a da Bia sumia calada)
      await f.fill('#fPosto [name=nota]', 'da pessoa 2'); await bia('posto', 'postos', 'OP1-A', { nota: 'da Bia' }); await f.click('#fPosto [type=submit]'); await quieta();
      assert.equal((await reg('postos', 'OP1-A')).nota, 'da pessoa 2'); let N = await notas(); assert.equal(N.length, 1); assert.match(N[0], /Posto .*, observação: “da pessoa 2” .*entra no lugar de “da Bia”, de Bia Fictícia/); await limpa();
      // área de fábrica: a pessoa muda só os pontos; o nome que a Bia deu fica
      await aba('config'); await f.evaluate(() => { App.areaSel = 'preparo'; render(); }); await f.evaluate(() => { document.querySelector('#fArea [name=pt][value="5"]').click(); });
      await bia('area', 'areas', 'preparo', { nome: 'Preparo da Bia' }); await f.evaluate(() => document.querySelector('#fArea').requestSubmit()); await quieta(); x = await reg('areas', 'preparo');
      assert.deepEqual([x.nome, x.pts.includes('5'), x.pts.includes('4')], ['Preparo da Bia', false, true]); assert.deepEqual(await notas(), []);
      // checklist aberto para edição
      await f.evaluate(() => { Store.commit({ k: 'chk', it: { id: 'CK-T', titulo: 'Conferir gel', ponto: null, posto: null, frequencia: 'turno', ativo: true } }); }); await quieta();
      await aba('checklists'); await f.click('[data-chked="CK-T"]'); await f.fill('#fChk [name=titulo]', 'Conferir gel antes'); await bia('chk', 'checklists', 'CK-T', { frequencia: 'semana' });
      await f.click('#chkSalvar'); await quieta(); x = await reg('checklists', 'CK-T'); assert.deepEqual([x.titulo, x.frequencia], ['Conferir gel antes', 'semana']); assert.deepEqual(await notas(), []);
      // formulário A4: rascunho aberto só com o título; a outra conclui e confirma
      await f.evaluate(() => { Store.commit({ k: 'form', it: { ...fmNovo(), novo: undefined, id: 'FM-T', titulo: 'Inspeção', ponto: '1', exec: null } }); }); await quieta();
      await aba('form'); await f.evaluate(() => fmAbrir('FM-T')); await f.fill('#fmTitulo', 'Inspeção revista'); const em = new Date('2026-12-09T13:59:00-03:00').toISOString();
      await bia('form', 'formularios', 'FM-T', { status: 'confirmado', exec: { aval: {}, em, por: 'Bia Fictícia', porId: '9203' }, concluidoEm: em, concluidoPor: 'Bia Fictícia', concluidoPorId: '9203', confirmadoEm: em, confirmadoPor: 'Caio Fictício', confirmadoPorId: '9204' });
      assert.equal(await f.inputValue('#fmTitulo'), 'Inspeção revista'); await f.click('#fmSalvar'); await quieta(); x = await reg('formularios', 'FM-T');
      assert.deepEqual([x.titulo, x.status, x.concluidoPor, x.confirmadoPor, x.exec.por], ['Inspeção revista', 'confirmado', 'Bia Fictícia', 'Caio Fictício', 'Bia Fictícia']); assert.deepEqual(await notas(), []);
      await f.waitForFunction(() => App.fm.d.status === 'confirmado', null, { timeout: 10000 });
      // catálogo da limpeza (item da semente, sem linha na base): a pessoa muda só o critério; o tempo da Bia fica
      await aba('cil'); const it = await f.evaluate(() => { const i = cilItens(null, true)[0]; App.cil.sub = 'catalogo'; App.cil.catAberto = true; App.cil.form = { id: i.id }; render(); return { id: i.id, min: i.min }; }); if (await f.locator('#cilItemForm').count()) {
        await f.fill('#cilNfCrit', 'Critério da pessoa'); await bia('cil', 'cil.itens', it.id, { min: it.min + 7 }); await f.click('#cilItemSalvar'); await quieta(); x = await reg('cil.itens', it.id);
        assert.deepEqual([x.crit, x.min], ['Critério da pessoa', it.min + 7]); assert.deepEqual(await notas(), []); } else assert.fail('o editor do item do catálogo não abriu');
      // 3ª rodada · "salvo" na tela é o que fica na base. Formulário com título em rascunho, uma estação só: avaliar, salvar, desmarcar, salvar; pendência apagada
      await f.evaluate(() => { Store.commit({ k: 'form', it: { ...fmNovo(), novo: undefined, id: 'FM-U', titulo: 'Uma estação', ponto: '1', exec: null, tarefas: [{ id: 'tu', txt: 'Conferir' }] } }); }); await quieta(); await aba('form'); await f.evaluate(() => fmAbrir('FM-U'));
      await f.fill('#fmTitulo', 'Título em rascunho'); const k = await f.getAttribute('[data-av]', 'data-av'), av = async () => ((await reg('formularios', 'FM-U')).exec || {}), clica = v => f.click(`[data-av="${k}"][data-v="${v}"]`), salvaAv = async () => { await f.click('#fxSalvar'); await quieta(); };
      await clica('ok'); await salvaAv(); assert.equal((await av()).aval[k], 'ok'); await clica('ok'); await salvaAv(); assert.equal(((await av()).aval || {})[k] || '', '', 'desmarcada e salva');
      for (const v of ['nc', 'ok', 'nc']) { await clica(v); await salvaAv(); assert.equal((await av()).aval[k], v); assert.equal(await f.getAttribute(`[data-av="${k}"][data-v="${v}"]`, 'aria-checked'), 'true'); }
      await f.fill('#fxPend', 'falta peça'); await salvaAv(); assert.equal((await av()).pend, 'falta peça'); await f.fill('#fxPend', ''); await salvaAv(); assert.equal((await av()).pend || '', '', 'pendência apagada');
      assert.equal(await f.inputValue('#fmTitulo'), 'Título em rascunho'); await f.click('#fmSalvar'); await quieta(); assert.equal((await reg('formularios', 'FM-U')).titulo, 'Título em rascunho'); assert.deepEqual(await notas(), []);
      // posto: rascunho na área; a Bia muda a nota x para y; a pessoa lê o y e digita x
      await f.evaluate(() => { Store.commit({ k: 'posto', it: { id: 'OP1-A', nota: 'x', area: 'Área 1' } }); }); await quieta(); await aba('pessoas'); await f.evaluate(() => { App.posto = 'OP1-A'; render(); });
      await f.fill('#fPosto [name=area]', 'Área 2'); await bia('posto', 'postos', 'OP1-A', { nota: 'y' }); assert.equal(await f.inputValue('#fPosto [name=nota]'), 'y'); await f.fill('#fPosto [name=nota]', 'x');
      await f.click('#fPosto [type=submit]'); await quieta(); x = await reg('postos', 'OP1-A'); assert.deepEqual([x.nota, x.area], ['x', 'Área 2']); assert.deepEqual(await notas(), []);
      // nome da área: o mesmo caminho
      await f.evaluate(() => { Store.commit({ k: 'area', it: { id: 'montagem', nome: 'Montagem x' } }); }); await quieta(); await aba('config'); await f.evaluate(() => { App.areaSel = 'montagem'; render(); });
      await f.evaluate(() => { document.querySelector('#fArea [name=pt][value="6"]').click(); }); await bia('area', 'areas', 'montagem', { nome: 'Montagem y' }); assert.equal(await f.inputValue('#fArea [name=nome]'), 'Montagem y'); await f.fill('#fArea [name=nome]', 'Montagem x');
      await f.evaluate(() => document.querySelector('#fArea').requestSubmit()); await quieta(); x = await reg('areas', 'montagem'); assert.deepEqual([x.nome, x.pts.includes('6')], ['Montagem x', false]); assert.deepEqual(await notas(), []);
      // tempo do item (5, 12, 5) no editor e na tabela do catálogo
      const i2 = await f.evaluate(() => { const i = cilItens(null, true)[1]; App.tab = 'cil'; App.cil.sub = 'catalogo'; App.cil.catAberto = true; App.cil.form = { id: i.id }; render(); return { id: i.id, min: i.min }; });
      await f.fill('#cilNfCrit', 'Critério 2'); await bia('cil', 'cil.itens', i2.id, { min: i2.min + 7 }); assert.equal(await f.inputValue('#cilNfMin'), String(i2.min + 7)); await f.fill('#cilNfMin', String(i2.min)); await f.click('#cilItemSalvar'); await quieta();
      x = await reg('cil.itens', i2.id); assert.deepEqual([x.min, x.crit], [i2.min, 'Critério 2']); assert.deepEqual(await notas(), []);
      const lin = id => `tr[data-cilit="${id}"]`, i3 = await f.evaluate(() => { const i = cilItens(null, true)[2]; return { id: i.id, min: i.min }; }); await f.evaluate(() => { App.cil.form = null; App.cil.catAberto = true; render(); document.querySelectorAll('#main details').forEach(d => { d.open = true; }); });
      const poe = (id, c, v) => f.evaluate(([q, v]) => { const x = document.querySelector(q); x.value = v; x.dispatchEvent(new Event('input', { bubbles: true })); x.dispatchEvent(new Event('change', { bubbles: true })); }, [`${lin(id)} [data-c=${c}]`, v]), ve = (id, c) => f.evaluate(q => document.querySelector(q).value, `${lin(id)} [data-c=${c}]`);
      await poe(i3.id, 'crit', 'Critério 3'); await bia('cil', 'cil.itens', i3.id, { min: i3.min + 7 }); assert.equal(await ve(i3.id, 'min'), String(i3.min + 7)); await poe(i3.id, 'min', String(i3.min)); await f.evaluate(() => cilSalvarCatalogo()); await quieta();
      x = await reg('cil.itens', i3.id); assert.deepEqual([x.min ?? i3.min, x.crit], [i3.min, 'Critério 3']); assert.deepEqual(await notas(), []);
      // e o tempo mexido na tabela antes de a Bia gravar o mesmo tempo: entra com aviso
      await poe(i3.id, 'min', '40'); await bia('cil', 'cil.itens', i3.id, { min: 50 }); assert.equal(await ve(i3.id, 'min'), '40'); await f.evaluate(() => cilSalvarCatalogo()); await quieta(); assert.equal((await reg('cil.itens', i3.id)).min, 40);
      N = await notas(); assert.equal(N.length, 1); assert.match(N[0], /tempo previsto \(min\): “40” .*entra no lugar de “50”, de Bia Fictícia/); await limpa();
      // a área do rascunho foi desativada por outra estação: o digitado não passa para outra área
      const avisos = await f.evaluate(() => { window.avs = []; const t = toast; toast = (m, e) => { window.avs.push(m); return t(m, e); }; return areas().map(a => a.nome); });
      await aba('config'); await f.evaluate(() => { App.areaSel = 'embalagem'; render(); }); await f.fill('#fArea [name=nome]', 'Embalagem nova'); await bia('area', 'areas', 'embalagem', { ativo: false });
      assert.notEqual(await f.inputValue('#fArea [name=nome]'), 'Embalagem nova'); assert.ok((await f.evaluate(() => window.avs)).some(m => /área “Embalagem final” foi desativada por outra estação.*não foi gravado/.test(m)), 'avisa');
      await f.evaluate(() => document.querySelector('#fArea').requestSubmit()); await quieta(); assert.deepEqual(await f.evaluate(() => areas().map(a => a.nome)), avisos.filter(n => n !== 'Embalagem final'), 'nenhuma área mudou de nome');
      // checklist desativado por outra estação: salvar avisa que segue desativado
      await aba('checklists'); await f.click('[data-chked="CK-T"]'); await f.fill('#fChk [name=titulo]', 'Conferir gel 3'); await bia('chk', 'checklists', 'CK-T', { ativo: false }); await f.click('#chkSalvar'); await quieta();
      x = await reg('checklists', 'CK-T'); assert.deepEqual([x.titulo, x.ativo], ['Conferir gel 3', false]); assert.ok((await f.evaluate(() => window.avs)).some(m => /segue desativado/.test(m)));
      await c.close(); ok('editor com rascunho: posto, área, checklist, formulário A4 e item da limpeza comparam com o que mostravam ao abrir');
    }
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    ok('linha-aviso-firme');
  } catch (e) { console.error('FALHA linha-aviso-firme:', e); process.exitCode = 1; }
  finally { await browser.close(); srv.close(); }
})();
