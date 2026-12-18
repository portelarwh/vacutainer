// Checklist e formulários · fase 1 · Task 8: rascunho do ADM (motor, sem tela). `window.VAC_RASCUNHO` guarda em localStorage['linha.modelos.rascunho']
// {base, baseEm, mudancas} só a DIFERENÇA sobre a versão oficial recebida; sobrevive a recarregar e a ficar sem sinal; vira a proposta `linha-modelos-proposta`.
//  R1 só o ADM (ID em meta.adms) e só com oficial;  R2 edição de pergunta: colapso, `de` original, voltar ao original some;  R3 código/categoria/campo desconhecido recusados;
//  R4 pergunta nova com chave estável e sem código;  R5 ativar/desativar;  R6 categoria nova;  R7 Center Line;  R8 modelo de formulário;  R9 desfazer;
//  R10 sobrevive a recarregar e sem sinal, e não troca de base com mudanças pendentes;  R11 proposta (só o ID da pessoa, id estável por conteúdo);  R12 limpar.
const assert = require('assert/strict'), fs = require('fs'), os = require('os'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium, devices } = require('playwright');
const URL_RX = 'https://script.google.com/macros/s/TESTE-RASC/exec', GRAVA = 'grava-ficticio';
const ok = m => console.log('ok ' + m);
const it = (id, cat, o, extra) => ({ id, cat, o, como: 'Como ' + id, crit: 'Critério ' + id, resp: 'Operador', min: 5, nivel: 1, gmp: false, ativo: true, vezes: 1, periodo: 'dia', equip: 'GERAL', req: { bloqueio: [], ferramentas: [], autorizacao: [] }, ...extra });
const PAC = { a: 'linha-modelos', v: 1, id: 'pk1', rev: 3, geradoEm: '2026-12-18T10:00:00.000Z', semente: '1.4', aprovadas: [],
  cil: { categorias: [{ id: 'SEG', nome: '1 · Segurança', ordem: 1, ativo: true }, { id: 'LIM', nome: '2 · Limpeza', ordem: 2, ativo: true }],
    itens: [it('SEG-01', 'SEG', 'Paramentação e EPI'), it('LIM-01', 'LIM', 'Limpar o coater'), it('LIM-02', 'LIM', 'Limpar a calha antiga', { ativo: false }), it('LIM-101', 'LIM', 'Pergunta criada antes', { criado: true })],
    centerline: [{ id: 'CLP-01', nivel: 1, parametro: 'Pressão de ar', unidade: 'bar', nominal: '6', min: '5,5', max: '6,5', ativo: true }, { id: 'CLP-02', nivel: 2, parametro: 'Temperatura', unidade: '°C', nominal: '', min: '', max: '', ativo: false }] },
  form: { modelos: [{ id: 'MOD-1', nome: 'Inspeção 5S', tipo: '5s', freq: 'semana', prazoDias: 7, tarefas: [{ id: 't1', txt: 'Piso limpo' }], ativo: true }] } };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'modelos-rascunho-')), arq = path.join(tmp, 'Linha.html');
  execFileSync(process.execPath, [path.resolve(__dirname, '../../scripts/celular-site.mjs'), '--arquivo', arq], { stdio: 'pipe' });
  const LINHA = fs.readFileSync(arq); fs.rmSync(tmp, { recursive: true, force: true });
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html; charset=utf-8'); r.end(LINHA); }); let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/Linha.html', erros = [], externos = [];
    const iniAdm = u => { localStorage.setItem('linha.instalado', '1'); localStorage.setItem('linha.backup', JSON.stringify({ url: u.url, token: u.grava, auto: false, arq: true }));
      localStorage.setItem('linha.gestao.adm', '1'); localStorage.setItem('linha.gestao.admId', '7001'); localStorage.setItem('linha.meta', JSON.stringify({ linha: 'Linha Fictícia', geradoEm: '2026-12-14T00:00:00Z', adms: u.adms })); };
    const novo = async (ini, pac, adms) => {
      const ctx = await browser.newContext({ ...devices['Pixel 7'], serviceWorkers: 'block', timezoneId: 'America/Sao_Paulo', locale: 'pt-BR' });
      await ctx.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { if (r.request().url().startsWith(URL_RX)) return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); externos.push(r.request().url()); return r.abort(); });
      await ctx.addInitScript(([f, u, pc]) => { if (!sessionStorage.getItem('ini')) { sessionStorage.setItem('ini', '1'); if (f === 'adm') (0, eval)('(' + u.fn + ')')(u); else localStorage.setItem('linha.instalado', '1'); if (pc) localStorage.setItem('linha.modelos', JSON.stringify(pc)); } },
        [ini, { url: URL_RX, grava: GRAVA, adms, fn: iniAdm.toString() }, pac]);
      const p = await ctx.newPage(); p.on('pageerror', e => erros.push(e.message)); p.on('dialog', d => d.accept());
      await p.goto(base); await p.waitForSelector('.mods2 .mod'); return { ctx, p };
    };
    const abre = async p => { await p.click('[data-m="chk"]'); await p.waitForFunction(() => window.VAC_RASCUNHO && document.querySelector('#ckCab,#ckVazio')); };
    const tenta = (p, fn, ...a) => p.evaluate(([f, a]) => { try { const r = window.VAC_RASCUNHO[f](...a); return { ok: true, r }; } catch (e) { return { erro: e.message }; } }, [fn, a]);
    const R = (p, fn, ...a) => p.evaluate(([f, a]) => window.VAC_RASCUNHO[f](...a), [fn, a]);

    // R1 · permissão
    const FN = [['editarItem', 'SEG-01', { crit: 'x' }], ['novoItem', 'LIM', { o: 'Pergunta nova' }], ['ativar', 'cil.item', 'SEG-01', false], ['novaCategoria', { id: 'ZZ', nome: 'Zona' }], ['editarCL', 'CLP-01', { nominal: '7' }], ['editarModelo', 'MOD-1', { nome: 'Outro' }], ['desfazer'], ['proposta'], ['limpar']];
    const fora = await novo('x', PAC, []); await abre(fora.p);
    for (const [f, ...a] of FN) assert.equal((await tenta(fora.p, f, ...a)).erro, 'Só o ADM edita', 'fora do ADM: ' + f);
    assert.equal(await fora.p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null); await fora.ctx.close();
    const retirado = await novo('adm', PAC, ['9999']); await abre(retirado.p);   // meta.adms não tem mais o 7001
    for (const [f, ...a] of FN) assert.equal((await tenta(retirado.p, f, ...a)).erro, 'Só o ADM edita', 'ADM retirado da lista: ' + f); await retirado.ctx.close();
    const sem = await novo('adm', null, ['7001']); await abre(sem.p);
    for (const [f, ...a] of FN) assert.equal((await tenta(sem.p, f, ...a)).erro, 'Receba os modelos da plataforma', 'sem oficial: ' + f);
    assert.deepEqual(await R(sem.p, 'ler'), { base: null, baseEm: '', mudancas: [] }); await sem.ctx.close();
    ok('R1 só o ADM do meta.adms edita; sem a oficial pede "Receba os modelos da plataforma"; nada é guardado');

    const A = await novo('adm', PAC, ['7001']), p = A.p; await abre(p);
    // R2 · edição de pergunta
    await R(p, 'editarItem', 'SEG-01', { crit: 'Critério novo', min: 8 });
    let L = (await R(p, 'ler')); assert.equal(L.base, 3); assert.equal(L.baseEm, '2026-12-18T10:00:00.000Z'); assert.equal(L.mudancas.length, 1);
    let m = L.mudancas[0]; assert.equal(m.alvo, 'cil.item'); assert.equal(m.ref, 'SEG-01'); assert.equal(m.tipo, 'item'); assert.deepEqual(m.campos, { crit: ['Critério SEG-01', 'Critério novo'], min: [5, 8] }); assert.ok(Date.parse(m.em));
    await R(p, 'editarItem', 'SEG-01', { crit: 'Critério mais novo' }); m = (await R(p, 'ler')).mudancas[0];
    assert.deepEqual(m.campos.crit, ['Critério SEG-01', 'Critério mais novo'], 'de continua o original, para é o último'); assert.equal((await R(p, 'ler')).mudancas.length, 1);
    await R(p, 'editarItem', 'SEG-01', { crit: 'Critério SEG-01' }); m = (await R(p, 'ler')).mudancas[0]; assert.deepEqual(Object.keys(m.campos), ['min'], 'voltar ao original tira o campo');
    await R(p, 'editarItem', 'SEG-01', { min: '5' }); assert.deepEqual((await R(p, 'ler')).mudancas, [], 'sem diferença nenhuma, a mudança some (5 e "5" são o mesmo valor)');
    await R(p, 'editarItem', 'LIM-01', { o: 'Limpar o coater por inteiro', como: 'Passo a passo novo', resp: 'Líder' }); assert.deepEqual(Object.keys((await R(p, 'ler')).mudancas[0].campos).sort(), ['como', 'o', 'resp'], 'pergunta da semente muda em tudo, menos código e categoria');
    await R(p, 'limpar');
    ok('R2 edição colapsa por pergunta (de original, para último); voltar ao original remove; pergunta da semente edita texto');

    // R3 · recusas
    for (const [id, c, rx] of [['SEG-01', { cat: 'LIM' }, /Código e categoria/], ['SEG-01', { id: 'XX-01' }, /Código e categoria/], ['LIM-101', { cat: 'SEG' }, /Código e categoria/], ['SEG-01', { naoExiste: 1 }, /não pode mudar/], ['NAO-99', { crit: 'x' }, /Pergunta não encontrada/], ['SEG-01', { chave: 'k' }, /não pode mudar/], ['SEG-01', {}, /Nada para mudar/]]) {
      const r = await tenta(p, 'editarItem', id, c); assert.match(r.erro || '', rx, JSON.stringify([id, c])); }
    assert.deepEqual((await R(p, 'ler')).mudancas, [], 'recusar não deixa rastro'); ok('R3 código, categoria e campo desconhecido recusados; pergunta inexistente recusada');

    // R4 · pergunta nova
    const k1 = await R(p, 'novoItem', 'LIM', { o: 'Conferir a vedação', como: 'Olhar', crit: 'Sem vazamento', resp: 'Operador', min: 4, nivel: 2, gmp: true });
    const k2 = await R(p, 'novoItem', 'LIM', { o: 'Outra pergunta nova', min: 3, nivel: 1 }); assert.match(k1, /^[\w.-]{6,60}$/); assert.notEqual(k1, k2);
    L = await R(p, 'ler'); m = L.mudancas[0]; assert.equal(m.alvo, 'cil.item'); assert.equal(m.tipo, 'novo'); assert.equal(m.chave, k1); assert.equal(m.ref, k1); assert.deepEqual(m.campos.cat, ['', 'LIM']); assert.deepEqual(m.campos.o, ['', 'Conferir a vedação']); assert.deepEqual(m.campos.min, ['', 4]);
    assert.ok(!('id' in m.campos), 'o código só é dado pela plataforma');
    await R(p, 'editarItem', k1, { crit: 'Sem gota' }); assert.deepEqual((await R(p, 'ler')).mudancas.find(x => x.chave === k1).campos.crit, ['', 'Sem gota'], 'editar pergunta ainda no rascunho troca o valor, sem de'); assert.equal((await R(p, 'ler')).mudancas.length, 2);
    for (const [c, f, rx] of [['XXX', { o: 'Pergunta' }, /Categoria não encontrada/], ['LIM', { o: 'ab' }, /Descreva a atividade/], ['LIM', {}, /Descreva a atividade/], ['LIM', { o: 'Pergunta', id: 'LIM-500' }, /não pode mudar/]]) assert.match((await tenta(p, 'novoItem', c, f)).erro || '', rx);
    assert.equal((await R(p, 'ler')).mudancas.length, 2); await R(p, 'limpar'); ok('R4 pergunta nova com chave estável e única, sem código; editável enquanto no rascunho');

    // R5 · ativar / desativar
    await R(p, 'ativar', 'cil.item', 'LIM-02', true); m = (await R(p, 'ler')).mudancas[0]; assert.equal(m.tipo, 'ativar'); assert.equal(m.ref, 'LIM-02');
    await R(p, 'ativar', 'cil.item', 'LIM-02', false); assert.deepEqual((await R(p, 'ler')).mudancas, [], 'voltar ao estado oficial remove');
    await R(p, 'ativar', 'cil.item', 'SEG-01', false); await R(p, 'ativar', 'cil.cl', 'CLP-02', true); await R(p, 'ativar', 'form.modelo', 'MOD-1', false);
    L = await R(p, 'ler'); assert.deepEqual(L.mudancas.map(x => [x.alvo, x.ref, x.tipo]), [['cil.item', 'SEG-01', 'desativar'], ['cil.cl', 'CLP-02', 'ativar'], ['form.modelo', 'MOD-1', 'desativar']]);
    await R(p, 'ativar', 'cil.item', 'SEG-01', false); assert.equal((await R(p, 'ler')).mudancas.length, 3, 'repetir não duplica');
    assert.match((await tenta(p, 'ativar', 'cil.item', 'NAO-99', false)).erro, /não encontrad/); assert.match((await tenta(p, 'ativar', 'cil.xx', 'A', false)).erro, /Alvo/);
    await R(p, 'limpar'); ok('R5 ativar/desativar por alvo; voltar ao estado oficial remove; não duplica');

    // R6 · categoria nova
    await R(p, 'novaCategoria', { id: 'ZYX', nome: '9 · Zona extra' }); m = (await R(p, 'ler')).mudancas[0]; assert.deepEqual([m.alvo, m.ref, m.tipo, m.campos], ['cil.cat', 'ZYX', 'novo', { nome: ['', '9 · Zona extra'] }]);
    for (const [c, rx] of [[{ id: 'ZYX', nome: 'Repetida' }, /já existe/], [{ id: 'SEG', nome: 'Repete a semente' }, /já existe/], [{ id: 'ab', nome: 'Minúscula' }, /2 a 4 letras/], [{ id: 'ABCDE', nome: 'Longa' }, /2 a 4 letras/], [{ id: 'ABC', nome: '  ' }, /nome/i]]) assert.match((await tenta(p, 'novaCategoria', c)).erro, rx);
    const kz = await R(p, 'novoItem', 'ZYX', { o: 'Pergunta na categoria nova' }); assert.ok(kz, 'pergunta nova pode usar a categoria que ainda está no rascunho'); await R(p, 'limpar'); ok('R6 categoria nova (2 a 4 letras), sem repetir; a pergunta nova já pode usá-la');

    // R7 · Center Line
    const kc = await R(p, 'editarCL', null, { parametro: 'Pressão do ar', nivel: 2, unidade: 'bar', nominal: '6', min: '5', max: '7' }); assert.match(kc, /^[\w.-]{6,60}$/);
    await R(p, 'editarCL', 'CLP-01', { nominal: '6,1', max: '6,5' }); L = await R(p, 'ler');
    assert.deepEqual(L.mudancas.map(x => [x.alvo, x.tipo]), [['cil.cl', 'novo'], ['cil.cl', 'item']]); assert.equal(L.mudancas[0].chave, kc); assert.deepEqual(L.mudancas[1].campos, { nominal: ['6', '6,1'] }, 'max igual ao oficial não entra');
    for (const [id, c, rx] of [['CLP-01', { id: 'X' }, /não pode mudar/], ['CLP-99', { nominal: '1' }, /não encontrado/]]) assert.match((await tenta(p, 'editarCL', id, c)).erro, rx);
    assert.match((await tenta(p, 'editarCL', null, { nivel: 1 })).erro, /parâmetro/i); assert.match((await tenta(p, 'editarCL', null, { parametro: 'X', nivel: 5 })).erro, /nível/i);
    await R(p, 'limpar'); ok('R7 Center Line novo (chave) e edição (só o que mudou); recusas');

    // R8 · modelo de formulário
    const km = await R(p, 'editarModelo', null, { nome: 'Limpeza do coater', tipo: 'limpeza', freq: 'dia', prazoDias: 1, tarefas: [{ id: 't1', txt: 'Limpar' }] }); assert.match(km, /^[\w.-]{2,40}$/);
    await R(p, 'editarModelo', 'MOD-1', { nome: 'Inspeção 5S semanal', tarefas: [{ id: 't1', txt: 'Piso limpo' }, { id: 't2', txt: 'Ferramentas', foto: true }] }); L = await R(p, 'ler');
    assert.deepEqual(L.mudancas.map(x => [x.alvo, x.tipo, x.ref]), [['form.modelo', 'novo', km], ['form.modelo', 'item', 'MOD-1']]); assert.deepEqual(L.mudancas[1].campos.nome, ['Inspeção 5S', 'Inspeção 5S semanal']);
    await R(p, 'editarModelo', 'MOD-1', { tarefas: [{ id: 't1', txt: 'Piso limpo' }] }); L = await R(p, 'ler'); assert.deepEqual(Object.keys(L.mudancas[1].campos), ['nome'], 'tarefas iguais às oficiais saem');
    for (const [id, c, rx] of [[null, { nome: 'Sem tarefas', tipo: '5s' }, /tarefa/i], [null, { tipo: '5s', tarefas: [{ id: 'a', txt: 'x' }] }, /nome/i], [null, { nome: 'Tipo ruim', tipo: 'xx', tarefas: [{ id: 'a', txt: 'x' }] }, /tipo/i], ['MOD-9', { nome: 'Z' }, /não encontrado/], ['MOD-1', { tipo: 'xx' }, /tipo/i], ['MOD-1', { id: 'N' }, /não pode mudar/]]) assert.match((await tenta(p, 'editarModelo', id, c)).erro, rx, JSON.stringify([id, c]));
    await R(p, 'limpar'); ok('R8 modelo de formulário novo (id único) e edição; recusas');

    // R9 · desfazer
    await R(p, 'editarItem', 'SEG-01', { crit: 'A' }); await R(p, 'ativar', 'cil.cl', 'CLP-02', true); const kd = await R(p, 'novoItem', 'LIM', { o: 'Pergunta do desfazer' }); await R(p, 'editarItem', 'SEG-01', { min: 9 });
    assert.deepEqual((await R(p, 'ler')).mudancas.map(x => x.ref), ['CLP-02', kd, 'SEG-01'], 'a última mexida vai para o fim');
    const d1 = await R(p, 'desfazer'); assert.equal(d1.ref, 'SEG-01'); assert.deepEqual((await R(p, 'ler')).mudancas.map(x => x.ref), ['CLP-02', kd]); assert.equal((await R(p, 'desfazer')).ref, kd); assert.equal((await R(p, 'desfazer')).ref, 'CLP-02');
    assert.equal(await R(p, 'desfazer'), null); assert.deepEqual((await R(p, 'ler')).mudancas, []); ok('R9 desfazer tira uma a uma, da mais recente; vazio devolve null');

    // R10 · sobrevive
    await R(p, 'editarItem', 'LIM-01', { crit: 'Salvo sem sinal' }); const antes = await R(p, 'ler');
    await p.context().setOffline(true); await R(p, 'editarItem', 'LIM-01', { min: 11 }); await p.context().setOffline(false);
    const salvo = await p.evaluate(() => JSON.parse(localStorage.getItem('linha.modelos.rascunho'))); assert.deepEqual(Object.keys(salvo).sort(), ['base', 'baseEm', 'mudancas']); assert.equal(salvo.mudancas[0].campos.min[1], 11);
    await p.reload(); await p.waitForSelector('.mods2 .mod'); await abre(p); const dep = await R(p, 'ler'); assert.deepEqual(dep.mudancas[0].campos.crit, antes.mudancas[0].campos.crit); assert.equal(dep.mudancas[0].campos.min[1], 11, 'recarregar não perde nada');
    await p.evaluate(m => localStorage.setItem('linha.modelos', JSON.stringify(m)), { ...PAC, id: 'pk2', rev: 4, geradoEm: '2026-12-19T10:00:00.000Z' });
    assert.equal((await R(p, 'ler')).base, 3, 'oficial nova não troca a base de um rascunho com mudanças'); assert.equal((await R(p, 'ler')).baseEm, '2026-12-18T10:00:00.000Z');
    await R(p, 'limpar'); assert.equal((await R(p, 'ler')).base, 4, 'sem mudanças, o rascunho parte da oficial atual'); ok('R10 sobrevive a recarregar e a ficar sem sinal; a base só muda com o rascunho vazio');

    // R11 · proposta
    assert.match((await tenta(p, 'proposta')).erro, /Nenhuma mudança/);
    await R(p, 'editarItem', 'LIM-01', { crit: 'Critério da proposta' }); await R(p, 'novoItem', 'LIM', { o: 'Pergunta da proposta', min: 4, nivel: 1 });
    const P1 = await R(p, 'proposta'); assert.deepEqual(Object.keys(P1).sort(), ['a', 'base', 'baseEm', 'geradoEm', 'id', 'mudancas', 'porId', 'v']);
    assert.equal(P1.a, 'linha-modelos-proposta'); assert.equal(P1.v, 1); assert.match(P1.id, /^[\w.-]{1,60}$/); assert.equal(P1.base, 4); assert.equal(P1.baseEm, '2026-12-19T10:00:00.000Z'); assert.equal(P1.porId, '7001'); assert.ok(Date.parse(P1.geradoEm)); assert.equal(P1.mudancas.length, 2);
    assert.ok(!/"por"|"nome"\s*:\s*"[A-Z][a-z]+ [A-Z]/.test(JSON.stringify(P1)), 'só o ID da pessoa, nenhum nome');
    assert.equal((await R(p, 'proposta')).id, P1.id, 'mesmo conteúdo, mesmo id (reenviar não duplica)'); await R(p, 'editarItem', 'LIM-01', { crit: 'Critério da proposta 2' }); assert.notEqual((await R(p, 'proposta')).id, P1.id, 'conteúdo novo, id novo');
    ok('R11 proposta linha-modelos-proposta v1: porId do ADM, base/baseEm da oficial, id estável por conteúdo');

    // R12 · limpar
    await R(p, 'limpar'); assert.equal(await p.evaluate(() => localStorage.getItem('linha.modelos.rascunho')), null); assert.deepEqual((await R(p, 'ler')).mudancas, []); ok('R12 limpar apaga o rascunho');
    assert.deepEqual(externos, [], 'nenhum pedido externo: ' + externos.join(' | ')); assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
