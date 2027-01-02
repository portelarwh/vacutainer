// O runner em fatias (CI paralelo) cobre exatamente a lista completa, sem repetir nem perder passo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dividir, lerTempos } from '../../scripts/tempos-testes.mjs';
import { SOZINHOS, MUDADOS_S, mudados, passos, regras } from '../../scripts/testar-plataforma.mjs';
import { createRequire } from 'node:module';
const listar = (...a) => execFileSync(process.execPath, ['scripts/testar-plataforma.mjs', '--listar', ...a], { encoding: 'utf8' }).split('\n').filter(Boolean);
const WF = readFileSync('.github/workflows/testes.yml', 'utf8'), CI = /test:plataforma -- (--regras --paralelo (\d+)) --fatia \$\{\{ matrix\.fatia \}\}\/(\d+)/.exec(WF), M = +CI[3], K = +CI[2], OPC = CI[1].split(' ');   // as opções saem do próprio workflow
const POR_MODULO = ['fila-recolhe-aberta', 'fila-recolhe-sorteio'], semModulo = n => [...POR_MODULO, 'base-id', 'base-id-copia', 'troca-base', 'troca-pessoa-3', 'autor-na-espera', 'prefs-dono', 'prefs-paginas', 'convite-entrada'].includes(n.split(' ')[0]) ? n.split(' ')[0] : n;   // "arquivo módulo": um passo por módulo

test('a união das fatias é a lista completa, sem repetição', () => {
  const todos = listar(...OPC);
  assert.ok(todos.length > 250);
  assert.equal(new Set(todos).size, todos.length, 'nome repetido na lista');
  const partes = []; for (let n = 1; n <= M; n++) partes.push(...listar(...OPC, '--fatia', n + '/' + M));
  assert.equal(partes.length, todos.length);
  assert.deepEqual([...partes].sort(), [...todos].sort());
});

