// PARADA-UNICA (entrega 19, 02/01/2027): a escolha da fonte por dia contra uma referência escrita à parte, com paradas sorteadas.
// A referência não olha o código: parte das paradas que aconteceram de verdade e de onde cada uma foi anotada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { default: H } = await import('../../scripts/html.cjs');
const fonte = H.current().assemble('comum/bases'), ini = fonte.search(/(const |globalThis\.)vacParadaUnica=\(/), fim = fonte.indexOf('\n})();', ini);
assert.ok(ini > 0 && fim > ini, 'bloco vacParadaUnica');
const U = new Function('vacHoje', 'vacCad', 'vacTurnosEm', 'brd', fonte.slice(ini, fim + 6).replace('globalThis.', 'const ') + '\nreturn vacParadaUnica;')(() => '2026-11-20', () => ({}), () => [], d => d.split('-').reverse().join('/'));
const mais = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), HOJE = '2026-11-20', D = '2026-11-10', hm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const sorteio = s => () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
const cad = v => ({ parametros: v ? { paradasProducaoDe: v, limiteMicroMin: 5 } : { limiteMicroMin: 5 }, paradas: [{ codigo: 'FME', categoria: 'Quebra', classe: 'fixa' }, { codigo: 'AJP', categoria: 'Performance', classe: 'porDuracao' }] });
function caso(semente) {
  const r = sorteio(semente), forms = [], prod = [], esperado = new Map(), perto = []; let n = 0;
  for (let k = -8; k <= 9; k++) for (const eq of ['EQ01', 'EQ02', 'EQ03']) {
    const dia = mais(D, k); let t = Math.floor(r() * 90);                         // minuto do dia civil; 00:00 a 05:59 é do 3º turno do dia anterior
    while (t < 1380) {
      const min = 1 + Math.floor(r() * 24), noite = t < 360;
      // mesma máquina na mesma hora em duas madrugadas seguidas da virada é ambíguo: tem teste próprio, abaixo
      if (noite && Math.abs(k) <= 1) { if (perto.some(x => x[0] === eq && x[1] !== k && Math.abs(x[2] - t) <= 20)) { t += 25; continue; } perto.push([eq, k, t]); }
      const diaProd = noite ? mais(dia, -1) : dia, noForms = r() < .6, naProd = r() < .7, cod = r() < .5 ? 'FME' : 'AJP'; n++;
      if (noForms) forms.push({ id: 'f' + n, dia, turno: noite ? 'T3' : 'T1', inicio: hm(Math.max(0, Math.min(1439, t + Math.floor(r() * 7) - 3))), minutos: min, ocorrencias: 1, equipamento: eq, codigo: cod, classe: 'quebra' });
      if (naProd) prod.push({ id: 'p' + n, dia: diaProd, turno: noite ? 'T3' : 'T1', inicio: hm(t), ini: dia + 'T' + hm(t), fimEm: dia + 'T' + hm(Math.min(1439, t + min)), minutos: min, equipamento: eq, codigo: cod });
      // referência: antes da data vale o Forms (pela data escrita nele); da data em diante, a Produção (pelo dia do turno).
      // Madrugada do dia da virada, turno da véspera: vale o Forms se a parada está nos dois; só no Forms, com a data da virada, não conta; só na Produção, é de antes da data.
      const virada = noite && dia === D, conta = virada ? noForms && naProd ? 'f' : null : (noite ? diaProd : dia) >= D ? naProd ? 'p' : null : noForms ? 'f' : null;
      if (conta) esperado.set(conta + n, [conta === 'f' ? dia : diaProd, min]);
      t += min + 35 + Math.floor(r() * 400);
    } }
  return { forms, prod, esperado };
}
const mapa = L => new Map(L.map(e => [String(e.id), [e.dia, e.minutos]])), ordena = m => [...m].sort((a, b) => a[0] < b[0] ? -1 : 1);
test('cada parada conta uma vez só, da fonte certa, também na noite da virada (400 sorteios)', () => {
  let paradas = 0, noites = 0;
  for (let s = 1; s <= 400; s++) { const c = caso(s), J = U.juntar(c.forms, c.prod, D), veio = J.antes.concat(J.depois); assert.equal(new Set(veio.map(e => String(e.id))).size, veio.length); assert.deepEqual(ordena(mapa(veio)), ordena(c.esperado), 'semente ' + s); assert.equal(J.antes.length + J.fora.length, c.forms.length, 'nenhum registro some sem aviso'); paradas += veio.length; noites += J.noite.size; }
  assert.ok(paradas > 20000 && noites > 50, paradas + ' paradas, ' + noites + ' na noite da virada');
});
test('mesma máquina e mesma hora em duas madrugadas seguidas na virada: não conta duas vezes, e o registro aparece entre os que não contam', () => {
  const f = { id: 'f1', dia: D, inicio: '00:17', minutos: 20, equipamento: 'EQ03' }, p = (id, dia, civil) => ({ id, dia, inicio: '00:17', ini: civil + 'T00:17', minutos: 20, equipamento: 'EQ03' });
  const J = U.juntar([f], [p('p1', mais(D, -1), D), p('p2', D, mais(D, 1))], D); assert.deepEqual([J.antes.length, J.depois.map(e => e.id), J.fora.map(e => e.id)], [0, ['p2'], ['f1']]);
});
test('resumo virado: mesmos eventos, total por mês e por ordem iguais à soma à parte', () => {
  for (let s = 1; s <= 60; s++) { const c = caso(s), dias = [...new Set(c.prod.map(p => p.dia))], soma = L => L.reduce((a, e) => a + e[1], 0);
    const par = { eventos: c.forms, eventosCobertura: { de: '2026-08-20', ate: HOJE }, serie: { pontos: [{ x: '2026-11', y: c.forms.reduce((a, e) => a + e.minutos, 0) }] } }, oee = { geradoEm: 'x', porDia: dias.map(dia => ({ dia })), paradasEventos: c.prod, paradasEventosCobertura: { de: '2026-08-20', ate: HOJE } };
    const v = U.virar(par, oee, cad(D), HOJE); assert.deepEqual(ordena(mapa(v.eventos)), ordena(c.esperado), 'semente ' + s); assert.equal(v.serie.pontos[0].y, soma([...c.esperado.values()])); } });
