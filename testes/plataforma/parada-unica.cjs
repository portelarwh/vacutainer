// PARADA-UNICA (entrega 19, autorização A9, 02/01/2027): a partir da data do cadastro (parametros.paradasProducaoDe) as paradas vêm da Produção em todas as telas. Dados fictícios.
// Pasta fictícia com três páginas abertas: a Produção, o Paradas e uma que passa por Administração, Equipamentos, Linha 360° e ficha.
//
// GABARITO FEITO À MÃO (hoje = sexta 20/11/2026, 18:00 em São Paulo; 3º turno das 23:00 às 06:00 do dia seguinte)
//   No Paradas (Forms e à mão)                            Na Produção
//   F1 16/11 T1 EQ01 FME 08:00  40                        P1 17/11 T1 EQ03 AJP 09:02 a 09:14  12  (a mesma F2)
//   F2 17/11 T1 EQ03 AJP 09:00  12                        P2 17/11 T3 EQ03 FME 00:30 a 00:50  20  (madrugada do dia 18: a mesma F6)
//   F3 17/11 T2 EQ03 AJP 15:00   3                        P3 17/11 T3 EQ01 FME 03:00 a 03:15  15  (só na Produção)
//   F4 18/11 T1 EQ01 FME 10:00  25                        P4 18/11 T1 EQ01 FME 10:00 a 10:25  25  (a mesma F4)
//   F5 19/11 T1 EQ02 FME 10:00  99                        P5 18/11 T3 EQ02 FME 00:10 a 00:40  30  (madrugada do dia 19)
//   F6 18/11 T3 EQ03 FME 00:30  20                        P6 19/11 T1 EQ03 AJP sem hora      4,5
//                                                         P7 19/11 T2 sem máquina FME 15:00 a 15:20  20
//   Dia 20 lançado na Produção, sem parada: zero é zero.
//
//   minutos do dia   16    17    18                       19              20
//   sem data         40    15    45 (F4 + F6)             99 (F5)         sem dado (o último registro do Paradas é do dia 19)
//   data 18/11       40    15    75 (F6 + P4 + P5)        24,5 (P6 + P7)  0
//   data 19/11       40    15    45                       24,5            0
//   P4 desfeita, 18  40    15    50 (F6 + P5)             24,5            0
//   sem a Produção   40    15    sem dado de 18 em diante (nem zero, nem volta ao Forms)
//   P6 tem 4,5 min e o limite é 5: microparada (arredondada para 5 viraria operacional).
const duas = require('./duas-estacoes.cjs'), quadro = require('./quadro-pronto.cjs'), assert = require('assert/strict');
const ok = m => console.log('ok ' + m), DIAS = ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20'];
const r1 = v => v == null ? null : Math.round(v * 10) / 10;
const ev = (id, dia, turno, equipamento, codigo, inicio, minutos) => ({ id, origem: 'forms', dia, turno, inicio, fim: null, minutos, ocorrencias: 1, equipamento, codigo, descricao: 'texto ' + id, trocouPeca: false, por: 'Operador fictício' });
const FORMS = [ev('F1', DIAS[0], 'T1', 'EQ01', 'FME', '08:00', 40), ev('F2', DIAS[1], 'T1', 'EQ03', 'AJP', '09:00', 12), ev('F3', DIAS[1], 'T2', 'EQ03', 'AJP', '15:00', 3), ev('F4', DIAS[2], 'T1', 'EQ01', 'FME', '10:00', 25), ev('F5', DIAS[3], 'T1', 'EQ02', 'FME', '10:00', 99), ev('F6', DIAS[2], 'T3', 'EQ03', 'FME', '00:30', 20)];
const bases = b => {
  for (const u of b.cad.usuarios) if (/^90\d\d$/.test(u.codigo)) u.perfil = 'ADMIN';
  b.paradas.eventos = FORMS.map(e => ({ ...e })); b.paradas.tecnico = {}; b.paradas.validacao = {}; b.paradas.acoes = [];
  b.cad.paradas.push({ ...b.cad.paradas[0], codigo: 'AJP', nome: 'Ajuste de processo', numero: '701', categoria: 'Performance', subcategoria: '', classe: 'porDuracao', afetaD: true });
  for (const p of b.cad.paradas) if (['FME', 'AJP'].includes(p.codigo)) Object.assign(p, { duracaoManual: true, exigeHorario: false });
};
const disco = (E, arq) => E.p.evaluate(a => __ler(a), arq);
const grava = (E, arq, obj) => E.p.evaluate(async ([a, t]) => { const w = await (await fixtureDir.getFileHandle(a, { create: true })).createWritable(); await w.write(t); await w.close(); }, [arq, JSON.stringify(obj)]);
duas('oee?tab=launch', 'Módulo Produção', async (A, B, C) => {
  const falhas = [], confere = (txt, veio, esperado) => { const a = JSON.stringify(veio), b = JSON.stringify(esperado); if (a === b) ok(txt); else { falhas.push(txt); console.log('FALHA ' + txt + '\n  esperado ' + b + '\n  veio     ' + a); } };
  const ir = async (E, rota, titulo) => { await E.p.evaluate(r => { location.hash = '#/' + r; }, rota); const f = await quadro(E.p, titulo); await f.waitForFunction(() => window.vacPagina?.pronto(), null, { timeout: 60000 }); return f; };
  // ---------- Produção: as paradas pelo lançamento de verdade ----------
  const O = A.f, salvo = f => f.waitForFunction(() => Store.S.mode === 'pasta' && !Store.S.dirty && !Store.S.saving, null, { timeout: 120000, polling: 100 });
  await salvo(O);
  const ids = await O.evaluate(() => {
    const L = 'line_vac', D = db(), dia = d => D.productionDays.find(x => !x.deleted && x.date === d && x.lineId === L), cod = c => D.downtimeCodes.find(x => x.code === c).id, maq = c => c ? D.machines.find(x => !x.deleted && x.code === c).id : null, id = {};
    for (const d of ['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19']) { Actions.createDay(d, L, pontoOee(L)); Store.mutate(b => { const x = b.productionDays.find(y => !y.deleted && y.date === d); for (const ps of x.shifts) { for (const iv of ps.intervals) iv.good = 9000; ps.scrap = 0; } x._rev++; }); }
    const P = (k, d, turno, eq, c, start, end, minutes) => { const x = dia(d), ps = x.shifts.find(s => s.snap.code === turno); id[k] = Actions.saveEvent(x.id, { codeId: cod(c), equipmentId: maq(eq), start, end, minutes, productionShiftId: ps.id, intervalId: start == null ? ps.intervals.find(i => !i.deleted).id : null, note: 'obs ' + k }).id; };
    P('P1', '2026-11-17', 'T1', 'EQ03', 'AJP', 542, 554); P('P2', '2026-11-17', 'T3', 'EQ03', 'FME', 1470, 1490); P('P3', '2026-11-17', 'T3', 'EQ01', 'FME', 1620, 1635);
    P('P4', '2026-11-18', 'T1', 'EQ01', 'FME', 600, 625); P('P5', '2026-11-18', 'T3', 'EQ02', 'FME', 1450, 1480); P('P6', '2026-11-19', 'T1', 'EQ03', 'AJP', null, null, 4.5); P('P7', '2026-11-19', 'T2', null, 'FME', 900, 920);
    const h = dia('2026-11-20'); for (const e of h.events.filter(e => !e.deleted && !e.auto)) Actions.deleteEvent(h.id, e.id, 'teste');
    Store.mutate(b => { const x = b.productionDays.find(y => !y.deleted && y.date === '2026-11-20'); x.shifts[0].intervals[0].good = 9000; x._rev++; }); return id; });
  await salvo(O);
  // ---------- leitura de cada tela ----------
  const paradas = async () => { const f = await ir(B, 'paradas', 'Módulo Paradas'); return f.evaluate(async DIAS => { await Ext.load(); App.render(); Object.assign(F, { de: DIAS[0], ate: DIAS[4], eq: '', area: '', turno: '', cls: '', grupo: '', q: '' });
    const L = eventosTodos(), de = d => L.filter(e => e.dia === d), cl = {}; for (const e of L) cl[classe(e)] = (cl[classe(e)] || 0) + 1; App.go('eventos'); const tela = document.querySelector('#main').innerText;
    const h = L.filter(e => e.inicio == null).map(e => [e.dia, e.minutos, e.inicio]);
    return { min: DIAS.map(d => de(d).reduce((s, e) => s + e.minutos, 0)), n: L.length, cl, semHora: h, lista: (/(\d+) paradas · ([^\n]+)/.exec(tela) || []).slice(1, 3), pend: pendencias().map(p => p.txt), prod: L.filter(e => e.origem === 'producao').map(e => [e.dia, e.turno, e.equipamento, e.codigo, e.inicio, e.minutos]), faixa: [...document.querySelectorAll('#main [data-unica-faixa]')].filter(x => x.offsetParent).map(x => x.innerText.replace(/\s+/g, ' ').trim()), pil: [...document.querySelectorAll('[data-unica]')].map(x => x.textContent), exp: calcExports(Store.data) }; }, DIAS); };
  const publica = async () => { const f = await ir(B, 'paradas', 'Módulo Paradas'); await f.evaluate(async () => { await Ext.load(); Store.commit({ k: 'cfg', key: 'teste', v: Date.now(), aud: 'teste' }); }); await f.waitForFunction(() => !Store.queue.length && !Store.saving, null, { timeout: 60000 }); };
  const resto = async () => {
    let f = await ir(C, 'portal', 'Módulo Administração'); const o = {};
    o.adm = await f.evaluate(async DIAS => { await Cad.load?.(); await readModules(true); const p = d => { const x = reuDados(d, 'dia').par; return x && { min: x.min, n: x.n, motivo: x.motivo || '', top: (x.top || []).map(t => [t.eq, t.cod, t.min, t.n]) }; }, q = (a, b) => { const r = paradasPeriodo(MOD.data.paradas.ex, a, b); return [r.fora ? null : r.eventos.reduce((s, e) => s + e.minutos, 0), r.quebras, r.nota]; };
      const T3 = reuDados(DIAS[2], 'T3').par, g = MT_APP.pacoteGestao(5); return { reu: DIAS.map(p), t3: T3 && [T3.min, T3.n], per: q(DIAS[0], DIAS[4]), dia19: q(DIAS[3], DIAS[3]), cel: g.dias.map(d => [d.dia, d.paradas && d.paradas.min, d.paradas && d.paradas.quebras]), kpi: MOD.data.paradas.kpis.slice(0, 3).map(k => k.slice(0, 3)), serie: MOD.data.paradas.serie.map(x => [x.key, x.value]) }; }, DIAS);
    f = await ir(C, 'equip', 'Módulo Equipamentos'); o.eq = await f.evaluate(async DIAS => { await Store.reload(); const por = {}; for (const d of DIAS) { const r = parDo(d, d); por[d] = r ? Ext.par.eventos.filter(x => parPerda(x) && x.dia === d).reduce((s, x) => s + x.minutos, 0) : null; } const e = eqs().find(x => x.codigo === 'EQ03'), s = saudeEq(e, null, hoje(), [DIAS[1], DIAS[3]]); return { dia: Object.values(por), eq03: [s.nP, s.minP] }; }, DIAS);
    f = await ir(C, 'linha', 'Módulo Linha 360°'); o.lin = await f.evaluate(async DIAS => { await lerExt(); const v = []; for (const d of DIAS) { App.f = { per: 'p', de: d, ate: d, turno: '', ordem: '' }; const N = numeros(); v.push(fonteCam('min') ? N.tot.min + N.fora.min : null); } return v; }, DIAS);
    o.ficha = await f.evaluate(async DIAS => { await vacFicha.carregar(true); const v = []; for (const d of DIAS) { await vacFicha.abrir('dia', d); await new Promise(r => setTimeout(r, 50)); const t = document.getElementById('vacFicha').innerText, m = /([\d.,]+) min parados em (\d+) parada/.exec(t); v.push(m ? [m[1], +m[2]] : null); } vacFicha.fechar(); return v; }, DIAS);
    return o; };
  // a data pela tela de Administração › Parâmetros, com o botão Salvar
  const param = async v => { const f = await ir(C, 'portal', 'Módulo Administração'); await f.evaluate(() => { location.hash = '#cadastros/parametros'; }); await f.waitForSelector('[data-par="paradasProducaoDe"]:enabled', { state: 'attached', timeout: 15000 }); await f.evaluate(v => { const i = document.querySelector('[data-par="paradasProducaoDe"]'); i.value = v; for (const n of ['input', 'change']) i.dispatchEvent(new Event(n, { bubbles: true })); }, v); await f.click('#sGerOk');
    assert.ok(await f.evaluate(() => { const c = document.querySelector('#parGer').getBoundingClientRect().right; return [...document.querySelectorAll('#parGer input, #parGer button')].every(i => i.getBoundingClientRect().right <= c); }), 'nenhum campo vaza do cartão Parâmetros gerais');
    await f.waitForFunction(() => !Cad.fila.length && Cad.status === 'salvo', null, { timeout: 60000 }); return [(await disco(C, 'vacutainer-cadastros.json')).parametros.paradasProducaoDe || null, await f.locator('#sGerOkMsg').innerText()]; };
  const regravaProd = async () => { const f = await quadro(A.p, 'Módulo Produção'); await f.evaluate(async () => { await Store.readCadastro(); Store.mutate(b => { const x = b.productionDays.find(y => !y.deleted && y.date === '2026-11-20'); x.note = 'n' + Date.now(); x._rev++; }); }); await salvo(f); };
  /* antes da data, Equipamentos e Linha 360° mostram 0 no dia que o Paradas ainda não cobre (comportamento de hoje, que não muda) */
  const E = { sem: { hoje: true, min: [40, 15, 45, 99, null], tot: 199 }, d18: { min: [40, 15, 75, 24.5, 0], tot: 154.5 }, d19: { min: [40, 15, 45, 24.5, 0], tot: 124.5 }, desf: { min: [40, 15, 50, 24.5, 0], tot: 129.5 }, semProd: { min: [40, 15, null, null, null], tot: 55 } };
  const telas = (txt, o, e) => {
    confere(txt + ' · Reunião diária, dia a dia', o.adm.reu.map(x => x.min), e.min); confere(txt + ' · período da Administração', o.adm.per[0], e.tot);
    confere(txt + ' · pacote do celular (até ontem)', o.adm.cel.slice(1).map(x => x[1]), e.min.slice(0, 4)); const m = e.hoje ? e.min.map(x => x || 0) : e.min; confere(txt + ' · Equipamentos', o.eq.dia, m); confere(txt + ' · Linha 360°', o.lin, m); };
  // ---------- 1 · sem data: como hoje ----------
  await publica(); let p = await paradas(), t = await resto();
  confere('1 sem data · Paradas', p.min, [40, 15, 45, 99, 0]); confere('1 sem data · nada novo no resumo', [p.prod.length, p.pil.length + p.faixa.length, 'paradaUnicaDe' in p.exp, p.exp.eventos.some(e => 'daProducao' in e)], [0, 0, false, false]); telas('1 sem data', t, E.sem);
  const ex0 = (await disco(A, 'oee-vacutainer-base.json')).exports; confere('1 sem data · Produção publica 90 dias e nenhum campo novo', [ex0.paradasEventosCobertura.dias, ex0.paradasEventos.some(e => 'minExato' in e)], [90, false]);
  // ---------- 2 · data futura: ainda como hoje ----------
  confere('2 data futura gravada no cadastro', (await param('2026-11-21'))[0], '2026-11-21'); p = await paradas(); t = await resto(); confere('2 data futura · Paradas', p.min, [40, 15, 45, 99, 0]); telas('2 data futura', t, E.sem);
  // ---------- 3 · data 18/11, antes de qualquer um regravar ----------
  await param('2026-11-18'); t = await resto(); confere('3 data 18/11, sem regravar · Reunião dia 18', t.adm.reu[2].min, 75);
  // ---------- 4 · com a Produção regravada, antes e depois de o Paradas regravar ----------
  await regravaProd(); t = await resto(); telas('4 só a Produção regravou', t, E.d18);
  p = await paradas(); confere('4 · Paradas', p.min, E.d18.min); confere('4 · lista do Paradas', p.lista, ['8', '155 min']);
  confere('4 · da Produção, com a hora que existe', p.prod, [['2026-11-18', 'T3', 'EQ02', 'FME', '00:10', 30], ['2026-11-18', 'T1', 'EQ01', 'FME', '10:00', 25], ['2026-11-19', 'T1', 'EQ03', 'AJP', null, 4.5], ['2026-11-19', 'T2', 'LINHA', 'FME', '15:00', 20]]);
  confere('4 · sem hora continua sem hora', p.semHora, [['2026-11-19', 4.5, null]]); confere('4 · classes (4,5 min é micro)', p.cl, { quebra: 5, operacional: 1, micro: 2 });
  confere('4 · aviso na tela de Eventos', p.faixa, ['De 18/11/2026 em diante as paradas vêm da Produção. 2 registro(s) daqui, do Forms ou à mão, não contam. Ver os que não contam']); confere('4 · avisos do Paradas', p.pend.filter(x => /não contam/.test(x)), ['2 parada(s) do Forms ou lançadas aqui de 18/11/2026 em diante não contam: desde essa data vale a Produção']);
  const a4 = t; await publica(); t = await resto(); telas('4 Paradas também regravou', t, E.d18); for (const k of ['reu', 't3', 'per', 'dia19', 'cel', 'kpi', 'serie']) confere('4 · mesmo resultado antes e depois de o Paradas regravar: ' + k, t.adm[k], a4.adm[k]);
  confere('4 · Maiores paradas do dia 18', t.adm.reu[2].top, [['EQ02', 'FME', 30, 1], ['EQ01', 'FME', 25, 1], ['EQ03', 'FME', 20, 1]]); confere('4 · 3º turno do dia 18 (F6 + P5)', t.adm.t3, [50, 2]); confere('4 · EQ03 de 17 a 19 no Equipamentos', t.eq.eq03, [4, 39.5]);
  confere('4 · ficha do dia: 17 (F2, F3 e P3, que só a Produção tem), 18 e 19', t.ficha.slice(1, 4), [['30', 3], ['75', 3], ['24,5', 2]]);
  // ---------- 5 · o líder desfaz a P4 ----------
  await (await quadro(A.p, 'Módulo Produção')).evaluate(id => { const d = db().productionDays.find(x => !x.deleted && x.date === '2026-11-18'); Actions.deleteEvent(d.id, id, 'desfeita pelo líder'); }, ids.P4); await salvo(await quadro(A.p, 'Módulo Produção')); t = await resto(); telas('5 parada desfeita', t, E.desf);
  await (await quadro(A.p, 'Módulo Produção')).evaluate(() => { const D = db(), d = D.productionDays.find(x => !x.deleted && x.date === '2026-11-18'); Actions.saveEvent(d.id, { codeId: D.downtimeCodes.find(x => x.code === 'FME').id, equipmentId: D.machines.find(x => x.code === 'EQ01').id, start: 600, end: 625, productionShiftId: d.shifts[0].id, note: 'de novo' }); }); await salvo(await quadro(A.p, 'Módulo Produção'));
  // ---------- 6 · data mudada depois ----------
  await param('2026-11-19'); t = await resto(); telas('6 data mudada para 19/11', t, E.d19); p = await paradas(); confere('6 · Paradas', p.min, E.d19.min);
  await param(''); t = await resto(); telas('6 data apagada', t, E.sem); await publica(); t = await resto(); telas('6 data apagada, Paradas regravou', t, E.sem);
  // ---------- 7 · Produção ausente ou de versão anterior ----------
  await param('2026-11-18'); await regravaProd(); await paradas(); await publica(); const base = await disco(A, 'oee-vacutainer-base.json');
  await A.p.goto('about:blank'); // ninguém mais grava a Produção
  for (const [nome, muda] of [['ausente', async () => C.p.evaluate(() => fixtureDir.removeEntry('oee-vacutainer-base.json'))], ['de versão anterior', async () => grava(C, 'oee-vacutainer-base.json', { ...base, exports: { ...base.exports, exportsVersion: 0 } })]]) {
    await muda(); t = await resto(); telas('7 Produção ' + nome, t, E.semProd); confere('7 Produção ' + nome + ' · motivo na Reunião', t.adm.reu[3].motivo, 'desde 18/11/2026 as paradas vêm da Produção, que não foi lida');
    p = await paradas(); confere('7 Produção ' + nome + ' · Paradas não volta ao Forms', p.min, [40, 15, 0, 0, 0]); confere('7 Produção ' + nome + ' · os registros daqui de 18/11 em diante aparecem no aviso com a quantidade', p.pend.filter(x => /não contam/.test(x)).map(x => +/^\d+/.exec(x)[0]), [3]); confere('7 Produção ' + nome + ' · aviso na tela de Eventos', p.faixa, ['De 18/11/2026 em diante: sem dado. As paradas vêm da Produção, que não foi lida. 3 registro(s) daqui, do Forms ou à mão, não contam. Ver os que não contam']); confere('7 Produção ' + nome + ' · aviso', [p.pend.filter(x => /sem dado/.test(x)).length, p.pil], [1, ['Desde 18/11/2026: sem dado, a Produção não foi lida']]); }
  for (const X of [B, C]) assert.deepEqual(X.erros, []);
  if (falhas.length) { console.log(falhas.length + ' FALHA(S)'); process.exitCode = 1; } else console.log('parada única: ok');
}, ['A', 'B', 'C'], { hora: '2026-11-20T21:00:00Z', bases }).catch(e => { console.error(e); process.exit(1); });
