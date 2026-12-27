// PARADAS-LEITURA-TROCA, 3ª rodada (3.2.198, juiz da coordenação, 23/12/2026):
//   2 Recriar que falha (a escrita recusada) não fica armado: depois, com a base ainda fora, a gravação não recria sozinha com a cópia antiga
//   3 o erro de escrita que fica depois de uma leitura boa não é apagado pela releitura seguinte (_lerErr desligado quando o save() lê a base)
//   4 Paradas: o botão de backup com a leitura falhando avisa, sem erro solto na página
// Paradas, Equipamentos, Iniciativas, Linha 360°. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MODS = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json'],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json'],
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json'],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json'],
];
const so = process.argv[2], falhas = [];
const caso = (ok, nome, info) => { console.log(`${ok ? 'ok' : 'VERMELHO'} ${nome}${ok ? '' : ' · ' + info}`); if (!ok) falhas.push(nome + ' · ' + info); };
/* falhas injetadas nos dois realms (casca e quadro do módulo): escrita recusada da base e conteúdo que não abre */
const injeta = arq => {
  const W = FileSystemFileHandle.prototype, cw = W.createWritable, B = Blob.prototype, tx = B.text;
  window.__falhas = window.__falhas || { escrita: false, text: 0, nr: false };
  const N = window.top.__falhas || window.__falhas; window.__falhas = N;
  W.createWritable = function (...a) { if (this.name === arq && N.escrita) return Promise.reject(new DOMException('escrita recusada (simulada)', 'NotAllowedError')); return cw.apply(this, a); };
  B.text = function () {
    if (this instanceof File && this.name === arq) {
      if (N.text > 0) { N.text--; return Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError')); }
      if (N.nr) return Promise.reject(new DOMException('arquivo em uso (simulado)', 'NotReadableError'));
    }
    return tx.call(this);
  };
};
(async () => {
  for (const [rota, titulo, arq] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async A => {
      const f = A.f, n = titulo.replace('Módulo ', ''), existe = () => A.p.evaluate(async n => { try { return (await (await fixtureDir.getFileHandle(n)).getFile()).size > 0; } catch (e) { return false; } }, arq);   /* a escrita recusada deixa o arquivo com 0 bytes, que conta como ausente */
      await f.waitForFunction(() => Store.dir && Store.perm);
      await A.p.evaluate(injeta, arq); await f.evaluate(injeta, arq);
      await f.evaluate(() => { window.__av = []; const t = toast; toast = (...a) => { __av.push(String(a[0])); return t(...a); }; window.confirm = () => true;
        window.__espera = async () => { while (Store.saving) await new Promise(r => setTimeout(r, 50)); };
        window.__op = () => Store.queue.push({ k: 'teste-r3', id: 'r3-' + Math.random(), qid: 'r3-' + Math.random(), em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia A', _pasta: Store.origem, _base: (Store._lida || {}).baseId || '' }); });
      const base = await A.p.evaluate(n => __ler(n), arq);

      // 2 · Recriar que falha não fica armado
      await f.evaluate(() => Store.reload()); await f.evaluate(() => __espera());
      await A.p.evaluate(n => fixtureDir.removeEntry(n), arq);
      const r2 = await f.evaluate(async () => {
        await Store.reload(); await __espera(); const sumiu = !!Store.sumiu;
        __falhas.escrita = true; try { await Store.recriar(); } catch (e) { } await __espera(); __falhas.escrita = false;
        const armado = !!Store._recriar; await Store.save(); await __espera();
        return { sumiu, armado, erro: (Store.lastErr || '').slice(0, 160) };
      });
      const e2 = await existe();
      caso(r2.sumiu && !r2.armado && !e2, `${n} · 2 Recriar que falha não fica armado e a base não é recriada sozinha depois`, `criou ${e2} · ${JSON.stringify(r2)}`);

      // 3 · erro de escrita depois de leitura boa não é apagado pela releitura
      await A.p.evaluate(async ([n, o]) => { const w = await (await fixtureDir.getFileHandle(n, { create: true })).createWritable(); await w.write(JSON.stringify(o)); await w.close(); }, [arq, base]);
      const r3 = await f.evaluate(async () => {
        Store.sumiu = false; Store._recriar = false; await Store.reload(); await __espera(); Store.lastErr = ''; Store.readErr = '';
        /* leitura que falha liga o _lerErr (na releitura das Paradas; na gravação dos outros) */
        __falhas.text = 4; await Store.reload(); await __espera(); __op(); __falhas.text = 4; await Store.save(); await __espera(); __falhas.text = 0;
        const lido = [Store.lastErr, Store.readErr].filter(Boolean).join(' · ');
        /* agora a leitura é boa e a escrita falha */
        __falhas.escrita = true; __op(); await Store.save(); await __espera(); const escrita = Store.lastErr || '';
        await Store.reload(); await __espera(); const depois = Store.lastErr || ''; __falhas.escrita = false;
        return { lido: lido.slice(0, 120), escrita: escrita.slice(0, 160), depois: depois.slice(0, 160) };
      });
      caso(/não consegui ler|Não consegui ler/.test(r3.lido) && /simulada/.test(r3.escrita) && /simulada/.test(r3.depois),
        `${n} · 3 o erro de escrita continua na tela depois da releitura`, JSON.stringify(r3));

      // 4 · Paradas: backup com leitura falhando avisa, sem erro solto
      if (rota === 'paradas') {
        const r4 = await f.evaluate(async () => {
          __av.length = 0; let solto = ''; const h = e => { solto = String(e.reason && e.reason.message || e.reason); }; addEventListener('unhandledrejection', h);
          __falhas.nr = true; document.querySelector('#btnBackup').click(); await new Promise(r => setTimeout(r, 2500)); __falhas.nr = false;
          removeEventListener('unhandledrejection', h); return { av: __av.join(' | ').slice(0, 200), solto };
        });
        caso(/Backup não criado/.test(r4.av) && !r4.solto, `${n} · 4 botão de backup com a leitura falhando avisa, sem erro solto`, JSON.stringify(r4));
      }
      const erros = A.erros.filter(e => !/simulad/.test(e));
      assert.deepEqual(erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  assert.equal(falhas.length, 0, falhas.length + ' caso(s) vermelho(s):\n' + falhas.join('\n'));
  console.log('ok leitura-troca-r3');
})().catch(e => { console.error(e); process.exit(1); });
