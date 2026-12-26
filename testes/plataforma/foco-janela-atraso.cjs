// SENHA-FOCO (25/12/2026): a janela do Gel (20 ms) e a de "Seu nome" em Paradas (50 ms) põem o foco no 1º campo com atraso; se a pessoa já foi para outro campo ou
// botão da janela, o foco fica onde ela está e o digitado não muda de lugar. Sem ninguém em campo nenhum, o 1º campo recebe o foco. Dados fictícios.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs');
(async () => {
  await abrir('gel', 'Módulo Gestão de Gel', async (f, p, erros) => {
    const r = await f.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), at = () => document.activeElement.id, J = () => modal('Teste', '<input id="t1"><input id="t2">', '<button class="btn primary" id="t3">Ok</button>');
      const o = {}; J(); await w(120); o.sozinho = at(); closeModal(); J(); document.querySelector('#t2').focus(); await w(120); o.campo = at(); closeModal(); J(); document.querySelector('#t3').focus(); await w(120); o.botao = at(); closeModal(); return o; });
    assert.deepEqual(r, { sozinho: 't1', campo: 't2', botao: 't3' }); assert.deepEqual(erros, []); console.log('ok Gel: o foco com atraso não tira a pessoa do campo em que ela está');
  });
  await abrir('paradas', 'Módulo Paradas', async (f, p, erros) => {
    const r = await f.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), o = {}, J = () => [...document.querySelectorAll('.mod-bg')].pop(); setUser(); await w(200); o.sozinho = document.activeElement.id; J().remove();
      setUser(); const b = J().querySelector('button'); b.focus(); await w(200); o.botao = document.activeElement === b; J().remove(); return o; });
    assert.deepEqual(r, { sozinho: 'uNome', botao: true }); assert.deepEqual(erros, []); console.log('ok Paradas, Seu nome: idem');
  });
})().catch(e => { console.error(e.message); process.exit(1); });