test('sem data, com data inválida ou futura, o resumo é o próprio objeto', () => {
  const par = { eventos: caso(1).forms, eventosCobertura: {} };
  for (const v of [null, '', '2026-13-40', '10/11/2026', '2026-11-21']) assert.equal(U.virar(par, { paradasEventos: [] }, cad(v), HOJE), par, String(v));
});
test('Produção não lida ou dia sem lançamento: sem dado com motivo, nunca zero', () => {
  const par = { eventos: caso(2).forms, eventosCobertura: { de: '2026-08-20', ate: HOJE } }, v = U.virar(par, null, cad(D), HOJE);
  assert.equal(v.eventos.some(e => e.dia > D || e.dia === D && e.daProducao), false); assert.match(U.semDado(v, '2026-11-15'), /Produção, que não foi lida/); assert.equal(U.semDado(v, '2026-11-05'), '');
  const o = U.virar(par, { porDia: [{ dia: '2026-11-10' }, { dia: '2026-11-12' }], paradasEventos: [], paradasEventosCobertura: { de: '2026-08-20', ate: HOJE } }, cad(D), HOJE);
  assert.equal(U.semDado(o, '2026-11-10'), ''); assert.match(U.semDado(o, '2026-11-11'), /não tem lançamento/); assert.equal(U.semDado(o, '2026-11-12'), ''); assert.ok(U.semDado(o, '2026-11-15'));
});
test('parada sem hora continua sem hora; 4,5 min é micro, 5 é operacional', () => {
  const e = (id, minExato, minutos) => ({ id, dia: '2026-11-12', turno: 'T1', inicio: null, fim: null, ini: null, minutos, ...(minExato ? { minExato } : {}), equipamento: 'EQ03', codigo: 'AJP' });
  const v = U.virar({ eventos: [], eventosCobertura: {} }, { porDia: [{ dia: '2026-11-12' }], paradasEventos: [e('a', 4.5, 5), e('b', null, 5)] }, cad(D), HOJE);
  assert.deepEqual(v.eventos.map(x => [x.inicio, x.fim, x.minutos, x.classe]), [[null, null, 4.5, 'micro'], [null, null, 5, 'operacional']]);
});

