// Testes das regras de negócio do app. Carrega o bloco <script id="regras"> do index.html.
// Rodar: node --test .claude/skills/criar-apps/exemplos/apontamento-paradas/regras.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const html = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'index.html'), 'utf8');
const bloco = html.match(/<script id="regras">([\s\S]*?)<\/script>/)[1];
const ctx = vm.createContext({});
vm.runInContext(bloco, ctx);
const R = ctx; // funções declaradas no bloco

const TURNOS = [{ id: 'T1', ini: '06:00', fim: '14:00' }, { id: 'T2', ini: '14:00', fim: '22:00' }, { id: 'T3', ini: '22:00', fim: '06:00' }];
const d = (h, m, dia = 18) => new Date(2026, 11, dia, h, m);
const ev = (tipo, pid, hh, mm, extra = {}) => ({ id: `${tipo}-${pid}-${hh}${mm}`, tipo, parada_id: pid, em: d(hh, mm).toISOString(), linha: 'Linha 3', turno: 'T2', diaTurno: '2026-12-18', por: '1234', ...extra });

test('turno: limites e madrugada pertence ao turno que começou antes', () => {
  const t = (h, m, dia) => R.turnoDe(d(h, m, dia), TURNOS);
  assert.deepEqual({ ...t(5, 59) }, { turno: 'T3', diaTurno: '2026-12-17' });
  assert.deepEqual({ ...t(0, 0) }, { turno: 'T3', diaTurno: '2026-12-17' });
  assert.deepEqual({ ...t(6, 0) }, { turno: 'T1', diaTurno: '2026-12-18' });
  assert.deepEqual({ ...t(13, 59) }, { turno: 'T1', diaTurno: '2026-12-18' });
  assert.deepEqual({ ...t(14, 0) }, { turno: 'T2', diaTurno: '2026-12-18' });
  assert.deepEqual({ ...t(21, 59) }, { turno: 'T2', diaTurno: '2026-12-18' });
  assert.deepEqual({ ...t(22, 0) }, { turno: 'T3', diaTurno: '2026-12-18' });
  assert.deepEqual({ ...t(23, 59) }, { turno: 'T3', diaTurno: '2026-12-18' });
});

test('turno: virada de mês e de ano na madrugada', () => {
  assert.deepEqual({ ...R.turnoDe(new Date(2027, 0, 1, 2, 0), TURNOS) }, { turno: 'T3', diaTurno: '2026-12-31' });
  assert.deepEqual({ ...R.turnoDe(new Date(2026, 11, 1, 1, 0), TURNOS) }, { turno: 'T3', diaTurno: '2026-11-30' });
});

test('turno: configuração sem cobertura devolve turno nulo (não inventa turno)', () => {
  assert.equal(R.turnoDe(d(3, 0), [{ id: 'T1', ini: '06:00', fim: '14:00' }]).turno, null);
});

test('paradas: início e fim', () => {
  const p = R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'Falta de material' }), ev('fim', 'a', 14, 30)]);
  assert.equal(p.length, 1);
  assert.equal(p[0].motivo, 'Falta de material');
  assert.equal(R.minutos(p[0], d(20, 0)), 30);
});

test('paradas: aberta conta até agora', () => {
  const p = R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'X' })]);
  assert.equal(p[0].fim, null);
  assert.equal(R.minutos(p[0], d(14, 12)), 12);
});

test('paradas: corrigir muda o motivo sem apagar o original; anular some dos números', () => {
  const base = [ev('inicio', 'a', 14, 0, { motivo: 'Falta de material' }), ev('fim', 'a', 14, 10)];
  const c = R.montarParadas([...base, ev('corrige', 'a', 15, 0, { motivo: 'Troca de produto', obs: '' })]);
  assert.equal(c[0].motivo, 'Troca de produto');
  assert.equal(c[0].corrigida, true);
  const a = R.montarParadas([...base, ev('anula', 'a', 15, 0)]);
  assert.equal(a[0].anulada, true);
  assert.equal(R.resumo(a, { linha: 'Linha 3', diaTurno: '2026-12-18', turno: 'T2' }, d(16, 0)).temRegistro, false);
});

