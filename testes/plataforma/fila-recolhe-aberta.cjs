// FILA-RECOLHE-ABERTA e FILA-OUTRA-PASTA (25/12/2026) · Waste, Gel, Paradas, Equipamentos, Iniciativas e Linha 360°, três abas do mesmo computador. A alteração por gravar da aba que
// fechou passa para uma das que continuam abertas, uma vez só, sem F5; a de outra pasta não é gravada na atual e aparece com aviso e nome da pasta. Dados fictícios.
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [], so = process.argv[2];
if (so && !abas.MOD.some(m => m[0] === so)) { console.error('Módulo desconhecido: ' + so); process.exit(1); }   /* nome errado não passa sem testar nada */
(async () => {
  for (const mod of abas.MOD) { if (so && so !== mod[0]) continue;
    const caso = async (n, f) => { try { await f(); console.log('ok ' + mod[0] + ': ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + mod[0] + ': ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
    await abas(mod, 3, async (T, [A, B, C]) => {
      const { P1, P2 } = T;
      await caso('a aba fecha com alteração por gravar: uma das outras recolhe sem F5, e grava uma vez', async () => {
        for (const x of [A, B, C]) await T.fora(x, true); const [id] = await T.faz(A, 'um'); assert.equal((await T.est(A))[0], 1); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => (await T.est(B))[0] + (await T.est(C))[0] === 1, 'ninguém recolheu'); await B.p.waitForTimeout(4000); assert.equal((await T.est(B))[0] + (await T.est(C))[0], 1, 'as duas recolheram');
        await T.vazia([B, C]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      /* no Waste, a aba que sincroniza também recolhe (pendenteAtual), sem a espera que o vigia dá ao F5. Aqui vale só o vigia; a sincronização no meio do F5 é o caso seguinte (CI de 01/01/2027) */
      if (mod[0] === 'perdas') for (const x of [B, C]) await x.f.evaluate(() => { const r = WF.recolhe, c = WF.colher; let vig = 0; WF.recolhe = function () { return vig ? r.call(this) : Promise.resolve(0); }; WF.colher = async function () { vig++; try { return await c.call(this); } finally { vig--; } }; window.__volta = () => { WF.recolhe = r; WF.colher = c; }; });
      await caso('F5 com as outras abertas: a alteração continua com a aba dela', async () => { await T.abre(A); await T.fora(A, true); const [id] = await T.faz(A, 'dois'); await A.p.waitForTimeout(500); await T.f5(A); assert.deepEqual([(await T.est(A))[0], (await T.est(B))[0], (await T.est(C))[0]], [1, 0, 0]); await T.vazia([A]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      if (mod[0] === 'perdas') {
        for (const x of [B, C]) await x.f.evaluate(() => window.__volta());
        await caso('outra aba sincroniza no meio do F5: a alteração é gravada uma vez, e nenhuma aba fica com ela', async () => {
          await T.fora(A, true); const [id] = await T.faz(A, 'meio'); await A.p.waitForTimeout(500); let chegou; const saiu = new Promise(r => { chegou = r; });
          await A.p.route('**/*', async r => { if (r.request().isNavigationRequest() && r.request().frame() === A.p.mainFrame()) { chegou(); await new Promise(k => setTimeout(k, 3000)); } await r.fallback(); });
          const volta = T.f5(A); await saiu; await T.ate(async () => { await T.grava(B); return T.vezes(await T.ler(P1), id) === 1; }, 'a aba B não gravou', 20000); await volta; await A.p.unroute('**/*');
          assert.deepEqual([(await T.est(A))[0], (await T.est(B))[0], (await T.est(C))[0]], [0, 0, 0]); await T.vazia([A, B, C]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
        /* pessoas diferentes: quem alterou saiu no meio do F5 e outra entrou neste computador; a aba que grava é da que entrou. A auditoria e o autor do comentário são de quem alterou */
        await caso('outra aba, com outra pessoa, sincroniza no meio do F5: gravada uma vez, com o autor de quem alterou', async () => {
          const entra = (x, id, nome) => x.p.evaluate(([id, nome]) => { const c = 'vac.app.' + vacAppHost.scope + '.'; localStorage.setItem(c + 'vac.userId', id); localStorage.setItem(c + 'vac.user', nome); localStorage.setItem(c + 'vac.sessao', JSON.stringify({ id, ate: Date.now() + 3600000 })); }, [id, nome]);
          const pronta = async x => { x.f = await require('./quadro-pronto.cjs')(x.p, mod[1]); await x.f.waitForFunction(() => window.vacPagina?.pronto() && vacPagina.conectado(), null, { timeout: 20000 }); };   /* a casca abre o módulo de novo quando a pessoa muda */
          const eu = x => x.f.evaluate(() => [user(), userId()]), dono = await eu(A), outra = ['Pessoa de demonstração', '9001'];
          await T.fora(A, true); const [id] = await T.faz(A, 'autor'); await A.p.waitForTimeout(500); let chegou, segue; const saiu = new Promise(r => { chegou = r; }), gravou = new Promise(r => { segue = r; }), quadro = T.quadro;
          T.quadro = async x => { await gravou; return quadro(x); };   /* a 1ª pessoa só volta a entrar depois da gravação */
          await A.p.route('**/*', async r => { if (r.request().isNavigationRequest() && r.request().frame() === A.p.mainFrame()) { chegou(); await new Promise(k => setTimeout(k, 1000)); } await r.fallback(); });
          try { const volta = T.f5(A); volta.catch(() => { }); await saiu; await B.f.evaluate(() => { window.__antes = true; }); await entra(B, outra[1], outra[0]); await T.ate(async () => { await pronta(B); return String(await eu(B)) === String(outra) && !await B.f.evaluate(() => window.__antes); }, 'a outra pessoa não entrou na aba B', 30000);
            await T.ate(async () => { await T.grava(B); return T.vezes(await T.ler(P1), id) === 1; }, 'a aba B não gravou', 20000); assert.deepEqual(await eu(B), outra, 'quem está na aba B mudou antes da gravação');
            const b = await T.ler(P1), c = b.comments.find(x => x.id === id), l = b.audit.filter(x => x.a === 'Comentário').at(-1); assert.deepEqual({ comentario: [c.user, c.userId], auditoria: [l.u, l.uid] }, { comentario: dono, auditoria: dono }); await entra(B, dono[1], dono[0]); await B.p.waitForTimeout(2500); segue(); await volta;
          } finally { segue(); T.quadro = quadro; await A.p.unroute('**/*'); await entra(B, dono[1], dono[0]); await B.p.waitForTimeout(1500); for (const x of [A, B, C]) await T.ate(async () => { await pronta(x); return String(await eu(x)) === String(dono); }, 'a 1ª pessoa não voltou', 30000); }
          await T.vazia([A, B, C]); const b = await T.ler(P1); assert.equal(T.vezes(b, id), 1); assert.equal(b.comments.find(x => x.id === id).userId, dono[1]); });
      }
      /* os IDs não dizem qual valor ficou: o mesmo campo, alterado nas duas abas. A fila recolhida entra na ordem em que as alterações foram feitas */
      if (mod[0] !== 'perdas') for (const [antes, n] of [[true, 'antes'], [false, 'depois']]) await caso('mesmo campo nas duas abas, a da aba que fechou foi feita ' + n + ': ' + (mod[0] === 'gel' ? 'fica a primeira, e a segunda vai para o aviso' : 'fica o valor da última'), async () => {
        if (C.aberta) await T.fecha(C); if (!A.aberta) await T.abre(A); await T.fora(A, true); await T.fora(B, true); const V = [antes ? 'V1a' : 'V1b', antes ? 'V2a' : 'V2b'], [x, y] = antes ? [A, B] : [B, A];
        await T.hora(antes ? 10 : 30); await T.campo(x, V[0]); await T.hora(antes ? 20 : 40); await T.campo(y, V[1]); await A.p.waitForTimeout(500); await T.fecha(A);
        if (mod[0] !== 'gel') { await T.ate(async () => (await T.est(B))[0] === 2, 'não recolheu'); await T.vazia([B]); return assert.equal(T.valor(await T.ler(P1)), V[1]); }
        /* o Gel guarda o "antes" de cada alteração: a segunda, que não viu a primeira, não passa por cima dela */
        const conf = () => B.f.evaluate(() => FS.conf.map(c => c.copia.config && c.copia.config.zzMesmo)); await T.ate(async () => (await conf()).includes(V[1]), 'não recolheu'); await T.vazia([B]); assert.equal(T.valor(await T.ler(P1)), V[0]); assert.ok(!(await conf()).includes(V[0])); });
      /* no Waste só uma aba por vez tem alteração por gravar: a outra altera depois que ela fecha, sem ter visto o que ela fez. Fica o que foi feito antes, e a 2ª pessoa é avisada */
      else await caso('mesmo campo: a aba fecha com a alteração por gravar e outra altera em seguida: a primeira grava e a segunda não passa por cima calada', async () => {
        if (C.aberta) await T.fecha(C); if (!A.aberta) await T.abre(A); await T.fora(A, true); await T.fora(B, true);
        /* B só recolhe quando começa a gravar, já com o que viu na tela. Se recolhesse antes de digitar, teria visto o V1, e gravar V2 seria o certo (falhou no CI da 4.0.20) */
        await B.f.evaluate(() => { const F = vacFila('perdas'), r = F.recolher, c = commit; let digitou = false; F.recolher = async () => digitou ? r() : []; commit = (...a) => { digitou = true; return c(...a); }; window.__solta = () => { F.recolher = r; commit = c; }; });
        await T.hora(10); await T.campo(A, 'V1'); const idA = await A.f.evaluate(() => vacFila('perdas').aba); await A.p.waitForTimeout(500); await T.fecha(A); await T.hora(20);
        /* o navegador solta a trava da aba fechada um instante depois: antes disso ela ainda conta como aberta, e B gravaria sem recolher */
        await T.ate(() => B.f.evaluate(async id => { const F = vacFila('perdas'); return !(await F.presas()).has(id) && !F.vivas().some(x => x.id === id); }, idA), 'A ainda conta como aberta');
        const r = await T.campo(B, 'V2').then(() => '', e => e.message); await B.f.evaluate(() => window.__solta()); await T.vazia([B]); assert.equal(T.valor(await T.ler(P1)), 'V1');
        const nao = await B.f.evaluate(async () => (await WF.lerNao()).map(n => n.op.a.v.texto)); assert.ok(/mudou o mesmo campo/.test(r) || nao.join() === 'V2', 'calada: ' + r + ' · ' + nao);
        await B.f.evaluate(async () => { await WF.tiraNao(WF.nao.map(n => n.op.qid)); WF.mostra(); }); });
      await caso('reserva de aba que não existe mais, com a alteração já na fila de outra aba aberta: só a dona grava', async () => {
        if (!C.aberta) await T.abre(C); await T.fora(B, true); const [id] = await T.faz(B, 'reserva'), pag = mod[0];
        const qid = await B.f.evaluate(async ([q, pag]) => { const o = eval(q).at(-1); localStorage.setItem('vac.reserva.' + pag + '|' + o.qid, JSON.stringify({ pagina: pag, aba: 'aba-que-fechou', op: o })); return o.qid; }, [mod[4], pag]);
        assert.deepEqual(await C.f.evaluate(async pag => (await vacFila(pag).recolher()).length, pag), 0, 'pegou a alteração da outra aba'); await C.p.waitForTimeout(14000); assert.deepEqual([(await T.est(B))[0], (await T.est(C))[0]], [1, 0]);
        /* reserva de aba aberta, ainda sem registro na fila durável */
        assert.equal(await C.f.evaluate(async ([pag, qid]) => { const eu = vacFila(pag).aba, dela = vacFila(pag).vivas().find(x => x.id !== eu).id, k = 'vac.reserva.' + pag + '|q-viva'; localStorage.setItem(k, JSON.stringify({ pagina: pag, aba: dela, op: { qid: 'q-viva' } })); const n = (await vacFila(pag).recolher()).length; localStorage.removeItem(k); return n; }, [pag, qid]), 0, 'pegou a reserva de aba aberta');
        /* no Waste as duas pendências só se encontram se a outra aba caiu: a mais antiga entra antes da que já estava na fila */
        if (pag === 'perdas') assert.deepEqual(await B.f.evaluate(async () => { const o = JSON.parse(JSON.stringify(WF.Q.at(-1))); o.qid = 'q-antiga'; o._seq -= 1000; o.a.novoId = 'com-antiga'; localStorage.setItem('vac.reserva.perdas|q-antiga', JSON.stringify({ pagina: 'perdas', aba: 'aba-que-caiu', op: o })); await vacEditarBase('perdas', () => WF.recolhe(), () => ST.pending); return WF.Q.map(x => x.qid); }), ['q-antiga', qid], 'fila fora de ordem');
        /* Paradas, Equipamentos e Iniciativas: já na hora de recolher, antes de gravar, a fila está em ordem (a tela mostra o valor da última) */
        else if (pag !== 'gel') { const tem = await B.f.evaluate(() => Store.queue.map(x => x.qid)); assert.deepEqual(await B.f.evaluate(async pag => { const o = JSON.parse(JSON.stringify(Store.queue.at(-1))); o.qid = o.id && o.id === o.qid ? (o.id = 'q-antiga') : 'q-antiga'; o._seq -= 1000; localStorage.setItem('vac.reserva.' + pag + '|q-antiga', JSON.stringify({ pagina: pag, aba: 'aba-que-caiu', op: o })); const p = Store.perm; Store.perm = false; try { await vacFilaColher(Store); return Store.queue.map(x => x.qid); } finally { Store.perm = p; } }, pag), ['q-antiga', ...tem], 'fila fora de ordem'); }
        await T.vazia([B]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      await caso('aba da pasta 1 fecha e só há aba na pasta 2: nada é gravado na 2, e o aviso fixo diz o nome da pasta', async () => {
        await T.fecha(C); if (!A.aberta) await T.abre(A); await T.troca(B, P2); await T.fora(A, true); const [id] = await T.faz(A, 'tres'); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => /1 alteração de outra pasta espera[\s\S]*"Somente-Ficticio"/.test(await T.faixa(B)), 'sem aviso'); await T.grava(B); await B.p.waitForTimeout(1000); assert.equal((await T.est(B))[0], 0); assert.deepEqual([T.vezes(await T.ler(P2), id), T.vezes(await T.ler(P1), id)], [0, 0]);
        await T.f5(B); await T.ate(async () => /"Somente-Ficticio"/.test(await T.faixa(B)), 'o aviso não voltou depois do F5');
        await T.troca(B, P1); await T.vazia([B]); assert.deepEqual([T.vezes(await T.ler(P1), id), T.vezes(await T.ler(P2), id)], [1, 0]); assert.equal(await T.faixa(B), ''); });
      /* o módulo aberto troca de pasta sem trocar de espaço (fora da casca): a fila é a mesma, e a da outra pasta fica retida */
      await caso('recolhida por aba do mesmo espaço ligada a outra pasta: fica retida com aviso, não grava ali e entra na pasta dela', async () => {
        await T.abre(A); await T.ligaDentro(B, P2); await T.fora(A, true); const [id] = await T.faz(A, 'quatro'); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => (await T.est(B))[1] === 1, 'não ficou retida'); await T.grava(B); await B.p.waitForTimeout(800); assert.match(await T.faixa(B), /1 alteração de outra pasta espera[\s\S]*"Somente-Ficticio"/); assert.deepEqual(await T.est(B), [0, 1]); assert.deepEqual([T.vezes(await T.ler(P2), id), T.vezes(await T.ler(P1), id)], [0, 0]);
        await T.ligaDentro(B, P1); await T.vazia([B]); assert.deepEqual([T.vezes(await T.ler(P1), id), T.vezes(await T.ler(P2), id)], [1, 0]); await T.ate(async () => !(await T.faixa(B)), 'o aviso não saiu'); });
      /* a marca de pendência lida antes de a outra aba gravar o que recolheu: antes, a alteração seguinte ia pelo caminho antigo (base inteira), fora da fila, e se perdia */
      if (mod[0] === 'perdas') await caso('marca de pendência cujas alterações outra aba já gravou: a próxima alteração entra na fila e não se perde', async () => {
        if (!A.aberta) await T.abre(A); await T.troca(A, P1); await T.fecha(B); await T.fora(A, true); await T.faz(A, 'cinco'); const m = await A.f.evaluate(() => IDB.get('pending')); assert.equal(m.p, true);
        await T.vazia([A]); await A.f.evaluate(m => IDB.set('pending', m), m); await T.fora(A, true); await T.f5(A); const [id] = await T.faz(A, 'seis'); assert.equal((await T.est(A))[0], 1, 'a alteração ficou fora da fila');
        await T.vazia([A]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      await caso('sem erro na página', async () => assert.deepEqual([A, B, C].flatMap(x => x.erros), []));
    }).catch(e => { falhas.push(mod[0]); console.error('FALHA ' + mod[0] + ': ' + e.message.slice(0, 500)); });
  }
  if (falhas.length) { console.error('FALHA fila-recolhe-aberta: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok fila-recolhe-aberta');
})();