// ---------- caçador independente, 02/01/2027 ----------
const f = (id, dia, inicio, minutos = 20, equipamento = 'EQ03', o = {}) => ({ id, dia, turno: 'T3', inicio, minutos, ocorrencias: 1, equipamento, codigo: 'FME', classe: 'quebra', ...o });
const p = (id, dia, ini, minutos = 20, equipamento = 'EQ03', o = {}) => ({ id, dia, turno: 'T3', inicio: ini && ini.slice(11), ini, minutos, equipamento, codigo: 'FME', ...o });
const V1 = mais(D, -1), V2 = mais(D, -2), S1 = mais(D, 1), conta = J => [...J.antes.map(e => e.id), ...J.depois.map(e => e.id)];
test('a mesma parada perto da meia-noite, de um lado 23:57 e do outro 00:03, conta uma vez só', () => {
  for (const [nome, forms, prod, conta_, fora] of [
    ['Produção 23:57 da véspera, Forms 00:03 da data', [f('f', D, '00:03')], [p('p', V1, V1 + 'T23:57')], ['f'], []],
    ['Produção 00:03 (turno da véspera), Forms 23:57 da véspera', [f('f', V1, '23:57')], [p('p', V1, D + 'T00:03')], ['f'], []],
    ['as duas antes da meia-noite', [f('f', V1, '23:55')], [p('p', V1, V1 + 'T23:57')], ['f'], []],
    ['os dois lados às 23:57 e 00:03 do fim do dia da data', [f('f', S1, '00:03')], [p('p', D, D + 'T23:57')], ['p'], ['f']],
    ['11 minutos de distância são duas paradas: a só do Forms não conta e aparece', [f('f', D, '00:08')], [p('p', V1, V1 + 'T23:57')], [], ['f']],
    ['outra máquina não é a mesma', [f('f', D, '00:03', 20, 'EQ01')], [p('p', V1, V1 + 'T23:57')], [], ['f']],
    ['véspera já contada por outro registro', [f('a', V1, '23:57'), f('b', D, '00:03')], [p('p', V1, V1 + 'T23:57')], ['a'], ['b']],
  ]) { const J = U.juntar(forms, prod, D); assert.deepEqual([conta(J), J.fora.map(e => e.id)], [conta_, fora], nome); }
});
test('mesma hora em duas madrugadas seguidas, cada uma com a sua parada na Produção: as duas contam', () => {
  const J = U.juntar([f('a', V1, '00:30'), f('b', D, '00:30')], [p('p1', V2, V1 + 'T00:30'), p('p2', V1, D + 'T00:30')], D);
  assert.deepEqual([conta(J), J.fora.length, [...J.noite]], [['a', 'b'], 0, [['b', 'p2']]]);
});
test('registro próprio de dia virado que a Produção não tem: fora da conta, com quantidade e minutos; o que ela tem não aparece', () => {
  const forms = [f('igual', S1, '10:00', 25), f('so', S1, '12:00', 99), f('semHora', S1, null, 7), f('semHoraSo', S1, null, 40), f('madrugada', mais(S1, 1), '00:30', 15), f('repetida', S1, '10:04', 25), f('pecas', S1, '15:00', 500, 'EQ03', { classe: 'qualidade' })];
  const prod = [p('1', S1, S1 + 'T10:02', 25), p('2', S1, null, 7), p('3', S1, mais(S1, 1) + 'T00:31', 15)], J = U.juntar(forms, prod, D);
  assert.deepEqual(J.semPar.map(e => e.id), ['so', 'semHoraSo', 'repetida', 'pecas']); assert.equal(J.fora.length, 7);
  const oee = { porDia: [{ dia: S1 }], paradasEventos: prod, paradasEventosCobertura: { de: V2, ate: HOJE } }, v = U.virar({ eventos: forms, eventosCobertura: { de: V2, ate: HOJE } }, oee, cad(D), HOJE);
  assert.deepEqual(U.fora(v, S1, S1), { n: 3, min: 164, dias: [S1], lida: true }, 'sem as peças de qualidade, que não são minutos'); assert.equal(U.fora(v, D, D).n, 0); assert.match(U.foraTxt(U.fora(v, S1, S1)), /^3 registro\(s\) do Paradas que a Produção não tem, 164 min/);
  const s = U.virar({ eventos: forms, eventosCobertura: { de: V2, ate: HOJE } }, null, cad(D), HOJE); assert.deepEqual([U.fora(s, D, HOJE).n, U.fora(s, D, HOJE).lida], [6, false]);
});
const exporta = (De, forms, prod) => { const J = De ? U.juntar(forms, prod, De) : { antes: forms, depois: [], fora: [] }; return { ...(De ? { paradaUnicaDe: De, eventosFora: J.fora } : {}), eventos: [...J.antes, ...J.depois.map(o => ({ ...U.evento(o), codigoApontado: o.codigo, classe: 'quebra', daProducao: true }))], eventosCobertura: { de: '2026-08-20', ate: HOJE }, kpis: [['Parada no mês', '?', '', ''], ['Quebras no mês', '?', '', ''], ['Máquina crítica', '?', '', ''], ['Pendências', '1', '1 críticas', 'bad']], pendencias: [{ sev: 1, txt: 'quebra incompleta' }, { sev: 2, txt: 'texto da data velha', tipo: 'virada' }], porEquipamentoMes: [], porComponente: [] }; };
test('resumo gravado com outra data: refeito com a de agora, marcado como desatualizado, e nenhuma data mistura as fontes', () => {
  let n = 0; for (let s = 1; s <= 40; s++) { const c = caso(s), oee = { porDia: [...new Set(c.prod.map(x => x.dia))].map(dia => ({ dia })), paradasEventos: c.prod, paradasEventosCobertura: { de: '2026-08-20', ate: HOJE } };
    for (const De of ['', mais(D, -3), D, mais(D, 3)]) { const v = U.virar(exporta(De, c.forms, c.prod), oee, cad(D), HOJE); assert.deepEqual(ordena(mapa(v.eventos)), ordena(c.esperado), 'semente ' + s + ' gravado com ' + De); assert.equal(!!U.velho(v), De !== D); n++; }
    const sem = U.virar(exporta(D, c.forms, c.prod), oee, cad(''), HOJE); assert.deepEqual(ordena(mapa(sem.eventos)), ordena(mapa(c.forms)), 'data apagada'); assert.match(U.velho(sem), /gravado com a data 10\/11\/2026, e agora não há data/); }
  assert.equal(n, 160);
  const v = U.virar(exporta(mais(D, 3), [], []), { porDia: [{ dia: D }], paradasEventos: [], paradasEventosCobertura: { de: V2, ate: HOJE } }, cad(D), HOJE); assert.match(U.velho(v), /gravado com a data 13\/11\/2026, e a de agora é 10\/11\/2026/);
  assert.equal(v.pendencias.some(x => /data velha/.test(x.txt)), false); assert.equal(v.pendencias.some(x => /desatualizado/.test(x.txt)), true); assert.deepEqual(v.kpis[3], ['Pendências', '2', '1 críticas', 'bad']);
});
test('Quebras no mês e MTTR: a parada da linha entra no tempo parado, não nas quebras', () => {
  const prod = [p('a', D, D + 'T10:00', 20), p('b', D, D + 'T12:00', 30, 'EQ01'), p('c', D, D + 'T15:00', 10, null)], v = U.virar(exporta('', [], []), { porDia: [{ dia: D }], paradasEventos: prod, paradasEventosCobertura: { de: V2, ate: HOJE } }, cad(D), HOJE);
  assert.deepEqual(v.kpis.slice(0, 3).map(k => k.slice(0, 3)), [['Parada no mês', '60 min', 'nov/26'], ['Quebras no mês', '2', 'MTTR 25 min'], ['Máquina crítica', 'EQ01', '30 min']]);
});
test('sem o cadastro lido, a data não se sabe: o resumo fica como foi publicado', () => { const e = exporta(D, [f('f', V1, '10:00')], []); assert.equal(U.virar(e, null, null, HOJE), e); });
