// Produção, Configuração › Base › Backups (RESTAURA-PASTA): o Restaurar fica preso à pasta em que a lista foi lida. Se a pasta conectada muda
// durante a leitura do arquivo de backup ou durante a cópia "antes-restaurar", nada é restaurado: a base da pasta nova não recebe o backup da
// anterior, e a cópia "antes" fica na pasta em que o Restaurar começou. Baixar com a pasta trocada não baixa. Sem troca, o Restaurar continua
// funcionando. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('oee', 'Módulo Produção', async (A) => {
    const f = A.f; await f.waitForFunction(() => Store.S.mode === 'pasta' && Store.S.backend && Store.S.db);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
      const raiz = await navigator.storage.getDirectory(); window.__rawA = Store.S.backend.dir.raiz || Store.S.backend.dir;
      const ARQ = 'oee-vacutainer-base.json', BK = ['00. Backups', 'OEE'];
      const lerBase = async dir => JSON.parse(await (await (await (await dir.getDirectoryHandle('00. Bases')).getFileHandle(ARQ)).getFile()).text());
      const base = await lerBase(__rawA), marca = (b, m) => ({ ...b, auditLog: [...(b.auditLog || []), { id: 'marca-' + m, at: '2026-11-15T12:00:00.000Z', user: 'Pessoa Fictícia', action: 'marca-' + m, entity: 'base', entityId: '', before: '', after: '', reason: '' }] });
      const grava = async (dir, caminho, nome, obj) => { let d = dir; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      const B0 = await raiz.getDirectoryHandle('Pasta-B', { create: true }); await grava(B0, ['00. Bases'], ARQ, marca(base, 'B'));
      for (const n of ['portal-base.json', 'vacutainer-cadastros.json', 'ordens-base.json']) { try { const x = await (await (await __rawA.getDirectoryHandle('00. Bases')).getFileHandle(n)).getFile(); await grava(B0, ['00. Bases'], n, JSON.parse(await x.text())); } catch (e) { } }
      await grava(__rawA, BK, 'oee-vacutainer-base_2026-11-14_teste.json', marca(base, 'backup-de-A'));
      window.__lerDe = lerBase;
      window.__dirB = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-B');
      window.__antes = async dir => { let d = dir; try { for (const p of BK) d = await d.getDirectoryHandle(p); } catch (e) { return []; } const o = []; for await (const [n] of d.entries()) if (/antes-restaurar/.test(n)) o.push(n); return o; };
      window.__usar = async h => { await connectFolder(h, false); };
      window.__volta = async () => { document.querySelectorAll('.overlay [data-close]').forEach(b => b.click()); await __usar(__rawA); };
    });
    const marcas = d => (d.auditLog || []).filter(a => /^marca-/.test(a.id)).map(a => a.id).sort().join();
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => { for (const k of Object.keys(window)) if (/^__solta/.test(k) && typeof window[k] === 'function') try { window[k](); } catch (e) { } }).catch(() => {}); await f.evaluate(() => __volta()).catch(() => {}); } };   // caso que falhou não deixa gravação segurada para os próximos
    const abreLista = async () => { await f.evaluate(() => { App.cfgSec = 'base'; App.route = 'config'; renderNow(); }); await f.locator('[data-brs$="_teste.json"]').waitFor({ timeout: 20000 }); };
    const confirma = async () => { await f.locator('#rsOk').waitFor({ timeout: 15000 }).catch(async e => { throw new Error('sem confirmação: ' + await f.evaluate(() => __av.join(' | '))); }); await clicaOk(); };
    const mB = () => f.evaluate(async () => __lerDe(await __dirB()));
    // a lista e a janela de confirmação podem ser redesenhadas (aviso de outra aba, releitura): clica no OK que estiver na tela; se a janela sumiu, abre de novo
    const clicaOk = () => f.waitForFunction(() => { const ok = document.querySelector('#rsOk'); if (ok) { ok.click(); return true; } const b = document.querySelector('[data-brs$="_teste.json"]'); if (b && !document.querySelector('.overlay')) b.click(); return false; }, null, { timeout: 20000, polling: 300 });

    await caso('troca de pasta durante a leitura do arquivo (depois de confirmar): nada é restaurado na pasta nova', async () => {
      await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 }); await f.locator('#rsOk').waitFor({ timeout: 15000 }).catch(async e => { throw new Error('sem confirmação: ' + await f.evaluate(() => __av.join(' | '))); });   // a lista pode ser redesenhada entre achar e clicar
      await f.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.__soltaLer = null; const p = new Promise(r => { window.__soltaLer = r; });
        FileSystemFileHandle.prototype.getFile = async function (...a) { if (/_teste\.json$/.test(this.name)) { FileSystemFileHandle.prototype.getFile = g; await p; } return g.apply(this, a); }; __av.length = 0; });
      await clicaOk(); await A.p.waitForTimeout(300);
      await f.evaluate(async () => { await __usar(await __dirB()); __av.length = 0; __soltaLer(); });
      await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }); await A.p.waitForTimeout(800);
      const dB = await mB(); assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi restaurado/);
      assert.ok(!marcas(await f.evaluate(() => Store.S.db)).includes('backup-de-A'), 'a tela da pasta B ficou com o backup da A');
    });
    await caso('troca de pasta durante a cópia "antes-restaurar": nada é restaurado e a cópia fica na pasta em que começou', async () => {
      await abreLista(); const antesA0 = (await f.evaluate(() => __antes(__rawA))).length;
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 }); await f.locator('#rsOk').waitFor({ timeout: 15000 }).catch(async e => { throw new Error('sem confirmação: ' + await f.evaluate(() => __av.join(' | '))); });   // a lista pode ser redesenhada entre achar e clicar
      await f.evaluate(() => { const o = FileSystemFileHandle.prototype.createWritable; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; });
        FileSystemFileHandle.prototype.createWritable = async function (...a) { if (/antes-restaurar/.test(this.name)) { FileSystemFileHandle.prototype.createWritable = o; window.__noCp = true; await p; } return o.apply(this, a); }; __av.length = 0; });
      await clicaOk(); await f.waitForFunction(() => window.__noCp, null, { timeout: 15000 });
      await f.evaluate(async () => { await __usar(await __dirB()); __av.length = 0; __soltaCp(); });
      await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }); await A.p.waitForTimeout(800);
      const dB = await mB(); assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.equal((await f.evaluate(async () => __antes(await __dirB()))).length, 0, 'a cópia "antes" foi para a pasta B');
      assert.equal((await f.evaluate(() => __antes(__rawA))).length, antesA0 + 1, 'a cópia "antes" não ficou na pasta A');
    });
    // juiz do #399: troca na gravação final da base restaurada (escrita e abertura do arquivo para escrita): a gravação fica na pasta em que
    // começou, a tela não diz "Backup restaurado." como se fosse na pasta nova, e nada fica pendente nem vai para a pasta B depois
    for (const [onde, gancho] of [['escrita', 'createWritable'], ['abertura do arquivo para escrita', 'getFileHandle']]) await caso('troca de pasta na ' + onde + ' da base restaurada: grava só na pasta em que começou, nada pendente na nova', async () => {
      await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 }); await f.locator('#rsOk').waitFor({ timeout: 15000 }).catch(async e => { throw new Error('sem confirmação: ' + await f.evaluate(() => __av.join(' | '))); });   // a lista pode ser redesenhada entre achar e clicar
      await f.evaluate(g => { window.__soltaW = null; window.__noW = false; const p = new Promise(r => { window.__soltaW = r; });
        if (g === 'createWritable') { const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === 'oee-vacutainer-base.json') { FileSystemFileHandle.prototype.createWritable = o; window.__noW = true; await p; } return o.apply(this, a); }; }
        else { const o = FileSystemDirectoryHandle.prototype.getFileHandle; FileSystemDirectoryHandle.prototype.getFileHandle = async function (n, op) { if (n === 'oee-vacutainer-base.json' && op && op.create) { FileSystemDirectoryHandle.prototype.getFileHandle = o; window.__noW = true; await p; } return o.call(this, n, op); }; }
        __av.length = 0; }, gancho);
      await clicaOk(); await f.waitForFunction(() => window.__noW, null, { timeout: 15000 });
      await f.evaluate(async () => { await __usar(await __dirB()); __av.length = 0; __soltaW(); });
      await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }); await A.p.waitForTimeout(3000);
      const av = await f.evaluate(() => __av.join(' | '));
      assert.doesNotMatch(av, /^Backup restaurado\.$|\| Backup restaurado\.( |$)/, 'disse "Backup restaurado." com a tela na pasta nova: ' + av);
      const dB = await mB(); assert.equal(marcas(dB), 'marca-B', 'a base da pasta B recebeu o backup da A: ' + marcas(dB));
      assert.equal(await f.evaluate(() => !!Store.S.dirty), false, 'ficou alteração pendente na pasta B');
      assert.ok(!marcas(await f.evaluate(() => Store.S.db)).includes('backup-de-A'), 'a tela da pasta B ficou com o backup da A');
      assert.match(av, /restaurado na pasta em que o Restaurar começou/, 'não disse onde restaurou: ' + av);
      const dA = await f.evaluate(() => __lerDe(__rawA)); assert.ok(marcas(dA).includes('marca-backup-de-A'), 'a pasta A não recebeu o backup: ' + marcas(dA));
    });
    await caso('outra estação grava enquanto a cópia "antes" é escrita: nada é restaurado e o dado dela fica', async () => {
      await abreLista(); await A.p.waitForTimeout(1500); await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 });
      await f.locator('#rsOk').waitFor({ timeout: 15000 });
      await f.evaluate(() => { window.__soltaW = null; window.__noW = false; const p = new Promise(r => { window.__soltaW = r; }); const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (/antes-restaurar/.test(this.name)) { FileSystemFileHandle.prototype.createWritable = o; window.__noW = true; await p; } return o.apply(this, a); }; __av.length = 0; });
      await clicaOk(); await f.waitForFunction(() => window.__noW, null, { timeout: 15000 });
      await f.evaluate(async () => { const d = await __rawA.getDirectoryHandle('00. Bases'), h = await d.getFileHandle('oee-vacutainer-base.json'), b = JSON.parse(await (await h.getFile()).text());
        b.auditLog = [...(b.auditLog || []), { id: 'marca-B-gravou', at: '2026-11-15T12:00:00.000Z', user: 'Outra Pessoa Fictícia', action: 'marca-B-gravou', entity: 'base', entityId: '', before: '', after: '', reason: '' }];
        b.databaseVersion = (b.databaseVersion || 0) + 1; b.saveId = 'sv-outra-estacao'; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); __soltaW(); });
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Backup restaurado/.test(x)), null, { timeout: 20000 });
      const av = await f.evaluate(() => __av.join(' | ')), dA = marcas(await f.evaluate(() => __lerDe(__rawA)));
      assert.ok(dA.includes('marca-B-gravou'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av);
    });
    /* RESTAURA-JANELA (coordenação, 25/12/2026), como Paradas e Waste: a outra estação grava depois da última releitura, no instante em que o
       Restaurar vai escrever a base. 'grava' = conteúdo novo (nada é restaurado, o dado dela fica); 'toca' = o mesmo conteúdo com data nova (restaura) */
    const naEscrita = modo => f.evaluate(modo => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
      P.createWritable = async function (...a) { if (this.name !== 'oee-vacutainer-base.json' || __entrou) return cw.apply(this, a); __entrou = 1; P.createWritable = cw; const t = await (await this.getFile()).text(); let n = t;
        if (modo === 'grava') { const b = JSON.parse(t); b.auditLog = [...(b.auditLog || []), { id: 'marca-na-janela', at: '2026-11-15T12:00:00.000Z', user: 'Outra Pessoa Fictícia', action: 'marca-na-janela', entity: 'base', entityId: '', before: '', after: '', reason: '' }]; b.databaseVersion = (b.databaseVersion || 0) + 1; b.saveId = 'sv-na-janela'; n = JSON.stringify(b); }
        await new Promise(r => setTimeout(r, 20)); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; __av.length = 0; }, modo);
    await caso('outra estação grava entre a última releitura e a escrita da base restaurada: nada é restaurado e o dado dela fica', async () => {
      await abreLista(); await A.p.waitForTimeout(1500); await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 });
      const nRest = d => (d.auditLog || []).filter(a => a.action === 'restauração de backup').length, r0 = nRest(await f.evaluate(() => __lerDe(__rawA)));
      await f.locator('#rsOk').waitFor({ timeout: 15000 }); await naEscrita('grava'); await clicaOk();
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Backup restaurado/.test(x)), null, { timeout: 20000 });
      const av = await f.evaluate(() => __av.join(' | ')), d = await f.evaluate(() => __lerDe(__rawA)), dA = marcas(d); assert.equal(await f.evaluate(() => __entrou), 1, 'o gancho da escrita não rodou');
      assert.ok(dA.includes('marca-na-janela'), 'o dado da outra estação sumiu da base: ' + dA + ' · ' + av);
      assert.equal(nRest(d), r0, 'restaurou por cima do dado da outra estação: ' + av);
      assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av);
      assert.ok(nRest(await f.evaluate(() => Store.S.db)) <= r0, 'a tela ficou com o backup restaurado');
      await f.evaluate(() => Store.checkExternal().catch(() => { }));
    });
    await caso('a base só muda de data na hora da escrita (mesmo conteúdo): restaura', async () => {
      const t0 = await f.evaluate(async () => (await (await (await __rawA.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json')).getFile()).text());
      await abreLista(); await A.p.waitForTimeout(1500); await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 });
      await f.locator('#rsOk').waitFor({ timeout: 15000 }); await naEscrita('toca'); await clicaOk();
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Backup restaurado/.test(x)), null, { timeout: 20000 });
      const av = await f.evaluate(() => __av.join(' | ')); assert.equal(await f.evaluate(() => __entrou), 1, 'o gancho da escrita não rodou');
      assert.match(av, /Backup restaurado/, av); assert.ok(marcas(await f.evaluate(() => __lerDe(__rawA))).includes('marca-backup-de-A'));
      await f.evaluate(async t => { const h = await (await __rawA.getDirectoryHandle('00. Bases')).getFileHandle('oee-vacutainer-base.json'), w = await h.createWritable(); await w.write(t); await w.close(); await Store.checkExternal().catch(() => { }); }, t0);
    });
    await caso('lançar durante o Restaurar é recusado com aviso; nada some calado', async () => {
      await abreLista(); await A.p.waitForTimeout(1500); await abreLista();
      await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; b.click(); return true; }, null, { timeout: 15000 });
      await f.locator('#rsOk').waitFor({ timeout: 15000 });
      await f.evaluate(() => { window.__soltaW = null; window.__noW = false; const p = new Promise(r => { window.__soltaW = r; }); const o = FileSystemFileHandle.prototype.createWritable; FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === 'oee-vacutainer-base.json') { FileSystemFileHandle.prototype.createWritable = o; window.__noW = true; await p; } return o.apply(this, a); }; __av.length = 0; });
      await clicaOk(); await f.waitForFunction(() => window.__noW, null, { timeout: 15000 });
      const r = await f.evaluate(() => { try { Store.mutate((db, audit) => { audit({ action: 'marca-durante', entity: 'base', entityId: '', field: '', before: '', after: '' }); }); return 'aceitou'; } catch (e) { return e.message; } });
      await f.evaluate(() => __soltaW()); await f.waitForFunction(() => __av.some(x => /Backup restaurado/.test(x)), null, { timeout: 20000 });
      assert.match(r, /Restauração de backup em andamento/, 'a edição durante o Restaurar foi aceita (e some no fim): ' + r);
      assert.equal(await f.evaluate(() => Store.S.restaurando), false, 'a trava ficou ligada depois do Restaurar');
      assert.equal(await f.evaluate(() => { try { Store.mutate(() => {}); return 'ok'; } catch (e) { return e.message; } }), 'ok', 'depois do Restaurar a edição continua bloqueada');
    });
    await caso('sem troca de pasta, Restaurar restaura o backup na mesma pasta', async () => {
      await abreLista(); await A.p.waitForTimeout(1500); await abreLista(); await f.waitForFunction(() => { const b = document.querySelector('[data-brs$="_teste.json"]'); if (!b) return false; __av.length = 0; b.click(); return true; }, null, { timeout: 15000 }); await confirma();   // a lista é redesenhada quando a pasta volta
      await f.waitForFunction(() => __av.some(x => /Backup restaurado/.test(x)), null, { timeout: 20000 });
      const dA = await f.evaluate(() => __lerDe(__rawA)); assert.ok(marcas(dA).includes('marca-backup-de-A'), marcas(dA));
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok producao-restaura-pasta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
