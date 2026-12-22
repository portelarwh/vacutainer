// Limpeza e organização · Executar o checklist montado: execução parcial (nivel 0), com a lista congelada, que nunca cumpre nível nem gatilho.
// Dados fictícios, cliques reais. Demonstração (tela, regras, papel, arquivos, toque) e pasta fictícia em OPFS (gravação, duas estações, pasta fora, exports).
//  1. abre da montagem e dos Salvos, na ordem montada; cartões com OK/NOK/NA de 56 px; aviso (sem impedir) de SEG-02 antes do bloqueio;
//  2. mesmas regras da execução do nível: todos avaliados, NOK com observação, executor e verificador pelo ID e diferentes, desafio, reabertura, auditoria;
//  3. mudar ou desativar o checklist ou o catálogo não altera a execução aberta nem a concluída;
//  4. prova do parcial: com um montado só da METRO concluído, o N1 continua sem execução e vencido; a mesma execução com nivel 1 cumpriria (controle);
//  5. selo Parcial na lista, na tela, na folha, no JSON e no CSV; o JSON volta sem perda e o arquivo antigo continua abrindo.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html')), pasta = require('./pasta-ficticia.cjs');
const txt = (f, s) => f.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim()), cards = f => f.$$eval('#cilItens [data-cili]', L => L.map(x => x.dataset.cili)), lista = f => f.$$eval('#cilMt [data-mtl]', L => L.map(x => x.dataset.mtl));
const abrir = async (f, page) => { await f.waitForSelector('#ficha,.cil-subs'); await f.evaluate(() => { window.print = () => {}; }); for (let i = 0; i < 8 && !(await f.isVisible('.cil-subs')); i++) { await page.evaluate(k => { location.hash = k ? '#/linha?tab=mapa' : '#/linha?tab=cil'; }, i % 2); await page.waitForTimeout(500); } await f.click('[data-cilsub="montar"]'); await f.waitForSelector('#cilMt'); };
const metro = async f => { await f.click('[data-mtc="metro|1"]'); await f.click('[data-mtc="metro|2"]'); };
const av = (f, id, v) => f.click(`[data-cilav="${id}"][data-v="${v}"]`), todos = async (f, v = 'ok') => { for (const id of await cards(f)) if (await f.locator(`[data-cilav="${id}"][aria-checked="true"]`).count() === 0) await av(f, id, v); };
// o leitor não guarda campo vazio de item (como já fazia): observação em branco e ausente são a mesma coisa
const cheios = e => ({ ...e, itens: Object.fromEntries(Object.entries(e.itens).map(([id, x]) => [id, Object.fromEntries(Object.entries(x).filter(y => y[1] !== ''))])) });
const papel = f => f.evaluate(() => { const pr = document.querySelector('#fmPrint'); pr.style.display = 'block'; const r = [...pr.querySelectorAll('.fm-pg')].map(p => ({ t: p.textContent.replace(/\s+/g, ' '), ids: [...p.querySelectorAll('.cil-fl .cil-cod')].map(x => x.textContent), dados: !!p.querySelector('.fm-dados'), cort: [...p.querySelectorAll('.fm-reg,.fm-c,.fm-c b,.cil-dg')].filter(x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1).map(x => x.textContent) })); pr.style.display = ''; return r; });
const baixa = async (page, f, s) => { const [d] = await Promise.all([page.waitForEvent('download'), f.click(s)]); return fs.readFileSync(await d.path(), 'utf8'); };
const pessoas = f => f.evaluate(() => vacPessoa.lista().filter(u => u.ativo !== false).slice(0, 2).map(u => String(u.codigo)));
const cabecalho = async (f, [a, b]) => { await f.fill('#cilExec', a); await f.press('#cilExec', 'Tab'); await f.fill('#cilVer', b); await f.press('#cilVer', 'Tab'); const ini = await f.inputValue('#cilIni'), fim = new Date(Date.parse(ini + 'Z') + 50 * 60000).toISOString().slice(0, 16); await f.fill('#cilFim', fim); await f.press('#cilFim', 'Tab'); };

