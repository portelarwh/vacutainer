// TROCA-BASE (24/12/2026): base trocada por outra, pelo caminho real. Dados fictícios.
//   Cada alteração leva na fila durável a âncora da base sobre a qual foi feita (_anc, comum/bases). A base da pasta que não a continua não
//   recebe nada, já na primeira leitura do save(); a faixa aparece na tela e as saídas são clicadas de verdade (a resposta das confirmações é
//   dada por window.confirm, para escolher OK ou Cancelar em cada uma).
//   Paradas, Equipamentos, Iniciativas e Linha 360°, com duas abas do mesmo computador (A1 e A2):
//   1 base trocada ANTES do save(): nada gravado, fila guardada, faixa com as duas saídas.   2 releitura do foco e nova gravação, e F5: nada
//   gravado, a faixa volta.   3 a original volta: grava, a faixa some, sem _anc na base.   4 duas abas: Baixar em A1 pergunta "O arquivo foi
//   salvo?" (Cancelar: nada sai; OK: sai só a de A1, arquivo recuperacao-… só com ela, base idêntica); A2 continua recusada e a faixa de A1
//   conta a de A2.   5 Gravar em A2 grava só a de A2 na base de agora (sem as já gravadas na anterior) e não duplica.   6 localStorage
//   cheio.   7 auditoria podada de verdade (5000).   8 backup antigo da mesma base copiado à mão: R-01.   9 cópia velha por cima (rev+1, R-01):
//   grava e a confirmada apagada volta.   10 (Paradas) Restaurar recusado com a saída no texto.   11, 12 revisão empatada por concorrência,
//   sem e com pendente: grava, sem faixa.   13, 14 base de outra pasta com revisão +1 e +9999, com F5: pergunta (pendente e confirmada).
//   Regra (coordenação, 24/12/2026): só pergunta quando a base não tem nenhum id da âncora.
//   Produção: 11 base de outro baseId antes da gravação: faixa; 12 clique em Gravar na base de agora; 13 Baixar com "O arquivo foi salvo?";
//   14 Restaurar recusado com a saída no texto; 15 F5: a janela da pendência diz que ela é de outra base.
// Uso: node testes/plataforma/troca-base.cjs [producao|paradas|equip|inic|linha]
const duas = require('./duas-estacoes.cjs'), prod = require('./prod-estacoes.cjs'), fs = require('fs');
const so = process.argv[2] || '', falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
const SAIDAS = ['Gravar na base que está agora na pasta', 'Baixar as alterações e ler a base atual'];
/* respostas das próximas confirmações do quadro (OK = true); sem resposta guardada, OK */
const responde = (X, r) => X.f.evaluate(r => { window.__resp = r.slice(); window.confirm = () => window.__resp.length ? window.__resp.shift() : true; }, r);