test('paradas: reabre desfaz o fim; fim duplicado, fim antes do início e evento órfão são ignorados', () => {
  const r = R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'X' }), ev('fim', 'a', 14, 10), ev('reabre', 'a', 14, 11)]);
  assert.equal(r[0].fim, null);
  const dup = R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'X' }), ev('fim', 'a', 14, 10), ev('fim', 'a', 14, 20)]);
  assert.equal(R.minutos(dup[0], d(16, 0)), 10);
  const antes = R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'X' }), ev('fim', 'a', 13, 0)]);
  assert.equal(antes[0].fim, null);
  assert.equal(R.montarParadas([ev('fim', 'zzz', 14, 0)]).length, 0);
});

test('paradas: não depende da ordem de chegada dos eventos (fila offline)', () => {
  const evs = [ev('fim', 'a', 14, 30), ev('inicio', 'a', 14, 0, { motivo: 'X' })];
  assert.equal(R.minutos(R.montarParadas(evs)[0], d(20, 0)), 30);
});

test('resumo: SEM registro é null, nunca zero; com registro de 0 min é 0', () => {
  const f = { linha: 'Linha 3', diaTurno: '2026-12-18', turno: 'T2' };
  const vazio = R.resumo([], f, d(16, 0));
  assert.equal(vazio.totalMin, null);
  assert.equal(vazio.temRegistro, false);
  const zero = R.resumo(R.montarParadas([ev('inicio', 'a', 14, 0, { motivo: 'X' }), ev('fim', 'a', 14, 0)]), f, d(16, 0));
  assert.equal(zero.totalMin, 0);
  assert.equal(zero.temRegistro, true);
});

test('resumo: filtra por linha, dia e turno; soma por motivo e acha a maior perda', () => {
  const evs = [
    ev('inicio', 'a', 14, 0, { motivo: 'Falta de material' }), ev('fim', 'a', 14, 10),
    ev('inicio', 'b', 15, 0, { motivo: 'Troca de produto' }), ev('fim', 'b', 15, 40),
    ev('inicio', 'c', 16, 0, { motivo: 'Falta de material', linha: 'Linha 1' }), ev('fim', 'c', 17, 0, { linha: 'Linha 1' }),
    ev('inicio', 'd', 16, 0, { motivo: 'X', turno: 'T1' }), ev('fim', 'd', 17, 0),
  ];
  const r = R.resumo(R.montarParadas(evs), { linha: 'Linha 3', diaTurno: '2026-12-18', turno: 'T2' }, d(20, 0));
  assert.equal(r.n, 2);
  assert.equal(r.totalMin, 50);
  assert.equal(r.maior.motivo, 'Troca de produto');
  assert.equal(r.maior.min, 40);
});

test('semáforo: menos é melhor; sem dado é neutro', () => {
  assert.equal(R.semaforoParada(null, 45).r, 'sem');
  assert.equal(R.semaforoParada(0, 45).r, 'ok');
  assert.equal(R.semaforoParada(45, 45).r, 'ok');
  assert.equal(R.semaforoParada(54, 45).r, 'atencao');
  assert.equal(R.semaforoParada(54.1, 45).r, 'critico');
});

test('motivos: mais usados primeiro, "Outros" sempre por último, anuladas não contam', () => {
  const base = ['A', 'B', 'C', 'Outros'];
  const evs = [
    ev('inicio', '1', 14, 0, { motivo: 'C' }), ev('inicio', '2', 14, 1, { motivo: 'C' }),
    ev('inicio', '3', 14, 2, { motivo: 'B' }), ev('inicio', '4', 14, 3, { motivo: 'B' }), ev('anula', '4', 14, 4),
    ev('inicio', '5', 14, 5, { motivo: 'Outros' }), ev('inicio', '6', 14, 6, { motivo: 'Outros' }), ev('inicio', '7', 14, 7, { motivo: 'Outros' }),
  ];
  assert.deepEqual([...R.ordenarMotivos(base, R.montarParadas(evs))], ['C', 'B', 'A', 'Outros']);
});

test('duração: formato legível e ausência não vira "0 min"', () => {
  assert.equal(R.fmtDur(null), '—');
  assert.equal(R.fmtDur(0.4), '<1 min');
  assert.equal(R.fmtDur(12.9), '12 min');
  assert.equal(R.fmtDur(65), '1 h 05 min');
});
