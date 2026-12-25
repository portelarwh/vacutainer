// PARADAS-LEITURA-TROCA, 2ª rodada (3.2.198, devolução do juiz da coordenação no #403, 23/12/2026). Regra: só o NOME não encontrado
// (getFileHandle, já repetido) conta como base ausente. Nome achado e conteúdo que não abre (getFile() ou text() com NotFoundError por mais
// tempo que a releitura curta, ou sempre) é ERRO DE LEITURA: nada é gravado, a fila fica, o aviso diz que não conseguiu ler.
// Em b96382d, 12 falhas no text() viravam "ausente" e a gravação montava a base vazia por cima, sem erro; 4 falhas na abertura de uma
// estação que conhece a base diziam "não está mais em 00. Bases"; o Recriar pulava a conferência e cobria com a cópia antiga a base que
// outra estação tinha trazido de volta.
// Casos, nos 4 módulos (Paradas, Equipamentos, Iniciativas, Linha 360°):
//   1 gravar, estação que não conhece a base: text() 12 vezes · getFile() 12 vezes · text() sempre → arquivo igual, erro de leitura
//   2 abrir, estação que conhece a base: text() 4 vezes · getFile() sempre → sem "não está mais", sem perguntar "Criar a base", erro de leitura
//   3 Recriar: a base sumiu e outra estação a trouxe de volta; o nome some por um instante (2 vezes) → nada recriado, o registro dela fica
//     · Recriar com text() 4 vezes → nada gravado
//   4 depois de achar a base, o erro de leitura não fica na tela
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MODS = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json', 'paradas'],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', 'equip'],
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', 'inic'],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', 'linha'],
];
const so = process.argv[2], falhas = [];
(async () => {
  for (const [rota, titulo, arq, ls] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async A => {
      const f = A.f, ler = () => A.p.evaluate(n => __ler(n), arq);
      const marcas = d => ((d && d.auditoria) || []).filter(a => a && /^marca-/.test(a.acao || '')).map(a => a.acao).join();
      const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${titulo} · ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(titulo + ' · ' + nome + ' · ' + info); };
      await f.waitForFunction(() => Store.dir && Store.perm);
      await f.evaluate(([arq, ls]) => {
        const P = FileSystemFileHandle.prototype, g = P.getFile, B = Blob.prototype, tx = B.text, D = FileSystemDirectoryHandle.prototype, gh = D.getFileHandle;
        const N = window.__nf = { getFile: 0, text: 0, handle: 0 }, troca = () => Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError'));
        /* getFile e text: N falhas em CADA leitura (vacLerSemTroca), não N no total. Com um total só, outra leitura do mesmo arquivo em curso gastava parte das
           falhas, a 4ª tentativa desta abria e não havia erro nenhum (CI, 24/12/2026, Iniciativas). Fora de uma leitura, falha enquanto o caso durar */
        const DE = new WeakMap(), ler0 = vacLerSemTroca, falha = (x, q) => { if (!(N[q] > 0)) return false; const c = DE.get(x); if (!c) return true; if (c[q] >= N[q]) return false; c[q]++; return true; };
        vacLerSemTroca = (abrir, ...r) => { const c = { getFile: 0, text: 0 }; return ler0(async () => { const h = await abrir(); DE.set(h, c); return h; }, ...r); };
        P.getFile = async function () { if (this.name === arq && falha(this, 'getFile')) return troca(); const x = await g.call(this); if (DE.has(this)) DE.set(x, DE.get(this)); return x; };
        B.text = function () { if (this instanceof File && this.name === arq && falha(this, 'text')) return troca(); return tx.call(this); };
        D.getFileHandle = function (nome, o) { if (nome === arq && !(o && o.create) && N.handle > 0) { N.handle--; return troca(); } return gh.call(this, nome, o); };
        window.__esquece = () => { localStorage.removeItem(ls + '.bases.conhecidas'); localStorage.removeItem(ls + '.base.conhecida'); for (const k of Object.keys(localStorage)) if (/bases?\.conhecidas?$/.test(k) && k.includes(ls)) localStorage.removeItem(k); Store.sumiu = false; };
        window.__erro = () => [Store.lastErr, Store.readErr].filter(Boolean).join(' · ');
        window.__limpa = async () => { N.getFile = N.text = N.handle = 0; await Store.reload(); while (Store._lendoN || Store.saving) await new Promise(r => setTimeout(r, 20)); Store.lastErr = ''; Store.readErr = ''; };
        window.__perguntas = []; window.confirm = m => { __perguntas.push(String(m)); return true; };
      }, [arq, ls]);
      const LEU = /não consegui ler|não abriu/i;

      // 1 · gravar numa estação que não conhece a base
      for (const [onde, n] of [['text', 12], ['getFile', 12], ['text', 999]]) {
        const antes = await ler();
        const r = await f.evaluate(async ([onde, n]) => { await __limpa(); __esquece(); const sv = !!Store.saving; while (Store.saving) await new Promise(r => setTimeout(r, 50)); __nf[onde] = n; Store.lastErr = ''; Store.readErr = ''; await Store.save(); const e = __erro(), sobrou = JSON.stringify(__nf); __nf[onde] = 0; return e + ' [sobrou ' + sobrou + ']' + (sv ? ' [gravava]' : '') + ' [base ' + (Store.baseFound ? 'achada' : 'não achada') + ', fila ' + Store.queue.length + ']'; }, [onde, n]);
        const depois = await ler();
        caso(depois.revId === antes.revId && (depois.rev || 0) === (antes.rev || 0) && LEU.test(r), `1 gravar com ${onde}() ${n === 999 ? 'sempre' : n + ' vezes'}: arquivo igual e erro de leitura`, `rev ${antes.rev}→${depois.rev} · revId ${antes.revId}→${depois.revId} · tamanho ${JSON.stringify(antes).length}→${JSON.stringify(depois).length} · ${JSON.stringify(r)}`);
      }

      // 2 · abrir numa estação que conhece a base
      /* fundo: outra leitura do mesmo arquivo (a releitura ao voltar à janela, por exemplo) começa 60 ms depois e atravessa as duas tentativas */
      for (const [onde, n, fundo] of [['text', 4], ['getFile', 999], ['text', 4, true]]) {
        const r = await f.evaluate(async ([onde, n, fundo]) => { await __limpa(); __perguntas.length = 0; __nf[onde] = n; const outra = fundo && new Promise(ok => setTimeout(() => ok(Store.reload()), 60)); await Store.reload(); const a = { sumiu: !!Store.sumiu, erro: __erro() };
          __nf[onde] = n; Store.lastErr = ''; Store.readErr = ''; await Store.usar(Store.dir.raiz || Store.dir).catch(e => { a.usar = e.message; }); __nf[onde] = 0;
          return { ...a, sumiu2: !!Store.sumiu, erro2: __erro(), perguntas: __perguntas.slice() }; }, [onde, n, fundo]);
        caso(!r.sumiu && !r.sumiu2 && LEU.test(r.erro) && LEU.test(r.erro2) && !/não está mais/.test(r.erro + r.erro2) && !r.perguntas.some(p => /Criar a base/.test(p)),
          `2 abrir com ${onde}() ${n === 999 ? 'sempre' : n + ' vezes'}${fundo ? ', com outra leitura do arquivo em curso' : ''}: erro de leitura, sem "não está mais" e sem perguntar "Criar a base"`, JSON.stringify(r).slice(0, 500));
      }

      // 3 · Recriar com a base de volta (outra estação)
      {
        await f.evaluate(() => __limpa());
        const base = await ler();
        await A.p.evaluate(async n => { await fixtureDir.removeEntry(n); }, arq);
        const sumiu = await f.evaluate(async () => { await Store.reload(); return !!Store.sumiu; });
        const deA = { ...base, rev: (base.rev || 0) + 5, revId: 'r-outra-estacao', auditoria: [...(base.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Outra Pessoa Fictícia', acao: 'marca-A', txt: '' }] };
        await A.p.evaluate(async ([n, o]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, [arq, deA]);
        const r = await f.evaluate(async () => { __nf.handle = 2; await Store.recriar(); const e = __erro(); __nf.handle = 0; return { e, recriando: !!Store._recriar }; });
        const d = await ler();
        caso(sumiu && /marca-A/.test(marcas(d)) && (d.rev || 0) >= deA.rev && !r.recriando, '3 Recriar com a base de volta e o nome sumindo por um instante: nada recriado, o registro da outra estação fica',
          `sumiu ${sumiu} · marcas ${marcas(d)} · rev ${d.rev} · ${JSON.stringify(r)}`);
        // Recriar com o conteúdo que não abre
        await A.p.evaluate(async n => { await fixtureDir.removeEntry(n); }, arq);
        await f.evaluate(async () => { await Store.reload(); });
        const deA2 = { ...d, rev: (d.rev || 0) + 5, revId: 'r-outra-estacao-2', auditoria: [...(d.auditoria || []), { em: '2026-11-15T13:00:00.000Z', por: 'Outra Pessoa Fictícia', acao: 'marca-A2', txt: '' }] };
        await A.p.evaluate(async ([n, o]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, [arq, deA2]);
        const r2 = await f.evaluate(async () => { __nf.text = 4; await Store.recriar(); const e = __erro(); __nf.text = 0; return e; });
        const d2 = await ler();
        caso(d2.revId === deA2.revId && /marca-A2/.test(marcas(d2)), '3 Recriar com text() 4 vezes: nada gravado por cima', `revId ${d2.revId} · ${JSON.stringify(r2)}`);
      }

      // 4 · achada a base, o erro de leitura sai da tela
      {
        const r = await f.evaluate(async () => { __nf.text = 4; await Store.reload(); const e1 = __erro(); __nf.text = 0; await Store.reload(); return { e1, e2: __erro(), achou: !!Store.baseFound }; });
        caso(LEU.test(r.e1) && r.e2 === '' && r.achou, '4 depois de achar a base, o erro de leitura não fica na tela', JSON.stringify(r));
      }
      assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s):\n' + falhas.join('\n'));
  console.log('ok leitura-troca-longa');
})().catch(e => { console.error(e); process.exit(1); });
