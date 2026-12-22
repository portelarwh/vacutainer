// Plataforma 3.2.132 · simulação completa: 10 pessoas fictícias usam o Linha pela tela, enviam, e a plataforma importa e grava.
// Reprova se algo gravado diferir do gabarito, se alguém não conseguir enviar, se houver erro de JavaScript ou pedido à internet. Ver testes/simulacao/LEIAME.md.
const assert = require('assert/strict'), { simular } = require('../simulacao/robo.cjs');
simular().then(r => {
  assert.equal(r.pessoas.length, 10); assert.ok(r.usos.some(u => r.pessoas.find(p => p.id === u.pessoa).perfil === 'rotina'), 'há pessoa que lança rotina fora da máquina');
  assert.deepEqual(r.usos.filter(u => u.naoEnviou).map(u => u.pessoa), [], 'todos conseguem enviar');
  assert.deepEqual(r.erros, [], 'sem erro de JavaScript'); assert.deepEqual(r.externos, [], 'sem pedido externo'); assert.deepEqual(r.diferencas, [], 'o gravado bate com o gabarito');
  console.log('ok 10 pessoas simuladas: tudo o que foi lançado no celular chegou e bate com o gabarito');
}).catch(e => { console.error(e); process.exit(1); });
