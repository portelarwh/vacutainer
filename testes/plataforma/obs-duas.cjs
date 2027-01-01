// OBS-DUAS (01/01/2027) · janela de texto livre aberta numa estação enquanto outra grava o mesmo texto. Ao salvar, a janela mostra os dois e pergunta qual
// fica (ou junta); antes, o da outra estação sumia sem aviso. Se a leitura da pasta ainda não chegou, a fila junta os dois. Produção (observação da hora,
// comentário e nota manual), Equipamentos (OS) e Iniciativas (ação, suporte, projeto e KAS). Duas estações, pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), so = process.argv[2];
const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok    ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 420)); } };
const PERG = '[data-vac-texto]', responde = async (X, v) => { await X.f.locator(`[data-vac-texto="${v}"]`).click({ timeout: 5000 }); await X.f.waitForFunction(s => !document.querySelector(s), PERG); };
const comuns = async (rota, titulo, fn) => duas(rota, titulo, async (A, B) => {
  const quieto = X => X.f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 30000 });
  const manda = async (X, op) => { await X.f.evaluate(o => { Store.commit(o); return Store.save(); }, op); await quieto(X); }, rele = X => X.f.evaluate(() => Store.reload());
  /* a página também relê sozinha (foco, tempo): no caso "a leitura ainda não chegou", ela fica parada até salvar */
  const cega = (X, on) => X.f.evaluate(on => { if (on) { window.__rl = Store.reload; Store.reload = async () => {}; } else if (window.__rl) { Store.reload = __rl; window.__rl = null; } }, on);
  const fecha = X => X.f.evaluate(() => document.querySelectorAll('.mod-bg,.vac-dois-textos').forEach(x => x.remove()));
  const salva = async X => { await X.p.bringToFront(); await X.f.locator('.mod-bg [data-ok]').last().click(); };
  await fn({ A, B, quieto, manda, rele, cega, fecha, salva, base: n => A.p.evaluate(n => __ler(n), n) }); assert.deepEqual([A.erros, B.erros], [[], []]);
});
(async () => {
  if (!so || so === 'oee') await duas('oee', 'Módulo Produção', async (A, B) => {
    for (const X of [A, B]) await X.f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.cadDoc, null, { timeout: 60000 });
    const D = '2026-11-15', ler = () => A.p.evaluate(() => __ler('oee-vacutainer-base.json')), grava = async X => { await X.f.evaluate(() => Store.flush()); await X.f.waitForFunction(() => !Store.S.dirty && !Store.S.saving, null, { timeout: 30000 }); };
    const IV = await A.f.evaluate(d => { const day = Store.S.db.productionDays.find(x => x.date === d && !x.deleted); App.sel.date = d; App.sel.lineId = day.lineId; return { dia: day.id, iv: day.shifts.flatMap(s => s.intervals)[3].id }; }, D);
    const nota = async (X, t) => { await X.f.evaluate(([v, t]) => Actions.setIv(v.dia, v.iv, 'note', t), [IV, t]); await grava(X); }, naBase = async () => (await ler()).productionDays.find(x => x.id === IV.dia).shifts.flatMap(s => s.intervals).find(i => i.id === IV.iv).note;
    const limpa = X => X.f.evaluate(() => document.querySelectorAll('.overlay,.vac-dois-textos').forEach(x => x.remove()));
    const abre = async () => { await limpa(A); await A.p.bringToFront(); await A.f.evaluate(() => Store.checkExternal()); await A.f.evaluate(v => noteModal(Store.S.db.productionDays.find(x => x.id === v.dia), v.iv), IV); };
    const outra = async t => { await B.f.evaluate(() => Store.checkExternal()); await nota(B, t); await A.p.bringToFront(); await A.f.evaluate(() => Store.checkExternal()); };
    await caso('Produção, observação da hora: pergunta e junta os dois', async () => { await nota(A, 'Texto fictício de partida'); await abre(); await A.f.fill('#nTxt', 'Texto fictício da A'); await outra('Texto fictício da B');
      await A.f.click('#nOk'); await responde(A, 'junto'); await grava(A); assert.equal(await naBase(), 'Texto fictício da B\nTexto fictício da A'); });
    await caso('Produção, observação da hora: fica o dela', async () => { await nota(A, 'Partida 2'); await abre(); await A.f.fill('#nTxt', 'Da A 2'); await outra('Da B 2');
      await A.f.click('#nOk'); await responde(A, 'dela'); await grava(A); assert.equal(await naBase(), 'Da B 2'); });
    await caso('Produção, observação da hora: fica o meu, e o dela continua no histórico', async () => { await nota(A, 'Partida 3'); await abre(); await A.f.fill('#nTxt', 'Da A 3'); await outra('Da B 3');
      await A.f.click('#nOk'); await responde(A, 'meu'); await grava(A); assert.equal(await naBase(), 'Da A 3'); assert.ok((await ler()).auditLog.some(a => a.field === 'note' && a.before === 'Da B 3' && a.after === 'Da A 3'), 'o texto dela não ficou no histórico'); });
    await caso('Produção, observação da hora: sem mexer, o da outra estação fica', async () => { await nota(A, 'Partida 4'); await abre(); await outra('Da B 4'); await A.f.click('#nOk'); await A.p.waitForTimeout(400); await grava(A); assert.equal(await naBase(), 'Da B 4'); });
    await caso('Produção, observação da hora: Voltar mantém a janela e o texto', async () => { await nota(A, 'Partida 5'); await abre(); await A.f.fill('#nTxt', 'Da A 5'); await outra('Da B 5');
      await A.f.click('#nOk'); await A.f.locator(PERG).first().waitFor({ timeout: 5000 }); await A.p.keyboard.press('Escape'); await A.p.waitForTimeout(200); assert.equal(await A.f.inputValue('#nTxt'), 'Da A 5'); assert.equal(await A.f.locator(PERG).count(), 0); assert.equal(await naBase(), 'Da B 5'); await limpa(A); });
    // comentário da Linha do tempo: mesma janela, texto em db.timeline.comments
    await caso('Produção, comentário da Linha do tempo: pergunta e junta os dois', async () => { await limpa(A); await A.f.evaluate(() => { App.route = 'timeline'; renderNow(); }); await A.f.waitForFunction(() => TLV.modelo());
      await A.f.evaluate(() => TLV.detalhes({ row: -1, seg: { a: 0, b: 60, state: 'parada', ev: { id: 'tg-fict', src: 'tag', comentavel: true, note: '', code: 'STOP', reason: 'Parada fictícia', a: 0, b: 60 } } })); await A.f.fill('#tldCom', 'Comentário da A');
      await B.f.evaluate(() => { TLV.comentar({ id: 'tg-fict', src: 'tag', note: '' }, 'Comentário da B'); }); await grava(B); await A.f.evaluate(() => Store.checkExternal());
      await A.f.click('#tldSalvar'); await responde(A, 'junto'); await grava(A); assert.equal((await ler()).timeline.comments['tg-fict'].text, 'Comentário da B\nComentário da A'); });
    await caso('Produção, valor manual do quadro SQDCP: pergunta pelo valor e junta a nota', async () => { await limpa(A); const ch = ['line', 'S4', '2026-11-14', ''];
      ch[0] = await A.f.evaluate(() => { const l = App.sel.lineId; Actions.setSQDCPVaga(l, 'S4', { indicador: 'manual', formato: 'evolucao', periodo: 'dia', titulo: 'Fictício', unidade: '', meta: null, sentido: 'maior', observacao: '' }, '2026-11-14', '', { valor: 1, nota: 'Partida' }); App.route = 'sqdcp'; renderNow(); return l; }); await grava(A); await B.f.evaluate(() => Store.checkExternal());
      await A.f.evaluate(() => document.querySelector('[data-sq-manual="S4"]').click()); await A.f.fill('#sqDiaValor', '5'); await A.f.fill('#sqDiaNota', 'Nota da A'); await B.f.evaluate(c => Actions.setSQDCPManual(...c, 3, 'Nota da B'), ch); await grava(B); await A.f.evaluate(() => Store.checkExternal());
      await A.f.click('#sqDiaSalvar'); await A.f.locator('[data-vac-texto="meu"]').waitFor({ timeout: 5000 }); assert.equal(await A.f.locator('[data-vac-texto="junto"]').count(), 0, 'valor não se junta'); await A.f.click('[data-vac-texto="meu"]'); await responde(A, 'junto'); await grava(A);
      const m = (await ler()).sqdcp.manuais[ch[0]]['S4|2026-11-14|']; assert.deepEqual([m.valor, m.nota], [5, 'Nota da B / Nota da A']); });
    await limpa(A); assert.deepEqual([A.erros, B.erros], [[], []]);
  });
  if (!so || so === 'equip') await comuns('equip', 'Módulo Equipamentos', async ({ A, B, quieto, manda, rele, cega, fecha, salva, base }) => {
    const os = async id => (await base('equipamentos-base.json')).os.find(o => o.id === id);
    const nova = async n => { await manda(A, { k: 'os', it: { id: 'OS-FICT-' + n, equipamento: 'EQ-FICT', titulo: 'OS fictícia', descricao: 'Detalhe de partida', tipo: 'corretiva', prioridade: 'media', responsavel: '', responsavelId: '', programadaPara: null, sapNota: null, status: 'aberta', origem: { tipo: 'manual' }, criadaEm: '2026-11-15T12:00:00Z', criadaPor: '', apontamentos: [] } }); await rele(B);
      await A.f.evaluate(id => { formOS(Store.data.os.find(x => x.id === id)); const s = document.querySelector('#oEq'); if (!s.value) { s.add(new Option('EQ-FICT', 'EQ-FICT', true, true)); } }, 'OS-FICT-' + n); await A.f.fill('#oD', 'Detalhe da A'); await manda(B, { k: 'osc', ac: 'OS-FICT-' + n, f: { descricao: 'Detalhe da B' }, ev: { tipo: 'edição' } }); };
    await caso('Equipamentos, OS: pergunta e junta os dois', async () => { await nova(1); await rele(A); await salva(A); await responde(A, 'junto'); await quieto(A); assert.equal((await os('OS-FICT-1')).descricao, 'Detalhe da B\nDetalhe da A'); }); await fecha(A);
    await caso('Equipamentos, TAG: pergunta o propósito', async () => { await manda(A, { k: 'tag', it: { codigo: 'TG-FICT', equipamento: 'EQ-FICT', proposito: 'Partida', ativo: true } }); await rele(B);
      await A.f.evaluate(() => { formTag(Store.data.tags.find(t => t.codigo === 'TG-FICT')); document.querySelector('#gE').add(new Option('EQ-FICT', 'EQ-FICT', true, true)); }); await A.f.fill('#gP', 'Da A'); await manda(B, { k: 'tag', it: { codigo: 'TG-FICT', proposito: 'Da B' } }); await rele(A);
      await salva(A); await responde(A, 'junto'); await quieto(A); assert.equal((await base('equipamentos-base.json')).tags.find(t => t.codigo === 'TG-FICT').proposito, 'Da B / Da A'); }); await fecha(A);
    await caso('Equipamentos, OS: a leitura ainda não chegou, a fila junta os dois', async () => { await cega(A, true); await nova(2); await salva(A); await cega(A, false); await A.f.evaluate(() => Store.save()); await quieto(A); assert.equal((await os('OS-FICT-2')).descricao, 'Detalhe da B\nDetalhe da A'); }); await fecha(A);
  });
  if (!so || so === 'inic') await comuns('inic', 'Módulo Iniciativas / Ações', async ({ A, B, quieto, manda, rele, cega, fecha, salva, base }) => {
    const le = async (L, id) => (await base('iniciativas-base.json'))[L].find(o => o.id === id), achar = (L, id) => `Store.data.${L}.find(x=>x.id==='${id}')`;
    const proj = id => ({ k: 'proj', it: { id, nome: 'Projeto fictício', objetivo: '', dono: '', donoId: '', prazo: null, status: 'ativo' } }), ent = (id, f) => ({ k: 'pjItem', pid: id, lista: 'entregas', it: { id: 'EN1', ...f } });
    await caso('Iniciativas, entrega do projeto: pergunta a fonte, e o número da outra estação fica', async () => { await manda(A, proj('PJ-E1')); await manda(A, ent('PJ-E1', { titulo: 'Entrega fictícia', metrica: '', unidade: 'min', base: 48, depois: 30, fonte: 'Partida' })); await rele(B);
      await A.f.evaluate(() => { const p = Store.data.projetos.find(x => x.id === 'PJ-E1'); formEntrega(p, p.entregas[0]); }); await A.f.fill('#enF', 'Fonte da A'); await manda(B, ent('PJ-E1', { depois: 25, fonte: 'Fonte da B' })); await rele(A);
      await salva(A); await responde(A, 'junto'); await quieto(A); const e = (await le('projetos', 'PJ-E1')).entregas[0]; assert.deepEqual([e.fonte, e.base, e.depois], ['Fonte da B / Fonte da A', 48, 25]); }); await fecha(A);
    const acao = id => ({ k: 'nova', a: { id, titulo: 'Ação fictícia', descricao: 'Partida', status: 'a fazer', prioridade: 'media', responsavel: '', apoios: [], prazo: null, prazoOriginal: null, criadaEm: '2026-11-15T12:00:00Z', criadaPor: 'teste', origem: { tipo: 'manual' }, vinculos: [] } });
    const monta = async (op, form, campo, opB) => { await manda(A, op); await rele(B); await A.f.evaluate(form); await A.f.fill(campo, 'Texto da A'); await manda(B, opB); };
    const par = async (nome, op, form, campo, opB, valor) => {   /* a mesma prova com a leitura feita (pergunta) e sem ela (a fila junta) */
      await caso(nome + ': pergunta e junta os dois', async () => { await monta(op(1), form(1), campo, opB(1)); await rele(A); await salva(A); await responde(A, 'junto'); await quieto(A); assert.equal(await valor(1), 'Texto da B\nTexto da A'); }); await fecha(A);
      await caso(nome + ': a leitura ainda não chegou, a fila junta os dois', async () => { await cega(A, true); await monta(op(2), form(2), campo, opB(2)); await salva(A); await cega(A, false); await A.f.evaluate(() => Store.save()); await quieto(A); assert.equal(await valor(2), 'Texto da B\nTexto da A'); }); await fecha(A); };
    await par('Iniciativas, detalhe da ação', n => acao('AC-T' + n), n => `formAcao(${achar('acoes', 'AC-T' + n)})`, '#aD', n => ({ k: 'campos', ac: 'AC-T' + n, f: { descricao: 'Texto da B' }, ev: { tipo: 'edição', para: '' } }), async n => (await le('acoes', 'AC-T' + n)).descricao);
    await caso('Iniciativas, ação: quem muda só os próximos passos não desfaz o detalhe da outra estação', async () => { await monta(acao('AC-T9'), `formAcao(${achar('acoes', 'AC-T9')})`, '#aNx', { k: 'campos', ac: 'AC-T9', f: { descricao: 'Texto da B' }, ev: { tipo: 'edição', para: '' } });
      await salva(A); await A.f.evaluate(() => Store.save()); await quieto(A); const a = await le('acoes', 'AC-T9'); assert.deepEqual([a.descricao, a.proximosPassos], ['Texto da B', 'Texto da A']); }); await fecha(A);
    await par('Iniciativas, suporte', n => acao('AC-S' + n), n => `suporteEu(${achar('acoes', 'AC-S' + n)})`, '#sTxt', n => ({ k: 'campos', ac: 'AC-S' + n, f: { suporte: { txt: 'Texto da B', de: '', deId: '', ate: null, em: '2026-11-15T12:00:00Z', estado: 'solicitado', impacto: 'medio', resolvidoEm: null } }, ev: { tipo: 'suporte', de: '', para: 'x' } }), async n => (await le('acoes', 'AC-S' + n)).suporte.txt);
    await par('Iniciativas, objetivo do projeto', n => ({ k: 'proj', it: { id: 'PJ-T' + n, nome: 'Projeto fictício', objetivo: 'Partida', dono: '', donoId: '', prazo: null, status: 'ativo' } }), n => `formProj(${achar('projetos', 'PJ-T' + n)})`, '#pjO', n => ({ k: 'proj', it: { id: 'PJ-T' + n, objetivo: 'Texto da B' } }), async n => (await le('projetos', 'PJ-T' + n)).objetivo);
    await par('Iniciativas, problema do KAS', n => ({ k: 'kas', it: { id: 'KAS-T' + n, titulo: 'KAS fictício', status: 'ideia', dono: '', area: '', problema: 'Partida', proposta: 'P', baseline: '', meta: '', resultado: '' } }), n => `formKas(${achar('kas', 'KAS-T' + n)})`, '#kP', n => ({ k: 'kas', it: { id: 'KAS-T' + n, problema: 'Texto da B' } }), async n => (await le('kas', 'KAS-T' + n)).problema);
  });
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok OBS-DUAS');
})().catch(e => { console.error(e); process.exit(1); });
