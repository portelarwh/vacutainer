// PARADAS-LEITURA-TROCA, 3ª rodada (3.2.198, juiz da coordenação, 23/12/2026). Ao abrir um módulo, a casca confere a versão da base
// (protectFolder → lerTextoFirme). Desde a 2ª rodada, o conteúdo que não abre é NotReadableError, e a abertura caía em "Tentar conexão
// novamente" até alguém clicar (75 s medidos). Regra: não ignora o erro, mas tenta de novo sozinha a cada poucos segundos enquanto for
// NotReadableError, com o botão na tela.
// Casos: 4 NotFoundError seguidos no conteúdo da base (~0,3 s) em Paradas, Equipamentos, Linha 360° e Gel; 9 s de NotReadableError no
// Waste e na Administração. Esperado: o módulo conecta sozinho em até 15 s, sem clique. Pasta fictícia (OPFS), dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const CASOS = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json', 'nf', 4],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', 'nf', 4],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', 'nf', 4],
  ['gel', 'Módulo Gestão de Gel', 'fifo-base.json', 'nf', 4],
  ['perdas', 'Módulo Waste', 'perdas-base.json', 'nr', 9000],
  ['portal', 'Módulo Administração', 'portal-base.json', 'nr', 9000],
];
const so = process.argv[2], falhas = [];
(async () => {
  await duas('inic', 'Módulo Iniciativas / Ações', async A => {
    const p = A.p;
    for (const [rota, titulo, arq, tipo, n] of CASOS) {
      if (so && so !== rota) continue;
      /* falha só no realm da casca (a conferência de versão da abertura); o módulo, no quadro dele, lê sem falha */
      await p.evaluate(([arq, tipo, n]) => {
        const B = Blob.prototype; window.__tx = window.__tx || B.text; const tx = window.__tx, fim = performance.now() + (tipo === 'nr' ? n : 0);
        window.__sobra = tipo === 'nf' ? n : 0;
        B.text = function () {
          if (this instanceof File && this.name === arq) {
            if (tipo === 'nf' && __sobra > 0) { __sobra--; return Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError')); }
            if (tipo === 'nr' && performance.now() < fim) return Promise.reject(new DOMException('arquivo em uso (simulado)', 'NotReadableError'));
          }
          return tx.call(this);
        };
      }, [arq, tipo, n]);
      const t0 = Date.now();
      await p.evaluate(r => { location.hash = '#/' + r; }, rota);
      let ok = false, info = '';
      try {
        const f = await (await p.locator('iframe[title="' + titulo + '"]').elementHandle({ timeout: 30000 })).contentFrame();
        await f.waitForFunction(() => window.vacPagina?.pronto?.() && window.vacPagina?.conectado?.(), null, { timeout: 15000 + (tipo === 'nr' ? n : 0) });
        ok = true;
      } catch (e) { info = e.message.split('\n')[0]; }
      const alerta = await p.evaluate(() => [...document.querySelectorAll('.module-frame:not([hidden]) .inline-alert')].map(x => x.textContent).join(' | '));
      const s = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`${ok ? 'ok' : 'VERMELHO'} ${titulo} · ${tipo === 'nf' ? n + ' NotFoundError no conteúdo' : n / 1000 + ' s de NotReadableError'}: conectou sozinho (${s} s)${ok ? '' : ' · ' + info + ' · alerta: ' + alerta.slice(0, 200)}`);
      if (!ok) falhas.push(titulo);
      await p.evaluate(() => { Blob.prototype.text = window.__tx; });
    }
    assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
  }, ['A']);
  assert.equal(falhas.length, 0, 'não conectou sozinho: ' + falhas.join(', '));
  console.log('ok casca-abre-troca');
})().catch(e => { console.error(e); process.exit(1); });
