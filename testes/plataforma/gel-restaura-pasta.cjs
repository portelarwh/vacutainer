// Gestão de Gel, Configuração › Backups (RESTAURA-PASTA): o Restaurar fica preso à pasta em que a lista foi lida. Se a pasta conectada muda
// durante a leitura do arquivo de backup ou antes da cópia "antes-restaurar", nada é restaurado: a base da pasta nova não recebe o backup da
// anterior, e a cópia "antes" fica na pasta em que o Restaurar começou. Baixar com a pasta trocada não baixa o arquivo da anterior. Sem troca,
// o Restaurar continua funcionando. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('gel', 'Módulo Gestão de Gel', async (A) => {
    const f = A.f; await f.waitForFunction(() => S.mode === 'file' && FS.base);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true;
      const raiz = await navigator.storage.getDirectory(); window.__rawA = FS.base.raiz || FS.base;
      const lerBase = async dir => JSON.parse(await (await (await (await dir.getDirectoryHandle('00. Bases')).getFileHandle(PAGE.baseFile)).getFile()).text());
      const base = await lerBase(__rawA), marca = (b, m) => ({ ...b, config: { ...(b.config || {}), marcaTeste: m } });
      const grava = async (dir, caminho, nome, obj) => { let d = dir; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      const B0 = await raiz.getDirectoryHandle('Pasta-B', { create: true }); await grava(B0, ['00. Bases'], PAGE.baseFile, marca(base, 'B'));
      await grava(__rawA, PAGE.backupDir.split('/'), PAGE.baseFile.replace(/\.json$/, '') + '_2026-11-14_teste.json', marca(base, 'backup-de-A'));
      window.__lerDe = lerBase;
      window.__dirB = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-B');
      window.__antes = async dir => { let d = dir; try { for (const p of PAGE.backupDir.split('/')) d = await d.getDirectoryHandle(p); } catch (e) { return []; } const o = []; for await (const [n] of d.entries()) if (/antes-restaurar/.test(n)) o.push(n); return o; };
      window.__usar = async h => { await fsUsarOuCriar(h); };
      window.__volta = async () => { closeModal(); await __usar(__rawA); };
    });
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => __volta()).catch(() => {}); } };
    const abreLista = async () => { await f.evaluate(() => openConfig('backup')); await f.waitForFunction(() => (ui.bkList || []).some(x => /_teste\.json$/.test(x.n)) && document.querySelector('[data-bkrs]'), null, { timeout: 20000 }); };
    const botao = () => f.evaluate(() => `[data-bkrs="${ui.bkList.findIndex(x => /_teste\.json$/.test(x.n))}"]`);
    const conferido = async sel => { await f.evaluate(s => document.querySelector(s).click(), sel); await f.waitForFunction(s => document.querySelector(s)?.dataset.ok === '1', sel, { timeout: 15000 }); };
    const mB = () => f.evaluate(async () => (await __lerDe(await __dirB())).config.marcaTeste);

    await caso('troca de pasta durante a leitura do arquivo: nada é restaurado na pasta nova', async () => {
      await abreLista(); const sel = await botao(); await conferido(sel);
      await f.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.__soltaLer = null; const p = new Promise(r => { window.__soltaLer = r; });
        FileSystemFileHandle.prototype.getFile = async function (...a) { if (/_teste\.json$/.test(this.name)) { FileSystemFileHandle.prototype.getFile = g; await p; } return g.apply(this, a); }; });
      await f.evaluate(s => document.querySelector(s).click(), sel); await A.p.waitForTimeout(200);
      await f.evaluate(async () => { const el = document.getElementById('bkLMsg'); window.__msg = el; await __usar(await __dirB()); __soltaLer(); });
      await f.waitForFunction(() => /mudou|restaurado/i.test((__msg.innerText || '') + __av.join(' ')), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      assert.equal(await mB(), 'B', 'a base da pasta B recebeu o backup da A');
      assert.match(await f.evaluate(() => __msg.innerText + ' | ' + __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi restaurado/);
      assert.notEqual(await f.evaluate(() => S.config?.marcaTeste || (typeof cfg === 'function' ? cfg().marcaTeste : '')), 'backup-de-A', 'a tela da pasta B ficou com o backup da A');
    });
    await caso('troca de pasta antes da cópia "antes-restaurar": nada é restaurado e a cópia fica na pasta em que começou', async () => {
      await abreLista(); const sel = await botao(); await conferido(sel); const antesA0 = (await f.evaluate(() => __antes(__rawA))).length;
      await f.evaluate(() => { const o = fsBackupCopy; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); fsBackupCopy = async (t, ...r) => { if (t === 'antes') { fsBackupCopy = o; await p; } return o(t, ...r); }; });
      await f.evaluate(s => document.querySelector(s).click(), sel); await f.waitForFunction(() => typeof __soltaCp === 'function'); await A.p.waitForTimeout(300);
      await f.evaluate(async () => { window.__msg = document.getElementById('bkLMsg'); await __usar(await __dirB()); __soltaCp(); });
      await f.waitForFunction(() => /mudou|restaurado/i.test((__msg.innerText || '') + __av.join(' ')), null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      assert.equal(await mB(), 'B', 'a base da pasta B recebeu o backup da A');
      assert.equal((await f.evaluate(async () => __antes(await __dirB()))).length, 0, 'a cópia "antes" foi para a pasta B');
      assert.equal((await f.evaluate(() => __antes(__rawA))).length, antesA0 + 1, 'a cópia "antes" não ficou na pasta A');
    });
    await caso('Baixar com a pasta trocada depois da lista: "Nada foi baixado"', async () => {
      await abreLista(); const sel = (await botao()).replace('bkrs', 'bkdl');
      await f.evaluate(async s => { window.__bt = document.querySelector(s); await __usar(await __dirB()); __av.length = 0; window.__baixou = 0; const o = offerFile; offerFile = (...a) => { __baixou++; return o(...a); }; }, sel);
      await f.evaluate(() => __bt.click()); await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 });
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi baixado/); assert.equal(await f.evaluate(() => __baixou), 0);
    });
    await caso('sem troca de pasta, Restaurar restaura o backup na mesma pasta', async () => {
      await abreLista(); const sel = await botao(); await conferido(sel); await f.evaluate(() => { __av.length = 0; });
      await f.evaluate(s => document.querySelector(s).click(), sel); await f.waitForFunction(() => __av.some(x => /Backup restaurado/.test(x)), null, { timeout: 15000 });
      assert.equal(await f.evaluate(async () => (await __lerDe(__rawA)).config.marcaTeste), 'backup-de-A');
    });
    /* CAD-VOLTA / GEL-RESTAURA-TROCA (25/12/2026): outra estação troca a base no instante da cópia "antes" */
    const falha = n => f.evaluate(n => { window.__ft = File.prototype.text; let k = 0; const srcs = [window, parent]; window.__desf = []; for (const W of srcs) { const P = W.Blob.prototype, o = P.text; P.text = function () { if (this.name === PAGE.baseFile && window.__naCopia && k < n) { k++; return Promise.reject(new DOMException('A requested file could not be found (simulado)', 'NotFoundError')); } return o.call(this); }; __desf.push(() => { P.text = o; }); }
      const c = fsBackupCopy; fsBackupCopy = async (...a) => { window.__naCopia = true; try { return await c(...a); } finally { window.__naCopia = false; } }; __desf.push(() => { fsBackupCopy = c; }); window.__falhas = () => k; }, n), desfaz = () => f.evaluate(() => { __desf.forEach(x => x()); return __falhas(); });
    const marcaA = () => f.evaluate(async () => (await __lerDe(__rawA)).config.marcaTeste);
    await caso('a cópia "antes" não abre e continua sem abrir: nada muda, e a mensagem diz isso em português', async () => {
      const m0 = await marcaA(); await falha(9999); try { await abreLista(); const sel = await botao(); await conferido(sel); await f.evaluate(s => document.querySelector(s).click(), sel); await f.waitForFunction(() => document.querySelector('#bkLMsg .alert'), null, { timeout: 15000 }); } finally { assert.ok(await desfaz() > 0); }
      const t = await f.innerText('#bkLMsg'); assert.match(t, /Nada foi restaurado nem mudado/); assert.doesNotMatch(t, /requested file|simulado/); assert.equal(await marcaA(), m0);
    });
    await caso('a base não abre uma vez na cópia "antes": lê de novo e restaura', async () => {
      await falha(1); try { await abreLista(); const sel = await botao(); await conferido(sel); await f.evaluate(s => { __av.length = 0; document.querySelector(s).click(); }, sel); await f.waitForFunction(() => __av.some(x => /Backup restaurado/.test(x)) || document.querySelector('#bkLMsg .alert'), null, { timeout: 15000 }); } finally { assert.equal(await desfaz(), 1); }
      assert.match(await f.evaluate(() => __av.join(' | ')), /Backup restaurado/); assert.equal(await marcaA(), 'backup-de-A');
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok gel-restaura-pasta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
