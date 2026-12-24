// Checklist por turno, Tarefa 3 (23/12/2026): a fila do celular no lançador (window.VAC_LINHA_TURNO) contra o receptor v7 de verdade, rodando em Node.
// O que este teste prova:
//  1. montagem: as regras chegam iguais pelos dois montadores; a página publicada não leva token nem gente;
//  2. receptor v6: capaz() diz o motivo e nada entra na fila; sem pessoa também não;
//  3. celular ADM publica Checklist/cadastro.json sem nome, e só quando muda;
//  4. sem rede enfileira, mostra a pendência e conta em Dados e envio; com rede envia na ordem; a tela nunca perde a resposta;
//  5. confirmação perdida não duplica; a fila sobrevive a recarregar, trocar de módulo, de pessoa e de token; seq nunca recomeça;
//  6. recusado não trava os outros, fica visível com o motivo e pode ser refeito; erro do receptor segura a fila;
//  7. foto: a resposta segue antes, 1280 px, e a foto espera a vez; 8. duas abas não enviam em dobro; 9. cancelado, já existe e modelos.
// Relógio do celular controlado, dados e token fictícios, sem internet.
const path = require('path'), assert = require('assert/strict'), { comLinha, ok, DOC, GENTE, R_OK } = require('./chk-fila-base.cjs');

