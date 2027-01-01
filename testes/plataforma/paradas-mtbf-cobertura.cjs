// N-MTBF (autorização A8 de docs/PLANO-ENTREGAS-2027.md, 01/01/2027) · gabarito feito à mão, com dados fictícios em memória.
// Um turno T1 das 06:00 às 14:00, todo dia = 480 min programados. 5 quebras de 60 min na EQ-A, todas nos últimos 30 dias (1 a 30/11/2026).
//
//  G1 "poucos dados": a Produção só tem tempo dos últimos 30 dias.
//     90 dias (02/09 a 30/11): 90 × 480 = 43.200; − 300 de quebra = 42.900; ÷ 5 = 8.580 min = 143 h. Turnos com dado: 30 de 90 (menos da metade): "poucos dados".
//     60 dias (02/10 a 30/11): 60 × 480 = 28.800 − 300 = 28.500 ÷ 5 = 5.700 min = 95 h. 30 de 60 = metade exata: mostra 95 h.
//     30 dias (01/11 a 30/11): 30 × 480 = 14.400 − 300 = 14.100 ÷ 5 = 2.820 min = 47 h. 30 de 30: igual a antes.
//     Sem a Produção: turno com parada registrada também é turno com dado (mês antigo, fora dos 120 dias que a Produção publica): 5 de 30 = "poucos dados"; com uma parada por dia, 30 de 30 = mostra.
//  G2 parada da linha e da máquina na mesma hora (1 dia, 480 min):
//     máquina 08:00 a 09:00 (60, quebra) e linha 08:30 a 09:30 (60): juntas, 08:00 a 09:30 = 90 min. Operando = 480 − 90 = 390 min = 6,5 h (antes: 480 − 120 = 360 = 6 h).
//     A mesma coisa na "MTBF da linha" da Visão geral. Sem horas em comum (linha 10:00 a 11:00): 480 − 120 = 360 = 6 h, igual a antes.
//     Sem horário que feche com os minutos, soma como veio: 360 min = 6 h, igual a antes.
//  G3 não mudam: MTTR, quebras, tempo parado, disponibilidade e MTBS (A8 só autoriza o MTBF; em G2 o MTBS segue 480 − 120 = 360 = 6 h).
//  G4 a mesma resposta na tabela de Equipamentos, no detalhe, na Visão geral, no relatório, no resumo publicado e na ficha do Equipamentos.
//  G5 sem nenhuma parada e sem dado no período, a Visão geral e o relatório mostram "—"; com o turno lançado na Produção, zero (ver paradas-cobertura-dado).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../Plataforma.html'));
const falhas = [], conf = (a, b, m) => { const x = JSON.stringify(a), y = JSON.stringify(b); console.log((x === y ? 'ok    ' : 'FALHA ') + m + (x === y ? ' = ' + x : ': esperado ' + y + ', veio ' + x)); if (x !== y) falhas.push(m); };
(async () => {
  const srv = http.createServer((q, r) => { r.setHeader('Content-Type', 'text/html'); r.end(html); });
  let browser;
  try {
    await new Promise(r => srv.listen(0, '127.0.0.1', r));
    browser = await chromium.launch(require('./chromium.cjs')());
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } }), erros = [];
    page.on('pageerror', e => erros.push(e.message));
    await page.clock.setFixedTime(new Date('2026-11-30T20:00:00Z'));
    await page.goto('http://127.0.0.1:' + srv.address().port + '/?demo=1#/paradas');
    const f = await require('./quadro-pronto.cjs')(page, 'Módulo Paradas');
    await f.waitForFunction(() => typeof statsEquip === 'function' && Store && Store.data && Store.data.eventos, null, { timeout: 30000 });
    await f.evaluate(() => {
      window.$g = {
        ev: (id, dia, o = {}) => ({ id, dia, turno: 'T1', inicio: '08:00', fim: '09:00', minutos: 60, ocorrencias: 1, equipamento: 'EQ-A', codigo: 'FME', origem: 'manual', ...o }),
        quebras() { return ['02', '08', '14', '20', '26'].map((d, i) => this.ev('q' + i, '2026-11-' + d)); },
        base(eventos, tempos) {
          Store.data.eventos = eventos; Store.data.tecnico = {}; Store.data.config.ignorarAntesDe = null;
          Ext.cad = { ...(Ext.cad || {}), equipamentos: [{ codigo: 'EQ-A', nome: 'Máquina A', ativo: true, ordem: 1 }, { codigo: 'EQ-B', nome: 'Máquina B', ativo: true, ordem: 2 }], turnos: [{ codigo: 'T1', vigencias: [{ de: '2025-01-01', inicio: '06:00', fim: '14:00' }] }] };
          Ext.oee = tempos ? { exportsVersion: 1, tempoProgramadoTurnos: tempos } : { exportsVersion: 1 }; Cad.build();
        },
        tempos: (de, n) => Array.from({ length: n }, (_, i) => ({ dia: addDays(de, i), turno: 'T1', minutosProgramados: 480, semProducao: null, fechado: true })),
        r: v => v == null ? null : Math.round(v * 1e4) / 1e4,
        filtro(de, ate) { Object.assign(F, { de, ate, eq: '', area: '', turno: '', cls: '', grupo: '', q: '' }); },
        kpi: (nome) => { const k = [...document.querySelectorAll('#main .kpi')].find(x => x.querySelector('.l').textContent === nome); return k && k.querySelector('.v').textContent; },
        telas(de, ate) {
          this.filtro(de, ate); const S = statsEquip(F.apply(eventosTodos(), { eq: 1 }), de, ate, '', perdasNoRecorte(eventosTodos())).find(s => s.eq === 'EQ-A');
          App.go('geral'); const o = { geral: this.kpi('MTBF da linha') };
          App.go('equip'); const cab = [...document.querySelectorAll('#eqT th')].map(x => x.textContent.trim()), tr = [...document.querySelectorAll('#eqT tbody tr')].find(x => /EQ-A/.test(x.textContent)); o.equip = tr.children[cab.indexOf('MTBF h')].textContent.trim();
          const t = relParadas().blocos.find(b => b.titulo === 'Equipamentos'); o.rel = t.linhas[0][t.cab.indexOf('MTBF (h)')];
          return { ...o, num: { mttr: this.r(S.mttr), nQ: S.nQ, min: S.min, disp: this.r(S.disp), mtbs: this.r(S.mtbs) } };
        },
      };
    });
    // G1
    await f.evaluate(() => $g.base($g.quebras(), $g.tempos('2026-11-01', 30)));
    const p90 = await f.evaluate(() => $g.telas('2026-09-02', '2026-11-30')), p60 = await f.evaluate(() => $g.telas('2026-10-02', '2026-11-30')), p30 = await f.evaluate(() => $g.telas('2026-11-01', '2026-11-30'));
    const tres = p => [p.geral, p.equip, p.rel];
    conf(tres(p90), ['poucos dados', 'poucos dados', 'poucos dados'], 'G1 90 dias, 30 de 90 turnos com dado (antes: 143 h): Visão geral, Equipamentos e relatório');
    conf(tres(p60), ['95,0 h', '95,0', '95,0'], 'G1 60 dias, metade exata: mostra');
    conf(tres(p30), ['47,0 h', '47,0', '47,0'], 'G1 30 dias, todos com dado: igual a antes');
    conf(p90.num, { mttr: 60, nQ: 5, min: 300, disp: Math.round((1 - 300 / 43200) * 1e4) / 1e4, mtbs: 143 }, 'G3 90 dias: MTTR, quebras, tempo parado, disponibilidade e MTBS iguais a antes');
    await f.evaluate(() => $g.base($g.quebras(), null));
    conf(tres(await f.evaluate(() => $g.telas('2026-11-01', '2026-11-30'))), ['poucos dados', 'poucos dados', 'poucos dados'], 'G1 sem a Produção, 5 de 30 turnos com parada registrada');
    await f.evaluate(() => $g.base([...$g.quebras(), ...Array.from({ length: 30 }, (_, i) => $g.ev('b' + i, addDays('2026-11-01', i), { equipamento: 'EQ-B', codigo: 'AJP', inicio: '12:00', fim: '12:10', minutos: 10 }))], null));
    conf(await f.evaluate(() => $g.telas('2026-11-01', '2026-11-30').equip), '47,0', 'G1 sem a Produção, com parada registrada todo dia (na EQ-B): a EQ-A mostra 47 h');
    // sem quebra continua "—"
    await f.evaluate(() => $g.base([$g.ev('o', '2026-11-20', { codigo: 'AJP' })], $g.tempos('2026-11-01', 30)));
    conf(tres(await f.evaluate(() => $g.telas('2026-09-02', '2026-11-30'))), ['—', '—', '—'], 'G1 sem quebra: "—", não "poucos dados"');
    // G2
    const um = L => f.evaluate(L => { $g.base(L.map(([id, o]) => $g.ev(id, '2026-11-20', o)), $g.tempos('2026-11-20', 1)); return $g.telas('2026-11-20', '2026-11-20'); }, L);
    const maq = ['m', {}], lin = o => ['l', { equipamento: 'LINHA', codigo: 'AJP', ...o }];
    const junta = await um([maq, lin({ inicio: '08:30', fim: '09:30' })]);
    conf(tres(junta), ['6,5 h', '6,5', '6,5'], 'G2 linha e máquina na mesma hora contam uma vez (antes: 6,0)');
    conf([junta.num.mttr, junta.num.nQ, junta.num.min, junta.num.disp, junta.num.mtbs], [60, 1, 60, 0.875, 6], 'G3 MTTR, quebras, tempo parado, disponibilidade e MTBS iguais a antes');
    conf(tres(await um([maq, lin({ inicio: '10:00', fim: '11:00' })])), ['6,0 h', '6,0', '6,0'], 'G2 sem hora em comum: igual a antes');
    conf(tres(await um([maq, lin({ inicio: null, fim: null })])), ['6,0 h', '6,0', '6,0'], 'G2 sem horário: soma como veio, igual a antes');
    // G4 · resumo publicado, detalhe e ficha do Equipamentos (setembro: 30 turnos sem dado e 1 quebra; novembro: completo)
    await f.evaluate(() => $g.base([$g.ev('set', '2026-09-10'), ...$g.quebras()], $g.tempos('2026-11-01', 30)));
    const pub = await f.evaluate(() => calcExports(Store.data).porEquipamentoMes.map(x => [x.mes, x.mtbfH, !!x.mtbfPoucosDados, x.mttrMin]));
    conf(pub, [['2026-09', null, true, 60], ['2026-11', 47, false, 60]], 'G4 resumo publicado por mês');
    conf(await f.evaluate(() => { abrirEquip('EQ-A'); const c = [...document.querySelectorAll('.card')].find(x => /MTBF \(h\)/.test(x.textContent)), L = [...c.querySelectorAll('tr')].filter(t => t.querySelector('td')).map(t => t.children[2].textContent.trim()); document.querySelectorAll('.overlay').forEach(x => x.remove()); return L; }), ['47,0', 'poucos dados'], 'G4 detalhe do equipamento, por mês');
    const porMes = await f.evaluate(() => calcExports(Store.data).porEquipamentoMes);
    // G5
    const vazio = await f.evaluate(() => { $g.filtro('2026-09-29', '2026-09-29'); App.go('geral'); const k = relParadas().blocos[0].itens; return { tela: ['Tempo de parada', 'Quebras', 'MTBF da linha', 'MTTR', 'Microparadas', 'Código temporário'].map($g.kpi), rel: k.slice(0, 3).map(x => x[1]), bom: document.querySelectorAll('#main .pux-kpis-main .v.good').length }; });
    conf(vazio, { tela: ['—', '—', '—', '—', '—', '—'], rel: ['—', '—', '—'], bom: 0 }, 'G5 dia sem parada e sem dado: "—", sem verde');
    conf(await f.evaluate(() => { $g.filtro('2026-11-29', '2026-11-29'); App.go('geral'); return [...['Tempo de parada', 'Quebras'].map($g.kpi), ...relParadas().blocos[0].itens.slice(0, 2).map(x => x[1])]; }), ['0 min', '0', '0 min', '0'], 'G5 dia lançado na Produção, sem parada: zero de verdade');
    conf(await f.evaluate(() => { $g.filtro('2026-11-02', '2026-11-02'); F.eq = 'EQ-B'; App.go('geral'); return [$g.kpi('Tempo de parada'), $g.kpi('Quebras')]; }), ['0 min', '0'], 'G5 dia com paradas, máquina filtrada sem nenhuma: zero de verdade');
    await page.evaluate(() => { location.hash = '#/equip?rota=%23aba%3Dequip'; });
    const e = await require('./quadro-pronto.cjs')(page, 'Módulo Equipamentos'); await e.waitForFunction(() => typeof Ext !== 'undefined' && typeof render === 'function' && Store.data, null, { timeout: 30000 });
    const ficha = await e.evaluate(pm => { const c = eqs()[0].codigo; Ext.par = { exportsVersion: 1, eventos: [], porEquipamentoMes: pm.map(x => ({ ...x, equipamento: c })) }; Ext.parErr = ''; App.tab = 'equip'; App.eq = c; App.fsub = 'falhas'; render(); return document.querySelector('.ficha').innerText.match(/Por mês[^\n]*/)[0]; }, porMes);
    conf([/11\/2026[^|]*MTBF 47(,0)? h/.test(ficha), /09\/2026[^|]*MTBF poucos dados/.test(ficha)], [true, true], 'G4 ficha do Equipamentos: ' + ficha);
    const fontes = await e.evaluate(() => { App.fsub = 'visao'; render(); const t = k => [...document.querySelectorAll('.ficha dl.fs-n > div')].find(d => d.querySelector('dt').firstChild.textContent.trim() === k); const a = [t('Parado').innerText, t('Paradas').innerText].map(x => x.replace(/\s+/g, ' ')); Ext.par = null; render(); return [...a, t('Paradas').querySelector('dd').textContent.trim()]; });
    conf([/Produção/i.test(fontes[0]), /módulo Paradas/i.test(fontes[1]), fontes[2]], [true, true, '—'], 'ficha diz a fonte de Parado e de Paradas; sem o resumo, "—": ' + fontes.join(' | '));
    assert.deepEqual(erros, [], 'sem erro de JavaScript');
    assert.ok(!falhas.length, falhas.length + ' conferência(s) fora do gabarito');
    console.log('ok N-MTBF: gabarito conferido');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(e => { console.error('FALHA', e && e.message || e); process.exit(1); });
