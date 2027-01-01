// Paradas, Configuração › Backups (RESTAURA-PASTA): o Restaurar fica preso à pasta em que a lista foi lida. Se a pasta conectada muda durante a
// leitura do arquivo de backup ou durante a cópia "antes-restaurar", nada é restaurado: a base da pasta nova não recebe o backup da anterior, e
// a cópia "antes" fica na pasta em que o Restaurar começou. Baixar com a pasta trocada não baixa o arquivo da anterior. Sem troca, o Restaurar
// continua funcionando. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('paradas', 'Módulo Paradas', async (A) => {
    const f = A.f; await f.waitForFunction(() => Store.dir && Store.perm && Store.data);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true;
      const raiz = await navigator.storage.getDirectory(); window.__rawA = Store.dir.raiz || Store.dir;
      const lerBase = async dir => JSON.parse(await (await (await (await dir.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile)).getFile()).text());
      const base = await lerBase(__rawA), marca = (b, m) => ({ ...b, auditoria: [...(b.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia', acao: 'marca-' + m, txt: '' }] });
      const grava = async (dir, caminho, nome, obj) => { let d = dir; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      const B0 = await raiz.getDirectoryHandle('Pasta-B', { create: true }); await grava(B0, ['00. Bases'], PAGE.baseFile, marca(base, 'B'));
      await grava(__rawA, PAGE.backupDir.split('/'), PAGE.baseFile.replace(/\.json$/, '') + '_2026-11-14_teste.json', marca(base, 'backup-de-A'));
      window.__lerDe = lerBase;
      window.__dirB = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-B');
      window.__antes = async dir => { let d = dir; try { for (const p of PAGE.backupDir.split('/')) d = await d.getDirectoryHandle(p); } catch (e) { return []; } const o = []; for await (const [n] of d.entries()) if (/antes-restaurar/.test(n)) o.push(n); return o; };
      window.__volta = async () => { await Store.usar(__rawA); };
    });
    const marcas = d => (d.auditoria || []).filter(a => /^marca-/.test(a.acao)).map(a => a.acao).sort().join();
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => __volta()).catch(() => {}); } };
    const abreLista = async () => { await f.evaluate(() => { App.tab = 'config'; App.render(); }); await f.locator('[data-br$="_teste.json"]').waitFor({ timeout: 20000 }); };
    const clica = sel => f.evaluate(s => document.querySelector(s).click(), sel);
    const espera = () => f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }).then(() => A.p.waitForTimeout(500));

    // BK-LISTA (01/01/2027): a casca redesenha a página cerca de 1,7 s depois de abrir; a lista sumia até reler a pasta e o clique caía no vazio
    await caso('redesenho com a lista na tela: os botões continuam, e o backup novo entra quando a pasta é lida', async () => {
      await abreLista();
      assert.equal(await f.evaluate(() => { App.render(); return document.querySelectorAll('[data-br$="_teste.json"]').length; }), 1, 'a lista de backups sumiu no redesenho');
      await f.evaluate(async () => { const ler = Store.listBackups.bind(Store); const L = await ler(); Store.listBackups = async () => { Store.listBackups = ler; return L.concat({ ...L[0], nome: L[0].nome.replace('_teste', '_outro') }); }; App.render(); });
      await f.locator('[data-br$="_outro.json"]').waitFor({ timeout: 5000 });
      assert.ok(await f.evaluate(() => { const b = document.querySelector('[data-br$="_teste.json"]'); return typeof b.onclick === 'function'; }), 'o botão ficou sem ação');
    });
    await caso('troca de pasta durante a leitura do arquivo: nada é restaurado na pasta nova', async () => {
      await abreLista();
      await f.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.__soltaLer = null; const p = new Promise(r => { window.__soltaLer = r; });
        FileSystemFileHandle.prototype.getFile = async function (...a) { if (/_teste\.json$/.test(this.name)) { FileSystemFileHandle.prototype.getFile = g; await p; } return g.apply(this, a); }; __av.length = 0; });
      await clica('[data-br$="_teste.json"]'); await A.p.waitForTimeout(200);
      await f.evaluate(async () => { await Store.usar(await __dirB()); __av.length = 0; __soltaLer(); }); await espera();
      const dB = await f.evaluate(async () => __lerDe(await __dirB()));
      assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.ok(!(dB.auditoria || []).some(a => a.acao === 'restauração'), 'auditou a restauração na pasta B');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi restaurado/);
      assert.ok(!marcas(await f.evaluate(() => Store.data)).includes('backup-de-A'), 'a tela da pasta B ficou com o backup da A');
    });
    await caso('troca de pasta durante a cópia "antes-restaurar": nada é restaurado e a cópia fica na pasta em que começou', async () => {
      await abreLista(); const antesA0 = (await f.evaluate(() => __antes(__rawA))).length;
      await f.evaluate(() => { const o = Store.writeJSON; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); Store.writeJSON = async function (n, ...r) { if (/antes-restaurar/.test(n)) { Store.writeJSON = o; await p; } return o.call(this, n, ...r); }; __av.length = 0; });
      await clica('[data-br$="_teste.json"]'); await A.p.waitForTimeout(400);
      await f.evaluate(async () => { await Store.usar(await __dirB()); __av.length = 0; __soltaCp(); }); await espera();
      const dB = await f.evaluate(async () => __lerDe(await __dirB()));
      assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.equal((await f.evaluate(async () => __antes(await __dirB()))).length, 0, 'a cópia "antes" foi para a pasta B');
      assert.equal((await f.evaluate(() => __antes(__rawA))).length, antesA0 + 1, 'a cópia "antes" não ficou na pasta A');
    });
    await caso('outra estação grava enquanto a cópia "antes" é escrita: nada é restaurado e o dado dela fica', async () => {
      await abreLista();
      await f.evaluate(() => { const o = Store.writeJSON; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); Store.writeJSON = async function (n, ...r) { if (/antes-restaurar/.test(n)) { Store.writeJSON = o; await p; } return o.call(this, n, ...r); }; __av.length = 0; });
      await clica('[data-br$="_teste.json"]'); await f.waitForFunction(() => typeof __soltaCp === 'function'); await A.p.waitForTimeout(400);
      await f.evaluate(async () => { const d = await __rawA.getDirectoryHandle('00. Bases'), h = await d.getFileHandle(PAGE.baseFile), b = JSON.parse(await (await h.getFile()).text());
        b.auditoria = [...(b.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Outra Pessoa Fictícia', acao: 'marca-B-gravou', txt: '' }]; b.rev = (b.rev || 0) + 1; b.revId = 'r-outra-estacao';
        const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); __av.length = 0; __soltaCp(); });
      await espera(); const av = await f.evaluate(() => __av.join(' | ')), dA = marcas(await f.evaluate(() => __lerDe(__rawA)));
      assert.ok(dA.includes('marca-B-gravou'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av);
    });
    /* RESTAURA-JANELA (24/12/2026): a outra estação grava depois da última releitura, no instante em que o Restaurar vai escrever a base. modo 'grava' = conteúdo novo; 'toca' = o mesmo conteúdo, data nova */
    const naEscrita = modo => f.evaluate(([modo, nome]) => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
      P.createWritable = async function (...a) { if (this.name !== nome || __entrou) return cw.apply(this, a); __entrou = 1; const t = await (await this.getFile()).text(); let n = t;
        if (modo === 'grava') { const b = JSON.parse(t); b.auditoria = [...(b.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Outra Pessoa Fictícia', acao: 'marca-na-janela', txt: '' }]; b.rev = (b.rev || 0) + 1; b.revId = 'r-na-janela'; n = JSON.stringify(b); }
        await new Promise(r => setTimeout(r, 20)); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; __av.length = 0; }, [modo, 'paradas-base.json']);
    await caso('outra estação grava entre a última releitura e a escrita: nada é restaurado, o dado dela fica e a operação já confirmada continua acompanhada', async () => {
      await f.evaluate(async () => { const h = await (await __rawA.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile), b = JSON.parse(await (await h.getFile()).text()); b.auditoria = [...(b.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia', acao: 'teste', txt: '', id: 'q-janela' }]; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); await Store.reload(); await Store.fila.confirmar([{ qid: 'q-janela', k: 'teste', _pasta: Store.origem }]); });
      await abreLista(); await naEscrita('grava'); await clica('[data-br$="_teste.json"]'); await f.waitForFunction(() => __av.some(x => /Restaurado|restaurado/.test(x)), null, { timeout: 15000 });
      const av = await f.evaluate(() => __av.join(' | ')), d = await f.evaluate(() => __lerDe(__rawA)), dA = marcas(d); assert.equal(await f.evaluate(() => __entrou), 1);
      assert.ok(dA.includes('marca-na-janela'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av); assert.ok(!dA.includes('backup-de-A') && !d.auditoria.some(a => a.acao === 'restauração'), dA);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av); assert.ok(!marcas(await f.evaluate(() => Store.data)).includes('backup-de-A'), 'a tela ficou com o backup');
      assert.ok(await f.evaluate(async () => (await Store.fila.confirmadas(864e5)).some(o => o.qid === 'q-janela')), 'a confirmada deixou de ser acompanhada');
    });
    await caso('a base só muda de data na hora da escrita (mesmo conteúdo): restaura', async () => {
      const t0 = await f.evaluate(async () => { const d = await __rawA.getDirectoryHandle('00. Bases'), h = await d.getFileHandle(PAGE.baseFile); return (await h.getFile()).text(); });
      await abreLista(); await naEscrita('toca'); await clica('[data-br$="_teste.json"]'); await f.waitForFunction(() => __av.some(x => /Restaurado|restaurado/.test(x)), null, { timeout: 15000 });
      assert.match(await f.evaluate(() => __av.join(' | ')), /Restaurado: /); assert.ok(marcas(await f.evaluate(() => __lerDe(__rawA))).includes('marca-backup-de-A'));
      await f.evaluate(async t => { const h = await (await __rawA.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile), w = await h.createWritable(); await w.write(t); await w.close(); await Store.reload(); }, t0);
    });
    await caso('pasta fora durante o Restaurar: avisa que nada foi restaurado', async () => {
      await abreLista(); await f.evaluate(() => { window.__fbO = Store.findBase; Store.findBase = async function () { throw new Error('a pasta não respondeu'); }; __av.length = 0; });
      await clica('[data-br$="_teste.json"]'); await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }).catch(() => {});
      const av = await f.evaluate(() => { Store.findBase = __fbO; return __av.join(' | '); });
      assert.match(av, /Nada foi restaurado/, 'sem aviso: ' + av);
    });
    await caso('Baixar com a pasta trocada depois da lista: "Nada foi baixado"', async () => {
      await abreLista(); await f.evaluate(async () => { window.__bt = document.querySelector('[data-bd$="_teste.json"]'); await Store.usar(await __dirB()); __av.length = 0; window.__baixou = 0; const c = URL.createObjectURL; URL.createObjectURL = (...a) => { __baixou++; return c(...a); }; });
      await f.evaluate(() => __bt.click()); await espera();   // o clique chega antes de a lista ser redesenhada com a pasta nova
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi baixado/); assert.equal(await f.evaluate(() => __baixou), 0);
    });
    await caso('a mesma pasta reconectada (outro objeto) não é recusada; sem troca, Restaurar restaura na mesma pasta', async () => {
      await abreLista(); await f.evaluate(async () => { window.__bt = document.querySelector('[data-br$="_teste.json"]'); await Store.usar(await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio')); __av.length = 0; });
      await f.evaluate(() => __bt.click()); await f.waitForFunction(() => __av.some(x => /Restaurado|pasta conectada/.test(x)), null, { timeout: 15000 });
      assert.doesNotMatch(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou/, 'recusou a mesma pasta reconectada');
      await abreLista(); await f.evaluate(() => { __av.length = 0; }); await clica('[data-br$="_teste.json"]'); await f.waitForFunction(() => __av.some(x => /Restaurado/.test(x)), null, { timeout: 15000 });
      const dA = await f.evaluate(() => __lerDe(__rawA)); assert.ok(marcas(dA).includes('marca-backup-de-A'), marcas(dA)); assert.equal(dA.auditoria.at(-1).acao, 'restauração');
      assert.doesNotMatch(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou/);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok paradas-restaura-pasta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
