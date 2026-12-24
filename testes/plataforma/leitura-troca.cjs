// PARADAS-LEITURA-TROCA (3.2.198, 23/12/2026; juiz da coordenação). Ao ler o arquivo no instante em que outra estação o troca
// (createWritable/close), a pasta pode responder NotFoundError por um momento (medido no OPFS com escrita contínua: 1 a 2 leituras em cada 10, no getFile()/text()).
// Paradas, Equipamentos, Iniciativas e Linha 360° tomavam isso por "base ausente". Com a base ainda não conhecida nesta estação
// (1ª leitura), a gravação montava a base vazia e gravava POR CIMA do arquivo que existe (contrato 1: ausência nunca vira zero).
// Aqui, no realm do próprio módulo, uma leitura da base responde NotFoundError antes da releitura (no text(), onde o OPFS dá o erro) e outra
// antes da gravação (no getFile()).
// Esperado: o módulo lê de novo e acha a base; nada vazio é gravado; o arquivo continua com o que tinha.
// Caso 2: a gravação recebe 4 NotFoundError seguidos no text() (mais que a releitura curta): a conferência antes de montar a base vazia acha o arquivo.
// Em disco real (pasta local ou de rede) a janela não foi comprovada; o teste simula a medida no OPFS. Dados fictícios.
const assert = require('assert/strict'), duas = require('./duas-estacoes.cjs');
const MODS = [
  ['paradas', 'Módulo Paradas', 'paradas-base.json', 'paradas'],
  ['equip', 'Módulo Equipamentos', 'equipamentos-base.json', 'equip'],
  ['inic', 'Módulo Iniciativas / Ações', 'iniciativas-base.json', 'inic'],
  ['linha', 'Módulo Linha 360°', 'linha360-base.json', 'linha'],
];
const so = process.argv[2], falhas = [];
(async () => {
  for (const [rota, titulo, arq, ls] of MODS) {
    if (so && so !== rota) continue;
    await duas(rota, titulo, async A => {
      const tam = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k, v]) => Array.isArray(v)).map(([k, v]) => [k, v.length])));
      const antes = await A.p.evaluate(n => __ler(n), arq);
      const r = await A.f.evaluate(async ([arq, ls]) => {
        /* esta estação ainda não conhece a base (1ª leitura): sem o registro de "base conhecida" */
        localStorage.removeItem(ls + '.bases.conhecidas'); localStorage.removeItem(ls + '.base.conhecida');
        for (const k of Object.keys(localStorage)) if (/bases?\.conhecidas?$/.test(k) && k.includes(ls)) localStorage.removeItem(k);
        Store.sumiu = false;
        const P = FileSystemFileHandle.prototype, g = P.getFile, B = Blob.prototype, tx = B.text, N = window.__nf = { getFile: 0, text: 0 };
        const troca = () => Promise.reject(new DOMException('troca do arquivo (simulada)', 'NotFoundError'));
        P.getFile = function () { if (this.name === arq && N.getFile > 0) { N.getFile--; return troca(); } return g.call(this); };
        B.text = function () { if (this instanceof File && this.name === arq && N.text > 0) { N.text--; return troca(); } return tx.call(this); };
        N.text = 1; await Store.reload();
        N.getFile = 1; await Store.save();
        /* caso 2: a gravação recebe 4 NotFoundError seguidos */
        localStorage.removeItem(ls + '.bases.conhecidas'); localStorage.removeItem(ls + '.base.conhecida'); Store.sumiu = false;
        N.text = 4; await Store.save();
        P.getFile = g; B.text = tx;
        return { erro: Store.lastErr || '', sobrou: N.getFile + N.text };
      }, [arq, ls]);
      const depois = await A.p.evaluate(n => __ler(n), arq);
      const ok = tam(depois) === tam(antes) && (depois.rev || 0) >= (antes.rev || 0) && (depois.schema === antes.schema);
      console.log(`${ok ? 'ok' : 'VERMELHO'} ${titulo}: antes ${tam(antes)} rev ${antes.rev} · depois ${tam(depois)} rev ${depois.rev} · ${JSON.stringify(r)}`);
      if (!ok) falhas.push(titulo);
      assert.deepEqual(A.erros, [], 'sem erro de JavaScript');
    }, ['A']);
  }
  assert.equal(falhas.length, 0, 'base vazia gravada por cima em: ' + falhas.join(', '));
  console.log('ok leitura-troca');
})().catch(e => { console.error(e); process.exit(1); });
