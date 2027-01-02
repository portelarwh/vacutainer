// LEITURA-CRIA-MOTIVO (25/12/2026): a gravação ainda lia a pasta quando a pessoa respondeu Cancelar em "Criar a base nesta pasta?". O motivo guardado dizia
// "Cannot read properties of null"; tem de dizer que a base não está na pasta. Paradas, Equipamentos, Iniciativas e Linha 360°. 
// Estação B: outra gravação da página (o resumo do dia, ao abrir) já estava em curso quando a pessoa cancelou; o save() dela só entra na vez, e o motivo tem de estar na tela do mesmo jeito. Dados fictícios. Uso: node leitura-cria-motivo.cjs [módulo]
const assert = require('assert/strict'), abas = require('./fila-abas-aux.cjs'), falhas = [];
(async () => {
  for (const mod of abas.MOD.filter(m => ['paradas', 'equip', 'inic', 'linha'].includes(m[0]))) { if (process.argv[2] && process.argv[2] !== mod[0]) continue;
    await abas(mod, 2, async (T, X) => { for (const [A, junto] of [[X[0], false], [X[1], true]])
      try {
        const r = await A.f.evaluate(async junto => {
          /* a abertura termina antes: base lida, nenhuma leitura em curso (_lendoN: os exports das outras páginas vêm depois da base) e o resumo do dia gravado. Só olhar saving e a fila passava
             no meio da leitura; o resumo começava depois, e o save() abaixo só entrava na vez e voltava sem motivo (CI de 02/01/2027) */
          const parado = () => Store.baseFound && !Store._lendoN && !Store.saving && !Store.queue.length; for (let i = 0; i < 1500 && !parado(); i++) await new Promise(r => setTimeout(r, 20)); if (!parado()) throw Error('a abertura não terminou');
          window.confirm = t => /Vincular/.test(t); const h = await (await navigator.storage.getDirectory()).getDirectoryHandle('Sem Base', { create: true });
          /* página sem pasta, com uma alteração por gravar */
          Object.assign(Store, { dir: null, dirName: '', perm: false, _criarNao: null, _criarOk: null, lastErr: '', readErr: '', baseFound: false, queue: [], outrasFilas: [], origem: '' }); if (Store.fila) Store.fila.origem = ''; await Store.cache();
          Store.commit({ k: 'x-teste', id: 'q', it: { id: 'q' } }, { silencio: true }); clearTimeout(Store.t);
          /* rede lenta: a leitura da gravação só chega à pasta depois do Cancelar */
          const nome = Store.findBase ? 'findBase' : 'ler', L = Store[nome]; let vez = 0, s = null, motivo = '';
          Store[nome] = async function () { if (!vez++) { if (junto) { Store.save(); if (!Store.saving) throw Error('a outra gravação não começou'); } s = Store.save().then(() => { motivo = Store.lastErr; }); return L.call(this); } for (let i = 0; i < 500 && this.dir; i++) await new Promise(r => setTimeout(r, 10)); return L.call(this); };
          try { await Store.usar(h); await s; } finally { Store[nome] = L; }
          if (junto) { for (let i = 0; i < 500 && (Store.saving || Store.again); i++) await new Promise(r => setTimeout(r, 10)); motivo = Store.lastErr; } return { vez, motivo, tela: document.body.innerText.replace(/\s+/g, ' '), fila: Store.queue.length }; }, junto);
        assert.ok(r.vez > 1, 'a gravação não leu durante a pergunta'); assert.match(r.motivo, /^A base de .+ não está nesta pasta; nada foi gravado/); assert.match(r.tela, /A base de [^.]+ não está nesta pasta; nada foi gravado/); assert.doesNotMatch(r.tela, /Cannot read/); assert.equal(r.fila, 1, 'a alteração continua na fila'); assert.deepEqual(A.erros, []);
        console.log('ok ' + mod[0] + ': motivo sem erro técnico depois do Cancelar' + (junto ? ', com outra gravação em curso' : ''));
      } catch (e) { falhas.push(mod[0]); console.error('FALHA ' + mod[0] + (junto ? ' (outra gravação em curso)' : '') + ': ' + e.message.replace(/\s+/g, ' ').slice(0, 400)); }
    }, ['A', 'B']); }
  if (falhas.length) process.exit(1); console.log('ok leitura-cria-motivo');
})();