(async () => {
  const MODS = [['paradas', 'Módulo Paradas', 'paradas-base.json'], ['equip', 'Módulo Equipamentos', 'equipamentos-base.json'], ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json'], ['linha', 'Módulo Linha 360°', 'linha360-base.json']];
  for (const [rota, titulo, arq] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async (A1, A2) => {
      const n = titulo.replace('Módulo ', '');
      const ler = () => A1.p.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); return (await (await d.getFileHandle(n)).getFile()).text(); }, arq);
      const por = t => A1.p.evaluate(async ([n, t]) => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); const w = await (await d.getFileHandle(n)).createWritable(); await w.write(t); await w.close(); }, [arq, t]);
      const ids = async () => (JSON.parse(await ler()).auditoria || []).map(a => a.id);
      const outra = (t, id) => { const b = JSON.parse(t); b.auditoria = [{ id, em: '2026-11-01T00:00:00.000Z', por: 'Outra pasta' }]; b.rev = 1; b.revId = id; return JSON.stringify(b); };
      const pronto = X => X.f.waitForFunction(() => window.vacPagina?.pronto() && Store.dir && Store.perm && !Store.saving, null, { timeout: 60000 });
      /* uma alteração pelo commit do módulo (o caminho da tela: carimba a âncora e agenda a gravação) */
      const faz = (X, tag) => X.f.evaluate(tag => { Store.commit({ k: 'teste-troca-base', tag }); const o = Store.queue[Store.queue.length - 1]; return o.qid || o.id; }, tag);
      /* espera a gravação agendada (ou a pedida) terminar */
      const assenta = async X => { await X.f.waitForTimeout(900); await X.f.waitForFunction(() => !Store.saving && (!Store.queue.length || Store.lastErr || Store.readErr), null, { timeout: 30000 }).catch(() => { }); };
      const grava = async X => { await X.f.evaluate(() => Store.save().catch(() => { })); await assenta(X); };
      const est = X => X.f.evaluate(() => ({ fila: Store.queue.length, q: Store.queue.map(o => o.k + ':' + (o.tag || '')).join(','), erro: [Store.lastErr, Store.readErr].filter(Boolean).join(' · ').slice(0, 200) }));
      const faixa = X => X.f.evaluate(() => { const el = document.getElementById('vacTroca'); if (!el) return null; const r = el.getBoundingClientRect(); return { visivel: r.width > 0 && r.height > 0 && getComputedStyle(el).display !== 'none', botoes: [...el.querySelectorAll('button')].map(b => b.textContent), texto: el.innerText.replace(/\s+/g, ' ') }; });
      const desenha = X => X.f.evaluate(() => { if (typeof render === 'function') render(); else if (typeof App !== 'undefined' && App.render) App.render(); });
      const f5 = async X => { await X.p.reload(); const h = await X.p.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 60000 }); X.f = await h.contentFrame(); await pronto(X); };
      for (const X of [A1, A2]) await pronto(X);
      await grava(A1); await A2.f.evaluate(() => Store.reload()); const orig = await ler();
      // 1 · base trocada antes da gravação
      await por(outra(orig, 'outra-base-1')); const id1 = await faz(A1, 't1'); await assenta(A1);
      const r1 = await est(A1), i1 = await ids(); await desenha(A1); const fx1 = await faixa(A1);
      caso(!i1.includes(id1) && i1.includes('outra-base-1') && r1.fila === 1 && /trocada por outra/.test(r1.erro) && fx1 && fx1.visivel && JSON.stringify(fx1.botoes) === JSON.stringify(SAIDAS),
        `${n} · 1 base trocada antes da gravação: nada gravado nela, fila guardada, faixa na tela com as duas saídas`, JSON.stringify({ r1, i1, fx1 }));
      /* TEXTOS-PEQUENOS: quem diz se está guardado é a faixa (o navegador pode estar sem espaço); na Linha 360° o motivo sai uma vez só, e o aviso da fila diz de quem é */
      const av1 = await A1.f.evaluate(() => (document.getElementById('l3Fila') || {}).innerText || '');
      caso(!/continuam? (guardad|na fila|neste)/.test(r1.erro) && !/trocada por outra|não gravou/.test(av1) && (rota !== 'linha' || /^Alteração de .+ aguardando\s/.test(av1)), `${n} · 1b o motivo aparece uma vez só, sem prometer que está guardado`, JSON.stringify({ erro: r1.erro, av1 }));
      // 2 · F5: a fila volta do IndexedDB com a âncora; nada grava e a faixa volta
      await A1.f.evaluate(() => Store.reload()); await grava(A1); const r2a = await est(A1), i2a = await ids();
      await f5(A1); await grava(A1); const r2 = await est(A1), i2 = await ids(); await desenha(A1); const fx2 = await faixa(A1);
      caso(!i2a.includes(id1) && r2a.fila === 1 && /trocada por outra/.test(r2a.erro) && !i2.includes(id1) && r2.fila === 1 && fx2 && fx2.visivel,
        `${n} · 2 releitura do foco e nova gravação na mesma página, e depois do F5: nada gravado e a faixa volta`, JSON.stringify({ r2a, r2, i2, fx2 }));
      // 3 · a original volta à pasta: grava e a faixa some
      await por(orig); await grava(A1); const r3 = await est(A1), i3 = await ids(); await desenha(A1); const fx3 = await faixa(A1);
      const t3 = await ler();
      caso(i3.includes(id1) && !i3.includes('outra-base-1') && r3.fila === 0 && !r3.erro && !fx3 && !t3.includes('_anc'), `${n} · 3 a original volta: a fila grava nela, a faixa some e a âncora não vai para a base`, JSON.stringify({ r3, i3: i3.slice(-3), fx3 }));
      // 4 · duas abas: Baixar em A1 (Cancelar no "O arquivo foi salvo?", depois OK); A2 continua recusada
      await A2.f.evaluate(() => Store.reload()); const orig4 = await ler(); await por(outra(orig4, 'outra-base-4'));
      const id4a = await faz(A1, 't4a'), id4b = await faz(A2, 't4b'); await assenta(A1); await assenta(A2); await desenha(A1);
      let conta = true; await A1.f.waitForFunction(() => /Outras abas desta página têm 1 pendente/.test((document.getElementById('vacTroca') || {}).innerText || ''), null, { timeout: 15000 }).catch(() => { conta = false; });
      const antes4 = await ler(); await responde(A1, [true, false]); const [d4] = await Promise.all([A1.p.waitForEvent('download', { timeout: 20000 }), A1.f.click('[data-vac-troca="baixar"]')]); await A1.f.waitForTimeout(500);
      const r4a = await est(A1);
      await responde(A1, [true, true]); const [d4b] = await Promise.all([A1.p.waitForEvent('download', { timeout: 20000 }), A1.f.click('[data-vac-troca="baixar"]')]);
      await A1.f.waitForFunction(() => !Store.queue.length, null, { timeout: 15000 }).catch(() => { });
      const r4b = await est(A1), depois4 = await ler(), arq4 = JSON.parse(fs.readFileSync(await d4b.path(), 'utf8')), nome4 = d4b.suggestedFilename(); await grava(A2); const r4c = await est(A2), i4 = await ids(); await desenha(A2); const fx4 = await faixa(A2);
      const pend4 = (arq4.pendentes || []).map(o => o.tag);
      caso(conta && d4 && d4b && /^recuperacao-/.test(nome4) && JSON.stringify(pend4) === '["t4a"]' && !JSON.stringify(arq4).includes('_anc') && depois4 === antes4 && r4a.fila === 1 && r4b.fila === 0 && r4c.fila === 1 && /trocada por outra/.test(r4c.erro) && !i4.includes(id4a) && !i4.includes(id4b) && fx4 && fx4.visivel,
        `${n} · 4 duas abas: Baixar pergunta se o arquivo foi salvo (Cancelar não tira nada), tira só a da aba (arquivo recuperacao-… só com ela, base idêntica byte a byte); a outra aba continua recusada`, JSON.stringify({ conta, nome4, pend4, igual: depois4 === antes4, r4a, r4b, r4c, i4, fx4 }));
      // 5 · Gravar em A2: confirma e grava só a de A2 na base de agora
      await responde(A2, [true, false]); await A2.f.click('[data-vac-troca="gravar"]'); await assenta(A2);
      const r5 = await est(A2), i5 = await ids(), fx5 = await faixa(A2);
      await A2.f.evaluate(() => Store.reload()); await grava(A2); await grava(A1); const i5b = await ids(), t5 = await ler();
      caso(i5.includes(id4b) && i5.includes('outra-base-4') && !i5.includes(id4a) && i5.length === 2 && r5.fila === 0 && !r5.erro && !fx5 && i5b.filter(x => x === id4b).length === 1 && i5b.length === 2 && !t5.includes('_anc'),
        `${n} · 5 Gravar na base que está agora na pasta: grava só a desta aba, sem as já gravadas na base anterior, e não duplica depois`, JSON.stringify({ r5, i5, fx5, i5b }));
      // 6 · localStorage cheio: a recusa não depende dele
      const q6a = (await est(A1)).q; await A1.f.evaluate(() => Store.reload()); const orig6 = await ler(); const q6b = (await est(A1)).q, ls6 = await A1.f.evaluate(() => Object.keys(localStorage).filter(k => /fila|reserva/.test(k)).map(k => k + '=' + localStorage.getItem(k).slice(0, 120)));
      await A1.f.evaluate(() => { window.__setItem = Storage.prototype.setItem; Storage.prototype.setItem = function () { throw new DOMException('cheio', 'QuotaExceededError'); }; });
      await por(outra(orig6, 'outra-base-6')); const id6 = await faz(A1, 't6'); await assenta(A1); const r6 = await est(A1), i6 = await ids(); await desenha(A1); const fx6 = await faixa(A1);
      await por(orig6); await grava(A1); const i6b = await ids(), r6b = await est(A1);
      await A1.f.evaluate(() => { Storage.prototype.setItem = window.__setItem; });
      caso(!i6.includes(id6) && r6.fila === 1 && fx6 && fx6.visivel && i6b.includes(id6) && r6b.fila === 0, `${n} · 6 localStorage cheio: a base trocada não recebe e a faixa aparece; a original volta e grava`, JSON.stringify({ q6a, q6b, ls6, r6, i6, r6b }));
      // 7 · outra estação gravou e podou a auditoria (o registro da âncora saiu): grava, sem falso positivo
      { const b = JSON.parse(await ler()), novos = Array.from({ length: 5000 }, (_, k) => ({ id: k === 4999 ? 'podada-7' : 'podada-' + k, em: '2026-12-01T00:00:00.000Z', por: 'Outra estação' }));
        b.auditoria = (b.auditoria || []).concat(novos).slice(-5000); b.rev = (b.rev || 0) + 1; b.revId = 'podada-7'; await por(JSON.stringify(b)); }
      const id7 = await faz(A1, 't7'); await assenta(A1); const r7 = await est(A1), i7 = await ids();
      caso(i7.includes(id7) && i7.includes('podada-7') && r7.fila === 0 && !r7.erro, `${n} · 7 auditoria podada por outra estação (5000 registros depois do da âncora): grava (sem falso positivo)`, JSON.stringify({ r7, i7: i7.slice(-3) }));
      const snap7 = await ler();
      // 8 · backup antigo da mesma base copiado à mão (revisão menor, história em comum): R-01 como a main, sem faixa; a confirmada que a cópia apagou volta
      const atual8 = await ler(); const id8a = await faz(A1, 't8a'); await assenta(A1); { const b = JSON.parse(atual8); b.rev = Math.max(1, (b.rev || 0) - 1); await por(JSON.stringify(b)); }
      const id8 = await faz(A1, 't8'); await assenta(A1); await A1.f.waitForTimeout(300); await assenta(A1); const r8 = await est(A1), i8 = await ids(); await desenha(A1); const fx8 = await faixa(A1);
      caso(i8.includes(id8) && i8.includes(id8a) && r8.fila === 0 && !r8.erro && !fx8, `${n} · 8 backup antigo da mesma base copiado à mão: grava como antes (R-01), sem faixa, e a confirmada apagada volta`, JSON.stringify({ r8, i8: i8.slice(-4), fx8 }));
      // 9 · outra estação grava por cima uma cópia velha (rev+1): R-01, grava como antes
      { const b = JSON.parse(snap7), cur = JSON.parse(await ler()); b.rev = (cur.rev || 0) + 1; b.revId = 'por-cima-9'; await por(JSON.stringify(b)); }
      const id9 = await faz(A1, 't9'); await assenta(A1); const r9 = await est(A1), i9 = await ids();
      caso(i9.includes(id9) && i9.includes(id8a) && r9.fila === 0 && !r9.erro, `${n} · 9 cópia velha gravada por cima por outra estação (R-01): grava como antes, e a confirmada que a cópia apagou volta`, JSON.stringify({ r9, i9: i9.slice(-4) }));
      // 11 · revisão empatada sem pendente: A grava a rev R+1; outra estação, que partiu da mesma rev R, grava a rev R+1 dela por cima
      const empata = async tag => { const b = JSON.parse(await ler()); return t => { b.auditoria = (b.auditoria || []).concat([{ id: tag, em: new Date().toISOString(), por: 'Outra estação' }]); b.rev = (b.rev || 0) + 1; b.revId = tag; return JSON.stringify(b); }; };
      { const conc = await empata('concorrente-11'); const idA = await faz(A1, 't11'); await assenta(A1); await por(conc());
        await A1.f.evaluate(() => Store.reload()); await assenta(A1); await A1.f.waitForTimeout(300); await assenta(A1);
        const r = await est(A1), i = await ids(); await desenha(A1); const fx = await faixa(A1);
        caso(i.includes(idA) && i.includes('concorrente-11') && r.fila === 0 && !r.erro && !fx, `${n} · 11 revisão empatada, sem pendente (outra estação gravou por cima a mesma revisão): a confirmada volta e grava, sem faixa`, JSON.stringify({ r, i: i.slice(-4), fx })); }
      // 12 · revisão empatada com pendente
      { const conc = await empata('concorrente-12'); const idA = await faz(A1, 't12a'); await assenta(A1); await por(conc()); const idB = await faz(A1, 't12b'); await assenta(A1); await A1.f.waitForTimeout(300); await assenta(A1);
        const r = await est(A1), i = await ids(); await desenha(A1); const fx = await faixa(A1);
        caso(i.includes(idA) && i.includes(idB) && i.includes('concorrente-12') && r.fila === 0 && !r.erro && !fx, `${n} · 12 revisão empatada, com pendente: grava a pendente e a confirmada que a outra estação apagou, sem faixa`, JSON.stringify({ r, i: i.slice(-4), fx })); }
      // 13, 14 · base de outra pasta com revisão maior (+1 e 9999): nem a pendente nem a confirmada entram, também depois do F5
      for (const [k, mais] of [[13, 1], [14, 9999]]) {
        const idA = await faz(A1, 't' + k + 'a'); await assenta(A1); const certo = await ler(), b = JSON.parse(outra(certo, 'outra-base-' + k)); b.rev = (JSON.parse(certo).rev || 0) + mais; await por(JSON.stringify(b));
        const idB = await faz(A1, 't' + k + 'b'); await assenta(A1); const r = await est(A1), i = await ids(); await desenha(A1); const fx = await faixa(A1);
        await f5(A1); await grava(A1); const rF = await est(A1), iF = await ids(); await desenha(A1); const fxF = await faixa(A1);
        await por(certo); await grava(A1); const iV = await ids(), rV = await est(A1); await desenha(A1); const fxV = await faixa(A1);
        caso(!i.includes(idA) && !i.includes(idB) && r.fila === 1 && fx && fx.visivel && /já tinha(m)? sido gravada/.test(fx.texto) && !iF.includes(idA) && !iF.includes(idB) && rF.fila === 1 && fxF && fxF.visivel && iV.includes(idB) && rV.fila === 0 && !fxV,
          `${n} · ${k} base de outra pasta com revisão ${mais === 1 ? '1 a mais' : '+9999'}: nem a pendente nem a confirmada entram, a faixa conta as duas, também depois do F5; a certa volta e grava`, JSON.stringify({ r, i, fx, rF, rV, fxV })); }

      // 10 · Paradas: Restaurar com a fila recusada é recusado, e o texto diz a saída
      if (rota === 'paradas') {
        const atual10 = await ler(); await por(outra(atual10, 'outra-base-10')); const id10 = await faz(A1, 't10'); await assenta(A1);
        const t10 = await A1.f.evaluate(async n => { const msgs = []; const t0 = window.toast; window.toast = (m, e) => { msgs.push(String(m)); return t0 && t0(m, e); };
          try { const h = await (await Store.dir.getDirectoryHandle('00. Bases')).getFileHandle(n); await Store.restaurar({ nome: n, h, pasta: Store.dir }); } catch (e) { msgs.push('erro: ' + e.message); } finally { window.toast = t0; } return msgs; }, arq);
        const i10 = await ids(), r10 = await est(A1);
        caso(t10.some(m => /use a faixa no alto/.test(m)) && !i10.includes(id10) && r10.fila === 1, `${n} · 10 Restaurar com a base trocada e a fila recusada: nada restaurado e o texto diz a saída`, JSON.stringify({ t10, r10 }));
        await por(atual10); await grava(A1);
      }
      // 15 · outra base entra e a faixa conta a já gravada; sem clicar, a pessoa grava uma nova nela (relógio andando): a nova grava, a antiga não entra e continua na faixa; Gravar com Cancelar na 2ª pergunta não a põe
      { const idA = await faz(A1, 't15a'); await assenta(A1); const certo = await ler(); await por(outra(certo, 'outra-base-15'));
        await A1.f.waitForTimeout(1200); await A1.f.evaluate(() => Store.reload()); await A1.f.waitForTimeout(400); await desenha(A1); const fx0 = await faixa(A1);
        await A1.f.waitForTimeout(1200); const idB = await faz(A1, 't15b'); await assenta(A1); await A1.f.waitForTimeout(1200);
        await A1.f.evaluate(() => Store.reload()); await assenta(A1); await A1.f.waitForTimeout(400); await assenta(A1);
        const r = await est(A1), i = await ids(); await desenha(A1); const fx = await faixa(A1);
        await responde(A1, [false]); await A1.f.click('[data-vac-troca="gravar"]'); await assenta(A1); const i2 = await ids(); await desenha(A1); const fx2 = await faixa(A1);
        caso(fx0 && /já tinham? sido gravada/.test(fx0.texto) && i.includes(idB) && !i.includes(idA) && r.fila === 0 && !r.erro && fx && /já tinham? sido gravada/.test(fx.texto) && !i2.includes(idA) && !fx2,
          `${n} · 15 outra base com a faixa; a pessoa grava uma nova nela sem clicar: a nova grava, a já gravada na original não entra (nem pela hora) e a 2ª pergunta continua`, JSON.stringify({ fx0, r, i, fx, i2, fx2 })); }
      // 16 · outra base entra; ela é apagada e a página cria a base de novo (Recriar, com a cópia deste navegador): a já gravada na original não entra
      { const idA = await faz(A1, 't16a'); await assenta(A1); await por(outra(await ler(), 'outra-base-16'));
        await A1.f.waitForTimeout(1200); await A1.f.evaluate(() => Store.reload()); await A1.f.waitForTimeout(400);
        await A1.p.evaluate(async n => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')).getDirectoryHandle('00. Bases'); await d.removeEntry(n); }, arq);
        await A1.f.waitForTimeout(1200); await A1.f.evaluate(() => Store.reload()).catch(() => { }); await responde(A1, [true, true]);
        const rec = await A1.f.evaluate(async () => { try { await Store.recriar(); return 'ok'; } catch (e) { return 'erro: ' + e.message; } }); await assenta(A1);
        await A1.f.waitForTimeout(1200); const idB = await faz(A1, 't16b'); await assenta(A1); await A1.f.waitForTimeout(1200);
        await A1.f.evaluate(() => Store.reload()).catch(() => { }); await assenta(A1); await A1.f.waitForTimeout(400); await assenta(A1);
        let i = []; try { i = await ids(); } catch (e) { i = ['sem base: ' + e.message]; } const r = await est(A1); await desenha(A1); const fx = await faixa(A1);
        caso(i.includes(idB) && i.includes('outra-base-16') && !i.includes(idA) && r.fila === 0 && fx && /já tinham? sido gravada/.test(fx.texto), `${n} · 16 outra base apagada e criada de novo pela página (Recriar): a nova grava e a já gravada na original não entra`, JSON.stringify({ rec, r, i: i.slice(-4), fx })); }
    }, ['A', 'A']);
  }

  /* ---------- Produção ---------- */
  if (!so || so === 'producao') await prod(async ({ A }) => {
    const texto = () => A.f.evaluate(async () => (await Store.S.backend.read()).text);
    const volta = t => A.f.evaluate(t => Store.S.backend.write(t), t);
    const notaNo = t => A.f.evaluate(async t => { const b = JSON.parse((await Store.S.backend.read()).text); return { nota: (b.reportNotes || []).some(n => !n.deleted && n.text === t), baseId: b.baseId }; }, t);
    const assenta = () => A.f.waitForFunction(() => !Store.S.saving, null, { timeout: 30000 }).catch(() => { });
    const nota = async (k, t) => { await A.f.evaluate(([k, t]) => { Actions.saveReportNote(k, t); return Store.flush().catch(() => { }); }, [k, t]); await assenta(); };
    const est = () => A.f.evaluate(() => ({ status: Store.S.status, dirty: Store.S.dirty, msg: String(Store.S.error || '').slice(0, 200) }));
    const faixa = () => A.f.evaluate(() => { const el = document.getElementById('prodTrocada'); if (!el) return null; const r = el.getBoundingClientRect(); return { visivel: r.width > 0 && r.height > 0, botoes: [...el.querySelectorAll('button')].map(b => b.textContent) }; });
    const responde = r => A.f.evaluate(r => { window.__resp = r.slice(); window.confirm = () => window.__resp.length ? window.__resp.shift() : true; }, r);
    const troca = async id => { const o = JSON.parse(await texto()); o.baseId = id; await volta(JSON.stringify(o)); };
    await A.f.waitForFunction(() => Store.S.mode === 'pasta' && !Store.S.saving, null, { timeout: 30000 });
    // 11 · outra base (outro baseId) antes da gravação: nada gravado, faixa na tela
    await troca('outra-11'); await nota('tb|11', 'nota 11'); const e11 = await est(), f11 = await notaNo('nota 11'), fx11 = await faixa();
    caso(!f11.nota && e11.dirty && /Produção em 00\. Bases é outra/.test(e11.msg) && fx11 && fx11.visivel && JSON.stringify(fx11.botoes) === JSON.stringify(['Gravar na base que está agora na pasta', 'Baixar a alteração e ler a base atual']),
      'Produção · 11 outra base antes da gravação: nada gravado, faixa na tela com as duas saídas', JSON.stringify({ e11, f11, fx11 }));
    // 12 · clique em "Gravar na base que está agora na pasta"
    await responde([true]); await A.f.click('[data-troca-gravar]'); await A.f.waitForFunction(() => !Store.S.dirty, null, { timeout: 20000 }).catch(() => { }); await assenta();
    const e12 = await est(), f12 = await notaNo('nota 11'), fx12 = await faixa();
    caso(f12.nota && f12.baseId === 'outra-11' && !e12.dirty && e12.status === 'salvo' && !fx12, 'Produção · 12 clique em Gravar na base que está agora na pasta: grava nela e a faixa some', JSON.stringify({ e12, f12, fx12 }));
    // 13 · Baixar: Cancelar no "O arquivo foi salvo?" não tira nada; OK tira e lê a base atual
    await troca('outra-13'); await nota('tb|13', 'nota 13');
    await responde([true, false]); const [d13] = await Promise.all([A.waitForEvent('download', { timeout: 20000 }), A.f.click('[data-troca-baixar]')]); await A.f.waitForTimeout(500); const e13a = await est();
    await responde([true, true]); const [d13b] = await Promise.all([A.waitForEvent('download', { timeout: 20000 }), A.f.click('[data-troca-baixar]')]);
    await A.f.waitForFunction(() => !Store.S.dirty, null, { timeout: 20000 }).catch(() => { }); const e13b = await est(), f13 = await notaNo('nota 13');
    caso(d13 && d13b && e13a.dirty && !e13b.dirty && !f13.nota && f13.baseId === 'outra-13', 'Produção · 13 Baixar pergunta se o arquivo foi salvo: Cancelar mantém, OK tira e não grava', JSON.stringify({ e13a, e13b, f13 }));
    // 14 · Restaurar com a alteração recusada: nada restaurado e o texto diz a saída
    await troca('outra-14'); await nota('tb|14', 'nota 14');
    const t14 = await A.f.evaluate(async () => { try { const L = await Store.listBackups(); await Store.restoreBackup((L[0] || {}).name || 'x', 'teste'); return 'restaurou'; } catch (e) { return e.message; } });
    caso(/Use a faixa no alto/.test(t14), 'Produção · 14 Restaurar com a alteração recusada: nada restaurado e o texto diz a saída', t14);
    // 15 · F5 com a base trocada: a janela da pendência diz que ela é de outra base
    A.removeAllListeners('dialog'); A.on('dialog', d => (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => { }));   /* o aviso de sair com alteração guardada: sai (F5) */
    await A.reload(); const h = await A.locator('iframe[title="Módulo Produção"]').elementHandle({ timeout: 60000 }); A.f = await h.contentFrame();
    let viu = true; await A.f.waitForFunction(() => !!document.querySelector('[data-vac-pend-outra]'), null, { timeout: 60000 }).catch(() => { viu = false; });
    const t15 = await A.f.evaluate(() => (document.querySelector('[data-vac-pend-outra]') || {}).innerText || ''), f15 = await notaNo('nota 14').catch(e => ({ erro: e.message }));
    caso(viu && /feitas sobre outra base/.test(t15) && !f15.nota, 'Produção · 15 F5 com a base trocada: avisa que a alteração guardada é de outra base e não grava', JSON.stringify({ viu, t15, f15, tela: await A.f.evaluate(async () => ({ modo: Store.S.mode, dirty: Store.S.dirty, trocada: Store.S.trocada, db: Store.S.db && Store.S.db.baseId, pend: await Store.IDB.get('pending').then(p => p && { baseId: p.baseId, mode: p.mode }), outras: await Store.IDB.get('pending.outras').then(m => m && Object.keys(m)), overlay: [...document.querySelectorAll('.overlay')].map(o => o.innerText.replace(/\s+/g, ' ').slice(0, 300)) })).catch(e => e.message) }));
  });

  console.log(falhas.length ? `\n${falhas.length} VERMELHO(S)` : '\ntroca-base: tudo verde');
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
