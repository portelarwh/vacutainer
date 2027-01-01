// LEITURA-CRIA (3.2.216, coordenação 23/12/2026). Numa estação que não conhece a base, sem o arquivo na pasta, Paradas, Equipamentos,
// Iniciativas e Linha 360° criavam a base vazia na 1ª gravação, sem perguntar, mesmo numa pasta que já tem outras bases da plataforma
// (sinal de pasta em uso: a base pode estar em outra pasta). Regra:
//   1 pasta em uso: não cria sem perguntar; pergunta uma vez ("A base de <página> não está nesta pasta. Criar uma nova?"); "Cancelar" mantém a
//     fila, nada é criado e não pergunta de novo em laço
//   2 "OK" cria a base com a alteração da fila
//   3 Linha 360°: no Mapa por cima da ficha (SOBRE-CRIA) não pergunta nem cria
//   4 pasta sem nenhuma base da plataforma: cria como antes, sem perguntar
//   5 Waste e Administração: a cópia "antes" do Restaurar é o arquivo da pasta (lido com vacLerSemTroca), não a cópia em memória
//   6/7 "Não" ao escolher a pasta (em uso ou sem nenhuma base) vale para a gravação seguinte; com fila, a faixa fixa diz o motivo e a saída (juiz, P2),
//     também na Linha 360° (juiz, P3)
//   9 (juiz, r3) "Não" na primeira abertura (sem pasta), com a fila vazia, e depois duas edições: a faixa diz o motivo e a saída
//   10 (juiz, r3) a pasta desfeita (o "Não" devolve dir = null) durante uma leitura em curso: nenhum "Não consegui ler … Cannot read properties"
//   11 (juiz, r4) o init() troca a pasta por outro objeto da MESMA pasta enquanto o reload() do usar() lê: não pergunta "Criar?" e fica com a pasta
//   11b (juiz, r4) a pasta sai (dir = null) enquanto o reload() do usar() lê: "abandonado", sem pergunta e sem voltar à pasta anterior
//   11c (coordenação, r4) vacMesmaPasta sempre com erro e ninguém mais lendo: o usar() relê a pasta atual uma vez e a tela fica com a base
//   11d (coordenação, r4) a pasta muda também na releitura: aviso visível, nunca tela sem dado e sem aviso
//   8 (juiz, caso v4) com a pergunta "Criar uma nova?" aberta, outra estação grava a base (rev 77): o OK não cria por cima; a gravação relê e
//     sai rev 78 com a base da outra estação e a minha alteração. A pergunta é feita com a trava de gravação solta (LINHA-SAVE-ABAS)
//   12 (juiz, r5, P2-2) 00. Bases sem esta base e só com "<base> - Copia.json" ou "leia-me.txt": pergunta (a cópia é citada); só arquivos do
//     sistema (desktop.ini, Thumbs.db, ~$…, .tmp): cria sem perguntar; só uma subpasta (Antigas/) pergunta; só Preferencias/, que a plataforma
//     cria, não conta (P3-1 do juiz, 3.2.216)
//   13 (juiz, r5, P2-1) o módulo escondido (outra página aberta na plataforma): escolher a pasta e gravar não perguntam, a fila fica e a faixa diz
//     que a pergunta aparece ao abrir a página; aberta a página, pergunta uma vez e cria. Nenhum "Cannot read"
//   14 (juiz, r5, P3) usar(B) lento, usar(C) sem a base e "Não": volta para B e relê (base na tela), sem tela antiga muda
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
      await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store._lendoN && !Store.saving);   /* a casca liga a pasta por usar(): espera a leitura dela acabar (usar() no meio de um caso zera a resposta já dada) */
      await f.evaluate(ls => {
        window.__perg = []; window.__resp = false; window.confirm = m => { __perg.push(String(m)); return __resp; };
        window.__prepara = async () => { localStorage.removeItem(ls + '.bases.conhecidas'); localStorage.removeItem(ls + '.base.conhecida'); Store.sumiu = false;
          await Store.reload(); while (Store.saving) await new Promise(r => setTimeout(r, 50)); Store.sumiu = false; Store.lastErr = ''; Store.readErr = '';
          /* a gravação que a página faz sozinha ao ligar a pasta também pergunta e recebe "Não": a resposta sai junto com a contagem das perguntas */
          Store._criarOk = null; Store._criarNao = null; __perg.length = 0;
          Store.queue.push({ k: 'teste-leitura-cria', id: 'lc-' + Date.now(), qid: 'lc-' + Date.now(), em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' }); };
        window.__estado = () => ({ perguntas: __perg.filter(m => /Criar/.test(m)).length, pergunta: __perg.join(' | ').slice(0, 700), erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 300), fila: Store.queue.length });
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

      // 11 e 11b · (juiz, r4) init() e usar() cruzados: a leitura do usar() termina com outra pasta (11: o mesmo lugar, outro objeto; 11b: nenhuma)
      for (const [k, troca, erroSempre, vezes] of [['11', 'mesma', false, 1], ['11b', 'nenhuma', false, 1], ['11c', 'mesma', true, 1], ['11d', 'mesma', true, 9]]) {
        const r = await f.evaluate(async ([troca, erroSempre, vezes]) => {
          await __prepara(); __perg.length = 0; __resp = false; const H = await parent.showDirectoryPicker(), nome = 'findBase' in Store ? 'findBase' : 'ler', o = Store[nome], mp = window.vacMesmaPasta;
          if (erroSempre) window.vacMesmaPasta = async () => { throw new Error('comparação indisponível (teste)'); };
          let n = 0; Store[nome] = async function (...a) { const v = await o.apply(this, a); if (++n >= vezes) Store[nome] = o; Store.dir = troca === 'mesma' ? vacRaiz(H) : null; return v; };
          Store.baseFound = false;   /* como depois de recarregar a plataforma: nada lido ainda */
          try { await Store.usar(H); } catch (e) { } finally { Store[nome] = o; window.vacMesmaPasta = mp; }
          while (Store.saving) await new Promise(r => setTimeout(r, 50));
          const out = Object.assign(__estado(), { dir: !!Store.dir, achou: !!Store.baseFound });
          if (!Store.dir) { Store.dir = vacRaiz(H); Store.perm = true; }
          if (vezes > 1) { Store.lastErr = ''; Store.readErr = ''; await Store.reload(); }   /* devolve a base ao próximo caso */
          return out;
        }, [troca, erroSempre, vezes]);
        const okK = k === '11d' ? r.perguntas === 0 && r.dir && /pasta mudou durante a leitura/.test(r.erro)
          : r.perguntas === 0 && !/Cannot read|Não consegui ler/.test(r.erro) && (troca === 'mesma' ? r.dir && r.achou : !r.dir);
        caso(okK, `${n} · ${k} init() e usar() cruzados (${troca === 'mesma' ? 'outro objeto da mesma pasta' : 'a pasta sai'}${erroSempre ? ', vacMesmaPasta sempre com erro' : ''}): não pergunta "Criar?"${k === '11d' ? ' e avisa na tela' : troca === 'mesma' ? ' e fica com a pasta e a base' : ' nem volta à pasta anterior'}`, JSON.stringify(r));
      }

      // 8 · (juiz, caso v4) a base aparece com a pergunta aberta: o OK relê e grava por cima da base da outra estação, nunca cria rev 1
      {
        const txt = await A.p.evaluate(async n => (await (await fixtureDir.getFileHandle(n)).getFile()).text(), arq);
        await tira();
        const r8 = await f.evaluate(async ([arq, txt]) => {
          await __prepara(); const meu = Store.queue[Store.queue.length - 1]; meu.em = '2026-11-15T12:08:00.000Z'; meu.id = meu.qid = 'lc8-caso-8';   /* id e hora próprios (o relógio do teste é fixo): a Linha 360° dá por gravada a alteração cujo id já está na auditoria (a do caso 2) */
          const ehP = typeof Store.findBase === 'function', R = ehP ? 'findBase' : 'ler', W = ehP ? 'writeJSON' : 'escrever', oR = Store[R], oW = Store[W], oC = window.confirm;
          const outra = JSON.parse(txt); outra.rev = 77; outra.revId = 'r-outra-77'; (outra.auditoria = outra.auditoria || []).push({ em: '2026-11-15T12:30:00.000Z', por: 'Pessoa Fictícia B', acao: 'outra-estacao-77', k: 'outra-estacao-77', id: 'outra-estacao-77' });
          /* a escrita da outra estação começa quando a pergunta aparece; ler e gravar a base desta estação esperam por ela (determinístico) */
          const espera = async () => { const p = window.__escrita; if (p) { window.__escrita = null; await p; } };
          Store[R] = async function (...a) { await espera(); return oR.apply(this, a); };
          Store[W] = async function (...a) { const nome = ehP ? a[0] : a[2]; if (!nome || nome === arq) await espera(); return oW.apply(this, a); };
          let trava = null, feito = false;
          window.confirm = m => { __perg.push(String(m)); if (/Criar uma nova\?/.test(m) && !feito) { feito = true;
            window.__escrita = (async () => { const q = await navigator.locks.query(); trava = q.held.some(l => l.name.startsWith('vac-gravar|')); await (ehP ? oW.call(Store, arq, outra, Store.baseDir || Store.dir) : oW.call(Store, outra)); })(); } return true; };
          try { await Store.save(); while (Store.saving) await new Promise(r => setTimeout(r, 50)); } finally { Store[R] = oR; Store[W] = oW; window.confirm = oC; }
          return Object.assign(__estado(), { trava, meu: meu.id });
        }, [arq, txt]);
        const t8 = await A.p.evaluate(async n => { try { return (await (await fixtureDir.getFileHandle(n)).getFile()).text(); } catch (e) { return ''; } }, arq);
        const b8 = t8 ? JSON.parse(t8) : {};
        caso(b8.rev === 78 && t8.includes('outra-estacao-77') && t8.includes('"' + r8.meu + '"') && r8.fila === 0 && r8.perguntas === 1 && r8.trava === false,
          `${n} · 8 (caso v4) a base aparece com a pergunta aberta: o OK relê e grava rev 78 sobre a base da outra estação; a pergunta sai com a trava solta`, `rev ${b8.rev} · outra ${t8.includes('outra-estacao-77')} · minha ${t8.includes('"' + r8.meu + '"')} · ${JSON.stringify(r8)}`);
      }

      // 3 · Linha 360°: Mapa por cima da ficha não pergunta nem cria
      if (rota === 'linha') {
        await tira();
        const r3 = await f.evaluate(async () => { await __prepara(); const H = parent.vacAppHost, s = H.sobre; H.sobre = () => ({ id: 'linha' }); __resp = true; try { await Store.save(); } finally { H.sobre = s; } return __estado(); });
        const e3 = await existe();
        caso(!e3 && r3.perguntas === 0 && r3.fila >= 1 && /abra a Linha 360° pelo menu da plataforma/.test(r3.erro), `${n} · 3 no Mapa por cima da ficha não pergunta nem cria; o aviso diz onde criar`, `criou ${e3} · ${JSON.stringify(r3)}`);
      }

      // 6 e 7 · "Não" ao escolher a pasta vale para a gravação seguinte (relato do chat do celular, 23/12/2026): nada é criado e não pergunta de novo
      for (const [k, todas] of [[6, false], [7, true]]) {   /* r2 (juiz, P3): também na Linha 360° */
        await tira(todas);
        const r6 = await f.evaluate(async () => { await __prepara(); __resp = false; const ok = await Store.usar(await parent.showDirectoryPicker()) ?? null;   /* Paradas devolve false; Equipamentos e Iniciativas, nada */ while (Store.saving) await new Promise(r => setTimeout(r, 50));
          await new Promise(r => setTimeout(r, 300)); const fx = document.getElementById('vacSemVinculo') || document.getElementById('l3Fila'), faixa = fx ? fx.textContent : '';   /* r2 (juiz, P2): a faixa fixa, logo depois do "Não" */
          Store.queue.push({ k: 'teste-leitura-cria', id: 'lc6-' + Date.now(), qid: 'lc6-' + Date.now(), em: '2026-11-15T12:01:00.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' });
          try { await Store.save(); } catch (e) { } try { await Store.save(); } catch (e) { } while (Store.saving) await new Promise(r => setTimeout(r, 50)); return Object.assign(__estado(), { usar: ok, faixa: faixa.slice(0, 300) }); });
        const e6 = await existe();
        caso(!e6 && r6.usar !== true && r6.perguntas === 1 && /não está nesta pasta; nada foi gravado/.test(r6.erro) && r6.fila >= 1 && /não está nesta pasta/.test(r6.faixa) && /escolha esta mesma pasta/.test(r6.faixa), `${n} · ${k} "Não" ao escolher a pasta ${todas ? 'sem nenhuma base' : 'em uso'}: a faixa fixa diz o motivo e a saída; a gravação seguinte não cria nem pergunta de novo; a fila fica`, `criou ${e6} · ${JSON.stringify(r6)}`);
      }

      // 9 · (juiz, r3) "Não" na primeira abertura, com a fila vazia; depois duas edições
      for (const [k, todas] of [['9', false], ['9b', true]]) {
        await tira(todas);
        const r9 = await f.evaluate(async () => {
          await __prepara(); Store.queue.length = 0; const d0 = Store.dir, p0 = Store.perm, n0 = Store.dirName; Store.dir = null; Store.perm = false;   /* primeira abertura: sem pasta */
          __resp = false; try { await Store.usar(await parent.showDirectoryPicker()); } catch (e) { }
          for (const i of [1, 2]) { Store.queue.push({ k: 'teste-leitura-cria', id: 'lc9-' + i, qid: 'lc9-' + i, em: '2026-11-15T12:0' + i + ':30.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' }); try { await Store.save(); } catch (e) { } }
          await new Promise(r => setTimeout(r, 300)); const fx = document.getElementById('vacSemVinculo') || document.getElementById('l3Fila'), faixa = fx ? fx.textContent : '';
          const out = Object.assign(__estado(), { faixa: faixa.slice(0, 300), dir: !!Store.dir });
          Store.dir = d0; Store.perm = p0; Store.dirName = n0; Store.lastErr = ''; return out;
        });
        const e9 = await existe();
        caso(!e9 && r9.fila === 2 && !r9.dir && /não está nesta pasta/.test(r9.erro) && /não está nesta pasta/.test(r9.faixa) && /escolha esta mesma pasta/.test(r9.faixa),
          `${n} · ${k} "Não" na primeira abertura ${todas ? '(pasta sem nenhuma base)' : '(pasta em uso)'} com a fila vazia, depois duas edições: a faixa diz o motivo e a saída`, `criou ${e9} · ${JSON.stringify(r9)}`);
      }

      // 10 · (juiz, r3) pasta desfeita durante uma leitura em curso: nenhum erro de leitura falso
      const r10 = await f.evaluate(async () => {
        await __prepara(); Store.queue.length = 0; const d0 = Store.dir; Store.readErr = ''; Store.lastErr = '';
        const pr = Store.reload(); await Promise.resolve(); Store.dir = null; try { await pr; } catch (e) { } const erro = [Store.readErr, Store.lastErr].filter(Boolean).join(' · '); Store.dir = d0; return erro;
      });
      caso(!/Cannot read|of null|undefined/.test(r10), `${n} · 10 pasta desfeita durante uma leitura em curso: nenhum "Não consegui ler … Cannot read properties"`, r10);

      // 13 · (juiz, r5, P2-1) com o módulo escondido não pergunta; ao abrir a página, pergunta uma vez
      {
        await tira(); await A.p.evaluate(async () => { const w = await (await fixtureDir.getFileHandle('leia-me.txt', { create: true })).createWritable(); await w.write('pasta em uso (teste)'); await w.close(); });   /* os casos 7 e 9b tiraram as outras bases: a pasta continua em uso */
        await A.p.evaluate(r => { location.hash = r === 'paradas' ? '#/equip' : '#/paradas'; }, rota);
        await f.waitForFunction(() => !!frameElement.closest('[hidden]'), null, { timeout: 15000 });
        const r13 = await f.evaluate(async () => { await __prepara(); __resp = true; Store.baseFound = false; await Store.usar(await parent.showDirectoryPicker()); while (Store.saving) await new Promise(r => setTimeout(r, 50));
          try { await Store.save(); } catch (e) { } while (Store.saving) await new Promise(r => setTimeout(r, 50)); return __estado(); });
        const e13 = await existe();
        await A.p.evaluate(r => { location.hash = '#/' + r; }, rota);
        await f.waitForFunction(() => !frameElement.closest('[hidden]'), null, { timeout: 15000 });
        await f.waitForFunction(() => __perg.some(m => /Criar/.test(m)) && !Store.saving && !Store.queue.length, null, { timeout: 15000 }).catch(() => { });
        await A.p.waitForTimeout(1500);
        const r13b = await f.evaluate(() => Object.assign(__estado(), { lista: __perg.filter(m => /Criar/.test(m)).map(m => m.slice(0, 60)) }));
        const e13b = await existe();
        caso(!e13 && r13.perguntas === 0 && r13.fila >= 1 && /aparece quando você abrir/.test(r13.erro) && !/Cannot read|of null/.test(r13.erro) && r13b.perguntas === 1 && e13b && r13b.fila === 0 && !/Cannot read|of null/.test(r13b.erro),
          `${n} · 13 escondido: escolher a pasta e gravar não perguntam (a faixa diz quando aparece); aberta a página, pergunta uma vez e cria`, `antes: criou ${e13} · ${JSON.stringify(r13)} · depois: criou ${e13b} · ${JSON.stringify(r13b)}`);
        await A.p.evaluate(() => fixtureDir.removeEntry('leia-me.txt').catch(() => { }));
      }

      // 14 · (juiz, r5, P3) usar(B) lento, depois usar(C) sem base e "Não": volta para B e a relê
      {
        const r14 = await f.evaluate(async () => {
          await __prepara(); Store.queue.length = 0; __perg.length = 0; __resp = false;
          const B = await parent.showDirectoryPicker(), C = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-C-Ficticia', { create: true }));
          await C.getDirectoryHandle('00. Bases', { create: true });
          const nome = 'findBase' in Store ? 'findBase' : 'ler', o = Store[nome];
          Store[nome] = async function (...a) { const atraso = Store.dirName === B.name ? 800 : 1500; const v = await o.apply(this, a); await new Promise(r => setTimeout(r, atraso)); return v; };
          Store.baseFound = false;
          try { const p1 = Store.usar(B).catch(() => { }); await new Promise(r => setTimeout(r, 100)); await Store.usar(C).catch(() => { }); await p1; } finally { Store[nome] = o; }
          while (Store.saving) await new Promise(r => setTimeout(r, 50));
          return Object.assign(__estado(), { pasta: Store.dirName, achou: !!Store.baseFound });
        });
        caso(r14.pasta === 'Somente-Ficticio' && r14.achou && r14.perguntas === 1 && !/Cannot read|of null/.test(r14.erro),
          `${n} · 14 usar(B) lento, usar(C) sem base e "Não": volta para B e relê (base na tela)`, JSON.stringify(r14));
      }

      // 12 · (juiz, r5, P2-2) qualquer arquivo em 00. Bases leva à pergunta, menos os do sistema
      {
        const poe = nomes => A.p.evaluate(async nomes => { for (const [k, h] of [...await Array.fromAsync(fixtureDir.entries())]) if (h.kind === 'directory' || !/\.json$/.test(k)) await fixtureDir.removeEntry(k, { recursive: true });
          for (const n of nomes) { const [d, a] = n.endsWith('/') ? [await fixtureDir.getDirectoryHandle(n.slice(0, -1), { create: true }), 'x.json'] : [fixtureDir, n];   /* subpasta: com um arquivo dentro */
            const w = await (await d.getFileHandle(a, { create: true })).createWritable(); await w.write('{"ficticio":true}'); await w.close(); } }, nomes);
        const copia = arq.replace(/\.json$/, ' - Copia.json');
        for (const [k, nomes, pergunta] of [['12 cópia renomeada', [copia], true], ['12b leia-me.txt', ['leia-me.txt'], true], ['12c só arquivos do sistema', ['desktop.ini', 'Thumbs.db', '~$planilha.xlsx', 'sync.tmp'], false], ['12d só uma subpasta (Antigas/)', ['Antigas/'], true], ['12e só a subpasta que a plataforma cria (Preferencias/)', ['Preferencias/'], false]]) {
          await tira(true); await poe(nomes);
          const r = await f.evaluate(async () => { await __prepara(); __resp = false; try { await Store.save(); } catch (e) { } while (Store.saving) await new Promise(r => setTimeout(r, 50)); return __estado(); });
          const e = await existe();
          const okK = pergunta ? !e && r.perguntas === 1 && PERGUNTA.test(r.pergunta) && (k.includes('cópia') ? r.pergunta.includes(copia) && r.pergunta.includes('renomeie-o para ' + arq) : !r.pergunta.includes('nome parecido')) && r.fila >= 1
            : e && r.perguntas === 0 && r.fila === 0;
          caso(okK, `${n} · ${k}: ${pergunta ? 'pergunta antes de criar' + (k.includes('cópia') ? ' e cita o arquivo' : '') : 'cria sem perguntar'}`, `criou ${e} · ${JSON.stringify(r)}`);
          await A.p.evaluate(async nomes => { for (const n of nomes) await fixtureDir.removeEntry(n.replace(/\/$/, ''), { recursive: true }).catch(() => { }); }, [copia, ...nomes]);
        }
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
