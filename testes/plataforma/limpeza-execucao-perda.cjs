// Limpeza e organização · a execução (do nível e do checklist montado) não perde o que foi digitado nem apaga o que a outra estação gravou.
// Dados fictícios, duas estações (navegadores separados) sobre o mesmo arquivo, cliques reais e o evento de voltar à janela.
//  1. voltar à janela (foco e visibilidade) com a base mudada mantém observação, executor, Center Line e o foco do campo;
//  2. cada estação grava só o que mudou; o mesmo campo mudado nas duas vira conflito à vista; salvar comum não reabre a concluída; reaplicar não repete;
//  3. recarregar com mudança não salva avisa e guarda o rascunho (pasta, pessoa e execução); recuperar não passa por cima da base; salvar apaga;
//  4. "concluída" e "salva" só com prova na base; na fila, a tela, a lista e o papel dizem "na fila";
//  7. os formulários de posto, checklist e área também mantêm o digitado ao voltar à janela;
//  5. papel do nível: "Itens NOK" na ordem da tela; 6. cartão sem ponto solto antes do nível.
// PLAT=arquivo escolhe outro HTML, SO=1,2 escolhe as partes e MODOS=nivel,montado os modos (para provar que falha no código anterior).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLAT || path.resolve(__dirname, '../../Plataforma.html')), SO = (process.env.SO || '1,2,3,4,5,6,7').split(','), MODOS = (process.env.MODOS || 'nivel,montado').split(',');
const files = { portal: 'portal-base.json', oee: 'oee-vacutainer-base.json', perdas: 'perdas-base.json', gel: 'fifo-base.json', paradas: 'paradas-base.json', equip: 'equipamentos-base.json', inic: 'iniciativas-base.json', linha: 'linha360-base.json', cad: 'vacutainer-cadastros.json', ordens: 'ordens-base.json' };
const espera = async (fn, m) => { let u; for (let i = 0; i < 60; i++) { try { u = await fn(); if (u) return u; } catch (e) { u = e; } await new Promise(r => setTimeout(r, 200)); } throw Error('não aconteceu: ' + m + ' · ' + u); };
const av = (f, id, v) => f.click(`[data-cilav="${id}"][data-v="${v}"]`), obs = (f, id, t) => f.fill(`[data-cilobs="${id}"]`, t), marc = (f, id) => f.locator(`[data-cilav="${id}"][aria-checked="true"]`).evaluateAll(L => L.map(x => x.dataset.v).join());

