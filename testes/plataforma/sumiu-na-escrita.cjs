// SUMIU-NA-ESCRITA (24/12/2026): a base (ou o cadastro) some da pasta entre a última leitura e a escrita. Nada é criado no lugar dela (antes ficava um
// arquivo de 0 byte), a alteração continua pendente com um motivo em português e entra quando o arquivo volta. Administração (base e cadastro), Paradas,
// Equipamentos, Iniciativas e Linha 360°; o Gel está em gel-grava-conferida. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.replace(/\n+/g, ' ').slice(0, 500)); } };
const prepara = (f, arq, metodo) => f.evaluate(({ arq, metodo }) => {
  window.confirm = () => true; window.__txt = ''; window.__pausa = ms => new Promise(r => setTimeout(r, ms));
  window.__arq = async () => { try { return (await (await parent.fixtureDir.getFileHandle(arq)).getFile()).size; } catch (e) { return 'ausente'; } };
  window.__le = async () => JSON.parse(await (await (await parent.fixtureDir.getFileHandle(arq)).getFile()).text());
  window.__repoe = async () => { const w = await (await parent.fixtureDir.getFileHandle(arq, { create: true })).createWritable(); await w.write(__txt); await w.close(); };
  /* tira o arquivo quando a página vai escrever nele, uma vez */
  window.__some = () => { const o = Store[metodo]; Store[metodo] = async function (...a) { if (metodo === 'escrever' ? a[2] && a[2] !== arq : !a.includes(arq)) return   /* a cópia do dia também passa por aqui */ o.apply(this, a); Store[metodo] = o; __txt = await (await (await parent.fixtureDir.getFileHandle(arq)).getFile()).text(); await parent.fixtureDir.removeEntry(arq); return o.apply(this, a); }; };
}, { arq, metodo });
(async () => {
  for (const [rota, titulo, arq, metodo] of [['paradas', 'Módulo Paradas', 'paradas-base.json', 'writeJSON'], ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', 'escrever'], ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', 'escrever'], ['linha', 'Módulo Linha 360°', 'linha360-base.json', 'escrever']]) await abrir(rota, titulo, async (f, p, erros) => {
    await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store.saving); await prepara(f, arq, metodo);
    await caso(titulo + ': a base some na hora da escrita; nada é criado, a fila fica e entra quando ela volta', async () => {
      const r = await f.evaluate(async () => { const q = async () => { do { await __pausa(50); } while (Store.saving); }; await q(); __some(); Store.queue.push({ k: '__teste', id: 'sne-1', qid: 'sne-1', em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' }); await Store.save(); await q(); const a = [await __arq(), Store.queue.length, Store.lastErr]; await __repoe(); await Store.reload(); await Store.save(); await q(); return [a, Store.queue.length, Store.lastErr, (await __le()).auditoria.filter(x => x.id === 'sne-1').length]; });
      assert.deepEqual(r[0].slice(0, 2), ['ausente', 1]); assert.match(r[0][2], /sumiu da pasta/); assert.deepEqual(r.slice(1), [0, '', 1]); });
    await caso(titulo + ': sem erro na página', async () => assert.deepEqual(erros, []));
  });
  await abrir('portal', 'Módulo Administração', async (f, p, erros) => {
    await f.waitForFunction(() => Store.mode === 'pasta' && Store.dir && Cad.base && !Store.pending); await p.waitForTimeout(1500); await prepara(f, 'portal-base.json', 'writeFile');
    await caso('Administração, gravação comum: a base some na hora da escrita; nada é criado, a alteração fica pendente e entra quando ela volta', async () => {
      const r = await f.evaluate(async () => { __some(); await Store.commit('sne comum', b => { b.config.avisoDias = 41; }); const a = [await __arq(), !!Store.pending, Store.err]; await Store.sync(true); const s = [await __arq(), !!Store.pending, Store.err]; await __repoe(); await Store.sync(true); const b = await __le(); return { a, s, pend: !!Store.pending, err: Store.err, dias: b.config.avisoDias, n: b.audit.filter(x => x.a === 'sne comum').length }; });
      for (const x of [r.a, r.s]) { assert.deepEqual(x.slice(0, 2), ['ausente', true], JSON.stringify(r)); assert.match(x[2], /portal-base\.json sumiu da pasta ou está com 0 byte: nada foi gravado/); } assert.deepEqual([r.pend, r.err, r.dias, r.n], [false, '', 41, 1]); });
    await caso('Administração, pendência com a base em 0 byte (deixada por outra gravação): o motivo é claro e a alteração entra quando a base volta', async () => {
      const r = await f.evaluate(async () => { const t = JSON.stringify(await __le()); const w = await (await parent.fixtureDir.getFileHandle('portal-base.json')).createWritable(); await w.close(); await Store.commit('sne zero', b => { b.config.avisoDias = 42; }); await Store.sync(true); const a = [await __arq(), !!Store.pending, Store.err]; __txt = t; await __repoe(); await Store.sync(true); return { a, pend: !!Store.pending, dias: (await __le()).config.avisoDias }; });
      assert.deepEqual(r.a.slice(0, 2), [0, true]); assert.match(r.a[2], /portal-base\.json sumiu da pasta/); assert.deepEqual([r.pend, r.dias], [false, 42]); });
    await prepara(f, 'vacutainer-cadastros.json', 'writeFile');
    await f.evaluate(async () => { const c = await __le(); c.usuarios.find(u => u.codigo === '9099').perfil = 'ADMIN'; c.rev++; __txt = JSON.stringify(c); await __repoe(); __txt = ''; for (let i = 0; i < 50; i++) { await Cad.ler(); if (Cad.podeEditarAssunto('sistema', true)) break; await __pausa(200); } });   /* como em adm-restaura-pasta: perfil ADMIN para o assunto Sistema */
    await caso('Cadastro: o arquivo some na hora da escrita; nada é criado e a alteração fica na fila', async () => {
      const r = await f.evaluate(async () => { __some(); await Cad.op({ acao: 'edição', tipo: 'parametros', codigo: null, mudancas: { zzSne: { antes: Cad.D.parametros?.zzSne ?? null, depois: 'x' } }, motivo: null }); for (let i = 0; i < 200 && (Cad.gravando || !__txt); i++) await __pausa(50); return [await __arq(), Cad.fila.length, !!__txt]; });
      assert.deepEqual(r, ['ausente', 1, true]); });
    await caso('Administração: sem erro na página', async () => assert.deepEqual(erros, []));
  });
  if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok sumiu-na-escrita');
})().catch(e => { console.error(e.message); process.exit(1); });
