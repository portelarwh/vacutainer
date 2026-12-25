// LEITURA-CRIA-ORIGEM (25/12/2026): "Não" em "Criar a base nesta pasta?" volta à pasta anterior e também à origem dela. Antes, com alteração já feita para a pasta
// recusada, a origem ficava a dela: a página, ligada à pasta anterior, tratava essa alteração como da pasta atual, sem aviso. Paradas, Equipamentos, Iniciativas e Linha 360°. Dados fictícios. Uso: node leitura-cria-origem.cjs [módulo]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [];
(async () => {
  for (const mod of abas.MOD.filter(m => ['paradas', 'equip', 'inic', 'linha'].includes(m[0]))) { if (process.argv[2] && process.argv[2] !== mod[0]) continue;
    await abas(mod, 1, async (T, [A]) => {
      const caso = async (nome, fn) => { try { await fn(); console.log('ok ' + mod[0] + ': ' + nome); } catch (e) { falhas.push(nome); console.error('FALHA ' + mod[0] + ': ' + nome + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 400)); } };
      const usar = nome => A.f.evaluate(async n => { window.__perg = 0; window.confirm = () => { __perg++; return false; }; const h = await (await navigator.storage.getDirectory()).getDirectoryHandle(n, { create: true }), antes = Store.origem; await Store.usar(h); return { perg: __perg, antes, origem: Store.origem, pasta: Store.dirName, erro: Store.lastErr || Store.readErr || '' }; }, nome);
      const nova = nome => A.p.evaluate(async n => { try { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle('00. Bases'); return (await Array.fromAsync(d.keys())).filter(k => k.endsWith('-base.json')); } catch (e) { return []; } }, nome);
      await caso('"Não" volta à pasta e à origem dela; a alteração seguinte é gravada nela', async () => {
        const r = await usar('Pasta Sem Base'); assert.equal(r.perg, 1); assert.deepEqual([r.pasta, r.origem, r.erro], [T.P1, r.antes, '']);
        const [id, origem] = await T.faz(A, 'um'); assert.equal(origem, r.antes); await T.vazia([A]); assert.equal(T.vezes(await T.ler(T.P1), id), 1); assert.deepEqual(await nova('Pasta Sem Base'), []); });
      await caso('alteração retida da pasta recusada continua retida, com aviso, e não grava na anterior', async () => {
        const id = await A.f.evaluate(async () => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pasta Sem Base'), o = await vacOrigemPasta(h), id = 'retida-1'; Store.outrasFilas = [{ ...{ k: 'teste-retida', id, qid: id, em: '2026-11-15T12:00:00.000Z', por: 'Pessoa Fictícia A' }, _pasta: o }]; await Store.cache(); return id; });
        await usar('Pasta Sem Base'); assert.deepEqual(await T.est(A), [0, 1]); await T.grava(A); assert.equal(T.vezes(await T.ler(T.P1), id), 0); await T.ate(async () => /"Pasta Sem Base"/.test(await T.faixa(A)), 'sem aviso'); });
      await caso('sem erro na página', async () => assert.deepEqual(A.erros, []));
    }); }
  if (falhas.length) { console.error('FALHA leitura-cria-origem: ' + falhas.length + ' caso(s)'); process.exit(1); } console.log('ok leitura-cria-origem');
})();