async function estacao(browser, url, bases, disco, [id, nome]) {
  const ctx = await browser.newContext({ timezoneId: 'UTC', viewport: { width: 1440, height: 900 } }), p = await ctx.newPage(), s = { p, erros: [], dlg: [], fora: false, ctx };
  p.on('pageerror', e => s.erros.push(e.message)); p.on('dialog', d => { s.dlg.push([d.type(), d.message()]); d.accept().catch(() => {}); });
  await ctx.exposeFunction('__le', () => s.fora ? null : disco.txt); await ctx.exposeFunction('__gr', t => { if (s.fora) return false; disco.txt = t; return true; });
  await ctx.addInitScript(() => { const F = FileSystemFileHandle.prototype, g = F.getFile, c = F.createWritable, N = 'linha360-base.json';
    F.getFile = async function () { if (this.name !== N) return g.call(this); const t = await window.__le(); if (t == null) throw new DOMException('pasta fora (fictícia)', 'NotReadableError'); return new File([t], N); };
    F.createWritable = async function (...a) { if (this.name !== N) return c.apply(this, a); const L = []; return { write: async x => { L.push(typeof x === 'string' ? x : await new Blob([x]).text()); }, close: async () => { if (!(await window.__gr(L.join('')))) throw new DOMException('pasta fora (fictícia)', 'NotReadableError'); }, abort() {} }; }; });
  await p.goto(url); await p.evaluate(async ({ bases, files }) => { const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio', { create: true }), dir = await root.getDirectoryHandle('00. Bases', { create: true });
    for (const [id, file] of Object.entries(files)) { if (!bases[id]) continue; const h = await dir.getFileHandle(file, { create: true }); if (id === 'linha') continue; const w = await h.createWritable(); await w.write(JSON.stringify(bases[id])); await w.close(); } window.showDirectoryPicker = async () => root; }, { bases, files });
  await p.goto(url + '#/oee'); await require('./conectar-pasta.cjs')(p, 'Somente-Ficticio');
  await p.evaluate(([id, nome]) => { const x = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(x + 'vac.userId', id); localStorage.setItem(x + 'vac.user', nome); localStorage.setItem(x + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 36e5 })); }, [id, nome]);
  s.abrir = async () => { await p.evaluate(() => { location.hash = '#/linha'; }); const f = s.f = await require('./quadro-pronto.cjs')(p, 'Módulo Linha 360°'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await f.waitForSelector('#ficha,.cil-subs'); await f.evaluate(() => { window.print = () => {}; window.__t = []; const t = window.vacToast; window.vacToast = (m, e) => { __t.push(m); return t(m, e); }; });
    await s.aba(); await p.waitForTimeout(1200); await s.aba(); return f; };
  // a rota da casca às vezes devolve a planta logo depois de abrir
  s.aba = async () => { for (let i = 0; i < 12 && !(await s.f.isVisible('.cil-subs')); i++) { await p.evaluate(k => { location.hash = k ? '#/linha?tab=mapa' : '#/linha?tab=cil'; }, i % 2); await p.waitForTimeout(500); } };
  s.volta = async () => { await p.waitForTimeout(1600); await s.f.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('focus')); }); await p.waitForTimeout(900); };
  s.nova = async modo => { const f = s.f; await f.evaluate(() => { App.cil.e = null; App.cil.sujo = false; render(); }); await s.aba(); if (modo === 'montado') { await f.click('[data-cilsub="montar"]'); await f.evaluate(() => { cilMtAbrir([]); render(); }); await f.click('[data-mtc="metro|1"]'); await f.click('[data-mtc="metro|2"]'); await f.click('#cilMtExec'); } else { await f.click('[data-cilsub="exec"]'); await f.click('[data-cilniv="1"]'); await f.click('#cilNova'); } await f.waitForSelector('#cilItens'); return f.evaluate(() => App.cil.e.id); };
  s.abre = async id => { const f = s.f; await f.evaluate(async () => { App.cil.e = null; App.cil.sujo = false; await Store.reload(); render(); }); await s.aba(); await f.click('[data-cilsub="exec"]'); await f.click(`[data-cilab="${id}"]`); await f.waitForSelector('#cilItens'); };
  s.salva = async () => { await s.f.click('#cilSalvar'); await espera(() => s.f.evaluate(() => !Store.queue.length && !Store.saving || Store.lastErr || Store.readErr), 'gravar'); assert.equal(await s.f.evaluate(() => Store.lastErr || Store.readErr), ''); await p.waitForTimeout(150); };
  s.completa = async (nok = 'visto') => { const f = s.f; await f.evaluate(() => { for (const i of [...document.querySelectorAll('[data-cili]')].map(e => e.dataset.cili)) if (!document.querySelector(`[data-cilav="${i}"][aria-checked="true"]`)) document.querySelector(`[data-cilav="${i}"][data-v="ok"]`).click(); }); for (const i of await f.$$eval('.cil-it.nok [data-cilobs]', L => L.filter(x => !x.value).map(x => x.dataset.cilobs))) await obs(f, i, nok);
    const P = await f.evaluate(() => vacPessoa.lista().filter(u => u.ativo !== false).slice(0, 2).map(u => String(u.codigo))); await f.fill('#cilExec', P[0]); await f.press('#cilExec', 'Tab'); await f.fill('#cilVer', P[1]); await f.press('#cilVer', 'Tab'); const i = await f.inputValue('#cilIni'); await f.fill('#cilFim', i.slice(0, 11) + '23:59'); await f.press('#cilFim', 'Tab'); };
  s.toasts = () => s.f.evaluate(() => __t.splice(0)); await s.abrir(); return s;
}
const papel = f => f.evaluate(() => document.querySelector('#fmPrint').textContent.replace(/\s+/g, ' '));

