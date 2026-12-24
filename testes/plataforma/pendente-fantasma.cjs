// PENDENTE-FANTASMA · Waste e Administração (base inteira pendente), duas abas do mesmo computador. A 2ª abre com a 1ª tendo alteração por gravar: a marca é da 1ª, a 2ª não a copia.
// Antes a 1ª gravava e ficava sem poder alterar de novo até a 2ª fechar ou recarregar. Dona fechada: a pendência passa para quem abre, e grava uma vez. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs'), falhas = [], so = process.argv[2];
const MOD = [['perdas', 'Módulo Waste', 'perdas-base.json'], ['portal', 'Módulo Administração', 'portal-base.json']];
const trava = () => { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = function (...a) { if (sessionStorage.getItem('__fora') === '1') return Promise.reject(new DOMException('pasta fora do ar', 'NotReadableError')); return o.apply(this, a); }; };
/* uma alteração pelo caminho da página; devolve o nome da recusa, ou '' */
const faz = async t => { try {
  if (PAGE.id === 'portal') await Store.commit('Teste ' + t, b => { b.config.zzTeste = t; });
  else { const x = B.comments.find(c => c.id === 'COM-F'), v = { tipo: 'comentário', texto: t }; await commit('Teste ' + t, opMut('comentario', x ? { ed: true, id: x.id, novoId: uid(), ordem: x.ordem, v, viu: { ...x }, viuF: Object.fromEntries(Object.keys(v).map(k => [k, x[k]])) } : { ed: false, id: null, novoId: 'COM-F', ordem: '900', v }), 'ordem 900'); }
  return ''; } catch (e) { return e.name; } };
