// Ajuda dos testes da caixa de entrada única (entrega 16): ADM/tudo.json fictício cheio, no formato de CELULAR/RECEPTOR-V9.md (seção 6).
// C = { eqs: [códigos], cats: [códigos], turnos: [{ c, h: [[de, ate]] }], paradas: [{ c, n }], pessoas: [IDs], ck?: (id, dia, turno) => documento }.
const DIA = 864e5, iso = t => new Date(t).toISOString(), FUSO = 3 * 36e5;
module.exports = function cheio(C, { ate = '2027-01-31', dias = 30, paradas = 27, atend = 20, rotinas = 7, checklists = 3, pre = '' } = {}) {
  const fim = Date.parse(ate + 'T00:00:00Z'), T = { a: 'linha-tudo', v: 1, id: 'tudo-' + ate.replace(/-/g, ''), geradoEm: iso(fim + 15 * 36e5), de: iso(fim - dias * DIA).slice(0, 10), ate, receptor: 9, mt: [], mm: [], rt: [], checklists: [], paradas: [], decisoes: [], tempos: [], pedidos: [], apagados: [], envios: [], faltou: [] };
  let n = 0; const de = (L, k) => L[k % L.length], cod = k => String(k).padStart(6, '0'), longo = 'Registro fictício de teste para dar ao arquivo o tamanho de um mês de verdade. ';
  for (let g = dias; g >= 1; g--) {
    const t0 = fim - g * DIA, d = iso(t0).slice(0, 10), h = (hh, mm = 0) => iso(t0 + FUSO + (hh * 60 + mm) * 6e4), local = (hh, mm = 0) => iso(t0 + (hh * 60 + mm) * 6e4).slice(0, 16);
    C.turnos.forEach((t, j) => { const em = h(7 + 8 * (j + 1)), dono = de(C.pessoas, j);
      T.mt.push({ a: 'meu-turno', v: 1, id: `${pre}T-${d}-${t.c}`, editadoEm: em, d, t: t.c, c: de(C.cats, g), l: 'L' + g, o: 'OP' + g, op: 'Operador ' + j, opId: dono, u: 'mil', s: t.h.map(([a, b], k) => [a, b, 30 + (k + g) % 9]), p: [[t.h[1][0], 5, de(C.paradas, j).c, de(C.paradas, j).n, de(C.eqs, j), '', 'Ajuste', `p-${d}-${j}`]], sm: 'total', st: 100 + g, sq: [], g: { a: null, i: {} }, n: longo, f: true, cr: 3, cadRev: 1, _em: em, _recebidoEm: iso(Date.parse(em) + 6e4) }); });
    for (let k = 0; k < atend; k++) { const em = h(8, k * 20), dono = de(C.pessoas, k), rap = k % 4 === 3;
      T.mm.push({ a: 'manutencao', v: 1, id: `${pre}A${d.replace(/-/g, '')}${cod(k)}`, apId: `${pre}A${d.replace(/-/g, '')}${cod(k)}`, editadoEm: em, eq: de(C.eqs, k), eqn: 'Equipamento', mf: '', mfn: '', parou: false, tipo: 'corretiva', ...(rap ? { porte: 'rapido' } : {}), cond: 'roda', ini: local(7, k * 20), fim: local(7, k * 20 + 12), dur: 12, sint: 'Ruído no conjunto. ' + longo, causa: 'Folga. ' + longo, acao: 'Reaperto e limpeza. ' + longo, pecas: [], pecasT: [], pontos: [], comPend: false, motivoPend: '', sit: 'concluida', tec: 'Técnico ' + dono, tecId: dono, obs: longo, osId: '', fotos: [{ etq: 'antes', leg: longo }, { etq: 'depois', leg: longo }], cr: 2, cadRev: 1, _em: em, _recebidoEm: iso(Date.parse(em) + 6e4) }); }
    for (let k = 0; k < rotinas; k++) { const em = h(16, k); T.rt.push({ a: 'rotina', v: 1, id: `${pre}R-${d}-${k}`, editadoEm: em, d, tec: 'Técnico ' + k, tecId: de(C.pessoas, k), fechada: true, l: Array.from({ length: 6 }, (_, q) => ({ id: 'l' + q, eq: de(C.eqs, q + k), eqn: 'Equipamento', tipo: 'ajuste', min: 30 + q, atId: '', txt: longo.slice(0, 100) })), tot: 195, cr: 2, cadRev: 1, _em: em, _recebidoEm: em }); }
    for (let k = 0; k < paradas; k++) { const i = h(6, 10 + k * 15), f = h(6, 10 + k * 15 + 7), id = d.replace(/-/g, '') + '-' + cod(k), base = { v: 1, dia: d, turno: C.turnos[0].c, aparelho: 'ap-1', criadoEm: i, r: ++n };
      T.paradas.push({ ...base, tipo: 'parada', id: 'par-' + id, porId: de(C.pessoas, k), editadoEm: f, maq: de(C.eqs, k), botao: 'parada', cod: de(C.paradas, 0).c, inicioEm: i, fimEm: f, motivo: '', obs: k % 3 ? '' : longo, recebidoEm: f });
      if (k % 9) T.decisoes.push({ ...base, tipo: 'decisao', id: 'dec-' + id, porId: C.pessoas[0], editadoEm: h(14), parada: 'par-' + id, escolha: k % 2 ? 'linha' : 'maquina', causaMaq: de(C.eqs, k), juntarA: '', obs: '', inicioEm: i, fimEm: f, recebidoEm: h(14) }); }
    if (C.ck) for (let k = 0; k < checklists; k++) T.checklists.push(C.ck(`${pre}chk-${d}-${k}`, d, de(C.turnos, k).c));
  }
  T.envios = C.pessoas.map(porId => ({ porId, ultimoEm: T.geradoEm, ultimoUso: ate }));
  return T;
};
