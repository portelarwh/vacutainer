// Checklist e formulários · fase 1 · Task 4: análise e aprovação de proposta de modelos (ModProp). Demonstração, dados fictícios.
// Prova: estados ok/conflito/repetida/ausente/invalida; aprovar sobe rev 1× e grava a proposta; reaprovar não duplica nem sobe rev;
// dois ADMs criando pergunta na mesma categoria ficam com códigos distintos e a mesma chave cria uma só; conflito nunca sobrescreve sem escolha;
// desativar não apaga; execução concluída não muda; base mais nova e proposta malformada dão erro sem gravar; sem permissão não grava.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const ok = m => console.log('ok ' + m);
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-12-02T10:00:00'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/linha');
    const f = await (await page.locator('iframe[title="Módulo Linha 360°"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('#ficha'); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });
    await f.evaluate(() => {
      window.P_ = (id, mud, base = 0, baseEm = '2026-12-02T01:00:00.000Z') => ({ a: 'linha-modelos-proposta', v: 1, id, base, baseEm, geradoEm: '2026-12-02T09:30:00.000Z', porId: 'ADM', mudancas: mud });
      window.S_ = () => { const C = Store.data.cil || {}; return { rev: C.rev || 0, props: (C.propostas || []).slice(), n: cilItens(null, true).length, hist: (C.historico || []).length }; };
    });
    const novoItem = (chave, cat, o) => ({ alvo: 'cil.item', tipo: 'novo', ref: chave, chave, em: '2026-12-02T09:40:00.000Z', campos: { cat: [null, cat], o: [null, o], como: [null, 'Como'], crit: [null, 'Critério'], resp: [null, 'Operador'], min: [null, 4], nivel: [null, 1], gmp: [null, false] } });

    // A · aprovar: tudo ok → rev 1, proposta gravada, itens/categorias/CL/modelo aplicados, histórico
    const a = await f.evaluate(([ni]) => {
      const lim1 = cilItens(null, true).find(i => i.id === 'LIM-01'), antes = S_();
      const P = P_('PA', [
        { alvo: 'cil.item', tipo: 'item', ref: 'LIM-01', campos: { min: [lim1.min, lim1.min + 3], o: [lim1.o, 'Texto novo da pergunta'] } },
        ni,
        { alvo: 'cil.item', tipo: 'desativar', ref: 'INS-01', campos: { ativo: [true, false] } },
        { alvo: 'cil.cat', tipo: 'novo', ref: 'YY', campos: { nome: [null, '9 · Categoria Y'] } },
        { alvo: 'cil.cl', tipo: 'novo', ref: 'ch-cl-1', chave: 'ch-cl-1', campos: { nivel: [null, 1], parametro: [null, 'Temperatura do banho'], unidade: [null, '°C'], nominal: [null, '60'], min: [null, '55'], max: [null, '65'] } },
        { alvo: 'form.modelo', tipo: 'novo', ref: 'MOD-A', campos: { nome: [null, 'Inspeção 5S'], tipo: [null, '5s'], freq: [null, 'semana'], prazoDias: [null, 7], tarefas: [null, [{ id: 't1', txt: 'Piso limpo' }]], ativo: [null, true] } }]);
      const A = ModProp.analisar(P), r = ModProp.aplicar(P, {}), dep = S_(), C = Store.data.cil;
      const l1 = cilItens(null, true).find(i => i.id === 'LIM-01'), novo = cilItens(null, true).find(i => i.chave === 'k1'), cl = cilCL(null, true).find(c => c.chave === 'ch-cl-1');
      const h = C.historico.slice(-1)[0];
      return { antes, estados: A.linhas.map(l => l.estado), repetida: A.repetida, r, dep, minOk: l1.min === lim1.min + 3, oOk: l1.o === 'Texto novo da pergunta', novoId: novo && novo.id, novoPor: novo && novo.criadoPorId,
        ins: cilItens(null, true).find(i => i.id === 'INS-01').ativo, cat: cilCats().find(c => c.id === 'YY'), cl: cl && [cl.id, cl.parametro, cl.min], mod: modelosFormLista().map(m => [m.id, m.nome, m.tarefas.length]), h: [h.tipo, h.alvo, h.propostoPorId, !!h.porId], sv: Store.data.schemaVersion };
    }, [novoItem('k1', 'LIM', 'Pergunta nova da proposta A')]);
    assert.deepEqual(a.estados, ['ok', 'ok', 'ok', 'ok', 'ok', 'ok']); assert.equal(a.repetida, false);
    assert.deepEqual(a.r, { rev: 1, aplicadas: 6, recusadas: 0, repetida: false }); assert.equal(a.dep.rev, 1); assert.deepEqual(a.dep.props, ['PA']); assert.equal(a.dep.n, a.antes.n + 1);
    assert.equal(a.minOk, true); assert.equal(a.oOk, true); assert.equal(a.novoId, 'LIM-101'); assert.equal(a.novoPor, 'ADM'); assert.equal(a.ins, false, 'desativar não apaga');
    assert.equal(a.cat.nome, '9 · Categoria Y'); assert.deepEqual(a.cl, ['CLP-101', 'Temperatura do banho', '55']); assert.deepEqual(a.mod, [['MOD-A', 'Inspeção 5S', 1]]);
    assert.deepEqual(a.h, ['modelo', 'PA', 'ADM', true]); assert.equal(a.sv, 1, 'schemaVersion não muda');
    ok('A aprovar proposta: itens, categoria, Center Line (CLP-101), modelo; rev 1; desativar não apaga; histórico tipo modelo');

    // B · reaprovar a mesma proposta: não duplica nem sobe rev
    const b = await f.evaluate(([ni]) => { const antes = S_(), P = P_('PA', [ni]), A = ModProp.analisar(P), r = ModProp.aplicar(P, {}); return { antes, A: A.repetida, r, dep: S_() }; }, [novoItem('k1', 'LIM', 'Pergunta nova da proposta A')]);
    assert.equal(b.A, true); assert.deepEqual(b.r, { rev: 1, aplicadas: 0, recusadas: 0, repetida: true }); assert.deepEqual(b.dep, b.antes);
    ok('B reaprovar a mesma proposta: repetida, sem duplicar e sem subir rev');

    // C · dois ADMs na mesma categoria: códigos distintos; mesma chave cria uma só
    const c = await f.evaluate(([n2, n3, n3b]) => { ModProp.aplicar(P_('PB', [n2]), {}); ModProp.aplicar(P_('PC', [n3]), {});
      const antes = S_(), A = ModProp.analisar(P_('PD', [n3b])); ModProp.aplicar(P_('PD', [n3b]), {}); const T = cilItens(null, true);
      return { b: T.find(i => i.chave === 'k2').id, c: T.find(i => i.chave === 'k3').id, estado: A.linhas[0].estado, n: S_().n - antes.n, rev: S_().rev, props: S_().props, unicos: new Set(T.map(i => i.id)).size === T.length };
    }, [novoItem('k2', 'SEG', 'Pergunta do ADM 1'), novoItem('k3', 'SEG', 'Pergunta do ADM 2'), novoItem('k3', 'SEG', 'Pergunta do ADM 2 reenviada')]);
    assert.deepEqual([c.b, c.c], ['SEG-101', 'SEG-102']); assert.equal(c.estado, 'repetida', 'mesma chave: já aplicada'); assert.equal(c.n, 0); assert.equal(c.unicos, true); assert.equal(c.rev, 3);
    ok('C duas propostas na mesma categoria: SEG-101 e SEG-102; a mesma chave reenviada não cria outra');

    // D · conflito: pergunta alterada na plataforma depois da base nunca é sobrescrita sem escolha
    const d = await f.evaluate(() => {
      applyOp(Store.data, { k: 'cil', t: 'item', it: { id: 'LIM-03', min: 40, atualizadoEm: '2026-12-02T12:00:00.000Z', atualizadoPorId: 'PLAT' } });
      const m = [{ alvo: 'cil.item', tipo: 'item', ref: 'LIM-03', campos: { min: [5, 9] } }], P = P_('PE', m, 3, '2026-12-02T11:00:00.000Z'), A = ModProp.analisar(P), antes = S_();
      const r0 = ModProp.aplicar(P, {}), v0 = cilItens(null, true).find(i => i.id === 'LIM-03').min, d0 = S_();
      const r1 = ModProp.aplicar(P, { 0: 'recusar' }), v1 = cilItens(null, true).find(i => i.id === 'LIM-03').min;
      const r2 = ModProp.aplicar(P, { 0: 'aceitar' }), v2 = cilItens(null, true).find(i => i.id === 'LIM-03').min, d2 = S_();
      return { estado: A.linhas[0].estado, atual: A.linhas[0].atual, r0, v0, same0: JSON.stringify(d0) === JSON.stringify(antes), r1, v1, r2, v2, props: d2.props, rev: d2.rev };
    });
    assert.equal(d.estado, 'conflito'); assert.deepEqual(d.atual, { min: 40 }); assert.deepEqual(d.r0, { rev: 3, aplicadas: 0, recusadas: 1, repetida: false }); assert.equal(d.v0, 40); assert.equal(d.same0, true, 'sem escolha nada é gravado');
    assert.equal(d.r1.aplicadas, 0); assert.equal(d.v1, 40); assert.equal(d.r2.aplicadas, 1); assert.equal(d.v2, 9); assert.ok(d.props.includes('PE')); assert.equal(d.rev, 4);
    ok('D conflito: sem escolha ou "recusar" mantém a plataforma; "aceitar" aplica; proposta toda recusada não é gravada');

    // E · ausente, inválida, categoria da semente
    const e = await f.evaluate(() => {
      const P = P_('PF', [{ alvo: 'cil.item', tipo: 'item', ref: 'NAO-99', campos: { min: [1, 2] } }, { alvo: 'cil.cat', tipo: 'item', ref: 'LIM', campos: { nome: ['x', 'y'] } },
        { alvo: 'cil.item', tipo: 'item', ref: 'LIM-04', campos: { min: [5, 9999] } }, { alvo: 'xx.yy', tipo: 'item', ref: 'a', campos: {} }, { alvo: 'cil.item', tipo: 'item', ref: 'LIM-05', campos: { min: [5, 6] } }], 4);
      const A = ModProp.analisar(P), antes = S_(), r = ModProp.aplicar(P, {});
      return { estados: A.linhas.map(l => l.estado), r, min05: cilItens(null, true).find(i => i.id === 'LIM-05').min, min04: cilItens(null, true).find(i => i.id === 'LIM-04').min, rev: S_().rev, antes: antes.rev };
    });
    assert.deepEqual(e.estados, ['ausente', 'invalida', 'invalida', 'invalida', 'ok']); assert.equal(e.r.aplicadas, 1); assert.equal(e.r.recusadas, 4); assert.equal(e.min05, 6); assert.notEqual(e.min04, 9999); assert.equal(e.rev, e.antes + 1);
    ok('E alvo ausente, categoria da semente, valor inválido e alvo desconhecido ficam de fora; o resto entra');

    // F · execução concluída guarda o catálogo instantâneo
    const g = await f.evaluate(() => {
      const itens = cilItens(), ex = { id: 'EX-T4', nivel: 1, dia: '2026-12-02', turno: '3', status: 'concluida', inicio: '2026-12-02T08:00', fim: '2026-12-02T09:00', equipe: 3, itens: {}, cl: {}, catalogo: itens.filter(i => +i.nivel <= 1).map(i => ({ ...i })) };
      for (const i of ex.catalogo) ex.itens[i.id] = { v: 'ok' }; Store.data.cil.execucoes.push(ex);
      const antes = JSON.stringify(cilResumo(ex)), id = ex.catalogo[0].id;
      ModProp.aplicar(P_('PG', [{ alvo: 'cil.item', tipo: 'desativar', ref: id, campos: { ativo: [true, false] } }], S_().rev, '2026-12-02T09:00:00.000Z'), {});
      return { igual: antes === JSON.stringify(cilResumo(Store.data.cil.execucoes.find(x => x.id === 'EX-T4'))), ativo: cilItens(null, true).find(i => i.id === id).ativo };
    });
    assert.equal(g.igual, true); assert.equal(g.ativo, false); ok('F execução concluída não muda ao desativar a pergunta pela proposta');

    // G · erros: base mais nova, malformada; nada é gravado
    const h = await f.evaluate(() => { const antes = JSON.stringify(S_()), E = [];
      for (const P of [P_('PH', [], 999), { a: 'outra' }, { ...P_('PI', []), mudancas: 'x' }, { ...P_('PJ', []), id: '' }, null]) { try { ModProp.analisar(P); E.push('sem erro'); } catch (er) { E.push(er.message); } try { ModProp.aplicar(P, {}); E.push('sem erro'); } catch (er) { E.push('ap'); } }
      return { E, same: JSON.stringify(S_()) === antes }; });
    assert.ok(h.E.every((x, i) => i % 2 ? x === 'ap' : x !== 'sem erro'), h.E.join(' | ')); assert.match(h.E[0], /mais nova/); assert.equal(h.same, true);
    ok('G base mais nova que a plataforma e proposta malformada dão erro e não gravam');

    // H · sem permissão configurar
    const i = await f.evaluate(() => { const orig = window.vacPodeAqui; window.vacPodeAqui = fn => fn !== 'configurar'; try { const antes = JSON.stringify(S_()), r = ModProp.aplicar(P_('PK', [{ alvo: 'cil.item', tipo: 'item', ref: 'LIM-06', campos: { min: [5, 8] } }], S_().rev, '2026-12-02T09:00:00.000Z'), {}); return { r, same: JSON.stringify(S_()) === antes }; } finally { window.vacPodeAqui = orig; } });
    assert.equal(i.r, false); assert.equal(i.same, true); ok('H sem permissão configurar: recusa e não grava');
    assert.deepEqual(erros, [], 'sem erro de JavaScript: ' + erros.join(' | '));
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
