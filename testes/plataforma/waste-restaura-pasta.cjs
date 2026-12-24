// Waste, Configuração › Backups (RESTAURA-PASTA): o Restaurar fica preso à pasta em que começou. Se a pasta conectada muda durante a leitura
// do arquivo de backup ou durante a cópia "antes-restaurar", nada é restaurado: a base da pasta nova não recebe o backup da anterior, e a
// cópia "antes" fica na pasta em que o Restaurar começou. Sem troca, o Restaurar continua funcionando. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('perdas', 'Módulo Waste', async (A) => {
    const f = A.f; await f.waitForFunction(() => ST.mode === 'pasta');
    await f.evaluate(async () => {
      window.__av = []; window.__alvo = null; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true;
      const raiz = await navigator.storage.getDirectory(); window.__dirA = ST.dir;
      const base = (await readRemote()).data, marca = (b, m) => ({ ...b, comments: [...(b.comments || []), { id: 'marca-' + m, ordem: '100234567', comp: '', tipo: 'comentário', causa: '', sub: '', texto: 'marca ' + m, user: 'Pessoa Fictícia', data: '2026-11-15T12:00:00.000Z', ativo: true }] });
      const grava = async (dir, caminho, nome, obj) => { let d = dir; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      const B0 = await raiz.getDirectoryHandle('Pasta-B', { create: true }); await grava(B0, ['00. Bases'], 'perdas-base.json', marca(base, 'B'));
      await grava(ST.dir, PAGE.backupDir.split('/'), 'perdas-base_2026-11-14_teste.json', marca(base, 'backup-de-A'));
      window.__lerDe = async (dir, nome = 'perdas-base.json') => JSON.parse(await (await (await (await dir.getDirectoryHandle('00. Bases')).getFileHandle(nome)).getFile()).text());
      window.__dirB = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-B');
      window.__antes = async dir => { let d = dir; try { for (const p of PAGE.backupDir.split('/')) d = await d.getDirectoryHandle(p); } catch (e) { return []; } const o = []; for await (const [n] of d.entries()) if (/_antes/.test(n) || /antes/.test(n)) o.push(n); return o; };
      window.__volta = async () => { await connectDir(__dirA); };
    });
    const nomeDir = await f.evaluate(() => ST.dir.name); console.log('pasta conectada:', nomeDir);
    const marcas = d => d.comments.filter(c => /^marca-/.test(c.id)).map(c => c.id).sort().join();
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => __volta()).catch(() => {}); } };
    const abreLista = async () => { await f.evaluate(async () => { showTab('config'); await renderBackups(); }); await f.locator('[data-bkr]').first().waitFor(); };
    /* acha pelo nome do arquivo e clica no mesmo instante: a aba redesenhada esvazia a lista enquanto lê a pasta. __alvo = o arquivo que este clique vai ler */
    const botao = () => f.waitForFunction(() => { const l = [...document.querySelectorAll('#bkList tr')].find(x => /_teste\.json/.test(x.textContent)), b = l && l.querySelector('[data-bkr]'); if (b) { __alvo = BK.find(x => /_teste\.json$/.test(x.nome)).h; b.click(); } return !!b; }, null, { timeout: 15000 }).catch(e => { throw new Error('a linha do backup de teste não apareceu na lista: ' + e.message); });

    await caso('troca de pasta durante a leitura do arquivo: nada é restaurado na pasta nova', async () => {
      await abreLista();
      await f.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.__soltaLer = null; window.__alvo = null; const p = new Promise(r => { window.__soltaLer = r; });
        FileSystemFileHandle.prototype.getFile = async function (...a) { if (this === __alvo) { FileSystemFileHandle.prototype.getFile = g; await p; } return g.apply(this, a); }; __av.length = 0; });
      await botao(); await A.p.waitForTimeout(200);
      await f.evaluate(async () => { await connectDir(await __dirB()); __soltaLer(); }); await f.waitForFunction(() => __av.length && !(ST.gravando > 0), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      const dB = await f.evaluate(async () => __lerDe(await __dirB()));
      assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB)); assert.ok(!(dB.audit || []).some(x => x.a === 'Base restaurada de cópia'), 'auditou a restauração na pasta B');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi restaurado/);
    });
    await caso('troca de pasta durante a cópia "antes-restaurar": nada é restaurado e a cópia fica na pasta em que começou', async () => {
      await abreLista(); const antesA0 = (await f.evaluate(() => __antes(__dirA))).length;
      await f.evaluate(() => { const o = writeFile; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); writeFile = async (d, n, ...r) => { if (/antes/.test(n)) { writeFile = o; await p; } return o(d, n, ...r); }; __av.length = 0; });
      await botao(); await f.waitForFunction(() => typeof __soltaCp === 'function'); await A.p.waitForTimeout(200);
      await f.evaluate(async () => { await connectDir(await __dirB()); __soltaCp(); }); await f.waitForFunction(() => __av.length && !(ST.gravando > 0), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      const dB = await f.evaluate(async () => __lerDe(await __dirB()));
      assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.equal((await f.evaluate(async () => __antes(await __dirB()))).length, 0, 'a cópia "antes" foi para a pasta B');
      assert.equal((await f.evaluate(() => __antes(__dirA))).length, antesA0 + 1, 'a cópia "antes" não ficou na pasta A');
    });
    await caso('outra estação grava enquanto a cópia "antes" é escrita: nada é restaurado e o dado dela fica', async () => {
      await abreLista();
      await f.evaluate(() => { const o = writeFile; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); writeFile = async (d, n, ...r) => { if (/antes/.test(n)) { writeFile = o; await p; } return o(d, n, ...r); }; __av.length = 0; });
      await botao(); await f.waitForFunction(() => typeof __soltaCp === 'function'); await A.p.waitForTimeout(300);
      await f.evaluate(async () => { const d = await __dirA.getDirectoryHandle('00. Bases'), h = await d.getFileHandle('perdas-base.json'), b = JSON.parse(await (await h.getFile()).text());
        b.comments = [...(b.comments || []), { id: 'marca-B-gravou', ordem: '100234567', comp: '', tipo: 'comentário', causa: '', sub: '', texto: 'gravado pela outra estação', user: 'Outra Pessoa Fictícia', data: '2026-11-15T12:00:00.000Z', ativo: true }];
        b.rev = (b.rev || 0) + 1; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); __av.length = 0; __soltaCp(); });
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Base restaurada|aplicada sobre/.test(x)) && !(ST.gravando > 0), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      const av = await f.evaluate(() => __av.join(' | ')), dA = marcas(await f.evaluate(() => __lerDe(__dirA)));
      assert.ok(dA.includes('marca-B-gravou'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av);
    });
    /* RESTAURA-JANELA (24/12/2026): a outra estação grava depois da última releitura, no instante em que o Restaurar vai escrever a base. modo 'grava' = conteúdo novo; 'toca' = o mesmo conteúdo, data nova */
    const naEscrita = modo => f.evaluate(([modo, nome]) => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
      P.createWritable = async function (...a) { if (this.name !== nome || __entrou) return cw.apply(this, a); __entrou = 1; const t = await (await this.getFile()).text(); let n = t;
        if (modo === 'grava') { const b = JSON.parse(t); b.comments = [...(b.comments || []), { id: 'marca-na-janela', ordem: '100234567', comp: '', tipo: 'comentário', causa: '', sub: '', texto: 'na janela', user: 'Outra Pessoa Fictícia', data: '2026-11-15T12:00:00.000Z', ativo: true }]; b.rev = (b.rev || 0) + 1; b.revId = 'r-na-janela'; n = JSON.stringify(b); }
        await new Promise(r => setTimeout(r, 20)); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; __av.length = 0; }, [modo, 'perdas-base.json']);
    await caso('outra estação grava entre a última releitura e a escrita: nada é restaurado, o dado dela fica e não há aviso falso', async () => {
      await abreLista(); await naEscrita('grava'); await botao(); await f.waitForFunction(() => __av.some(x => /restaurad|aplicada neste computador/.test(x)) && !(ST.gravando > 0), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      const av = await f.evaluate(() => __av.join(' | ')), d = await f.evaluate(() => __lerDe(__dirA)), dA = marcas(d); assert.equal(await f.evaluate(() => __entrou), 1);
      assert.ok(dA.includes('marca-na-janela'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av); assert.ok(!dA.includes('backup-de-A') && !(d.audit || []).some(x => x.a === 'Base restaurada de cópia'), dA);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av); const tela = await f.evaluate(async () => { await syncNow(true); return { m: B.comments.map(c => c.id), p: ST.pending, s: !!document.querySelector('#sumiu') }; });
      assert.ok(tela.m.includes('marca-na-janela') && !tela.m.includes('marca-backup-de-A'), 'a tela mostra a base da pasta'); assert.deepEqual([tela.p, tela.s], [false, false], 'nada pendente e sem aviso de alteração que sumiu');
    });
    await caso('a base só muda de data na hora da escrita (mesmo conteúdo): restaura', async () => {
      const t0 = await f.evaluate(async () => { const h = await (await __dirA.getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json'); return (await h.getFile()).text(); });
      await abreLista(); await naEscrita('toca'); await botao(); await f.waitForFunction(() => __av.some(x => /restaurada|restaurado/.test(x)) && !(ST.gravando > 0), null, { timeout: 15000 });
      assert.match(await f.evaluate(() => __av.join(' | ')), /Base restaurada/); assert.ok(marcas(await f.evaluate(() => __lerDe(__dirA))).includes('marca-backup-de-A'));
      await f.evaluate(async t => { const h = await (await __dirA.getDirectoryHandle('00. Bases')).getFileHandle('perdas-base.json'), w = await h.createWritable(); await w.write(t); await w.close(); await syncNow(true); }, t0);
    });
    await caso('com alteração própria ainda não gravada: diz que é dela, não "Outra estação gravou agora"; nada é restaurado', async () => {
      await abreLista(); const b0 = marcas(await f.evaluate(() => __lerDe(__dirA)));
      await f.evaluate(() => { ST.pending = true; __av.length = 0; }); await botao(); await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }); await A.p.waitForTimeout(300);
      const av = await f.evaluate(() => __av.join(' | ')); await f.evaluate(() => { ST.pending = false; });
      assert.doesNotMatch(av, /Outra estação gravou agora/, av); assert.match(av, /alteração desta página ainda não gravada/, av);
      assert.equal(marcas(await f.evaluate(() => __lerDe(__dirA))), b0, 'restaurou com alteração pendente');
    });
    await caso('pasta fora durante o Restaurar: diz que ficou pendente neste computador, não "Base restaurada"', async () => {
      await abreLista();
      await f.evaluate(() => { window.__ghO = FileSystemDirectoryHandle.prototype.getFileHandle; FileSystemDirectoryHandle.prototype.getFileHandle = async function (n, op) { if (n === 'perdas-base.json') throw new DOMException('pasta fora', 'NotReadableError'); return __ghO.call(this, n, op); }; __av.length = 0; });
      await botao(); await f.waitForFunction(() => __av.some(x => /Base restaurada|aplicada neste computador|Nada foi restaurado/.test(x)), null, { timeout: 20000 }).catch(() => {});
      const av = await f.evaluate(() => { FileSystemDirectoryHandle.prototype.getFileHandle = __ghO; return __av.join(' | '); });
      assert.doesNotMatch(av, /Base restaurada/, av); assert.match(av, /aplicada neste computador e será gravada na pasta quando ela responder/, av);
      await f.evaluate(() => { ST.pending = false; });
    });
    await caso('sem troca de pasta, Restaurar restaura o backup na mesma pasta', async () => {
      await abreLista(); await f.evaluate(() => { __av.length = 0; }); await botao(); await f.waitForFunction(() => __av.some(x => /Base restaurada/.test(x)), null, { timeout: 15000 });
      const dA = await f.evaluate(() => __lerDe(__dirA)); assert.ok(marcas(dA).includes('marca-backup-de-A'), marcas(dA)); assert.equal(dA.audit.at(-1).a, 'Base restaurada de cópia');
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok waste-restaura-pasta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