async function demonstracao() {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const ctx = await browser.newContext({ viewport: { width: 768, height: 1024 }, acceptDownloads: true }), page = await ctx.newPage(), erros = []; page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-07T10:30:00')); await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha'); const f = await require('./quadro-pronto.cjs')(page, 'Módulo Linha 360°'); await abrir(f, page);
    await metro(f); await f.click('[data-mtlado="lista"]'); await f.click('[data-mtdn="MET-02"]'); const ordem = await lista(f), n0 = await f.evaluate(() => cilExecs().length);

    // 1) executar na hora, sem salvar o checklist
    await f.click('#cilMtExec'); await f.waitForSelector('#cilItens'); assert.deepEqual(await cards(f), ordem, 'na ordem montada'); assert.match(await txt(f, '#main'), /Parcial: não cumpre o Nível 1 nem o Nível 2 da linha/); assert.match(await txt(f, '#main h2'), /METRO · N1\+N2/);
    assert.equal(await f.evaluate(() => cilExecs().length), n0, 'nada gravado antes de Salvar'); assert.equal(await f.locator('#cilGrupoE').count(), 0, 'a ordem é a montada: sem Agrupar por');
    for (const w of [1440, 1024, 768, 390]) { await page.setViewportSize({ width: w, height: 1000 }); await page.waitForTimeout(120); const m = await f.evaluate(() => ({ l: [document.documentElement.scrollWidth, document.documentElement.clientWidth], p: [...document.querySelectorAll('#cilItens [data-cilav]')].map(x => x.getBoundingClientRect()).filter(r => r.height < 56 || r.width < 56).length })); assert.ok(m.l[0] <= m.l[1], w + ': ' + m.l); assert.equal(m.p, 0, w + ': OK, NOK e NA com pelo menos 56 px'); }
    await page.setViewportSize({ width: 768, height: 1024 });
    // SEG-02 antes do bloqueio: avisa, não impede
    assert.equal(await f.locator('#cilBloq').count(), 0); await av(f, 'MET-03', 'ok'); assert.match(await txt(f, '#cilBloq'), /SEG-02.*MET-03/); assert.equal(await f.getAttribute('[data-cilav="MET-03"][data-v="ok"]', 'aria-checked'), 'true'); await av(f, 'SEG-02', 'ok'); assert.equal(await f.locator('#cilBloq').count(), 0, 'com o SEG-02 OK, o aviso sai');
    assert.match(await txt(f, '#cilProg'), /2 de 16/);
    await av(f, 'LUR-01', 'nok');

    // 2) regras
    const conc = async re => { await f.click('#cilConcluir'); assert.equal(await f.locator('#cilConcluir').count(), 1, 'não concluiu'); const er = await f.evaluate(() => { cilLer(); return cilValidar(App.cil.e); }); assert.match(er, re); };
    await conc(/Avalie todos os itens/); await todos(f); await conc(/LUR-01/); await f.fill('[data-cilobs="LUR-01"]', 'Graxa vencida'); await f.fill('[data-cilos="LUR-01"]', 'OS-77'); assert.match(decodeURIComponent(decodeURIComponent(await f.getAttribute('[data-cilnovaos="LUR-01"]', 'href'))), /checklist montado/i); await conc(/hora de início|executor|Verificador/i);
    const P = await pessoas(f); await cabecalho(f, [P[0], P[0]]); await conc(/outra pessoa/); await cabecalho(f, P); await f.click('#cilSalvar');
    const id = await f.evaluate(() => App.cil.e.id), reg = () => f.evaluate(id => cilExecs().find(e => e.id === id), id); let e = await reg();
    assert.equal(e.nivel, 0); assert.equal(e.parcial, true); assert.equal(e.montadoId, ''); assert.equal(e.nome, 'METRO · N1+N2'); assert.deepEqual(e.lista.map(i => i.id), ordem); assert.ok(!/soIds|pessoaK|pessoaN/.test(JSON.stringify(e))); assert.equal(e.executorId, P[0]); assert.equal(e.itens['LUR-01'].os, 'OS-77');
    // JSON e CSV; ida e volta
    const js = JSON.parse(await baixa(page, f, '#cilJson')); assert.equal(js.execucao.parcial, true); const volta = await f.evaluate(t => cilLerJson(t), JSON.stringify(js)); assert.ok(!volta.erro, volta.erro); for (const k of ['nivel', 'parcial', 'montadoId', 'nome', 'lista', 'niveis', 'cheio', 'linhaToda', 'itens', 'executorId', 'verificadorId']) assert.deepEqual(volta.e[k], cheios(js.execucao)[k], 'JSON: ' + k);
    assert.match(await f.evaluate(t => { const o = JSON.parse(t); delete o.execucao.lista; return cilLerJson(JSON.stringify(o)).erro; }, JSON.stringify(js)), /lista/i, 'parcial sem a lista é recusado');
    const csv = await baixa(page, f, '#cilCsv'); assert.deepEqual(csv.split(/\r?\n/).map(l => (l.match(/;"?(?:Item|Desafio)"?;"?([A-Z]+-[A-Z]?\d+)/) || [])[1]).filter(Boolean), ordem); assert.match(csv, /;Parcial;/); assert.match(csv, /METRO · N1\+N2/);
    // papel junto e por pessoa
    if (await f.inputValue('#cilImpModoE') !== 'junto') await f.selectOption('#cilImpModoE', 'junto'); await f.click('#cilImpE'); let F = await papel(f); assert.deepEqual(F.flatMap(p => p.ids), ordem); for (const p of F) { assert.match(p.t, /Parcial: não cumpre o Nível 1 nem o Nível 2/); assert.deepEqual(p.cort, []); } assert.ok(F[0].t.includes(id) && F.some(p => p.t.includes('Graxa vencida')));
    await f.selectOption('#cilImpModoE', 'pessoas'); await f.click('#cilImpE'); F = await papel(f); assert.equal(F.filter(p => p.dados).length, 3); assert.deepEqual(F.flatMap(p => p.ids).sort(), ordem.slice().sort()); assert.match(F[0].t, /Papel ?1 de 3/); for (const p of F) { assert.match(p.t, /Parcial: não cumpre/); assert.deepEqual(p.cort, []); } await f.selectOption('#cilImpModoE', 'junto');

    // 3) catálogo muda no meio: a execução não
    const cong = await f.evaluate(() => { cilEditarItem('MET-04', { ativo: false }); cilEditarItem('MET-05', { min: 55, crit: 'Outro critério' }); render(); return JSON.stringify(cilItensExec(App.cil.e)); }); assert.deepEqual(await cards(f), ordem); assert.equal(cong, JSON.stringify(e.lista)); assert.doesNotMatch(await txt(f, '#cilItens'), /Outro critério/);
    await f.click('#cilConcluir'); await f.waitForSelector('#cilMt'); e = await reg(); assert.equal(e.status, 'concluida'); assert.ok(e.concluidaPorId !== undefined && e.concluidaEm); assert.deepEqual(e.catalogo.map(i => i.id), ordem); assert.equal(e.previstoMin, 135); assert.equal(e.tempoEquipeMin, 45);
    await f.evaluate(() => { cilEditarItem('MET-04', { ativo: true }); cilEditarItem('MET-05', { min: 10 }); });

    // 4) não conta como nível; conta por atividade
    const prova = await f.evaluate(id => { const x = calcExports(Store.data), D = clone(Store.data), c = D.cil.execucoes.find(e => e.id === id); c.nivel = 1; const y = calcExports(D), sem = clone(Store.data); sem.cil.execucoes = sem.cil.execucoes.filter(e => e.id !== id); const z = calcExports(sem); const niv = q => q.cil.niveis.map(n => [n.ultima && n.ultima.id, n.vencido, n.tempoRealMin, n.pctOk]); const v = q => q.pendencias.filter(p => p.tipo === 'cilVencido').map(p => p.nivel);
      return { com: niv(x), sem: niv(z), se1: niv(y), v: v(x), v0: v(z), v1: v(y), cont: [x.cil.concluidas - z.cil.concluidas, x.cil.emAndamento - z.cil.emAndamento, x.cil.tempoRealMin - z.cil.tempoRealMin], ver: [x.exportsVersion, z.exportsVersion], novas: Object.keys(x.cil).filter(k => !(k in z.cil)), hist: [cilHistAtiv(Store.data)['MET-02'], cilHistAtiv(Store.data)['LUR-01']].map(s => s ? [...s] : []), feito: !!cilOkExecNoDia('MET-02', c.dia), kpi: [1, 2, 3].map(n => cilKpi(n).includes(id)), dia: c.dia }; }, id);
    assert.deepEqual(prova.com, prova.sem, 'níveis idênticos com e sem o montado'); assert.deepEqual(prova.v, prova.v0); assert.ok(prova.v.includes(1), 'N1 continua vencido'); assert.equal(prova.se1[0][0], id, 'controle: com nivel 1 cumpriria o N1'); assert.ok(!prova.v1.includes(1), 'controle: e apagaria o gatilho');
    assert.deepEqual(prova.cont, [0, 0, 0], 'contagens do nível não mudam'); assert.deepEqual(prova.ver, [1, 1]); assert.deepEqual(prova.novas, [], 'nenhum campo novo no export'); assert.deepEqual(prova.kpi, [false, false, false]);
    assert.ok(prova.hist[0].includes(prova.dia) && prova.feito, 'o OK da atividade conta no histórico dela'); assert.ok(!prova.hist[1].includes(prova.dia), 'NOK não conta');
    await f.click('[data-cilsub="plano"]'); await f.waitForSelector('#cilPlForm'); assert.ok(await f.evaluate(() => { const p = App.cil.plano || cilPlanoPadrao(); return !cilPlanejar({ ...p, data: '2026-12-07' }).esc.some(c => c.i.id === 'MET-02'); }), 'Plano do dia não pede de novo a MET-02');
    // lista, histórico e reabertura
    await f.click('[data-cilsub="exec"]'); assert.match(await txt(f, `tr[data-cil="${id}"]`), /Parcial/); assert.doesNotMatch(await txt(f, `tr[data-cil="${id}"]`), /N0/); const hc = await baixa(page, f, '#cilHistCsv'); assert.match(hc, new RegExp(id + ';Parcial;')); const niv = await f.evaluate(() => App.cil.nivel);
    await f.click(`tr[data-cil="${id}"] button`); await f.waitForSelector('#cilItens'); assert.deepEqual(await cards(f), ordem); assert.ok(await f.locator('[data-cilav]').first().isDisabled()); assert.equal(await f.evaluate(() => App.cil.nivel), niv, 'abrir o parcial não muda o nível escolhido');
    await f.click('#cilReabrir'); assert.equal((await reg()).status, 'aberta'); assert.deepEqual(await cards(f), ordem); assert.equal(await f.inputValue('[data-cilobs="LUR-01"]'), 'Graxa vencida'); await av(f, 'LUR-01', 'ok'); await f.click('#cilConcluir'); assert.equal((await reg()).itens['LUR-01'].v, 'ok');

    // geral fora da base num checklist de equipamento: só vale para a linha com "linha toda"
    await f.click('[data-cilsub="montar"]'); await f.waitForSelector('#cilMt'); await f.click('[data-mtv="montar"]'); await f.click('[data-mtlado="mapa"]'); await f.fill('#cilMtQ', 'LIM-06'); await f.check('[data-mtit="LIM-06"]'); await f.fill('#cilMtQ', ''); await f.click('[data-mtlado="lista"]'); await f.click('#cilMtExec'); await f.waitForSelector('#cilLToda');
    await av(f, 'LIM-06', 'ok'); await av(f, 'SEG-01', 'ok'); const vale = () => f.evaluate(() => { cilLer(); const D = clone(Store.data); D.cil.execucoes = [clone(App.cil.e)]; D.cil.feitos = []; const H = cilHistAtiv(D); return ['LIM-06', 'SEG-01'].map(i => !!H[i]).concat(!!cilOkExecNoDia('LIM-06', App.cil.e.dia, D)); }); assert.deepEqual(await vale(), [false, true, false]); await f.check('#cilLToda'); assert.deepEqual(await vale(), [true, true, true]); assert.ok(await f.isChecked('#cilLToda')); await f.click('#cilVolta');
    // só consulta: não executa
    await f.waitForSelector('#cilMt'); assert.equal(await f.evaluate(() => { const o = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'lancar' && o(fn); const r = cilMtExecutar(['MET-02'], 'X', ''); window.vacPodeAqui = o; return r === false && !App.cil.e; }), true);
    // execução do nível continua como antes; arquivo antigo abre
    const nivel = await f.evaluate(() => { const e = cilNova(1), t = JSON.stringify({ schema: CIL_SCHEMA, versao: 1, execucao: { ...e, itens: { 'MET-02': { v: 'ok' } } } }), r = cilLerJson(t); return { k: Object.keys(e).filter(k => /mont|lista|parcial|cheio|linhaToda/.test(k)), k2: Object.keys(r.e).filter(k => /mont|lista|parcial|cheio|linhaToda/.test(k)), erro: r.erro, n: r.e.nivel }; }); assert.deepEqual(nivel, { k: [], k2: [], erro: undefined, n: 1 });
    assert.deepEqual(erros, [], erros.join(' | ')); console.log('ok executar: ordem, regras, congelado, arquivos, papel e prova do parcial');
  } finally { if (browser) await browser.close(); srv.close(); }
}

async function comPasta() {
  await pasta('linha', 'Módulo Linha 360°', async (f, p, erros) => {
    const arq = () => p.evaluate(async () => JSON.parse(await (await (await window.fixtureDir.getFileHandle('linha360-base.json')).getFile()).text())), escrever = o => p.evaluate(async o => { const w = await (await window.fixtureDir.getFileHandle('linha360-base.json')).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, o);
    const gravado = async fn => { for (let i = 0; i < 60; i++) { const b = await arq(); if (fn(b)) return b; await p.waitForTimeout(250); } throw Error('não gravou: ' + fn); };
    await abrir(f, p); const b0 = await arq(), n0 = (b0.exports.cil || { niveis: [] }).niveis; await metro(f); const ordem = await lista(f); await f.click('#cilMtSalvar'); let b = await gravado(b => b.cil && b.cil.montados), mid = b.cil.montados[0].id;
    await f.click('[data-mtv="salvos"]'); await f.click(`[data-mts="${mid}"] [data-mtsa="executar"]`); await f.waitForSelector('#cilItens'); await av(f, 'SEG-02', 'ok'); await av(f, 'MET-02', 'ok'); await f.click('#cilSalvar'); const id = await f.evaluate(() => App.cil.e.id);
    b = await gravado(b => (b.cil.execucoes || []).some(e => e.id === id)); let e = b.cil.execucoes.find(e => e.id === id); assert.equal(e.montadoId, mid); assert.equal(e.nivel, 0); assert.equal(b.schemaVersion, b0.schemaVersion); assert.equal(b.exports.exportsVersion, b0.exports.exportsVersion);
    // outra estação: avalia itens da mesma execução, muda e desativa o checklist
    e.itens['MET-03'] = { v: 'nok', obs: 'Visto na outra estação' }; const m = b.cil.montados[0]; m.itens = m.itens.slice(0, 10); m.ativo = false; m.nome = 'Outro nome'; m.atualizadoEm = '2026-11-15T12:40:00.000Z'; b.rev++; b.revId = 'r-outra'; await escrever(b);
    await av(f, 'MET-04', 'ok'); await f.click('#cilSalvar'); b = await gravado(b => ((b.cil.execucoes.find(e => e.id === id) || {}).itens['MET-04'] || {}).v === 'ok'); e = b.cil.execucoes.find(e => e.id === id);
    assert.deepEqual(e.lista.map(i => i.id), ordem, 'a lista da execução não segue o checklist mudado'); assert.equal(e.nome, 'METRO · N1+N2'); assert.equal(b.cil.execucoes.filter(x => x.id === id).length, 1); assert.equal(b.cil.montados[0].ativo, false); assert.equal(e.itens['MET-03'].obs, 'Visto na outra estação', 'o avaliado na outra estação fica');
    // pasta fora: concluir fica na fila; quando volta, grava uma vez
    await todos(f); for (const nk of await f.$$eval('[data-cilav][data-v="nok"][aria-checked="true"]', L => L.map(x => x.dataset.cilav))) await f.fill(`[data-cilobs="${nk}"]`, 'Visto'); await cabecalho(f, await pessoas(f)); await f.evaluate(() => { Store.perm = false; }); await f.click('#cilConcluir'); assert.equal(await f.evaluate(id => Store.queue.some(o => o.t === 'exec' && o.it.id === id && o.it.status === 'concluida'), id), true, 'fica na fila'); assert.equal((await arq()).cil.execucoes.find(x => x.id === id).status, 'aberta');
    await f.evaluate(async () => { Store.perm = true; await Store.reload(); await Store.save(); }); b = await gravado(b => b.cil.execucoes.find(x => x.id === id).status === 'concluida'); assert.equal(b.cil.execucoes.filter(x => x.id === id).length, 1);
    const cx = b.exports.cil; assert.ok(cx.niveis.every(n => !n.ultima && n.vencido), 'nenhum nível cumprido na base'); assert.deepEqual(b.exports.pendencias.filter(x => x.tipo === 'cilVencido').map(x => x.nivel), [1, 2, 3]); assert.equal(cx.concluidas, 0);  assert.ok(n0.every(n => !n.ultima));
    // leitor da versão anterior: regra "nivel da execução >= nível" e lista de concluídas com o catálogo avaliado
    e = b.cil.execucoes.find(x => x.id === id); assert.ok([1, 2, 3].every(n => !(+e.nivel >= n))); assert.deepEqual(e.catalogo.map(i => i.id), ordem); assert.ok(e.catalogo.every(i => [1, 2, 3].includes(i.nivel)));
    // base sem o bloco abre normal
    const semBloco = await f.evaluate(() => { const D = clone(Store.data); delete D.cil; const s = Store.data; Store.data = D; try { return [cilExecs().length, cilMontados().length, calcExports(D).cil]; } finally { Store.data = s; } }); assert.deepEqual(semBloco.slice(0, 2), [0, 0]); assert.ok(!semBloco[2]);
    assert.deepEqual(erros, [], erros.join(' | ')); console.log('ok executar na pasta: duas estações, checklist mudado, pasta fora na fila e nenhum nível cumprido');
  });
}
(async () => { await demonstracao(); await comPasta(); console.log('ok limpeza-montar-executar'); })().catch(e => { console.error(e); process.exit(1); });
