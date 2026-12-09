// Plataforma 3.2.47 · MAN-PEND (pedido do responsável, 08/12/2026): "concluída com pendência" no celular vira OS nova ligada à de origem;
// Importações › 07 abre vários arquivos de uma vez. Dados fictícios (demonstração).
//  A1 · importação: cada ponto a corrigir vira uma OS aberta (tipo e prioridade pelo ponto), ligada à OS de origem (origem.dados.osOrigem);
//       reimportar não duplica; ponto de equipamento fora do cadastro não vira OS e avisa; prévia lista os pontos;
//  A2 · atendimento já importado que volta com ponto novo: só o ponto novo vira OS (a OS de origem não é reescrita);
//  A3 · apontamento em OS existente (osId) também cria os pontos, ligados a essa OS;
//  B1 · Importações › 07: vários arquivos de uma vez entram na caixa; arquivo inválido é listado pelo nome sem perder os outros; receber de novo não duplica.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
const ok = t => console.log('ok ' + t);
(async () => {
  const srv = http.createServer((q, r) => { if (/^\/(IMAGENS|Marca)\//.test(q.url)) { r.statusCode = 404; return r.end(); } r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r)); browser = await chromium.launch(require('./chromium.cjs')());
    const base = 'http://127.0.0.1:' + srv.address().port + '/', erros = [];
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept());
    await page.clock.setFixedTime(new Date('2026-11-10T10:00:00')); await page.goto(base + '?demo=1#/equip?rota=%23aba%3Dos');
    const f = await (await page.locator('iframe[title="Módulo Equipamentos"]').elementHandle({ timeout: 60000 })).contentFrame();
    await f.waitForSelector('.os-k', { timeout: 30000 });

    const pac = (o = {}) => ({ a: 'manutencao', v: 1, id: 'apP1', apId: 'apP1', eq: 'EQ03', eqn: 'Tullip', mf: '', mfn: '', parou: false, ini: '2026-11-10T08:00', fim: '2026-11-10T08:40', dur: 40, sint: 'Mola quebrada', causa: 'Fadiga', acao: 'Troca da mola',
      pecas: ['SKF-6204 · Rolamento · x2'], pecasT: [{ cod: 'SKF-6204', desc: 'Rolamento', qtd: 2 }], sit: 'concluida', comPend: true, motivoPend: '', tipo: 'corretiva', cond: 'equip', tec: 'João', tecId: '', obs: '', osId: '',
      pontos: [{ id: 'q1', eq: 'EQ03', tipo: 'emergencia', desc: 'Folga na guia lateral' }, { id: 'q2', eq: 'EQ05', tipo: 'melhoria', desc: 'Trocar sensor por modelo novo' }], ...o });
    const n = () => f.evaluate(() => Store.data.os.length);
    const n0 = await n();

    // ---------- A1 ----------
    const prev = await f.evaluate(P => EqImp.prevHtml(EqImp.plano(P)), pac()); assert.match(prev, /Pontos a corrigir → 2 OS nova/); assert.match(prev, /Folga na guia lateral/);
    const id = await f.evaluate(P => EqImp.aplicar(P), pac()); assert.match(id, /^OS-/);
    assert.equal(await n(), n0 + 3, 'OS de origem + 2 pontos');
    const pts = await f.evaluate(() => Store.data.os.filter(o => o.origem && /^celular:apP1:p/.test(o.origem.ref)).map(o => ({ ref: o.origem.ref, eq: o.equipamento, tipo: o.tipo, prio: o.prioridade, st: o.status, de: o.origem.dados.osOrigem, tit: o.titulo, resp: o.responsavel })));
    assert.equal(pts.length, 2); const p1 = pts.find(x => x.ref === 'celular:apP1:pq1'), p2 = pts.find(x => x.ref === 'celular:apP1:pq2');
    assert.deepEqual([p1.eq, p1.tipo, p1.prio, p1.st, p1.de], ['EQ03', 'corretiva', 'alta', 'aberta', id], 'emergência: corretiva de prioridade alta, ligada à origem'); assert.match(p1.tit, /Folga na guia lateral/);
    assert.deepEqual([p2.eq, p2.tipo, p2.prio, p2.st, p2.de], ['EQ05', 'melhoria', 'media', 'aberta', id]);
    const dados = await f.evaluate(i => Store.data.os.find(o => o.id === i).origem.dados, id); assert.deepEqual(dados.pecasT, [{ cod: 'SKF-6204', desc: 'Rolamento', qtd: 2 }]); assert.equal(dados.comPend, true);
    assert.equal(await f.evaluate(P => EqImp.aplicar(P), pac()), id, 'reimportar devolve a mesma OS'); assert.equal(await n(), n0 + 3, 'reimportar não duplica nem a origem nem os pontos');
    const pl = await f.evaluate(P => { const X = EqImp.plano(P); return { ja: !!X.ja, falta: EqImp.faltaPts(X).length }; }, pac()); assert.deepEqual(pl, { ja: true, falta: 0 });
    // equipamento fora do cadastro
    const pX = pac({ id: 'apP9', apId: 'apP9', pontos: [{ id: 'z1', eq: 'EQ99', tipo: 'corretiva', desc: 'Ponto sem cadastro' }, { id: 'z2', eq: 'EQ03', tipo: 'corretiva', desc: 'Ponto bom' }] });
    const av = await f.evaluate(P => EqImp.plano(P).av.join(' | '), pX); assert.match(av, /EQ99.*não está no cadastro/);
    await f.evaluate(P => EqImp.aplicar(P), pX); assert.equal(await f.evaluate(() => Store.data.os.filter(o => o.origem && /^celular:apP9:p/.test(o.origem.ref)).map(o => o.origem.ref).join()), 'celular:apP9:pz2', 'só o ponto com equipamento do cadastro vira OS');
    ok('A1: cada ponto vira OS aberta ligada à origem (tipo/prioridade pelo ponto); reimportar não duplica; ponto sem equipamento no cadastro avisa e não vira OS; prévia lista os pontos');

    // ---------- A2 · já importado, ponto novo ----------
    const antes = await f.evaluate(i => JSON.stringify(Store.data.os.find(o => o.id === i)), id), n2 = await n(), P3 = pac({ pontos: [...pac().pontos, { id: 'q3', eq: 'EQ03', tipo: 'corretiva', desc: 'Parafuso frouxo' }] });
    assert.deepEqual(await f.evaluate(P => EqImp.faltaPts(EqImp.plano(P)).map(q => q.pt.id), P3), ['q3'], 'só o ponto novo falta');
    assert.equal(await f.evaluate(P => EqImp.aplicar(P), P3), id, 'devolve a OS de origem'); assert.equal(await n(), n2 + 1, 'só o ponto novo virou OS');
    assert.equal(await f.evaluate(i => JSON.stringify(Store.data.os.find(o => o.id === i)), id), antes, 'a OS de origem não é reescrita');
    assert.equal(await f.evaluate(P => EqImp.aplicar(P), P3), id); assert.equal(await n(), n2 + 1, 'de novo: nada a criar');
    ok('A2: atendimento já importado com ponto novo cria só o ponto novo, sem reescrever a OS de origem');

    // ---------- A3 · apontamento em OS existente ----------
    const n3 = await n();
    const idC = await f.evaluate(P => EqImp.aplicar(P), pac({ id: 'apP3', apId: 'apP3', osId: 'OS-T-0091', pontos: [{ id: 'r1', eq: 'EQ03', tipo: 'corretiva', desc: 'Lubrificar corrente' }] }));
    assert.equal(idC, 'OS-T-0091'); assert.equal(await n(), n3 + 1, 'só o ponto vira OS nova');
    assert.equal(await f.evaluate(() => Store.data.os.find(o => o.origem && o.origem.ref === 'celular:apP3:pr1').origem.dados.osOrigem), 'OS-T-0091');
    ok('A3: apontamento em OS existente também cria os pontos, ligados a ela');
    // A correção e o atendimento de origem podem chegar em qualquer ordem.
    for (const ordem of ['pai', 'filho']) {
      const pai = pac({ id: ordem, apId: ordem, pontos: [{ id: 'folga', eq: 'EQ03', tipo: 'corretiva', desc: 'Apertar guia' }] });
      const filho = pac({ id: ordem + '2', apId: ordem + '2', pontoOrigem: { atendimento: ordem, ponto: 'folga' }, comPend: false, pontos: [] });
      const antes = await n();
      const r = await f.evaluate(({ pai, filho, ordem }) => {
        const importar = P => EqImp.gravar(P).id;
        const aberto = { ...filho, fim: '', sit: 'pendente', motivoPend: 'peca' };
        if (ordem === 'filho') importar(aberto);
        const id = importar(pai);
        const p = importar(filho);
        if (importar(filho) !== p) throw new Error('O reenvio mudou a OS');
        const o = Store.data.os.find(x => x.id === p);
        return { pai: id, origem: o.origem.dados.osOrigem, status: o.status, apontamentos: o.apontamentos.length };
      }, { pai, filho, ordem });
      assert.equal(await n(), antes + 2);
      assert.deepEqual(r, { pai: r.pai, origem: r.pai, status: 'concluída', apontamentos: 1 });
    }
    const parcial = await f.evaluate(P => {
      vacCelCaixa.receber(P);
      EqImp.caixa();
      const i = vacCelCaixa.lista('mm').find(x => x.p.id === P.id);
      document.querySelector('[data-cxg="' + i.k + '"]').click();
      const salvo = vacCelCaixa.lista('mm').find(x => x.k === i.k);
      return { st: salvo.st, erros: salvo.erros, ref: salvo.ref, podeTentar: !document.querySelector('[data-cxg="' + i.k + '"]').disabled };
    }, pX);
    assert.equal(parcial.st, 'erro'); assert.match(parcial.erros.join(' '), /EQ99/); assert.ok(parcial.ref); assert.equal(parcial.podeTentar, true);
    const recuperado = await f.evaluate(id => {
      eqs().push({ codigo: 'EQ99', nome: 'Equipamento cadastrado depois' });
      const i = vacCelCaixa.lista('mm').find(x => x.p.id === id);
      const antes = Store.data.os.length;
      document.querySelector('[data-cxg="' + i.k + '"]').click();
      const salvo = vacCelCaixa.lista('mm').find(x => x.k === i.k);
      return { st: salvo.st, erros: salvo.erros, ref: salvo.ref, novos: Store.data.os.length - antes };
    }, pX.id);
    assert.deepEqual(recuperado, { st: 'gravado', erros: null, ref: parcial.ref, novos: 1 });
    ok('Conciliação com chegada em qualquer ordem e retomada da importação parcial sem duplicar OS');
    assert.deepEqual(erros, [], 'sem erro de JavaScript na Equipamentos');

    // ---------- B1 · vários arquivos de uma vez ----------
    const adm0 = await browser.newPage({ viewport: { width: 1440, height: 1000 } }); adm0.on('pageerror', e => erros.push(e.message)); adm0.on('dialog', d => d.accept());
    await adm0.clock.setFixedTime(new Date('2026-12-07T15:00:00-03:00')); await adm0.goto(base + '?demo=1'); await adm0.getByRole('heading', { name: 'Visão da linha' }).waitFor({ timeout: 60000 });
    await adm0.evaluate(() => { location.hash = '#/importacoes'; }); await adm0.locator('.import-row').first().waitFor();
    await adm0.locator('.import-row', { hasText: 'Importação via celular' }).getByRole('button').click();
    const adm = await (await adm0.locator('iframe[title="Módulo Administração"]').elementHandle({ timeout: 60000 })).contentFrame();
    await adm.waitForSelector('#impCel', { timeout: 30000 }); await adm.evaluate(() => localStorage.removeItem(vacCelCaixa.chave()));
    assert.equal(await adm.getAttribute('#icArq', 'multiple'), '', 'o seletor aceita vários arquivos');
    const arq = (nome, o) => ({ name: nome, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(o)) });
    const m1 = { a: 'manutencao', v: 1, id: 'm1', apId: 'm1', eq: 'EQ01', ini: '2026-12-07T08:00', fim: '2026-12-07T08:30', sint: 'a', sit: 'concluida', tec: 'Ana' }, m2 = { ...m1, id: 'm2', apId: 'm2', sint: 'b' };
    await adm.setInputFiles('#icArq', [arq('a.mm.json', m1), arq('quebrado.json', { a: 'linha-dados', mt: [], mm: [] }), arq('b.mm.json', m2)]);
    await adm.waitForSelector('#icOk'); const tx = await adm.locator('#icOk').innerText();
    assert.match(tx, /Recebidos 2 de 3 arquivos/); assert.match(tx, /2 atendimento\(s\) · 2 novo\(s\)/); assert.match(tx, /Não entraram \(1\)[\s\S]*quebrado\.json/);
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2, 'os dois válidos estão na caixa');
    await adm.setInputFiles('#icArq', [arq('a.mm.json', m1), arq('b.mm.json', m2)]); await adm.waitForFunction(() => /2 já estava/.test((document.getElementById('icOk') || {}).innerText || ''));
    assert.equal(await adm.locator('#icTab tr[data-k]').count(), 2, 'receber de novo não duplica');
    await adm.setInputFiles('#icArq', [arq('x.json', { a: 'linha-dados' }), arq('y.json', { a: 'outro' })]); await adm.waitForSelector('#icBad');
    assert.match(await adm.locator('#icOk').innerText(), /Nenhum arquivo foi recebido[\s\S]*x\.json[\s\S]*y\.json/);
    ok('B1: Importações › 07 abre vários arquivos; inválido é listado pelo nome; receber de novo não duplica; nada recebido avisa');
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
