// O runner em fatias (CI paralelo) cobre exatamente a lista completa, sem repetir nem perder passo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dividir, lerTempos } from '../../scripts/tempos-testes.mjs';
import { createRequire } from 'node:module';
const listar = (...a) => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--listar', ...a], { encoding: 'utf8' }).split('\n').filter(Boolean);
const M = +/--fatia \$\{\{ matrix\.fatia \}\}\/(\d+)/.exec(readFileSync('.github/workflows/testes.yml', 'utf8'))[1], POR_MODULO = ['fila-recolhe-aberta', 'fila-recolhe-sorteio'], semModulo = n => [...POR_MODULO, 'base-id', 'base-id-copia'].includes(n.split(' ')[0]) ? n.split(' ')[0] : n;   // "arquivo módulo": um passo por módulo

test('a união das fatias é a lista completa, sem repetição', () => {
  const todos = listar();
  assert.ok(todos.length > 250);
  assert.equal(new Set(todos).size, todos.length, 'nome repetido na lista');
  const partes = []; for (let n = 1; n <= M; n++) partes.push(...listar('--fatia', n + '/' + M));
  assert.equal(partes.length, todos.length);
  assert.deepEqual([...partes].sort(), [...todos].sort());
});

test('cada fatia mantém a ordem relativa da lista completa', () => {
  const todos = listar();
  for (let n = 1; n <= M; n++) {
    const idx = listar('--fatia', n + '/' + M).map(x => todos.indexOf(x));
    assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  }
});

test('fatia inválida é recusada', () => {
  assert.throws(() => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--fatia', (M + 1) + '/' + M, '--listar'], { stdio: 'pipe' }));
});

test('todo passo da lista tem o arquivo do teste no repositório', () => {
  // 23/12/2026: uma junção trouxe nomes de outra entrega para a lista, e só o CI acusou (MODULE_NOT_FOUND)
  const tem = n => ['testes/plataforma/' + n + '.cjs', 'testes/' + n + '.js', 'testes/' + n + '.cjs'].some(f => existsSync(f));
  assert.deepEqual(listar().filter(n => n !== 'unitarios (.test.mjs)' && !tem(semModulo(n))), []);
});

// arquivos .cjs de testes/plataforma que não são teste: apoio carregado por outros testes; gravar-gel-anterior só gera um arquivo de dados, à mão
const AUXILIARES = ['avisos-base', 'base-integral', 'cad-fila-aux', 'cad-passo2-ajuda', 'caixa-dados', 'chk-doc', 'chk-fila-base', 'chk-telas-base', 'chromium', 'conectar-pasta', 'duas-estacoes', 'prod-pend-util', 'engine-browser', 'fila-abas-aux',
  'celular-indicadores-aux', 'generate-fixtures', 'gravar-gel-anterior', 'linha-modulo', 'oee-hoje-aux', 'par-base', 'pasta-ficticia', 'prod-estacoes', 'prodcad-fixture', 'quadro-pronto', 'receptor-v6-pedidos',
  'turnos-na-tela', 'waste-fila-aux'];
test('todo teste .cjs está na lista: fora dela, o CI nunca o roda', () => {
  const lista = new Set(listar().map(semModulo)), arquivos = readdirSync('testes/plataforma').filter(f => f.endsWith('.cjs')).map(f => f.slice(0, -4));
  assert.deepEqual(arquivos.filter(n => !lista.has(n) && !AUXILIARES.includes(n)), [], 'ponha o teste na lista de scripts/testar-plataforma.mjs');
  assert.deepEqual(AUXILIARES.filter(n => lista.has(n) || !arquivos.includes(n)), [], 'auxiliar que virou teste ou saiu do repositório');
});
test('suíte dividida por módulo: um passo para cada módulo da própria suíte', () => {
  const L = listar(), mods = createRequire(import.meta.url)('./fila-abas-aux.cjs').MOD.map(m => m[0]);
  for (const f of POR_MODULO) assert.deepEqual(L.filter(n => semModulo(n) === f), mods.map(m => f + ' ' + m));
  assert.deepEqual(L.filter(n => semModulo(n) === 'base-id').flatMap(n => n.split(' ')[1].split(',')).sort(), ['cad', 'equip', 'gel', 'inic', 'linha', 'oee', 'ordens', 'paradas', 'perdas', 'portal'], 'base-id: as dez bases, uma vez cada');
  assert.deepEqual(L.filter(n => semModulo(n) === 'base-id-copia').flatMap(n => n.split(' ')[1].split(',')).sort(), ['1', '2', '3', '4', '5', '6', '7'], 'base-id-copia: os sete casos, uma vez cada');
});

test('as fatias do CI são equilibradas e o workflow usa todas', () => {
  // CI-TEMPO (26/12/2026): a divisão por posição deixava uma fatia em 57 min e outra em 35, com limite de 60
  const wf = readFileSync('.github/workflows/testes.yml', 'utf8'), lista = /fatia: \[([\d, ]+)\]/.exec(wf)[1].split(',').map(Number), m = lista.length;
  assert.deepEqual(lista, [...Array(m).keys()].map(i => i + 1));
  assert.ok(wf.includes('--fatia ${{ matrix.fatia }}/' + m + '\n'), 'o total do comando é o tamanho da matriz');
  const somas = dividir(listar(), m).map(f => f.s), min = +/plataforma:[\s\S]*?timeout-minutes: (\d+)/.exec(wf)[1];
  // o aviso para aumentar a matriz continua em 45 min de testes, por maior que seja o limite; o limite cobre máquina lenta (2,9 vezes, 31/12/2026)
  assert.ok(Math.max(...somas) - Math.min(...somas) <= Math.max(...Object.values(lerTempos())), 'diferença menor que um passo');
  assert.ok(Math.max(...somas) < 45 * 60, 'maior fatia com ' + Math.round(Math.max(...somas) / 60) + ' min de testes, passou de 45. Aumente a matriz ou meça de novo (scripts/tempos-testes.mjs)');
  assert.ok(min >= 45 * 60 * 2.5 / 60, 'limite do job menor que 2,5 vezes os 45 min: máquina lenta é cortada sem resultado (' + min + ' min)');
});

test('passo novo, sem tempo medido, entra pela mediana', () => {
  const f = dividir(['a', 'b', 'c', 'novo'], 2, { a: 100, b: 50, c: 10 });
  assert.deepEqual(f.flatMap(x => x.indices).sort(), [0, 1, 2, 3]);
  assert.equal(f[0].s + f[1].s, 210);
});
