// LEITURA-CRIA-RECUSADA (26/12/2026): a pessoa escolhe uma pasta sem a base e, no mesmo instante, a casca tenta religar a pasta anterior, que é recusada (há alteração pendente de outra pasta).
// A recusa contava como escolha mais nova: a pergunta "Criar a base nesta pasta?" não aparecia e a base era criada sozinha. Paradas, Equipamentos, Iniciativas e Linha 360°. Dados fictícios. Uso: node leitura-cria-recusada.cjs [módulo]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [];
(async () => {
  for (const mod of abas.MOD.filter(m => ['paradas', 'equip', 'inic', 'linha'].includes(m[0]))) { if (process.argv[2] && process.argv[2] !== mod[0]) continue;
    await abas(mod, 1, async (T, [A]) => {
      try {
        const r = await A.f.evaluate(async () => {
          for (let i = 0; i < 1500 && (Store.saving || Store.queue.length); i++) await new Promise(r => setTimeout(r, 20));
          const raiz = await navigator.storage.getDirectory(), h = await raiz.getDirectoryHandle('Sem Base', { create: true }), anterior = await raiz.getDirectoryHandle('Somente-Ficticio');
          let perguntas = 0; window.confirm = t => { if (/Criar a base/.test(t)) perguntas++; return /Vincular/.test(t); };
          Object.assign(Store, { dir: null, dirName: '', perm: false, _criarNao: null, _criarOk: null, lastErr: '', readErr: '', baseFound: false, queue: [], outrasFilas: [], origem: '' }); if (Store.fila) Store.fila.origem = ''; await Store.cache();
          Store.commit({ k: 'x-teste', id: 'q', it: { id: 'q' } }, { silencio: true }); clearTimeout(Store.t);
          /* a outra conexão chega enquanto a pasta escolhida está sendo lida */
          const nome = Store.findBase ? 'findBase' : 'ler', L = Store[nome]; let recusa = null, uma = false;
          Store[nome] = async function () { if (!uma) { uma = true; await Store.usar(anterior).catch(e => { recusa = e.message; }); } return L.call(this); };
          try { await Store.usar(h); } finally { Store[nome] = L; }
          clearTimeout(Store.t); await Store.save();
          let criou = false; const ver = async d => { try { await d.getFileHandle(PAGE.baseFile); criou = true; } catch (e) { } }; await ver(h); try { await ver(await h.getDirectoryHandle('00. Bases')); } catch (e) { }
          return { perguntas, recusa, criou, fila: Store.queue.length, motivo: Store.lastErr }; });
        assert.ok(r.recusa, 'o ensaio precisa da recusa da pasta anterior'); assert.equal(r.perguntas, 1, 'perguntou uma vez se cria a base'); assert.equal(r.criou, false, 'com Cancelar, nada é criado na pasta');
        assert.equal(r.fila, 1, 'a alteração continua na fila'); assert.match(r.motivo, /não está nesta pasta; nada foi gravado/); assert.deepEqual(A.erros, []);
        /* r2 (juiz): com o módulo escondido, a pergunta fica agendada para quando ele abrir; a recusa da pasta anterior também não pode cancelá-la */
        const e = await A.f.evaluate(async () => {
          const raiz = await navigator.storage.getDirectory(), h = await raiz.getDirectoryHandle('Sem Base Escondida', { create: true }), anterior = await raiz.getDirectoryHandle('Somente-Ficticio'), naTela = window.vacNaTela;
          let perguntas = 0, aberto = false, recusa = null; window.vacNaTela = () => aberto; window.confirm = t => { if (/Criar a base/.test(t)) perguntas++; return /Vincular/.test(t); };
          Object.assign(Store, { dir: null, dirName: '', perm: false, _criarNao: null, _criarOk: null, lastErr: '', readErr: '', baseFound: false, queue: [], outrasFilas: [], origem: '' }); if (Store.fila) Store.fila.origem = ''; await Store.cache();
          Store.commit({ k: 'x-teste', id: 'q2', it: { id: 'q2' } }, { silencio: true }); clearTimeout(Store.t);
          try { await Store.usar(h); const antes = perguntas; await Store.usar(anterior).catch(x => { recusa = x.message; }); aberto = true;
            for (let i = 0; i < 300 && !perguntas; i++) await new Promise(r => setTimeout(r, 20));
            clearTimeout(Store.t); await Store.save(); let criou = false; const ver = async d => { try { await d.getFileHandle(PAGE.baseFile); criou = true; } catch (x) { } }; await ver(h); try { await ver(await h.getDirectoryHandle('00. Bases')); } catch (x) { }
            return { antes, perguntas, recusa: !!recusa, criou, fila: Store.queue.length }; } finally { window.vacNaTela = naTela; } });
        assert.deepEqual(e, { antes: 0, perguntas: 1, recusa: true, criou: false, fila: 1 }, 'módulo escondido: a pergunta aparece ao abrir e, com Cancelar, nada é criado');
        console.log('ok ' + mod[0] + ': a recusa da pasta anterior não tira a pergunta');
      } catch (e) { falhas.push(mod[0]); console.error('FALHA ' + mod[0] + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 300)); }
    }); }
  if (falhas.length) process.exit(1); console.log('ok leitura-cria-recusada');
})();
