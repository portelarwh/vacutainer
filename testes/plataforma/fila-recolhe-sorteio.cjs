// FILA-RECOLHE-ABERTA, sorteio (25/12/2026): 2 e 3 abas do mesmo computador, em duas pastas, com ações sorteadas (alterar, pasta fora do ar e de volta, fechar, abrir, F5, trocar
// a pasta pela casca), duas de cada vez. No fim, cada alteração aceita está uma vez, e só na pasta em que foi feita; a recusada não está em nenhuma. Dados fictícios.
// Uso: node fila-recolhe-sorteio.cjs [módulo] [semente] [rodadas] [passos]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [], [, , so, semente = '20261225', rodadas = '1', passos = '12'] = process.argv;
const sorteio = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
if (so && so !== 'todos' && !abas.MOD.some(m => m[0] === so)) { console.error('Módulo desconhecido: ' + so); process.exit(1); }   /* nome errado não passa sem testar nada */
(async () => {
  for (const mod of abas.MOD) { if (so && so !== 'todos' && so !== mod[0]) continue;
    for (let rod = 0; rod < +rodadas; rod++) for (const n of [2, 3]) { const sem = +semente + rod * 10 + n, r = sorteio(sem), um = L => L[Math.floor(r() * L.length)], feitas = [], mesmo = [], recusadas = [], passo = [], nome = mod[0] + ' com ' + n + ' abas, semente ' + sem;
      await abas(mod, n, async (T, X) => { const { P1, P2 } = T; let k = 0;
        const age = async (x, a) => { const i = X.indexOf(x) + 1;
          if (!x.aberta) { passo.push(i + ' abre'); return T.abre(x); }
          if (a < .5) { const t = 's' + sem + '-' + ++k; for (let q = 0; q < (a < .15 ? 2 : 1); q++) { const id = t + (q ? 'b' : ''); try { const [real, origem] = await T.faz(x, id); feitas.push([real, origem]); if (mod[8]) mesmo.push(await x.f.evaluate(mod[8].faz, id)); passo.push(i + ' altera ' + id + ' em ' + origem); } catch (e) { recusadas.push(id); passo.push(i + ' recusada ' + id); } } return; }
          if (a < .68) { const v = r() < .6; passo.push(i + (v ? ' pasta fora' : ' pasta volta')); return T.fora(x, v); }
          if (a < .8) { passo.push(i + ' fecha'); return T.fecha(x); }
          if (a < .9) { passo.push(i + ' F5'); return T.f5(x); }
          const p = um([P1, P2]); passo.push(i + ' troca para ' + p); return T.troca(x, p); };
        await T.fora(X[0], true);
        for (let s = 0; s < +passos; s++) { const a = um(X), b = um(X), ra = r(), rb = r(); await Promise.all([age(a, ra), a === b ? 0 : age(b, rb)]); await X[0].p.waitForTimeout(Math.floor(r() * 900)); }
        /* fim: fica uma aba, que recolhe o que as outras deixaram e grava em cada pasta */
        const u = X[0]; if (!u.aberta) await T.abre(u); for (const x of X.slice(1)) if (x.aberta) await T.fecha(x); await T.fora(u, false);
        for (const p of [P1, P2, P1]) { await T.troca(u, p); await u.p.waitForTimeout(14000); await T.vazia([u]); }
        const b1 = await T.ler(P1), b2 = await T.ler(P2), erro = [];
        for (const [id, o] of feitas) { const v = [T.vezes(b1, id), T.vezes(b2, id)], q = o.includes(P2) ? [0, 1] : [1, 0]; if (v.join() !== q.join()) erro.push(id + ' feita em ' + o + ': na pasta 1 ' + v[0] + ', na pasta 2 ' + v[1]); }
        for (const id of recusadas) for (const b of [b1, b2]) if (T.vezes(b, 'com-' + id) || T.vezes(b, 'ev-' + id)) erro.push('recusada gravada: ' + id);
        /* o mesmo campo em todas as abas: em cada pasta fica a última alteração feita nela. O relógio do teste é parado: duas abas que alteram juntas podem receber o mesmo número de ordem, e aí vale o desempate do produto (hora e qid) */
        for (const [b, seg] of [[b1, false], [b2, true]]) { const L = mesmo.filter(m => m[1].includes(P2) === seg).sort((x, y) => x[0] - y[0] || x[3].localeCompare(y[3]) || x[4].localeCompare(y[4])); if (L.length && mod[8].le(b) !== L.at(-1)[2]) erro.push('na pasta ' + (seg ? 2 : 1) + ' ficou ' + mod[8].le(b) + ', e a última foi ' + L.at(-1)[2]); }
        assert.deepEqual(erro, [], erro.join('; ')); assert.equal(await T.faixa(u), ''); assert.deepEqual(X.flatMap(x => x.erros), []);
        console.log('ok ' + nome + ': ' + feitas.length + ' alterações, ' + recusadas.length + ' recusada(s), ' + passo.length + ' ações');
      }).catch(e => { falhas.push(nome); console.error('FALHA ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 700) + '\n  ' + passo.join(' | ')); });
    } }
  if (falhas.length) { console.error('FALHA fila-recolhe-sorteio: ' + falhas.length); process.exit(1); } console.log('ok fila-recolhe-sorteio');
})();
