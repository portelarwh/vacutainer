// Waste (WASTE-CAMPOS e WASTE-CONCLUSAO-HOJE, juiz do #399, 23/12/2026): a edição de um comentário ou de uma ação grava só os campos que a
// pessoa mudou em relação ao que viu ao abrir. Outra estação mudou outro campo: fica o dela (antes o formulário inteiro voltava por cima).
// O mesmo campo mudado nos dois lados: nada é gravado, o formulário fica aberto e a pessoa escolhe "Ficar com o meu" ou "Usar o da outra
// estação". Campos ligados (status/conclusão) contam juntos. Ação concluída sem data: Salvar sem mexer não grava. Dados fictícios (demonstração).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(process.env.PLATAFORMA_HTML || path.resolve(__dirname, '../../Plataforma.html'));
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
    const ordem = await f.evaluate(() => B.rows.find(r => r.ordem).ordem);
    const toast = () => f.evaluate(() => document.getElementById('toast').textContent);
    const aberto = () => f.evaluate(() => $('#mForm').classList.contains('on'));
    // outra estação grava na base (o Waste relê e reaplica a mudança sobre ela)
    const outra = (lista, id, mud) => f.evaluate(({ lista, id, mud }) => { const n = JSON.parse(JSON.stringify(B)), x = n[lista].find(y => y.id === id); Object.assign(x, mud); B = fixBase(n); }, { lista, id, mud });
    const item = (lista, id) => f.evaluate(({ lista, id }) => JSON.parse(JSON.stringify(B[lista].find(x => x.id === id))), { lista, id });
    const cm = () => f.evaluate(o => { const id = 'c-cmp-' + Math.random().toString(36).slice(2); B.comments.push({ id, ordem: o, comp: '', tipo: 'causa provável', causa: '', sub: '', texto: 'V0', user: 'Pessoa de teste', data: '2026-11-15T12:00:00.000Z', ativo: true }); return id; }, ordem);
    const ac = (mais = {}) => f.evaluate(({ o, mais }) => { const id = 'a-cmp-' + Math.random().toString(36).slice(2); B.actions.push({ id, ordem: o, comp: '', desc: 'Ação V0', causa: '', status: 'aberta', resp: '', area: '', prazo: '', conclusao: '', econ: null, pri: 'média', obs: 'obs V0', abertura: '2026-11-15', user: 'Pessoa de teste', ...mais }); return id; }, { o: ordem, mais });
    const abreCm = id => f.evaluate(({ o, id }) => commentForm(o, '', id), { o: ordem, id });
    const abreAc = id => f.evaluate(({ o, id }) => actionForm(id, o), { o: ordem, id });

    await caso('comentário: outra estação mudou o texto, eu mudei o tipo: ficam os dois', async () => {
      const id = await cm(); await abreCm(id);
      await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia', alteradoEm: '2026-12-23T10:00:00.000Z' });
      await f.selectOption('#cmTipo', 'causa confirmada'); await f.click('#cmSave'); await f.waitForTimeout(300);
      const x = await item('comments', id);
      assert.equal(x.texto, 'V1 de outra estação', 'o texto da outra estação sumiu'); assert.equal(x.tipo, 'causa confirmada', 'o meu tipo não gravou');
    });
    await caso('ação: outra estação mudou a observação, eu mudei a descrição: ficam os dois', async () => {
      const id = await ac(); await abreAc(id);
      await outra('actions', id, { obs: 'obs V1 de outra estação' });
      await f.fill('#acDesc', 'Ação mudada por mim'); await f.click('#acSave'); await f.waitForTimeout(300);
      const x = await item('actions', id);
      assert.equal(x.obs, 'obs V1 de outra estação', 'a observação da outra estação sumiu'); assert.equal(x.desc, 'Ação mudada por mim');
    });
    await caso('comentário: o mesmo campo nos dois lados: não grava, mostra o da outra estação e quem mudou; "Ficar com o meu" grava o meu', async () => {
      const id = await cm(); await abreCm(id);
      await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia', alteradoEm: '2026-12-23T10:00:00.000Z' });
      await f.fill('#cmTxt', 'V2 meu'); const rev = await f.evaluate(() => B.rev); await f.click('#cmSave'); await f.waitForTimeout(300);
      assert.equal((await item('comments', id)).texto, 'V1 de outra estação', 'gravou por cima'); assert.equal(await f.evaluate(() => B.rev), rev, 'gravou');
      assert.equal(await aberto(), true, 'o formulário fechou'); assert.equal(await f.inputValue('#cmTxt'), 'V2 meu', 'o que digitei sumiu');
      const aviso = await f.locator('#formConf').innerText(); assert.match(aviso, /V1 de outra estação/); assert.match(aviso, /Outra Pessoa Fictícia/);
      await f.click('[data-cf-meu]'); await f.click('#cmSave'); await f.waitForTimeout(300);
      assert.equal((await item('comments', id)).texto, 'V2 meu', '"Ficar com o meu" não gravou'); assert.equal(await aberto(), false);
    });
    await caso('comentário: "Usar o da outra estação" põe o valor dela no formulário e não grava o meu', async () => {
      const id = await cm(); await abreCm(id);
      await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia' });
      await f.fill('#cmTxt', 'V2 meu'); await f.click('#cmSave'); await f.waitForTimeout(300);
      await f.click('[data-cf-outro]'); assert.equal(await f.inputValue('#cmTxt'), 'V1 de outra estação');
      await f.click('#cmSave'); await f.waitForTimeout(300);
      assert.equal((await item('comments', id)).texto, 'V1 de outra estação'); assert.match(await toast(), /nada mudou/i);
    });
    await caso('ação: status e conclusão contam juntos (a outra estação concluiu, eu mudei o status): não junta, pede a escolha', async () => {
      const id = await ac(); await abreAc(id);
      await outra('actions', id, { status: 'concluída', conclusao: '2026-12-20', hist: [{ data: '2026-12-20T10:00:00.000Z', user: 'Outra Pessoa Fictícia', status: 'aberta', prazo: '' }] });
      await f.selectOption('#acSt', 'em andamento'); await f.click('#acSave'); await f.waitForTimeout(300);
      const x = await item('actions', id); assert.equal(x.status, 'concluída'); assert.equal(x.conclusao, '2026-12-20');
      const t5 = await f.evaluate(() => (document.querySelector('#formConf') || {}).innerText || ('sem aviso; toast: ' + document.getElementById('toast').textContent)); assert.equal(await aberto(), true, 'o formulário fechou: ' + t5); assert.match(t5, /Status \/ Conclusão[\s\S]*concluída[\s\S]*última alteração: Outra Pessoa Fictícia/);
    });
    await caso('ação: a outra estação mudou só a conclusão, eu a prioridade: ficam as duas', async () => {
      const id = await ac({ status: 'concluída', conclusao: '2026-12-01' }); await abreAc(id);
      await outra('actions', id, { conclusao: '2026-12-02' });
      await f.selectOption('#acPri', 'alta'); await f.click('#acSave'); await f.waitForTimeout(300);
      const x = await item('actions', id); assert.equal(x.conclusao, '2026-12-02'); assert.equal(x.pri, 'alta');
    });
    await caso('ação concluída sem data de conclusão: Salvar sem mexer não grava nem põe a data de hoje', async () => {
      const id = await ac({ status: 'concluída', conclusao: '' }); await abreAc(id); const rev = await f.evaluate(() => B.rev);
      await f.click('#acSave'); await f.waitForTimeout(300);
      assert.equal((await item('actions', id)).conclusao, '', 'regravou com a data de hoje'); assert.equal(await f.evaluate(() => B.rev), rev, 'gravou'); assert.match(await toast(), /nada mudou/i);
    });
    await caso('ação: mudar o status para concluída sem data põe a data de hoje', async () => {
      const id = await ac(); await abreAc(id); await f.selectOption('#acSt', 'concluída'); await f.click('#acSave'); await f.waitForTimeout(300);
      assert.equal((await item('actions', id)).conclusao, await f.evaluate(() => todayISO()));
    });
    // juiz próprio do #399
    const lento = () => f.evaluate(() => { const o = commitBase; window.__solta = null; const p = new Promise(r => { window.__solta = r; }); commitBase = async (...a) => { commitBase = o; await p; return o(...a); }; });
    await caso('conflito com o formulário fechado (Esc) durante a gravação: o formulário volta com a escolha e o que digitei, com aviso', async () => {
      const id = await cm(); await abreCm(id); await f.fill('#cmTxt', 'V2 meu'); await lento(); await f.click('#cmSave');
      await f.evaluate(() => { $('#mForm').classList.remove('on'); Modal.open('<p>relatório</p>'); }); await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia' });
      await f.evaluate(() => __solta()); await f.waitForTimeout(400);
      assert.equal((await item('comments', id)).texto, 'V1 de outra estação'); assert.equal(await aberto(), true, 'o formulário não voltou');
      assert.equal(await f.evaluate(() => !!document.querySelector('#coreModal.on')), false, 'o formulário voltou atrás do relatório');
      assert.equal(await f.inputValue('#cmTxt'), 'V2 meu'); assert.match(await f.locator('#formConf').innerText(), /V1 de outra estação/); assert.match(await toast(), /nada foi gravado/i);
    });
    await caso('conflito com outro formulário aberto no lugar durante a gravação: avisa que nada foi gravado', async () => {
      await f.evaluate(() => Modal.close());   // se o caso anterior falhou, o relatório não tampa os próximos
      const id = await cm(); await abreCm(id); await f.fill('#cmTxt', 'V2 meu'); await lento(); await f.click('#cmSave');
      await f.evaluate(o => commentForm(o, ''), ordem); await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia' });
      await f.evaluate(() => __solta()); await f.waitForTimeout(400);
      assert.equal((await item('comments', id)).texto, 'V1 de outra estação'); assert.match(await toast(), /mesmo campo[\s\S]*nada foi gravado/i);
      await f.evaluate(() => $('#mForm').classList.remove('on'));
    });
    await caso('o aviso mostra quem deixou o campo com o valor atual, não quem mudou outro campo depois', async () => {
      const id = await cm(); await abreCm(id);
      await outra('comments', id, { texto: 'V1 de B', alteradoPor: 'Pessoa B Fictícia', alteradoEm: '2026-12-23T10:00:00.000Z' });
      await outra('comments', id, { tipo: 'causa confirmada', alteradoPor: 'Pessoa C Fictícia', alteradoEm: '2026-12-23T11:00:00.000Z', hist: [{ data: '2026-12-23T10:00:00.000Z', user: 'Pessoa B Fictícia', comp: '', tipo: 'causa provável', causa: '', sub: '', texto: 'V1 de B' }] });
      await f.fill('#cmTxt', 'V2 meu'); await f.click('#cmSave'); await f.waitForTimeout(300);
      const t = await f.locator('#formConf').innerText(); assert.match(t, /Pessoa B Fictícia/, t); assert.doesNotMatch(t, /Pessoa C Fictícia/, t);
      await f.evaluate(() => $('#mForm').classList.remove('on'));
    });
    await caso('causa e subcausa: "Usar o da outra estação" põe as duas no formulário', async () => {
      const tree = await f.evaluate(() => parseCausas().filter(c => c.subs.length)); if (tree.length < 2) { await f.evaluate(() => { B.config.causas = 'Causa A Fictícia: sub A1; sub A2\nCausa B Fictícia: sub B1; sub B2'; }); }
      const [c1, c2] = await f.evaluate(() => parseCausas().filter(c => c.subs.length).slice(0, 2));
      const id = await cm(); await abreCm(id);
      await outra('comments', id, { causa: c1.cat, sub: c1.subs[0], alteradoPor: 'Outra Pessoa Fictícia' });
      await f.selectOption('#cmCausa', c2.cat); await f.selectOption('#cmSub', c2.subs[0]); await f.click('#cmSave'); await f.waitForTimeout(300);
      assert.match(await f.locator('#formConf').innerText(), /Causa \/ Subcausa/); await f.click('[data-cf-outro]');
      assert.equal(await f.inputValue('#cmCausa'), c1.cat); assert.equal(await f.inputValue('#cmSub'), c1.subs[0]);
      await f.click('#cmSave'); await f.waitForTimeout(300); const x = await item('comments', id); assert.equal(x.causa, c1.cat); assert.equal(x.sub, c1.subs[0]);
    });
    await caso('depois de um conflito, a outra estação exclui o comentário: some o painel de escolha', async () => {
      const id = await cm(); await abreCm(id); await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia' });
      await f.fill('#cmTxt', 'V2 meu'); await f.click('#cmSave'); await f.waitForTimeout(300); assert.equal(await f.locator('#formConf').count(), 1);
      await f.evaluate(id => { const n = JSON.parse(JSON.stringify(B)); n.comments = n.comments.filter(y => y.id !== id); B = fixBase(n); }, id);
      await f.click('#cmSave'); await f.waitForTimeout(300); assert.equal(await f.locator('#formConf').count(), 0, 'o painel "Ficar com o meu / Usar o da outra estação" ficou na tela');
      await f.evaluate(() => $('#mForm').classList.remove('on'));
    });
    await caso('"Ficar com o meu" e depois voltar o campo ao texto original: grava o original', async () => {
      const id = await cm(); await abreCm(id); await outra('comments', id, { texto: 'V1 de outra estação', alteradoPor: 'Outra Pessoa Fictícia' });
      await f.fill('#cmTxt', 'V2 meu'); await f.click('#cmSave'); await f.waitForTimeout(300); await f.click('[data-cf-meu]');
      await f.fill('#cmTxt', 'V0'); await f.click('#cmSave'); await f.waitForTimeout(300);
      assert.equal((await item('comments', id)).texto, 'V0', 'disse "nada mudou" e ficou o da outra estação');
      await f.evaluate(() => $('#mForm').classList.remove('on'));
    });
    await caso('ação concluída sem data: mudar outro campo grava e põe a data de hoje (como antes)', async () => {
      const id = await ac({ status: 'concluída', conclusao: '' }); await abreAc(id); await f.fill('#acObs', 'obs nova'); await f.click('#acSave'); await f.waitForTimeout(300);
      const x = await item('actions', id); assert.equal(x.obs, 'obs nova'); assert.equal(x.conclusao, await f.evaluate(() => todayISO()));
    });
    assert.deepEqual(erros, [], 'sem erro de JavaScript'); assert.deepEqual(externos, [], 'sem pedido externo');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-campos');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
