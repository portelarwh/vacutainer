// LEITURA-CRIA (3.2.209, coordenação 23/12/2026). Numa estação que não conhece a base, sem o arquivo na pasta, Paradas, Equipamentos,
// Iniciativas e Linha 360° criavam a base vazia na 1ª gravação, sem perguntar, mesmo numa pasta que já tem outras bases da plataforma
// (sinal de pasta em uso: a base pode estar em outra pasta). Regra:
//   1 pasta em uso: não cria sem perguntar; pergunta uma vez ("A base de <página> não está nesta pasta. Criar uma nova?"); "Cancelar" mantém a
//     fila, nada é criado e não pergunta de novo em laço
//   2 "OK" cria a base com a alteração da fila
//   3 Linha 360°: no Mapa por cima da ficha (SOBRE-CRIA) não pergunta nem cria
//   4 pasta sem nenhuma base da plataforma: cria como antes, sem perguntar
//   5 Waste e Administração: a cópia "antes" do Restaurar é o arquivo da pasta (lido com vacLerSemTroca), não a cópia em memória
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MODS = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json', 'paradas'],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', 'equip'],
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', 'inic'],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', 'linha'],
];
const so = process.argv[2], falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
const PERGUNTA = /não está nesta pasta\. Criar uma nova\?/;
(async () => {
  for (const [rota, titulo, arq, ls] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async A => {
      const f = A.f, existe = () => A.p.evaluate(async n => { try { await fixtureDir.getFileHandle(n); return true; } catch (e) { return false; } }, arq);
      const tira = (todas = false) => A.p.evaluate(async ([n, todas]) => { for (const [k, h] of [...await Array.fromAsync(fixtureDir.entries())]) if (h.kind === 'file' && (k === n || (todas && /\.json$/.test(k)))) await fixtureDir.removeEntry(k); }, [arq, todas]);
      await f.waitForFunction(() => Store.dir && Store.perm);
      await f.evaluate(ls => {
        window.__perg = []; window.__resp = false; window.confirm = m => { __perg.push(String(m)); return __resp; };
        window.__prepara = async () => { localStorage.removeItem(ls + '.bases.conhecidas'); localStorage.removeItem(ls + '.base.conhecida'); Store.sumiu = false; Store._criarOk = null; Store._criarNao = null;
          await Store.reload(); while (Store.saving) await new Promise(r => setTimeout(r, 50)); Store.sumiu = false; Store.lastErr = ''; Store.readErr = ''; __perg.length = 0;
          Store.queue.push({ k: 'teste-leitura-cria', id: 'lc-' + Date.now(), qid: 'lc-' + Date.now(), em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem }); };
        window.__estado = () => ({ perguntas: __perg.filter(m => /Criar/.test(m)).length, pergunta: __perg.join(' | ').slice(0, 300), erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300), fila: Store.queue.length });
      }, ls);
      const n = titulo.replace('Módulo ', '');

      // 1 · pasta em uso, Cancelar
      await tira();
      const r1 = await f.evaluate(async () => { await __prepara(); __resp = false; await Store.save(); await Store.save(); await Store.save(); return __estado(); });
      const e1 = await existe();
      caso(!e1 && r1.perguntas === 1 && PERGUNTA.test(r1.pergunta) && r1.fila >= 1 && /não está nesta pasta/.test(r1.erro) && /Trocar pasta, no alto da plataforma, e escolha esta mesma pasta/.test(r1.erro),
        `${n} · 1 pasta em uso: pergunta uma vez, Cancelar mantém a fila, nada é criado e o aviso diz como criar depois (Trocar pasta, a mesma pasta)`, `criou ${e1} · ${JSON.stringify(r1)}`);

      // 2 · o caminho do aviso: escolher de novo a mesma pasta (usar) pergunta outra vez; OK cria
      const r2 = await f.evaluate(async () => { __perg.length = 0; __resp = true; await Store.usar(await parent.showDirectoryPicker()); while (Store.saving) await new Promise(r => setTimeout(r, 50)); return __estado(); });
      const e2 = await existe();
      caso(e2 && r2.perguntas === 1 && r2.fila === 0, `${n} · 2 escolher de novo a mesma pasta pergunta outra vez; OK cria a base com a alteração da fila`, `criou ${e2} · ${JSON.stringify(r2)}`);

      // 3 · Linha 360°: Mapa por cima da ficha não pergunta nem cria
      if (rota === 'linha') {
        await tira();
        const r3 = await f.evaluate(async () => { await __prepara(); const H = parent.vacAppHost, s = H.sobre; H.sobre = () => ({ id: 'linha' }); __resp = true; try { await Store.save(); } finally { H.sobre = s; } return __estado(); });
        const e3 = await existe();
        caso(!e3 && r3.perguntas === 0 && r3.fila >= 1 && /abra a Linha 360° pelo menu da plataforma/.test(r3.erro), `${n} · 3 no Mapa por cima da ficha não pergunta nem cria; o aviso diz onde criar`, `criou ${e3} · ${JSON.stringify(r3)}`);
      }

      // 6 e 7 · "Não" ao escolher a pasta vale para a gravação seguinte (relato do chat do celular, 23/12/2026): nada é criado e não pergunta de novo
      if (rota !== 'linha') for (const [k, todas] of [[6, false], [7, true]]) {
        await tira(todas);
        const r6 = await f.evaluate(async () => { await __prepara(); __resp = false; const ok = await Store.usar(await parent.showDirectoryPicker()) ?? null;   /* Paradas devolve false; Equipamentos e Iniciativas, nada */ while (Store.saving) await new Promise(r => setTimeout(r, 50));
          Store.queue.push({ k: 'teste-leitura-cria', id: 'lc6-' + Date.now(), qid: 'lc6-' + Date.now(), em: '2026-11-15T12:01:00.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem });
          try { await Store.save(); } catch (e) { } try { await Store.save(); } catch (e) { } while (Store.saving) await new Promise(r => setTimeout(r, 50)); return Object.assign(__estado(), { usar: ok }); });
        const e6 = await existe();
        caso(!e6 && r6.usar !== true && r6.perguntas === 1 && /não está nesta pasta; nada foi gravado/.test(r6.erro) && r6.fila >= 1, `${n} · ${k} "Não" ao escolher a pasta ${todas ? 'sem nenhuma base' : 'em uso'}: a gravação seguinte não cria nem pergunta de novo; a fila fica`, `criou ${e6} · ${JSON.stringify(r6)}`);
      }

      // 4 · pasta sem nenhuma base: cria como antes
      await tira(true);
      const r4 = await f.evaluate(async () => { await __prepara(); __resp = false; await Store.save(); return __estado(); });
      const e4 = await existe();
      caso(e4 && r4.perguntas === 0 && r4.fila === 0, `${n} · 4 pasta sem nenhuma base: cria sem perguntar`, `criou ${e4} · ${JSON.stringify(r4)}`);
      assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }

  // 5 · a cópia "antes" do Restaurar é o arquivo da pasta
  const copiaAntes = async (A, dirBk, arq) => A.p.evaluate(async ([dirBk, arq]) => {
    let d = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio');
    for (const p of dirBk.split('/')) d = await d.getDirectoryHandle(p);
    const base = arq.replace(/\.json$/, ''), L = [];
    for await (const [k, h] of d.entries()) if (h.kind === 'file' && k.startsWith(base) && /antes/.test(k)) L.push(await (await h.getFile()).text());
    return L;
  }, [dirBk, arq]);
  const marcaNoDisco = `async (dir, arq) => { const h = await dir.getFileHandle(arq), o = JSON.parse(await (await h.getFile()).text()); o.marcaDisco = 'só no disco'; const w = await h.createWritable(); await w.write(JSON.stringify(o)); await w.close(); }`;
  if (!so || so === 'perdas') await duas('perdas', 'Módulo Waste', async A => {
    const r = await A.f.evaluate(async m => { window.confirm = () => true; const marca = eval(m); await marca(ST.dir, BASE_FN);
      const d = JSON.parse(JSON.stringify(B)); const ok = await restoreBase(d, 'copia-teste.json'); return { ok, bk: PAGE.backupDir, arq: BASE_FN }; }, marcaNoDisco);
    const L = await copiaAntes(A, r.bk, r.arq);
    caso(r.ok && L.length === 1 && /só no disco/.test(L[0]), 'Waste · 5 a cópia "antes" do Restaurar é o arquivo da pasta', `${JSON.stringify(r)} · cópias ${L.length} · marca ${L.map(t => /só no disco/.test(t))}`);
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
  }, ['A']);
  if (!so || so === 'portal') await duas('portal', 'Módulo Administração', async A => {
    const r = await A.f.evaluate(async m => { window.confirm = () => true; App.show('config'); const marca = eval(m); await marca(Store.dir, PAGE.baseFile);
      return { copia: JSON.stringify(Store.B), bk: PAGE.backupDir, arq: PAGE.baseFile }; }, marcaNoDisco);
    await A.f.setInputFiles('#cRest', { name: 'portal-base_copia.json', mimeType: 'application/json', buffer: Buffer.from(r.copia) });
    await A.f.waitForFunction(() => (Store.B.audit || Store.B.auditoria || []).some(a => /restaurada/i.test(JSON.stringify(a))) || !Store.saving, null, { timeout: 15000 }).catch(() => {});
    await A.p.waitForTimeout(1500);
    const L = await copiaAntes(A, r.bk, r.arq);
    caso(L.length === 1 && /só no disco/.test(L[0]), 'Administração · 5 a cópia "antes" do Restaurar é o arquivo da pasta', `${r.bk} · cópias ${L.length} · marca ${L.map(t => /só no disco/.test(t))}`);
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
  }, ['A']);

  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s):\n' + falhas.join('\n'));
  console.log('ok leitura-cria');
})().catch(e => { console.error(e); process.exit(1); });
