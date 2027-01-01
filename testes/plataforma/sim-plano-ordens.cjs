// Entrega 23 (01/01/2027) · Simulação do plano, modo normal com pasta, dados fictícios, resultados escritos à mão (1.000 peças/h).
//  A · DEC-SIM-SCRAP: dia lançado pelo total do dia e sem scrap usa a performance real (OEE ÷ D), não 100%
//     8 h de turno, 4.800 peças, sem parada: OEE 60%, D 100%, P 60%. Com 2 h de parada: D 75%, P 80%. 48.000 peças: 48 h a 100%, 80 h a 60%, 60 h a 80%
//  B · SIM-PLANO-F3: a ordem do PCP como colada × a sugerida com as mesmas ordens. SST→EDTA 60 min, EDTA→SST 270 min, lote 10 min, sem startup
//     SST 10.000, EDTA 10.000, SST 20.000 (vindo de SST): PCP 60 + 270 = 5h30; sugerida SST, SST, EDTA = 1h00 de troca e 10 min de lote
//  C · a programação chega ao Gel sem digitar de novo, com ordem e lote, e não duplica
const assert = require('assert/strict'), genPath = require.resolve('./generate-fixtures.cjs'), gen = require(genPath), falhas = [];
require.cache[genPath].exports = async h => { const r = await gen(h), c = r.bases.cad;
  for (const k of c.catalogos) for (const v of k.vigencias || []) if (k.tipoItem !== 'preparacao') v.pphNominal = 1000;
  for (const m of c.metasOee) for (const v of m.vigencias) { v.pph = 1000; v.oeeMetaPct = 80; }
  const t = (codigo, tipo, de, para, minutos) => ({ codigo, nome: codigo + ' fictício', tipo, deFamilia: de, paraFamilia: para, ativo: true, vigencias: [{ de: '2025-01-01', ate: null, minutos }] });
  c.trocasPlano = [t('F1', 'familia', 'SST', 'EDTA', 60), t('F2', 'familia', 'EDTA', 'SST', 270), t('L1', 'lote', '', '', 10), t('C0', 'comp0', '', '', 20), t('C1', 'comp1', '', '', 20), t('C2', 'comp2', '', '', 20)]; return r; };