test('cada fatia mantém a ordem relativa da lista completa', () => {
  const todos = listar(...OPC);
  for (let n = 1; n <= M; n++) {
    const idx = listar(...OPC, '--fatia', n + '/' + M).map(x => todos.indexOf(x));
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
const AUXILIARES = ['avisos-base', 'base-integral', 'cad-fila-aux', 'cad-passo2-ajuda', 'chk-doc', 'chk-fila-base', 'chk-telas-base', 'chromium', 'conectar-pasta', 'duas-estacoes', 'prod-pend-util', 'engine-browser', 'fila-abas-aux',
  'celular-indicadores-aux', 'generate-fixtures', 'gravar-gel-anterior', 'linha-modulo', 'login-util', 'oee-hoje-aux', 'par-base', 'pasta-ficticia', 'prod-estacoes', 'prodcad-fixture', 'producao-pronta', 'quadro-pronto', 'receptor-v6-pedidos',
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
  const partes = f => L.filter(n => semModulo(n) === f).flatMap(n => n.split(' ')[1].split(','));
  assert.deepEqual(partes('troca-pessoa-3'), /\|\| '([\w,]+)'/.exec(readFileSync('testes/plataforma/troca-pessoa-3.cjs', 'utf8'))[1].split(','), 'troca-pessoa-3: todos os casos da suíte, uma vez cada');
  assert.deepEqual(partes('prefs-dono'), [...readFileSync('testes/plataforma/prefs-dono.cjs', 'utf8').matchAll(/^  await caso\('([\w-]+)'/gm)].map(m => m[1]), 'prefs-dono: todos os casos da suíte, uma vez cada');
  assert.deepEqual(partes('prefs-paginas'), [...readFileSync('testes/plataforma/prefs-paginas.cjs', 'utf8').matchAll(/^  await caso\('([\w-]+)'/gm)].map(m => m[1]), 'prefs-paginas: todos os casos da suíte, uma vez cada');
  assert.deepEqual(partes('convite-entrada'), /\|\| '([\w,]+)'/.exec(readFileSync('testes/plataforma/convite-entrada.cjs', 'utf8'))[1].split(','), 'convite-entrada: todos os casos da suíte, uma vez cada');
  assert.deepEqual(partes('troca-base').sort(), ['producao', ...[...readFileSync('testes/plataforma/troca-base.cjs', 'utf8').matchAll(/\['(\w+)', 'Módulo /g)].map(m => m[1])].sort(), 'troca-base: todos os módulos da suíte, uma vez cada');
  assert.deepEqual(partes('autor-na-espera').sort(), [...readFileSync('testes/plataforma/autor-na-espera.cjs', 'utf8').matchAll(/^  '?([\w-]+)'?: \{ (?:rota: '\w+', )?titulo: /gm)].map(m => m[1]).sort(), 'autor-na-espera: todas as ações da suíte, uma vez cada');
});

test('as fatias do CI são equilibradas e o workflow usa todas', () => {
  // CI-TEMPO (26/12/2026): a divisão por posição deixava uma fatia em 57 min e outra em 35, com limite de 60
  const lista = /fatia: \[([\d, ]+)\]/.exec(WF)[1].split(',').map(Number), m = lista.length;
  assert.deepEqual(lista, [...Array(m).keys()].map(i => i + 1));
  assert.equal(M, m, 'o total do comando é o tamanho da matriz');
  const somas = dividir(listar(...OPC), m, lerTempos(), { paralelo: K, sozinhos: SOZINHOS }).map(f => f.s), min = +/\n {2}testes:[\s\S]*?timeout-minutes: (\d+)/.exec(WF)[1];
  assert.ok(Math.max(...somas) - Math.min(...somas) <= Math.max(...Object.values(lerTempos())), 'diferença menor que um passo');
  // previsão sem contar a disputa entre passos simultâneos; a meta é a rodada inteira perto de 20 min
  assert.ok(Math.max(...somas) < 20 * 60, 'maior fatia com ' + Math.round(Math.max(...somas) / 60) + ' min previstos, passou de 20. Aumente a matriz ou meça de novo (scripts/tempos-testes.mjs)');
  assert.ok(min >= 20 * 2.9 * 1.4, 'limite do job curto para a máquina 2,9 vezes mais lenta já vista (' + min + ' min)');
});

test('as suítes dos motores (npm test) entram no CI, uma por passo', () => {
  const suite = execFileSync(process.execPath, ['testes/tudo.js', '--listar'], { encoding: 'utf8' }).split('\n').filter(Boolean);
  assert.ok(suite.length > 60);
  assert.deepEqual(listar(...OPC).filter(n => n.startsWith('regras ')), suite.map(t => 'regras ' + t));
});

test('quem mede tempo de resposta roda sozinho: os nomes existem na lista', () => {
  const todos = listar(...OPC); assert.deepEqual([...SOZINHOS].filter(n => !todos.includes(n)), []);
  const f = dividir(['a', 'b', 'so'], 1, { a: 30, b: 60, so: 10 }, { paralelo: 3, sozinhos: new Set(['so']) }); assert.equal(f[0].s, 40);
});

test('teste alterado roda primeiro: todos os passos do arquivo, do mais rápido ao mais demorado, até o teto', () => {
  const todos = [...passos(), ...regras()], nomes = (...a) => mudados(todos, a).passos.map(p => p.nome).sort();
  assert.deepEqual(nomes('testes/plataforma/abas.cjs', 'docs/x.md', 'testes/plataforma/pasta-ficticia.cjs'), ['abas']);
  assert.deepEqual(nomes('testes/tlogin.js'), ['regras tlogin', 'tlogin']);
  assert.deepEqual(nomes('testes/celular/meu-turno.cjs'), ['celular/meu-turno']);
  assert.deepEqual(nomes('testes/plataforma/troca-base.cjs'), ['equip', 'inic', 'linha', 'paradas', 'producao'].map(m => 'troca-base ' + m));
  const L = ['lento', 'medio', 'novo'].map(nome => ({ nome })), r = mudados(L, L.map(p => 'testes/plataforma/' + p.nome + '.cjs'), { lento: MUDADOS_S, medio: 30, x: 5, y: 5 });
  assert.deepEqual(r.passos.map(p => p.nome), ['medio', 'novo']); assert.deepEqual(r.fora, ['lento']);
});

test('passo novo, sem tempo medido, entra pela mediana', () => {
  const f = dividir(['a', 'b', 'c', 'novo'], 2, { a: 100, b: 50, c: 10 });
  assert.deepEqual(f.flatMap(x => x.indices).sort(), [0, 1, 2, 3]);
  assert.equal(f[0].s + f[1].s, 210);
});
