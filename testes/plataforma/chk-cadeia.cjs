// Checklist por turno, cadeia inteira (23/12/2026): a plataforma fornece cadastro, turnos (T1/T2/T3) e modelos; o celular monta, preenche, confere e conclui;
// o receptor v7 (CELULAR/receptor-drive.gs em Node) guarda; a plataforma importa o arquivo guardado. Dados fictícios, cliques reais, sem internet.
//  T1 concluído, T2 com falta, T3 com respostas diferentes resolvidas e um cancelado. Os números do resultado no celular e da prévia são os mesmos;
//  o cancelado não entra. PARTE=nome roda um só (sem a importação dos outros).
const assert = require('assert/strict'), fs = require('fs'), pasta = require('./pasta-ficticia.cjs'), telas = require('./chk-telas-base.cjs');
const LB = 'linha360-base.json', L = '1001', O = '2002', G = '9001';   // Ana (T1, líder), Bruno (T2, operador) e a pessoa de demonstração (sem turno)
(async () => {
  // 1 · o que o celular recebe sai das funções da plataforma que geram o Linha.html e o pacote de modelos
  const cad = await pasta('portal', 'Módulo Administração', async f => { await f.waitForFunction(() => Store.mode === 'pasta' && Cad.D && Cad.fonte === 'pasta', null, { timeout: 30000 }); return f.evaluate(() => JSON.parse(JSON.stringify({ ...MT_APP.genteCel(Cad.D), op: MT_APP.cfg(Cad.D).c, html: MT_APP.gerarLinha(Cad.D) }))); });
  assert.deepEqual([...new Set(cad.op.jornadas.map(t => t.c))].sort(), ['T1', 'T2', 'T3'], 'turnos do cadastro');

  await pasta('linha', 'Módulo Linha 360°', async (f, p, erros) => {
    const modelos = await f.evaluate(() => JSON.parse(JSON.stringify(ModelosEnv.pacote()))), R = {}, CL = modelos.cil.itens.find(i => i.cat === 'CL' && +i.nivel === 1);
    const ls = { 'linha.gente': { geradoEm: '2026-12-23T12:00:00.000Z', gente: cad.gente, perfis: cad.perfis }, 'linha.modelos': modelos, 'mt.cfg': { ...cad.op, rev: 9e15 }, 'linha.meta': { linha: 'Linha Fictícia', geradoEm: '2026-12-23T12:00:00.000Z', cadRev: 7, adms: [L] } };

    // 2 · celulares
    await telas('chk-cadeia', ({ ok, ate, celular, pronto, monta, envia }) => {
      const abre = async (m, id) => { await m.menu(); await m.chk(); await ate(async () => { await m.t('sincronizar'); return await m.a('abrir', `[data-id="${id}"]`).count() > 0; }, 'na lista'); await m.a('abrir', `[data-id="${id}"]`).click(); await m.locator('#tnDoc').waitFor(); await ate(async () => (await m.t('sincronizar', id)).ok, 'lido'); };
      const outro = (D, eu) => celular(D, { eu, adm: false, ls });
      const novo = async (t, quem, cels) => { const { D, m } = await pronto({ eu: L, adm: true, ls: { ...ls, 'linha.gestao.admId': L } }); await monta(m, { t, ...(cels ? { cels } : {}) }); for (const n of quem) { await m.a('incluirP').click(); await m.locator('.ov label', { hasText: n }).click(); await m.locator('.ov [data-fecha]').click(); } await envia(m); await m.diz(/^Enviado/); const id = D.ids()[0]; assert.equal(D.doc(id).turno, t); return { D, m, id }; };
      const chaves = d => [...d.lista.map(i => i.id), ...d.cl.map(c => 'cl|' + c.id)].filter(i => i !== 'GMP-05');
      // cada resposta é um toque na tela Preencher; medida leva o valor; NOK leva observação e o motivo de ir sem foto
      const responde = async (m, D, id, itens, v = 'ok') => {
        await m.a('irPreencher').click(); await m.locator('#tnFeitas').waitFor(); await m.a('abaP', '[data-k="todos"]').click();
        for (const i of itens) {
          const q = m.locator(`[data-q="${i}"]`), bt = q.locator(`.tn-v [data-k="${v}"]`); await q.waitFor(); if (!await bt.count()) await q.locator('[data-a="tambem"]').click(); await bt.click();
          if (v === 'nok') { await m.h('Registrar NOK'); await m.fill('#tnObs', 'Resíduo na base'); await m.fill('#tnSem', 'Câmera com defeito'); } else if (i.startsWith('cl|')) { await m.h('Center Line'); await m.fill('#tnVal', '6'); }
          if (v === 'nok' || i.startsWith('cl|')) { await m.a('salvaR').click(); await m.locator('#tnFeitas').waitFor(); }
        }
        await ate(() => itens.every(i => D.doc(id).respostas.some(r => r.item === i && r.v === v)), 'respostas no Drive'); await m.goBack(); await m.locator('#tnDoc').waitFor(); };
      const fim = async m => { await m.a('irFim').click(); await m.h('Concluir'); };
      const confere = async m => { while (await m.a('irConferir').count()) { await m.a('irConferir').first().click(); await m.h('Itens de'); await m.a('confere').click(); await m.diz(/^Conferência guardada/); } };
      const conclui = async (m, D, id, st) => { await m.a('linhaT', '[data-k="1"]').click(); await m.a('fim', ':not(:disabled)').click(); await m.a('fimSim').click(); await ate(() => D.doc(id).status === st, st); await m.h('Resultado'); };
      // o que a pessoa lê no Resultado e o arquivo que ela baixa (o mesmo que está no Drive)
      const fecha = async (nome, m, D, id) => { const tela = await m.locator('.tn-tot > div').evaluateAll(L => Object.fromEntries(L.map(x => [x.querySelector('span').textContent, +x.querySelector('b').textContent]))); await m.a('arquivo', ':not(:disabled)').waitFor(); const [x] = await Promise.all([m.waitForEvent('download'), m.a('arquivo').click()]), doc = JSON.parse(fs.readFileSync(await x.path(), 'utf8')); assert.deepEqual(doc, D.doc(id)); R[nome] = { id, tela, doc }; ok(nome + ': ' + JSON.stringify(tela)); };
      return {
        async concluido() { const { D, m, id } = await novo('T1', ['Bruno'], [['METRO', 1], [CL.equip, 1]]), a = await outro(D, O), K = chaves(D.doc(id)); assert.ok(K.some(i => i.startsWith('cl|')), 'com Center Line'); await abre(a, id); await responde(a, D, id, ['MET-02'], 'nok'); await responde(a, D, id, ['MET-03', 'SEG-01'], 'na'); await responde(a, D, id, K.filter(i => !['MET-02', 'MET-03', 'SEG-01'].includes(i))); await abre(m, id); await fim(m); await confere(m); await conclui(m, D, id, 'concluido'); await fecha('concluido', m, D, id); assert.deepEqual([R.concluido.tela.NOK, R.concluido.tela['N/A'], R.concluido.tela.Valor > 0], [1, 2, true]); },
        async falta() { const { D, m, id } = await novo('T2', []), a = await outro(D, O), K = chaves(D.doc(id)); await abre(a, id); await responde(a, D, id, K.filter(i => !['SEG-01', 'MET-03'].includes(i))); await abre(m, id); await fim(m); await confere(m); await m.fill('#tnMotF', 'Parada da linha'); await conclui(m, D, id, 'encerrado-falta'); await fecha('falta', m, D, id); },
        async divergencia() { const { D, m, id } = await novo('T3', ['Bruno', 'demonstração']), a = await outro(D, O), b = await outro(D, G), K = chaves(D.doc(id)); await abre(a, id); await responde(a, D, id, K); await abre(b, id); await responde(b, D, id, ['MET-02', 'MET-03'], 'nok');
          await abre(m, id); await fim(m); await confere(m); await m.a('linhaT', '[data-k="1"]').click(); assert.ok(await m.a('fim').isDisabled(), 'com respostas diferentes não conclui'); await fim(b); for (const v of ['nok', 'ok']) { await b.a('irResolver').first().click(); await b.h('Respostas diferentes'); await b.fill('#tnObs', 'Os dois olharam juntos'); await b.a('resolve', `[data-k="${v}"]`).click(); await b.diz(/^Resolução guardada/); if (!await b.locator('#tnTotais').count()) { await abre(b, id); await fim(b); } } await ate(() => D.doc(id).resolvidas.length === 2, 'resolvidas');
          // item decidido que é de GMP ou Qualidade também passa pela conferência, de quem não respondeu nem resolveu (por isso quem resolve é quem já tinha respondido)
          assert.deepEqual([...new Set(D.doc(id).resolvidas.map(x => x.porId))], [G]); await abre(m, id); await fim(m); await confere(m); await conclui(m, D, id, 'concluido'); await fecha('divergencia', m, D, id); assert.equal(R.divergencia.tela.NOK, 1); },
        // Linha.html da Administração, sem cadastro recebido depois: os turnos são os que vieram embutidos, também por cima de uma configuração guardada mais velha
        async embutido() { for (const cfg of [null, { rev: 1, turnos: [{ c: 'ANTIGO', n: 'Antigo', i: '00:00', f: '12:00' }] }]) { const { m } = await pronto({ eu: L, adm: true, html: cad.html, ls: { ...ls, 'mt.cfg': cfg, 'linha.gestao.admId': L } }); await monta(m, { t: 'T2' }); assert.deepEqual(await m.a('turno').evaluateAll(B => B.map(b => b.dataset.k).sort()), ['T1', 'T2', 'T3']); await m.context().close(); } ok('Linha.html da Administração: turnos embutidos'); },
        async cancelado() { const { D, m, id } = await novo('T1', []); await abre(m, id); await m.a('cancelarDoc').click(); await m.fill('#tnMot', 'Linha parada'); await m.a('cancelaSim').click(); await m.diz(/^Checklist cancelado/); assert.equal(D.doc(id).status, 'cancelado'); assert.equal(await m.a('arquivo').count(), 0, 'cancelado não tem arquivo para a plataforma'); R.cancelado = { id, doc: D.doc(id) }; ok('cancelado: sem arquivo no celular'); }
      };
    });
    const nomes = Object.keys(R); if (process.exitCode || !nomes.length) return; if (!process.env.PARTE) assert.equal(nomes.length, 4);

    // 3 · a plataforma importa os arquivos do Drive
    const parado = async () => { for (let i = 0; i < 80; i++) { if (await f.evaluate(() => !Store.queue.length && !Store.saving)) return; await p.waitForTimeout(150); } throw Error('fila parada'); }, txt = s => f.$eval(s, e => e.textContent.replace(/\s+/g, ' ').trim());
    const base = () => p.evaluate(async n => { for (let i = 0; ; i++) try { return JSON.parse(await (await (await window.fixtureDir.getFileHandle(n)).getFile()).text()); } catch (e) { if (i > 20 || !/NotFound|NotReadable/.test(e.name)) throw e; await new Promise(r => setTimeout(r, 50)); /* o navegador está trocando o arquivo no fim da gravação */ } }, LB);
    for (let i = 0; ; i++) { assert.ok(i < 6, 'aba Limpeza não abriu'); await p.evaluate(() => { location.hash = '#/linha?tab=mapa'; }); await p.waitForTimeout(400); await p.evaluate(() => { location.hash = '#/linha?tab=cil'; }); await p.waitForTimeout(700); if (await f.evaluate(() => { const b = document.querySelector('[data-cilsub="exec"]'); if (b) b.click(); return !!b; }) && await f.waitForSelector('#cilCelL', { timeout: 4000 }).then(() => true, () => false)) break; }
    await f.setInputFiles('#cilCel', nomes.map(n => ({ name: n + '.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(R[n].doc)) }))); await f.waitForSelector('#cilCelPrev');
    const pessoa = id => cad.gente.find(g => g.id === id).n, fica = nomes.filter(n => n !== 'cancelado');
    for (const n of fica) { const t = await txt(`[data-celarq="${R[n].id}"]`), v = re => { const x = t.match(re); assert.ok(x, re + ' em ' + t); return +x[1]; }, c = R[n].tela, S = R[n].doc;
      assert.deepEqual([v(/(\d+) OK ·/), v(/· (\d+) NOK/), v(/· (\d+) NA/), v(/· (\d+) (?:medida ou texto|medidas e textos)/), v(/· (\d+) sem resposta/)], [c.OK, c.NOK, c['N/A'], c.Valor || 0, c.Falta], n + ': prévia igual ao celular'); assert.equal(c.OK + c.NOK + c['N/A'] + (c.Valor || 0) + c.Falta + (c.Difere || 0), S.lista.length - 1 + S.cl.length, n + ': a soma é o número de perguntas, sem a GMP-05');
      assert.ok(t.includes('Verificação independente: ' + pessoa(L)), t); assert.ok(!/fora do cadastro|não está no cadastro/i.test(t), 'pessoas e turno do cadastro: ' + t); }
    if (R.cancelado) assert.match(await txt('[data-celarq="erro"]'), /cancelado\.json.*Checklist cancelado no celular/);
    await f.click('#cilCelImp'); await parado(); const E = (await base()).cil.execucoes, X = n => E.filter(e => e.id === R[n].id);
    for (const n of fica) { assert.equal(X(n).length, 1, n); assert.deepEqual([X(n)[0].turno, X(n)[0].dia, X(n)[0].status], [R[n].doc.turno, R[n].doc.dia, n === 'falta' ? 'aberta' : 'concluida'], n); assert.equal(X(n)[0].itens['GMP-05'].v, 'ok', n + ': a conferência alimenta a GMP-05'); }
    if (R.cancelado) assert.equal(X('cancelado').length, 0, 'cancelado não entra'); if (R.divergencia) assert.deepEqual(['MET-02', 'MET-03'].map(i => X('divergencia')[0].itens[i].v).sort(), ['nok', 'ok'], 'vale o que foi decidido');
    assert.deepEqual(erros, []); console.log('ok a plataforma importa: números iguais aos do celular, cancelado fica fora'); console.log('chk-cadeia completo ok');
  });
})().catch(e => { console.error(e.stack || e); process.exitCode = 1; });