const abrir = require('./pasta-ficticia.cjs');
const conf = (nome, o, e) => { try { assert.deepEqual(o, e); console.log('ok ' + nome); } catch (x) { falhas.push(nome); console.error('FALHA ' + nome + ': obtido ' + JSON.stringify(o) + ' · esperado ' + JSON.stringify(e)); } };
const caso = async (nome, f) => { try { await f(); } catch (x) { falhas.push(nome); console.error('FALHA ' + nome + ': ' + x.message.replace(/\n+/g, ' ').slice(0, 1600)); } };
abrir('oee', 'Módulo Produção', async (f, p, erros) => {
  await f.waitForFunction(() => (simCad().trocasPlano || []).length === 6, null, { timeout: 30000 });
  await f.evaluate(() => {
    const modelo = db().productionDays.find(d => !d.deleted && d.shifts.length > 1), fme = db().downtimeCodes.find(c => c.code === 'FME').id; let n = 0;
    window.cat = c => db().catalogs.find(x => x.code === c).id;
    /* dia de um turno, 06:00 às 14:00: x.dia = total do dia (modo Dia); senão por hora */
    window.dia = (date, boa, x = {}) => { const id = 'so' + (++n), c = cat(x.cat || '360060'), m = x.dia !== false;
      return Object.assign(structuredClone(modelo), { id, date, _rev: 1, status: 'em lançamento', scrapMode: m ? 'day' : 'shift', scrapDay: x.scrap ?? null, ...(m ? { modoLanc: 'dia', lancDia: { catalogId: c, good: boa } } : { modoLanc: undefined, lancDia: undefined }), events: x.parada ? [{ id: id + 'e', codeId: fme, start: 420, end: 420 + x.parada, note: 'fictícia' }] : [],
        shifts: [{ ...structuredClone(modelo.shifts[0]), id: id + 's', snap: { ...modelo.shifts[0].snap, start: '06:00', end: '14:00' }, scrap: m ? null : x.scrap ?? null, sqdcp: undefined, intervals: Array.from({ length: 8 }, (_, i) => ({ id: id + 'i' + i, start: (6 + i) * 60, end: (7 + i) * 60, catalogId: c, good: m ? null : boa / 8, note: '', kind: 'padrão' })) }] }); };
    window.por = (dias, planos = []) => { const d = db(); d.productionDays = dias; d.monthPlans = planos; Engine.bumpConfig(); };
    window.plano = (month, itens, orders = []) => ({ id: 'pl' + month, lineId: PLAN_LINE, month, workdays: [1, 2, 3, 4, 5, 6], exc: [], extra: [], versions: [{ id: 'v', n: 1, kind: 'inicial', items: itens.map(([c, qty]) => ({ catalogId: cat(c), qty })) }], orders });
    window.ord = (order, lot, c, qty, start) => ({ id: 'o' + order, order, lot, catalogId: cat(c), code: c, qty, start, end: start });
    window.abre = async M => { App.route = 'plan'; App.planMonth = M; SimS.aberta = false; renderNow(); document.querySelector('#simAbre').click(); await new Promise(r => setTimeout(r, 200)); renderNow(); };
    /* P usada, horas de produção, alerta de 100% e a eficiência na tabela */
    window.lido = () => { const X = SimS.res, r1 = v => Math.round(v * 10) / 10; return { P: simPerf().SST, h: X && X.seq.length ? r1(X.S.prodMin / 60) : null, alerta: !!X && X.alertas.some(a => /SST.*usado 100%/.test(a)), ef: X && X.seq.length ? document.querySelector('#simResumo tbody tr td:nth-child(6)').textContent : null }; };
  });
  const sim = (dias, M = '2026-11', itens = [['360060', 48000]]) => f.evaluate(async ([dias, M, itens]) => { por(dias.map(a => dia(...a)), [plano(M, itens)]); await abre(M); return lido(); }, [dias, M, itens]);
  const real = { P: 0.6, h: 80, alerta: false, ef: '60,0%' }, cem = { P: null, h: 48, alerta: true, ef: '100,0%' };
  await caso('A', async () => {
    conf('A1 total do dia, sem scrap: P 60% e 80 h (antes 100% e 48 h)', await sim([['2026-10-20', 4800], ['2026-10-21', 4800]]), real);
    conf('A2 com 2 h de parada: P 80% e 60 h', await sim([['2026-10-20', 4800, { parada: 120 }]]), { P: 0.8, h: 60, alerta: false, ef: '80,0%' });
    conf('A3 por hora, sem scrap: já era 60%', await sim([['2026-10-20', 4800, { dia: false }]]), real);
    conf('A4 total do dia com scrap 1.200: P = 60% ÷ 80% = 75%, 64 h (como antes)', await sim([['2026-10-20', 4800, { scrap: 1200 }]]), { P: 0.75, h: 64, alerta: false, ef: '75,0%' });
    conf('A5 um dia por hora e um pelo total, sem scrap: 7.200 ÷ 16.000 = 45%, 106,7 h', await sim([['2026-10-20', 4800], ['2026-10-21', 2400, { dia: false }]]), { P: 0.45, h: 106.7, alerta: false, ef: '45,0%' });
    conf('A6 período sem produção: sem performance, 100% com aviso', await sim([]), cem);
    conf('A7 dia criado e em branco: ausência, não zero', await sim([['2026-10-20', null]]), cem);
    conf('A8 zero digitado: não vira 0% de performance', await sim([['2026-10-20', 0]]), cem);
    conf('A9 dia em branco não baixa a performance do outro', await sim([['2026-10-20', 4800], ['2026-10-21', null]]), real);
    conf('A10 família sem dia no período: 100% com aviso, e a outra não muda', await f.evaluate(async () => { por([dia('2026-10-20', 4800)], [plano('2026-11', [['360060', 48000], ['360056', 10000]])]); await abre('2026-11'); return [simPerf().SST, simPerf().EDTA, SimS.res.alertas.filter(a => /usado 100%/.test(a)).length]; }), [0.6, null, 1]);
    conf('A11 mês incompleto: novembro usa até 31/10; dezembro usa até ontem (14/11)', await f.evaluate(async () => { const L = [dia('2026-10-20', 4800), dia('2026-11-10', 2400), dia('2026-11-15', 8000)], o = []; for (const M of ['2026-11', '2026-12']) { por(L, [plano(M, [['360060', 48000]])]); await abre(M); o.push(lido().P); } return o; }), [0.6, 0.45]);
    conf('A12 filtro de turno, catálogo e período da tela não muda a simulação', await f.evaluate(async () => { por([dia('2026-10-20', 4800)], [plano('2026-11', [['360060', 48000]])]); const g = { ...App.filters }; Object.assign(App.filters, { from: '2026-11-01', to: '2026-11-02', shiftId: 'nenhum', catalogId: cat('360056') }); try { await abre('2026-11'); return lido(); } finally { App.filters = g; } }), real);
    conf('A13 catálogo fora de uso: a produção dele conta na família; no plano, ele fica fora com aviso', await f.evaluate(async () => { const c = Store.S.cadDoc, v = JSON.stringify(c); try { Store.S.cadDoc = JSON.parse(v); Store.S.cadDoc.catalogos.find(x => x.codigo === '360051').ativo = false; por([dia('2026-10-20', 4800, { cat: '360051' })], [plano('2026-11', [['360060', 48000], ['360051', 5000]])]); await abre('2026-11'); return [lido(), SimS.res.seq.map(x => x.code), SimS.res.alertas.some(a => /360051 não está ativo/.test(a))]; } finally { Store.S.cadDoc = c; } }), [real, ['360060'], true]);
    conf('A14 as outras bases de eficiência e o OEE não mudam: OEE 60% nas duas', await f.evaluate(() => { const L = [dia('2026-10-20', 4800)]; por(L); const e = SimPlano.eficiencia(db(), '2026-10-31', PLAN_LINE), r = Engine.periodResult(db(), L); return [e.oee.SST, e.oee3.SST, r.oee, r.P, r.Q]; }), [0.6, 0.6, 0.6, null, null]);
  });
  const ORD = [['800003', 'LT03', '360060', 20000, '2026-11-18'], ['800001', 'LT01', '360060', 10000, '2026-11-16'], ['800002', 'LT02', '360056', 10000, '2026-11-17']];
  const poeB = () => f.evaluate(async O => { por([dia('2026-10-20', 4800), dia('2026-10-21', 4800, { cat: '360056' }), dia('2026-10-22', 4800)], [plano('2026-11', [['360060', 30000], ['360056', 10000]], O.map(o => ord(...o)))]); await abre('2026-11'); }, ORD);
  const linhas = () => f.evaluate(() => [...document.querySelectorAll('#simPcpT tbody tr')].map(t => [t.dataset.simpcp, [...t.children[1].querySelectorAll('.catpill')].map(x => x.textContent.trim().slice(0, 6)).join(' '), t.children[2].textContent, t.children[3].textContent]));
  await caso('B', async () => { await poeB();
    /* produção 40.000 ÷ 600 = 66,67 h; PCP + 5,5 h = 72,2; sugerida + 1 h + 10 min = 67,8; na tela, a mesma sequência com os lotes do cadastro (um por catálogo) + 1 h = 67,7 */
    conf('B1 ordem do PCP pela data, sem otimizar; sugerida com as mesmas ordens; e a da tela', await linhas(), [['pcp', '360060 360056 360060', '2 · 5h30', '72,2 h'], ['sug', '360060 360056', '1 · 1h00', '67,8 h'], ['tela', '360060 360056', '1 · 1h00', '67,7 h']]);
    conf('B2 a diferença em uma frase', /A ordem sugerida gasta 4h30 a menos em trocas/.test(await f.locator('#simPcpTxt').innerText()), true);
    conf('B3 a simulação da tela não mudou com a comparação', await f.evaluate(() => [SimS.res.seq.map(x => x.code + ':' + x.qty), SimS.res.S.catMin, SimS.inp.modo]), [['360060:30000', '360056:10000'], 60, 'auto']);
    conf('B4 mudar a demanda avisa a diferença de volume', await f.evaluate(async () => { const e = document.querySelector('[data-simq="0"]'); e.value = 50000; e.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 200)); renderNow(); return /As ordens somam .*a demanda do passo 1/.test(document.querySelector('#simPcpTxt').innerText); }), true);
    conf('B5 sem ordens: convida a colar e mostra só a da tela', await f.evaluate(async () => { por([dia('2026-10-20', 4800)], [plano('2026-11', [['360060', 48000]])]); await abre('2026-11'); return [/Sem ordens do PCP/.test(document.querySelector('#simPcp').innerText), [...document.querySelectorAll('#simPcpT tbody tr')].map(t => t.dataset.simpcp)]; }), [true, ['tela']]);
    conf('B6 catálogo da ordem fora de uso sai da conta com aviso; ordem sem data vai para o fim; ordem fora do plano não entra', await f.evaluate(async () => { const c = Store.S.cadDoc; try { Store.S.cadDoc = JSON.parse(JSON.stringify(c)); Store.S.cadDoc.catalogos.find(x => x.codigo === '360051').ativo = false; por([dia('2026-10-20', 4800)], [plano('2026-11', [['360060', 1000]], [ord('1', 'A', '360056', 1000, null), ord('2', 'B', '360051', 1000, '2026-11-03'), ord('3', 'C', '360060', 1000, '2026-11-04'), { ...ord('4', 'D', '360060', 9000, '2026-11-02'), outOfPlan: true }])]); await abre('2026-11'); return [SimS.pcp.X.seq.map(x => x.code + ':' + x.qty), /360051 não está ativo/.test(document.querySelector('#simPcp').innerText), /1 ordem\(ns\) sem data de início/.test(document.querySelector('#simPcpTxt').innerText)]; } finally { Store.S.cadDoc = c; } }), [['360060:1000', '360056:1000'], true, true]);
    conf('B7 nada é gravado na base da Produção', await f.evaluate(() => [Store.S.dirty, JSON.stringify(db().simCenarios || [])]), [false, '[]']);
  });
  await caso('C', async () => { await poeB();
    const gel = async () => { const g = await require('./quadro-pronto.cjs')(p, 'Módulo Gestão de Gel'); await g.waitForSelector('#pgT', { timeout: 60000 }); return g; };
    const tab = g => g.evaluate(() => [...document.querySelectorAll('#pgT tbody tr')].map(t => [t.querySelector('input').checked, ...[...t.children].slice(1).map(x => x.textContent.trim())]));
    const lotes = g => g.evaluate(async () => { const b = JSON.parse(await (await (await parent.fixtureDirGel()).getFile()).text()); return ((b.config.pcp || {}).lots || []).map(l => [(S.catalogs.find(c => c.id === l.cat) || {}).num, l.ord, l.lot, l.size, l.start]); });
    await p.evaluate(() => { window.fixtureDirGel = async () => { const r = await (await navigator.storage.getDirectory()).getDirectoryHandle('Somente-Ficticio'); return (await r.getDirectoryHandle('00. Bases')).getFileHandle('fifo-base.json'); }; });
    await f.evaluate(() => document.querySelectorAll('.overlay [data-close]').forEach(x => x.click()));   /* a janela "Quem está usando?" da abertura */
    if (process.env.FOTO) await f.locator('#simPcp').screenshot({ path: process.env.FOTO });
    await f.locator('[data-simgel="pcp"]').click(); let g = await gel();
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO.replace('.png', '-gel.png') });
    conf('C1 o Gel recebe as 3 ordens na sequência do PCP, com ordem e lote; EDTA não usa gel', await tab(g), [[true, '360060', '800001', 'LT01', '10.000', 'novo'], [false, '360056', '800002', 'LT02', '10.000', 'fora do cadastro do Gel'], [true, '360060', '800003', 'LT03', '20.000', 'novo']]);
    const antes = (await lotes(g)).length; await g.locator('#pgGo').click(); await g.waitForFunction(() => !document.querySelector('#pgT')); await p.waitForTimeout(600);
    /* à mão, 24 h por dia: 02/11 06:00 + 16h40 (SST) + 1h00 + 16h40 (EDTA) + 4h30 = 03/11 20:50 */
    conf('C2 gravado na base do Gel, no fim da fila; o lote depois do EDTA guarda o dia previsto', (await lotes(g)).slice(antes), [['360060', '800001', 'LT01', 10000, '2026-11-02'], ['360060', '800003', 'LT03', 20000, '2026-11-03']]);
    conf('C3 a janela não volta sozinha', await g.evaluate(async () => { render(); await new Promise(r => setTimeout(r, 300)); return !!document.querySelector('#pgT'); }), false);
    await p.evaluate(() => { location.hash = '#/oee?tab=plan'; }); await p.waitForTimeout(800); await f.evaluate(async () => { await abre('2026-11'); }); await f.locator('[data-simgel="sug"]').click(); g = await gel();
    conf('C4 mandar de novo não duplica', [(await tab(g)).map(x => [x[0], x[5]]), await g.locator('#pgGo').isDisabled()], [[[false, 'já está no Gel'], [false, 'já está no Gel'], [false, 'fora do cadastro do Gel']], true]); await g.locator('.modal [data-close], #ov [data-close]').first().click();
    conf('C5 sem ordem, vai o lote da simulação, com número em branco, e também não duplica', await g.evaluate(async () => { const v = { id: 'x1', m: '2026-11', i: '2026-11-02', L: [['360060', 5000, '', ''], ['999999', 10, '', ''], ['360056', 0, '', '']] }, n = pcpCfg().lots.length; openProgPcp(v); const a = [...document.querySelectorAll('#pgT tbody tr')].map(t => t.lastElementChild.textContent); document.querySelector('#pgGo').click(); await new Promise(r => setTimeout(r, 800)); const b = progPcpLinhas(v).map(x => x.st); return [a, pcpCfg().lots.length - n, b[0]]; }), [['novo', 'fora do cadastro do Gel', 'sem quantidade'], 1, 'já está no Gel']);
    conf('C6 o que chega pelo endereço não vira código na tela', await g.evaluate(async () => { closeModal(); openProgPcp({ id: 'x2', m: '<b>', L: [['<img src=x onerror=window.__x=1>', 5, '<i>1</i>', '"><script>'], null] }); await new Promise(r => setTimeout(r, 200)); const r = [document.querySelectorAll('#pgT img,#pgT i,#pgT script').length, window.__x]; closeModal(); return r; }), [0, undefined]);
  });
  conf('sem erro de JavaScript', erros, []);
  if (falhas.length) { console.error(falhas.length + ' falha(s)'); process.exitCode = 1; } else console.log('ok sim-plano-ordens');
}).catch(e => { console.error(e); process.exit(1); });
