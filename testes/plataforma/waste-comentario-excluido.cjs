// Waste em duas estações (WASTE-ITEM): comentário que outra estação EXCLUIU pelo botão (fica guardado com ativo=false, não some da base).
// 1) A edita, B clica Excluir, A salva: nada vai para o comentário excluído nem para a auditoria; A é avisada e o formulário fica aberto com
//    o texto, para copiar ou salvar como comentário novo. 2) A clica Excluir num comentário que B já excluiu: nada muda (quem excluiu continua B).
// Dados fictícios; pasta fictícia (OPFS).
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A, B) => {
    const ler = () => A.p.evaluate(() => __ler('perdas-base.json'));
    for (const x of [A, B]) {
      await x.f.waitForFunction(() => ST.mode === 'pasta');
      await x.f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true; });
    }
    const sync = async (...X) => { for (const x of X) await x.f.evaluate(() => syncNow(true)); }, av = x => x.f.evaluate(() => __av.splice(0).join(' | '));
    const ordem = await A.f.evaluate(() => B.rows.find(r => r.ordem).ordem);
    const novo = async txt => { await A.f.evaluate(([o, t]) => commit('Comentário', b => { b.comments.push({ id: 'c-' + t, ordem: o, comp: '', tipo: 'causa provável', causa: '', sub: '', texto: t, user: user(), data: nowISO(), ativo: true }); }, 'ordem ' + o), [ordem, txt]); await sync(A, B); return 'c-' + txt; };
    const excluiPeloBotao = async (x, id) => { await x.f.evaluate(o => openOrder(o), ordem); const bt = x.f.locator(`button[onclick*="delComment"][onclick*="${id}"]`).first(); await bt.waitFor(); await bt.click();
      for (let i = 0; ; i++) { if ((await ler()).comments.find(c => c.id === id)?.ativo === false) break; assert.ok(i < 150, 'a exclusão de ' + x.nome + ' não chegou à pasta'); await A.p.waitForTimeout(100); } };   // gravado na pasta
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 700)); } };

    await caso('A edita, B exclui pelo botão, A salva: nada gravado no excluído nem auditado; formulário aberto com o texto; salvar de novo cria comentário novo', async () => {
      const id = await novo('original-1');
      await A.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, id]); await A.f.fill('#cmTxt', 'texto que A digitou');
      await excluiPeloBotao(B, id); await av(B);
      const d0 = await ler(), aud0 = d0.audit.length;
      await A.f.click('#cmSave'); await A.f.waitForFunction(() => __av.length && !(ST.gravando > 0)); await A.p.waitForTimeout(300);   // a gravação de A terminou
      const d1 = await ler(), x = d1.comments.find(c => c.id === id);
      assert.equal(x.ativo, false); assert.equal(x.texto, 'original-1', 'o texto foi para o comentário excluído'); assert.equal(d1.audit.length, aud0, 'auditou: ' + JSON.stringify(d1.audit.at(-1)));
      assert.match(await av(A), /não está mais na base da pasta[\s\S]*Nada foi gravado/);
      assert.equal(await A.f.evaluate(() => document.getElementById('mForm').classList.contains('on')), true, 'formulário aberto');
      assert.equal(await A.f.inputValue('#cmTxt'), 'texto que A digitou'); assert.equal((await A.f.locator('#cmSave').innerText()).trim(), 'Salvar como comentário novo');
      assert.match(await A.f.locator('#formSaiu').innerText(), /excluído por outra estação/);
      await A.f.click('#cmSave'); await A.f.waitForFunction(() => !document.getElementById('mForm').classList.contains('on'));
      const d2 = await ler(); assert.ok(d2.comments.some(c => c.id !== id && c.texto === 'texto que A digitou' && c.ativo), 'salvo como comentário novo');
      assert.equal(d2.comments.find(c => c.id === id).texto, 'original-1'); assert.equal(d2.audit.at(-1).a, 'Comentário');
    });
    await caso('A exclui o que B já excluiu pelo botão: nada muda e quem excluiu continua B', async () => {
      const id = await novo('original-2');
      await A.f.evaluate(o => openOrder(o), ordem);   // A vê o comentário ainda ativo
      await excluiPeloBotao(B, id); await av(B);
      const d0 = await ler(), por = d0.comments.find(c => c.id === id).excluidoPor, aud0 = d0.audit.length;
      await A.f.evaluate(id => delComment(id), id); await A.f.waitForFunction(() => __av.length);   // o Excluir da tela que A abriu antes
      const d1 = await ler(); assert.equal(d1.comments.find(c => c.id === id).excluidoPor, por, 'trocou quem excluiu'); assert.equal(d1.audit.length, aud0, 'auditou de novo');
      assert.match(await av(A), /já foi excluído por outra estação/);
    });
    // WASTE-EXCLUI-EDITADO (25/12/2026)
    for (const releu of [false, true]) await caso('A clica Excluir no comentário que B acabou de editar' + (releu ? ' (a base já foi relida com a janela aberta)' : '') + ': nada é excluído, com aviso; ao ver o texto novo, exclui', async () => {
      const id = await novo('original-ed' + releu); await A.f.evaluate(o => openOrder(o), ordem);
      await B.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, id]); await B.f.fill('#cmTxt', 'texto novo de B'); await B.f.click('#cmSave'); await B.f.waitForFunction(() => !document.getElementById('mForm').classList.contains('on')); if (releu) await sync(A); await av(A);
      const clica = () => A.f.locator(`button[onclick*="delComment"][onclick*="${id}"]`).first().click(), aud0 = (await ler()).audit.length;
      await clica(); await A.f.waitForFunction(() => __av.length && !(ST.gravando > 0)); let d = await ler(), x = d.comments.find(c => c.id === id); assert.equal(x.ativo, true, 'excluiu sem avisar'); assert.equal(d.audit.length, aud0);
      assert.match(await av(A), /Outra estação mudou este comentário[\s\S]*Nada foi excluído/); assert.match(await A.f.locator('#dComent').innerText(), /texto novo de B/);
      await clica(); for (let i = 0; (d = await ler()).comments.find(c => c.id === id).ativo; i++) { assert.ok(i < 100, 'não excluiu na 2ª vez'); await A.p.waitForTimeout(100); } });
    // gravação lenta de A: a leitura da base espera o teste soltar (dá tempo de fechar o formulário e abrir outro)
    const segura = () => A.f.evaluate(() => { const o = readRemote; window.__solta = null; const p = new Promise(r => { window.__solta = r; }); readRemote = async (...a) => { readRemote = o; await p; return o(...a); }; });
    const solta = () => A.f.evaluate(() => window.__solta && window.__solta());
    const abreY = async idY => { await A.f.evaluate(() => document.querySelector('#mForm [data-close]').click()); await A.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, idY]); };
    await caso('X já excluído, gravação lenta, A fecha e abre Y: o aviso não vai para Y e salvar Y edita Y (nada sobrescrito)', async () => {
      const idX = await novo('x-4'), idY = await novo('y-4');
      await A.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, idX]); await A.f.fill('#cmTxt', 'texto de X');
      await excluiPeloBotao(B, idX); await av(B);
      await segura(); await A.f.evaluate(() => { document.querySelector('#cmSave').click(); });
      await abreY(idY); await A.f.fill('#cmTxt', 'texto de Y'); await solta(); await A.f.waitForFunction(() => __av.length && !(ST.gravando > 0)); await A.p.waitForTimeout(300);
      assert.equal(await A.f.evaluate(() => document.getElementById('mForm').classList.contains('on')), true, 'o formulário de Y foi fechado');
      assert.equal((await A.f.locator('#cmSave').innerText()).trim(), 'Salvar', 'o botão de Y virou "salvar como novo"'); assert.equal(await A.f.locator('#formSaiu').count(), 0, 'o aviso de X apareceu em Y');
      assert.match(await A.f.locator('#mFormBody h3').innerText(), /^Editar comentário/); assert.equal(await A.f.inputValue('#cmTxt'), 'texto de Y');
      const d0 = await ler(); await A.f.click('#cmSave'); await A.f.waitForFunction(() => !document.getElementById('mForm').classList.contains('on'));
      const d = await ler(); assert.equal(d.comments.find(c => c.id === idY).texto, 'texto de Y', 'Y não foi editado'); assert.equal(d.comments.find(c => c.id === idX).texto, 'x-4');
      assert.equal(d.comments.length, d0.comments.length, 'criou comentário novo em vez de editar Y'); assert.equal(d.audit.at(-1).a, 'Comentário editado');
    });
    await caso('gravação lenta de X que dá certo não fecha o formulário de Y aberto no meio', async () => {
      const idX = await novo('x-5'), idY = await novo('y-5');
      await A.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, idX]); await A.f.fill('#cmTxt', 'X editado');
      await segura(); await A.f.evaluate(() => { document.querySelector('#cmSave').click(); });
      await abreY(idY); await A.f.fill('#cmTxt', 'Y digitando'); await solta(); await A.f.waitForFunction(() => !(ST.gravando > 0)); await A.p.waitForTimeout(300);
      assert.equal((await ler()).comments.find(c => c.id === idX).texto, 'X editado');
      assert.equal(await A.f.evaluate(() => document.getElementById('mForm').classList.contains('on')), true, 'o fim da gravação de X fechou o formulário de Y');
      assert.equal(await A.f.inputValue('#cmTxt'), 'Y digitando');
      await A.f.evaluate(() => document.querySelector('#mForm [data-close]').click());
    });
    await caso('sem corrida, editar e excluir continuam gravando e auditando', async () => {
      const id = await novo('original-3');
      await A.f.evaluate(([o, id]) => commentForm(o, '', id), [ordem, id]); await A.f.fill('#cmTxt', 'editado'); await A.f.click('#cmSave');
      await A.f.waitForFunction(() => !document.getElementById('mForm').classList.contains('on'));
      let d = await ler(); assert.equal(d.comments.find(c => c.id === id).texto, 'editado'); assert.equal(d.audit.at(-1).a, 'Comentário editado');
      await sync(B); await excluiPeloBotao(B, id); d = await ler(); assert.equal(d.comments.find(c => c.id === id).ativo, false); assert.equal(d.audit.at(-1).a, 'Comentário excluído');
    });
    for (const x of [A, B]) assert.deepEqual(x.erros, [], x.nome + ' sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-comentario-excluido');
  });
})().catch(e => { console.error(e); process.exit(1); });
