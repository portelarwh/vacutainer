// N-MTBF, devolução do caçador (01/01/2027) · o que é "turno com dado", o mês do gráfico e o MTBS. Pasta fictícia, modo normal. Três turnos de 480 min = 1.440 min por dia.
//  K1 dia 10/11, uma quebra de 60 min, 10 dias lançados: 10 × 1.440 − 60 = 14.340 min = 239 h. O clique no mês do gráfico vai até hoje (não ao dia 31) e dá 239 h na tela, no relatório e no resumo publicado.
//  K2 turno aberto sem lançamento não é dado: 4 dias lançados e 6 abertos = 12 de 30 turnos: "poucos dados"; 5 e 5 = 15 de 30, metade exata: 239 h. Vale o semLancamento do turno e, em resumo mais antigo, o do dia.
//     O turno marcado "sem produção, não programado" é registro de gente: conta. A Produção publica o campo no turno aberto e não no lançado.
//  K3 julho com o Forms importado sem erro e uma parada de 30 min por dia, 6 quebras: 31 × 1.440 − 930 = 43.710 ÷ 6 ÷ 60 = 121,4 h, com a Produção e sem ela (mês fora dos 120 dias). Importação com erro não conta.
//  K4 período sem parada: com dado, 0; sem dado (nem lançamento, nem Forms), "—"; com dado em parte, 0 e quantos turnos; dia sem produção no calendário, 0.
//  K5 MTBS é a conta de antes: máquina 08:00 a 09:00 e linha 08:30 a 09:30: 1.440 − 60 − 60 = 1.320 = 22 h; o MTBF une as duas: 1.440 − 90 = 1.350 = 22,5 h.
//  K6 o MTBF da linha une máquinas paradas juntas: 08:00 a 09:00 e 08:30 a 09:00 = 60 min; 1.380 ÷ 2 quebras = 690 min = 11,5 h.
//  K7 o dia da planta vira com Hoje ligado: o período acompanha, sem recarregar; data mudada à mão não é trocada.
const assert = require('assert/strict'), abrir = require('./pasta-ficticia.cjs'), falhas = [];
const caso = async (n, f) => { try { await f(); console.log('ok ' + n); } catch (e) { falhas.push(n); console.error('FALHA ' + n + ': ' + e.message.slice(0, 600)); } };
(async () => {
  await abrir('paradas', 'Módulo Paradas', async (f, p, erros) => {
    const hora = t => p.clock.setFixedTime(new Date(t));
    await f.evaluate(() => {
      Store.save = async () => {}; Store.reload = async () => {};   /* os dados do gabarito ficam só na memória */
      const T = [['T1', '06:00', '14:00'], ['T2', '14:00', '22:00'], ['T3', '22:00', '06:00']];
      window.$k = {
        ev: (id, dia, o = {}) => ({ id, dia, turno: 'T1', inicio: '08:00', fim: '09:00', minutos: 60, ocorrencias: 1, equipamento: 'EQ-A', codigo: 'FME', origem: 'manual', ...o }),
        t: (de, n, o = {}) => Array.from({ length: n }, (_, i) => T.map(([t]) => ({ dia: addDays(de, i), turno: t, minutosProgramados: 480, semProducao: null, fechado: true, ...o }))).flat(),
        base(ev, tempos, x = {}) {
          Store.data.eventos = ev; Store.data.tecnico = {}; Store.data.importacoes = x.imp || []; Store.data.config.ignorarAntesDe = null;
          Ext.cad = { ...Ext.cad, equipamentos: ['A', 'B'].map((k, i) => ({ codigo: 'EQ-' + k, nome: 'Máquina ' + k, ativo: true, posicao: i })), turnos: T.map(([c, i, a]) => ({ codigo: c, vigencias: [{ de: '2025-01-01', inicio: i, fim: a }] })) };
          Ext.oee = { exportsVersion: 1, tempoProgramadoTurnos: tempos, porDia: x.porDia || [], calendario: x.cal || [] }; Cad.build();
        },
        kpi: (n, s = '.v') => [...document.querySelectorAll('#main .kpi')].find(x => x.querySelector('.l').textContent === n).querySelector(s).textContent,
        tela(de, ate) { Object.assign(F, { de, ate, eq: '', area: '', turno: '', cls: '', grupo: '', q: '' }); App.go('geral'); return this.agora(); },
        agora() { const b = relParadas().blocos, t = b.find(x => x.titulo === 'Equipamentos'); return { geral: this.kpi('MTBF da linha'), rel: t.linhas[0] && t.linhas[0][t.cab.indexOf('MTBF (h)')] }; },
        exp: () => calcExports(Store.data).porEquipamentoMes.map(x => [x.mes, x.mtbfH, !!x.mtbfPoucosDados]),
        zero(de, ate) { this.tela(de, ate); return [this.kpi('Tempo de parada'), this.kpi('Quebras'), ...relParadas().blocos[0].itens.slice(0, 2).map(x => x[1])]; },
      };
    });
    await hora('2026-11-10T20:00:00Z');
    await caso('K1 clicar no mês do gráfico: 239 h na tela, no relatório e no resumo publicado', async () => {
      const r = await f.evaluate(() => { $k.base([$k.ev('q', '2026-11-09')], $k.t('2026-11-01', 10)); $k.tela('2026-11-03', '2026-11-10'); document.querySelector('#chMes [data-k]').dispatchEvent(new MouseEvent('click', { bubbles: true })); return { per: [F.de, F.ate], ...$k.agora(), exp: $k.exp() }; });
      assert.deepEqual(r, { per: ['2026-11-01', '2026-11-10'], geral: '239,0 h', rel: '239,0', exp: [['2026-11', 239, false]] }); });
    await caso('K1b mês fechado continua até o último dia', async () => assert.deepEqual(await f.evaluate(() => { $k.base([$k.ev('q', '2026-09-09')], []); $k.tela('2026-09-03', '2026-11-10'); document.querySelector('#chMes [data-k]').dispatchEvent(new MouseEvent('click', { bubbles: true })); return [F.de, F.ate]; }), ['2026-09-01', '2026-09-30']));
    const mtbf = (tempos, x = '{}') => f.evaluate(([t, x]) => { $k.base([$k.ev('q', '2026-11-01')], eval(t), eval('(' + x + ')')); return $k.tela('2026-11-01', '2026-11-10').geral; }, [tempos, x]);
    await caso('K2 turno aberto sem lançamento não é dado', async () => {
      assert.equal(await mtbf("[...$k.t('2026-11-01',4),...$k.t('2026-11-05',6,{semLancamento:true,fechado:false})]"), 'poucos dados', '12 de 30');
      assert.equal(await mtbf("[...$k.t('2026-11-01',5),...$k.t('2026-11-06',5,{semLancamento:true,fechado:false})]"), '239,0 h', '15 de 30');
      assert.equal(await mtbf("$k.t('2026-11-01',10)", "{porDia:[5,6,7,8,9,10].map(d=>({dia:'2026-11-'+String(d).padStart(2,'0'),semLancamento:true}))}"), 'poucos dados', 'resumo mais antigo: semLancamento só no dia');
      assert.equal(await mtbf("[...$k.t('2026-11-01',4),...$k.t('2026-11-05',6,{semLancamento:true,semProducao:'não programado'})]"), '239,0 h', 'sem produção não programada é registro'); });
    await caso('K3 mês coberto pelo Forms: o mesmo número com e sem os 120 dias da Produção', async () => {
      const r = await f.evaluate(() => { const ev = Array.from({ length: 31 }, (_, i) => $k.ev('e' + i, addDays('2026-07-01', i), { fim: '08:30', minutos: 30, codigo: i % 6 ? 'AJP' : 'FME', origem: 'forms' })), o = {}; for (const [n, t, erros] of [['com', $k.t('2026-07-01', 31), 0], ['sem', [], 0], ['comErro', [], 2]]) { $k.base(ev, t, { imp: [{ id: 'i1', de: '2026-07-01', ate: '2026-07-31', erros }] }); o[n] = [Math.round($k.exp()[0][1] * 10) / 10, $k.exp()[0][2], $k.tela('2026-07-01', '2026-07-31').geral]; } return o; });
      assert.deepEqual(r, { com: [121.4, false, '121,4 h'], sem: [121.4, false, '121,4 h'], comErro: [0, true, 'poucos dados'] }); });
    await caso('K4 período sem parada: zero com dado, "—" só sem dado', async () => {
      const z = (t, x, de = '2026-11-05', ate = de) => f.evaluate(([t, x, de, ate]) => { $k.base([$k.ev('q', '2026-11-01')], eval(t), eval('(' + x + ')')); return $k.zero(de, ate); }, [t, x, de, ate]), zero = ['0 min', '0', '0 min', '0'], nada = ['—', '—', '—', '—'];
      assert.deepEqual(await z("$k.t('2026-11-05',1)", '{}'), zero, 'dia lançado na Produção');
      assert.deepEqual(await z('[]', "{imp:[{id:'i',de:'2026-11-01',ate:'2026-11-09',erros:0}]}"), zero, 'dia coberto pelo Forms');
      assert.deepEqual(await z('[]', "{cal:[{dia:'2026-11-05',tipo:'sem produção'}]}"), zero, 'dia sem produção');
      assert.deepEqual(await z('[]', '{}'), nada, 'sem dado nenhum');
      assert.deepEqual(await z("$k.t('2026-11-05',1,{semLancamento:true,fechado:false})", '{}'), nada, 'turno aberto sem lançamento');
      assert.deepEqual(await z("$k.t('2026-11-05',1)", '{}', '2026-11-04', '2026-11-05'), zero, 'parte do período'); assert.match(await f.evaluate(() => $k.kpi('Tempo de parada', '.s') + '|' + relParadas().blocos[0].itens[0][2]), /^0 ocorrências · 3 de 6 turnos com dado\|0 ocorrências · 3 de 6 turnos com dado$/); });
    await caso('K5 e K6 MTBS como antes; MTBF une linha e máquinas', async () => {
      const r = await f.evaluate(() => { const s = L => { $k.base(L, $k.t('2026-11-05', 1)); const g = $k.tela('2026-11-05', '2026-11-05').geral, x = VIEWS.equip.html() && VIEWS.equip.S.find(s => s.eq === 'EQ-A'); return [x.mtbs, x.mtbf, g]; }; const q = $k.ev('m', '2026-11-05'); return [s([q, $k.ev('l', '2026-11-05', { equipamento: 'LINHA', codigo: 'AJP', inicio: '08:30', fim: '09:30' })]), s([q, $k.ev('b', '2026-11-05', { equipamento: 'EQ-B', inicio: '08:30', minutos: 30 })])]; });
      assert.deepEqual(r, [[22, 22.5, '22,5 h'], [23, 23, '11,5 h']]); });
    await caso('K7 o dia vira com Hoje ligado', async () => {
      const ve = () => f.evaluate(() => [F.de, F.ate, document.querySelector('[data-atdia].on')?.textContent || '']);
      await hora('2026-11-11T02:50:00Z'); await f.click('[data-atdia="hoje"]'); assert.deepEqual(await ve(), ['2026-11-10', '2026-11-10', 'Hoje']);
      await hora('2026-11-11T03:10:00Z'); await f.evaluate(() => vacAoVoltar()); assert.deepEqual(await ve(), ['2026-11-11', '2026-11-11', 'Hoje']);
      await f.click('[data-atdia="ontem"]'); await f.fill('#fDe', '2026-11-08'); await f.dispatchEvent('#fDe', 'change'); await hora('2026-11-12T12:00:00Z'); await f.evaluate(() => { vacAoVoltar(); App.render(); }); assert.deepEqual(await ve(), ['2026-11-08', '2026-11-10', '']); });
    await caso('sem erros na página', async () => assert.deepEqual(erros, []));
  });
  await abrir('oee', 'Módulo Produção', async f => caso('K2 a Produção publica semLancamento no turno aberto, e só nele', async () => {
    const r = await f.evaluate(() => { const D = JSON.parse(JSON.stringify(db())), d = D.productionDays.filter(x => !x.deleted && !x.lancDia && x.shifts.length > 1).at(-1), ve = () => Exports.build(D).tempoProgramadoTurnos.filter(x => x.dia === d.date).map(x => [x.minutosProgramados > 0, !!x.semLancamento]);
      const limpa = s => s.intervals.forEach(i => { i.good = null; }), o = { cheio: ve() }; limpa(d.shifts[0]); d._rev = 'a1'; o.um = ve(); d.shifts.forEach(limpa); d._rev = 'a2'; o.todos = ve(); return o; });
    assert.ok(r.cheio.length > 1 && r.cheio.every(x => x[0] && !x[1]), JSON.stringify(r)); assert.equal(r.um.filter(x => x[1]).length, 1, JSON.stringify(r)); assert.ok(r.todos.every(x => x[0] && x[1]), JSON.stringify(r)); }));
  if (falhas.length) throw new Error(falhas.length + ' caso(s)'); console.log('ok paradas-cobertura-dado');
})().catch(e => { console.error('FALHA paradas-cobertura-dado:', e.message); process.exit(1); });
