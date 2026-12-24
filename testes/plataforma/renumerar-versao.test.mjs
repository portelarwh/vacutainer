// Entrega 5a da árvore · Task 6 (23/12/2026): o número provisório da plataforma muda num comando só (scripts/renumerar-versao.mjs).
// Prova, numa cópia da pasta: a VERSION atual → 3.2.999 → de volta dá a mesma árvore, arquivo por arquivo; a troca recusa número errado
// antes de mexer em qualquer coisa. Rodada de correção: recusa NOVIDADES com o mesmo número duas vezes (main juntada antes da troca) e só
// reescreve o .md que cita o número junto com a marca da entrega (EQ-ARV-05a ou os arquivos da homologação do número).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import helpers from '../../scripts/html.cjs';
import {renumerar,verificar} from '../../scripts/renumerar-versao.mjs';

const RAIZ = helpers.ROOT, VER = helpers.current().text('modulo/App').match(/const VERSION = "([^"]+)"/)[1];
/* cópia mínima: o HTML, os scripts e o package (o bastante para bloco.mjs e a troca sem gerar) */
function copia() {
  const d = mkdtempSync(path.join(os.tmpdir(), 'renumerar-teste-'));
  for (const f of ['Plataforma.html', 'package.json', 'package-lock.json']) cpSync(path.join(RAIZ, f), path.join(d, f));
  cpSync(path.join(RAIZ, 'scripts'), path.join(d, 'scripts'), {recursive: true});
  return d;
}
const bloco = (d, id, t) => { if (t == null) return execFileSync(process.execPath, ['scripts/bloco.mjs', id], {cwd: d, encoding: 'utf8', maxBuffer: 1 << 28});
  const f = path.join(d, 'b.txt'); writeFileSync(f, t); execFileSync(process.execPath, ['scripts/bloco.mjs', id, f], {cwd: d, stdio: 'pipe'}); rmSync(f); };

test('ida e volta da VERSION atual por 3.2.999 dá a mesma árvore', () => {
  const r = verificar(undefined, {diz: () => {}});
  assert.ok(r.mudados >= 3, 'a ida muda pelo menos Plataforma.html, package.json e package-lock.json: ' + r.mudados);
});

test('recusa <de> que não é a VERSION atual e números mal escritos, sem gravar', () => {
  assert.throws(() => renumerar('0.0.1', '0.0.2', {gerar: false, diz: () => {}}), /a VERSION atual é/);
  assert.throws(() => renumerar('3.2', '3.3', {gerar: false, diz: () => {}}), /Uso:/);
});

test('NOVIDADES com o mesmo número duas vezes (main juntada antes da troca): recusa, sem gravar', () => {
  const d = copia();
  try {
    const p = bloco(d, 'motor/portal'), i = p.indexOf('\n {v:\'', p.indexOf('const NOVIDADES=[') + 20);
    bloco(d, 'motor/portal', p.slice(0, i) + "\n {v:'" + VER + "',d:'2026-12-23',itens:[\n  ['novo','Entrega fictícia de outra branch com o mesmo número.'],\n ]}," + p.slice(i));
    const antes = readFileSync(path.join(d, 'Plataforma.html'), 'utf8');
    assert.throws(() => renumerar(VER, '3.2.998', {raiz: d, gerar: false, diz: () => {}}), /mais de uma vez/);
    assert.equal(readFileSync(path.join(d, 'Plataforma.html'), 'utf8'), antes, 'nada gravado');
  } finally { rmSync(d, {recursive: true, force: true}); }
});

test('.md: só o que cita o número junto com a marca da entrega muda', () => {
  const d = copia();
  try {
    writeFileSync(path.join(d, 'NOSSA.md'), '## EQ-ARV-05a · plataforma ' + VER + '\n');
    writeFileSync(path.join(d, 'HOMOLOG.md'), '[checklist](homologacao/Homologacao-' + VER + '.html), plataforma ' + VER + '\n');
    writeFileSync(path.join(d, 'OUTRA.md'), '| ' + VER + ' | Entrega fictícia de outra branch, Cadastro |\n');
    const mudou = renumerar(VER, '3.2.998', {raiz: d, gerar: false, diz: () => {}});
    assert.equal(readFileSync(path.join(d, 'NOSSA.md'), 'utf8'), '## EQ-ARV-05a · plataforma 3.2.998\n');
    assert.equal(readFileSync(path.join(d, 'HOMOLOG.md'), 'utf8'), '[checklist](homologacao/Homologacao-3.2.998.html), plataforma 3.2.998\n');
    assert.equal(readFileSync(path.join(d, 'OUTRA.md'), 'utf8'), '| ' + VER + ' | Entrega fictícia de outra branch, Cadastro |\n', 'sem a marca, não muda');
    assert.ok(!mudou.includes('OUTRA.md'));
  } finally { rmSync(d, {recursive: true, force: true}); }
});
