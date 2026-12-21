// Gerador da simulação (testes/simulacao/gerador.cjs): repetível, cobre todos os jeitos e o gabarito fecha com a agenda.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const requer = createRequire(import.meta.url), {gerar, PERFIS} = requer('../simulacao/gerador.cjs'), {comparar} = requer('../simulacao/robo.cjs');
const cad = {
 turnos: [{c: 'T1', i: '06:00', f: '14:30'}, {c: 'T2', i: '14:30', f: '23:00'}, {c: 'T3', i: '23:00', f: '06:00'}],
 cats: [{c: 'C1'}, {c: 'C2'}], maqs: [{c: 'E1', n: 'M1'}, {c: 'E2', n: 'M2'}], modos: [{c: 'F1', n: 'Desgaste'}], motivos: [{c: 'P1', n: 'Falha', cat: 'X'}],
};
test('mesma semente repete; outra semente muda', () => {
 assert.deepEqual(gerar({cad}), gerar({cad}));
 assert.notDeepEqual(gerar({cad}).agenda, gerar({cad, semente: 2}).agenda);
});
test('em qualquer semente: 10 pessoas únicas e todos os jeitos', () => {
 for (let semente = 1; semente <= 200; semente++) {
  const s = gerar({cad, semente});
  assert.equal(new Set(s.pessoas.map(p => p.id)).size, 10);
  assert.deepEqual(new Set(s.pessoas.map(p => p.jeito)), new Set(Object.values(PERFIS).flat()));
  assert.equal(s.gabarito.totais.turnos, 2); assert.equal(s.gabarito.totais.os, 9); assert.equal(s.gabarito.naoChega.length, 2);
  assert.equal(s.gabarito.totais.horasVazias, 1, 'hora vazia fica vazia, não vira zero');
 }
});
test('envio em dobro conta uma vez; meia-noite muda o dia do fim', () => {
 const s = gerar({cad}), dobro = s.agenda.filter(a => a.vezes === 2);
 assert.equal(dobro.length, 3);
 for (const a of dobro) assert.equal([...s.gabarito.producao, ...s.gabarito.os].filter(x => x.de === a.id).length, 1);
 const noite = s.agenda.find(a => a.tipo === 'atendimento' && a.ini.endsWith('23:40'));
 assert.equal(noite.fim, '2026-12-08T00:25');
});
test('50 pessoas: nenhum turno disputado; entrada inválida é recusada', () => {
 const t = gerar({cad, pessoas: 50}).agenda.filter(a => a.tipo === 'turno').map(a => a.dia + a.turno);
 assert.equal(new Set(t).size, 15);
 assert.throws(() => gerar({cad, pessoas: 7}), /10, 20/); assert.throws(() => gerar({cad: {...cad, maqs: []}}), /sem maqs/);
});
test('a comparação acha perdido, duplicado, diferente e a mais', () => {
 const G = gerar({cad}).gabarito, certo = () => structuredClone({producao: G.producao, os: G.os, rotinas: G.rotinas, recusas: G.recusas, naoChega: G.naoChega.map(x => ({de: x.de}))});
 assert.deepEqual(comparar(G, certo()), []);
 const erros = muda => { const r = certo(); muda(r); return comparar(G, r).map(d => d.erro); };
 assert.deepEqual(erros(r => r.os.pop()), ['perdido']);
 assert.deepEqual(erros(r => r.os.push(r.os[0])), ['duplicado']);
 assert.deepEqual(erros(r => { r.producao[0].horas[0].tubos = 0; }), ['diferente']);
 assert.deepEqual(erros(r => r.os.push({de: 'outra'})), ['a mais']);
});
