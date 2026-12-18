// Checklist e formulários · fase 1 · Task 2: modelo de formulário como dado aditivo da Linha 360° (lista "modelosForm").
// Demonstração, dados fictícios. Prova: a lista só nasce na 1ª operação; {k:'form',t:'modelo'} é idempotente por id e mescla;
// schemaVersion e "formularios" (emitidos) não mudam; a operação antiga {k:'form',it} segue; modelo inválido é ignorado; nada se apaga.
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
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
    await f.waitForSelector('#ficha');
    await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 });

    const r = await f.evaluate(() => {
      const D = Store.data, sv = D.schemaVersion, nForm0 = (D.formularios || []).length, antes = JSON.stringify(D.formularios || []);
      const nasc0 = D.modelosForm === undefined, lista0 = modelosFormLista().length;
      const base = { id: 'MOD-LIM-1', nome: 'Limpeza do coater', tipo: 'limpeza', freq: 'dia', prazoDias: 1, tarefas: [{ id: 't1', txt: 'Limpar a calha' }, { id: 't2', txt: 'Conferir o piso', foto: true }], ativo: true, atualizadoEm: '2026-12-02T10:00:00Z', atualizadoPorId: 'ADM' };
      applyOp(D, { k: 'form', t: 'modelo', it: base });
      applyOp(D, { k: 'form', t: 'modelo', it: base });                                                        // idempotente
      const um = modelosFormLista().length;
      applyOp(D, { k: 'form', t: 'modelo', it: { id: 'MOD-LIM-1', nome: 'Limpeza do coater (v2)', ativo: false } });   // mescla; desativa
      const m = modelosFormLista().find(x => x.id === 'MOD-LIM-1');
      const invalidos = [{ nome: 'sem id', tipo: 'limpeza', tarefas: [] }, { id: 'MOD-X', tipo: 'limpeza', tarefas: [] }, { id: 'MOD-X', nome: 'tipo ruim', tipo: 'inexistente', tarefas: [] },
        { id: 'MOD-X', nome: 'tarefa sem id', tipo: '5s', tarefas: [{ txt: 'sem id' }] }, { id: 'MOD-X', nome: 'freq ruim', tipo: '5s', freq: 'ano', tarefas: [] }, { id: 'a b', nome: 'id ruim', tipo: '5s', tarefas: [] }];
      for (const it of invalidos) applyOp(D, { k: 'form', t: 'modelo', it });
      const dois = modelosFormLista().length;
      applyOp(D, { k: 'form', t: 'modelo', it: { id: 'MOD-5S-1', nome: 'Inspeção 5S', tipo: '5s', freq: 'semana', tarefas: [], ativo: true } });
      // operação antiga de formulário emitido continua igual
      applyOp(D, { k: 'form', it: { id: 'FRM-TESTE-1', tipo: 'checklist', titulo: 'Emitido', status: 'aberto', ativo: true, tarefas: [] } });
      return { nasc0, lista0, um, nome: m.nome, ativo: m.ativo, tarefas: m.tarefas.length, tipo: m.tipo, dois, tres: modelosFormLista().length, sv: D.schemaVersion === sv, nForm0, nForm1: D.formularios.length,
        emitidosIntactos: JSON.stringify(D.formularios.slice(0, nForm0)) === antes, validar: validarBase(D) };
    });
    assert.equal(r.nasc0, true, 'a lista não existe antes da 1ª operação'); assert.equal(r.lista0, 0);
    assert.equal(r.um, 1, 'idempotente por id'); assert.equal(r.nome, 'Limpeza do coater (v2)'); assert.equal(r.ativo, false); assert.equal(r.tarefas, 2, 'mescla: mantém as tarefas'); assert.equal(r.tipo, 'limpeza');
    assert.equal(r.dois, 1, 'modelo inválido é ignorado'); assert.equal(r.tres, 2);
    assert.equal(r.sv, true, 'schemaVersion não muda'); assert.equal(r.nForm1, r.nForm0 + 1, '{k:"form",it} antigo cria o formulário emitido'); assert.equal(r.emitidosIntactos, true);
    assert.deepEqual(r.validar, [], 'validarBase aceita a base com modelosForm');
    const ruim = await f.evaluate(() => { const D = clone(Store.data); D.modelosForm = {}; return validarBase(D); });
    assert.ok(ruim.some(x => /modelosForm/.test(x)), 'modelosForm que não é lista é recusado: ' + ruim);
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    console.log('ok modelo de formulário: nasce na 1ª operação, idempotente, mescla, inválidos ignorados, emitidos e schemaVersion intactos');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
