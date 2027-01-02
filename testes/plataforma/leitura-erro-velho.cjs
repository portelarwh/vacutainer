// LEITURA-ERRO-VELHO (24/12/2026): em Paradas, Equipamentos, Iniciativas e Linha 360°, o aviso de uma gravação que falhou sai da tela quando a base é relida com
// sucesso e não há nada na fila. Com alteração na fila, ou se a releitura falha, o aviso fica. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
const MODS = [['paradas', 'Módulo Paradas', 'paradas-base.json'], ['equip', 'Módulo Equipamentos', 'equipamentos-base.json'], ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json'], ['linha', 'Módulo Linha 360°', 'linha360-base.json']];
const falhas = [], caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 500)); } };
(async () => { for (const [rota, titulo, arq] of MODS) await abrir(rota, titulo, async (f, p, erros) => {
  await f.waitForFunction(() => Store.dir && Store.perm && Store.baseFound && !Store.saving);
  await f.evaluate(arq => { const P = FileSystemFileHandle.prototype, cw = P.createWritable, tx = Blob.prototype.text; window.__esc = window.__ler = false;
    P.createWritable = function (...a) { return this.name === arq && __esc ? Promise.reject(new DOMException('escrita recusada (simulada)', 'NotAllowedError')) : cw.apply(this, a); };
    Blob.prototype.text = function () { return this instanceof File && this.name === arq && __ler ? Promise.reject(new DOMException('arquivo em uso (simulado)', 'NotReadableError')) : tx.call(this); };
    window.__quieto = async () => { do { await new Promise(r => setTimeout(r, 50)); } while (Store.saving || Store._lendoN); };
    /* o que a pessoa vê: o selo do topo e o texto da página */
    window.__tela = () => ({ erro: Store.lastErr, fila: Store.queue.length, topo: [...document.querySelectorAll('.pill.crit')].filter(e => !e.closest('#main') && /pendente|simulad/.test(e.textContent + e.title)).length, corpo: /Gravação pendente: |escrita recusada/.test(document.querySelector('#main').textContent) }); }, arq);
  /* gravação sem nada na fila (só o resumo da base, feito por outra versão da página) que a pasta recusa */
  const falhaSemFila = () => f.evaluate(async arq => { __esc = false; await __quieto(); const h = await parent.fixtureDir.getFileHandle(arq), b = JSON.parse(await (await h.getFile()).text()); b.appVersion = 'outra'; const w = await h.createWritable(); await w.write(JSON.stringify(b)); await w.close(); __esc = true; await Store.save({ forca: true }) /* D29: sem alteração, o Equipamentos só grava pelo "Gravar agora" */; await __quieto(); return __tela(); }, arq);
  await caso(titulo + ': fila vazia e releitura boa, o aviso antigo sai do topo e da página', async () => { const a = await falhaSemFila(); assert.match(a.erro, /simulada/); assert.deepEqual([a.fila, a.topo], [0, 1]);
    const d = await f.evaluate(async () => { await vacAoVoltar(); await __quieto(); return __tela(); }); assert.deepEqual(d, { erro: '', fila: 0, topo: 0, corpo: false }); });
  await caso(titulo + ': releitura que falha não tira o aviso', async () => { await falhaSemFila(); const d = await f.evaluate(async () => { __ler = true; await vacAoVoltar(); await __quieto(); __ler = false; return __tela(); }); assert.notEqual(d.topo, 0); await f.evaluate(async () => { await vacAoVoltar(); await __quieto(); }); });
  await caso(titulo + ': com alteração na fila, o aviso fica até gravar', async () => { const d = await f.evaluate(async () => { __esc = true; Store.queue.push({ k: '__teste', id: 'lev-1', qid: 'lev-1', em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia de Verificação', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' }); await Store.save(); await __quieto(); await Store.reload(); await __quieto(); const a = __tela(); __esc = false; await Store.save(); await __quieto(); return [a, __tela()]; });
    assert.match(d[0].erro, /simulada/); assert.deepEqual([d[0].fila, d[0].topo], [1, 1]); assert.deepEqual([d[1].erro, d[1].fila, d[1].topo], ['', 0, 0]); });
  await caso(titulo + ': sem erro na página', async () => assert.deepEqual(erros.filter(e => !/simulad/.test(e)), []));
});
  if (falhas.length) throw new Error(falhas.length + ' caso(s) vermelho(s)'); console.log('ok leitura-erro-velho');
})().catch(e => { console.error(e.message); process.exit(1); });
