// Entrega 5a da árvore · Task 6 (23/12/2026): o número provisório da plataforma muda num comando só (scripts/renumerar-versao.mjs).
// Prova, numa cópia da pasta: a VERSION atual → 3.2.999 → de volta dá a mesma árvore, arquivo por arquivo; e a troca recusa número errado
// antes de mexer em qualquer coisa.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renumerar,verificar} from '../../scripts/renumerar-versao.mjs';

test('ida e volta da VERSION atual por 3.2.999 dá a mesma árvore', () => {
  const r = verificar(undefined, {diz: () => {}});
  assert.ok(r.mudados >= 3, 'a ida muda pelo menos Plataforma.html, package.json e package-lock.json: ' + r.mudados);
});

test('recusa <de> que não é a VERSION atual e números mal escritos, sem gravar', () => {
  assert.throws(() => renumerar('0.0.1', '0.0.2', {gerar: false, diz: () => {}}), /a VERSION atual é/);
  assert.throws(() => renumerar('3.2', '3.3', {gerar: false, diz: () => {}}), /Uso:/);
});
