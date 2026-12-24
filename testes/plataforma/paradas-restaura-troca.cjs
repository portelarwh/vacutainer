// Paradas, Configuração › Backups (RESTAURA-TROCA, 3.2.198, juiz da coordenação, 23/12/2026). O Restaurar lê a base atual (cópia "antes" e
// releitura no fim). Se as duas leituras respondem NotFoundError porque outra estação está trocando o arquivo (mais que a releitura curta do
// vacLerSemTroca), a base existe mas parece ausente: o Restaurar gravava rev 1 por cima, sem a cópia "antes" e apagando o que estava lá.
// Esperado: sem base lida, confere de novo se o arquivo existe (vacBaseVoltou); existindo, nada é restaurado e o aviso diz isso.
// A recusa não fica presa: a nova tentativa restaura. Base de fato ausente (pasta vazia) continua podendo ser restaurada.
// Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
(async () => {
  await duas('paradas', 'Módulo Paradas', async (A) => {
    const f = A.f; await f.waitForFunction(() => Store.dir && Store.perm && Store.data);
    await f.evaluate(async () => {
      window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true;
      window.__raw = Store.dir.raiz || Store.dir;
      window.__bases = () => __raw.getDirectoryHandle('00. Bases');
      window.__lerBase = async () => { try { return JSON.parse(await (await (await (await __bases()).getFileHandle(PAGE.baseFile)).getFile()).text()); } catch (e) { if (e.name === 'NotFoundError') return null; throw e; } };
      const base = await __lerBase(), marca = (b, m) => ({ ...b, auditoria: [...(b.auditoria || []), { em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia', acao: 'marca-' + m, txt: '' }] });
      const grava = async (caminho, nome, obj) => { let d = __raw; for (const p of caminho) d = await d.getDirectoryHandle(p, { create: true }); const w = await (await d.getFileHandle(nome, { create: true })).createWritable(); await w.write(JSON.stringify(obj)); await w.close(); };
      await grava(['00. Bases'], PAGE.baseFile, marca(base, 'atual'));
      await grava(PAGE.backupDir.split('/'), PAGE.baseFile.replace(/\.json$/, '') + '_2026-11-14_teste.json', marca(base, 'backup'));
      await Store.reload();
      /* NotFoundError no text() da base, como na troca do arquivo por outra estação (medido no OPFS) */
      const B = Blob.prototype, tx = B.text, D = FileSystemDirectoryHandle.prototype, gh = D.getFileHandle; window.__nf = 0; window.__nh = 0;
      const troca = () => Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError'));
      B.text = function () { if (this instanceof File && this.name === PAGE.baseFile && __nf > 0) { __nf--; return troca(); } return tx.call(this); };
      /* o nome some por um instante (getFileHandle), como na troca do arquivo em pasta sincronizada */
      D.getFileHandle = function (nome, o) { if (nome === PAGE.baseFile && !(o && o.create) && __nh > 0) { __nh--; return troca(); } return gh.call(this, nome, o); };
    });
    const marcas = d => ((d && d.auditoria) || []).filter(a => /^marca-/.test(a.acao)).map(a => a.acao).sort().join();
    const restaurou = d => ((d && d.auditoria) || []).some(a => a.acao === 'restauração');
    const falhas = [], caso = async (nome, fn) => { try { await fn(); console.log('ok ' + nome); } catch (e) { falhas.push(nome + ': ' + e.message.slice(0, 600)); console.log('VERMELHO ' + nome); } };
    const abreLista = async () => { await f.evaluate(() => { App.tab = 'config'; App.render(); }); await f.locator('[data-br$="_teste.json"]').waitFor({ timeout: 20000 }); };
    const restaurar = async (nf, nh = 0) => { await abreLista();
      /* a casca pode redesenhar a tela ao conectar e a lista fica vazia por um instante: espera o botão e clica no mesmo passo */
      await f.waitForFunction(([n, h]) => { const b = document.querySelector('[data-br$="_teste.json"]'); if (!b) return false; __av.length = 0; window.__nf = n; window.__nh = h; b.click(); return true; }, [nf, nh], { timeout: 20000 });
      await f.waitForFunction(() => __av.some(x => /Restaurado|Nada foi restaurado/.test(x)), null, { timeout: 20000 }).catch(() => {});
      return f.evaluate(() => { const r = { av: __av.join(' | '), sobrou: __nf + __nh }; window.__nf = 0; window.__nh = 0; return r; }); };

    await caso('o nome da base some por um instante nas leituras do Restaurar: nada é restaurado e a base fica', async () => {
      const r = await restaurar(0, 4), d = await f.evaluate(() => __lerBase());
      assert.ok(d, 'a base sumiu');
      assert.equal(marcas(d), 'marca-atual', 'a base foi trocada pelo backup: ' + marcas(d) + ' · rev ' + d.rev + ' · ' + r.av);
      assert.ok(!restaurou(d), 'auditou uma restauração por cima da base que existia');
      assert.match(r.av, /Nada foi restaurado/, 'sem aviso: ' + r.av);
    });
    await caso('o conteúdo da base não abre nas leituras do Restaurar (text() 8 vezes): nada é restaurado e a base fica', async () => {
      const r = await restaurar(8), d = await f.evaluate(() => __lerBase());
      assert.ok(d, 'a base sumiu');
      assert.equal(marcas(d), 'marca-atual', 'a base foi trocada pelo backup: ' + marcas(d) + ' · rev ' + d.rev + ' · ' + r.av);
      assert.ok(!restaurou(d), 'auditou uma restauração por cima da base que existia');
      assert.match(r.av, /Nada foi restaurado/, 'sem aviso: ' + r.av);
    });
    await caso('a recusa não fica presa: tentar de novo restaura', async () => {
      const r = await restaurar(0), d = await f.evaluate(() => __lerBase());
      assert.match(r.av, /Restaurado/, r.av);
      assert.ok(marcas(d).includes('marca-backup') && restaurou(d), 'não restaurou: ' + marcas(d) + ' · ' + r.av);
    });
    await caso('base de fato ausente (pasta sem a base): o Restaurar continua restaurando', async () => {
      await f.evaluate(async () => { await (await __bases()).removeEntry(PAGE.baseFile); });
      const r = await restaurar(0), d = await f.evaluate(() => __lerBase());
      assert.ok(d, 'não criou a base: ' + r.av);
      assert.ok(marcas(d).includes('marca-backup') && restaurou(d), 'não restaurou: ' + marcas(d) + ' · ' + r.av);
    });
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    assert.equal(falhas.length, 0, falhas.join('\n'));
  }, ['A']);
  console.log('ok paradas-restaura-troca');
})().catch(e => { console.error(e); process.exit(1); });