comLinha(async ({ browser, base, pagina, REGRAS, drive, celular, aba, ate, pronto, respostas }) => {
    // 1. montagem
    assert.ok(!/token-gravacao-ficticio|grava-ficticio|Fictíci/.test(pagina) && !/VAC_LINHA_PADRAO=\{/.test(pagina) && !/"gente":/.test(pagina), 'página pública sem token e sem gente');
    const embutida = h => { const M = '/*REGRAS*/', i = h.indexOf(M) + M.length; assert.ok(i > M.length, 'marcador das regras no lançador'); return JSON.parse(h.slice(i, h.indexOf(M, i)).replace(/\\u003c/g, '<')); };
    assert.equal(embutida(pagina), REGRAS, 'regras na página publicada');
    { const p = await browser.newPage(); await p.goto(base + '/?demo=1#/portal'); const f = await require('./quadro-pronto.cjs')(p, 'Módulo Administração');
      await f.waitForFunction(() => typeof Cad !== 'undefined' && Cad.D && typeof MT_APP !== 'undefined', null, { timeout: 60000 });
      assert.equal(embutida(await f.evaluate(() => MT_APP.gerarLinha(Cad.D))), REGRAS, 'regras no Linha.html da Administração'); await p.close(); }
    ok('regras iguais nos dois montadores; página publicada sem token nem gente');

    // 2. receptor v6 e celular sem pessoa
    { const D = drive(); D.modo = 'v6'; const m = await celular(D);
      assert.deepEqual(await m.t('capaz'), { ok: false, motivo: 'O receptor do Drive precisa ser atualizado para a versão 7.' });
      assert.equal((await m.t('evento', 'chk-1', R_OK('MET-01'))).recusou, 'receptor'); assert.equal((await m.t('enviarDoc', DOC('chk-1'))).erro, 'receptor');
      assert.equal(await m.t('pendentes'), 0, 'nada entra na fila'); assert.deepEqual(D.acoes(), [], 'nenhuma ação chk* vai ao receptor v6');
      D.modo = ''; assert.deepEqual(await m.t('capaz'), { ok: true, motivo: '' }, 'atualizado o receptor, liga na hora');
      await m.evaluate(() => localStorage.removeItem('linha.eu')); const r = await m.t('evento', 'chk-1', R_OK('MET-01')); assert.equal(r.recusou, 'sem-pessoa'); assert.match(r.motivo, /quem usa/);
      assert.equal((await m.t('foto', 'chk-1', 'f1', null)).recusou, 'sem-pessoa'); assert.equal((await m.t('enviarDoc', DOC('chk-1'))).erro, 'sem-pessoa'); assert.equal(await m.t('pendentes'), 0); await m.context().close();
      ok('receptor v6: desligado com o motivo e sem fila; sem pessoa não responde nem envia'); }

    // 3. cadastro publicado pelo ADM
    { const D = drive(), comum = await celular(D); await comum.t('sincronizar'); assert.equal(D.R.json('Checklist/cadastro.json'), null, 'celular comum não publica'); await comum.context().close();
      let l = await celular(D, { eu: 'L1', adm: true }); await l.clock.runFor(1500); await ate(() => D.R.json('Checklist/cadastro.json'), 'cadastro publicado ao abrir');
      const c = D.R.json('Checklist/cadastro.json'); assert.equal(c.rev, 7); assert.deepEqual(c.gente, [{ id: 'P1', t: '3', p: 'OPER', enviar: false }, { id: 'P2', t: '3', p: 'OPER', enviar: false }, { id: 'L1', t: '3', p: 'LID', enviar: true }]);
      assert.ok(!/Fictíci|"n":/.test(JSON.stringify(D.pedidos.filter(o => /^chk/.test(o.acao)))), 'nenhum nome sai do celular');
      const n = () => D.acoes().filter(a => a === 'chkCadastro').length; await l.t('sincronizar'); await l.abre(); await l.t('sincronizar'); assert.equal(n(), 1, 'reabrir sem mudança não publica de novo');
      const novo = rev => ({ a: 'linha-cadastro', op: { rev: 1, turnos: [], cats: [] }, meta: { linha: 'Linha Fictícia', geradoEm: `2026-12-23T1${rev}:00:00.000Z`, cadRev: rev, adms: ['L1'] }, gente: GENTE.gente.map(g => ({ ...g })), perfis: GENTE.perfis });
      await l.evaluate(o => VAC_LINHA_QR.aplicar(o), novo(8)); await ate(() => D.R.json('Checklist/cadastro.json').rev === 8, 'cadastro novo publicado ao receber'); await l.t('sincronizar'); assert.equal(n(), 2);
      D.modo = 'cai'; await l.evaluate(o => VAC_LINHA_QR.aplicar(o), novo(9)); await l.t('sincronizar'); await l.click('#dados'); assert.match(await l.locator('#turnoCad').innerText(), /não foi publicado/); await l.click('#dFecha');
      D.modo = ''; await l.t('sincronizar'); assert.equal(D.R.json('Checklist/cadastro.json').rev, 9, 'sem rede, publica quando ela volta'); await l.context().close();
      ok('ADM publica o cadastro sem nome, ao abrir e ao receber, só quando muda'); }

    // 4. sem rede, na ordem; 5. confirmação perdida e o que a fila atravessa
    { const { D, l } = await pronto('chk-1'); await l.context().close(); let m = await celular(D);
      assert.deepEqual((await m.t('lista')).map(x => [x.id, x.status, x.pendentes]), [['chk-1', 'aberto', 0]]); assert.equal((await m.t('abrir', 'chk-1')).rev, 1);
      await m.context().setOffline(true); D.pedidos.length = 0;
      for (const i of ['MET-01', 'MET-02', 'MET-03']) assert.match(await m.t('evento', 'chk-1', R_OK(i)), /^ev-/);
      await m.t('evento', 'chk-1', { acao: 'grupo', grupo: 'g1' }); await m.t('evento', 'chk-1', R_OK('SEG-01'));
      assert.equal(await m.t('pendentes', 'chk-1'), 5); assert.equal(await m.t('pendentes', 'outro'), 0); assert.equal(await m.sit('chk-1', 'MET-02'), 'ok', 'a tela já mostra a resposta'); assert.equal((await m.t('abrir', 'chk-1')).rev, 1, 'a revisão continua a do Drive');
      assert.deepEqual(D.pedidos, []); const s = await m.t('sincronizar', 'chk-1'); assert.deepEqual([s.ok, s.erro, s.pendentes], [false, 'rede', 5]);
      const off = await m.evaluate(async () => { const L = await VAC_LINHA_TURNO.lista(); return [L.length, L.offline, L[0].pendentes, L.motivo]; }); assert.deepEqual(off, [1, true, 5, 'Sem conexão com o Drive.']);
      await ate(async () => (await m.locator('#dados .dbad').textContent().catch(() => '')) === '5', 'bolinha com 5'); assert.match(await m.locator('#dados span').last().innerText(), /5 do checklist para enviar/);
      await m.click('#dados'); assert.match(await m.locator('#turnoN').innerText(), /5 para enviar/); assert.ok((await m.locator('#turnoVai').boundingBox()).height >= 44); assert.equal(await m.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      if (process.env.CAPTURAS) await m.screenshot({ path: path.join(process.env.CAPTURAS, 'fila-pendente.png') });
      await m.context().setOffline(false); await ate(async () => await m.t('pendentes') === 0, 'a rede voltou e a fila saiu sozinha'); await ate(() => m.locator('#turnoInfo').isHidden(), 'Dados e envio limpo');
      assert.deepEqual(respostas(D), ['MET-01:ok:P1', 'MET-02:ok:P1', 'MET-03:ok:P1', 'SEG-01:ok:P1']); assert.deepEqual(D.acoes().filter(a => !/Ler|Lista/.test(a)), ['chkResponder', 'chkGrupo', 'chkResponder'], 'na ordem, em lotes'); assert.deepEqual(D.doc('chk-1').grupos[0].porIds, ['P1']);
      // confirmado e a cópia nova não chegou: não conta como pendente nem some da tela; quando ela chega, sai do banco
      const banco = () => m.evaluate(() => new Promise(r => { const q = indexedDB.open('linha-turno'); q.onsuccess = () => { const c = q.result.transaction('fila').objectStore('fila').count(); c.onsuccess = () => { q.result.close(); r(c.result); }; }; }));
      await m.t('sincronizar', 'chk-1'); assert.equal(await banco(), 0, 'nada sobra no banco'); D.modo = 'semLer'; await m.t('evento', 'chk-1', R_OK('REG-01')); await m.t('sincronizar', 'chk-1');
      assert.deepEqual([await m.t('pendentes'), await banco(), await m.sit('chk-1', 'REG-01'), respostas(D).length], [0, 1, 'ok', 5]); D.modo = ''; await m.t('sincronizar', 'chk-1'); assert.deepEqual([await banco(), await m.sit('chk-1', 'REG-01')], [0, 'ok']);
      ok('sem rede: enfileira, mostra e conta; com rede: envia na ordem e limpa');

      D.modo = 'perde'; await m.t('evento', 'chk-1', R_OK('SEG-02')); await m.t('sincronizar', 'chk-1'); assert.equal(respostas(D).length, 6, 'o Drive gravou'); assert.equal(await m.t('pendentes'), 1, 'sem confirmação continua para enviar'); const rev = D.doc('chk-1').rev;
      D.modo = 'cai'; await m.abre(); assert.equal(await m.t('pendentes'), 1, 'sobrevive a recarregar'); assert.equal(await m.sit('chk-1', 'SEG-02'), 'ok');
      await m.evaluate(() => localStorage.setItem('linha.eu', 'P2')); await m.abre(); await m.t('evento', 'chk-1', R_OK('SEG-03'));
      D.props.TOKEN = 'grava-novo-ficticio'; D.modo = ''; const tk = await m.t('sincronizar', 'chk-1'); assert.equal(tk.erro, 'token'); assert.equal(tk.pendentes, 2, 'token recusado mantém a fila');
      await m.evaluate(() => { const c = JSON.parse(localStorage.getItem('linha.backup')); c.token = 'grava-novo-ficticio'; localStorage.setItem('linha.backup', JSON.stringify(c)); });
      await m.click('[data-m="chk"]'); await m.locator('#vacBar').waitFor(); assert.equal(await m.t('pendentes'), 2, 'sobrevive a trocar de módulo'); await m.clock.runFor(1500); await ate(async () => await m.t('pendentes') === 0, 'envia com outro módulo aberto');
      assert.equal(D.doc('chk-1').rev, rev + 1, 'o repetido não soma revisão'); assert.deepEqual(respostas(D).slice(5), ['SEG-02:ok:P1', 'SEG-03:ok:P2'], 'cada resposta com o autor original, sem duplicar');
      const R = D.doc('chk-1').respostas, passo = D.doc('chk-1').passos[0], seqs = R.concat(passo).map(r => r.seq).sort((a, b) => a - b); assert.deepEqual(seqs, [1, 2, 3, 4, 5, 6, 7, 8], 'seq não recomeça ao recarregar nem ao trocar de pessoa'); assert.equal(new Set(R.map(r => r.aparelho)).size, 1);
      ok('confirmação perdida não duplica; a fila atravessa recarga, módulo, pessoa e token');

      // tenta de novo sozinho, sem ninguém tocar
      // 1 s por vez, com uma ida à rede entre eles: num salto único os prazos de 30 e 40 s dos pedidos vencem antes de o receptor simulado responder
      await m.evaluate(() => localStorage.removeItem('linha.modelos.auto')); await m.abre(); await m.clock.runFor(1500); await m.t('sincronizar');   // nenhuma rodada da abertura no meio: a falha é uma só, e a espera é a primeira (30 s)
      await m.evaluate(() => { const f = window.fetch; window.R = []; window.fetch = (u, o) => { if (String(u).startsWith(location.origin)) return f(u, o); const b = JSON.parse(o.body), x = { q: b.nome || b.acao, fim: false }; R.push({ ...x, presos: R.filter(y => y.q === 'indice.json' && !y.fim).length }); const y = R.at(-1); return f(u, o).finally(() => { y.fim = true; }); }; });
      // o índice dos modelos fica sem resposta até o fim: a fila tem de sair com a busca ainda presa
      let solta; const preso = new Promise(r => { solta = r; }); D.antes = async o => { if (o.nome === 'indice.json') await preso; };
      D.modo = 'cai'; await m.t('evento', 'chk-1', R_OK('GMP-01')); await ate(() => m.evaluate(() => R.some(x => x.q === 'chkResponder' && x.fim)), 'a primeira falha'); D.modo = ''; assert.equal(await m.t('pendentes'), 1);
      let seg = 0; for (; seg < 300 && await m.t('pendentes'); seg++) { await m.clock.runFor(1000); await m.evaluate(() => fetch(location.href).then(r => r.text()).then(() => 0)); }
      const envios = await m.evaluate(() => R.filter(x => x.q === 'chkResponder')); solta(); D.antes = null;
      assert.equal(await m.t('pendentes'), 0, 'nova tentativa pelo relógio'); assert.equal(envios.length, 2, 'uma falha e um envio'); assert.ok(seg >= 25 && seg <= 45, 'a primeira espera é de 30 s: ' + seg + ' s'); assert.equal(envios[1].presos, 1, 'a fila não espera a busca de modelos');
      ok('com rede e falha, tenta de novo sozinho'); await m.context().close(); }

    // 6. recusados e erros do receptor
    { const { D, l } = await pronto('chk-1', 'chk-2'); const a = await celular(D), b = await celular(D); await a.t('abrir', 'chk-1'); await a.t('abrir', 'chk-2'); await b.t('abrir', 'chk-1');
      assert.equal((await a.t('evento', 'chk-1', { acao: 'responder', item: 'MET-01', v: 'nok', semFoto: 'sem câmera' })).recusou, 'obs', 'o que o celular já sabe é recusado na hora'); assert.equal(await a.t('pendentes'), 0);
      // a mesma pessoa em dois aparelhos: NOK em a; OK sem observação em b, que ainda não viu o NOK
      await a.t('evento', 'chk-1', { acao: 'responder', item: 'MET-01', v: 'nok', obs: 'vazando', semFoto: 'sem câmera' }); await a.t('sincronizar');
      D.modo = 'cai'; await b.t('evento', 'chk-1', R_OK('MET-01')); await b.t('evento', 'chk-1', R_OK('MET-02')); D.modo = ''; await b.t('sincronizar', 'chk-1');
      assert.equal(await b.t('pendentes'), 0); assert.deepEqual(respostas(D), ['MET-01:nok:P1', 'MET-02:ok:P1'], 'o recusado não trava os outros');
      const X = await b.t('recusados', 'chk-1'); assert.equal(X.length, 1); assert.deepEqual([X[0].erro, X[0].ev.item, X[0].porId], ['obs', 'MET-01', 'P1']); assert.match(X[0].motivo, /observação/); assert.equal(await b.sit('chk-1', 'MET-01'), 'nok', 'a tela volta a mostrar o que vale');
      await b.abre(); assert.match(await b.locator('#dados span').last().innerText(), /1 recusado no checklist/); await b.click('#dados'); assert.match(await b.locator('[data-turno-recusado]').innerText(), /Metro do turno · MET-01 · Ana Fictícia[\s\S]*Falta a observação/);
      if (process.env.CAPTURAS) await b.screenshot({ path: path.join(process.env.CAPTURAS, 'fila-recusado.png') }); await b.click('#dFecha');
      const novo = await b.t('evento', 'chk-1', R_OK('MET-01', { obs: 'vedação trocada', substitui: X[0].id })); await b.t('sincronizar', 'chk-1'); assert.notEqual(novo, X[0].id); assert.deepEqual(await b.t('recusados'), []); assert.equal(await b.sit('chk-1', 'MET-01'), 'ok'); assert.equal(D.doc('chk-1').respostas.at(-1).id, novo);
      ok('recusado sai da fila, aparece com o motivo e é refeito com id novo');

      // ilegível segura só aquele checklist; ocupado e falha de gravação seguram e saem depois
      const arq = D.R.arquivo('Checklist/turno/chk-1.json'), bom = arq.c; arq.c = '{quebrado'; await a.t('evento', 'chk-1', R_OK('MET-03')); await a.t('evento', 'chk-2', R_OK('MET-03')); await a.t('sincronizar');
      assert.equal(await a.t('pendentes', 'chk-1'), 1); assert.equal(await a.t('pendentes', 'chk-2'), 0, 'o outro checklist segue'); assert.equal((await a.t('fila'))[0].erro, 'ilegivel'); assert.equal(arq.c, '{quebrado', 'ilegível nunca é recriado'); arq.c = bom;
      D.R.sim.travaOcupada = true; assert.equal((await a.t('sincronizar', 'chk-1')).erro, 'ocupado'); D.R.sim.travaOcupada = false; D.R.sim.falha = () => { throw new Error('Drive fora'); }; assert.equal((await a.t('sincronizar', 'chk-1')).erro, 'falha'); assert.equal(await a.t('pendentes'), 1); D.R.sim.falha = null;
      assert.deepEqual([(await a.t('sincronizar', 'chk-1')).ok, await a.t('pendentes'), (await a.t('recusados')).length], [true, 0, 0]); assert.equal(respostas(D).filter(r => r.startsWith('MET-03')).length, 1);
      ok('ilegível, ocupado e falha de gravação mantêm na fila; o outro checklist não espera');
      await a.context().close(); await b.context().close();

      // 9. cancelado, já existe, reenvio e modelos
      const outro = await l.t('enviarDoc', DOC('chk-9')); assert.deepEqual([outro.ok, outro.erro, outro.id], [false, 'ja-existe', 'chk-1']); assert.match(outro.motivo, /Já existe/);
      const p = await celular(D, { eu: 'P1' }); assert.equal((await p.t('enviarDoc', DOC('chk-8', { turno: '1' }))).erro, 'sem-permissao'); await p.t('abrir', 'chk-2');
      await l.t('abrir', 'chk-2'); await l.t('evento', 'chk-2', { acao: 'editar', cancelar: true, motivo: 'turno sem produção' }); assert.equal((await l.t('sincronizar', 'chk-2')).ok, true); assert.equal((await l.t('abrir', 'chk-2')).status, 'cancelado');
      const re = await l.t('enviarDoc', DOC('chk-2', { turno: '2' })); assert.deepEqual([re.ok, re.status, re.repetido], [true, 'cancelado', true], 'o reenvio mostra que está cancelado');
      await p.t('evento', 'chk-2', { acao: 'concluir', linhaToda: true, motivo: 'x' }); await p.t('sincronizar', 'chk-2'); assert.equal((await p.t('recusados', 'chk-2'))[0].erro, 'cancelado'); assert.equal(await p.t('descartar', (await p.t('recusados'))[0].id), true); assert.equal((await p.t('recusados')).length, 0);
      D.modo = 'perde'; const D3 = DOC('chk-3', { turno: '1' }), sem = await l.t('enviarDoc', D3); assert.deepEqual([sem.ok, sem.erro], [false, 'rede'], 'sem confirmação nunca é enviado'); D.modo = ''; const de = await l.t('enviarDoc', D3); assert.deepEqual([de.ok, de.repetido, de.rev], [true, true, 1]);
      const mo = await l.t('salvarModelo', { id: 'mod-1', nome: 'Metro', modo: 'livre', rev: 0, celulas: [{ eq: 'METRO', nivel: 1 }] }); assert.equal(mo.modelo.rev, 1); assert.deepEqual((await p.t('modelos')).map(x => x.id), ['mod-1']); D.modo = 'cai'; assert.equal((await p.t('modelos')).length, 1, 'sem rede, os modelos guardados'); D.modo = '';
      assert.equal((await p.t('salvarModelo', { id: 'mod-2', nome: 'Outro', modo: 'livre', celulas: [{ eq: 'METRO', nivel: 1 }] })).erro, 'sem-permissao'); assert.equal((await l.t('apagarModelo', 'mod-1', 1)).ok, true);
      await p.context().close(); await l.context().close(); ok('cancelado expõe o status, já existe volta o id, envio só vale confirmado, modelos'); }

    // 7. foto
    { const { D, l } = await pronto('chk-1'); await l.context().close(); const m = await celular(D); await m.t('abrir', 'chk-1'); D.modo = 'cai';
      const foto = (id, w, h) => m.evaluate(async ([id, w, h]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').fillRect(0, 0, w, h); return VAC_LINHA_TURNO.foto('chk-1', id, await new Promise(r => c.toBlob(r, 'image/png'))); }, [id, w, h]);
      assert.equal(await foto('ft-1', 3000, 1500), 'ft-1'); await m.t('evento', 'chk-1', { acao: 'responder', item: 'MET-01', v: 'nok', obs: 'vazando', foto: ['ft-1'] }); assert.equal(await m.t('pendentes', 'chk-1'), 2, 'resposta e foto');
      assert.equal(await m.evaluate(() => VAC_LINHA_TURNO.foto('chk-1', 'ft-x', new Blob(['nada'])).catch(e => e.erro)), 'foto-ilegivel');
      D.modo = ''; D.R.sim.falha = (_o, nome) => { if (/ft-1/.test(nome)) throw new Error('Drive fora'); }; await m.t('sincronizar', 'chk-1');
      assert.deepEqual(respostas(D), ['MET-01:nok:P1'], 'a resposta segue sem esperar a foto'); assert.equal(await m.t('pendentes'), 1); assert.equal((await m.t('fila'))[0].tipo, 'foto'); await m.abre(); assert.equal(await m.t('pendentes'), 1, 'a foto sobrevive a recarregar');
      D.R.sim.falha = null; await m.t('sincronizar', 'chk-1'); assert.equal(await m.t('pendentes'), 0); assert.ok(D.R.arquivo('Checklist/turno/chk-1/ft-1.jpg'));
      assert.deepEqual(await m.evaluate(async () => { const b = await createImageBitmap(await VAC_LINHA_TURNO.verFoto('chk-1', 'ft-1')); return [b.width, b.height, await VAC_LINHA_TURNO.verFoto('chk-1', 'ft-2')]; }), [1280, 640, null]);
      await m.context().close(); ok('foto em 1280 px, depois da resposta, com fila própria'); }

    // 8. duas abas no mesmo celular
    { const { D, l } = await pronto('chk-1'); await l.context().close(); const a = await celular(D), b = await aba(a.context()); await a.t('abrir', 'chk-1'); D.modo = 'cai'; for (const i of ['MET-01', 'MET-02', 'MET-03']) await a.t('evento', 'chk-1', R_OK(i)); await a.t('sincronizar'); await b.t('sincronizar');
      D.modo = ''; D.pedidos.length = 0; let juntos = 0, max = 0; D.antes = async o => { if (o.acao !== 'chkResponder') return; max = Math.max(max, ++juntos); await new Promise(r => setTimeout(r, 120)); juntos--; };
      await Promise.all([a.t('sincronizar'), b.t('sincronizar'), a.t('sincronizar'), b.t('evento', 'chk-1', R_OK('SEG-01'))]); await b.t('sincronizar');
      assert.equal(max, 1, 'uma aba por vez'); const ids = D.pedidos.filter(o => o.acao === 'chkResponder').flatMap(o => o.chk.eventos.map(e => e.id)); assert.equal(ids.length, 4); assert.equal(new Set(ids).size, 4, 'nenhum evento sai duas vezes');
      assert.deepEqual(D.doc('chk-1').respostas.map(r => r.seq), [1, 2, 3, 4]); assert.equal(await a.t('pendentes'), 0);
      const avisos = await a.evaluate(async () => { const L = [], para = VAC_LINHA_TURNO.ouvir(x => L.push(x.id)); await VAC_LINHA_TURNO.evento('chk-1', { acao: 'responder', item: 'SEG-02', v: 'ok' }); await VAC_LINHA_TURNO.sincronizar('chk-1'); para(); const n = L.length; await VAC_LINHA_TURNO.evento('chk-1', { acao: 'responder', item: 'SEG-03', v: 'ok' }); await VAC_LINHA_TURNO.sincronizar('chk-1'); return [n > 0, L.length === n, L[0]]; });
      assert.deepEqual(avisos, [true, true, 'chk-1']); await a.context().close(); ok('duas abas não enviam em dobro; ouvir avisa e para'); }
}).catch(e => { console.error(e); process.exit(1); });
