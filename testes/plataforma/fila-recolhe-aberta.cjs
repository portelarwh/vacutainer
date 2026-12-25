// FILA-RECOLHE-ABERTA e FILA-OUTRA-PASTA (25/12/2026) · Waste, Gel, Paradas, Equipamentos, Iniciativas e Linha 360°, três abas do mesmo computador. A alteração por gravar da aba que
// fechou passa para uma das que continuam abertas, uma vez só, sem F5; a de outra pasta não é gravada na atual e aparece com aviso e nome da pasta. Dados fictícios.
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [], so = process.argv[2];
(async () => {
  for (const mod of abas.MOD) { if (so && so !== mod[0]) continue;
    const caso = async (n, f) => { try { await f(); console.log('ok ' + mod[0] + ': ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + mod[0] + ': ' + n + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 500)); } };
    await abas(mod, 3, async (T, [A, B, C]) => {
      const { P1, P2 } = T;
      await caso('a aba fecha com alteração por gravar: uma das outras recolhe sem F5, e grava uma vez', async () => {
        for (const x of [A, B, C]) await T.fora(x, true); const [id] = await T.faz(A, 'um'); assert.equal((await T.est(A))[0], 1); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => (await T.est(B))[0] + (await T.est(C))[0] === 1, 'ninguém recolheu'); await B.p.waitForTimeout(4000); assert.equal((await T.est(B))[0] + (await T.est(C))[0], 1, 'as duas recolheram');
        await T.vazia([B, C]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      await caso('F5 com as outras abertas: a alteração continua com a aba dela', async () => { await T.abre(A); await T.fora(A, true); const [id] = await T.faz(A, 'dois'); await A.p.waitForTimeout(500); await T.f5(A); assert.deepEqual([(await T.est(A))[0], (await T.est(B))[0], (await T.est(C))[0]], [1, 0, 0]); await T.vazia([A]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      await caso('aba da pasta 1 fecha e só há aba na pasta 2: nada é gravado na 2, e o aviso fixo diz o nome da pasta', async () => {
        await T.fecha(C); await T.troca(B, P2); await T.fora(A, true); const [id] = await T.faz(A, 'tres'); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => /1 alteração de outra pasta espera[\s\S]*"Somente-Ficticio"/.test(await T.faixa(B)), 'sem aviso'); await T.grava(B); await B.p.waitForTimeout(1000); assert.equal((await T.est(B))[0], 0); assert.deepEqual([T.vezes(await T.ler(P2), id), T.vezes(await T.ler(P1), id)], [0, 0]);
        await T.f5(B); await T.ate(async () => /"Somente-Ficticio"/.test(await T.faixa(B)), 'o aviso não voltou depois do F5');
        await T.troca(B, P1); await T.vazia([B]); assert.deepEqual([T.vezes(await T.ler(P1), id), T.vezes(await T.ler(P2), id)], [1, 0]); assert.equal(await T.faixa(B), ''); });
      /* o módulo aberto troca de pasta sem trocar de espaço (fora da casca): a fila é a mesma, e a da outra pasta fica retida */
      await caso('recolhida por aba do mesmo espaço ligada a outra pasta: fica retida com aviso, não grava ali e entra na pasta dela', async () => {
        await T.abre(A); await T.ligaDentro(B, P2); await T.fora(A, true); const [id] = await T.faz(A, 'quatro'); await A.p.waitForTimeout(500); await T.fecha(A);
        await T.ate(async () => (await T.est(B))[1] === 1, 'não ficou retida'); await T.grava(B); await B.p.waitForTimeout(800); assert.match(await T.faixa(B), /1 alteração de outra pasta espera[\s\S]*"Somente-Ficticio"/); assert.deepEqual(await T.est(B), [0, 1]); assert.deepEqual([T.vezes(await T.ler(P2), id), T.vezes(await T.ler(P1), id)], [0, 0]);
        await T.ligaDentro(B, P1); await T.vazia([B]); assert.deepEqual([T.vezes(await T.ler(P1), id), T.vezes(await T.ler(P2), id)], [1, 0]); await T.ate(async () => !(await T.faixa(B)), 'o aviso não saiu'); });
      /* a marca de pendência lida antes de a outra aba gravar o que recolheu: antes, a alteração seguinte ia pelo caminho antigo (base inteira), fora da fila, e se perdia */
      if (mod[0] === 'perdas') await caso('marca de pendência cujas alterações outra aba já gravou: a próxima alteração entra na fila e não se perde', async () => {
        if (!A.aberta) await T.abre(A); await T.troca(A, P1); await T.fecha(B); await T.fora(A, true); await T.faz(A, 'cinco'); const m = await A.f.evaluate(() => IDB.get('pending')); assert.equal(m.p, true);
        await T.vazia([A]); await A.f.evaluate(m => IDB.set('pending', m), m); await T.fora(A, true); await T.f5(A); const [id] = await T.faz(A, 'seis'); assert.equal((await T.est(A))[0], 1, 'a alteração ficou fora da fila');
        await T.vazia([A]); assert.equal(T.vezes(await T.ler(P1), id), 1); });
      await caso('sem erro na página', async () => assert.deepEqual([A, B, C].flatMap(x => x.erros), []));
    }).catch(e => { falhas.push(mod[0]); console.error('FALHA ' + mod[0] + ': ' + e.message.slice(0, 500)); });
  }
  if (falhas.length) { console.error('FALHA fila-recolhe-aberta: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok fila-recolhe-aberta');
})();
