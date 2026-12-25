// Administração (RESTAURA-PASTA): Restaurar fica preso à pasta em que começou. Backups do cadastro: lista lida na pasta A e pasta trocada para B
// (antes do clique ou durante a leitura do arquivo) não restaura o cadastro da A na B. "Restaurar cópia": pasta trocada durante a cópia
// "antes-restaurar" não restaura na B, e a cópia "antes" fica na A. Sem troca, os dois continuam funcionando. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('portal', 'Módulo Administração', async (A) => {
    const f = A.f; await f.waitForFunction(() => Store.mode === 'pasta' && Store.dir && Cad.base);
    await f.evaluate(async () => {
      window.__av = []; window.alert = m => { __av.push(String(m)); }; window.confirm = () => true; window.prompt = () => 'teste';
      const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); };
      const raiz = await navigator.storage.getDirectory(); window.__rawA = Store.dir.raiz || Store.dir;
      const lerArq = async (dir, n) => JSON.parse(await (await (await (await dir.getDirectoryHandle('00. Bases')).getFileHandle(n)).getFile()).text());
      const grava = async (dir, caminho, nome, obj) => { let d = dir; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      { const c = await lerArq(__rawA, CAD_FILE); c.usuarios.find(u => u.codigo === '9099').perfil = 'ADMIN'; c.rev++; await grava(__rawA, ['00. Bases'], CAD_FILE, c); }   // como em vira-aviso: perfil ADMIN para o assunto Sistema
      for (let i = 0; i < 50; i++) { await Cad.ler(); if (Cad.podeEditarAssunto('sistema', true)) break; await new Promise(r => setTimeout(r, 200)); }
      const B0 = await raiz.getDirectoryHandle('Pasta-B', { create: true });
      for await (const [n, h] of (await __rawA.getDirectoryHandle('00. Bases')).entries()) if (h.kind === 'file') await grava(B0, ['00. Bases'], n, JSON.parse(await (await h.getFile()).text()));
      const cad = await lerArq(__rawA, CAD_FILE), bk = JSON.parse(JSON.stringify(cad)); bk.usuarios.push({ codigo: '8801', nome: 'Marca backup da A', perfil: cad.usuarios[0].perfil, ativo: true });
      await grava(__rawA, CAD_BKP.split('/'), 'vacutainer-cadastros_2026-11-14_teste_rev' + cad.rev + '.json', bk);
      window.__lerDe = lerArq; window.__dirB = async () => (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta-B');
      window.__antes = async dir => { let d = dir; try { for (const p of PAGE.backupDir.split('/')) d = await d.getDirectoryHandle(p); } catch (e) { return []; } const o = []; for await (const [n] of d.entries()) if (/antes-restaurar/.test(n)) o.push(n); return o; };
      window.__usar = async h => { await Store.connect(h); await App.onConnect(); };
      window.__volta = async () => { await __usar(__rawA); };
      window.__lista = async () => { for (let i = 0; i < 50; i++) { await Cad.ler(); if (Cad.podeEditarAssunto('sistema', true)) break; await new Promise(r => setTimeout(r, 200)); } const el = document.createElement('div'); el.id = '__bk'; document.getElementById('__bk')?.remove(); document.body.appendChild(el); await cadBackups(el); return el; };
    });
    const tem8801 = d => (d.usuarios || []).some(u => u.codigo === '8801');
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); } finally { await f.evaluate(() => __volta()).catch(() => {}); } };
    const btn = () => f.evaluate(() => { const L = [...document.querySelectorAll('#__bk tr')].findIndex(r => /_teste_rev/.test(r.textContent)); return L > 0; });

    await caso('cadastro: lista lida na pasta A, pasta trocada para B, Restaurar não restaura na B', async () => {
      await f.evaluate(() => __lista()); assert.ok(await btn(), 'backup de teste na lista');
      await f.evaluate(async () => { window.__bt = [...document.querySelectorAll('#__bk tr')].find(r => /_teste_rev/.test(r.textContent)).querySelector('[data-br]'); await __usar(await __dirB()); __av.length = 0; __bt.click(); });
      await A.p.waitForTimeout(1500);
      assert.ok(!tem8801(await f.evaluate(async () => __lerDe(await __dirB(), CAD_FILE))), 'o cadastro da pasta B recebeu o backup da A');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou[\s\S]*Nada foi feito/);
    });
    await caso('cadastro: pasta trocada durante a leitura do backup, Restaurar não restaura na B', async () => {
      await f.evaluate(() => __lista());
      await f.evaluate(() => { const g = FileSystemFileHandle.prototype.getFile; window.__soltaLer = null; const p = new Promise(r => { window.__soltaLer = r; });
        FileSystemFileHandle.prototype.getFile = async function (...a) { if (/_teste_rev/.test(this.name)) { FileSystemFileHandle.prototype.getFile = g; window.__noLer = true; await p; } return g.apply(this, a); };
        __av.length = 0; [...document.querySelectorAll('#__bk tr')].find(r => /_teste_rev/.test(r.textContent)).querySelector('[data-br]').click(); });
      await f.waitForFunction(() => window.__noLer, null, { timeout: 15000 });
      await f.evaluate(async () => { await __usar(await __dirB()); __soltaLer(); }); await A.p.waitForTimeout(1500);
      assert.ok(!tem8801(await f.evaluate(async () => __lerDe(await __dirB(), CAD_FILE))), 'o cadastro da pasta B recebeu o backup da A');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou/);
    });
    await caso('Restaurar cópia: pasta trocada durante a cópia "antes", nada é restaurado na B e a cópia fica na A', async () => {
      await f.evaluate(() => App.show('config')); await f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 });
      const copia = await f.evaluate(() => { const b = JSON.parse(JSON.stringify(Store.B)); b.config.avisoDias = 77; return JSON.stringify(b); });
      const antesA0 = (await f.evaluate(() => __antes(__rawA))).length, avB0 = (await f.evaluate(async () => __lerDe(await __dirB(), PAGE.baseFile))).config.avisoDias;
      await f.evaluate(() => { const o = Store.writeFile; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); Store.writeFile = async function (d, n, c) { if (/antes-restaurar/.test(n)) { Store.writeFile = o; window.__noCp = true; await p; } return o.call(this, d, n, c); }; __av.length = 0; });
      await f.locator('#cRest').setInputFiles({ name: 'portal-base_copia.json', mimeType: 'application/json', buffer: Buffer.from(copia) });
      await f.waitForFunction(() => window.__noCp, null, { timeout: 15000 });
      await f.evaluate(async () => { await __usar(await __dirB()); __soltaCp(); }); await A.p.waitForTimeout(1500);
      assert.equal((await f.evaluate(async () => __lerDe(await __dirB(), PAGE.baseFile))).config.avisoDias, avB0, 'a base da pasta B recebeu a cópia confirmada para a A');
      assert.equal((await f.evaluate(async () => __antes(await __dirB()))).length, 0, 'a cópia "antes" foi para a pasta B');
      assert.equal((await f.evaluate(() => __antes(__rawA))).length, antesA0 + 1, 'a cópia "antes" não ficou na pasta A');
      assert.match(await f.evaluate(() => __av.join(' | ')), /pasta conectada mudou durante a restauração/);
    });
    await caso('sem troca de pasta, o Restaurar do cadastro restaura na mesma pasta', async () => {
      await f.evaluate(() => __lista()); await f.evaluate(() => { __av.length = 0; [...document.querySelectorAll('#__bk tr')].find(r => /_teste_rev/.test(r.textContent)).querySelector('[data-br]').click(); });
      await f.waitForFunction(async () => (await __lerDe(__rawA, CAD_FILE)).usuarios.some(u => u.codigo === '8801'), null, { timeout: 20000, polling: 300 }).catch(async () => { throw new Error('não restaurou: ' + await f.evaluate(() => __av.join(' | '))); });
    });
    await caso('Restaurar cópia: outra estação grava enquanto a cópia "antes" é escrita, nada é restaurado e o dado dela fica', async () => {
      await f.evaluate(() => App.show('config')); await f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 });
      const copia = await f.evaluate(() => { const b = JSON.parse(JSON.stringify(Store.B)); b.config.avisoDias = 66; return JSON.stringify(b); });
      await f.evaluate(() => { const o = Store.writeFile; window.__noCp = false; window.__soltaCp = null; const p = new Promise(r => { window.__soltaCp = r; }); Store.writeFile = async function (d, n, c) { if (/antes-restaurar/.test(n)) { Store.writeFile = o; window.__noCp = true; await p; } return o.call(this, d, n, c); }; __av.length = 0; });
      await f.locator('#cRest').setInputFiles({ name: 'portal-base_copia3.json', mimeType: 'application/json', buffer: Buffer.from(copia) });
      await f.waitForFunction(() => window.__noCp, null, { timeout: 15000 });
      await f.evaluate(async () => { const d = await __rawA.getDirectoryHandle('00. Bases'), h = await d.getFileHandle(PAGE.baseFile), b = JSON.parse(await (await h.getFile()).text());
        b.config.lembrete = 'gravado pela outra estação'; b.rev = (b.rev || 0) + 1; b.audit = [...(b.audit || []), { t: '2026-11-15T12:00:00.000Z', u: 'Outra Pessoa Fictícia', uid: '', a: 'marca-B-gravou', d: '' }];
        const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); __av.length = 0; __soltaCp(); });
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Base restaurada|aplicada/.test(x)), null, { timeout: 20000 });
      const av = await f.evaluate(() => __av.join(' | ')), b = await f.evaluate(() => __lerDe(__rawA, PAGE.baseFile));
      assert.ok((b.audit || []).some(x => x.a === 'marca-B-gravou') && b.config.lembrete === 'gravado pela outra estação', 'o dado da outra estação sumiu da base · ' + av);
      assert.notEqual(b.config.avisoDias, 66, 'restaurou por cima'); assert.match(av, /Outra estação gravou agora\. Nada foi restaurado/, av);
    });
    /* RESTAURA-JANELA (24/12/2026): a outra estação grava no instante em que a Administração vai escrever a base (depois da última leitura). modo 'grava' = conteúdo novo; 'toca' = o mesmo conteúdo, data nova */
    const naEscrita = modo => f.evaluate(modo => { const P = FileSystemFileHandle.prototype, cw = window.__cwO = window.__cwO || P.createWritable; window.__entrou = 0;
      P.createWritable = async function (...a) { if (this.name !== PAGE.baseFile || __entrou) return cw.apply(this, a); __entrou = 1; let n = await (await this.getFile()).text();
        if (modo === 'grava') { const b = JSON.parse(n); b.config.lembrete = 'gravado na janela'; b.rev = (b.rev || 0) + 1; b.audit = [...(b.audit || []), { t: '2026-11-15T12:00:00.000Z', u: 'Outra Pessoa Fictícia', uid: '', a: 'marca-na-janela', d: '' }]; n = JSON.stringify(b); }
        await new Promise(r => setTimeout(r, 20)); const w = await cw.apply(this, []); await w.write(n); await w.close(); return cw.apply(this, a); }; __av.length = 0; }, modo);
    const restauraCopia = async (dias, modo) => { await f.evaluate(() => App.show('config')); await f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 });
      const copia = await f.evaluate(d => { const b = JSON.parse(JSON.stringify(Store.B)); b.config.avisoDias = d; return JSON.stringify(b); }, dias); await naEscrita(modo);
      await f.locator('#cRest').setInputFiles({ name: 'portal-base_janela.json', mimeType: 'application/json', buffer: Buffer.from(copia) });
      await f.waitForFunction(() => __av.some(x => /Outra estação gravou agora|Base restaurada|aplicada/.test(x)), null, { timeout: 20000 });
      return f.evaluate(async () => ({ av: __av.join(' | '), entrou: __entrou, b: await __lerDe(__rawA, PAGE.baseFile), tela: Store.B.config.avisoDias, lembrete: Store.B.config.lembrete, pend: !!Store.pending })); };
    await caso('Restaurar cópia: outra estação grava entre a última leitura e a escrita, nada é restaurado e o dado dela fica', async () => {
      const r = await restauraCopia(33, 'grava'); assert.equal(r.entrou, 1);
      assert.ok((r.b.audit || []).some(x => x.a === 'marca-na-janela') && r.b.config.lembrete === 'gravado na janela', 'o dado da outra estação sumiu da base · ' + r.av);
      assert.notEqual(r.b.config.avisoDias, 33, 'restaurou por cima'); assert.match(r.av, /Outra estação gravou agora\. Nada foi restaurado/, r.av); assert.doesNotMatch(r.av, /Base restaurada|aplicada/);
      assert.deepEqual([r.tela === 33, r.lembrete, r.pend], [false, 'gravado na janela', false], 'a tela mostra a base da pasta, sem pendência');
    });
    await caso('Restaurar cópia: a base só muda de data na hora da escrita (mesmo conteúdo), restaura', async () => { const r = await restauraCopia(34, 'toca'); assert.equal(r.entrou, 1); assert.equal(r.b.config.avisoDias, 34, r.av); assert.match(r.av, /Base restaurada da cópia/); });
    await caso('gravação comum: outra estação grava entre a última leitura e a escrita, as duas alterações ficam', async () => {
      await naEscrita('grava'); const r = await f.evaluate(async () => { await Store.commit('teste comum', b => { b.config.avisoDias = 35; }); return { b: await __lerDe(__rawA, PAGE.baseFile), pend: !!Store.pending, entrou: __entrou }; });
      assert.equal(r.entrou, 1); assert.deepEqual([r.b.config.avisoDias, r.pend], [35, false]); assert.ok(r.b.audit.some(x => x.a === 'teste comum') && r.b.audit.filter(x => x.a === 'marca-na-janela').length >= 1 && r.b.audit.at(-2).a === 'marca-na-janela', 'o dado da outra estação sumiu'); });
    await caso('Restaurar cópia com alteração própria ainda não gravada: diz que é dela; nada é restaurado', async () => {
      await f.evaluate(() => App.show('config')); await f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 });
      const copia = await f.evaluate(() => { const b = JSON.parse(JSON.stringify(Store.B)); b.config.avisoDias = 44; return JSON.stringify(b); });
      await f.evaluate(() => { Store.pending = true; __av.length = 0; });
      await f.locator('#cRest').setInputFiles({ name: 'portal-base_copia4.json', mimeType: 'application/json', buffer: Buffer.from(copia) });
      await f.waitForFunction(() => __av.length > 0, null, { timeout: 15000 }); await A.p.waitForTimeout(500);
      const av = await f.evaluate(() => __av.join(' | ')); await f.evaluate(() => { Store.pending = false; });
      assert.doesNotMatch(av, /Outra estação gravou agora/, av); assert.match(av, /alteração desta página ainda não gravada/, av);
      assert.notEqual((await f.evaluate(() => __lerDe(__rawA, PAGE.baseFile))).config.avisoDias, 44, 'restaurou com alteração pendente');
    });
    await caso('Restaurar cópia sem troca de pasta: restaura e diz que restaurou', async () => {
      await f.evaluate(() => App.show('config')); await f.locator('#cRest').waitFor({ state: 'attached', timeout: 15000 });
      const copia = await f.evaluate(() => { const b = JSON.parse(JSON.stringify(Store.B)); b.config.avisoDias = 55; return JSON.stringify(b); });
      await f.evaluate(() => { __av.length = 0; }); await f.locator('#cRest').setInputFiles({ name: 'portal-base_copia2.json', mimeType: 'application/json', buffer: Buffer.from(copia) });
      await f.waitForFunction(async () => (await __lerDe(__rawA, PAGE.baseFile)).config.avisoDias === 55, null, { timeout: 20000, polling: 300 });
      await f.waitForFunction(() => /Base restaurada da cópia "portal-base_copia2\.json"/.test(__av.join(' | ')), null, { timeout: 5000 }).catch(async () => { throw new Error('restaurou sem dizer: ' + await f.evaluate(() => __av.join(' | '))); });
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    if (falhas.length) throw new Error(falhas.length + ' caso(s) falharam:\n- ' + falhas.join('\n- '));
    console.log('ok adm-restaura-pasta');
  }, ['A']);
})().catch(e => { console.error(e); process.exit(1); });
