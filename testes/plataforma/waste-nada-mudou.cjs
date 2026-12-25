// Waste (WASTE-NADA-MUDOU, 23/12/2026): Salvar na edição de um comentário ou de uma ação sem mudar nada respondia como gravado e auditava
// "Comentário editado"/"Ação editada" com o histórico de uma versão igual. Esperado: avisar que nada mudou, sem gravar (rev igual), sem
// auditar e sem histórico novo. Com uma mudança de verdade, grava e audita como antes. Dados fictícios (demonstração).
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

    const cm = async () => f.evaluate(o => { const id = 'c-nada-' + Date.now(); B.comments.push({ id, ordem: o, comp: '', tipo: 'causa provável', causa: '', sub: '', texto: 'igual', user: 'Outra pessoa', data: '2026-11-15T12:00:00.000Z', ativo: true }); return id; }, ordem);
    await caso('editar comentário e salvar sem mudar nada: avisa, não grava nem audita', async () => {
      const id = await cm(); await f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
      const e0 = await estado(); await f.click('#cmSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.rev, e0.rev, 'gravou: ' + JSON.stringify([e0, e1])); assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima);
      assert.match(e1.toast, /nada mudou/i); assert.equal(await f.evaluate(id => (B.comments.find(c => c.id === id).hist || []).length, id), 0, 'histórico novo');
      assert.equal(await f.evaluate(() => $('#mForm').classList.contains('on')), false, 'o formulário ficou aberto');
    });
    await caso('editar comentário mudando o texto: grava e audita', async () => {
      const id = await cm(); await f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
      const e0 = await estado(); await f.fill('#cmTxt', 'mudou'); await f.click('#cmSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit + 1); assert.equal(e1.ultima, 'Comentário editado'); assert.equal(await f.evaluate(id => B.comments.find(c => c.id === id).texto, id), 'mudou');
    });
    const ac = async () => f.evaluate(o => { const id = 'a-nada-' + Date.now(); B.actions.push({ id, ordem: o, comp: '', desc: 'Ação igual', causa: '', status: 'aberta', resp: '', area: '', prazo: '', conclusao: '', econ: null, pri: 'média', obs: '', abertura: '2026-11-15', user: 'Outra pessoa' }); return id; }, ordem);
    await caso('editar ação e salvar sem mudar nada: avisa, não grava nem audita', async () => {
      const id = await ac(); await f.evaluate(({ o, id }) => actionForm(id, o), { o: ordem, id });
      const e0 = await estado(); await f.click('#acSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.rev, e0.rev, 'gravou: ' + JSON.stringify([e0, e1])); assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima);
      assert.match(e1.toast, /nada mudou/i); assert.equal(await f.evaluate(id => (B.actions.find(a => a.id === id).hist || []).length, id), 0, 'histórico novo');
    });
    await caso('editar ação mudando a descrição: grava e audita', async () => {
      const id = await ac(); await f.evaluate(({ o, id }) => actionForm(id, o), { o: ordem, id });
      const e0 = await estado(); await f.fill('#acDesc', 'Ação mudada'); await f.click('#acSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(e1.audit, e0.audit + 1); assert.equal(e1.ultima, 'Ação editada');
    });
    // WASTE-SALVAR-VIU (juiz do #396): abro com V0, outra estação muda para V1, Salvar sem mexer não grava V0 por cima
    const outraEstacao = (lista, id, campo, val) => f.evaluate(({ lista, id, campo, val }) => { const n = JSON.parse(JSON.stringify(B)); n[lista].find(x => x.id === id)[campo] = val; B = fixBase(n); }, { lista, id, campo, val });
    await caso('comentário aberto com V0, outra estação muda para V1, Salvar sem mexer: fica V1, nada é gravado', async () => {
      const id = await cm(); await f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
      await outraEstacao('comments', id, 'texto', 'V1 de outra estação'); const e0 = await estado();
      await f.click('#cmSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(await f.evaluate(id => B.comments.find(c => c.id === id).texto, id), 'V1 de outra estação', 'gravou o texto antigo por cima');
      assert.equal(e1.rev, e0.rev, 'gravou'); assert.match(e1.toast, /nada mudou/i);
    });
    await caso('ação aberta com V0, outra estação muda para V1, Salvar sem mexer: fica V1, nada é gravado', async () => {
      const id = await ac(); await f.evaluate(({ o, id }) => actionForm(id, o), { o: ordem, id });
      await outraEstacao('actions', id, 'desc', 'V1 de outra estação'); const e0 = await estado();
      await f.click('#acSave'); await f.waitForTimeout(300); const e1 = await estado();
      assert.equal(await f.evaluate(id => B.actions.find(a => a.id === id).desc, id), 'V1 de outra estação', 'gravou a descrição antiga por cima');
      assert.equal(e1.rev, e0.rev, 'gravou'); assert.match(e1.toast, /nada mudou/i);
    });
    // Configuração: os quatro botões de salvar
    for (const [bt, campo, val] of [['btnSaveCfg', 'thPiso', '77'], ['btnSaveAlias', 'cfgAlias', null], ['btnSaveTipos', 'cfgTipos', '4001 = material (teste)'], ['btnSaveCausas', 'cfgCausas', 'Máquina: ajuste; quebra (teste)']]) {
      const clica = async () => { await f.evaluate(b => { document.getElementById('toast').textContent = ''; $('#' + b).click(); }, bt); await f.waitForFunction(() => document.getElementById('toast').textContent && !ST.gravando); };
      await caso('Configuração (' + bt + '): Salvar sem mudar nada avisa, não grava nem audita', async () => {
        await f.evaluate(() => { showTab('config'); renderConfig(); }); const c0 = await f.evaluate(() => JSON.stringify(B.config)), e0 = await estado(); await clica(); const e1 = await estado();
        assert.match(e1.toast, /nada mudou/i); assert.equal(e1.rev, e0.rev, 'gravou'); assert.equal(e1.audit, e0.audit, 'auditou: ' + e1.ultima); assert.equal(await f.evaluate(() => JSON.stringify(B.config)), c0);
      });
      if (val) await caso('Configuração (' + bt + '): com mudança, grava e audita uma vez', async () => { const e0 = await estado(); await f.evaluate(([c, v]) => { const e = $('#' + c); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, [campo, val]); await clica(); const e1 = await estado(); assert.equal(e1.audit, e0.audit + 1); assert.doesNotMatch(e1.toast, /nada mudou/i); await clica(); assert.equal((await estado()).audit, e0.audit + 1); });
    }
    // SENHA-FOCO no Waste: a janela da justificativa punha o foco no texto 50 ms depois, mesmo com a pessoa já digitando em "Seu nome"
    await caso('justificativa: abre com o foco no texto e não tira a pessoa de "Seu nome"', async () => {
      const r = await f.evaluate(async () => { const n = vacNomeSessao, u = localStorage.getItem('vac.user'); vacNomeSessao = () => ''; localStorage.setItem('vac.user', ''); try { justForm('Teste', 'x', 'OK', async () => {}); } finally { vacNomeSessao = n; localStorage.setItem('vac.user', u); } const a = document.activeElement.id; $('#jfUser').focus(); await new Promise(z => setTimeout(z, 200)); const b = document.activeElement.id; $('#mForm').classList.remove('on'); return [a, b]; }); assert.deepEqual(r, ['jfTxt', 'jfUser']);
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-nada-mudou');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