const pend = () => PAGE.id === 'portal' ? Store.pending : ST.pending, grava = () => (PAGE.id === 'portal' ? Store.sync(true) : syncNow(true)).then(() => '', e => e.name);
(async () => {
  for (const [mod, tit, arq] of MOD) { if (so && so !== mod) continue;
    const caso = async (n, f) => { try { await f(); console.log('ok ' + mod + ': ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + mod + ': ' + n + ': ' + e.message.slice(0, 400).replace(/\s+/g, ' ')); } };
    /* cada caso com pasta, navegador e abas novos: um não herda o bloqueio do outro */
    for (const cena of ['frente', 'fundo', 'fecha', 'aberta', 'parada']) await duas(mod, tit, async (A, B) => {
      const quadro = async X => { const h = await X.p.locator('iframe[title="' + tit + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame(); await X.f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); await X.p.waitForTimeout(2500); };   /* passa da marca de pendente, a cada 2 s */
      const fora = (X, v) => X.p.evaluate(v => sessionStorage.setItem('__fora', v ? '1' : ''), v), ler = () => B.p.evaluate(async a => { const r = await navigator.storage.getDirectory(), d = await (await r.getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return __lerArquivo(d, a); }, arq);   /* LEITOR-ARQUIVO: o app troca o arquivo no meio da leitura */
      const valor = b => mod === 'portal' ? b.config.zzTeste : b.comments.find(c => c.id === 'COM-F')?.texto, vezes = (b, t) => b.audit.filter(a => a.a === 'Teste ' + t).length;
      const salva = async X => { let r; for (let i = 0; i < 20; i++) { r = await X.f.evaluate(grava); if (!r && !(await X.f.evaluate(pend))) return; await X.p.waitForTimeout(400); } throw new Error('não gravou: ' + r); };
      for (const X of [A, B]) { await X.p.addInitScript(trava); await X.p.reload(); await quadro(X); }
      assert.equal(await A.f.evaluate(faz, 'V0'), ''); await salva(A); assert.equal(valor(await ler()), 'V0', 'preparo');
      const velho = cena === 'fundo'; if (cena === 'frente' || velho) await caso('a 2ª abre com a 1ª pendente' + (velho ? ' e em segundo plano' : '') + ': a 1ª grava e continua alterando', async () => {
        const v = velho ? 'S' : 'F'; await fora(A, true); assert.equal(await A.f.evaluate(faz, v + '1'), ''); assert.equal(await A.f.evaluate(pend), true);
        if (velho) await A.f.evaluate(() => { const F = vacFila(PAGE.id), s = localStorage.setItem.bind(localStorage), g = () => s('vac.aba.' + PAGE.id + '.' + F.aba, JSON.stringify({ t: Date.now() - 60000, pend: F.pend })); g(); setInterval(g, 40); });
        await B.p.reload(); await quadro(B); const copiou = await B.f.evaluate(pend); await fora(A, false); await salva(A); assert.equal(valor(await ler()), v + '1');
        const recusa = await A.f.evaluate(faz, v + '2'); assert.deepEqual({ copiou, recusa }, { copiou: false, recusa: '' }); await salva(A);
        await B.p.waitForTimeout(2500); const b = await ler(); assert.deepEqual([valor(b), vezes(b, v + '1'), vezes(b, v + '2')], [v + '2', 1, 1]);
        await B.p.reload(); await quadro(B); assert.equal(await B.f.evaluate(faz, v + '3'), ''); await salva(B); assert.equal(valor(await ler()), v + '3'); await A.f.evaluate(grava); });
      else if (cena !== 'fecha') await caso('a 2ª já aberta quando a dona fecha sem gravar: ' + (cena === 'parada' ? 'sem ninguém mexer, ela grava a pendência da dona; depois altera' : 'a 2ª altera e grava, e a pendência da dona vai junto'), async () => { await fora(A, true); await fora(B, true); assert.equal(await A.f.evaluate(faz, 'P1'), ''); await A.p.waitForTimeout(500);
        await B.p.reload(); await quadro(B); assert.equal(await B.f.evaluate(pend), false, 'copiou a marca'); await A.p.close(); await fora(B, false);
        if (cena === 'parada') { for (let i = 0; i < 60 && valor(await ler()) !== 'P1'; i++) await B.p.waitForTimeout(500); assert.equal(valor(await ler()), 'P1', 'não gravou sozinha'); } else await B.p.waitForTimeout(500);
        /* outro campo, para a alteração da dona não ser trocada pela da 2ª de propósito */
        const p2 = () => B.f.evaluate(async () => { try { if (PAGE.id === 'portal') await Store.commit('Teste P2', b => { b.config.zzOutro = 'P2'; }); else await commit('Teste P2', opMut('comentario', { ed: false, id: null, novoId: 'COM-G', ordem: '901', v: { tipo: 'comentário', texto: 'P2' } }), 'ordem 901'); return ''; } catch (e) { return e.name; } }); let r = await p2(); for (let i = 0; i < 20 && r === 'VacSemLeitura'; i++) { await B.p.waitForTimeout(500); r = await p2(); }   /* clique bem na hora em que ela conecta: recusado com aviso, a pessoa clica de novo */ assert.equal(r, ''); await salva(B);
        const b = await ler(); assert.deepEqual([valor(b), mod === 'portal' ? b.config.zzOutro : b.comments.find(c => c.id === 'COM-G')?.texto, vezes(b, 'P1'), vezes(b, 'P2')], ['P1', 'P2', 1, 1]); });
      else await caso('a dona fecha sem gravar: quem abre recebe a pendência e grava uma vez', async () => { await fora(A, true); assert.equal(await A.f.evaluate(faz, 'Q1'), ''); await A.p.waitForTimeout(500); await A.p.close();
        await fora(B, true); await B.p.reload(); await quadro(B); assert.equal(await B.f.evaluate(pend), true, 'não recebeu'); await fora(B, false); await salva(B); const b = await ler(); assert.deepEqual([valor(b), vezes(b, 'Q1')], ['Q1', 1]); });
    }, ['A', 'A']).catch(e => { falhas.push(mod); console.error('FALHA ' + mod + ': ' + e.message.slice(0, 500)); });
  }
  if (falhas.length) { console.error('FALHA pendente-fantasma: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok pendente-fantasma');
})();
