// Checklist e formulários · fase 1 · Task 9: telas do ADM no módulo celular/checklist (editar/nova pergunta, nova categoria, Center Line, modelo de formulário, Rascunho).
// Tudo grava só no rascunho local (VAC_RASCUNHO); nada é apagado, só desativado; o que não é ADM (ou o ADM retirado de meta.adms) não vê editor e a escrita recusa.
//  E1 fora do ADM: sem botões de edição e escrita recusada;  E2 editar tempo de LIM-07 (3 → 4);  E3 nova pergunta;  E4 nova categoria (inválida/repetida recusada);
//  E5 desativar não some da lista, só marca, e reativar volta ao estado oficial;  E6 Center Line;  E7 modelo de formulário (tarefas, foto);  E8 Rascunho: lista, desfazer por linha, descartar;
//  E9 sem sinal e depois de recarregar;  E10 alvos de toque ≥ 48 px.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const URL_RX = 'https://script.google.com/macros/s/TESTE-EDITOR/exec', GRAVA = 'grava-ficticio';
const ok = m => console.log('ok ' + m);
const it = (id, cat, o, extra) => ({ id, cat, o, como: 'Como ' + id, crit: 'Critério ' + id, resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia', equip: 'GERAL', req: { bloqueio: [], ferramentas: [], autorizacao: [] }, ...extra });
const PAC = { a: 'linha-modelos', v: 1, id: 'pk1', rev: 3, geradoEm: '2026-12-18T10:00:00.000Z', semente: '1.4', aprovadas: [],
  cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }, { id: 'LIM', nome: '2 · Limpeza', ordem: 2, ativo: true }],
    itens: [it('SEG-01', 'SEG', 'Paramentação e EPI'), it('LIM-01', 'LIM', 'Limpar o coater'), it('LIM-07', 'LIM', 'Limpar a calha de saída', { min: 3 }), it('LIM-08', 'LIM', 'Limpar a calha antiga', { ativo: false })],
    centerline: [{ id: 'CLP-01', nivel: 1, parametro: 'Pressão de ar', unidade: 'bar', nominal: '6', min: '5,5', max: '6,5', ativo: true }, { id: 'CLP-02', nivel: 2, parametro: 'Temperatura', unidade: '°C', nominal: '', min: '', max: '', ativo: false }] },
  form: { modelos: [{ id: 'MOD-1', nome: 'Inspeção 5S', tipo: '5s', freq: 'semana', prazoDias: 7, tarefas: [{ id: 't1', txt: 'Piso limpo' }], ativo: true }] } };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-editor-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const iniAdm = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: u.adms })); };
    const novo = async (ini, adms) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([f, u, pc]) => { if (!sessionStorage.getItem('ini')) { sessionStorage.setItem('ini', '1'); if (f === 'adm') (0, eval)('(' + u.fn + ')')(u); else localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.modelos', JSON.stringify(pc)); } },
        [ini, { url: URL_RX, grava: GRAVA, adms, fn: iniAdm.toString() }, PAC]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab'); return { ctx, p };
    };
    const alt = (p, sel) => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.height; }, sel);
    const chip = async p => (await p.locator('#ckRasc').innerText()).trim();
    const ler = p => p.evaluate(() => window.VAC_RASCUNHO.ler());

    // E1 · fora do ADM
    for (const [ini, adms, rot] of [['x', [], 'celular que não é ADM'], ['adm', ['9999'], 'ADM retirado de meta.adms']]) {
      const F = await novo(ini, adms); assert.equal(await F.p.locator('[data-ck-adm]').count(), 0, rot + ': sem botões de edição'); assert.equal(await F.p.locator('#ckRasc, #ckNovaPerg, #ckNovaCat, #ckAdm').count(), 0);
      await F.p.click('[data-ckit="LIM-07"]'); await F.p.waitForSelector('#ckFicha'); assert.equal(await F.p.locator('#ckEd, #ckAt, #ckNada').count(), 0, rot + ': ficha só de leitura'); await F.p.click('#ckFecha');
      for (const [f, ...a] of [['editarItem', 'LIM-07', { min: 4 }], ['novoItem', 'LIM', { o: 'Pergunta nova' }], ['novaCategoria', { id: 'ZZ', nome: 'Zona' }], ['ativar', 'cil.item', 'LIM-07', false]])
        assert.equal(await F.p.evaluate(([f, a]) => { try { window.VAC_RASCUNHO[f](...a); return 'gravou'; } catch (e) { return e.message; } }, [f, a]), 'Só o ADM edita', rot + ': ' + f);
      assert.equal(await F.p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null); await F.ctx.close();
    }
    ok('E1 celular que não é ADM e ADM retirado de meta.adms: sem editor, ficha só de leitura, escrita direta recusada');

    const A = await novo('adm', ['7001']), p = A.p;
    assert.equal(await chip(p), 'Rascunho (0)'); assert.match(await p.locator('.rod').last().innerText(), /ADM/);
    // E2 · editar tempo de LIM-07 (3 → 4)
    await p.click('[data-ckit="LIM-07"]'); await p.waitForSelector('#ckFicha'); assert.match(await p.locator('#ckFicha').innerText(), /Nada é apagado: pergunta antiga é desativada\./); await p.click('#ckEd'); await p.waitForSelector('#ckForm');
    assert.equal((await p.locator('#f_cod').innerText()).trim(), 'LIM-07'); assert.match(await p.locator('#f_catn').innerText(), /Limpeza/); assert.equal(await p.locator('#f_cod[data-f], #f_catn[data-f]').count(), 0, 'código e categoria só leitura');
    assert.equal(await p.inputValue('#f_min'), '3'); assert.equal(await p.inputValue('#f_o'), 'Limpar a calha de saída');
    await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /Nada mudou/);
    await p.fill('#f_min', 'abc'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /Tempo previsto/); assert.equal(await chip(p), 'Rascunho (0)');
    await p.fill('#f_min', '4'); await p.fill('#f_o', 'ab'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /Descreva a atividade/);
    await p.fill('#f_o', 'Limpar a calha de saída'); await p.selectOption('#f_periodo', 'dia'); await p.fill('#f_vezes', '3'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /por dia: só 1/);
    await p.fill('#f_vezes', '1'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await p.locator('#ckForm').count(), 0);
    assert.equal(await chip(p), 'Rascunho (1)'); const r1 = await ler(p); assert.deepEqual(r1.mudancas.map(m => [m.alvo, m.ref, m.tipo, m.campos]), [['cil.item', 'LIM-07', 'item', { min: [3, 4] }]]);
    assert.match(await p.locator('[data-ckit="LIM-07"]').innerText(), /4 min[\s\S]*Alterado no rascunho/i);
    ok('E2 editar o tempo de LIM-07 (3 → 4): validação na tela, só o campo mudado vai ao rascunho, "Rascunho (1)"');

    // E3 · nova pergunta
    await p.click('#ckNovaPerg'); await p.waitForSelector('#ckForm'); assert.equal(await p.locator('#f_cat option').count(), 2);
    await p.fill('#f_o', ''); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /Descreva a atividade/);
    await p.selectOption('#f_cat', 'SEG'); await p.fill('#f_o', 'Conferir o aterramento da máquina'); await p.fill('#f_como', 'Olhar o cabo'); await p.fill('#f_min', '2'); await p.selectOption('#f_nivel', '2'); await p.check('#f_gmp'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab');
    assert.equal(await chip(p), 'Rascunho (2)'); const nv = (await ler(p)).mudancas[1]; assert.equal(nv.tipo, 'novo'); assert.deepEqual([nv.campos.cat, nv.campos.o, nv.campos.min, nv.campos.nivel, nv.campos.gmp], [['', 'SEG'], ['', 'Conferir o aterramento da máquina'], ['', 2], ['', 2], ['', true]]); assert.ok(!('id' in nv.campos));
    assert.match(await p.locator('[data-ckit]:has-text("Conferir o aterramento")').innerText(), /nova[\s\S]*Novo no rascunho/i); await p.click('[data-ckit]:has-text("Conferir o aterramento")'); assert.match(await p.locator('#ckFicha').innerText(), /dado pela plataforma ao aprovar/); await p.click('#ckFecha');
    ok('E3 nova pergunta entra no rascunho sem código (a plataforma dá ao aprovar) e já aparece na lista');

    // E4 · nova categoria
    await p.click('#ckNovaCat'); await p.waitForSelector('#ckForm');
    for (const [id, nome, rx] of [['ab', 'Minúscula', /2 a 4 letras/], ['ABCDE', 'Longa', /2 a 4 letras/], ['SEG', 'Repete', /já existe/], ['ZYX', ' ', /nome/i]]) { await p.fill('#f_id', id); await p.fill('#f_nome', nome); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), rx, id); assert.equal(await chip(p), 'Rascunho (2)'); }
    await p.fill('#f_id', 'ZYX'); await p.fill('#f_nome', '9 · Zona extra'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (3)');
    await p.click('#ckNovaPerg'); await p.waitForSelector('#ckForm'); assert.deepEqual(await p.locator('#f_cat option').evaluateAll(L => L.map(o => o.value)), ['SEG', 'LIM', 'ZYX'], 'a categoria do rascunho já serve a pergunta nova'); await p.click('#ckFecha');
    ok('E4 nova categoria: id inválido, longo ou repetido e nome vazio recusados com mensagem; a válida já aparece nas perguntas novas');

    // E5 · desativar não some, só marca
    await p.click('[data-ckit="LIM-01"]'); await p.click('#ckAt'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (4)');
    assert.equal(await p.locator('[data-ckit="LIM-01"]').count(), 1, 'desativar não tira da lista'); assert.match(await p.locator('[data-ckit="LIM-01"]').innerText(), /Desativada[\s\S]*Alterado no rascunho/i);
    await p.click('[data-ckit="LIM-01"]'); assert.match(await p.locator('#ckAt').innerText(), /Reativar/); await p.click('#ckAt'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (3)', 'reativar volta ao oficial e tira a mudança');
    await p.click('#ckOff'); await p.click('[data-ckit="LIM-08"]'); assert.match(await p.locator('#ckAt').innerText(), /Reativar/); await p.click('#ckAt'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (4)'); assert.equal((await ler(p)).mudancas[3].tipo, 'ativar');
    ok('E5 desativar só marca (continua na lista); reativar volta ao estado oficial; pergunta desativada na oficial pode ser reativada');

    // E6 · Center Line
    await p.click('[data-ckaba="cl"]'); await p.click('#ckNovoCL'); await p.waitForSelector('#ckForm'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /parâmetro/i);
    await p.fill('#f_parametro', 'Pressão do vapor'); await p.fill('#f_min', '9'); await p.fill('#f_max', '5'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /mínimo é maior/i);
    await p.fill('#f_min', 'x'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /número/);
    await p.fill('#f_min', '4,5'); await p.fill('#f_max', '5'); await p.fill('#f_nominal', '4,8'); await p.fill('#f_unidade', 'bar'); await p.selectOption('#f_nivel', '2'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (5)');
    assert.equal(await p.locator('[data-ckcl]').count(), 3); await p.click('[data-ckcl="CLP-01"]'); await p.click('#ckEd'); await p.waitForSelector('#ckForm'); await p.fill('#f_nominal', '6,2'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (6)');
    assert.deepEqual((await ler(p)).mudancas[5].campos, { nominal: ['6', '6,2'] }); await p.click('[data-ckcl="CLP-02"]'); assert.match(await p.locator('#ckAt').innerText(), /Reativar/); await p.click('#ckAt'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (7)');
    ok('E6 Center Line: novo (validação de número e mínimo × máximo), editar só o que mudou, reativar/desativar');

    // E7 · modelo de formulário
    await p.click('[data-ckaba="form"]'); await p.click('#ckNovoForm'); await p.waitForSelector('#ckForm'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /nome do modelo/i);
    await p.fill('#f_nome', 'Limpeza do coater'); await p.selectOption('#f_tipo', 'limpeza'); await p.selectOption('#f_freq', 'dia'); await p.fill('#f_prazoDias', '1'); await p.click('#fSalvar'); assert.match(await p.locator('#fMsg').innerText(), /ao menos uma tarefa/i);
    await p.fill('.tar [data-tt]', 'Limpar a tremonha'); await p.click('#ftarAdd'); await p.locator('.tar [data-tt]').nth(1).fill('Fotografar o resultado'); await p.locator('.tar [data-tf]').nth(1).check(); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (8)');
    const mm = (await ler(p)).mudancas[7]; assert.equal(mm.tipo, 'novo');
    assert.deepEqual(mm.campos.tarefas[1], [{ id: 't1', txt: 'Limpar a tremonha' }, { id: 't2', txt: 'Fotografar o resultado', foto: true }]); assert.equal(mm.campos.prazoDias[1], 1);
    assert.equal(await p.locator('[data-ckform]').count(), 2); await p.click('[data-ckform="MOD-1"]'); await p.click('#ckEd'); await p.waitForSelector('#ckForm'); await p.click('#ftarAdd'); await p.locator('.tar [data-tt]').nth(1).fill('Ferramentas no lugar'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab');
    const me = (await ler(p)).mudancas[8]; assert.deepEqual(Object.keys(me.campos), ['tarefas']); assert.deepEqual(me.campos.tarefas[1].map(t => t.id), ['t1', 't2'], 'tarefa nova ganha o próximo código sem trocar as existentes');
    await p.click('[data-ckform="MOD-1"]'); await p.click('#ckAt'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (10)'); assert.equal(await p.locator('[data-ckform="MOD-1"]').count(), 1, 'desativar o modelo não o tira da lista');
    ok('E7 modelo de formulário: novo (nome e tarefa obrigatórios, foto por tarefa), editar tarefas, desativar sem sumir');

    // E8 · Rascunho
    await p.click('#ckRasc'); await p.waitForSelector('#ckRascTela'); assert.match(await p.locator('#ckRascTela h2').innerText(), /Rascunho \(10\)/); assert.match(await p.locator('#ckRascTela').innerText(), /Nada é apagado: pergunta antiga é desativada\./);
    assert.equal(await p.locator('[data-rmud]').count(), 10); assert.match(await p.locator('[data-rmud="0"]').innerText(), /LIM-07[\s\S]*Tempo \(min\): 3 → 4/);
    await p.click('[data-rdes="0"]'); await p.waitForSelector('#ckRascTela'); assert.equal(await p.locator('[data-rmud]').count(), 9); assert.equal((await ler(p)).mudancas.length, 9); assert.equal((await ler(p)).mudancas.some(m => m.ref === 'LIM-07'), false, 'desfez justamente a linha escolhida');
    await p.click('#ckFecha'); assert.equal(await chip(p), 'Rascunho (9)'); await p.click('[data-ckaba="perg"]'); assert.equal(await p.locator('[data-ckit="LIM-07"]').innerText().then(t => /Alterado/i.test(t)), false);
    await p.click('#ckRasc'); await p.click('#rLimpar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (0)'); assert.equal(await p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null);
    await p.click('#ckRasc'); assert.equal(await p.locator('#rVazio').count(), 1); await p.click('#ckFecha');
    ok('E8 Rascunho: lista as mudanças em português, desfaz a linha escolhida, descarta tudo');

    // E9 · sem sinal e recarregando
    await p.click('[data-ckaba="perg"]'); await p.context().setOffline(true); await p.click('[data-ckit="LIM-07"]'); await p.click('#ckEd'); await p.fill('#f_min', '6'); await p.click('#fSalvar'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (1)'); await p.context().setOffline(false);
    await p.reload(); await p.waitForSelector('.mods2 .mod'); await p.click('[data-m="chk"]'); await p.waitForSelector('#ckCab'); assert.equal(await chip(p), 'Rascunho (1)', 'o rascunho sobrevive a fechar e reabrir'); assert.match(await p.locator('[data-ckit="LIM-07"]').innerText(), /6 min/);
    ok('E9 edita sem sinal e o rascunho continua depois de recarregar');

    // E11 · o segundo toque rápido em Remover (tarefa) e em Desfazer (rascunho) cairia na linha que subiu: tira só a tocada; com pausa, valem os dois
    { const F = await novo('adm', ['7001']), p = F.p, L = []; await p.evaluate(() => { window.__toq = []; window.addEventListener('pointerup', e => window.__toq.push(e.timeStamp), true); });
      const dois = async (sel, z, conta, monta) => { let desc = 0; for (let i = 0; i < 8; i++) { await monta(); const b = p.locator(sel).first(); await b.scrollIntoViewIfNeeded(); await p.waitForTimeout(500); const r = await b.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await p.evaluate(() => { window.__toq.length = 0; }); await p.touchscreen.tap(x, y); await p.waitForTimeout(Math.max(0, z - desc)); await p.touchscreen.tap(x, y); await p.waitForTimeout(150);
          const T = await p.evaluate(() => window.__toq), d = T[1] - T[0]; if (z < 390 ? d < 390 : d > 410) return conta(); L.push(Math.round(d)); desc += d - z; } throw new Error('a máquina não deu toques a ' + z + ' ms: ' + L); };
      const tarefas = async () => { if (await p.locator('#ckForm').count()) await p.evaluate(() => document.querySelectorAll('.ov').forEach(o => o.remove())); if (!await p.locator('[data-ckform]').count()) await p.click('[data-ckaba="form"]'); await p.click('[data-ckform="MOD-1"]'); await p.click('#ckEd'); await p.waitForSelector('#ckForm'); for (let n = 1; n < 5; n++) { await p.click('#ftarAdd'); await p.locator('.tar [data-tt]').nth(n).fill('Tarefa ' + n); } };
      for (const z of [40, 150, 350]) assert.equal(await dois('[data-tdel]', z, () => p.locator('.tar').count(), tarefas), 4, 'Remover tarefa, ' + z + ' ms'); assert.equal(await dois('[data-tdel]', 600, () => p.locator('.tar').count(), tarefas), 3, 'duas de propósito');
      const rasc = async () => { await p.evaluate(() => { document.querySelectorAll('.ov').forEach(o => o.remove()); const R = window.VAC_RASCUNHO; while (R.ler().mudancas.length) R.desfazer(); for (const id of ['LIM-07', 'LIM-01', 'SEG-01']) R.editarItem(id, { min: 9 }); }); await p.click('[data-ckaba="perg"]'); await p.click('#ckRasc'); await p.waitForSelector('[data-rdes]'); }, n = async () => (await ler(p)).mudancas.length;
      await p.setViewportSize({ width: 412, height: 420 }); /* folha maior que a tela: a linha seguinte sobe para baixo do dedo */
      for (const z of [40, 150, 350]) assert.equal(await dois('[data-rdes]', z, n, rasc), 2, 'Desfazer do rascunho, ' + z + ' ms'); assert.equal(await dois('[data-rdes]', 600, n, rasc), 1, 'dois de propósito'); await F.ctx.close(); ok('E11 toque repetido em Remover tarefa e em Desfazer do rascunho mexe só na linha tocada'); }

    // E10 · alvos de toque
    await p.click('[data-ckit="LIM-07"]'); await p.waitForSelector('#ckFicha');
    for (const s of ['#ckEd', '#ckAt', '#ckFecha']) assert.ok(await alt(p, s) >= 48, s); await p.click('#ckEd'); await p.waitForSelector('#ckForm');
    for (const s of ['#f_o', '#f_como', '#f_min', '#f_nivel', '#f_periodo', '#fSalvar', '#ckFecha']) assert.ok(await alt(p, s) >= 48, s + ' ' + await alt(p, s));
    assert.ok(await p.locator('#f_gmp').evaluate(e => e.closest('label').getBoundingClientRect().height) >= 48, 'GMP: o rótulo inteiro é o alvo');
    await p.click('#ckFecha'); for (const s of ['#ckRasc', '#ckNovaPerg', '#ckNovaCat', '[data-ckaba="cl"]', '#ckOff']) assert.ok(await p.locator(s).evaluate(e => (e.closest('label') || e).getBoundingClientRect().height) >= 48, s);
    await p.click('#ckRasc'); await p.waitForSelector('[data-rdes]'); assert.ok(await alt(p, '[data-rdes]') >= 48, 'Desfazer'); assert.ok(await alt(p, '#rLimpar') >= 48);
    ok('E10 botões, campos e chips com 48 px ou mais');
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | ')); assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