(async () => {
  const bases = (await require('./generate-fixtures.cjs')()).bases; if (process.env.PLAT) bases.linha.appVersion = '3.0.0'; const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port + '/', browser = await chromium.launch(require('./chromium.cjs')()), disco = { txt: JSON.stringify(bases.linha) }, base = () => JSON.parse(disco.txt), X = id => base().cil.execucoes.find(e => e.id === id), mexe = () => { const b = base(); b.rev++; b.revId = 'z' + b.rev; disco.txt = JSON.stringify(b); };
  try {
    const A = await estacao(browser, url, bases, disco, ['9099', 'Pessoa Fictícia de Verificação']), B = await estacao(browser, url, bases, disco, ['9099', 'Outra Estação Fictícia']), g = B.f;
    for (const modo of MODOS) {
      const f = A.f; let id = await A.nova(modo), e;
      if (SO.includes('1')) {
        await av(f, 'MET-04', 'nok'); await f.fill('#cilExec', 'Ana'); await f.press('#cilExec', 'Tab'); await f.fill('#cilAnom', 'Poça perto do trilho'); if (modo === 'nivel') await f.fill('[data-cilv] >> nth=0', '7'); else await f.check('#cilLToda'); await obs(f, 'MET-04', 'Trilho com graxa');
        mexe(); await A.volta();
        assert.deepEqual(await f.evaluate(() => [document.querySelector('[data-cilobs="MET-04"]').value, document.querySelector('#cilExec').value, document.querySelector('#cilAnom').value]), ['Trilho com graxa', 'Ana', 'Poça perto do trilho'], modo + ': voltar à janela mantém o digitado');
        if (modo === 'nivel') assert.equal(await f.inputValue('[data-cilv] >> nth=0'), '7'); else assert.ok(await f.isChecked('#cilLToda'));
        assert.equal(await f.evaluate(() => document.activeElement.dataset.cilobs), 'MET-04', 'o foco continua no campo'); await f.fill('#cilAnom', '');
      }
      if (SO.includes('2')) {
        await av(f, 'MET-02', 'ok'); await A.salva(); await B.abre(id);
        // campos diferentes: os dois ficam, e a tela da outra estação acompanha
        await av(f, 'MET-02', 'nok'); await obs(f, 'MET-02', 'achado A'); await A.salva(); await av(g, 'LUR-01', 'ok'); await B.salva(); e = X(id);
        assert.deepEqual([e.itens['MET-02'].v, e.itens['MET-02'].obs, e.itens['LUR-01'].v], ['nok', 'achado A', 'ok'], modo + ': salvar não apaga o NOK da outra estação'); await B.volta(); assert.equal(await marc(g, 'MET-02'), 'nok');
        // mesmo campo: conflito à vista, com o valor, quem e quando, e o digitado
        await av(f, 'MET-03', 'nok'); await obs(f, 'MET-03', 'pista suja'); await f.fill('#cilAnom', 'da A'); await A.salva(); await av(g, 'MET-03', 'ok'); await g.fill('#cilAnom', 'da B'); await B.salva(); e = X(id);
        assert.deepEqual([e.itens['MET-03'].v, e.itens['MET-03'].obs, e.anomalias], ['nok', 'pista suja', 'da A']); const cf = k => g.locator(`[data-cilcfk="${k}"]`), t3 = (await cf('itens|MET-03|v').textContent()).replace(/\s+/g, ' ');
        assert.match(t3, /MET-03/); assert.match(t3, /NOK/); assert.match(t3, /OK/); assert.match(t3, /Pessoa Fictícia de Verificação/); assert.match(t3, /\d{2}\/\d{2}/); assert.match(await cf('anomalias').textContent(), /da A[\s\S]*da B/); assert.equal(await marc(g, 'MET-03'), 'nok');
        await cf('itens|MET-03|v').locator('[data-cilcf="meu"]').click(); await cf('anomalias').locator('[data-cilcf="dela"]').click(); assert.equal(await g.locator('[data-cilcfk]').count(), 0); await B.salva(); e = X(id); assert.deepEqual([e.itens['MET-03'].v, e.anomalias], ['ok', 'da A'], 'a pessoa decide'); assert.equal(await g.locator('[data-cilcfk]').count(), 0);
        // conflito visto antes de salvar, ao voltar à janela
        await A.abre(id); await B.abre(id); await obs(f, 'MET-04', 'um'); await A.salva(); await obs(g, 'MET-04', 'dois'); await B.volta(); assert.match(await cf('itens|MET-04|obs').textContent(), /um[\s\S]*dois/); await cf('itens|MET-04|obs').locator('[data-cilcf="dela"]').click();
        // a outra estação conclui: salvar aqui não reabre, e o digitado fica à vista
        await A.abre(id); await A.completa(); await f.click('#cilConcluir'); await espera(() => X(id).status === 'concluida', 'concluir'); const em = X(id).concluidaEm, v4 = X(id).itens['MET-04'].v;
        await av(g, 'MET-04', 'na'); await g.click('#cilSalvar'); await B.p.waitForTimeout(1500); e = X(id); assert.deepEqual([e.status, e.concluidaEm, e.itens['MET-04'].v], ['concluida', em, v4], modo + ': salvar comum não reabre');
        assert.match(await cf('itens|MET-04|v').textContent(), /NA/); assert.equal(await cf('itens|MET-04|v').locator('[data-cilcf="meu"]').count(), 0); assert.equal(await g.locator('#cilSalvar').count(), 0);
        await g.click('#cilReabrir'); await espera(() => X(id).status === 'aberta', 'reabrir'); await cf('itens|MET-04|v').locator('[data-cilcf="meu"]').click(); await B.salva(); assert.equal(X(id).itens['MET-04'].v, 'na');
        // concluir sobre o que não viu: não conclui e avisa
        await A.abre(id); await B.abre(id); await av(f, 'MET-02', 'nok'); await f.waitForTimeout(100); await obs(f, 'MET-02', 'mais um achado'); await A.salva(); await B.completa(); await g.click('#cilConcluir'); await B.p.waitForTimeout(1500); assert.equal(X(id).status, 'aberta', 'não conclui sem ver o que mudou'); assert.equal(X(id).itens['MET-02'].obs, 'mais um achado'); assert.ok((await B.toasts()).some(t => /não foi concluída/.test(t)));
        // as duas concluem ao mesmo tempo: uma conclusão só
        await A.abre(id); await B.abre(id); await A.completa(); await A.salva(); await B.abre(id); await Promise.all([f.click('#cilConcluir'), g.click('#cilConcluir')]); await espera(() => X(id).status === 'concluida', 'concluir nas duas'); await B.p.waitForTimeout(1200); assert.equal(base().cil.execucoes.filter(x => x.id === id).length, 1);
        // aplicar de novo não repete nem desfaz; operação de versão anterior (execução inteira) continua valendo
        const r = await f.evaluate(id => { const D = clone(Store.data), a = () => D.cil.execucoes.find(x => x.id === id); a().status = 'aberta'; const it = clone(a()); it.itens['MET-04'] = { v: 'na' }; const antes = a().itens['MET-04'].v, op = { k: 'cil', t: 'exec', id: 'op-x', it, de: { 'itens|MET-04|v': antes } };
          applyOp(D, op); const u = JSON.stringify(D.cil); applyOp(D, op); const igual = u === JSON.stringify(D.cil); a().itens['MET-04'].v = 'nok'; applyOp(D, op); const outra = a().itens['MET-04'].v, conf = !!op.conf['itens|MET-04|v']; D.auditoria.push({ id: 'op-x', k: 'cil', ref: id }); a().itens['MET-04'].v = ''; applyOp(D, op); const jaFoi = a().itens['MET-04'].v;
          applyOp(D, { k: 'cil', t: 'exec', id: 'op-velha', it: { ...clone(it), itens: { 'MET-04': { v: 'ok', obs: 'fila antiga' } } } }); return [igual, outra, conf, jaFoi, a().itens['MET-04'].obs]; }, id); assert.deepEqual(r, [true, 'nok', true, '', 'fila antiga']);
      }
      if (SO.includes('3')) {
        id = await A.nova(modo); await av(f, 'MET-02', 'ok'); await A.salva(); await obs(f, 'MET-02', 'NÃO SALVO'); await av(f, 'MET-03', 'nok'); await obs(f, 'MET-03', 'também não'); await f.fill('#cilPosto', '').catch(() => {}); A.dlg.length = 0;
        await A.p.reload(); assert.ok(A.dlg.some(d => d[0] === 'beforeunload'), 'avisa ao recarregar'); await A.abrir(); const h = A.f; assert.equal(await h.evaluate(() => vacPessoa.eu().id), '9099', 'depois do F5 o módulo abre com a sessão e a fila desta pasta');
        // enquanto isso a outra estação muda um dos dois campos
        await B.abre(id); await obs(g, 'MET-02', 'da outra'); await B.salva(); await h.evaluate(async () => { await Store.reload(); render(); });
        assert.match((await h.textContent('#cilRasc')).replace(/\s+/g, ' '), new RegExp(id)); assert.equal((X(id).itens['MET-03'] || {}).v || '', '', 'o rascunho não vai para a base sozinho'); await h.click(`[data-cilrc="usar"][data-id="${id}"]`); await h.waitForSelector('#cilItens');
        assert.equal(await marc(h, 'MET-03'), 'nok'); assert.equal(await h.inputValue('[data-cilobs="MET-03"]'), 'também não'); assert.match(await h.textContent('[data-cilcfk="itens|MET-02|obs"]'), /da outra[\s\S]*NÃO SALVO/); assert.equal(X(id).itens['MET-02'].obs, 'da outra', 'recuperar não passa por cima da base');
        await h.click('[data-cilcfk="itens|MET-02|obs"] [data-cilcf="meu"]'); await A.salva(); assert.deepEqual([X(id).itens['MET-02'].obs, X(id).itens['MET-03'].v], ['NÃO SALVO', 'nok']); assert.equal(await h.evaluate(() => Object.keys(cilRs()).length), 0, 'salvar apaga o rascunho');
        A.dlg.length = 0; await A.p.reload(); assert.equal(A.dlg.filter(d => d[0] === 'beforeunload').length, 0, 'sem mudança, não avisa'); await A.abrir(); assert.equal(await A.f.locator('#cilRasc').count(), 0);
        // nunca salva: também volta; descartar some
        const n2 = await A.nova(modo); await obs(A.f, 'MET-04', 'nova sem salvar'); await A.p.reload(); await A.abrir(); await A.f.click(`[data-cilrc="usar"][data-id="${n2}"]`); assert.equal(await A.f.inputValue('[data-cilobs="MET-04"]'), 'nova sem salvar'); assert.ok(!X(n2)); await A.f.click('#cilVolta'); assert.equal(await A.f.evaluate(() => Object.keys(cilRs()).length), 0);
        await A.f.evaluate(() => { App.cil.sub = 'exec'; render(); });
      }
      const q = A.f;
      if (SO.includes('4')) {
        id = await A.nova(modo); await A.completa(); await A.salva(); assert.ok((await A.toasts()).includes('Execução salva')); assert.match(await q.textContent('#cilSt'), /Gravada na base/);
        A.fora = true; await q.click('#cilConcluir'); await A.p.waitForTimeout(1200); const T = await A.toasts(); assert.ok(!T.some(t => /^Execução (concluída|salva)/.test(t)), 'sem prova não diz concluída: ' + T.join(' | ')); assert.equal(X(id).status, 'aberta');
        await q.click('[data-cilsub="exec"]'); assert.match((await q.textContent(`tr[data-cil="${id}"]`)).replace(/\s+/g, ' '), /na fila/); assert.ok(await q.isVisible(`tr[data-cil="${id}"] [data-cilfila]`)); await q.click(`[data-cilab="${id}"]`); assert.match(await q.textContent('#cilSt'), /[Ff]ila/); await q.click('#cilImpE'); assert.match(await papel(q), /na fila/);
        A.fora = false; await A.volta(); await espera(() => X(id).status === 'concluida', 'gravar na volta'); await espera(async () => (await A.toasts()).some(t => /^Execução concluída/.test(t)), 'dizer que gravou'); assert.match(await q.textContent('#cilSt'), /Gravada na base/); await q.click('#cilImpE'); assert.doesNotMatch(await papel(q), /na fila/); await q.click('#cilVolta'); if (await q.locator(`tr[data-cil="${id}"]`).count()) assert.ok(!(await q.isVisible(`tr[data-cil="${id}"] [data-cilfila]`)));
      }
      if (SO.includes('5') && modo === 'nivel') { id = await A.nova(modo); for (const i of ['QUA-02', 'REG-01', 'MET-04', 'LIM-01']) { await av(q, i, 'nok'); await obs(q, i, 'x'); } await q.click('#cilImpE'); assert.match(await papel(q), /OS\/anomalia ?LIM-01, MET-04, QUA-02, REG-01/); }
      if (SO.includes('6')) { if (modo === 'montado') { id = await A.nova(modo); assert.match((await q.textContent('[data-cili="MET-02"] .cil-t .small')).trim(), /^N1 · 10 min/); } }
      console.log('ok ' + modo);
    }
    if (SO.includes('7')) {
      const f = A.f, ab = async t => { await A.p.evaluate(t => { location.hash = '#/linha?tab=' + t; }, t); await A.p.waitForTimeout(700); if (await f.evaluate(t => App.tab !== t, t)) await f.evaluate(t => ir(t), t); };
      await f.evaluate(() => { App.cil.e = null; }); await ab('pessoas'); await f.waitForSelector('#fPosto'); await f.fill('#fPosto [name="nota"]', 'nota não salva'); mexe(); await A.volta(); assert.equal(await f.inputValue('#fPosto [name="nota"]'), 'nota não salva'); assert.equal(await f.evaluate(() => document.activeElement.name), 'nota');
      await ab('checklists'); await f.waitForSelector('#fChk'); if (!(await f.locator('[data-chked]').count())) { await f.fill('#fChk [name="titulo"]', 'Conferir gel (fictício)'); await f.click('#chkSalvar'); await f.waitForSelector('[data-chked]'); }
      await f.click('[data-chked]'); const ck = await f.inputValue('#fChk [name="id"]'); await f.fill('#fChk [name="titulo"]', 'título não salvo'); mexe(); await A.volta(); assert.deepEqual(await f.evaluate(() => { const c = document.querySelector('#fChk').elements; return [c.namedItem('id').value, c.namedItem('titulo').value, document.querySelector('#chkSalvar').textContent, document.querySelector('#chkDesativar').hidden]; }), [ck, 'título não salvo', 'Salvar alteração', false]);
      await ab('config'); await f.waitForSelector('#fArea'); await f.fill('#fArea [name="nome"]', 'área não salva'); const m = await f.locator('#fArea [name="pt"] >> nth=0').isChecked(); await f.locator('#fArea [name="pt"] >> nth=0').click(); mexe(); await A.volta(); assert.equal(await f.inputValue('#fArea [name="nome"]'), 'área não salva'); assert.equal(await f.locator('#fArea [name="pt"] >> nth=0').isChecked(), !m); console.log('ok outros formulários');
    }
    assert.deepEqual([...A.erros, ...B.erros], []); console.log('ok limpeza-execucao-perda');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
