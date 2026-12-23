// Waste: mexer num item que saiu da base da pasta (WASTE-ITEM) e fechar mês que outra pessoa já fechou (WASTE-AVISO, caso 3).
// A base em memória faz o papel da base relida da pasta: o item é tirado dela entre abrir o formulário e salvar.
// Esperado: nada é gravado nem auditado (rev igual) e a pessoa lê o motivo certo. Dados fictícios (demonstração).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser; const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n + ': ' + e.message.slice(0, 500)); } };
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [], externos = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, r => { externos.push(r.request().url()); r.abort(); });
    page.on('pageerror', e => erros.push(e.message)); page.on('dialog', d => d.accept('Pessoa de teste'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1');
    await page.getByRole('heading', { name: 'Visão da linha' }).waitFor();
    await page.evaluate(() => { location.hash = '#/perdas'; });
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Waste');
    await f.waitForFunction(() => typeof B !== 'undefined' && B && B.rows && B.rows.length && ST.mode === 'teste');
    await f.evaluate(() => { localStorage.setItem('vac.user', localStorage.getItem('vac.user') || 'Pessoa de teste'); window.confirm = () => true; });
    const estado = () => f.evaluate(() => ({ rev: B.rev, audit: B.audit.length, ultima: (B.audit.at(-1) || {}).a, toast: document.getElementById('toast').textContent }));
    const ordem = await f.evaluate(() => B.rows.find(r => r.ordem).ordem);

    await caso('editar comentário que saiu da base: nada gravado nem auditado, com aviso', async () => {
      const id = await f.evaluate(o => { const id = 'c-teste-' + Date.now(); B.comments.push({ id, ordem: o, comp: '', tipo: 'causa provável', causa: '', sub: '', texto: 'antes', user: 'Outra pessoa', data: new Date().toISOString(), ativo: true }); return id; }, ordem);
      await f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
      await f.evaluate(id => { B.comments = B.comments.filter(c => c.id !== id); }, id);   // outra estação restaurou um backup sem ele
      const e0 = await estado(); await f.fill('#cmTxt', 'depois'); await f.click('#cmSave'); await f.waitForTimeout(300);
      const e1 = await estado();
      assert.equal(e1.rev, e0.rev, 'rev mudou: ' + JSON.stringify([e0, e1])); assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima);
      assert.match(e1.toast, /comentário não está mais na base/);
      assert.equal(await f.evaluate(id => B.comments.some(c => c.id === id), id), false);
    });
    await caso('excluir comentário que saiu da base: nada auditado, com aviso', async () => {
      const id = await f.evaluate(o => { const id = 'c-teste2-' + Date.now(); B.comments.push({ id, ordem: o, texto: 'x', user: 'Outra pessoa', data: new Date().toISOString(), ativo: true }); return id; }, ordem);
      await f.evaluate(id => { window.confirm = () => { B.comments = B.comments.filter(c => c.id !== id); return true; }; }, id);
      const e0 = await estado(); await f.evaluate(id => delComment(id), id); await f.waitForTimeout(300); const e1 = await estado();
      await f.evaluate(() => { window.confirm = () => true; });
      assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima); assert.match(e1.toast, /Nada foi excluído/);
    });
    await caso('editar ação que saiu da base: nada gravado nem auditado, com aviso', async () => {
      const id = await f.evaluate(o => { const id = 'a-teste-' + Date.now(); B.actions.push({ id, ordem: o, desc: 'ação velha', status: 'aberta', abertura: '2026-12-01', user: 'Outra pessoa' }); return id; }, ordem);
      await f.evaluate(({ o, id }) => { WAc.desvia = () => false; actionForm(id, o); }, { o: ordem, id }).catch(() => f.evaluate(({ o, id }) => actionForm(id, o), { o: ordem, id }));
      await f.waitForSelector('#acSave');
      await f.evaluate(id => { B.actions = B.actions.filter(a => a.id !== id); }, id);
      const e0 = await estado(); await f.fill('#acDesc', 'ação nova'); await f.click('#acSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima); assert.match(e1.toast, /ação não está mais na base/);
    });
    const per = await f.evaluate(() => buildExports().porMes[0].per);
    await caso('reabrir mês que outra pessoa já reabriu: nada auditado, com aviso', async () => {
      await f.evaluate(p => { B.closings = B.closings.filter(c => c.per !== p); window.prompt = () => 'motivo do teste'; }, per);
      const e0 = await estado(); await f.evaluate(p => reopenMonth(p), per); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima); assert.match(e1.toast, /não está mais fechado/);
    });
    await caso('fechar mês que outra pessoa já fechou: diz que já foi fechado, não que os números mudaram', async () => {
      await f.evaluate(p => { B.closings = B.closings.filter(c => c.per !== p);
        window.prompt = () => { B.closings.push({ per: p, v: 1, status: 'fechado', data: '2026-12-22T10:00:00Z', user: 'Outra pessoa' }); return ''; }; }, per);
      const e0 = await estado(); await f.evaluate(p => closeMonth(p), per); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima); assert.match(e1.toast, /já foi fechado por Outra pessoa/);
    });
    await caso('com o item na base, editar comentário continua gravando e auditando', async () => {
      const id = await f.evaluate(o => { const id = 'c-teste3-' + Date.now(); B.comments.push({ id, ordem: o, tipo: 'causa provável', texto: 'antes', user: 'Outra pessoa', data: new Date().toISOString(), ativo: true }); return id; }, ordem);
      await f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
      const e0 = await estado(); await f.fill('#cmTxt', 'depois'); await f.click('#cmSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit + 1); assert.equal(e1.ultima, 'Comentário editado');
      assert.equal(await f.evaluate(id => B.comments.find(c => c.id === id).texto, id), 'depois');
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-item-saiu');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
