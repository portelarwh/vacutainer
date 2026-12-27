// N-HOJE (27/12/2026) · resumo publicado: os campos de sempre são do dia inteiro; o campo opcional "hoje" traz o recorte até a última hora lançada, com validade, e vacOeeHoje
// só o aceita dentro dela e com tudo legível. Na dúvida, o dia inteiro. Gabaritos à mão (1.000 peças/h, meta 80%, meta em peças arredondada para o milhar por hora cheia, T1 06–14 h e T2 14–22 h). Dados fictícios; 1 navegador.
require('./oee-hoje-aux.cjs')('oee', 'Módulo Produção', async (f, p, { conf, alvo, erros }) => {
  await alvo('2026-11-15', 10, 10);
  await f.evaluate(() => {
    /* [OEE do dia, do T1, do catálogo, do mês, faltam, já passaram, cartão do mês] como o consumidor vê em "agora" */
    window.le = (ex, agora, data = '2026-11-15') => { const v = vacOeeHoje(ex, agora), d = v.porDia.find(x => x.dia === data), t = v.porDiaTurno.find(x => x.dia === data), c = v.porDiaCatalogo.find(x => x.dia === data), m = v.porMes.find(x => x.mes === data.slice(0, 7)), h = d.hoje;
      return [pc(d.oee), pc(t.oee), pc(c.oee), pc(m.oee), h ? h.faltam : null, h ? h.vencidas : null, v.kpis[0][1]]; };
    window.hoje1 = () => { por([dia('2026-11-14', [[6, 14, 750], [14, 22, 750]], [], { status: 'fechado' }), dia('2026-11-15', [[6, 14, [800]], [14, 22, null]])]); return JSON.parse(JSON.stringify(Exports.build(db()))); };
  });
  const INT = [5, 10, 10, 40, null, null, '40,00%'], CUR = [80, 80, 80, 75.29, 15, 3, '75,29%'];
  const r = await f.evaluate(() => { const e = hoje1(), o = {}, g = JSON.stringify(e), sem = JSON.parse(g, (k, v) => k === 'hoje' || k === 'kpisHoje' ? undefined : v), d = e.porDia.find(x => x.dia === '2026-11-15'), v = vacOeeHoje(e, '2026-11-15T10:10'), l = v.porDia.find(x => x.dia === d.dia);
    o.v = e.exportsVersion; o.cru = [d.oee, d.boa, d.cap, d.metaOp, d.hoje.dia, d.hoje.em, d.hoje.valeAte, d.hoje.ate, d.hoje.faltam]; o.agora = le(e, '2026-11-15T10:10'); o.fim = le(e, '2026-11-15T23:59'); o.tarde = le(e, '2026-11-15T14:30')[5]; o.amanha = le(e, '2026-11-16T00:00'); o.antes = le(e, '2026-11-15T10:09');
    o.semCampo = le(sem, '2026-11-15T10:10'); o.mesmo = vacOeeHoje(sem, '2026-11-15T10:10') === sem; o.gravado = JSON.stringify(e) === g; o.linha = [l.boa, l.cap, l.metaOp, vacHojeTxt(l.hoje)]; o.cartao = v.kpis[0]; o.ontem = JSON.stringify(v.porDia.find(x => x.dia === '2026-11-14')) === JSON.stringify(e.porDia.find(x => x.dia === '2026-11-14')) && !('hoje' in e.porDia.find(x => x.dia === '2026-11-14'));
    o.t2 = (x => [x.semLancamento, x.oee, 'hoje' in x])(e.porDiaTurno.filter(x => x.dia === d.dia)[1]); o.relogio = ['', null, undefined, 'ontem', '2026-13-40T10:10', '2026-11-15'].map(a => le(e, a)[0]); return o; });
  conf('exportsVersion continua 1', r.v, 1); conf('campos de sempre: dia inteiro; hoje com validade', r.cru, [0.05, 800, 16000, 13000, '2026-11-15', '2026-11-15T10:10', '2026-11-16T00:00', '2026-11-15T07:00', 15]);
  conf('lido na hora: 80%, T1, catálogo e mês no mesmo recorte', r.agora, CUR); conf('lido às 23:59: 80%, todas as 15 já passaram', r.fim, [...CUR.slice(0, 5), 15, CUR[6]]); conf('"já passaram" acompanha o relógio de quem lê (14:30: 7)', r.tarde, 7);
  conf('lido à meia-noite: dia inteiro', r.amanha, INT); conf('gravado com relógio adiantado (em no futuro): dia inteiro', r.antes, INT); conf('resumo sem o campo: dia inteiro', r.semCampo, INT); conf('resumo sem o campo não é copiado', r.mesmo, true);
  conf('o resumo gravado não muda', r.gravado, true); conf('linha de hoje: boa inteira, capacidade e meta até agora', r.linha, [800, 1000, 1000, 'até 07:00 · faltam 15 horas (3 já passaram sem lançamento)']);
  conf('cartão do mês com o selo', r.cartao.slice(0, 3), ['OEE do mês', '75,29%', 'meta 80,00% · até 07:00 · faltam 15 horas (3 já passaram sem lançamento)']); conf('dia passado idêntico e sem o campo', r.ontem, true); conf('turno em branco segue ausência, sem o campo', r.t2, [true, null, false]);
  conf('relógio de quem lê ilegível: dia inteiro', r.relogio, [5, 5, 5, 5, 5, 5]);
  /* campo estragado: uma mudança por vez, nunca o número melhor */
  const ruim = await f.evaluate(() => { const e = hoje1(), i = e.porDia.findIndex(x => x.dia === '2026-11-15'), o = {}, com = (n, fn) => { const x = JSON.parse(JSON.stringify(e)); fn(x.porDia[i].hoje, x.porDia[i]); o[n] = le(x, '2026-11-15T10:10')[0]; };
    com('oee texto', h => { h.oee = '0,8'; }); com('oee nulo', h => { h.oee = null; }); com('oee negativo', h => { h.oee = -1; }); com('sem oee', h => { delete h.oee; }); com('cap zero', h => { h.cap = 0; }); com('sem cap', h => { delete h.cap; }); com('meta nula', h => { h.oeeMeta = null; }); com('meta em peças texto', h => { h.metaOp = '800'; });
    com('sem em', h => { delete h.em; }); com('em ilegível', h => { h.em = 'agora'; }); com('sem valeAte', h => { delete h.valeAte; }); com('valeAte ilegível', h => { h.valeAte = '2026-99-99T00:00'; }); com('sem partes', h => { delete h.partes; }); com('partes vazias', h => { h.partes = []; }); com('parte nula', h => { h.partes = [null]; });
    com('fins ilegíveis', h => { h.partes[0].fins = ['x']; }); com('nada falta (não haveria selo)', h => { h.partes[0].fins = []; }); com('dia da parte ilegível', h => { h.partes[0].dia = '15/11'; }); com('campo é texto', (h, l) => { l.hoje = '80%'; }); com('campo nulo', (h, l) => { l.hoje = null; });
    const k = JSON.parse(JSON.stringify(e)); k.kpisHoje.itens.pop(); o['cartões com outro tamanho'] = le(k, '2026-11-15T10:10')[6]; return o; });
  for (const [n, v] of Object.entries(ruim)) conf('campo inválido (' + n + '): dia inteiro', v, n.startsWith('cartões') ? '40,00%' : 5);
  /* dia fechado e todas as horas lançadas: sem o campo */
  conf('dia fechado e dia em branco: sem o campo "hoje"', await f.evaluate(() => { const o = []; for (const m of [() => dia('2026-11-15', [[6, 14, [800]], [14, 22, null]], [], { status: 'fechado' }), () => dia('2026-11-15', [[6, 14, null], [14, 22, null]])]) { por([m()]); o.push(/"hoje":|"kpisHoje":/.test(JSON.stringify(Exports.build(db())))); } return o; }), [false, false]);
  /* 27/12/2026 (cor da Produção boa): o dia aberto com todas as horas passa a publicar "hoje" só pela meta da cor; OEE, produção e meta são os do dia inteiro, sem selo */
  conf('dia completo ainda aberto: só a meta da cor', await f.evaluate(() => { por([dia('2026-11-15', [[6, 14, 800], [14, 22, 800]])]); const ex = Exports.build(db()), r = ex.porDia[0], v = vacOeeHoje(ex, '2026-11-15T10:10').porDia[0], { hoje, ...cru } = r; return [hoje.faltam, hoje.metaCor, v.metaCor, !("hoje" in v) && Object.keys(cru).every(k => JSON.stringify(v[k]) === JSON.stringify(cru[k]))]; }), [0, 12800, 12800, true]);
  /* peças fora de turno: inteiras na produção, à parte da taxa */
  conf('fora de turno: boa 3.500, OEE 800 ÷ 1.000', await f.evaluate(() => { const x = dia('2026-11-15', [[6, 14, [800], 0], [14, 22, null, 0]]), it = { data: x.date, t0: 180, t1: 341, caixas: 2, pecas: 2700, goodMin: 162, cats: ['360060'], porCat: { 360060: 2700 }, planMin: 162, alvo: { date: x.date, code: x.shifts[0].snap.code, name: 'T1' }, rotulo: 'madrugada', regra: '' }, apl = ForaTurno.aplicar;
    ForaTurno.aplicar = (b, day, SR, D) => { const ft = { recebe: [it], janela: [], semAlvo: [], realDia: { ...D }, realTurnos: new Map(SR.map(s => [s.ps.id, { ...s.agg }])), pecas: 2700 }; SR[0].agg.good += 2700; SR[0].agg.goodMin += 162; D.good += 2700; D.goodMin += 162; return ft; };
    try { por([x]); const l = vacOeeHoje(Exports.build(db()), '2026-11-15T10:10').porDia.find(r => r.dia === x.date); return [l.boa, l.boaOee, pc(l.oee), /2\.700 peças fora de turno/.test(vacHojeTxt(l.hoje))]; } finally { ForaTurno.aplicar = apl; Engine.bumpConfig(); } }), [3500, 800, 80, true]);
  /* turno da noite */
  await alvo('2026-11-16', 2, 10);
  const n = await f.evaluate(() => { por([dia('2026-11-15', [[6, 14, 800], [22, 30, [800, 800, 800, 800]]])]); const e = Exports.build(db()), h = e.porDia.find(x => x.dia === '2026-11-15').hoje; return [h.valeAte, h.ate, le(e, '2026-11-16T02:10').slice(0, 1).concat(le(e, '2026-11-16T02:10').slice(4, 6)), le(e, '2026-11-16T05:59')[0], le(e, '2026-11-16T06:00')[0], le(e, '2026-11-16T06:01')[0]]; });
  conf('turno 22–06 h: vale até 06:00; 02:10 dá 80%, 06:00 dá 60%', n, ['2026-11-16T06:00', '2026-11-16T02:00', [80, 4, 0], 80, 60, 60]);
  conf('sem erro de JavaScript', erros, []);
});
